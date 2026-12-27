# Contributing

Corrections to a translation, reports of something that went wrong and code are all welcome. For a bigger change, open an issue first so nobody works twice.

## Fix a translation

Each language has one file in [`locales/`](locales). Edit it on GitHub and open a pull request: no code needed. Keep `$1`, which is where a number goes, and keep `description` under 132 characters.

The translations were checked by an AI, not by native speakers. Amharic, Gujarati, Kannada, Malayalam, Swahili, Tamil and Telugu need a look the most.

## Build it

You need [Bun](https://bun.com) 1.5.0.

```sh
bun install
bun run build    # dist/chrome, dist/firefox and a zip of each
bun run verify   # types, lint and format
bun run fix      # fix lint and format
bun run test     # unit tests
bun run e2e      # the built extension in real Chrome and Firefox
bun run site     # the website, in dist/site
```

For `e2e`, get the browsers first with `bunx puppeteer browsers install chrome` and `firefox`.

## Find your way

| Where                       | What                                                |
| --------------------------- | --------------------------------------------------- |
| `src/reader.ts`             | Runs in the page and picks up the report's data     |
| `src/report.ts`             | Checks that data and turns it into a report         |
| `src/markdown.ts`           | Writes the Markdown                                 |
| `src/tab.ts`, `src/save.ts` | Talk to the browser: the open tab, and the download |
| `src/popup/`                | The popup                                           |
| `locales/`                  | One file for each language                          |
| `scripts/`                  | The build, and each browser's manifest              |
| `test/`                     | The tests and their reports                         |
| `site/`                     | The website                                         |

ChatGPT doesn't document the data Citedown reads, so it can change without notice. When it does, the popup says it can't read the report.

## The reports used in tests

Neither set has anything private in it, and a test fails if a real site, email or chat gets in.

- **Made up**, in `test/made-up.ts`, for one thing at a time. `test/expected/` has the file each should turn into. After changing the output on purpose, run `UPDATE=1 bun run test` and read what changed there.
- **Real**, in `test/real/`: 37 public reports in 10 languages, picked because each has something the others don't. `list.json` says what. The copies are disguised: same structure, but every word, number and address is random.

To add a real one, put its public link in `list.json` and run `bun run collect`. Never commit a report as it is. If one of these is yours and you want it out, [open an issue](https://github.com/sivefunc/citedown/issues).

`bun run live` reads the original reports from ChatGPT. It also runs every Monday, to notice when ChatGPT changes how it sends them.

## Commits

One change in each commit, with a title that says what it does. A pull request says what changed and why, and what was checked. With a picture, if something visible changed.
