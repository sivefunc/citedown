/** The parts that talk to the browser, with a stand-in for it. */
import { afterEach, describe, expect, spyOn, test } from "bun:test";

import type { RawFrame } from "../src/reader.ts";
import { saveFile } from "../src/save.ts";
import { readActiveTab, sharedPath, type TabContent } from "../src/tab.ts";
import { CHAT, rawFrame } from "./helpers.ts";
import { BUSES, LANES } from "./made-up.ts";

const setChrome = (chrome: object): void => void Object.assign(globalThis, { chrome });

afterEach(() => {
  Reflect.deleteProperty(globalThis, "chrome");
});

/** A browser whose active tab is at `url` and holds these frames. */
function openTab(url: string | undefined, frames: (RawFrame | null)[]): { reads: number } {
  const calls = { reads: 0 };
  setChrome({
    tabs: { query: () => Promise.resolve([{ id: 7, url }]) },
    scripting: {
      executeScript: () => {
        calls.reads += 1;
        return Promise.resolve(frames.map((result) => ({ result })));
      },
    },
  });
  return calls;
}

describe("readActiveTab", () => {
  const running = { ...rawFrame(LANES), text: undefined };
  const unreadable = { ...rawFrame(LANES), unreadable: true };

  test("puts the open report first and keeps the order of the rest", async () => {
    openTab(CHAT, [null, rawFrame(LANES), null, rawFrame(BUSES, true), rawFrame(LANES)]);
    const content = await readActiveTab();
    expect(content.kind === "reports" && content.reports.map((report) => report.title)).toEqual([
      "Night buses: who rides them",
      "Bike lanes in mid-size cities",
      "Bike lanes in mid-size cities",
    ]);
    expect(content.kind === "reports" && content.chatUrl).toBe(CHAT);
  });

  const cases: [string, (RawFrame | null)[], TabContent["kind"]][] = [
    ["a finished and a running report", [running, rawFrame(LANES)], "reports"],
    ["a running and an unreadable report", [unreadable, running], "running"],
    ["only unreadable reports", [null, unreadable], "unreadable"],
    ["no reports", [null, null], "none"],
  ];
  test.each(cases)("with %s", async (_name, frames, kind) => {
    openTab(CHAT, frames);
    expect((await readActiveTab()).kind).toBe(kind);
  });

  test.each([undefined, "https://example.com/", "https://chatgpt.com.example.com/c/1"])(
    "never touches %p",
    async (url) => {
      const calls = openTab(url, [rawFrame(LANES)]);
      expect((await readActiveTab()).kind).toBe("none");
      expect(calls.reads).toBe(0);
    },
  );
});

const stop = (error: string): object => ({
  id: 3,
  state: { current: "interrupted" },
  error: { current: error },
});

describe("a shared page", () => {
  test.each([
    ["https://chatgpt.com/s/dr_made-up", "/backend-api/share/post/resolve/dr_made-up"],
    ["https://chatgpt.com/share/made-up?a=1", "/backend-api/share/made-up"],
    ["https://chatgpt.com/share/made-up/", "/backend-api/share/made-up"],
    ["https://chatgpt.com/c/made-up", null],
    ["https://chatgpt.com/g/project/c/made-up", null],
    ["https://chatgpt.com/share/../../elsewhere", null],
    ["https://chatgpt.com/", null],
  ])("%p", (url, path) => {
    expect(sharedPath(url)).toBe(path);
  });

  test("is read once, from the page itself and not its frames", async () => {
    const asked: object[] = [];
    setChrome({
      tabs: { query: () => Promise.resolve([{ id: 7, url: "https://chatgpt.com/s/dr_made-up" }]) },
      scripting: {
        executeScript: (injection: object) => {
          asked.push(injection);
          return Promise.resolve([{ result: [] }]);
        },
      },
    });
    expect(await readActiveTab()).toEqual({ kind: "none", final: true });
    expect(asked).toMatchObject([
      { target: { tabId: 7 }, args: ["/backend-api/share/post/resolve/dr_made-up"] },
    ]);
  });
});

describe("saveFile", () => {
  type Listener = (change: object) => void;

  /** `now` is what the download looks like at once. `later` is what the browser reports after. */
  function browser(
    now: object,
    later: object[] = [],
  ): { asked: object[]; listeners: Set<Listener> } {
    const listeners = new Set<Listener>();
    const asked: object[] = [];
    setChrome({
      downloads: {
        download: (options: object) => {
          asked.push(options);
          return Promise.resolve(3);
        },
        search: () => {
          setTimeout(() => {
            for (const change of later) for (const listener of listeners) listener(change);
          }, 1);
          return Promise.resolve([now]);
        },
        onChanged: {
          addListener: (listener: Listener) => listeners.add(listener),
          removeListener: (listener: Listener) => listeners.delete(listener),
        },
      },
    });
    return { asked, listeners };
  }
  const waiting = { state: "in_progress" };

  test("waits until the file is done, then cleans up", async () => {
    const revoke = spyOn(URL, "revokeObjectURL");
    const { asked, listeners } = browser(waiting, [
      { id: 9, state: { current: "interrupted" } },
      { id: 3, state: { current: "complete" } },
    ]);
    expect(await saveFile("Lanes.md", "# Lanes")).toBe(true);
    expect(asked).toMatchObject([{ filename: "Lanes.md", saveAs: false }]);
    expect(listeners.size).toBe(0);
    expect(revoke).toHaveBeenCalledTimes(1);
    revoke.mockRestore();
  });

  test("notices a file that was done at once", async () => {
    browser({ state: "complete" });
    expect(await saveFile("Lanes.md", "# Lanes")).toBe(true);
  });

  test("tells a cancelled download from a failed one", async () => {
    browser(waiting, [stop("USER_CANCELED")]);
    expect(await saveFile("Lanes.md", "# Lanes")).toBe(false);
    browser(waiting, [stop("FILE_NO_SPACE")]);
    await expect(saveFile("Lanes.md", "# Lanes")).rejects.toThrow("FILE_NO_SPACE");
  });
});
