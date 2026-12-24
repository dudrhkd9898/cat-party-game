# 얼굴 요철: 눈두덩·미간 골·콧등·주둥이 두 덩이·턱·눈 밑, 눈구멍 테, 입 안, 귀 안쪽 → 머리 조각들
import numpy as np, pickle, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.interpolate import PchipInterpolator as PCH, CubicSpline
from scipy.spatial import cKDTree
O=np.load('base.npz'); T=BVHTree.FromPolygons(O['rhv'].tolist(),O['rhf'][:,:4].tolist())
unit=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-12); ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
EC=np.array([.0856,-.1254,.955]); ER=.140; RIM=.1462
def eye_y(x,z,r): return EC[1]-np.sqrt(np.maximum(r*r-(np.asarray(x)-EC[0])**2-(np.asarray(z)-EC[2])**2,1e-9))
def line(P,k=300):
    P=np.array(P,float); u=np.r_[0,np.cumsum(np.sqrt(np.linalg.norm(np.diff(P,axis=0),axis=1)))]; return CubicSpline(u,P,bc_type='natural')(np.linspace(0,u[-1],k))
def dline(q,P):      # 곡선까지 거리와 자리(0~1)
    c=line(P); r,i=cKDTree(c).query(q); return r,i/(len(c)-1.)
gs=lambda r,s:np.exp(-.5*(r/s)**2)
def field(x,z):
    """정면 (x,z) 에서 겉면을 앞뒤로 옮길 양(+ = 들어감). 좌우 같음"""
    ax=np.abs(x); q=np.stack([ax,z],-1); D=np.zeros(len(ax))
    # 눈두덩: 미간 쪽이 두껍고 바깥으로 갈수록 가늘게
    r,u=dline(q,[(.034,1.040),(.047,1.014),(.075,1.008),(.115,1.016),(.160,1.021),(.205,1.014),(.235,.998)]); D-=PCH([0,.12,.3,.6,.85,1],[.005,.009,.0125,.0125,.007,0])(u)*gs(r,.0175)
    # 이마는 살짝 부풂
    D-=.007*gs(np.hypot(x/.17,(z-1.095)/.07),1.)
    # 미간 골과 눈두덩 안쪽 주름
    r,u=dline(q,[(0,1.095),(0,1.05),(0,1.0)]); D+=.0075*gs(r,.0085)*ss(u,0,.45)
    r,u=dline(q,[(.046,1.083),(.029,1.055),(.0195,1.028),(.0225,1.002),(.036,.986),(.056,.976)]); D+=.0080*gs(r,.0074)*ss(u,0,.35)
    # 콧등이 눈 사이로 꺼짐
    D+=.0125*gs(np.hypot(x/.040,(z-.985)/.030),1.); D+=.010*gs(np.hypot((ax-.058)/.017,(z-.962)/.017),1.)
    r,u=dline(q,[(0,.9905),(.020,.9875),(.040,.980),(.056,.974)]); D+=.0045*gs(r,.0068)
    # 주둥이 두 덩이
    a=np.hypot((ax-.050)/.070,(z-.868)/.056); D-=.0185*np.clip(1-a*a,0,1)**.85
    r,u=dline(q,[(.030,.958),(.050,.944),(.070,.925),(.094,.905),(.118,.884),(.133,.862)]); D+=PCH([0,.25,.6,1],[.004,.0085,.006,0])(u)*gs(r,.0085)
    r,u=dline(q,[(0,.925),(0,.900),(0,.878)]); D+=.0125*gs(r,.0062)
    # 입꼬리와 턱
    D+=.0030*gs(np.hypot((ax-.061)/.018,(z-.804)/.016),1.); D-=.0065*gs(np.hypot(x/.050,(z-.795)/.030),1.)
    # 눈 밑 살
    r,u=dline(q,[(.072,.938),(.100,.921),(.140,.914),(.180,.922),(.208,.943)]); w=ss(u,0,.2)*(1-ss(u,.8,1)); D-=.0050*gs(r,.0095)*w
    r,u=dline(q,[(.080,.922),(.105,.906),(.142,.899),(.182,.906)]); w=ss(u,0,.2)*(1-ss(u,.8,1)); D+=.0030*gs(r,.0070)*w
    # 이마 잔주름
    r,u=dline(q,[(.104,1.084),(.090,1.066),(.079,1.046)]); D+=.0032*gs(r,.0055)*ss(u,0,.3)*(1-ss(u,.75,1))
    return D
