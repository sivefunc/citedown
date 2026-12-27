/**
 * Reads the original reports from ChatGPT and compares them with list.json. If this fails and the
 * other tests don't, ChatGPT has changed how it sends reports.
 * Usage: bun run live
 */
import { count, download, LIST, readAnswer } from "./reports.ts";

let read = 0;
let changed = 0;
for (const { name, link, reports } of LIST) {
  // eslint-disable-next-line no-await-in-loop -- one at a time, to go easy on ChatGPT
  const response = await download(link);
  if (!response.ok) {
    console.log(`gone     ${name} (${response.status})`);
    continue;
  }
  read += 1;
  // eslint-disable-next-line no-await-in-loop -- same
  const now = JSON.stringify(count(await readAnswer(() => Promise.resolve(response))));
  const same = now === JSON.stringify(reports);
  if (!same) changed += 1;
  console.log(
    same ? `ok       ${name}` : `CHANGED  ${name}: ${JSON.stringify(reports)} is now ${now}`,
  );
}
console.log(`${read} of ${LIST.length} read, ${changed} changed`);
// Links disappear when their owners remove them. All of them at once means something else.
if (changed > 0 || read < LIST.length / 2) process.exit(1);
