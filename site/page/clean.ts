/** Removes ChatGPT's citation codes from a text, whichever shape they arrive in. */

const PRIVATE = String.raw`\uE200(?:entity\uE202\["[^"]*","(?<name>[^"]*)"[^\uE201]*|[^\uE201]*)\uE201`;
/** Without their private characters, which many programs drop when pasting. */
const BARE = String.raw`(?:file)?cite(?:\W?turn\d+[a-z]+\d+)+`;
const OLDER = String.raw`【\d+†[^】\n]*】`;
const REFERENCE = String.raw`:contentReference\[oaicite:\d+\](?:\{index=\d+\})?`;
const CODES = new RegExp(
  `(?<space>[ \\t]*)(?:${[PRIVATE, BARE, OLDER, REFERENCE].join("|")})`,
  "gu",
);

export interface Clean {
  text: string;
  count: number;
}

export function removeCodes(text: string): Clean {
  let result = "";
  let count = 0;
  let end = 0;
  for (const match of text.matchAll(CODES)) {
    const { space = "", name } = match.groups ?? {};
    result += text.slice(end, match.index);
    // A name isn't a citation: it's part of the sentence.
    if (name === undefined) count += 1;
    else result += space + name;
    end = match.index + match[0].length;
  }
  return { text: result + text.slice(end), count };
}
