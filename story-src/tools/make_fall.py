# 커다란 폭포(9챕터의 바깥): 시장·절벽 아래와 같은 결. 동굴(make_cave.py)은 같은 자료에 걸을 곳만 더함. python3 make_fall.py → co/data/fall.json, fine_fall.json, co/img/fine_fall(4).webp
from place import *
from make_cave import CC, RX, RY, RF, PM, PI_, POOL
setpal(grass='#b9cb74',grass_d='#a0b962',rim='#cbd888',rim_low='#93a052',path='#eed7ab',dirt='#e2c48f',dirt_l='#f4e4c2',rock='#b1978d',sand='#dfc59b'); SEA=-1.55; BX=(-12,12,-9,9.8); IN=(-6.8,7.6,-4.3,4.6)
front=lambda P,top=9.0:sg.Polygon([tuple(p) for p in dense(P,260)]+[(11.4,top),(-11.4,top)]).buffer(0)
DIN=lambda p:(lambda xy:np.where(shapely.contains_xy(p,xy[:,0],xy[:,1]),-1.,1.)*shapely.distance(p.exterior,shapely.points(xy)))
RP=[(-1.7,2.6),(-1.72,1.95),(-1.95,1.15),(-2.55,.25),(-3.3,-.85),(-3.95,-2.2),(-4.5,-3.4),(-4.9,-4.6),(-5.1,-5.6)]; RW=[1.35,1.30,1.02,.70,.62,.62,.66,.74,.80]
river=lambda xy:band(RP,RW,xy)+.10*(fb(xy,1.3,2,14)-.5)
GR=sg.Polygon([tuple(p) for p in dense([(-11.4,-3.9),(-8.5,-4.3),(-6.4,-3.9),(-4.9,-4.35),(-3.2,-4.0),(-.4,-4.25),(2.4,-3.95),(5.2,-4.25),(8.4,-3.8),(11.4,-4.1)],160)]+[(11.4,9.0),(-11.4,9.0)]).buffer(0); RV=contour(river,(-7,1.5,-5.6,3.6),.04,0.,.2); LANDG=GR.difference(RV)
NOTCH=sg.Polygon([(-3.35,1.6),(-3.05,3.75),(-.35,3.75),(-.05,1.6)]); B1=front([(-11.4,2.6),(-8,2.75),(-5.6,2.55),(-3.6,2.75),(-1.7,2.8),(.3,2.78),(2.2,2.95),(4.2,2.75),(6.2,2.5),(8.4,2.75),(11.4,2.4)]).difference(NOTCH).buffer(-.10).buffer(.20).buffer(-.10); B2=front([(-11.4,4.2),(-8,4.0),(-5.6,4.15),(-3.8,3.75),(-2.9,3.25),(-1.7,3.2),(-.5,3.25),(.5,3.75),(2.4,4.1),(4.6,3.95),(6.8,4.3),(11.4,4.0)]); B3=front([(-11.4,6.0),(-7,5.7),(-4,6.1),(-2.4,6.4),(-1,6.4),(1.2,6.0),(4,5.7),(7,6.1),(11.4,5.6)]); CH2=sg.Polygon([(-2.62,2.6),(-.78,2.6),(-.95,6.6),(-2.45,6.6)])
MAIN=[(12,-2.7),(8,-2.65),(5,-2.25),(2.6,-1.55),(.6,-1.2),(-.4,-.55),(-.35,.35),(.1,.95)]; bare=lambda xy:union([band(MAIN,[.60,.60,.62,.62,.72,.78,.62,.40],xy)],9.)+.13*(fb(xy,1.1,2,9)-.5)+.05*(fb(xy,3.2,2,4)-.5)
edge=DIN(GR); RD=contour(bare,(-3,11.4,-4,2.4),.03,0.,.2).intersection(LANDG); 
def drop(Q): return np.maximum((1-sm(.10,.20,-edge(Q)))*(Q[:,1]<0),.55*(1-sm(.10,.20,river(Q))))
for k,p in enumerate(polys(LANDG)):
    cliff(p.buffer(-.03),-.012,SEA-.4,31+k*7,f'rock{k}',lean=.12,amp=.10); 
    for j,q in enumerate(polys(p.difference(B1.buffer(-.12)).difference(RD))): turf(q,0.,.052,7+k*5+j,f'turf{k}{j}',drop=drop,area=.10)
