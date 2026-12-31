# 가구와 텐트를 또렷하게: 부품(격자)마다 따로 만들고, 텍스처 한 장에 자리를 나눠 칠함. x 오른쪽 · y 위 · z 앞, 바닥 y=0, 한 칸 .42m
import sys; sys.path.insert(0,'/home/claude/ch1/tools/fine'); from lib import *; import math, os, time, zlib
from PIL import Image
pi=np.pi; A3=lambda *v:np.array(v,float); WB=np.array([.985,1.0,1.025]); KIND=dict(cloth=0,metal=1,wood=2,clay=3,lamp=4,glass=5)
_R={}
def pick(n,x,y,r=5,gain=1.02,sat=1.10):      # 받은 그림 n 의 (x,y) 둘레 가운데 색
    i=_R.setdefault(n,np.asarray(Image.open(f'/home/claude/ch1/ref2/{n}.png').convert('RGB')).astype(float)); m=np.median(i[y-r:y+r+1,x-r:x+r+1].reshape(-1,3),0)*gain; g=m@[.299,.587,.114]; return np.clip(g+(m-g)*sat,0,255)
def hexc(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16) for i in (0,2,4)],float)
def tone(m,deep=.50,lite=.55):      # 가운데 색 → 어두움~밝음. 어두운 쪽은 따뜻하고 짙게
    m=hexc(m) if isinstance(m,str) else np.array(m,float); d=m*np.array([deep*1.04,deep*.94,deep*.92])+np.array([8,3,8]); l=m+(np.array([255,252,244])-m)*lite*.8; return [(0,d),(.35,d+(m-d)*.62),(.62,m),(1,l)]
# ── 모양 ──
class Part:
    def __init__(s,P,col='#cccccc',kind='clay',wrap=(0,0),paint=None,den=1.,out=None,name='',ao=1.,flip=None,two=False): s.P=np.asarray(P,float); s.col=col; s.kind=kind; s.wrap=wrap; s.paint=paint; s.den=den; s.out=out; s.M=[np.eye(4)]; s.ao=ao; s.flip=flip; s.name=name; s.uvp=None; s.wb=None; s.tri=None; s.hide=True
    def at(s,*Ms): s.M=[np.asarray(m,float) for m in Ms]; return s
    def nor(s):
        P=s.P; pad=P
        if s.wrap[0]: pad=np.concatenate([pad[-2:-1],pad,pad[1:2]],0)
        if s.wrap[1]: pad=np.concatenate([pad[:,-2:-1],pad,pad[:,1:2]],1)
        a=np.gradient(pad,axis=0); b=np.gradient(pad,axis=1); n=np.cross(a,b); l=np.linalg.norm(n,axis=-1,keepdims=True); n=n/np.maximum(l,1e-12)
        if s.wrap[0]: n=n[1:-1]
        if s.wrap[1]: n=n[:,1:-1]
        l=np.linalg.norm(n,axis=-1)
        for _ in range(4):      # 한 줄로 모인 곳의 방향은 이웃에서
            z=np.linalg.norm(n,axis=-1)<.5
            if not z.any(): break
            m=np.zeros_like(n)
            for ax in (0,1):
                for sh in (1,-1): m+=np.roll(np.where(z[...,None],0,n),sh,axis=ax)
            n=np.where(z[...,None],nrm(m),n)
        for ax in (0,1):
            for e,i in ((0,1),(-1,-2)):
                L=np.take(P,e,axis=ax)
                if np.ptp(L,axis=0).max()<1e-7: m=nrm(np.take(n,i,axis=ax).mean(0)); (n.__setitem__((e,slice(None)),m) if ax==0 else n.__setitem__((slice(None),e),m))
        f=s.flip
        if f is None: o=s.out if s.out is not None else P-(P.reshape(-1,3).min(0)+P.reshape(-1,3).max(0))/2; f=(n*o).sum()<0
        s.fl=bool(f); return -n if f else n
def T(x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1): 
    cx,sx,cy,sy,cz,sz=[f(a) for a in np.radians([rx,ry,rz]) for f in (np.cos,np.sin)]; R=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])@np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]]); M=np.eye(4); M[:3,:3]=R*(np.array(s) if np.ndim(s) else s); M[:3,3]=(x,y,z); return M
