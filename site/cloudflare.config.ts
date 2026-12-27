/** The website, on Cloudflare: only files, with no code on the server. */
export default {
  worker: {
    name: "citedown",
    compatibilityDate: "2026-12-01",
    domains: ["citedown.joan.engineer"],
    assets: { notFoundHandling: "404-page" },
  },
};
