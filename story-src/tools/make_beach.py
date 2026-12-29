# 1챕터 해변(맨 처음 받은 그림 a_beach): 그림의 테두리를 beach/trace.py 로 옮겨 와 빚음. python3 make_beach.py → co/data/beach.json, fine_shoreland.json, co/img/fine_shoreland(4).webp
import sys; sys.path.insert(0,'/home/claude/ch1/tools/beach'); from trace import W as PX, w_
from place import *
setpal(grass='#becf6c',grass_d='#a6bb5a',rim='#d2dc84',rim_low='#8a9b48',sand='#efe1bc',sand_d='#e8d5ac',sand_l='#f3ebd0',wet='#e0bd90',under='#cdb893',dirt='#d9b486',dirt_l='#e6c9a0',cream='#fbf1df',cream_d='#efdfc6',rock='#b89ca0',path='#efe1bc'); SEA=-.14; BX=(-13,13,-9,9.8); IN=(-6.7,7.9,-4.1,4.5)
sm0=lambda P,n=240:sg.Polygon(dense(np.r_[np.asarray(P,float),np.asarray(P,float)[:1]],n)[:-1]).buffer(0)
DIN=lambda p:(lambda xy:np.where(shapely.contains_xy(p,xy[:,0],xy[:,1]),-1.,1.)*shapely.distance(p.boundary,shapely.points(xy)))
wob=lambda p,a,f,s:sg.Polygon((lambda c:c+(lambda n:n*((fb(c,f,2,s)-.5)*2*a)[:,None])((lambda e:np.c_[e[:,1],-e[:,0]]/np.maximum(np.linalg.norm(e,axis=1,keepdims=True),1e-9))(np.roll(c,-1,0)-np.roll(c,1,0))))(np.array(p.segmentize(.10).exterior.coords)[:-1])).buffer(0)
rnd_=lambda p,r:p.buffer(-r).buffer(2*r).buffer(-r)
# ── 물가 ── 양의 값 = 모래 쪽
SH=dense(np.r_[[(-13.6,-1.4),(-9,-1.5),(-7.4,-1.9),(-6.6,-2.35)],PX['shore'],[(7.45,.15),(8.2,.55),(9.4,.7),(13.6,.7)]],700); SHP=sg.Polygon(np.r_[SH,[(13.6,12),(-13.6,12)]]).buffer(0); shore=lambda xy:-DIN(SHP)(xy)
POOL=wob(sm0(PX['pool']),.05,1.2,4); pool=DIN(POOL)      # 음수 = 물
PC=PX['pathc']
def pathd(xy): return band(PC,[.95,.80,.62,.60,.60,.60,.62,.70],xy)
RH=lambda xy:.90+.26*sm(4.2,9.4,xy[:,1])      # 오른쪽 숲 언덕의 높이
def climb(xy): return (RH(xy)-.03)*sm(1.95,5.9,xy[:,1])
def height(xy):
    d=shore(xy); z=np.where(d>0,-.14+.14*sm(0,1.0,d),-.14-.50*(1-np.exp(np.minimum(d,0)/1.0))); z=z+(fb(xy,.8,2,3)-.5)*.045*sm(.8,1.8,d); u=climb(xy); k=np.where(xy[:,1]>1.6,sm(1.35,.95,np.maximum(pathd(xy),0)+.0*xy[:,0]),0.); k=np.where((xy[:,1]>1.6)&(xy[:,0]>2.2)&(xy[:,0]<6.2),1.,k); z=np.where(u*k>1e-4,np.maximum(z,u*k),z)
    p=pool(xy); return z-.30*(1-sm(-.42,.06,p))
