/**
 * Stands in for the browser, so the extension's real popup can run inside the page. It gives the
 * popup the page's report, and tells the page which options are chosen.
 */
import type { Options } from "../../src/markdown.ts";
import type { RawFrame } from "../../src/reader.ts";

export interface Host {
  frame: RawFrame;
  options: Options;
  change(options: Options): void;
  resize(height: number): void;
}

declare global {
  interface Window {
    citedown?: Host;
    messages: Record<string, string>;
    direction: string;
  }
}

const host = window.parent.citedown;
if (!host) throw new Error("This page only works inside the website");

const language = document.documentElement.lang;

/** Long enough for the browser to read the file before the popup lets it go. */
const SAVING_MS = 600;

Object.assign(window, {
  chrome: {
    i18n: {
      getUILanguage: () => language,
      getMessage: (key: string, values: string[] = []) =>
        key === "@@bidi_dir"
          ? window.direction
          : (window.messages[key] ?? "").replace("$1", values[0] ?? ""),
    },
    storage: {
      local: {
        get: () => Promise.resolve(host.options),
        set: (options: Options) => {
          host.change(options);
          return Promise.resolve();
        },
      },
    },
    permissions: { contains: () => Promise.resolve(true) },
    tabs: { query: () => Promise.resolve([{ id: 1, url: "https://chatgpt.com/c/…" }]) },
    scripting: { executeScript: () => Promise.resolve([{ result: host.frame }]) },
    downloads: {
      onChanged: { addListener: () => null, removeListener: () => null },
      download: ({ url, filename }: { url: string; filename: string }) => {
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        link.click();
        return Promise.resolve(1);
      },
      search: async () => {
        await new Promise((resolve) => {
          setTimeout(resolve, SAVING_MS);
        });
        return [{ state: "complete" }];
      },
    },
  },
});

new ResizeObserver(() => host.resize(document.body.offsetHeight)).observe(document.documentElement);
