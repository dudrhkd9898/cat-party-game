# 새 텐트 여덟의 바깥(받은 그림 40, 2026-12-31). 문은 앞(+z), 바닥 y=0. 크기는 커다란 텐트(Bell)와 비슷하게: 반지름 1m 안, 높이 1.9m 안.
# python3 tent8.py 이름,이름 → fine_test · 모두 굽기는 room8.py 의 all (텐트마다 묶음 하나: fine_t4 ~ fine_t11)
from gear30 import *
from tents import thick, drape_, log, peg
from gear13 import leafp, spk, top
from gear26 import tube, path, puffy
P4=lambda x,y,**k:pick('40',x,y,**k); hx=lambda c:'#%02x%02x%02x'%tuple(int(v) for v in np.clip(c,0,255))
class PN(Part):      # 면의 방향을 미리 준 격자(이음매가 안 보이게)
    def nor(s): return s.N0
def surf(P,N,col,kind='clay',**k):
    p=PN(P,col,kind,(0,0),**k); a=np.gradient(P,axis=0); b=np.gradient(P,axis=1); l=np.linalg.norm(N,axis=-1); n=nrm(N); bad=l<np.median(l)*1e-3
    for _ in range(4):      # 한 점으로 모인 곳의 방향은 이웃에서
        if not bad.any(): break
        m=sum(np.roll(np.where(bad[...,None],0,n),sh,axis=ax) for ax in (0,1) for sh in (1,-1)); n=np.where(bad[...,None],nrm(m),n); bad=np.linalg.norm(n,axis=-1)<.5
    for ax in (0,1):
        for e in (0,-1):
            if np.ptp(np.take(P,e,axis=ax),axis=0).max()<1e-6: n[(e,slice(None)) if ax==0 else (slice(None),e)]=nrm(np.take(n,e,axis=ax).mean(0))
    p.N0=n; p.fl=bool((np.cross(a,b)*N).sum()<0); return p
def bar(path,sec,up,cap,col,kind='wood',**k): P=loft(path,sec,up,cap); return Part(P,col,kind,(0,1),out=P-P[:,:-1].mean(1,keepdims=True)+1e-9,**k)      # 길을 따라 단면을 옮긴 막대(바깥 방향은 가운데 선에서)
# ── 문 ──
def arch(W,hs,ha): return lambda y:float(W*(1 if y<=hs else math.sqrt(max(0,1-((y-hs)/(ha-hs))**2))))      # 높이 → 문의 반너비
def archpath(W,hs,ha,n=23,y0=0.,k=4): return np.array([(-W,y) for y in np.linspace(y0,hs,k,endpoint=False)]+[(W*math.cos(a),hs+(ha-hs)*math.sin(a)) for a in np.linspace(pi,0,n)]+[(W,y) for y in np.linspace(hs,y0,k+1)[1:]])
def aat(f,x,y):      # 겉면 f(a,y) 에서 가로 자리가 x 인 각
    lo,hi=0.,pi/2
    for _ in range(34):
        m=(lo+hi)/2
        if f(np.array([m]),y)[0][0]<abs(x): lo=m
        else: hi=m
    return lo*(1 if x>=0 else -1)
def on(f,x,y,off=0.):      # 앞쪽 겉면의 (x, y) 자리에서 바깥으로 off 만큼
    a=aat(f,x,y); p=f(np.array([a]),y)[0]; return p+fn(f,a,y)*off if off else p
def fn(f,a,y,e=1e-3): A=f(np.array([a-e,a+e]),y); B=np.stack([f(np.array([a]),y-e)[0],f(np.array([a]),y+e)[0]]); return nrm(np.cross(A[1]-A[0],B[1]-B[0])) if np.linalg.norm(A[1]-A[0])>1e-9 else A3(0,1,0)
def holed(f,Ys,hw,col,na=48,kind='clay',**k):      # 문이 뚫린 겉면: 높이마다 문의 가장자리에서 한 바퀴 돌아 반대쪽 가장자리까지
    P=[];N=[]
    for y in Ys:
        w=hw(y); a0=aat(f,w,y) if w>1e-6 else 0.; A=a0+(2*pi-2*a0)*np.linspace(0,1,na+1); P.append(f(A,y)); e=1e-3; N.append(np.cross(f(A+e,y)-f(A-e,y),f(A,y+e)-f(A,y-e)))
    k.setdefault('ao',.35); return surf(np.stack(P,1),np.stack(N,1),col,kind,**k)
def archY(hs,ha,H,n0=5,n1=9,n2=8,y0=0.): return np.r_[np.linspace(y0,hs,n0),hs+(ha-hs)*np.sin(np.linspace(0,pi/2,n1))[1:],ha+(H-ha)*np.linspace(0,1,n2)[1:]]
def lip(I,f,W,hs,ha,r,col,off=.004,kind='clay',sec=None,n=23,y0=0.,**k):      # 문의 두툼한 테
    p=np.array([on(f,x,y,off) for x,y in archpath(W,hs,ha,n,y0)]); I.add(bar(p,circ(r,12) if sec is None else sec,(0,0,1),.3,col,kind,**k)); return p
def torus(R,r,col,kind='clay',n=40,m=14,k=1.,**q):      # 앞(+z)을 보는 고리. k 는 앞뒤 두께의 배율
    a=np.linspace(0,2*pi,n+1)[:,None]; b=np.linspace(0,2*pi,m+1)[None]; P=np.stack([(R+r*np.cos(b))*np.cos(a),(R+r*np.cos(b))*np.sin(a),k*r*np.sin(b)*np.ones_like(a)],-1); N=np.stack([np.cos(b)*np.cos(a),np.cos(b)*np.sin(a),np.sin(b)/k*np.ones_like(a)],-1); return surf(P,N,col,kind,**q)
def drapes(I,W,hs,ha,gy,z_,col,tie,n=15,m=13,amp=.019,wide=.085,foot=.02,t=.010,pin=.052):      # 문 안쪽에 묶은 커튼 한 쌍
    zf=z_ if callable(z_) else (lambda y:z_); hw=arch(W+.012,hs,ha+.012); xo_=-W-.004; xi_=xo_+pin; P=[]; zs=[]
    for y in np.r_[ha-(ha-gy)*np.linspace(0,1,n)**.92,np.linspace(gy,foot,9)[1:]]:
        if y>=gy: q=(ha-y)/(ha-gy); xo=-hw(y); xi=xi_*q**1.35; k=1-math.exp(-((y-gy)/.075)**2)
        else: q=(gy-y)/(gy-foot); xo=xo_; xi=xi_+wide*(1-(1-q)**1.7); k=1-math.exp(-((y-gy)/.05)**2)
        s=np.linspace(0,1,m); w=max(xi-xo,.004); z=zf(y); P.append(np.stack([xo+w*s,y*np.ones(m),z+amp*np.sin(s*pi*3.7+.9)*min(1,w/.12)*(.30+.70*k)],-1))
    c=thick(np.stack(P),t,col,'cloth',paint=lambda c:felt(.012)(c)+.080*np.clip((c.P[...,2]-np.interp(c.P[...,1],np.linspace(0,ha,24),[zf(v) for v in np.linspace(0,ha,24)]))/amp,-1,1)+.03); I.add(c.at(T(),T(s=(-1,1,1)))); I.add(rod([(xo_+pin/2+(pin/2+.012)*math.cos(a),gy+.004*math.sin(2*a),zf(gy)+.027*math.sin(a)) for a in np.linspace(0,2*pi,21)],.0125,tie,'cloth',nr=8,cap=0,up=(0,1,0),paint=felt(.02)).at(T(),T(s=(-1,1,1))))
def inner(I,prof,col,nr=26,deep=.40,floor=None,fy=.022,fr=None,fk='clay',tone_=.0):      # 문 안에 보이는 어두운 안쪽 벽과 바닥
    p=lathe(prof,nr=nr,col=col,kind='cloth',paint=lambda c:deep+.05*np.clip(c.P[...,2],-1,1)*0+.14*sm(.7,.0,c.P[...,1])+spk(c,.012,9),ao=.35,den=.45); p.out=-p.out; I.add(p); 
    if floor is not None: r=fr or prof[0][0]; I.add(lathe([(r,fy-.03),(r,fy-.004),(r-.004,fy),(r*.6,fy),(0,fy)],nr=nr+10,col=floor,kind=fk,paint=lambda c:.62+spk(c,.014,8),ao=.8,den=.6))
def deco(f,a0,t0,o,h,col,kind='clay',lift=0.,S=(0.,.36,.66,.86,.965,1.,1.02),ex=3.2,**k):      # 겉면 f(a,t)→점 에 딱 붙은 도톰한 조각. o = 테두리(가로, 세로 m)
    e=1e-3; p=lambda a,t:f(np.atleast_1d(a),np.atleast_1d(t)); L=[]; ga=np.linalg.norm(p(a0+e,t0)-p(a0-e,t0))/(2*e); gt=np.linalg.norm(p(a0,t0+e)-p(a0,t0-e))/(2*e); o=np.asarray(o,float)
    for s in S:
        q=o*min(s,1.); t=t0+q[:,1]/gt; gl=np.array([np.linalg.norm(p(a0+e,b)-p(a0-e,b))/(2*e) for b in t]); a=a0+q[:,0]/np.maximum(gl,ga*.35); B=np.concatenate([p(x,y) for x,y in zip(a,t)]); U=np.concatenate([p(x+e,y)-p(x-e,y) for x,y in zip(a,t)]); V=np.concatenate([p(x,y+e)-p(x,y-e) for x,y in zip(a,t)]); n=nrm(np.cross(U,V)); d=lift+h*max(0,1-min(s,1.)**ex)**.55 if s<=1 else -.006; L.append(B+n*d)
    P=np.stack(L); n0=nrm(np.cross(U,V)).mean(0); p_=Part(P,col,kind,(0,1),out=np.broadcast_to(n0,P.shape),**k); p_.hide=False; return p_
