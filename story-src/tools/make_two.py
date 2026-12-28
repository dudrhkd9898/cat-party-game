# 2챕터 '곰이 나왔다' 소품(2026-12-28 밤): 곰(사용자 그림), 창고, 벽·못·톱, 공, 문, 묵, 벌, 도장 물건, 9번 물건. 앞 = -Y, 위 = Z, m(고양이 키 0.5m). 결과 = co/data/two.json
# python3 make_two.py [이름,이름…] 이름을 주면 그것만 다시 빚음
import sys, json, time, os, base64; sys.path.insert(0,'/home/claude/ch1/tools'); ARG=sys.argv[1:]; sys.argv=sys.argv[:1]
from make_new import *
def smax(a,b,k): return -smin(-a,-b,k)
CORAL=tone('#ea7f69','#ffab97','#b7564a'); TEAL=tone('#5fb8ae','#97dbd0','#3c8580'); WOODH=tone('#dcb077','#f3d3a2','#ad7f4f'); WOODD=tone('#b57f52','#d6a578','#83573a'); DARK='#33241f'; LAVS=tone('#bdaabf','#d5c6d6','#8f7f9b'); SUN=tone('#ffc440','#ffe08a','#d8921a')
SCARF=['#e0605a','#fff0d6','#5bb3b4']
# ── 겉면을 바로 짜는 것들: 색 경계와 모서리가 또렷함. 모두 (점, 면, 방향, 색, 가림) ──
import shapely, shapely.geometry as sg
def merge(L):
    o=0; F=[]
    for v,T,*_ in L: F.append(T+o); o+=len(v)
    return np.concatenate([m[0] for m in L]),np.concatenate(F),np.concatenate([m[2] for m in L]),np.concatenate([m[3] for m in L]),np.concatenate([m[4] for m in L])
def paint(P,T,N,col,ao=None): ao=np.ones(len(P)) if ao is None else np.broadcast_to(ao,len(P)).astype(float); return P,T,N,np.clip(col(P,N,ao),0,1),ao
def orient(P,T,N): f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); b=np.einsum('ij,ij->i',f,N[T].mean(1))<0; T=T.copy(); T[b]=T[b][:,::-1]; return T
def sf(f,col,lo,hi,h,tris,ground=True,k=0): B=Blob().add(f,col) if not isinstance(f,Blob) else f; return surface(B,lo,hi,h,tris,ground,False)
def rbox(c,h,r,col,R=None,seg=2,ao=1.0,floor=None):      # 모서리가 둥근 상자
    h=np.array(h,float); r=min(r,h.min()*.98); g=np.r_[-1-np.linspace(1,0,seg+1)[:-1]*0-np.linspace(seg,1,seg)*1e-3*0,0][:0]; a=np.sin(np.linspace(-pi/4,0,seg+1)) ; P=[];N=[];T=[];o=0
    t=np.tan(np.linspace(-pi/4,0,seg+1)); U=[]      # 면마다: 둥근 가장자리의 방향
    for ax in range(3):
        b_,c_=[(1,2),(2,0),(0,1)][ax]
        for s in (-1,1):
            g1=np.r_[[(-1,q) for q in t],[(1,-q) for q in t[::-1]]]; m=len(g1); d=np.zeros((m,m,3)); b0=np.zeros((m,m,3)); d[...,ax]=s; d[...,b_]=g1[:,1][:,None]; d[...,c_]=g1[:,1][None]; b0[...,ax]=s*(h[ax]-r); b0[...,b_]=(g1[:,0]*(h[b_]-r))[:,None]; b0[...,c_]=(g1[:,0]*(h[c_]-r))[None]; n=d/np.linalg.norm(d,axis=-1,keepdims=True); P.append((b0+n*r).reshape(-1,3)); N.append(n.reshape(-1,3)); i=(np.arange(m-1)[:,None]*m+np.arange(m-1)[None]).ravel()+o; T+=[np.c_[i,i+1,i+m],np.c_[i+1,i+m+1,i+m]]; o+=m*m
    P,N,T=np.concatenate(P),np.concatenate(N),np.concatenate(T); R=np.eye(3) if R is None else R; P=P@R.T+np.array(c,float); N=N@R.T; q=np.full(len(P),float(ao)) if floor is None else np.clip(.45+.55*sm(0,floor,P[:,2]),0,1)*ao; return paint(P,orient(P,T,N),N,col,q)
def lath(prof,col,c=(0,0,0),n=28,ao=1.0,cap_=True):      # 돌려 만든 그릇. prof = [(반지름,높이)…], 이음매마다 매끈하게(같은 점을 두 번 쓰면 꺾임)
    A=np.array(prof,float); d=np.gradient(A,axis=0); same=np.r_[False,np.linalg.norm(np.diff(A,axis=0),axis=1)<1e-9]
    nr=np.zeros_like(A)
    for i in range(len(A)):
        e=[]
        if i>0 and not same[i]: e.append(A[i]-A[i-1])
        if i<len(A)-1 and not same[i+1]: e.append(A[i+1]-A[i])
        q=sum(v/max(np.linalg.norm(v),1e-9) for v in e); nr[i]=np.array([q[1],-q[0]])/max(np.linalg.norm(q),1e-9)
    t=np.arange(n)/n*2*pi; P=np.stack([A[:,0][:,None]*np.cos(t),A[:,0][:,None]*np.sin(t),np.broadcast_to(A[:,1][:,None],(len(A),n))],-1); N=np.stack([nr[:,0][:,None]*np.cos(t),nr[:,0][:,None]*np.sin(t),np.broadcast_to(nr[:,1][:,None],(len(A),n))],-1); T=[]
    for i in range(len(A)-1):
        if same[i+1]: continue
        j=np.arange(n); k=(j+1)%n; T+=[np.c_[i*n+j,i*n+k,i*n+n+j],np.c_[i*n+k,i*n+n+k,i*n+n+j]]
    P=P.reshape(-1,3)+np.array(c,float); N=N.reshape(-1,3); T=np.concatenate(T); a=np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1); T=T[a>1e-10]; return paint(P,orient(P,T,N),N,col,ao)
