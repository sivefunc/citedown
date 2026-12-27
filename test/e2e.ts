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
import { parseFrame } from "../src/report.ts";
import { BUSES, LANES, RUNNING, type WidgetState } from "./fixture.ts";

const ROOT = `${import.meta.dir}/..`;
const SHOTS = `${ROOT}/shots`;
const CHAT = "https://chatgpt.com/c/made-up";
const OPENER = "https://chatgpt.com/open-popup";

interface Widget {
  displayMode: string;
  widgetState: object;
}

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

/** A tab can't be its own popup, so this copy of the extension reads the ChatGPT tab instead. */
async function testCopy(name: Name): Promise<string> {
  const copy = await mkdtemp(join(tmpdir(), "citedown-"));
  await cp(`${ROOT}/dist/${name}`, copy, { recursive: true });
  await Bun.write(
    `${copy}/shim.js`,
    `const query = chrome.tabs.query.bind(chrome.tabs);
chrome.tabs.query = async () => (await query({})).filter((tab) => tab.url?.startsWith("${CHAT}"));`,
  );
  const html = await Bun.file(`${copy}/popup.html`).text();
  await Bun.write(
    `${copy}/popup.html`,
    html.replace('<script type="module"', '<script src="shim.js"></script><script type="module"'),
  );
  if (name === "firefox") {
    // Firefox's automation can't open extension pages, but the extension can.
    const manifest: unknown = await Bun.file(`${copy}/manifest.json`).json();
    const background = { scripts: ["opener.js"] };
    await Bun.write(
      `${copy}/manifest.json`,
      JSON.stringify(Object.assign({}, manifest, { background })),
    );
    await Bun.write(
      `${copy}/opener.js`,
      `chrome.tabs.onUpdated.addListener((id, change) => {
  if (change.url === "${OPENER}") chrome.tabs.update(id, { url: "/popup.html" });
});`,
    );
  }
  return copy;
}

/** The automation setting for downloads ignores file names, so this uses Chrome's own preference. */
async function chromeProfile(downloads: string): Promise<string> {
  const profile = await mkdtemp(join(tmpdir(), "citedown-profile-"));
  const preferences = { download: { default_directory: downloads, prompt_for_download: false } };
  await Bun.write(`${profile}/Default/Preferences`, JSON.stringify(preferences));
  return profile;
}

async function launch(name: Name, downloads: string): Promise<{ browser: Browser; popup: string }> {
  const extension = await testCopy(name);
  if (name === "chrome") {
    const browser = await launchBrowser({
      pipe: true,
      enableExtensions: true,
      userDataDir: await chromeProfile(downloads),
      args: ["--lang=en-US", "--no-sandbox"],
    });
    const { id } = await browser.installExtension(extension);
    return { browser, popup: `chrome-extension://${id}/popup.html` };
  }
  const browser = await launchBrowser({
    browser: "firefox",
    args: ["--remote-allow-system-access"],
    extraPrefsFirefox: {
      "browser.download.dir": downloads,
      "browser.download.folderList": 2,
      "intl.locale.requested": "en-US",
    },
  });
  await browser.installExtension(extension);
  return { browser, popup: OPENER };
}

async function answer(request: HTTPRequest, widgets: Widget[]): Promise<void> {
  const url = new URL(request.url());
  const widget = widgets[Number(/^app-(\d+)/.exec(url.hostname)?.[1])];
  const body = widget ? sandboxHtml(widget) : chatHtml(widgets);
  await request.respond({ contentType: "text/html; charset=utf-8", body });
}

async function newChatPage(browser: Browser, widgets: Widget[]): Promise<Page> {
  const page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on("request", (request) => {
    void (request.url().startsWith("https://") ? answer(request, widgets) : request.continue());
  });
  return page;
}

async function openChat(browser: Browser, widgets: Widget[]): Promise<Page> {
  const page = await newChatPage(browser, widgets);
  await page.goto(CHAT, { waitUntil: "load" });
  return page;
}

const textOf = (page: Page, id: string): Promise<string> =>
  page.$eval(`#${id}`, (element) => element.textContent.trim());

async function waitForText(page: Page, id: string, text: string): Promise<void> {
  await page.waitForFunction(
    (target: string, value: string) =>
      document.getElementById(target)?.textContent.trim() === value,
    { timeout: 8000 },
    id,
    text,
  );
}

async function shoot(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
}

