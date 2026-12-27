/** Real reports hold private things. This keeps them, and anyone's details, out of the repo. */
import { expect, test } from "bun:test";

import { Glob } from "bun";

const ALLOWED = [
  /(?:^|\.)example\.(?:com|org|net)$/,
  /^chatgpt\.com(?:\.example\.com)?$/,
  /(?:^|\.)web-sandbox\.oaiusercontent\.com$/,
];

const files = await Array.fromAsync(new Glob("**/*").scan(import.meta.dir));

test.each(files)("%s has no real sites, emails, phone numbers or chats", async (file) => {
  const source = await Bun.file(`${import.meta.dir}/${file}`).text();
  const text = source
    .replaceAll(/\$\{[^}]*\}/g, "0")
    // The list of public reports is the one place for real links.
    .replaceAll(
      file === "real/list.json" ? /https:\/\/chatgpt\.com\/(?:s|share)\/[\w-]+/g : /$^/g,
      "",
    );
  const hosts = [...text.matchAll(/https?:\/\/([\w.-]*\w)/g)].map((match) => match[1] ?? "");
  expect(hosts.filter((host) => !ALLOWED.some((allowed) => allowed.test(host)))).toEqual([]);
  expect(text.match(/[\w.+-]+@(?![\w.-]*example\.)[\w-]+\.[a-z]{2,}/gi) ?? []).toEqual([]);
  expect(text.match(/\+\d[\d ()-]{7,}\d/g) ?? []).toEqual([]);
  expect(
    text.match(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/g) ?? [],
  ).toEqual([]);
});