def inset(Q,r): e=np.roll(Q,-1,0)-Q; e/=np.maximum(np.linalg.norm(e,axis=1,keepdims=True),1e-9); m=np.c_[e[:,1],-e[:,0]]; a=np.roll(m,1,0); b=(a+m)/2; return Q-b/np.maximum((b**2).sum(1,keepdims=True),.25)*r
def fitr(R,r):      # 모서리를 둥글리는 폭: 모양이 꼬이지 않을 만큼
    while r>2e-4:
        L=[inset(Q,r) for Q in R]
        if sg.Polygon(L[0],L[1:]).is_valid and all(len(Q)<3 or (np.einsum('ij,ij->i',np.roll(q,-1,0)-q,np.roll(Q,-1,0)-Q)>0).all() for q,Q in zip(L,R)): return r
        r*=.7
    return 0.
def cutout(poly,y0,y1,col,r0=.010,ao=1.0,edge=None):      # 평면 모양(x,z)을 앞뒤 두께 y0(앞)~y1(뒤)로. 앞뒤 모서리를 둥글림
    out=[]
    for g in (poly.geoms if hasattr(poly,'geoms') else [poly]):
        g=sg.polygon.orient(g,1.0); rings=[np.array(g.exterior.coords)[:-1]]+[np.array(q.coords)[:-1] for q in g.interiors]; r=fitr(rings,r0); ins=[]; P=[];N=[];T=[];o=0
        for Q in rings:
            e=np.roll(Q,-1,0)-Q; e/=np.maximum(np.linalg.norm(e,axis=1,keepdims=True),1e-9); m=np.c_[e[:,1],-e[:,0]]; a=np.roll(m,1,0); b=(a+m)/2; b/=np.maximum((b**2).sum(1,keepdims=True),.25); ins.append(Q-b*r); soft=(a*m).sum(1)>.75
            for i in range(len(Q)):      # 변마다 네모 셋(앞 모서리, 옆, 뒤 모서리)
                j=(i+1)%len(Q); n0=(b[i]/np.linalg.norm(b[i]) if soft[i] else m[i]); n1=(b[j]/np.linalg.norm(b[j]) if soft[j] else m[i]); I,O=Q-b*r,Q; w=.35
                rows=[(I[i],I[j],y0,-1.0,.0),(I[i]*w+O[i]*(1-w),I[j]*w+O[j]*(1-w),y0+r*.35,-.72,.72),(O[i],O[j],y0+r,-.0,1.),(O[i],O[j],y1-r,.0,1.),(I[i]*w+O[i]*(1-w),I[j]*w+O[j]*(1-w),y1-r*.35,.72,.72),(I[i],I[j],y1,1.0,.0)]
                for p,q,y,ny,nn in rows: P+=[(p[0],y,p[1]),(q[0],y,q[1])]; N+=[(n0[0]*nn,ny,n0[1]*nn),(n1[0]*nn,ny,n1[1]*nn)]
                for k in range(4): T+=[(o+2*k,o+2*k+1,o+2*k+2),(o+2*k+1,o+2*k+3,o+2*k+2)]
                o+=12
        f=sg.Polygon(ins[0],ins[1:]); tr=[t for t in shapely.get_parts(shapely.constrained_delaunay_triangles(f))] if hasattr(shapely,'constrained_delaunay_triangles') else [t for t in shapely.ops.triangulate(f) if f.contains(t.representative_point())]
        for y,ny in ((y0,-1.),(y1,1.)):
            for t in tr:
                q=np.array(t.exterior.coords)[:3]; P+=[(a[0],y,a[1]) for a in q]; N+=[(0,ny,0)]*3; T.append((o,o+1,o+2)); o+=3
        P=np.array(P,float);N=np.array(N,float);N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9);T=np.array(T); _,ix,iv=np.unique(np.round(np.c_[P,N],5),axis=0,return_index=True,return_inverse=True); iv=iv.ravel(); P,N,T=P[ix],N[ix],iv[T]; T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]; out.append(paint(P,orient(P,T,N),N,col,ao))
    return merge(out)
def moved(m,t=(0,0,0),R=None,s=1.0): R=np.eye(3) if R is None else R; return (m[0]*s)@R.T+np.array(t,float),m[1],m[2]@R.T,m[3],m[4]
def rect(x0,z0,x1,z1,r=.012): return sg.box(x0,z0,x1,z1).buffer(-r).buffer(r,quad_segs=3)
def polyshape(k,s,x=0,z=0,a=0,g=0.,r=.012):
    if k=='o': return sg.Point(x,z).buffer(s/2+g,quad_segs=10)
    p=sg.box(-s/2,-s/2,s/2,s/2) if k=='s' else sg.Polygon([(-s/2,-s/(2*np.sqrt(3))),(s/2,-s/(2*np.sqrt(3))),(0,s/np.sqrt(3))]); p=p.buffer(g,join_style='mitre').buffer(-r).buffer(r,quad_segs=3); c,d=np.cos(np.radians(a)),np.sin(np.radians(a)); return sg.Polygon([(x+u*c-v*d,z+u*d+v*c) for u,v in p.exterior.coords])
TONES=lambda base,k,seed=1:(lambda R:[tone(lin(base)*R.uniform(.94,1.05),lin(base)*.55+.45*np.minimum(1,lin(base)*1.5),lin(base)*.55) for _ in range(k)])(np.random.RandomState(seed))
def boards(poly,y0,y1,base,w,vert=True,gap=.009,r=.010,seed=1):      # 모양을 널빤지로 나눔
    x0,z0,x1,z1=poly.bounds; a,b=(x0,x1) if vert else (z0,z1); n=max(1,int(round((b-a)/w))); w=(b-a)/n; C=TONES(base,n,seed); L=[]
    for i in range(n):
        q=(sg.box(a+i*w+gap/2,z0-1,a+(i+1)*w-gap/2,z1+1) if vert else sg.box(x0-1,a+i*w+gap/2,x1+1,a+(i+1)*w-gap/2)).intersection(poly)
        for g in (q.geoms if hasattr(q,'geoms') else [q]):
            if g.area>.0004: L.append(cutout(g.simplify(.0008),y0,y1,C[i],r))
    x=poly.buffer(-.004); L.append(cutout(x.simplify(.001),y0+.012,y1-.012,tone('#8d6238','#8d6238','#6d4a2a'),.002)); return merge(L)