async function openPopup(browser: Browser, url: string): Promise<Page> {
  const page = url === OPENER ? await newChatPage(browser, []) : await browser.newPage();
  await page.setViewport({ width: 320, height: 330, deviceScaleFactor: 2 });
  await page.goto(url);
  await page.waitForFunction(() => location.pathname === "/popup.html", { timeout: 8000 });
  return page;
}

function expected(state: WidgetState, links: "inline" | "footnotes"): string {
  const { create_time: createdAt, content, metadata } = state.report_message;
  const frame = parseFrame({
    open: true,
    planTitle: "",
    createdAt,
    text: content.parts[0],
    references: metadata.content_references,
    unreadable: false,
  });
  if (frame.kind !== "report") throw new Error("The fixture has no report");
  return toMarkdown(frame.report, { links, header: true }, CHAT).markdown;
}

async function run(name: Name): Promise<void> {
  const downloads = await mkdtemp(join(tmpdir(), "citedown-files-"));
  const { browser, popup: url } = await launch(name, downloads);
  try {
    console.log(`${name} ${await browser.version()}`);

    const one = await openChat(browser, [{ displayMode: "inline", widgetState: LANES }]);
    let popup = await openPopup(browser, url);
    await waitForText(popup, "title", "Bike lanes in mid-size cities");
    check(
      (await textOf(popup, "meta")).startsWith("Sources: 4 · Words: "),
      "counts sources and words",
    );
    check(
      (await textOf(popup, "missing")) === "Citations without a link: 1",
      "warns about lost links",
    );
    await shoot(popup, `${name}-report`);

    await popup.click("#download");
    await waitForText(popup, "status", "Saved");
    const [file] = await readdir(downloads);
    check(file === "Bike lanes in mid-size cities.md", `names the file after the report: ${file}`);
    const saved = await Bun.file(join(downloads, file ?? "")).text();
    check(saved === expected(LANES, "inline"), "saves the whole report");
    await shoot(popup, `${name}-saved`);

    await popup.click("input[value=footnotes] + span");
    check((await textOf(popup, "status")) === "", "clears the status when an option changes");
    await popup.click("#copy");
    await waitForText(popup, "status", "Copied");
    check(true, "copies the report");
    await popup.close();

    popup = await openPopup(browser, url);
    await waitForText(popup, "title", "Bike lanes in mid-size cities");
    const remembered = await popup.$eval("input[value=footnotes]", (input) => input.checked);
    check(remembered, "remembers the options");
    await popup.close();
    await one.close();

    const two = await openChat(browser, [
      { displayMode: "inline", widgetState: LANES },
      { displayMode: "fullscreen", widgetState: BUSES },
    ]);
    popup = await openPopup(browser, url);
    await popup.waitForSelector("#picker:not([hidden])");
    const titles = await popup.$$eval("#picker option", (options) =>
      options.map((o) => o.textContent),
    );
    check(titles[0]?.startsWith("Night buses") === true, "puts the open report first");
    check(titles.length === 2, "lists every report in the chat");
    await shoot(popup, `${name}-two-reports`);
    await popup
      .emulateMediaFeatures([{ name: "prefers-color-scheme", value: "dark" }])
      .catch(() => {
        console.log("  --  no dark mode screenshot: this browser can't switch it");
      });
    await shoot(popup, `${name}-dark`);
    await popup.close();
    await two.close();

    for (const [label, widgets, notice] of [
      [
        "running",
        [{ displayMode: "inline", widgetState: RUNNING }],
        "This report isn't finished yet",
      ],
      ["none", [], "No report here"],
    ] satisfies [string, Widget[], string][]) {
      // eslint-disable-next-line no-await-in-loop -- both use the same browser window
      const chat = await openChat(browser, widgets);
      // eslint-disable-next-line no-await-in-loop -- same
      popup = await openPopup(browser, url);
      // eslint-disable-next-line no-await-in-loop -- same
      await waitForText(popup, "notice-title", notice);
      check(true, `says "${notice}"`);
      // eslint-disable-next-line no-await-in-loop -- same
      await shoot(popup, `${name}-${label}`);
      // eslint-disable-next-line no-await-in-loop -- same
      await Promise.all([popup.close(), chat.close()]);
    }
  } finally {
    await browser.close();
  }
}

const only = BROWSERS.find((name) => name === process.argv[2]);
await rm(SHOTS, { recursive: true, force: true });
await mkdir(SHOTS, { recursive: true });
await Promise.all((only ? [only] : BROWSERS).map(run));
