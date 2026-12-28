# 1챕터 해변(기준 그림: 사용자 제미나이 그림 2026-12-28). 냥봉섬의 빚기 도구 clay.py 를 그대로 씀. 좌표 X 오른쪽 · Y 뒤 · Z 위, m, 고양이 키 0.5m
import sys, os, math, json, base64, io, time
sys.path.insert(0,'/home/claude/dudrhkd9898/cat-party-game/pixel-quilt/tools/maps'); sys.path.insert(0,'/home/claude/ch1/tools')
import numpy as np, bpy, cv2, shapely, shapely.geometry as sg
from scipy.ndimage import distance_transform_edt as edt
from clay import *
from pack import enc
t0=time.time(); bpy.ops.wm.read_factory_settings(use_empty=True)
PAL={k:lin(v) for k,v in dict(rock='#ab939c',cream='#fff0dc',cream_low='#ecd3bd',grass='#c3c86a',grass_d='#a9b95c',rim='#dde08c',rim_low='#93a052',sand='#f7e6c8',sand_d='#f0d8ae',wet='#dfc193',under='#d3bb90',dirt='#dfb27c',dirt_l='#ecc894',path='#f0d6aa',stone='#cdb6b8').items()}
SEA=-.14
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# ── 물가 선 ──
SH=np.array([(-14,-2.2),(-9,-2.55),(-7.4,-2.75),(-6.3,-2.7),(-5.2,-3.1),(-4.2,-3.45),(-3.0,-3.55),(-1.6,-3.5),(0,-3.4),(1.6,-3.1),(3.0,-2.7),(4.4,-2.3),(5.6,-1.75),(6.5,-1.0),(7.5,-.75),(9.5,-.6),(14,-.4)],float)
from scipy.interpolate import PchipInterpolator
shore=PchipInterpolator(SH[:,0],SH[:,1])
PATH=np.array([(3.35,1.5),(3.75,2.3),(4.3,3.2),(4.62,4.2),(4.5,5.3),(4.1,6.6),(3.9,8.8)],float)      # 숲으로 올라가는 길
def path_t(xy):
    best=np.full(len(xy),9.); t=np.zeros(len(xy)); L=0; seg=np.linalg.norm(np.diff(PATH,axis=0),axis=1); tot=seg.sum()
    for a,b,l in zip(PATH[:-1],PATH[1:],seg):
        u=np.clip(((xy-a)@(b-a))/l**2,0,1); d=np.linalg.norm(xy-a-u[:,None]*(b-a),axis=1); m=d<best; best[m]=d[m]; t[m]=(L+u[m]*l); L+=l
    return best,t
POOL=(.95,2.85,.92,.62)
CLEAR=(-3.3,2.35,1.42,1.02)
def height(xy):
    x,y=xy[:,0],xy[:,1]; d=y-shore(np.clip(x,-14,14)); p3=np.c_[xy*.9,np.zeros(len(xy))]
    z=np.where(d>0,-.14+.14*sm(0,1.25,d),-.14-.55*(1-np.exp(np.minimum(d,0)/1.1))); z=z+(fbm(p3,2,3)-.5)*.05*sm(.9,1.8,d)
    pd,pt=path_t(xy); up=1.05*sm(.7,5.2,pt); z=np.where(pd<1.25,np.maximum(z,up*(1-sm(.72,1.25,pd))),z)
    q=((x-POOL[0])/POOL[2])**2+((y-POOL[1])/POOL[3])**2; z=z-.26*(1-sm(.45,1.25,q)); return z
def sandcol(xy,z):
    x,y=xy[:,0],xy[:,1]; d=y-shore(np.clip(x,-14,14)); n=fbm(np.c_[xy*.7,np.full(len(xy),3.3)],3,21); c=mixc(PAL['sand'],PAL['sand_d'],np.clip((n-.45)*3,0,1)*.7)
    pd,pt=path_t(xy); c=mixc(c,PAL['path'],(1-sm(.45,.95,pd))*sm(.2,1.2,pt)); w=1-sm(.12,.62,d+(n-.5)*.35); c=mixc(c,PAL['wet'],w*.9); c=mixc(c,PAL['under'],1-sm(-1.0,-.1,d))
    q=np.sqrt(((x-CLEAR[0])/CLEAR[2])**2+((y-CLEAR[1])/CLEAR[3])**2)+(n-.5)*.35; c=mixc(c,mixc(PAL['dirt'],PAL['dirt_l'],np.clip((n-.4)*3,0,1)),1-sm(.93,1.1,q))
    q=((x-POOL[0])/POOL[2])**2+((y-POOL[1])/POOL[3])**2; return mixc(c,PAL['wet'],(1-sm(.9,1.6,q))*.7)
