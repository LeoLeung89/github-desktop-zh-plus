# 探源Hub 0.1.4 · 安装前请读

支持 Apple 芯片 Mac 和 macOS 13 或以上。联网下载约 556 MB，请预留 5 GB 空间。无需管理员密码、ChatGPT、外置盘或独立安装 Node.js。

1. 从 GitHub 下载 [TanyuanHub-0.1.4-arm64-test.zip](https://github.com/LeoLeung89/github-desktop-zh-plus/releases/download/v0.1.4/TanyuanHub-0.1.4-arm64-test.zip)，解压后打开「探源Hub安装助手」，选「安装到我的应用程序」或另选可写文件夹。默认位置是访达个人文件夹下的 Applications。
2. 助手从 GitHub 下载官方桌面版 4.0.1，核对文件和开发者签名，在本机生成探源Hub。网络中断时会在本次安装中自动重试，服务器支持时从断点继续下载。遇到同名文件会停止，不会覆盖。官方撤包或网络不通时无法安装。
3. 点「在访达中显示」，打开探源Hub。建议先退出其他 GitHub Desktop 实例。点「探索开源」浏览项目。选择「本机仓库与同步」打开自己的仓库。登录链接的默认打开程序可能改变。
4. 仅在授权仓库上推送。本机提交不会自动上传。搜索会把查询发给 GitHub，未登录时有请求限额。Copilot 问答和智能搜索另需授权，公开项目材料及问题会发给 Copilot。
5. 本机翻译和分析可选，未打包推理环境或模型。高级用户可在 ~/Library/Application Support/Yuantan/Data 下配置 mlx/bin/python 和 model 目录，依赖见 requirements.txt，模型为 MLX 格式的 Qwen2.5-1.5B-Instruct-4bit。没有模型也能浏览、普通搜索和管理仓库。
6. 自动构建更新需要 Apple 命令行工具。卸载时退出后把探源Hub应用移入废纸篓即可。仓库和用户数据保留。

[使用方法与注意事项](explore/GUIDE.md) 已内置在「探索开源」→「使用说明」，断网也能搜索。

## 如果 Mac 提示无法验证开发者

安装助手和生成的探源Hub均使用本地签名，未使用 Apple Developer ID 签名或 Apple 公证。官方基础程序的签名不能代替探源Hub自己的签名。

- 请先核对下载地址和发行页的 SHA-256 校验值。可将 ZIP 和校验文件放在同一个目录，在该目录的终端运行 `shasum -a 256 -c TanyuanHub-0.1.4-SHA256.txt`。校验值相同只能说明文件一致。
- 只有在你信任来源、确认文件未被篡改并了解风险后，若系统仅提示无法验证开发者，可参考 [Apple 官方说明](https://support.apple.com/zh-cn/102445)，尝试打开后进入「系统设置 → 隐私与安全性」，为这一个 App 选择「仍要打开」。
- 若系统提示恶意软件、已损坏，或设备策略不允许打开，请停止安装。不要关闭系统安全功能。

源码、安装脚本和许可随包提供，详见探源Hub源码中的 LICENSE 和 explore/NOTICE.txt。
