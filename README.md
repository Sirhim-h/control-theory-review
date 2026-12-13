# Control Study · 自动控制原理

自动控制原理学习与复习平台

## 本机打开

在课程根目录双击「启动复习站.cmd」，或运行 `python -X utf8 sites/control-review/start-review.py`。默认地址为 http://127.0.0.1:4185/ 。启动器检查已有首页，内容一致时复用原服务。新起的服务在后台运行，只监听本机。关闭启动窗口不影响阅读。双击「停止复习站.cmd」结束该服务。电脑重启后需再次双击「启动复习站.cmd」。端口被其他应用占用时不会替用户停止进程。直接双击 HTML 会影响 PDF 预览与学习记录。

- 封面「开始复习」回到上次阅读位置。「全部讲义」和顶栏「课程学习」打开独立的蓝色目录 courses.html。学习区只通过「返回封面」回到机械臂首页。旧书签 #lessons 会转到新目录。
- 讲义左侧点击「课程目录」收起侧栏，点击左边的「目录」恢复。章名和讲名分别折叠。窄屏、沉浸阅读可用底部目录按钮。
- 学习进度只统计手动标记学完的小节。进度、阅读位置、侧栏状态、笔记、收藏和随堂检查保存在当前浏览器。可在设置中备份或恢复学习记录。换浏览器、使用 localhost 替代 127.0.0.1、换端口都会读到不同记录。
- 资料库自行导入的 PDF 存在当前浏览器的 IndexedDB 中。学习记录备份不含 PDF，务必保留原件。清理站点数据前请先备份。

## GitHub Pages

从 `main` 分支的根目录发布。修改 `dist/` 内的讲义或首页后，在仓库根目录运行 `python -X utf8 build-index.py`，一并提交生成的根目录页面和 `dist/` 更新。根目录页面保留原有网址，脚本、样式和插图从 `dist/` 加载。请勿单独编辑生成的根目录页面。

## 内容维护

`dist/` 是本地运行目录。首页与讲义共用 reader.js 和 study.css。entrance.js 管理机械臂动画和目录筛选。recall.js 负责随堂检查和错题本。reading-navigation.js 处理课后题返回。exam.html 保存考点和答题规范。

| 讲义 | 页面 | 内容源或生成脚本 |
| --- | --- | --- |
| 第二章结构图与梅森公式 | mason.html | 直接维护 HTML |
| 第三章第一讲 | first-order.html | lesson-3-1/build.py |
| 第三章第二讲 | second-order.html | lesson-second/build.py |
| 第三章第三讲 | routh.html | lessons/routh/render.py |
| 第三章第四、五讲 | steady.html、feedforward.html | lessons/steady.md、feedforward.md 和 lessons/render_precision.py |
| 第四章第一至三讲 | locus.html、parameter.html、performance.html | lessons/ 同名 Markdown 与 render_locus.py |

第四章复用 render_precision.py 的讲义模板。修改后在课程根目录运行 python -X utf8 sites/control-review/lessons/render_locus.py，依赖 PyMuPDF 和 NumPy，随讲义生成交互图的数据与课程索引。

改写已生成的讲义时优先改对应内容源，保留小节 ID 与图片出处。提取原页使用 PyMuPDF。新讲需登记首页目录、筛选组、build-index.py 和自测题库。更新讲义后，从课程根目录运行以下命令并检查输出。

```powershell
python -X utf8 sites/control-review/build-index.py
node validate-review.cjs
node --test sites/control-review/pdf-tools.test.mjs
```

build-index.py 使用 header.html 和 index.html 中的讲义列表生成各内页的首屏导航与独立的 courses.html，并重建搜索索引与共用脚本引用。请在模板或首页更新导航与列表，直接修改生成页的这些区域会在下次构建时覆盖。校验脚本检查 KaTeX 语法、资源路径、章内锚点和若干关键数值，不能替代人工审题。

交互实验在 experiments.html 和 experiments.js，涵盖时域响应、根轨迹、Bode 图、奈奎斯特曲线、PID。precision.js 管理第四、五讲的误差实验。第五章至第八章的课件可在目录中查看，尚未重写成完整讲义。

资料库用 resource-index.js 和 materials/ 保留课程原分组与预览。library.js 管理站内阅读，pdf-tools.js 管理导入、缩略图和截取。资料变动时才需运行 prepare-resources.py。该脚本依赖 pypdfium2、Pillow、reportlab、openpyxl 以及本地预先转换的 Office 和 DNG 预览。站内使用本地 KaTeX、GSAP 和 PDF.js。

本机启动不涉及发布。保留 .openai/hosting.json 内原有私有站点信息，启动和校验流程不连接 GitHub 或 Sites。课程讲义更新按 AGENTS.md 使用原私有 Sites 工作流，并核对发布状态与访问权限。
