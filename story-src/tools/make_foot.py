# 절벽 아래(7챕터): 시장 그림(21)의 바위·풀·물길과 같은 결로. python3 make_foot.py → co/data/foot.json, fine_foot.json, co/img/fine_foot(4).webp
from place import *
setpal(grass='#b9cb74',grass_d='#a0b962',rim='#cbd888',rim_low='#93a052',path='#eed7ab',dirt='#e2c48f',dirt_l='#f4e4c2',rock='#b1978d',sand='#dfc59b'); SEA=-1.55; BX=(-13,13,-9,10.4); IN=(-7.4,8.4,-4.0,5.6)
sm0=lambda P,n=300:sg.Polygon(dense(P+[P[0]],n)[:-1]).buffer(0)
GR=sg.Polygon([tuple(p) for p in dense([(-11.6,-3.4),(-9,-3.9),(-6,-3.35),(-3,-3.75),(0,-3.45),(3,-3.8),(6,-3.35),(9,-3.8),(11.6,-3.3)],160)]+[(11.6,9.6),(-11.6,9.6)]).buffer(0)
front=lambda P,top=10.4:sg.Polygon([tuple(p) for p in dense(P,260)]+[(11.6,top),(-11.6,top)]).buffer(0)
NT=sg.box(5.55,1.9,6.95,4.35)      # 돌계단이 지나는 틈
B1=front([(-11.6,2.7),(-9,3.0),(-7,2.75),(-4.7,3.0),(-2.4,2.88),(.4,2.96),(2.0,3.02),(3.2,2.95),(4.6,2.95),(5.6,2.80),(7.2,2.65),(8.6,2.35),(11,2.5),(11.6,2.3)]).difference(NT.buffer(.12).buffer(-.12)).buffer(-.05).buffer(.05); B2=front([(-11.6,4.0),(-8,4.15),(-5,4.0),(-2.4,4.16),(.4,4.05),(2.2,4.12),(3.4,4.05),(4.7,4.25),(6.0,4.55),(7.4,4.35),(9,3.9),(11.6,3.8)]); B3=front([(-11.6,5.4),(-8,5.55),(-5,5.25),(-1.6,5.55),(1.2,5.4),(3.2,5.35),(5,5.55),(7,5.75),(9,5.3),(11.6,5.2)])
B3b=front([(-11.6,7.3),(-9,7.6),(-6,7.0),(-3,7.5),(-1,8.3),(1.6,8.4),(3.4,7.8),(6,7.2),(9,7.5),(11.6,7.0)])
CH=[sg.box(2.76,2.2,3.66,4.3),sg.box(2.82,3.7,3.60,5.6),sg.box(2.88,5.0,3.54,7.9)]; PD=sm0([(2.2,2.25),(2.45,1.86),(3.2,1.72),(3.95,1.86),(4.22,2.28),(4.0,2.8),(3.2,3.0),(2.4,2.8)],80)
DIN=lambda p:(lambda xy:np.where(shapely.contains_xy(p,xy[:,0],xy[:,1]),-1.,1.)*shapely.distance(p.exterior,shapely.points(xy)))
PV=sm0([(-2.9,.1),(-2.2,.85),(-.6,1.18),(1.2,1.12),(2.6,.98),(3.3,.35),(3.1,-.45),(2.2,-.95),(.4,-1.0),(-1.6,-.92),(-2.7,-.6)],160); PV=PV.buffer(0)
MAIN=[(-12,-1.78),(-9,-1.8),(-6,-1.65),(-3.4,-1.35),(-1,-1.28),(1.8,-1.38),(4.3,-1.25),(5.75,-.55),(6.25,.6),(6.25,2.5)]
bare=lambda xy:union([band(MAIN,[.62,.62,.62,.66,.66,.62,.62,.60,.56,.58],xy),DIN(PV)(xy)-.06],9.)+.13*(fb(xy,1.1,2,9)-.5)+.05*(fb(xy,3.2,2,4)-.5)
edge=DIN(GR); pd=DIN(PD); RD=contour(bare,(-11.6,11.6,-4,2.9),.03,0.,.2).intersection(GR); drop=lambda Q:np.maximum(1-sm(.10,.20,-edge(Q)),0)*(Q[:,1]<0); LOWG=GR.difference(B1.buffer(-.12)).difference(PD)
cliff(GR.buffer(-.03),-.012,SEA-.4,31,'rock0',lean=.16,amp=.12)
for k,q in enumerate(polys(LOWG.difference(RD))): turf(q,0.,.052,7+k,f'turf{k}',drop=drop,area=.10)
flat(RD.buffer(.08).intersection(GR.buffer(-.02)).difference(PD.buffer(.03)),lambda xy:.010*(fb(xy,1.2,2,5)-.5),'road',area=.12)
cliff(PD.buffer(.10),-.26,-.9,33,'pdbed',top=True)      # 못 바닥
for k,(q,z,z0,ch,s) in enumerate(((B1,1.50,-.35,CH[0],3),(B2,3.20,1.2,CH[1],5),(B3,5.00,2.9,CH[2],8),(B3b,6.6,4.8,None,11))):
    cliff(q.buffer(-.03),z-.012,z0,40+k*4,f'rockB{k}',lean=.20 if k<3 else .3,amp=.13,row=.55,top=True); t=q if ch is None else q.difference(ch)
    nx=(B2,B3,B3b,None)[k]; t=t.difference(nx.buffer(-.25)) if nx is not None else t
    for j,u in enumerate(polys(t)): turf(u,z,.055,60+k*5+j,f'turfB{k}{j}',drop=lambda Q,q=q:1-sm(.10,.22,-DIN(q)(Q)),area=.25,ds=.15,over=.10,dripk=.34,na=3)