# ── 곰: 키 1 로 빚고 .92 로 줄임. 뼈마다의 무게도 함께 ──
BK=.92; BONES={'hip':(0,0,.24),'chest':(0,0,.42),'head':(0,.01,.575),'armL':(.165,0,.500),'armR':(-.165,0,.500),'legL':(.098,0,.200),'legR':(-.098,0,.200)}
def ring(c,rx,ry,r,n,h=.0075,tris=230):      # 목도리 고리: 마디마다 한 색, 마디 사이에 얕은 골
    L=[]
    for i in range(n):
        t=(i+.5)/n*2*pi-pi/2; d=V(np.cos(t),np.sin(t),0); q=V(*c)+d*V(rx,ry,0); f=both(lambda p:tor((0,0,0),rx,r)((p-V(*c))*V(1,rx/ry,1)),lambda p,t=t:np.abs(wrap(np.arctan2((p[...,1]-c[1])*rx/ry,p[...,0]-c[0])-t))*rx-rx*pi/n+.0005,.010); m=r+rx*pi/n+.01; L.append(sf(f,tone(SCARF[i%3]),q-V(m,m,r+.015),q+V(m,m,r+.015),h,tris,False))
    return L
def bear():
    f=tone('#a8693f','#c58a5b','#74432a'); h=tone('#eec48a','#fbdfb2','#c4925c'); B=Blob()
    torso=lambda p:smin(ell((0,.005,.315),(.200,.172,.200))(p),ell((0,.0,.470),(.150,.130,.130))(p),.08); B.add(torso,f)
    for s in (-1,1):
        B.add(cap((s*.100,.0,.195),(s*.104,-.006,.060),.092,.084),f,.045).add(ell((s*.104,-.022,.034),(.086,.096,.036)),f,.03)
        B.add(cap((s*.158,.0,.500),(s*.245,-.012,.330),.066,.064),f,.035).add(ell((s*.258,-.018,.292),(.062,.060,.064)),f,.03)
        B.add(cut(ell((s*.158,.012,.915),(.076,.044,.074)),ell((s*.158,-.050,.917),(.050,.030,.048)),.012),f,.030)
    B.add(ell((0,.005,.750),(.218,.192,.178)),f,.03).add(ell((0,-.060,.700),(.165,.135,.120)),f,.05).add(ell((0,-.150,.692),(.066,.050,.046)),f,.03).add(ell((0,.178,.245),(.046,.042,.046)),f,.012); W=((-.36,-.30,-.02),(.36,.26,1.02))
    L=[surface(B,*W,.0105,5600)]
    L.append(sf(both(ell((0,-.036,.322),(.158,.151,.176)),lambda p:p[...,1]+.03,.01),h,(-.18,-.21,.13),(.18,-.01,.52),.0085,800,False)); L.append(sf(Blob().add(ell((0,-.172,.692),(.082,.062,.058)),h).add(ell((0,-.232,.722),(.031,.020,.022)),'#4a2a20',.0),None,(-.10,-.27,.62),(.10,-.09,.77),.0050,1300,False))
    L.append(sf(join([tube([(0,-.2355,.702),(0,-.2375,.684)],.0042),tube([(-.030,-.2235,.682),(-.015,-.2335,.671),(0,-.2375,.682),(.015,-.2335,.671),(.030,-.2235,.682)],.0042)],.001),'#5c382a',(-.05,-.26,.65),(.05,-.20,.72),.0022,500,False))
    for s in (-1,1): L.append(sf(ell((s*.158,-.020,.917),(.047,.016,.045)),h,(s*.158-.06,-.05,.86),(s*.158+.06,.01,.98),.0055,240,False))
    n=15      # 목도리: 도톰한 마디 열다섯. 마디마다 한 색
    L+=ring((0,0,.578),.140,.126,.047,n)
    for i in range(4): L.append(rbox((.082+.006*i,-.176-.004*i,.530-.052*i),(.043,.022,.029),.020,tone(SCARF[(i+1)%3]),rotx(-.08)@roty(-.10),3))
    return merge(L)
PARTS=[('chest',ell((0,0,.45),(.16,.14,.13))),('hip',ell((0,0,.29),(.20,.17,.17))),('head',join([ell((0,.0,.76),(.215,.19,.17)),ell((0,-.18,.69),(.09,.07,.06)),ell((.158,0,.915),(.07,.05,.07)),ell((-.158,0,.915),(.07,.05,.07))],.001))]+[(f'arm{n}',join([cap((s*.185,0,.455),(s*.25,-.01,.31),.055,.06)],0)) for n,s in (('L',1),('R',-1))]+[(f'leg{n}',cap((s*.102,-.01,.14),(s*.104,-.02,.03),.085,.09)) for n,s in (('L',1),('R',-1))]
def weights(v):
    D=np.stack([f(v) for _,f in PARTS],-1); sc=(np.abs(v[:,2]-.578)<.054)&(np.hypot(v[:,0],v[:,1]*1.1)>.150); e=(v[:,1]<-.145)&(v[:,2]<.57)&(v[:,2]>.33)&(v[:,0]>.03)
    D-=D.min(1,keepdims=True); W=np.exp(-D/.020); W[sc|e]=0; W[sc|e,0]=1; W/=W.sum(1,keepdims=True); return W
def beareye():
    B=Blob()
    for s in (-1,1): B.add(ell((s*.088,-.1705,.772),(.0270,.0160,.0345),rotz(s*.42)),DARK,.0).add(ell((s*.088-.0085,-.1875+.004*(s<0)*0,.7865),.0088),'#ffffff',.0)
    return B
def bearlid(k):      # 웃는 눈(∩)과 감은 눈(∪)
    f=lambda x,z:-.1755-.004-(.012*(1-((abs(x)-.088)/.04)**2)); L=[]
    for s in (-1,1): L.append(sf(tube([(s*.088+.030*np.cos(a),f(s*.088+.030*np.cos(a)*s,0),.768+k*(.026*np.sin(a)-.010)) for a in np.linspace(.12*pi,.88*pi,8)],.0062,.001),DARK,(s*.088-.05,-.22,.72),(s*.088+.05,-.15,.82),.0030,420,False))
    return merge(L)
