import type { Options } from "../../src/markdown.ts";
import { convert, fileHtml, frameOf, reportOf } from "./render.ts";
import { REPORTS } from "./reports.ts";

document.documentElement.classList.add("js");

const find = (selector: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(selector);

const citeOf = (event: Event): string | null =>
  (event.target instanceof Element &&
    event.target.closest<HTMLElement>("[data-cite]")?.dataset["cite"]) ||
  null;

/** Points at the same citation in both files. */
function startFollowing(demo: HTMLElement): void {
  const show = (cite: string | null): void => {
    for (const element of demo.querySelectorAll<HTMLElement>("[data-cite]")) {
      element.classList.toggle("on", cite !== null && element.dataset["cite"] === cite);
    }
  };
  demo.addEventListener("pointerover", (event) => show(citeOf(event)));
  demo.addEventListener("pointerleave", () => show(null));
}

function startDemo(): void {
  const demo = find(".demo");
  const after = find("#after");
  const place = find("#popup");
  const languages = find("#popup-language");
  const state = REPORTS[demo?.dataset["locale"] ?? ""];
  if (!demo || !after || !place || !(languages instanceof HTMLSelectElement) || !state) return;

  const report = reportOf(state);
  const popup = document.createElement("iframe");
  popup.title = "Citedown";
  popup.width = "320";
  window.citedown = {
    frame: frameOf(state),
    options: { links: "inline", header: true },
    change(options: Options) {
      this.options = options;
      after.innerHTML = fileHtml(convert(report, options));
    },
    resize(height: number) {
      popup.style.height = `${height}px`;
    },
  };
  const open = (): void => {
    popup.src = `/popup/${languages.value}.html`;
  };
  languages.addEventListener("change", open);
  open();
  place.replaceChildren(popup);
  startFollowing(demo);
}

startDemo();