def spline(pts,n): p=np.array(pts,float); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; return CubicSpline(s/s[-1],p)(np.linspace(0,1,n) if np.ndim(n)==0 else np.asarray(n))
def frames(path,up): t=nrm(np.gradient(path,axis=0)); a=nrm(np.cross(np.asarray(up,float)[None],t)); return t,a,np.cross(t,a)
def loft(path,loops,up=(0,1,.001),cap=.6,closed=False):      # 길을 따라 단면(k,2)을 옮김. 양 끝은 둥글게 막음
    p=np.asarray(path,float); t,a,b=frames(p,up); L=np.asarray(loops,float); L=np.broadcast_to(L,(len(p),)+L.shape[-2:]) if L.ndim==2 else L; P=p[:,None]+L[...,0:1]*a[:,None]+L[...,1:2]*b[:,None]
    if closed or not cap: return P
    r=lambda k:np.abs(L[k]).max()*cap; e=lambda k,tt,sg:[p[k]+(P[k]-p[k])*q+tt*sg*r(k)*h for q,h in ((0,.42),(.62,.36),(.90,.17))]; return np.concatenate([np.stack(e(0,t[0],-1)),P,np.stack(e(-1,t[-1],1)[::-1])])
def circ(r,n=12): a=np.linspace(0,2*pi,n+1); return np.stack([np.cos(a)*r,np.sin(a)*r],-1)
def rrect(w,h,r,k=2):      # 모서리 둥근 네모(너비, 높이)
    r=min(r,w/2-1e-5,h/2-1e-5); o=[]
    for cx,cy,a0 in ((w/2-r,h/2-r,0),(-w/2+r,h/2-r,pi/2),(-w/2+r,-h/2+r,pi),(w/2-r,-h/2+r,1.5*pi)): o+=[(cx+r*math.cos(a0+q*pi/2/k),cy+r*math.sin(a0+q*pi/2/k)) for q in range(k+1)]
    return np.array(o+[o[0]])
def rod(pts,r,col,kind='wood',n=None,nr=10,up=(0,1,.001),cap=.6,**k):     # 둥근 막대, r 은 수 또는 굵기 목록
    p=np.array(pts,float); p=p if n is None else spline(p,n); r=np.interp(np.linspace(0,1,len(p)),np.linspace(0,1,len(r)),r) if np.ndim(r) else np.full(len(p),r); return Part(loft(p,circ(1,nr)[None]*r[:,None,None],up,cap),col,kind,(0,1),**k)
def beam(a,b,w,h,r,col,kind='wood',up=(0,1,.001),mid=1,**k):       # 네모난 각재 a→b
    p=np.linspace(A3(*a),A3(*b),mid+1); t=nrm(p[-1]-p[0]); q=np.concatenate([[p[0]+t*0,p[0]+t*r],p[1:-1],[p[-1]-t*r,p[-1]]]); L=rrect(w,h,r); s=np.array([1-r*.62/min(w,h)*2*.5]+[1]*(len(q)-2)+[1-r*.62/min(w,h)*2*.5]); LL=np.stack([np.stack([L[:,0]*(1-(1-x)*min(w,h)/w),L[:,1]*(1-(1-x)*min(w,h)/h)],-1) for x in s]); P=loft(q,LL,up,0); e=lambda k,sg:[q[k]+(P[k]-q[k])*z+t*sg*r*.0 for z in (0,.5,.9)]; return Part(np.concatenate([np.stack(e(0,-1)),P,np.stack(e(-1,1)[::-1])]),col,kind,(0,1),**k)
def box(c,s,r,col,kind='wood',ax=0,**k):      # 가운데 c, 크기 s, 긴 쪽 축 ax
    c=A3(*c); d=np.zeros(3); d[ax]=s[ax]/2; o=[i for i in (0,1,2) if i!=ax]; up=(0,1,.0001) if ax!=1 else (0,0.0001,1); w,h=(s[2],s[1]) if ax==0 else (s[0],s[1]) if ax==2 else (s[0],s[2]); return beam(c-d,c+d,w,h,r,col,kind,up,**k)
