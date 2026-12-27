import { type Citation, MARK, type Report } from "./report.ts";

export interface Options {
  links: "inline" | "footnotes";
  /** Start the file with the title, the date and a link to the chat. */
  header: boolean;
}

export interface Output {
  markdown: string;
  sources: number;
  words: number;
  /** Citations ChatGPT gave no source for. They are left out of the file. */
  missing: number;
}

const CODE =
  /^[ \t>]*(`{3,}|~{3,})[^\n]*\n(?:[\s\S]*?(^[ \t>]*\1[`~]*[ \t]*$)|[\s\S]*)|(?<!`)(`+)(?!`)[^\n]*?[^`\n]\3(?!`)/gm;
const NO_SPACES_SCRIPT =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;

/** After these, a citation doesn't need a space before it. */
const NO_SPACE_AFTER =
  /[\s\u3000-\u303F\uFF00-\uFFEF\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]$/u;

/** Except right after another citation. */
const AFTER_MARK = /(?:\uE201|†[^】\n]*】)$/;

/** Changes prose and code separately, and closes a block of code left open. */
function convertParts(
  markdown: string,
  changeProse: (prose: string) => string,
  changeCode: (code: string) => string,
): string {
  let result = "";
  let end = 0;
  for (const match of markdown.matchAll(CODE)) {
    const [code, fence, closing] = match;
    result += changeProse(markdown.slice(end, match.index));
    result += changeCode(fence && closing === undefined ? `${code.trimEnd()}\n${fence}` : code);
    end = match.index + code.length;
  }
  return result + changeProse(markdown.slice(end));
}

/** `\[x\]` and `\(x\)` only render on ChatGPT. `$$x$$` and `$x$` render almost everywhere. */
function fixMath(prose: string): string {
  return prose
    .replaceAll(/(?<!\\)\\\[((?:(?!\n[ \t]*\n)[\s\S])+?)(?<!\\)\\\]/g, (whole, body: string) =>
      /[\\^_=+*/<>{}\n]|\d\s*-/.test(body)
        ? `$$${body.includes("\n") ? body : body.trim()}$$`
        : whole,
    )
    .replaceAll(/(?<!\\)\\\((.+?)(?<!\\)\\\)/g, (_whole, body: string) => `$${body.trim()}$`);
}

const escapeText = (value: string): string => value.replaceAll(/[\\`*_[\]<>|]/g, String.raw`\$&`);
const escapeUrl = (url: string): string =>
  url.replaceAll(/[\s()<>|\\]/g, (char) => `%${char.charCodeAt(0).toString(16).padStart(2, "0")}`);

/** Numbers sources in the order they first appear. */
class Sources {
  readonly #numbers = new Map<string, number>();
  readonly #unnumbered = new Set<string>();
  readonly notes: string[] = [];

