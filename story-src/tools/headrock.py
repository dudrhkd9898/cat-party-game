# 고양이 얼굴 바위(받은 그림 23): 거리 함수로 빚음. 단위 m, x 옆 · h 위 · z 앞. build() → {이름: (점, 면)}
import numpy as np, math, pymeshlab, time
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter, distance_transform_edt as edt, map_coordinates
import cv2
smin=lambda a,b,k:(lambda h:b*(1-h)+a*h-k*h*(1-h))(np.clip(.5+.5*(b-a)/k,0,1)); smax=lambda a,b,k:-smin(-a,-b,k); sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def ell(x,h,z,c,r): q=[(x-c[0])/r[0],(h-c[1])/r[1],(z-c[2])/r[2]]; k=np.sqrt(sum(a*a for a in q)); g=np.sqrt(sum((a/b)**2 for a,b in zip(q,r)))+1e-9; return (k-1)*k/g
def cr(P,n=10):
    P=np.array(P,float); m=len(P); t=np.linspace(0,1,n+1)[:-1,None]; C=[]
    for i in range(m): a,b,c,d=[P[(i+k)%m] for k in (-1,0,1,2)]; C.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.concatenate(C)
def plan(C,box,h=.02,sg=.03):      # 평면 모양의 거리(안쪽 +)
    u0,u1,v0,v1=box; M=np.zeros((int((v1-v0)/h),int((u1-u0)/h)),'u1'); cv2.fillPoly(M,[np.round((C-[u0,v0])/h*16).astype(np.int32)],1,shift=4); D=gaussian_filter((edt(M)-edt(M==0))*h,sg/h).astype('f4'); return lambda u,v:map_coordinates(D,[np.clip((v-v0)/h,0,D.shape[0]-1).ravel(),np.clip((u-u0)/h,0,D.shape[1]-1).ravel()],order=1).reshape(np.shape(u))
EAR=cr([(3.22,3.0),(3.36,3.75),(3.30,4.55),(3.05,5.20),(2.72,5.52),(2.40,5.60),(2.08,5.42),(1.66,5.02),(1.22,4.66),(.86,4.30),(.95,3.5),(2.0,2.9)]); ed=plan(EAR,(-.5,4.2,2.2,6.2)); EYE=[(1.62,2.52,1.74),.57]; DOOR=(.545,.50); EX=1.20
def body(x,h,z): return smin(ell(x,h,z,(0,1.62,0),(3.62,2.42,2.70)),ell(x,h,z,(0,2.62,-.10),(3.28,2.08,2.40)),.45)
def ear(x,h,z):
    a=np.abs(x); d=ed(a,h); t=np.clip((h-3.4)/2.2,0,1); zc=.18-.22*t; T=.86-.34*t; c=.30-.04*t; w=np.abs(z-zc); e=np.hypot(np.maximum(c-d,0),np.maximum(w-T+c,0))+np.minimum(np.maximum(c-d,w-T+c),0)-c; hole=smax(.42-.06*t-d,(zc+.10+.06*t)-z,.18); e=smax(e,-hole,.14); return smin(e,ell(a,h,z,(2.10,3.98,.70),(.40,.52,.42)),.05)
def head0(x,h,z):
    a=np.abs(x); d=smin(body(x,h,z),ear(x,h,z),.30); d=smin(d,ell(a,h,z,(1.62,2.62,1.62),(.95,.80,.72)),.30); (cx,ch,cz),r=EYE; d=smax(d,-ell(a,h,z,(cx,ch,cz),((r+.07)*EX,r+.07,r+.07)),.17); return d
def door(x,h,z): w,s=DOOR; e=np.where(h>s,np.hypot(x,h-s)-w,np.abs(x)-w); return np.maximum(e,1.35-z)
def grid(f,lo,hi,s): ax=[np.arange(a,b+s,s,dtype='f4') for a,b in zip(lo,hi)]; X=np.meshgrid(*ax,indexing='ij'); return ax,X,f(*X).astype('f4')
def mesh(V,ax,s,tris,f=None):
    v,fc,_,_=marching_cubes(V,0.,spacing=(s,)*3); v=v+np.array([a[0] for a in ax]); ms=pymeshlab.MeshSet(); ms.add_mesh(pymeshlab.Mesh(v,fc)); ms.apply_coord_taubin_smoothing(stepsmoothnum=2); ms.meshing_decimation_quadric_edge_collapse(targetfacenum=tris,qualitythr=.6,planarquadric=True,planarweight=.004,preservenormal=True,optimalplacement=True); m=ms.current_mesh(); return m.vertex_matrix(),m.face_matrix().astype(int)
def orient(P,T,f):      # 바깥을 보게
    n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); c=P[T].mean(1); e=.03*n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9); s=f(*(c+e).T)-f(*(c-e).T); return T if np.median(s)>0 else T[:,::-1]