def lathe(prof,c=(0,0,0),nr=20,col='#ccc',kind='clay',bump=None,round_=0,**k):     # (반지름, 높이) 아래에서 위로
    p=np.array(prof,float); 
    if round_: p=spline(p,round_)
    a=np.linspace(0,2*pi,nr+1); r=p[:,0:1]*np.ones(nr+1); y=p[:,1:2]*np.ones(nr+1)
    if bump is not None: r=r*bump(a[None],np.linspace(0,1,len(p))[:,None])
    P=np.stack([c[0]+r*np.sin(a),c[1]+y,c[2]+r*np.cos(a)],-1); n0=P-np.array(c); d=np.gradient(p,axis=0); out=np.stack([d[:,1:2]*np.sin(a),-d[:,0:1]*np.ones(nr+1),d[:,1:2]*np.cos(a)],-1); return Part(P,col,kind,(0,1),out=out,**k)
def ell(c,r,col,kind='clay',nu=12,nr=18,f=None,pw=1.,**k):      # 타원 덩어리. pw<1 이면 네모지게
    t=np.linspace(0,pi,nu+1)[:,None]; a=np.linspace(0,2*pi,nr+1)[None]; g=lambda v:np.sign(v)*np.abs(v)**pw; D=np.stack([g(np.sin(t))*g(np.sin(a)),-g(np.cos(t))*np.ones_like(a),g(np.sin(t))*g(np.cos(a))],-1); D=D*(1 if f is None else f(np.stack([np.sin(t)*np.sin(a),-np.cos(t)*np.ones_like(a),np.sin(t)*np.cos(a)],-1))[...,None]); return Part(A3(*c)+D*np.array(r,float),col,kind,(0,1),out=D,**k)
def poly(pts,n=48,close=True):      # 부드럽게 이은 닫힌 테두리
    p=np.array(pts+[pts[0]],float); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; return CubicSpline(s/s[-1],p,bc_type='periodic')(np.linspace(0,1,n+1))
def slab(o,h,c=(0,0,0),col='#ccc',kind='cloth',edge=.5,dome=0.,cen=None,rings=3,top=None,plane='xz',back=True,**k):     # 테두리 o (n+1,2) 를 두께 h 의 도톰한 판으로. dome 가운데가 더 솟는 높이
    o=np.asarray(o,float); q=np.array(cen) if cen is not None else o[:-1].mean(0); R=np.linalg.norm(o-q,axis=1).mean(); e=h*edge; rr=list(np.linspace(0,1,rings+1)[:-1])+[1.]; X=[];Y=[];Z_=[]; inner=1-e/R; dr=(o-q)/np.maximum(np.linalg.norm(o-q,axis=1,keepdims=True),1e-9)
    for s in rr: X.append(q+(o-q)*s*inner); Z_.append(X[-1]); Y.append(np.full(len(o),h/2+dome*(1-s**2)))
    for a in (36,72,108,150): X.append(q+(o-q)*(inner+e/R*math.sin(math.radians(a)))); Y.append(np.full(len(o),h/2*math.cos(math.radians(a)))); Z_.append(q+(o-q)*inner+dr*math.radians(a)*(e+h/2)/2)
    if back:
        for s in (1,.0): X.append(q+(o-q)*s*inner); Y.append(np.full(len(o),-h/2)); Z_.append(Z_[-1]+dr*.002)
    X=np.stack(X); Y=np.stack(Y)
    if top is not None: Y=Y+top(X[...,0],X[...,1])
    P=np.stack([X[...,0],Y,-X[...,1]],-1) if plane=='xz' else np.stack([X[...,0],X[...,1],Y],-1); out=np.zeros(P.shape); (out.__setitem__((slice(0,rings),slice(None),1),1) if plane=='xz' else out.__setitem__((slice(0,rings),slice(None),2),1)); r_=Part(P+A3(*c),col,kind,(0,1),out=out,**k); r_.uvp=np.stack(Z_); return r_
