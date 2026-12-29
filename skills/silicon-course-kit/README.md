# Silicon Course Kit

**把一道 VLSI 算法题做成一堂可以动手验证的双语互动课。**

[下载独立技能](https://github.com/GateUltra/silicon-course-kit/releases/latest/download/silicon-course-kit.zip) · [技能入口](SKILL.md) · [快速编写](references/fast.md) · [验收标准](references/acceptance.md)

这是可单独安装的 Agent Skill。它提供两位原创导师、同步字幕、自动暂停实操、正确后续播、三关实验室和可评分的题库。学生可以关闭课堂暂停，也可以在片尾进入练习和挑战。网页支持桌面和手机横竖屏。

想为课程挑选历史导师、镜头、实验工具或主题，请使用 [Silicon Studio](https://github.com/GateUltra/silicon-studio)。Studio 已内置同一份 Course Kit，二选一即可。

## 第一次使用

1. 解压下载包，保留 `silicon-course-kit` 目录。可将它放到智能体的技能目录，或在工作区直接指向里面的 `SKILL.md`。
2. 新建独立的课程目录。在 `input/README.md` 里写清学习对象、算法、输入数据、单位、判定规则和允许的简化。把获准使用的材料放进 `input/`。
3. 在这个课程目录开启对话，使用以下指令。

> 使用 $silicon-course-kit，依据 input/README.md 制作完整双语互动课程。优先使用本地资源，实际出片并验证。交付离线网页、课程压缩包和验收记录。

智能体负责写讲解、建模、设计交互并独立复算。脚本负责合成、同步、渲染和检查。要接入自己的播放器，还可以[分别导出讲稿、实验模型、题库、媒体和画面](references/publish.md)。

## 制作环境

学生只需要浏览器。制作者需要 Python 3.10+、Node.js 20+、Playwright、Chrome 或 Chromium、FFmpeg 和 ffprobe。若缺少 Playwright，可在技能目录运行 `npm install --ignore-scripts --no-package-lock`。系统未自动找到浏览器时设置 `CHROME_PATH`。

快速出片使用本机中英 Kokoro 模型、词典、NumPy 和 sherpa-onnx。模型与语音运行库需另行准备，请按[语音与媒体说明](references/media.md)配置 `SILICON_VOICES`。可用已有的授权录音走[自定义制作流程](references/publish.md)。未安装语音时可先预览画面与交互。

假设技能目录和课程目录互为同级，在课程目录运行以下命令。后两条命令需要先由智能体准备 `design.json`、`model.js`、`oracle.cjs` 和 `CREDITS.txt`。

```shell
python -B ../silicon-course-kit/scripts/fast.py --doctor
python -B ../silicon-course-kit/scripts/fast.py . check01 --preview
python -B ../silicon-course-kit/scripts/fast.py . take01
```

每次使用新的输出目录。正式构建已包含预检。再次制作相同内容时会复用同一项目的匹配录音和视频缓存。

## 拿到的文件

| 位置 | 内容 |
| --- | --- |
| `take01/course/index.html` | 互动课、讲义、幻灯片、练习和题库入口 |
| `take01/course/film/` | 英文角色配音与中文两部 MP4 |
| `take01/course.zip` | 网页、源文件、录音、验收记录和可重建说明 |
| `take01/run.json` | 制作用时、缓存使用情况、装配信息 |
| `take01/qa/` | 模型复算、浏览器测试、截图与影片校验 |

分享时保留整个网页目录或解压后的课程包。线性 MP4 展示操作过程，学生动手请打开网页。正式交付前请人工复核单位、推导、术语读音和反馈。仅运行已审阅的本地脚本。

## 版本

4.0.1 使用 `$silicon-course-kit` 和 `scripts/course.py`。旧课中的构建命令仍有兼容入口。需要复原早期制作环境时，可取用 [2.0 的原始快照](https://github.com/GateUltra/silicon-course-kit/tree/v2.0.0)。