def rev(prof,n=80):      # 돌림면: 옆 선 (r, y) 를 길이로 다시 나눔 → f(a, t 0~1), 길이, 높이가 y 인 t
    p=spline(prof,n) if n else np.array(prof,float); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; R=CubicSpline(s/s[-1],p[:,0]); Y=CubicSpline(s/s[-1],p[:,1]); f=lambda a,t:np.stack([R(t)*np.sin(a),Y(t)*np.ones_like(a),R(t)*np.cos(a)],-1); return f,s[-1],(lambda y:float(np.interp(y,p[:,1],s/s[-1]))),R,Y
def pennant(I,x,y,L,h,col,z=0.,tail=0,ph=0.,wave=.022):      # 바람에 살랑이는 작은 깃발. tail 1 제비 꼬리, 2 세모
    u=np.linspace(0,1,13); H=(lambda q:h*(1-.10*q)) if tail==1 else (lambda q:h*max(.06,(1-q**1.25))); P=np.stack([np.stack([x+L*q*np.ones(7)-(L*.20*(1-np.abs(np.linspace(-1,1,7)))*max(0,(q-.55)/.45) if tail==1 else 0),y+.018*math.sin(q*4.4+ph)*q+np.linspace(-1,1,7)*H(q)/2,z+wave*math.sin(q*6+ph)*q*np.ones(7)],-1) for q in u]); I.add(thick(P,.013,col,'cloth',paint=lambda c:felt(.016)(c)+.05*np.sin((c.P[...,0]-x)/L*6+ph)))
def pole(I,x,y0,y1,z=0.,r=.020,ball=.034,col='#b98552'): I.add(rod([(x,y0,z),(x,y1,z)],r,col,n=5,nr=12,up=(1,0,0),paint=wood(1.,3)),ell((x,y1+ball*.6,z),(ball,)*3,col,'wood',10,16,paint=lambda c:.62+top(c,.08)+.03*np.sin(c.P[...,1]*160)))

def Mush():      # ① 버섯
    I=Item('Tent4'); kx,ky=.00794,.00715; cr='#f3e4c6'; rd=hx(P4(215,170)); sp=[(90,0),(96,5),(100,20),(103,42),(104,62),(101,86),(95.5,106),(90,119),(87,131)]; sp=[(r*kx,h*ky) for r,h in sp]; R=PchipInterpolator([p[1] for p in sp],[p[0] for p in sp],extrapolate=True); f=lambda a,y:np.stack([R(y)*np.sin(a),y*np.ones_like(a),R(y)*np.cos(a)],-1); W,hs,ha=.350,.390,.735; hw=arch(W,hs,ha)
    blot=lambda c:.63+spk(c,.022,26,1)+spk(c,.012,5,2)-.10*sm(.16,.0,c.P[...,1])-.13*sm(.80,.93,c.P[...,1]); I.add(holed(f,np.r_[0,.012,.04,archY(hs,ha,.935,5,9,6,y0=.10)],hw,cr,46,'clay',paint=blot)); lip(I,f,W+.008,hs,ha+.008,.036,cr,-.006,sec=rrect(.062,.066,.028,4)*[1,1],paint=lambda c:.67+spk(c,.014,9)+top(c,.03))
    inner(I,[(.70,.0),(.72,.3),(.70,.62),(.60,.80),(.0,.84)],hx(P4(215,275)),deep=.50,floor=hx(P4(205,325)),fy=.052,fr=.735); drapes(I,W,hs,ha,.345,lambda y:math.sqrt(float(R(y))**2-W*W)-.012,'#f1e2c3','#e8705c',foot=.060)
    for s in (-1,1):      # 동그란 창
        a=s*.865; y=.530; q=f(np.array([a]),y)[0]; n=fn(f,a,y); M=orient_(tuple(q),tuple(n)); wn='#c89a7e'; I.add(torus(.142,.036,wn,paint=lambda c:.62+top(c,.05)+spk(c,.012,8)).at(M@T(0,0,.008)),slab(circ(.128,36),.010,(0,0,.004),'#7d5a40','clay',.4,plane='xy',cen=(0,0),rings=3,back=False,ao=0,paint=lambda c:.42+.20*sm(.06,-.12,c.P[...,1])+spk(c,.012,8)).at(M))
    # 갓
    cap=[(117,110),(124,117),(126.5,128),(124.5,143),(117,158),(103,173),(83,190),(62,211),(40,230),(20,239),(.5,241)]; cp=[(r*kx,h*ky) for r,h in cap]; g,L,_,Rr,Yy=rev(cp); red=lambda c:.62+spk(c,.040,34,1)+spk(c,.014,5,2)+.05*sm(.9,1.35,c.P[...,1])-.05*sm(1.0,.80,c.P[...,1]); ts=np.linspace(0,1,25); A=np.linspace(-pi,pi,61); I.add(surf(np.stack([g(A,t) for t in ts]),np.stack([np.cross(g(A+1e-3,t)-g(A-1e-3,t),g(A,min(1,t+1e-3))-g(A,max(0,t-1e-3))) for t in ts])+[0,1e-12,0],rd,'clay',paint=red))
    I.add(lathe([(.690,.905),(.76,.868),(.84,.835),(.880,.826)],nr=60,col=hx(P4(210,205)),kind='clay',paint=lambda c:.60-.20*np.exp(-(np.sin(np.arctan2(c.P[...,0],c.P[...,2])*30)/.22)**2)+spk(c,.012,7)),lathe([(.866,.822),(.880,.800),(.905,.788),(.929,.7865)],nr=60,col=rd,kind='clay',paint=red)); 
    dt=hx(P4(225,148)); dp=lambda c:.67+spk(c,.016,12)+spk(c,.010,4,3)-.20*sm(4.4,6,c.i)
    for x,h,rx,ry,rz in ((-35,213,18.5,13.5,18),(43,217,18,13,-24),(20,184,20.5,14.5,-4),(-94,173,19,15,20),(-58,160,15,12.5,14),(93,169,19,14.5,-20),(68,154,7.5,7.5,0),(-4,234,11,11,0)):
        y=h*ky; t=float(np.interp(y,Yy(np.linspace(0,1,400)),np.linspace(0,1,400))); r=float(Rr(t)); a=math.asin(max(-.98,min(.98,x*kx/r))); q=math.radians(rz); w=max(rx,ry)*kx; o=circ(1,30)*[w*1.04,w*.94]; o=o@np.array([[math.cos(q),math.sin(q)],[-math.sin(q),math.cos(q)]]); I.add(deco(g,a,t,o,.018,dt,paint=dp))
    for a,h,r in ((180,214,.125),(135,186,.13),(-128,192,.12),(168,170,.10),(-160,165,.135),(108,158,.10),(-104,206,.10)): t=float(np.interp(h*ky,Yy(np.linspace(0,1,400)),np.linspace(0,1,400))); I.add(deco(g,math.radians(a),t,circ(1,26)*[r,r*.92],.018,dt,paint=dp))
    return I
