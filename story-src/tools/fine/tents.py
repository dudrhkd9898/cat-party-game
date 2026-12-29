# 텐트 셋의 바깥(받은 그림 2)과 안(3), 상점(9). 크기는 게임 그대로
from gear3 import *
CLO='#f0e0c2'; MINT='#a6dec4'; CORAL='#e27f74'; LOG='#a0714a'; LOGL='#b98552'
_thick=thick
def thick(*a,**k): k.setdefault('ao',.55); return _thick(*a,**k)
def drape_(amp=.05,cells=(46,5),seed=0,down='b'):      # 천에 지는 부드러운 주름: down 방향으로 길게
    def f(c):
        r=np.random.default_rng(31+seed+c.id); n=r.standard_normal(c.a.shape); k=c.a.shape[1]/max(c.la,1e-6)/250; s=(cells[0]*k,cells[1]*k) if down=='b' else (cells[1]*k,cells[0]*k); g=gaussian_filter(n,s,mode='nearest'); g2=gaussian_filter(n,(s[0]*.6,s[1]*2.6) if down=='b' else (s[1]*2.6,s[0]*.6),mode='nearest'); return felt(.010)(c)+amp*(.6*g/g.std()+.55*g2/g2.std())*.6
    return f
log=lambda a,b,r=.024,col=LOG,**k:rod([a,b],r,col,'wood',n=k.pop('n',5),nr=k.pop('nr',10),paint=wood(1.,4),cap=.55,**k)
def peg(M,h=.11): return [rod([(0,-.02,0),(.012,h,0)],[.022,.024],LOG,nr=9,paint=wood(1.,2)).at(*M),rope([(.004+.0275*math.cos(q),h*.55,.0275*math.sin(q)) for q in np.linspace(0,2*pi,13)],.0068,None,closed=True,nr=6).at(*M)]
def patch(w,h,M,col,n=3):      # 덧댄 천과 꿰맨 실
    P=[slab(rr2(w,h,.022,4),.008,(0,0,0),col,'cloth',.9,.002,plane='xy',cen=(0,0),rings=2,paint=felt(.05)).at(M)]; S=[]
    for i in range(2):
        t=(i+.5)/2-.5; S+=[T(t*w,s*h/2,.005,rz=90) for s in (1,-1)]+[T(s*w/2,t*h,.005) for s in (1,-1)]
    return P+[rod([(-.018,0,0),(.018,0,0)],.0034,'#b99a72','cloth',nr=5).at(*[M@q for q in S])]
def Tarp():
    I=Item('Tarp'); X=.52; H=.76; zf=.40; zb=-.60; n=24; m=17; xs=np.linspace(-X-.02,X+.02,m); t=np.linspace(0,1,n)
    f=lambda x,q:(H+.022-.045*(1-(x/X)**2)*np.sin(np.clip(q*3,0,1)*pi/2)-(H+.01)*q+ -.110*np.sin(q*pi)*(1-.15*(x/X)**2),zf-(zf-zb)*q); P=np.stack([np.stack([xs*(1-.03*math.sin(q*pi)),*[v*np.ones(m) for v in f(xs,q)]],-1) for q in t]); P[-1,:,1]=np.maximum(P[-1,:,1],.012)+.012*np.abs(np.sin(xs*7)); cl=drape_(.045,(30,7),1,'a')
    I.add(thick(P[:,::-1],.016,CLO,'cloth',paint=cl)); q=np.linspace(0,1,8); fl=np.stack([np.stack([xs,H+.030-.045*(1-(xs/X)**2)-.150*a**1.1+(.012 if a>0 else 0)-.010*np.abs(np.sin(xs*6+1))*a,zf+.034*math.sin(min(1,a*4)*pi/2)*np.ones(m)+.010*np.sin(xs*9)*a],-1) for a in q]); I.add(thick(fl,.016,CLO,'cloth',paint=drape_(.03,(16,8),2,'a')))
    I.add(log((-X-.10,H,zf),(X+.10,H,zf),.026),log((0,-.02,zf+.055),(-.03,H+.085,zf-.030),.029).at(T(-X),T(X)))
    for s in (1,-1): I.add(rope([(s*X-.012*s+.036*math.cos(a),H+.012*math.sin(a),zf+.034*math.sin(a)) for a in np.linspace(0,2*pi,15)],.0085,None,closed=True,nr=6)); 
    I.add(*peg([T(-X-.05,0,zb-.03,rz=10),T(X+.05,0,zb-.03,rz=10)])); nrml=lambda x,qq:(lambda a,b:(a,math.degrees(math.atan2(-(b[1]-a[1]),(b[0]-a[0])))))(f(x,qq),f(x,qq+.02))
    for x,qq,w,h,rz in ((-.27,.27,.17,.13,-6),(.30,.62,.24,.17,5),(.22,.10,.13,.10,0)): (y,z),(y2,z2)=f(x,qq),f(x,qq+.04); a=math.degrees(math.atan2(y-y2,z-z2)); I.add(*patch(w,h,T(x,y+.011*math.cos(math.radians(a)),z-.011*math.sin(math.radians(a)),ry=180,rx=0)@T(rx=-(90-a))@T(rz=rz),'#d9c19a'))
    return I
