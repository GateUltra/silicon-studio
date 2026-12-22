# 组件协议

## 分离交付

`studio.py build` 的 `--parts` 按逗号分隔，省略时使用 web。用 `--out` 选择独立目录。

| 选择项 | 内容 |
| --- | --- |
| `script` | 课程脚本、来源和不依赖页面的时钟 |
| `model` | 模型和独立题目数据，含输入、目标与关卡顺序 |
| `diagram` | 绘图模块、主题参数、模型、脚本和时钟 |
| `media` | 音轨、时间轴及各配音和字幕组合，不依赖播放器 |
| `web` | 全部组件和浏览器运行文件 |

组合 diagram 和 media 可以接入现有播放器。宿主负责清屏、背景、字幕和输入。图形逻辑尺寸为 1200 × 480，嵌入时等比缩放。透明序列保留图内标注。不要让模型读取页面样式或控制媒体。

## 时间轴与状态

音频主时钟单位为秒。`timing.json` 按音轨索引，每项包含 `id`、`start`、`speechEnd`、`end`。使用 `clock.js` 的 `at(cues, seconds)` 取得 `index`、`cue`、`p`。`p` 为句内进度。`map(from, to, seconds)` 按同 ID 映射音轨。`crossing(lesson, cues, previous, now)` 返回首个越过的停点索引，未命中为 −1。主动跳转直接更新游标。

脚本标签依次加载 clock、model、diagram。全局名为 `StudioClock`、`StudioModel`、`StudioDiagram`。也可用 CommonJS 分别加载。多课同页时独立保存各组接口。课件自带播放器使用 `CourseData`，独立宿主可将读取的课程或题目数据传给通用模型的 `configure`。切换配音或主题时保留当前实验状态。

## 判题模块

`initial(id)` 返回初始状态。`controls(id)` 描述整型控制量。`answer(id)` 返回一个验收用解。`grade(inputs,id,state)` 返回 `ok` 和按语言索引的 `note`。计算与图形必须使用同一份状态。

通用模型读取每题的 `controls` 与 `rules`。控制量包含唯一 `id`、多语 `label`、整数 `min`、`max`、`start` 和 `answer`。每条规则把 `weights` 中按控制量 ID 索引的系数与当前数值做点积，再按 `op` 指定的 `<=`、`>=` 或 `=` 与 `limit` 比较。下限或上限可直接写数值，也可给出 `inputs` 的键。所有约束同时满足才通过。失败时使用相应规则的多语 `note`。自定义学科算法时替换项目的 `model.js` 并保留接口，检查时不要以是否等于参考操作序列作为判据。

## 绘图模块

`draw(ctx,f)` 接受 Canvas 2D 上下文。`f` 包含 `lesson`、`beat`、`index`、`model`、`p`、`lang`、`cc`、`theme`，操作题增加 `task` 和 `state`。图形必须能从任意进度重建。

通用模块读取分镜或题目的 `art` 图形数组。`type` 支持 text、rect、circle、line。位置使用 `x`、`y`，矩形使用 `w`、`h`，线段终点使用 `x2`、`y2`，圆使用 `radius`。文字使用 `text`、`size`、`align`，按语种索引或直接提供文本。`color` 为主题键，`opacity` 控制透明度。`outline` 与 `stroke` 控制轮廓和线宽。`start` 与 `end` 规定句内动画区间。`from` 含数值属性的初值，图形本身的值作为终值。

要绑定状态，数值属性可用 `control`、`unit`、`offset` 与可选 `base` 表达。显示位置等于偏移量加当前控制值乘步长。用 `handle` 指定拖动轴 x 或 y，并在该轴坐标绑定非零步长。绘图返回的手柄含 `id,x,y,axis,unit`。宿主将指针反变换到逻辑坐标，按有符号步长取整，并限制到允许范围。复杂拓扑、波形、剖面及定制输入使用自己的绘图代码。

## 统一样式

`--skin` 指向共享版式目录。`theme.json` 规定颜色和字体，颜色采用六位十六进制。`frame.js` 的 `draw(ctx,f,diagram)` 控制 1280 × 720 构图、字幕和手柄映射。`skin.css` 控制浏览器端外观。缺省的 frame 与 CSS 从 neutral 读取。内置 neutral 和 paper 可分别用于深色和浅色显示。宿主已有构图时，只加载需要的模块。
