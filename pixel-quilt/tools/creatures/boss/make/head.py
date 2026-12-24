# 생선가게 주인 고양이 머리: 사용자가 다듬은 마눌 머리(케이지 384면) → 눈·입·귀 자리를 비우고 고리를 둘러 다시 짬 → 겉면에 붙임 → 얼굴 요철을 더함
import numpy as np, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.interpolate import PchipInterpolator as PCH, CubicSpline
from scipy.spatial import cKDTree
O=np.load('base.npz'); RV,RF=O['rhv'],O['rhf'][:,:4]; T=BVHTree.FromPolygons(RV.tolist(),RF.tolist()); n=4
unit=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-12); ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def near(p):
    r=[T.find_nearest(Vector(q)) for q in p]; return np.array([a[0] for a in r]),np.array([a[1] for a in r])
def fy(x,z):      # 앞에서 본 겉면의 y
    r=T.ray_cast(Vector((float(x),-1,float(z))),Vector((0,1,0))); return r[0].y if r[0] is not None else np.nan
FY=np.vectorize(fy)
# ── 눈알(좌우 같음, x>0 쪽) ──
EC=np.array([.0856,-.1254,.955]); ER=.140; RIM=.146
def eye_y(x,z,r): return EC[1]-np.sqrt(np.maximum(r*r-(np.asarray(x)-EC[0])**2-(np.asarray(z)-EC[2])**2,1e-9))
# ── 그림에서 잰 선 (x>0, 정면 x z) ──
E_TOP=[(.0655,.9735),(.085,.9835),(.110,.9915),(.135,.9965),(.160,.9993),(.180,.9990),(.192,.9955),(.1995,.987)]
E_BOT=[(.1995,.987),(.1985,.975),(.193,.962),(.182,.950),(.166,.941),(.148,.937),(.128,.9365),(.108,.9415),(.090,.951),(.076,.963),(.0655,.9735)]
M_TOP=[(-.0535,.8145),(-.040,.8385),(-.026,.8610),(-.012,.8765),(0,.8810),(.012,.8765),(.026,.8610),(.040,.8385),(.0535,.8145)]
M_OPEN=.022
M_BOT=[(.0535,.8145),(.040,.8376),(.026,.8598),(.012,.8751),(0,.8793),(-.012,.8751),(-.026,.8598),(-.040,.8376),(-.0535,.8145)]
EAR=[(.2445,1.1500),(.262,1.1650),(.290,1.1775),(.320,1.1800),(.346,1.1710),(.3605,1.1510),(.3645,1.1200),(.3600,1.0880),(.3510,1.0640),(.3400,1.0520),(.3250,1.0690),(.3090,1.0860),(.2930,1.1040),(.2760,1.1230),(.2590,1.1380)]
def walk(P,k,closed=False):
    """점들을 지나는 곡선을 길이로 고르게 k 토막(열린 선이면 끝점 포함 k+1 점)"""
    P=np.array(P,float); Q=np.vstack([P,P[:1]]) if closed else P; u=np.r_[0,np.cumsum(np.sqrt(np.linalg.norm(np.diff(Q,axis=0),axis=1)))]; c=CubicSpline(u,Q,bc_type='periodic' if closed else 'natural')(np.linspace(0,u[-1],2000)); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))]; t=np.linspace(0,s[-1],k+1); r=np.stack([np.interp(t,s,c[:,i]) for i in range(P.shape[1])],1); return r[:-1] if closed else r
# ── 굵은 그물(케이지) ──
C=O['hv'][:386].copy(); CQ=[list(map(int,q)) for q in O['chf'][:,:4]]; MI=cKDTree(C).query(C*[-1,1,1])[1]
G=[[1,91,90,89,88,87,86,85,5],[21,238,237,236,235,234,233,232,71],[20,231,230,229,228,227,226,225,72],[19,224,223,222,221,220,219,218,73],[18,217,216,215,214,213,212,211,74],[17,210,209,208,207,206,205,204,75],[16,203,202,201,200,199,198,197,76],[15,196,195,194,193,192,191,190,77],[0,78,79,80,81,82,83,84,4]]
MOVE={227:(.038,1.050),226:(.103,1.048),225:(.172,1.047),72:(.229,1.036),220:(.036,.992),73:(.241,.987),213:(.045,.924),212:(.110,.906),211:(.178,.909),74:(.238,.934),206:(.060,.889),205:(.138,.868),204:(.198,.868),75:(.249,.884),199:(.096,.828),198:(.160,.808),197:(.208,.828),192:(.080,.758),191:(.150,.754),234:(.046,1.095),233:(.113,1.090),232:(.176,1.085),
      228:(0,1.053),221:(0,.996),214:(0,.937),207:(0,.913),193:(0,.796), 97:(.205,1.158),96:(.232,1.192),69:(.236,1.122),286:(.270,1.086),279:(.300,1.048),278:(.338,1.024),277:(.383,1.070)}
