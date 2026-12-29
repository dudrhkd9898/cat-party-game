# 받은 장면 그림대로 땅을 빚는 공용 도구(20~23번 그림): 길보다 도톰하게 올라온 풀밭(가장자리가 둥글고, 벼랑 끝에서는 흘러내림), 깎인 바위벽, 윗면 텍스처, 걸을 곳, 심을 것
import re, sys, math, os, io, json, base64, time
src=open('/home/claude/ch1/tools/make_land.py').read(); i=src.index("NAME=sys.argv[-1]"); j=src.index("rnd=Rnd(23); blocks=[]"); _a=sys.argv; sys.argv=['x','play']
exec(src[:i],globals()); exec(src[i:j],globals()); sys.argv=_a; k0=src.index("def grab(L):"); k1=src.index("J={}"); exec(src[k0:k1],globals())
import triangle as _t; from skimage import measure; from scipy.ndimage import gaussian_filter, zoom as _zoom; from PIL import Image; from random import Random; from mathutils import Vector as Vc
def setpal(**k): PAL.update({a:lin(v) for a,v in k.items()})
fb=lambda xy,f,o,s:fbm(np.c_[xy*f,np.full(len(xy),s+.3)],o,s); W01=lambda a,b,x:np.clip((x-a)/(b-a),0,1)
def dense(P,n=240): return spline(P,n)[0]
def dist_line(P,xy): return cKDTree(np.asarray(P)).query(xy)[0]
def band(P,w,xy):      # 굵기가 바뀌는 길. P=[(x,y)…], w=반너비 또는 점마다의 반너비 → 가장자리까지(음수 = 길 안)
    q=np.array(P,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]; n=max(60,int(d[-1]/.05)); s=np.linspace(0,d[-1],n); L=np.c_[sys_ip.PchipInterpolator(d,q[:,0])(s),sys_ip.PchipInterpolator(d,q[:,1])(s)]; ww=np.full(n,float(w)) if np.ndim(w)==0 else np.interp(s,d,w); dd,ii=cKDTree(L).query(xy); return dd-ww[ii]
def oval(x,y,rx,ry,xy): return (np.hypot((xy[:,0]-x)/rx,(xy[:,1]-y)/ry)-1)*min(rx,ry)
def union(L,k=7.): v=np.stack(L); return -np.log(np.exp(-k*np.clip(v,-3,6)).sum(0))/k
def contour(f,box,h=.03,lev=0.,minarea=.03,simp=.006):      # f(xy)<lev 인 곳의 다각형들
    xs=np.arange(box[0],box[1]+h,h); ys=np.arange(box[2],box[3]+h,h); X,Y=np.meshgrid(xs,ys); V=f(np.c_[X.ravel(),Y.ravel()]).reshape(X.shape); V=np.pad(V,1,constant_values=abs(lev)+9); R=[]
    for c in measure.find_contours(V,lev):
        if len(c)<8: continue
        p=sg.Polygon(np.c_[box[0]+(c[:,1]-1)*h,box[2]+(c[:,0]-1)*h]).buffer(0)
        if p.area>minarea: R.append(p)
    R.sort(key=lambda p:-p.area); o=sg.Polygon()
    for p in R: o=o.symmetric_difference(p)
    return o.simplify(simp)
polys=lambda g:[q for q in getattr(g,'geoms',[g]) if q.geom_type=='Polygon' and q.area>.02]
def put(g,name,kind,sharp=None): return g.to_object(name,col,None,kind=kind,sharp=sharp)
def facetn(n,L,seed,cell=.75):      # 테두리를 따라 꺾인 면들: -1~1 의 이어진 꺾은선
    r=np.random.default_rng(seed); m=max(6,int(L/cell)); t=np.sort((np.arange(m)+r.uniform(-.32,.32,m))/m); v=r.uniform(-1,1,m); return np.interp(np.arange(n)/n,np.r_[t[-1]-1,t,t[0]+1],np.r_[v[-1],v,v[0]])
