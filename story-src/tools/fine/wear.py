# 섬지기의 안경(가는 금테)과 지팡이(나무 + 매단 등불). 그림에서 잰 자리. 안경은 얼굴이 정면인 자세(cat_dump.json) 기준, 지팡이는 밑동이 (0,0,0)
from cape import *; from mathutils.bvhtree import BVHTree
def tube(path,rad,nr,up=np.array([0,0,1.]),phase=0):     # 길 (n,3) 을 따라 도는 관 → (n, nr+1, 3), 방향
    t=nrm(np.gradient(path,axis=0)); a=np.cross(up[None],t); a=nrm(a); b=np.cross(t,a); th=np.linspace(0,2*pi,nr+1)+phase; r=rad if np.ndim(rad)==2 else np.asarray(rad)[:,None]*np.ones(nr+1); d=np.cos(th)[None,:,None]*a[:,None]+np.sin(th)[None,:,None]*b[:,None]; return path[:,None]+d*r[...,None],d
def solid(P,out):       # 격자 → 면 방향(바깥쪽), 면
    n=normals(np.concatenate([P[:,-2:-1],P,P[:,1:2]],1))[:,1:-1]; f=(n*out).sum()<0; return (-n if f else n),faces(P.shape[0],P.shape[1],f)
def smoothpath(pts,n,k=3,rnd=.018):      # 꺾인 곳만 조금 둥글린 길
    p=np.array(pts,float); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; q=np.linspace(0,s[-1],1200); P=np.stack([np.interp(q,s,p[:,i]) for i in range(p.shape[1])],-1); g=rnd/(s[-1]/1200); e=P.copy(); P=gaussian_filter(P,(g,0),mode='nearest'); w=np.clip(np.minimum(np.arange(1200),np.arange(1200)[::-1])/(3*g),0,1)[:,None]; P=P*w+e*(1-w)
    if np.ndim(n): u=np.asarray(n)*s[-1]
    else: u=np.linspace(0,s[-1],n)
    return np.stack([np.interp(u,q,P[:,i]) for i in range(P.shape[1])],-1),u
# ── 안경 ──
LC=np.array([.1166,.9500]); LR=.0775; WR=.0054
def head():
    D=json.load(open('/home/claude/ch1/ref2/cat_dump.json')); V=[];F=[];o=0
    for m in D['out']:
        if not m['sk']: continue
        p=np.array(m['p']).reshape(-1,3); i=np.array(m['i']).reshape(-1,3); keep=(p[:,1]>.80)&(np.abs(p[:,0])<.34); V.append(p); F.append(i[keep[i].all(1)]+o); o+=len(p)
    return BVHTree.FromPolygons(np.concatenate(V).tolist(),np.concatenate(F).tolist())
def glasses():
    T_=head(); a=np.linspace(0,2*pi,49); fz=lambda x,y:(T_.ray_cast((x,y,1.),(0,0,-1))[0] or [0,0,-9])[2]; fx=lambda y,z,s:abs((T_.ray_cast((s*1.,y,z),(-s,0,0))[0] or [0,0,0])[0])
    best=None      # 얼굴에 닿지 않으면서 가장 가까이 붙는 기울기
    for yaw in np.radians(np.arange(8,14,1)):
        for pit in np.radians(np.arange(-4,9,1)):
            q=[(LR*rr*np.cos(t),LR*rr*np.sin(t)) for rr in (1,.8,.55) for t in a[:-1]]; need=max(fz(LC[0]+x*np.cos(yaw),LC[1]+y)-(-x*np.sin(yaw)-y*np.sin(pit)) for x,y in q)+WR+.004; gap=np.mean([need-x*np.sin(yaw)-y*np.sin(pit)-fz(LC[0]+x*np.cos(yaw),LC[1]+y) for x,y in q if x>-.02]); 
            if best is None or gap<best[0]: best=(gap,yaw,pit,need)
    _,yaw,pit,z0=best; print('안경알 기울기(도)',np.degrees([yaw,pit]).round(1),'가운데 앞자리',round(z0,4)); L=[]
    ring=lambda t,r:np.stack([LC[0]+r*np.cos(t)*np.cos(yaw),LC[1]+r*np.sin(t),z0-r*np.cos(t)*np.sin(yaw)-r*np.sin(t)*np.sin(pit)],-1); nz=nrm(np.cross(ring(np.array([.1]),LR)-ring(np.array([0.]),LR),ring(np.array([1.6]),LR)-ring(np.array([0.]),LR)))[0]
    b=np.linspace(0,2*pi,9); c=ring(a,LR); o=nrm(c-ring(a,0)); d=np.cos(b)[None,:,None]*o[:,None]+np.sin(b)[None,:,None]*nz; P=c[:,None]+d*WR; L.append((P,d,'rim'))
    s0,s1=ring(np.array([pi*.955]),LR)[0],None; m=np.array([0,.9705,s0[2]+.010]); t=np.linspace(0,1,13)[:,None]; e=s0*[-1,1,1]; P,d=tube((1-t)**2*s0+2*t*(1-t)*(2*m-(s0+e)/2)+t*t*e,np.full(13,WR*.92),8,np.array([0,1.,0])); L.append((P,d,'bridge'))
    h0=ring(np.array([.10]),LR+WR*.2)[0]; zs=np.array([.205,.165,.12,.075,.03,.0]); hs=np.array([.9605,.963,.965,.967,.968,.966]); pts=[h0,h0+[.014,.0005,-.004]]+[[max(fx(h,z,1),fx(h,z,-1))+.0085,h,z] for h,z in zip(hs,zs)]+[[max(fx(.953,-.025,1),fx(.953,-.025,-1))+.0085,.953,-.022],[max(fx(.936,-.043,1),fx(.936,-.043,-1))+.0075,.936,-.040]]
    p,_=smoothpath(pts,30,rnd=.010); r=np.full(30,WR*.92); r[-1]=.0008; r[-2]=WR*.75; P,d=tube(p,r,8,np.array([0,1.,0])); L.append((P,d,'temple')); hb=smoothpath([h0+[-.001,0,0],h0+[.012,.0005,-.003]],5)[0]; P,d=tube(hb,[.001,WR*1.5,WR*1.6,WR*1.5,.001],8,np.array([0,1.,0])); L.append((P,d,'hinge')); return L
