/**
 * Runs the built extension in a real browser, on a recreated ChatGPT page with made-up reports.
 * Usage: bun test/e2e.ts [chrome|firefox]. Screenshots go to shots/.
 */
import { cp, mkdir, mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { type Browser, type HTTPRequest, launch as launchBrowser, type Page } from "puppeteer";

import { type Browser as Name, BROWSERS } from "../scripts/manifest.ts";
import { toMarkdown } from "../src/markdown.ts";
import { CHAT, toReport } from "./helpers.ts";
import { BUSES, LANES, RUNNING, SHARED_CHAT, SHARED_POST } from "./made-up.ts";

const ROOT = `${import.meta.dir}/..`;
const SHOTS = `${ROOT}/shots`;
/** The test copy swaps this page for the popup, because automation can't open it in Firefox. */
const OPENER = "https://chatgpt.com/open-popup";

interface Widget {
  displayMode: string;
  widgetState: object;
}

/** What the popup shows, as told by test/remote.js. */
interface Shown {
  title: string;
  meta: string;
  status: string;
  missing: string;
  "notice-title": string;
  footnotes: boolean;
  reports: string[];
}

/** What the recreated ChatGPT answers for its shared pages. */
const SHARED: Record<string, object> = {
  "/backend-api/share/post/resolve/dr_made-up": SHARED_POST,
  "/backend-api/share/made-up": SHARED_CHAT,
};

const isShown = (value: unknown): value is Shown =>
  typeof value === "object" && value !== null && "notice-title" in value;

/** Like ChatGPT: chat page → sandbox on another domain → blank frame that holds the report. */
const chatHtml = (widgets: Widget[]): string =>
  widgets
    .map(
      (_, index) => `<iframe src="https://app-${index}.web-sandbox.oaiusercontent.com/"></iframe>`,
    )
    .join("") || "<p>Just a chat</p>";

const sandboxHtml = (widget: Widget): string => `<body><script>
  const frame = document.createElement("iframe");
  document.body.append(frame);
  frame.contentDocument.open();
  frame.contentDocument.write("<p>Report</p>");
  frame.contentDocument.close();
  frame.contentWindow.openai = ${JSON.stringify(widget).replaceAll("<", String.raw`\u003c`)};
</script></body>`;

function check(condition: boolean, what: string): void {
  if (!condition) throw new Error(`Failed: ${what}`);
  console.log(`  ok  ${what}`);
}

/** The built extension plus test/remote.js. Permissions stay as they are in the real one. */
async function testCopy(name: Name): Promise<string> {
  const copy = await mkdtemp(join(tmpdir(), "citedown-"));
  await cp(`${ROOT}/dist/${name}`, copy, { recursive: true });
  await cp(`${ROOT}/test/remote.js`, `${copy}/remote.js`);
  const html = await Bun.file(`${copy}/popup.html`).text();
  await Bun.write(
    `${copy}/popup.html`,
    html.replace('<script type="module"', '<script src="remote.js"></script><script type="module"'),
  );
  const manifest: unknown = await Bun.file(`${copy}/manifest.json`).json();
  const background =
    name === "firefox" ? { scripts: ["opener.js"] } : { service_worker: "opener.js" };
  await Bun.write(
    `${copy}/manifest.json`,
    JSON.stringify(Object.assign({}, manifest, { background })),
  );
  await Bun.write(
    `${copy}/opener.js`,
    `chrome.tabs.onUpdated.addListener((id, change) => {
  if (change.url === "${OPENER}") chrome.tabs.update(id, { url: chrome.runtime.getURL("popup.html") });
});`,
  );
  return copy;
}

/** The automation setting for downloads ignores file names, so this uses Chrome's own preference. */
async function chromeProfile(downloads: string): Promise<string> {
  const profile = await mkdtemp(join(tmpdir(), "citedown-profile-"));
  const preferences = { download: { default_directory: downloads, prompt_for_download: false } };
  await Bun.write(`${profile}/Default/Preferences`, JSON.stringify(preferences));
  return profile;
}

async function launch(name: Name, downloads: string): Promise<Browser> {
  const browser =
    name === "chrome"
      ? await launchBrowser({
          pipe: true,
          enableExtensions: true,
          userDataDir: await chromeProfile(downloads),
          args: ["--lang=en-US", "--no-sandbox"],
        })
      : await launchBrowser({
          browser: "firefox",
          extraPrefsFirefox: {
            "browser.download.dir": downloads,
            "browser.download.folderList": 2,
            // Copying needs a real click, and the test's clicks come from a script.
            "dom.events.testing.asyncClipboard": true,
            "intl.locale.requested": "en-US",
          },
        });
  await browser.installExtension(await testCopy(name));
  return browser;
}

async function answer(request: HTTPRequest, widgets: Widget[]): Promise<void> {
  const url = new URL(request.url());
  if (url.protocol !== "https:") return request.continue();
  const shared = SHARED[url.pathname];
  if (shared)
    return request.respond({ contentType: "application/json", body: JSON.stringify(shared) });
  const widget = widgets[Number(/^app-(\d+)/.exec(url.hostname)?.[1])];
  const body = widget ? sandboxHtml(widget) : chatHtml(widgets);
  return request.respond({ contentType: "text/html; charset=utf-8", body });
}

async function newPage(browser: Browser, widgets: Widget[]): Promise<Page> {
  const page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on("request", (request) => void answer(request, widgets));
  return page;
}

/** A chat with the popup open on it. */
class Session {
  readonly #chat: Page;
  readonly #browser: Browser;
  #popup: Page | undefined;

  private constructor(browser: Browser, chat: Page) {
    this.#browser = browser;
    this.#chat = chat;
  }

  static async start(browser: Browser, widgets: Widget[], url = CHAT): Promise<Session> {
    const chat = await newPage(browser, widgets);
    await chat.goto(url, { waitUntil: "load" });
    const session = new Session(browser, chat);
    await session.reopen();
    return session;
  }

  async reopen(): Promise<void> {
    await this.#popup?.close();
    await this.#chat.evaluate(() => delete document.documentElement.dataset["popup"]);
    this.#popup = await newPage(this.#browser, []);
    // Not awaited: the popup replaces this page, sometimes before it finishes loading.
    this.#popup.goto(OPENER).catch(() => null);
  }

  async waitFor(what: string, ready: (shown: Shown) => boolean): Promise<void> {
    const deadline = Date.now() + 8000;
    let last = "null";
    while (Date.now() < deadline) {
      // eslint-disable-next-line no-await-in-loop -- it asks again until the popup is ready
      last = await this.#chat.evaluate(() => document.documentElement.dataset["popup"] ?? "null");
      const shown: unknown = JSON.parse(last);
      if (isShown(shown) && ready(shown)) {
        check(true, what);
        return;
      }
      // eslint-disable-next-line no-await-in-loop -- same
      await Bun.sleep(50);
    }
    throw new Error(`Failed: ${what}. The popup shows ${last}`);
  }

  async click(selector: string): Promise<void> {
    await this.#chat.evaluate((order) => {
      document.documentElement.dataset["order"] = order;
    }, selector);
  }

  /** Only in Chrome: Firefox doesn't let automation take pictures of extension pages. */
  async shoot(name: string): Promise<void> {
    if (name.startsWith("firefox")) return;
    await this.#popup?.bringToFront();
    await this.#popup?.screenshot({
      path: `${SHOTS}/${name}.png`,
      clip: { x: 0, y: 0, width: 340, height: 330, scale: 2 },
    });
  }

  async end(): Promise<void> {
    await this.#popup?.close();
    await this.#chat.close();
  }
}

