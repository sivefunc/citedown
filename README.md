[![Citedown. Keep the sources. ChatGPT's Deep Research reports to Markdown, with every citation linked.](docs/banner.png)](https://citedown.joan.engineer)

# Citedown

[Website](https://citedown.joan.engineer) · English · [Español](README.es.md) · [中文](README.zh-CN.md)

Save ChatGPT's Deep Research reports as Markdown, with every citation linked to its source. For Chrome and Firefox.

![The popup next to the Markdown file it saves](store/screenshot-1.png)

- **Instant.** It reads the report ChatGPT already loaded in the page, instead of opening citations one by one.
- **Exact links.** Every citation keeps all its sources, as inline links or as footnotes. If a source is missing, it tells you instead of guessing.
- **Clean Markdown.** Tables, code and formulas work in Obsidian, GitHub, Typora and most editors.
- **Private.** Nothing leaves your browser. It only has access to ChatGPT.
- **51 languages.** It follows your browser's language.

## Why

ChatGPT can export a report to Markdown, but it leaves the links behind. A report comes in two parts: the text, where each citation is only a code such as `citeturn1search0`, and a separate list of what each code stands for. "Export to Markdown" and "Copy contents" save only the text. In one real report, that's 71 codes and none of its 112 links.

Citedown puts the list back. [See it work](https://citedown.joan.engineer), with the real popup in the page.

## Use it

1. Open a ChatGPT chat that has a finished Deep Research report, or a shared report.
2. Click the Citedown icon.
3. Click **Download** or **Copy**.

If the chat has several reports, choose one from the list. The one open full screen comes first. If one is missing, scroll to it in the chat so ChatGPT loads it.

| Option                        | What it does                                                         |
| ----------------------------- | -------------------------------------------------------------------- |
| Links: Inline                 | `Trips went up ([1](https://example.com), [2](https://example.org))` |
| Links: Footnotes              | `Trips went up[^1][^2]`, with the list of sources at the end         |
| Add title, date and chat link | Starts the file with YAML front matter                               |

## Install it

Until it's in the stores, download the zip for your browser from the latest [CI run](https://github.com/sivefunc/citedown/actions/workflows/ci.yml), or [build it](#develop).

- **Chrome, Edge, Brave:** unzip it, open `chrome://extensions`, turn on **Developer mode** and choose **Load unpacked**.
- **Firefox, Zen:** open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on** and pick the zip. It stays until you close the browser.

It needs Chrome 123 or Firefox 142, or newer.

## Develop

You need [Bun](https://bun.com) 1.5.0. It does everything: types, lint, format, tests and builds.

```sh
bun install
bun run build    # dist/chrome, dist/firefox and a zip of each
bun run verify   # types, lint and format
bun run fix      # fix lint and format
bun run test     # unit tests
bun run e2e      # the built extension in real Chrome and Firefox
bun run site     # the website, in dist/site
```

Two sets of reports are used to test it, and neither has anything private in it:

- **Made-up ones**, in `test/made-up.ts`, for one thing at a time. `test/expected/` has the file each should turn into. After changing the output on purpose, run `UPDATE=1 bun run test` and read what changed there.
- **Real ones**, in `test/real/`: 37 public reports in 10 languages, picked because each has something the others don't. `list.json` says what. The copies are disguised: same structure, but every word, number and address is random. `bun run live` checks the originals, once a week too.

To add a real one, put its public link in `list.json` and run `bun run collect`. Never commit a report as it is: a test fails if a real site, email or chat gets in. If one of these reports is yours and you want it out, [open an issue](https://github.com/sivefunc/citedown/issues).

For `e2e`, get the browsers first with `bunx puppeteer browsers install chrome` and `firefox`.

| Where             | What                                                           |
| ----------------- | -------------------------------------------------------------- |
| `src/reader.ts`   | Runs in the page and picks up the report's data                |
| `src/report.ts`   | Checks that data and turns it into a report                    |
| `src/markdown.ts` | Writes the Markdown                                            |
| `test/expected/`  | What each made-up report should turn into                      |
| `src/popup/`      | The popup                                                      |
| `site/`           | [citedown.joan.engineer](https://citedown.joan.engineer)       |
| `locales/`        | One file per language. Corrections are welcome, no code needed |

ChatGPT doesn't document the data Citedown reads, so it can change without notice. If it does, the popup says it can't read the report.

## License

[MIT](LICENSE). Citedown is an independent project. It is not affiliated with, endorsed by or sponsored by OpenAI. [Privacy policy](PRIVACY.md).