def Melon():      # ② 수박
    I=Item('Tent5'); W,H=.930,1.230; sy=lambda t:np.clip(np.sin(t),0,1)**1.40; zf,zb=.72,-.82; g1,g2=tone(P4(415,300)),tone(P4(432,290)); gr=hx(P4(415,300)); 
    def sc(z): q=np.clip((.12-z)/(.12-zb),0,1); return (1-q**2.3)**(1/2.3)
    f=lambda t,z:np.stack([W*(.35+.65*sc(z))*(sc(z)**.25)*np.cos(t),H*sc(z)*sy(t),z*np.ones_like(t)],-1)      # t: π(왼쪽 바닥) → 0(오른쪽 바닥)
    tt=np.linspace(pi,0,41); Z=np.r_[zb+(.12-zb)*(1-np.cos(np.linspace(0,pi/2,14))),np.linspace(.12,zf-.03,8)[1:]]; Z[0]=zb+.004; e=1e-3; Zc=lambda z:np.clip(z,zb+.0021,zf)
    P=np.stack([f(tt,z) for z in Z],1); N=np.stack([np.cross(f(tt-e,z)-f(tt+e,z),f(tt,Zc(z+e))-f(tt,Zc(z-e))) for z in Z],1); N=np.where((N*(P-A3(0,.2,-.05))).sum(-1,keepdims=True)<0,-N,N)
    def skin_(c): a=np.arctan2(c.P[...,1],c.P[...,0]); w=.022*np.sin(a*7+c.P[...,2]*3)+.012*np.sin(a*15+1); m=np.max(np.stack([soft(hw_-np.abs(c.P[...,2]-z0-w-.010*np.sin(a*4+z0*9)),.010) for z0,hw_ in ((.340,.105),(-.115,.100),(-.52,.085),(-.80,.05))]),0); return cat(.62+spk(c,.022,22,1)+spk(c,.012,5,2),m,g1,g2)
    I.add(surf(P,N,gr,'cloth',paint=skin_))
    # 앞 테: 초록 가장자리 → 연한 띠 → 빨간 속
    E=lambda t,k,z:np.stack([(W-k)*np.cos(t),(H-k)*sy(t),z*np.ones_like(t)],-1); prof=[(0,zf-.03),(-.004,zf-.010),(.006,zf+.012),(.024,zf+.018),(.040,zf+.012),(.044,zf+.004)]; Pe=np.stack([E(tt,k,z) for k,z in prof],1); I.add(Part(Pe,hx(P4(462,240)),'cloth',(0,0),out=np.stack([np.stack([np.cos(tt)*a,np.sin(tt)*a,b*np.ones_like(tt)],-1) for a,b in ((1,.1),(1,.3),(.6,1),(0,1),(-.6,1),(-1,.4))],1),paint=lambda c:.60+spk(c,.018,14)))
    Wd,hs,ha=.360,.400,.800; q=np.linspace(0,1,9)[None]; D=np.stack([Wd*np.sign(np.cos(tt))*np.abs(np.cos(tt))**.9,np.where(np.sin(tt)<1e-9,0,0)+0*tt],-1); ap=archpath(Wd+.004,hs,ha+.004,23,0.,9); D=ap      # 문 테두리 점 41개
    O=E(tt,.040,zf)[:,:2]; s=np.linspace(0,1,11); dome=lambda s:.030*np.sin(np.clip(s,0,1)*pi)**.8; F=np.stack([np.c_[O*(1-v)+D*v,np.full(len(tt),zf+.002+dome(v))] for v in s],1); pale=tone(P4(474,240)); red=tone(P4(500,320)); 
    def flesh(c): d=c.j/10; w=np.linalg.norm(np.gradient(c.P,axis=1),axis=-1)*0; k=np.hypot(c.P[...,0]/(W-.04),0); return cat(.62+spk(c,.020,20,1)+spk(c,.012,5,2)+.05*sm(.1,.5,d),soft(.17-d,.03),red,pale)
    I.add(Part(F,hx(P4(500,320)),'cloth',(0,0),out=np.broadcast_to([0,0,1.],F.shape),paint=flesh)); pl=np.c_[ap,np.full(len(ap),zf-.030)]; I.add(bar(pl,circ(.046,14),(0,0,1),.3,hx(P4(500,320)),'cloth',paint=lambda c:.62+spk(c,.014,9)+top(c,.03)))
    sd=poly([(0,.034),(-.017,.006),(-.019,-.012),(-.010,-.027),(0,-.030),(.010,-.027),(.019,-.012),(.017,.006)],24); sc_='#5d3b31'
    for u in np.linspace(.075,.925,11): k=u*40; i=int(k); r=k-i; o=O[i]*(1-r)+O[min(40,i+1)]*r; d=D[i]*(1-r)+D[min(40,i+1)]*r; p=o*.50+d*.50; an=math.degrees(math.atan2(d[1]-o[1],d[0]-o[0]))-90; I.add(puffy(sd*1.12,.013,sc_,lambda c:.55+top(c,.12)+.22*np.exp(-((c.N@nrm(A3(-.4,.6,.7))-1)/.05)**2)).at(T(p[0],p[1],zf+.031,rz=an))); I.parts[-1].hide=False
    inner(I,[(.62,0),(.66,.3),(.62,.7),(.40,.95),(0,1.0)],hx(P4(535,240)),deep=.44,floor=hx(P4(560,322)),fy=.045,fr=.60); I.add(box((0,.022,zf-.12),(.74,.045,.30),.014,hx(P4(560,322)),'clay',paint=lambda c:.62+spk(c,.014,8))); drapes(I,Wd,hs,ha,.375,zf-.040,hx(P4(520,235)),'#8fc072'); return I
def Igloo():      # ③ 눈집
    I=Item('Tent6'); RG=np.random.default_rng(5); k=.0078; R,H=.975,1.33; ice=[(0,(100,152,204)),(.35,(148,196,236)),(.62,(192,226,252)),(1,(238,249,255))]; prof=[(R*(1-(q)**3.0)**.38,H*q) for q in np.sin(np.linspace(0,pi/2,40))**.9]; prof[0]=(R*.985,0); f,L,ty,Rr,Yy=rev(prof,0); th=.036; W,hs,ha=.285,.340,.640
    YB=[0,.335,.640,.915,1.130,1.268]; NB=[13,13,11,9,6]; tb=[ty(y) for y in YB]; TB=[]
    core=lathe([(r*.955,y*.965) for r,y in prof[::3]]+[(0,H*.965)],nr=36,col='#7fb0da',kind='clay',paint=lambda c:.56+spk(c,.02,8),ao=.3); P0=core.P; 
    wh=lambda c:.66+spk(c,.022,18,1)+spk(c,.014,4,2)+top(c,.05); sg_=lambda u,e:np.where(np.abs(u)>1-e,np.sqrt(np.clip(1-((np.abs(u)-(1-e))/e)**2,0,1)),1.)
    def brick(a0,a1,t0,t1,j):
        g=np.array([-1,-.985,-.93,-.80,-.45,0,.45,.80,.93,.985,1]); la=(a1-a0)*float(Rr((t0+t1)/2)); lt=(t1-t0)*L; ea,et=min(.6,.042/(la/2)),min(.6,.042/(lt/2)); U,V=np.meshgrid(g,g[[0,1,2,3,5,7,8,9,10]],indexing='ij'); q=np.minimum(sg_(U,ea),1)*np.minimum(sg_(V,et),1); ga=.005/la*2; gt=.005/lt*2; tl=RG.uniform(-.010,.010,2); bump=RG.uniform(-.006,.010); A=a0+(a1-a0)*(U*(1-ga)*(1-.030*(V**2)*0)+1)/2; Tt=t0+(t1-t0)*(V*(1-gt)+1)/2; r=Rr(Tt); y=Yy(Tt); dr=Rr(np.clip(Tt+1e-3,0,1))-Rr(np.clip(Tt-1e-3,0,1)); dy=Yy(np.clip(Tt+1e-3,0,1))-Yy(np.clip(Tt-1e-3,0,1)); l=np.hypot(dr,dy); d=-th+(th+bump+tl[0]*U+tl[1]*V)*q**.75; rr=r+d*dy/l; yy=y-d*dr/l; return Part(np.stack([rr*np.sin(A),yy,rr*np.cos(A)],-1),ice,'clay',(0,0),out=np.stack([np.sin(A)*dy,-dr,np.cos(A)*dy],-1),paint=lambda c:wh(c)-.07*(1-np.minimum(1,np.minimum(1-np.abs(c.a*2-1),1-np.abs(c.b*2-1))*6)))
    I.add(core)
    for j,n in enumerate(NB):
        ph=[0,.5,.15,.45,.1][j]; J=[2*pi*(i+ph+RG.uniform(-.13,.13))/n for i in range(n)]; J=sorted(q%(2*pi) for q in J)
        if j<2: g=.33 if j==0 else .30; J=[q for q in J if g+.16<q<2*pi-g-.16]; J=[g]+J+[2*pi-g]; pairs=list(zip(J,J[1:]))
        else: pairs=list(zip(J,J[1:]+[J[0]+2*pi]))
        I.add(*[brick(a,b,tb[j],tb[j+1],j) for a,b in pairs])
    for i in range(5): a=2*pi*i/5+.2; I.add(brick(a,a+2*pi/5,tb[5],.992,5))
    # 굴 입구: 둥근 얼음돌 아홉
    zc=1.02; D=.36; tk=.150; ap=archpath(W+tk/2,hs,ha+tk/2,41,0.,12); s_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(ap,axis=0),axis=1))]; at=lambda q:np.stack([np.interp(q*s_[-1],s_,ap[:,i]) for i in (0,1)],-1); cut=[0,.118,.232,.352,.452,.560,.662,.772,.886,1.]
    for i,(a,b) in enumerate(zip(cut,cut[1:])):
        g=.0022; u=np.linspace(a+g,b-g,6); c=at(u); C=np.c_[c,np.full(len(u),zc+RG.uniform(-.012,.012))]; sec=rrect(tk*(1+RG.uniform(-.05,.09)),D,.050,3); sc=np.array([.94,1,1,1,1,.94]); I.add(bar(C,sec[None]*sc[:,None,None],(0,0,1),.34,ice,'clay',paint=wh))
    I.add(bar(np.c_[ap,np.full(len(ap),zc-.01)],rrect(tk*.72,D*.90,.03,2),(0,0,1),0,'#8db0ca','clay',paint=lambda c:.54+0*c.a,ao=.3))
    inner(I,[(.80,0),(.82,.4),(.70,.8),(.45,1.05),(0,1.12)],'#6f93ab',deep=.42,floor='#a9c3d6',fy=.030,fr=.86); I.add(box((0,.012,.98),(W*2+.10,.034,.42),.012,'#b7cfdf','clay',paint=lambda c:.60+spk(c,.02,8)))
    # 둘레에 쌓인 눈
    a=np.linspace(.42,2*pi-.42,73); w=np.interp(np.minimum(a,2*pi-a),[.42,.55],[.25,1]); r0=.975+.030*np.sin(a*5+1)+.022*np.sin(a*9+.4); hh=(.115+.030*np.sin(a*4+2)+.022*np.sin(a*11))*w; wd=(.125+.030*np.sin(a*6+.5)+.020*np.sin(a*13+2))*w; q=np.linspace(0,pi,11)[None]; P=np.stack([(r0[:,None]+wd[:,None]*-np.cos(q))*np.sin(a)[:,None],hh[:,None]*np.sin(q)**.8-.004,(r0[:,None]+wd[:,None]*-np.cos(q))*np.cos(a)[:,None]],-1); I.add(Part(P,'#e3edf4','cloth',(0,0),out=P-np.stack([r0*np.sin(a),0*a-.05,r0*np.cos(a)],-1)[:,None],paint=lambda c:.68+spk(c,.020,8)+spk(c,.020,2,2)))
    pole(I,0,H-.02,1.66,0,.024,.036); pennant(I,.018,1.565,.330,.165,hx(P4(850,115)),0,1); return I
