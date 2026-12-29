# 밤의 다리 골짜기(받은 그림 25): 두 벼랑 사이가 벌어지고 뒤로 풀 덮인 바위산이 안개에 잠김. 그림대로 왼쪽에서 떠나 오른쪽으로 건너감. python3 make_bridge.py → co/data/bridge.json, fine_bridge.json, co/img/fine_bridge(4).webp
from place import *
setpal(grass='#9fae76',grass_d='#849a68',rim='#b4bd80',rim_low='#76895c',path='#dcbd98',dirt='#c9a47e',dirt_l='#e6cdac',rock='#8f7886',sand='#d3b490'); SEA=-7.; BX=(-14.5,15.5,-6,15.6); IN=(-5.2,11.8,-4.3,3.5); BR=(3.2,5.85,-.42)
DIN=lambda p:(lambda xy:np.where(shapely.contains_xy(p,xy[:,0],xy[:,1]),-1.,1.)*shapely.distance(p.exterior,shapely.points(xy)))
wob=lambda p,a,f,s:sg.Polygon((lambda c:c+(lambda n:n*((fb(c,f,2,s)-.5)*2*a)[:,None])((lambda e:np.c_[e[:,1],-e[:,0]]/np.maximum(np.linalg.norm(e,axis=1,keepdims=True),1e-9))(np.roll(c,-1,0)-np.roll(c,1,0))))(np.array(p.segmentize(.10).exterior.coords)[:-1])).buffer(0)
sp=lambda L,n:sg.Polygon(dense(L+[L[0]],n)[:-1]).buffer(0)
PL=wob(sp([(-14,3.8),(-14,-4.6),(-9.5,-4.3),(-5.5,-4.05),(-2.6,-3.75),(-.2,-3.95),(1.7,-3.8),(3.05,-3.2),(3.80,-2.3),(3.85,-1.55),(3.42,-1.05),(3.22,-.42),(3.30,.15),(2.95,.62),(2.62,1.2),(2.62,1.95),(2.0,2.75),(.8,3.2),(-1.2,3.3),(-3.6,3.55),(-6.2,3.9),(-9.5,4.0)],420),.10,.8,3)
PR=wob(sp([(15,-3.5),(11.6,-3.75),(8.9,-3.6),(7.1,-3.05),(6.15,-2.3),(5.95,-1.55),(6.12,-1.0),(5.83,-.42),(5.92,.12),(5.55,.75),(5.32,1.65),(5.6,2.6),(6.6,3.25),(8.8,3.55),(11.4,3.8),(15,3.9)],420),.10,.8,9)
MS=[(sp([(-12.6,6.2),(-10.4,5.0),(-7.8,5.1),(-6.2,6.3),(-6.0,8.2),(-7.6,9.8),(-11,9.9),(-13,8.4)],150),2.75,41),(sp([(-5.6,8.3),(-4.1,7.3),(-2.2,7.5),(-1.3,8.8),(-1.9,10.4),(-4.1,10.8),(-5.6,9.8)],120),1.75,47),(sp([(-.9,10.8),(.4,9.9),(1.9,10.2),(2.5,11.4),(1.7,12.7),(-.3,12.7)],100),.85,53),
    (sp([(3.7,12.7),(5.4,11.7),(7.6,11.9),(8.7,13.2),(7.7,14.7),(4.8,14.8)],100),1.15,59),(sp([(9.6,7.0),(11.4,5.9),(13.8,6.1),(15,7.6),(14.6,9.8),(12,10.4),(9.8,9.2)],130),2.6,67)]
bare=lambda xy:union([oval(3.05,-.42,.98,.50,xy),oval(2.35,-.30,.55,.34,xy),oval(6.05,-.42,.92,.46,xy),oval(6.75,-.52,.50,.32,xy)],9.)+.10*(fb(xy,2.2,2,4)-.5)
ED=lambda xy:np.minimum(DIN(PL)(xy),DIN(PR)(xy)); LANDS=shapely.union_all([PL,PR]); RD=contour(bare,(1,8,-1.6,.9),.025,0.,.05).intersection(LANDS.buffer(.02))
for k,(P,s) in enumerate(((PL,31),(PR,37))):
    e=DIN(P); drop=lambda Q,e=e:1-sm(.10,.20,-e(Q)); cliff(P.buffer(-.03),-.012,-4.2,s,f'rock{k}',lean=.42,amp=.24,row=.62,ds=.19,sharp=17)
    for j,q in enumerate(polys(P.difference(RD))): turf(q,0.,.056,7+k*5+j,f'turf{k}_{j}',drop=drop,area=.10,over=.11,dripk=.30)
