# GitHub Desktop 中文增强版

面向 Apple 芯片 Mac 的非官方本地增强项目。基于 GitHub Desktop 4.0.1，将中文仓库管理、开源项目搜索和本机 AI 放在同一窗口。

## 能做什么

- **本机仓库与同步**　查看改动、提交、切换分支、获取和拉取远端更新、推送提交。
- **ESP32 专题**　按语音音频、相机视觉、屏幕交互、智能家居和芯片筛选。区分预编译固件、开发库和示例，具体兼容性请核对板型和项目文档。
- **项目图集**　点击图片放大，使用左右方向键看下一张，点项目名查看详情。精选卡片来自人工整理，全站搜索自动提取公开 README 配图，有时会出现非界面图或无图。
- **探索开源**　中文关键词搜索、近期新建项目排行、Mac 安装包筛选、下载校验及源码克隆。
- **我的收藏**　在本机保存项目并跟踪正式发布版本。
- **本机 AI**　借助 MLX 和 Qwen2.5 生成中文简介、翻译 README 和分析项目。请核对原文后再执行安装操作。
- **增强版更新**　检查官方稳定版本、匹配同版词典、合并本地增强模块并进行隔离启动测试。

## 从哪里开始

这个仓库管理增强功能源码和构建脚本。打开项目文件夹不会自动安装或升级应用。修改源代码后需要重新构建并验证。详见 [维护和构建说明](MAINTENANCE.md)。

| 路径 | 内容 |
| --- | --- |
| `rebuild.py` | 获取并处理官方 4.0.1 安装包 |
| `explore/start.cjs`、`tabs.js` | 集成原工作台与增强页签 |
| `explore/core.cjs`、`ui.js` | GitHub 查询、下载、收藏和界面 |
| `explore/ai.py`、`requirements.txt` | 本机推理和 Python 依赖版本 |
| `explore/apply.cjs`、`dict.json` | 中文界面词典及替换逻辑 |
| `explore/update.py`、`maintenance.cjs`、`selftest.cjs` | 更新、验证和回退 |

## 当前限制与来源

此版本依赖本机外置盘路径、GitHub CLI、Python、Node 及另行部署的模型环境。仓库不含安装包、模型权重、用户资料和账号授权。暂未做面向其他电脑的通用安装和苹果公证。

上游为 [GitHub Desktop](https://github.com/desktop/desktop)。中文词典来自 [lldwb/github-desktop-zh-cn](https://github.com/lldwb/github-desktop-zh-cn)，见 [词典许可证](explore/dict-LICENSE) 和 [来源说明](explore/NOTICE.txt)。当前尚未为新增代码选定公开分发许可证。
