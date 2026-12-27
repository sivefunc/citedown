/**
 * Made-up reports with the same structure as the data ChatGPT puts in its report frames. Every
 * place, number and source is invented, and test/private.test.ts makes sure it stays that way.
 */

export interface WidgetState {
  [key: string]: unknown;
  report_message: {
    create_time: number;
    content: { parts: string[] };
    metadata: { content_references: object[] };
  };
}

export interface Page {
  title: string;
  url: string;
}

export const page = (title: string, path: string): Page => ({
  title,
  url: `https://example.com/${path}?utm_source=chatgpt.com`,
});

export const mark = (kind: string, ...ids: string[]): string =>
  `\uE200${[kind, ...ids].join("\uE202")}\uE201`;

/** Like ChatGPT, the first page is the citation and the rest support it. */
export const webpages = (matched: string, first: Page, ...supporting: Page[]): object => ({
  matched_text: matched,
  start_idx: 0,
  end_idx: matched.length,
  type: "grouped_webpages",
  alt: `([${first.title}](${first.url}))`,
  items: [{ ...first, attribution: "example.com", supporting_websites: supporting }],
  status: "done",
});

export function widgetState(text: string, references: object[] = []): WidgetState {
  return {
    plan: { plan_id: "plan", version: 1, title: "Plan title", steps: [] },
    status: "completed",
    research_started_at: "2026-12-01T10:00:00Z",
    report_message: {
      create_time: Date.UTC(2026, 11, 1, 12) / 1000,
      content: { parts: [text] },
      metadata: {
        content_references: [
          ...references,
          { matched_text: " ", type: "sources_footnote", sources: [], alt: "" },
        ],
      },
    },
  };
}

export const RUNNING = {
  plan: { plan_id: "plan", version: 1, title: "Night buses", steps: [] },
  status: "researching",
  research_started_at: "2026-12-01T10:00:00Z",
};

/** Writes a report and keeps track of what each of its marks points to. */
class Draft {
  readonly references: object[] = [];
  #turn = 0;

  #add(kind: string, reference: object): string {
    this.#turn += 1;
    const matched = mark(kind, `turn${this.#turn}`);
    this.references.push({ matched_text: matched, ...reference });
    return matched;
  }

  cite(first: Page, ...supporting: Page[]): string {
    this.#turn += 1;
    const matched = mark(
      "cite",
      ...[first, ...supporting].map((_, i) => `turn${this.#turn}search${i}`),
    );
    this.references.push(webpages(matched, first, ...supporting));
    return matched;
  }

  file(name: string): string {
    return this.#add("filecite", {
      type: "file",
      name,
      id: "file-0",
      source: "my_files",
      alt: null,
    });
  }

  name(name: string): string {
    return this.#add("entity", { type: "entity", name, alt: name });
  }

  /** A mark ChatGPT sends without saying where it points. */
  lost(): string {
    this.#turn += 1;
    return mark("cite", `turn${this.#turn}search0`);
  }
}

export function report(write: (draft: Draft) => string): WidgetState {
  const draft = new Draft();
  return widgetState(write(draft), draft.references);
}

const COUNTS = page("Counting bikes", "counts");
const YEAR = {
  title: "Counts [2025]",
  url: "https://example.org/counts?year=2025&utm_source=chatgpt.com",
};

export const LANES = report(
  (draft) => `# Bike lanes in mid-size cities

Protected lanes raised weekday trips in every city studied. ${draft.cite(COUNTS, YEAR)}

## Costs

| City | Cost per km |
| --- | --- |
| Northport | 240,000 ${draft.cite({ title: "Lane costs", url: "https://example.com/costs_(2025)" })} |
| Eastvale | 310,000 ${draft.cite(COUNTS, YEAR)} |

Demand follows \\(d = kx^2\\), and the yearly cost is:

\\[
C = \\frac{n}{y}
\\]

The residents' survey agrees. ${draft.file("survey_2025.pdf")} One claim has no source. ${draft.lost()}

\`\`\`python
pattern = r"\\[a-z\\]"
\`\`\`
`,
);

export const BUSES = report(
  (draft) => `# Night buses: who rides them

Most riders work shifts. ${draft.cite(page("Night riders", "night"))}
`,
);

const SHADE = page("Sombra y rendimiento", "sombra");
const SOIL = page("Suelos de ladera", "suelos");