def CatT():      # ④ 고양이
    I=Item('Tent7'); W,D,H=.930,.840,1.250; og=hx(P4(1160,215)); od=hx(P4(1040,260)); S=lambda y:(1-np.clip(y/H,0,1)**2.35)**(1/2.15); ex=lambda y:3.4-1.3*np.clip(y/H,0,1)
    def f(a,y): s,p=S(y),ex(y); c_,s_=np.cos(a),np.sin(a); r=s*(np.abs(s_/W)**p+np.abs(c_/D)**p+1e-12)**(-1/p); return np.stack([r*s_,y*np.ones_like(a),r*c_],-1)
    SM=np.array([.835,pi-.835,pi+.835,2*pi-.835]); Wd,hs,ha=.360,.360,.715; hw=arch(Wd,hs,ha)
    def g(a,y): P=f(a,y); d=np.abs(((a[:,None]-SM+pi)%(2*pi))-pi).min(1); q=np.exp(-(d/.030)**2)*(1-np.clip(y/H,0,1)**6); n=np.stack([P[:,0],0*P[:,0],P[:,2]],-1); return P-nrm(n)*(.013*q)[:,None]+nrm(n)*(.010*np.exp(-((d-.075)/.030)**2)*(1-np.clip(y/H,0,1)**6))[:,None]
    def cl(c): a=np.arctan2(c.P[...,0],c.P[...,2])%(2*pi); d=np.abs(((a[...,None]-SM+pi)%(2*pi))-pi).min(-1); r=np.hypot(c.P[...,0],c.P[...,2]); h=c.P[...,1]; return .62+spk(c,.022,26,1)+spk(c,.012,4,2)+drape_(.012,(30,9),3)(c)-felt(.010)(c)-.15*np.exp(-(d*r/.007)**2)*sm(1.24,1.05,h)-.10*np.exp(-((h-.055)/.0045)**2)-.05*sm(.10,0,h)
    Ys=np.r_[0,.02,archY(hs,ha,1.0,5,9,5,y0=.07),1.09,1.16,1.21,1.24,1.25]; ua=lambda na:na; I.add(holed(g,Ys,hw,og,72,'cloth',paint=cl)); lp=lip(I,f,Wd+.010,hs,ha+.010,.030,og,.000,'cloth',paint=lambda c:.60+felt(.016)(c)-.62)
    zj=lambda y:float(on(f,Wd,min(y,ha-.06))[2])-.020; inner(I,[(.68,0),(.72,.3),(.66,.6),(.42,.85),(0,.92)],hx(P4(1165,262)),deep=.50,floor=hx(P4(1160,322)),fy=.050,fr=.70); I.add(box((0,.024,.755),(Wd*2,.050,.17),.018,og,'cloth',paint=felt(.014))); drapes(I,Wd,hs,ha,.335,zj,'#f3e6cb',hx(P4(1108,283)),foot=.055)
    # 얼굴
    z=lambda x,y,o=0.:on(f,x,y,o); dk='#6b3b2a'; K=.0079; X=lambda u:(u-1158)*K*1.02; Yh=lambda v:(327-v)*.00690
    for s in (-1,1):
        cx,cy=s*.232,.905; pts=[z(cx+.092*math.cos(t),cy+.058*math.sin(t)-.02,.004) for t in np.linspace(pi*.96,pi*.04,15)]; I.add(rod(pts,[.012,.0165,.0165,.012],dk,'clay',nr=9,up=(0,0,1),paint=lambda c:.62+top(c,.06)))
        pts=[z(s*(.050+.052*math.cos(t)),.800-.042*math.sin(t),.003) for t in np.linspace(0,pi*.98,13)]; I.add(rod(pts,.0125,dk,'clay',nr=9,up=(0,0,1),paint=lambda c:.62+top(c,.06)))
        for y0,y1 in ((.822,.812),(.762,.735)): I.add(rod([z(s*q,y,.003) for q,y in zip(np.linspace(.345,.480,5),np.linspace(y0,y1+(0 if y0>.8 else -.01),5))],[.0095,.0125,.0095],dk,'clay',nr=8,up=(0,0,1),paint=lambda c:.62+top(c,.06)))
    I.add(deco(lambda a,y:f(np.atleast_1d(a),float(np.atleast_1d(y)[0])),0.,.862,poly([(-.042,.016),(0,.022),(.042,.016),(.026,-.014),(0,-.026),(-.026,-.014)],26),.022,'#e8808a',paint=lambda c:.64+top(c,.10)))
    # 귀
    for s in (-1,1):
        o=outl([(-.215,-.13),(-.150,.130),(-.030,.330),(.020,.345),(.055,.310),(.150,.090),(.235,-.13)],61,.045)*np.array([1.,1.]); M=T(s*.560,1.075,.02,ry=-s*20,rz=-s*20)@T(s=1.13); o=o*np.array([-s,1.]); o=o if s<0 else o[::-1]; e=slab(o[::-1] if sg.Polygon(o).exterior.is_ccw else o,.120,(0,0,0),og,'cloth',.95,.018,cen=(-s*.02,.06),rings=4,plane='xy',paint=lambda c:felt(.016)(c)+top(c,.05)+.02).at(M); i_=(o-[-s*.02,.02])*[.60,.66]+[-s*.02,.035]; i_=i_[::-1] if sg.Polygon(i_).exterior.is_ccw else i_; I.add(e,slab(i_,.030,(0,0,.068),'#f3a6a0','cloth',.8,-.004,cen=(-s*.02,.05),rings=3,plane='xy',back=False,paint=lambda c:felt(.016)(c)+.02-.10*sm(.0,-.06,c.P[...,1])).at(M))
    # 솔기의 실매듭과 말뚝
    for a in SM:
        for y in (.560,.630):
            b=.055; P=[g(np.array([a+t]),y)[0]+fn(f,a,y)*(.012*math.sin((t/b+1)*pi/2)+.004) for t in np.linspace(-b,b,7)]; I.add(rod(P,.0105,'#f4c68c','cloth',nr=8,up=(0,1,0),paint=felt(.02)))
        q=f(np.array([a]),.03)[0]; d=nrm(A3(q[0],0,q[2])); u=q+d*.075; I.add(rod([(u[0],-.02,u[2]),tuple(u+d*.025+[0,.085,0])],[.022,.026],'#8a6550',nr=10,up=(1,0,0),paint=wood(1.,2)),rod([tuple(q+[0,.03,0]-d*.01),tuple(q+d*.045+[0,.055,0]),tuple(u+d*.02+[0,.030,0])],.0095,'#b79a76','cloth',n=7,nr=7,up=(0,1,.001)),torus(.0285,.0085,'#b79a76','cloth',18,8).at(T(*(u+d*.012+[0,.030,0]),rx=90)))
    return I
GN='#7fb35a'; GND='#5f9444'
def flower(I,L,rp=.60):      # L: [(점, 방향, 크기, 색)…] 꽃잎 다섯과 노란 가운데
    C={}
    for p,n,r_,c in L: M=orient_(tuple(p),tuple(n)); C.setdefault(c,[]).extend(M@T(rz=72*k)@T(0,r_*.56,.004,rx=-14,s=(r_*.36,r_*.44,r_*.17)) for k in range(5))
    for c,M in C.items(): I.add(ell((0,0,0),(1,1,1),c,'clay',4,8,paint=lambda c:.64+top(c,.10)+.05*c.N[...,2],den=.6).at(*M))
    I.add(ell((0,0,0),(1,1,1),'#f3cf62','clay',5,10,paint=lambda c:.62+.10*c.N[...,2],den=.5).at(*[orient_(tuple(p),tuple(n))@T(0,0,r_*.10,s=(r_*.27,r_*.27,r_*.20)) for p,n,r_,c in L]))
def leaves(I,L,col=GN):      # L: [(뿌리, 끝, 앞 방향, 너비)…]
    M=[]
    for a,b,n,w in L: a,b=A3(*a),A3(*b); y=b-a; l=np.linalg.norm(y); y=y/l; x=nrm(np.cross(y,A3(*n))); z=np.cross(x,y); m=np.eye(4); m[:3,0]=x*w; m[:3,1]=y*l/2; m[:3,2]=z*.010; m[:3,3]=(a+b)/2; M.append(m)
    I.add(ell((0,0,0),(1,1,1),col,'clay',5,7,pw=1.18,paint=lambda c:.60+.10*c.N[...,2]-.14*np.exp(-(c.P[...,0]/.10)**2)*(c.P[...,2]>0)+.05*c.P[...,1]).at(*M))
def tulip(I,L):      # L: [(x, z, 높이, 앞 각도, 색)…]
    G={}; cup=lambda c:lathe([(0,0),(.022,.004),(.034,.022),(.036,.044),(.031,.066),(.026,.074),(.018,.066),(0,.040)],nr=12,col=c,kind='clay',bump=lambda a,s:1+.10*np.abs(np.cos(a*1.5))*s-.05*s,paint=lambda c:.62+top(c,.08)-.12*np.exp(-(np.cos(np.arctan2(c.P[...,0],c.P[...,2])*1.5)/.16)**2)*sm(.02,.06,c.P[...,1])); LV=[]; ST=[]
    for x,z,h,a,c in L:
        G.setdefault(c,[]).append(T(x,h-.02,z,ry=a,s=1.15)); ST.append(T(x,0,z,s=(1,h/.2,1))); q=math.radians(a); d=A3(math.cos(q),0,-math.sin(q)); n=A3(math.sin(q),.2,math.cos(q))
        for sg_ in (-1,1): LV.append(((x,.01,z),tuple(A3(x,.62*h,z)+d*sg_*.052+n*.018),n,.021))
    for c,M in G.items(): I.add(cup(c).at(*M))
    I.add(rod([(0,0,0),(0,.2,0)],.0075,GND,'clay',nr=6,up=(1,0,0),cap=0).at(*ST)); leaves(I,LV)
