/** `bun run site`: writes the website in dist/site. Its text is all in the HTML, so it reads without JavaScript. */
import { cp, mkdir, rm } from "node:fs/promises";

import { Glob } from "bun";

import { version } from "../package.json";
import { type Citation, MARK } from "../src/report.ts";
import english from "./content/en.json";
import { removeCodes } from "./page/clean.ts";
import { codeHtml, convert, escapeHtml, fileHtml, reportOf, sheetHtml } from "./page/render.ts";
import { REPORTS } from "./page/reports.ts";

type Text = Record<keyof typeof english, string>;

const ROOT = `${import.meta.dir}/..`;
const OUT = `${ROOT}/dist/site`;
const SITE = "https://citedown.joan.engineer/";
const REPO = "https://github.com/sivefunc/citedown";
const RAW = "https://raw.githubusercontent.com/sivefunc/citedown/main";
/** The address in each store, once it's approved. */
const STORES: Record<"chrome" | "firefox", string | null> = {
  chrome:
    "https://chromewebstore.google.com/detail/citedown-deep-research-to/nfhemaddelljopennhbagphnmlcfbaab",
  firefox: "https://addons.mozilla.org/firefox/addon/citedown/",
};
const MINIMUM = { chrome: "123", firefox: "142" };

const LANGUAGES = [
  {
    lang: "en",
    path: "",
    name: "English",
    popup: "en",
    locale: "en_US",
    readme: "README.md#install",
  },
  {
    lang: "es",
    path: "es/",
    name: "Español",
    popup: "es",
    locale: "es_ES",
    readme: "README.es.md#instalar",
  },
  {
    lang: "zh-CN",
    path: "zh-CN/",
    name: "中文",
    popup: "zh_CN",
    locale: "zh_CN",
    readme: "README.zh-CN.md#安装",
  },
];
type Language = (typeof LANGUAGES)[number];

/** Every page, in every language. */
const PAGES = {
  home: { path: "", template: "index.html", title: "title", description: "description" },
  code: {
    path: "citeturn/",
    template: "code.html",
    title: "codeTitle",
    description: "codeDescription",
  },
} as const;
type Page = keyof typeof PAGES;

const SOURCES: Record<1 | 2 | 3 | 4 | 5, string | null> = {
  1: `${REPO}/blob/main/src/reader.ts`,
  2: null,
  3: "https://community.openai.com/t/consider-foot-notes-for-citations-when-exporting-deep-research-reports/1411200",
  4: "https://www.techradar.com/computing/artificial-intelligence/this-new-chatgpt-feature-solves-the-most-annoying-thing-about-deep-research",
  5: `${REPO}/blob/main/test/real/list.json`,
};
const EXPORT_LINE = 'new Blob([e], { type: "text/markdown;charset=utf-8" })';
const CODE = "\uE200cite\uE202turn0search0\uE201";
const SEVERAL = "\uE200cite\uE202turn1search0\uE202turn1search4\uE201";
const RIGHT_TO_LEFT = new Set(["ar", "fa", "he"]);

const read = (path: string): Promise<string> => Bun.file(`${ROOT}/${path}`).text();
const isText = (value: unknown): value is Text =>
  typeof value === "object" && value !== null && Object.keys(english).every((key) => key in value);

async function readText(lang: string): Promise<Text> {
  const text: unknown = JSON.parse(await read(`site/content/${lang}.json`));
  if (!isText(text)) throw new Error(`site/content/${lang}.json is missing texts`);
  return text;
}

const addressOf = (page: Page, { path }: Language): string => `${SITE}${path}${PAGES[page].path}`;
const link = (url: string, html: string): string => `<a href="${escapeHtml(url)}">${html}</a>`;
/** Turns the part of a text between braces into a link. */
const withLink = (text: string, url: string): string =>
  escapeHtml(text).replace(/\{(.+?)\}/, (_whole, inside: string) => link(url, inside));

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

const pagesOf = (citation: Citation | undefined): string =>
  citation?.kind === "web"
    ? citation.sources
        .map(
          ({ title, url }) =>
            `<span>${escapeHtml(title)} <small>${new URL(url).hostname}</small></span>`,
        )
        .join("")
    : "";

