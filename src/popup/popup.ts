import { formatNumber, type MessageKey, t, translatePage } from "../i18n.ts";
import { fileName, type Options, type Output, toMarkdown } from "../markdown.ts";
import type { Report } from "../report.ts";
import { saveFile } from "../save.ts";
import { ORIGINS, readActiveTab } from "../tab.ts";

const RETRY_MS = 500;

function find<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) throw new Error(`#${id} is missing`);
  return element;
}

const ui = {
  notice: find("notice", HTMLElement),
  noticeTitle: find("notice-title", HTMLElement),
  noticeHint: find("notice-hint", HTMLElement),
  allow: find("allow", HTMLButtonElement),
  report: find("report", HTMLElement),
  title: find("title", HTMLElement),
  picker: find("picker", HTMLSelectElement),
  meta: find("meta", HTMLElement),
  status: find("status", HTMLElement),
  missing: find("missing", HTMLElement),
  download: find("download", HTMLButtonElement),
  copy: find("copy", HTMLButtonElement),
  options: find("options", HTMLFormElement),
};

const DEFAULTS: Options = { links: "inline", header: true };

async function loadOptions(): Promise<Options> {
  const saved = await chrome.storage.local.get<Partial<Options>>(DEFAULTS);
  return {
    links: saved.links === "footnotes" ? "footnotes" : "inline",
    header: saved.header !== false,
  };
}

function readOptions(): Options {
  const form = new FormData(ui.options);
  return {
    links: form.get("links") === "footnotes" ? "footnotes" : "inline",
    header: form.has("header"),
  };
}

function showOptions({ links, header }: Options): void {
  for (const input of ui.options.querySelectorAll("input")) {
    input.checked = input.type === "radio" ? input.value === links : header;
  }
}

function showNotice(title: MessageKey, hint?: MessageKey): void {
  ui.noticeTitle.textContent = t(title);
  ui.noticeHint.textContent = hint ? t(hint) : "";
  ui.noticeHint.hidden = !hint;
  ui.allow.hidden = title !== "access";
}

function showReports(reports: Report[], chatUrl: string): void {
  let output: Output;
  let report: Report;

  const setStatus = (message: MessageKey | null): void => {
    ui.status.textContent = message ? t(message) : "";
    ui.status.toggleAttribute("data-failed", message === "failed");
  };
  const convert = (): void => {
    const chosen = reports[ui.picker.selectedIndex] ?? reports[0];
    if (!chosen) return;
    report = chosen;
    output = toMarkdown(report, readOptions(), chatUrl);
    ui.title.textContent = report.title;
    ui.meta.textContent = `${t("sources", formatNumber(output.sources))} · ${t("words", formatNumber(output.words))}`;
    ui.missing.textContent = t("missing", formatNumber(output.missing));
    ui.missing.hidden = output.missing === 0;
    setStatus(null);
  };
  const run = async (action: () => Promise<MessageKey | null>): Promise<void> => {
    setStatus(null);
    try {
      setStatus(await action());
    } catch (error) {
      console.error(error);
      setStatus("failed");
    }
  };

  ui.picker.replaceChildren(...reports.map(({ title }) => new Option(title)));
  ui.picker.setAttribute("aria-label", t("chooseReport"));
  ui.picker.hidden = reports.length === 1;
  ui.title.hidden = reports.length > 1;
  convert();

  ui.picker.addEventListener("change", convert);
  ui.options.addEventListener("change", () => {
    convert();
    void chrome.storage.local.set(readOptions());
  });
  ui.download.addEventListener("click", () => {
    void run(async () =>
      (await saveFile(fileName(report.title), output.markdown)) ? "saved" : null,
    );
  });
  ui.copy.addEventListener("click", () => {
    void run(async () => {
      await navigator.clipboard.writeText(output.markdown);
      return "copied";
    });
  });

  ui.notice.hidden = true;
  ui.report.hidden = false;
  ui.download.focus({ focusVisible: false });
}

/** Looks for a report until there is one, because the page may still be loading it. */
async function look(): Promise<void> {
  const content = await readActiveTab();
  if (content.kind === "reports") {
    showReports(content.reports, content.chatUrl);
    return;
  }
  if (content.kind === "running") showNotice("running");
  else if (content.kind === "unreadable") showNotice("unreadable", "unreadableHint");
  else showNotice("noReport", "noReportHint");
  if (!content.final) setTimeout(start, RETRY_MS);
}

function start(): void {
  look().catch((error: unknown) => {
    console.error(error);
    showNotice("failed");
  });
}

async function askAccess(): Promise<void> {
  if (await chrome.permissions.request({ origins: ORIGINS })) start();
}

async function main(): Promise<void> {
  translatePage();
  showNotice("reading");
  const [options, allowed] = await Promise.all([
    loadOptions(),
    chrome.permissions.contains({ origins: ORIGINS }),
  ]);
  showOptions(options);
  if (allowed) {
    start();
    return;
  }
  showNotice("access");
  ui.allow.addEventListener("click", () => {
    void askAccess();
  });
}

void main();
