import { describe, expect, test } from "bun:test";
import { runInNewContext } from "node:vm";

import { type RawFrame, readFrame, readShared } from "../src/reader.ts";
import {
  BUSES,
  FERRIES,
  LANES,
  RUNNING,
  SHARED_CHAT,
  SHARED_POST,
  widgetState,
} from "./made-up.ts";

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

/** Runs it in a page where ChatGPT gives this answer. */
async function readPage(
  status: number,
  answer: unknown,
): Promise<{ asked: string[]; frames: RawFrame[] }> {
  const asked: string[] = [];
  const response = { status, ok: status === 200, json: () => Promise.resolve(answer) };
  const fetch = (path: string): Promise<object> => {
    asked.push(path);
    return Promise.resolve(response);
  };
  const result: unknown = await runInNewContext(
    `(${readShared.toString()})("/shared").then((frames) => JSON.stringify(frames))`,
    { fetch },
  );
  const frames: unknown = JSON.parse(String(result));
  if (!Array.isArray(frames)) throw new Error(`Got ${String(result)}`);
  return {
    asked,
    frames: frames.filter((frame) => isFrame(frame)).filter((frame) => frame !== null),
  };
}
const textOf = ({ report_message: message }: typeof LANES): string | undefined =>
  message.content.parts[0];

describe("readShared", () => {
  test("finds the report in a shared report", async () => {
    const { asked, frames } = await readPage(200, SHARED_POST);
    expect(asked).toEqual(["/shared"]);
    expect(frames.map((frame) => frame.text)).toEqual([textOf(FERRIES)]);
    expect(frames[0]?.createdAt).toBe(FERRIES.report_message.create_time);
    expect(frames[0]?.references).toHaveLength(3);
  });

  test("finds every report in a shared chat once, old and new", async () => {
    const { frames } = await readPage(200, SHARED_CHAT);
    expect(frames.map((frame) => frame.text)).toEqual([textOf(FERRIES), textOf(BUSES)]);
  });

  test("takes the title from the task or the plan, for reports without a heading", async () => {
    const { frames } = await readPage(200, SHARED_CHAT);
    expect(frames.map((frame) => frame.planTitle)).toEqual(["Harbor study", "Plan title"]);
  });

  test("ignores answers from Pro mode", async () => {
    const metadata = { is_async_task_result_message: true, async_task_type: "pro_mode" };
    expect(
      (await readPage(200, { a: { id: "1", content: { parts: ["Hi"] }, metadata } })).frames,
    ).toEqual([]);
  });

  test("finds nothing in a chat without reports, or that is gone", async () => {
    expect((await readPage(200, { mapping: { a: { message: { metadata: {} } } } })).frames).toEqual(
      [],
    );
    expect((await readPage(404, null)).frames).toEqual([]);
  });

  test("says when ChatGPT refuses", async () => {
    expect((await readPage(403, null)).frames).toMatchObject([{ unreadable: true }]);
  });
});