# ── 언덕들 ──
ext=lambda L,*P:sm0(np.r_[L,np.array(P,float)])
fl=lambda k:PX[k]
def left(k,yb): q=PX[k]; m=q[(q[:,0]>-8.9)]; return m
def bank(k,x0=-13.6): q=PX[k][1:-1]; return sg.Polygon(np.r_[[(x0,q[0,1])],q,[(x0,q[-1,1]+.2)]]).buffer(0)
L1=rnd_(bank('L1').union(sg.box(-13.6,-2.5,-7.2,.6)),.22); L2=rnd_(bank('L2').union(sg.box(-13.6,.3,-7.4,2.4)),.22); L3=rnd_(bank('L3').union(sg.box(-13.6,2.2,-7.0,9.8)).union(sg.Polygon([(-7.2,3.6),(-5.7,3.2),(-5.9,4.6),(-6.6,9.8),(-7.2,9.8)])),.25)
BK1=rnd_(sg.Polygon(np.r_[PX['BK1'][:8],[(-1.45,6.4),(-1.6,9.8),(-4.2,9.8),(-4.2,5.2)]]).buffer(0),.22); BK2=rnd_(sg.Polygon(np.r_[PX['BK2'][:8],[(2.0,6.0),(2.0,9.8),(-1.6,9.8),(-1.55,5.2)]]).buffer(0),.22)
el=lambda x,y,a,b,s,k=.05:wob(sg.Polygon([(x+a*math.cos(t),y+b*math.sin(t)) for t in np.linspace(0,2*math.pi,80,endpoint=False)]),k,.6,s)
PA=el(-5.0,5.55,1.72,1.62,3); PB=el(-.85,6.95,1.55,1.35,5); PCk=el(-9.6,7.6,1.9,1.6,7)
R1=rnd_(sm0(PX['R1'],300),.12); R2=rnd_(sg.Polygon(np.r_[PX['R2']]).buffer(0),.20)
IS=wob(sm0([(8.25,-4.65),(8.6,-5.35),(9.4,-5.55),(10.1,-5.15),(10.25,-4.45),(9.8,-3.95),(9.0,-3.9),(8.45,-4.1)]),.06,1.2,8)
DIRTP=wob(sm0(PX['dirt']),.05,1.3,6); PAD1=rnd_(sm0(PX['pad1']).union(sg.Polygon([(-6.2,1.2),(-5.4,2.6),(-4.4,3.9),(-1.5,4.3),(-.2,4.2),(-.45,3.2),(-3,2.2)])),.12); PAD2=rnd_(sm0(PX['pad2']),.1); PAD3=rnd_(sm0(PX['pad3']).union(sg.Polygon([(4.6,1.9),(5.6,1.5),(7.2,.2),(6.6,-.35),(5.0,.4)])),.12); PAD4=rnd_(sm0([(-6.5,.9),(-5.75,.55),(-5.35,.15),(-5.5,-.35),(-5.95,-.55),(-6.6,-.3)]),.08)
drop1=lambda Q:np.ones(len(Q)); TOPS=[(L1,1.0,'L1',3),(L2,1.6,'L2',5),(L3,2.7,'L3',8),(BK1,2.2,'BK1',11),(BK2,2.0,'BK2',14)]
flat(sg.box(-7.4,-6.2,8.2,4.4).difference(SHP.buffer(2.1).symmetric_difference(sg.box(-14,-9,14,12))).difference(L1.buffer(-.4)).difference(R2.buffer(-.3)).difference(BK1.buffer(-.4)).union(sg.box(2.9,1.5,5.7,9.8).difference(R1.buffer(-.25)).difference(R2.buffer(-.25))).difference(sg.box(2.0,3.4,2.9,9.9)),height,'sand',area=.030,ds=.14)
for q,z,n,s in TOPS:
    cliff(q.buffer(-.04),z-.015,-.62 if n in ('L1',) else -.35,40+s,'rock'+n,lean=.30 if n[0]=='L' else .24,amp=.13,row=.55,ds=.19); turf(q,z,.07,60+s,'turf'+n,drop=drop1,area=.16,ds=.14,over=.13,dripk=.24,r=.055,na=4)
for q,z,n,s,ln in ((PA,4.25,'PA',21,.62),(PB,4.0,'PB',24,.55),(PCk,4.6,'PC',27,.6)):
    cliff(q.buffer(-.05),z-.02,-.35 if n=='PA' else 1.4,70+s,'rock'+n,lean=ln,amp=.17,row=.70,ds=.24); turf(q,z,.30,80+s,'turf'+n,drop=drop1,area=.20,ds=.15,over=.13,dripk=.62,r=.16,na=5)