col=bpy.context.scene.collection
def ground():
    xs=np.concatenate([np.arange(-13,-7,.3),np.arange(-7,8,.16),np.arange(8,13.01,.3)]); ys=np.concatenate([np.arange(-7,-4.4,.3),np.arange(-4.4,4.4,.16),np.arange(4.4,8.9,.22)]); X,Y=np.meshgrid(xs,ys,indexing='ij'); xy=np.c_[X.ravel(),Y.ravel()]; z=height(xy); g=Geo(); nx,ny=len(xs),len(ys)
    i=np.arange(nx-1)[:,None]*ny+np.arange(ny-1)[None]; i=i.ravel(); F=np.c_[i,i+ny,i+ny+1,i+1]; g.add(np.c_[xy,z],F,sandcol(xy,z)); return g.to_object('sand',col,None,kind='sand')
# ── 절벽 덩어리와 덮개 ──
def wall(poly,h,rnd,bulge=.12):
    a=rnd.i(0,99); poly=rounded(poly,.28)
    def ring(k,z):
        def f(s,L,info): return bulge*k**1.4+.07*(loop_noise(info['n'],max(2.,L/1.5),seed=a+1)-.5)+.05*(loop_noise(info['n'],max(2.,L/.8),seed=a+int(k*3))-.5)
        return dict(d=f,z=z,col=PAL['rock'])
    n=max(5,int(h/.30)); R=[dict(d=d,z=zz,col=PAL['rock']) for d,zz in arc(.1,3,0.,h)[:-1]]+[ring(k/(n-1),(h-.1)*(1-k/(n-1))-.35*k/(n-1)) for k in range(n)]
    return solid(poly,.17,R,top=dict(z=h,col=PAL['rock']),area=.4),poly
def lid(poly,z0,rnd,kind='grass',T=.12,drip=.16,over=.10):
    sd=rnd.i(0,999); base=poly.buffer(over,join_style='round'); Q,N,ss,L=ring_sample(base.exterior.coords,.12); shape=rounded(sg.Polygon(Q+N*(.13*loop_noise(len(Q),max(3.,L/.9),seed=sd+5))[:,None]).buffer(0),.14); r=.085; zt=z0+T
    top,top2,rim,low=(PAL['grass'],PAL['grass_d'],PAL['rim'],PAL['rim_low']) if kind=='grass' else (PAL['cream'],PAL['cream']*.97,PAL['cream'],PAL['cream_low'])
    def zlow(s,L,info): w=np.clip((loop_noise(info['n'],max(3.,L/.8),seed=sd)-.3)/.5,0,1); w=w*w*(3-2*w); return z0-.02-drip*w
    lo=lambda dz:(lambda s,L,i:zlow(s,L,i)+dz); mid=lambda t:(lambda s,L,i:(zt-r)*(1-t)+(zlow(s,L,i)+.06)*t)
    R=[dict(d=d,z=zz,col=mixc(top,rim,np.array(.6))) for d,zz in arc(r,4,0.,zt)]+[dict(d=.014,z=mid(.45),col=rim*.97),dict(d=.010,z=mid(.9),col=mixc(rim,low,np.array(.35))),dict(d=-.012,z=lo(.02),col=low),dict(d=-.05,z=lo(.004),col=low*.92),dict(d=-.13,z=lo(.05),col=low*.8)]
    def ztop(xy,dist): return zt+.03*(1-np.exp(-dist/.14))+.03*(fbm(np.c_[xy*1.1,np.full(len(xy),sd)],2,sd)-.5)
    def ctop(xy,dist):
        n=fbm(np.c_[xy*1.4,np.full(len(xy),sd)],2,sd); e=np.clip((dist-.02-.10*n)/.12,0,1); e=e*e*(3-2*e); return mixc(rim,mixc(top,top2,np.clip((n-.42)*3,0,1)*.8),e)
    return solid(shape,.14,R,top=dict(z=ztop,col=ctop,ease=.14),area=.16)
def pad(poly,t,seed,hole=None):      # 모래 위에 얇게 앉은 풀
    r=.045; E=[dict(d=-r+r*math.sin(a),z=max(t-r+r*math.cos(a),0) if k<4 else -.03,col=PAL['rim']*(1-.03*k)) for k,a in enumerate(np.linspace(0,math.pi/2,5))]
    def ztop(xy,d): return t+.014*(fbm(np.c_[xy*1.3,np.full(len(xy),seed)],2,seed)-.5)+.008*(1-np.exp(-d/.12))
    def ctop(xy,d): n=fbm(np.c_[xy*1.4,np.full(len(xy),seed)],2,seed); e=np.clip((d-.01-.06*n)/.08,0,1); return mixc(PAL['rim'],mixc(PAL['grass'],PAL['grass_d'],np.clip((n-.42)*3,0,1)*.8),e)
    p=rounded(poly,.22); p=sg.Polygon(p.exterior.coords,[hole.exterior.coords]) if hole is not None else p; return solid(p,.12,E,top=dict(z=ztop,col=ctop,ease=.06),holes_rings=E,area=.03)
