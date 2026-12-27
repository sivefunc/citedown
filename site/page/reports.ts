/** The made-up report of each version of the page. */
import { report, type WidgetState } from "../../test/made-up.ts";

const source = (title: string, address: string): { title: string; url: string } => ({
  title,
  url: `https://${address}?utm_source=chatgpt.com`,
});

const COUNTS = source("Counting bikes, year by year", "counts.example.org/2025");
const STREETS = source("Twelve streets, before and after", "streets.example.com/twelve");
const RIDERS = source("Who started riding", "example.net/riders");

const SHADE = source("Sombra y rendimiento", "cafe.example.org/sombra");
const SOIL = source("Suelos de ladera", "suelos.example.com/laderas");
const TREES = source("Árboles que dan buena sombra", "example.net/arboles");

const DRIP = source("滴灌试验", "tea.example.org/drip");
const COST = source("灌溉成本比较", "farm.example.com/cost");
const SPRING = source("春季管理", "example.net/spring");

export const REPORTS: Record<string, WidgetState> = {
  en: report(
    (draft) => `# Bike lanes in mid-size cities

Protected lanes raised weekday trips in every city studied. ${draft.cite(COUNTS, STREETS)} Half of the new riders used to drive. ${draft.cite(RIDERS)} At night, nothing changed. ${draft.cite(COUNTS)}

## Costs

| City | Cost per km |
| --- | --- |
| Northport | 240,000 ${draft.cite(STREETS)} |
| Eastvale | 310,000 ${draft.cite(STREETS, RIDERS)} |

Demand follows \\(d = kx^2\\). The residents' survey agrees. ${draft.file("survey_2025.pdf")}
`,
  ),
  es: report(
    (draft) => `# Café de sombra en laderas húmedas

La sombra moderada protege el suelo sin bajar la cosecha. ${draft.cite(SHADE, SOIL)} Los árboles altos dan el mejor resultado. ${draft.cite(TREES)} La sombra total no conviene. ${draft.cite(SHADE)}

## Costos

| Sombra | Costo por planta |
| --- | --- |
| 30 % | 5,20 ${draft.cite(TREES)} |
| 40 % | 6,80 ${draft.cite(TREES, SOIL)} |

El rendimiento sigue \\(r = a - bx^2\\). El cuaderno de campo coincide. ${draft.file("cuaderno_2025.pdf")}
`,
  ),
  "zh-CN": report(
    (draft) => `# 高山茶园的灌溉方式

滴灌比喷灌节水约三成。${draft.cite(DRIP, COST)}春季每周灌溉两次即可。${draft.cite(SPRING)}夏季则需要每天一次。${draft.cite(DRIP)}

## 成本

| 方式 | 每亩成本 |
| --- | --- |
| 滴灌 | 820 ${draft.cite(COST)} |
| 喷灌 | 460 ${draft.cite(COST, SPRING)} |

水量按 \\(V = 0.8A\\) 计算。田间记录也得出同样的结论。${draft.file("记录_2025.pdf")}
`,
  ),
};
