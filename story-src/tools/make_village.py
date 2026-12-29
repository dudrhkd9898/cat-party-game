# 숲 마을(받은 그림 20): python3 make_village.py → co/data/village.json, fine_village.json, co/img/fine_village(4).webp
from place import *
setpal(grass='#b4c872',grass_d='#9db75f',rim='#cbd888',rim_low='#93a052',path='#f0d9ae',dirt='#e6c793',dirt_l='#f6e5c2',rock='#ab8e86',sand='#e9c999'); SEA=-.95; BX=(-13,13,-9,9.6); IN=(-7.0,11.2,-4.8,4.6)
GC=dense([(7.6,10),(6.6,6.4),(5.85,3.9),(5.30,1.6),(4.95,-.5),(4.875,-1.25),(4.66,-2.6),(4.05,-4.6),(3.3,-7),(2.4,-10)],400); GT=cKDTree(GC)
def gorge(xy):      # 골짜기 가장자리까지(음수 = 골짜기)
    d,i=GT.query(xy); y=GC[i,1]; side=np.sign(xy[:,0]-GC[i,0]); calm=np.exp(-((y+1.25)/.75)**2); return d-(.82+(1-calm)*(.05+.13*np.sin(y*1.9+side*1.2)+.07*np.sin(y*4.3+side*2)))
HS=dict(A=(-2.35,3.05),B=(.55,3.15),C=(-4.35,1.15),D=(2.45,1.45)); SHED=(10.0,-.95)
MAIN=[(-14,-2.3),(-9,-2.15),(-6,-1.75),(-3.4,-1.35),(-1,-1.15),(1.6,-1.2),(4.4,-1.25)]
def bare(xy):      # 흙길까지(음수 = 길)
    L=[band(MAIN,[.62,.62,.60,.60,.62,.58,.60],xy),band([(-2.0,-1.0),(-1.5,-.1),(-.95,.75),(-.75,1.45)],[.6,.75,.62,.42],xy),band([(-.80,1.2),(-1.5,1.75),(-2.2,2.15)],[.40,.36,.40],xy),band([(-.80,1.2),(-.2,1.75),(.5,2.2)],[.40,.36,.40],xy),band([(-2.4,-.9),(-3.5,-.15),(-4.0,.25)],[.5,.36,.40],xy),band([(.4,-1.0),(1.5,-.15),(2.15,.50)],[.5,.36,.42],xy),
       band([(5.2,-1.25),(6.4,-1.15),(7.8,-.85),(9.4,-.25),(10.6,1.6),(11.0,4),(11.1,10)],[.60,.64,.72,.62,.55,.55,.55],xy),oval(7.9,-.35,1.45,.78,xy),oval(.62,.66,.86,.72,xy)]
    return union(L)+.16*(fb(xy,1.1,2,9)-.5)+.05*(fb(xy,3.6,2,4)-.5)
hill=lambda xy:(1.15*sm(4.6,9.4,xy[:,1]+.35*np.sin(xy[:,0]*.8))+.55*sm(-6.4,-10.5,xy[:,0]))*sm(.1,1.2,gorge(xy))
FAR=sg.box(BX[0],BX[2],BX[1],BX[3]); G_=contour(gorge,BX,.04,0.,.5); LAND_=FAR.difference(G_); BK=polys(LAND_); print('둑',[round(p.area) for p in BK])
RD=contour(lambda xy:bare(xy),BX,.03,0.,.2); drop=lambda Q:1-sm(.10,.22,gorge(Q)+.05)
near_road=lambda info:1-sm(-.05,.25,bare(info['Q']))
for n,p in enumerate(BK):
    cliff(p.buffer(-.035).intersection(sg.box(-1,-9,13,9.6)) if False else p.buffer(-.035),-.015,SEA-.45,31+n*5,f'rock{n}',lean=.10,amp=.10,colf=lambda info,z:mixc(np.broadcast_to(PAL['rock'],(info['n'],3)),np.broadcast_to(PAL['sand'],(info['n'],3)),near_road(info)*sm(-.75,-.05,np.full(info['n'],z))))
    for k,q in enumerate(polys(p.difference(RD))): turf(q,0.,.050,7+n*3+k,f'turf{n}_{k}',drop=drop,hill=hill,area=.06)
flat(RD.buffer(.10).intersection(LAND_.buffer(-.01)),lambda xy:.010*(fb(xy,1.2,2,5)-.5)+hill(xy)-.03*(1-sm(-.02,.10,gorge(xy))),'road',area=.07)
def fields(xy): return dict(b=bare(xy),g=gorge(xy),n=fb(xy,.7,3,21),n2=fb(xy,2.3,3,8))
def paint(F,xy):
    n,n2=F['n'],F['n2']; n3=fb(xy,9.,2,5); g=mixc(PAL['grass'],PAL['grass_d'],np.clip((n-.40)*2.4+(n2-.5)*1.2,0,1)*.85); g=mixc(g,PAL['rim'],np.clip((n2-.60)*4,0,1)*.30); g=g*(1+.07*(n3-.5))[:,None]
    e=np.minimum(F['b'],F['g']+.09); g=mixc(g,PAL['rim'],(1-W01(.02,.16,e))*.60); g=mixc(g,PAL['grass_d']*.86,(1-W01(-.02,.03,e))*.75)
    p=mixc(PAL['path'],PAL['dirt'],np.clip((n-.42)*2.2+(n2-.5)*1.1,0,1)*.7); p=mixc(p,PAL['dirt_l'],np.clip((n2-.55)*4,0,1)*.6); p=p*(1+.05*(n3-.5))[:,None]; p=mixc(p,PAL['dirt']*.80,(1-W01(.0,.13,-F['b']))*.65); p=mixc(p,PAL['sand']*.92,1-W01(.0,.16,F['g']))
    return mixc(p,g,W01(-.012,.006,F['b']))
