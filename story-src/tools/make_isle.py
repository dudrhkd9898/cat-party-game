# 노을 캠핑장 섬(받은 그림 1, 2026-12-29): python3 make_isle.py → co/data/camp.json(벼랑, 바위, 모래밭, 못, 걸을 곳) + co/data/fine_isle.json, co/img/fine_isle.webp(섬 윗면의 텍스처)
import re, sys, math
src=open('/home/claude/ch1/tools/make_land.py').read(); i=src.index("NAME=sys.argv[-1]"); j=src.index("rnd=Rnd(23); blocks=[]")
ISLE=dict(sea=-.62,pal=dict(rock='#a487bd',cream='#f3ecbf',cream_low='#d8c795',grass='#acd873',grass_d='#8ec75f',rim='#f2ebb6',rim_low='#c9bd7e',dirt='#dcb086',dirt_l='#eac59b',path='#efc99a',sand='#fbe8c8',sand_d='#f4d9b0',wet='#cfa678',under='#8f9a86',stone='#c9b3b6',stone_l='#dccbca'),
  paths=[[(-1,-.6),(1,-1.0),(3.2,-1.6)]],yards=[],S=[
   ('C',[(-2.55,4.45),(-1.0,4.28),(.7,4.32),(1.5,4.55),(1.7,6.0),(-.4,6.35),(-2.6,6.15)],1.75,'grass'),('L1',[(-4.9,4.75),(-2.8,4.65),(-2.5,5.4),(-2.6,6.1),(-4.9,5.75)],1.32,'grass'),
   ('L2',[(-4.55,3.95),(-3.5,3.98),(-2.45,4.1),(-2.35,4.9),(-4.6,5.0)],.78,'grass'),('L3',[(-5.75,3.75),(-4.75,3.95),(-4.7,5.0),(-5.6,4.9)],.95,'cream'),('R1',[(1.25,4.12),(2.55,4.02),(2.9,4.75),(1.5,5.1)],.72,'cream'),('R2',[(1.5,4.95),(3.4,4.7),(3.7,5.5),(1.6,5.95)],1.12,'grass')])
exec(src[:i].replace("sys.argv[-1]","'camp'"),globals()); exec(src[i:j].replace("NAME=sys.argv[-1]; Q=LAND[NAME]","NAME='camp'; Q=ISLE").replace('(dist-.02-.10*n)/.12','(dist-.10-.20*n)/.05'),globals())
SEA=-.62; OUT=[(-6.7,-2.5),(-5.7,-3.5),(-3.2,-3.9),(-.6,-3.85),(.75,-3.35),(1.35,-2.45),(3.0,-2.12),(4.65,-2.2),(5.2,-2.85),(6.5,-2.8),(7.65,-1.9),(8.05,-.3),(7.85,1.8),(7.1,3.5),(5.7,4.9),(3.7,6.05),(.2,6.75),(-3.2,6.55),(-5.7,5.6),(-6.9,3.7),(-7.3,1.2),(-7.2,-.9)]
ISL=rounded(sg.Polygon(OUT),.6); PC,PR=np.array([-4.95,.85]),np.array([1.32,1.06]); PIER=(-4.22,-3.18,.36,.98); SPOT=[(-2.85,2.72),(-.1,2.98),(2.65,2.80)]; BED=(6.35,-1.0); FIRE=(-.1,-.1); MILL=(-3.1,-2.1)
Yin=lambda x:np.interp(x,[.2,1.35,3.0,4.65,5.8],[-2.9,-2.42,-2.1,-2.18,-2.9]); fb=lambda xy,f,o,s:fbm(np.c_[xy*f,np.full(len(xy),s+.3)],o,s)
def inside(xy): p=shapely.points(xy); d=shapely.distance(p,ISL.exterior); return np.where(shapely.contains(ISL,p),d,-d)
def pond(xy): a=np.arctan2((xy[:,1]-PC[1])/PR[1],(xy[:,0]-PC[0])/PR[0]); return (np.hypot(*((xy-PC)/PR).T)-1-.05*np.sin(a*3+1)-.035*np.sin(a*5))*PR.mean()      # 못가까지 거리(음수 = 물속)
OPEN=sg.LineString([(x,Yin(x)) for x in np.linspace(1.30,4.68,30)]); BPOLY=sg.Polygon([(.55,-2.2),(5.1,-2.2),(6.3,-3.4),(6.3,-4.7),(-.4,-4.7),(-.4,-3.6)]); shapely.prepare(OPEN)
def mouth(xy): return shapely.distance(shapely.points(xy),OPEN)      # 바다로 열린 앞자락까지의 거리
def beach(xy): d=mouth(xy); return .016-.10*d-.34*d*d
ELL=[(.7,-.35,4.6,1.72),(FIRE[0],FIRE[1],1.95,1.5),(.0,1.35,2.6,1.1),(3.0,-1.55,2.2,1.05),(5.2,.65,1.5,.78),(-3.0,.55,1.1,.62)]+[(x,y,1.13,1.04) for x,y in SPOT]+[(x,y-1.15,.55,.7) for x,y in SPOT]
def bare(xy):      # 흙과 풀의 경계까지(음수 = 흙)
    k=6.; v=np.stack([(np.sqrt(((xy[:,0]-x)/rx)**2+((xy[:,1]-y)/ry)**2)-1)*min(rx,ry) for x,y,rx,ry in ELL]); m=-np.log(np.exp(-k*v).sum(0))/k; return m+.22*(fb(xy,1.5,2,9)-.5)+.07*(fb(xy,5.,2,4)-.5)
