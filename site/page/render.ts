/** How a report looks on the page. The build uses it to write the page, and the page to change it. */
import { type Options, toMarkdown } from "../../src/markdown.ts";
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

export const convert = (report: Report, options: Options): string =>
  toMarkdown(report, options, CHAT).markdown;

export const escapeHtml = (text: string): string =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

/** ChatGPT's private characters have no shape. Most programs draw an empty box, or nothing. */
export const codeHtml = (mark: string): string =>
  `<code class="lost">${escapeHtml(mark).replaceAll(/[\uE000-\uF8FF]/g, '<i class="gap"></i>')}</code>`;

const LINKS = /\((?:\[\d+\]\([^)\s]+\)(?:, )?)+\)|(?:\[\^\d+\](?!: ))+|\([^()\s]+\\?_\d{4}\.pdf\)/g;

/** The file itself, with its citations marked. */
export const fileHtml = (markdown: string): string =>
  escapeHtml(markdown)
    .replaceAll(MARK, (_whole, space: string, mark: string) => space + codeHtml(mark))
    .replaceAll(LINKS, (found) => `<span class="found">${found}</span>`);

const inline = (text: string): string =>
  escapeHtml(text)
    .replaceAll(MARK, (_whole, space: string, mark: string) => space + codeHtml(mark))
    .replaceAll(LINKS, (found) => {
      const links = found
        .replaceAll(/\[(\d+)\]\(([^)\s]+)\)/g, '<span class="link" title="$2">$1</span>')
        .replaceAll(/\[\^(\d+)\]/g, '<sup><span class="link">$1</span></sup>');
      return `<span class="found">${links}</span>`;
    })
    .replaceAll(/\[([^\]]+)\]\((https:[^)\s]+)\)/g, '<span class="link" title="$2">$1</span>')
    .replaceAll(
      /\$([^$]+)\$/g,
      (_whole, math: string) => `<i>${math.replaceAll(/\^(\w)/g, "<sup>$1</sup>")}</i>`,
    )
    .replaceAll(/\\([_[\]])/g, "$1");

const row = (line: string, tag: string): string =>
  `<tr>${line
    .split("|")
    .slice(1, -1)
    .map((cell) => `<${tag}>${inline(cell.trim())}</${tag}>`)
    .join("")}</tr>`;

/** The file as a notes program shows it. It knows only the Markdown the page's reports use. */
export function notesHtml(markdown: string): string {
  const [, header, body = ""] = /^(?:---\n([\s\S]*?)\n---\n)?([\s\S]*)$/.exec(markdown) ?? [];
  const properties = (header ?? "")
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [, key = "", value = ""] = /^(\w+): (.*)$/.exec(line) ?? [];
      return `<div><dt>${key}</dt><dd>${escapeHtml(value.replaceAll(/^"|"$/g, ""))}</dd></div>`;
    });
  const blocks = body
    .trim()
    .split("\n\n")
    .map((block) => {
      if (block.startsWith("# ")) return `<h3>${inline(block.slice(2))}</h3>`;
      if (block.startsWith("## ")) return `<h4>${inline(block.slice(3))}</h4>`;
      if (block.startsWith("|")) {
        const [head = "", , ...rows] = block.split("\n");
        return `<table><thead>${row(head, "th")}</thead><tbody>${rows.map((line) => row(line, "td")).join("")}</tbody></table>`;
      }
      if (block.startsWith("[^")) {
        const notes = block
          .split("\n")
          .map((line) => `<li>${inline(line.replace(/^\[\^\d+\]: /, ""))}</li>`);
        return `<ol>${notes.join("")}</ol>`;
      }
      return `<p>${inline(block)}</p>`;
    });
  return (properties.length > 0 ? `<dl>${properties.join("")}</dl>` : "") + blocks.join("\n");
}

export type Side = "before" | "after";
export type View = "notes" | "file";

export function sheetHtml(report: Report, options: Options, side: Side, view: View): string {
  const markdown = side === "before" ? report.text.trim() : convert(report, options).trim();
  return view === "file" ? `<pre>${fileHtml(markdown)}</pre>` : notesHtml(markdown);
}
