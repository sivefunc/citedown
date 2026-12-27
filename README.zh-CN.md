<div align="center">

[![Citedown：保存 ChatGPT 的 Deep Research 报告并保留链接。一页带有失效链接的文稿，点击一下，同一页的链接就都恢复了。](docs/banner.png)](https://citedown.joan.engineer/zh-CN/)

**将 ChatGPT 的 Deep Research 报告保存为 Markdown，每条引用都链接到来源。**

[网站](https://citedown.joan.engineer/zh-CN/) · [安装](#安装) · [隐私](PRIVACY.md) · [参与贡献](CONTRIBUTING.md) · [更新日志](CHANGELOG.md)

[English](README.md) · [Español](README.es.md) · 中文

[![CI](https://github.com/sivefunc/citedown/actions/workflows/ci.yml/badge.svg)](https://github.com/sivefunc/citedown/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/sivefunc/citedown?color=1d4fc4)](https://github.com/sivefunc/citedown/releases/latest)
![Chrome 123 or newer](https://img.shields.io/badge/Chrome-123+-4285F4?logo=googlechrome&logoColor=white)
![Firefox 142 or newer](https://img.shields.io/badge/Firefox-142+-FF7139?logo=firefoxbrowser&logoColor=white)
![51 languages](https://img.shields.io/badge/languages-51-1d4fc4)
[![MIT license](https://img.shields.io/badge/license-MIT-555)](LICENSE)
<br>
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Bun 1.5](https://img.shields.io/badge/Bun-1.5-000000?logo=bun&logoColor=white)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-1d4fc4)
![Tested with Puppeteer](https://img.shields.io/badge/tests-Puppeteer-40B5A4?logo=puppeteer&logoColor=white)
![Website on Cloudflare](https://img.shields.io/badge/website-Cloudflare-F38020?logo=cloudflare&logoColor=white)
![No dependencies](https://img.shields.io/badge/dependencies-0-555)

</div>

## 它能做什么

ChatGPT 可以把报告导出为 Markdown，但会丢掉链接。在每条引用的位置，文件里只有一个离开 ChatGPT 就毫无意义的代码。Citedown 会在那里写上链接。

|                      | 文件中的内容                                                                     |
| -------------------- | -------------------------------------------------------------------------------- |
| ChatGPT 的导出       | `每个城市的出行量都上升了。citeturn1search0turn1search4`                         |
| Citedown，正文内链接 | `每个城市的出行量都上升了。([1](https://example.com), [2](https://example.org))` |
| Citedown，脚注       | `每个城市的出行量都上升了。[^1][^2]`，来源列表放在文末                           |

在一份真实的报告中，ChatGPT 的导出留下了 71 个代码，而 112 个链接一个都没有；Citedown 保留了全部 112 个。[网站](https://citedown.joan.engineer/zh-CN/)解释了原因并列出依据，还可以试用真正的弹窗。

![Citedown 弹窗及其保存的 Markdown 文件](store/screenshot-1.png)

此外，它还会：

- 修正公式，使其能在 Obsidian、GitHub 及大多数编辑器中显示
- 以文件名标注你上传的文件
- 支持别人分享给你的报告
- 在 ChatGPT 没有给出来源时提示你，而不是猜测

## 支持的浏览器

| 浏览器                      | 状态                       | 要求                    |
| --------------------------- | -------------------------- | ----------------------- |
| Chrome                      | Chrome 应用商店审核中      | 123 或更高版本          |
| Edge、Brave、Opera、Vivaldi | 与 Chrome 相同             | Chromium 123 或更高版本 |
| Firefox                     | Firefox 附加组件商店审核中 | 142 或更高版本          |
| Zen                         | 与 Firefox 相同            | Firefox 142 或更高版本  |
| Safari                      | 暂不支持                   |                         |

## 安装

在商店审核通过之前，可以手动安装。

**Chrome 及其他 Chromium 浏览器**

1. 下载 [citedown-chrome-1.0.0.zip](https://github.com/sivefunc/citedown/releases/download/v1.0.0/citedown-chrome-1.0.0.zip) 并解压。
2. 打开 `chrome://extensions`，开启**开发者模式**。
3. 选择**加载已解压的扩展程序**，然后选中该文件夹。

**Firefox 和 Zen**

1. 下载 [citedown-firefox-1.0.0.zip](https://github.com/sivefunc/citedown/releases/download/v1.0.0/citedown-firefox-1.0.0.zip)，不要解压。
2. 打开 `about:debugging#/runtime/this-firefox`。
3. 选择**临时载入附加组件**，然后选中 zip。关闭浏览器后，Firefox 会将其移除。

## 使用

1. 打开一个包含已完成 Deep Research 报告的 ChatGPT 对话，或一份分享的报告。
2. 点击 Citedown 图标。
3. 点击**下载**或**复制**。

如果对话中有多份报告，请从列表中选择，全屏打开的那一份排在最前面。如果缺少某一份，请在对话中滚动到它的位置，让 ChatGPT 加载它。

| 选项                     | 作用                               |
| ------------------------ | ---------------------------------- |
| 链接                     | 放在正文内，或作为脚注放在文末     |
| 添加标题、日期和对话链接 | 在文件开头以 YAML 格式写入这些信息 |

Citedown 会使用浏览器的语言，并记住你的选项。

## 技术栈

扩展没有任何依赖：你安装的只有本仓库中的代码。

|                                        |                                                                     |
| -------------------------------------- | ------------------------------------------------------------------- |
| 语言                                   | [TypeScript](https://www.typescriptlang.org)，严格模式              |
| 扩展                                   | Manifest V3，Chrome 和 Firefox 共用一套代码                         |
| 构建、测试、类型检查、代码检查和格式化 | [Bun](https://bun.com) 1.5                                          |
| 真实浏览器测试                         | [Puppeteer](https://pptr.dev)，使用 Chrome 和 Firefox               |
| 网站                                   | 纯 HTML 和 CSS，部署在 [Cloudflare](https://workers.cloudflare.com) |

测试使用虚构的报告，以及 37 份真实报告经过伪装的副本。[贡献指南](CONTRIBUTING.md)（英文）说明了具体做法，以及如何不写代码就修正翻译。

## 隐私

任何内容都不会离开你的浏览器。Citedown 没有服务器，没有统计分析，也没有广告。它只能访问 ChatGPT，并且只在你点击图标时读取报告。[隐私政策](PRIVACY.md)（英文）说明了每项权限的用途。

## 许可证

Citedown 是采用 [MIT 许可证](LICENSE)的自由软件。只要保留版权声明，你就可以使用、修改和分享它，包括用于工作。

网站使用的字体 STIX Two Text、Instrument Sans 和 IBM Plex Mono 采用各自的 [Open Font License](site/static/fonts/OFL.txt)。横幅插图由 Codex 制作。

## 作者

[Joan García](https://joan.engineer) 的独立项目。Citedown 与 OpenAI 没有关联，也未获得其认可或赞助。文中提到 ChatGPT 和 Deep Research，只是为了说明它适用于什么。

遇到问题？请[提交 issue](https://github.com/sivefunc/citedown/issues)，说明你使用的浏览器和预期的结果。请不要粘贴私人报告。
