import { type RawFrame, readFrame, readShared } from "./reader.ts";
import { parseFrame, type Report } from "./report.ts";

export const ORIGINS = ["https://chatgpt.com/*", "https://*.web-sandbox.oaiusercontent.com/*"];

export type TabContent =
  | { kind: "reports"; reports: Report[]; chatUrl: string }
  /** `final` when looking again won't change anything. */
  | { kind: "none" | "running" | "unreadable"; final: boolean };

/** Where ChatGPT keeps what a shared page shows, or `null` if the page isn't a shared one. */
export function sharedPath(url: string): string | null {
  const [, kind, id] = /^\/(s|share)\/([\w-]+)\/?$/.exec(new URL(url).pathname) ?? [];
  if (!id) return null;
  return kind === "s" ? `/backend-api/share/post/resolve/${id}` : `/backend-api/share/${id}`;
}

async function readFrames(tabId: number, shared: string | null): Promise<(RawFrame | null)[]> {
  if (shared === null) {
    const results = await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      world: "MAIN",
      func: readFrame,
    });
    return results.map(({ result }) => result ?? null);
  }
  const [page] = await chrome.scripting.executeScript({
    target: { tabId },
    world: "MAIN",
    func: readShared,
    args: [shared],
  });
  return page?.result ?? [];
}

/** Reads every report in the active tab, the open one first. */
export async function readActiveTab(): Promise<TabContent> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined || !tab.url?.startsWith("https://chatgpt.com/")) {
    return { kind: "none", final: false };
  }

  const shared = sharedPath(tab.url);
  const raw = await readFrames(tab.id, shared);
  const frames = raw.flatMap((frame) => (frame ? [parseFrame(frame)] : []));
  const reports = frames.flatMap((frame) => (frame.kind === "report" ? [frame.report] : []));
  if (reports.length > 0) {
    reports.sort((left, right) => Number(right.open) - Number(left.open));
    return { kind: "reports", reports, chatUrl: tab.url };
  }
  const final = shared !== null;
  if (frames.some((frame) => frame.kind === "running")) return { kind: "running", final };
  return { kind: frames.length > 0 ? "unreadable" : "none", final };
}
