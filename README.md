<div align="center">

[![Citedown: ChatGPT's Deep Research reports, saved with their links. A page with broken links, one click, and the same page with its links.](docs/banner.png)](https://citedown.joan.engineer)

**Save ChatGPT's Deep Research reports as Markdown, with every citation linked to its source.**

[Website](https://citedown.joan.engineer) · [Install](#install) · [Privacy](PRIVACY.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

English · [Español](README.es.md) · [中文](README.zh-CN.md)

[![CI](https://github.com/sivefunc/citedown/actions/workflows/ci.yml/badge.svg)](https://github.com/sivefunc/citedown/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/sivefunc/citedown?color=1d4fc4)](https://github.com/sivefunc/citedown/releases/latest)
![Chrome 123 or newer](https://img.shields.io/badge/Chrome-123+-4285F4?logo=googlechrome&logoColor=white)
![Firefox 142 or newer](https://img.shields.io/badge/Firefox-142+-FF7139?logo=firefoxbrowser&logoColor=white)
![51 languages](https://img.shields.io/badge/languages-51-1d4fc4)
[![MIT license](https://img.shields.io/badge/license-MIT-555)](LICENSE)
<br>
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Bun 1.5](https://img.shields.io/badge/Bun-1.5-000000?logo=bun&logoColor=white)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-1d4fc4)
![Tested with Puppeteer](https://img.shields.io/badge/tests-Puppeteer-40B5A4?logo=puppeteer&logoColor=white)
![Website on Cloudflare](https://img.shields.io/badge/website-Cloudflare-F38020?logo=cloudflare&logoColor=white)
![No dependencies](https://img.shields.io/badge/dependencies-0-555)

</div>

## What it does

ChatGPT can export a report to Markdown, but it leaves the links behind. Where each citation goes, the file has a code that means nothing outside ChatGPT. Citedown writes the link instead.

|                             | In the file                                                                         |
| --------------------------- | ----------------------------------------------------------------------------------- |
| ChatGPT's export            | `Trips went up in every city. citeturn1search0turn1search4`                         |
| Citedown, links in the text | `Trips went up in every city. ([1](https://example.com), [2](https://example.org))` |
| Citedown, footnotes         | `Trips went up in every city.[^1][^2]`, with the list of sources at the end         |

In one real report, ChatGPT's export keeps 71 codes and none of the 112 links. Citedown keeps all 112. The [website](https://citedown.joan.engineer) shows why it happens, with its sources and the real popup to try.

![Citedown's popup next to the Markdown file it saves](store/screenshot-1.png)

It also:

- fixes formulas, so they show up in Obsidian, GitHub and most editors
- cites the files you uploaded by their name
- works on reports someone shared with you
- tells you when ChatGPT gives no source for a citation, instead of guessing

## Where it's available

| Browser                     | Status                            | Needs                 |
| --------------------------- | --------------------------------- | --------------------- |
| Chrome                      | In review at the Chrome Web Store | 123 or newer          |
| Edge, Brave, Opera, Vivaldi | Same as Chrome                    | Chromium 123 or newer |
| Firefox                     | In review at Firefox Add-ons      | 142 or newer          |
| Zen                         | Same as Firefox                   | Firefox 142 or newer  |
| Safari                      | Not available                     |                       |

## Install

Until the stores approve it, you can install it by hand.

**Chrome and other Chromium browsers**

1. Download [citedown-chrome-1.0.0.zip](https://github.com/sivefunc/citedown/releases/download/v1.0.0/citedown-chrome-1.0.0.zip) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked** and pick the folder.

**Firefox and Zen**

1. Download [citedown-firefox-1.0.0.zip](https://github.com/sivefunc/citedown/releases/download/v1.0.0/citedown-firefox-1.0.0.zip). Don't unzip it.
2. Open `about:debugging#/runtime/this-firefox`.
3. Choose **Load Temporary Add-on** and pick the zip. Firefox removes it when you close the browser.

## Use it

1. Open a ChatGPT chat with a finished Deep Research report, or a shared report.
2. Click the Citedown icon.
3. Click **Download** or **Copy**.

If the chat has several reports, choose one from the list. The one open full screen comes first. If one is missing, scroll to it in the chat so ChatGPT loads it.

| Option                        | What it changes                                             |
| ----------------------------- | ----------------------------------------------------------- |
| Links                         | Inline, inside the text, or as footnotes at the end         |
| Add title, date and chat link | Starts the file with that information, as YAML front matter |

Citedown follows your browser's language and remembers your options.

## What it's made with

The extension has no dependencies: what you install is only the code in this repository.

|                                      |                                                                     |
| ------------------------------------ | ------------------------------------------------------------------- |
| Language                             | [TypeScript](https://www.typescriptlang.org), in strict mode        |
| Extension                            | Manifest V3, one codebase for Chrome and Firefox                    |
| Build, tests, types, lint and format | [Bun](https://bun.com) 1.5                                          |
| Tests in real browsers               | [Puppeteer](https://pptr.dev), with Chrome and Firefox              |
| Website                              | Plain HTML and CSS, on [Cloudflare](https://workers.cloudflare.com) |

It's tested with made-up reports and with disguised copies of 37 real ones. [Contributing](CONTRIBUTING.md) explains how, and how to fix a translation without writing code.

## Privacy

Nothing leaves your browser. Citedown has no server, no analytics and no ads. It only has access to ChatGPT, and it only reads a report when you click its icon. The [privacy policy](PRIVACY.md) says why it needs each permission.

## License

Citedown is free software under the [MIT license](LICENSE). You can use it, change it and share it, also at work, as long as you keep the copyright notice.

The website's fonts, STIX Two Text, Instrument Sans and IBM Plex Mono, have their own [Open Font License](site/static/fonts/OFL.txt). The banner's drawing was made with Codex.

## Who makes it

[Joan García](https://joan.engineer), as an independent project. Citedown is not affiliated with, endorsed by or sponsored by OpenAI. ChatGPT and Deep Research are named here only to say what it works with.

Found a problem? [Open an issue](https://github.com/sivefunc/citedown/issues) with the browser you use and what you expected. Please don't paste private reports.
