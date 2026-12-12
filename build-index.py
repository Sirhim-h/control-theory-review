"""Regenerate the local course search index and common assets after editing lessons."""
from pathlib import Path
import json, re, html
base=Path(__file__).resolve().parent/'dist'
def plain(s):
 return re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]+>','',s))).strip()
lessons=[]
catalogue={2:['mason'],3:['first-order','second-order','routh','steady','feedforward'],
           4:['locus','parameter','performance']}
for chapter,number,file in ((ch,i,f) for ch,files in catalogue.items() for i,f in enumerate(files,int(len(files)>1))):
 path=base/(file+'.html')
 if not path.exists():continue
 text=path.read_text('utf-8-sig')
 title=plain(re.search('<h1[^>]*>(.*?)</h1>',text,re.S)[1])
 index=[]
 for section in re.finditer('<section [^>]*id="([^"]+)"[^>]*>(.*?)</section>',text,re.S):
  sid,contents=section.groups()
  heading=re.search(r'<h2\b[^>]*>(.*?)</h2>',contents,re.S)
  if not heading:continue
  sub=[]
  for i,m in enumerate(re.finditer(r'<h3\b([^>]*)>(.*?)</h3>',contents,re.S)):
   explicit=re.search('id="([^"]+)"',m[1])
   sub.append([explicit[1] if explicit else f'{sid}-h{i}',plain(m[2])])
  index.append([sid,plain(heading[1]),sub])
 lessons.append(dict(file=file,n=number,ch=chapter,title=title,sections=index))
 print(file,title,len(index),sum(len(s[-1]) for s in index))
(base/'course-index.js').write_text('window.controlCourse='+json.dumps(lessons,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
# The course catalogue shares the cover's list but never mounts the cover artwork.
header=(base.parent/'header.html').read_text('utf-8').strip()
lesson_names={c['file'] for c in lessons}
def navigation(name):
 drop='inside' if name=='index' else 'cover'
 nav=re.sub(f'<!--{drop}-->.*?<!--/{drop}-->','',header,flags=re.S)
 nav=re.sub(r'<!--/?(?:cover|inside)-->','',nav)
 active='courses' if name in lesson_names else name
 if active in ('courses','experiments','library'):
  head,tail=nav.split('<nav ',1)
  tail=tail.replace(f'href="{active}.html"',f'href="{active}.html" aria-current="page"',1)
  nav=head+'<nav '+tail
 return nav

def render(path,text):
 name=path.stem
 if 'src="reader.js"' not in text:return
 if 'src="course-index.js"' not in text:
  libs='<link rel="stylesheet" href="vendor/katex/katex.min.css"><script src="vendor/katex/katex.min.js" defer></script>' if 'vendor/katex/katex.min.js' not in text else ''
  libs+='<link rel="stylesheet" href="study.css"><link rel="stylesheet" href="recall.css"><script src="course-index.js" defer></script>'
  text=text.replace('<script src="reader.js" defer></script>',libs+'<script src="reader.js" defer></script><script src="recall.js" defer></script>')
 text=text.replace('自控复习站','Control Study').replace('index.html#lessons','courses.html')
 text=re.sub(r'<header class="header">.*?</header>',lambda _: navigation(name),text,count=1,flags=re.S)
 if name!='index':
  def theme(m):
   classes=(m[1] or '').split()+['study']
   if name in lesson_names:classes.append('is-lesson')
   return '<body class="'+' '.join(dict.fromkeys(classes))+'">'
  text=re.sub(r'<body(?: class="([^"]*)")?>',theme,text,count=1)
  if 'name="theme-color"' not in text:
   text=text.replace('</head>','<meta name="theme-color" content="#192a42"></head>',1)
 path.write_text(text,encoding='utf-8')

for path in base.glob('*.html'):
 if path.stem!='courses':render(path,path.read_text('utf-8-sig'))

cover=(base/'index.html').read_text('utf8')
catalog=cover[cover.index('<section id="lessons"'):cover.index('</main>')]
catalog=catalog.replace('<h2>复习讲义</h2>','<h1>复习讲义</h1>')
head=cover[:cover.index('<body')].replace('自动控制原理 · Control Study','课程目录 · Control Study')
head=head.replace('#19120c','#192a42').replace('<link rel="preload" as="image" href="media/servo.png">','')
head=head.replace('<script src="vendor/gsap.min.js" defer></script>','')
head=re.sub('<!--legacy-catalog-->.*?<!--/legacy-catalog-->','',head,flags=re.S)
page=head+'<body class="course-directory"><a class="skip-link" href="#main">跳到讲义</a><header class="header"></header><main id="main">'+catalog+cover[cover.index('</main>'):]
render(base/'courses.html',page)