def cliff(poly,z1,z0,seed,name,lean=.16,amp=.13,colf=None,ds=.17,row=.52,r=.07,top=False,sharp=19):      # 깎인 바위벽: z1(위)에서 z0(아래)까지. 줄마다 면이 다름
    zt=z1 if callable(z1) else (lambda xy,v=z1:np.full(len(xy),float(v))); z1=float(zt(np.array(poly.exterior.coords)).max()); H=z1-z0; m=max(1,int(round(H/row))); lv=[]; zz_=lambda info,t:zt(info['Q'])*(1-t)+z0*t
    for a in range(m):
        t0,t1=a/m,(a+1)/m
        for u in (.06,.50,.94): lv.append((t0+(t1-t0)*u,a))
    c=colf or (lambda info,z:PAL['rock'])
    def ring(t,a): return dict(d=lambda s,L,info:lean*t**1.2+amp*(facetn(info['n'],L,seed,.95)*.62+facetn(info['n'],L,seed+1,2.3)*.45+facetn(info['n'],L,seed+a*7+5,.8)*.30)*min(1,.35+t*3)+.012*(a%2),z=lambda s,L,info:zz_(info,t),col=lambda s,L,info:c(info,z1-H*t))
    R=[dict(d=d,z=lambda s,L,info,k=zz:zt(info['Q'])+k,col=lambda s,L,info:c(info,z1)) for d,zz in arc(r,3,0.,0.)]+[ring(t,a) for t,a in lv]+[ring(1.,m-1)]
    g=solid(poly,ds,R,top=dict(z=lambda xy,d:zt(xy),col=PAL['rock']) if top else None,area=.3); return put(g,name,'rock',math.radians(sharp))
def turf(poly,z0,T,seed,name,drop=None,r=.042,ds=.12,area=.05,over=.09,dripk=.24,hill=None,na=5):      # 풀밭 한 판. drop(xy)→0~1 이면 벼랑 끝: 밖으로 나오고 아래로 흘러내림
    dr=(lambda info:np.zeros(info['n'])) if drop is None else (lambda info:drop(info['Q'])); hz=(lambda xy:np.zeros(len(xy))) if hill is None else hill; lo=lambda s,L,info:(lambda w:w*w*(3-2*w))(np.clip((loop_noise(info['n'],max(3.,L/.62),seed=seed)-.32)/.42,0,1))
    def rg(a): return dict(d=lambda s,L,info:over*dr(info)-r+r*math.sin(a),z=lambda s,L,info:z0+hz(info['Q'])+T-r+r*math.cos(a),col=PAL['grass'])
    R=[rg(a) for a in np.linspace(0,math.pi/2,na)]
    R+=[dict(d=lambda s,L,info,q=q:over*dr(info)+q*dr(info),z=lambda s,L,info,t=t:z0+hz(info['Q'])+(T-r)*(1-t)-(.03+dr(info)*(.05+dripk*lo(s,L,info)))*t,col=PAL['grass']) for t,q in (((.45,.012),(.85,.006),(1.,-.022)) if na>3 else ((.6,.012),(1.,-.022)))]+[dict(d=lambda s,L,info:over*dr(info)-.075,z=lambda s,L,info:z0+hz(info['Q'])-.03-dr(info)*(.02+dripk*.8*lo(s,L,info)),col=PAL['grass'])]
    g=solid(poly,ds,R,top=dict(z=lambda xy,d:z0+T+hz(xy)+.030*(fb(xy,.9,2,seed)-.5)*np.clip(d/.4,0,1)+.012*(1-np.exp(-d/.16)),col=PAL['grass'],ease=.05),holes_rings=R,area=area); return put(g,name,'top')
def flat(poly,zf,name,area=.05,ds=.12):      # 얇은 바닥 한 장(길, 돌바닥)
    out=[]
    for n,p in enumerate(polys(poly)): p=sg.polygon.orient(p,1.); out.append(put(solid(p,ds,[dict(d=0.,z=lambda s,L,info:zf(info['Q']),col=PAL['path'])],top=dict(z=lambda xy,d:zf(xy),col=PAL['path'],ease=.01),area=area),f'{name}{n}','top'))
    return out
