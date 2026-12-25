from quad import *
L.tilt(0.); L.earon(0); z=np.load('half1.npz'); v=z['v']; bd=z['bd']; P=[[i for i in p if i>=0] for p in z['f'].tolist()]
unit=lambda a:a/np.linalg.norm(a,axis=-1,keepdims=True)
E0=np.array([2.30,-6.30,7.78]); AX=unit(np.array([.36,-.93,-.05])); UU=unit(np.cross([0,0,1.],-AX)); UU=UU if UU[0]>0 else -UU; VV=np.cross(UU,AX); VV=VV if VV[2]>0 else -VV; REYE=.76
def hole(P,ins):
    K=[p for p,x in zip(P,ins) if not x]; R=[p for p,x in zip(P,ins) if x]; S={(p[i],p[(i+1)%len(p)]) for p in K for i in range(len(p))}; nx={}
    for p in R:
        for i in range(len(p)):
            a,b=p[i],p[(i+1)%len(p)]
            if (b,a) in S: assert a not in nx,'구멍 둘레가 겹침'; nx[a]=b
    LL=[]
    while nx: a=next(iter(nx)); r=[a]; b=nx.pop(a); 
    # 위 한 줄은 아래에서 다시
    return K,R
def hole(P,ins):
    K=[p for p,x in zip(P,ins) if not x]; R=[p for p,x in zip(P,ins) if x]; S={(p[i],p[(i+1)%len(p)]) for p in K for i in range(len(p))}; nx={}
    for p in R:
        for i in range(len(p)):
            a,b=p[i],p[(i+1)%len(p)]
            if (b,a) in S: assert a not in nx,'구멍 둘레가 겹침'; nx[a]=b
    out=[]
    while nx:
        a=next(iter(nx)); r=[a]; b=nx.pop(a)
        while b!=a: r.append(b); b=nx.pop(b)
        out.append(r)
    return K,out
def fair(P,ins,v2):      # 톱니를 줄임: 구멍 안쪽 이웃이 둘 이상인 면도 넣고, 이웃이 하나뿐인 면은 뺌
    ins=ins.copy(); E={}
    for k,p in enumerate(P):
        for i in range(len(p)): E.setdefault(tuple(sorted((p[i],p[(i+1)%len(p)]))),[]).append(k)
    nb=[[] for _ in P]
    for a in E.values():
        if len(a)==2: nb[a[0]].append(a[1]); nb[a[1]].append(a[0])
    for _ in range(6): c=np.array([sum(ins[j] for j in n) for n in nb]); ins=np.where(c>=3,True,np.where(c<=1,False,ins))
    return ins
def patch(v,P,ins,to2,to3,slit,cu,ru,cv,rv,fs,F=FUR):
    """구멍 → 고리 → 틈. slit(각 φ) = 틈 위의 (u,v). 반환 v,P,고리들(처음 = 둘레)"""
    K,LL=hole(P,ins); LL.sort(key=len); L_=LL[-1]; assert len(LL)==1,[len(x) for x in LL]; m=len(L_); B=to2(v[L_]); ph=np.unwrap(np.arctan2((B[:,1]-cv(B[:,0]))/rv,(B[:,0]-cu)/ru)); sg=np.sign(ph[-1]-ph[0]); 
    ev=ph[0]+sg*np.arange(m)*2*np.pi/m; ev+=np.mean(ph-ev); j=np.argmin(np.abs(np.angle(np.exp(1j*ev)))); ev-=np.angle(np.exp(1j*ev[j])); V=[v]; k=len(v); R=[np.array(L_)]; Q=list(K); prev=R[0]
    for f in fs: g=ph*(1-f)+ev*f; S=slit(g); X=B*(1-f)+S*f; q=to3(X); V.append(q); cur=np.arange(k,k+m); Q+=[[int(prev[i]),int(prev[(i+1)%m]),int(cur[(i+1)%m]),int(cur[i])] for i in range(m)]; R.append(cur); prev=cur; k+=m
    return np.concatenate(V),Q,R,ev