cliff(R1.buffer(-.03),lambda xy:RH(xy)-.012,-.35,91,'rockR1',lean=.16,amp=.10,row=.5); turf(R1,0.,.06,92,'turfR1',drop=lambda Q:1-.75*sm(4.2,6.4,Q[:,1]),hill=RH,area=.10,over=.11,dripk=.17,r=.048)
cliff(R2.buffer(-.03),lambda xy:RH(xy)-.012,-.62,95,'rockR2',lean=.22,amp=.12,row=.5); turf(R2,0.,.06,96,'turfR2',drop=lambda Q:1-.75*sm(4.2,6.4,Q[:,1]),hill=RH,area=.14,over=.12,dripk=.19,r=.050)
cliff(IS.buffer(-.03),.335,SEA-.5,98,'rockIS',lean=.20,amp=.09,row=.35,ds=.15); turf(IS,.335,.055,99,'turfIS',drop=drop1,area=.06,over=.07,dripk=.12,r=.045)
gz=lambda xy:height(xy)
for k,(p,s) in enumerate(((PAD1.difference(DIRTP.buffer(.01)),5),(PAD2,7),(PAD3,9),(PAD4,11))):
    for j,q in enumerate(polys(p.difference(POOL.buffer(.10)))): turf(q,0.,.052,100+s+j,f'pad{k}{j}',hill=gz,area=.05,r=.045)
flat(DIRTP.buffer(.06),lambda xy:height(xy)+.012+.010*(fb(xy,1.4,2,5)-.5),'dirt',area=.05)
GRS=shapely.union_all([q.buffer(.165) for q in (L1,L2,L3,BK1,BK2,R1,R2)]+[IS.buffer(.15),PAD1.difference(DIRTP),PAD2,PAD3,PAD4]); LIDS=shapely.union_all([L1,L2,L3,BK1,BK2,R1,R2,IS]); ld=DIN(LIDS); CRM=shapely.union_all([PA,PB,PCk]); gd=DIN(GRS); cd=DIN(CRM); dd=DIN(DIRTP); tops=DIN(shapely.union_all([L1,L2,L3,BK1,BK2,R1,R2,IS]))
def fields(xy): return dict(l=ld(xy),d=shore(xy),g=gd(xy),c=cd(xy),r=dd(xy),t=tops(xy),q=pool(xy),n=fb(xy,.7,3,21),n2=fb(xy,2.3,3,8),n4=fb(xy*np.array([.5,1.5]),1.,3,12),u=climb(xy))
def paint(F,xy):
    n,n2=F['n'],F['n2']; n3=fb(xy,9.,2,5); g=mixc(PAL['grass'],PAL['grass_d'],np.clip((n-.40)*2.4+(n2-.5)*1.2,0,1)*.85); g=mixc(g,PAL['rim'],np.clip((n2-.60)*4,0,1)*.30); g=g*(1+.06*(n3-.5))[:,None]; e=-F['g']; e2=np.where(F['l']<.25,np.abs(F['l']+.05),e); g=mixc(g,PAL['rim'],(1-W01(.02,.17,e2))*.62); g=mixc(g,PAL['grass_d']*.86,(1-W01(-.03,.02,e))*.70)
    s=mixc(PAL['sand'],PAL['sand_d'],np.clip((F['n4']-.47)*3.2,0,1)*.62); s=mixc(s,PAL['sand_l'],np.clip((n2-.55)*4,0,1)*.40); s=s*(1+.028*(n3-.5))[:,None]
    d=F['d']+(n-.5)*.42+(n2-.5)*.10; s=mixc(s,PAL['wet'],(1-W01(.42,.56,d))*.86); s=mixc(s,PAL['wet']*.93,(1-W01(.05,.32,F['d']))*.6); s=mixc(s,PAL['under'],1-sm(-.9,.0,F['d'])); s=mixc(s,PAL['wet'],(1-W01(.06,.20,F['q']+(n2-.5)*.10))*.80); s=mixc(s,mixc(PAL['under'],PAL['wet'],np.array(.4)),1-W01(-.35,.02,F['q']))
    s=mixc(s,PAL['dirt']*.90,(1-W01(.0,.10,F['g']))*.22)
    r=mixc(PAL['dirt'],PAL['dirt_l'],np.clip((n-.42)*2.6+(n2-.5)*1.4,0,1)*.8); r=r*(1+.05*(n3-.5))[:,None]; r=mixc(r,PAL['dirt']*.80,(1-W01(.0,.10,-F['r']))*.55)
    c=mixc(PAL['cream'],PAL['cream_d'],np.clip((n2-.5)*2,0,1)*.35*W01(.10,.45,-F['c']))
    o=mixc(s,g,W01(-.004,.010,e)); o=mixc(r,o,W01(-.006,.008,F['r'])); return mixc(o,c,W01(-.26,-.24,-F['c']))