def thick(P,t,col,kind='cloth',back=.35,**k):      # 얇은 천(nu,nw) 에 두께를 줌: w 를 앞→가장자리→뒤→가장자리로 한 바퀴
    P=np.asarray(P,float); a=np.gradient(P,axis=0); b=np.gradient(P,axis=1); n=nrm(np.cross(a,b)); d=nrm(b); h=t/2; F=P+n*h; Bk=P-n*h; m=1; rim=lambda j,s:[P[:,j]+n[:,j]*h*math.cos(math.radians(x))+d[:,j]*s*h*math.sin(math.radians(x)) for x in ((45,90,135) if s>0 else (135,90,45))]
    L=[F[:,j] for j in range(P.shape[1])]+rim(-1,1)+[Bk[:,j] for j in range(P.shape[1])[::-1]]+rim(0,-1); L.append(L[0]); G=np.stack(L,1); c0,c1=G[0].mean(0),G[-1].mean(0); u0,u1=nrm(P[0]-P[1]).mean(0),nrm(P[-1]-P[-2]).mean(0); mid0=np.concatenate([P[0],P[0][-1:].repeat(3,0),P[0][::-1],P[0][:1].repeat(4,0)]); mid1=np.concatenate([P[-1],P[-1][-1:].repeat(3,0),P[-1][::-1],P[-1][:1].repeat(4,0)])
    G=np.concatenate([(mid0+u0*h*.9)[None],(mid0+(G[0]-mid0)*.7+u0*h*.6)[None],G,(mid1+(G[-1]-mid1)*.7+u1*h*.6)[None],(mid1+u1*h*.9)[None]]); out=np.zeros(G.shape); nw=P.shape[1]; out[2:-2,:nw]=n; r_=Part(G,col,kind,(0,1),out=out,**k); r_.wb=np.r_[np.ones(nw+2),np.full(G.shape[1]-1-nw-2,back)]; return r_
# ── 칠하기 ── paint(c) 의 c: a,b (0~1), P, N, ao, 크기, rnd → t(0~1) 또는 색
class C: pass
def grain(c,cells=(3,40),amp=.05,seed=0):       # 한 방향으로 흐르는 결
    r=np.random.default_rng(seed+c.id); g=gaussian_filter(r.standard_normal(c.a.shape),(cells[0]/3,cells[1]/3),mode='wrap'); return amp*g/max(g.std(),1e-6)
def wood(k=1.,rings=6):       # a 를 따라 흐르는 나뭇결 + 짙은 줄 몇 개
    def f(c):
        r=np.random.default_rng(11+c.id); L=c.a*c.la; W=c.b*c.lb; t=.62+grain(c,(2.2,60),.030*k)+.030*k*np.sin(L*5+W*30+c.id)
        for i in range(rings): c0=r.random()*c.lb; q=W-c0-.010*np.sin(L*(6+3*r.random())+i)-.004*np.sin(L*23+i); t=t-.13*k*np.exp(-(q/.0022)**2)*sm(0,.05,L-r.random()*c.la*.5)-.05*k*np.exp(-(q/.007)**2)
        return t
    return f
def felt(amp=.030):      # 보송한 천
    def f(c): r=np.random.default_rng(5+c.id); n=r.standard_normal(c.a.shape); return .64+amp*.55*gaussian_filter(n,1.1,mode='wrap')/ .25+amp*.8*(lambda g:g/g.std())(gaussian_filter(n,7,mode='wrap'))
    return f
def plain(c): r=np.random.default_rng(5+c.id); return .64+.018*(lambda g:g/max(g.std(),1e-6))(gaussian_filter(r.standard_normal(c.a.shape),14,mode=('wrap','nearest')))
def cat(t,mask,R1,R2): return ramp(t,R1)*(1-mask[...,None])+ramp(t,R2)*mask[...,None]     # 두 색을 또렷이 나눔
soft=lambda x,w:np.clip(x/w+.5,0,1)      # 또렷하되 계단 없는 경계 (w 는 폭)
# ── 물건 하나 = 부품들 → 모양과 텍스처 자리 ──
class Item:
    def __init__(s,name): s.name=name; s.parts=[]
    def add(s,*P): s.parts+=[p for q in P for p in (q if isinstance(q,(list,tuple)) else [q])]; return s