def tied(w,h,gx,gy,col,n=14,m=13,paint=None,top=None,t=.010,bot=.45):      # 문의 묶은 커튼 한 폭: 위는 w 만큼 펼쳐지고 (gx, gy) 에서 묶임. 바깥쪽이 x=0
    P=[]
    for q in np.linspace(0,1,n):
        y=h*(1-q); k=(h-gy)/h; s=np.linspace(0,1,m); wd=(w*(1-(q/k))**1.0+.055*(q/k)**.8+.0) if q<k else .055+(w*bot-.055)*sm(0,1,(q-k)/(1-k)); x0=gx*(sm(0,1,q/k) if q<k else 1-sm(0,1,(q-k)/(1-k))*.8); yy=y if top is None else np.minimum(y,top(x0+s*wd)); P.append(np.stack([x0+s*wd,yy*np.ones(m),.020*np.sin(s*pi*4+1)*(.35+.65*min(1,abs(q-k)*3))],-1))
    return thick(np.stack(P),t,col,'cloth',paint=paint or (lambda c:felt(.012)(c)+.07*np.clip(c.P[...,2]/.02,-1,1)))
def Tent2():
    I=Item('Tent2'); W,H,L=.76,.98,.66; sl=math.atan2(H,W); n=22; m=15; cl=drape_(.035,(26,9),3,'a')
    def side(s):
        P=[]
        for q in np.linspace(0,1,m):
            z=np.linspace(-L,L,n); sag=.030*math.sin(q*pi); x=s*(W*1.04*q*(1)+.004)+s*.022*math.sin(q*pi)*-1; y=H*(1-q*.93)+.020*(1-q)-sag-.018*(1-(z/L)**2)*(1-q); P.append(np.stack([x*np.ones(n)+s*.018*np.abs(np.sin(z*5))*q**3,y+.012*np.cos(z*9.5)*q**4,z],-1))
        return thick(np.stack(P)[:,::-1 if s>0 else 1],.018,MINT,'cloth',paint=lambda c:cl(c)+.06*(c.a-.5)+.05*np.exp(-((np.minimum(c.b%.5,.5-c.b%.5)-.0)/.02)**2)*0)
    I.add(side(1),side(-1)); o=np.array([(-W*.93,0),(W*.93,0),(W*.90,.05),(.03,H*.97),(-.03,H*.97),(-W*.90,.05),(-W*.93,0)]); 
    bw=np.stack([np.stack([np.linspace(-1,1,13)*(W*.93*(1-y/(H*.985))+.012),y*np.ones(13),(-L+.05)*np.ones(13)],-1) for y in np.linspace(0,H*.97,12)]); I.add(thick(bw,.018,MINT,'cloth',back=.8,ao=.4,paint=lambda c:drape_(.03,(24,9),5,'a')(c)-.26*np.exp(-(c.P[...,0]/.004)**2))); I.add(*[slab(poly([(-.105,0),(-.095,.075),(-.05,.125),(.05,.125),(.095,.075),(.105,0)],26),.07,(0,.52,-L+.02),MINT,'cloth',.6,.01,plane='xy',cen=(0,.05),rings=2),ell((0,.522,-L-.004),(.085,.030,.035),'#cdbb93','clay',6,14)])
    Wq=W*.93; top_=H*.965; gy=.31; xt=-.405; P=[]      # 꼭대기부터 비탈을 따라 내려와 묶인 문 자락
    for y in np.r_[np.linspace(top_,gy,15),np.linspace(gy,.03,8)[1:]]:
        xo=-Wq*(1-y/H)-.004; q=(top_-y)/(top_-gy); xi=xt*min(1,q)**1.18 if y>=gy else xt+.075*sm(0,1,(gy-y)/gy); pin=math.exp(-((y-gy)/.07)**2); xo=xo*(1-pin)+(xt-.055)*pin if y>=gy-.02 else xo*(1-pin)+(xt-.055)*pin; s_=np.linspace(0,1,13); P.append(np.stack([xo+(xi-xo)*s_,y*np.ones(13),.018*np.sin(s_*pi*3.6+.8)*min(1,(xi-xo)/.10)],-1))
    I.add(thick(np.stack(P),.010,MINT,'cloth',paint=lambda c:felt(.012)(c)+.075*np.clip(c.P[...,2]/.02,-1,1)).at(T(0,0,L-.04),T(0,0,L-.04,s=(-1,1,1)))); I.add(rope([(xt-.028+.044*math.cos(a),gy+.010*math.sin(2*a),L-.04+.034*math.sin(a)) for a in np.linspace(0,2*pi,19)],.0095,None,closed=True,nr=6).at(T(),T(s=(-1,1,1))))
    I.add(box((0,.014,0),(W*1.80,.028,L*2-.10),  .010,'#dcb984','wood',den=.45,paint=wood(.8,10)))
    ex=.17; d=np.array([W+.045,0]); 
    for z in (L-.005,-L+.005): I.add(rod([(-W-.06,-.02,z),(ex*.62,H+ex,z)],.027,LOG,n=7,nr=10,paint=wood(1.,4)),rod([(W+.06,-.02,z+(.046 if z>0 else -.046)*0),(-ex*.62,H+ex,z+(.04 if z>0 else -.04))],.027,LOG,n=7,nr=10,paint=wood(1.,4)))
    I.add(log((0,H+.012,-L-.10),(0,H+.012,L+.10),.026)); 
    for z in (L+.012,-L-.012): I.add(*[rope([(.058*math.cos(a),H+.022+.050*math.sin(a),z+sg*.030*math.sin(a+.8)) for a in np.linspace(0,2*pi,19)],.0095,None,closed=True,nr=6) for sg in (1,-1)])
    Mp=[T(s*(W+.16),0,z,ry=0 if s>0 else 180,rz=0) for s in (1,-1) for z in (-L+.06,0,L-.06)]; I.add(*peg(Mp),rope([(W+.155,.060,0),(W+.07,.085,0),(W*.97,.11,0)],.0075,9).at(*[T(0,0,z) for z in (-L+.06,0,L-.06)],*[T(0,0,z,s=(-1,1,1)) for z in (-L+.06,0,L-.06)])); return I
