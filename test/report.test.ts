import { describe, expect, test } from "bun:test";

import type { RawFrame } from "../src/reader.ts";
import { cleanUrl, type Frame, parseFrame } from "../src/report.ts";
import { rawFrame, toReport } from "./helpers.ts";
import { LANES, mark, webpages, widgetState } from "./made-up.ts";

describe("cleanUrl", () => {
  test.each([
    ["https://example.com/?utm_source=chatgpt.com", "https://example.com/"],
    ["https://example.com/?utm_source=chatgpt.com&b=1", "https://example.com/?b=1"],
    ["https://example.com/?b=1&utm_source=chatgpt.com#c", "https://example.com/?b=1#c"],
    ["https://example.com/?b=1&utm_source=chatgpt.com&c=2", "https://example.com/?b=1&c=2"],
    ["https://example.com/?utm_source=chatgpt.com#c", "https://example.com/#c"],
    ["https://example.com/?utm_source=news", "https://example.com/?utm_source=news"],
    ["https://example.com/a#:~:text=lanes", "https://example.com/a#:~:text=lanes"],
    ["http://example.com/", "http://example.com/"],
    ["javascript:alert(1)", ""],
    ["file:///etc/hosts", ""],
    ["https://", ""],
    ["", ""],
    [undefined, ""],
    [42, ""],
  ])("%p", (url, clean) => {
    expect(cleanUrl(url)).toBe(clean);
  });
});

describe("the title", () => {
  test.each([
    ["# Night *buses* and `trams`\n\nText.", "Night buses and trams"],
    ["Intro.\n\n# Later heading #", "Later heading"],
    ["## Only a subheading", "Plan title"],
    ["No heading.", "Plan title"],
  ])("of %p", (text, title) => {
    expect(toReport(widgetState(text)).title).toBe(title);
  });

  test("has names but no citations", () => {
    const [cited, name] = [mark("cite", "a"), mark("entity", "n")];
    const references = [
      webpages(cited, { title: "A", url: "https://example.com/a" }),
      { matched_text: name, type: "entity", name: "Northport" },
    ];
    expect(
      toReport(widgetState(`# Ferries in ${name} ${cited}【4†L1-L2】`, references)).title,
    ).toBe("Ferries in Northport");
  });

  test("has a last resort", () => {
    const frame = parseFrame({ ...rawFrame(widgetState("Text.")), planTitle: null });
    expect(frame.kind === "report" && frame.report.title).toBe("Deep Research");
  });
});

const link = (url: string, title: string): object => ({ kind: "web", sources: [{ url, title }] });

describe("a citation", () => {
  const cited = mark("cite", "a");
  const read = (reference: object): unknown =>
    toReport(widgetState(cited, [{ matched_text: cited, ...reference }])).citations.get(cited);

  test.each([
    [
      "its own address",
      { url: "https://example.com/a", title: "A" },
      link("https://example.com/a", "A"),
    ],
    [
      "a link in its text",
      { alt: "([A](https://example.com/a))" },
      link("https://example.com/a", "A"),
    ],
    ["an unsafe link", { alt: "([A](javascript:x))", items: [{ url: "javascript:x" }] }, undefined],
    ["a file", { type: "file", name: "plan.pdf" }, { kind: "file", name: "plan.pdf" }],
    [
      "an older file",
      { type: "webpage_extended", title: "plan.pdf", url: "file://file-0#:~:text=Harbor" },
      { kind: "file", name: "plan.pdf" },
    ],
    ["nothing ChatGPT shows", { type: "hidden", invalid: true }, { kind: "hidden" }],
    ["an image from a file", { type: "image_inline", clicked_from_url: null }, { kind: "hidden" }],
    ["plain text", { type: "entity", alt: "Northport" }, { kind: "text", text: "Northport" }],
    ["nothing", { type: "entity" }, undefined],
  ])("with %s", (_name, reference, citation) => {
    expect(read(reference)).toEqual(citation);
  });
});

describe("a frame", () => {
  const cases: [Partial<RawFrame>, Frame["kind"]][] = [
    [{}, "report"],
    [{ text: undefined }, "running"],
    [{ text: null }, "unreadable"],
    [{ text: "  \n" }, "unreadable"],
    [{ text: { parts: [] } }, "unreadable"],
    [{ unreadable: true }, "unreadable"],
  ];
  test.each(cases)("with %p is %s", (change, kind) => {
    expect(parseFrame({ ...rawFrame(LANES), ...change }).kind).toBe(kind);
  });

  test("survives whatever ChatGPT changes in the references", () => {
    const junk = [
      null,
      undefined,
      0,
      "text",
      [],
      {},
      [[]],
      { url: 1 },
      [{ url: "https://example.com" }],
    ];
    const matched = mark("cite", "a");
    for (const value of junk) {
      expect(parseFrame({ ...rawFrame(LANES), references: value }).kind).toBe("report");
      for (const key of ["items", "type", "name", "alt", "url", "matched_text"]) {
        const reference = {
          ...webpages(matched, { title: "", url: "https://example.com" }),
          [key]: value,
        };
        expect(parseFrame({ ...rawFrame(LANES), references: [reference] }).kind).toBe("report");
      }
    }
  });

  test("has a date only when ChatGPT gives one", () => {
    expect(toReport(LANES).createdAt?.toISOString()).toBe("2026-12-01T12:00:00.000Z");
    const frame = parseFrame({ ...rawFrame(LANES), createdAt: "yesterday" });
    expect(frame.kind === "report" && frame.report.createdAt).toBeNull();
  });
});
