/**
 * Adds the reports in list.json that don't have a file yet: downloads each one, saves a disguised
 * copy, and writes down how many sources the original has.
 * Usage: bun run collect
 */
import { disguiseAnswer } from "./disguise.ts";
import { count, download, LIST, readAnswer } from "./reports.ts";

for (const entry of LIST) {
  const file = Bun.file(`${import.meta.dir}/${entry.name}.json`);
  // eslint-disable-next-line no-await-in-loop -- one at a time, to go easy on ChatGPT
  if (await file.exists()) continue;
  // eslint-disable-next-line no-await-in-loop -- same
  const response = await download(entry.link);
  if (!response.ok) {
    console.log(`${entry.name}: gone (${response.status})`);
    continue;
  }
  // eslint-disable-next-line no-await-in-loop -- same
  const answer = await response.text();
  // eslint-disable-next-line no-await-in-loop -- same
  entry.reports = count(await readAnswer(() => Promise.resolve(new Response(answer))));
  // eslint-disable-next-line no-await-in-loop -- same
  await Bun.write(file, `${JSON.stringify(disguiseAnswer(JSON.parse(answer)))}\n`);
  console.log(`${entry.name}: ${JSON.stringify(entry.reports)}`);
}
await Bun.write(`${import.meta.dir}/list.json`, `${JSON.stringify(LIST, null, 2)}\n`);