# 모래 위의 납작한 조약돌(그림의 작은 점들)
q0=np.random.default_rng(12); PB_=[]
while len(PB_)<30:
    x,y=q0.uniform(-6.,6.4),q0.uniform(-3.0,2.6); P=np.array([[x,y]]); 
    if shore(P)[0]<.30 or gd(P)[0]<.14 or pool(P)[0]<.25 or dd(P)[0]<.1 or math.hypot(x-2.1,y-.1)<1.35: continue
    r=q0.uniform(.026,.056); a=q0.uniform(0,3.14); PB_.append(sg.Polygon([(x+r*math.cos(t)*math.cos(a)-r*.62*math.sin(t)*math.sin(a),y+(r*math.cos(t)*math.sin(a)+r*.62*math.sin(t)*math.cos(a))) for t in np.linspace(0,6.283,14)[:-1]]))
SX=Stones(PB_,['#dcb98c','#d8b284','#e0c096'],4,'#efe1bc','#f3e3c2',dark=.22)
# ── 심을 것 ── 그림의 점(밑동)과 그 자리의 높이
def A_(u,v,z): return [round(float(t),2) for t in w_(np.array([[u,v]],float),z)[0]]
TN=[['PineN',54,157,2.7,1.02],['PineL',97,132,2.7,1.02],['TreeR',147,146,2.7,.86],['PineN',102,304,1.6,.98],['TreeO',144,285,1.6,.66],['PineN',37,448,1.0,1.08],['TreeO',107,450,1.0,1.0],['PineN',482,92,2.2,.92],['TreeR',717,112,2.0,.82],['PineN',759,104,2.0,.92]]
TINT={'TreeC':('TreeY',[1.10,1.22,1.62]),'TreeO':('TreeY',[1.03,.88,.72]),'TreeS':('TreeR',[1.06,1.26,.86])}      # 크림색, 귤색, 살구색 나무
def tr(n,x,y,s,r): b,t=TINT.get(n,(n,None)); return [b,x,y,s,round(r,2)]+([None,t] if t else [])
T=[tr(n,*A_(u,v,z),s,(u*.37)%6) for n,u,v,z,s in TN]
T+=[tr(*q) for q in (('TreeO',-2.62,4.62,.86,.4),('TreeC',2.38,3.98,.86,.4),('TreeR',3.16,3.66,.88,1.4),('PineN',1.86,4.52,.98,.3),('TreeO',2.42,5.35,.84,2.),('PineL',3.02,5.05,.92,.8),('PineN',2.25,6.35,1.0,1.2),('PineL',3.0,6.6,.98,.2),('TreeR',2.55,7.5,.95,.9),('PineN',1.75,7.4,1.05,2.2),('TreeC',2.95,8.5,.95,.6),('PineL',2.0,8.8,1.05,.3),
  ('TreeS',6.10,2.12,1.0,.5),('PineN',6.78,1.22,1.0,.2),('TreeR',7.62,1.30,.80,1.8),('PineL',7.18,2.22,.98,.9),('PineL',8.45,1.62,1.02,.4),('TreeC',6.72,3.20,.98,1.1),('TreeO',7.95,2.98,.96,2.4),('PineN',6.05,4.05,1.0,.7),('PineN',7.45,4.15,1.05,1.5),('TreeR',6.55,5.10,1.02,.1),('TreeO',5.62,5.35,.86,2.2),('PineN',5.42,6.35,.98,.9),('PineL',7.35,5.45,1.02,.3),('TreeS',8.55,4.25,1.0,1.2),('PineN',8.75,2.55,1.05,2.),('TreeO',6.3,6.3,.95,.8),('TreeR',5.35,7.65,.95,1.9),('PineN',6.2,7.4,1.08,.2),('TreeC',7.2,6.8,1.0,.4),('PineL',8.3,5.9,1.05,1.3),('PineN',9.4,3.5,1.1,.6),('TreeR',9.6,1.5,1.0,.7),('PineL',10.4,2.4,1.08,1.7),('TreeO',10.6,.95,.95,.3),('PineN',11.4,1.6,1.1,.9),('TreeC',9.5,5.0,1.0,1.4),('PineN',10.5,4.2,1.1,.4),('TreeR',11.6,3.4,1.0,2.),('PineL',11.9,5.2,1.1,.1),
  ('PineN',-7.6,-1.6,1.0,.4),('TreeR',-8.6,-.75,.95,1.),('PineL',-9.4,-1.9,1.05,.3),('TreeC',-10.6,-1.0,.95,2.),('PineN',-11.6,-1.8,1.1,.7),('TreeO',-8.3,.85,.9,.2),('PineL',-9.6,1.2,1.02,1.4),('PineN',-11.2,1.0,1.1,.5),('TreeR',-8.4,3.3,.95,.6),('PineN',-9.4,2.9,1.05,1.9),('TreeO',-10.6,3.6,1.0,.8),('PineL',-11.9,3.0,1.1,.2),('PineN',-7.9,4.7,1.05,1.),('PineL',-9.0,5.2,1.05,.5),('PineN',-11.3,5.4,1.1,1.6),('TreeR',-12.2,6.6,1.0,.3))]
