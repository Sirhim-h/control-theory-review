# 自动控制原理复习站

站点源码是 `dist/` 内的静态页面，`.openai/hosting.json` 保存当前 Sites 项目身份和部署目录。站点采用所有者私有访问。

- `index.html` 是讲义目录。讲义按章节分文件，当前已有 `first-order.html` 和 `second-order.html`。
- `exam.html` 记录考试范围、往年卷题号与答题规范。
- `library.html` 通过 `resource-index.js` 浏览原分组并在站内翻页。较大的扫描件保存为适合屏幕阅读的 PDF，照片与 RAW 板书使用图片预览。Office 预览由本地 Office 导出。原始文件保留在课程工作区。
- `lab/second-order.html` 是脱离聊天组件也能运行的实验，初始参数取 ζ=0.60、ωₙ=5 rad/s。

用户要求按每次授课同步。新增讲义或解析时，修改已有页或新建有稳定文件名的讲义页，更新首页链接，在同一轮用 Sites 的现有站点工作流发布并核查。源凭据每次向 Sites 获取，只从标准输入传给工作流脚本。发布成功以部署工具的成功状态和网址为准。

资料发生变动时，先为新增 Office 文件生成 PDF 预览，再按需执行 `prepare-resources.py` 重建资料目录。脚本依赖 pypdfium2、Pillow、reportlab、openpyxl，Office 和 DNG 预览从课程临时转换目录读取。只更新讲义时无需重新生成资料库。

第三方运行库：GSAP 3.13.0 和 PDF.js 4.10.38。PDF.js 许可证随站点保存。
