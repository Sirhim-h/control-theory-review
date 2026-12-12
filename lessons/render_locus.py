"""从课程根目录运行 python -X utf8 sites/control-review/lessons/render_locus.py"""
import itertools, json, runpy
import numpy as np
from render_precision import build, files, labels, docs, root, resources, pdf, dist

files['s']=next((root/'课件').glob('第4章*.pdf'))
docs['s']=pdf.open(files['s'])
labels['s']='第四章课件'
for k,name,title in [('u','exam2004a.doc','04 级 A 卷'),('v','exam2004akey.doc','04 级 A 卷评分细则'),('h','IMG_5525.DNG','课堂板书')]:
 files[k]=root/name
 labels[k]=title
 docs[k]=pdf.open(dist/next(r['url'] for r in resources if r['name']==name))

# D(s)+gN(s)=0. Choose a finite viewport, with arrows pointing to the continuations.
cases={}
def case(key,d,n,lim,marks,variable='Kɡ'):
 cases[key]=(np.array(d,float),np.array(n,float),lim,marks,variable)
def cubic(key,a,b,scale=1):
 d=(-(a+b)+np.sqrt(a*a-a*b+b*b))/3
 gc=a*b*(a+b)/scale
 case(key,[1,a+b,a*b,0],[scale],[-2*(a+b),a+b,1.5*(a+b)],
      [('分离',-d*(d+a)*(d+b)/scale),('衰减振荡',gc/3),('临界稳定',gc),('越过虚轴',2*gc)],'K' if scale!=1 else 'Kɡ')
cubic('classic',1,2)
cubic('exam04',1,5,5)
cubic('31',2,5,10)
cubic('10',50,100,5000)
cubic('11',2,7)
cases['11'][3].insert(1,('ζ = 0.707',10.769937491))
cubic('17',2.5,6,15)
case('2',[2,1,0],[3,1],[-2,.4,.6],[('两实根',.2),('靠近零点',1)],'K')
case('32',[1,2,5],[1,2],[-8,2,3.1],[('汇合',2+2*np.sqrt(5)),('分开',8)])
case('33',[1,8,36,80,0],[1],[-9,5,7],[('实轴重根',64),('复重根',100),('临界稳定',260),('不稳定',450)])
case('4',[1,8,25,0],[1,6,25],[-13,2,6],[('题给增益',6.9),('继续增大',14)])
case('exam05',[1,-3,0],[1,1],[-7,5,3.8],[('分离',1),('过虚轴',3),('汇合',9),('稳定实根',12)])
case('positive',[1,5,8,6],[-1,-2],[-6,3,2.5],[('汇合',1.906652377),('过原点',3),('不稳定',6)],'k')
case('51',[1,4,20],[1,4],[-15,2,6],[('汇合',4+4*np.sqrt(5)),('分开',16)],'b')
case('52',[1,40,0],[30],[-46,6,22],[('分离',40/3),('共轭根',24)],'b')
case('6',[1,2,0],[-1,1],[-4,7,3],[('分离',4-2*np.sqrt(3)),('纯虚根',2),('汇合',4+2*np.sqrt(3)),('正实根',9)])
case('7n',[1,6,8,0,0],[1,1],[-7,3,4],[('稳定',4),('临界稳定',12),('不稳定',32)])
case('7p',[1,6,8,0,0],[-1,-1],[-7,4,4.5],[('分离',4.531644265),('不稳定',15)])
case('9',[1,5,6,0],[1,1],[-4,1,2.5],[('重根',.41858782039),('出现复根',2)],'a')
case('12',[1,0,16],[1,0],[-11,5,6],[('ζ = 0.5',4),('临界阻尼',8),('过阻尼',11)],'a')
case('13',[1,2,0],[1],[-3,1,2],[('5% 带下界',.6542674546),('临界阻尼',1),('超调 5%',1+(np.pi/np.log(20))**2)])
case('14',[1,21,95,75],[1,3],[-19,4,20],[('分离',32.369331336),('ζ = 0.5',286.54188444)])
case('15',[1,1.5,-1],[.25,-1,1],[-3,3,2],[('过原点',1),('分离',25/24),('纯虚根',1.5),('右半平面',10)],'K')
case('16a',[1,7,10,0,0],[1],[-8,4,5],[('不稳定',5),('分离',32),('四个复根',70)])
case('16b',[1,7,10,0,0],[2,1],[-8,4,5],[('稳定',8),('临界稳定',22.75),('不稳定',45)])
case('shift',[1,4.5,9,6.75],[1],[-7,4,5],[('碰到 −1 线',3.25),('临界稳定',33.75)],'k')

def chart(spec):
 key,title=spec.split(' ',1)
 d,n,lim,marks,var=cases[key]
 q=len(d)-len(n)
 poles=np.roots(d)
 zeros=np.roots(n)
 asym=[]
 if q:
  center=(sum(poles).real-sum(zeros).real)/q
  asym=[[center,(2*i+int(n[0]>0))*np.pi/q] for i in range(q)]
 # Include each breakpoint exactly. Match consecutive sets by minimum total displacement.
 end=max(t for _,t in marks)*1.1
 tail=max(end,(max(map(abs,lim))*2)**q/abs(n[0]) if q else 1e5)
 grid=np.unique(np.r_[0,np.geomspace(min(t for _,t in marks)*1e-5,tail,280),np.linspace(0,end,150),[t for _,t in marks]])
 perms=list(itertools.permutations(range(len(poles))))
 def xy(z):return [round(float(z.real),7),round(float(z.imag),7)]
 traces=[];last=poles
 for g in grid:
  roots=np.roots(np.polyadd(d,n*g))
  order=min(perms,key=lambda p:sum(abs(last[i]-roots[j])**2 for i,j in enumerate(p)))
  last=roots[list(order)]
  assert all(abs(np.polyval(d,z)+g*np.polyval(n,z))<1e-6*(1+abs(z)**len(poles)+g) for z in last)
  traces.append([xy(z) for z in last])
 stop=int(np.searchsorted(grid,end))+1
 data=dict(lim=lim,marks=[[label,int(np.searchsorted(grid,g))] for label,g in marks],
           var=var,asym=asym,zeros=list(map(xy,zeros)),g=grid[:stop].tolist(),points=traces)
 return f'<div class="rlab" data-case="{key}"><strong>{title}</strong><script type="application/json">'+json.dumps(data,separators=(',',':'))+'</script></div>'

units=[('locus','根轨迹方程与常规作图','4.1–4.2'),('parameter','零度根轨迹与广义根轨迹','4.2–4.3'),('performance','用根轨迹分析系统性能','4.4')]
for i,(name,title,section) in enumerate(units):
 prev=units[i-1][:2] if i else ('feedforward','提高稳态精度与复合控制')
 following=(units[i+1][0]+'.html','下一讲　'+units[i+1][1]) if i+1<len(units) else ('courses.html','返回课程目录')
 build(name,i+1,title,prev,following,4,'线性系统的根轨迹法　/　'+section,chart)
runpy.run_path(str(dist.parent/'build-index.py'))