def Bell():
    I=Item('Bell'); R=.98; Hw=.58; Ha=1.42; N_=10; off=pi/N_; ga=.36
    pg=lambda a:(lambda q:np.cos(pi/N_)/np.cos(q-pi/N_)*.985+.015)((a-off)%(2*pi/N_)); wr=lambda a:np.abs(np.arctan2(np.sin(a),np.cos(a)))
    def roof(a,w):      # w 0 꼭대기 → 1 처마 → 1.12 끝단 → 1.5 안쪽
        g=np.clip(1-wr(a)/ga,0,1); rib=np.abs((((a-off)/(2*pi/N_))%1)-.5)*2; e=np.minimum(w,1); r=(.10+(R*1.10+.055*g-.10)*e)*(1-(1-pg(a))*e); y=Ha-(Ha-Hw+.035)*(e**.90)-.045*np.sin(e*pi)+(.225*g)*e**2.2-.030*(1-rib**2)*e**4*(g<=0); t=np.clip((w-1)/.12,0,1)*pi; un=np.clip((w-1.12)/.38,0,1); r=r+.018*np.sin(t)*1.2-un*.30; y=y-.020*(1-np.cos(t))+un*.20+un*g*-.03; return np.stack([r*np.sin(a),y,r*np.cos(a)],-1)
    A=np.linspace(0,2*pi,101); Wd=np.r_[np.linspace(0,1,13),1.03,1.06,1.09,1.12,1.3,1.5]; P=roof(A[:,None]*np.ones(len(Wd)),np.ones(len(A))[:,None]*Wd); cw,cr=tone('#f3e5c8'),tone(CORAL); cl=drape_(.030,(30,9),7)
    def rp(c):
        a=c.i/100*2*pi; w=np.interp(c.j,np.arange(len(Wd)),Wd); q=np.abs(((((a-off)/(2*pi/N_))+.5)%1)-.5)*(2*pi/N_); rr=np.hypot(c.P[...,0],c.P[...,2]); m=np.maximum(soft(.024-q*rr,.004)*(wr(a)>.05),soft(w-.925,.012)); m=m*(w<1.2); return cat(cl(c)-.10*np.exp(-((q*rr-.027)/.006)**2)*(w<.92)-.10*np.exp(-((w-.915)/.012)**2)-.16*sm(1.05,1.2,w),m,cw,cr)
    r_=Part(P,cw,'cloth',(1,0),paint=rp,ao=.25,den=.62,out=np.stack([np.sin(A)[:,None]*.6*np.ones(len(Wd)),np.ones((len(A),len(Wd))),np.cos(A)[:,None]*.6*np.ones(len(Wd))],-1)*np.where(Wd<1.05,1,0)[None,:,None]); I.add(r_)
    da=.335; A2=np.linspace(da,2*pi-da,84); hs=np.linspace(0,1,9); Pw=np.stack([np.stack([(R*pg(a)*(1+.010*np.sin(hs*pi)))*np.sin(a),hs*(Hw+.03),(R*pg(a)*(1+.010*np.sin(hs*pi)))*np.cos(a)],-1) for a in A2]); bw=tone('#b28d66')
    def wp(c): h=c.P[...,1]; a=np.arctan2(c.P[...,0],c.P[...,2]); q=np.abs(((((a-off)/(2*pi/N_))+.5)%1)-.5)*(2*pi/N_); m=soft(.075-h,.004); ins=(np.hypot(c.P[...,0],c.P[...,2])<R*pg(a)*.998); t=drape_(.030,(30,8),9)(c)-.07*np.exp(-(q/.010)**2)-.12*np.exp(-((h-.080)/.004)**2); C_=cat(t,m,cw,bw); return C_*(1-.0*ins[...,None])
    I.add(thick(Pw,.024,cw,'cloth',paint=wp,out=None) if 0 else thick(Pw,.024,cw,'cloth',paint=wp,den=.7))
    I.add(lathe([(.0,Ha+.075),(.030,Ha+.070),(.075,Ha+.030),(.120,Ha-.035),(.150,Ha-.075),(.152,Ha-.090),(.140,Ha-.096),(.10,Ha-.080)][::-1],nr=26,col=CORAL,kind='cloth',round_=18,paint=felt(.014)),rod([(0,.0,0),(0,Ha+.30,0)],.0185,LOGL,n=6,nr=10,up=(1,0,0),paint=wood(1.,3)),ell((0,Ha+.315,0),(.032,.032,.032),LOGL,'wood',8,14))
    fx=np.linspace(0,1,13); F=np.stack([np.stack([.018+.215*x*np.ones(7),Ha+.215+.030*math.sin(x*4.5)*x+np.linspace(-1,1,7)*(.058*(1-.0*x)-(.0 if x<.0 else 0))*(1-.35*x),.026*math.sin(x*6)*x*np.ones(7)],-1) for x in fx]); I.add(thick(F,.012,CORAL,'cloth',paint=felt(.014)))
    I.add(lathe([(R*.97,.008),(R*.96,.012),(R*.5,.0121),(0,.0122)],nr=40,col='#cf9f68',kind='wood',den=.4,paint=lambda c:.60+.04*np.sin(c.P[...,0]*70)-.22*np.exp(-(((c.P[...,0]/.13)%1-.5)/.03)**2)))
    zf=R*pg(0.)*math.cos(da)+.030; xd=R*math.sin(da); top=lambda x:.60+0*x; cu=tied(xd*1.02,.76,.060,.30,'#f3e6cb',top=lambda x:np.clip(.56+(x/xd)*.20,0,.77)); I.add(cu.at(T(-xd-.01,.012,zf-.055),T(xd+.01,.012,zf-.055,s=(-1,1,1)))); I.add(rod([(-xd-.01+.090+.046*math.cos(a),.312+.005*math.sin(2*a),zf-.055+.040*math.sin(a)) for a in np.linspace(0,2*pi,19)],.0125,CORAL,'cloth',nr=7,cap=0).at(T(),T(s=(-1,1,1))))
    for a in (.94,2*pi-.94,pi):
        k=(round((a-0)/(2*pi/N_)))*(2*pi/N_) if a!=pi else pi; rr=R*math.cos(pi/N_)*.985+.015; M=T(rr*math.sin(k),.355,rr*math.cos(k),ry=math.degrees(k)); I.add(rod([(.108*math.cos(q),.118*math.sin(q),.026) for q in np.linspace(0,2*pi,31)],.0205,LOGL,'wood',nr=9,cap=0,up=(0,0,1)).at(M),slab(np.stack([np.cos(np.linspace(0,2*pi,29))*.104,np.sin(np.linspace(0,2*pi,29))*.114],-1),.018,(0,0,.030),'#ffd58c','lamp',.4,plane='xy',cen=(0,0),rings=3,back=False,paint=glow('#ffedc0','#e9a55c',1.5,(0,0,0),(.11,.12,.1))).at(M))
    I.add(box((0,.088,zf+.115),(.60,.032,.235),.011,LOGL,paint=lambda c:wood(1.,6)(c)-.30*np.exp(-(((c.P[...,2]-zf-.115)/.0783+.5)%1-.5)**2/.0009)*(c.N[...,1]>.5)),beam((0,.0,-.095),(0,.0,.095),.055,.150,.012,LOG).at(T(-.21,0,zf+.115),T(.21,0,zf+.115)))
    I.add(*peg([T((R+.040)*math.sin(a),0,(R+.040)*math.cos(a),ry=math.degrees(a)-90,rz=-8) for a in [off+2*pi/N_*k for k in range(N_)] if abs(math.atan2(math.sin(a),math.cos(a)))>.2],.12)); return I
