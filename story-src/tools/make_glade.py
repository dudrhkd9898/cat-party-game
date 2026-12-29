# 2·3챕터 숲 어귀: 숲 마을 그림(20)과 해변 그림(a_beach)의 결로 빚음. 해변에서 올라온 길(오른쪽), 창고 지을 흙 마당, 깊은 숲으로 가는 길(왼쪽 뒤), 앞을 감아 도는 강. python3 make_glade.py → co/data/glade.json, fine_glade.json, co/img/fine_glade(4).webp
from place import *
setpal(grass='#becf6c',grass_d='#a6bb5a',rim='#d2dc84',rim_low='#93a052',path='#ecd7ab',dirt='#dcb888',dirt_l='#ecd3a6',rock='#b39a9a',sand='#e3c79a',cream='#fbf1df',cream_d='#efdfc6'); SEA=-.56; BX=(-13,13,-9,9.8); IN=(-6.3,7.6,-4.3,4.4)
DIN=lambda p:(lambda xy:np.where(shapely.contains_xy(p,xy[:,0],xy[:,1]),-1.,1.)*shapely.distance(p.boundary,shapely.points(xy)))
wob=lambda p,a,f,s:sg.Polygon((lambda c:c+(lambda n:n*((fb(c,f,2,s)-.5)*2*a)[:,None])((lambda e:np.c_[e[:,1],-e[:,0]]/np.maximum(np.linalg.norm(e,axis=1,keepdims=True),1e-9))(np.roll(c,-1,0)-np.roll(c,1,0))))(np.array(p.segmentize(.10).exterior.coords)[:-1])).buffer(0)
line=lambda L,n=300:[tuple(p) for p in dense(L,n)]
rnd_=lambda p,r:p.buffer(-r).buffer(2*r).buffer(-r)
LANDP=sg.Polygon(line([(13.6,-3.9),(10.5,-4.15),(8.2,-3.75),(6.3,-3.95),(4.2,-3.62),(2.2,-3.78),(.2,-3.55),(-1.8,-3.55),(-3.2,-3.05),(-4.25,-2.2),(-4.95,-1.0),(-5.25,.4),(-5.35,1.9),(-5.3,3.6),(-5.45,5.6),(-5.4,9.9)])+[(-5.4,9.9),(13.6,9.9)]).buffer(0); LANDP=wob(LANDP,.10,.8,4)
WEST=wob(sg.Polygon(line([(-13.6,-3.3),(-10.4,-3.75),(-8.6,-3.3),(-7.55,-2.2),(-7.2,-.6),(-7.35,1.4),(-7.15,3.4),(-7.35,6.0),(-7.2,9.9)])+[(-7.2,9.9),(-13.6,9.9)]).buffer(0),.09,.9,7)
edge=DIN(LANDP); west=DIN(WEST)      # 음수 = 땅 안쪽
MAIN=[(13.6,-2.35),(9.5,-2.05),(6.8,-1.95),(4.7,-1.6),(2.6,-1.35),(.4,-.95),(-1.4,-.55),(-2.9,.35),(-3.55,1.6),(-3.65,2.9),(-3.35,4.3),(-2.95,5.8),(-2.75,9.9)]; DEEP=dense([(-3.62,2.7),(-3.35,4.3),(-2.95,5.8),(-2.75,9.9)],200); DS=np.r_[0,np.cumsum(np.linalg.norm(np.diff(DEEP,axis=0),axis=1))]; DT=cKDTree(DEEP)
def deep(xy): d,i=DT.query(xy); return d,DS[i]
def climb(xy): return 1.0*sm(.5,5.4,deep(xy)[1])      # 깊은 숲으로 올라가는 길의 높이
def bare(xy): return union([band(MAIN,[.62,.62,.62,.64,.66,.62,.60,.60,.58,.55,.52,.52,.55],xy),oval(-.45,1.75,2.15,1.42,xy),oval(2.1,.05,1.36,1.12,xy),oval(-2.35,.72,1.0,.80,xy),oval(-2.85,1.72,.95,.80,xy),oval(-1.22,-.12,1.0,.62,xy),band([(.1,-1.0),(-.1,.2),(-.3,1.0)],[.55,.8,1.],xy)])+.15*(fb(xy,1.1,2,9)-.5)+.05*(fb(xy,3.4,2,4)-.5)
hill=lambda xy:np.where((xy[:,1]>2.4)&(np.abs(xy[:,0]+3.2)<1.75),climb(xy),0.)+.045*(fb(xy,.5,2,3)-.5)*sm(3.2,4.4,np.hypot((xy[:,0]-.6)/1.35,(xy[:,1]-.7)))
B1=rnd_(sg.Polygon([(-5.0,3.75),(-4.62,3.2),(-4.40,3.7),(-4.22,4.6),(-3.92,5.7),(-3.72,7.2),(-3.62,9.9),(-5.3,9.9),(-5.2,5.6)]),.16); B2=rnd_(sg.Polygon([(-2.62,3.95),(-1.7,3.62),(-.6,3.72),(.5,3.56),(1.7,3.66),(2.35,4.1),(2.6,5.2),(2.6,9.9),(-1.85,9.9),(-2.05,6.0),(-2.35,4.9)]),.22); B3=rnd_(sg.Polygon([(2.2,4.1),(2.95,3.35),(4.3,3.02),(5.6,3.10),(6.4,3.8),(6.5,5.2),(6.5,9.9),(2.2,9.9)]),.22)
R1=rnd_(sg.Polygon([(6.62,1.7),(7.15,.85),(8.5,.42),(10.4,.52),(13.6,.3),(13.6,9.9),(6.2,9.9),(6.25,3.2)]),.25); R2=rnd_(sg.Polygon([(8.7,2.9),(10,2.35),(13.6,2.3),(13.6,9.9),(8.3,9.9),(8.2,4.7)]),.25); L2=rnd_(sg.Polygon([(-13.6,-.3),(-10.2,.0),(-8.9,.9),(-8.5,2.6),(-8.75,4.6),(-8.4,9.9),(-13.6,9.9)]),.25)
el=lambda x,y,a,b,s,k=.05:wob(sg.Polygon([(x+a*math.cos(t),y+b*math.sin(t)) for t in np.linspace(0,2*math.pi,80,endpoint=False)]),k,.6,s)
PA=el(-10.6,6.9,1.9,1.6,3); PB=el(1.5,7.3,1.7,1.45,5); PCk=el(6.9,8.6,1.6,1.2,7)
drop1=lambda Q:np.ones(len(Q)); TOPS=[(B1,1.35,'B1',3),(B2,1.55,'B2',5),(B3,.95,'B3',8),(R1,.85,'R1',11),(R2,1.75,'R2',14),(L2,1.35,'L2',17)]
RD=contour(bare,BX,.03,0.,.2).intersection(LANDP.buffer(.02)); dropE=lambda Q:1-sm(.10,.22,-edge(Q)); dropW=lambda Q:1-sm(.10,.22,-west(Q))
cliff(LANDP.buffer(-.035),lambda xy:hill(xy)-.015,SEA-.45,31,'rock0',lean=.12,amp=.10,row=.5); cliff(WEST.buffer(-.035),.235,SEA-.45,35,'rockW',lean=.14,amp=.11,row=.5)
HID=shapely.union_all([B2.buffer(-.35),B3.buffer(-.35),R1.buffer(-.35),B1.buffer(-.3)])
for k,q in enumerate(polys(LANDP.difference(RD).difference(HID))): turf(q,0.,.050,7+k,f'turf{k}',drop=dropE,hill=hill,area=.11)
turf(WEST.difference(L2.buffer(-.35)),.25,.055,21,'turfW',drop=dropW,area=.16,over=.10,dripk=.26)
flat(RD.buffer(.09).intersection(LANDP.buffer(-.012)),lambda xy:hill(xy)+.008*(fb(xy,1.2,2,5)-.5)*sm(1.6,2.6,np.hypot((xy[:,0]-.2)/1.5,xy[:,1]-1.9)),'road',area=.09)
for q,z,n,s in TOPS: cliff(q.buffer(-.04),z-.015,-.3 if n!='R2' else .5,40+s,'rock'+n,lean=.18,amp=.12,row=.52,ds=.18); turf(q,z,.07,60+s,'turf'+n,drop=drop1,area=.15,ds=.14,over=.12,dripk=.22,r=.055,na=4)
for q,z,n,s,ln in ((PA,4.3,'PA',21,.60),(PB,3.9,'PB',24,.5),(PCk,3.6,'PC',27,.5)): cliff(q.buffer(-.05),z-.02,.8,70+s,'rock'+n,lean=ln,amp=.16,row=.70,ds=.24); turf(q,z,.28,80+s,'turf'+n,drop=drop1,area=.20,ds=.15,over=.13,dripk=.55,r=.15,na=5)
LIDS=shapely.union_all([q for q,*_ in TOPS]); ld=DIN(LIDS); cd=DIN(shapely.union_all([PA,PB,PCk]))
def fields(xy): return dict(b=bare(xy),l=ld(xy),c=cd(xy),g=np.minimum(edge(xy),west(xy)),y=oval(-.45,1.75,2.1,1.38,xy),n=fb(xy,.7,3,21),n2=fb(xy,2.3,3,8))
def paint(F,xy):
    n,n2=F['n'],F['n2']; n3=fb(xy,9.,2,5); g=mixc(PAL['grass'],PAL['grass_d'],np.clip((n-.40)*2.4+(n2-.5)*1.2,0,1)*.85); g=mixc(g,PAL['rim'],np.clip((n2-.60)*4,0,1)*.30); g=g*(1+.06*(n3-.5))[:,None]
    on=F['l']<.165; e=np.where(on,np.abs(F['l']+.05),np.minimum(F['b'],-F['g']+.09)); g=mixc(g,PAL['rim'],(1-W01(.02,.16,e))*.60); g=mixc(g,PAL['grass_d']*.86,(1-W01(-.02,.03,e))*.72)
    p=mixc(PAL['path'],PAL['dirt_l'],np.clip((n-.42)*2.2+(n2-.5)*1.1,0,1)*.7); k=1-W01(-.35,.10,F['y']+(n2-.5)*.6); p=mixc(p,mixc(PAL['dirt'],PAL['dirt_l'],np.clip((n-.45)*2.4+(n2-.5),0,1)*.7),k*.85); p=p*(1+.05*(n3-.5))[:,None]; p=mixc(p,PAL['dirt']*.84,(1-W01(.0,.13,-F['b']))*.60)
    o=np.where(on[:,None],g,mixc(p,g,W01(-.012,.006,F['b']))); c=mixc(PAL['cream'],PAL['cream_d'],np.clip((n2-.5)*2,0,1)*.35*W01(.10,.45,-F['c'])); return mixc(o,c,W01(-.26,-.24,-F['c']))
