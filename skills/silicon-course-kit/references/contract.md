# 课程接口

作者端使用 Python 3.10+、Node 20+。编译命令从脚本位置定位模板。草稿使用 course.json 和 lesson.js，可选配立绘和录音。正式输入还需 materials.json、quiz.json、mentors.png、audio、CREDITS.txt、qa.json、oracle.cjs。采用 fab 主题时还需 backdrop.png。格式详见 [活动与题库](learning.md)。先从校准输入替换教学内容。编译只复制指定文件。lesson.js 与 oracle.cjs 会在本地执行，仅使用自己编写或审过的代码。生成站点支持直接从 index.html 打开。

## course.json

- id 使用短英文标识，version 每次改变规则时升级，二者隔离本地存储。code 是简短编号。tag、title、hard、章节及活动标题均为 [英文,中文] 纯文本。source 用原作业的 HTTPS 链接。outro 包含 title、invite 与短字符串 from、to。theme 选 city、scope、fab 或默认芯片封装。fab 允许放入背景实拍或授权插画 backdrop.png，另配双语 cover 为启动封面、station 为台号、probeTag 为测点编号。expertDesk 为 true 时桌面第三关切换到宽屏工作台。intro、briefing 可指向独立的工坊、最终关迎宾语音 ID。
- mentors 固定两位。name、role、field、brief、history、lesson 用双语，years 用字符串，sources 每项有 title、publisher 双语和 url。mirror 可传四个布尔值，已面向左边的姿态用 false。核实外链指向本人。
- book 每项就是一条同步台词。s 为 0 或 1，pose 为 0 到 3，title 为本镜标题，lines 为字幕序列。model 引用下文某个活动 id。values 覆盖默认参数，数值或 [起点,终点] 在这句内平滑补间。下一句要显式保留末值。需要分镜自定义参数时自由补充字段，用 frame 读取。chapters 为 [{at,title}]，从第 0 句开始。gates 的 at 为该句播完前要停下的零基序号，stopLead 为保护留白秒数，全轨都要留足。
- 可选 shot 为 {type,start,beats,hold}。start 是起始句索引，beats 是持续句数，跨句时在覆盖范围内每条重复同一配置。type 可选 wafer 晶圆寻址、city 城市到芯片、scope 检视台、instrument 自制 Canvas。scope 的 phase 可选 layers、finish。scopeLabels 为三行 [层名,规则标签]。仅在镜头与量纲吻合时使用。city 内置微缩三楼模型，结束镜头用 phase 为 finish、hold 为 true，cityResult 可填两条真实算式作为标签。城市或检视台的预设几何不符合新题时切到 instrument，明确编写新几何。主要讲解用自制的 Director.draw。给镜头结尾保留量测对象。
- gates、practice、levels 统一使用 {id,title,goal,vars,prompt,ok,retry,hints}。id 在三组及可选 extensions 里唯一。vars 把每个短键名映射到 [最小整数,最大整数,起始整数]，单键跨度不超过 1000。小数用整数数据库单位表示。简单题可写 target 对象。prompt、ok、retry 引用 replies 里存在的键。hints 是按层次排列的提示键数组。levels 恰好三项，最后一项还要有双语 stakes 和至少两条不同提示。每条 replies 有 s 和 lines，录音与字幕覆盖提示和点评。
- 发布版需要移除 starter，提供授权角色图、有声配音和来源。草稿允许双语字幕、合成静音时钟和本地徽标。媒体协议见 media.md。

## 编写 lesson.js

暴露顶层常量 Director。脚本位于宿主初始化之前，T(en,zh)、txt(pair)、esc、setValue 等只在回调内使用。不要覆盖播放器或依赖原项目的全局符号。

- measure(spec,values) 返回非空数组，每行 [本地化短标签,读数,布尔值]。全部严格为 true 才通过。基于当前几何和原始规则复算，不能信任学生填写的结果。允许阶段性小数。高级题判据独立于可视提示算法。
- draw({spec,values,rows,frame,p,q,task},ink) 返回 SVG 片段。p 是本句进度，q 为连续句号。task 在播放期间为空。通过 task.values 读取可编辑字段，task.history 可撤销。若需要全局取景，在 Director.shot(canvas,t) 里按 t∈[0,1] 确定性绘制。不要读系统时间或开启第二个帧循环。
- ink 暴露 box(x,y,w,h,填色,描边,圆角,线宽)、line(x,y,X,Y,色,宽)、dot(x,y,r,填色,描边)、label(x,y,文本,字号,色,对齐)、die(x,y,w,h,引脚间距)、plate(x,y,w,h,名称,色)、ruler(x,y,X,Y,值,色,偏移)、gauge(x,y,w,h,rows)、grip(key,svg)、act(动作,svg) 和 pine、slate、amber、gold、ink、brick、paper、mint。完整签名见 assets/player/instruments.js。背景点阵自动添加。thumb(i,ink) 返回章缩略图 SVG。
- drag(z,[x,y],d) 利用 d.grip、d.at、d.start.values 计算当前值。用 setValue(z,key,value) 更新后返回 true，处理舍入和钳位。松手通过课堂题即自动进入点评。按钮等价操作用 controls(z) 返回 ctrl('动作',显示文本) 拼接的 HTML。默认提供步进、撤销、提交，答题区始终保留提交。所有动态字符串先 esc。action(z,动作,坐标) 自定义离散操作。改变放入 z.values 以便撤销。内置 check、undo、set 键 整数、add 键 增量。清空记录等语义由 action 实现。commands(z) 提供补全白名单字符串数组，不执行 shell。复核命令与点击走同一判题。
- retry(spec,values,rows) 返回对应反馈键，hints(spec,values,rows) 返回渐进提示键数组。可让两位导师按失败原因接力。提示和正确回应均应适配所有音轨。
- 直接打开 ?lang=zh、?try=活动id、?t=秒数、?view=practice、?view=end、?view=challenge、?view=challenge&case=3 检查关键节点。

## 补充接口

固定对象用 fixed 保存，传入 Director.measure、Director.draw 与 Director.feedback 的值均已合并固定项。作者的 expected 只接收可调的原始变量，必须自行取固定值，避免与生产函数共用错误实现。显示行可用 null 代替第三个布尔值，仍须保留至少一个判定行。feedback(spec,values,rows,all) 可给与当前选择一致的文字。新建网络可写 network.nodes 和 network.edges，每条边用两个节点 ID 加可选权值。可用活动级 visible 计数字段对应 SVG 的 data-cell、data-edge 或自定义标记。节点与边须真实可见。

在人工编写的 course.json 中，compare 是提示语音 ID，compareValid 为真时必须有两种不同且合格的解，QA 动作也要提供活动 ID 后加 :compare 的第二条解。follow 默认继承范围兼容且同名的控制值，明确设 carry:false 后从新起点开始。所有审核数据应来自实际模型。通用工坊导师使用 fictional:true 标注虚构，不应添加虚构传记或来源。