# ── 안 ──
def room(I,w,d,n):      # 나무 틀 + 네모칸
    W,D=w*.42,d*.42; t=[slab(rr2(.410,.410,.030,2),.045,(0,-.0225,0),'#eadcbc','clay',.28,.0,cen=(0,0),rings=1,back=False,paint=lambda c,s=s:felt(.016)(c)-.02+s) for s in (0,.035,-.03)]; M=[[],[],[]]; r=np.random.default_rng(n+2)
    for i in range(w):
        for j in range(d): M[r.integers(3)].append(T((i+.5)*.42-W/2,0,(j+.5)*.42-D/2,ry=90*r.integers(4)))
    I.add(*[p.at(*m) for p,m in zip(t,M) if m]); I.add(box((0,-.030,0),(W+.02,.03,D+.02),.004,'#a98f68','clay',den=.2)); b=wood(1.,6)
    I.add(beam((-W/2-.085,-.022,0),(W/2+.085,-.022,0),.085,.085,.014,LOGL,paint=b).at(T(0,0,D/2+.043),T(0,0,-D/2-.043)),beam((0,-.022,-D/2),(0,-.022,D/2),.085,.085,.014,LOGL,paint=b).at(T(-W/2-.043),T(W/2+.043))); return W,D
def bulbs(I,pts,cols=('#ffe39a',)):      # 알전구 줄
    I.add(rod(pts,.0048,'#7a5638','cloth',nr=5,n=40)); p=spline(pts,int(np.linalg.norm(np.diff(np.array(pts),axis=0),axis=1).sum()/.21)+1); cap=lathe([(0,-.004),(.0105,-.004),(.0115,-.020),(.008,-.024)][::-1],nr=9,col='#6f4c34'); lp=lathe([(0,-.066),(.010,-.063),(.018,-.053),(.0205,-.041),(.017,-.029),(.010,-.021)],nr=12,col=cols[0],kind='lamp',round_=9,paint=lambda c:ramp(np.clip(.4+.6*c.N[...,2]+.2,0,1),[(0,(250,204,112)),(.5,(255,232,150)),(1,(255,250,214))])); M=[T(*q) for q in p[1:-1]]; I.add(cap.at(*M),lp.at(*M))
