# 절벽 시장(받은 그림 21): python3 make_market.py → co/data/market.json, fine_marketland.json, co/img/fine_marketland(4).webp
from place import *
setpal(grass='#b9cb74',grass_d='#a0b962',rim='#cbd888',rim_low='#93a052',path='#e2cfa9',dirt='#d8c094',dirt_l='#ecdfc2',rock='#b1978d',sand='#dfc59b'); SEA=-1.55; BX=(-13,13,-9,10.4); IN=(-6.9,7.4,-4.0,4.6)
P0=sg.Polygon(dense([(-6.35,.35),(-6.05,-1.15),(-5.1,-2.35),(-3.6,-3.05),(-1.8,-3.38),(.2,-3.46),(2.2,-3.36),(4.0,-2.98),(5.5,-2.18),(6.42,-.95),(6.55,.5),(6.1,1.85),(5.25,2.85),(4.3,3.35),(3.0,3.7),(1.4,3.72),(-.4,3.78),(-2.2,3.62),(-3.8,3.2),(-5.2,2.4),(-6.0,1.45),(-6.35,.35)],300)[:-1]).buffer(0)
wob=lambda p,a,f,s:sg.Polygon((lambda c:c+(lambda n:n*((fb(c,f,2,s)-.5)*2*a)[:,None])((lambda e:np.c_[e[:,1],-e[:,0]]/np.maximum(np.linalg.norm(e,axis=1,keepdims=True),1e-9))(np.roll(c,-1,0)-np.roll(c,1,0))))(np.array(p.segmentize(.10).exterior.coords)[:-1])).buffer(0)
P0=wob(P0,.13,.75,3)
PATH=[(1.70,2.7),(2.20,3.6),(2.95,4.5),(3.20,5.5),(2.80,6.5),(3.05,7.4),(3.95,8.3),(4.4,9.6),(4.6,11)]
H1=sg.Polygon(dense([(.95,3.30),(1.15,4.2),(1.55,5.1),(1.55,6.0),(1.35,6.9),(1.75,7.9),(2.5,9.0),(3.0,11.2),(5.6,11.2),(5.45,9.4),(5.0,8.3),(4.55,7.3),(4.40,6.4),(4.55,5.5),(4.45,4.5),(4.05,3.35),(2.5,2.9),(.95,3.30)],240)[:-1]).buffer(0)
LANDP=P0.union(H1).buffer(-.05).buffer(.05); hill=lambda xy:2.25*sm(3.35,9.3,xy[:,1])*sm(-.05,.6,-shapely.distance(H1,shapely.points(xy))+.6)
hill=lambda xy:np.where(xy[:,1]>3.0,2.25*sm(3.35,9.3,xy[:,1]),0.)
DIN=lambda p:(lambda xy:np.where(shapely.contains_xy(p,xy[:,0],xy[:,1]),-1.,1.)*shapely.distance(p.exterior,shapely.points(xy)))
edge=DIN(LANDP)      # 음수 = 땅 안쪽
PV=wob(P0.buffer(-.62),.10,1.1,8)      # 돌바닥
def pathd(xy): return band(PATH,[.62,.60,.56,.55,.55,.52,.50,.50,.5],xy)
bare=lambda xy:union([DIN(PV)(xy),pathd(xy)],9.)+.05*(fb(xy,2.6,2,4)-.5)
RD=contour(bare,(-7,7,-4,10.4),.03,0.,.2).intersection(LANDP.buffer(.02)); drop=lambda Q:1-sm(.10,.20,-edge(Q))
cliff(LANDP.buffer(-.03),lambda xy:hill(xy)-.012,SEA-.5,31,'rock0',lean=.30,amp=.17,row=.55)
for k,q in enumerate(polys(LANDP.difference(RD))): turf(q,0.,.052,7+k,f'turf{k}',drop=drop,hill=hill,area=.10,over=.10,dripk=.26)
flat(RD.buffer(.08).intersection(LANDP.buffer(-.02)),lambda xy:.008*(fb(xy,1.2,2,5)-.5)+hill(xy),'road',area=.12)
# 돌: 마당은 줄 맞춘 둥근 돌, 오솔길은 길을 따라
region=RD.intersection(sg.box(-7,-4,7,2.95)).buffer(-.03); ST=bricks(region,.80,.54,5,gap=.050,rnd=.085,wob=.08,split=.10)
Lp=dense(PATH,300); sp=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Lp,axis=0),axis=1))]; tp=np.gradient(Lp,axis=0); tp/=np.linalg.norm(tp,axis=1,keepdims=True)
def along(q): s=np.clip(q[:,1],0,sp[-1]); c=np.c_[np.interp(s,sp,Lp[:,0]),np.interp(s,sp,Lp[:,1])]; t=np.c_[np.interp(s,sp,tp[:,0]),np.interp(s,sp,tp[:,1])]; return c+np.c_[t[:,1],-t[:,0]]*q[:,:1]
S2=bricks((-.46,.62,.46,sp[-1]-.2),.52,.42,9,gap=.06,rnd=.08,wob=.05,to=along,split=.12); uni=shapely.union_all([p.buffer(.02) for p in ST]); S2=[p for p in S2 if not p.intersects(uni)]
stones_mesh(ST+S2,lambda xy:hill(xy)+.0,.030,'stones',r=.026,seed=3)
SX=Stones(ST+S2,['#ecdfc5','#e6d6b8','#ddcbab','#efe4cd','#d9c8b0','#e2d2bb'],4,'#cbb086')
# 오른쪽 뒤의 언덕들과 물길
T2=wob(sg.Polygon(dense([(5.75,3.75),(6.9,3.2),(8.6,3.35),(10.6,2.9),(14,3.2),(14,11.2),(7.2,11.2),(6.75,8.6),(6.45,7.0),(6.15,5.8),(5.8,4.8),(5.75,3.75)],200)[:-1]).buffer(0),.12,.8,5)
T3=wob(sg.Polygon(dense([(6.75,7.9),(7.5,6.8),(9.2,6.5),(11,6.9),(14,6.4),(14,11.2),(6.75,11.2),(6.75,7.9)],200)[:-1]).buffer(0),.10,.9,6); T4=wob(sg.Polygon(dense([(3.6,11.2),(4.55,9.35),(5.15,8.55),(5.75,8.35),(5.85,9.2),(5.85,11.2),(3.6,11.2)],160)[:-1]).buffer(0),.06,.9,7); BED=sg.Polygon([(4.2,5.35),(6.5,5.35),(7.0,7.4),(7.1,8.7),(4.4,8.7),(4.2,6.4)]); TOPW=sg.Polygon([(5.55,8.55),(7.0,8.55),(7.0,11.2),(5.55,11.2)])
for n,(q,z,s) in enumerate(((T2,1.30,3),(T3,3.05,4),(T4,3.35,6))):
    cliff(q.buffer(-.03),z-.012,SEA-.5 if n!=1 else .9,50+n*3,f'rockT{n}',lean=.26,amp=.17,row=.60); turf(q,z,.055,60+n,f'turfT{n}',drop=lambda Q:np.ones(len(Q)),area=.25,ds=.15,over=.10,dripk=.30,na=3)