function demoReport(lang: string): ReturnType<typeof reportOf> {
  const state = REPORTS[lang];
  if (!state) throw new Error(`There is no report for ${lang}`);
  return reportOf(state);
}

/** "How it works": each sentence of the first paragraph, with its citation, in a row. */
function joinRows(lang: string, text: Text): string {
  const report = demoReport(lang);
  const paragraph = report.text.split("\n\n")[1] ?? "";
  const file = convert({ ...report, text: paragraph }, { links: "inline", header: false }).trim();
  // Each citation closes its sentence, so both texts are cut right after them.
  const sentences = paragraph.split(/(?<=\uE201)/);
  const results = file.split(/(?<=\)\))/);
  return [...paragraph.matchAll(MARK)]
    .map(([, , code = ""], index) => {
      const cells = [
        [text.how1, `<p>${fileHtml((sentences[index] ?? "").trim())}</p>`],
        [text.how2, `<div>${codeHtml(code)}${pagesOf(report.citations.get(code))}</div>`],
        [text.how3, `<p>${fileHtml((results[index] ?? "").trim())}</p>`],
      ];
      return `<tr>${cells.map(([label = "", html]) => `<td data-label="${escapeHtml(label)}">${html}</td>`).join("")}</tr>`;
    })
    .join("\n");
}

function restRows(text: Text): string {
  const rows = [
    ["<code>\\(d = kx^2\\)</code>", "<code>$d = kx^2$</code>", text.restMath],
    [
      codeHtml("\uE200filecite\uE202turn0file0\uE201"),
      "<code>(survey_2025.pdf)</code>",
      text.restFile,
    ],
    [
      `<code>limit = 90 // </code>${codeHtml("\uE200cite\uE202turn1view0\uE201")}`,
      "<code>limit = 90 // (https://example.com/a)</code>",
      text.restCode,
    ],
    [
      "<code>example.com/a?utm_source=chatgpt.com</code>",
      "<code>example.com/a</code>",
      text.restTag,
    ],
  ];
  return rows
    .map(
      ([from, to, what = ""]) =>
        `<div><dt>${escapeHtml(what)}</dt><dd><span class="unseen">${text.restFrom}: </span>${from}</dd><dd><span class="unseen">${text.restTo}: </span>${to}</dd></div>`,
    )
    .join("\n");
}

const RELEASE = `${REPO}/releases/download/v${version}/citedown`;
const BROWSERS = [
  {
    id: "chrome",
    name: "Chrome",
    others: ["Edge", "Brave", "Opera", "Vivaldi"],
    store: STORES.chrome,
    download: `${RELEASE}-chrome-${version}.zip`,
    minimum: MINIMUM.chrome,
    address: "chrome://extensions",
    steps: ["chrome1", "chrome2", "chrome3"],
    note: null,
  },
  {
    id: "firefox",
    name: "Firefox",
    others: ["Zen"],
    store: STORES.firefox,
    download: `${RELEASE}-firefox-${version}.zip`,
    minimum: MINIMUM.firefox,
    address: "about:debugging#/runtime/this-firefox",
    steps: ["firefox1", "firefox2"],
    note: "firefoxNote",
  },
] as const;

const icon = (name: string, size: number): string =>
  `<img src="/browsers/${name.toLowerCase()}.svg" alt="" width="${size}" height="${size}" />`;
const listOf = (names: readonly string[], lang: string): string =>
  new Intl.ListFormat(lang, { type: "conjunction" }).format(names);

/** The two buttons at the top. Without a store, they start the download and go to its steps. */
const heroButtons = (text: Text): string =>
  BROWSERS.map(({ id, name, store, download }) => {
    const label = escapeHtml((store ? text.getAdd : text.getDownload).replace("{browser}", name));
    const target = store ? `href="${store}"` : `href="#${id}" data-download="${download}"`;
    return `<a class="button" ${target}>${icon(name, 22)}${label}</a>`;
  }).join("");

