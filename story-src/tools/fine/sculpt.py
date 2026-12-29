# 캐릭터 빚는 도구(닭에서 쓴 방법을 묶음). 그림에서 잰 선 → 부피(거리 함수) → 겉면 → 고른 삼각형 → 점 색과 틈의 그늘 → 게임의 옛 형식
# 단위는 받은 그림의 점. x 옆(앞 그림의 오른쪽이 +), y 위아래(아래가 큼), z 앞(+). 내보낼 때만 미터
import sys, math, time, base64; sys.path.insert(0,'/home/claude/ch1/tools/fine'); sys.path.insert(0,'/home/claude/ch1/tools')
from lib import occl, sm, bvh; from pack import enc      # bpy 를 pymeshlab 보다 먼저 불러야 함
import numpy as np, cv2, pymeshlab; from skimage.measure import marching_cubes; from scipy.interpolate import PchipInterpolator; from scipy.ndimage import gaussian_filter1d, map_coordinates, distance_transform_edt as edt, gaussian_filter
CFG=dict(S=1.,FT=0.); OUT={}; T0=time.time()
def setup(S,FT): CFG.update(S=S,FT=FT)
nrm=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def lin(h): h=h.lstrip('#'); c=np.array([int(h[i:i+2],16) for i in (0,2,4)])/255; return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
M3=lambda P:np.stack([P[...,0]*CFG['S'],(CFG['FT']-P[...,1])*CFG['S'],P[...,2]*CFG['S']],-1)
# ── 줄과 곡선 ──
def prof(D,sg=1.2,h=.5):      # {y: 값} → 어디서나 물을 수 있는 매끈한 줄
    k=np.array(sorted(D),float); y=np.arange(k[0]-8,k[-1]+8+h,h); v=PchipInterpolator(k,[D[q] for q in sorted(D)])(np.clip(y,k[0],k[-1])); v=gaussian_filter1d(v,sg/h) if sg else v; return lambda q:np.interp(q,y,v)
def spline(P,n=8,closed=True):      # 점을 지나는 부드러운 선
    P=np.array(P,float); m=len(P); t=np.linspace(0,1,n+1)[:-1,None]; C=[]
    for i in range(m if closed else m-1): a,b,c,d=[P[(i+k)%m] if closed else P[min(max(i+k,0),m-1)] for k in (-1,0,1,2)]; C.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.concatenate(C if closed else C+[P[-1:]])
# ── 거리 섞기 ──
smin=lambda a,b,k:(lambda h:b*(1-h)+a*h-k*h*(1-h))(np.clip(.5+.5*(b-a)/k,0,1)); smax=lambda a,b,k:-smin(-a,-b,k)
rext=lambda d2,w,T,c:(lambda a,b:np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0)-c)(c-d2,w-T+c)      # 평면 모양(d2 안쪽 +)과 높이 w → 가장자리 둥근 판
def R(rx=0,ry=0,rz=0): a,b,c=np.radians([rx,ry,rz]); X=np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]]); Y=np.array([[math.cos(b),0,math.sin(b)],[0,1,0],[-math.sin(b),0,math.cos(b)]]); Z=np.array([[math.cos(c),-math.sin(c),0],[math.sin(c),math.cos(c),0],[0,0,1]]); return Y@X@Z
def ell(x,y,z,c,r,M=None):      # 타원 덩어리
    q=np.stack([x-c[0],y-c[1],z-c[2]],-1); q=q@np.asarray(M,q.dtype) if M is not None else q; r=np.array(r,q.dtype); k=np.sqrt(((q/r)**2).sum(-1)); g=np.sqrt(((q/r/r)**2).sum(-1))+1e-9; return (k-1)*k/g
def cone(x,y,z,P,Rr,sx=1.):      # 굵기가 바뀌는 굽은 관
    d=None
    for (p,q),(r0,r1) in zip(zip(P[:-1],P[1:]),zip(Rr[:-1],Rr[1:])): p,q=np.array(p,'f4'),np.array(q,'f4'); v=(q-p)/np.array([sx,1,1],'f4'); X=np.stack([(x-p[0])/sx,y-p[1],z-p[2]],-1).astype('f4'); t=np.clip(X@v/(v@v),0,1); e=np.linalg.norm(X-t[...,None]*v,axis=-1)-(r0+(r1-r0)*t); d=e if d is None else np.minimum(d,e)
    return d