def Green():      # ⑤ 꽃밭(유리 온실)
    I=Item('Tent8'); R,H=.930,1.400; wdc='#b67f52'; wl='#c78f60'; pw=2.45; prof=[(R*(1-min(1,q)**pw)**(1/pw),H*q) for q in np.sin(np.linspace(0,pi/2,40))]; Rr=lambda y:R*(1-np.clip(y/H,0,1)**pw)**(1/pw); f=lambda a,y:np.stack([Rr(y)*np.sin(a),y*np.ones_like(a),Rr(y)*np.cos(a)],-1); W,hs,ha=.300,.400,.735; w=wood(1.,4); da=math.asin(W/R)
    g=lathe([(r*.985,y) for r,y in prof[::4]]+[(0,H*.99)],nr=40,col='#cfe6e2',kind='glass',paint=lambda c:.72+.10*sm(-.3,.6,np.sin(c.P[...,0]*3+c.P[...,1]*2.4)),den=.35)
    # 유리도 문은 뚫음
    hw=arch(W,hs,ha); Ys=np.r_[archY(hs,ha,1.15,4,8,4),1.25,1.33,1.38,1.40]; I.add(holed(lambda a,y:f(a,y)*A3(.985,1,.985),Ys,hw,'#cfe6e2',36,'glass',paint=lambda c:.72+.12*sm(-.2,.7,np.sin(c.P[...,0]*3.2+c.P[...,1]*2.6)),den=.35))
    rb=rrect(.052,.046,.018,1)
    for a in [math.radians(q)*s for q in (24,54,88,122,156) for s in (1,-1)]:
        y=H*np.sin(np.linspace(.0,pi/2*.985,13)); I.add(bar(f(np.array([a]),y[:,None])[:,0] if 0 else np.stack([f(np.array([a]),v)[0] for v in y]),rb,(math.cos(a),0,-math.sin(a)),0,wdc,'wood',paint=w))
    for y,cut in ((.42,1),(.80,0),(1.13,0)):
        a=np.linspace(da if cut else -pi,2*pi-da if cut else pi,45); r=Rr(y)+.004; I.add(bar(np.stack([r*np.sin(a),y+0*a,r*np.cos(a)],-1),rrect(.044,.050,.018,1),(0,1,0),0,wdc,'wood',paint=w))
    a=np.linspace(da+.02,2*pi-da-.02,49); r=R+.018; I.add(bar(np.stack([r*np.sin(a),.064+0*a,r*np.cos(a)],-1),rrect(.105,.130,.028,2),(0,1,0),.12,wl,'wood',paint=wood(1.,6)))
    I.add(lathe([(.150,H-.035),(.160,H-.018),(.155,H+.004),(.120,H+.022),(.06,H+.028),(0,H+.028)],nr=26,col=wl,kind='wood',paint=lambda c:.62+.04*np.sin(c.P[...,2]*90+3*np.sin(c.P[...,0]*20)))); lip(I,f,W+.018,hs,ha+.018,.034,wl,.010,'wood',sec=rrect(.062,.060,.022,3),paint=w)
    I.add(lathe([(R*.99,.004),(R*.985,.024),(R*.6,.026),(0,.026)],nr=44,col='#e2cba0',kind='clay',paint=lambda c:.62+spk(c,.016,9)),box((0,.018,R*.955),(W*2+.02,.040,.13),.014,'#dcc296','wood',paint=w))
    # 덩굴: 문 둘레와 왼쪽 위
    ap=archpath(W+.070,hs,ha+.060,25,.03,7); t=np.linspace(0,1,len(ap)); pv=[on(f,x*(1+.13*math.sin(k*2*pi*3.3+.6)),y+.030*math.sin(k*2*pi*4.1),.045+.022*math.cos(k*2*pi*3.3)) for (x,y),k in zip(ap,t)]; I.add(rod(pv,[.011,.014,.014,.014,.011],GND,'clay',n=48,nr=6,up=(0,0,1),paint=lambda c:.62+top(c,.08)))
    v2=[on(f,x,y,.040) for x,y in ((-.545,.70),(-.480,.80),(-.500,.90),(-.440,.985),(-.380,.95),(-.400,.87))]; I.add(rod(v2,.0115,GND,'clay',n=30,nr=7,up=(0,0,1),paint=lambda c:.62+top(c,.08)))
    P_=lambda a,y,o=.045:tuple(f(np.array([math.radians(a)]),y)[0]+fn(f,math.radians(a),y)*o); N_=lambda a,y:tuple(fn(f,math.radians(a),y)); A_=lambda x,y:math.degrees(aat(f,x,y)); FL=[]
    for x,y,r_,c in ((.045,.830,.082,'#ee8a78'),(-.215,.700,.078,'#f3cb63'),(-.175,.545,.066,'#8fb3dc'),(.262,.760,.056,'#9aa7da'),(.345,.600,.088,'#dfe8f2'),(-.500,.815,.092,'#d3dcee')): FL.append((P_(A_(x,y),y),N_(A_(x,y),y),r_,c))
    for a,y,r_,c in ((-66,.86,.080,'#ee8a78'),(68,.88,.084,'#ec7f74'),(-40,1.25,.060,'#8fc4d2'),(118,.70,.08,'#f3cb63'),(-120,.92,.08,'#e9a0b8'),(160,1.0,.08,'#dfe8f2')): FL.append((P_(a,y),N_(a,y),r_,c))
    for a,y,r_,c in ((-37,.235,.092,'#ec7b78'),(-22.5,.155,.060,'#a9b8e0'),(40,.190,.062,'#f1c559'),(-100,.22,.08,'#f1c559'),(140,.22,.085,'#ec7b78')): FL.append((P_(a,y,.085),(math.sin(math.radians(a)),.12,math.cos(math.radians(a))),r_,c)); q=P_(a,0,.085); I.add(rod([(q[0],.0,q[2]),(P_(a,y,.080))],.0085,GND,'clay',nr=6,cap=0,up=(1,0,0)))
    flower(I,FL); LV=[]; r_=np.random.default_rng(8)
    for k in (4,10,15,21,33,39,46,52,60,66): p=A3(*spline(pv,70)[k]); q=A3(*spline(pv,70)[min(69,k+2)]); d=nrm(q-p); n=nrm(A3(p[0]*.6,.15,1)); s_=nrm(np.cross(n,d))*(1 if k%2 else -1); LV.append((tuple(p),tuple(p+(s_*.8+d*.5)*.085+n*.012),n,.027))
    for x,y,dx,dy in ((-.545,.70,-.07,-.03),(-.480,.80,.06,.05),(-.440,.985,-.075,.045),(-.400,.87,.07,-.02)): p=A3(*on(f,x,y,.045)); n=fn(f,aat(f,x,y),y); LV.append((tuple(p),tuple(p+A3(dx,dy,0)+n*.01),n,.028))
    for a,y in ((-66,.86),(68,.88),(-40,1.25),(36,1.22),(118,.70),(-120,.92),(160,1.0),(-37,.10),(-22.5,.06),(40,.08),(-100,.09),(140,.09)):
        n=A3(*N_(a,y)); p=A3(*P_(a,y,.030 if y>.3 else .085)); tx=A3(math.cos(math.radians(a)),0,-math.sin(math.radians(a))); up_=np.cross(n,tx)*-1; up_=up_*(1 if up_[1]>0 else -1); l=.115
        for sg_,h in ((-1,.35),(1,.55)): LV.append((tuple(p),tuple(p+(tx*sg_*.80+up_*h)*l+n*.012),n,.030))
    leaves(I,LV); RT=R+.115; tl=lambda a,h,c,r=RT:(r*math.sin(math.radians(a)),r*math.cos(math.radians(a)),h,a,c); tulip(I,[tl(-50,.33,'#b3a0dc'),tl(52,.36,'#f09a93'),tl(-74,.38,'#f1c559'),tl(74,.36,'#f1c559'),tl(110,.33,'#b3a0dc'),tl(-128,.35,'#f09a93'),tl(165,.34,'#f1c559'),tl(180,.30,'#f09a93',.66),tl(150,.26,'#f1c559',.70),tl(-152,.27,'#b3a0dc',.70)]); return I