/** Each browser with its button and, until it's in the store, how to install it. */
const browserCards = (text: Text, lang: string): string =>
  BROWSERS.map(({ id, name, others, store, download, minimum, address, steps, note }) => {
    const label = escapeHtml((store ? text.getAdd : text.getDownload).replace("{browser}", name));
    const how = steps.map(
      (step) =>
        `<li>${escapeHtml(text[step]).replace("{address}", `<code>${address}</code>`)}</li>`,
    );
    return `<article id="${id}">
  <h3>${icon(name, 44)}${name}</h3>
  <p class="others">${others.map((other) => icon(other, 20)).join("")}<span>${escapeHtml(text.getAlso.replace("{others}", listOf(others, lang)))}</span></p>
  <a class="button" href="${store ?? download}">${label}</a>
  ${store ? "" : `<p class="wait">${escapeHtml(text.getNote)}</p><ol>${how.join("")}</ol>`}
  <p class="fine">${escapeHtml([text.getNeeds.replace("{version}", minimum), store || !note ? "" : text[note]].filter(Boolean).join(". "))}</p>
</article>`;
  }).join("\n");

const questionsOf = (text: Text): [string, string][] => [
  [text.q1, text.a1],
  [text.q2, text.a2],
  [text.q3, text.a3],
  [text.q4, text.a4],
  [text.q5, text.a5],
  [text.q6, text.a6],
];
const sourcesOf = (text: Text): [string, string | null][] => [
  [text.source1, SOURCES[1]],
  [text.source2, SOURCES[2]],
  [text.source3, SOURCES[3]],
  [text.source4, SOURCES[4]],
  [text.source5, SOURCES[5]],
];
const plain = (text: string): string => text.replaceAll(/\{(.+?)\}/g, "$1");

/** For search engines, in the words of schema.org. */
function aboutPage(page: Page, language: Language, text: Text): object {
  const { title, description } = PAGES[page];
  const url = addressOf(page, language);
  const author = { "@type": "Person", name: "Joan García", url: "https://joan.engineer" };
  const app = {
    "@type": "SoftwareApplication",
    "@id": `${SITE}#app`,
    name: "Citedown",
    description: text.description,
    url: SITE,
    image: `${SITE}social.png`,
    screenshot: `${RAW}/store/screenshot-1.png`,
    applicationCategory: "BrowserApplication",
    operatingSystem: "Chrome, Edge, Brave, Firefox",
    softwareVersion: version,
    license: `${REPO}/blob/main/LICENSE`,
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    author,
    sameAs: [REPO],
  };
  const site = {
    "@type": "WebSite",
    "@id": `${SITE}#site`,
    name: "Citedown",
    url: SITE,
    inLanguage: language.lang,
  };
  if (page === "home") {
    const questions = questionsOf(text).map(([name, answer]) => ({
      "@type": "Question",
      name,
      acceptedAnswer: { "@type": "Answer", text: plain(answer) },
    }));
    const faq = {
      "@type": "FAQPage",
      "@id": `${url}#questions`,
      inLanguage: language.lang,
      mainEntity: questions,
    };
    return { "@context": "https://schema.org", "@graph": [app, site, faq] };
  }
  const article = {
    "@type": "TechArticle",
    headline: text[title],
    description: text[description],
    url,
    inLanguage: language.lang,
    image: `${SITE}social.png`,
    author,
    about: { "@id": `${SITE}#app` },
  };
  const trail = {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Citedown", item: addressOf("home", language) },
      { "@type": "ListItem", position: 2, name: "citeturn0search0", item: url },
    ],
  };
  return { "@context": "https://schema.org", "@graph": [article, trail, app, site] };
}

const TEMPLATES = {
  head: await read("site/page/parts/head.html"),
  header: await read("site/page/parts/header.html"),
  footer: await read("site/page/parts/footer.html"),
};

/** The number of each source, on the text that uses it. */
const citeHtml = (html: string): string =>
  html.replaceAll(
    / ?\{(\d)\}/g,
    (_whole, n: string) => `<sup><a href="#source-${n}" id="cite-${n}">${n}</a></sup>`,
  );

