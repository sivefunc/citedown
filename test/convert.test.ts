import { describe, expect, test } from "bun:test";

import { fileName, type Options, toMarkdown } from "../src/markdown.ts";
import type { RawFrame } from "../src/reader.ts";
import { cleanUrl, parseFrame, type Report } from "../src/report.ts";
import { LANES, mark, webpages, type WidgetState, widgetState } from "./fixture.ts";

const CHAT = "https://chatgpt.com/c/made-up";
const INLINE: Options = { links: "inline", header: false };
const FOOTNOTES: Options = { links: "footnotes", header: false };

function raw({ report_message: message }: WidgetState): RawFrame {
  return {
    open: true,
    planTitle: "Plan title",
    createdAt: message.create_time,
    text: message.content.parts[0],
    references: message.metadata.content_references,
    unreadable: false,
  };
}

function report(state: WidgetState): Report {
  const frame = parseFrame(raw(state));
  if (frame.kind !== "report") throw new Error(`Got ${frame.kind}`);
  return frame.report;
}

const convert = (text: string, references: object[] = [], options = INLINE): string =>
  toMarkdown(report(widgetState(text, references)), options, CHAT).markdown;

const words = (text: string): number =>
  toMarkdown(report(widgetState(text, [])), INLINE, CHAT).words;

describe("citations", () => {
  test("become numbered links, with the same number for the same source", () => {
    const { markdown, sources, missing } = toMarkdown(report(LANES), INLINE, CHAT);
    const counts = "([1](https://example.com/counts), [2](https://example.org/counts?year=2025))";
    expect(markdown).toContain(`every city studied. ${counts}\n`);
    expect(markdown).toContain(
      "| Northport | 240,000 ([3](https://example.com/costs_%282025%29)) |",
    );
    expect(markdown).toContain(`| Eastvale | 310,000 ${counts} |`);
    expect(markdown).toContain(String.raw`survey agrees. (survey\_2025.pdf) One claim`);
    expect({ sources, missing }).toEqual({ sources: 4, missing: 1 });
  });

  test("become footnotes, listed once at the end", () => {
    const { markdown } = toMarkdown(report(LANES), FOOTNOTES, CHAT);
    expect(markdown).toContain("every city studied.[^1][^2]\n");
    expect(markdown).toEndWith(
      [
        "",
        "[^1]: [Counting bikes](https://example.com/counts)",
        String.raw`[^2]: [Counts \[2025\]](https://example.org/counts?year=2025)`,
        "[^3]: [Lane costs](https://example.com/costs_%282025%29)",
        String.raw`[^4]: survey\_2025.pdf`,
        "",
      ].join("\n"),
    );
  });

  test("leave no private marks behind, even without a source", () => {
    const entity = '\uE200entity\uE202["city","Northport"]\uE201';
    const images = "\uE200image_group\uE202{}\uE201";
    const references = [{ matched_text: entity, type: "entity", name: "Northport" }];
    expect(convert(`In ${entity} it rains.\n\n${images}\n\nEnd ${mark("x")}.`, references)).toBe(
      "In Northport it rains.\n\nEnd.\n",
    );
  });

  test("in the older bracket style are replaced too", () => {
    const old = "【12†L3-L9】";
    const text = convert(`Done.${old}`, [
      webpages(old, { title: "A", url: "https://example.com/a" }),
    ]);
    expect(text).toBe("Done. ([1](https://example.com/a))\n");
  });

  test("never link to anything but web addresses", () => {
    const odd = mark("odd");
    const references = [webpages(odd, { title: "A", url: "javascript:alert(1)" })];
    expect(convert(`Text. ${odd}`, references)).not.toContain("javascript");
  });
});

describe("cleanUrl", () => {
  test.each([
    ["https://a.com/?utm_source=chatgpt.com", "https://a.com/"],
    ["https://a.com/?utm_source=chatgpt.com&b=1", "https://a.com/?b=1"],
    ["https://a.com/?b=1&utm_source=chatgpt.com#c", "https://a.com/?b=1#c"],
    ["https://a.com/?b=1&utm_source=chatgpt.com&c=2", "https://a.com/?b=1&c=2"],
    ["https://a.com/?utm_source=news", "https://a.com/?utm_source=news"],
    ["file:///etc/hosts", ""],
    [undefined, ""],
  ])("%p", (url, expected) => {
    expect(cleanUrl(url)).toBe(expected);
  });
});

describe("formulas", () => {
  test("use dollar signs", () => {
    const { markdown } = toMarkdown(report(LANES), INLINE, CHAT);
    expect(markdown).toContain("Demand follows $d = kx^2$, and");
    expect(markdown).toContain("$$\nC = \\frac{n}{y}\n$$");
    expect(convert(String.raw`\[ \begin{matrix} a \\[4pt] b \end{matrix} \]`)).toBe(
      `${String.raw`$$\begin{matrix} a \\[4pt] b \end{matrix}$$`}\n`,
    );
  });

  test("leave code and plain brackets alone", () => {
    expect(toMarkdown(report(LANES), INLINE, CHAT).markdown).toContain(String.raw`r"\[a-z\]"`);
    expect(convert(String.raw`Use ${"`\\(x\\)`"} here.`)).toBe("Use `\\(x\\)` here.\n");
    expect(convert(String.raw`See \[note\].`)).toBe(`${String.raw`See \[note\].`}\n`);
  });
});

describe("the file", () => {
  test("starts with a header when asked", () => {
    const { markdown } = toMarkdown(report(LANES), { links: "inline", header: true }, CHAT);
    expect(markdown).toStartWith(
      `---\ntitle: "Bike lanes in mid-size cities"\ndate: 2026-12-01\nsource: ${CHAT}\n---\n\n# Bike lanes`,
    );
  });

  test.each([
    ["Costs: 2025/2026?", "Costs 2025 2026.md"],
    ["..hidden.", "hidden.md"],
    ["???", "report.md"],
    ["CON", "report CON.md"],
    ["电池研究", "电池研究.md"],
    ["a".repeat(300), `${"a".repeat(120)}.md`],
  ])("is named after %p", (title, expected) => {
    expect(fileName(title)).toBe(expected);
  });

  test("counts words in languages without spaces", () => {
    expect(words("Don't count 3,200 twice.")).toBe(4);
    expect(words("我们研究电池")).toBeGreaterThan(1);
  });
});

describe("frames", () => {
  test("say when there is nothing to export yet, or nothing readable", () => {
    const frame = raw(LANES);
    expect(parseFrame({ ...frame, text: undefined }).kind).toBe("running");
    expect(parseFrame({ ...frame, text: null }).kind).toBe("unreadable");
    expect(parseFrame({ ...frame, unreadable: true }).kind).toBe("unreadable");
    expect(parseFrame({ ...frame, references: "changed" }).kind).toBe("report");
  });

  test("fall back to the plan's title", () => {
    expect(report(widgetState("No heading.", [])).title).toBe("Plan title");
  });
});

test("a long report converts in well under a frame's worth of waiting", () => {
  const marks = Array.from({ length: 400 }, (_, index) => mark(`turn1search${index}`));
  const text = marks
    .map((cite) => `${"Plain words in a sentence. ".repeat(20)}${cite}`)
    .join("\n\n");
  const references = marks.map((cite, index) =>
    webpages(cite, { title: `Page ${index}`, url: `https://example.com/${index}` }),
  );
  const long = report(widgetState(text, references));
  const start = performance.now();
  expect(toMarkdown(long, FOOTNOTES, CHAT).sources).toBe(400);
  expect(performance.now() - start).toBeLessThan(250);
});
