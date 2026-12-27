# Store listing

What to paste in the Chrome Web Store and Firefox Add-ons (AMO) forms. The images are in this folder.

| Field    | Value                                                                       |
| -------- | --------------------------------------------------------------------------- |
| Name     | Citedown: Deep Research to Markdown                                         |
| Category | Chrome: Workflow & Planning. Firefox: Download Management                   |
| License  | MIT                                                                         |
| Website  | https://github.com/sivefunc/citedown                                        |
| Support  | https://github.com/sivefunc/citedown/issues                                 |
| Privacy  | https://github.com/sivefunc/citedown/blob/main/PRIVACY.md                   |
| Files    | `dist/citedown-chrome-<version>.zip`, `dist/citedown-firefox-<version>.zip` |

The short description is already in the extension, in every language.

## Description

### English

Save ChatGPT's Deep Research reports as Markdown, with every citation linked to its source.

• Instant: it reads the report already loaded in the page, instead of opening citations one by one.
• Exact links: every citation keeps all its sources, as inline links or as footnotes. If a source is missing, it tells you.
• Clean Markdown: tables, code and formulas work in Obsidian, GitHub, Typora and most editors.
• Private: nothing leaves your browser.

Open a chat with a finished report, or a shared report, click the icon, and choose Download or Copy.

Free and open source. Citedown is an independent project. It is not affiliated with, endorsed by or sponsored by OpenAI.

### Español

Guarda los informes de Deep Research de ChatGPT en Markdown, con cada cita enlazada a su fuente.

• Al instante: lee el informe ya cargado en la página, en vez de abrir las citas una por una.
• Enlaces exactos: cada cita conserva todas sus fuentes, en el texto o como notas al pie. Si falta una fuente, te avisa.
• Markdown limpio: las tablas, el código y las fórmulas funcionan en Obsidian, GitHub, Typora y casi cualquier editor.
• Privado: nada sale de tu navegador.

Abre un chat con un informe terminado, o un informe compartido, haz clic en el icono y elige Descargar o Copiar.

Gratis y de código abierto. Citedown es un proyecto independiente. No está afiliado a OpenAI ni cuenta con su respaldo o patrocinio.

### 中文

将 ChatGPT 的 Deep Research 报告保存为 Markdown，每条引用都链接到来源。

• 即时完成：直接读取页面中已加载的报告，无需逐条打开引用。
• 链接准确：每条引用都保留全部来源，可用正文内链接或脚注。如果缺少来源，它会提示你。
• 干净的 Markdown：表格、代码和公式可在 Obsidian、GitHub、Typora 及大多数编辑器中使用。
• 保护隐私：任何内容都不会离开你的浏览器。

打开包含已完成报告的对话，或一份分享的报告，点击图标，然后选择下载或复制。

免费开源。Citedown 是独立项目，与 OpenAI 没有关联，也未获得其认可或赞助。

## Chrome privacy form

- **Single purpose:** Save the Deep Research reports in the open ChatGPT tab as Markdown.
- **scripting:** Reads the report from the open tab when the user clicks the icon.
- **downloads:** Saves the Markdown file the user asks for.
- **storage:** Remembers two options: the link style and whether to add a header.
- **Host permissions:** ChatGPT shows its reports in frames on `*.web-sandbox.oaiusercontent.com` inside `chatgpt.com`. Both are needed to read them.
- **Remote code:** No.
- **Data collected:** None.

## Notes for the Firefox reviewer

The code is TypeScript bundled with Bun 1.5.0, not minified. To get the same files:

```sh
bun install --frozen-lockfile
bun run build   # writes dist/firefox
```

It needs a ChatGPT account with a finished Deep Research report. `bun run e2e firefox` tests it without an account, on a recreated page.
