import { cp, mkdir, rm } from "node:fs/promises";

import { $, Glob } from "bun";

import { version } from "../package.json";
import { type Browser, BROWSERS, manifest } from "./manifest.ts";

const ROOT = `${import.meta.dir}/..`;

const isMessages = (value: unknown): value is Record<string, string> =>
  typeof value === "object" &&
  value !== null &&
  Object.values(value).every((message) => typeof message === "string");

async function writeLocales(out: string, browser: Browser): Promise<void> {
  const files = await Array.fromAsync(new Glob("*.json").scan(`${ROOT}/locales`));
  await Promise.all(
    files.map(async (file) => {
      const messages: unknown = await Bun.file(`${ROOT}/locales/${file}`).json();
      if (!isMessages(messages)) throw new Error(`locales/${file} must only contain text`);
      const entries = Object.entries(messages).map(([key, message]) => [key, { message }]);
      const content = JSON.stringify(Object.fromEntries(entries), null, 2);
      const code = file.replace(".json", "");
      // Norwegian is "no" in Chrome and "nb" in Firefox.
      const folder = code === "no" && browser === "firefox" ? "nb" : code;
      await Bun.write(`${out}/_locales/${folder}/messages.json`, content);
    }),
  );
}

async function build(browser: Browser): Promise<void> {
  const out = `${ROOT}/dist/${browser}`;
  await mkdir(out, { recursive: true });
  await Promise.all([
    // Not minified, so the stores can review what they get.
    Bun.build({ entrypoints: [`${ROOT}/src/popup/popup.ts`], outdir: out, target: "browser" }),
    cp(`${ROOT}/src/popup/popup.html`, `${out}/popup.html`),
    cp(`${ROOT}/src/popup/popup.css`, `${out}/popup.css`),
    cp(`${ROOT}/icons`, `${out}/icons`, {
      recursive: true,
      filter: (path) => !path.endsWith(".svg"),
    }),
    cp(`${ROOT}/LICENSE`, `${out}/LICENSE`),
    Bun.write(`${out}/manifest.json`, JSON.stringify(manifest(browser), null, 2)),
    writeLocales(out, browser),
  ]);
  await $`zip -qrX ../citedown-${browser}-${version}.zip .`.cwd(out);
}

await rm(`${ROOT}/dist`, { recursive: true, force: true });
await Promise.all(BROWSERS.map(build));
console.log(`Built Citedown ${version} for ${BROWSERS.join(" and ")} in dist/`);
