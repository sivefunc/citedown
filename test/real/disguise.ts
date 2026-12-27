/**
 * Turns a real report into one that says nothing, but is built exactly the same way: same
 * Markdown, same citations, same lengths and odd characters. Words, numbers, names and addresses
 * are replaced at random, so the original can't be worked out from the result.
 */

export type Bag = Record<string, unknown>;
export const isBag = (value: unknown): value is Bag => typeof value === "object" && value !== null;

const VOWELS = "aeiou";
const CONSONANTS = "bdfgklmnprstvz";
const ALPHABETS: [RegExp, string][] = [
  [/\p{Script=Han}/u, "山水火木金土日月田石竹米花草風雨雪雲星空春夏秋冬東西南北大小中"],
  [/\p{Script=Hiragana}/u, "あいうえおかきくけこさしすせそたちつてとなにぬねのはまやらわ"],
  [/\p{Script=Katakana}/u, "アイウエオカキクケコサシスセソタチツテトナニヌネノハマヤラワ"],
  [/\p{Script=Hangul}/u, "가나다라마바사아자차카타파하거너더러머버서어저고노도로모보소오조"],
  [/\p{Script=Cyrillic}/u, "абвгдежзиклмнопрстуфхцчшэюя"],
  [/\p{Script=Arabic}/u, "ابتثجحخدذرزسشصضطظعغفقكلمنهوي"],
  [/\p{Script=Greek}/u, "αβγδεζηθικλμνξοπρστυφχψω"],
  [/\p{Script=Latin}/u, "áéíóúàèìòùâêîôûäëïöüãõñç"],
];
/** Parts of the format, not of what the report says. */
const KEEP =
  /\\[A-Za-z]+|<\/?(?:br|sub|sup|b|i|details|summary)\s*\/?>|^[ \t>]*(?:`{3,}|~{3,})[\w-]*|^[ \t>]*\d+[.)](?=\s)|\[\^?\d+\]|&[a-z]+;|【\d+†[^】\n]*】|\uE200(?:cite|filecite)[^\uE201]*\uE201|\uE200\w+/gmu;
const ADDRESS = /(?:https?|file|browse|file-service):\/\/[^\s"'<>`\\|）【】」\uE000-\uF8FF]+/g;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const ID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;

export class Disguise {
  readonly #words = new Map<string, string>();
  readonly #hosts = new Map<string, string>();
  readonly #addresses = new Map<string, string>();
  readonly #vocabulary: Set<string>;

  /** `original` is everything the report says, so that no replacement is a word it really uses. */
  constructor(original: string) {
    this.#vocabulary = new Set(original.toLowerCase().match(/\p{L}+/gu));
  }

