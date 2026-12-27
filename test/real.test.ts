/**
 * Disguised copies of real public reports: the structure is real, what they say is random. See
 * test/real/list.json for where each one comes from and what it's good for.
 */
import { describe, expect, test } from "bun:test";

import { fileName, toMarkdown } from "../src/markdown.ts";
import { MARK, type Report } from "../src/report.ts";
import { CHAT, FOOTNOTES, INLINE } from "./helpers.ts";
import { Disguise } from "./real/disguise.ts";
import { count, LIST, readAnswer } from "./real/reports.ts";

const load = async (name: string): Promise<Report[]> => {
  const text = await Bun.file(`${import.meta.dir}/real/${name}.json`).text();
  return readAnswer(() => Promise.resolve(new Response(text)));
};

/** What's left of a text without its citations, spaces or formulas' delimiters. */
const bare = (text: string): string =>
  text.replaceAll(/\\\[|\\\]|\\\(|\\\)|\$/g, "").replaceAll(/[\s`~]+/g, "");

/** Replaces each citation by what a reader would see, without using any of the converter's code. */
function withoutMarks(report: Report): string {
  let { text } = report;
  for (const [mark, citation] of report.citations) {
    text = text.replaceAll(mark, citation.kind === "text" ? citation.text : "");
  }
  return text.replaceAll(new RegExp(MARK.source, "g"), "");
}

const ADDRESS = String.raw`https?:\/\/[^\s)]+`;
const withoutLinks = (markdown: string): string =>
  markdown
    .replaceAll(new RegExp(String.raw`\((?:\[\d+\]\(${ADDRESS}\)(?:, )?)+\)`, "g"), "")
    .replaceAll(new RegExp(String.raw` \((?:${ADDRESS}(?:, )?)+\)`, "g"), "");

describe.each(LIST)("$name", ({ name, reports }) => {
  test("has as many sources as the original", async () => {
    expect(count(await load(name))).toEqual(reports);
  });

  test("keeps every address, and no private marks", async () => {
    for (const report of await load(name)) {
      const { markdown } = toMarkdown(report, INLINE, CHAT);
      expect(markdown).not.toMatch(/[\uE000-\uF8FF]|【\d+†/);
      for (const [mark, citation] of report.citations) {
        if (citation.kind !== "web" || !report.text.includes(mark)) continue;
        for (const { url } of citation.sources) {
          const escaped = url.replaceAll(/[()]/g, (char) => (char === "(" ? "%28" : "%29"));
          expect(markdown).toContain(escaped);
        }
      }
    }
  });

  test("keeps every other word as it was", async () => {
    for (const report of await load(name)) {
      // Files are named in the text, so they are left out of this comparison.
      const citations = new Map([...report.citations].filter(([, { kind }]) => kind !== "file"));
      const { markdown } = toMarkdown({ ...report, citations }, INLINE, CHAT);
      expect(bare(withoutLinks(markdown))).toBe(bare(withoutMarks(report)));
    }
  });

  test("uses each footnote it lists, in order", async () => {
    for (const report of await load(name)) {
      const { markdown } = toMarkdown(report, FOOTNOTES, CHAT);
      const defined = [...markdown.matchAll(/^\[\^(\d+)\]: /gm)].map((match) => Number(match[1]));
      expect(defined).toEqual(Array.from(defined, (_, index) => index + 1));
      const text = markdown.replaceAll(/^\[\^\d+\]: /gm, "");
      const used = new Set([...text.matchAll(/\[\^(\d+)\]/g)].map((match) => Number(match[1])));
      expect([...used].toSorted((left, right) => left - right)).toEqual(defined);
    }
  });

  test("has a usable title", async () => {
    for (const { title } of await load(name)) {
      expect(title).not.toMatch(/[\uE000-\uF8FF†*`]/);
      expect(fileName(title)).toMatch(/^[^\s.].*\.md$/u);
    }
  });
});

const wordsOf = (text: string): string[] => text.toLowerCase().match(/\p{L}{4,}/gu) ?? [];
const shape = (text: string): string =>
  text
    .replaceAll(/https?:\S+/g, "URL")
    .replaceAll(/\S+@\S+?(?=【)|\bmail\b/g, "MAIL")
    .replaceAll(/[a-z]/g, "a")
    .replaceAll(/[A-Z]/g, "A")
    .replaceAll(/\d/g, "1");

describe("the disguise", () => {
  const original =
    "# Harbor plan 2031\n\n- **Marta** wrote to marta@harbor.example.org【3†L1-L2】 on \\(\\frac{a}{b}\\).\n\n```python\nprint('Marta')\n```\nhttps://harbor.example.org/marta?utm_source=chatgpt.com#:~:text=Marta%20wrote";

  test("changes every word, number and address", () => {
    const before = wordsOf(original);
    const kept = wordsOf(new Disguise(original).text(original)).filter((word) =>
      before.includes(word),
    );
    // What belongs to the format, or to every address.
    expect(new Set(kept)).toEqual(
      new Set(["frac", "python", "https", "example", "source", "chatgpt", "text"]),
    );
  });

  test("keeps the structure", () => {
    expect(shape(new Disguise(original).text(original))).toBe(shape(original));
  });

  test("gives the same word the same replacement, and never the same one twice", () => {
    const [first, second] = new Disguise("Harbor Harbor").text("Harbor Harbor").split(" ");
    expect(first).toBe(second);
    const results = new Set(
      Array.from({ length: 20 }, () => new Disguise("Harbor").text("Harbor")),
    );
    expect(results.size).toBeGreaterThan(1);
  });
});
