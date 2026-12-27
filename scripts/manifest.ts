import { version } from "../package.json";
import { ORIGINS } from "../src/tab.ts";

export const BROWSERS = ["chrome", "firefox"] as const;
export type Browser = (typeof BROWSERS)[number];

const icons = Object.fromEntries([16, 32, 48, 128].map((size) => [size, `icons/${size}.png`]));

const BROWSER_KEYS = {
  chrome: { minimum_chrome_version: "123" },
  firefox: {
    browser_specific_settings: {
      gecko: {
        // Permanent: Firefox's store ties the add-on to this id.
        id: "citedown@sivefunc",
        strict_min_version: "140.0",
        data_collection_permissions: { required: ["none"] },
      },
    },
  },
};

export const manifest = (browser: Browser): object => ({
  manifest_version: 3,
  name: "Citedown: Deep Research to Markdown",
  short_name: "Citedown",
  description: "__MSG_description__",
  version,
  default_locale: "en",
  icons,
  action: { default_title: "Citedown", default_popup: "popup.html", default_icon: icons },
  permissions: ["scripting", "storage", "downloads"],
  host_permissions: ORIGINS,
  ...BROWSER_KEYS[browser],
});
