/** Real public reports, and how to read them the way the extension does. */
import { toMarkdown } from "../../src/markdown.ts";
import { type RawFrame, readShared } from "../../src/reader.ts";
import { parseFrame, type Report } from "../../src/report.ts";
import { sharedPath } from "../../src/tab.ts";
import { CHAT, INLINE } from "../helpers.ts";
import list from "./list.json";

export interface Counts {
  sources: number;
  missing: number;
}

export const LIST: { name: string; link: string; found: string; why: string; reports: Counts[] }[] =
  list;

export async function readAnswer(answer: () => Promise<Response>): Promise<Report[]> {
  const real = globalThis.fetch;
  let frames: RawFrame[];
  try {
    globalThis.fetch = Object.assign(answer, { preconnect: real.preconnect });
    frames = await readShared("/shared");
  } finally {
    globalThis.fetch = real;
  }
  return frames.map((raw) => {
    const frame = parseFrame(raw);
    if (frame.kind !== "report") throw new Error(`Got "${frame.kind}" instead of a report`);
    return frame.report;
  });
}

export const count = (reports: Report[]): Counts[] =>
  reports.map((report) => {
    const { sources, missing } = toMarkdown(report, INLINE, CHAT);
    return { sources, missing };
  });

export function download(link: string): Promise<Response> {
  const path = sharedPath(link);
  if (path === null) throw new Error(`${link} isn't a shared link`);
  return fetch(new URL(path, "https://chatgpt.com"));
}
