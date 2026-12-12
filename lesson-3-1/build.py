"""从本地讲义和三个 PDF 构建第 3 章第 1 讲。依赖 PyMuPDF，无网络请求。"""
from html import escape
from pathlib import Path
import re
import pymupdf

here = Path(__file__).resolve().parent
root = here.parents[2]
dist = here.parent / "dist"
sources = {
    "notes": (root / "笔记/自动控制原理笔记.pdf", 880, "《自动控制原理笔记》"),
    "deck": (next((root / "课件").glob("第3章*.pdf")), 600, "《第 3 章 线性系统的时域分析》课件"),
    "hw": (root / "自动控制理论 课后习题.pdf", 960, "《自动控制理论 课后习题》"),
}
# 区域坐标以各自上面的参考页宽为基准，页码从 1 开始。
regions = {
    'signals': ('notes',16,(65,138,858,534)),
    'signals-5': ('deck',3,(44,51,561,410)),
    'metrics': ('notes',16,(60,553,865,1188)),
    'settling': ('deck',9,(42,50,542,366)),
    'feedback': ('notes',17,(18,126,830,410)),
    'circuit': ('deck',11,(67,54,550,370)),
    'step': ('notes',17,(18,322,837,821)),
    'step-curve': ('deck',12,(65,52,530,183)),
    'step-points': ('deck',12,(60,52,533,383)),
    'responses': ('notes',18,(65,135,855,827)),
    'responses-4': ('deck',18,(53,54,551,370)),
    'impulse': ('deck',15,(71,65,550,297)),
    'ramp': ('deck',16,(55,53,542,369)),
    'inverse': ('notes',18,(65,827,799,872)),
    'design': ('notes',17,(18,823,830,980)),
    'time': ('deck',13,(50,60,554,374)),
    '31': ('hw',8,(51,133,815,295)),
    '32': ('hw',8,(51,240,815,351)),
    '37': ('hw',8,(51,637,870,794)),
}


def make_image(name):
    key, n, bounds = regions[name]
    path, width, title = sources[key]
    url = f'media/intro3-{name}.png'
    with pymupdf.open(path) as document:
        page = document[n - 1]
        clip = pymupdf.Rect(*(v * page.rect.width / width for v in bounds))
        zoom = min(1200 / clip.width, 1040 / clip.height)
        pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), clip=clip)
        pix.save(dist / url)
    return url, pix.width, pix.height, f'{title} PDF 第 {n} 页'


def typeset(tex, display=False):
    tag, style = ('div', ' class="math"') if display else ('span', '')
    source = escape(tex)
    return f'<{tag}{style} data-tex="{source}">{source}</{tag}>'


def inline(text):
    assert text.count('$') % 2 == 0, text
    line = re.sub(r'\$([^$]+)\$', lambda m: typeset(m.group(1)), text)
    return re.sub(r'\*\*(.*?)\*\*', r'<strong>\1</strong>', line)


images = {key: make_image(key) for key in regions}
body, toc = [], []
in_table = False
for line in (here / 'lecture.txt').read_text(encoding='utf-8').splitlines():
    if in_table and not line.startswith('|'):
        body.append('</tbody></table></div>')
        in_table = False
    if not line:
        continue
    if line.startswith('@'):
        slug, headings = line[1:].split(' ', 1)
        heading, short = headings.split('|')
        if body:
            body.append('</section>')
        body.append(f'<section id="{slug}">')
        toc.append(f'<li><a href="#{slug}">{short}</a></li>')
        if slug == 'practice':
            body.append(f'<div class="practice-heading"><h2>{heading}</h2><a class="btn" href="#review" data-return-to-lesson>返回讲义</a></div>')
        else:
            body.append(f'<h2>{heading}</h2>')
    elif line.startswith('!'):
        key, desc = line[1:].split(' ', 1)
        url, width, height, source = images[key]
        alt = escape(desc)
        body.append(f'<figure style="margin:1.5rem 0"><a class="source-image" href="{url}"><img loading="lazy" width="{width}" height="{height}" src="{url}" alt="{alt}"></a><figcaption><small>{source}　{alt}</small></figcaption></figure>')
    elif line.startswith('|'):
        cells = [inline(c) for c in line[1:].split('|')]
        if not in_table:
            body.append('<div class="table-wrap"><table><thead><tr>' + ''.join(f'<th scope="col">{c}</th>' for c in cells) + '</tr></thead><tbody>')
            in_table = True
        else:
            body.append('<tr>' + ''.join(f'<td>{c}</td>' for c in cells) + '</tr>')
    elif line.startswith('='):
        body.append(typeset(line[1:], display=True))
    elif line.startswith('##'):
        body.append(f'<h4>{inline(line[2:])}</h4>')
    elif line.startswith('#'):
        body.append(f'<h3>{inline(line[1:])}</h3>')
    elif line.startswith('~'):
        body.append(f'<p class="note">{inline(line[1:])}</p>')
    elif line.startswith('<'):
        body.append(line)
    else:
        body.append(f'<p>{inline(line)}</p>')
body.append('</section>')
content = '\n'.join(body)
target = dist / 'first-order.html'
# 复用站点统一导航，避免覆盖之后的站点外壳修改。
shell = target.read_text(encoding='utf-8').split('<main id="main">',1)[0]
shell = re.sub(r'<title>.*?</title>', '<title>第 3 章 · 第 1 讲　时域指标与一阶系统 · 自控复习站</title>',shell)
shell = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="结合课堂手写笔记、时域课件与教材原题，认识典型输入和性能指标，推导一阶系统响应，比较时间常数与误差带。">',shell)
target.write_text(shell + f'''<main id="main">
  <div class="page-intro"><div class="wrap"><span class="meta">第 3 章 · 第 1 讲</span><h1>时域指标与一阶系统</h1><p>同样是把夹爪移到目标位置，为什么有的动作慢慢靠近，有的会冲过头？从一条响应曲线开始，学会判断它动得多快、停得多准。</p></div></div>
  <div class="wrap reader">
    <nav class="toc" aria-label="本讲目录"><h2>本讲目录</h2><ul>{''.join(toc)}</ul></nav>
    <article class="lesson">
{content}
<nav class="turnpage"><a href="mason.html">上一讲　梅森公式</a><a href="second-order.html">下一讲　二阶系统的时域分析</a></nav></article>
  </div>
</main>
<footer class="footer"><div class="wrap">手写笔记第 16–18 页 · 第 3 章课件第 2–18 页 · 教材习题 PDF 第 8 页　<a href="library.html">查阅资料库</a></div></footer>
<script src="reading-navigation.js" defer></script>
<script src="intro3.js" defer></script>
</body>
</html>
''',encoding='utf-8')
print(target, len(toc), 'sections,', len(images), 'illustrations,', content.count('data-tex='), 'formulas')