for i,(x,z) in MOVE.items():
    y=fy(x,z); 
    if np.isnan(y): C[i]=near([[x,C[i][1],z]])[0][0]
    else: C[i]=(x,y,z)
    C[MI[i]]=C[i]*[-1,1,1]
def ring_of(cut):
    """빼는 굵은 점들 둘레 고리(순서대로)와 뺄 면"""
    R=[q for q in CQ if set(q)&set(cut)]; E={}
    for q in R:
        for k in range(4): E[(q[k],q[(k+1)%4])]=1
    nx={a:b for (a,b) in E if (b,a) not in E}; a=next(iter(nx)); L=[a]
    while nx[L[-1]]!=a: L.append(nx[L[-1]])
    return L,R
HOLES=dict(eyeR=[219,218],eyeL=[223,224],mouth=[200],earR=[68,285],earL=[int(MI[68]),int(MI[285])]); LOOP={}; drop=[]
for k,c in HOLES.items(): LOOP[k],r=ring_of(c); drop+=[tuple(q) for q in r]
KEEP=[q for q in CQ if tuple(q) not in set(drop)]
# ── 잘게 나눔(굵은 면 하나 = 4×4) ──
key={}; V=[]; F=[]; tag=[]
def vid(k,p,t=('head',0,0)):
    if k not in key: key[k]=len(V); V.append(np.array(p,float)); tag.append(t)
    return key[k]
def ek(a,b,i):     # 모서리 a→b 의 i/n 자리
    return ('v',a) if i==0 else ('v',b) if i==n else ('e',a,b,i) if a<b else ('e',b,a,n-i)
for q in KEEP:
    a,b,c,d=q; g=np.empty((n+1,n+1),int)
    for i in range(n+1):
        for j in range(n+1):
            u,v=i/n,j/n; p=(1-u)*(1-v)*C[a]+u*(1-v)*C[b]+u*v*C[c]+(1-u)*v*C[d]
            k=ek(a,b,i) if j==0 else ek(d,c,i) if j==n else ek(a,d,j) if i==0 else ek(b,c,j) if i==n else ('f',a,b,c,d,i,j); g[i,j]=vid(k,p)
    F+=[[g[i,j],g[i+1,j],g[i+1,j+1],g[i,j+1]] for i in range(n) for j in range(n)]