cliff(BED,.92,SEA-.5,71,'bed',lean=.14,amp=.16,top=True); cliff(TOPW,2.86,.7,73,'topw',lean=.05,amp=.10,top=True)
# 앞의 작은 섬과 발판 자리
ISL=sg.Polygon(dense([(-9.0,-4.3),(-8.1,-4.75),(-8.0,-5.7),(-9.0,-6.6),(-10.6,-6.7),(-11.8,-5.8),(-11.6,-4.7),(-10.4,-4.2),(-9.0,-4.3)],120)[:-1]).buffer(0); cliff(ISL.buffer(-.03),-1.012,SEA-.5,81,'rockI',lean=.16,amp=.10); turf(ISL,-1.0,.055,82,'turfI',drop=lambda Q:np.ones(len(Q)),area=.10)
def fields(xy): return dict(b=bare(xy),g=-edge(xy),n=fb(xy,.7,3,21),n2=fb(xy,2.3,3,8))
def paint(F,xy):
    n,n2=F['n'],F['n2']; n3=fb(xy,9.,2,5); g=mixc(PAL['grass'],PAL['grass_d'],np.clip((n-.40)*2.4+(n2-.5)*1.2,0,1)*.85); g=mixc(g,PAL['rim'],np.clip((n2-.60)*4,0,1)*.30); g=g*(1+.07*(n3-.5))[:,None]
    e=np.minimum(F['b'],F['g']+.09); g=mixc(g,PAL['rim'],(1-W01(.02,.16,e))*.60); g=mixc(g,PAL['grass_d']*.86,(1-W01(-.02,.03,e))*.70)
    p=mixc(PAL['path'],PAL['dirt'],np.clip((n-.42)*2.2+(n2-.5)*1.1,0,1)*.7); p=p*(1+.05*(n3-.5))[:,None]; p=mixc(p,PAL['dirt']*.80,(1-W01(.0,.13,-F['b']))*.65); ins=F['g']>-.12
    return mixc(p,g,np.where(ins,W01(-.012,.006,F['b']),1.))