def bedq(xy): return (np.sqrt(((xy[:,0]-BED[0])/1.24)**8+((xy[:,1]-BED[1])/.68)**8)**.25-1)*.68
def height(xy):
    E=inside(xy); n=fb(xy,.45,2,3); z=.07*(n-.5)*sm(-.1,.7,bare(xy))*sm(0,.5,E)*sm(-.05,.4,bedq(xy)); z=z+.022*sm(-.02,.05,np.minimum(bare(xy),mouth(xy)-.42))*sm(0,.2,E); d=pond(xy); z=np.where(d<.5,z*sm(.05,.5,d)-.62*(1-sm(-.50,.16,d))**1.2,z); return np.where(E>0,z,np.maximum(beach(xy),-1.6)*((xy[:,0]>-.2)&(xy[:,0]<6.2)&(xy[:,1]<-1.6))+(-1.6)*~((xy[:,0]>-.2)&(xy[:,0]<6.2)&(xy[:,1]<-1.6)))
def topcol(xy,E):      # 섬 윗면의 색(또렷한 경계)
    n=fb(xy,.7,3,21); n2=fb(xy,2.3,3,8); n3=fb(xy,9.,2,5); W=lambda a,b,x:np.clip((x-a)/(b-a),0,1); g=mixc(PAL['grass'],PAL['grass_d'],np.clip((n-.40)*2.6+(n2-.5)*1.4,0,1)*.9); g=mixc(g,PAL['rim'],np.clip((n2-.62)*4,0,1)*.28); g=g*(1+.10*(n3-.5))[:,None]
    mo=mouth(xy)+.34*(n2-.5)+.10*(n-.5); out=E<-.06; er=E+.16*(n2-.5)-.02; g=mixc(g,PAL['rim'],1-W(.20,.26,er)); g=mixc(g,PAL['grass_d'],(1-W(.0,.05,np.abs(er-.27)))*.30)
    b=bare(xy); dirt=mixc(PAL['dirt'],PAL['dirt_l'],np.clip((n-.36)*2.4+(n2-.5)*.9,0,1)); dirt=dirt*(1+.07*(n3-.5))[:,None]; fd=np.hypot(xy[:,0]-FIRE[0],xy[:,1]-FIRE[1]); dirt=mixc(dirt,PAL['dirt']*.70,(1-sm(.30,.75,fd))*.55)
    sd_=mixc(PAL['sand'],PAL['sand_d'],np.clip((n2-.4)*2.2,0,1))*(1+.05*(n3-.5))[:,None]; dirt=mixc(dirt,sd_,1-sm(.42,.72,mo))
    q=bedq(xy); b2=np.minimum(b,q); soil=mixc(lin('#b98058'),lin('#cf9a6c'),np.clip((n2-.35)*2.5,0,1))*(1+.16*(n3-.5))[:,None]; dirt=np.where((q<b)[:,None],soil,dirt)
    b2=np.minimum(b2,mo-.42); c=mixc(dirt,g,W(-.006,.010,b2)); c=mixc(c,PAL['rim'],(1-W(.012,.045,np.abs(b2-.030)))*.70); c=mixc(c,dirt*.80,((1-W(.0,.075,-b2))*(b2<0))*.55); zb=beach(xy); wet=mixc(sd_,PAL['wet'],1-sm(SEA+.03,SEA+.15,zb+.05*(n2-.5))); wet=mixc(wet,PAL['under'],1-sm(SEA-.8,SEA-.1,zb)); c=np.where(out[:,None],wet,c)
    d=pond(xy)+.05*(n2-.5); c=mixc(c,mixc(PAL['wet'],PAL['dirt'],np.clip((n2-.3)*2,0,1)),1-W(.12,.145,d)); c=mixc(c,PAL['rim'],(1-W(.0,.030,np.abs(d-.158)))*.65); c=mixc(c,PAL['wet']*.78,1-sm(-.02,.07,d)); return mixc(c,PAL['under'],1-sm(-.55,-.10,d))