R=Random(4); T=[]; bl=[]
def add(n,x,y,s,r=None): T.append([n,x,y,s,round(R.uniform(0,6) if r is None else r,2)]); bl.append((x,y))
for n,x,y,s in (('TreeG',3.32,2.42,.86),('PineN',-4.62,4.35,.86),('PineT',-4.55,5.7,.95),('TreeY',-4.72,3.68,.60),('TreeG',-4.35,7.1,.98),('PineN',-1.72,5.05,.98),('PineL',-1.42,4.15,.88),('TreeR',-.48,4.42,.88),('PineN',.42,4.22,.90),('TreeY',1.34,4.25,.82),('PineL',-.85,5.7,1.05),('PineT',.12,5.0,.98),('TreeG',-1.5,6.7,1.0),('TreeR',2.02,4.9,.84),
  ('TreeG',2.98,3.92,.80),('PineN',3.86,3.68,.90),('TreeY',4.92,3.62,.92),('PineL',5.82,3.95,.95),('TreeR',4.42,4.62,.95),('PineN',5.25,5.2,1.05),('PineT',3.45,5.0,1.0),('TreeY',6.1,5.3,1.0),('PineN',4.2,6.3,1.08),('TreeR',3.1,6.1,.95),
  ('TreeR',7.3,1.72,.86),('PineN',6.95,2.72,.95),('PineL',8.05,1.22,.92),('TreeG',7.45,3.85,.95),('TreeY',9.05,1.25,.90),('PineN',9.6,3.1,1.05),('PineL',10.5,1.45,1.0),('TreeR',9.35,4.2,1.0),('PineN',8.7,5.5,1.08),('TreeG',11.2,3.1,1.05),('PineT',7.4,5.5,1.0),('TreeY',10.6,4.7,1.05),('PineN',12.0,1.6,1.05),('PineL',12.2,4.2,1.1),
  ('PineN',-7.95,-.95,1.0),('TreeR',-8.35,.25,.92),('PineL',-7.95,1.9,.92),('TreeY',-8.6,-2.4,.90),('PineN',-9.5,-2.2,1.0),('PineT',-9.8,-1.0,1.05),('PineN',-9.2,1.6,1.0),('TreeR',-9.5,2.9,.98),('TreeG',-10.4,1.2,1.05),('PineL',-8.0,4.0,1.0),('PineN',-9.4,4.4,1.05),('PineN',-11.4,2.6,1.1),('PineL',-11.2,-1.6,1.05),('TreeY',-12.1,.6,1.0),('TreeG',-7.95,5.8,1.0),('PineT',-12.0,4.4,1.1)): add(n,x,y,s)