def xf(M,P,vec=False): R=P@M[:3,:3].T; return R if vec else R+M[:3,3]
def planar(p,lo,sp,c):      # 펼친 자리에서 점마다의 값을 이어 냄
    from scipy.interpolate import LinearNDInterpolator, NearestNDInterpolator; from scipy.spatial import Delaunay
    q=p.uvp.reshape(-1,2)+np.random.default_rng(1).uniform(-1e-7,1e-7,(p.uvp.size//2,2)); D=Delaunay(q); X=np.stack([lo[0]+c.a*sp[0],lo[1]+c.b*sp[1]],-1)
    def mc(V,o=1): v=LinearNDInterpolator(D,V.reshape(-1))(X); m=np.isnan(v); v[m]=NearestNDInterpolator(q,V.reshape(-1))(X[m]) if m.any() else 0; return v
    return mc
def bake(items,out,W=2048,H=2048,den=520,ground=True,extra=None,q=90,only=None,verbose=0):
    t0=time.time(); R=[]; n=0
    for it in items:
        for p in it.parts:
            p.N=p.nor(); la=np.linalg.norm(np.diff(p.P,axis=0),axis=-1).sum(0).max(); lb=np.linalg.norm(np.diff(p.P,axis=1),axis=-1).sum(1).max(); sc=np.cbrt(abs(np.linalg.det(p.M[0][:3,:3]))); p.la,p.lb=la*sc,lb*sc; p.id=n; n+=1; d=den*p.den
            if p.uvp is None:      # 줄 사이의 실제 길이만큼 자리를 줌
                ga=np.linalg.norm(np.diff(p.P,axis=0),axis=-1); gb=np.linalg.norm(np.diff(p.P,axis=1),axis=-1); ga=np.sort(ga,axis=1)[:,-max(1,ga.shape[1]//3):].mean(1); gb=np.sort(gb,axis=0)[-max(1,gb.shape[0]//3):].mean(0); gb=gb*(1 if p.wb is None else p.wb)
                ga=np.maximum(ga,1.3/d/sc); gb=np.maximum(gb,1.3/d/sc); p.am=np.r_[0,np.cumsum(ga)]; p.bm=np.r_[0,np.cumsum(gb)]; p.la,p.lb=p.am[-1]*sc,p.bm[-1]*sc; p.am/=p.am[-1]; p.bm/=p.bm[-1]
            if p.uvp is not None: p.la,p.lb=np.ptp(p.uvp.reshape(-1,2),axis=0)*sc
            p.tw,p.th=max(8,int(p.la*d)),max(8,int(p.lb*d)); p.tw=min(p.tw,W-12); p.th=min(p.th,W-12); p.it=it
            R.append(p)
    # 자리 나누기(키 큰 것부터 선반에)
    pad=3; order=sorted(R,key=lambda p:-min(p.th,p.tw)); x=y=h=0
    for p in order:
        p.rot=p.th>p.tw; w,hh=(p.th,p.tw) if p.rot else (p.tw,p.th)
        if x+w+2*pad>W: x=0; y+=h; h=0
        p.x,p.y,p.w,p.h=x+pad,y+pad,w,hh; x+=w+2*pad; h=max(h,hh+2*pad)
    used=y+h; top=sorted(R,key=lambda p:-p.tw*p.th)[:10]
    if verbose: print('자리를 많이 쓰는 것',[(p.it.name,p.it.parts.index(p),round(p.tw*p.th/1e4)) for p in top])
    print(f'{len(R)}부품, 쓴 높이 {used}/{H}',flush=True)
    if used>H: return bake(items,out,W,H,den*math.sqrt(H/used)*.985,ground,extra,q,only)
    img=np.full((H,W,3),190.); J={}
    for it in items:
        occ=[]; nr=[]
        for p in it.parts:
            p.F=faces(p.P.shape[0],p.P.shape[1],p.fl); a=p.P.reshape(-1,3)[p.F]; ok=(np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1)>1e-12); p.F=p.F[ok]; p.V=p.P.reshape(-1,3) if p.tri is None else p.tri[0]; p.F=p.F if p.tri is None else p.tri[1]
            if p.kind!='glass' and p.hide: occ+=[(xf(M,p.V),p.F) for M in p.M]
        if ground: g=3.; occ.append((np.array([[-g,-.0005,-g],[g,-.0005,-g],[g,-.0005,g],[-g,-.0005,g]]),np.array([[0,2,1],[0,3,2]])))
        TT=bvh(occ); G={0:[],1:[]}
        for p in it.parts:
            nu,nw=p.P.shape[:2]; M0=p.M[0]; cu=min(26,max(4,nu)); cw=min(22,max(4,nw)); cu,cw=(getattr(p,'aog',None) or (cu,cw)); ii,jj=np.meshgrid(np.linspace(0,nu-1,cu),np.linspace(0,nw-1,cw),indexing='ij'); sP=np.stack([map_coordinates(p.P[...,k],[ii,jj],order=1) for k in range(3)],-1); sN=nrm(np.stack([map_coordinates(p.N[...,k],[ii,jj],order=1) for k in range(3)],-1))
            sz=max(.05,min(.22,np.ptp(np.concatenate([o[0] for o in occ[:len(occ)-(1 if ground else 0)]]) if len(occ)>1 else p.P.reshape(-1,3),axis=0).max()*.45)); ao=np.ones((cu,cw)) if not p.ao or p.kind=='glass' else occl(TT,xf(M0,sP.reshape(-1,3)),nrm(xf(M0,sN.reshape(-1,3),1)),far=sz,n=36,lift=.0022).reshape(cu,cw)
            c=C(); c.id=zlib.crc32((it.name+str(it.parts.index(p))).encode())%9973; c.la,c.lb=p.la,p.lb; tx,ty=p.tw,p.th; a=(np.arange(tx)+.5)/tx; b=(np.arange(ty)+.5)/ty; c.a,c.b=np.meshgrid(a,b,indexing='xy'); I,Jx=(c.a*(nu-1),c.b*(nw-1)) if p.uvp is not None else (np.interp(c.a,p.am,np.arange(nu)),np.interp(c.b,p.bm,np.arange(nw))); mc=lambda V,o=1:map_coordinates(V,[I,Jx],order=o,mode='nearest')
            if p.uvp is not None:
                lo=p.uvp.reshape(-1,2).min(0); sp=np.ptp(p.uvp.reshape(-1,2),axis=0); mc=planar(p,lo,sp,c)
            c.P=np.stack([mc(p.P[...,k]) for k in range(3)],-1); c.N=nrm(np.stack([mc(p.N[...,k]) for k in range(3)],-1)); c.ao=np.clip(map_coordinates(ao,[I/(nu-1)*(cu-1),Jx/(nw-1)*(cw-1)],order=1,mode='nearest') if p.uvp is None else mc(map_coordinates(ao,np.meshgrid(np.linspace(0,cu-1,nu),np.linspace(0,cw-1,nw),indexing='ij'),order=1)),0,1); c.ao=gaussian_filter(c.ao,1.2,mode='nearest'); c.i,c.j=I,Jx
            v=(p.paint or plain)(c); 
            if v.ndim==2: v=ramp(v-(.62*(1-c.ao)**1.15*p.ao if p.kind!='lamp' else 0),p.col if isinstance(p.col,list) else tone(p.col))
            elif p.kind!='lamp': v=v*(1-(.62*(1-c.ao)**1.1*p.ao)[...,None]*np.array([.92,1.0,.98]))
            v=np.clip(v*(1 if p.kind=='lamp' else WB),0,255); v=v.transpose(1,0,2) if p.rot else v; m=pad; yy,xx=np.mgrid[p.y-m:p.y+p.h+m,p.x-m:p.x+p.w+m]; img[yy,xx]=v[np.clip(yy-p.y,0,p.h-1),np.clip(xx-p.x,0,p.w-1)]
            ua,ub=(p.am[:,None]*np.ones(nw),p.bm[None]*np.ones((nu,1))) if p.uvp is None else (0,0)
            if p.uvp is not None: ua,ub=[(p.uvp[...,k]-lo[k])/sp[k] for k in (0,1)]
            s=lambda t,o,n_:(o+.5+t*(n_-1)); U=np.stack([s(ub,p.x,p.w)/W,1-s(ua,p.y,p.h)/H] if p.rot else [s(ua,p.x,p.w)/W,1-s(ub,p.y,p.h)/H],-1)
            Nv=p.N.reshape(-1,3)
            if p.tri is not None:      # 세모로 나눈 평면: 네모 틀 안의 자리로 텍스처를 찾음
                t_=p.tri[2]; U=np.stack([s(t_[:,1],p.x,p.w)/W,1-s(t_[:,0],p.y,p.h)/H] if p.rot else [s(t_[:,0],p.x,p.w)/W,1-s(t_[:,1],p.y,p.h)/H],-1); Nv=np.broadcast_to(p.N[0,0],(len(t_),3))
            for M in p.M:
                Q=xf(M,p.V); Nn=nrm(xf(np.block([[np.linalg.inv(M[:3,:3]).T,np.zeros((3,1))],[np.zeros((1,3)),np.ones((1,1))]]),Nv,1)); f=p.F if np.linalg.det(M[:3,:3])>0 else p.F[:,::-1]; G[1 if p.kind=='glass' else 0].append((Q,Nn,U.reshape(-1,2),f,np.full(len(Q),KIND[p.kind],'u1')))
        for g,nm in ((0,it.name),(1,it.name+'_g')):
            if not G[g]: continue
            o=0; X=[[],[],[],[],[]]
            for L in G[g]: [X[k].append(L[k]+o if k==3 else L[k]) for k in range(5)]; o+=len(L[0])
            X=[np.concatenate(x) for x in X]; e=enc(*X[:4]); e['k']=base64.b64encode(X[4].tobytes()).decode(); J[nm]=e
        print(f'{it.name:8s} 삼각형 {sum(len(l[3]) for g in G.values() for l in g):5d} {time.time()-t0:5.1f}초',flush=True)
    if extra: J.update(extra)
    json.dump(J,open(f'/home/claude/ch1/co/data/{out}.json','w')); Image.fromarray(img[:].round().astype('u1')).save(f'/home/claude/ch1/co/img/{out}.webp',quality=q,method=5); print(out,'모양',os.path.getsize(f'/home/claude/ch1/co/data/{out}.json')//1024,'KB 텍스처',os.path.getsize(f'/home/claude/ch1/co/img/{out}.webp')//1024,'KB · 촘촘함',round(den),'점/m'); return J

# ── 판자: 테두리(구멍도) 모양대로 자른, 앞 모서리가 둥근 판. 평면은 (x, y), 앞은 +z ──
from shapely import geometry as sg, affinity as sa
def ringp(R,h=.05,ccw=True):      # 테두리를 고르게 나눈 점들과 바깥 방향
    q=np.array(R.coords)[:-1]; a=np.roll(q,-1,0); area=(q[:,0]*a[:,1]-a[:,0]*q[:,1]).sum(); q=q if (area>0)==ccw else q[::-1]; o=[]
    for p,n in zip(q,np.roll(q,-1,0)): k=max(1,int(np.ceil(np.linalg.norm(n-p)/h))); o+=[p+(n-p)*i/k for i in range(k)]
    q=np.array(o); e=np.roll(q,-1,0)-q; e/=np.maximum(np.linalg.norm(e,axis=1,keepdims=True),1e-9); m=np.stack([e[:,1],-e[:,0]],-1); b=(m+np.roll(m,1,0))/2; return q,b/np.maximum((b**2).sum(1,keepdims=True),.35)
def soften(p,c,qs=0): return (p.buffer(-c).buffer(c,quad_segs=qs) if qs else p.buffer(-c).buffer(2*c,quad_segs=3).buffer(-c)) if c else p      # 귀를 둥글림(안쪽 귀도)
def board(poly,t,r=.010,z=0.,col='#ccc',kind='wood',along='y',c=.012,h=.05,paint=None,back=False,den=1.,edge=None,wob=0.,lo=0,**k):
    import triangle as tr
    poly=soften(poly,c,1 if lo else 0); h=9 if lo else h; out=[]; V=[]; S=[]; H_=[]; n0=0; r=min(r,t/2)
    for i,R in enumerate([poly.exterior,*poly.interiors]):
        q,n=ringp(R,h if i==0 else min(h,.03),i==0); inn=q-n*r; V.append(inn); S.append(np.stack([np.arange(len(q)),(np.arange(len(q))+1)%len(q)],-1)+n0); n0+=len(q); A=np.radians([0,45,90] if lo else [0,25,50,72,90]); off=np.r_[-r+r*np.sin(A),0.,*( [-r*.4,-r] if back else [])]; zz=np.r_[z+t/2-r+r*np.cos(A),z-t/2+(r*.8 if back else 0),*([z-t/2+r*.25,z-t/2] if back else [])]; sl=np.r_[np.sin(A),1.,*([.8,.2] if back else [])]; nz=np.r_[np.cos(A),0.,*([-.6,-1.] if back else [])]
        q=np.concatenate([q,q[:1]]); n=np.concatenate([n,n[:1]]); P=np.stack([q[None,:,0]+n[None,:,0]*off[:,None],q[None,:,1]+n[None,:,1]*off[:,None],zz[:,None]*np.ones(len(q))],-1); o=np.stack([n[None,:,0]*sl[:,None],n[None,:,1]*sl[:,None],nz[:,None]*np.ones(len(q))],-1); e=Part(P,col,kind,(0,1),paint=edge or (lambda c:.64+grain(c,(2,30),.02)),out=o,den=den,**k); out.append(e)
        if i: p_=sg.Polygon(R).representative_point(); H_.append((p_.x,p_.y))
    D=dict(vertices=np.concatenate(V),segments=np.concatenate(S)); 
    if H_: D['holes']=np.array(H_)
    T_=tr.triangulate(D,'pY'+('q12a.02' if wob else '')); v=T_['vertices']; f=T_['triangles']; lo,hi=v.min(0),v.max(0); sp=hi-lo; nu,nw=9,9; ax=(0,1) if along=='x' else (1,0)
    a=np.linspace(0,1,nu)[:,None]*np.ones(nw); b=np.ones(nu)[:,None]*np.linspace(0,1,nw)
    def face(zz,s):
        X=[None,None]; X[ax[0]]=lo[ax[0]]+a*sp[ax[0]]; X[ax[1]]=lo[ax[1]]+b*sp[ax[1]]; g=Part(np.stack([X[0],X[1],np.full(a.shape,zz)],-1),col,kind,(0,0),paint=paint or wood(1.,4),out=np.broadcast_to([0,0,float(s)],a.shape+(3,)),den=den,**k); w=v[f]; d1,d2=w[:,1]-w[:,0],w[:,2]-w[:,0]; ar=d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0]; F_=np.where((ar*s>0)[:,None],f,f[:,::-1]); g.tri=(np.c_[v,np.full(len(v),zz)],F_,(v[:,list(ax)]-lo[list(ax)])/sp[list(ax)]); return g
    return [face(z+t/2,1)]+([face(z-t/2,-1)] if back else [])+out
def planks(poly,n,t,along='y',gap=.006,seed=0,tint=.05,z=0.,col='#ccc',**k):      # 모양을 널빤지로 나눔. 널마다 색이 조금씩 다름. n 은 널의 너비 또는 나누는 자리들
    x0,y0,x1,y1=poly.bounds; a,b=(x0,x1) if along=='y' else (y0,y1); r=np.random.default_rng(seed); E=np.linspace(a,b,int(round((b-a)/n))+1) if np.ndim(n)==0 else np.array(n,float); out=[]
    for i,(u,v) in enumerate(zip(E,E[1:])):
        q=sg.box(u+gap/2*(i>0),y0-1,v-gap/2*(i<len(E)-2),y1+1) if along=='y' else sg.box(x0-1,u+gap/2*(i>0),x1+1,v-gap/2*(i<len(E)-2)); q=poly.intersection(q)
        for g in getattr(q,'geoms',[q]):
            if g.is_empty or g.area<2e-4 or not hasattr(g,'exterior'): continue
            m=hexc(col)*(1+r.uniform(-tint,tint)); out+=board(g,t,z=z+r.uniform(-.002,.002),col=np.clip(m,0,255),along=along,**k)
    return out