cliff(contour(lambda xy:river(xy)-.25,(-7,1.6,-5.0,3.8),.05,0.,.2).intersection(GR.buffer(-.10)),-.52,-1.2,90,'bed',top=True)
flat(RD.buffer(.08).intersection(LANDG.buffer(-.02)),lambda xy:.010*(fb(xy,1.2,2,5)-.5),'road',area=.12)
for k,(q,z,z0,s) in enumerate(((B1,1.95,-.35,3),(B2,3.90,-.6,5),(B3,5.70,3.6,8))):
    cliff(q.buffer(-.03),z-.012,z0,40+k*4,f'rockB{k}',lean=.20,amp=.14,row=.55,top=True); t=q.difference(CH2) if k else q; nx=(B2,B3,None)[k]; t=t.difference(nx.buffer(-.25)) if nx is not None else t
    for j,u in enumerate(polys(t)): turf(u,z,.055,60+k*5+j,f'turfB{k}{j}',drop=lambda Q,q=q:1-sm(.10,.22,-DIN(q)(Q)),area=.25,ds=.15,over=.10,dripk=.34,na=3)
def fields(xy): return dict(b=bare(xy),g=-edge(xy),n=fb(xy,.7,3,21),n2=fb(xy,2.3,3,8),p=river(xy))
def paint(F,xy):
    n,n2=F['n'],F['n2']; n3=fb(xy,9.,2,5); g=mixc(PAL['grass'],PAL['grass_d'],np.clip((n-.40)*2.4+(n2-.5)*1.2,0,1)*.85); g=mixc(g,PAL['rim'],np.clip((n2-.60)*4,0,1)*.30); g=g*(1+.07*(n3-.5))[:,None]
    e=np.minimum(np.minimum(F['b'],F['g']+.09),np.where(xy[:,1]<2.5,F['p'],9.)); g=mixc(g,PAL['rim'],(1-W01(.02,.16,e))*.60); g=mixc(g,PAL['grass_d']*.86,(1-W01(-.02,.03,e))*.70)
    p=mixc(PAL['path'],PAL['dirt'],np.clip((n-.42)*2.2+(n2-.5)*1.1,0,1)*.7); p=mixc(p,PAL['dirt_l'],np.clip((n2-.55)*4,0,1)*.6); p=p*(1+.05*(n3-.5))[:,None]; p=mixc(p,PAL['dirt']*.80,(1-W01(.0,.13,-F['b']))*.65)
    return mixc(p,g,np.where((xy[:,1]<2.45)&(xy[:,0]>-3),W01(-.012,.006,F['b']),1.))
R=Random(5); T=[]; bl=[]
for n,x,y,s in (('PineN',-4.3,3.55,.95),('TreeR',-5.2,3.35,.9),('PineT',-6.2,3.5,.95),('TreeY',-7.2,3.4,.9),('PineL',.55,3.35,.85),('TreeG',1.7,3.55,.92),('PineN',2.7,3.45,.9),('TreeR',3.9,3.4,.92),('PineT',5.0,3.35,.9),('TreeY',6.1,3.3,.95),('PineN',7.3,3.6,1.),('PineN',-3.6,4.6,1.),('PineT',.2,4.55,1.),('TreeR',-4.8,4.9,1.),('TreeG',1.4,4.95,1.),('PineN',2.6,4.8,1.),('TreeY',3.8,4.75,1.),('PineL',5.2,4.9,1.),('PineN',6.4,5.1,1.05),
  ('PineN',-6.3,.8,1.),('TreeR',-6.0,-.4,.92),('PineL',-6.9,-.2,1.),('TreeY',-6.6,1.75,.92),('PineT',-7.6,.7,1.05),('TreeG',-7.4,-1.5,.95),('PineN',-6.4,-2.6,1.),('TreeR',7.1,1.0,.95),('PineN',7.7,.1,1.),('TreeY',8.0,1.6,.95),('PineL',7.6,-1.1,.95),('PineT',8.6,.7,1.05),('TreeG',8.6,-.9,1.)): T.append([n,x,y,s,round(x*1.7%6,2)]); bl.append((x,y))