def bricks(reg,w,h,seed,gap=.045,rnd=.055,wob=.05,to=None,split=.12,minarea=.035,off=(0.,0.)):      # 줄 맞춘 둥근 돌들(그림 21·23의 돌바닥). to = (가로, 줄 방향) 좌표를 땅 좌표로 옮기는 함수
    q=np.random.default_rng(seed); x0,y0,x1,y1=reg if isinstance(reg,(tuple,list)) else reg.bounds; out=[]; y=y0+off[1]-h*.5; ph=q.uniform(0,6.28,99); Yk=lambda k,x:wob*np.sin(np.asarray(x)*1.7+ph[k%99])+wob*.6*np.sin(np.asarray(x)*4.1+ph[(k*7)%99]); k=0
    while y<y1:
        hh=h*q.uniform(.86,1.18); x=x0-w*q.random()+off[0]; tl=q.uniform(-.05,.05)
        while x<x1:
            ww=w*(q.uniform(.62,.82) if q.random()<.3 else q.uniform(.9,1.45)); tr=q.uniform(-.055,.055); a,b=np.linspace(x+tl*.5,x+ww+tr*.5,5),np.linspace(x+ww-tr*.5,x-tl*.5,5); P=[(u,y+float(Yk(k,u))) for u in a]+[(u,y+hh+float(Yk(k+1,u))) for u in b]; G=[sg.Polygon(P)]
            if q.random()<split and hh>.24: m=y+hh*q.uniform(.4,.6); G=[G[0].intersection(sg.box(x-9,y-9,x+9,m)),G[0].intersection(sg.box(x-9,m,x+9,y+9))]
            out+=G; x+=ww; tl=tr
        y+=hh; k+=1
    if to is not None: out=[sg.Polygon(to(np.array(p.segmentize(.12).exterior.coords)[:-1])).buffer(0) for p in out]
    return trim_(out,reg if to is None and not isinstance(reg,(tuple,list)) else None,gap,rnd,minarea)
def trim_(L,reg,gap,rnd,minarea):
    o=[]
    for p in L:
        if reg is not None: p=p.intersection(reg)
        for g in polys(p):
            g=g.buffer(-gap/2-rnd).buffer(rnd,quad_segs=5)
            for u in polys(g):
                if u.area>minarea and u.minimum_rotated_rectangle.area<u.area*1.9: o.append(sg.Polygon(u.exterior))
    return o
def ringstones(cx,cy,r0,r1,n,seed,a0=0.,a1=2*math.pi,ky=1.,gap=.03,rnd=.035,jit=.12):      # 둥글게 두른 돌
    q=np.random.default_rng(seed); e=np.cumsum(np.r_[0,q.uniform(1-jit*2,1+jit*2,n)]); e=a0+(a1-a0)*e/e[-1]; o=[]
    for u,v in zip(e,e[1:]): t=np.linspace(u,v,6); ra,rb=r0*(1+q.uniform(-.012,.012)),r1*(1+q.uniform(-.02,.02)); o.append(sg.Polygon([(cx+ra*math.cos(a),cy+ra*math.sin(a)*ky) for a in t]+[(cx+rb*math.cos(a),cy+rb*math.sin(a)*ky) for a in t[::-1]]))
    return trim_(o,None,gap,rnd,.004)
def stones_mesh(L,zf,h,name,r=.026,ds=.12,jit=.006,seed=0,kind='top',c=None):      # 돌 하나하나를 도톰하게(윗면은 평평하고 가장자리가 둥긂)
    g=Geo(); q=np.random.default_rng(seed)
    for p in L:
        Q,N,s_,L_=ring_sample(sg.polygon.orient(p,1.).exterior.coords,ds); n=len(Q); z=zf(Q); dz=q.uniform(-jit,jit); t=q.uniform(-.012,.012,2); c0_=Q.mean(0); tilt=(Q-c0_)@t; base=None; rr=min(r,math.sqrt(p.area)*.16)
        for k,(d,hh) in enumerate(((0.,-.03),(0.,h*.45),(-rr*.30,h*.86),(-rr,h),(-rr*2.4,h+.003))):
            b=g.add(np.c_[Q+N*d,z+(hh+dz+tilt if k else hh)],[],np.broadcast_to(PAL['path'] if c is None else c,(n,3)))
            if base is not None: g.f+=[(b+i,base+i,base+(i+1)%n,b+(i+1)%n) for i in range(n)]; g.fc+=[None]*n
            base=b
        T_=_t.triangulate(dict(vertices=Q-N*rr*2.4,segments=np.c_[np.arange(n),(np.arange(n)+1)%n]),'pY')['triangles']; g.f+=[tuple(int(base+i) for i in f) for f in T_]; g.fc+=[None]*len(T_)
    return g.to_object(name,col,None,kind=kind,recalc=False)