S=[('BK1',[(-5.4,3.95),(-4.2,3.75),(-2.9,3.85),(-1.9,3.95),(-1.75,5.0),(-1.9,9),(-5.6,9)],2.1,'grass'),('BK2',[(-2.1,4.1),(-.6,3.95),(.8,3.9),(1.9,4.0),(2.3,4.6),(2.3,9),(-2.1,9)],1.7,'grass'),
   ('PA',[(-6.6,4.7),(-5.0,4.35),(-3.9,4.9),(-3.7,9),(-6.8,9)],3.7,'cream'),('PB',[(-2.5,5.2),(-1.3,4.85),(-.2,5.3),(0,9),(-2.7,9)],3.2,'cream'),
   ('L1',[(-13,-2.0),(-7.4,-2.2),(-6.3,-1.85),(-6.05,-.9),(-6.4,-.2),(-13,0)],.72,'grass'),('L2',[(-13,-.5),(-7.1,-.55),(-6.2,.15),(-6.0,1.2),(-6.3,2.1),(-13,2.2)],1.3,'grass'),('L3',[(-13,1.7),(-6.8,1.6),(-5.75,2.2),(-5.4,3.3),(-5.5,5.0),(-13,5.2)],1.95,'grass'),('L4',[(-13,4.4),(-6.6,4.4),(-6.3,9),(-13,9)],2.6,'grass'),
   ('R1',[(1.85,3.95),(2.5,3.5),(3.2,3.45),(3.62,3.95),(3.72,5.2),(3.2,6.6),(3.0,9),(1.9,9)],.8,'grass'),('R2',[(5.05,1.35),(5.9,.55),(7.0,.15),(9.5,.25),(13,.4),(13,9),(5.0,9),(5.35,6.8),(5.62,5.2),(5.5,3.8),(5.1,2.6)],.85,'grass'),('R3',[(7.0,3.6),(8.3,3.2),(13,3.3),(13,9),(6.7,9),(6.7,5)],1.5,'grass')]
rnd=Rnd(11); blocks=[]
def put(g,name,kind): return g.to_object(name,col,None,kind=kind)
ground()
for n,pts,h,k in S:
    g,p=wall(sg.Polygon(pts),h,rnd,.12 if h<3 else .34); put(g,'rock_'+n,'rock'); put(lid(p,h,rnd,k,drip=.16 if k=='grass' else .55,T=.12 if k=='grass' else .2),'lid_'+n,'cap'); blocks.append(p.buffer(.12))
a=np.linspace(0,2*np.pi,40,endpoint=False); hole=rounded(sg.Polygon(np.c_[CLEAR[0]+CLEAR[2]*np.cos(a)*(1+.05*np.sin(3*a)),CLEAR[1]+CLEAR[3]*np.sin(a)*(1+.06*np.cos(2*a+1))]),.2)
put(pad(sg.Polygon([(-6.1,1.0),(-5.2,.62),(-4.0,.55),(-2.6,.75),(-1.5,1.35),(-.62,1.85),(-.25,2.5),(-.35,4.3),(-5.6,4.4),(-6.2,2.6)]),.06,5,hole),'pad1','cap'); put(pad(sg.Polygon([(2.0,2.55),(2.5,2.15),(3.0,2.35),(3.25,2.9),(3.5,3.9),(1.9,4.1),(1.7,3.4)]),.06,7),'pad2','cap'); put(pad(sg.Polygon([(4.75,1.75),(4.6,.8),(5.0,.1),(5.7,-.35),(6.6,-.4),(7.8,-.1),(7.8,.8),(5.6,2.4),(5.0,2.4)]),.07,9),'pad3','cap'); put(pad(sg.Polygon([(-6.6,-1.6),(-5.9,-1.75),(-5.45,-1.2),(-5.4,-.5),(-5.75,.3),(-5.8,1.1),(-6.6,1.2)]),.06,8),'pad4','cap')
# 섬지기가 갇힌 바위
IS=[(8.25,-4.65),(8.6,-5.35),(9.4,-5.55),(10.1,-5.15),(10.25,-4.45),(9.8,-3.95),(9.0,-3.9),(8.45,-4.1)]; g,p=wall(sg.Polygon(IS),.34,rnd,.22); g2=g; put(g,'rock_islet','rock'); put(lid(p,.34,rnd,'cream',T=.08,drip=.12,over=.05),'lid_islet','cap'); islet=p
objs=[o for o in bpy.data.objects if o.type=='MESH']; print('모양',round(time.time()-t0,1),'초',len(objs),flush=True)
bpy.context.view_layer.update(); bvh=scene_bvh(objs); bake_ao(objs,bvh,dist=.6,rays=18); print('그늘',round(time.time()-t0,1),flush=True)
def grab(L):
    P=[];N=[];K=[];I=[];off=0
    for o in L:
        me=o.data; me.calc_loop_triangles(); n=len(me.loops); vi=np.zeros(n,'i4'); me.loops.foreach_get('vertex_index',vi); co=np.zeros(len(me.vertices)*3); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); nr=np.zeros(n*3); me.corner_normals.foreach_get('vector',nr); nr=nr.reshape(-1,3); c=np.zeros(n*4); me.color_attributes['Col'].data.foreach_get('color',c); c=c.reshape(-1,4)
        key=np.c_[vi,np.round(nr*20),np.round(c*200)]; _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); tr=np.zeros(len(me.loop_triangles)*3,'i4'); me.loop_triangles.foreach_get('loops',tr)
        P.append(co[vi[ix]]); N.append(nr[ix]); K.append(c[ix]); I.append(inv[tr]+off); off+=len(ix)
    P,N,K,I=np.concatenate(P),np.concatenate(N),np.concatenate(K),np.concatenate(I); Y=lambda a:np.c_[a[:,0],a[:,2],-a[:,1]]; return Y(P),Y(N),K,I