# ── 눈(반쪽) ──
X1=2.96; lashz=lambda x:7.30+.20*((x-2.30)/.68)**2; EB=lambda p:ev(L.eyes,p)
def surf_xz(x,z_): o=np.stack([x,np.full_like(x,-12.),z_],-1); return cast(FUR,o,[0,1.,0])[0]
xs=np.linspace(1.5,2.4,91); qq=surf_xz(xs,lashz(xs)); X0=xs[np.where(EB(qq)>.03)[0][-1]+1] if (EB(qq)>.03).any() else 1.62; X0=max(X0,1.62); print('눈 안쪽 끝',X0); L.earon(0); xs=np.linspace(X0,X1,41); C3=surf_xz(xs,lashz(xs)); to2=lambda p:np.stack([(p-E0)@UU,(p-E0)@VV],-1); to3=lambda q:cast(FUR,E0+q[...,:1]*UU+q[...,1:]*VV+AX*4,-AX)[0]
C2=to2(C3); cu=(C2[0,0]+C2[-1,0])/2; ru=(C2[-1,0]-C2[0,0])/2; line=lambda u:np.interp(u,C2[:,0],C2[:,1]); print('눈 틈',C2[[0,20,-1]].round(2).tolist())
slit=lambda g:np.stack([cu+ru*np.cos(g),line(cu+ru*np.cos(g))],-1)
c=np.array([v[p].mean(0) for p in P]); q=to2(c); near=((c-E0)@AX>.0)&(np.linalg.norm(c-E0,axis=1)<1.7); ds=np.hypot(np.maximum(np.abs(q[:,0]-cu)-ru,0),q[:,1]-line(q[:,0])); up=q[:,1]>line(q[:,0]); ins=near&((ds<.30)|(up&(((q[:,0]-cu)/.86)**2+((q[:,1]-line(q[:,0]*0+cu))/1.12)**2<1)))
ins=fair(P,ins,q); print('눈 구멍 면',ins.sum()); v,P,Re,evE=patch(v,P,ins,to2,to3,slit,cu,ru,lambda u:line(u)+.12,.6,[.17,.33,.48,.62,.75,.87,1.])
W=np.zeros(len(v)); rid=np.concatenate(Re[1:-1]); W[rid]=1; W[Re[0]]=.8; bd=np.r_[bd,np.zeros(len(v)-len(bd),bool)]
v=relax(FUR,v,P,10,.45,W); v[bd,0]=0; nE=len(Re[0])
# ── 귀 ──
from scipy.interpolate import RegularGridInterpolator as RG
L.earon(1); NU,NV=90,140; ES,er=ear_surface(NU,NV); ES=ES.reshape(NV,NU,3); er=er.reshape(NV,NU); EN=np.cross(np.gradient(ES,axis=1),np.gradient(ES,axis=0)); EN=unit(EN); g_=(np.linspace(0,1,NV),np.linspace(0,1,NU)); IS=RG(g_,ES); IN=RG(g_,EN); ERF=lambda p:ev(L.earv,p)
c=np.array([v[p].mean(0) for p in P]); L.earon(0); ins=(ERF(c)<.10)&(c[:,2]>7.2); L.earon(1); ins=fair(P,ins,None); K,LL=hole(P,ins); LL.sort(key=len); Lo=LL[-1]; m=len(Lo); print('귀 구멍',[len(x) for x in LL])
def ring(t,g,sh=1.):      # 고리: g = 각, 한 바퀴에 앞면(0~π) → 뒷면
    cu_=np.sign(np.cos(g))*np.abs(np.cos(g))**.72; u=np.clip(.5-.5*cu_*sh,0,1); w=np.sign(np.sin(g))*np.abs(np.sin(g))**.7; q=np.stack([np.full_like(u,t),u],-1); return IS(q)+IN(q)*(w*.2)[:,None]
g0=np.arange(m)*2*np.pi/m; B=v[Lo]; best=None
for sg in (1,-1):
    for s_ in range(m):
        q=ring(.13,sg*(g0+g0[s_])); e=((q-B)**2).sum()
        if best is None or e<best[0]: best=(e,sg*(g0+g0[s_]))
g=best[1]; j=np.argmin(np.abs(np.angle(np.exp(1j*g)))); V=[v]; k=len(v); Q=list(K); prev=np.array(Lo); TT=[.12,.165,.21,.255,.30,.345,.39,.435,.48,.525,.57,.615,.66,.705,.745,.785,.82,.855,.89,.92,.95,.975,1.0,1.02,1.04]; from scipy.interpolate import PchipInterpolator as PC; shr=PC([0,.66,.745,.82,.89,.95,1.0,1.04],[1,1,.99,.95,.87,.74,.54,.27]); ids=[]
for n_,t_ in enumerate(TT):
    q=ring(min(t_,1.),g,float(shr(t_)))
    if t_>1: tg=unit(IS(np.array([[1.,.5]]))-IS(np.array([[.9,.5]]))); q=q+tg*.13*(t_-1)/.04
    if n_==0: q=q*.75+B*.25
    q=stick(FUR if n_<3 else ERF,q,8,.08); V.append(q); cur=np.arange(k,k+m); k+=m; Q+=[[int(prev[i]),int(prev[(i+1)%m]),int(cur[(i+1)%m]),int(cur[i])] for i in range(m)]; prev=cur; ids.append(cur)