# 밧줄 울타리: 가장자리 안쪽을 따라 .80 마다 기둥
FEN=np.array(P0.buffer(-.30).exterior.coords); 
def walkline(a,b,ccw=True,d=.80):      # a 에 가까운 곳에서 b 까지, 사이가 d 에 가깝게
    C=FEN[:-1]; ar=((C[:,0]*np.roll(C[:,1],-1)-np.roll(C[:,0],-1)*C[:,1]).sum()); C=C if (ar>0)==ccw else C[::-1]; i=np.argmin(np.hypot(*(C-a).T)); C=np.roll(C,-i,0); j=np.argmin(np.hypot(*(C-b).T)); C=C[:j+1]; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]; k=max(1,int(round(s[-1]/d))); u=np.linspace(0,s[-1],k+1); return np.c_[np.interp(u,s,C[:,0]),np.interp(u,s,C[:,1])]
F1=walkline(np.array([-4.55,-2.35]),np.array([5.25,2.55])); F2=walkline(np.array([.72,3.45]),np.array([-5.75,-1.05])); SET=[]
for F,L in ((F1,(0,4,8,12,16)),(F2,(3,8,11))):
    for i,(x,y) in enumerate(F):
        lamp=i in L or i==len(F)-1; o=np.array([x,y])-np.array([.1,.2]); a=math.atan2(o[1]*2.2,o[0]); SET.append(['PostR' if lamp else 'PostM',round(x,3),round(y,3),1.0,round(a,2) if lamp else round(i*1.1,2)])
        if i+1<len(F): u,v=F[i+1]; d=math.hypot(u-x,v-y); SET.append(['Rope1',round(x,3),round(y,3),round(d,3),round(math.atan2(v-y,u-x),3)])
R=Random(5); inside=lambda x,y,p,m=.0:p.buffer(-m).contains(sg.Point(x,y))
T=[['PineN',6.9,4.35,1.0,.3],['PineL',7.75,4.05,.95,1.],['PineT',8.2,5.2,1.05,.2],['PineN',9.4,4.4,1.05,2.],['PineL',10.4,5.0,1.0,.4],['PineN',11.6,4.4,1.1,.8],['PineT',7.05,5.9,.9,1.2],['PineN',7.55,8.2,1.1,.3],['PineT',8.6,7.9,1.05,1.],['PineN',9.7,7.7,1.1,.5],['PineL',10.9,8.1,1.1,2.],['PineT',9.0,9.4,1.15,.4],['PineN',12.0,7.9,1.1,.9],
   ['PineN',1.95,5.85,.95,.5],['PineL',2.05,7.2,1.0,1.],['PineL',4.05,6.05,.82,.4],['PineN',2.35,8.5,1.05,2.],['PineT',4.95,9.7,1.1,.2],['PineL',4.35,10.3,1.0,.9],['PineN',5.45,9.2,.9,1.6],['PineT',3.05,9.9,1.0,.1]]
BU=[['BushO',-9.4,-5.0,1.05,.3],['BushP',-8.75,-5.45,.8,1.],['BushP',-2.75,3.18,.85,.4],['BushN',1.05,2.95,1.0,1.2],['BushN',1.9,4.7,.75,.3],['BushP',4.0,5.05,.75,.6],['BushN',3.7,6.95,.8,2.],['BushP',6.45,4.75,.85,.2],['BushN',7.35,3.6,.9,.9],['BushN',10.1,3.7,1.,.3],['BushP',8.7,4.35,.8,.5],['BushN',4.45,9.45,.9,1.],['BushG',8.2,7.3,.85,.3],['BushP',7.2,7.35,.8,1.4],['BushN',-6.0,.55,.7,.2],['BushG',5.95,-.35,.62,1.]]
RK=[['Peb1',-5.55,-1.2,1.,.3],['Peb2',5.6,-1.35,1.,.8],['Boul2',4.35,7.6,.9,.4],['Boul1',4.55,5.75,.75,1.2],['Boul2',6.25,5.55,.9,.2]]
S1=[(x,y) for _,x,y,_,_ in SET]; keep=[(x,y,.42) for _,x,y,_,_ in T+BU]+[(x,y,.16) for x,y in S1]; SM=[]
for _ in range(9000):
    x,y=R.uniform(-6.6,12.5),R.uniform(-3.7,10.4); p=np.array([[x,y]]); ok=False
    if inside(x,y,LANDP,.17) and bare(p)[0]>.10: ok=True
    elif any(inside(x,y,q,.25) for q in (T2,)) and not inside(x,y,T3,-.45): ok=True
    if not ok or any(math.hypot(x-a,y-c)<r for a,c,r in keep) or any(math.hypot(x-q[1],y-q[2])<.27 for q in SM) or len(SM)>150: continue
    SM.append([R.choice(['Tuft1','Tuft2','Tuft3','Tuft1','Tuft3','Tuft2','FlowW','FlowP','FlowY']),round(x,2),round(y,2),round(R.uniform(1.0,1.45),2),round(R.uniform(-.6,.6),2)])