for j,q in enumerate(polys(RD.buffer(.07).intersection(LANDS.buffer(-.015)))): flat(q,lambda xy:.010*(fb(xy,1.4,2,5)-.5),f'road{j}',area=.06,ds=.09)
for n,(q,z,s) in enumerate(MS): q=wob(q,.12,.6,s); cliff(q.buffer(-.04),z-.012,-3.9,s,f'mesa{n}',lean=.75,amp=.22,row=1.0,ds=.42,sharp=17); turf(q,z,.075,s+1,f'mesat{n}',drop=lambda Q:np.ones(len(Q)),area=.8,ds=.24,over=.16,dripk=.42)
# 앞쪽 골짜기에 솟은 작은 바위
for n,(x,y,r,z) in enumerate(((5.15,-3.4,.46,-1.55),(4.35,1.9,.50,-1.25),(4.75,4.4,.8,-.75),(8.1,-4.6,.6,-1.3),(-3.4,-5.0,.7,-1.2))): cliff(sg.Point(x,y).buffer(r,quad_segs=3),z,-4.0,80+n,f'pin{n}',lean=.22,amp=.12,row=.8,ds=.24,top=True,r=.12,sharp=20)
LAN=[(2.42,1.05),(2.98,-1.78),(6.35,1.02),(6.68,-2.26)]; GL=[(x,y,1.45,'#ffd98c',.62) for x,y in LAN]
MU=[('MushY',-3.05,.70,1.0,'#ffdf95'),('MushM',-3.40,.52,.95,'#8ff0dc'),('MushM',-.62,1.62,1.,'#8ff0dc'),('MushV',-.18,1.74,1.,'#e0b4f4'),('MushY',-.36,1.44,.62,'#ffdf95'),('MushV',-3.55,-2.55,1.,'#e0b4f4'),('MushM',-2.35,-2.85,1.05,'#8ff0dc'),('MushY',-1.45,-2.95,1.05,'#ffdf95'),('MushV',-1.02,-3.10,.95,'#e0b4f4'),
    ('MushY',7.15,2.30,.85,'#ffdf95'),('MushM',8.62,2.42,.85,'#8ff0dc'),('MushM',8.90,2.50,1.1,'#8ff0dc'),('MushY',10.55,1.55,.95,'#ffdf95'),('MushV',10.85,1.60,1.1,'#e0b4f4'),('MushM',8.30,-3.02,.9,'#8ff0dc'),('MushY',9.62,-3.15,.95,'#ffdf95'),('MushV',9.95,-3.05,1.1,'#e0b4f4')]
GL+=[(x,y,.42*s,c,.60) for _,x,y,s,c in MU]
def fields(xy): return dict(b=bare(xy),g=-ED(xy),n=fb(xy,.7,3,21),n2=fb(xy,2.3,3,8))
def paint(F,xy):
    n,n2=F['n'],F['n2']; n3=fb(xy,9.,2,5); g=mixc(PAL['grass'],PAL['grass_d'],np.clip((n-.40)*2.4+(n2-.5)*1.2,0,1)*.9); g=mixc(g,PAL['rim'],np.clip((n2-.60)*4,0,1)*.22); g=g*(1+.07*(n3-.5))[:,None]
    e=np.minimum(F['b'],np.where(F['g']>-.5,F['g']+.09,9)); g=mixc(g,PAL['rim'],(1-W01(.02,.16,e))*.45); g=mixc(g,PAL['grass_d']*.82,(1-W01(-.02,.03,e))*.70)
    p=mixc(PAL['path'],PAL['dirt'],np.clip((n-.42)*2.2+(n2-.5)*1.1,0,1)*.7); p=p*(1+.05*(n3-.5))[:,None]; p=mixc(p,PAL['dirt']*.80,(1-W01(.0,.10,-F['b']))*.65); far=np.clip((xy[:,1]-4.6)/6.5,0,1); o=mixc(p,g,W01(-.012,.006,F['b'])); o=mixc(o,lin('#6f8d9a'),far*.62)
    for x,y,r,c,k in GL: d=np.hypot(xy[:,0]-x,xy[:,1]-y); w=np.exp(-(d/r)**2*1.6)*k; o=o*(1+w[:,None]*(lin(c)*1.5-.30))
    return o
