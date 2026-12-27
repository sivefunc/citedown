/**
 * Whole reports. The files in test/expected are meant to be read: after a change on purpose, run
 * `UPDATE=1 bun run test` and look at what changed in them.
 */
import { describe, expect, test } from "bun:test";

import { toMarkdown } from "../src/markdown.ts";
import { CHAT, FOOTNOTES, INLINE, toReport } from "./helpers.ts";
import { mark, page, REPORTS, webpages, type WidgetState, widgetState } from "./made-up.ts";

const STYLES = { inline: INLINE, footnotes: FOOTNOTES };
const CASES = Object.entries(REPORTS).flatMap(([name, state]) =>
  Object.entries(STYLES).map(([style, options]) => ({ name, style, state, options })),
);

describe.each(CASES)("$name with $style links", ({ name, style, state, options }) => {
  const { markdown } = toMarkdown(toReport(state), options, CHAT);

  test("matches the expected file", async () => {
    const file = Bun.file(`${import.meta.dir}/expected/${name.toLowerCase()}.${style}.md`);
    if (process.env["UPDATE"]) await Bun.write(file, markdown);
    expect(markdown).toBe(await file.text());
  });

  test("has no private marks and no unsafe or tagged links", () => {
    expect(markdown).not.toMatch(/[\uE000-\uF8FF]/);
    const links = [...markdown.matchAll(/\]\(([^)]*)\)/g)].map((match) => match[1] ?? "");
    for (const link of links) {
      expect(link).toStartWith("https://");
      expect(link).not.toContain("utm_source");
      expect(URL.canParse(link)).toBe(true);
    }
  });

  test("defines each footnote it uses, once and in order", () => {
    const text = markdown.replaceAll(/^~~~[\s\S]*?^~~~$/gm, "");
    const defined = [...text.matchAll(/^\[\^(\d+)\]: /gm)].map((match) => Number(match[1]));
    const used = new Set([...text.matchAll(/\[\^(\d+)\](?!:)/g)].map((match) => Number(match[1])));
    expect(defined).toEqual(Array.from(defined, (_, index) => index + 1));
    expect([...used]).toEqual(defined);
  });
});

/** Random numbers that are the same on every run. */
function random(seed: number): (limit: number) => number {
  let state = seed;
  return (limit) => {
    state = (Math.imul(state, 1_103_515_245) + 12_345) >>> 0;
    return Math.floor((state / 2 ** 32) * limit);
  };
}

const SENTENCES = ["Trips went up.", "Los viajes subieron.", "出行量上升。", "ارتفعت الرحلات."];

interface Generated {
  state: WidgetState;
  inline: string;
  footnotes: string;
}

/** Builds a random report and, at the same time, the two files it should become. */
function generate(seed: number): Generated {
  const next = random(seed);
  const numbers = new Map<number, number>();
  const references: object[] = [];
  const texts = {
    input: "# Random report",
    inline: "# Random report",
    footnotes: "# Random report",
  };
  const add = (input: string, inline = input, footnotes = input): void => {
    texts.input += input;
    texts.inline += inline;
    texts.footnotes += footnotes;
  };

  const cite = (space: string): void => {
    const pages = [...new Set(Array.from({ length: 1 + next(3) }, () => next(12)))];
    const matched = mark("cite", `turn${references.length}`);
    const [first = page("", ""), ...rest] = pages.map((id) => ({
      title: `Page ${id}`,
      url: `https://example.com/${id}${next(2) ? "?utm_source=chatgpt.com" : ""}`,
    }));
    references.push(webpages(matched, first, ...rest));
    const cited = pages.map((id) => {
      if (!numbers.has(id)) numbers.set(id, numbers.size + 1);
      return { id, number: numbers.get(id) };
    });
    add(
      `${space}${matched}`,
      `${space}(${cited.map(({ id, number }) => `[${number}](https://example.com/${id})`).join(", ")})`,
      cited.map(({ number }) => `[^${number}]`).join(""),
    );
  };
  const sentence = (): void => {
    const text = SENTENCES[next(SENTENCES.length)] ?? "";
    add(text);
    if (next(3)) cite(text.endsWith("。") ? "" : " ");
  };
  const blocks = [
    () => {
      sentence();
      add(" ");
      sentence();
    },
    () => {
      add("- ");
      sentence();
      add("\n  - ");
      sentence();
    },
    () => {
      add("| City | Trips |\n| --- | --- |\n| Northport | ");
      sentence();
      add(" |");
    },
    () => add("```\nconst mark = /\\[x = 1\\]/;\n\n\n\nconst tag = '[^1]';\n```"),
    () => add("Use `\\(x\\)`, or \\(x\\).", "Use `\\(x\\)`, or $x$.", "Use `\\(x\\)`, or $x$."),
    () => add("## Next part"),
  ];
  for (let count = 3 + next(12); count > 0; count -= 1) {
    add("\n\n");
    blocks[next(blocks.length)]?.();
  }

  const notes = [...numbers].map(([id, n]) => `[^${n}]: [Page ${id}](https://example.com/${id})`);
  return {
    state: widgetState(texts.input, references),
    inline: `${texts.inline}\n`,
    footnotes: `${[texts.footnotes, notes.join("\n")].filter(Boolean).join("\n\n")}\n`,
  };
}

test("500 random reports become exactly what they should", () => {
  for (let seed = 1; seed <= 500; seed += 1) {
    const { state, inline, footnotes } = generate(seed);
    const report = toReport(state);
    expect({ seed, markdown: toMarkdown(report, INLINE, CHAT).markdown }).toEqual({
      seed,
      markdown: inline,
    });
    expect({ seed, markdown: toMarkdown(report, FOOTNOTES, CHAT).markdown }).toEqual({
      seed,
      markdown: footnotes,
    });
  }
});

test("a very long report converts in under a quarter of a second", () => {
  const marks = Array.from({ length: 1000 }, (_, index) => mark("cite", `turn${index}`));
  const text = marks
    .map((cite) => `${"Plain words in a sentence. ".repeat(20)}${cite}`)
    .join("\n\n");
  const references = marks.map((cite, index) =>
    webpages(cite, { title: `Page ${index}`, url: `https://example.com/${index}` }),
  );
  const long = toReport(widgetState(text, references));
  const start = performance.now();
  expect(toMarkdown(long, FOOTNOTES, CHAT).sources).toBe(1000);
  expect(performance.now() - start).toBeLessThan(250);
});
