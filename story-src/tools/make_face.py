# 고양이 얼굴 바위(받은 그림 23): 10, 12챕터의 바깥. python3 make_face.py → co/data/face.json, fine_face.json, co/img/fine_face(4).webp
from place import *
import headrock as HR
setpal(grass='#b3bd6c',grass_d='#9aab5c',rim='#c6cf82',rim_low='#93a052',path='#e8cba6',dirt='#dbb98e',dirt_l='#f0dcc0',rock='#c3a9a5',sand='#d9bd98'); SEA=-2.6; BX=(-13,13,-9,10.4); IN=(-7.0,7.4,-4.4,4.4); HX,HY=.10,5.62
DIN=lambda p:(lambda xy:np.where(shapely.contains_xy(p,xy[:,0],xy[:,1]),-1.,1.)*shapely.distance(p.exterior,shapely.points(xy)))
wob=lambda p,a,f,s:sg.Polygon((lambda c:c+(lambda n:n*((fb(c,f,2,s)-.5)*2*a)[:,None])((lambda e:np.c_[e[:,1],-e[:,0]]/np.maximum(np.linalg.norm(e,axis=1,keepdims=True),1e-9))(np.roll(c,-1,0)-np.roll(c,1,0))))(np.array(p.segmentize(.10).exterior.coords)[:-1])).buffer(0)
P0=wob(sg.Polygon(dense([(-7.3,1.2),(-7.0,-.6),(-6.0,-2.0),(-4.3,-2.9),(-2.4,-3.25),(-.2,-3.35),(2.2,-3.3),(4.4,-3.0),(6.2,-2.2),(7.3,-.8),(7.7,1.0),(7.8,3.4),(7.5,6.0),(6.6,8.6),(3.4,9.6),(0,9.8),(-3.4,9.6),(-6.4,8.4),(-7.4,5.6),(-7.5,3.2),(-7.3,1.2)],300)[:-1]).buffer(0),.14,.7,3)
STG=(-3.15,1.42,1.52,1.18); el=lambda x,y,rx,ry,n=80:sg.Polygon([(x+rx*math.cos(a),y+ry*math.sin(a)) for a in np.linspace(0,2*math.pi,n+1)[:-1]]); SD=el(*STG)
PV=sg.Polygon(dense([(-.92,3.1),(-1.0,2.5),(-1.5,1.7),(-2.1,.9),(-2.75,.15),(-3.0,-.55),(-2.4,-1.25),(-1.75,-1.7),(-1.42,-2.4),(-1.38,-3.5),(1.58,-3.5),(1.62,-2.4),(2.0,-1.7),(2.9,-1.25),(3.35,-.6),(3.1,.2),(2.45,.9),(1.75,1.7),(1.2,2.5),(1.12,3.1)],260)[:-1]+0).buffer(0)
S1=[(3.35,.75),(3.95,1.35),(4.65,1.95),(5.25,2.45)]; S2=[(5.55,3.30),(5.45,4.05),(5.25,4.75)]; S3=[(4.95,5.55),(4.50,6.25),(3.95,6.85)]
TR=[[(2.5,.55),(3.2,.75),(3.6,1.05)],[(5.25,2.45),(5.55,2.85),(5.55,3.30)],[(5.25,4.75),(5.15,5.15),(4.95,5.55)]]
bare=lambda xy:union([DIN(PV)(xy)-.10,band([(2.0,.1),(2.9,.55),(3.55,.95)],[.75,.62,.60],xy),band([(-2.2,.1),(-2.6,.3)],[.8,.7],xy),DIN(SD)(xy)-.02,oval(.1,2.9,1.5,.55,xy),DIN(sg.box(HX-.58,2.4,HX+.58,4.4))(xy)],9.)+.05*(fb(xy,2.6,2,4)-.5)
edge=DIN(P0); RD=contour(bare,(-7,7,-4,4.5),.03,0.,.2).intersection(P0.buffer(.02)); drop=lambda Q:1-sm(.10,.20,-edge(Q)); STB=sg.box(-1.32,-4.5,1.52,-3.10)      # 앞 계단이 내려가는 자리
cliff(P0.difference(STB).buffer(-.03),-.012,SEA-.5,31,'rock0',lean=.34,amp=.20,row=.55)
for k,q in enumerate(polys(P0.difference(RD).difference(STB))): turf(q,0.,.052,7+k,f'turf{k}',drop=drop,area=.10,over=.10,dripk=.30)
flat(RD.buffer(.08).intersection(P0.buffer(-.02)).difference(STB),lambda xy:.008*(fb(xy,1.2,2,5)-.5),'road',area=.12)
# 층진 바위와 풀밭: 오른쪽은 귀로 올라가는 길, 왼쪽은 기둥 바위
TT=[(dense([(2.25,2.75),(2.9,2.25),(3.7,2.2),(4.15,2.55),(4.3,3.2),(3.9,3.9),(2.9,4.0),(2.3,3.4),(2.25,2.75)],90),1.02),(dense([(3.35,3.75),(4.0,3.35),(4.75,3.5),(4.95,4.3),(4.75,5.2),(4.0,5.4),(3.3,4.8),(3.35,3.75)],90),1.82),(dense([(5.05,1.25),(5.7,.85),(6.5,1.05),(6.9,1.8),(6.6,2.35),(5.9,2.25),(5.25,1.85),(5.05,1.25)],80),.92),
 (dense([(6.1,2.35),(6.95,2.2),(7.45,3.0),(7.35,4.4),(6.6,4.75),(6.15,4.1),(6.05,3.2),(6.1,2.35)],80),1.75),(dense([(-3.55,3.05),(-2.85,2.72),(-2.25,3.0),(-2.2,3.7),(-2.7,4.3),(-3.5,4.2),(-3.8,3.6),(-3.55,3.05)],80),1.18)]