# 끝: 앞뒤를 짝지어 닫음
o=[int(prev[(j+i)%m]) for i in range(m)]; h=m//2
for i in range(h): a,b,c_,d=o[i],o[i+1],o[(m-i-1)%m],o[(m-i)%m]; f=[a,b,c_,d]; f=[x for n,x in enumerate(f) if x not in f[:n]]; Q.append(f) if len(f)>2 else None
if m%2: pass
v=np.concatenate(V); P=Q; W=np.zeros(len(v)); W[np.concatenate(ids[:5])]=1; W[Lo]=1; W[np.concatenate(ids[5:])]=.45; v=relax(FUR,v,P,8,.4,W); W[:]=0; W[np.concatenate(ids[7:])]=1; v=relax(ERF,v,P,10,.5,W); bd=np.r_[bd,np.zeros(len(v)-len(bd),bool)]; v[bd,0]=0
# ── 발가락 둘레를 촘촘하게 ──
def refine(F,v,P,W):
    M={}; new=[]; k=len(v)
    for p,w in zip(P,W):
        if w and len(p) in (3,4):
            for i in range(len(p)):
                e=tuple(sorted((p[i],p[(i+1)%len(p)])))
                if e not in M: M[e]=k+len(new); new.append((v[e[0]]+v[e[1]])/2)
    Q=[]
    for p,w in zip(P,W):
        mids=[M.get(tuple(sorted((p[i],p[(i+1)%len(p)])))) for i in range(len(p))]
        if w and len(p) in (3,4): m=k+len(new); new.append(v[p].mean(0)); Q+=[[p[i],mids[i],m,mids[i-1]] for i in range(len(p))]
        else: Q.append([x for i in range(len(p)) for x in (p[i],mids[i]) if x is not None])
    return np.r_[v,stick(F,np.array(new),4,.08)],Q
c=np.array([v[p].mean(0) for p in P]); ins=((c[:,1]<-5.75)&(c[:,2]<1.7)&(c[:,0]>2.2))|((c[:,1]>9.0)&(c[:,2]<1.9))|((c[:,1]>8.0)&(c[:,2]>5.2)); print('발가락 면',ins.sum()); n_=len(v); v,P=refine(FUR,v,P,ins); bd=np.r_[bd,np.abs(v[n_:,0])<2e-3]; v[bd,0]=0; W=np.zeros(len(v)); W[n_:]=1; W[sorted({i for p,x in zip(P,range(len(P))) if (lambda c:(c[1]<-5.85 and c[2]<1.6 and c[0]>2.3) or c[1]>9.1 or (c[1]>8.0 and c[2]>5.3))(v[p].mean(0)) for i in p})]=1; v=relax(FUR,v,P,6,.4,W); v[bd,0]=0
# ── 뒤집어 붙이기 ──
bd=np.abs(v[:,0])<1e-6; idx=np.full(len(v),-1); new=[]; k=len(v)
for i in range(len(v)):
    if bd[i]: idx[i]=i
    else: idx[i]=k; new.append(v[i]*[-1,1,1]); k+=1
v=np.r_[v,np.array(new)]; P=P+[[int(idx[i]) for i in p[::-1]] for p in P]; Rr=[idx[r] for r in Re]
# ── 입 ──
xs=np.linspace(0,1.62,28); zz=[]
for x in xs:
    zc=np.linspace(4.2,6.0,181); p=surf_xz(np.full_like(zc,x),zc); g=ev(L.crease,p); i=np.where((g[:-1]<0)&(g[1:]>=0))[0]; zz.append(zc[i[-1]]+.01*g[i[-1]]/(g[i[-1]]-g[i[-1]+1]) if len(i) else np.nan)
zz=np.array(zz); print('입술 선 높이',zz.round(2).tolist()); ok=np.isfinite(zz); zz=np.interp(xs,xs[ok],zz[ok]); from scipy.ndimage import gaussian_filter1d; zz=gaussian_filter1d(np.r_[zz[:0:-1],zz],1.5)[len(zz)-1:]
XM=1.55; ml=lambda x:np.interp(np.abs(x),xs,zz); t2=lambda p:p[...,[0,2]]; t3=lambda q:surf_xz(q[...,0],q[...,1]); mslit=lambda g:np.stack([XM*np.cos(g),ml(XM*np.cos(g))],-1)
c=np.array([v[p].mean(0) for p in P]); q=t2(c); X=np.linspace(-XM,XM,80); ds=np.min(np.hypot(q[:,None,0]-X,q[:,None,1]-ml(X)),1); ins=(c[:,1]<-6.6)&(ds<.36); ins=fair(P,ins,q); print('입 구멍 면',ins.sum())
v,P,Rm,evM=patch(v,P,ins,t2,t3,mslit,0,XM,ml,.5,[.22,.42,.6,.76,.89,1.]); W=np.zeros(len(v)); W[np.concatenate(Rm[1:-1])]=1; W[Rm[0]]=.7; v=relax(FUR,v,P,8,.4,W)
P=orient(FUR,v,P); print('점',len(v),'면',len(P),'고리',len(Re[0]),len(Rm[0]))
import pickle; pickle.dump(dict(v=v,P=P,Re=Re,Rr=Rr,Rm=Rm,evE=evE,evM=evM,xs=xs,zz=zz),open('step2.pkl','wb'))
wire(v,P,[('front',1250,1200,150,(625,1640)),('q',1000,1200,110,(420,1150)),('back',1000,1200,120,(620,1300))],'w.jpg',mark=[((0,0,230),Re[-1]),((0,0,230),Rm[-1])])