def build():
    S=pickle.load(open('head.pkl','rb')); V,F,R=S['V'].copy(),S['F'],S['R']; N0=len(V); bn=np.array([T.find_nearest(Vector(p))[1] for p in V])
    P={}      # 조각들: 이름 → (점, 면)
    fr=ss(-bn[:,1],.10,.40)*ss(V[:,2],.70,.78)*(1-ss(V[:,2],1.13,1.19)); D=field(V[:,0],V[:,2])*fr
    d=np.stack([bn[:,0]*.35,np.minimum(bn[:,1],-.6),bn[:,2]*.25],1); d=unit(d); W=V-d*D[:,None]
    # 입 아래: 찌그러진 면이 없게 살살 고름(입선 가까운 고리는 그대로)
    E=np.unique(np.sort(np.vstack([F[:,[i,(i+1)%4]] for i in range(4)]),1),axis=0); hold=np.zeros(N0); 
    for j,h_ in ((4,1.),(3,1.),(2,.9),(1,.45)): hold[np.array(R['mouth'][j])]=h_
    lam=.55*np.exp(-(np.hypot(V[:,0]/.115,(V[:,2]-.795)/.050))**4)*(V[:,1]<0)*(1-hold); dg=np.maximum(np.bincount(E.ravel(),minlength=N0),1)[:,None]
    for _ in range(14): a=np.zeros_like(W); np.add.at(a,E[:,0],W[E[:,1]]); np.add.at(a,E[:,1],W[E[:,0]]); W=W+(a/dg-W)*lam[:,None]
    # 입꼬리 둘레: 앞뒤로만 더 고름. 입선은 붙잡되 꼬리 끝은 둘레와 같이 움직임(작은 파임·접힘이 안 남게)
    tip=np.hypot(np.abs(V[:,0])-.0535,V[:,2]-.8145); h2=np.zeros(N0); h2[np.array(R['mouth'][3])]=.35; h2[np.array(R['mouth'][4])]=1.; h2*=ss(tip,.006,.026); lam=.5*gs(np.hypot((np.abs(V[:,0])-.058)/.020,(V[:,2]-.806)/.018),1.)*(V[:,1]<0)*(1-h2)
    for _ in range(12): a=np.zeros(N0); np.add.at(a,E[:,0],W[E[:,1],1]); np.add.at(a,E[:,1],W[E[:,0],1]); W[:,1]+=(a/dg[:,0]-W[:,1])*lam
    # 눈 테: 눈알 바로 바깥 껍질에 얹고, 고리마다 덜 따라감
    for nm in ('eyeR','eyeL'):
        s=1 if nm=='eyeR' else -1; rs=R[nm]; k=len(rs[0]); rim=np.array(rs[-1]); x,z=V[rim,0]*s,V[rim,2]; dy=eye_y(x,z,RIM)-W[rim,1]
        for j,w in zip((4,3,2,1,0),(1.,.60,.22,.05,0)): W[np.array(rs[j]),1]+=dy*w
    # 귀 테: 조금 도톰하게
    F=[list(map(int,f)) for f in F]; W=[p for p in W]; col=['fur']*len(F); GR={}
    def add_ring(ps): i0=len(W); W.extend(np.asarray(ps,float)); return list(range(i0,i0+len(ps)))
    ref=[f for f in F if R['earR'][3][0] in f and R['earR'][4][0] in f][0]
    def quads(a,b,name,flip): k=len(a); q=[[a[i],b[i],b[(i+1)%k],a[(i+1)%k]] for i in range(k)]; F.extend([x[::-1] for x in q] if flip else q); col.extend([name]*k)
    def flipped(rs):      # 마지막 고리의 면 방향을 보고 안쪽 고리도 같은 방향으로
        a,b=rs[-2],rs[-1]; e=(a[0],b[0]); 
        for f in F:
            if a[0] in f and b[0] in f and b[1] in f: i=f.index(a[0]); return f[(i+1)%4]!=b[0]
    # 눈구멍 안쪽 테
    for nm in ('eyeR','eyeL'):
        s=1 if nm=='eyeR' else -1; rs=R[nm]; fl=flipped(rs); C=EC*[s,1,1]; rim=np.array([W[i] for i in rs[-1]]); c=rim.mean(0); a=rs[-1]
        o=unit((rim-c)-((rim-c)@unit(c-C))[:,None]*unit(c-C)); 
        for t,(out,rad) in enumerate(((.0002,.1425),(.0045,.1385),(.010,.1335))): b=add_ring(C+unit(rim+o*out-C)*rad); quads(a,b,'lidline' if t==0 else 'socket',fl); a=b
        GR[nm]=rs
    # 입 안: 입술 안쪽 → 주머니
    rs=R['mouth']; fl=flipped(rs); lip=np.array([W[i] for i in rs[-1]]); k=len(lip); a=rs[-1]; up=S['MK']!='L'
    fan=lambda sx,sz,y,z0:np.stack([lip[:,0]*sx,np.full(k,y),z0+(lip[:,2]-.846)*sz],1)
    b=add_ring(lip+np.c_[np.zeros(k),np.full(k,.0055),np.where(up,.0010,-.0010)]); quads(a,b,'lip',fl); a=b
    b=add_ring(lip*[1.0,1,1]+np.c_[np.zeros(k),np.full(k,.0150),np.where(up,.0045,-.0060)]); quads(a,b,'mouth',fl); a=b
    b=add_ring(np.c_[lip[:,0]*1.12,lip[:,1]+.040,np.where(up,lip[:,2]+.010,lip[:,2]-.018)]); quads(a,b,'mouth',fl); a=b
    b=add_ring(np.c_[lip[:,0]*1.0,lip[:,1]+.085,np.where(up,.862+(lip[:,2]-.846)*.4,.832+(lip[:,2]-.846)*.4)]); quads(a,b,'mouth',fl); a=b
    c=add_ring([[0,W[b[0]][1]+.012,.846]])[0]
    q=[[a[i],a[(i+1)%k],c] for i in range(k)]; F.extend([x[::-1] for x in q] if not fl else q); col.extend(['mouth']*k)
    # 귀 안쪽
    for nm in ('earR','earL'):
        s=1 if nm=='earR' else -1; rs=R[nm]; fl=flipped(rs); E=np.array([W[i] for i in rs[-1]]); k=len(E); c=E.mean(0); nv=unit(np.array([.50*s,-.85,.10])); pl=lambda p:p-((p-c)@nv)[:,None]*nv; tc=E-c; tc=tc-(tc@nv)[:,None]*nv; ln=np.linalg.norm(tc,axis=1)[:,None]; t=tc/ln
        # 귀 테를 도톰하게: 테 고리와 그 바깥 고리를 앞으로 조금
        med=ss((E[:,0]*s-.245)+(1.15-E[:,2])*.85*-1+.0,-.02,.02)      # 안 씀
        inner=(E[:,0]*s-.2445)/.12*-1; rimw=np.clip(1-ss(-(E[:,2]-(1.15-(E[:,0]*s-.245)*1.02)),-.012,.004),0,1)      # 얼굴 쪽 가장자리(대각선)는 0
        for j,w in ((4,1.),(3,.75),(2,.30)):
            for i,v in enumerate(rs[j]): W[v]=W[v]+nv*.0075*w*rimw[i]
        E=np.array([W[i] for i in rs[-1]]); a=rs[-1]
        prof=((.0040,-.0030),(.0085,-.0105),(.0130,-.0240)); 
        for (inn,dep) in prof: b=add_ring(E-t*np.minimum(inn,ln*.45)+nv*dep); quads(a,b,'earlip' if dep>-.005 else 'earin',fl); a=b
        base=E-t*np.minimum(.0130,ln*.45)
        for f_,dep in ((.40,-.0345),(.72,-.0400)): b=add_ring(base*(1-f_)+(pl(c[None])+0*base)*f_+nv*dep); quads(a,b,'earin',fl); a=b
        m=add_ring([c+nv*-.0415])[0]; q=[[a[i],a[(i+1)%k],m] for i in range(k)]; F.extend([x[::-1] for x in q] if not fl else q); col.extend(['earin']*k)
    W=np.array(W); P['head']=(W,F,col)
    return P,R,N0
