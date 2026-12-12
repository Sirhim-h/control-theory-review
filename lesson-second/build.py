"""Rebuild only the second-order lesson with original teaching material in ../dist/media.

Run with Python 3.9+ from any working directory. Source lines use $...$ for inline
math, =... for display math, %asset caption for a cited illustration and | for
tables. Header, lab and site navigation stay in the existing HTML shell.
"""
from pathlib import Path
from html import escape
import re
import struct

root = Path(__file__).resolve().parent
dist = root.parent / 'dist'
page = dist / 'second-order.html'
original = page.read_text(encoding='utf-8-sig')

def formula(source, tag='span'):
    spec = ' class="math"' if tag == 'div' else ''
    tex = escape(source)
    return f'<{tag}{spec} data-tex="{tex}">{tex}</{tag}>'

def inline(text):
    assert text.count('$') % 2 == 0, text
    return re.sub(r'\$([^$]+)\$', lambda m: formula(m[1]), text)

def illustration(spec):
    stem, caption = spec.split(' ', 1)
    if not stem.startswith(('second-order-', 'exercise-')):
        stem = 'second3-' + stem
    path = f'media/{stem}.png'
    image = (dist / path).read_bytes()
    assert image.startswith(b'\x89PNG'), path
    width, height = struct.unpack('>II', image[16:24])
    return (f'<a class="source-image" href="{path}"><img loading="lazy" '
            f'src="{path}" alt="{escape(caption)}" width="{width}" height="{height}"></a>'
            f'<p><small>{escape(caption)}</small></p>')

header = original.split('<main id="main">')[0]
footer = original[original.index('<nav class="turnpage">'):]
footer = re.sub(r'<footer.*?</footer>', '<footer class="footer"><div class="wrap"><p>资料取自《自动控制原理笔记》第 18–26 页、第 3 章时域课件、04 与 05 级 A 卷及评分细则、《自动控制理论》课后习题第 8–9 页。页码按 PDF 顺序标记。<a href="library.html">查阅原资料</a></p></div></footer>', footer, flags=re.S)
toc = []
article = []
table = False
opened = False
solution = False
for path in sorted(root.glob('[0-9]*.txt')):
    for raw in path.read_text(encoding='utf-8-sig').splitlines():
        line = raw.strip()
        if not line:
            continue
        if table and not line.startswith('|'):
            article.append('</tbody></table></div>')
            table = False
        if line.startswith('###'):
            article.append('<h4>'+inline(line[3:])+'</h4>')
        elif line.startswith('##'):
            title = line[2:]
            if '|' in title:
                ident,title = title.split('|',1)
                article.append(f'<h3 id="{ident}">{inline(title)}</h3>')
            else:
                article.append('<h3>'+inline(title)+'</h3>')
        elif line.startswith('#'):
            assert not solution
            if opened:
                article.append('</section>')
            name,rest = line[1:].split(' ',1)
            short,title = rest.split('|',1)
            toc.append(f'<li><a href="#{name}">{short}</a></li>')
            opened=True
            article.append(f'<section id="{name}">')
            heading = f'<h2>{title}</h2>'
            if name == 'practice':
                heading = '<div class="practice-heading">'+heading+'<a class="btn" href="#metrics" data-return-to-lesson>返回讲义</a></div>'
            article.append(heading)
        elif line == '@lab':
            article.append(re.search(r'<iframe class="lab-frame".*?</iframe>',original).group())
        elif line == '@解':
            assert not solution
            article.append('<details class="solution" open><summary>完整解析</summary>')
            solution = True
        elif line == '@完':
            assert solution
            article.append('</details>')
            solution = False
        elif line.startswith('='):
            article.append(formula(line[1:],'div'))
        elif line.startswith('!'):
            article.append('<p class="note">'+inline(line[1:])+'</p>')
        elif line.startswith('@diagram '):
            filename, caption = line[len('@diagram '):].split('|', 1)
            path = f'media/{filename.strip()}'
            assert (dist / path).is_file(), path
            article.append(
                f'<figure class="lesson-diagram"><a href="{path}">'
                f'<img loading="lazy" src="{path}" alt="{escape(caption.strip())}" '
                f'width="820" height="390"></a>'
                f'<figcaption>{inline(caption.strip())}</figcaption></figure>'
            )
        elif line.startswith('%'):
            article.append(illustration(line[1:]))
        elif line.startswith('|'):
            cells = [inline(c) for c in line[1:].split('|')]
            if not table:
                article.append('<div class="table-wrap"><table><thead><tr>'+''.join(f'<th scope="col">{c}</th>' for c in cells)+'</tr></thead><tbody>')
                size = len(cells)
                table = True
            else:
                assert len(cells)==size, cells
                article.append('<tr><th scope="row">'+cells[0]+'</th>'+''.join(f'<td>{c}</td>' for c in cells[1:])+'</tr>')
        else:
            article.append('<p>'+inline(line)+'</p>')
assert not table and not solution
article.append('</section>')
intro = '''<main id="main">
  <div class="page-intro"><div class="wrap"><span class="meta">第 3 章 · 第 2 讲</span><h1>二阶系统的时域分析</h1><p>机械臂已经到达指定位置，为什么还会继续往前走？从上一讲的一阶响应出发，看看速度怎样影响位置，再学会根据曲线调整系统参数。</p></div></div>
  <div class="wrap reader">
    <nav class="toc" aria-label="本讲目录"><h2>本讲目录</h2><ul>'''
out = header+intro+''.join(toc)+'</ul></nav>\n    <article class="lesson">\n      '+'\n      '.join(article)+'\n    '+footer
assert all(tag in out for tag in ['id="lab"','id="model"','id="practice"','id="metrics"','id="exam-example"','id="improve"','id="hw-7"'])
page.write_text(out,encoding='utf-8')
print(f"{len(toc)} sections, {out.count('<img ')} source figures, {out.count('data-tex=')} formulas")