T=[['PineD1',-6.6,1.95,1.12,.3],['PineD2',-5.25,1.40,1.18,1.],['PineD3',-4.62,2.62,1.10,2.],['PineD4',-3.55,1.95,1.05,.6],['PineD2',-2.25,2.45,1.22,1.7],['PineD1',-7.2,.35,1.02,.9],['PineD1',-5.35,-2.35,1.12,.2],['PineD2',-4.2,-3.05,1.05,1.4],['PineD1',-2.95,-3.35,.92,.5],['PineD3',-6.9,-3.0,1.1,.7],['PineD2',-8.4,2.7,1.1,.2],['PineD3',-8.6,-1.4,1.1,1.1],['PineD1',-9.8,.8,1.1,.4],
   ['PineD1',7.55,2.95,1.10,.2],['PineD2',8.45,2.72,.95,1.2],['PineD3',9.05,3.35,1.18,.6],['PineD4',9.72,2.85,1.0,.3],['PineD2',10.35,3.12,1.12,.9],['PineD1',11.05,3.3,1.2,1.6],['PineD2',11.4,2.15,1.18,.4],['PineD1',12.2,3.0,1.1,1.],['PineD4',12.35,1.6,1.15,.2],['PineD2',11.35,-2.35,1.08,.8],['PineD1',12.45,-2.55,1.15,.3],['PineD2',12.3,-.2,1.1,1.3],['PineD3',11.9,-3.35,1.0,.6],['PineD1',13.4,-1.8,1.1,.6]]
TB=[.90,.86,.92]; RK=[['Boul1',-2.62,1.02,1.22,.3],['Boul2',-2.02,.96,.78,1.1],['Boul1',.52,1.98,1.12,2.],['Boul2',-.72,-3.12,.72,.4],['Boul1',7.35,2.62,.95,.2],['Peb1',7.02,2.50,1.4,.4],['Boul1',9.55,2.08,1.05,1.2],['Boul2',9.98,1.92,.72,.6],['Boul1',10.72,-2.86,.95,.9],['Boul2',10.32,-3.10,.62,1.9],['Boul3',-4.4,.42,.80,.3],['Boul1',11.2,.65,1.05,1.7]]; RK=[[*r,None,TB] for r in RK]
R=Random(8); keep=[(x,y,.24) for _,x,y,_,_ in T]+[(q[1],q[2],.36*q[3]) for q in RK]+[(x,y,.30) for x,y in LAN]+[(x,y,.18) for _,x,y,_,_ in MU]+[(1.15,1.42,1.0),(2.2,-2.45,.5)]; SM=[]
for _ in range(9000):
    x,y=R.uniform(-9,13),R.uniform(-3.7,3.4); P=np.array([[x,y]])
    if bare(P)[0]<.10 or ED(P)[0]>-.24 or any(math.hypot(x-a,y-c)<r for a,c,r in keep) or any(math.hypot(x-q[1],y-q[2])<.42 for q in SM) or len(SM)>150: continue
    SM.append([R.choice(['Tuft1','Tuft2','Tuft3','Tuft2']),round(x,2),round(y,2),round(R.uniform(1.0,1.6),2),round(R.uniform(-.6,.6),2),None,[.86,.92,.95]])
SET=[[*t,None,[1.,1.,1.]] for t in T]+RK+[[n,x,y,s,x*3.,None,[1.,1.,1.]] for n,x,y,s,_ in MU]
obst=[(x,y,.20*s+.05) for _,x,y,s,_ in T]+[(q[1],q[2],.28*q[3]) for q in RK if q[0][0]=='B']; spots=[(x,y,.12*s,.45) for _,x,y,s,_ in T]+[(q[1],q[2],.22*q[3],.38) for q in RK]+[(x,y,.13,.40) for x,y in LAN]+[(1.15,1.42,.42,.42)]
walk=lambda xy:(ED(xy)<-.42)&(xy[:,0]>-6.2)&(xy[:,0]<11.4)&(xy[:,1]>-2.75)|((np.abs(xy[:,1]-BR[2])<.30)&(xy[:,0]>BR[0]-.6)&(xy[:,0]<BR[1]+.6)&(ED(xy)<-.10))
finish('bridge',BX,IN,paint,fields,walk,SEA,lambda xy:ED(xy)<0,dict(TREES=[],BUSH=[],ROCK=[],TUFT=SM,PALMS=[],SET=SET,LOW=[]),obst,spots,open_=1,shorek=1.6,water=['#7f84ab','#7f84ab','#7f84ab'],strata=dict(base='#8f7886',c=['#957c8a','#ab929f','#7d6676','#9d8595'],h=[.46,.40,.50,.36],mist=[-.75,-3.3,'#7b82ac']),hmax=8,m=(.05,(.03,.12)))
