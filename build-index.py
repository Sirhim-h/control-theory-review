"""Regenerate the course catalogue, full-text index and common assets after editing lessons."""
from pathlib import Path
import hashlib, json, re, html

base=Path(__file__).resolve().parent/'dist'


def plain(s):
    return re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]+>','',s))).strip()


def unique(values):
    return list(dict.fromkeys(value for value in values if value))


LATEX_SYMBOLS = {
    r'\alpha':'α', r'\beta':'β', r'\gamma':'γ', r'\delta':'δ', r'\Delta':'Δ',
    r'\epsilon':'ε', r'\varepsilon':'ε', r'\zeta':'ζ', r'\eta':'η', r'\theta':'θ',
    r'\lambda':'λ', r'\mu':'μ', r'\pi':'π', r'\rho':'ρ', r'\sigma':'σ',
    r'\tau':'τ', r'\phi':'φ', r'\Phi':'Φ', r'\omega':'ω', r'\Omega':'Ω',
    r'\infty':'∞', r'\to':'→', r'\le':'≤', r'\ge':'≥', r'\neq':'≠',
    r'\times':'×', r'\pm':'±', r'\sqrt':'√', r'\sum':'Σ', r'\int':'∫'
}


def math_aliases(source):
    expanded=source
    for latex,symbol in LATEX_SYMBOLS.items():
        expanded=expanded.replace(latex,symbol)
    expanded=expanded.replace(r'\,',' ').replace(r'\;',' ')
    expanded=re.sub(r'\\(?:mathrm|text|operatorname)\{([^{}]*)\}',r'\1',expanded)
    expanded=expanded.replace('\\',' ')
    return expanded


def block_text(fragment):
    """Return searchable plain text while keeping data-tex formula sources."""
    fragment=re.sub(r'<(?:script|style)\b[^>]*>.*?</(?:script|style)>',' ',fragment,flags=re.S|re.I)
    formulas=[]
    for value in re.findall(r'\bdata-tex="([^"]*)"',fragment,re.I):
        value=html.unescape(value)
        formulas.append(value)
        formulas.append(math_aliases(value))
    display=plain(fragment)
    search=display
    if formulas:
        search+=' '+ ' '.join(formulas)
    return display,re.sub(r'\s+',' ',search).strip(),unique(formulas)


def exercise_numbers(text):
    found=[]
    for chapter,number in re.findall(r'(?<!\d)([2-8])\s*[-－—]\s*(\d{1,2})(?!\d)',text):
        found.append(f'{chapter}-{int(number)}')
    return unique(found)


def section_parts(sid,contents,lesson_title,section_title):
    headings=list(re.finditer(r'<h3\b([^>]*)>(.*?)</h3>',contents,re.S|re.I))
    ranges=[]
    if not headings:
        ranges=[(sid,section_title,contents)]
    else:
        ranges.append((sid,section_title,contents[:headings[0].start()]))
        for i,heading in enumerate(headings):
            attrs,title=heading.groups()
            explicit=re.search(r'\bid="([^"]+)"',attrs,re.I)
            part_id=explicit[1] if explicit else f'{sid}-h{i}'
            end=headings[i+1].start() if i+1<len(headings) else len(contents)
            ranges.append((part_id,plain(title),contents[heading.start():end]))

    parts=[]
    for part_id,part_title,body in ranges:
        display,search,formulas=block_text(body)
        if not display and not formulas:
            continue
        search=' '.join((lesson_title,section_title,part_title,search))
        numbers=exercise_numbers(search)
        kind='exercise' if numbers or re.search(r'习题|例题|随堂|练习|真题|级\s*A\s*卷',display,re.I) else 'lesson'
        parts.append(dict(
            partId=part_id,
            partTitle=part_title,
            sectionId=sid,
            sectionTitle=section_title,
            text=display,
            search=search,
            math=formulas,
            kind=kind,
            exerciseNumbers=numbers
        ))
    return parts


lessons=[]
search_documents=[]
catalogue={2:['mason'],3:['first-order','second-order','routh','steady','feedforward'],
           4:['locus','parameter','performance']}
for chapter,number,file in ((ch,i,f) for ch,files in catalogue.items() for i,f in enumerate(files,int(len(files)>1))):
    path=base/(file+'.html')
    if not path.exists():
        continue
    text=path.read_text('utf-8-sig')
    title=plain(re.search('<h1[^>]*>(.*?)</h1>',text,re.S)[1])
    index=[]
    document_start=len(search_documents)
    for section in re.finditer(r'<section\b[^>]*id="([^"]+)"[^>]*>(.*?)</section>',text,re.S):
        sid,contents=section.groups()
        heading=re.search(r'<h2\b[^>]*>(.*?)</h2>',contents,re.S)
        if not heading:
            continue
        section_heading=plain(heading[1])
        sub=[]
        for i,m in enumerate(re.finditer(r'<h3\b([^>]*)>(.*?)</h3>',contents,re.S)):
            explicit=re.search(r'\bid="([^"]+)"',m[1])
            sub.append([explicit[1] if explicit else f'{sid}-h{i}',plain(m[2])])
        index.append([sid,section_heading,sub])
        for part in section_parts(sid,contents,title,section_heading):
            part.update(file=file,n=number,ch=chapter,lessonTitle=title)
            search_documents.append(part)
    lessons.append(dict(file=file,n=number,ch=chapter,title=title,sections=index))
    print(file,title,len(index),sum(len(s[-1]) for s in index),len(search_documents)-document_start,'search parts')

(base/'course-index.js').write_text(
    'window.controlCourse='+json.dumps(lessons,ensure_ascii=False,separators=(',',':'))+';\n',
    encoding='utf-8')
payload=dict(
    version=1,
    lessons=[{key:lesson[key] for key in ('file','n','ch','title')} for lesson in lessons],
    documents=search_documents
)
payload_bytes=json.dumps(payload,ensure_ascii=False,separators=(',',':')).encode('utf-8')
search_index=dict(contentHash=hashlib.sha256(payload_bytes).hexdigest()[:16],**payload)
(base/'search-index.js').write_text(
    'window.controlSearch='+json.dumps(search_index,ensure_ascii=False,separators=(',',':'))+';\n',
    encoding='utf-8')
print('search documents',len(search_documents))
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
  text=text.replace('<script src="reader.js" defer></script>',libs+'<script src="reader.js" defer></script>')
 if '<script src="study-core.js" defer></script>' not in text:
  text=text.replace('<script src="reader.js" defer></script>','<script src="study-core.js" defer></script><script src="reader.js" defer></script>',1)
 if '<script src="search-index.js" defer></script>' not in text:
  text=text.replace('<script src="study-core.js" defer></script>','<script src="search-index.js" defer></script><script src="study-core.js" defer></script>',1)
 if '<script src="recall.js" defer></script>' not in text:
  text=text.replace('</body>','<script src="recall.js" defer></script></body>',1)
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

# Keep Pages URLs and bookmarks at the root while sharing the built assets.
for path in base.glob('*.html'):
    page=path.read_text('utf-8')
    if 'src="reader.js"' not in page:
        continue
    page=re.sub(r'\b(src|href)="(?=(?:media/|vendor/|[\w.-]+\.(?:js|css)"))',
                r'\1="dist/',page)
    (base.parent/path.name).write_text(page,encoding='utf-8')