def Ship():      # ⑥ 해적선. x 는 뱃고물(-)에서 뱃머리(+), 문이 있는 옆이 +z. 끝에서 조금 돌림
    I=Item('Tent9'); wA,wB,wC='#ba8558','#c99365','#9c6b47'; Hs=PchipInterpolator([-1.05,-1.0,-.80,-.56,-.47,-.36,-.26,.08,.20,.33,.45,.70,1.02],[.975,.970,.945,.930,.900,.760,.715,.715,.755,.915,.960,1.010,1.110]); xd=.36; W,hs,ha=.215,.330,.590; hw=arch(W,hs,ha)
    X0=lambda v:-1.0+.52*(1-v)**1.6; X1=lambda v:.985-.27*(1-v)**1.6; Bu=lambda u:.52*(1-np.clip(1-u/.16,0,1)**2.2*.32)*(1-np.clip((u-.42)/.58,0,1)**2.3)**.80; sc=lambda v:.52+.48*(1-(1-v)**2.0)
    def S_(u,v): X=X0(v)+(X1(v)-X0(v))*u; return np.stack([X,v*Hs(X),Bu(u)*sc(v)],-1)
    def hull(us,vs,inset=0.,sg_=1,col=wA,paint=None,back=False,**k):
        U,V=us,vs; e=1e-3; P=S_(U,V); N=np.cross(S_(np.clip(U+e,0,1),V)-S_(np.clip(U-e,0,1),V),S_(U,np.clip(V+e,0,1))-S_(U,np.clip(V-e,0,1))); N=np.where(N[...,2:]<0,-N,N); n=nrm(N); P=P-n*inset; m=A3(1,1,sg_); N=N*(-1 if back else 1); return surf(P*m,N*m,col,'wood',paint=paint,**k)
    r_=np.random.default_rng(12); NP=7; cuts=[[(-.62,.55),(.02,.52),(.62,.5)],[(-.30,.5),(.70,.5)],[(-.72,.5),(.10,.5)],[(-.42,.5),(.66,.5)],[(-.78,.5),(-.02,.5)],[(-.40,.5),(.78,.5)],[(-.70,.5),(.20,.5)]]; tn=r_.uniform(-.035,.035,(NP,5))
    def pl(c):
        X=c.P[...,0]; v=np.clip(c.P[...,1]/np.maximum(Hs(X),.1),0,.9999)*NP; k=np.floor(v).astype(int); q=np.minimum(v-k,1-(v-k))/NP*.8; t=.62-.24*np.exp(-(q/.0040)**2)+.05*np.exp(-((q-.012)/.006)**2); sg_=np.zeros(X.shape,int)
        for j in range(NP):
            m=k==j
            for x,_ in cuts[j]: d=np.abs(X-x); t=np.where(m,t-.22*np.exp(-(d/.0035)**2)-.30*np.exp(-(((d-.024)**2+(((v-k)-.28)*.11)**2)/.0042**2))-.30*np.exp(-(((d-.024)**2+(((v-k)-.72)*.11)**2)/.0042**2)),t); sg_=np.where(m&(X>x),sg_+1,sg_)
        t=t+tn[k,np.clip(sg_,0,4)]; g=gaussian_filter(np.random.default_rng(c.id).standard_normal(X.shape),(1.1,24) if X.shape[1]>=X.shape[0] else (24,1.1),mode='nearest'); 
        return t+.030*g/max(g.std(),1e-6)+.020*np.sin(v*17+X*5+k*2.1)
    hv=float(Hs(xd)); vs=np.r_[np.array([0,.06,.14]),(archY(hs,ha,.80,3,8,2,y0=.20))/hv,1.0]; uL=[];uR=[]
    for v in vs: y=v*hv; w=hw(y) if y<=ha else 0.; uL.append((xd-w-X0(v))/(X1(v)-X0(v))); uR.append((xd+w-X0(v))/(X1(v)-X0(v)))
    a=np.linspace(0,1,25)[:,None]; I.add(hull(a**.9*np.array(uL)[None],np.broadcast_to(vs[None],(25,len(vs))),paint=pl)); a=np.linspace(0,1,17)[:,None]; I.add(hull(np.array(uR)[None]+(1-np.array(uR)[None])*a,np.broadcast_to(vs[None],(17,len(vs))),paint=pl)); U,V=np.meshgrid(np.linspace(0,1,33)**.95,np.linspace(0,1,11),indexing='ij'); I.add(hull(U,V,sg_=-1,paint=pl))
    # 뱃고물 판
    vv=np.linspace(0,1,11); ww=np.linspace(-1,1,13); P=np.stack([np.stack([X0(v)-.035*(1-ww**2)-0*ww,v*Hs(X0(v))*np.ones(13),Bu(0.)*sc(v)*ww],-1) for v in vv]); I.add(Part(P,wA,'wood',(0,0),out=np.broadcast_to([-1.,0,0],P.shape),paint=lambda c:.60+grain(c,(2.2,60),.03)-.24*np.exp(-(((c.P[...,1]*7.2)%1-.5)/.035)**2)))
    # 안쪽과 갑판
    for sg_ in (1,-1):
        U,V=np.meshgrid(np.linspace(.0,.985,33),np.linspace(0,1,4),indexing='ij'); X=X0(1.)+(X1(1.)-X0(1.))*U; lo=.62/Hs(X); I.add(hull(U,lo+(1-lo)*V,.045,sg_,wC,paint=lambda c:.58+grain(c,(2.2,60),.03)-.16*np.exp(-(((c.P[...,1]*9)%1-.5)/.05)**2),back=True,ao=.7))
    def deck(x0,x1,y,col,n=15): us=np.linspace(0,1,n); L=[]; 
    def deck(x0,x1,y,col,n=15,den=.8):
        xs=np.linspace(x0,x1,n); v=np.clip(y/Hs(xs),0,1); u=np.clip((xs-X0(v))/(X1(v)-X0(v)),0,1); z=np.maximum(Bu(u)*sc(v)-.030,.004); ws=np.linspace(-1,1,9); P=np.stack([np.stack([x*np.ones(9),y*np.ones(9),b*ws],-1) for x,b in zip(xs,z)]); return Part(P,col,'wood',(0,0),out=np.broadcast_to([0,1.,0],P.shape),den=den,paint=lambda c:.62+grain(c,(2.2,60),.03)-.24*np.exp(-(((c.P[...,2]/.088+.5)%1-.5)/.045)**2)-.18*np.exp(-(((c.P[...,0]/.52+np.floor(c.P[...,2]/.088+.5)*.37)%1-.5)/.010)**2))
    I.add(deck(-.50,.96,.655,'#bf8b5d'),deck(-1.0,-.49,.885,'#bf8b5d',9)); z0=float(Bu((-.49+1)/1.985)*sc(.85))-.03; Pb=np.stack([np.stack([-.490*np.ones(3),np.linspace(.655,.900,3),z*np.ones(3)],-1) for z in np.linspace(-z0,z0,9)]); I.add(Part(Pb,wC,'wood',(0,0),out=np.broadcast_to([1.,0,0],Pb.shape),paint=lambda c:.60-.20*np.exp(-(((c.P[...,2]*9)%1-.5)/.05)**2)+spk(c,.02,6)),box((-.487,.893,0),(.040,.030,z0*2),.010,wB,ax=2,paint=wood(1.,3)))
    ar=archpath(.070,.090,.165,11,0.,3); M=T(-.482,.655,0,ry=90); I.add(slab(np.r_[ar,ar[:1]][::-1],.012,(0,0,0),'#5a3b2a','wood',.3,plane='xy',cen=(0,.07),rings=2,back=False,ao=0).at(M),rod([(x,y,.008) for x,y in ar],.0135,wB,nr=8,up=(0,0,1)).at(M))
    # 난간 갓
    us=np.r_[np.linspace(1,0,40)]; ed=lambda u,sg_:np.stack([S_(u,np.ones_like(u))[:,0],S_(u,np.ones_like(u))[:,1]+.006,S_(u,np.ones_like(u))[:,2]*sg_],-1); st=np.stack([np.full(5,-1.0)-.035*(1-np.linspace(.8,-.8,5)**2),np.full(5,float(Hs(-1.0))+.006),Bu(0.)*np.linspace(.8,-.8,5)],-1); path_=np.concatenate([ed(us,1),st,ed(us[::-1],-1)]); I.add(bar(path_,rrect(.082,.058,.022,3),(0,1,0),.2,wB,'wood',paint=wood(1.,5)))
    # 뒤쪽 난간
    uq=np.linspace(.262,0,12); q1=ed(uq,1); q2=st[1:4]; q3=ed(uq[::-1],-1); rl=np.concatenate([q1,q2,q3]); rl[:,1]=1.205; rl[:,2]*=.97; I.add(bar(rl,rrect(.070,.050,.020,3),(0,1,0),.4,wB,'wood',paint=wood(1.,5))); s_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(rl,axis=0),axis=1))]; ks=np.linspace(.03,.97,15); at=[np.array([np.interp(k*s_[-1],s_,rl[:,i]) for i in range(3)]) for k in ks]; I.add(lathe([(.017,0),(.022,.04),(.026,.11),(.022,.18),(.017,.24)],nr=9,col=wB,kind='wood').at(*[T(p[0],.965,p[2]) for p in at]))
    # 뱃머리 기둥, 앞으로 뻗은 막대
    v=np.linspace(0,1,13); sp=np.stack([X1(v)+.012,v*Hs(X1(v)),0*v],-1); sp=np.concatenate([sp,[[1.012,1.185,0]]]); I.add(bar(sp,rrect(.090,.085,.026,3),(0,0,1),.25,wB,'wood',paint=wood(1.,4)),rod([(.72,1.020,0),(1.275,1.225,0)],[.044,.036],wB,n=6,nr=12,paint=wood(1.,4)))
    # 문과 동그란 창
    def zs(x,y): v=min(1.,y/float(Hs(x))); return A3(x,y,float(S_(np.array((x-X0(v))/(X1(v)-X0(v))),np.array(v))[2]))
    zc=lambda x,y:zs(x,max(y,.10))[2]; pt=np.array([(xd+x,y,zc(xd+x,y)+.012) for x,y in archpath(W+.030,hs,ha+.030,23,.0,6)]); I.add(bar(pt,rrect(.070,.070,.026,4),(0,0,1),.25,wB,'wood',paint=wood(1.,5)))
    inn=lathe([(.34,.0),(.36,.3),(.34,.55),(0,.60)],nr=20,col='#6e4630',kind='wood',paint=lambda c:.44+.16*sm(.5,.0,c.P[...,1])-.10*np.exp(-(((c.P[...,1]*9)%1-.5)/.06)**2),ao=.3,den=.5); inn.out=-inn.out; I.add(inn.at(T(xd,0,.03)),lathe([(.35,.010),(0,.0101)],(xd,0,.03),20,'#8a5f40','wood',paint=lambda c:.52+.02*np.sin(c.P[...,2]*80)),box((xd,.020,.10),(W*2+.06,.040,.50),.010,'#a8764c',paint=lambda c:.60+grain(c,(2.2,60),.03)-.24*np.exp(-(((c.P[...,2]*11)%1-.5)/.05)**2)))
    for x,y in ((-.545,.470),(-.120,.440)):
        p=zs(x,y); e=.01; n=nrm(np.cross(zs(x+e,y)-zs(x-e,y),zs(x,y+e)-zs(x,y-e))); M=orient_(tuple(p),tuple(n)); I.add(torus(.093,.027,wB,'wood',34,12,paint=lambda c:.62+top(c,.06)).at(M@T(0,0,.008)),slab(circ(.084,30),.010,(0,0,.004),'#4d5f6e','metal',.4,.004,plane='xy',cen=(0,0),rings=3,back=False,ao=0,paint=lambda c:.56+.22*np.exp(-(((c.P[...,0]*.8+c.P[...,1]*.6)-.030)/.016)**2)).at(M))
    # 돛대, 활대, 돛, 바구니
    xm=.03; I.add(rod([(xm,.62,0),(xm,1.905,0)],[.043,.036],wB,n=9,nr=14,up=(1,0,0),paint=wood(1.,4)),ell((xm,1.905,0),(.036,.012,.036),wB,'wood',6,14)); I.add(lathe([(.060,1.640),(.082,1.650),(.088,1.665),(.112,1.770),(.124,1.775),(.128,1.788),(.122,1.800),(.105,1.800),(.100,1.785),(.085,1.690),(0,1.685)],(xm,0,0),28,wB,'wood',paint=lambda c:.62-.24*np.exp(-(np.sin(np.arctan2(c.P[...,0]-xm,c.P[...,2])*7)/.13)**2)*(c.P[...,1]<1.768)+spk(c,.014,6)))
    for y,a,b in ((1.560,-.38,.46),(1.030,-.40,.49)): I.add(rod([(xm+a,y-.012,.062),(xm+b,y+.018,.062)],.0245,wB,n=7,nr=12,paint=wood(1.,4)),torus(.050,.0125,'#cfb083','cloth',22,8).at(T(xm,y,.035,rx=90,rz=0)@T(rx=24)),torus(.050,.0125,'#cfb083','cloth',22,8).at(T(xm,y,.035,rx=90)@T(rx=-24)))
    def sail(p,q): x=-.335+.70*p; ed_=(2*p-1); y0=1.035+.055*(1-ed_**2)+.02*p; y1=1.545-.040*(1-ed_**2)+.02*p; y=y0+(y1-y0)*q; x=x+(.5-p)*2*.030*np.sin(q*pi); return np.stack([xm+x,y,.075+.105*np.sin(p*pi)**.8*np.sin(q*pi)**.8],-1)
    p_,q_=np.meshgrid(np.linspace(0,1,17),np.linspace(0,1,13),indexing='ij'); nv='#4b5266'; I.add(thick(sail(p_,q_),.013,nv,'cloth',back=.8,paint=lambda c:felt(.016)(c)+.045*np.sin((c.P[...,0]-xm)*16+np.sin(c.P[...,1]*9)*1.4)*sm(.0,.12,np.abs(c.P[...,1]-1.29))-.05)); I.add(*[torus(.034,.0125,nv,'cloth',20,8,k=1.7).at(T(xm+x,y,.062,ry=90)) for x,y in ((-.315,1.552),(.345,1.576),(-.320,1.020),(.350,1.046))])
    zz=lambda x,y:float(sail(np.clip((x-xm+.335)/.70,.02,.98),np.clip((y-1.09)/(1.505-1.09),.02,.98))[2])+.007; go='#e6cc96'; fx=lambda x,y:(x,y,zz(x,y)); cy=1.300; cx=xm-.005; bl=lambda c:.64+top(c,.08)
    hd=[(-.165,-.010),(-.140,.022),(-.095,.058),(-.050,.066),(-.036,.030),(-.032,0),(-.036,-.030),(-.050,-.066),(-.095,-.056),(-.140,-.032),(-.158,-.026),(-.138,-.012)]; o=outl(hd,61,.006); sn=lambda x,y:(lambda e:nrm(np.cross(A3(*fx(x+e,y))-A3(*fx(x-e,y)),A3(*fx(x,y+e))-A3(*fx(x,y-e)))))(.01); I.add(puffy(o+[.10,0],.012,go,bl,cen=(0,0)).at(orient_((cx-.10,cy,zz(cx-.10,cy)+.001),tuple(sn(cx-.10,cy)))),ell((cx-.100,cy+.020,zz(cx-.1,cy+.02)+.0115),(.0165,.0185,.004),nv,'cloth',6,14,ao=0))
    I.add(rod([fx(cx+x,cy+x*.05) for x in np.linspace(-.04,.135,7)],.0095,go,'clay',nr=8,up=(0,0,1),paint=bl)); 
    for x,h in ((.000,.072),(.034,.062),(.068,.050),(.098,.034)): I.add(rod([fx(cx+x-.006,cy+h+x*.05),fx(cx+x+.006,cy+x*.05),fx(cx+x+.002,cy-h+x*.05)],[.0070,.0092,.0070],go,'clay',n=7,nr=8,up=(0,0,1),paint=bl))
    tl_=outl([(.120,.010),(.150,.030),(.182,.068),(.196,.062),(.180,.012),(.180,-.004),(.196,-.046),(.182,-.052),(.150,-.018),(.120,.000)],49,.004); I.add(puffy(tl_-[.158,0],.011,go,bl,cen=(-.004,.005)).at(orient_((cx+.158,cy+.008,zz(cx+.158,cy)+.001),tuple(sn(cx+.158,cy)))))
    Q=T(0,0,.02,ry=-13); 
    for p in I.parts: p.M=[Q@m for m in p.M]
    return I
