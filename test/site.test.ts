/** What the website says about codes, and that every language has all its texts. */
import { describe, expect, test } from "bun:test";

import english from "../site/content/en.json";
import { removeCodes } from "../site/page/clean.ts";
import { notesHtml } from "../site/page/render.ts";
import { mark } from "./made-up.ts";

describe("removeCodes", () => {
  test.each([
    [
      "as ChatGPT writes them",
      `One. ${mark("cite", "turn1search0", "turn1search4")} Two.`,
      "One. Two.",
      1,
    ],
    ["without their private characters", "One. citeturn1search0turn1search4 Two.", "One. Two.", 1],
    ["with something else in their place", "One. cite?turn0view2 Two.", "One. Two.", 1],
    ["for files", "One. fileciteturn0file0", "One.", 1],
    ["from older reports", "One.【12†L3-L9】 Two.【7†embed_image】", "One. Two.", 2],
    ["from copied chats", "One :contentReference[oaicite:3]{index=3}.", "One.", 1],
  ])("removes them %s", (_name, text, clean, count) => {
    expect(removeCodes(text)).toEqual({ text: clean, count });
  });

  test("keeps the names ChatGPT marks", () => {
    const name = mark("entity", '["city","Northport","harbor"]');
    expect(removeCodes(`In ${name} it rains.`)).toEqual({
      text: "In Northport it rains.",
      count: 0,
    });
  });

  test.each(["I cite turnips.", "【note】", "Excited turn0", "a [1](https://example.com)"])(
    "leaves %p as it is",
    (text) => {
      expect(removeCodes(text)).toEqual({ text, count: 0 });
    },
  );
});

/** Where the build puts a number, a name or a link. */
const gaps = (text: string): string[] =>
  text.match(/\{(?:\d|code|name|version|browser|count|several|older)\}/g) ?? [];

test.each(["es", "zh-CN"])(
  "the page in %s has the same texts, with the same gaps",
  async (lang) => {
    const texts: unknown = await Bun.file(`${import.meta.dir}/../site/content/${lang}.json`).json();
    expect(Object.keys(texts ?? {})).toEqual(Object.keys(english));
    for (const [key, original] of Object.entries(english)) {
      const text = String(Reflect.get(texts ?? {}, key));
      expect({ key, gaps: gaps(text).toSorted() }).toEqual({
        key,
        gaps: gaps(original).toSorted(),
      });
      expect(text).not.toContain("—");
    }
  },
);

test("the page can't be made to run what a report says", () => {
  const html = notesHtml(
    '# <img src=x onerror="alert(1)">\n\n[a](https://example.com/"onclick="x)',
  );
  expect(html).not.toMatch(/<img|"onclick/);
});