R=Random(11); T=[['TreeG',-5.75,3.05,1.08,.3],['TreeR',-4.05,3.75,1.02,1.2],['PineN',-6.35,1.55,1.0,.2],['TreeR',-6.45,-.35,.92,2.],['PineL',-6.9,-1.05,1.0,.9],['PineN',-7.4,.4,1.05,.4],['TreeY',-1.0,4.15,1.0,.5],['PineT',-3.1,4.35,.92,.1],['TreeG',1.85,4.35,1.08,2.],['PineN',2.75,3.55,.95,1.],['TreeR',3.75,4.25,1.05,.3],['PineL',4.35,3.35,.92,.8],['PineT',-1.85,4.85,.95,.3],['TreeY',-5.0,4.55,1.05,1.5],
  ['PineN',6.95,3.35,.95,.4],['TreeY',7.75,2.95,.98,1.],['TreeR',8.75,3.35,1.05,2.2],['PineT',9.75,2.95,.92,.7],['PineL',6.9,4.5,1.05,0],['TreeG',11.9,.9,1.05,.2],['PineN',11.85,-.6,1.05,.5],['TreeR',12.2,2.4,1.0,1.1],['TreeY',11.7,-2.4,1.0,.4],['PineL',12.3,-3.6,1.0,.2]]
bl=[(x,y) for _,x,y,_,_ in T]; NB=[(x,y,.95) for x,y in HS.values()]+[(SHED[0],SHED[1],.8)]; MILL=(.62,.66)
C2=np.array([[R.uniform(-12.6,12.8),R.uniform(3.6,9.3)] for _ in range(1500)]+[[R.uniform(-12.6,-7.2),R.uniform(-5.5,9)] for _ in range(700)]+[[R.uniform(11.6,12.8),R.uniform(-6,9)] for _ in range(200)]); gb,bb=gorge(C2),bare(C2)
for (x,y),g,b in zip(C2,gb,bb):
    if g<.45 or b<.45 or (abs(x)<11 and y<4.55 and -6.4<x<11.2) or any(math.hypot(x-a,y-c)<r+.35 for a,c,r in NB): continue
    if all(math.hypot(x-a,y-c)>.88 for a,c in bl) and len(T)<92: T.append([R.choice(['PineN','PineT','PineL','PineN','TreeG','TreeR','TreeY','TreeG','PineT']),round(x,2),round(y,2),round(R.uniform(.92,1.18),2),round(R.uniform(0,6),2)]); bl.append((x,y))
