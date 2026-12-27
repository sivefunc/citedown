/** `bun run site`: writes the website in dist/site. The page works without JavaScript too. */
import { cp, mkdir, rm } from "node:fs/promises";

import { Glob } from "bun";

import { fileName } from "../src/markdown.ts";
import type { Citation } from "../src/report.ts";
import { MARK } from "../src/report.ts";
import english from "./content/en.json";
import { codeHtml, convert, escapeHtml, fileHtml, rawHtml, reportOf } from "./page/render.ts";
import { REPORTS } from "./page/reports.ts";

type Text = Record<keyof typeof english, string>;

const ROOT = `${import.meta.dir}/..`;
const OUT = `${ROOT}/dist/site`;
const SITE = "https://citedown.joan.engineer/";
const REPO = "https://github.com/sivefunc/citedown";
/** The address in each store, once it's approved. */
const STORES: Record<"chrome" | "firefox", string | null> = { chrome: null, firefox: null };

const PAGES = [
  { lang: "en", path: "", name: "English", popup: "en", readme: "README.md#install-it" },
  { lang: "es", path: "es/", name: "Español", popup: "es", readme: "README.es.md#cómo-se-instala" },
  {
    lang: "zh-CN",
    path: "zh-CN/",
    name: "中文",
    popup: "zh_CN",
    readme: "README.zh-CN.md#安装方法",
  },
];
const RIGHT_TO_LEFT = new Set(["ar", "fa", "he"]);

const read = (path: string): Promise<string> => Bun.file(`${ROOT}/${path}`).text();
const isText = (value: unknown): value is Text =>
  typeof value === "object" && value !== null && Object.keys(english).every((key) => key in value);

const popupCodes = (await Array.fromAsync(new Glob("*.json").scan(`${ROOT}/locales`)))
  .map((file) => file.replace(".json", ""))
  .toSorted();

function popupLanguages(selected: string): string {
  return popupCodes
    .map((code) => {
      const tag = code.replace("_", "-");
      const name = new Intl.DisplayNames([tag], { type: "language" }).of(tag) ?? tag;
      return `<option value="${code}"${code === selected ? " selected" : ""}>${escapeHtml(name)}</option>`;
    })
    .join("");
}

/** The real popup, once for each language, with a stand-in for the browser. */
async function writePopups(): Promise<void> {
  const html = await Bun.file(`${ROOT}/dist/chrome/popup.html`).text();
  await Promise.all([
    cp(`${ROOT}/dist/chrome/popup.css`, `${OUT}/popup/popup.css`),
    cp(`${ROOT}/dist/chrome/popup.js`, `${OUT}/popup/popup.js`),
    Bun.build({
      entrypoints: [`${import.meta.dir}/page/stub.ts`],
      outdir: `${OUT}/popup`,
      format: "iife",
      minify: true,
    }),
    ...popupCodes.map(async (code) => {
      const direction = RIGHT_TO_LEFT.has(code) ? "rtl" : "ltr";
      const messages = JSON.stringify(JSON.parse(await read(`locales/${code}.json`)));
      await Bun.write(
        `${OUT}/popup/${code}.js`,
        `window.messages = ${messages};\nwindow.direction = "${direction}";\n`,
      );
      const page = html
        .replace("<html>", `<html lang="${code.replace("_", "-")}">`)
        .replace("<head>", '<head>\n    <meta name="robots" content="noindex" />')
        .replace(
          '<script type="module"',
          `<script src="${code}.js"></script>\n    <script src="stub.js"></script>\n    <script type="module"`,
        );
      await Bun.write(`${OUT}/popup/${code}.html`, page);
    }),
  ]);
}

const hostOf = (url: string): string => new URL(url).hostname;

const pages = (citation: Citation | undefined): string =>
  citation?.kind === "web"
    ? citation.sources
        .map(({ title, url }) => `<span>${escapeHtml(title)} <small>${hostOf(url)}</small></span>`)
        .join("")
    : "";

// A citation closes its sentence, so both texts are cut after each one.
const after = (html: string): string[] => html.split(/(?<=<\/span>)(?! *$)/);

/** The rows of "How it works": each sentence with its citation, from the first paragraph. */
function joinRows(lang: string, text: Text): string {
  const state = REPORTS[lang];
  if (!state) throw new Error(`There is no report for ${lang}`);
  const report = reportOf(state);
  const paragraph = report.text.split("\n\n")[1] ?? "";
  const file = convert({ ...report, text: paragraph }, { links: "inline", header: false }).trim();
  const codes = [...paragraph.matchAll(MARK)].map(([, , found = ""]) => found);
  const results = after(fileHtml(file));
  return after(rawHtml(paragraph))
    .map((sentence, index) => {
      const code = codes[index] ?? "";
      return `<tr>
              <td data-label="${escapeHtml(text.how1)}"><p>${sentence.trim()}</p></td>
              <td data-label="${escapeHtml(text.how2)}"><div><code class="cite">${codeHtml(code)}</code>${pages(report.citations.get(code))}</div></td>
              <td data-label="${escapeHtml(text.how3)}"><p>${(results[index] ?? "").trim()}</p></td>
            </tr>`;
    })
    .join("\n            ");
}

const mark = (kind: string, id: string): string => codeHtml(`\uE200${kind}\uE202${id}\uE201`);

