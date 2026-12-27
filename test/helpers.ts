import type { Options } from "../src/markdown.ts";
import type { RawFrame } from "../src/reader.ts";
import { parseFrame, type Report } from "../src/report.ts";
import type { WidgetState } from "./made-up.ts";

export const CHAT = "https://chatgpt.com/c/made-up";
export const INLINE: Options = { links: "inline", header: false };
export const FOOTNOTES: Options = { links: "footnotes", header: false };

export function rawFrame({ report_message: message }: WidgetState, open = false): RawFrame {
  return {
    open,
    planTitle: "Plan title",
    createdAt: message.create_time,
    text: message.content.parts[0],
    references: message.metadata.content_references,
    unreadable: false,
  };
}

export function toReport(state: WidgetState): Report {
  const frame = parseFrame(rawFrame(state));
  if (frame.kind !== "report") throw new Error(`Expected a report, got "${frame.kind}"`);
  return frame.report;
}