rnd=Rnd(23); blocks=[]
def put(g,name,kind): return g.to_object(name,col,None,kind=kind)
# 섬의 벽(바다까지)과 도톰한 테두리
def isle():
    a=7; H=1.0; n=7; near=lambda info:np.clip(1-np.abs(Yin(info['Q'][:,0])-info['Q'][:,1])/.35,0,1)*((info['Q'][:,0]>.9)&(info['Q'][:,0]<5.1))
    def ring(k,z): return dict(d=lambda s,L,info:(.13*k**1.3+.10*(loop_noise(info['n'],max(2.,L/1.6),seed=a+1)-.5)+.06*(loop_noise(info['n'],max(2.,L/.8),seed=a+int(k*3))-.5)),z=z,col=PAL['rock'])
    put(solid(ISL.buffer(-.04),.15,[dict(d=-.12,z=-.02,col=PAL['rock'])]+[ring(k/(n-1),-.05-(H+.25)*k/(n-1)) for k in range(n)]),'rock_isle','rock')
    r=.085; low=lambda s,L,info:-.17-.15*(lambda w:w*w*(3-2*w))(np.clip((loop_noise(info['n'],max(3.,L/.8),seed=5)-.3)/.5,0,1)); cl=lambda c:(lambda s,L,info:mixc(np.broadcast_to(c,(info['n'],3)),np.broadcast_to(PAL['sand'],(info['n'],3)),near(info)))
    R=[dict(d=d+.10,z=zz,col=cl(PAL['rim'])) for d,zz in arc(r,4,0.,0.)]+[dict(d=.114,z=lambda s,L,i:-r+(low(s,L,i)+r+.06)*.45,col=cl(PAL['rim']*.97)),dict(d=.110,z=lambda s,L,i:low(s,L,i)+.05,col=cl(mixc(PAL['rim'],PAL['rim_low'],np.array(.35)))),dict(d=.088,z=lambda s,L,i:low(s,L,i)+.02,col=PAL['rim_low']),dict(d=.05,z=low,col=PAL['rim_low']*.92),dict(d=-.03,z=lambda s,L,i:low(s,L,i)+.05,col=PAL['rim_low']*.8)]
    put(solid(ISL,.12,R),'lid_isle','cap'); Q_,N_,_,_=ring_sample(sg.polygon.orient(ISL,1.0).exterior.coords,.12); return Q_+N_*(.10-r)
EDGE=isle()
for n,pts,h,k in Q['S']: g,p=wall(sg.Polygon(pts),h,rnd,.12); put(g,'rock_'+n,'rock'); put(lid(p,h,rnd,k,drip=.20,T=.13,over=.12),'lid_'+n,'cap'); blocks.append(p.buffer(.12))
# 윗면: 못 둘레는 촘촘히
import triangle as _t
EI=sg.polygon.orient(ISL.buffer(.03),1.); an=np.linspace(0,2*math.pi,72,endpoint=False); extra=np.concatenate([PC+PR*np.stack([np.cos(an+o),np.sin(an+o)],-1)*k for k,o in ((1.16,0),(1.05,.04),(.95,0),(.85,.04),(.72,0),(.55,.04))])
def sheet(poly,more,area,zf,name):
    ro=ring_sample(sg.polygon.orient(poly,1.).exterior.coords,.12)[0]; A=dict(vertices=np.concatenate([ro,more]) if len(more) else ro,segments=np.array([(q,(q+1)%len(ro)) for q in range(len(ro))])); R_=_t.triangulate(A,'pq28a%.3fY'%area); TV=R_['vertices']; g=Geo(); g.add(np.c_[TV,zf(TV,len(ro))],[tuple(t) for t in R_['triangles']],np.ones((len(TV),3))); return g.to_object(name,col,None,kind='top')