R=Random(8); bl=[(q[1],q[2]) for q in T]
for x,y,s in [(R.uniform(5.3,12.7),R.uniform(6.2,9.4),R.uniform(.95,1.2)) for _ in range(400)]+[(R.uniform(1.5,3.2),R.uniform(7.4,9.4),1.) for _ in range(60)]:
    if all(math.hypot(x-a,y-c)>.92 for a,c in bl) and gd(np.array([[x,y]]))[0]<-.35 and len(T)<104: T.append(tr(R.choice(['PineN','PineL','TreeR','TreeO','PineN','TreeC','PineL']),round(x,2),round(y,2),round(s,2),R.uniform(0,6))); bl.append((x,y))
for k,x in enumerate(np.arange(1.6,13,.95)): T.append(tr(['PineN','TreeO','PineL','TreeR'][k%4],round(float(x),2),round(9.35+.2*math.sin(k*2.),2),round(1.35+.12*math.sin(k*3),2),k*2.2%6))
GREEN,DARK,CORAL,ORNG,LIME=[.46,.68,.24],[.22,.47,.25],[.98,.36,.27],[1.10,.62,.16],[.68,.76,.22]
BU=[['BushF',*A_(204,558,0),1.0,.3,None,GREEN],['BushF',*A_(192,412,0),.82,1.1,None,CORAL],['BushF',*A_(536,297,0),.86,.6,None,DARK],['BushF',*A_(1070,436,0),.76,2.,None,LIME],['BushF',6.22,-.02,.98,.9,None,DARK],['BushF',1.62,4.28,.80,.4,None,ORNG],['BushF',*A_(67,316,1.6),.46,.2,None,CORAL],['BushF',*A_(106,152,2.7),.46,1.4,None,CORAL],['BushF',*A_(653,131,2.0),.38,.7,None,CORAL],['BushF',5.12,6.75,.62,1.9,None,CORAL],['BushF',5.75,3.35,.70,.3,None,LIME],['BushF',7.0,4.75,.8,1.,None,GREEN],['BushF',8.0,.72,.72,.5,None,GREEN],['BushF',-7.0,-2.2,.7,.9,None,GREEN],['BushF',9.0,.75,.8,1.6,None,CORAL]]
RK=[['Rk1',*A_(153,605,-.1),1.0,.2],['Rk2',*A_(264,328,0),.92,.3],['Rk3',*A_(296,322,0),.62,1.],['Rk3',*A_(389,293,0),.95,2.1],['Rk2',*A_(490,296,0),.86,-.5],['Rk1',*A_(650,300,0),.74,1.1],['Rk3',*A_(637,328,0),1.05,.4],['Rk3',*A_(675,344,0),.74,2.6],['Rk3',*A_(712,287,0),.78,.1],['Rk3',*A_(762,291,0),1.02,1.6],['Rk4',*A_(805,304,-.05),1.1,.5],['Rk1',2.12,2.62,.70,2.4],['Rk3',*A_(788,352,0),.74,.9],['Rk4',*A_(811,361,0),.9,2.],
    ['Rk3',4.62,1.42,.70,.7],['Rk1',7.08,-.52,.98,2.8],['Rk3',*A_(38,298,1.6),.95,.4],['Rk3',*A_(80,470,1.0),.66,1.3],['Rk1',*A_(667,114,2.0),.56,.9],['Rk3',2.72,3.36,.56,.2],['Rk3',3.52,4.10,.86,1.5],['Rk4',3.62,3.72,.8,.4],['Rk1',5.85,4.75,.72,.6],['Rk3',5.62,4.28,.62,1.9],['Rk3',6.35,4.55,.70,.1],['Rk3',7.12,.86,.72,.8],['Rk4',7.42,.72,.8,2.],['Peb1',-2.6,-.4,.9,.4],['Peb2',1.1,1.3,.9,1.],['Peb1',5.6,-.9,1.,2.],['Peb2',-4.9,-.6,.9,.3],['Peb1',.2,-.5,.8,1.2]]