async function writePage(page: Page, language: Language): Promise<void> {
  const { lang, path } = language;
  const text = await readText(lang);
  const { path: pagePath, template, title, description } = PAGES[page];
  const cleaned = removeCodes(text.codeExample);
  const parts: Record<string, string> = {
    ...Object.fromEntries(Object.entries(text).map(([key, value]) => [key, escapeHtml(value)])),
    lang,
    locale: lang,
    ogLocale: language.locale,
    pageTitle: escapeHtml(text[title]),
    pageDescription: escapeHtml(text[description]),
    home: `/${path}`,
    codePage: `/${path}${PAGES.code.path}`,
    url: addressOf(page, language),
    markdownUrl: `${addressOf(page, language)}index.md`,
    site: SITE,
    repo: REPO,
    about: JSON.stringify(aboutPage(page, language, text)),
    alternates: [
      ...LANGUAGES.map(
        (other) =>
          `<link rel="alternate" hreflang="${other.lang}" href="${addressOf(page, other)}" />`,
      ),
      `<link rel="alternate" hreflang="x-default" href="${SITE}${pagePath}" />`,
    ].join("\n"),
    languages: LANGUAGES.map((other) =>
      other.lang === lang
        ? `<b aria-current="page">${other.name}</b>`
        : `<a href="/${other.path}${pagePath}" lang="${other.lang}" hreflang="${other.lang}">${other.name}</a>`,
    ).join(" "),
    why1: citeHtml(escapeHtml(text.why1).replace("{code}", codeHtml(CODE))),
    why2: citeHtml(escapeHtml(text.why2)),
    why3: citeHtml(escapeHtml(text.why3)),
    tableCaption: citeHtml(escapeHtml(text.tableCaption)),
    sourceList: sourcesOf(text)
      .map(([source, url], index) => {
        const code = index === 1 ? `<code>${escapeHtml(EXPORT_LINE)}</code>` : "";
        return `<li id="source-${index + 1}">${url ? withLink(source, url) : escapeHtml(source)}${code}</li>`;
      })
      .join(""),
    before: sheetHtml(demoReport(lang), { links: "inline", header: true }, "before", "file"),
    after: sheetHtml(demoReport(lang), { links: "inline", header: true }, "after", "file"),
    popupLanguages: popupLanguages(language.popup),
    join: joinRows(lang, text),
    rest: restRows(text),
    heroButtons: heroButtons(text),
    browsers: browserCards(text, lang),
    h1: escapeHtml(text.h1).replace(/\{(.+?)\}/, '<span class="brackets">$1</span>'),
    questions: questionsOf(text)
      .map(
        ([question, answer]) =>
          `<details><summary>${escapeHtml(question)}</summary><p>${withLink(answer, `/${path}${PAGES.code.path}`)}</p></details>`,
      )
      .join("\n"),
    codeH1: escapeHtml(text.codeH1).replace("{code}", "<code>citeturn0search0</code>"),
    codeOthers: escapeHtml(text.codeOthers)
      .replace("{several}", codeHtml(SEVERAL))
      .replace("{older}", "<code>【12†L3-L9】</code>"),
    codeBack: withLink(text.codeBack, `/${path}`),
    codeCleaned: escapeHtml(cleaned.text),
    codeCounted: escapeHtml(text.codeCount.replace("{count}", String(cleaned.count))),
    madeBy: escapeHtml(text.madeBy).replace("{name}", link("https://joan.engineer", "Joan García")),
  };
  const html = (await read(`site/page/${template}`))
    .replaceAll(
      /\{\{>(head|header|footer)\}\}/g,
      (_whole, name: keyof typeof TEMPLATES) => TEMPLATES[name],
    )
    .replaceAll(/\{\{(\w+)\}\}/g, (whole, name: string) => {
      const part = parts[name];
      if (part === undefined) throw new Error(`${template} asks for ${whole}`);
      return part;
    });
  await Promise.all([
    Bun.write(`${OUT}/${path}${pagePath}index.html`, html),
    Bun.write(`${OUT}/${path}${pagePath}index.md`, pageMarkdown(page, language, text)),
  ]);
}

