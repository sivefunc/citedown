import { describe, expect, test } from "bun:test";

import { Glob } from "bun";

import english from "../locales/en.json";

const ROOT = `${import.meta.dir}/..`;
/** Every language the Chrome Web Store accepts. Regional English and es_419 fall back on their own. */
const CODES =
  "ar am bg bn ca cs da de el en es et fa fi fil fr gu he hi hr hu id it ja kn ko lt lv ml mr ms nl no pl pt_BR pt_PT ro ru sk sl sr sv sw ta te th tr uk vi zh_CN zh_TW".split(
    " ",
  );

test("there is one file per language", async () => {
  const files = await Array.fromAsync(new Glob("*.json").scan(`${ROOT}/locales`));
  expect(files.map((file) => file.replace(".json", "")).toSorted()).toEqual(CODES.toSorted());
});

describe.each(CODES)("%s", (code) => {
  test("has every text, with its number, and fits the stores", async () => {
    const messages: unknown = await Bun.file(`${ROOT}/locales/${code}.json`).json();
    expect(Object.keys(messages ?? {})).toEqual(Object.keys(english));
    for (const [key, message] of Object.entries(messages ?? {})) {
      expect(message).toBeString();
      const text = String(message);
      expect(text.trim()).not.toBe("");
      expect(text.includes("$1")).toBe(["sources", "words", "missing"].includes(key));
      if (key === "description") expect(text.length).toBeLessThanOrEqual(132);
    }
  });
});

test("the popup only asks for texts that exist", async () => {
  const html = await Bun.file(`${ROOT}/src/popup/popup.html`).text();
  const used = [...html.matchAll(/data-t="([^"]*)"/g)].map((match) => match[1] ?? "");
  expect(used.length).toBeGreaterThan(0);
  expect(used.filter((key) => !(key in english))).toEqual([]);
});