WR=[(-6.95,-3.28,'Rk3',1.20,.5),(7.62,-1.30,'Rk3',1.12,1.7),(8.15,-5.55,'Rk3',1.0,.4),(10.55,-4.25,'Rk1',.62,1.9),(-9.2,-3.9,'Rk1',.60,1.0),(9.9,-1.15,'Rk1',.62,.3)]
FP=[(256,356),(311,338),(293,380),(387,313),(440,298),(484,318),(339,407),(387,433),(446,415),(531,341),(581,364),(532,383)]; FP=[A_(*p,0) for p in FP]; FR=[(0,1),(0,2),(3,4),(4,5),(6,7),(7,8),(9,10),(10,11)]; FE=[['FPost',x,y,1.,round(k*1.3%6,2)] for k,(x,y) in enumerate(FP)]; ROPE_=[]
for a,b in FR: (x,y),(u,v)=FP[a],FP[b]; l=math.hypot(u-x,v-y); FE.append(['FRope',x,y,round(l,3),round(math.atan2(v-y,u-x),3),round(.05+.34*(1-l),3)])
SGN=[2.62,2.18]
SM=[]; keep=[(q[1],q[2],.30*q[3]+.06) for q in BU]+[(q[1],q[2],.30*q[3]) for q in RK]+[(q[1],q[2],.22) for q in T]+[(x,y,.16) for x,y in FP]+[(-5.55,-1.25,.3),(-1.25,3.42,.3),(-.72,3.2,.3),(5.35,.28,.3),(*SGN,.25),(5.,1.08,.2)]
R=Random(5)
for _ in range(14000):
    x,y=R.uniform(-8.4,9.2),R.uniform(-2.7,7.2); P=np.array([[x,y]])
    if gd(P)[0]>-.13 or cd(P)[0]<.2 or any(math.hypot(x-a,y-c)<r for a,c,r in keep) or any(math.hypot(x-q[1],y-q[2])<.33 for q in SM) or len(SM)>=210: continue
    if abs(tops(P)[0])<.16: continue
    SM.append([R.choice(['Tuft1','Tuft2','Tuft3']*7+['FlowW','FlowY']),round(x,2),round(y,2),round(R.uniform(1.0,1.5),2),round(R.uniform(-.6,.6),2)])
