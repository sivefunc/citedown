import type { RawFrame } from "./reader.ts";

export interface Source {
  url: string;
  title: string;
}

export type Citation =
  | { kind: "web"; sources: Source[] }
  | { kind: "file"; name: string }
  | { kind: "text"; text: string }
  /** ChatGPT doesn't show it either. */
  | { kind: "hidden" };

export interface Report {
  title: string;
  /** ChatGPT's own Markdown, with its private citation marks still in place. */
  text: string;
  /** Citation mark → what it points to. */
  citations: Map<string, Citation>;
  createdAt: Date | null;
  /** Open full screen, so it's the one the user is looking at. */
  open: boolean;
}

export type Frame =
  { kind: "report"; report: Report } | { kind: "running" } | { kind: "unreadable" };

/** ChatGPT's private marks: `cite…` between two private characters, or the older 【1†L2-L3】. */
export const MARK = /([ \t]*)(\uE200([^\uE201\uE202]*)[^\uE201]*\uE201|【\d+†[^】\n]*】)/g;

type Bag = Record<string, unknown>;

const isBag = (value: unknown): value is Bag => typeof value === "object" && value !== null;
const bags = (value: unknown): Bag[] => (Array.isArray(value) ? value.filter(isBag) : []);
const text = (value: unknown): string =>
  typeof value === "string" ? value.replaceAll(/\s+/g, " ").trim() : "";

/** Drops the tag ChatGPT adds to every link. Anything that isn't a web address becomes "". */
export function cleanUrl(value: unknown): string {
  if (typeof value !== "string" || !/^https?:\/\//i.test(value) || !URL.canParse(value)) return "";
  if (!value.includes("utm_source=chatgpt.com")) return value;
  return value.replace(
    /([?&])utm_source=chatgpt\.com(&|(?=#)|$)/,
    (_match, before: string, after: string) => (after === "&" ? before : ""),
  );
}

function webSources(reference: Bag): Source[] {
  const found = new Map<string, Source>();
  for (const item of bags(reference["items"])) {
    for (const page of [item, ...bags(item["supporting_websites"])]) {
      const url = cleanUrl(page["url"]);
      if (url && !found.has(url)) found.set(url, { url, title: text(page["title"]) || url });
    }
  }
  if (found.size > 0) return [...found.values()];

  // Older reports have one address per citation, or the page an image came from. As a last resort,
  // ChatGPT's own text for the citation may have a link: ([Title](address)).
  const [, altTitle, altUrl] = /\[([^\]]*)\]\(([^)\s]+)\)/.exec(text(reference["alt"])) ?? [];
  for (const [address, title] of [
    [reference["url"], reference["title"]],
    [reference["clicked_from_url"], reference["clicked_from_title"]],
    [altUrl, altTitle],
  ]) {
    const url = cleanUrl(address);
    if (url) return [{ url, title: text(title) || url }];
  }
  return [];
}

function parseCitation(reference: Bag): Citation | null {
  const sources = webSources(reference);
  if (sources.length > 0) return { kind: "web", sources };

  const { type, url, title } = reference;
  if (type === "hidden" || type === "image_inline") return { kind: "hidden" };

  // Older reports give an uploaded file's name as the title of a file:// address.
  if (typeof url === "string" && url.startsWith("file:") && text(title)) {
    return { kind: "file", name: text(title) };
  }
  const name = text(reference["name"]) || text(reference["file_name"]);
  if (name && type === "file") return { kind: "file", name };

  const plain = name || text(reference["alt"]);
  return plain && !plain.includes("](") ? { kind: "text", text: plain } : null;
}

function parseCitations(value: unknown): Map<string, Citation> {
  const citations = new Map<string, Citation>();
  for (const reference of bags(value)) {
    const mark = reference["matched_text"];
    if (typeof mark !== "string" || !mark.trim() || citations.has(mark)) continue;
    const citation = parseCitation(reference);
    if (citation) citations.set(mark, citation);
  }
  return citations;
}

/** The first big heading, without its formatting or its citations. */
function findTitle(markdown: string, citations: Map<string, Citation>): string {
  const heading = /^#[ \t]+(.+?)[ \t#]*$/m.exec(markdown)?.[1] ?? "";
  const plain = heading.replaceAll(MARK, (_whole, _space, mark: string) => {
    const citation = citations.get(mark);
    return citation?.kind === "text" ? ` ${citation.text}` : "";
  });
  return text(plain.replaceAll(/[*_`]/g, ""));
}

export function parseFrame(raw: RawFrame): Frame {
  if (raw.unreadable) return { kind: "unreadable" };
  if (raw.text === undefined) return { kind: "running" };
  if (typeof raw.text !== "string" || !raw.text.trim()) return { kind: "unreadable" };

  const citations = parseCitations(raw.references);
  return {
    kind: "report",
    report: {
      title: findTitle(raw.text, citations) || text(raw.planTitle) || "Deep Research",
      text: raw.text,
      citations,
      createdAt: typeof raw.createdAt === "number" ? new Date(raw.createdAt * 1000) : null,
      open: raw.open,
    },
  };
}