# ── 창고(가운데 = 땅, 앞 = -Y). 너비 2.7, 깊이 1.7 ──
def hbase():
    B=Blob().add(box((0,0,.035),(1.44,.94,.065),.035),LAVS); R=np.random.RandomState(7)
    for x0,y0,dx,dy,n in ((-1.38,-.93,2.76,0,9),(-1.38,.93,2.76,0,9),(-1.43,-.80,0,1.6,5),(1.43,-.80,0,1.6,5)):
        for i in range(n): u=(i+.5)/n; w=(abs(dx)+abs(dy))/n/2*.94; B.add(box((x0+dx*u,y0+dy*u,.035+R.uniform(0,.012)),(w if dx else .075,w if dy else .075,.062),.036),tone(lin('#bdaabf')*R.uniform(.92,1.07),'#d9cbd9','#8f7f9b'),.004)
    return B
def hframe():
    B=Blob()
    for x in (-1.33,1.33):
        for y in (-.83,.83): B.add(cap((x,y,.06),(x,y,1.16),.066),WOODD,.004)
    for x in (.215,1.215): B.add(cap((x,-.83,.06),(x,-.83,1.12),.054),WOODD,.004)
    B.add(cap((-1.33,-.83,1.075),(1.33,-.83,1.075),.045),WOODD,.004)
    for y in (-.83,.83): B.add(cap((-1.42,y,1.14),(1.42,y,1.14),.066),WOODD,.004)
    for x in (-1.33,1.33): B.add(cap((x,-.92,1.13),(x,.92,1.13),.055),WOODD,.004)
    return B
roofz=lambda y:1.86-np.abs(y)*.72
def hside(s):
    p=sg.Polygon([(-.82,.03),(.82,.03),(.82,roofz(.82)-.03),(0,roofz(0)-.03),(-.82,roofz(.82)-.03)]); return moved(boards(p,-.034,.034,'#e2b67c',.205,True,seed=3+s),(s*1.33,0,0),rotz(pi/2))
def hback(): return moved(boards(rect(-1.30,.04,1.30,1.14),-.034,.034,'#e2b67c',.20,True,seed=9),(0,.83,0),rotz(pi))
def hroof():
    B=Blob(); c2=tone('#f0907a','#ffb8a6','#bd5e50'); th=np.arctan(.72)
    for s in (-1,1):
        R=rotx(-s*th) if s>0 else rotx(th)
        for k in range(4):
            u=.10+k*.285; y=s*u*np.cos(th); z=1.915-u*np.sin(th)+.012*k*0; q=(rotx(-(th+.09)) if s>0 else rotx(th+.09))
            def f(p,y=y,z=z,q=q,k=k): e=(p-V(0,y,z))@q; e=e.copy(); L=np.abs(((e[...,0]/.30+.5*(k%2))%1)-.5)*2; e[...,1]=e[...,1]*s-.018*(1-L**2)*1.6; return box((0,0,0),(1.58,.175,.034),.030)(e)*.92
            B.add(f,groove(CORAL if k%2 else c2,'#a84c40',lambda p,k=k:(np.abs(((p[...,0]/.30+.5*(k%2))%1)-.5)-.0)*.30-.150+.0,.007) if 0 else (CORAL if k%2 else c2),.0)
    B.add(cap((-1.56,0,1.945),(1.56,0,1.945),.066),tone('#d9695a','#f59683','#a34a40'),.004)
    for s in (-1,1): B.add(lambda p,s=s:cap((s*.90,0,1.86),(s*1.02,0,2.24),.235,.045)(p*V(1,1.35,1)),CORAL,.02)
    return merge([surface(B,(-1.72,-1.32,.86),(1.72,1.32,2.36),.021,5600,False)]+[sf(cap((s*.915,-.085,1.98),(s*.985,-.075,2.15),.085,.030),tone('#ffd0c4','#fff0ea','#e09c90'),(s*.95-.14,-.2,1.85),(s*.95+.14,.0,2.22),.011,420,False) for s in (-1,1)])
HOLES=[('s',.300,-.465,.655,30),('t',.215,.015,.715,60),('o',.320,.480,.640,0),('o',.190,-.480,.215,0),('t',.370,-.020,.255,30),('s',.180,.480,.215,60)]      # 모양, 크기, 자리(판 가운데에서), 도는 각(도)
def shape2(k,s,g=0.):
    def f(q):
        if k=='o': return np.hypot(q[...,0],q[...,1])-s/2-g
        if k=='s': a=np.abs(q[...,:2])-s/2+.012; return np.linalg.norm(np.maximum(a,0),axis=-1)+np.minimum(a.max(-1),0)-.012-g
        r=s/(2*np.sqrt(3)); L=[q[...,0]*np.cos(a)+q[...,1]*np.sin(a)-(r-.012) for a in (-pi/2,pi/6,5*pi/6)]; return smax(smax(L[0],L[1],.012),L[2],.012)-.012-g
    return f
def turned(k,s,x,z,a,g=0.): c,d=np.cos(np.radians(a)),np.sin(np.radians(a)); return lambda p:shape2(k,s,g)(np.stack([(p[...,0]-x)*c+(p[...,2]-z)*d,-(p[...,0]-x)*d+(p[...,2]-z)*c],-1))
PRECT=rect(-.705,.0,.705,.92,.02)
def panel(): return boards(PRECT,-.034,.034,'#e6bd86',.235,True,seed=2)
def mend():      # 구멍 여섯 뚫린 벽
    p=PRECT
    for k,s_,x,z,a in HOLES: p=p.difference(polyshape(k,s_,x,z,a,.006))
    return boards(p,-.034,.034,'#e6bd86',.235,True,seed=2)