def tube(C,r,ns=8,flat=1.,up=None):
    """중심선 C(n,3), 반지름 r(n) → 둥근 가닥(끝은 뾰족하지 않게 닫음)"""
    C=np.array(C,float); t=unit(np.gradient(C,axis=0)); up=np.array([0,0,1.]) if up is None else np.array(up,float); a=unit(np.cross(t,up)); b=np.cross(a,t); th=np.arange(ns)/ns*2*np.pi; v=[C[0]]; f=[]
    for i in range(len(C)): v+=list(C[i]+(a[i]*np.cos(th)[:,None]+b[i]*np.sin(th)[:,None]*flat)*r[i])
    v.append(C[-1]+t[-1]*r[-1]*.6); n=len(C); I=lambda i,j:1+i*ns+j%ns; f+=[[0,I(0,j+1),I(0,j)] for j in range(ns)]+[[I(i,j),I(i,j+1),I(i+1,j+1),I(i+1,j)] for i in range(n-1) for j in range(ns)]+[[I(n-1,j),I(n-1,j+1),len(v)-1] for j in range(ns)]; return np.array(v),f
def surf_y(H,x,z): r=H.ray_cast(Vector((float(x),-1,float(z))),Vector((0,1,0))); return r[0].y
def extras(P):
    W,F,_=P['head']; H=BVHTree.FromPolygons(W.tolist(),F)
    # 코: 둥근 세모 + 콧구멍
    half=[(0,.9628),(.012,.9630),(.024,.9608),(.034,.9548),(.0388,.9468),(.0345,.9380),(.0240,.9300),(.0125,.9232),(0,.9190)]; q=line(half,60); q=np.vstack([q,(q[1:-1]*[-1,1])[::-1]]); u=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.vstack([q,q[:1]]),axis=0),axis=1))]; ns=36; s=np.linspace(0,u[-1],ns+1)[:-1]; qq=np.vstack([q,q[:1]]); q=np.stack([np.interp(s,u,qq[:,i]) for i in (0,1)],1); c=np.array([0,.9425]); v=[]; f=[]
    base=np.array([surf_y(H,x,z) for x,z in q]); yb=PCH([.915,.930,.945,.965],[surf_y(H,.012,z) for z in (.915,.930,.945,.965)])
    def top(x,z,k): 
        y=yb(np.clip(z,.916,.964))*(1-ss(k,.6,1.))+ss(k,.6,1.)*0; return y
    rr=(1.02,1.0,.93,.80,.62,.42,.22); hh=(-.010,.0005,.0052,.0088,.0110,.0122,.0128); 
    for r,h in zip(rr,hh):
        p=c+(q-c)*r; y=np.array([surf_y(H,x*.98,z) for x,z in (c+(q-c)*min(r,.985))]); ym=yb(np.clip(p[:,1],.916,.964)); w=ss(r,.55,1.); y=y*w+ym*(1-w); 
        nos=np.zeros(ns); 
        for sx in (1,-1): d=np.hypot((p[:,0]-.0215*sx)/.0072,(p[:,1]-.9365-(np.abs(p[:,0])-.0215)*.55)/.0042); nos+=np.exp(-d**4)
        v+=list(np.c_[p[:,0],y-h+.0055*nos,p[:,1]])
    v.append([0,float(yb(c[1]))-.0129,c[1]]); f=[[i*ns+j,i*ns+(j+1)%ns,(i+1)*ns+(j+1)%ns,(i+1)*ns+j] for i in range(len(rr)-1) for j in range(ns)]+[[(len(rr)-1)*ns+j,(len(rr)-1)*ns+(j+1)%ns,len(v)-1] for j in range(ns)]; P['nose']=(np.array(v),f,['nose']*len(f))
    # 귀 털 세 가닥
    for nm,s in (('tuftR',1),('tuftL',-1)):
        VV=[];FF=[];o=0; nv=unit(np.array([.50*s,-.85,.10]))
        for (b,t,w) in (((.2560,1.1450),(.3040,1.1410),.0098),((.2660,1.1290),(.3120,1.1200),.0128),((.2860,1.1080),(.3270,1.0905),.0112),((.3080,1.0840),(.3360,1.0700),.0080)):
            y0=surf_y(H,(b[0]-.012)*s,b[1]+.004); p0=np.array([(b[0]-.030)*s,y0+w*2.3,b[1]+.010]); p1=np.array([(b[0]+.010)*s,y0+w*1.42,b[1]+.0045]); p2=np.array([t[0]*s,y0+w*1.30+(t[0]-b[0])*.60,t[1]-.0015]); tt=np.linspace(0,1,9)[:,None]; C=(1-tt)**2*p0+2*tt*(1-tt)*p1+tt**2*p2; r=w*1.30*np.array([.80,.98,1.08,1.08,1.02,.90,.72,.48,.18]); vv,ff=tube(C,r,10,.82,up=nv); VV.append(vv); FF+=[[i+o for i in q] for q in ff]; o+=len(vv)
        P[nm]=(np.vstack(VV),FF,['white']*len(FF))
    LID={}
    from head_lines import E_TOP,E_BOT
    for s_,sd in ((1,'R'),(-1,'L')):
        mir=np.array([s_,1.,1.]); fl=s_<0
        # 눈알: 눈동자 축 둘레의 고리(가운데는 동그랗고 바깥은 납작한 타원)
        ia=np.array([.0444,0,.030]); ia[1]=-np.sqrt(ER**2-ia@ia); ia/=ER; e1=unit(np.cross(ia,[0,0,1.])*-1); e1=e1 if e1[0]>0 else -e1; e2=np.cross(ia,e1); e2=e2 if e2[2]>0 else -e2
        A=np.radians([0,4,8,10.3,14,17.5,20.2,25,31,38,46,54]); ns=36; th=np.arange(ns)/ns*2*np.pi; v=[EC+ia*ER]; f=[]
        for a_ in A[1:]:
            av=a_ if a_<=np.radians(20.3) else np.radians(20.2)+(a_-np.radians(20.2))*.36; h,w=np.cos(th)*a_,np.sin(th)*av; r=np.hypot(h,w); dd=(e1*h[:,None]+e2*w[:,None])/r[:,None]; v+=list(EC+ER*(ia*np.cos(r)[:,None]+dd*np.sin(r)[:,None]))
        f=[[0,1+(j+1)%ns,1+j] for j in range(ns)]+[[1+i*ns+j,1+i*ns+(j+1)%ns,1+(i+1)*ns+(j+1)%ns,1+(i+1)*ns+j] for i in range(len(A)-2) for j in range(ns)]; v=np.array(v)*mir; P['eye'+sd]=(v,f,['eye']*len(f))
        # 눈꺼풀 좌표계: 눈 앞꼬리~뒤꼬리 방향이 축
        P3=lambda q,r:np.stack([q[:,0],eye_y(q[:,0],q[:,1],r),q[:,1]],1); tp,bt=P3(line(E_TOP,120),ER),P3(line(E_BOT,120),ER); ax=unit(tp[-1]-tp[0]); fv=unit(np.array([.133,float(eye_y(.133,.968,ER)),.968])-EC); fv=unit(fv-(fv@ax)*ax); up=np.cross(ax,fv); up=up if up[2]>0 else -up
        ang=lambda p:(np.arcsin(np.clip((p-EC)@ax/ER,-1,1)),np.arctan2((p-EC)@up,(p-EC)@fv)); st,bt_=ang(tp); sb,bb=ang(bt); o=np.argsort(st); topb=lambda x:np.interp(x,st[o],bt_[o]); o2=np.argsort(sb); botb=lambda x:np.interp(x,sb[o2],bb[o2]); s0,s1=st.min(),st.max(); sm=(s0+s1)/2; hs=(s1-s0)/2; S_=sm+hs*np.linspace(-1.28,1.28,25); q=(S_-sm)/hs
        PT=lambda x,b,r:EC+r*(np.sin(x)[:,None]*ax+np.cos(x)[:,None]*(np.cos(b)[:,None]*fv+np.sin(b)[:,None]*up)); RT=lambda a_:np.eye(3)*0+(np.cos(a_)*(np.eye(3)-np.outer(ax,ax))+np.sin(a_)*np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]])+np.outer(ax,ax)); sgn=1 if (RT(.1)@fv)@up>0 else -1
        bmid=np.interp(sm,sb[o2],bb[o2])
        for kind in ('up','dn'):
            if kind=='up': edge=bmid-np.radians(1.2)+np.radians(3.4)*q**2; far=topb(np.clip(S_,s0,s1))+np.radians(6.5); vis=np.abs(q)<1; al=(topb(S_[vis])-edge[vis]).max()+np.radians(1.6)
            else: edge=np.full(len(S_),topb(sm))+np.radians(-9.5)-np.radians(2.)*q**2; far=botb(np.clip(S_,s0,s1))-np.radians(6.5); vis=np.abs(q)<1; al=(botb(S_[vis])-edge[vis]).min()-np.radians(1.6)
            nr=9; rows=[]; wt=[]
            for i in range(-1,nr):
                t=max(i,0)/(nr-1.); b_=edge*(1-t)+far*t; r_=.1432 if kind=='up' else .1424; r_=r_ if i>=0 else .1407; w_=1-t; X=PT(S_,b_,np.full(1,r_)[0])-EC; Mx=(1-w_)*np.eye(3)+w_*RT(-al*sgn); rows.append(EC+X@np.linalg.inv(Mx).T); wt+= [w_]*len(S_)      # 뜬 자세 = 기본. al 만큼 내리면 꼭 감김
            m=len(S_); v=np.vstack(rows)*mir; f=[[i*m+j,i*m+j+1,(i+1)*m+j+1,(i+1)*m+j] for i in range(nr) for j in range(m-1)]; f=[x[::-1] for x in f] if (kind=='dn')!=False else f; col=['lash' if x[0]//m==0 or x[-1]//m==0 else 'lid' for x in f]; P[f'lid_{kind}{sd}']=(v,f,col); LID[f'{kind}{sd}']=dict(axis=ax*mir,sgn=-sgn*s_,alpha=al,w=np.array(wt),C=EC*mir)
        # 반짝임: 두 눈 모두 보는 쪽 왼쪽 위
        hx,hz,hr=(.1075,.9855,.0074) if s_>0 else (.1445,.9870,.0084); hc=np.array([hx,float(eye_y(hx,hz,ER)),hz]); hn=unit(hc-EC); h1=unit(np.cross(hn,[0,0,1.])); h2=np.cross(h1,hn); v=[EC+hn*(ER+.0010)]; th=np.arange(18)/18*2*np.pi
        for rr in (.6,1.): v+=list(EC+unit(hn*ER+(h1*np.cos(th)[:,None]+h2*np.sin(th)[:,None]*.92)*hr*rr)*(ER+(.0010 if rr<1 else .0004)))
        v=np.array(v)*mir; f=[[0,1+j,1+(j+1)%18] for j in range(18)]+[[1+j,19+j,19+(j+1)%18,1+(j+1)%18] for j in range(18)]; P['glint'+sd]=(v,f,['glint']*len(f))
    ly=float(surf_y(H,.004,.8835)); 
    # 혀와 송곳니
    v,f=[],[]; nu,nw=14,18
    for i in range(nu+1):
        a_=np.pi*i/nu; 
        for j in range(nw): b_=2*np.pi*j/nw; x_,y_,z_=np.sin(a_)*np.cos(b_)*.031,-np.cos(a_)*.036,np.sin(a_)*np.sin(b_)*.0110; v.append([x_,ly+.052+y_,.850+z_-.0035*np.exp(-(x_/.006)**2)*(z_>0)+.10*(x_**2)])
    f=[[i*nw+j,i*nw+(j+1)%nw,(i+1)*nw+(j+1)%nw,(i+1)*nw+j] for i in range(nu) for j in range(nw)]; P['tongue']=(np.array(v),f,['tongue']*len(f))
    for s_,sd in ((1,'R'),(-1,'L')): 
        zt=.8655; C_=np.array([[.0235*s_,ly+.0135,zt+.008],[.0235*s_,ly+.0125,zt],[.0232*s_,ly+.0115,zt-.009],[.0226*s_,ly+.0112,zt-.017]]); v,f=tube(C_,np.array([.0062,.0060,.0042,.0014]),8,up=[0,1,0]); P['fang'+sd]=(v,f,['white']*len(f))
    P['_lid']=LID
    return P,H
def outward(nm,v,f):
    """면이 모두 밖을 보게(게임은 뒷면을 안 그림)"""
    c=np.array([v[list(q)].mean(0) for q in f]); n=np.array([np.cross(v[q[1]]-v[q[0]],v[q[2]]-v[q[0]])+(np.cross(v[q[2]]-v[q[0]],v[q[3]]-v[q[0]]) if len(q)>3 else 0) for q in f]); s=1 if nm[-1]=='R' else -1
    if nm[:3] in ('eye','lid','gli'): k=(n*(c-EC*[s,1,1])).sum()
    elif nm=='nose': k=-(n[:,1]).sum()
    elif nm=='head': return f
    else: k=(n*(c-v.mean(0))).sum()
    return f if k>0 else [list(q)[::-1] for q in f]
def diag(W,F):
    """네모 면을 가를 대각선을 고름: 0-2 가 더 평평하게 갈리는 쪽이 되도록 점 차례를 돌림(좌우 같게)"""
    out=[]
    for f in F:
        if len(f)!=4: out.append(list(f)); continue
        p=W[list(f)]; n=lambda a,b,c:np.cross(p[b]-p[a],p[c]-p[a]); u=lambda x:x/max(np.linalg.norm(x),1e-15); d1=u(n(0,1,2))@u(n(0,2,3)); d2=u(n(1,2,3))@u(n(1,3,0)); l1,l2=np.linalg.norm(p[0]-p[2]),np.linalg.norm(p[1]-p[3]); s1,s2=d1-.02*l1/(l1+l2),d2-.02*l2/(l1+l2); out.append(list(f) if s1>=s2 else [f[1],f[2],f[3],f[0]])
    return out
if __name__=='__main__':
    P,R,N0=build(); P,H=extras(P); L=P.pop('_lid'); P={k:(v[0],diag(v[0],outward(k,v[0],v[1])),v[2]) for k,v in P.items()}; pickle.dump(dict(P=P,R=R,N0=N0,L=L),open('pieces.pkl','wb')); [print(k,len(v[0]),len(v[1])) for k,v in P.items()]
