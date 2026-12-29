# 媒体流程

配音与字幕分开。CAST 使用两位导师各自的声线，gb、us、ind、zh 提供英式、美式、印度英语和普通话。按角色使用不同的音色，不克隆真人声音。中文先检查“行、重、长、角、相、量、薄、圈”等多音字及中英夹读。英文把单位、缩写和符号改写为可念的短语。字幕保留原来的数字、器件 ID 和符号。按自然偏快的语速录制，默认播放为 1×。主讲、操作和提示句逐一试听。

正式课程交付 cast、gb、us、ind、zh 五轨，cast 的两位讲者使用不同声线。允许先以 cast 和 zh 预览。SITE 是独立播放器目录，完整模块的该目录位于 OUT/player。

**有完整母带时**

每条 lines 固定 [en,zh,de,es,fr,ja,ko] 顺序。若只有部分字幕，从前向后保留至少英中，所有片段和回应语言数相同。不要复制英文假装翻译。tracks 键为 cast、gb、us、ind、zh。各自含 cast 两个声线 ID、time 数组和 msg 对象。time 为从 0 开始的每句开始时间，末项为整轨结束时间，长度等于句数加一，单位秒。audio/轨名.mp3 是主文件，也可用 file 指定无扩展名文件名。msg 每个回复 ID 指向 audio 目录下的 MP3 文件名词干。逐轨测量。录音相同时可让几条轨共用该句反馈。mentors.png 为四列两行 PNG。

**从零录制时**

1. course.json 的 tracks 先留空对象。加入 voices 对象，按上述轨名分别给定两位讲者的声线 ID。某句或回应可加 say 对象，用轨名覆盖发音文本。
2. 运行 `python -B scripts/studio.py lines SRC plan.json`。输出每句的 voice、text、path。默认 CAST 和三种英语口音可分别选适合两个角色的音色，普通话单独选。若几轨复用同一句，先校核讲者和转写。只在用户允许的条件下用其已选的录音方式或服务。脚本不会发送台词或读取凭据。按清单把 MP3 存入 SRC/takes/ 相应路径。
3. 执行 `python -B scripts/studio.py assemble SRC RECORDED`。将逐句 PCM 统一为 24 kHz，按实际样本数和 gap 静音计算时间轴。gap 最少覆盖该句 stopLead。用 RECORDED 代替 SRC 编译。检查每个交接、点评尾音和时间码。需要 ffmpeg 和 ffprobe。
4. 运行 `node scripts/render.cjs SITE movie.mp4 cast 24` 输出带字幕的 H.264/AAC 线性版。轨名和帧率可改，可选末尾参数为要导出的起点与片段长度，单位秒。运行时间取决于 CPU 和浏览器。视频按母带时长渲染课堂主线，选用对应字幕。可操作的问题、弹出菜单和三关实验只存在于交互网页。导出静音草稿没有真实配音，勿作为正式录音交付。

## 快速版的离线环境

只运行 `python -B K/scripts/fast.py --doctor` 确认路径和依赖。K 指技能根目录。Python 环境需要 numpy 和 sherpa_onnx，也可用资源目录中的 voice-rt 模块。资源根默认为 `~/.cache/silicon-course-kit/kokoro`，可用 SILICON_VOICES 指向仅含已获许可的通用模型、字典和运行库的目录。禁止从相邻课程找成品或旧配音。模型与运行库单独安装，不打包到 Skill。引擎缺失可以先 --preview，不能把预览标为已配音。需要用户许可才能下载或传出台词时先说明情况。

- kokoro-multi-lang-v1_0 内提供 model.onnx、voices.bin、tokens.txt、lexicon-us-en.txt、lexicon-gb-en.txt、espeak-ng-data。
- kokoro-int8-multi-lang-v1_1 内提供 model.int8.onnx、voices.bin、tokens.txt、lexicon-us-en.txt、lexicon-zh.txt、espeak-ng-data。
- 以 scripts/offline.py 的 DEFAULT 指定声线编号。检查 source/recording.json 里的实际读音文本。缓存指纹由实际台词、声线、语速、引擎版本决定，模型或词典有变动时用新工作目录。SILICON_JOBS=1 可用于内存有限的机器，默认最多四个并行语音进程。只缓存本项目文件。机器生成的声音不可当作真人原声。
- 本包的两位默认导师为虚构的电路设计师和验证工程师。scripts/portraits.cjs 是原创图标绘制源码。换用指定人物时按用户授权使用相应素材，用自定义课程合同提供肖像和人物出处。
