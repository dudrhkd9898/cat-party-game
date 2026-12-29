# 꼭대기 제단(받은 그림 26): 두 귀 바위 사이의 풀 덮인 꼭대기, 제단을 두른 돌길 두 줄, 멀리 바다. 제단·돌판·왕좌는 fine_story(gear12.py), 자리는 co/js/altar.js. python3 make_altar.py → co/data/altar.json, fine_altar.json, co/img/fine_altar(4).webp
from place import *
import headrock as HR
setpal(grass='#b9b878',grass_d='#a0a263',rim='#cdc78a',rim_low='#8f9152',path='#d8bfae',dirt='#c9ab98',dirt_l='#e6d2c2',rock='#a58889',sand='#d3b8a4'); SEA=-9.5; BX=(-14,14,-7,12); IN=(-5.9,5.9,-3.9,5.6); ALT=(0.,2.3)
DIN=lambda p:(lambda xy:np.where(shapely.contains_xy(p,xy[:,0],xy[:,1]),-1.,1.)*shapely.distance(p.exterior,shapely.points(xy)))
wob=lambda p,a,f,s:sg.Polygon((lambda c:c+(lambda n:n*((fb(c,f,2,s)-.5)*2*a)[:,None])((lambda e:np.c_[e[:,1],-e[:,0]]/np.maximum(np.linalg.norm(e,axis=1,keepdims=True),1e-9))(np.roll(c,-1,0)-np.roll(c,1,0))))(np.array(p.segmentize(.10).exterior.coords)[:-1])).buffer(0)
sup=lambda x,y,rx,ry,n,m=200:sg.Polygon([(x+rx*math.copysign(abs(math.cos(a))**(2/n),math.cos(a)),y+ry*math.copysign(abs(math.sin(a))**(2/n),math.sin(a))) for a in np.linspace(0,2*math.pi,m+1)[:-1]])
P0=wob(sup(0,1.15,6.15,4.75,2.7),.20,.55,3); L1=wob(sup(-7.7,1.0,1.75,1.5,2.2,90),.12,.9,5); L2=wob(sup(7.9,.6,1.8,1.45,2.2,90),.12,.9,8); edge=DIN(P0); full=lambda Q:np.ones(len(Q))
RI,RO=1.92,3.42; ring=lambda xy:np.hypot(xy[:,0]-ALT[0],xy[:,1]-ALT[1])
bare=lambda xy:np.minimum(ring(xy)-RO-.02,99)+.09*(fb(xy,2.4,2,4)-.5); RD=contour(bare,(-4,4,-1.6,6.2),.03,0.,.2)
cliff(P0.buffer(-.03),-.012,-7.5,31,'rock0',lean=1.15,amp=.30,row=.85,ds=.22,sharp=17)
for k,q in enumerate(polys(P0.difference(RD))): turf(q,0.,.060,7+k,f'turf{k}',drop=lambda Q:1-sm(.10,.20,-edge(Q)),area=.10,over=.12,dripk=.32)
flat(RD.buffer(.08),lambda xy:.008*(fb(xy,1.2,2,5)-.5),'floor',area=.10)
for q,z,s in ((L1,-1.05,51),(L2,-1.25,57)): cliff(q.buffer(-.04),z-.012,-8,s,f'led{s}',lean=.75,amp=.22,row=.9,ds=.30); turf(q,z,.06,s+1,f'ledt{s}',drop=full,area=.25,ds=.18,over=.13,dripk=.34)
R1=ringstones(*ALT,1.98,2.62,21,3,gap=.045,rnd=.060,jit=.16); R2=ringstones(*ALT,2.70,3.38,25,8,gap=.045,rnd=.065,jit=.16); q=np.random.default_rng(5); R3=[sg.Polygon([(x+r*math.cos(a)*1.3,y+r*math.sin(a)) for a in np.linspace(0,2*math.pi,7)[:-1]+.3]).buffer(.02) for x,y,r in ((-1.62,1.62,.10),(-1.45,2.02,.075),(1.62,1.72,.095),(1.30,1.10,.08),(-1.72,2.75,.09))]; ST=[p for p in R1+R2]+R3; stones_mesh(ST,lambda xy:0*xy[:,0],.052,'stones',r=.036,ds=.09,seed=3)
# 두 귀 바위: 깎인 원뿔 바위에 크림색 모자, 모자 위에 귀 둘
def capf(s):
    ea=[((-.62,.42,-.02),(-.83,1.52,.0)),((.62,.42,-.02),(.80,1.42,.0))] if s<0 else [((-.62,.42,-.02),(-.78,1.44,.0)),((.62,.42,-.02),(.84,1.50,.0))]
    def cone(x,h,z,a,b,r0,r1): a,b=np.array(a),np.array(b); d=b-a; t=np.clip(((x-a[0])*d[0]+(h-a[1])*d[1]+(z-a[2])*d[2])/(d@d),0,1); return (np.sqrt((x-a[0]-d[0]*t)**2+(h-a[1]-d[1]*t)**2+((z-a[2]-d[2]*t)*1.25)**2)-(r0+(r1-r0)*t**.9))*.9
    def f(x,h,z):
        g=HR.ell(x,h,z,(0,-.10,0),(1.30,1.02,1.22))
        for a,b in ea: g=HR.smin(g,HR.smax(cone(x,h,z,a,b,.52,.135),-HR.ell(x,h,z,((a[0]+b[0])/2-.02*np.sign(a[0]),(a[1]+b[1])/2-.05,.50),(.23,.47,.24)),.10),.16)
        th=np.arctan2(x,z); lo=-.40-.11*np.sin(th*4+s)-.07*np.sin(th*7+1.3*s); return HR.smax(g,lo-h,.14)
    return f
