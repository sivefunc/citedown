/** `bun run banner`: draws the README's banner and the website's pictures from the SVG files. */
import { launch } from "puppeteer";

const HERE = import.meta.dir;
const ROOT = `${HERE}/../..`;

const data = async (path: string, type: string): Promise<string> =>
  `data:${type};base64,${(await Bun.file(path).bytes()).toBase64()}`;

const font = await data(`${ROOT}/site/static/fonts/figtree.woff2`, "font/woff2");
const art = await data(`${HERE}/art.jpg`, "image/jpeg");
const style = `<style>@font-face{font-family:Figtree;src:url(${font});font-weight:300 900}*{margin:0}svg,img{display:block}</style>`;

const executablePath = process.env["CHROME"];
const browser = await launch(executablePath ? { executablePath } : {});
const page = await browser.newPage();

async function draw(
  html: string,
  width: number,
  height: number,
  path: `${string}.${"png" | "webp"}`,
): Promise<void> {
  await page.setViewport({ width, height });
  await page.setContent(style + html);
  await page.evaluate(() => document.fonts.ready.then(() => null));
  await page.screenshot(
    path.endsWith(".webp") ? { path, type: "webp", quality: 86 } : { path, type: "png" },
  );
}

const svg = async (name: string): Promise<string> =>
  (await Bun.file(`${HERE}/${name}.svg`).text()).replace('href="art.jpg"', `href="${art}"`);

await draw(await svg("banner"), 1800, 600, `${ROOT}/docs/banner.png`);
await draw(await svg("social"), 1280, 640, `${ROOT}/site/static/social.png`);
await draw(
  `<img src="${art}" width="1800" height="600" />`,
  1800,
  600,
  `${ROOT}/site/static/banner.webp`,
);
await browser.close();