def piece(i): k,s,_,_,_=HOLES[i]; return cutout(polyshape(k,s,0,0,0,-.004,.018),-.048,.030,{'s':TEAL,'t':SUN,'o':CORAL}[k],.014)
def door():      # 경첩 = 왼쪽(x=0)
    L=[boards(rect(.005,.01,.875,.935,.02),-.030,.030,'#66bdb0',.145,True,seed=6)]+[rbox((.44,-.036,z),(.40,.013,.040),.011,WOODD) for z in (.17,.76)]
    L.append(sf(ell((.78,-.062,.47),(.036,.030,.036)),SUN,(.73,-.10,.42),(.83,-.02,.52),.006,500,False)); L.append(sf(join([ell((.44,-.034,.475),(.066,.014,.055)),*[ell((.44+x,-.034,.475+z),(.023,.013,.028)) for x,z in ((-.080,.050),(-.029,.084),(.029,.084),(.080,.050))]],.001),tone('#fff1da'),(.32,-.06,.40),(.56,-.02,.61),.0055,900,False)); return merge(L)
# ── 재료 ──
ST=tone('#b9b3c4','#e3dee9','#837c93')
def nail(k='o'):
    g=moved(cutout(polyshape(k,.120 if k!='t' else .145,0,0,0,0,.010),-.020,.020,{'o':CORAL,'s':TEAL,'t':SUN}[k],.008),(0,0,.235),rotx(pi/2)); return merge([lath([(.0035,.004),(.013,.10),(.020,.225)],ST,n=14),g])
def nail0(): return merge([lath([(.0035,.004),(.014,.10),(.024,.250)],ST,n=16),lath([(.0,.246),(.058,.246),(.068,.254),(.068,.268),(.058,.279),(.0,.282)],ST,n=24)])
def saw():
    L=[(-.185,.066)]
    for i in range(13): x=-.17+i*.030; L+=[(x,.062),(x+.015,.044)]
    L+=[(.215,.062),(.215,.118),(-.185,.158)]; w=tone('#d27a4f','#eda37b','#9a5233'); hd=sg.box(-.305,.025,-.165,.185).buffer(-.03).buffer(.03,quad_segs=6).difference(sg.box(-.272,.065,-.212,.145).buffer(-.018).buffer(.018,quad_segs=5)); return merge([cutout(sg.Polygon(L),-.006,.006,tone('#cfd3de','#f3f5fa','#9197a8'),.002),cutout(hd,-.019,.019,w,.010)]+[sf(ell((-.186,-.019,z),.008),SUN,(-.2,-.03,z-.012),(-.17,-.0,z+.012),.003,120,False) for z in (.125,.085)])
def wedge(c,r,t0,t1,col,n=8,m=16,pole=.0):      # 공의 한 쪽
    a=np.linspace(t0,t1,n+1); b=np.linspace(pole,pi-pole,m+1); A,B=np.meshgrid(a,b,indexing='ij'); N=np.stack([np.sin(B)*np.sin(A),-np.sin(B)*np.cos(A),np.cos(B)],-1).reshape(-1,3); i=(np.arange(n)[:,None]*(m+1)+np.arange(m)[None]).ravel(); T=np.r_[np.c_[i,i+1,i+m+1],np.c_[i+1,i+m+2,i+m+1]]; P=N*r+np.array(c,float); q=np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1); T=T[q>1e-9]; return paint(P,orient(P,T,N),N,col,np.clip(.55+.45*(N[:,2]+1),0,1))
def ball(): return merge([wedge((0,0,.17),.17,k*pi/3,(k+1)*pi/3,tone(SCARF[k%3])) for k in range(6)]+[sf(ell((0,0,.17+z*.168),(.036,.036,.007)),tone('#fff0d6'),(-.05,-.05,.16+z*.168),(.05,.05,.18+z*.168),.0045,200,False) for z in (1,-1)])
def jelly(): return rbox((0,0,.115),(.190,.135,.115),.050,tone('#a37f66','#d8bba3','#6f5344'),None,5,floor=.10)
def body():      # 머리 없는 눈사람 몸(목에 목도리만)
    w=tone('#fbfaff','#ffffff','#cfc8e2'); B=Blob().add(ell((0,0,.13),(.155,.145,.130)),w).add(ell((0,0,.300),(.108,.100,.085)),w,.02); L=[surface(B,(-.18,-.17,-.01),(.18,.17,.42),.009,1300,True)]
    for y,z in ((-.103,.300),(-.142,.170),(-.147,.110)): L.append(sf(ell((0,y,z),.013),'#4a3a44',(-.02,y-.02,z-.02),(.02,y+.02,z+.02),.004,140,False))
    L+=ring((0,0,.382),.070,.066,.028,9,.006,150)
    for s in (-1,1): L.append(sf(join([tube([(s*.09,0,.32),(s*.19,-.01,.38),(s*.25,-.01,.43)],[.011,.010,.008]),cap((s*.19,-.01,.38),(s*.225,-.01,.345),.008,.007)],.004),WOODD,(min(s*.08,s*.27),-.03,.30),(max(s*.08,s*.27),.02,.45),.006,300,False))
    return merge(L)
def bee():
    y=tone('#ffc63f','#ffe28c','#d3901f'); d=tone('#4b3830','#6d564a','#33241f'); W=((-.08,-.14,.02),(.08,.14,.21)); L=[surface(Blob().add(ell((0,.02,.10),(.062,.085,.060)),y).add(ell((0,-.070,.108),(.054,.048,.052)),y,.006),*W,.0050,1000,True)]
    for c in (-.004,.040,.080): L.append(sf(both(ell((0,.02,.10),(.0640,.0872,.0620)),lambda p,c=c:np.abs(p[...,1]-c)-.0095,.004),d,*W,.0050,340,False))
    for s in (-1,1): L+=[sf(ell((s*.023,-.112,.118),(.0100,.007,.0130)),DARK,*W,.0034,140,False),sf(join([tube([(s*.014,-.085,.150),(s*.024,-.104,.186)],[.0045,.0038]),ell((s*.024,-.106,.190),.0092)],.001),d,*W,.0034,260,False)]
    return merge(L)
def beewing(): return Blob().add(join([ell((.050,-.004,0),(.052,.030,.0045),rotz(.35)),ell((.036,.034,0),(.036,.020,.004),rotz(-.35))],.006),tone('#eaf4ff','#ffffff','#bcd0e8'))
# ── 도장이 되는 물건(6번) ──
def cup():
    p=tone('#f2a3b4','#ffd0da','#c0728a'); c=tone('#fff4e2'); r=lambda z:.080+.020*z/.18; return merge([lath([(0,.0),(r(0)-.012,.0),(r(.008),.010),(r(.055),.055)],p),lath([(r(.055),.055),(r(.125),.125)],c),lath([(r(.125),.125),(r(.17),.170),(r(.18)-.003,.182),(r(.18)-.012,.182),(r(.17)-.017,.172),(r(.04)-.016,.030),(0,.028)],p)])