circ2=lambda u,v,a,b,r:r-np.hypot(u-a,v-b)
def cap2(u,v,p,q,r0,r1): p,q=np.array(p,float),np.array(q,float); w=q-p; t=np.clip(((u-p[0])*w[0]+(v-p[1])*w[1])/(w@w),0,1); return r0+(r1-r0)*t-np.hypot(u-p[0]-w[0]*t,v-p[1]-w[1]*t)
def oval2(u,v,c,rx,ry,deg=0): a=math.radians(deg); x=(u-c[0])*math.cos(a)+(v-c[1])*math.sin(a); y=-(u-c[0])*math.sin(a)+(v-c[1])*math.cos(a); k=np.hypot(x/rx,y/ry)+1e-6; return (1-k)*k/np.sqrt((x/rx/rx)**2+(y/ry/ry)**2+1e-9)
# ── 평면 모양의 참 거리(안쪽 +) ──
def field(M,u0,v0,h,sg): D=gaussian_filter((edt(M)-edt(~M))*h,sg/h).astype('f4'); return lambda u,v:map_coordinates(D,[np.clip((v-v0)/h,0,D.shape[0]-1).ravel(),np.clip((u-u0)/h,0,D.shape[1]-1).ravel()],order=1).reshape(np.shape(u))
def raster(C,box,h=.25): u0,u1,v0,v1=box; M=np.zeros((int((v1-v0)/h),int((u1-u0)/h)),'u1'); cv2.fillPoly(M,[np.round((np.asarray(C)-[u0,v0])/h*16).astype(np.int32)],1,shift=4); return M>0
def trace(P,box,h=.25,sg=.7,smooth=True): return field(raster(spline(P) if smooth else P,box,h),box[0],box[2],h,sg)
def shape2(f,box,sg=.7,h=.25): U,V=np.meshgrid(np.arange(box[0],box[1],h),np.arange(box[2],box[3],h)); return field(f(U,V)>0,box[0],box[2],h,sg)
# ── 부피 → 겉면 ──
def grad(f,P,e=.5): return np.stack([f(*(P+d).T)-f(*(P-d).T) for d in np.eye(3)*e],-1)/(2*e)
fnorm=lambda P,T:np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
def stick(f,P,n=3,mx=1.2):
    for _ in range(n): g=grad(f,P); P=P-np.clip(f(*P.T)/np.maximum((g*g).sum(1),1e-3),-mx,mx)[:,None]*g
    return P