def Room1():
    I=Item('Room1'); W,D=room(I,3,3,1); X=W/2+.045; b=D/2+.050; H=.86; m=19; xs=np.linspace(-X,X,m); q=np.linspace(0,1,16); y=lambda x:H-.055*(1-(x/X)**2)
    P=np.stack([np.stack([xs*(1-.02*math.sin(a*pi)),y(xs)*(1-a)+.005*a,-b-.020-.045*math.sin(a*pi)*(1-(xs/X)**2)+.010*np.sin(xs*8)*a],-1) for a in q]); I.add(thick(P,.016,CLO,'cloth',back=.06,paint=drape_(.05,(34,8),11,'a'))); q=np.linspace(0,1,7); fl=np.stack([np.stack([xs,y(xs)+.030-.120*a**1.15,-b+.038*math.sin(min(1,a*3)*pi/2)*np.ones(m)-.02*(a==0)],-1) for a in q]); I.add(thick(fl,.016,CLO,'cloth',paint=drape_(.03,(14,8),12,'a')))
    I.add(log((-X-.10,H+.002,-b-.01),(X+.10,H+.002,-b-.01),.026),log((0,-.05,-b+.030),(0,H+.085,-b+.018),.028,up=(1,0,0)).at(T(-X),T(X)),rod([(0,H*.94,-b+.03),(0,.03,D/2-.02)],.022,LOG,n=6,nr=9,paint=wood(1.,3)).at(T(-X),T(X)))
    tri=np.array([(-b+.02,0),(D/2-.05,0),(-b+.02,H*.88)]); g=[]; 
    for a in np.linspace(0,1,15): z=-b+.02+a*(D/2-.05+b-.02); h=np.linspace(.0,1,9)*max(.012,(H*.88)*(1-a)-.02*math.sin(a*pi)); g.append(np.stack([np.zeros(9)-.018*np.sin(h/H*pi)*(1-a),h,z*np.ones(9)],-1))
    I.add(thick(np.stack(g),.014,CLO,'cloth',back=.15,paint=drape_(.04,(26,8),13)).at(T(-X-.004),T(X+.004,s=(-1,1,1)))); I.add(*patch(.21,.16,T(-.32,.43,-b-.018,rz=6),'#d8bd92'),*patch(.16,.19,T(.33,.30,-b-.022,rz=-5),'#d6b98e')); bulbs(I,[(-X+.02,.70,-b+.055),(-X*.5,.60,-b+.055),(0,.565,-b+.055),(X*.5,.60,-b+.055),(X-.02,.70,-b+.055)]); return I
def Room2():
    I=Item('Room2'); W,D=room(I,5,4,2); X=W/2+.045; b=D/2+.050; H=1.52; h0=.34; col='#97d3b8'
    I.add(slab(np.concatenate([np.linspace(p,q,9,endpoint=False) for p,q in zip([(-X,0),(X,0),(X,h0),(.03,H),(-.03,H),(-X,h0)],[(X,0),(X,h0),(.03,H),(-.03,H),(-X,h0),(-X,0)])]+[np.array([(-X,0)])]),.022,(0,0,-b-.030),col,'cloth',.4,plane='xy',cen=(0,.45),rings=5,back=False,paint=lambda c:drape_(.045,(34,10),21)(c)-.10*np.exp(-(((c.P[...,0]/.55+.5)%1-.5)/.012)**2)))
    n=15; m=9      # 지붕 자락
    for s in (1,-1):
        P=np.stack([np.stack([s*(X+.10)*a*np.ones(m)+s*.0,H+.045-(H-h0+.10)*a-.035*math.sin(a*pi)*np.ones(m),np.linspace(-b-.05,-b+.20,m)],-1) for a in np.linspace(0,1,n)]); I.add(thick(P[:,::-1 if s>0 else 1],.018,'#a6dec4','cloth',paint=drape_(.03,(22,8),22,'a')))
    I.add(log((-X-.14,h0-.115,-b+.215),(.12,H+.19,-b+.215),.026,n=8),log((X+.14,h0-.115,-b+.262),(-.12,H+.19,-b+.262),.026,n=8),log((0,H+.03,-b-.10),(0,H+.03,-b+.31),.025),log((0,-.05,-b+.010),(0,H-.02,-b+.010),.024,up=(1,0,0),n=6)); I.add(rope([(.055*math.cos(a),H+.045+.05*math.sin(a),-b+.24+.040*math.sin(a+.7)) for a in np.linspace(0,2*pi,19)],.0095,None,closed=True,nr=6))
    g=np.stack([np.stack([-.012*np.sin(np.linspace(0,1,7)*pi),np.linspace(0,h0*.92,7),z*np.ones(7)],-1) for z in np.linspace(-b,D/2-.01,14)]); I.add(thick(g,.016,col,'cloth',back=.15,paint=drape_(.04,(18,9),23)).at(T(-X-.006),T(X+.006,s=(-1,1,1)))); I.add(log((0,h0*.94,-b-.02),(0,h0*.94,D/2+.07),.021).at(T(-X),T(X)),log((0,-.05,0),(0,h0+.075,0),.024,up=(1,0,0)).at(*[T(s*X,0,z) for s in (1,-1) for z in (D/2+.012,-b+.03)]),log((-X,.030,-b+.012),(X,.030,-b+.012),.020))
    bulbs(I,[(-.60,.66,-b+.065),(-.34,.70,-b+.065),(0,.86,-b+.065),(.34,.70,-b+.065),(.60,.66,-b+.065)] if 0 else [(-.62,.72,-b+.05),(-.31,.60,-b+.055),(0,.70,-b+.05),(.31,.60,-b+.055),(.62,.72,-b+.05)]); return I
