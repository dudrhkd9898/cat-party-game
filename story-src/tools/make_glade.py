# 2챕터 숲 어귀(2026-12-28 밤): 해변에서 올라온 길, 앞을 감아 도는 강, 창고 지을 흙 마당, 깊은 숲으로 가는 길. 냥봉섬의 빚기 도구 clay.py 를 그대로 씀. 좌표 X 오른쪽 · Y 뒤 · Z 위, m, 고양이 키 0.5m
import sys, os, math, json, base64, io, time
sys.path.insert(0,'/home/claude/dudrhkd9898/cat-party-game/pixel-quilt/tools/maps'); sys.path.insert(0,'/home/claude/ch1/tools')
import numpy as np, bpy, cv2, shapely, shapely.geometry as sg
from scipy.ndimage import distance_transform_edt as edt
from clay import *
from pack import enc
t0=time.time(); bpy.ops.wm.read_factory_settings(use_empty=True)
PAL={k:lin(v) for k,v in dict(rock='#ab939c',cream='#fff0dc',cream_low='#ecd3bd',grass='#c3c86a',grass_d='#a9b95c',rim='#dde08c',rim_low='#93a052',sand='#f7e6c8',sand_d='#f0d8ae',wet='#dfc193',under='#d3bb90',dirt='#d9ab78',dirt_l='#e8c593',path='#f0d6aa',stone='#cdb6b8').items()}
SEA=-.14
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# ── 강 ──
import scipy.interpolate as sys_ip
def spline(P,n=240):
    P=np.array(P,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; t=np.linspace(0,d[-1],n); return np.c_[sys_ip.PchipInterpolator(d,P[:,0])(t),sys_ip.PchipInterpolator(d,P[:,1])(t)],t
RIVER=spline([(-6.5,10),(-6.3,6),(-6.25,3.2),(-6.15,.8),(-5.7,-1.4),(-4.5,-3.1),(-2.4,-4.05),(.4,-4.35),(3.4,-4.45),(6.2,-5.0),(9.5,-5.9),(15,-6.6)])
PATHS=[spline([(13.5,-2.3),(9.5,-2.0),(6.8,-1.95),(4.7,-1.6),(2.6,-1.35),(.4,-.95),(-1.4,-.55),(-2.9,.35),(-3.55,1.6),(-3.65,2.9),(-3.35,4.3),(-2.95,5.8),(-2.75,9.5)]),spline([(.2,-.95),(-.2,.1),(-.5,1.0)])]
DEEP=spline([(-3.62,2.7),(-3.35,4.3),(-2.95,5.8),(-2.75,9.5)])
from scipy.spatial import cKDTree
def near(L,xy): return cKDTree(L[0]).query(xy)[0]
def along(L,xy): i=cKDTree(L[0]).query(xy)[1]; return L[1][i]
YARD=(-.55,1.95,2.05,1.35)
def half(xy): return .62+.10*np.sin(along(RIVER,xy)*1.3)+.35*sm(17,24,along(RIVER,xy))
def height(xy):
    n=fbm(np.c_[xy*.45,np.full(len(xy),1.7)],2,3); d=near(RIVER,xy)-half(xy); z=.10*(n-.5)*sm(.4,1.6,d)
    z=np.where(d<.55,z*sm(0,.55,d)-.62*(1-sm(-.42,.55,d))**1.4,z); up=1.0*sm(.6,5.5,along(DEEP,xy)); q=near(DEEP,xy); z=np.where(q<1.3,np.maximum(z,up*(1-sm(.72,1.3,q))),z)
    y=np.sqrt(((xy[:,0]-YARD[0])/YARD[2])**2+((xy[:,1]-YARD[1])/YARD[3])**2); m=np.hypot(xy[:,0]-2.1,xy[:,1]-.1); f=np.maximum(1-sm(.85,1.25,y),1-sm(.9,1.5,m)); return z*(1-f)+.0*f
def sandcol(xy,z):
    n=fbm(np.c_[xy*.7,np.full(len(xy),3.3)],3,21); n2=fbm(np.c_[xy*1.6,np.full(len(xy),7.3)],2,9); c=mixc(PAL['grass'],PAL['grass_d'],np.clip((n-.42)*3,0,1)*.85); c=mixc(c,PAL['rim'],np.clip((n2-.60)*5,0,1)*.5)
    p=np.minimum(near(PATHS[0],xy),near(PATHS[1],xy)+.08)+(n2-.5)*.34; e=1-sm(.38,.60,p); c=mixc(c,PAL['rim'],(1-sm(.54,.74,p))*.8); c=mixc(c,mixc(PAL['path'],PAL['dirt_l'],np.clip((n-.4)*3,0,1)),e)
    q=np.sqrt(((xy[:,0]-YARD[0])/YARD[2])**2+((xy[:,1]-YARD[1])/YARD[3])**2)+(n2-.5)*.30; c=mixc(c,PAL['rim'],(1-sm(1.0,1.12,q))*.8); c=mixc(c,mixc(PAL['dirt'],PAL['dirt_l'],np.clip((n-.4)*3,0,1)),1-sm(.90,1.02,q))
    d=near(RIVER,xy)-half(xy)+(n2-.5)*.22; c=mixc(c,PAL['sand_d'],1-sm(.24,.36,d)); c=mixc(c,PAL['wet'],1-sm(.02,.18,d)); return mixc(c,PAL['under'],1-sm(-.45,-.05,d))
col=bpy.context.scene.collection
def ground():
    xs=np.concatenate([np.arange(-13,-7.2,.3),np.arange(-7.2,8,.115),np.arange(8,13.01,.3)]); ys=np.concatenate([np.arange(-9,-5.4,.3),np.arange(-5.4,4.4,.115),np.arange(4.4,8.9,.24)]); X,Y=np.meshgrid(xs,ys,indexing='ij'); xy=np.c_[X.ravel(),Y.ravel()]; z=height(xy); g=Geo(); nx,ny=len(xs),len(ys)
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
S=[('L1',[(-13,-4.2),(-8.0,-4.0),(-7.45,-2.2),(-7.75,-.4),(-7.6,1.6),(-7.75,3.6),(-7.5,9),(-13,9)],1.15,'grass'),('L2',[(-13,1.2),(-8.7,1.6),(-8.4,3.6),(-8.2,9),(-13,9)],2.2,'grass'),
   ('B1',[(-5.25,3.35),(-4.75,3.05),(-4.55,4.2),(-4.15,5.7),(-3.95,9),(-5.5,9)],1.35,'grass'),('B2',[(-2.55,3.95),(-1.6,3.62),(.4,3.55),(1.7,3.62),(2.35,4.1),(2.5,9),(-1.75,9),(-2.05,5.6)],1.55,'grass'),('B3',[(2.0,4.0),(2.9,3.25),(4.4,2.95),(5.7,3.05),(6.5,3.8),(6.6,9),(2.0,9)],.95,'grass'),
   ('PA',[(-12.4,4.8),(-10.6,4.4),(-9.3,5.0),(-9.1,9),(-12.6,9)],4.0,'cream'),('PB',[(.2,5.3),(1.6,4.95),(3.0,5.4),(3.2,9),(0,9)],3.4,'cream'),
   ('R1',[(6.5,1.5),(7.2,.75),(8.6,.35),(13,.3),(13,9),(6.2,9),(6.15,3.0)],.85,'grass'),('R2',[(8.6,2.6),(10,2.2),(13,2.2),(13,9),(8.2,9),(8.1,4.4)],1.7,'grass'),('R3',[(8.4,-3.55),(9.6,-3.7),(13,-3.6),(13,-5.0),(9.6,-4.9)],.5,'grass')]
rnd=Rnd(23); blocks=[]
def put(g,name,kind): return g.to_object(name,col,None,kind=kind)
ground()
for n,pts,h,k in S:
    g,p=wall(sg.Polygon(pts),h,rnd,.12 if h<3 else .34); put(g,'rock_'+n,'rock'); put(lid(p,h,rnd,k,drip=.16 if k=='grass' else .55,T=.12 if k=='grass' else .2),'lid_'+n,'cap'); blocks.append(p.buffer(.12))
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
X0,X1,Y0,Y1,H=-13,13,-9,8.8,.05; gx=np.arange(X0,X1,H)+H/2; gy=np.arange(Y0,Y1,H)+H/2; GX,GY=np.meshgrid(gx,gy); xy=np.c_[GX.ravel(),GY.ravel()]; z=height(xy).reshape(GX.shape); pts=shapely.points(xy)
land=(z>SEA)
for b in blocks: land|=shapely.contains(b,pts).reshape(GX.shape)
d=np.maximum(cv2.GaussianBlur((edt(~land)*H-edt(land)*H).astype('f4'),(0,0),2.2),0); img=np.clip(d/3*255,0,255).astype('u1')[::-1]; ok,b=cv2.imencode('.png',cv2.resize(img,(img.shape[1]//2,img.shape[0]//2),interpolation=cv2.INTER_AREA)); shorePng=base64.b64encode(b).decode()
free=(z>SEA+.02)
for bl in blocks: free&=~shapely.contains(bl.buffer(.05),pts).reshape(GX.shape)
dp=near(DEEP,xy).reshape(GX.shape); free&=~((GY>2.9)&(dp>.60)&(GX<-2.4)&(GX>-5)); free&=(GX<6.6)&(GY>-3.6)
sd=np.where(free,edt(free),-edt(~free))*H; w=np.clip(128+sd*100,0,255).astype('u1'); ok,b=cv2.imencode('.png',w[::-1]); walkPng=base64.b64encode(b).decode(); cv2.imwrite('/home/claude/ch1/shots/walk2.png',w[::-1])
from mathutils import Vector as Vc
hs=np.array([[ (lambda r: r[0].z if r[0] is not None else -.7)(bvh.ray_cast(Vc((X0+(i+.5)*.1,Y0+(j+.5)*.1,9)),Vc((0,0,-1)))) for i in range(int((X1-X0)/.1))] for j in range(int((9-Y0)/.1))]); H16=base64.b64encode(np.round(hs*1000).astype('<i2').tobytes()).decode()
json.dump({'geo':J,'h':H16,'hn':[hs.shape[1],hs.shape[0]],'box':[X0,X1,Y0,Y1],'sea':SEA,'shore':shorePng,'walk':walkPng},open('/home/claude/ch1/co/data/glade.json','w'),separators=(',',':')); print('glade.json',os.path.getsize('/home/claude/ch1/co/data/glade.json')//1024,'KB',round(time.time()-t0,1),'초')