def surf(f,lo,hi,h,tris,name='m',taubin=4,qual=.7,mix=.3):      # 겉면을 뜨고 고른 삼각형으로 줄인 뒤 겉면에 다시 붙임
    ax=[np.arange(a,b+h,h,dtype='f4') for a,b in zip(lo,hi)]; n0=len(ax[0]); V=np.empty((n0,len(ax[1]),len(ax[2])),'f4'); Yg,Zg=np.meshgrid(ax[1],ax[2],indexing='ij'); st=max(1,int(6e5//Yg.size))
    for i in range(0,n0,st): xs=ax[0][i:i+st]; V[i:i+st]=f(np.broadcast_to(xs[:,None,None],(len(xs),)+Yg.shape),np.broadcast_to(Yg,(len(xs),)+Yg.shape),np.broadcast_to(Zg,(len(xs),)+Yg.shape))
    v,fc,_,_=marching_cubes(V,0.,spacing=(h,)*3); v=stick(f,v+np.array(lo)); ms=pymeshlab.MeshSet(); ms.add_mesh(pymeshlab.Mesh(v,fc)); ms.meshing_merge_close_vertices(); taubin and ms.apply_coord_taubin_smoothing(stepsmoothnum=taubin)
    ms.meshing_decimation_quadric_edge_collapse(targetfacenum=tris,qualitythr=qual,planarquadric=True,planarweight=.002,preservenormal=True,optimalplacement=True); m=ms.current_mesh(); P,T=m.vertex_matrix(),m.face_matrix().astype(int); P=stick(f,P); N=nrm(grad(f,P)); a=np.zeros_like(P); w=fnorm(P,T)
    if (w*N[T].mean(1)).sum()<0: T=T[:,::-1]; w=-w
    for k in range(3): np.add.at(a,T[:,k],w)
    a=nrm(a); N=nrm(np.where(((a*N).sum(1)<.8)[:,None],a,N*(1-mix)+a*mix)); print(f'{name:10s} 점 {len(P):6d} 면 {len(T):6d} {time.time()-T0:5.1f}초',flush=True); return P,N,T
def root_(fn,A,B,va,vb,t):      # 변 위에서 fn=0 인 자리를 더 꼭 맞게(두 번 고침)
    lo,hi=np.zeros_like(t),np.ones_like(t); sa=np.sign(va)[:,None]
    for _ in range(4): m=np.asarray(fn(A*(1-t)+B*t),float)[:,None]; same=np.sign(m)==sa; lo=np.where(same,t,lo); hi=np.where(same,hi,t); fa=np.where(same,m,va[:,None]); fb=np.where(same,vb[:,None],m); va,vb=fa[:,0],fb[:,0]; t=np.clip(lo+(hi-lo)*np.clip(fa/np.where(np.abs(fa-fb)<1e-9,1e-9,fa-fb),.05,.95),.01,.99)
    return t
def split(q,v,lab=None,fn=None):      # 겉면을 v=0 인 선에서 자름(선 위의 점은 양쪽에 하나씩) → 색 경계가 선처럼 또렷함. (P,N,T), 점마다 어느 쪽인지(v>0 이면 1), 전에 붙인 표
    P,N,T=q; v=np.array(v,float); v[np.abs(v)<1e-3]=1e-3; s=v>0; k=s[T].sum(1); lab=np.zeros(len(P),int) if lab is None else np.asarray(lab); one=T[(k==0)|(k==3)]; M=T[(k==1)|(k==2)]
    if not len(M): return (P,N,T),s.astype(int),lab
    S=s[M]; al=np.where(S.sum(1)==1,S.argmax(1),(~S).argmax(1)); r=np.arange(len(M)); a,b,c=M[r,al],M[r,(al+1)%3],M[r,(al+2)%3]; E=np.r_[np.c_[a,b],np.c_[a,c]]; key=np.sort(E,1); u,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel(); t=(v[u[:,0]]/(v[u[:,0]]-v[u[:,1]]))[:,None]; t=t if fn is None else root_(fn,P[u[:,0]],P[u[:,1]],v[u[:,0]],v[u[:,1]],t); Pn=P[u[:,0]]*(1-t)+P[u[:,1]]*t; Nn=nrm(N[u[:,0]]*(1-t)+N[u[:,1]]*t); n,m=len(P),len(u); ab,ac=inv[:len(M)],inv[len(M):]; sa=s[a]; ia,ib=np.where(sa,n,n+m),np.where(sa,n+m,n)      # n.. 은 + 쪽, n+m.. 은 - 쪽
    T2=np.r_[one,np.c_[a,ab+ia,ac+ia],np.c_[ab+ib,b,c],np.c_[ab+ib,c,ac+ib]]; ln=lab[u[:,0]]; return (np.r_[P,Pn,Pn],np.r_[N,Nn,Nn],T2),np.r_[s,np.ones(m,bool),np.zeros(m,bool)].astype(int),np.r_[lab,ln,ln]
def crisp(q,f,w=2.4):      # 경계 둘레를 먼저 잘게 나눈 뒤 자름 → 색 경계의 선이 매끈함. f(P) = 부호 있는 거리
    for c in (w,-w,w*.4,-w*.4): q,_,_=split(q,f(q[0])-c)
    return split(q,f(q[0]))
def ease(o,T,n=3):      # 그늘을 이웃 점과 고르게
    E=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); E=np.r_[E,E[:,::-1]]; c=np.bincount(E[:,0],minlength=len(o)).clip(1)
    for _ in range(n): o=.4*o+.6*np.bincount(E[:,0],o[E[:,1]],len(o))/c
    return o
flip=lambda T:T[:,::-1]; oc=lambda q:(M3(q[0]),flip(q[2])); mir=lambda q:(M3(q[0]*[-1,1,1]),q[2])      # 가리는 것으로 쓸 때(그대로, 좌우 뒤집어)
SHADE=np.array([.46,.60,.74])
def paint(P,N,T,col,ao=1.,far=26,extra=(),own=True,soft=None,n=40,shade=None):      # 틈의 그늘을 점 색에 칠함
    Q=M3(P); m=nrm(N*[1,-1,1]); c=np.broadcast_to(col,(len(Q),3)).copy() if np.ndim(col)==1 else np.array(col,float)
    if ao: o=ease(occl(bvh(([(Q,flip(T))] if own else [])+list(extra)),Q,m,far=far*CFG['S'],n=n,lift=.28*CFG['S']),T); o=o if soft is None else 1-(1-o)*soft; c=c*(1-(ao*(1-o))[:,None]*(SHADE if shade is None else np.asarray(shade)))
    return Q,m,flip(T),np.clip(c,0,1)
def join(*L): n=np.cumsum([0]+[len(q[0]) for q in L]); return [np.concatenate([q[0] for q in L]),np.concatenate([q[1] for q in L]),np.concatenate([q[2]+k for q,k in zip(L,n)]),np.concatenate([q[3] for q in L])]
def put(name,*L): Q,m,T,c=join(*L); OUT[name]=enc(Q,m,np.c_[c,np.ones(len(Q))],np.asarray(T).ravel()); return c
b64=lambda a,t:base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()
def merge(L): n=np.cumsum([0]+[len(q[0]) for q in L]); return [np.concatenate([q[0] for q in L]),np.concatenate([q[1] for q in L]),np.concatenate([q[2]+k for q,k in zip(L,n)]),np.concatenate([q[3] for q in L])]
def dense(q,sel,f=None,times=2):      # 고른 자리의 세모만 넷으로 나눔(이웃도 맞춰 나누어 틈이 없음). f 를 주면 새 점을 겉면에 붙임
    for _ in range(times):
        P,N,T=q; n=len(P); m=sel(P)[T].any(1); ed=lambda t:np.stack([np.sort(t[:,[i,(i+1)%3]],1) for i in range(3)],1); key=lambda e:e[...,0]*n+e[...,1]; K_=np.unique(key(ed(T[m]))); a,b=K_//n,K_%n; M=(P[a]+P[b])/2; Mn=nrm(N[a]+N[b])
        if f is not None and len(M): M=stick(f,M,3,.8); Mn=nrm(grad(f,M))
        k=key(ed(T)); i=np.clip(np.searchsorted(K_,k),0,len(K_)-1); h=np.where(K_[i]==k,i+n,-1); c=(h>=0).sum(1); out=[T[c==0]]
        t,g=T[c==3],h[c==3]; out+=[np.c_[t[:,0],g[:,0],g[:,2]],np.c_[g[:,0],t[:,1],g[:,1]],np.c_[g[:,2],g[:,1],t[:,2]],g]
        for j in range(3):
            w=(c==1)&(h[:,j]>=0); t,g=np.roll(T[w],-j,1),h[w,j]; out+=[np.c_[t[:,0],g,t[:,2]],np.c_[g,t[:,1],t[:,2]]]
            w=(c==2)&(h[:,j]<0); t,g=np.roll(T[w],-j,1),np.roll(h[w],-j,1); out+=[np.c_[t[:,0],t[:,1],g[:,1]],np.c_[t[:,0],g[:,1],g[:,2]],np.c_[g[:,1],t[:,2],g[:,2]]]      # 안 나뉜 변은 t0-t1
        q=(np.r_[P,M],np.r_[N,Mn],np.concatenate([o for o in out if len(o)]).astype(int))
    return q
