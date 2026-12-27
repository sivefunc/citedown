import { describe, expect, test } from "bun:test";

import { fileName, toMarkdown } from "../src/markdown.ts";
import { CHAT, FOOTNOTES, INLINE, toReport } from "./helpers.ts";
import { LANES, mark, webpages, widgetState } from "./made-up.ts";

const convert = (text: string, references: object[] = [], options = INLINE): string =>
  toMarkdown(toReport(widgetState(text, references)), options, CHAT).markdown;

const A = mark("cite", "a");
const B = mark("cite", "b");
const REFERENCES = [
  webpages(A, { title: "Page A", url: "https://example.com/a" }),
  webpages(
    B,
    { title: "Page B", url: "https://example.com/b" },
    { title: "Page A", url: "https://example.com/a" },
  ),
];

describe("citations", () => {
  test("are numbered by first appearance, and a source keeps its number", () => {
    expect(convert(`One. ${B} Two. ${A} Three. ${B}`, REFERENCES)).toBe(
      "One. ([1](https://example.com/b), [2](https://example.com/a)) Two. ([2](https://example.com/a)) Three. ([1](https://example.com/b), [2](https://example.com/a))\n",
    );
  });

  test("as footnotes sit against the text and are listed once", () => {
    expect(convert(`One. ${B} Two. ${A}`, REFERENCES, FOOTNOTES)).toBe(
      "One.[^1][^2] Two.[^2]\n\n[^1]: [Page B](https://example.com/b)\n[^2]: [Page A](https://example.com/a)\n",
    );
  });

  test("without a source are left out and counted", () => {
    const { markdown, missing } = toMarkdown(
      toReport(widgetState(`One. ${A} Two. ${mark("cite", "x")} Three.`, REFERENCES)),
      INLINE,
      CHAT,
    );
    expect(markdown).toBe("One. ([1](https://example.com/a)) Two. Three.\n");
    expect(missing).toBe(1);
  });

  test("that ChatGPT hides are left out without a warning", () => {
    const hidden = "【4†L1-L2】";
    const report = toReport(
      widgetState(`One.${hidden} Two.`, [{ matched_text: hidden, type: "hidden" }]),
    );
    expect(toMarkdown(report, INLINE, CHAT)).toMatchObject({ markdown: "One. Two.\n", missing: 0 });
  });

  test.each(["【note】", "【†】", "【source†lines】", "【心】"])(
    "aren't confused with %p",
    (text) => {
      expect(convert(`One ${text} two.`)).toBe(`One ${text} two.\n`);
    },
  );

  test("in the older bracket style work too", () => {
    const old = "【12†L3-L9】";
    expect(
      convert(`Done.${old}`, [webpages(old, { title: "A", url: "https://example.com/a" })]),
    ).toBe("Done. ([1](https://example.com/a))\n");
  });

  test("get a space only where the language uses one, and never at the start of a line", () => {
    const link = "([1](https://example.com/a))";
    expect(convert(`One.${A}`, REFERENCES)).toBe(`One. ${link}\n`);
    expect(convert(`节水三成。${A}不过`, REFERENCES)).toBe(`节水三成。${link}不过\n`);
    expect(convert(`One.\n${A}`, REFERENCES)).toBe(`One.\n${link}\n`);
    expect(
      convert(`One.\n\n${mark("entity", "n")} grew.`, [
        { matched_text: mark("entity", "n"), type: "entity", name: "Northport" },
      ]),
    ).toBe("One.\n\nNorthport grew.\n");
  });

  test("in a row are kept apart", () => {
    const [old, older] = ["【3†L1-L2】", "【4†L5-L6】"];
    const references = [
      ...REFERENCES,
      webpages(old, { title: "C", url: "https://example.com/c" }),
      webpages(older, { title: "D", url: "https://example.com/d" }),
    ];
    expect(convert(`One.${old}${older}`, references)).toBe(
      "One. ([1](https://example.com/c)) ([2](https://example.com/d))\n",
    );
    expect(convert(`One.${A}${B}`, references)).toBe(
      "One. ([1](https://example.com/a)) ([2](https://example.com/b), [1](https://example.com/a))\n",
    );
  });

  test("to a file show its name and leave the numbers to the links", () => {
    const file = mark("filecite", "f");
    const references = [...REFERENCES, { matched_text: file, type: "file", name: "plan [v2].pdf" }];
    const { markdown, sources } = toMarkdown(
      toReport(widgetState(`One. ${file} Two. ${A}`, references)),
      INLINE,
      CHAT,
    );
    expect(markdown).toBe("One. (plan \\[v2\\].pdf) Two. ([1](https://example.com/a))\n");
    expect(sources).toBe(2);
  });

  test("add no list of footnotes when there are none", () => {
    expect(convert("Plain.", [], FOOTNOTES)).toBe("Plain.\n");
  });
});