def Room3():
    I=Item('Room3'); W,D=room(I,7,5,3); X=W/2+.045; b=D/2+.050; Hw=.84; Ha=1.66; cw,cr=tone('#f1e1c2'),tone('#e08a7c')
    def bk(c): h=c.P[...,1]; m=np.maximum(soft(.085-h,.005),soft(h-(Hw-.050),.005)); return cat(drape_(.045,(34,10),31)(c)-.09*np.exp(-(((c.P[...,0]/(2*X/5)+.5)%1-.5)/.010)**2)-.10*np.exp(-((h-.092)/.005)**2),m,cw,cr)
    xs=np.linspace(-X,X,29); ys=np.linspace(0,Hw,11); I.add(thick(np.stack([np.stack([x*np.ones(11),ys,-b-.022-.014*np.sin(ys/Hw*pi)+.006*math.sin(x*9)*np.ones(11)],-1) for x in xs]),.020,cw,'cloth',paint=bk,back=.05))
    n=50; m=11; sw=2*X*1.05      # 뒤쪽 지붕: 처마에서 꼭대기로 모이는 줄무늬
    P=np.stack([np.stack([x*(1-a)+.055*(x/X)*a,Hw-.02+(Ha-Hw+.02)*a**.93-.050*math.sin(a*pi),-b+.040*(1-a)-.0+.04*a],-1)*np.ones(3) if 0 else np.stack([u*X*1.04*(1-A_)+.06*u*A_,Hw-.030+.018*np.cos(u*pi*5.5)*(1-A_)**3+(Ha-Hw+.03)*A_**.94-.055*np.sin(A_*pi),-b+.055-.030*np.sin(A_*pi)],-1) for A_ in [np.linspace(0,1,m)] for u in np.linspace(-1,1,n)])
    def rf(c): k=c.a*11; q=np.abs(k-np.round(k)); md=soft((np.floor(np.clip(k,0,10.99))%2)*-2+1.,.01); return cat(drape_(.026,(26,8),32)(c)-.08*np.exp(-(q/.03)**2),md,cw,cr)
    I.add(thick(P,.018,cw,'cloth',paint=rf,back=.05)); I.add(lathe([(.12,Ha-.09),(.115,Ha-.06),(.07,Ha+.01),(.03,Ha+.06),(0,Ha+.065)],(0,0,-b+.055),22,'#e08a7c','cloth',round_=12),log((0,-.05,-b+.030),(0,Ha-.04,-b+.030),.026,up=(1,0,0),n=7),log((-X,.0,-b+.02),(-X,Hw-.02,-b+.02),.022,up=(1,0,0)).at(T(),T(2*X)))
    def sd(c): h=c.P[...,1]; top=np.interp(c.P[...,2],[-b,D/2],[.64,.30]); m=np.maximum(soft(.080-h,.005),soft(h-(top-.045),.005)); return cat(drape_(.04,(24,9),33)(c)-.10*np.exp(-((h-.087)/.005)**2),m,cw,cr)
    g=np.stack([np.stack([-.012*np.sin(np.linspace(0,1,9)*pi),np.linspace(0,1,9)*np.interp(z,[-b,D/2],[.64,.30]),z*np.ones(9)],-1) for z in np.linspace(-b,D/2-.01,16)]); I.add(thick(g,.018,cw,'cloth',paint=sd,back=.15).at(T(-X-.006),T(X+.006,s=(-1,1,1)))); I.add(log((0,-.05,0),(0,.36,0),.024,up=(1,0,0)).at(T(-X,0,D/2+.012),T(X,0,D/2+.012)))
    for s in (1,-1): M=T(s*W*.286,.47,-b+.006); I.add(rod([(.172*math.cos(q),.172*math.sin(q),.014) for q in np.linspace(0,2*pi,37)],.025,LOGL,'wood',nr=10,cap=0,up=(0,0,1)).at(M),slab(circ(.168,36),.014,(0,0,.006),'#ffe0a4','lamp',.4,plane='xy',cen=(0,0),rings=4,back=False,paint=glow('#fff6d8','#ffcf8a',1.4,(0,0,0),(.175,.175,.1))).at(M))
    bulbs(I,[(-X+.05,.80,-b+.085),(-X*.62,.69,-b+.08),(-X*.30,.76,-b+.08),(0,.70,-b+.085),(X*.30,.76,-b+.08),(X*.62,.69,-b+.08),(X-.05,.80,-b+.085)]); return I