const linked = (value: string, url: string): string => value.replace(/\{(.+?)\}/, `[$1](${url})`);
const cite = (value: string): string => value.replaceAll(/ ?\{(\d)\}/g, "[^$1]");

/** The same page for language models, without anything to look at. */
function pageMarkdown(page: Page, language: Language, text: Text): string {
  const home = addressOf("home", language);
  const code = addressOf("code", language);
  if (page === "code") {
    return `# ${text.codeH1.replace("{code}", "`citeturn0search0`")}

> ${text.codeLead}

${text.code1}

## ${text.codePartsTitle}

- \`cite\`: ${text.codePart1}
- \`turn0\`: ${text.codePart2}
- \`search\`: ${text.codePart3}
- \`0\`: ${text.codePart4}

${text.codeOthers.replace("{several}", "`citeturn1search0turn1search4`").replace("{older}", "`【12†L3-L9】`")}

## ${text.codeBackTitle}

${linked(text.codeBack, home)}

## ${text.codeCleanTitle}

${text.codeClean} ${code}
`;
  }
  const browsers = BROWSERS.map(({ name, others, store, download, minimum }) => {
    const label = (store ? text.getAdd : text.getDownload).replace("{browser}", name);
    const also = text.getAlso.replace("{others}", listOf(others, language.lang));
    const how = store ? "" : ` ${text.getNote} [README](${REPO}/blob/main/${language.readme}).`;
    return `- [${label}](${store ?? download}). ${also}. ${text.getNeeds.replace("{version}", minimum)}.${how}`;
  });
  const notes = sourcesOf(text).map(([source, url], index) => {
    const proof = index === 1 ? ` \`${EXPORT_LINE}\`` : "";
    return `[^${index + 1}]: ${url ? linked(source, url) : source}${proof}`;
  });
  return `# Citedown

> ${text.lead}

${text.free}

## ${text.whyTitle}

${cite(text.why1.replace("{code}", "`citeturn0search0`"))}

${cite(text.why2)}

${cite(text.why3)}

| ${cite(text.tableCaption)} | ChatGPT | Citedown |
| --- | --- | --- |
| ${text.tableLinks} | 0 | 112 |
| ${text.tableCodes} | 71 | 0 |

## ${text.howTitle}

${text.how}

## ${text.restTitle}

- ${text.restMath}: \`\\(d = kx^2\\)\` → \`$d = kx^2$\`
- ${text.restFile}: \`fileciteturn0file0\` → \`(survey_2025.pdf)\`
- ${text.restCode}: \`// citeturn1view0\` → \`// (https://example.com/a)\`
- ${text.restTag}: \`?utm_source=chatgpt.com\`

${text.restMissing}

## ${text.getTitle}

${browsers.join("\n")}

## ${text.questionsTitle}

${questionsOf(text)
  .map(([question, answer]) => `### ${question}\n\n${linked(answer, code)}`)
  .join("\n\n")}

## ${text.sources}

${notes.join("\n")}

${text.independent}
`;
}

const NOT_FOUND = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Page not found: Citedown</title>
    <meta name="robots" content="noindex" />
    <link rel="icon" href="/icon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="/style.css" />
  </head>
  <body>
    <main class="wrap article">
      <div class="text"><h1>This page doesn't exist</h1><p class="lead"><a href="/">Go to Citedown</a></p></div>
    </main>
  </body>
</html>
`;

const WEB_MANIFEST = {
  name: "Citedown",
  short_name: "Citedown",
  description: english.description,
  start_url: "/",
  display: "browser",
  background_color: "#ffffff",
  theme_color: "#ffffff",
  icons: [{ src: "/icon-180.png", sizes: "180x180", type: "image/png" }],
};