def prism(R_,h,r=.012,flat=None): return lambda p:(lambda a,b:np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0)-r)(shape2('t',R_)(p[...,:2])+r,np.abs(p[...,2]-h/2)-h/2+r)
def tong():      # 서 있는 나무통
    w=tone('#c9905c','#e6b889','#93613a'); b=tone('#8f8aa0','#bdb8cc','#625d73'); r=lambda z:.150+.030*np.sin(z/.36*pi); L=[]; n=14
    for i in range(n):      # 널 열네 쪽
        a0,a1=(i+.04)/n*2*pi,(i+.96)/n*2*pi; zs=np.linspace(.0,.36,9); aa=np.linspace(a0,a1,4); A,Z=np.meshgrid(aa,zs,indexing='ij'); R=r(Z); N=np.stack([np.cos(A),np.sin(A),0*A],-1).reshape(-1,3); P=np.stack([R*np.cos(A),R*np.sin(A),Z],-1).reshape(-1,3); k=(np.arange(3)[:,None]*9+np.arange(8)[None]).ravel(); T=np.r_[np.c_[k,k+1,k+9],np.c_[k+1,k+10,k+9]]; L.append(paint(P,orient(P,T,N),N,tone(lin('#c9905c')*(1+.10*np.sin(i*2.4)),'#e6b889','#93613a')))
    L.append(lath([(r(z)-.004,z) for z in np.linspace(0,.36,9)],tone('#7d5231','#7d5231'),n=28))
    for z in (.075,.285): L.append(lath([(r(z-.026),z-.026),(r(z-.026)+.009,z-.022),(r(z)+.010,z),(r(z+.026)+.009,z+.022),(r(z+.026),z+.026)],b,n=30))
    return merge(L+[lath([(r(.36)-.002,.36),(r(.36)-.018,.364),(r(.36)-.024,.350)],w,n=28),lath([(r(.36)-.022,.350),(.0,.350)],tone('#dcae7c','#efcf9f'),n=28),lath([(.0,.0),(r(0),.0)],w,n=20)])
def cotton():
    w=tone('#fffaf4','#ffffff','#d8cfe6'); return Blob().add(join([ell((0,0,.085),(.085,.080,.075)),ell((-.080,.01,.070),(.062,.060,.058)),ell((.082,.0,.072),(.064,.060,.060)),ell((-.035,-.055,.060),(.056,.050,.052)),ell((.045,-.055,.058),(.054,.050,.050)),ell((.0,.0,.145),(.062,.058,.050))],.012),w)
def triblock(): return moved(cutout(polyshape('t',.27,0,0,0,0,.016),-.085,.085,tone('#8fbf62','#bfe08f','#5e8a42'),.014),(0,0,.085),rotx(pi/2))
def cheese():
    f=prism(.27,.105,.010); c=tone('#ffcf57','#ffe79c','#d89f2c'); r=tone('#f3a83c','#ffcb78','#bf7a22')
    for x,y,z,q in ((.02,-.078,.06,.022),(-.055,-.078,.045,.015),(.070,-.078,.035,.012),(.01,.015,.105,.022),(-.045,-.035,.105,.014),(.052,-.030,.105,.012)): f=(lambda f,g:cut(f,g,.004))(f,ell((x,y,z),q))
    return Blob().add(f,c)
def block(): return rbox((0,0,.095),(.150,.095,.095),.018,tone('#7fb4e0','#b4d8f5','#4f80ad'),None,3,floor=.08)
# ── 숲 어귀 ──
def hive():
    c=tone('#e8b657','#f9da94','#b27f2c'); B=Blob()
    for z,r in ((.02,.075),(.075,.110),(.135,.128),(.195,.118),(.250,.085),(.290,.045)): B.add(ell((0,0,z),(r,r,.040)),c,.012)
    return B.add(ell((0,-.118,.120),(.032,.022,.030)),'#4a2f22',.002).add(cap((0,0,.30),(0,0,.40),.012),WOODD,.004)
def honey():
    g=tone('#f1b04a','#ffd98f','#b97a24'); c=tone('#fff1da'); return merge([lath([(0,.0),(.066,.0),(.086,.012),(.098,.045),(.098,.100),(.086,.128)],g),lath([(.086,.128),(.098,.132),(.098,.150),(.086,.156),(.072,.154),(.070,.140)],c),lath([(.072,.140),(.0,.143)],tone('#ffb938','#ffe08a'),n=24),sf(cap((.02,-.01,.13),(.075,-.03,.255),.011),WOODD,(-.01,-.06,.11),(.10,.02,.28),.006,260,False)])
def stump():
    B=Blob().add(cyl((0,0,.10),.30,.115,.03),WOODD)
    for a,r in ((.4,.36),(2.2,.38),(3.9,.36),(5.3,.37)): B.add(cap((np.cos(a)*.24,np.sin(a)*.24,.05),(np.cos(a)*r,np.sin(a)*r,.0),.070,.045),WOODD,.05)
    a_,b_=tone('#f0d0a0','#fbe6c4','#c59a66'),tone('#d6a873','#e6c090','#b0834f'); L=[surface(B,(-.46,-.46,-.05),(.46,.46,.24),.014,1700,True)]; e=[0,.05,.062,.125,.137,.200,.212,.278]
    for i in range(7): L.append(lath([(e[i+1],.2175),(e[i],.2175)],a_ if i%2==0 else b_,n=30))
    return merge(L)