def Rocket():      # ⑦ 로켓
    I=Item('Tent10'); wh='#f1e8dc'; gy='#8b97a3'; rd='#e8604f'; pr=[(.520,.10),(.520,.160),(.612,.182),(.624,.215),(.616,.262),(.608,.270),(.655,.440),(.690,.700),(.680,.930),(.612,1.190),(.525,1.360),(.468,1.440)]; R=PchipInterpolator([p[1] for p in pr],[p[0] for p in pr]); f=lambda a,y:np.stack([R(y)*np.sin(a),y*np.ones_like(a),R(y)*np.cos(a)],-1); W,hs,ha=.330,.365,.700; hw=arch(W,hs,ha); w1,w2=tone(wh),tone(gy)
    def bd(c): a=np.arctan2(c.P[...,0],c.P[...,2]); r=np.hypot(c.P[...,0],c.P[...,2]); d=np.min(np.stack([np.abs(np.arctan2(np.sin(a-q),np.cos(a-q))) for q in (.86,-.86,2.30,-2.30)]),0)*r; h=c.P[...,1]; return cat(.64+spk(c,.012,22,1)+spk(c,.008,4,2)-(.16*np.exp(-(d/.0045)**2)+.05*np.exp(-(d/.016)**2))*(h>.275)-.10*sm(1.36,1.43,h),soft(.266-h,.004),w1,w2)
    I.add(holed(f,np.r_[.10,.158,.170,.182,.198,.215,.240,.262,.270,archY(hs,ha,1.0,4,9,5,y0=.30),1.10,1.20,1.29,1.37,1.435],hw,wh,56,'clay',paint=bd))
    g_=lambda c:.62+spk(c,.012,10)+top(c,.04); I.add(lathe([(.530,.0),(.574,.004),(.582,.020),(.580,.082),(.568,.098),(.530,.104),(0,.104)],nr=52,col=gy,kind='metal',paint=g_)); inner(I,[(.52,.10),(.56,.3),(.56,.6),(.42,.86),(0,.92)],'#8a3530',deep=.40); I.add(lathe([(.515,.105),(.40,.112),(0,.112)],nr=30,col=gy,kind='metal',paint=lambda c:.55+spk(c,.014,8)))
    zl=lambda x,y:math.sqrt(max(float(R(max(y,.44)))**2-x*x,.01)); pt=np.array([(x,y,zl(x,y)+.010) for x,y in archpath(W+.034,hs,ha+.034,25,.006,6)]); I.add(bar(pt,rrect(.086,.098,.040,5),(0,0,1),.25,rd,'clay',paint=lambda c:.62+top(c,.04)+spk(c,.012,9))); drapes(I,W,hs,ha,.335,lambda y:zl(W,y)-.030,'#f3e8cf',rd,foot=.118)
    M=orient_(tuple(on(f,0,1.030)),tuple(fn(f,0.,1.03))); I.add(torus(.188,.042,'#93a6ba','metal',48,16,paint=lambda c:.62+top(c,.06)).at(M@T(0,0,.012))); 
    def gl(c): x,y=c.P[...,0]/.17,c.P[...,1]/.17; b=np.array([118,178,216.]); t=np.clip(.55+.45*y*.6-.25*x*.3,0,1)[...,None]; v=b*(.80+.30*t); hl=(sm(.13,.06,np.hypot((x-.36)/1.,(y-.44)/1.)*.55)*.9)[...,None]*0; k=np.exp(-(((x*.80+y*.60)-.62)/.10)**2)*sm(.42,.10,np.abs(-x*.60+y*.80-.02))[...,None][...,0]; return np.clip(v*(1-.75*k[...,None])+np.array([244,250,252.])*.75*k[...,None],0,255)
    I.add(slab(circ(.172,40),.030,(0,0,0),'#7db2d6','glass' if 0 else 'metal',.5,.020,plane='xy',cen=(0,0),rings=5,back=False,ao=0,paint=gl).at(M@T(0,0,.004)))
    ns=[(.450,1.425),(.474,1.428),(.488,1.440),(.489,1.462),(.465,1.530),(.405,1.620),(.325,1.712),(.225,1.802),(.120,1.862),(.04,1.880),(0,1.881)]; q,_,_,Rn,Yn=rev(ns); ts=np.linspace(0,1,21); A=np.linspace(-pi,pi,57); I.add(surf(np.stack([q(A,t) for t in ts]),np.stack([np.cross(q(A+1e-3,t)-q(A-1e-3,t),q(A,min(1,t+1e-3))-q(A,max(0,t-1e-3))) for t in ts]),rd,'clay',paint=lambda c:.62+spk(c,.030,30,1)+spk(c,.010,5,2)+.05*sm(1.5,1.8,c.P[...,1])))
    I.add(ell((0,0,0),(.022,.022,.015),rd,'clay',6,12,paint=lambda c:.62+top(c,.10)).at(*[orient_((.480*math.sin(a),1.492,.480*math.cos(a)),(math.sin(a),.35,math.cos(a))) for a in np.linspace(0,2*pi,17)[:-1]]))
    fo=outl([(.55,.300),(.55,.560),(.655,.655),(.700,.640),(.790,.535),(.870,.385),(.910,.240),(.905,.110),(.870,.025),(.835,.012),(.805,.030),(.770,.110),(.715,.195),(.645,.262)],73,.012); fn_=slab(fo,.115,(0,0,0),rd,'clay',.95,.010,cen=(.735,.33),rings=4,plane='xy',paint=lambda c:.62+spk(c,.016,14)+top(c,.05)); I.add(fn_.at(T(),T(ry=180),T(ry=90))); return I