# ── 지팡이 ──
SP=[(0,-.004),(-.005,.068),(-.012,.160),(-.024,.314),(-.036,.468),(-.047,.626),(-.057,.775),(-.082,.848),(-.050,.900),(-.008,.986),(-.033,1.091),(-.148,1.131)]
SR=[.0275,.0270,.0268,.0265,.0262,.0258,.0262,.0305,.0262,.0252,.0258,.0250]; GC=np.array([-.118,1.0126,.0]); GR=.0727
KEY=np.r_[np.linspace(0,.58,15)[:-1],np.linspace(.58,1,40)]
def staffpath(u):      # u 0 밑동 ~ 1 가지 끝 → 가운데 길, 굵기
    p,s=smoothpath([(x,h) for x,h in SP],u,rnd=.013); L_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.array(SP),axis=0),axis=1))]; r=PchipInterpolator(L_,SR)(s); return np.stack([p[:,0],p[:,1],.006*np.sin(s*7.0)+.004*np.sin(s*17+1)],-1),r,s
def staff(u,nr=16):
    p,r,s=staffpath(u); th=np.linspace(0,2*pi,nr+1); bump=1+.035*np.cos(3*th[None]+s[:,None]*5)+.025*np.cos(5*th[None]-s[:,None]*9+1); R=r[:,None]*bump; P,d=tube(p,R,nr); return P,d,s
def staffmesh():
    P,d,s=staff(KEY); caps=[]; e0,e1=P[0],P[-1]; c0,c1=e0[:-1].mean(0),e1[:-1].mean(0); t0,t1=nrm(P[0].mean(0)-P[1].mean(0)),nrm(P[-1].mean(0)-P[-2].mean(0))
    A=[c0+(e0-c0)*k+t0*h for k,h in ((0,.0085),(.55,.0080),(.84,.0055))]; B=[c1+(e1-c1)*k+t1*h for k,h in ((.84,.0065),(.55,.0095),(0,.0100))]      # 둥글게 막은 끝
    Q=np.concatenate([np.stack(A),P,np.stack(B)]); O=np.concatenate([np.stack([nrm(x*0+t0+.001) for x in A]),d,np.stack([nrm(x*0+t1+.001) for x in B])]); n,f=solid(Q,O); n[0]=t0; n[-1]=t1; V=np.r_[-.03,-.02,-.01,s/s[-1],1.01,1.02,1.03]; return Q,n,f,V
def lathe(prof,c,nr=24):       # (반지름, 높이) → 돌린 모양
    p=np.array(prof,float); th=np.linspace(0,2*pi,nr+1); P=np.stack([c[0]+p[:,0:1]*np.cos(th),np.ones(nr+1)*(p[:,1:2]),c[2]+p[:,0:1]*np.sin(th)],-1); out=P-np.array([c[0],p[:,1].mean(),c[2]]); n,f=solid(P,out); 
    for k,s_ in ((0,-1),(-1,1)):
        if p[k,0]<1e-6: n[k]=[0,np.sign(p[k,1]-p[:,1].mean()),0]
    return P,n,f
def lamp():
    h=GC[1]+GR; cap=lathe([(0,h-.012),(.030,h-.012),(.0352,h-.0095),(.0362,h-.004),(.0352,h+.0015),(.031,h+.0045),(.0225,h+.0070),(.0180,h+.0095),(.0168,h+.0125),(.0150,h+.0145),(.0092,h+.0155),(.0082,h+.019),(.0082,h+.040)],GC); a=np.linspace(0,pi,19); g=lathe([(GR*np.sin(t),GC[1]-GR*np.cos(t)) for t in a],GC,28); return cap,g