for _ in range(2500):
    x,y=R.uniform(-10.8,10.8),R.uniform(4.3,8.6); P=np.array([[x,y]]); d=[DIN(b)(P)[0] for b in (B2,B3)]
    if d[0]>-.45 or abs(d[1])<.55 or CH2.buffer(.45).contains(sg.Point(x,y)) or len(T)>70 or any(math.hypot(x-a,y-c)<.92 for a,c in bl): continue
    T.append([R.choice(['PineN','PineT','PineL','PineN','TreeG','TreeR','TreeY']),round(x,2),round(y,2),round(R.uniform(.95,1.18),2),round(R.uniform(0,6),2)]); bl.append((x,y))
BU=[['BushP',.42,2.32,.85,.3],['BushG',1.5,2.42,.75,1.],['BushL',4.6,2.2,.8,2.],['BushG',5.5,1.95,.9,.4],['BushP',6.3,1.7,.8,1.],['BushO',-4.6,2.15,.8,.2],['BushG',-5.5,2.05,.9,1.2],['BushP',-5.35,-1.4,.8,.4],['BushG',2.4,-3.35,.85,1.1],['BushO',5.9,-3.3,.85,.3],['BushP',-1.4,-3.55,.8,1.3],['BushG',6.5,-.35,.8,.2],['BushL',-5.7,-3.2,.8,.5],['BushN',3.2,3.3,.6,.2],['BushP',-3.9,4.0,.6,.9]]
RK=[['Boul3',-3.28,2.02,1.35,.4],['Boul1',-.10,2.15,1.25,1.1],['Boul2',-3.72,1.55,1.,2.],['Boul2',.18,1.55,.95,.3],['Boul2',-.28,1.32,.72,1.6],['Boul1',-3.75,.55,.8,.9],['Boul2',-1.42,.05,.75,.6],['Peb1',-1.2,-.35,1.2,.2],['Peb2',-1.62,-.62,1.1,1.],['Boul2',-2.62,-2.15,.85,1.9],['Peb1',-2.35,-1.75,1.2,.4],['Boul1',-4.95,-1.75,.9,.2],['Peb1',3.1,-.95,1.1,2.],['Peb2',4.3,-2.95,1.1,.3]]
LOW=[['Boul1',-2.42,1.32,.80,.4,-.42],['Boul2',-1.12,1.42,.75,1.,-.40],['Boul2',-2.75,.12,.75,.3,-.38],['Boul2',-3.55,-1.25,.8,2.,-.40],['Boul1',-4.05,-2.75,.70,.7,-.42],['Boul2',-4.75,-3.6,.8,.2,-.42],['Boul3',-5.6,-4.95,1.3,.4,SEA-.2],['Boul1',-3.9,-5.0,1.2,1.4,SEA-.2]]
keep=[(x,y,.36*s) for _,x,y,s,_ in BU]+[(x,y,.24) for _,x,y,_,_ in T]+[(x,y,.34*s) for n,x,y,s,_ in RK if n[0]=='B']; SM=[]
for _ in range(9000):
    x,y=R.uniform(-7.2,8.2),R.uniform(-4.0,4.6); P=np.array([[x,y]]); 
    if (bare(P)[0]<.10 and y<2.5) or river(P)[0]<.16 or edge(P)[0]>-.2 or any(abs(DIN(b)(P)[0])<.26 for b in (B1,B2)) or CH2.buffer(.2).contains(sg.Point(x,y)): continue
    if any(math.hypot(x-a,y-c)<r for a,c,r in keep) or any(math.hypot(x-q[1],y-q[2])<.29 for q in SM) or len(SM)>220: continue
    SM.append([R.choice(['Tuft1','Tuft2','Tuft3','Tuft1','Tuft3','Tuft2','FlowW','FlowP','FlowY']),round(x,2),round(y,2),round(R.uniform(1.0,1.45),2),round(R.uniform(-.6,.6),2)])