def Castle():      # ⑧ 별빛 성
    I=Item('Tent11'); lv='#dcc6e0'; lt='#d9b9de'; dp='#a990c8'; pu='#a08ac4'; fr='#a48bc4'; H=.930; R=lambda y:.672-.030*(y/H)+.012*np.exp(-(y/.05)**2); f=lambda a,y:np.stack([(R(y)+.0065*np.sin(a*13+1)*sm(0,.2,y))*np.sin(a),y*np.ones_like(a),(R(y)+.0065*np.sin(a*13+1)*sm(0,.2,y))*np.cos(a)],-1); W,hs,ha=.325,.350,.665; hw=arch(W,hs,ha)
    wl=lambda c:.63+spk(c,.018,24,1)+spk(c,.012,4,2)+.035*np.sin(np.arctan2(c.P[...,0],c.P[...,2])*13+1)-.12*sm(.80,.92,c.P[...,1]); I.add(holed(f,np.r_[archY(hs,ha,.95,5,9,4)],hw,lv,56,'cloth',paint=wl,ao=.55)); inner(I,[(.56,0),(.58,.3),(.55,.6),(.40,.82),(0,.86)],'#6b5688',deep=.42,floor='#cdb2d6',fy=.045,fr=.668)
    zl=lambda x,y:math.sqrt(max(float(R(y))**2-x*x,.01)); pt=np.array([(x,y,zl(x,y)+.006) for x,y in archpath(W+.036,hs,ha+.036,25,.0,6)]); I.add(bar(pt,rrect(.082,.090,.036,5),(0,0,1),.25,fr,'clay',paint=lambda c:.62+top(c,.05)+spk(c,.012,9))); drapes(I,W,hs,ha,.330,lambda y:zl(W,y)-.030,'#f0d9ae',fr,foot=.055)
    N_=8; off=pi/N_; Re=.735; pg=lambda a:(lambda q:np.cos(pi/N_)/np.cos(q-pi/N_)*.96+.04)((a-off)%(2*pi/N_)); Ht=1.620; A=np.linspace(-pi,pi,97); wd_=np.linspace(0,1,14); prf=lambda e:(.035+(Re-.035)*e,Ht-(Ht-H+.01)*(e**.86)-.050*np.sin(e*pi))
    def rf(a,e): r,y=prf(e); k=1-(1-pg(a))*e; return np.stack([r*k*np.sin(a),y*np.ones_like(a),r*k*np.cos(a)],-1)
    ca,cb=tone(lt),tone(dp); sd=lambda a:soft((np.floor(((a-off)/(2*pi/N_))%N_)%2)*2-1.,.01)
    def rp(c): a=np.arctan2(c.P[...,0],c.P[...,2]); k=((a-off)/(2*pi/N_)); q=np.abs(k-np.round(k))*(2*pi/N_)*np.hypot(c.P[...,0],c.P[...,2]); return cat(.62+spk(c,.018,24,1)+drape_(.014,(30,9),7)(c)-felt(.010)(c)-.10*np.exp(-(q/.006)**2),(np.floor(k)%2!=(np.floor(-off/(2*pi/N_)))%2).astype(float),ca,cb)
    P=np.stack([rf(A,e) for e in wd_],1); I.add(Part(P,lt,'cloth',(1,0),out=np.stack([np.sin(A)[:,None]*np.ones(14),np.ones((97,14)),np.cos(A)[:,None]*np.ones(14)],-1),paint=rp))
    V=[]; M_=16
    for a in A:
        sc=abs(math.sin((a-off)/(2*pi)*M_*pi+0*pi/2)); d=.045+.078*sc**.62; e=np.linspace(0,1,5); r=Re*pg(np.array([a]))[0]+.012; V.append(np.stack([(r-.010*e)*math.sin(a),H+.012-d*e,(r-.010*e)*math.cos(a)],-1))
    I.add(thick(np.stack(V)[::-1],.020,dp,'cloth',paint=lambda c:(lambda k:cat(.60+felt(.014)(c)-.62,(np.floor(k)%2!=(np.floor(-off/(2*pi/N_)))%2).astype(float),tone('#cba6d6'),tone('#9a83bf')))((np.arctan2(c.P[...,0],c.P[...,2])-off)/(2*pi/N_)))); I.add(lathe([(.060,Ht-.055),(.062,Ht-.030),(.040,Ht+.010),(.020,Ht+.022),(0,Ht+.022)],nr=18,col=pu,kind='cloth')); pole(I,0,Ht-.02,1.830,0,.020,.032); pennant(I,.016,1.755,.300,.150,'#f1d57f',0,2)
    # 두 탑
    X0,Z0=.775,.090; tp=[(.196,0),(.205,.010),(.205,.170),(.196,.184),(.178,.188)]; I.add(lathe(tp,nr=36,col='#a28ac2',kind='clay',paint=lambda c:.62+spk(c,.016,9)+top(c,.05)).at(T(-X0,0,Z0),T(X0,0,Z0))); tw=lambda c:.64+spk(c,.018,20,1)+spk(c,.012,4,2)-.12*sm(.80,.92,c.P[...,1]); I.add(lathe([(.176,.180),(.172,.40),(.168,.70),(.166,.940)],nr=36,col=lv,kind='clay',paint=tw,ao=.55).at(T(-X0,0,Z0),T(X0,0,Z0)))
    I.add(lathe([(.150,.918),(.215,.912),(.236,.920),(.240,.940),(.228,.965),(.150,1.110),(.070,1.260),(.024,1.330),(0,1.336)],nr=36,col=pu,kind='cloth',paint=lambda c:.62+spk(c,.022,18,1)+spk(c,.010,4,2)+top(c,.04)).at(T(-X0,0,Z0),T(X0,0,Z0)))
    ft=lambda a,y:np.stack([(.172-.012*np.clip((y-.2)/.7,0,1))*np.sin(a),y*np.ones_like(a),(.172-.012*np.clip((y-.2)/.7,0,1))*np.cos(a)],-1)
    for s in (-1,1):
        B=T(s*X0,0,Z0); I.add(rod([(0,1.31,0),(0,1.530,0)],.0155,'#b98552',n=4,nr=10,up=(1,0,0),paint=wood(1.,3)).at(B),ell((0,1.548,0),(.026,)*3,'#b98552','wood',9,14).at(B)); u=len(I.parts); pennant(I,.012,1.470,.215,.112,'#f1d57f',0,2,ph=s*.7); [p.at(B@p.M[0]) for p in I.parts[u:]]
        G=B@T(0,.620,.165); ar=archpath(.050,.075,.128,13,0.,3); I.add(rod([(x,y,.010) for x,y in ar],.0170,fr,'clay',nr=9,up=(0,0,1),paint=lambda c:.62+top(c,.06)).at(G),slab(np.r_[ar,ar[:1]][::-1],.012,(0,0,.004),'#554470','clay',.3,plane='xy',cen=(0,.06),rings=2,back=False,ao=0,paint=lambda c:.50+.10*sm(.10,0,c.P[...,1])).at(G),box((0,-.012,.014),(.150,.030,.040),.011,fr,'clay',paint=lambda c:.62+top(c,.06)).at(G))
        for a,y,w_ in ((.55*s,.330,.082),(-.45*s,.410,.074),(-.75*s,.245,.080),(.9*s,.520,.07),(1.5,.44,.08),(-1.5,.34,.08)): I.add(deco(ft,a,y,outl([(-w_/2,-.022),(-w_/2,.022),(w_/2,.022),(w_/2,-.022)],25,.010),.011,'#e3cde6',paint=lambda c:.62+spk(c,.012,8)).at(B))
    return I
if __name__=='__main__':
    import sys; A={k:v for k,v in globals().items() if callable(v)}; L=(sys.argv[1] if len(sys.argv)>1 else 'Mush,Melon').split(','); bake([A[n]() for n in L],'fine_test',2048,2048,den=320)
