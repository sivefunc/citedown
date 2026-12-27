import { readFrame } from "./reader.ts";
import { type Frame, parseFrame, type Report } from "./report.ts";

export const ORIGINS = ["https://chatgpt.com/*", "https://*.web-sandbox.oaiusercontent.com/*"];

export type TabContent =
  | { kind: "reports"; reports: Report[]; chatUrl: string }
  | { kind: "none" | "running" | "unreadable" };

/** Reads every report in the active tab, the open one first. */
export async function readActiveTab(): Promise<TabContent> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined || !tab.url?.startsWith("https://chatgpt.com/"))
    return { kind: "none" };

  const results = await chrome.scripting.executeScript({
    target: { tabId: tab.id, allFrames: true },
    world: "MAIN",
    func: readFrame,
  });
  const frames: Frame[] = [];
  for (const { result } of results) if (result) frames.push(parseFrame(result));

  const reports = frames.flatMap((frame) => (frame.kind === "report" ? [frame.report] : []));
  if (reports.length > 0) {
    reports.sort((left, right) => Number(right.open) - Number(left.open));
    return { kind: "reports", reports, chatUrl: tab.url };
  }
  if (frames.some((frame) => frame.kind === "running")) return { kind: "running" };
  return { kind: frames.length > 0 ? "unreadable" : "none" };
}