# 물가의 바위(그림처럼 벼랑 아래에 큰 바위)
LOW=[]; E=np.array(P0.exterior.coords)[:-1]; ang=np.arctan2(E[:,1],E[:,0])
for a,n,s,o in ((-2.75,'Boul3',1.25,0.32),(-2.35,'Boul2',.9,0.42),(-1.72,'Boul1',1.35,0.39),(-1.52,'Boul2',.9,0.49),(-1.02,'Boul3',1.55,0.39),(-.86,'Boul2',.85,0.59),(-.42,'Boul1',1.6,0.36),(-.22,'Boul2',1.0,0.49),(.25,'Boul3',1.3,0.36),(2.9,'Boul1',1.35,0.36),(3.1,'Boul2',.9,0.52),(2.2,'Boul3',1.3,0.36),(1.75,'Boul1',1.2,0.36)): i=np.argmin(np.abs(ang-a)); c=E[i]; d=c/np.linalg.norm(c); LOW.append([n,round(float(c[0]+d[0]*o),2),round(float(c[1]+d[1]*o),2),s,round(a*3,2),round(SEA-.13*s,3)])
LOW+=[['Boul3',7.4,2.55,1.5,.4,SEA-.2],['Boul1',9.8,2.3,1.6,1.,SEA-.2],['Boul2',8.6,2.45,1.1,.3,SEA-.1],['Boul1',5.15,4.75,1.1,.7,SEA-.1],['Boul2',5.6,3.35,.9,.2,SEA-.05],['Boul1',4.75,8.05,.9,.4,.92],['Boul2',6.75,7.3,1.0,.9,.92],['Boul2',4.6,5.6,.8,.2,.86],['Boul2',6.05,5.55,.75,1.2,.86]]
for x,y,z,r in ((-5.75,-2.55,-.16,.5),(-6.35,-3.2,-.42,.9),(-7.0,-3.85,-.68,.3),(-7.7,-4.45,-.94,.7)): LOW.append(['DeckR',x,y,1.,r,z])
obst=[(x,y,.10) for x,y in S1]+[(x,y,.24*s) for n,x,y,s,_ in BU]; spots=[(x,y,.055,.42) for (x,y),q in zip(S1,SET) if q[0]!='Rope1']+[(x,y,.10*s,.42) for _,x,y,s,_ in T]+[(x,y,.22*s,.40) for _,x,y,s,_ in BU]
walkP=DIN(P0.buffer(-.46)); walk=lambda xy:walkP(xy)<0
water=[[5.35,5.36,.96,SEA,.95,-.12,.30],[6.28,8.50,2.92,.98,1.05,.10,.35]]
finish('market',BX,IN,paint,fields,walk,SEA,lambda xy:(edge(xy)<0)|shapely.contains_xy(T2,xy[:,0],xy[:,1])|shapely.contains_xy(BED,xy[:,0],xy[:,1])|shapely.contains_xy(ISL,xy[:,0],xy[:,1]),dict(TREES=[],BUSH=[],ROCK=[],TUFT=SM,PALMS=[],SET=T+BU+RK+SET,LOW=LOW),obst,spots,stones=SX,falls=water,open_=1,shorek=1.6,m=(.045,(.035,.20)),water=['#c3e6e0','#8ecdd2','#70b9c7'],strata=dict(base='#b1978d',c=['#b59c8f','#b9a6b6','#a08a9d','#ab9088'],h=[.42,.17,.24,.40]),pond=(1.02,(5.6,6.95),(1.35,1.75),lambda xy:~(shapely.contains_xy(BED.difference(T2).difference(H1),xy[:,0],xy[:,1])),1.2))
