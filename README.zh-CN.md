<div align="center">

[![Citedown：保存 ChatGPT 的 Deep Research 报告并保留链接。一页带有失效链接的文稿，点击一下，同一页的链接就都恢复了。](docs/banner.png)](https://citedown.joan.engineer/zh-CN/)

**将 ChatGPT 的 Deep Research 报告保存为 Markdown，每条引用都链接到来源。**

[网站](https://citedown.joan.engineer/zh-CN/) · [安装](#安装) · [隐私](PRIVACY.md) · [参与贡献](CONTRIBUTING.md) · [更新日志](CHANGELOG.md)

[English](README.md) · [Español](README.es.md) · 中文

[![CI](https://github.com/sivefunc/citedown/actions/workflows/ci.yml/badge.svg)](https://github.com/sivefunc/citedown/actions/workflows/ci.yml)
![Chrome 123 or newer](docs/badges/chrome.svg)
![Firefox 142 or newer](docs/badges/firefox.svg)
![51 languages](docs/badges/languages.svg)
[![MIT license](docs/badges/license.svg)](LICENSE)
<br>
![TypeScript](docs/badges/typescript.svg)
![Bun 1.5](docs/badges/bun.svg)
![Manifest V3](docs/badges/manifest.svg)
![Tested with Puppeteer 26](docs/badges/puppeteer.svg)
![Website on Cloudflare](docs/badges/cloudflare.svg)
![No dependencies](docs/badges/dependencies.svg)

</div>

## 它能做什么

ChatGPT 可以把报告导出为 Markdown，但会丢掉链接。在每条引用的位置，文件里只有一个离开 ChatGPT 就毫无意义的代码。Citedown 会在那里写上链接。

```diff
- 每个城市的出行量都上升了。citeturn1search0turn1search4
+ 每个城市的出行量都上升了。([1](https://example.com), [2](https://example.org))
```

如果你更喜欢脚注，它会写成 `[^1][^2]`，并把来源列表放在文末。

在一份真实的报告中，ChatGPT 的导出留下了 71 个代码，而 112 个链接一个都没有；Citedown 保留了全部 112 个。[网站](https://citedown.joan.engineer/zh-CN/)解释了原因并列出依据，还可以试用真正的弹窗。

![Citedown 弹窗及其保存的 Markdown 文件](store/screenshot-1.png)

此外，它还会：

- 修正公式，使其能在 Obsidian、GitHub 及大多数编辑器中显示
- 以文件名标注你上传的文件
- 支持别人分享给你的报告
- 在 ChatGPT 没有给出来源时提示你，而不是猜测

## 安装

Citedown 正在 Chrome 应用商店和 Firefox 附加组件商店审核中。在此之前，只需一分钟即可手动安装。

### <img src="site/static/browsers/chrome.svg" alt="" width="22"> Chrome

<img src="site/static/browsers/edge.svg" alt="" width="20"> <img src="site/static/browsers/brave.svg" alt="" width="20"> <img src="site/static/browsers/opera.svg" alt="" width="20"> <img src="site/static/browsers/vivaldi.svg" alt="" width="20"> 也支持 Edge、Brave、Opera 和 Vivaldi，需要 123 或更高版本。

1. **[下载 Chrome 版](https://github.com/sivefunc/citedown/releases/download/v1.0.0/citedown-chrome-1.0.0.zip)** 并解压。
2. 打开 `chrome://extensions`，开启**开发者模式**。
3. 选择**加载已解压的扩展程序**，然后选中该文件夹。

### <img src="site/static/browsers/firefox.svg" alt="" width="22"> Firefox

<img src="site/static/browsers/zen.svg" alt="" width="20"> 也支持 Zen，需要 142 或更高版本。

1. **[下载 Firefox 版](https://github.com/sivefunc/citedown/releases/download/v1.0.0/citedown-firefox-1.0.0.zip)**，不要解压。
2. 打开 `about:debugging#/runtime/this-firefox`。
3. 选择**临时载入附加组件**，然后选中该文件。关闭浏览器后，Firefox 会将其移除。

## 使用

1. 打开一个包含已完成 Deep Research 报告的 ChatGPT 对话，或一份分享的报告。
2. 点击 Citedown 图标。
3. 点击**下载**或**复制**。

如果对话中有多份报告，请从列表中选择，全屏打开的那一份排在最前面。如果缺少某一份，请在对话中滚动到它的位置，让 ChatGPT 加载它。

它有两个选项，并会记住你的选择：

- **链接：** 放在正文内，或作为脚注放在文末。
- **添加标题、日期和对话链接：** 在文件开头以 YAML 格式写入这些信息。

Citedown 会使用浏览器的语言。

## 技术栈

扩展没有任何依赖：你安装的只有本仓库中的代码。

- **[TypeScript](https://www.typescriptlang.org)**：严格模式，配合 Manifest V3，Chrome 和 Firefox 共用一套代码。
- **[Bun](https://bun.com)**：用于构建、单元测试、类型检查、代码检查和格式化。
- **[Puppeteer](https://pptr.dev)**：在真实的 Chrome 和 Firefox 中测试构建好的扩展。
- **纯 HTML 和 CSS**：用于网站，部署在 [Cloudflare](https://workers.cloudflare.com)。

测试使用虚构的报告，以及 37 份真实报告经过伪装的副本。[贡献指南](CONTRIBUTING.md)（英文）说明了具体做法，以及如何不写代码就修正翻译。

## 隐私

任何内容都不会离开你的浏览器。Citedown 没有服务器，没有统计分析，也没有广告。它只能访问 ChatGPT，并且只在你点击图标时读取报告。[隐私政策](PRIVACY.md)（英文）说明了每项权限的用途。

## 许可证

Citedown 是采用 [MIT 许可证](LICENSE)的自由软件。只要保留版权声明，你就可以使用、修改和分享它，包括用于工作。

浏览器标志归其各自所有者所有。网站使用的字体 STIX Two Text、Instrument Sans 和 IBM Plex Mono 采用各自的 [Open Font License](site/static/fonts/OFL.txt)。横幅插图由 Codex 制作。

## 作者

[Joan García](https://joan.engineer) 的独立项目。Citedown 与 OpenAI 没有关联，也未获得其认可或赞助。文中提到 ChatGPT 和 Deep Research，只是为了说明它适用于什么。

遇到问题？请[提交 issue](https://github.com/sivefunc/citedown/issues)，说明你使用的浏览器和预期的结果。请不要粘贴私人报告。