CORE=[(sg.Polygon(dense([(4.85,1.9),(5.4,2.25),(6.2,2.35),(6.5,3.4),(6.2,4.9),(5.7,5.9),(5.3,6.6),(4.4,7.4),(3.6,7.4),(3.2,6.6),(4.2,5.8),(4.75,4.9),(4.8,3.9),(4.85,3.0),(4.85,1.9)],140)[:-1]).buffer(0),1.00),(sg.Polygon(dense([(4.55,4.72),(5.95,4.72),(6.2,5.4),(5.7,6.6),(4.8,7.6),(3.4,8.2),(2.9,7.2),(3.6,6.3),(4.35,5.6),(4.55,4.72)],120)[:-1]).buffer(0),1.80),(sg.Polygon(dense([(3.05,6.85),(4.6,6.85),(4.9,7.6),(4.2,8.8),(2.6,8.9),(2.4,7.8),(3.05,6.85)],90)[:-1]).buffer(0),2.55)]
for n,(q,z) in enumerate(CORE): cliff(q.buffer(-.02),z,-.35,150+n*7,f'core{n}',lean=.16,amp=.12,row=.55,top=False); flat(q.buffer(.02),lambda xy,z=z:z+.006+.012*(fb(xy,1.2,2,5)-.5),f'coret{n}',area=.12)
Ts=[]
for n,(q,z) in enumerate(TT): q=wob(sg.Polygon(q[:-1]).buffer(0),.05,1.2,40+n); Ts.append((q,z)); cliff(q.buffer(-.03),z-.012,-.35,90+n*7,f'tr{n}',lean=.22,amp=.15,row=.50); turf(q,z,.055,120+n,f'trt{n}',drop=lambda Q:np.ones(len(Q)),area=.12,over=.10,dripk=.26)
COLS=[]
for n,(P,z,s) in enumerate((([(-4.75,3.95),(-4.0,3.75),(-3.3,4.0),(-3.1,4.8),(-3.5,5.6),(-4.5,5.6),(-4.95,4.8)],2.75,5),([(-5.5,3.6),(-4.95,3.4),(-4.45,3.65),(-4.4,4.3),(-5.0,4.6),(-5.6,4.3)],1.55,8),([(5.7,6.3),(6.4,6.1),(6.9,6.7),(6.6,7.6),(5.8,7.5)],2.3,9),([(-6.6,4.4),(-6.0,4.2),(-5.5,4.6),(-5.6,5.5),(-6.4,5.6)],1.0,12))):
    q=sg.Polygon(P).buffer(-.12).buffer(.12); COLS.append(q); cliff(q,z,-.35,170+n*7,f'col{n}',lean=.26,amp=.10,row=.8,top=True,r=.16,sharp=26)
