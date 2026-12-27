import { describe, expect, test } from "bun:test";
import { runInNewContext } from "node:vm";

import { type RawFrame, readFrame } from "../src/reader.ts";
import { LANES, RUNNING, widgetState } from "./made-up.ts";

const isFrame = (value: unknown): value is RawFrame | null =>
  value === null || (typeof value === "object" && "unreadable" in value);

/** Runs it the way the browser does: as text, in a page that has nothing else of ours. */
function read(openai: unknown, citations = 0): RawFrame | null {
  const document = { querySelector: () => (citations > 0 ? {} : null) };
  const result: unknown = runInNewContext(`JSON.stringify((${readFrame.toString()})())`, {
    window: { openai },
    document,
  });
  const frame: unknown = JSON.parse(String(result));
  if (!isFrame(frame)) throw new Error(`Got ${String(result)}`);
  return frame;
}

const TEXT = LANES.report_message.content.parts[0];

describe("readFrame", () => {
  test("picks up a finished report", () => {
    expect(read({ displayMode: "inline", widgetState: LANES })).toEqual({
      open: false,
      planTitle: "Plan title",
      createdAt: LANES.report_message.create_time,
      text: TEXT,
      references: LANES.report_message.metadata.content_references,
      unreadable: false,
    });
  });

  test("knows which report is open full screen", () => {
    expect(read({ displayMode: "fullscreen", widgetState: LANES })?.open).toBe(true);
  });

  test("joins a report that comes in parts", () => {
    const state = widgetState("One.");
    state.report_message.content.parts.push("Two.");
    expect(read({ widgetState: state })?.text).toBe("One.\n\nTwo.");
  });

  test("tells a running report from one it can't read", () => {
    const running = read({ widgetState: RUNNING });
    expect(running).toMatchObject({ planTitle: "Night buses", unreadable: false });
    expect(running?.text).toBeUndefined();
    expect(read({ widgetState: { changed: true } }, 12)?.unreadable).toBe(true);
    expect(read(undefined, 12)?.unreadable).toBe(true);
    expect(read({ widgetState: { report_message: { content: "changed" } } })?.text).toBeNull();
  });

  test.each([
    ["no app", undefined],
    ["an empty app", {}],
    ["an app that is still loading", { widgetState: null }],
    ["another app", { widgetState: { plan: "gold", items: [1, 2] } }],
  ])("ignores a frame with %s", (_name, openai) => {
    expect(read(openai)).toBeNull();
  });
});