  get count(): number {
    let { size } = this.#numbers;
    for (const key of this.#unnumbered) if (!this.#numbers.has(key)) size += 1;
    return size;
  }

  number(key: string, note: string): number {
    const known = this.#numbers.get(key);
    if (known !== undefined) return known;
    const next = this.#numbers.size + 1;
    this.#numbers.set(key, next);
    this.notes.push(`[^${next}]: ${note}`);
    return next;
  }

  /** For what is written out in full: a file's name between the text, or anything inside code. */
  add(key: string): void {
    this.#unnumbered.add(key);
  }
}

type Cited = Extract<Citation, { kind: "web" | "file" }>;

const fileKey = (name: string): string => `file:${name}`;

function writeInline(citation: Cited, sources: Sources): string {
  if (citation.kind === "file") {
    sources.add(fileKey(citation.name));
    return `(${escapeText(citation.name)})`;
  }
  const links = citation.sources.map(
    ({ url }) => `[${sources.number(url, "")}](${escapeUrl(url)})`,
  );
  return `(${links.join(", ")})`;
}

function writeFootnotes(citation: Cited, sources: Sources): string {
  if (citation.kind === "file") {
    return `[^${sources.number(fileKey(citation.name), escapeText(citation.name))}]`;
  }
  return citation.sources
    .map(({ url, title }) => sources.number(url, `[${escapeText(title)}](${escapeUrl(url)})`))
    .map((number) => `[^${number}]`)
    .join("");
}

/** Links don't work inside code, so the addresses go in plain, usually in a comment. */
function writeInCode(citation: Cited, sources: Sources): string {
  if (citation.kind === "file") {
    sources.add(fileKey(citation.name));
    return `(${citation.name})`;
  }
  for (const { url } of citation.sources) sources.add(url);
  return `(${citation.sources.map(({ url }) => escapeUrl(url)).join(", ")})`;
}

function countWords(markdown: string): number {
  const prose = markdown.replaceAll(MARK, " ");
  if (!NO_SPACES_SCRIPT.test(prose)) {
    return prose.match(/[\p{L}\p{N}]+(?:['’.,-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
  }
  let words = 0;
  for (const part of new Intl.Segmenter(undefined, { granularity: "word" }).segment(prose)) {
    if (part.isWordLike) words += 1;
  }
  return words;
}

const pad = (value: number): string => String(value).padStart(2, "0");

function localDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function writeHeader({ title, createdAt }: Report, chatUrl: string): string {
  const date = createdAt ? `date: ${localDate(createdAt)}\n` : "";
  return `---\ntitle: ${JSON.stringify(title)}\n${date}source: ${chatUrl}\n---\n\n`;
}

export function toMarkdown(report: Report, options: Options, chatUrl: string): Output {
  const sources = new Sources();
  let missing = 0;

  const replaceMark = (
    _whole: string,
    space: string,
    mark: string,
    kind: string | undefined,
    offset: number,
    prose: string,
  ): string => {
    const citation = report.citations.get(mark);
    if (!citation) {
      if (kind === undefined || kind.includes("cite")) missing += 1;
      return "";
    }
    if (citation.kind === "hidden") return "";
    if (citation.kind === "text") return space + citation.text;
    if (options.links === "footnotes") return writeFootnotes(citation, sources);
    const before = prose.slice(0, offset);
    const tight = before === "" || (NO_SPACE_AFTER.test(before) && !AFTER_MARK.test(before));
    const gap = space || (tight ? "" : " ");
    return gap + writeInline(citation, sources);
  };
  const replaceInCode = (whole: string, _space: string, mark: string): string => {
    const citation = report.citations.get(mark);
    if (!citation) return whole;
    if (citation.kind === "hidden") return "";
    return ` ${citation.kind === "text" ? citation.text : writeInCode(citation, sources)}`;
  };
  const body = convertParts(
    report.text.replaceAll("\r\n", "\n"),
    (prose) =>
      fixMath(prose)
        .replaceAll(MARK, replaceMark)
        .replaceAll(/\n{3,}/g, "\n\n"),
    (code) => code.replaceAll(MARK, replaceInCode),
  ).trim();

  const notes =
    options.links === "footnotes" && sources.notes.length > 0
      ? `\n\n${sources.notes.join("\n")}`
      : "";
  return {
    markdown: `${options.header ? writeHeader(report, chatUrl) : ""}${body}${notes}\n`,
    sources: sources.count,
    words: countWords(report.text),
    missing,
  };
}

export function fileName(title: string): string {
  const spaced = title.replaceAll(/[\\/:*?"<>|\p{Cc}\p{Cf}]/gu, " ").replaceAll(/\s+/g, " ");
  const safe = (/^.{0,120}/u.exec(spaced)?.[0] ?? "").replaceAll(/^[\s.~]+|[\s.]+$/g, "");
  const reserved = /^(?:con|prn|aux|nul|com\d|lpt\d)$/i.test(safe);
  return `${!safe || reserved ? `report ${safe}`.trim() : safe}.md`;
}
