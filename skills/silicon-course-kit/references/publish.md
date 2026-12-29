# 04 · 批处理、交接与复现

在技能包目录运行命令。技能的 package.json 固定了 Playwright 版本。依赖已装好时可直接执行，缺少时可在技能的独立工作副本中运行 `npm install --ignore-scripts --no-package-lock`，或使用外部工具目录。需要 Python 3.10+、Node 20+、FFmpeg 与 ffprobe、Playwright 和基于 Chromium 的浏览器。工具箱本身不联网。已有 Chrome 可用 CHROME_PATH 指定，Playwright 可在工作区或 NODE_PATH 下。检查 `python -B scripts/course.py doctor`。没有浏览器时可先做材料与模型。安装依赖须遵循当前用户的授权范围。

| 工作 | 命令 |
|---|---|
| 完整快速版 | `python -B K/scripts/fast.py . RUN`，数据合同见 [快速制作](fast.md) |
| 既有课程预检 | `python -B scripts/course.py inspect SRC` |
| 自定义课程骨架 | `python -B scripts/course.py init SRC` |
| 缺媒体时看课堂草稿 | `python -B scripts/studio.py build SRC PREVIEW` |
| 逐句录音差分计划 | `python -B scripts/course.py plan SRC plan.json` |
| 真实录音拼接 | `python -B scripts/studio.py assemble SRC RECORDED` |
| 题库、模型、轨道与格式 | `python -B scripts/course.py check SRC` |
| 完整单课 | `python -B scripts/course.py build SRC OUT` |
| 扫描 EXAMPLES 每个子目录的 course.json | `python -B scripts/course.py batch EXAMPLES OUT` |
| 复核单课 | `python -B scripts/course.py verify SRC OUT QA` |
| 向统一平台交接选定零件 | `python -B scripts/course.py parts SRC PARTS --only script,model,quiz,media,scene` |
| 交接全部目录 | `python -B scripts/course.py pack DIRECTORY NEW.zip` |

build 和 batch 可加 --web-only 免去影片，仍会制作同步页面、讲稿、字幕、测验、图解与 PDF。不要把这个选项用于需要完整视频的最终提交。正式 build 不接受 starter 或假录音。素材增量键由轨名、发音文本与声线组成。授权录完每句后在 takes 路径旁存同名 .sha256 文件，内容为 plan 的 token，下次只需补 record 项。完整混音母带可以直接提供，不应强行拆开重配。plan 只为逐句制作提供建议，不会外发或代替混音。

组件导出支持只带一个逗号分隔的子集。script 包含时间轴、导师信息、五轨对应的字幕和中英逐字稿。model 导出活动定义、lesson.js、oracle.cjs 和动作样例。quiz 是 JSON。media 导出可用配音、图和来源声明。scene 是场景助手及分镜。宿主依 [接口](contract.md) 注入 T、txt、bound、Instruments 等，不能把场景助手直接当完整网页。独立发布素材应同时附 CREDITS 和相关字体许可。可替换 assets/module 和 assets/player 里的样式与主题，保留 DOM id、时钟、判据和用户选择。

## 执行验收

> 作为第一次拿到包的助教，解压到新路径。先断网打开课程，播放两种语言，答错一次再改对，完成三个实验并保存报告。然后只用 skill、example 的原始数据与已声明依赖，从空目录重建。保存命令、输入散列、环境、具体错误、修正和复测结果。禁止把复制成品当作重建证据。

verify 需要独立空路径，写入浏览器截图、文件摘要、题库试跑、模型穷举及影片解码证据。Web-only 会明确标记无片。复查 [验收清单](acceptance.md)。端到端渲染耗时因 CPU 而异。PDF 时间戳、浏览器光栅化和编码器可能带来文件差异。以原始数据、可观察行为、逐轨时长、帧量和抽帧差异分别作证。保留版本、未解问题及实测范围。压缩时只选择整理过的交付目录，避免个人缓存、凭证、临时文件和长路径。