for x,y,s in [(R.uniform(-2.0,12.8),R.uniform(5.8,9.2),R.uniform(.98,1.22)) for _ in range(500)]+[(R.uniform(-12.8,-7.8),R.uniform(5.4,9.2),R.uniform(.98,1.2)) for _ in range(160)]:
    P=np.array([[x,y]]); 
    if all(math.hypot(x-a,y-c)>.90 for a,c in bl) and (ld(P)[0]<-.3 or west(P)[0]<-.3) and cd(P)[0]>.75 and deep(P)[0][0]>.95 and len(T)<96: add(R.choice(['PineN','PineT','PineL','TreeG','PineN','TreeR','TreeY','TreeG']),round(x,2),round(y,2),round(s,2))
for k,x in enumerate(np.arange(-12.4,13,1.0)):      # 숲 끝을 가리는 큰 나무
    if west(np.array([[x,9.4]]))[0]<-.2 or (x>-2.0): add(['PineN','TreeG','PineT','TreeR'][k%4],round(float(x),2),round(9.35+.2*math.sin(k*2.),2),round(1.38+.12*math.sin(k*3),2),k*2.2%6)
BU=[['BushG',-4.72,1.55,.85,.3],['BushP',-4.75,-.35,.72,1.],['BushL',-2.62,3.42,.70,.5],['BushN',-1.95,3.32,.78,2.],['BushG',2.12,3.32,.82,.2],['BushP',5.75,2.68,.78,1.3],['BushL',6.45,1.05,.82,.6],['BushG',5.98,1.38,.60,2.],['BushN',7.62,.02,.80,.8],['BushP',8.45,-.18,.72,.1],['BushL',-2.52,-2.55,.62,1.8],['BushG',-1.75,-3.02,.70,.4],['BushP',1.02,-3.12,.66,1.1],['BushO',3.95,-3.12,.70,.7],['BushN',5.95,-3.40,.78,.3],['BushG',7.35,-3.22,.78,2.2],['BushR',0,0,0,0],['BushL',-7.85,.95,.75,.9],['BushP',-7.85,-1.95,.8,.2],['BushG',-7.75,3.0,.78,1.4],['BushO',-4.42,3.52,.50,.3],['BushL',3.25,3.62,.62,1.],['BushO',.95,3.88,.62,.2],['BushP',6.65,4.4,.7,.4],['BushG',9.9,-3.2,.85,1.2],['BushN',-9.0,-3.1,.8,.5]]; BU=[q for q in BU if q[3]>0]
RK=[['Boul1',-4.42,.62,.62,.4],['Boul2',-4.85,.92,.62,1.],['Boul2',-4.62,-1.42,.62,1.4],['Peb1',-4.32,-1.72,1.3,2.],['Boul1',-2.75,-2.95,.55,.2],['Peb2',-.42,-3.25,1.4,.8],['Peb1',2.45,-3.32,1.3,2.7],['Boul2',5.05,-3.42,.62,0],['Peb2',4.72,2.72,1.3,1.1],['Boul2',2.62,2.92,.60,2.2],['Boul1',-7.75,.0,.72,1.0],['Boul3',7.02,.32,.62,.3],['Peb1',.92,-3.22,1.2,.4],['LogS',6.32,-2.95,.9,.4],['MushS',-1.62,3.42,1.1,.3],['MushS',-4.42,2.15,1.1,1.],['MushS',2.95,3.05,1.,2.],['Peb1',3.15,-2.3,1.,.6],['Peb2',-2.2,-1.75,1.,1.],['Peb1',5.4,-1.15,1.1,.2],['Boul1',9.2,-3.4,.75,1.2]]
WR=[(-6.35,.55,'Boul2',.85,.3),(-6.15,-2.35,'Boul1',.80,1.2),(-5.55,-3.35,'Boul3',.85,.5),(-2.6,-4.45,'Boul1',.75,2.),(1.6,-4.65,'Boul2',.85,.8),(5.4,-4.85,'Boul1',.90,.1),(-6.3,3.4,'Boul1',.8,.6),(8.9,-5.1,'Boul3',1.,.2)]
KEEP=[(4.55,1.35,1.15),(-3.65,-1.80,.80),(5.8,-.45,.5),(-2.75,.75,.8),(-2.95,1.75,.9),(2.1,.1,1.35)]
C3=np.array([[R.uniform(-9.6,10.4),R.uniform(-3.7,5.6)] for _ in range(12000)]); e3,b3,w3_,l3=edge(C3),bare(C3),west(C3),ld(C3); keep=[(q[1],q[2],.36*q[3]+.05) for q in BU]+[(q[1],q[2],.30) for q in RK]+[(q[1],q[2],.22) for q in T]; SM=[]
for (x,y),e,b,w,l in zip(C3,e3,b3,w3_,l3):
    if not (e<-.14 or w<-.14) or abs(l)<.17 or (l>0 and b<.12) or any(math.hypot(x-a,y-c)<r for a,c,r in keep): continue
    if any(math.hypot(x-a,y-c)<r*.8 for a,c,r in KEEP[:2]) : continue
    if all(math.hypot(x-q[1],y-q[2])>.31 for q in SM) and len(SM)<250: SM.append([R.choice(['Tuft1','Tuft2','Tuft3']*4+['FlowW','FlowP','FlowY']),round(x,2),round(y,2),round(R.uniform(1.0,1.5),2),round(R.uniform(-.6,.6),2)])