async function testOneReport(browser: Browser, name: Name, downloads: string): Promise<void> {
  const session = await Session.start(browser, [{ displayMode: "inline", widgetState: LANES }]);
  await session.waitFor(
    "shows the report with its sources, words and lost links",
    ({ title, meta, missing }) =>
      title === "Bike lanes in mid-size cities" &&
      meta.startsWith("Sources: 4 · Words: ") &&
      missing === "Citations without a link: 1",
  );
  await session.shoot(`${name}-report`);

  await session.click("#download");
  await session.waitFor("says it saved the file", ({ status }) => status === "Saved");
  const [file] = await readdir(downloads);
  check(file === "Bike lanes in mid-size cities.md", `names the file after the report: ${file}`);
  const saved = await Bun.file(join(downloads, file ?? "")).text();
  const whole = toMarkdown(toReport(LANES), { links: "inline", header: true }, CHAT).markdown;
  check(saved === whole, "saves the whole report");
  await session.shoot(`${name}-saved`);

  await session.click("input[value=footnotes]");
  await session.waitFor(
    "switches to footnotes and clears the status",
    ({ footnotes, status }) => footnotes && status === "",
  );
  await session.click("#copy");
  await session.waitFor("says it copied the report", ({ status }) => status === "Copied");

  await session.reopen();
  await session.waitFor(
    "remembers the options",
    ({ title, footnotes }) => title !== "" && footnotes,
  );
  await session.end();
}

async function testTwoReports(browser: Browser, name: Name): Promise<void> {
  const session = await Session.start(browser, [
    { displayMode: "inline", widgetState: LANES },
    { displayMode: "fullscreen", widgetState: BUSES },
  ]);
  await session.waitFor(
    "lists both reports, the open one first",
    ({ reports }) => reports.length === 2 && reports[0]?.startsWith("Night buses") === true,
  );
  await session.shoot(`${name}-two-reports`);
  await session.end();
}

async function testShared(browser: Browser): Promise<void> {
  const post = await Session.start(browser, [], "https://chatgpt.com/s/dr_made-up");
  await post.waitFor(
    "reads a shared report",
    ({ title, meta }) => title === "Harbor ferries" && meta.startsWith("Sources: 3 · "),
  );
  await post.end();
  const chat = await Session.start(browser, [], "https://chatgpt.com/share/made-up");
  await chat.waitFor("reads every report in a shared chat", ({ reports }) => reports.length === 2);
  await chat.end();
}

async function testNotice(
  browser: Browser,
  name: Name,
  widgets: Widget[],
  text: string,
): Promise<void> {
  const session = await Session.start(browser, widgets);
  await session.waitFor(`says "${text}"`, (shown) => shown["notice-title"] === text);
  await session.shoot(`${name}-${widgets.length > 0 ? "running" : "none"}`);
  await session.end();
}

async function run(name: Name): Promise<void> {
  const downloads = await mkdtemp(join(tmpdir(), "citedown-files-"));
  const browser = await launch(name, downloads);
  try {
    console.log(`${name} ${await browser.version()}`);
    await testOneReport(browser, name, downloads);
    await testTwoReports(browser, name);
    await testShared(browser);
    const running = [{ displayMode: "inline", widgetState: RUNNING }];
    await testNotice(browser, name, running, "This report isn't finished yet");
    await testNotice(browser, name, [], "No report here");
  } finally {
    await browser.close();
  }
}

const only = BROWSERS.find((name) => name === process.argv[2]);
await rm(SHOTS, { recursive: true, force: true });
await mkdir(SHOTS, { recursive: true });
await Promise.all((only ? [only] : BROWSERS).map(run));