  #pick(from: string): string {
    return from.charAt(Math.floor(Math.random() * from.length));
  }

  #letter(letter: string, index: number): string {
    const lower = letter.toLowerCase();
    const isPlain = /[a-z]/.test(lower);
    const alphabet = ALPHABETS.find(([script]) => script.test(letter))?.[1] ?? "x";
    const next = this.#pick(isPlain ? (index % 2 ? VOWELS : CONSONANTS) : alphabet);
    return letter === lower ? next : next.toUpperCase();
  }

  /** The same word always gets the same replacement, so repetitions stay repetitions. */
  #word(word: string): string {
    const known = this.#words.get(word);
    if (known !== undefined) return known;
    let next = word;
    for (let attempt = 0; attempt < 50; attempt += 1) {
      next = word.replaceAll(/\p{L}/gu, (letter, index: number) => this.#letter(letter, index));
      if (word.length < 4 || !this.#vocabulary.has(next.toLowerCase())) break;
    }
    this.#words.set(word, next);
    return next;
  }

  #number(digits: string): string {
    const known = this.#words.get(digits);
    if (known !== undefined) return known;
    const next = digits.replaceAll(/\d/g, () => this.#pick("123456789"));
    this.#words.set(digits, next);
    return next;
  }

  #plain(text: string): string {
    return text
      .replaceAll(/\p{L}+/gu, (word) => this.#word(word))
      .replaceAll(/\+(?=\d)/g, "")
      .replaceAll(/\d+/g, (digits) => this.#number(digits));
  }

  /** Escaped characters are part of what the address says, so they change too. */
  #addressPart(part: string): string {
    return part
      .split(/(utm_source=chatgpt\.com|:~:text=|(?:%[0-9A-Fa-f]{2})+)/)
      .map((piece) => {
        if (piece === "utm_source=chatgpt.com" || piece === ":~:text=") return piece;
        if (!piece.startsWith("%")) return this.#plain(piece);
        try {
          return encodeURIComponent(this.#plain(decodeURIComponent(piece)));
        } catch {
          return "%20";
        }
      })
      .join("");
  }

  address(address: string): string {
    const known = this.#addresses.get(address);
    if (known !== undefined) return known;
    const [, scheme = "", host = "", rest = ""] =
      /^([\w-]+):\/\/([^/?#]*)(.*)$/s.exec(address) ?? [];
    let next = this.#hosts.get(host);
    if (next === undefined) {
      next = /^https?$/.test(scheme)
        ? `site${this.#hosts.size + 1}.example.com`
        : this.#plain(host);
      this.#hosts.set(host, next);
    }
    const result = `${scheme}://${next}${this.#addressPart(rest)}`;
    this.#addresses.set(address, result);
    return result;
  }

  /** Changes what `text` says and keeps how it's written. */
  text(text: string): string {
    const special = new RegExp(
      [KEEP, ADDRESS, EMAIL, ID].map(({ source }) => source).join("|"),
      "gimu",
    );
    let result = "";
    let end = 0;
    for (const match of text.matchAll(special)) {
      result += this.#plain(text.slice(end, match.index));
      const [found] = match;
      if (/^[\w-]+:\/\//.test(found)) result += this.address(found);
      else if (found.includes("@")) result += "mail";
      else if (new RegExp(ID.source, "i").test(found) && !found.startsWith("\uE200"))
        result += "id";
      else result += found;
      end = match.index + found.length;
    }
    return result + this.#plain(text.slice(end));
  }
}

/** Only what Citedown reads. Everything else ChatGPT sends is left out. */
function disguiseReference(reference: Bag, disguise: Disguise): Bag {
  const result: Bag = {};
  for (const key of ["matched_text", "title", "name", "alt", "clicked_from_title"]) {
    const value = reference[key];
    if (typeof value === "string") result[key] = disguise.text(value);
    else if (value === null) result[key] = null;
  }
  for (const key of ["url", "clicked_from_url"]) {
    const value = reference[key];
    if (typeof value === "string") result[key] = disguise.address(value);
  }
  if (typeof reference["type"] === "string") result["type"] = reference["type"];
  for (const key of ["items", "supporting_websites"]) {
    const value = reference[key];
    if (Array.isArray(value)) {
      result[key] = value
        .filter((item) => isBag(item))
        .map((item) => disguiseReference(item, disguise));
    }
  }
  return result;
}

const says = (value: unknown): string => JSON.stringify(value) ?? "";

/** Disguises one of the messages that hold a report. */
export function disguiseMessage(message: Bag, id: string): Bag {
  const { content, metadata } = message;
  const parts = isBag(content) && Array.isArray(content["parts"]) ? content["parts"] : [];
  const details = isBag(metadata) ? metadata : {};
  const references = Array.isArray(details["content_references"])
    ? details["content_references"]
    : [];
  const disguise = new Disguise(
    `${says(parts)} ${says(references)} ${says(details["async_task_title"])}`,
  );
  const {
    is_async_task_result_message: flag,
    async_task_type: type,
    async_task_title: title,
  } = details;
  return {
    id,
    create_time: Date.UTC(2026, 11, 1, 12) / 1000,
    content: {
      parts: parts.filter((part) => typeof part === "string").map((part) => disguise.text(part)),
    },
    metadata: {
      ...(flag === undefined ? {} : { is_async_task_result_message: flag }),
      ...(type === undefined ? {} : { async_task_type: type }),
      ...(typeof title === "string" ? { async_task_title: disguise.text(title) } : {}),
      content_references: references
        .filter((reference) => isBag(reference))
        .map((reference) => disguiseReference(reference, disguise)),
    },
  };
}

/** Disguises a whole answer from ChatGPT, keeping only the reports and where they were in it. */
export function disguiseAnswer(answer: unknown): Bag {
  const messages: Bag[] = [];
  const seen = new Set<unknown>();
  const search = (value: unknown): void => {
    if (typeof value === "string") {
      if (value.startsWith("{") && value.includes('"report_message"')) search(JSON.parse(value));
      return;
    }
    if (!isBag(value)) return;
    const { report_message: inFrame, plan, metadata, id } = value;
    if (isBag(inFrame)) {
      if (seen.has(inFrame["id"])) return;
      seen.add(inFrame["id"]);
      const title = isBag(plan) && typeof plan["title"] === "string" ? plan["title"] : "";
      const state = {
        plan: { title: new Disguise(title).text(title) },
        report_message: disguiseMessage(inFrame, `report-${seen.size}`),
      };
      messages.push({ metadata: { chatgpt_sdk: { widget_state: JSON.stringify(state) } } });
    } else if (isBag(metadata) && metadata["is_async_task_result_message"] === true) {
      if (seen.has(id)) return;
      seen.add(id);
      messages.push(disguiseMessage(value, `report-${seen.size}`));
    } else for (const item of Object.values(value)) search(item);
  };
  search(answer);
  return { messages };
}