# ── 9번: 감과 볼에서 나오는 것 ──
def gam(): return Blob().add(lambda p:ell((0,0,.075),(.098,.098,.074))(p)+.003*np.cos(ang(p)*4),tone('#ff9a3c','#ffc07a','#cf6a20')).add(lambda p:np.maximum(rad(p)-.055*(.62+.38*np.cos(ang(p)*4)),np.abs(p[...,2]-.146)-.005)*.6-.004,tone('#8a9a4a','#b3c06f','#5f6c30')).add(cap((0,0,.146),(.006,0,.178),.008),WOODD,.002)
def bam():
    f=lambda p:smax(ell((0,0,.070),(.090,.066,.078))(p),-(p[...,2]-.004),.01); W=((-.11,-.09,-.01),(.11,.09,.18)); return merge([surface(Blob().add(f,tone('#8a4a2c','#b36d47','#5d2f1c')).add(cap((0,0,.135),(.004,0,.160),.014,.003),tone('#8a4a2c','#b36d47'),.02),*W,.0055,900,True),sf(both(lambda p:f(p)-.0022,lambda p:p[...,2]-.034+.006*np.cos(p[...,0]*60),.002),tone('#e3bd8d','#f3d7ae','#b98d5c'),*W,.0055,420,True)])
def gold():
    g=tone('#ffce4a','#ffeb9c','#d19420'); B=Blob()
    for x,y,z,a in ((-.075,0,.030,.05),(.075,.0,.030,-.04),(0,-.005,.088,.1)): B.add(lambda p,x=x,y=y,z=z,a=a:(lambda q:box((0,0,0),(.068,.040,.027),.010)(np.stack([q[...,0]*(1+.9*q[...,2]*2),q[...,1]*(1+1.2*q[...,2]*2),q[...,2]],-1))*.9)((p-V(x,y,z))@rotz(a)),g,.0)
    return B
def gim(): return Blob().add(lambda p:box((0,0,.014),(.150,.115,.006),.005)(p-np.stack([0*p[...,0],0*p[...,0],.010*np.sin(p[...,0]*22)],-1))*.8,groove(tone('#2f4a3c','#4f7059','#1c2f28'),'#3f5f4b',lambda p:np.abs((p[...,1]/.03)%1-.5)*.03,.004)).add(lambda p:box((.02,.012,.036),(.145,.110,.006),.005,rotz(.18))(p-np.stack([0*p[...,0],0*p[...,0],.010*np.sin(p[...,0]*20+1)],-1))*.8,tone('#35523f','#567a60','#203529'),.0)
def fire():
    o=tone('#ff8a35','#ffb04f','#e2582a'); y=tone('#ffd95a','#fff1a8','#ffb43a'); B=Blob().add(join([ell((0,0,.075),(.085,.065,.078)),cap((0,0,.09),(-.012,0,.225),.060,.010),cap((.045,0,.07),(.078,0,.170),.040,.008),cap((-.045,0,.07),(-.080,0,.150),.040,.008)],.03),o)
    return B.add(join([ell((0,-.048,.062),(.048,.030,.046)),cap((0,-.048,.07),(.004,-.050,.145),.034,.006)],.02),y,.0)
def bok():
    r=tone('#e2574c','#ff8f80','#a83a36'); B=Blob().add(lambda p:ell((0,0,.085),(.112,.070,.088))(p)+.003*np.cos(ang(p)*6),r).add(lambda p:np.maximum(np.abs(np.hypot(p[...,0]/1.35,p[...,1])-(.030+.30*np.maximum(p[...,2]-.165,0)))-.012,np.abs(p[...,2]-.190)-.030)*.8-.004,r,.014)
    B.add(tor((0,0,.165),.040,.010),SUN,.0).add(ell((0,-.066,.085),(.034,.010,.034)),SUN,.0); [B.add(cap((s*.010,-.045,.160),(s*.040,-.066,.112),.007),SUN,.002) for s in (-1,1)]; return B
def dam():      # 돌담 한 도막
    B=Blob(); R=np.random.RandomState(5)
    for r,z in enumerate((.055,.150,.245)):
        for i in range(4): x=(i-1.5)*.165+(.05 if r%2 else -.02); B.add(ell((x,0,z),(.092,.070,.054),roty(R.uniform(-.15,.15))),tone(lin('#b9a9b6')*R.uniform(.88,1.10),'#d6c9d2','#8d7d8d'),.004)
    return B.add(box((.01,0,.315),(.36,.095,.028),.022),tone('#d98a62','#f3b08c','#a86242'),.004)
def ssam():
    g=tone('#8fc25c','#c4e58f','#5c8a3c'); return Blob().add(lambda p:ell((0,0,.055),(.100,.085,.060))(p)+.007*np.cos(ang(p)*7)*sm(.02,.08,p[...,2]),g).add(ell((0,-.0,.100),(.052,.046,.028)),tone('#fffaf0'),.004).add(ell((.02,-.01,.124),(.024,.022,.012)),'#dd5b4a',.002).add(ell((-.022,.006,.122),(.020,.018,.010)),tone('#a8623f'),.002)
def sam():
    c=tone('#ecd3a2','#fbeccb','#c09c66'); return Blob().add(join([cap((0,0,.135),(0,0,.075),.034,.026),cap((0,0,.08),(-.048,0,.012),.018,.006),cap((0,0,.08),(.042,0,.004),.018,.006),cap((.02,0,.12),(.085,0,.070),.011,.004),cap((-.02,0,.12),(-.085,0,.085),.010,.004)],.012),c).add(join([cap((0,0,.165),(x,0,.250),.006,.005) for x in (-.05,0,.05)]+[ell((x,0,.262),(.034,.016,.022)) for x in (-.055,0,.055)],.006),tone('#7fae5c','#aed487'),.002).add(ell((0,-.006,.285),(.018,.016,.016)),'#e2574c',.0)
def foot():      # 발 도장(말랑한 발바닥)
    c=tone('#f7ead8','#ffffff','#d5bfa4'); pk='#f4a3a0'; B=Blob().add(ell((0,0,.045),(.095,.110,.045)),c)
    for x,y in ((-.066,-.085),(-.024,-.112),(.024,-.112),(.066,-.085)): B.add(ell((x,y,.045),(.030,.030,.036)),c,.014).add(ell((x*1.02,y-.012,.080),(.015,.017,.007)),pk,.0)
    return B.add(ell((0,.0,.086),(.040,.034,.009)),pk,.002)