ST0=bricks(PV.buffer(-.05),.74,.50,5,gap=.05,rnd=.08,wob=.07,split=.10); stones_mesh(ST0,lambda xy:0*xy[:,0],.030,'stones',seed=3); STR=stairs([(6.25,2.35),(6.25,3.2),(6.25,4.20)],(.62,.60),7,0.,1.53,17)
SX=Stones(ST0+STR,['#e9dcc3','#e3d3b6','#dac9aa','#ece1cb','#d6c6b0'],4,'#cbb086')
def fields(xy): return dict(b=bare(xy),g=-edge(xy),n=fb(xy,.7,3,21),n2=fb(xy,2.3,3,8),p=pd(xy))
def paint(F,xy):
    n,n2=F['n'],F['n2']; n3=fb(xy,9.,2,5); g=mixc(PAL['grass'],PAL['grass_d'],np.clip((n-.40)*2.4+(n2-.5)*1.2,0,1)*.85); g=mixc(g,PAL['rim'],np.clip((n2-.60)*4,0,1)*.30); g=g*(1+.07*(n3-.5))[:,None]
    e=np.minimum(np.minimum(F['b'],F['g']+.09),F['p']); g=mixc(g,PAL['rim'],(1-W01(.02,.16,e))*.60); g=mixc(g,PAL['grass_d']*.86,(1-W01(-.02,.03,e))*.70)
    p=mixc(PAL['path'],PAL['dirt'],np.clip((n-.42)*2.2+(n2-.5)*1.1,0,1)*.7); p=mixc(p,PAL['dirt_l'],np.clip((n2-.55)*4,0,1)*.6); p=p*(1+.05*(n3-.5))[:,None]; p=mixc(p,PAL['dirt']*.80,(1-W01(.0,.13,-F['b']))*.65)
    return mixc(p,g,np.where(xy[:,1]<2.62,W01(-.012,.006,F['b']),1.))
R=Random(5); T=[]; q0=np.random.default_rng(3); bl=[]
zone=lambda x,y:-5.4<x<4.3 and 2.3<y<5.3
def tryt(x,y,s0=.92,s1=1.12,m=.92,kinds=('PineN','PineT','PineL','PineN','TreeG','TreeR','TreeY')):
    if any(math.hypot(x-a,y-c)<m for a,c in bl): return
    T.append([R.choice(kinds),round(x,2),round(y,2),round(R.uniform(s0,s1),2),round(R.uniform(0,6),2)]); bl.append((x,y))
for n,x,y,s in (('PineN',4.75,3.65,.92),('TreeY',5.15,3.35,.72),('PineL',7.55,3.35,.95),('TreeR',8.3,3.0,.95),('PineT',4.55,4.95,.9),('TreeG',5.6,5.05,.92),('PineN',6.9,5.1,.95),('TreeR',2.2,4.75,.70),('PineL',-6.1,3.45,.9),('TreeY',-6.9,3.45,.85),('PineN',-6.0,4.75,.95),('TreeR',-7.0,4.85,.9),('PineN',-7.0,.9,1.0),('TreeR',-7.35,-.15,.95),('TreeY',-6.9,1.85,.9),('PineT',-8.2,.5,1.),('PineL',-7.9,1.7,1.),('TreeG',7.7,1.3,.95),('PineN',8.0,.2,1.),('TreeR',8.7,1.2,1.),('PineL',8.9,-.8,1.),('TreeY',7.9,-2.6,.9),('PineT',9.6,.3,1.)): T.append([n,x,y,s,round(x*1.7%6,2)]); bl.append((x,y))
for _ in range(2500):
    x,y=R.uniform(-11.0,11.0),R.uniform(5.6,9.3); d3=-DIN(B3)(np.array([[x,y]]))[0]; db=DIN(B3b)(np.array([[x,y]]))[0]
    if d3<.45 or abs(db)<.55 or (2.4<x<4.0 and y<8.6): continue
    if len(T)<66: tryt(x,y,.95,1.2)
for _ in range(400):
    x,y=(R.choice((-1,1))*R.uniform(8.6,11.0),R.uniform(-3.2,5.0)); P=np.array([[x,y]])
    if min(abs(DIN(b)(P)[0]) for b in (B1,B2,B3))<.45 or bare(P)[0]<.5: continue
    tryt(x,y)
