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
