import type { Options } from "../../src/markdown.ts";
import { removeCodes } from "./clean.ts";
import { frameOf, reportOf, sheetHtml, type View } from "./render.ts";
import { REPORTS } from "./reports.ts";

document.documentElement.classList.add("js");

const find = <T extends Element>(selector: string, type: new () => T): T | null => {
  const element = document.querySelector(selector);
  return element instanceof type ? element : null;
};

function startPipeline(): void {
  const pipeline = find(".pipeline", HTMLElement);
  const before = find("#before", HTMLElement);
  const after = find("#after", HTMLElement);
  const place = find("#popup", HTMLElement);
  const languages = find("#popup-language", HTMLSelectElement);
  const state = REPORTS[pipeline?.dataset["locale"] ?? ""];
  if (!pipeline || !before || !after || !place || !languages || !state) return;

  const report = reportOf(state);
  const views = document.querySelectorAll<HTMLButtonElement>("[data-view]");
  let options: Options = { links: "inline", header: true };
  let view: View = "file";

  const showFile = (): void => {
    after.innerHTML = sheetHtml(report, options, "after", view);
    for (const [index, found] of [...after.querySelectorAll<HTMLElement>(".found")].entries()) {
      found.style.setProperty("--turn", String(index));
    }
  };
  for (const button of views) {
    button.addEventListener("click", () => {
      view = button.dataset["view"] === "notes" ? "notes" : "file";
      for (const other of views) other.ariaPressed = String(other === button);
      before.innerHTML = sheetHtml(report, options, "before", view);
      showFile();
    });
  }

  const popup = document.createElement("iframe");
  popup.title = "Citedown";
  popup.width = "320";
  window.citedown = {
    frame: frameOf(state),
    options,
    change(next: Options) {
      this.options = next;
      options = next;
      showFile();
    },
    resize(height: number) {
      popup.style.height = `${height}px`;
    },
  };
  const open = (): void => {
    popup.src = `/popup/${languages.value}`;
  };
  languages.addEventListener("change", open);
  open();
  place.replaceChildren(popup);
  showFile();
}

function startCleaner(): void {
  const input = find("#codes-in", HTMLTextAreaElement);
  const output = find("#codes-out", HTMLTextAreaElement);
  const total = find("#codes-count", HTMLOutputElement);
  const copy = find("#codes-copy", HTMLButtonElement);
  if (!input || !output || !total || !copy) return;

  const label = copy.textContent;
  input.addEventListener("input", () => {
    const { text, count } = removeCodes(input.value);
    output.value = text;
    total.value = (total.dataset["text"] ?? "").replace("{count}", String(count));
    copy.textContent = label;
  });
  input.addEventListener("focus", () => input.select(), { once: true });
  copy.addEventListener("click", () => {
    void navigator.clipboard.writeText(output.value).then(() => {
      copy.textContent = copy.dataset["done"] ?? label;
      return null;
    });
  });
}

/** The link itself goes to the steps, which are of no use without the file. */
function startDownloads(): void {
  for (const button of document.querySelectorAll<HTMLElement>("[data-download]")) {
    button.addEventListener("click", () => {
      const file = document.createElement("a");
      file.href = button.dataset["download"] ?? "";
      file.click();
    });
  }
}

startPipeline();
startDownloads();
startCleaner();