BU=[['BushP',-5.6,2.28,.85,.3],['BushG',-4.95,2.42,.7,1.],['BushG',1.75,2.42,.75,2.],['BushP',4.75,2.35,.8,.4],['BushL',5.05,1.95,.65,1.],['BushG',7.35,2.0,.9,.2],['BushO',-6.35,.15,.7,1.2],['BushG',-6.2,-2.65,.85,.4],['BushP',6.9,-1.9,.8,1.1],['BushL',1.5,3.55,.62,.5],['BushP',-5.55,3.55,.65,.9],['BushG',4.15,3.45,.7,.2],['BushN',-3.4,-3.05,.8,.2],['BushO',2.4,-3.1,.8,1.3],['BushG',4.1,4.7,.7,1.3],['BushP',1.9,5.0,.6,.3],['BushG',7.75,4.8,.8,.8]]
RK=[['Boul2',2.12,1.98,.85,.3],['Boul1',4.35,2.45,.85,1.1],['Peb1',4.42,1.86,1.2,.5],['Boul2',2.12,2.62,.95,2.],['Peb2',2.0,1.68,1.2,.2],['Peb1',-3.5,-1.95,1.1,.3],['Peb2',5.0,.1,1.1,2.],['Peb1',.9,1.55,1.,1.],['Boul2',2.55,3.5,.6,.4],['Boul2',3.86,3.45,.62,1.5],['Boul2',2.6,4.85,.55,.8],['Boul2',3.82,4.8,.6,2.2],['Boul1',7.4,-3.0,.8,.6]]
keep=[(x,y,.36*s) for _,x,y,s,_ in BU]+[(x,y,.24) for _,x,y,_,_ in T+RK]; SM=[]
for _ in range(9000):
    x,y=R.uniform(-7.8,8.6),R.uniform(-3.6,5.3); P=np.array([[x,y]]); 
    if bare(P)[0]<.10 and y<2.7: continue
    if any(abs(DIN(b)(P)[0])<.26 for b in (B1,B2,B3)) or pd(P)[0]<.14 or any(c.buffer(.1).contains(sg.Point(x,y)) for c in CH if y>2.6) or NT.buffer(.1).contains(sg.Point(x,y)): continue
    if any(math.hypot(x-a,y-c)<r for a,c,r in keep) or any(math.hypot(x-q[1],y-q[2])<.29 for q in SM) or len(SM)>230: continue
    SM.append([R.choice(['Tuft1','Tuft2','Tuft3','Tuft1','Tuft3','Tuft2','FlowW','FlowP','FlowY']),round(x,2),round(y,2),round(R.uniform(1.0,1.45),2),round(R.uniform(-.6,.6),2)])
obst=[(x,y,.20*s+.05) for _,x,y,s,_ in T if y<2.6]+[(x,y,.24*s) for _,x,y,s,_ in BU if y<2.6]+[(x,y,.28*s) for n,x,y,s,_ in RK if n[0]=='B' and y<2.9]; spots=[(x,y,.10*s,.42) for _,x,y,s,_ in T]+[(x,y,.22*s,.40) for _,x,y,s,_ in BU]+[(x,y,.22*s,.35) for n,x,y,s,_ in RK if n[0]=='B']
b1=DIN(B1); walk=lambda xy:(b1(xy)>.36)&(pd(xy)>.12)&(edge(xy)<-.55)&(xy[:,0]>-6.6)&(xy[:,0]<7.5)&(xy[:,1]<2.55)
land=lambda xy:edge(xy)<0; chan=lambda c,y0,y1:(lambda xy:~(shapely.contains_xy(c,xy[:,0],xy[:,1])&(xy[:,1]>y0)&(xy[:,1]<y1)))
finish('foot',BX,IN,paint,fields,walk,SEA,land,dict(TREES=[],BUSH=[],ROCK=[],TUFT=SM,PALMS=[],SET=T+BU+RK,LOW=[]),obst,spots,stones=SX,falls=[[3.21,2.98,1.50,-.10,.88,0,.40],[3.21,4.10,3.20,1.53,.76,0,.40],[3.21,5.40,5.00,3.23,.64,0,.40]],open_=1,shorek=1.6,water=['#c3e6e0','#8ecdd2','#70b9c7'],strata=dict(base='#b1978d',c=['#b59c8f','#b9a6b6','#a08a9d','#ab9088'],h=[.42,.17,.24,.40]),
  pond=[(-.10,(3.2,2.3),(1.15,.75),lambda xy:pd(xy)>0,1.2),(1.515,(3.21,3.5),(.62,.75),chan(CH[0],2.0,4.4),.9),(3.215,(3.21,4.75),(.56,.85),chan(CH[1],3.8,5.7),.9),(5.015,(3.21,6.6),(.5,1.5),chan(CH[2],5.0,8.),.9)],hmax=12)
