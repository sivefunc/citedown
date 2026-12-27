/** How the two files look on the page. The build uses it to write them, and the page to change them. */
import type { Options } from "../../src/markdown.ts";
import { toMarkdown } from "../../src/markdown.ts";
import type { RawFrame } from "../../src/reader.ts";
import { MARK, parseFrame, type Report } from "../../src/report.ts";
import type { WidgetState } from "../../test/made-up.ts";

export const CHAT = "https://chatgpt.com/c/…";

export const frameOf = ({ report_message: message }: WidgetState): RawFrame => ({
  open: true,
  planTitle: null,
  createdAt: message.create_time,
  text: message.content.parts[0],
  references: message.metadata.content_references,
  unreadable: false,
});

export function reportOf(state: WidgetState): Report {
  const frame = parseFrame(frameOf(state));
  if (frame.kind !== "report") throw new Error("The page's report can't be read");
  return frame.report;
}

export const escapeHtml = (text: string): string =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

/** ChatGPT's private characters have no shape. Most editors draw an empty box. */
export const codeHtml = (mark: string): string =>
  escapeHtml(mark).replaceAll(/[\uE000-\uF8FF]/g, '<i class="box-char"></i>');

/** The text as ChatGPT keeps it, with each code marked. */
export function rawHtml(text: string): string {
  let html = "";
  let end = 0;
  let index = 0;
  for (const match of text.matchAll(MARK)) {
    const [whole, space = "", mark = ""] = match;
    html += `${escapeHtml(text.slice(end, match.index) + space)}<span class="cite" data-cite="${index}">${codeHtml(mark)}</span>`;
    end = match.index + whole.length;
    index += 1;
  }
  return html + escapeHtml(text.slice(end));
}

const LINKS = /\((?:\[\d+\]\([^)\s]+\)(?:, )?)+\)|(?:\[\^\d+\](?!: ))+|\([^()\s]+\\?_\d{4}\.pdf\)/g;

/** The file Citedown writes, with each citation marked. */
export function fileHtml(markdown: string): string {
  let html = "";
  let end = 0;
  let index = 0;
  for (const match of markdown.matchAll(LINKS)) {
    html += `${escapeHtml(markdown.slice(end, match.index))}<span class="cite" data-cite="${index}">${escapeHtml(match[0])}</span>`;
    end = match.index + match[0].length;
    index += 1;
  }
  return html + escapeHtml(markdown.slice(end));
}

export const convert = (report: Report, options: Options): string =>
  toMarkdown(report, options, CHAT).markdown;
