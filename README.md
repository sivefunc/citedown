<div align="center">

[![Citedown: ChatGPT's Deep Research reports, saved with their links. A page with broken links, one click, and the same page with its links.](docs/banner.png)](https://citedown.joan.engineer)

**Save ChatGPT's Deep Research reports as Markdown, with every citation linked to its source.**

[Website](https://citedown.joan.engineer) · [Install](#install) · [Privacy](PRIVACY.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

English · [Español](README.es.md) · [中文](README.zh-CN.md)

[![CI](https://github.com/sivefunc/citedown/actions/workflows/ci.yml/badge.svg)](https://github.com/sivefunc/citedown/actions/workflows/ci.yml)
![Chrome 123 or newer](docs/badges/chrome.svg)
![Firefox 142 or newer](docs/badges/firefox.svg)
![51 languages](docs/badges/languages.svg)
[![MIT license](docs/badges/license.svg)](LICENSE)
<br>
![TypeScript](docs/badges/typescript.svg)
![Bun 1.5](docs/badges/bun.svg)
![Manifest V3](docs/badges/manifest.svg)
![Tested with Puppeteer 26](docs/badges/puppeteer.svg)
![Website on Cloudflare](docs/badges/cloudflare.svg)
![No dependencies](docs/badges/dependencies.svg)

</div>

## What it does

ChatGPT can export a report to Markdown, but it leaves the links behind. Where each citation goes, the file has a code that means nothing outside ChatGPT. Citedown writes the link instead.

```diff
- Trips went up in every city. citeturn1search0turn1search4
+ Trips went up in every city. ([1](https://example.com), [2](https://example.org))
```

If you prefer footnotes, it writes `[^1][^2]` and lists the sources at the end.

In one real report, ChatGPT's export keeps 71 codes and none of the 112 links. Citedown keeps all 112. The [website](https://citedown.joan.engineer) shows why it happens, with its sources and the real popup to try.

![Citedown's popup next to the Markdown file it saves](store/screenshot-1.png)

It also:

- fixes formulas, so they show up in Obsidian, GitHub and most editors
- cites the files you uploaded by their name
- works on reports someone shared with you
- tells you when ChatGPT gives no source for a citation, instead of guessing

## Install

Citedown is in review at the Chrome Web Store and at Firefox Add-ons. Until then, you can install it by hand in a minute.

### <img src="site/static/browsers/chrome.svg" alt="" width="22"> Chrome

<img src="site/static/browsers/edge.svg" alt="" width="20"> <img src="site/static/browsers/brave.svg" alt="" width="20"> <img src="site/static/browsers/opera.svg" alt="" width="20"> <img src="site/static/browsers/vivaldi.svg" alt="" width="20"> Also for Edge, Brave, Opera and Vivaldi. Version 123 or newer.

1. **[Download for Chrome](https://github.com/sivefunc/citedown/releases/download/v1.0.0/citedown-chrome-1.0.0.zip)** and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked** and pick the folder.

### <img src="site/static/browsers/firefox.svg" alt="" width="22"> Firefox

<img src="site/static/browsers/zen.svg" alt="" width="20"> Also for Zen. Version 142 or newer.

1. **[Download for Firefox](https://github.com/sivefunc/citedown/releases/download/v1.0.0/citedown-firefox-1.0.0.zip)**, but don't unzip it.
2. Open `about:debugging#/runtime/this-firefox`.
3. Choose **Load Temporary Add-on** and pick the file. Firefox removes it when you close the browser.

## Use it

1. Open a ChatGPT chat with a finished Deep Research report, or a shared report.
2. Click the Citedown icon.
3. Click **Download** or **Copy**.

If the chat has several reports, choose one from the list. The one open full screen comes first. If one is missing, scroll to it in the chat so ChatGPT loads it.

Two options, and it remembers them:

- **Links:** inside the text, or as footnotes at the end.
- **Add title, date and chat link:** starts the file with that information, as YAML front matter.

Citedown follows your browser's language.

## What it's made with

The extension has no dependencies: what you install is only the code in this repository.

- **[TypeScript](https://www.typescriptlang.org)** in strict mode, with Manifest V3. One codebase for Chrome and Firefox.
- **[Bun](https://bun.com)** for the build, unit tests, types, lint and format.
- **[Puppeteer](https://pptr.dev)** to test the built extension in real Chrome and Firefox.
- **Plain HTML and CSS** for the website, on [Cloudflare](https://workers.cloudflare.com).

It's tested with made-up reports and with disguised copies of 37 real ones. [Contributing](CONTRIBUTING.md) explains how, and how to fix a translation without writing code.

## Privacy

Nothing leaves your browser. Citedown has no server, no analytics and no ads. It only has access to ChatGPT, and it only reads a report when you click its icon. The [privacy policy](PRIVACY.md) says why it needs each permission.

## License

Citedown is free software under the [MIT license](LICENSE). You can use it, change it and share it, also at work, as long as you keep the copyright notice.

The browsers' logos belong to their owners. The website's fonts, STIX Two Text, Instrument Sans and IBM Plex Mono, have their own [Open Font License](site/static/fonts/OFL.txt). The banner's drawing was made with Codex.

## Who makes it

[Joan García](https://joan.engineer), as an independent project. Citedown is not affiliated with, endorsed by or sponsored by OpenAI. ChatGPT and Deep Research are named here only to say what it works with.

Found a problem? [Open an issue](https://github.com/sivefunc/citedown/issues) with the browser you use and what you expected. Please don't paste private reports.
