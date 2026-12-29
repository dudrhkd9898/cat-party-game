# 또렷하게 빚는 도구: 부품마다 따로 만든 격자(가로 u × 세로 w) + 펼친 자리(UV) + 그림에서 잰 색으로 칠한 텍스처
import bpy, numpy as np, base64, json
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates, zoom
nrm=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def mirror(K):      # {u: (x, 높이, 앞)} 오른쪽 반만 적으면 왼쪽을 채움
    return {**K,**{-u:(-p[0],p[1],p[2]) for u,p in K.items() if u>0}}
def curve(K): u=np.array(sorted(K)); return CubicSpline(u,np.array([K[a] for a in u],float),bc_type='natural')
def grid(f,U,W): P=f(U[:,None]*np.ones(len(W)),np.ones(len(U))[:,None]*W); return P                          # (nu, nw, 3)
def normals(P,flip=1):      # 격자의 면 방향
    a=np.gradient(P,axis=0); b=np.gradient(P,axis=1); return flip*nrm(np.cross(a,b))
def faces(nu,nw,flip=False,wrapw=False):
    i=np.arange(nu*nw).reshape(nu,nw); i=np.c_[i,i[:,:1]] if wrapw else i; a,b,c,d=i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]
    F=np.concatenate([np.stack([a,b,c],-1).reshape(-1,3),np.stack([a,c,d],-1).reshape(-1,3)]); return F[:,::-1] if flip else F
def enc(P,N,UV,F):
    lo,hi=P.min(0),P.max(0); c=(lo+hi)/2; h=np.maximum((hi-lo)/2,1e-6); e=lambda a,t:base64.b64encode(np.ascontiguousarray(a).astype(t).tobytes()).decode()
    return {'n':len(P),'c':[round(float(x),5) for x in c],'h':[round(float(x),5) for x in h],'p':e(np.round((P-c)/h*32767),'<i2'),'m':e(np.round(N*127),'i1'),'u':e(np.round(np.clip(UV,0,1)*65535),'<u2'),'i':e(F.ravel(),'<u2'),'w':0}
def join(L):        # [(P,N,UV,F)…] → 한 묶음
    o=0; R=[[],[],[],[]]
    for P,N,U,F in L: [R[k].append(x) for k,x in enumerate((P,N,U,F+o))]; o+=len(P)
    return [np.concatenate(r) for r in R]
def bvh(L):         # 가리는 것 모음 → 빛줄기 맞히기
    from mathutils.bvhtree import BVHTree; V=np.concatenate([p for p,_ in L]); o=np.cumsum([0]+[len(p) for p,_ in L]); F=np.concatenate([f+o[i] for i,(_,f) in enumerate(L)]); return BVHTree.FromPolygons(V.tolist(),F.tolist())
def occl(T,P,N,far=.16,n=48,lift=.0025,seed=3):   # 틈의 그늘 0(깊은 틈)~1(트임)
    r=np.random.default_rng(seed); k=np.arange(n)+.5; z=np.sqrt(1-k/n); a=np.pi*(1+5**.5)*k; D=np.c_[np.cos(a)*np.sqrt(1-z*z),np.sin(a)*np.sqrt(1-z*z),z]; out=np.empty(len(P))
    for i,(p,q) in enumerate(zip(P,N)):
        t=np.array([0,1,0]) if abs(q[1])<.9 else np.array([1,0,0]); x=np.cross(t,q); x/=np.linalg.norm(x); y=np.cross(q,x); W=D@np.stack([x,y,q]); o=p+q*lift; s=0.
        for d in W:
            h=T.ray_cast(o,d,far)
            if h[0] is not None: s+=1-(h[3]/far)**.7
        out[i]=1-s/n
    return out
def noise(shape,cell,seed=0): r=np.random.default_rng(seed); g=r.standard_normal((int(shape[0]/cell)+4,int(shape[1]/cell)+4)); z=zoom(g,(cell,cell),order=3)[:shape[0],:shape[1]]; return z/z.std()
def ramp(t,stops):  # t 0~1 → 그림에서 잰 색 사이를 이음
    K=np.array([s[0] for s in stops]); V=np.array([s[1] for s in stops],float); return np.stack([PchipInterpolator(K,V[:,i])(np.clip(t,K[0],K[-1])) for i in range(3)],-1)
