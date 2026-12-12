'''Run with Python and PyMuPDF. Source excerpts in dist/media are reused.'''
import pymupdf as f
from pathlib import Path
import re,html
d=Path(__file__).resolve().parent
dest=d.parents[1]/'dist'/'media'
src=dest.parent/'routh.html'
text=(d/'lesson.txt').read_text(encoding='utf8')
head=(d/'intro.html').read_text(encoding='utf8')+'''  <div class="page-intro"><div class="wrap"><span class="meta">第 3 章 · 第 3 讲</span><h1>稳定性与劳斯判据</h1><p>上一讲的机械臂越摆越小。如果提高增益，它还能停稳吗？从手写笔记里的三颗小球出发，一步步算到旧卷的稳定增益范围。</p></div></div>
  <div class="wrap reader">
    <nav class="toc" aria-label="本讲目录"><h2>本讲目录</h2><ul>'''
body=[]
toc=[]
def mathtex(tex,display=False):
 q=html.escape(tex,quote=True)
 return f'<div class="math" data-tex="{q}">{q}</div>' if display else f'<span data-tex="{q}">{q}</span>'
def inline(line):
 assert line.count('$')%2==0,line
 return re.sub(r'\$([^$]+)\$',lambda m:mathtex(m.group(1)),re.sub(r'\*\*([^*]+)\*\*',r'<strong>\1</strong>',line))
def pic(key,desc):
 file=f'routh-{key}.png' if key in {'stability','table','exam'} else f'routh3-{key}.jpg'
 p=f.Pixmap(str(dest/file))
 cap=html.escape(desc)
 return f'<a class="source-image" href="media/{file}"><img loading="lazy" width="{p.width}" height="{p.height}" src="media/{file}" alt="{cap}"></a><p class="meta">{cap}</p>'
for ln in text.splitlines():
 if not ln:continue
 if ln.startswith('## '):
  key,short,long=ln[3:].split('|')
  if toc:body.append('      </section>')
  toc.append(f'<li><a href="#{key}">{short}</a></li>')
  title=f'<h2>{long}</h2>'
  if key=='practice':title=f'<div class="practice-heading">{title}<a class="btn" href="#array" data-return-to-lesson>返回讲义</a></div>'
  body.append(f'      <section id="{key}">{title}')
  continue
 if ln.startswith('### '):
  s=ln[4:];a=(f' id="{s.split("|")[0]}"' if "|" in s else '');tag=f'<h3{a}>{inline(s.split("|")[-1])}</h3>'
 elif ln.startswith('#### '):tag='<h4>'+inline(ln[5:])+'</h4>'
 elif ln.startswith('> '):tag='<p class="note">'+inline(ln[2:])+'</p>'
 elif ln.startswith('! '):tag=pic(*ln[2:].split(" ",1))
 elif ln.startswith('= '):tag=mathtex(ln[2:],True)
 elif ln.startswith('? '):tag='<details class="solution" open><summary>'+inline(ln[2:])+'</summary>'
 elif ln.startswith('/?'):tag='</details>'
 elif ln.startswith('||'):tag='<div class="table-wrap"><table><thead><tr>'+''.join('<th scope="col">'+inline(v)+'</th>' for v in ln[2:].split('|'))+'</tr></thead><tbody>'
 elif ln=='/|':tag='</tbody></table></div>'
 elif ln.startswith('|'):tag='<tr>'+''.join('<td>'+inline(v)+'</td>' for v in ln[1:].split('|'))+'</tr>'
 elif ln=='@gain':tag=(d/'gain.html').read_text(encoding='utf8')
 elif ln.startswith('<'):tag=ln
 else:tag='<p>'+inline(ln)+'</p>'
 body.append('        '+tag)
foot='''      </section>
      <nav class="turnpage"><a href="second-order.html">上一讲　二阶系统的时域分析</a><a href="index.html#lessons">全部讲义</a><a href="steady.html">下一讲　稳态误差与补偿</a></nav>
    </article>
  </div>
</main>
<footer class="footer"><div class="wrap"><p>原图取自《自动控制原理笔记》第 27–30 页、胡寿松笔记第 14 页、第三章课件第 66–90 页节选、05 级 A 卷与评分细则、《自动控制理论》第二版第 108–109 页。页码按各 PDF 文件从 1 数起，教材另标印刷页。<a href="library.html">查阅原资料</a></p></div></footer>
<script src="reading-navigation.js" defer></script>
</body>
</html>'''
result=head+''.join(toc)+'</ul></nav>\n    <article class="lesson">\n'+'\n'.join(body)+'\n'+foot+'\n'
assert result.count('<details')==result.count('</details>')
src.write_text(result,encoding='utf8')
print(len(result),len(re.findall('[一-龥]',result)),result.count('data-tex='),result.count('<img '),len(toc),result.count('<details'))