describe("formulas", () => {
  test.each([
    [String.raw`So \(x\) and \( y^2 \).`, "So $x$ and $y^2$."],
    [String.raw`\[ x = 1 \]`, "$$x = 1$$"],
    ["\\[\nx = 1\n\\]", "$$\nx = 1\n$$"],
    [String.raw`\[ a \\[4pt] b \]`, String.raw`$$a \\[4pt] b$$`],
    [String.raw`\[1 - 2\]`, "$$1 - 2$$"],
    [String.raw`See \[note\].`, String.raw`See \[note\].`],
    ["From $5 to $7.", "From $5 to $7."],
    [String.raw`Open \( only.`, String.raw`Open \( only.`],
  ])("%p", (input, output) => {
    expect(convert(input)).toBe(`${output}\n`);
  });
});

describe("code", () => {
  test.each([
    ["inline", "Use `\\(x\\)` here."],
    ["inline with ticks inside", "Use ``a ` \\(x\\)`` here."],
    ["a block", "```js\n\\[x = 1\\]\n\n\n\n// end\n```"],
    ["a block with tildes", "~~~\n\\(x\\)\n```\n~~~"],
    ["a block in a list", "- Item\n\n  ```\n  \\(x\\)\n  ```"],
    ["a block in a quote", "> ```\n> \\(x\\)\n> ```"],
  ])("%s stays as it is", (_name, code) => {
    expect(convert(code)).toBe(`${code}\n`);
  });

  test.each(["inline", "footnotes"] as const)(
    "with a citation inside gets its address (%s)",
    (links) => {
      const file = mark("filecite", "f");
      const references = [...REFERENCES, { matched_text: file, type: "file", name: "plan.pdf" }];
      const text = `\`\`\`js\nlimit = 90; // adults${B}\nrate = 2; // ${file}\n\`\`\``;
      const report = toReport(widgetState(text, references));
      expect(toMarkdown(report, { links, header: false }, CHAT)).toMatchObject({
        markdown:
          "```js\nlimit = 90; // adults (https://example.com/b, https://example.com/a)\nrate = 2; // (plan.pdf)\n```\n",
        sources: 3,
      });
    },
  );

  test("ends where it should, so the text after it is converted", () => {
    expect(convert(`\`\`\`\n\\(x\\)\n\`\`\`\n\n\\(y\\) ${A}`, REFERENCES)).toBe(
      "```\n\\(x\\)\n```\n\n$y$ ([1](https://example.com/a))\n",
    );
  });
});

const header = (state = LANES): string =>
  toMarkdown(toReport(state), { links: "inline", header: true }, CHAT).markdown.split("\n\n")[0] ??
  "";

test("a code block left open is closed, so the footnotes stay out of it", () => {
  expect(convert(`One. ${A}\n\n\`\`\`sh\n\\(x\\)\n`, REFERENCES, FOOTNOTES)).toBe(
    "One.[^1]\n\n```sh\n\\(x\\)\n```\n\n[^1]: [Page A](https://example.com/a)\n",
  );
});

describe("the file", () => {
  test("starts with a header when asked", () => {
    expect(header()).toBe(
      `---\ntitle: "Bike lanes in mid-size cities"\ndate: 2026-12-01\nsource: ${CHAT}\n---`,
    );
  });

  test("has a header that survives quotes in the title", () => {
    expect(header(widgetState('# The "quiet": a study'))).toContain(
      String.raw`title: "The \"quiet\": a study"`,
    );
  });

  test("uses the same line endings throughout", () => {
    expect(convert("# A\r\n\r\nB\r\n")).toBe("# A\n\nB\n");
  });

  test.each([
    ["Costs: 2025/2026?", "Costs 2025 2026.md"],
    ["..hidden.", "hidden.md"],
    ["~temp", "temp.md"],
    ["???", "report.md"],
    ["CON", "report CON.md"],
    ["Tab\tand\nline", "Tab and line.md"],
    ["Café de sombra", "Café de sombra.md"],
    ["高山茶园", "高山茶园.md"],
    ["تجميع المياه", "تجميع المياه.md"],
    ["🚲".repeat(200), `${"🚲".repeat(120)}.md`],
  ])("is named after %p", (title, name) => {
    expect(fileName(title)).toBe(name);
  });
});

describe("the word count", () => {
  test.each([
    ["Don't count 3,200 twice.", 4],
    [`A mark ${A} is not a word.`, 6],
    ["", 0],
  ])("%p", (text, words) => {
    const report = { ...toReport(LANES), text };
    expect(toMarkdown(report, INLINE, CHAT).words).toBe(words);
  });

  test("works in languages without spaces", () => {
    const report = { ...toReport(LANES), text: "滴灌比喷灌节水约三成" };
    expect(toMarkdown(report, INLINE, CHAT).words).toBeGreaterThan(3);
  });
});