for k,x in enumerate(np.arange(-12.6,13,.95)):      # 숲 끝을 가리는 덤불과 큰 나무
    if gorge(np.array([[x,9.15]]))[0]>.35: T.append([['BushN','BushG','BushL','BushN'][k%4],round(float(x),2),round(9.15+.25*math.sin(k*2.1),2),round(2.7+.5*math.sin(k*1.7),2),round(k*1.3%6,2)]); (k%2==0) and T.append([['PineT','TreeG','PineN','TreeR','PineT','TreeY'][k//2%6],round(float(x)+.45,2),round(8.55+.2*math.sin(k),2),round(1.35+.12*math.sin(k*3),2),round(k*2.2%6,2)])
BU=[['BushG',-5.35,1.70,.95,.2],['BushL',-5.05,.42,.80,1.],['BushG',-3.35,1.75,.85,2.],['BushG',-3.35,3.55,.80,.5],['BushG',1.62,3.55,.95,1.5],['BushL',-.42,3.75,.90,.8],['BushG',3.55,2.05,.85,.6],['BushN',1.45,2.05,.72,2.],['BushP',-6.05,2.35,.85,1.],['BushO',3.35,3.05,.8,.4],['BushG',6.65,2.25,.9,1.2],['BushL',7.35,2.35,.75,2.],['BushP',10.35,2.55,.8,.3],['BushG',-6.6,-2.75,.9,.7],['BushL',-5.2,-3.35,.8,.2],['BushG',2.55,-3.75,.9,1.1],['BushO',-1.4,-4.25,.85,.6],['BushL',6.0,-4.1,.85,1.4],['BushG',10.9,-3.2,.9,.2],['BushP',8.2,-4.3,.8,2.2],['BushN',.6,-4.6,.95,.9]]
RK=[['LogL',3.62,2.72,1.0,.35],['LogM',3.35,-2.42,1.0,.25],['LogL',2.72,-2.95,1.02,.55],['LogS',3.72,.55,.95,-.3],['Boul2',3.15,3.0,.55,1.],['Boul1',6.4,-3.4,.8,.4],['Boul3',-6.3,-3.6,.8,1.2],['Peb1',-1.15,2.25,1,0],['Peb2',2.9,-1.95,1.1,1],['Peb1',6.1,-2.05,1.1,2],['Peb2',6.32,-2.2,1,0],['Peb1',-3.0,.5,1,1],['Peb2',9.1,.75,1.1,.4],['Peb1',.1,-2.1,1,2.],['Peb2',-5.6,-2.55,1.2,.4],['MushS',-1.35,2.75,1.1,.2],['MushS',1.75,2.6,1.,1.4],['MushS',-6.0,.8,1.2,.7],
  ['Slate1',-2.08,2.06,1.05,.3],['Slate2',-1.72,1.80,1.1,.9],['Slate2',-2.32,1.78,1.,.2],['Slate1',.47,2.10,1.,.1],['Slate2',.22,1.80,1.1,.8],['Slate1',-3.92,.12,1.05,.3],['Slate2',-3.62,-.12,1.1,1.],['Slate2',-4.05,-.18,1.,.1],['Slate1',2.10,.42,1.05,.2],['Slate2',1.82,.15,1.1,.9]]
# 골짜기 안의 바위(물 위)
WR=[(6.05,3.05,'Boul1',.95,.3),(4.62,1.0,'Boul2',1.0,1.2),(5.35,.35,'Boul2',.8,.4),(5.45,-2.45,'Boul1',.8,2.),(4.05,-3.25,'Boul1',1.05,.8),(4.42,-3.75,'Boul2',.9,.1),(6.75,5.0,'Boul3',1.,.5),(3.85,-5.6,'Boul3',1.,.2)]
SM=[]; C3=np.array([[R.uniform(-7.4,11.6),R.uniform(-5.6,4.6)] for _ in range(9000)]); g3,b3=gorge(C3),bare(C3); ob=[(x,y,.38) for _,x,y,_,_ in BU]+[(x,y,.30) for n,x,y,_,_ in RK if n[:3] in ('Log','Bou')]+[(x,y,.22) for _,x,y,_,_ in T]+NB+[(9.8,-1.9,.55),(MILL[0],MILL[1],.80)]
for (x,y),g,b in zip(C3,g3,b3):
    if g<.14 or b<.12 or any(math.hypot(x-a,y-c)<r for a,c,r in ob): continue
    if all(math.hypot(x-q[1],y-q[2])>.30 for q in SM) and len(SM)<330: SM.append([R.choice(['Tuft1','Tuft2','Tuft3','Tuft1','Tuft3','Tuft2','Tuft3','FlowW','FlowP','FlowY']),round(x,2),round(y,2),round(R.uniform(1.05,1.55),2),round(R.uniform(-.6,.6),2)])
obst=[(x,y,.20*s+.05) for n,x,y,s,_ in T if y<4.9]+[(x,y,.24*s) for _,x,y,s,_ in BU]+[(x+math.cos(r)*k*.30*s,y+math.sin(r)*k*.30*s,.16) for n,x,y,s,r in RK if n.startswith('Log') for k in (-1,0,1)]+[(x,y,.28*s) for n,x,y,s,_ in RK if n.startswith('Boul')]
spots=[(x,y,.10*s,.42) for _,x,y,s,_ in T]+[(x,y,.22*s,.40) for _,x,y,s,_ in BU]+[(x,y,.62,.36) for x,y in HS.values()]+[(SHED[0],SHED[1],.5,.3)]+[(x+math.cos(r)*k*.24*s,y+math.sin(r)*k*.24*s,.09,.22) for n,x,y,s,r in RK if n.startswith('Log') for k in (-1,0,1)]+[(x,y,.24*s,.35) for n,x,y,s,_ in RK if n.startswith('Boul')]
walk=lambda xy:(gorge(xy)>.16)&(xy[:,1]>-3.7)&(xy[:,1]<np.where(xy[:,0]>9.8,8.5,2.75))&(xy[:,0]>-6.2)&(xy[:,0]<11.4)
BEDX=lambda q:math.hypot(q[1]-8.55,q[2]-.97)>1.06      # 불독 방석이 놓일 자리
SM=[q for q in SM if BEDX(q)]; RK=[q for q in RK if BEDX(q)]
finish('village',BX,IN,paint,fields,walk,SEA,lambda xy:gorge(xy)>.05,dict(TREES=[],BUSH=[],ROCK=[],TUFT=SM,PALMS=[],SET=T+BU+RK,LOW=[[n,x,y,s,r,round(SEA-.10*s,3)] for x,y,n,s,r in WR]),obst,spots,open_=1,shorek=3.4,water=['#c4e0d8','#93c2bd','#7db0b3'],strata=dict(base='#ab8e86',c=['#c6a892','#ab8f8b','#b7a0a5','#9c807b'],h=[.26,.22,.16,.30]))
