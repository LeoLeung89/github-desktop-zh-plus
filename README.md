<img src="branding/Yuantan-glass.png" width="88" alt="探源Hub">

# 探源Hub

[功能介绍与使用指南](https://leoleung89.github.io/github-desktop-zh-plus/) · [下载离线 HTML（两版通用）](https://github.com/LeoLeung89/github-desktop-zh-plus/releases/download/lite-v0.1.3/TanyuanHub-Guide.html)

**在 Mac 上发现开源项目，用中文读懂它，再决定要不要动手开发。**

两款都适用于 Apple 芯片 Mac，最低 macOS 13。只想找项目，建议先下载轻量版。

| 选择版本 | 适合你做什么 | 怎么安装 |
| --- | --- | --- |
| [下载轻量版 0.1.3](https://github.com/LeoLeung89/github-desktop-zh-plus/releases/download/lite-v0.1.3/TanyuanHub-Lite-0.1.3-arm64.zip) | 六个图文专题、热门榜、AI 找项目、问答、深度分析、项目对比 | 原生 Mac 应用，解压打开，2.40 MB |
| [下载完整版 0.1.4](https://github.com/LeoLeung89/github-desktop-zh-plus/releases/download/v0.1.4/TanyuanHub-0.1.4-arm64-test.zip) | 增强版，支持管理本机仓库、比较改动、提交和同步，或在应用内问 Copilot | 运行安装助手，另下载约 556 MB，装好约 1.21 GB |

两款都使用本地签名，未经 Apple 公证，首次打开可能被 macOS 拦截。请先阅读[轻量版说明](lite/README.md)或[完整版安装说明](INSTALL.md)。

## 使用方法与注意事项

- [轻量版指南](lite/GUIDE.md)　应用左下角点「使用说明与注意事项」，可搜索「收藏」「模型」或「交接」。
- [完整版指南](explore/GUIDE.md)　点「探索开源」→「使用说明」，可搜索「推送」「固件」或「登录」。

两版都随应用附带离线指南。下载安装前请先核对芯片、系统版本与签名提示。

## 轻量版 · 解压就能找项目

从「截图」「小智」这样的关键词开始，也可粘贴仓库地址。热门榜按日、周、月切换。在「AI 找项目」里描述需求，点「问 Copilot」快速提问或深度分析。选 2 至 3 个项目对比，再把讨论复制给 Codex 或 WorkBuddy。

**无需安装增强版。** 轻量版优先复用兼容增强版或本机 Copilot CLI。没有可用组件时，点「按需安装」确认下载官方 CLI（约 173 MB），按提示在终端登录。需要有 Copilot 权限的账号，可能消耗额度。普通搜索和收藏无需 Copilot。

![探源Hub 轻量版](screenshots/lite-light.png)

![小智 AI 问答示例](screenshots/lite-dark.png)

## 完整版（增强版） · 从发现项目到提交代码

基于 GitHub Desktop 的非官方中文增强版。顶部切换「探索开源」和「本机仓库与同步」，从看项目到管理版本都在一个窗口里完成。

**[下载 Mac 安装助手 · 0.1.4 测试版](https://github.com/LeoLeung89/github-desktop-zh-plus/releases/download/v0.1.4/TanyuanHub-0.1.4-arm64-test.zip)**　·　[安装说明](INSTALL.md)　·　[发行记录与校验文件](https://github.com/LeoLeung89/github-desktop-zh-plus/releases/tag/v0.1.4)

适用 Apple 芯片 Mac（macOS 13 及以上）。解压 ZIP，打开「探源Hub安装助手」，选择「安装到我的应用程序」。首次安装需从 GitHub 下载约 556 MB，请预留 5 GB 空间。

> 安装助手和生成的应用使用本地签名，未经 Apple 公证。首次打开可能被 macOS 拦截，请先看[首次打开说明](INSTALL.md#如果-mac-提示无法验证开发者)。下载时请选择上方安装助手，GitHub 自动生成的 Source code 是源码。

### 先找项目，再看能不能用

按用途浏览 ESP32、Mac 应用、游戏和模拟器，也可以直接搜仓库或看 GitHub 热门榜。以小智 AI 为例，点进卡片就能核对项目说明和发布文件，判断该下载固件还是克隆源码。

![在探索开源中按用途和芯片筛选 ESP32 项目](screenshots/catalog.png)

### 把改动看清楚，再同步

在「本机仓库与同步」里查看逐行差异，选中要提交的改动，写一句说明，提交到本机。想让别人看到时，再发布仓库或推送到 GitHub。

![示例仓库中 README 的新增内容和本机提交按钮](screenshots/repository.png)

### 带着项目资料继续开发

用 Copilot 快速问答或深度分析。选择「二次开发」，预览并复制项目地址、开发目标和已有问答，交给 Codex 或 WorkBuddy。你决定何时复制和执行。

![小智 AI 项目的二次开发提示词预览](screenshots/develop.png)

<details>
<summary>查看浅色登录页</summary>

![探源Hub 登录页](screenshots/welcome.png)

</details>

普通搜索和仓库管理无需本机模型。Copilot 需单独授权并可能消耗额度，问题和项目资料会发送给 Copilot。退出会清空本次问答。本机 AI 可选，需另配环境和模型。截图中的项目内容来自对应开源项目，推荐和可下载文件会随时间变化。

<details>
<summary>更多功能与使用边界</summary>

- **Mac 游戏**　为 Apple 芯片 Mac 精选开源游戏和模拟器，不设最低星数。仅给作者明确说明使用 AI 参与开发的游戏加上「AI 辅助」标签。模拟器不含游戏和固件。按类型浏览作者截图、阅读中文说明、核对最新正式发布的 ARM64 或通用包。下载由用户选择，游戏不会随增强版安装。与 Copilot 讨论游戏和复制开发任务时会自动带上目标平台。
- **ESP32 专题**　按语音音频、相机视觉、屏幕交互、智能家居和芯片筛选。区分预编译固件、开发库和示例，具体兼容性请核对板型和项目文档。
- **自动推荐**　每次启动后后台从 GitHub 更新 ESP32，运行期间每 6 小时刷新。支持按开发板、芯片和用途找项目，网络不通先看缓存或人工精选。
- **问 Copilot**　在项目卡片、详情或对比页提问。「快速问答」查项目说明和发布文件。「深度分析」按问题补充文档、代码与近期反馈。点击回答下方的来源可核对，右上角「最近问答」可继续对话。
- **二次开发**　点击项目或问答下方的「二次开发」，可填写目标或选「下载源码」「获取成品」「按讨论开发」。预览后复制到 Codex 或 WorkBuddy。只复制提示词，不调用外部开发助手，也不代替你下载或发布。
- **对比和物料**　对照板型、用途、许可、更新、发布、难度和分项评分。详情页提供带 README 原文的物料线索、本机 AI 解读和相似推荐。提及器件可能为可选件或板载件。
- **固件中心**　按页读取最新正式发布，分别显示独立固件与压缩包候选。按文件名筛选，仅手动保存。下载前后请核实作者、型号、版本、烧录地址和校验值。
- **项目图集**　点击图片放大，使用左右方向键看下一张，点项目名查看详情。精选卡片来自人工整理，全站搜索自动提取公开 README 配图，有时会出现非界面图或无图。
- **探索开源**　分类内继续加载更多项目。顶部搜索框按名称、关键词和仓库地址搜索 GitHub 全站，按回车使用普通搜索。
- **AI 找项目**　用中文描述场景，点击「开始查找」。Copilot 生成关键词并筛选真实 GitHub 候选，附匹配理由及部分候选的发布信息。结果用于初筛。
- **热门榜**　[GitHub Trending](https://github.com/trending) 日榜、周榜、月榜保留官网顺序。「新项目榜」另按仓库创建时间和累计星数筛选。
- **我的收藏**　在本机保存项目并跟踪正式发布版本。
- **本机 AI**　借助 MLX 和 Qwen2.5 生成中文简介、翻译 README 和分析项目。请核对原文后再执行安装操作。
- **探源Hub 更新**　检查官方稳定版本、匹配同版词典、合并本地增强模块并进行隔离启动测试。

Copilot 收到公开项目资料、问题及近期上下文。可能消耗账号额度，请勿输入隐私。退出应用清空本次问答，如需保留请先复制。交接包含同一组项目本次运行的全部问答与来源链接。本机路径默认不附上。

</details>

## 从哪里开始

这个仓库管理增强功能源码和构建脚本。打开项目文件夹不会自动安装或升级应用。修改源代码后需要重新构建并验证。详见 [维护和构建说明](MAINTENANCE.md)。

| 路径 | 内容 |
| --- | --- |
| `rebuild.py` | 获取并处理官方 4.0.1 安装包 |
| `explore/start.cjs`、`tabs.js` | 集成原工作台与增强页签 |
| `explore/core.cjs`、`ui.js` | GitHub 查询、下载、收藏和界面 |
| `explore/finder.cjs`、`browse.js` | 官方榜单、需求搜索与分类浏览 |
| `explore/games.json`、`games.cjs` | 游戏目录、截图来源和 Mac 游戏包筛选规则 |
| `explore/ai.py`、`requirements.txt` | 本机推理和 Python 依赖版本 |
| `explore/apply.cjs`、`dict.json` | 中文界面词典及替换逻辑 |
| `explore/update.py`、`maintenance.cjs`、`selftest.cjs` | 更新、验证和回退 |

## 许可证与来源

探源Hub原创代码、安装助手和自有图标采用 [GPL-3.0-only](LICENSE)。分发时请保留许可、署名和修改说明，并按协议提供对应源码。第三方组件沿用各自条款。

- [上游桌面应用源码](https://github.com/desktop/desktop)使用 [MIT](explore/desktop-MIT.txt)。官方二进制由使用者直接从 GitHub 获取，另受[应用条款](https://docs.github.com/en/site-policy/github-terms/github-open-source-applications-terms-and-conditions)约束。
- [中文词典](https://github.com/lldwb/github-desktop-zh-cn)保留 [GPL 第三版许可](explore/dict-LICENSE)及[来源与摘要](explore/NOTICE.txt)。
- 本项目不授予第三方商标和素材授权。请分发安装助手及对应源码，勿直接打包本地生成的应用、账号数据、模型或缓存。