# 머리, 주둥이와 코, 눈(눈꺼풀은 따로 움직임)
HD=HR.build(14000)
def addm(P,T,name,kind,c,sharp): g=Geo(); g.add(np.c_[P[:,0]+HX,HY-P[:,2],P[:,1]],[tuple(int(i) for i in t) for t in T],np.broadcast_to(c,(len(P),3)) if np.ndim(c)==1 else c); return g.to_object(name,col,None,kind=kind,sharp=math.radians(sharp))
addm(*HD['head'],'head','rock',PAL['rock'],7.5); addm(*HD['muz'],'muz','cap',lin('#d4bcb0'),9); addm(*HD['nose'],'nose','cap',lin('#a98a89'),40); (ex,eh,ez),er=HR.EYE
for s in (-1,1):
    for nm,a0,a1,kd in (('low',-150,-36,'cap'),('up',-15,170,'X_Lid'+('L' if s<0 else 'R'))):
        P,T=HR.lid(a0,a1,er-.075,er) if nm=='up' else HR.lid(34,150,er-.075,er); P=P if nm=='up' else P*[1,-1,1]; Pn=P+np.array([s*ex,eh,ez]); nrm_=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); T=T if (nrm_*P[T].mean(1)).sum()>0 else T[:,::-1]; b=np.array([lin('#cdb5ab') if z>eh-.02+.05*math.sin(x*5) else lin('#bda19c') for x,z in Pn[:,:2]]); addm(Pn,T,f'{nm}{s}',kd,b,60)
gd=Geo(); gd.add([(HX-.9,HY-1.38,-.05),(HX+.9,HY-1.38,-.05),(HX+.9,HY-1.38,1.3),(HX-.9,HY-1.38,1.3)],[(0,1,2,3)],np.broadcast_to(lin('#2f2226'),(4,3))); gd.to_object('doorback',col,None,kind='cap'); dw=Geo(); dw.add([(HX-.56,HY-2.75,.07),(HX+.56,HY-2.75,.07),(HX+.56,HY-1.36,.07),(HX-.56,HY-1.36,.07)],[(0,1,2,3)],np.broadcast_to(lin('#c79a72'),(4,3))); dw.to_object('doorfl',col,None,kind='cap')
# 돌바닥, 둥근 무대, 앞 계단과 옆 계단
ST=[p for p in bricks(PV.difference(SD.buffer(.10)).difference(STB).buffer(-.04),.72,.40,5,gap=.045,rnd=.055,wob=.03,split=.16) if p.area>.05]; stones_mesh(ST,lambda xy:0*xy[:,0],.030,'stones',seed=3); RG=ringstones(STG[0],STG[1],STG[2]-.24,STG[2],26,3,ky=STG[3]/STG[2],gap=.024,rnd=.03); stones_mesh(RG,lambda xy:0*xy[:,0],.078,'ring',r=.028,ds=.10,seed=5); flat(el(STG[0],STG[1],STG[2]-.20,STG[3]-.17),lambda xy:.058+.004*(fb(xy,1.4,2,5)-.5),'stage',area=.08)
CS=['#dcc0ab','#d3b5a1','#e2c9b5','#cdae9c']; stairs([(.10,-4.45),(.10,-3.8),(.10,-3.08)],(1.34,1.36),5,-1.15,.015,21,split=4,cols=CS); stairs(S1,(.58,.55),6,0.,1.02,17,cols=CS); stairs(S2,(.50,.48),5,1.02,1.83,18,cols=CS); stairs(S3,(.46,.46),5,1.83,2.58,19,cols=CS)
cliff(sg.box(-1.36,-3.7,1.56,-2.98),-.24,SEA-.4,201,'stb1',lean=.05,amp=.05); cliff(sg.box(-1.36,-4.5,1.56,-3.6),-.95,SEA-.4,203,'stb2',lean=.05,amp=.05)
SX=Stones(ST+RG,['#e6d3c3','#dec9b9','#d6bfb1','#e9d9c9','#d3bcb0'],4,'#c9a98a',lite='#f7ecdf')
def fields(xy): return dict(b=bare(xy),g=-edge(xy),n=fb(xy,.7,3,21),n2=fb(xy,2.3,3,8),s=DIN(SD)(xy))
def paint(F,xy):
    n,n2=F['n'],F['n2']; n3=fb(xy,9.,2,5); g=mixc(PAL['grass'],PAL['grass_d'],np.clip((n-.40)*2.4+(n2-.5)*1.2,0,1)*.85); g=mixc(g,PAL['rim'],np.clip((n2-.60)*4,0,1)*.30); g=g*(1+.07*(n3-.5))[:,None]
    e=np.minimum(F['b'],F['g']+.09); g=mixc(g,PAL['rim'],(1-W01(.02,.16,e))*.60); g=mixc(g,PAL['grass_d']*.86,(1-W01(-.02,.03,e))*.70)
    p=mixc(PAL['path'],PAL['dirt'],np.clip((n-.42)*2.2+(n2-.5)*1.1,0,1)*.7); p=p*(1+.05*(n3-.5))[:,None]; p=mixc(p,PAL['dirt']*.80,(1-W01(.0,.13,-F['b']))*.65); q=mixc(lin('#e2cfc0'),lin('#d6c0b2'),np.clip((n2-.4)*3,0,1)); q=q*(1-.10*np.exp(-(np.abs(fb(xy,1.5,2,41)-.5)/.012)**2))[:,None]; p=mixc(p,q,W01(.0,-.02,F['s']))
    up=(xy[:,1]>1.6)&(xy[:,0]>2.1)&(xy[:,1]>2.05); core=np.zeros(len(xy),bool)
    for c,_ in CORE: core|=shapely.contains_xy(c.buffer(.04),xy[:,0],xy[:,1])
    for c,_ in Ts: core&=~shapely.contains_xy(c.buffer(.12),xy[:,0],xy[:,1])
    return mixc(p,g,np.where(core,0.,np.where((xy[:,1]>3.35)&(np.abs(xy[:,0]-HX)>.7),1.,W01(-.012,.006,F['b']))))
