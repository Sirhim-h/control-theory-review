"""在本地渲染第三章后两讲。python -X utf8 sites/control-review/lessons/render_precision.py"""
from pathlib import Path
import re,html
from urllib.parse import quote
import pymupdf as pdf

here=Path(__file__).resolve().parent
dist=here.parent/'dist'
root=here.parents[2]
files={'n':root/'笔记/自动控制原理笔记.pdf','s':next((root/'课件').glob('第3章*.pdf')),'b':root/'自动控制理论 课后习题.pdf','q':root/'往年考题/exam2005a.doc','a':root/'往年考题/exam2005akey.doc'}
labels=dict(n='手写笔记',s='第三章课件',b='教材课后题',q='05 级 A 卷',a='05 级 A 卷评分细则')
docs={k:pdf.open(path) for k,path in files.items() if k in 'nsb'}
import json
resources=json.loads((dist/'resource-index.js').read_text('utf-8-sig').split('=',1)[1].strip().rstrip(';'))
for k in 'qa':
 item=next(d for d in resources if d['name']==files[k].name)
 docs[k]=pdf.open(dist/item['url'])
def tex(x,tag='span'):
 x=html.escape(x)
 return '<'+tag+(' class="math"' if tag=='div' else '')+' data-tex="'+x+'">'+x+'</'+tag+'>'
def inline(x):
 return re.sub(r'\$([^$]+)\$',lambda m:tex(m[1]),re.sub(r'\*\*(.*?)\*\*',r'<strong>\1</strong>',x))
def figure(spec):
 key,cap=spec.split(' ',1)
 part,*coords=key.split(',')
 k=part[0]
 page=int(re.match(r'\d+',part[1:]).group())
 p=docs[k][page-1]
 w,h=p.rect.width,p.rect.height
 crop=pdf.Rect(*[float(v)*l/100 for v,l in zip(coords or ([8,12,94,86] if k=='s' else [0,0,100,100]),[w,h,w,h])])
 scale=min(3,1520/crop.width)
 pm=p.get_pixmap(matrix=pdf.Matrix(scale,scale),clip=crop)
 src='media/precision-'+part+'.png'
 pm.save(dist/src)
 title=labels[k]+' · 第 '+str(page)+' 页'
 link='library.html?file='+quote(files[k].name)+'&amp;page='+str(page)
 return f'<figure class="evidence"><figcaption><a href="{link}">{title} ↗</a>　{cap}</figcaption><a class="source-image" href="{src}"><img width="{pm.width}" height="{pm.height}" loading="lazy" src="{src}" alt="{title}，{cap}"></a></figure>'
def build(file,num,title,prev,nextlink,chapter=3,topic='线性系统的时域分析　/　3.6',chart=None):
 extra='<script src="precision.js" defer></script>' if chapter==3 else '<link rel="stylesheet" href="locus.css"><script src="locus.js" defer></script>'
 lines=(here/(file+'.md')).read_text('utf-8-sig').strip().splitlines()
 intro=lines.pop(0)
 body=[];links=[]
 for line in lines:
  t=line.strip()
  if not t:continue
  if t.startswith('# '):
   if links: body.append('</section>')
   key,label=t[2:].split(' ',1)
   links.append(f'<li><a href="#{key}">{label}</a></li>')
   body.append(f'<section id="{key}">')
   h=f'<h2>{label}</h2>'
   if key=='practice':h=f'<div class="practice-heading">{h}<a class="btn" data-return-to-lesson href="#main">返回讲义</a></div>'
   body.append(h)
  elif t.startswith('## '):body.append('<h3>'+inline(t[3:])+'</h3>')
  elif t.startswith('### '):body.append('<h4>'+inline(t[4:])+'</h4>')
  elif t.startswith('='):body.append(tex(t[1:],'div'))
  elif t.startswith('@') and chart:body.append(chart(t[1:]))
  elif t.startswith('%'):body.append(figure(t[1:]))
  elif t.startswith('!'):body.append('<p class="note"><strong>本部分小结　</strong>'+inline(t[1:])+'</p>')
  elif t.startswith('|'):
   data=t.strip('|').split('|')
   if body[-1].endswith('</tr>'):tag='td'
   else:body.append('<div class="table-wrap"><table>');tag='th'
   body.append('<tr>'+''.join('<'+tag+'>'+inline(z)+'</'+tag+'>' for z in data)+'</tr>')
  elif t=='/':body.append('</table></div>')
  elif t.startswith('<'):body.append(inline(t))
  else:body.append('<p>'+inline(t)+'</p>')
 doc=f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>第 {chapter} 章 · 第 {num} 讲　{title} · 自控复习站</title>
<link rel="stylesheet" href="vendor/katex/katex.min.css"><link rel="stylesheet" href="site.css"><link rel="icon" href="media/icon.svg">
<script src="vendor/katex/katex.min.js" defer></script><script src="math.js" defer></script>{extra}<script src="reader.js" defer></script></head>
<body><a class="skip-link" href="#main">跳到正文</a>
<header class="header"><div class="wrap"><a class="brand" href="index.html"><span class="brand-mark">Φ</span>自控复习站</a><nav class="navigation" aria-label="主导航"><a href="index.html#lessons" aria-current="page">讲义</a><a href="exam.html">考点与计划</a><a href="second-order.html#lab">实验</a><a href="library.html">资料库</a></nav></div></header>
<main id="main"><div class="page-intro"><div class="wrap"><span class="meta">第 {chapter} 章 · 第 {num} 讲　{topic}</span><h1>{title}</h1><p>{intro}</p></div></div>
<div class="wrap reader"><nav class="toc" aria-label="本讲目录"><h2>本讲目录</h2><ul>{''.join(links)}</ul></nav>
<article class="lesson">"""+'\n'.join(body)+f"""</section><nav class="turnpage"><a href="{prev[0]}.html">上一讲　{prev[1]}</a><a href="{nextlink[0]}">{nextlink[1]}</a></nav></article></div></main>
<footer class="footer"><div class="wrap"><a href="index.html#lessons">全部讲义</a>　<a href="library.html">课程资料库</a></div></footer>
<script src="reading-navigation.js" defer></script></body></html>"""
 (dist/(file+'.html')).write_text(doc,'utf-8')
 print(file,len(doc),doc.count('data-tex='),doc.count('<figure'))
if __name__=='__main__':
 build('steady',4,'系统型别与稳态误差',('routh','稳定性与劳斯判据'),('feedforward.html','下一讲　提高稳态精度与复合控制'))
 build('feedforward',5,'提高稳态精度与复合控制',('steady','系统型别与稳态误差'),('locus.html','下一讲　根轨迹方程与常规作图'))


 import runpy
 runpy.run_path(str(here.parent/'build-index.py'))