def Mat(): I=Item('DoorMat'); o=rr2(.56,.24,.05); A,B=tone('#c9705c'),tone('#f0d9b4'); return flat(I,o,.018,.009,A,lambda c:cat(felt(.05)(c)+rim(c,-.0015),soft(.010-np.abs(np.maximum(np.abs(c.P[...,0])/.28,np.abs(c.P[...,2])/.12)-.78)*.14,.002),A,B))
# ── 상점 ──
def shop():
    I=Item('Shop'); w=wood(1.,6); O,O2='#cb9862','#d8a86f'; S=.0052
    I.add(box((0,.032,.035),(1.31,.064,.80),.014,O,paint=w),beam((0,.05,0),(0,1.06,0),.075,.075,.012,O,up=(0,0,1),paint=w).at(*[T(sx*.525,0,z) for sx in (-1,1) for z in (.29,-.30)]),beam((0,.05,0),(0,.40,0),.080,.080,.013,O,up=(0,0,1),paint=w).at(T(-.585,0,.365),T(.585,0,.365)))
    pk=lambda n,v,wd:(lambda c:wood(1.,5)(c))
    P=[beam((0,.055,0),(0,.395,0),.088,.024,.006,O2,up=(0,0,1),paint=wood(1.,4),den=.9) for _ in range(3)]; xs=np.linspace(-.495,.495,12); I.add(*[P[k].at(*[T(x,0,.350) for x in xs[k::3]]) for k in range(3)]); zz=np.linspace(-.255,.28,7); I.add(P[0].__class__(P[0].P,O2,'wood',(0,1),paint=wood(1.,4),den=.8).at(*[T(s*.560,0,z,ry=90) for s in (-1,1) for z in zz]))
    I.add(box((0,.418,.040),(1.36,.058,.86),.018,O,paint=wood(1.,9))); Q=[beam((-.50,0,0),(.50,0,0),.024,.108,.008,O2,paint=wood(1.,6)) for _ in range(3)]; ys=[.50+.110*k for k in range(5)]; I.add(*[Q[k].at(*[T(0,y,-.315) for y in ys[k::3]]) for k in range(3)]); lo=[.105+.110*k for k in range(3)]; I.add(Part(Q[0].P,O2,'wood',(0,1),paint=wood(1.,6)).at(*[T(0,y,-.330) for y in lo]))
    # 선반과 물건
    I.add(box((0,.705,-.215),(1.0,.024,.17),.006,O,paint=w),box((0,.485,-.215),(1.0,.022,.17),.006,O,paint=w,den=.6),beam((0,.45,-.20),(0,1.00,-.20),.035,.17,.007,O,up=(0,0,1),paint=w)); sy=[.497,.717]
    hat=[lathe([(.115,.012),(.118,.006),(.10,.002),(.065,.010),(.062,.016),(.060,.050),(.050,.072),(.028,.082),(0,.083)],nr=24,col='#d9b070',kind='cloth',paint=lambda c:.62+.10*np.sin(np.arctan2(c.P[...,0],c.P[...,2])*30)*.6+.06*np.sin(c.P[...,1]*500)),lathe([(.0655,.014),(.066,.020),(.0645,.032),(.062,.033)],nr=22,col='#a35b44',kind='cloth')]; I.add(*[p.at(T(-.36,sy[1],-.205)) for p in hat])
    def beanie(c1,x,y): return [lathe([(.052,.0),(.058,.004),(.059,.020),(.054,.026),(.052,.040),(.042,.062),(.024,.076),(0,.081)],nr=22,col=c1,kind='cloth',bump=lambda a,s:1+.022*np.abs(np.cos(a*11)),paint=lambda c:.62+.12*(np.abs(np.cos(np.arctan2(c.P[...,0],c.P[...,2])*11))-.6)-.18*np.exp(-((c.P[...,1]-.023)/.002)**2)).at(T(x,y,-.20)),ell((x,y+.088,-.20),(.0185,.0175,.0185),c1,'cloth',7,12,paint=felt(.09))]
    I.add(*beanie('#dd8a70',-.17,sy[1]),*beanie('#7fb9a6',-.12,sy[0])); jar=lambda col,x,r,h:[lathe([(0,0),(r-.004,0),(r,.005),(r,h*.72),(r-.003,h*.76)],(x,sy[0],-.20),18,col),lathe([(r-.004,h*.74),(r+.004,h*.75),(r+.004,h*.88),(r-.004,h*.93),(.010,h*.95),(.012,h*1.05),(.008,h*1.12),(0,h*1.13)],(x,sy[0],-.20),18,col)]; I.add(*jar('#7fb4bb',-.40,.044,.105),*jar('#e0958a',-.275,.038,.088))
    def lan(col,M,s=1.,lite='#ffe6a4'): return [p.at(*[m@T(s=s) for m in M]) for p in (lathe([(0,0),(.050,0),(.054,.006),(.050,.018),(.034,.030),(.032,.038)],nr=18,col=col,kind='metal'),lathe([(.030,.036),(.041,.052),(.043,.072),(.036,.096),(.030,.104)],nr=18,col=lite,kind='lamp',paint=glow('#fff3c8','#f3bf6a',1.5,(0,.070,.03),(.045,.045,.05))),lathe([(.028,.100),(.040,.102),(.043,.110),(.034,.124),(.016,.134),(.010,.140),(0,.142)],nr=18,col=col,kind='metal'),rod([(.044,.012,0),(.056,.030,0),(.056,.090,0),(.042,.112,0)],.0052,col,'metal',10,6,(0,0,1)),rod([(-.044,.012,0),(-.056,.030,0),(-.056,.090,0),(-.042,.112,0)],.0052,col,'metal',10,6,(0,0,1)),rod([(-.026,.126,0),(-.024,.160,0),(0,.176,0),(.024,.160,0),(.026,.126,0)],.0040,col,'metal',12,6,(0,0,1)))]
    I.add(*lan('#6fa08c',[T(.15,sy[1],-.20)],.86),*lan('#d9796c',[T(.35,sy[1],-.20)],.86))
    tw=lambda col,x,y,wd:slab(rr2(wd,.125,.028,4),.030,(x,y,-.20),col,'cloth',1.,.003,cen=(0,0),rings=2,paint=lambda c:felt(.03)(c)-.30*np.exp(-(c.P[...,1]/.0022)**2)*(c.N[...,1]<.5)); I.add(*[tw(c,.14,sy[0]+.016+.030*k,.175) for k,c in enumerate(('#f0e4cc','#f0e4cc','#8fcab4','#8fcab4'))],*[tw(c,.355,sy[0]+.016+.030*k,.170) for k,c in enumerate(('#e58f86','#b59ad6','#b59ad6'))])
    # 지붕 뼈대와 줄무늬 차양
    Hr=1.295; I.add(box((0,Hr+.022,0),(1.36,.085,.085),.016,O,paint=w),beam((0,1.045,-.42),(0,1.045,.44),.052,.060,.010,O,up=(0,1,.001),paint=w).at(T(-.525),T(.525)),beam((0,1.05,0),(0,Hr,0),.050,.050,.009,O,up=(0,0,1),paint=w).at(T(-.525),T(.525))); I.add(beam((0,Hr-.045,.02),(0,1.030,.48),.045,.050,.009,O,up=(0,1,.001),paint=w).at(T(-.525),T(.525)),beam((0,Hr-.045,-.02),(0,1.055,-.42),.045,.050,.009,O,up=(0,1,.001),paint=w).at(T(-.525),T(.525))); I.add(box((0,1.035,.29),(1.12,.055,.055),.010,O,paint=w),box((0,1.035,-.30),(1.12,.055,.055),.010,O,paint=w))
    cw,cr=tone('#f6ead2'),tone(CORAL); Xw=.675
    def awn(zf,ye):
        n=73; us=np.linspace(-1,1,n); L_=[]; 
        for u in us:
            sc=abs(math.sin((u+1)/2*9*pi)); a=np.linspace(0,1,11); z=.012+(zf-.012)*np.minimum(a/.80,1); y=(Hr+.020)-(Hr+.020-ye)*np.minimum(a/.80,1)-.018*np.sin(np.minimum(a/.80,1)*pi); dn=np.clip((a-.80)/.20,0,1); y=y-dn*(.070+.045*sc**.6); z=z+.026*np.sin(dn*pi*.55); L_.append(np.stack([u*Xw*np.ones(11),y,z],-1))
        def pt(c): k=c.a*9; q=np.abs(k-np.round(k)); m=soft((np.floor(np.clip(k,0,8.99))%2)*-2+1.,.01); return cat(drape_(.018,(20,9),41)(c)-.10*np.exp(-(q/.03)**2),m,cw,cr)
        return thick(np.stack(L_),.022,cw,'cloth',paint=pt)
    I.add(awn(.545,1.045)); b_=awn(.475,1.075); b_.P=b_.P*np.array([1,1,-1]); b_.out=b_.out*np.array([1,1,-1]); I.add(b_)
    I.add(box((0,1.425,.170),(.86,.275,.048),.030,O2,paint=wood(1.2,10)),beam((0,1.22,.150),(0,1.33,.150),.040,.026,.007,O,up=(0,0,1)).at(T(-.24),T(.24))); I.add(box((0,.245,.415),(.50,.170,.030),.016,'#ecd6ae',paint=wood(.7,6)),rod([(.012*math.cos(a),.340+.026*math.sin(a),.415+.010*math.cos(a)) for a in np.linspace(0,2*pi,15)],.0060,LOG,'cloth',nr=6,cap=0).at(T(-.165),T(.165)))
    I.add(*lan('#8a6a48',[T(-.628,.745,.44),T(.628,.745,.44)],1.22),rod([(0,.955,.44),(0,1.02,.44)],.005,LOG,'metal',nr=6,up=(1,0,0)).at(T(-.628),T(.628))); return I
