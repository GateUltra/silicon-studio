# 离线装配

从 skill 目录向上两级的 packs/ 发现资料包，也可设置 SILICON_PACKS 为可信本地 packs 目录。目录内每个包有独立校验清单。仅使用可信来源，不加载陌生脚本。默认有包就选装全部已安装包，无包为 lite。

在 input/ 的同级创建 studio.json。示例 `{"edition":"signature","team":["euler","brunel"],"motion":"atlas","theme":"blueprint"}`。可用 packs 数组指定子集，选项有 scientists、voice、cinema、laboratory、pedagogy、themes。导师组从 scientists/profiles.json 选两个不同的键。主题有 atelier、blueprint、nocturne。运动有 optics、atlas、quiet。缺少点名的组件会报错。使用 `{"edition":"lite"}` 排除增强项。

signature 开启更近的观察镜头和深色控制台。真正的定制物理画面仍需作者按题意补充 Model.scene 或 Model.draw。人物为历史人物插图，讲授台词根据本课创作。语音为合成配音，与人物原声无关。生成的 source/assembly.json 记录实际选择。使用 course.py build source 重建不依赖原始资料包。重新编写时保留对应版本。