T=[['PineN',-5.05,2.55,1.02,.3],['PineT',-6.35,2.05,1.0,1.],['TreeR',-5.75,2.75,.80,.4],['PineL',-6.85,3.0,.95,2.],['PineN',-5.85,.35,.98,.2],['TreeY',-4.45,3.05,.74,1.2],['PineN',-1.95,2.92,.86,.5],['TreeY',1.85,2.62,.80,.3],['TreeR',-3.05,3.45,.62,.8],['PineN',4.15,4.35,.86,.2],['TreeR',6.65,3.3,.70,1.],['PineN',5.55,.35,1.0,.6],['PineT',7.0,1.95,.95,1.3],['PineN',7.25,.55,1.0,.4],['PineL',6.95,5.9,.95,.5],['PineN',-6.6,6.6,1.1,.3],['PineT',-5.2,7.2,1.1,1.2],['TreeG',5.7,8.0,1.0,.4],['PineN',6.9,7.3,1.05,.6]]
BU=[['BushG',-6.0,-.45,.85,.3],['BushP',-5.35,2.05,.8,1.],['BushO',-5.05,-.75,1.05,.4],['BushG',-4.35,-1.25,.8,.2],['BushG',-1.15,3.0,.72,.7],['BushO',2.25,2.12,.95,1.],['BushG',2.75,3.05,.78,.3],['BushP',4.55,4.05,.66,1.4],['BushP',5.0,-1.75,.9,.5],['BushG',5.05,-.55,.85,1.2],['BushP',6.65,.35,.85,.2],['BushO',5.05,7.25,.8,.4],['BushG',-3.2,-2.35,.75,.9],['BushP',3.4,-2.45,.8,.4]]
RK=[['Boul3',-1.62,2.55,.95,.3],['Boul2',-1.18,2.28,.95,1.1],['Boul2',-2.35,2.68,.75,2.],['Boul1',1.62,2.95,.95,.4],['Boul2',2.92,1.72,1.1,.7],['Boul2',2.42,1.72,.7,1.9],['Peb1',2.05,1.82,1.6,.3],['Boul1',4.35,.72,1.05,.5],['Boul2',4.85,.42,.90,1.3],['Boul2',5.05,2.95,.75,.2],['Boul1',6.35,-.05,.95,.8],['Boul3',-5.65,1.35,1.15,.4],['Boul2',-5.0,1.0,.7,1.2],['Boul1',-3.05,-2.0,1.05,.5],['Boul2',-3.65,-2.05,.8,1.4],['Boul2',-2.42,-2.12,.72,.3],['Boul1',2.65,-2.05,1.15,.2],['Boul2',2.02,-2.3,.7,1.],['Peb1',3.05,.95,1.,.4],['Peb2',4.2,2.6,1.2,.5],['Boul2',6.1,3.0,.62,.4],['Boul1',5.85,5.35,1.2,.3],['Boul2',6.35,4.85,.9,1.1],['Peb1',5.35,3.05,1.,.2]]
Tz=[(q.buffer(-.12),z+.05) for q,z in Ts]; hat=lambda x,y:max([z for q,z in Tz if q.contains(sg.Point(x,y))]+[0.])
R=Random(5); keep=[(x,y,.36*s) for _,x,y,s,_ in BU]+[(x,y,.22) for _,x,y,_,_ in T]+[(x,y,.33*s) for n,x,y,s,_ in RK if n[0]=='B']; SM=[]; hb=DIN(sg.Polygon([(HX+3.9*math.cos(a),HY+3.0*math.sin(a)) for a in np.linspace(0,2*math.pi,60)[:-1]])); solidp=shapely.union_all([c for c,_ in CORE]+COLS).buffer(.25)
for _ in range(9000):
    x,y=R.uniform(-7.2,7.6),R.uniform(-3.2,6.5); P=np.array([[x,y]]); on=hat(x,y)
    if on==0 and (bare(P)[0]<.10 or edge(P)[0]>-.2 or hb(P)[0]<.0 or solidp.contains(sg.Point(x,y)) or any(q.buffer(.28).contains(sg.Point(x,y)) for q,_ in Ts) or STB.buffer(.3).contains(sg.Point(x,y))): continue
    if any(math.hypot(x-a,y-c)<r for a,c,r in keep) or any(math.hypot(x-q[1],y-q[2])<.27 for q in SM) or len(SM)>210: continue
    SM.append([R.choice(['Tuft1','Tuft2','Tuft3','Tuft1','Tuft3','Tuft2','Tuft2','Tuft1','FlowW','FlowP','FlowY']),round(x,2),round(y,2),round(R.uniform(1.0,1.5),2),round(R.uniform(-.6,.6),2)])