def shut():
    I=Item('ShopShut'); xs=np.linspace(-.485,.485,49); ys=np.linspace(0,1,11); P=np.stack([np.stack([x*np.ones(11),.985-ys*(.520+.012*math.sin(x*21)),.335+.0+(.016*math.sin(x*38+.6*math.sin(x*9)))*(.35+.65*ys)],-1) for x in xs]); I.add(thick(P[::-1],.010,'#f1e5cc','cloth',paint=lambda c:felt(.012)(c)+.075*np.clip((c.P[...,2]-.335)/.016,-1,1)))
    cw,cr=tone('#f6ead2'),tone(CORAL); def_=lambda c:(lambda k:cat(felt(.012)(c)-.10*np.exp(-(np.abs(k-np.round(k))/.04)**2),soft((np.floor(np.clip(k,0,6.99))%2)*-2+1.,.01),cw,cr))((c.P[...,0]/1.06+.5)*7); I.add(rod([(-.53,1.0,.415),(.53,1.0,.415)],.046,cw,'cloth',n=15,nr=16,cap=.3,paint=def_),rod([(.052*math.cos(a),0,.052*math.sin(a)) for a in np.linspace(0,2*pi,21)],.013,'#f4ead6','cloth',nr=7,cap=0).at(T(-.36,1.0,.415,rz=90),T(.36,1.0,.415,rz=90))); return I
CAMP=[Tarp,Tent2,Bell,Room1,Room2,Room3,Mat,shop,shut]
