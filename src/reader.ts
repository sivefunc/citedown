/** What one frame of the tab knows about a report. Values come from the page, so they are untrusted. */
export interface RawFrame {
  open: boolean;
  planTitle: unknown;
  createdAt: unknown;
  /** `undefined` while the research is still running. */
  text: unknown;
  references: unknown;
  /** The frame shows a report, but its data is not where it is expected. */
  unreadable: boolean;
}

/**
 * Runs in every frame of the tab, in the page's own world. ChatGPT hands each report frame its
 * whole state in `window.openai.widgetState`: the original Markdown and a list of every citation.
 *
 * The browser sends this function to the page as text, so it can't use anything outside its body.
 */
// eslint-disable-next-line unicorn/consistent-function-scoping -- its helpers travel with it
export function readFrame(): RawFrame | null {
  type Bag = Record<string, unknown>;
  const isBag = (value: unknown): value is Bag => typeof value === "object" && value !== null;
  const bag = (value: unknown): Bag | null => (isBag(value) ? value : null);

  const host = bag(Reflect.get(window, "openai"));
  const state = bag(host?.["widgetState"]);
  const message = bag(state?.["report_message"]);
  const plan = bag(state?.["plan"]);
  const open = host?.["displayMode"] === "fullscreen";

  if (!message) {
    const running = plan !== null && "research_started_at" in (state ?? {});
    const unreadable = !running && document.querySelector("[data-citation-index]") !== null;
    if (!running && !unreadable) return null;
    return {
      open,
      planTitle: plan?.["title"],
      createdAt: null,
      text: undefined,
      references: [],
      unreadable,
    };
  }

  const parts = bag(message["content"])?.["parts"];
  const references = bag(message["metadata"])?.["content_references"];
  return {
    open,
    planTitle: plan?.["title"],
    createdAt: message["create_time"],
    text: Array.isArray(parts)
      ? parts.filter((part) => typeof part === "string").join("\n\n")
      : null,
    references,
    unreadable: false,
  };
}

/**
 * Runs in a shared report's page, which has no frames: the page asks ChatGPT for the report, and
 * this asks for the same thing. `path` is that address.
 *
 * Like `readFrame`, it can't use anything outside its body.
 */
// eslint-disable-next-line unicorn/consistent-function-scoping -- its helpers travel with it
export async function readShared(path: string): Promise<RawFrame[]> {
  type Bag = Record<string, unknown>;
  const isBag = (value: unknown): value is Bag => typeof value === "object" && value !== null;
  const frame = (message: Bag | null, title?: unknown): RawFrame => {
    const { content, metadata } = message ?? {};
    const parts = isBag(content) ? content["parts"] : null;
    return {
      open: false,
      planTitle: title,
      createdAt: message?.["create_time"],
      text: Array.isArray(parts)
        ? parts.filter((part) => typeof part === "string").join("\n\n")
        : null,
      references: isBag(metadata) ? metadata["content_references"] : null,
      unreadable: message === null,
    };
  };

  const response = await fetch(path);
  if (response.status === 404) return [];
  if (!response.ok) return [frame(null)];

  // A shared chat repeats its messages, so they are kept by id.
  const found = new Map<unknown, RawFrame>();
  const search = (value: unknown): void => {
    if (typeof value === "string") {
      // The state of a report frame travels as text.
      if (value.startsWith("{") && value.includes('"report_message"')) search(JSON.parse(value));
      return;
    }
    if (!isBag(value)) return;
    const { report_message: inFrame, plan, metadata } = value;
    if (isBag(inFrame)) {
      found.set(inFrame["id"], frame(inFrame, isBag(plan) ? plan["title"] : null));
      return;
    }
    // Pro answers carry the same flag, but with another type. The oldest reports have no type.
    const task =
      isBag(metadata) && metadata["is_async_task_result_message"] === true ? metadata : null;
    if (task && (task["async_task_type"] ?? "research") === "research") {
      found.set(value["id"], frame(value, task["async_task_title"]));
      return;
    }
    for (const item of Object.values(value)) search(item);
  };
  search(await response.json());
  return [...found.values()];
}
