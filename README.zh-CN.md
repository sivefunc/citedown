[![Citedown。留住来源。将 ChatGPT 的 Deep Research 报告保存为 Markdown，每条引用都有链接。](docs/banner.png)](https://citedown.joan.engineer/zh-CN/)

# Citedown

[网站](https://citedown.joan.engineer/zh-CN/) · [English](README.md) · [Español](README.es.md) · 中文

将 ChatGPT 的 Deep Research 报告保存为 Markdown，每条引用都链接到来源。支持 Chrome 和 Firefox。

![Citedown 弹窗及其保存的 Markdown 文件](store/screenshot-1.png)

- **即时完成。** 直接读取 ChatGPT 已经加载到页面中的报告，无需逐条打开引用。
- **链接准确。** 每条引用都保留全部来源，可用正文内链接或脚注。如果缺少来源，它会提示你，而不是猜测。
- **干净的 Markdown。** 表格、代码和公式可在 Obsidian、GitHub、Typora 及大多数编辑器中使用。
- **保护隐私。** 任何内容都不会离开你的浏览器，它只能访问 ChatGPT。
- **51 种语言。** 自动使用浏览器的语言。

## 为什么需要它

ChatGPT 可以把报告导出为 Markdown，但会丢掉链接。一份报告由两部分组成：正文，其中每条引用只是一个代码，例如 `citeturn1search0`；以及单独的列表，说明每个代码代表什么。“导出到 Markdown”和“复制内容”只保存正文。在一份真实的报告中，这意味着留下 71 个代码，而 112 个链接一个都没有。

Citedown 把列表放回去。[看看它如何工作](https://citedown.joan.engineer/zh-CN/)，页面中就有真正的弹窗。

## 使用方法

1. 打开一个包含已完成 Deep Research 报告的 ChatGPT 对话，或一份分享的报告。
2. 点击 Citedown 图标。
3. 点击 **下载** 或 **复制**。

如果对话中有多份报告，请从列表中选择。全屏打开的那一份排在最前面。如果缺少某一份，请在对话中滚动到它的位置，让 ChatGPT 加载它。

| 选项                     | 作用                                                              |
| ------------------------ | ----------------------------------------------------------------- |
| 链接：正文内             | `出行量上升 ([1](https://example.com), [2](https://example.org))` |
| 链接：脚注               | `出行量上升[^1][^2]`，来源列表放在文末                            |
| 添加标题、日期和对话链接 | 在文件开头以 YAML 格式写入这些信息                                |

## 安装方法

在应用商店上架之前，请从最新的 [CI 运行](https://github.com/sivefunc/citedown/actions/workflows/ci.yml) 下载对应浏览器的 zip，或[自行构建](README.md#develop)。

- **Chrome、Edge、Brave：** 解压后打开 `chrome://extensions`，开启**开发者模式**，选择**加载已解压的扩展程序**。
- **Firefox、Zen：** 打开 `about:debugging#/runtime/this-firefox`，选择**临时载入附加组件**，然后选中 zip。关闭浏览器后会失效。

需要 Chrome 123 或 Firefox 142 及以上版本。

## 参与贡献

开发说明见[英文 README](README.md#develop)。修正翻译只需编辑 `locales/` 中对应的文件，无需改动代码。

ChatGPT 没有公开 Citedown 所读取数据的格式，因此它可能随时变化。如果发生变化，弹窗会提示无法读取报告。

## 许可证

[MIT](LICENSE)。Citedown 是独立项目，与 OpenAI 没有关联，也未获得其认可或赞助。[隐私政策](PRIVACY.md)（英文）。