for s,(x0,y0,zt) in ((-1,(-6.05,4.75,1.35)),(1,(6.10,4.95,1.15))):
    cliff(wob(sg.Point(x0,y0).buffer(1.10,quad_segs=8),.08,1.1,60+s),zt,-8.,70+s*3,f'peak{s}',lean=1.55,amp=.22,row=.95,ds=.26,sharp=17,top=True,r=.2); f=capf(s); ax,X,V=HR.grid(f,(-1.75,-.8,-1.6),(1.75,2.0,1.6),.05); V=HR.chisel(V,ax,X,lambda x,h,z:float(f(np.array([x]),np.array([h]),np.array([z]))[0]),90,6+s,(.45,.75),(.025,.055),lim=lambda p:.42 if p[1]>.55 else 9); P,T=HR.mesh(V,ax,.05,2600); T=HR.orient(P,T,f); ca,sa=math.cos(s*.22),math.sin(s*.22); Q=np.c_[x0+P[:,0]*ca+P[:,2]*sa,y0-(-P[:,0]*sa+P[:,2]*ca),zt+.28+P[:,1]]; g=Geo(); inn=np.zeros(len(P))
    g.add(Q,[tuple(int(i) for i in t) for t in T],mixc(lin('#fbf0e6'),lin('#e3cfc4'),np.clip(-P[:,1]*1.6,0,1)*.5)); g.to_object(f'cap{s}',col,None,kind='cap',sharp=math.radians(9))
def fields(xy): return dict(b=bare(xy),g=-np.minimum(edge(xy),np.minimum(DIN(L1)(xy),DIN(L2)(xy))),n=fb(xy,.7,3,21),n2=fb(xy,2.3,3,8),r=ring(xy))
def paint(F,xy):
    n,n2=F['n'],F['n2']; n3=fb(xy,9.,2,5); g=mixc(PAL['grass'],PAL['grass_d'],np.clip((n-.40)*2.4+(n2-.5)*1.2,0,1)*.85); g=mixc(g,PAL['rim'],np.clip((n2-.60)*4,0,1)*.30); g=g*(1+.07*(n3-.5))[:,None]; e=np.minimum(F['b'],F['g']+.09); g=mixc(g,PAL['rim'],(1-W01(.02,.16,e))*.55); g=mixc(g,PAL['grass_d']*.86,(1-W01(-.02,.03,e))*.70)
    p=mixc(PAL['path'],PAL['dirt'],np.clip((n-.42)*2.2+(n2-.5)*1.1,0,1)*.6); p=p*(1+.05*(n3-.5))[:,None]; p=mixc(p,PAL['dirt']*.82,(1-W01(.0,.12,-F['b']))*.6); p=p*(1-.10*np.exp(-(np.abs(fb(xy,1.6,2,41)-.5)/.010)**2)*(F['r']<RI))[:,None]; return mixc(p,g,W01(-.012,.006,F['b']))
SX=Stones(ST,['#d6c4b8','#cbb8ae','#decdc1','#c4afa6','#d1bdb3'],4,'#b99c8a',lite='#f3e6da')
RK=[['Boul1',-4.25,3.35,1.15,.3],['Boul2',-4.62,2.92,.72,1.1],['Boul2',-3.95,2.98,.62,2.],['Boul1',4.35,3.45,1.10,.4],['Boul2',4.62,2.98,.70,1.3],['Boul1',-4.55,-1.75,.80,.6],['Peb1',-4.05,-1.92,1.7,.3],['Boul1',4.72,-1.62,.82,.9],['Peb1',4.25,-1.85,1.5,.2],['Boul1',-2.35,5.35,.70,1.7],['Peb1',-1.95,5.42,1.6,.2],['Boul2',2.95,5.30,.72,.5]]; RK=[[*r,None,[1.06,.96,.94]] for r in RK]
R=Random(8); keep=[(q[1],q[2],.36*q[3]) for q in RK]; SM=[]
for _ in range(6000):
    x,y=R.uniform(-9.3,9.6),R.uniform(-3.5,5.8); P=np.array([[x,y]]); on=0. if edge(P)[0]<-.24 else (-1.05+.06 if DIN(L1)(P)[0]<-.2 else -1.25+.06 if DIN(L2)(P)[0]<-.2 else None)
    if on is None or min(math.hypot(x+6.05,y-4.75),math.hypot(x-6.1,y-4.95))<2.6 or bare(P)[0]<.10 or any(math.hypot(x-a,y-c)<r for a,c,r in keep) or any(math.hypot(x-q_[1],y-q_[2])<.42 for q_ in SM) or len(SM)>120: continue
    SM.append([R.choice(['Tuft1','Tuft2','Tuft3','Tuft2']),round(x,2),round(y,2),round(R.uniform(1.0,1.9),2),round(R.uniform(-.6,.6),2),None if on==0 else on,[1.05,.98,.82]])
obst=[(q[1],q[2],.28*q[3]) for q in RK if q[0][0]=='B']+[(*ALT,1.06),(1.62,4.62,.62)]; spots=[(q[1],q[2],.22*q[3],.35) for q in RK]+[(*ALT,.98,.40),(1.62,4.62,.55,.40)]
finish('altar',BX,IN,paint,fields,lambda xy:(edge(xy)<-.48)&(xy[:,1]<4.9),SEA,lambda xy:edge(xy)<0,dict(TREES=[],BUSH=[],ROCK=[],TUFT=SM,PALMS=[],SET=RK,LOW=[]),obst,spots,stones=SX,open_=1,shorek=1.6,water=['#7f9fb3','#6b8ca5','#5d7f9b'],strata=dict(base='#a58889',c=['#a1868a','#c3aaa6','#8f7479','#b09795'],h=[.62,.36,.58,.40]),hmax=8,m=(.05,(.03,.08)))