def chisel(V,ax,X,f,n,seed,R=(.75,1.15),cut=(.050,.095),keep=None,lim=None):      # 겉면을 군데군데 납작하게 깎음(받은 그림의 각진 바위 결)
    q=np.random.default_rng(seed); s=ax[0][1]-ax[0][0]; I=np.argwhere(np.abs(V)<s*.6); I=I[q.permutation(len(I))]; P=[]
    for i in I:
        p=np.array([ax[k][i[k]] for k in range(3)]); 
        if p[1]<-.3 or (keep and keep(p)) or any(np.linalg.norm(p-o)<.50 for o in P): continue
        P.append(p)
        if len(P)>=n: break
    n_=0
    W=V.copy()
    for p in P:
        g=np.array([f(*(p+d))-f(*(p-d)) for d in np.eye(3)*.12]); g/=np.linalg.norm(g); r=q.uniform(*R); r=min(r,lim(p)) if lim else r;
        if r<.32: continue
        e=min(q.uniform(*cut),(r*.62)**2/5.4); sl=tuple(slice(max(0,int((p[k]-r-ax[k][0])/s)),int((p[k]+r-ax[k][0])/s)+2) for k in range(3)); x=[X[k][sl]-p[k] for k in range(3)]; d=x[0]*g[0]+x[1]*g[1]+x[2]*g[2]+e; rr=np.sqrt(x[0]**2+x[1]**2+x[2]**2); w=W[sl]; bad=(w<0)&(d>0)&(rr<r)
        if bad.any() and (-w[bad]).max()>e*1.5+.012: continue
        W[sl]=smax(w,d-3.*sst(r*.80,r,rr),.016); n_+=1
    print('깎은 면',n_,'/',len(P)); return W
def build(tris=15000,s=.050):
    t0=time.time(); ax,X,V=grid(head0,(-3.75,-.55,-2.7),(3.75,5.85,2.95),s); keep=lambda p:abs(abs(p[0])-EYE[0][0])<.80 and abs(p[1]-EYE[0][1])<.80 and p[2]>0 or (abs(p[0])<1.15 and 1.2<p[1]<2.4 and p[2]>1.8); ey=lambda p:np.linalg.norm(np.array([abs(p[0])-EYE[0][0],p[1]-EYE[0][1],p[2]-EYE[0][2]])); lim=lambda p:min(ey(p)-.76,.50 if p[1]>3.55 and abs(p[0])>.75 else 9,max(.0,math.hypot(max(0,abs(p[0])-.9),max(0,abs(p[1]-1.7)-.45))+.42) if p[2]>1.6 else 9); W=chisel(V,ax,X,lambda x,h,z:float(head0(np.array([x]),np.array([h]),np.array([z]))[0]),260,4,keep=lambda p:ey(p)<.95,lim=lim); W=np.maximum(W,-door(*X)); P,T=mesh(W,ax,s,tris); T=orient(P,T,head0); O={'head':(P,T)}; print('머리',len(P),len(T),round(time.time()-t0,1),flush=True)
    f=lambda x,h,z:smin(ell(x,h,z,(.57,1.70,2.44),(.62,.49,.56)),ell(x,h,z,(-.57,1.70,2.44),(.62,.49,.56)),.03); a2,X2,V2=grid(f,(-1.35,1.05,1.7),(1.35,2.35,3.15),.035); V2=chisel(V2,a2,X2,lambda x,h,z:float(f(np.array([x]),np.array([h]),np.array([z]))[0]),26,6,(.35,.55),(.018,.040)); P,T=mesh(V2,a2,.035,1500); O['muz']=(P,orient(P,T,f))
    g=lambda x,h,z:smin(smin(ell(x,h,z,(.20,2.17,2.78),(.29,.21,.30)),ell(x,h,z,(-.20,2.17,2.78),(.29,.21,.30)),.14),ell(x,h,z,(0,2.00,2.80),(.24,.22,.29)),.12); a3,X3,V3=grid(g,(-.65,1.6,2.3),(.65,2.55,3.25),.025); P,T=mesh(V3,a3,.025,700); O['nose']=(P,orient(P,T,g)); return O
def lid(th0,th1,r0,r1,nt=14,nl=24):      # 눈꺼풀: x 축을 따라 도는 구의 조각. 각은 앞(z)에서 위로 +
    la=np.linspace(-math.pi/2,math.pi/2,nl); th=np.radians(np.linspace(th0,th1,nt)); s=lambda r,t:np.stack([r*EX*np.sin(la),r*np.cos(la)*math.sin(t),r*np.cos(la)*math.cos(t)],-1); e=math.radians(3.5); R=[s(r0,th[0]+e)]+[s((r0+r1)/2+(r1-r0)/2*math.sin(a),th[0]+e*(1-math.cos(a))) for a in np.radians([-50,0,50])]+[s(r1,t) for t in th[1:] if t>th[0]+e*1.2]; P=np.concatenate(R); m=len(R); F=[]
    for i in range(m-1):
        for j in range(nl-1): a=i*nl+j; F+=[(a,a+1,a+nl+1),(a,a+nl+1,a+nl)]
    return P,np.array(F)
if __name__=='__main__':
    O=build(); np.savez('/tmp/head.npz',**{f'{k}_{n}':v for k,q in O.items() for n,v in zip('PT',q)})