for k,(x,y,n) in enumerate(((-3.28,-1.62,'FlowP'),(-3.98,-1.46,'FlowY'),(-3.60,-1.30,'FlowW'),(-3.20,-2.02,'FlowY'),(-4.05,-1.86,'FlowP'),(-3.42,-2.34,'FlowW'),(-3.82,-2.30,'FlowP'),(-3.06,-1.36,'FlowW'),(-3.72,-1.02,'FlowP'))): SM.append([n,x,y,1.45+.12*(k%3),.4*(k%4)-.6])      # 꽃이 핀 곳(3챕터 바구니 자리)
obst=[(q[1],q[2],.20*q[3]+.05) for q in T if q[2]<3.4 and ld(np.array([[q[1],q[2]]]))[0]>0]+[(q[1],q[2],.25*q[3]) for q in BU if ld(np.array([[q[1],q[2]]]))[0]>0]+[(q[1],q[2],.34*q[3]) for q in RK if q[0].startswith('Boul')]
spots=[(q[1],q[2],.10*q[3],.42) for q in T]+[(q[1],q[2],.22*q[3],.40) for q in BU]+[(q[1],q[2],.26*q[3],.36) for q in RK if q[0].startswith('Boul')]+[(2.1,.1,1.08,.30),(5.8,-.45,.28,.36),(3.6,1.35,.06,.3),(5.5,1.35,.06,.3)]
def walk(xy): d,_=deep(xy); return (edge(xy)<-.30)&(ld(xy)>.24)&((xy[:,1]<2.9)|((d<.55)&(xy[:,0]<-2.4)))&(xy[:,0]>-5.2)&(xy[:,0]<6.6)&(xy[:,1]>-3.45)
ring=[(x,y,(.38 if n=='Boul1' else .34)*s) for x,y,n,s,_ in WR]; rings=lambda xy:np.minimum.reduce([np.hypot(xy[:,0]-x,xy[:,1]-y)-r for x,y,r in ring])
finish('glade',BX,IN,paint,fields,walk,SEA,lambda xy:(edge(xy)<.10)|(west(xy)<.10),dict(TREES=[],BUSH=[],ROCK=[],TUFT=SM,PALMS=[],SET=T+BU+RK,LOW=[[n,x,y,s,r,round(SEA-.10*s,3)] for x,y,n,s,r in WR]),obst,spots,open_=0,shorek=2.1,rings=rings,water=['#bfe3d6','#86cbc9','#5cb0c0'],strata=dict(base='#b39a9a',c=['#aa9094','#c1aba8','#ad9297','#c4afac','#a88d92'],h=[.42,.19,.36,.16,.40]),bnd=(-13,13,-9,9.6),hmax=12)