def fine_loop(L): return [key[ek(L[k],L[(k+1)%len(L)],i)] for k in range(len(L)) for i in range(n)]
def start_at(L,v): i=L.index(v); return L[i:]+L[:i]
# 고리: 구멍 둘레(굵은 점 순서)를 눈·입·귀 윤곽에 맞춤
def outline(name):
    L=LOOP[name]; m=name.endswith('L'); s=-1 if m else 1; mir=lambda v:int(MI[v]) if m else v
    if name.startswith('eye'): a,b,A,B=mir(220),mir(73),E_TOP,E_BOT
    elif name=='mouth': a,b,A,B=194,192,M_TOP,M_BOT
    if name.startswith('ear'):
        L=start_at(L,mir(97)); P=walk(EAR,400,True)*[s,1]; k=len(L)*n; c=P.mean(0); W=np.array([V[i][[0,2]] for i in fine_loop(L)]); 
        ar=lambda q:np.sum(q[:,0]*np.roll(q[:,1],-1)-np.roll(q[:,0],-1)*q[:,1]); P=P if ar(P)*ar(W)>0 else P[::-1]; best=min(range(400),key=lambda o:np.sum((np.roll(P,-o,0)[::400//k][:k]-W)**2)); return L,np.roll(P,-best,0)[::400//k][:k]
    L=start_at(L,a); up=L.index(b); fwd=(V[key[('v',L[1])]][2]>V[key[('v',L[-1])]][2]); A=np.array(A)*[s,1] if name!='mouth' else np.array(A); B=np.array(B)*[s,1] if name!='mouth' else np.array(B)
    if fwd: p=walk(A,up*n)[:-1]; q=walk(B,(len(L)-up)*n)[:-1]
    else: p=walk(B[::-1],up*n)[:-1]; q=walk(A[::-1],(len(L)-up)*n)[:-1]
    return L,np.vstack([p,q])
def mouth_rings():
    from skimage.measure import find_contours
    top,bot=walk(M_TOP,400),walk(M_BOT,400)[::-1]; mid=(top+bot)/2; tr=cKDTree(mid); h=.0004; xs=np.arange(-.11,.11,h); zs=np.arange(.75,.95,h); X,Z=np.meshgrid(xs,zs); D=tr.query(np.c_[X.ravel(),Z.ravel()])[0].reshape(X.shape); out=[]
    for d in (.0165,.0105,.0052):
        c=max(find_contours(D,d),key=len)[:,::-1]*h+[xs[0],zs[0]]; c=c[:-1]; ar=np.sum(c[:,0]*np.roll(c[:,1],-1)-np.roll(c[:,0],-1)*c[:,1]); c=c if ar<0 else c[::-1]      # 시계 방향: 왼쪽 끝 → 위 → 오른쪽 끝 → 아래
        t=unit(mid[0]-mid[12]); k=[np.argmin(np.linalg.norm(c-q,axis=1)) for q in (mid[0]+t*d,mid[200]+[0,d],mid[-1]+t*[-1,1]*d,mid[200]-[0,d])]; c=np.roll(c,-k[0],0); k=[(a-k[0])%len(c) for a in k]+[len(c)]; r=[]
        for a,b,m in zip(k[:-1],k[1:],(10,10,6,6)): s=np.r_[c[a:b],c[b%len(c)][None]]; u=np.r_[0,np.cumsum(np.linalg.norm(np.diff(s,axis=0),axis=1))]; q=np.linspace(0,u[-1],m+1)[:-1]; r.append(np.stack([np.interp(q,u,s[:,i]) for i in (0,1)],1))
        r=np.vstack(r); out.append(r)
    e=np.vstack([walk(M_TOP,20)[:-1],walk(M_BOT,12)[:-1]]); return out+[e]
RINGS={}; NR=4
for name in HOLES:
    L,A=outline(name); lp=fine_loop(L); k=len(lp); R=[lp]
    P3=np.array([(x,fy(x,z),z) for x,z in A])
    if name=='mouth':
        MR=mouth_rings(); W=np.array([V[i][[0,2]] for i in lp]); MREV=not (W[8][1]>W[-4][1]); MK=np.array(['T']+['U']*19+['T']+['L']*11); MR=[np.roll(np.roll(m[::-1],1,0),-2,0) for m in MR] if MREV else [np.roll(m,2,0) for m in MR]; MK=np.roll(np.roll(MK[::-1],1),-2) if MREV else np.roll(MK,2)
        for j in range(1,NR+1): R.append([vid((name,j,i),(x,fy(x,z),z),(name,j,i)) for i,(x,z) in enumerate(MR[j-1])])
    else:
      for j in range(1,NR+1):
        t=j/NR; R.append([vid((name,j,i),V[lp[i]]*(1-t)+P3[i]*t,(name,j,i)) for i in range(k)])
    for r0,r1 in zip(R[:-1],R[1:]): F+=[[r0[i],r1[i],r1[(i+1)%k],r0[(i+1)%k]] for i in range(k)]
    RINGS[name]=R
V=np.array(V); F=np.array(F)
# ── 겉면을 따라 고르게(윤곽은 고정) ──
E=np.unique(np.sort(np.vstack([F[:,[i,(i+1)%4]] for i in range(4)]),1),axis=0); deg=np.bincount(E.ravel(),minlength=len(V))[:,None]; fix=np.zeros(len(V),bool); fix[[i for nm in RINGS for r in (RINGS[nm][1:] if nm=='mouth' else RINGS[nm][-1:]) for i in r]]=True
PM=None; V0_=V.copy(); AN=(.10*np.exp(-(np.hypot(V[:,0]/.12,(V[:,2]-.80)/.07))**4)*(V[:,1]<0))[:,None]
for it in range(70):
    l=np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1)[:,None]; w=np.sqrt(l); a=np.zeros_like(V); dw=np.zeros((len(V),1)); np.add.at(a,E[:,0],V[E[:,1]]*w); np.add.at(a,E[:,1],V[E[:,0]]*w); np.add.at(dw,E[:,0],w); np.add.at(dw,E[:,1],w); q=V+(a/dw-V)*.55; q=q*(1-AN)+V0_*AN; q,_=near(q); V=np.where(fix[:,None],V,q)
    if it%10==9 or it==69: PM=cKDTree(V).query(V*[-1,1,1])[1]; V=(V+V[PM]*[-1,1,1])/2
V=np.where((np.abs(V-near(V)[0]).max(1)>1e-5)[:,None],near(V)[0],V)
# 면 방향을 밖으로
_c=V[F]; _nn=np.cross(_c[:,2]-_c[:,0],_c[:,3]-_c[:,1]); _bn=near(_c.mean(1))[1]; _s=(_nn*_bn).sum(1); 
if (np.sign(np.median(_s))<0): _s=-_s; FLIP=True
F=np.where((_s<0)[:,None],F[:,::-1],F); _c=V[F]; _nn=np.cross(_c[:,2]-_c[:,0],_c[:,3]-_c[:,1]); _out=(_nn*(_c.mean(1)-[0,.02,.94])).sum(1); F=F[:,::-1] if np.median(_out)<0 else F
print('점',len(V),'면',len(F),'좌우 어긋남',np.abs(V-V[PM]*[-1,1,1]).max().round(5))
base_n=near(V)[1]
if __name__=='__main__':
    import pickle; np.savez('head_flat.npz',v=V,f=F); pickle.dump(dict(V=V,F=F,R=RINGS,PM=PM,MK=MK),open('head.pkl','wb'))
