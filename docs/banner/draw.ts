/** `bun run banner`: draws the README's banner and the website's pictures from the SVG files. */
import { launch } from "puppeteer";

const HERE = import.meta.dir;
const ROOT = `${HERE}/../..`;

const data = async (path: string, type: string): Promise<string> =>
  `data:${type};base64,${(await Bun.file(path).bytes()).toBase64()}`;

const FONTS = { "STIX Two Text": "stix-two-text", "Instrument Sans": "instrument-sans" };
const faces = await Promise.all(
  Object.entries(FONTS).map(async ([family, file]) => {
    const font = await data(`${ROOT}/site/static/fonts/${file}.woff2`, "font/woff2");
    return `@font-face{font-family:"${family}";src:url(${font});font-weight:400 700}`;
  }),
);
const art = await data(`${HERE}/art.jpg`, "image/jpeg");
const style = `<style>${faces.join("")}*{margin:0}svg{display:block}</style>`;

const executablePath = process.env["CHROME"];
const browser = await launch(executablePath ? { executablePath } : {});
const page = await browser.newPage();

async function draw(
  html: string,
  width: number,
  height: number,
  path: `${string}.png`,
): Promise<void> {
  await page.setViewport({ width, height });
  await page.setContent(style + html);
  await page.evaluate(() => document.fonts.ready.then(() => null));
  await page.screenshot({ path, type: "png" });
}

const svg = async (name: string): Promise<string> =>
  (await Bun.file(`${HERE}/${name}.svg`).text()).replace('href="art.jpg"', `href="${art}"`);

const icon = (await Bun.file(`${ROOT}/icons/icon.svg`).text()).replace(
  "<svg",
  '<svg width="180" height="180"',
);

await draw(await svg("banner"), 1800, 600, `${ROOT}/docs/banner.png`);
await draw(await svg("social"), 1280, 640, `${ROOT}/site/static/social.png`);
await draw(icon, 180, 180, `${ROOT}/site/static/icon-180.png`);
await browser.close();