def pool():
    return Blob().add(ell((0,0,.012),(.34,.20,.020)),stripes(tone('#6fc3cf','#a7e2e6','#4a97a6'),tone('#e9d3a2'),lambda p:np.hypot(p[...,0]/.34,p[...,1]/.20)*.2-.176,.004))
def grapesteps(): pass
P9=(-.75,-.06,-.01),(.75,.06,.95)
M3={'Bear':(bear,(-.36,-.30,-.02),(.36,.26,1.02),.0105,9000),'BearEye':(beareye,(-.13,-.21,.72),(.13,-.14,.82),.0024,1100,False),
 'BearJoy':(lambda:bearlid(1),),'BearZzz':(lambda:bearlid(-1),),
 'HBase':(hbase,(-1.6,-1.1,-.06),(1.6,1.1,.14),.022,3600),'HFrame':(hframe,(-1.52,-1.02,-.04),(1.52,1.02,1.26),.020,2600),'HSideL':(lambda:hside(-1),(-1.42,-.9,-.05),(-1.24,.9,1.95),.018,700),'HSideR':(lambda:hside(1),(1.24,-.9,-.05),(1.42,.9,1.95),.018,700),'HBack':(hback,(-1.36,.74,-.02),(1.36,.92,1.22),.018,500),'HRoof':(hroof,(-1.72,-1.32,.86),(1.72,1.32,2.32),.021,9000),
 'Panel':(lambda:panel(),*P9,.013,600),'Mend':(mend,*P9,.0085,3600),'Door':(door,(-.03,-.12,-.03),(.92,.06,.97),.011,2200),
 **{f'Bit{i}':((lambda i:lambda:piece(i))(i),(-.25,-.07,-.25),(.25,.07,.25),.0075,600) for i in range(6)},
 'NailO':(lambda:nail('o'),(-.09,-.09,-.01),(.09,.09,.28),.0055,700),'NailS':(lambda:nail('s'),(-.09,-.09,-.01),(.09,.09,.28),.0055,700),'NailT':(lambda:nail('t'),(-.10,-.10,-.01),(.10,.10,.28),.0055,700),'Nail':(nail0,(-.09,-.09,-.01),(.09,.09,.30),.0055,700),'Saw':(saw,(-.33,-.04,-.01),(.25,.04,.22),.0055,1300),
 'Ball':(ball,(-.19,-.19,-.02),(.19,.19,.36),.0095,2000),'Jelly':(jelly,(-.21,-.16,-.01),(.21,.16,.25),.010,700),'Body':(body,(-.28,-.17,-.01),(.28,.17,.45),.009,1900),'Bee':(bee,(-.08,-.14,.02),(.08,.14,.21),.0045,1800),'BeeWing':(beewing,(-.01,-.05,-.012),(.12,.07,.012),.0032,500,False),
 'Tong':(tong,(-.2,-.2,-.02),(.2,.2,.38),.007,1500),'Cotton':(cotton,(-.17,-.13,-.01),(.17,.10,.21),.0065,1500),'Cup':(cup,(-.13,-.13,-.02),(.13,.13,.20),.0060,1300),'TriBlock':(triblock,(-.15,-.10,-.01),(.15,.18,.27),.0075,700),'Cheese':(cheese,(-.17,-.11,-.01),(.17,.19,.13),.0055,1700),'Block':(block,(-.17,-.12,-.01),(.17,.12,.21),.0075,500),
 'Hive':(hive,(-.15,-.16,-.03),(.15,.15,.43),.0075,1800),'Honey':(honey,(-.12,-.12,-.02),(.12,.12,.28),.0060,1700),'Stump':(stump,(-.46,-.46,-.05),(.46,.46,.27),.014,2200),
 'Gam':(gam,(-.12,-.12,-.01),(.12,.12,.20),.0060,1400),'Bam':(bam,(-.11,-.09,-.01),(.11,.09,.18),.0055,900),'Gold':(gold,(-.17,-.07,-.01),(.17,.07,.14),.0058,1100),'Gim':(gim,(-.20,-.17,-.01),(.20,.17,.07),.0060,1300),'Fire':(fire,(-.13,-.10,-.01),(.13,.09,.26),.0060,1300),'Bok':(bok,(-.14,-.10,-.01),(.14,.10,.25),.0060,1700),'Dam':(dam,(-.42,-.12,-.01),(.42,.12,.36),.010,2000),'Ssam':(ssam,(-.13,-.12,-.01),(.13,.12,.15),.0060,1500),'Sam':(sam,(-.12,-.05,-.01),(.12,.05,.31),.0058,1500),'Foot':(foot,(-.12,-.16,-.01),(.12,.13,.10),.0058,1500),'Pool':(pool,(-.37,-.23,-.01),(.37,.23,.04),.0060,500)}
FLAT={'Cheese'}
if __name__=='__main__':
    only=ARG[0].split(',') if ARG else None; out='/home/claude/ch1/co/data/two.json'; start(); J=json.load(open(out)) if only and os.path.exists(out) else {}
    for k,a in M3.items():
        if only and k not in only: continue
        t=time.time(); q=a[0](); v,T,n,c,ao=surface(q,*a[1:5],a[5] if len(a)>5 else k!='HFrame',k in FLAT) if isinstance(q,Blob) else q; s=BK if k.startswith('Bear') else 1; Y=lambda q:np.c_[q[:,0],q[:,2],-q[:,1]]; J[k]=enc(Y(v*s),Y(n),np.c_[c,ao],T.ravel())
        if k=='Bear':
            W=weights(v); ix=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,ix,1); w=np.round(w/w.sum(1,keepdims=True)*255).astype(int); w[:,0]+=255-w.sum(1); b64=lambda a:base64.b64encode(a.astype('u1').tobytes()).decode(); J[k]['ji']=b64(ix); J[k]['jw']=b64(w); J[k]['bones']=[[q for q,_ in PARTS],[[round(float(x)*BK,4) for x in (BONES[q][0],BONES[q][2],-BONES[q][1])] for q,_ in PARTS]]
        print(f'{k:10s} 점 {len(v):5d} 면 {len(T):5d} {np.round(v.max(0)-v.min(0),3)} {time.time()-t:.1f}s',flush=True)
    json.dump(J,open(out,'w'),separators=(',',':')); print(os.path.getsize(out)//1024,'KB')