def stairs(P,w,n,z0,z1,seed,gap=.02,rnd=.05,name='stair',split=2,cols=None):      # 돌계단: 길 P 를 따라 n 칸, 칸마다 돌 split 장. 돌아오는 것 = 윗면에 칠할 다각형들
    L=dense(P,200); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]; t=np.gradient(L,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True); f=lambda u:(np.array([np.interp(u,s,L[:,i]) for i in (0,1)]),np.array([np.interp(u,s,t[:,i]) for i in (0,1)])); q=np.random.default_rng(seed); o=[]; W=w if np.ndim(w) else (w,w)
    for k in range(n):
        a,b=s[-1]*k/n,s[-1]*(k+1)/n; (p0,t0),(p1,t1)=f(a),f(b); w0,w1=[W[0]+(W[1]-W[0])*(k+i)/n for i in (0,1)]; n0,n1=np.array([t0[1],-t0[0]]),np.array([t1[1],-t1[0]]); e=np.sort(np.r_[-1,1,[(2*(i+1)/split-1)+q.uniform(-.22,.22) for i in range(split-1)]]); z=z0+(z1-z0)*(k+1)/n; R=[]
        for u,v in zip(e,e[1:]): R+=trim_([sg.Polygon([p0+n0*w0*u+t0*q.uniform(-.02,.01),p0+n0*w0*v+t0*q.uniform(-.02,.01),p1+n1*w1*v,p1+n1*w1*u])],None,gap,rnd,.01)
        h=(z1-z0)/n+.03
        if cols:      # 옆면이 많이 보이는 계단은 점 색으로(텍스처가 늘어나지 않게)
            for i,u in enumerate(R): m=stones_mesh([u],lambda xy,z=z,h=h:np.full(len(xy),z-h),h,f'{name}{seed}_{k}_{i}',r=.034,jit=.008,seed=seed+k*9+i,kind='cap',c=lin(cols[q.integers(len(cols))])*q.uniform(.96,1.04))
            continue
        stones_mesh(R,lambda xy,z=z,h=h:np.full(len(xy),z-h),h,f'{name}{seed}_{k}',r=.030,jit=.008,seed=seed+k); o+=R
    return o
def boards_mesh(L,z0,h,name,r=.012,jit=.0025,seed=0,kind='top',c=None):      # 귀가 반듯한 널들(윗모서리만 조금 둥긂)
    g=Geo(); q=np.random.default_rng(seed)
    for p in L:
        Q=np.array(sg.polygon.orient(p,1.).exterior.coords)[:-1]; Q=Q[np.linalg.norm(Q-np.roll(Q,1,0),axis=1)>1e-3]; e=np.roll(Q,-1,0)-Q; e/=np.linalg.norm(e,axis=1,keepdims=True); m=np.c_[e[:,1],-e[:,0]]; b=(m+np.roll(m,1,0))/2; N=b/np.maximum((b**2).sum(1,keepdims=True),.35); n=len(Q); dz=q.uniform(-jit,jit); base=None
        for d,z in ((0.,z0-.02),(0.,z0+h-r),(-r*.35,z0+h-r*.30),(-r,z0+h)):
            a=g.add(np.c_[Q+N*d,np.full(n,z+dz)],[],np.broadcast_to(PAL['path'] if c is None else c,(n,3)))
            if base is not None: g.f+=[(a+i,base+i,base+(i+1)%n,a+(i+1)%n) for i in range(n)]; g.fc+=[None]*n
            base=a
        T_=_t.triangulate(dict(vertices=Q-N*r,segments=np.c_[np.arange(n),(np.arange(n)+1)%n]),'pY')['triangles']; g.f+=[tuple(int(base+i) for i in f) for f in T_]; g.fc+=[None]*len(T_)
    return g.to_object(name,col,None,kind=kind,recalc=False)