SM+=[['Tuft1',-5.22,-1.22,1.5,.3],['Tuft3',-1.02,3.02,1.4,1.],['Tuft2',-1.5,3.35,1.3,.2],['Tuft3',5.62,.12,1.4,.5],['Tuft1',5.08,.16,1.3,2.]]
PALM=[['PalmS',-5.55,-1.25,1.0,.0],['PalmS',-1.25,3.42,1.0,2.7],['PalmS',-.72,3.2,.86,.35],['PalmS',5.35,.28,1.02,3.0]]
obst=[(x,y,.21*s) for _,x,y,s,_ in PALM]+[(q[1],q[2],.34*q[3]) for q in BU]+[(q[1],q[2],dict(Rk1=.42,Rk2=.30,Rk3=.24,Rk4=.10).get(q[0],0)*q[3]) for q in RK]+[(x,y,.085) for x,y in FP]
for a,b in FR: (x,y),(u,v)=FP[a],FP[b]; obst+=[(x+(u-x)*t,y+(v-y)*t,.05) for t in np.linspace(.15,.85,6)]
spots=[(x,y,.16*s,.42) for _,x,y,s,_ in PALM]+[(q[1],q[2],.10*q[3],.42) for q in T]+[(q[1],q[2],.29*q[3],.42) for q in BU]+[(q[1],q[2],dict(Rk1=.38,Rk2=.27,Rk3=.21,Rk4=.09).get(q[0],.03)*q[3],.40) for q in RK]+[(x,y,.075,.34) for x,y in FP]+[(2.1,.1,1.08,.30),(*SGN,.05,.3)]
wall=DIN(shapely.union_all([L1,L2,L3,BK1,BK2,PA.buffer(.35),R1,R2])); DOCK=[(4.35,-1.92),(6.5,-3.86)]
walk=lambda xy:(shore(xy)>.04)&(wall(xy)>np.where((xy[:,0]>2.6)&(xy[:,1]>1.2),.24,.33))&(pool(xy)>.13)&(xy[:,0]>-6.0)&(xy[:,0]<7.6)&(xy[:,1]<6.0)&((xy[:,1]<3.3)|(xy[:,0]>3.2))
ring=[(x,y,(.52 if n=='Rk1' else .27)*s) for x,y,n,s,_ in WR]+[(*A_(153,605,-.1),.55),(7.08,-.52,.54)]; ca,sa=math.cos(math.atan2(-1.94,2.15)),math.sin(math.atan2(-1.94,2.15)); PO=[(5.425+x*ca+z*sa,-2.89+x*sa-z*ca) for x,z in ((-1.36,.56),(-1.22,-.56),(.02,.56),(.12,-.56),(1.33,.56),(1.38,-.56))]
WALLS=shapely.union_all([L1.buffer(.26),R2.buffer(.18),IS.buffer(.16)])
def land(xy): return (shore(xy)>0)|shapely.contains_xy(WALLS,xy[:,0],xy[:,1])
def rings(xy): return np.minimum.reduce([np.hypot(xy[:,0]-x,xy[:,1]-y)-r for x,y,r in ring]+[np.hypot(xy[:,0]-x,xy[:,1]-y)-.095 for x,y in PO])
if __name__=='__main__':
    finish('shoreland' if 0 else 'beach',BX,IN,paint,fields,walk,SEA,land,dict(TREES=[],BUSH=[],ROCK=[],TUFT=SM,PALMS=[],SET=T+BU+RK+FE+PALM,LOW=[[n,x,y,s,r,round(SEA-.10*s,3)] for x,y,n,s,r in WR]),obst,spots,stones=SX,water=['#c3e4d2','#8ccdc6','#5fb3bf'],strata=dict(base='#b89ca0',c=['#ae9296','#c3adab','#b0959a','#c6b1ae','#ab8f95'],h=[.52,.23,.46,.19,.48]),
      pond=[(-.055,(.98,2.88),(1.15,.95),lambda xy:pool(xy)>0,1.1,dict(water=['#b4e2d0','#86cdb9','#6fbfae']))],bnd=(-13,13,-9,9.6),rings=rings,hmax=12,q=(86,88),more=dict(sign=SGN))
