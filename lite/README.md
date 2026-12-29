# 探源Hub 轻量版

[下载 0.1.1 测试版 · Apple 芯片 Mac](https://github.com/LeoLeung89/github-desktop-zh-plus/releases/download/lite-v0.1.1/TanyuanHub-Lite-0.1.1-arm64.zip) · [校验文件和版本记录](https://github.com/LeoLeung89/github-desktop-zh-plus/releases/tag/lite-v0.1.1)

解压后将「探源Hub 轻量版」拖到「应用程序」或外置盘，再打开。支持 macOS 13 及以上的 Apple 芯片 Mac。无需下载 GitHub Desktop、Git、Node 或模型。轻量版和完整版可并存，收藏分别保存在本机。轻量版不接管 GitHub 登录回调，不读取本地仓库。

本地签名，未经过 Apple 公证。请核对来源和发行页的 SHA-256 校验值。若首次打开提示无法验证开发者，请先阅读[首次打开说明](../INSTALL.md#如果-mac-提示无法验证开发者)。若提示已损坏、恶意软件或受到设备管理限制，请停止安装。

![精选项目](../screenshots/lite-light.png)

[使用方法与注意事项](GUIDE.md) 也可以在应用左下角离线查看和搜索。

## 用小智 AI 试一遍

1. 搜「小智」或粘贴 https://github.com/78/xiaozhi-esp32 ，点「查看项目」。可打开原仓库、核对发布文件或加入本机收藏。
2. 选择「本机分析」让模型读公开 README 的开头。也可以复制问题，打开 Copilot 网页自行粘贴，将回答粘回分析框。网页版可能需要登录和使用额度。
3. 在「二次开发」写下目标，展开预览，把项目链接、已有分析和目标一起复制给 Codex 或 WorkBuddy。这里只生成文本，不会自动下载、执行代码或发送问答。关闭详情前请复制需要保留的内容。

## 数据和模型

- 精选项目使用随版本提供的资料，星数、兼容性和许可证可能变化。搜索匹配本机精选并查询 GitHub 公开仓库，常用中文关键词会映射成英文，例如「截图」和「剪贴板」。每次最多返回 30 条在线匹配。热门榜读取 GitHub Trending 的日、周、月榜。
- 搜索词及打开分析时的项目标识会发给 GitHub。截图由项目原始图源加载。公开接口可能限流，请勿输入敏感信息。仓库内容和模型结论需要自行核实。
- macOS 26 及以上且系统模型可用时，可直接使用本机分析。还可以选择已有 MLX 环境的父目录，里面需要有 `mlx/bin/python` 和 `model/config.json`，参考[依赖版本](../requirements.txt)及 MLX 格式 Qwen2.5-1.5B-Instruct-4bit。应用会调用该目录的解释器执行随包的 ai.py，请仅选择自己信任的环境。点击「取消绑定」不会删除模型。
- 轻量版不包含仓库提交和同步。需要这些功能时请使用[完整版](../README.md)。更新轻量版请到发行页下载新包。

![深色界面](../screenshots/lite-dark.png)

## 源码构建

在 Apple 芯片 Mac 上使用含 macOS 26 或更新 SDK 的 Xcode，从仓库根目录运行 `bash lite/build.sh`，产物位于 dist。运行 `bash lite/test.sh` 检查项目库、搜索映射和交接，添加 `--online` 检查 GitHub 接口。可设置环境变量 LITE_TEST_MLX 指向可信模型父目录进行联网分析测试。

独立 SwiftUI 客户端，采用 [GPL-3.0-only](../LICENSE)。项目资料和截图归各自权利人所有。