J={}
for k in ('sand','rock','cap'):
    P,N,K,I=grab([o for o in objs if o['kind']==k]); J['Land_'+k]=enc(P,N,K,I); print(k,'점',len(P),'면',len(I)//3)
# ── 물가까지 거리(물거품)와 걸을 수 있는 곳(막힌 곳까지 거리) ──
X0,X1,Y0,Y1,H=-13,13,-9,5,.05; gx=np.arange(X0,X1,H)+H/2; gy=np.arange(Y0,Y1,H)+H/2; GX,GY=np.meshgrid(gx,gy); xy=np.c_[GX.ravel(),GY.ravel()]; z=height(xy).reshape(GX.shape); pts=shapely.points(xy)
land=(z>SEA)|shapely.contains(islet.buffer(.24),pts).reshape(GX.shape)
for b in blocks: land|=shapely.contains(b,pts).reshape(GX.shape)
d=np.maximum(cv2.GaussianBlur((edt(~land)*H-edt(land)*H).astype('f4'),(0,0),2.2),0); img=np.clip(d/3*255,0,255).astype('u1')[::-1]; ok,b=cv2.imencode('.png',cv2.resize(img,(img.shape[1]//2,img.shape[0]//2),interpolation=cv2.INTER_AREA)); shorePng=base64.b64encode(b).decode()
free=(z>SEA+.02)
for bl in blocks: free&=~shapely.contains(bl.buffer(.05),pts).reshape(GX.shape)
q=((GX-POOL[0])/POOL[2])**2+((GY-POOL[1])/POOL[3])**2; free&=q>1.25; pd,pt=path_t(xy); free&=~((pt.reshape(GX.shape)>1.0)&(pd.reshape(GX.shape)>.62)&(GY>2.2)&(GX>3.0)&(GX<5.4))
sd=np.where(free,edt(free),-edt(~free))*H; w=np.clip(128+sd*100,0,255).astype('u1'); ok,b=cv2.imencode('.png',w[::-1]); walkPng=base64.b64encode(b).decode(); cv2.imwrite('/home/claude/ch1/shots/walk.png',w[::-1])
from mathutils import Vector as Vc
hs=np.array([[ (lambda r: r[0].z if r[0] is not None else -.7)(bvh.ray_cast(Vc((X0+(i+.5)*.1,Y0+(j+.5)*.1,9)),Vc((0,0,-1)))) for i in range(int((X1-X0)/.1))] for j in range(int((9-Y0)/.1))]); H16=base64.b64encode(np.round(hs*1000).astype('<i2').tobytes()).decode()
json.dump({'geo':J,'h':H16,'hn':[hs.shape[1],hs.shape[0]],'box':[X0,X1,Y0,Y1],'sea':SEA,'shore':shorePng,'walk':walkPng},open('/home/claude/ch1/site/data/beach.json','w'),separators=(',',':')); print('beach.json',os.path.getsize('/home/claude/ch1/site/data/beach.json')//1024,'KB',round(time.time()-t0,1),'초')