function restRows(text: Text): string {
  const rows = [
    ["\\(d = kx^2\\)", "$d = kx^2$", text.restMath],
    [mark("filecite", "turn0file0"), "(survey_2025.pdf)", text.restFile],
    [
      `limit = 90 // ${mark("cite", "turn1view0")}`,
      "limit = 90 // (https://example.com/a)",
      text.restCode,
    ],
    ["example.com/a?utm_source=chatgpt.com", "example.com/a", text.restTag],
  ];
  return rows
    .map(
      ([from, to, what]) =>
        `<div><dt>${what}</dt><dd><span class="unseen">${text.restFrom}: </span><code class="from">${from}</code></dd><dd><span class="unseen">${text.restTo}: </span><code class="to">${to}</code></dd></div>`,
    )
    .join("\n");
}

function storeItems(text: Text): string {
  const item = (name: string, url: string | null): string =>
    `<li><b>${name}</b>${url ? `<a class="button" href="${url}">${text.getOpen}</a>` : `<span>${text.getSoon}</span>`}</li>`;
  return `${item(text.getChrome, STORES.chrome)}${item(text.getFirefox, STORES.firefox)}`;
}

async function writePage({ lang, path, popup, readme }: (typeof PAGES)[number]): Promise<void> {
  const text: unknown = JSON.parse(await read(`site/content/${lang}.json`));
  const state = REPORTS[lang];
  if (!isText(text) || !state) throw new Error(`site/content/${lang}.json is missing texts`);
  const report = reportOf(state);
  const plain = Object.fromEntries(
    Object.entries(text).map(([key, value]) => [key, escapeHtml(value)]),
  );
  const about = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Citedown",
    description: text.description,
    url: `${SITE}${path}`,
    image: `${SITE}social.png`,
    applicationCategory: "BrowserApplication",
    operatingSystem: "Chrome, Firefox",
    license: `${REPO}/blob/main/LICENSE`,
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    author: { "@type": "Person", name: "Joan García", url: "https://joan.engineer" },
    sameAs: [REPO],
  };
  const parts: Record<string, string> = {
    ...plain,
    join: joinRows(lang, text),
    lang,
    locale: lang,
    home: `/${path}`,
    url: `${SITE}${path}`,
    site: SITE,
    repo: REPO,
    byHand: `${REPO}/blob/main/${readme}`,
    about: JSON.stringify(about),
    alternates: [
      ...PAGES.map(
        (page) => `<link rel="alternate" hreflang="${page.lang}" href="${SITE}${page.path}" />`,
      ),
      `<link rel="alternate" hreflang="x-default" href="${SITE}" />`,
    ].join("\n    "),
    languages: PAGES.map((page) =>
      page.lang === lang
        ? `<b aria-current="page">${page.name}</b>`
        : `<a href="/${page.path}" lang="${page.lang}" hreflang="${page.lang}">${page.name}</a>`,
    ).join(" "),
    h1: escapeHtml(text.h1).replace(/\{(.+?)\}/, '<span class="brackets">$1</span>'),
    why1: escapeHtml(text.why1).replace(
      "{code}",
      `<code class="cite">${codeHtml("\uE200cite\uE202turn1search0\uE201")}</code>`,
    ),
    madeBy: escapeHtml(text.madeBy).replace(
      "{name}",
      '<a href="https://joan.engineer">Joan García</a>',
    ),
    before: rawHtml(report.text.trim()),
    after: fileHtml(convert(report, { links: "inline", header: true })),
    file: escapeHtml(fileName(report.title)),
    popupLanguages: popupLanguages(popup),
    rest: restRows(text),
    stores: storeItems(text),
  };
  const template = await read("site/page/index.html");
  const html = template.replaceAll(/\{\{(\w+)\}\}/g, (whole, name: string) => {
    const part = parts[name];
    if (part === undefined) throw new Error(`index.html asks for ${whole}`);
    return part;
  });
  await Bun.write(`${OUT}/${path}index.html`, html);
}

const NOT_FOUND = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Not found: Citedown</title>
    <link rel="icon" href="/icon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="/style.css" />
  </head>
  <body>
    <main class="wrap part"><h1>This page doesn't exist.</h1><p class="lead"><a href="/">Go to Citedown</a></p></main>
  </body>
</html>
`;

const LLMS = `# Citedown

> ${english.description}

- ${english.why1.replace("{code}", "`citeturn1search0`")}
- ${english.why2}
- ${english.how}
- ${english.restMissing}
- ${english.private}
- ${english.independent}

## Links

- [Website](${SITE}): the problem, how it works, and the popup running on a made-up report
- [README](${REPO}/blob/main/README.md): how to use it, install it and build it
- [Privacy policy](${REPO}/blob/main/PRIVACY.md)
- [Source code](${REPO}), MIT
`;

await rm(OUT, { recursive: true, force: true });
await mkdir(`${OUT}/popup`, { recursive: true });
await cp(`${import.meta.dir}/static`, OUT, { recursive: true });
await Promise.all([
  writePopups(),
  ...PAGES.map(writePage),
  cp(`${import.meta.dir}/page/style.css`, `${OUT}/style.css`),
  Bun.build({
    entrypoints: [`${import.meta.dir}/page/page.ts`],
    outdir: OUT,
    target: "browser",
    minify: true,
  }),
  Bun.write(`${OUT}/404.html`, NOT_FOUND),
  Bun.write(`${OUT}/llms.txt`, LLMS),
  Bun.write(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`),
  Bun.write(
    `${OUT}/sitemap.xml`,
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.map(({ path }) => `  <url><loc>${SITE}${path}</loc></url>`).join("\n")}\n</urlset>\n`,
  ),
]);
console.log("Built the website in dist/site/");