export const COFFEE = report(
  (draft) => `# Café de sombra en laderas húmedas

## Resumen

**Conclusión:** la sombra moderada protege el suelo sin bajar la cosecha. ${draft.cite(SHADE, SOIL)} El costo va de $5 a $7 por planta.

1. **Elegir la sombra.** Entre el 30 % y el 40 %. ${draft.cite(SHADE)}
   - Árboles altos, de hoja pequeña. ${draft.cite(page("Árboles útiles", "árboles"))}
   - Nada de «sombra total».
2. **Medir.** ¿Cada cuánto? Dos veces al año. ${draft.cite(SOIL, SHADE)}

> La señora del vivero lo dice mejor: «sin suelo no hay café». ${draft.cite(SOIL)}
`,
);

export const TEA = report(
  (draft) => `# 高山茶园的灌溉方式

滴灌比喷灌节水约三成。${draft.cite(page("滴灌试验", "drip"))}不过，前期投入更高。${draft.cite(page("成本比较", "cost"), page("滴灌试验", "drip"))}

- 春季：每周两次。${draft.cite(page("春季管理", "spring"))}
- 夏季：每天一次，水量按 \\(V = 0.8A\\) 计算。
`,
);

export const RAIN = report(
  (draft) => `# تجميع مياه الأمطار في المدن الجافة

يكفي سطح واحد لري حديقة صغيرة. ${draft.cite(page("أسطح المدن", "roofs"))}

| الطريقة | الكلفة |
| --- | --- |
| خزان أرضي | مرتفعة ${draft.cite(page("الخزانات", "tanks"), page("أسطح المدن", "roofs"))} |
`,
);

export const QUEUES = report(
  (draft) => `# Comparing two queue designs

Use \`\\(not math\\)\` or \`\`a \`tick\` here\`\` as is. ${draft.cite(page("Queues", "queues"))}

\`\`\`mermaid
flowchart LR
  A[Order] --> B{Ready?}
\`\`\`

~~~text
\\[ not math \\]   [^1]   https://example.com/?utm_source=chatgpt.com



three blank lines stay
~~~

- Wait time is \\( W = \\frac{L}{\\lambda} \\) on average.
- In matrix form: \\[ \\begin{matrix} a \\\\[4pt] b \\end{matrix} \\]

An aside \\[see the notes\\] is not a formula. ${draft.cite(page("Notes", "notes"))}

\`\`\`sh
echo "this block never closes \\(x\\)"
`,
);

export const MARKS = report(
  (draft) => `# Every kind of mark

${draft.name("Northport")} grew fast. ${draft.file("plan (final) [v2].docx")}

${mark("image_group", '{"query":["harbor"]}')}

Odd addresses still work. ${draft.cite({ title: "A | B\nC", url: "https://example.com/a b|c(d)" })} So do untitled pages. ${draft.cite({ title: "", url: "https://example.net/untitled" })}

This one points nowhere safe. ${draft.cite({ title: "Script", url: "javascript:alert(1)" })}
`,
);

const OLD_TEXT = `# Harbor ferries

Ferries carry one in ten commuters.【3†L10-L18】【7†embed_image】 Fares fell in spring.【5†L1-L4】
`;
const OLD_REFERENCES = [
  {
    matched_text: "【3†L10-L18】",
    type: "webpage_extended",
    title: "Ferry counts",
    url: "https://example.com/ferries#:~:text=one%20in%20ten",
  },
  {
    matched_text: "【7†embed_image】",
    type: "image_inline",
    clicked_from_url: "https://example.com/harbor",
    clicked_from_title: "The harbor",
  },
  {
    matched_text: "【5†L1-L4】",
    type: "webpage_extended",
    title: "Fares",
    url: "https://example.com/fares",
  },
];

/** The older kind of report, from before they had their own frame. */
export const FERRIES = widgetState(OLD_TEXT, OLD_REFERENCES);

const ferries = {
  id: "message-1",
  create_time: FERRIES.report_message.create_time,
  content: { content_type: "text", parts: [OLD_TEXT] },
  metadata: {
    is_async_task_result_message: true,
    async_task_type: "research",
    async_task_title: "Harbor study",
    content_references: OLD_REFERENCES,
  },
};
const question = { id: "message-0", content: { parts: ["Who rides?"] }, metadata: {} };

/** What ChatGPT answers for a shared report, /s/dr_…. */
export const SHARED_POST = { post: { attachments: [{ kind: "message", messages: [ferries] }] } };

/** What it answers for a shared chat, /share/…, here with an older and a newer report. */
export const SHARED_CHAT = {
  title: "Shared chat",
  mapping: { a: { message: question }, b: { message: ferries } },
  linear_conversation: [
    { message: question },
    { message: ferries },
    {
      message: {
        id: "message-2",
        metadata: { chatgpt_sdk: { widget_state: JSON.stringify(BUSES) } },
      },
    },
  ],
};

/** The ones with a file in test/expected for each link style. */
export const REPORTS = { LANES, BUSES, COFFEE, TEA, RAIN, QUEUES, MARKS, FERRIES };