def ztop(P,n): z=height(P); m=mouth(P); z=z*sm(.1,.6,m)+.010*(1-sm(.1,.6,m)); z[:n]=np.where(mouth(P[:n])<.2,-.014,.003); return z
def zsand(P,n): e=inside(P); z=beach(P)+.02*(fb(P,1.2,2,3)-.5)*sm(.2,.6,mouth(P)); return np.where(e>.0,np.minimum(z,.012-.6*e),z)
top=[sheet(EI,extra,.030,ztop,'top'),sheet(max((lambda d:getattr(d,'geoms',[d]))(BPOLY.difference(ISL.buffer(-.14))),key=lambda q:q.area),[],.018,zsand,'sand')]
objs=[o for o in bpy.data.objects if o.type=='MESH']; bpy.context.view_layer.update(); bv=scene_bvh(objs); bake_ao(objs,bv,dist=.6,rays=18); print('모양과 그늘',round(time.time()-t0,1),'초',flush=True)
k0=src.index("def grab(L):"); k1=src.index("J={}"); exec(src[k0:k1],globals()); J={}
for k in ('rock','cap'): P,N,K,I=grab([o for o in objs if o['kind']==k]); J['Land_'+k]=enc(P,N,K,I); print(k,'점',len(P),'면',len(I)//3)
# 윗면의 텍스처
P,N,K,I=grab(top); bx=[P[:,0].min(),P[:,0].max(),-P[:,2].max(),-P[:,2].min()]; TW=4096; TH=int(round(TW*(bx[3]-bx[2])/(bx[1]-bx[0])/4)*4); uv=np.c_[(P[:,0]-bx[0])/(bx[1]-bx[0]),(-P[:,2]-bx[2])/(bx[3]-bx[2])]
from scipy.interpolate import LinearNDInterpolator; from scipy.ndimage import gaussian_filter; gx,gy=np.meshgrid(bx[0]+(np.arange(TW)+.5)/TW*(bx[1]-bx[0]),bx[3]-(np.arange(TH)+.5)/TH*(bx[3]-bx[2])); XY=np.c_[gx.ravel(),gy.ravel()]; C_=np.zeros((len(XY),3)); 
for a in range(0,len(XY),200000): q=XY[a:a+200000]; C_[a:a+200000]=topcol(q,inside(q))
keep=~((np.arange(len(P))>=len(grab(top[:1])[0]))&(inside(np.c_[P[:,0],-P[:,2]])>.02)); ao=LinearNDInterpolator(uv[keep],K[keep,3])(np.c_[(XY[:,0]-bx[0])/(bx[1]-bx[0]),(XY[:,1]-bx[2])/(bx[3]-bx[2])]); ao=gaussian_filter(np.nan_to_num(ao,nan=1.).reshape(TH,TW),9); ao=np.maximum(ao,np.maximum(1-sm(.35,.7,mouth(XY)),1-sm(.12,.30,inside(XY))).reshape(TH,TW)); C_=C_.reshape(TH,TW,3)*(lambda a:np.stack([1-.52*(1-a),1-.66*(1-a),1-.50*(1-a)],-1))(np.clip(ao,0,1)); r=np.random.default_rng(3); C_=C_*(1+.018*r.standard_normal((TH,TW,1)))
s8=lambda c:np.clip(np.where(c<=.0031308,c*12.92,1.055*np.clip(c,1e-9,None)**(1/2.4)-.055)*255,0,255).round().astype('u1'); from PIL import Image; im_=Image.fromarray(s8(C_)); im_.save('/home/claude/ch1/co/img/fine_isle4.webp',quality=84,method=5); im_.resize((TW//2,TH//2),3).save('/home/claude/ch1/co/img/fine_isle.webp',quality=88,method=5)
sys.path.insert(0,'/home/claude/ch1/tools/fine'); import lib; json.dump({'IsleTop':lib.enc(P,N,uv,I.reshape(-1,3))},open('/home/claude/ch1/co/data/fine_isle.json','w')); print('윗면 면',len(I)//3,'텍스처',TW,TH,os.path.getsize('/home/claude/ch1/co/img/fine_isle.webp')//1024,'KB',round(time.time()-t0,1),'초',flush=True)
# 물가(물거품), 걸을 수 있는 곳, 땅 높이, 심을 곳
X0,X1,Y0,Y1,H=-13,13,-9,8.8,.05; gx=np.arange(X0,X1,H)+H/2; gy=np.arange(Y0,Y1,H)+H/2; GX,GY=np.meshgrid(gx,gy); xy=np.c_[GX.ravel(),GY.ravel()]; z=height(xy).reshape(GX.shape); pts=shapely.points(xy); E=inside(xy).reshape(GX.shape); pd=pond(xy).reshape(GX.shape)
def png_shore(land): d=np.maximum(cv2.GaussianBlur((edt(~land)*H-edt(land)*H).astype('f4'),(0,0),2.2),0); img=np.clip(d/3*255,0,255).astype('u1')[::-1]; return base64.b64encode(cv2.imencode('.png',cv2.resize(img,(img.shape[1]//2,img.shape[0]//2),interpolation=cv2.INTER_AREA))[1]).decode()
land=(E>-.10)|((z>SEA)&(E<=0)); free=(E>.16)&(pd>.10)|((E<=.16)&(z>-.50)&(GX>1.1)&(GX<4.9)); free|=(GX>PIER[0])&(GX<PIER[1]+.4)&(GY>PIER[2]+.07)&(GY<PIER[3]-.07)
for bl in blocks: free&=~shapely.contains(bl.buffer(.05),pts).reshape(GX.shape)
free&=GY<4.6; sd=np.where(free,edt(free),-edt(~free))*H; w=np.clip(128+sd*100,0,255).astype('u1'); walkPng=base64.b64encode(cv2.imencode('.png',w[::-1])[1]).decode(); cv2.imwrite('/home/claude/ch1/shots/walk_camp.png',w[::-1])
from mathutils import Vector as Vc
hs=np.array([[(lambda r:r[0].z if r[0] is not None else SEA-.5)(bv.ray_cast(Vc((X0+(i+.5)*.1,Y0+(j+.5)*.1,9)),Vc((0,0,-1)))) for i in range(int((X1-X0)/.1))] for j in range(int((9-Y0)/.1))]); hx=X0+(np.arange(hs.shape[1])+.5)*.1; hy=Y0+(np.arange(hs.shape[0])+.5)*.1; hs[np.ix_((hy>PIER[2]-.05)&(hy<PIER[3]+.05),(hx>PIER[0]-.05)&(hx<PIER[1]+.02))]=.085; H16=base64.b64encode(np.round(hs*1000).astype('<i2').tobytes()).decode()
from random import Random
R=Random(11); BL=[sg.Polygon(p) for _,p,_,_ in Q['S']]; ok=lambda L,x,y,d:all((x-q[1])**2+(y-q[2])**2>d*d for q in L)
YARD=[['Palm',-5.95,2.55,1.0,.3],['Palm',3.55,4.40,1.06,-.5],['Palm',4.80,4.30,1.10,2.9],['Palm',6.50,3.15,.95,3.6],['PoleL',-4.72,3.42,1,0],
  ['Rock1',-5.82,1.86,1.0,.4],['Rock3',-6.18,1.44,.95,2.],['Rock3',-4.05,1.84,.92,.9],['Rock3',-3.70,1.50,.85,3.6],['Rock2',-6.16,.10,1.0,.5],['Rock2',-5.62,-.22,.95,2.8],['Rock2',-4.05,-.18,.95,.2],['Rock4',-5.20,-.46,1.0,1.],
  ['Bush1',-5.25,3.10,.95,0],['Bush1',-5.62,3.30,.62,1.],['Bush1',-5.25,4.40,.80,2.],['Bush1',-1.42,3.98,.85,1.4],['Bush1',2.10,4.62,.85,.6],['Bush1',3.02,4.28,.62,2.2],['Bush2',4.12,4.85,.95,.3],['Bush1',5.55,4.25,.85,1.2],['Bush2',6.85,1.45,.78,2.],['Bush1',4.22,2.05,.72,.4],['Bush2',.30,-2.98,.95,1.],['Bush1',-6.62,-.45,.80,.2],['Bush1',7.35,2.15,.7,3.],
  ['Fern2',-6.62,.78,1.0,0],['Fern2',-1.47,3.42,.90,.5],['Fern2',7.42,.42,1.0,1.],['Fern2',1.30,3.72,.85,.2],['Fern2',-6.35,-1.9,.9,2.],['Fern2',6.0,3.95,.8,.9]]
PEB=[(-2.3,.0,1),(2.25,1.2,.8),(3.4,.35,1),(1.9,-1.35,1.2),(2.9,-2.6,1.3),(3.5,-1.6,.8),(4.1,-.5,.9),(-1.9,-.95,.9),(-1.55,1.35,.8),(.95,-2.0,1.),(-2.6,2.4,.8),(-3.1,3.0,.7),(.25,3.2,.8),(2.4,2.5,.9),(2.95,3.1,.7),(4.6,-1.25,.8)]
YARD+=[['Pebble',x,y,k,x*7%6] for x,y,k in PEB]; B_=[q for q in YARD if q[0]!='Pebble']; K_=[]; KEEP=[(MILL[0],MILL[1],1.22),(5.35,1.75,1.0),(6.35,-1.0,0),(5.55,-2.15,.25),(-3.35,-.1,.25),(7.2,-.05,.2)]+[(x,y,1.28) for x,y in SPOT]
F_=[]; C2=np.array([[R.uniform(-7.2,8),R.uniform(-3.9,6.2)] for _ in range(14000)]); eb,bb,pp,qq=inside(C2),bare(C2),pond(C2),bedq(C2); hd=np.array([min(b.distance(sg.Point(*q)) for b in BL) for q in C2])
for (x,y),e,b,p,q,h in zip(C2,eb,bb,pp,qq,hd):
    onlid=any(l.buffer(-.16).contains(sg.Point(x,y)) for l in BL)
    if not onlid and (e<.22 or b<.10 or p<.24 or q<.12 or h<.12): continue
    if any(math.hypot(x-a,y-b_)<c for a,b_,c in KEEP) or (4.6<x<6.1 and .2<y<1.6): continue
    if ok(F_,x,y,.27 if not onlid else .5) and ok(B_,x,y,.36) and ok(K_,x,y,.28) and len(F_)<330: F_.append([R.choice(['TuftS1','TuftS2','TuftS1','TuftS2','TuftS2','TuftS1','FlowerS1','FlowerS2','FlowerS3']),round(x,2),round(y,2),round(R.uniform(.85,1.35),2),round(R.uniform(0,6),2)])
NEW={'TuftS1':('Tuft1',1.45),'TuftS2':('Tuft2',1.30),'FlowerS1':('FlowW',.80),'FlowerS2':('FlowP',.80),'FlowerS3':('FlowY',.80)}; F_=[[NEW[q[0]][0],q[1],q[2],round(q[3]*NEW[q[0]][1],2),q[4]] for q in F_]      # 숲과 같은 풀과 꽃(fine_tree)
PL=dict(TREES=[],BUSH=[],ROCK=[],TUFT=F_,PALMS=[]); YARD=[[*q[:4],round(q[4],2)] for q in YARD]; print('심음',{k:len(v) for k,v in PL.items()})
json.dump({'plant':PL,'yard':YARD,'top':'fine_isle','geo':J,'h':H16,'hn':[hs.shape[1],hs.shape[0]],'box':[X0,X1,Y0,Y1],'sea':SEA,'open':1,'shore':png_shore(land),'pond':{'y':-.115,'at':[float(PC[0]),float(PC[1])],'r':[2.0,1.75],'shore':png_shore((pd>0))},'walk':walkPng},open('/home/claude/ch1/co/data/camp.json','w'),separators=(',',':')); print('camp',os.path.getsize('/home/claude/ch1/co/data/camp.json')//1024,'KB',round(time.time()-t0,1),'초')