obst=[(x,y,.20*s+.05) for _,x,y,s,_ in T if y<3.2]+[(x,y,.24*s) for _,x,y,s,_ in BU if y<3.]+[(x,y,.28*s) for n,x,y,s,_ in RK if n[0]=='B']; spots=[(x,y,.10*s,.42) for _,x,y,s,_ in T]+[(x,y,.22*s,.40) for _,x,y,s,_ in BU]+[(x,y,.22*s,.35) for n,x,y,s,_ in RK if n[0]=='B']
low=shapely.union_all([q for q,_ in Ts]+[c for c,_ in CORE]+COLS).buffer(.34)
walk=lambda xy:(edge(xy)<-.50)&(xy[:,1]<2.75)&(xy[:,0]>-6.4)&(xy[:,0]<6.9)&~shapely.contains_xy(low,xy[:,0],xy[:,1])&~shapely.contains_xy(STB.buffer(.18),xy[:,0],xy[:,1])
finish('face',BX,IN,paint,fields,walk,SEA,lambda xy:edge(xy)<0,dict(TREES=[],BUSH=[],ROCK=[],TUFT=SM,PALMS=[],SET=T+BU+[[*q,None,[1.20,1.11,1.05]] if q[0][:4]=='Boul' else q for q in RK],LOW=[]),obst,spots,stones=SX,open_=1,shorek=1.6,water=['#d9b9b4','#b89aa8','#9a86a0'],strata=dict(base='#c3a9a5',c=['#c6ada8','#e0cec5','#b59b9a','#cfb7af'],h=[.44,.42,.50,.38]),hmax=12,m=(.045,(.03,.17)),more={'eyes':[[round(HX+s*ex,3),round(HY-ez,3),eh,er] for s in (-1,1)],'door':[HX,round(HY-2.62,2)]})
