/** Made-up reports with the same structure as the data ChatGPT puts in its report frames. */

export const mark = (...ids: string[]): string => `\uE200cite\uE202${ids.join("\uE202")}\uE201`;

const page = (title: string, url: string, supporting: object[] = []): object => ({
  title,
  url,
  attribution: "example.com",
  snippet: "Made-up text.",
  supporting_websites: supporting,
});

export const webpages = (matched: string, ...items: object[]): object => ({
  matched_text: matched,
  type: "grouped_webpages",
  alt: "([example.com](https://example.com))",
  items,
  status: "done",
});

export interface WidgetState {
  report_message: {
    create_time: number;
    content: { parts: string[] };
    metadata: { content_references: object[] };
  };
}

export function widgetState(
  text: string,
  references: object[],
  title = "Plan title",
): WidgetState & Record<string, unknown> {
  return {
    plan: { plan_id: "plan", version: 1, title, steps: [] },
    status: "completed",
    research_started_at: "2026-12-01T10:00:00Z",
    report_message: {
      create_time: Date.UTC(2026, 11, 1, 12) / 1000,
      content: { parts: [text] },
      metadata: { content_references: references },
    },
  };
}

const COUNTS = mark("turn1search1", "turn1search2");
const COST = mark("turn1search3");
const SURVEY = "\uE200filecite\uE202turn1file0\uE201";
const LOST = mark("turn9search9");

export const LANES = widgetState(
  `# Bike lanes in mid-size cities

Protected lanes raised weekday trips in every city studied. ${COUNTS}

## Costs

| City | Cost per km |
| --- | --- |
| Northport | 240,000 ${COST} |
| Eastvale | 310,000 ${COUNTS} |

Demand follows \\(d = kx^2\\), and the yearly cost is:

\\[
C = \\frac{n}{y}
\\]

The residents' survey agrees. ${SURVEY} One claim has no source. ${LOST}

\`\`\`python
pattern = r"\\[a-z\\]"
\`\`\`
`,
  [
    webpages(
      COUNTS,
      page("Counting bikes", "https://example.com/counts?utm_source=chatgpt.com", [
        page("Counts [2025]", "https://example.org/counts?year=2025&utm_source=chatgpt.com"),
      ]),
    ),
    webpages(COST, page("Lane costs", "https://example.com/costs_(2025)")),
    { matched_text: SURVEY, type: "file", name: "survey_2025.pdf", id: "file-0" },
    { matched_text: " ", type: "sources_footnote", sources: [], alt: "" },
  ],
);

export const BUSES = widgetState(
  `# Night buses: who rides them\n\nMost riders work shifts. ${COST}\n`,
  [webpages(COST, page("Night riders", "https://example.com/night"))],
);

export const RUNNING = {
  plan: { plan_id: "plan", version: 1, title: "Night buses", steps: [] },
  status: "researching",
  research_started_at: "2026-12-01T10:00:00Z",
};