def chunk(at,L,W,H,seed,name,kind='rock',nu=12,nr=26,cut=10,deep=(.10,.30),c=None,sharp=16):      # 깎인 돌덩이 하나. at(길이쪽 -1~1, 너비쪽, 높이) → 땅 좌표로 옮김. L W H 는 반 크기
    q=np.random.default_rng(seed); t=np.linspace(0,math.pi,nu+1)[:,None]; a=np.linspace(0,2*math.pi,nr+1)[None,:-1]; g=lambda v,p=.62:np.sign(v)*np.abs(v)**p; D=np.stack([np.sin(t)*np.cos(a),np.sin(t)*np.sin(a),np.cos(t)*np.ones_like(a)],-1); D/=np.linalg.norm(D,axis=-1,keepdims=True); N=[(np.eye(3)[i]*s,1.) for i in range(3) for s in (1,-1)]
    for _ in range(cut): v=q.choice([-1,1],3)*q.uniform(.35,1.,3); v*= (np.array([1,1,1]) if q.random()<.45 else np.eye(3)[q.integers(0,3)]*-.75+1); v/=np.linalg.norm(v); N.append((v,np.abs(v).sum()*(1-q.uniform(*deep))))
    v=np.stack([np.maximum(D@n,1e-4)/d for n,d in N]); R=1/(np.log(np.exp(34*v).sum(0))/34); P=D*R[...,None]*np.array([L,W,H]); G=Geo(); rows=[at(P[i]) for i in range(nu+1)]; base=None; cc=PAL['rock'] if c is None else c
    for i,r_ in enumerate(rows):
        b=G.add(r_,[],np.broadcast_to(cc,(nr,3)))
        if base is not None: G.f+=[(base+j,b+j,b+(j+1)%nr,base+(j+1)%nr) for j in range(nr)]; G.fc+=[None]*nr
        base=b
    V=G.verts(); C0=V.mean(0); f=G.f[nr*(nu//2)+3]; n=np.cross(V[f[1]]-V[f[0]],V[f[2]]-V[f[0]])
    if n@(V[list(f)].mean(0)-C0)<0: G.f=[tuple(x[::-1]) for x in G.f]
    return put(G,name,kind,math.radians(sharp))
class Stones:      # 돌바닥을 텍스처에 또렷하게: 돌마다 색이 조금씩 다르고 가장자리가 짙음
    def __init__(s,L,cols,seed=0,joint='#cfb48a',lite='#f3e8d2',dark=1.): s.L=L; s.dk=dark; q=np.random.default_rng(seed); s.c=np.array([lin(cols[i]) for i in q.integers(0,len(cols),len(L))])*q.uniform(.95,1.05,(len(L),1)); s.j=lin(joint); s.lite=lin(lite); s.q=q
    def raster(s,TW,TH,wx,wy,ppm):
        s.m=np.zeros((TH,TW),'i4')
        for i,p in enumerate(s.L): c=np.array(p.exterior.coords); X=np.stack([wx.fwd(c[:,0])*TW-.5,(1-wy.fwd(c[:,1]))*TH-.5],-1); cv2.fillPoly(s.m,[np.round(X*16).astype('i4')],i+1,lineType=cv2.LINE_8,shift=4)
        on=(s.m>0).astype('u1'); s.din=cv2.distanceTransform(on,cv2.DIST_L2,5)/ppm; s.dout=cv2.distanceTransform(1-on,cv2.DIST_L2,5)/ppm; b=cv2.GaussianBlur(np.minimum(s.din,.05).astype('f4'),(0,0),ppm*.010); s.gx=cv2.Sobel(b,cv2.CV_32F,1,0)*ppm/8; s.gy=cv2.Sobel(b,cv2.CV_32F,0,1)*ppm/8; r_=np.random.default_rng(5); nz=lambda f:cv2.resize(r_.standard_normal((int(TH*f)+2,int(TW*f)+2)).astype('f4'),(TW,TH),interpolation=cv2.INTER_CUBIC); s.n=nz(.012)*.6+nz(.045)*.35+nz(.18)*.16
        g=cv2.GaussianBlur(on.astype('f4'),(0,0),ppm*.0035); s.a=np.clip((g-.5)*2.2+.5,0,1)
    def over(s,c,a,b,mask=None):      # c: (칸, 3) 선형 색, 줄 a~b
        m=s.m[a:b].ravel(); di,do=s.din[a:b].ravel(),s.dout[a:b].ravel(); n=s.n[a:b].ravel(); g=(s.gx[a:b]*.55+s.gy[a:b]*.83).ravel(); al=s.a[a:b].ravel(); near=do<.07
        j=1-.42*s.dk*np.exp(-(do/.018)**1.3)*(do>0); c=np.where(near[:,None],c*j[:,None],c); k=s.c[np.maximum(m-1,0)]*(1+.055*n+.0)[:,None]; k=mixc(k,s.lite,np.clip(g*.55,0,1)*np.exp(-(di/.030)**2)*.75); k=k*(1-.30*s.dk*np.clip(-g,0,1)*np.exp(-(di/.032)**2))[:,None]; k=k*(1-.34*s.dk*np.exp(-(di/.009)**1.5))[:,None]; return c*(1-al[:,None])+k*al[:,None]
class Warp:      # 가운데(놀이하는 곳)는 촘촘하게, 바깥은 성기게 텍스처를 나눔
    def __init__(s,X0,X1,a,b,m): s.k=np.array([X0,a,b,X1],float); m=m if np.ndim(m) else (m,m); s.v=np.array([0,m[0],1-m[1],1.])
    def fwd(s,x): return np.interp(x,s.k,s.v)
    def inv(s,u): return np.interp(u,s.v,s.k)
def objs_(): return [o for o in bpy.data.objects if o.type=='MESH']
def finish(NAME,box,inner,paint,fields,walk,SEA,land,plants,obst=(),spots=(),TW=4096,m=(.045,.06),extra=None,ao=.62,open_=0,pond=None,q=(84,88),hmax=9,limY=None,bnd=None,wallk=1.,water=None,shorek=None,stones=None,falls=None,more=None,strata=None,geo_only=False,rings=None):
    """그늘을 굽고, 윗면을 칠하고, 걸을 곳과 높이를 담음. paint(F,xy) → 선형 색, fields(xy) → {이름: 값}(성긴 칸에서 재고 늘림)"""
    t1=time.time(); O=objs_(); bpy.context.view_layer.update(); bv=scene_bvh(O); bake_ao(O,bv,dist=ao,rays=16); print('모양과 그늘',round(time.time()-t0,1),'초',flush=True); J={}
    for k in ('rock','cap'):
        L=[o for o in O if o['kind']==k]
        if L: P,N,K,I=grab(L); J['Land_'+k]=enc(P,N,K,I); print(k,'점',len(P),'면',len(I)//3)
    for o in O:
        if str(o['kind']).startswith('X_'): P,N,K,I=grab([o]); J[o['kind'][2:]]=enc(P,N,K,I)      # 따로 움직이는 것(눈꺼풀 등)
    if 'Land_cap' not in J: z=np.zeros((3,3)); J['Land_cap']=enc(z+np.arange(3)[:,None]*1e-4-9,z+[0,1,0],np.ones((3,4)),np.arange(3))
    P,N,K,I=grab([o for o in O if o['kind']=='top']); X0,X1,Y0,Y1=box; wx,wy=Warp(X0,X1,inner[0],inner[1],m[0]),Warp(Y0,Y1,inner[2],inner[3],m[1]); my=sum(m[1]) if np.ndim(m[1]) else 2*m[1]; TH=int(round(TW*(inner[3]-inner[2])/(1-my)/((inner[1]-inner[0])/(1-2*m[0]))/8)*8); print('텍스처',TW,TH,'· 1m 에',round(TW*(1-2*m[0])/(inner[1]-inner[0])),'점')
    uv=np.c_[wx.fwd(P[:,0]),wy.fwd(-P[:,2])]; S=4; lw,lh=TW//S,TH//S; ux=(np.arange(lw)+.5)/lw; vy=1-(np.arange(lh)+.5)/lh; gx,gy=np.meshgrid(wx.inv(ux),wy.inv(vy)); XY=np.c_[gx.ravel(),gy.ravel()]; F=fields(XY)
    sh=np.ones(len(XY))
    for x,y,r,s_ in spots: d=np.hypot(XY[:,0]-x,XY[:,1]-y); w=d<r+.7; sh[w]*=1-s_*np.exp(-(np.maximum(d[w]-r,0)/.13)**1.25)
    F['_sh']=sh; from scipy.interpolate import LinearNDInterpolator, NearestNDInterpolator
    up_=(N[:,1]>.5)&(K[:,3]>.16); pts=np.c_[P[up_,0],-P[up_,2]]+np.random.default_rng(1).uniform(-1e-5,1e-5,(up_.sum(),2)); zz=P[up_,1]; g=(np.clip(gx,X0+.01,X1-.01),np.clip(gy,Y0+.01,Y1-.01)); cov=np.array([bv.ray_cast(Vc((p_[0],-p_[2],p_[1]+.012)),Vc((0,0,1)),.13)[0] is not None for p_ in P[up_]]); a_=LinearNDInterpolator(pts[~cov],K[up_,3][~cov])(*g); a_=np.nan_to_num(a_,nan=1.); F['_ao']=gaussian_filter(a_,1.2).ravel()
    F={k:cv2.resize(v.reshape(lh,lw).astype('f4'),(TW,TH),interpolation=cv2.INTER_CUBIC) for k,v in F.items()}; ux=(np.arange(TW)+.5)/TW; vy=1-(np.arange(TH)+.5)/TH; gx,gy=wx.inv(ux),wy.inv(vy); C_=np.zeros((TH,TW,3),'f4'); st=[q_ for q_ in (stones if isinstance(stones,(list,tuple)) else [stones]) if q_]; [q_.raster(TW,TH,wx,wy,TW*(1-2*m[0])/(inner[1]-inner[0])) for q_ in st]
    for a in range(0,TH,256):
        b=min(TH,a+256); Gx,Gy=np.meshgrid(gx,gy[a:b]); q_={k:v[a:b].ravel() for k,v in F.items()}; c=paint(q_,np.c_[Gx.ravel(),Gy.ravel()])
        for s0 in st: c=s0.over(c,a,b)
        s_=np.clip(q_['_ao'],0,1)*np.clip(q_['_sh'],0,1); c=c*np.stack([1-.50*(1-s_),1-.62*(1-s_),1-.50*(1-s_)],-1); C_[a:b]=c.reshape(b-a,TW,3)
    C_*=(1+.016*np.random.default_rng(3).standard_normal((TH,TW,1))); s8=lambda c:np.clip(np.where(c<=.0031308,c*12.92,1.055*np.clip(c,1e-9,None)**(1/2.4)-.055)*255,0,255).round().astype('u1'); im=Image.fromarray(s8(C_)); im.save(f'/home/claude/ch1/co/img/fine_{NAME}4.webp',quality=q[0],method=5); im.resize((TW//2,TH//2),3).save(f'/home/claude/ch1/co/img/fine_{NAME}.webp',quality=q[1],method=5)
    sys.path.insert(0,'/home/claude/ch1/tools/fine'); import lib; T=I.reshape(-1,3); G={}
    c=P[T].mean(1)[:,0]; e=np.quantile(c,np.linspace(0,1,(4 if len(T)>40000 else 2)+1)); e[0]-=1; e[-1]+=1      # 화면 밖의 것은 그리지 않도록 세로로 나눔
    for n in range(len(e)-1): k=(c>=e[n])&(c<e[n+1]); u,v=np.unique(T[k],return_inverse=True); G['IsleTop'+(str(n+1) if n else '')]=lib.enc(P[u],N[u],uv[u],v.reshape(-1,3))
    json.dump(G,open(f'/home/claude/ch1/co/data/fine_{NAME}.json','w')); print('윗면 점',len(P),'면',len(T),'그림',os.path.getsize(f'/home/claude/ch1/co/img/fine_{NAME}4.webp')//1024,os.path.getsize(f'/home/claude/ch1/co/img/fine_{NAME}.webp')//1024,'KB',round(time.time()-t0,1),'초',flush=True)
    if geo_only: json.dump({'geo':J,'top':f'fine_{NAME}','plant':plants,**({'strata':strata} if strata else {}),**({'falls':falls} if falls else {}),**(more or {})},open(f'/home/claude/ch1/co/data/{NAME}.json','w'),separators=(',',':')); print(NAME,os.path.getsize(f'/home/claude/ch1/co/data/{NAME}.json')//1024,'KB'); return
    H=.05; bx0,bx1,by0,by1=bnd or (-13,13,-9,8.8); gx=np.arange(bx0,bx1,H)+H/2; gy=np.arange(by0,by1,H)+H/2; GX,GY=np.meshgrid(gx,gy); xy=np.c_[GX.ravel(),GY.ravel()]
    def png_shore(l,k=3.,ring=None):
        d=np.maximum(cv2.GaussianBlur((edt(~l)*H-edt(l)*H).astype('f4'),(0,0),2.2),0); g=np.clip(d/k*255,0,255).astype('u1')[::-1]; f=lambda a:cv2.resize(a,(a.shape[1]//2,a.shape[0]//2),interpolation=cv2.INTER_AREA); g=f(g)
        if ring is not None: e=f(np.clip(ring*255,0,255).astype('u1')[::-1]); g=np.stack([e*0,e,g],-1)      # G = 물에 선 것까지의 거리(1 m 까지)
        return base64.b64encode(cv2.imencode('.png',g)[1]).decode()
    free=walk(xy).reshape(GX.shape).copy()
    for x,y,r in obst: free&=np.hypot(GX-x,GY-y)>r
    sd=np.where(free,edt(free),-edt(~free))*H; w=np.clip(128+sd*100,0,255).astype('u1'); wp=base64.b64encode(cv2.imencode('.png',w[::-1])[1]).decode(); cv2.imwrite(f'/home/claude/ch1/shots/walk_{NAME}.png',w[::-1])
    nx,ny=int(round((bx1-bx0)/.1)),int(round((by1-by0)/.1)); hs=np.array([[(lambda r:r[0].z if r[0] is not None else SEA-.5)(bv.ray_cast(Vc((bx0+(i+.5)*.1,by0+(j+.5)*.1,hmax)),Vc((0,0,-1)))) for i in range(nx)] for j in range(ny)])
    if extra: hs=extra(hs,bx0+(np.arange(nx)+.5)*.1,by0+(np.arange(ny)+.5)*.1)
    H16=base64.b64encode(np.round(hs*1000).astype('<i2').tobytes()).decode(); D={'plant':plants,'top':f'fine_{NAME}','geo':J,'h':H16,'hn':[nx,ny],'box':[bx0,bx1,by0,by1],'sea':SEA,'open':open_,'shore':png_shore(land(xy).reshape(GX.shape),3.,None if rings is None else rings(xy).reshape(GX.shape)),'walk':wp}
    if rings is not None: D['rings']=1
    if water: D['water']=water
    if falls: D['falls']=falls
    if more: D.update(more)
    if strata: D['strata']=strata
    if shorek: D['shoreK']=shorek
    if pond: D['pond']=[{'y':y,'at':at_,'r':r,'shore':png_shore(f(xy).reshape(GX.shape),k)} for y,at_,r,f,k,*_ in (pond if isinstance(pond,list) else [pond])]; [D['pond'][i].update(q_[5]) for i,q_ in enumerate(pond if isinstance(pond,list) else [pond]) if len(q_)>5]
    json.dump(D,open(f'/home/claude/ch1/co/data/{NAME}.json','w'),separators=(',',':')); print(NAME,os.path.getsize(f'/home/claude/ch1/co/data/{NAME}.json')//1024,'KB · 심음',{k:len(v) for k,v in plants.items()},round(time.time()-t0,1),'초'); return hs