obst=[(x,y,.20*s+.05) for _,x,y,s,_ in T if y<2.6]+[(x,y,.24*s) for _,x,y,s,_ in BU if y<2.6]+[(x,y,.28*s) for n,x,y,s,_ in RK if n[0]=='B']+[(CC[0]+2.02,CC[1]+.52,.52),(CC[0]+1.50,CC[1]+.16,.16),(CC[0]-2.7,CC[1]+.2,.50),(CC[0]-3.0,CC[1]-.4,.35),(CC[0]-1.25,CC[1]+1.75,.45),(CC[0]+3.0,CC[1]-.5,.40),(CC[0]+2.55,CC[1]-1.3,.25)]
spots=[(x,y,.10*s,.42) for _,x,y,s,_ in T]+[(x,y,.22*s,.40) for _,x,y,s,_ in BU]+[(x,y,.22*s,.35) for n,x,y,s,_ in RK if n[0]=='B']
b1=DIN(B1); ryb=lambda y:np.where(y>CC[1],RY,RF); cave=lambda xy,k=0.:np.hypot((xy[:,0]-CC[0])/(RX-.42-k),(xy[:,1]-CC[1])/(ryb(xy[:,1])-.42-k))<1; inlet=lambda xy:shapely.contains_xy(POOL,xy[:,0],xy[:,1])&(np.hypot((xy[:,0]-PI_[0])/1.25,(xy[:,1]-PI_[1])/.85)<1)
walk=lambda xy:((b1(xy)>.36)&(river(xy)>.12)&(edge(xy)<-.55)&(xy[:,0]>-2.9)&(xy[:,0]<6.6)&(xy[:,1]<2.5))|(cave(xy)&~inlet(xy))
def heights(hs,xs,ys): X,Y=np.meshgrid(xs,ys); xy=np.c_[X.ravel(),Y.ravel()]; m=np.hypot((xy[:,0]-CC[0])/(RX+.5),(xy[:,1]-CC[1])/(ryb(xy[:,1])+.5))<1; pl=shapely.contains_xy(POOL,xy[:,0],xy[:,1]); h=hs.ravel(); h=np.where(m,np.where(pl,-.17,.02),h); return h.reshape(hs.shape)
finish('fall',BX,IN,paint,fields,walk,SEA,lambda xy:(edge(xy)<0)&(river(xy)>.0),dict(TREES=[],BUSH=[],ROCK=[],TUFT=SM,PALMS=[],SET=T+BU+RK,LOW=LOW),obst,spots,falls=[[-1.70,3.12,3.93,-.22,1.82,0,.80],[-4.93,-4.40,-.20,SEA,1.35,-.15,.35]],open_=1,shorek=1.6,water=['#c3e6e0','#8ecdd2','#70b9c7'],strata=dict(base='#b1978d',c=['#b59c8f','#b9a6b6','#a08a9d','#ab9088'],h=[.42,.17,.24,.40]),bnd=(-9,24.6,-6,8.8),extra=heights,hmax=12,more={'extra':['cave']},
  pond=[(-.22,(-3.1,-.9),(3.6,3.75),lambda xy:(river(xy)>0)|(xy[:,1]<-4.42)|(xy[:,1]>3.6),1.1),(3.925,(-1.7,4.8),(1.0,1.85),lambda xy:~shapely.contains_xy(CH2,xy[:,0],xy[:,1]),.9),(-.045,(CC[0]-.83,CC[1]+.29),(2.95,2.35),lambda xy:~shapely.contains_xy(POOL,xy[:,0],xy[:,1]),.9,dict(water=['#c9e8dd','#9ad2c8','#7cc0ba'],clear=.62))])