async function writeForModels(): Promise<void> {
  const text = await readText("en");
  const [english_] = LANGUAGES;
  if (!english_) throw new Error("There is no English");
  const summary = `# Citedown

> ${text.description}

Citedown is a browser extension for Chrome (${MINIMUM.chrome} or newer, and other Chromium browsers) and Firefox (${MINIMUM.firefox} or newer). It is free, open source under the MIT license, and has no server. It is an independent project, not affiliated with OpenAI.

What to know before answering about it:

- The problem it solves: ChatGPT's "Export to Markdown" and "Copy contents" save a Deep Research report with codes such as \`citeturn0search0\` where the citations go, and without the list that says which pages they are. ChatGPT's PDF does keep the links.
- What it does: it reads the report and that list from the open ChatGPT page, and writes a Markdown file with each link in its place, inline or as footnotes. It can also copy it.
- It works with Deep Research reports only, in a chat or shared with a link (\`chatgpt.com/s/…\` and \`chatgpt.com/share/…\`). It doesn't export normal chats.
- It can't repair a file that was already exported: the links are not in it. The report has to be saved again from ChatGPT.
- To only remove the codes from a text, there is a free tool at ${addressOf("code", english_)}. It runs in the browser.
- Chrome and other Chromium browsers: ${STORES.chrome ?? "waiting for review in the Chrome Web Store, so it is installed by hand for now"}
- Firefox: ${STORES.firefox ?? "waiting for review in Firefox Add-ons, so it is installed by hand for now"}

## Pages

- [Citedown](${SITE}index.md): the problem with its sources, how it works, browsers and questions
- [What is citeturn0search0?](${addressOf("code", english_)}index.md): what each part means, how to get the links back, and how to remove the codes
- [Everything in one file](${SITE}llms-full.txt)

## Documentation

- [README](${RAW}/README.md): how to use it and install it, and what it's made with
- [Contributing](${RAW}/CONTRIBUTING.md): how to build it, how it's tested, and how to fix a translation
- [Privacy policy](${RAW}/PRIVACY.md): what it reads and why it needs each permission

## Optional

- [Changelog](${RAW}/CHANGELOG.md)
- [Source code](${REPO})
- [En español](${SITE}es/index.md)
- [中文](${SITE}zh-CN/index.md)
`;
  const documents = await Promise.all(
    ["README.md", "CONTRIBUTING.md", "PRIVACY.md", "CHANGELOG.md"].map(read),
  );
  const full = [
    summary,
    pageMarkdown("home", english_, text),
    pageMarkdown("code", english_, text),
    ...documents,
  ];
  await Promise.all([
    Bun.write(`${OUT}/llms.txt`, summary),
    Bun.write(`${OUT}/llms-full.txt`, full.map((part) => part.trim()).join("\n\n---\n\n")),
  ]);
}

function siteMap(): string {
  const pages: Page[] = ["home", "code"];
  const today = new Date().toISOString().slice(0, 10);
  const urls = pages.flatMap((page) =>
    LANGUAGES.map((language) => {
      const others = LANGUAGES.map(
        (other) =>
          `    <xhtml:link rel="alternate" hreflang="${other.lang}" href="${addressOf(page, other)}"/>`,
      );
      return `  <url>\n    <loc>${addressOf(page, language)}</loc>\n    <lastmod>${today}</lastmod>\n${others.join("\n")}\n  </url>`;
    }),
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`;
}

await rm(OUT, { recursive: true, force: true });
await mkdir(`${OUT}/popup`, { recursive: true });
await cp(`${import.meta.dir}/static`, OUT, { recursive: true });
await Promise.all([
  writePopups(),
  writeForModels(),
  ...LANGUAGES.flatMap((language) => [writePage("home", language), writePage("code", language)]),
  cp(`${import.meta.dir}/page/style.css`, `${OUT}/style.css`),
  Bun.build({
    entrypoints: [`${import.meta.dir}/page/page.ts`],
    outdir: OUT,
    target: "browser",
    minify: true,
  }),
  Bun.write(`${OUT}/404.html`, NOT_FOUND),
  Bun.write(`${OUT}/site.webmanifest`, JSON.stringify(WEB_MANIFEST)),
  Bun.write(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`),
  Bun.write(`${OUT}/sitemap.xml`, siteMap()),
]);
console.log("Built the website in dist/site/");
