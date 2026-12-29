# Silicon Studio

**为互动芯片设计课挑选导师、镜头和实验工具。** 从一道题出发，组合六个可选资料包，生成带双语影片、同步字幕、讲义、幻灯片、浏览器实验和测验的离线课程。

[下载 Silicon Studio](https://github.com/GateUltra/silicon-studio/releases/latest/download/silicon-studio.zip) · [核心 Skill](skills/silicon-course-kit/SKILL.md) · [课程编写指南](skills/silicon-course-kit/references/fast.md) · [按需导出组件](skills/silicon-course-kit/references/publish.md)

## 选一个就够了

| 你要做的事 | 从这里开始 |
| --- | --- |
| 想用自己的材料快速做完整一课，或只取判题与字幕等组件 | [Silicon Course Kit](https://github.com/GateUltra/silicon-course-kit) |
| 想挑选历史导师、调节画面，或给学生增加方案比较和工程变更实验 | **Silicon Studio**，已内置同版本的 Course Kit |

## 先试一下

将压缩包完整解压，双击 `index.html`。拖动 A 路延时，让两路时钟同时到达，再试着换一位导师。装配台会预览操作、角色和配色。选择资料包后，点击 **下载 studio.json**，把文件放在 `studio.py` 旁边。

Lite 仅用内置技能，Studio 允许任意挑选资料包，Signature 预选近景和夜航主题。三者共用一套课程格式。

| 资料包 | 学生能看到或操作什么 |
| --- | --- |
| Scientists · 导师 | 16 位历史导师的画像、动作和生平来源，可自动匹配或手选两人 |
| Voice · 配音 | 角色配对、专有名词读法、镜头节奏，支持 CAST、美式、英式、印度英语和普通话 |
| Cinema · 镜头 | 芯片入场、探针跟拍和近景观察 |
| Laboratory · 实验 | 固定基准，扫一个变量，比较读数，应用或撤销并导出结果 |
| Pedagogy · 教学 | 在条件改变后先预测再复核，单次枚举不超过 20,000 个组合 |
| Themes · 视觉 | 工坊、蓝图与夜航三种主题 |

人物台词属于教学创作，配音由合成声线演绎。完整课堂和实验室的动画、语音与验收在本地构建时生成。

## 从题面制作一课

**准备环境。** 生产需要 Python 3.10+、Node.js 20+、本机 Chrome 或 Chromium、Playwright、FFmpeg 和 ffprobe。在 Studio 根目录可用以下命令安装固定版本的 Playwright。已有依赖可跳过安装。合成模型、运行库和课程成品独立存放，语音需按[媒体指南](skills/silicon-course-kit/references/media.md)另行准备。

```shell
npm --prefix skills/silicon-course-kit install --ignore-scripts --no-package-lock
python -B studio.py doctor
python -B studio.py verify-packs
```

**创建项目。** 在 `input/README.md` 写清学习对象、算法、原始数据、边界和判定规则。准备好配置后，在 Studio 根目录执行以下命令。脚本只复制题面、核心技能与所选资料，生成输入指纹清单。

```shell
python -B studio.py workspace input my-course --config studio.json
```

省略 `--config studio.json` 可启用所有已安装资料包。也可以改为 `--lite` 或 `--packs scientists,voice,laboratory`。

**交给智能体。** 在 `my-course` 中开一个对话，把以下提示交给智能体。

> 仅使用本目录的 tool/skills/silicon-course-kit/SKILL.md 和 input/README.md，快速制作一门完整双语互动课。保留 studio.json，提交课程源文件并预检。正式配音和出片由 Studio 执行。

**出片。** 回到 Studio 根目录执行以下命令。若只看画面和交互，先用 `python -B studio.py preview my-course my-course/check01`，无需安装语音模型。正式构建自带预检。

```shell
python -B studio.py check my-course
python -B studio.py build my-course my-course/take01
```

打开 `my-course/take01/course/index.html` 查看课程。两部独立 MP4 在 `course/film/` 中。用 `course.zip` 交接整课、源文件和验收记录。查看 `run.json` 核对耗时与录音复用。多次构建使用新的输出目录，同一项目保留匹配缓存。

## 给课程负责人

- 想统一风格，可选[导出讲稿、模型、题库、语音或画面](skills/silicon-course-kit/references/publish.md)。可用 `python -B studio.py batch ../jobs ../takes --preview` 批量预览，去掉最后的参数正式制作。
- 可以单独安装 [Silicon Course Kit](skills/silicon-course-kit/README.md)。复制该技能时若还需要资料包，请保持 `skills/` 与 `packs/` 平级，或按照[装配选项](skills/silicon-course-kit/references/editions.md)配置。
- 只运行受信任的本地脚本和素材。检查题目、读音与教学叙事后再分享。复制网页时保留整个 `course/`，学生端只需浏览器。
- 4.0.1 采用装配台加内置 Skill 的结构。仍需旧版 `lesson.json` 流程时，使用 [v1.0.0](https://github.com/GateUltra/silicon-studio/tree/v1.0.0)。
