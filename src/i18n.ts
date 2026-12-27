import type english from "../locales/en.json";

export type MessageKey = keyof typeof english;

/** The browser picks the language and falls back to English on its own. */
export const t = (key: MessageKey, ...values: string[]): string =>
  chrome.i18n.getMessage(key, values);

export const formatNumber = (value: number): string =>
  value.toLocaleString(chrome.i18n.getUILanguage());

/** Fills every element that has a `data-t` attribute. */
export function translatePage(): void {
  document.documentElement.lang = chrome.i18n.getUILanguage();
  document.documentElement.dir = chrome.i18n.getMessage("@@bidi_dir");
  for (const element of document.querySelectorAll<HTMLElement>("[data-t]")) {
    element.textContent = chrome.i18n.getMessage(element.dataset["t"] ?? "");
  }
}
