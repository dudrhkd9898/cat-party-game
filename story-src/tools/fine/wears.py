# 고양이 옷 (받은 그림 10 모자 열둘, 11 옷 일곱, 2026-12-29). 미터, 앞 = z. 모자는 밑이 y=0, 얼굴·목·등은 똑바로 선 고양이(키 .5) 자리 그대로. python3 wears.py [이름,이름] → co/data/fine_wear.json
from kit import *; from yard import leaf, ropep; from body import body; from mathutils.bvhtree import BVHTree; from shapely import geometry as sg
HEADS=('orange','fold_white','sand'); HN=dict(orange='',fold_white='_f',sand='_s'); _T={}
def tree(k='orange'):
    if k not in _T: V,F,B,h=body(k); _T[k]=(BVHTree.FromPolygons(V.tolist(),F.tolist()),V,B,h)
    return _T[k]
def hit(k,o,d,far=1.): q=tree(k)[0].ray_cast(list(map(float,o)),list(map(float,d)),far); return None if q[0] is None else np.array(q[0])
def rev(prof,nr=48,col='#ccc',kind='cloth',f=None,sp=0,g=None,**k):      # 돌려 만든 겉면. f(a,r,y) → (r,y) 로 고침, g(P,a,i) 마지막에 옮김
    p=np.array(prof,float); p=spline(p,sp) if sp else p; a=np.linspace(0,2*pi,nr+1); r=p[:,0:1]*np.ones(nr+1); y=p[:,1:2]*np.ones(nr+1); d=np.gradient(p,axis=0)
    if f: r,y=f(a[None]*np.ones((len(p),1)),r,y)
    P=np.stack([r*np.sin(a),y,r*np.cos(a)],-1); out=np.stack([d[:,1:2]*np.sin(a),-d[:,0:1]*np.ones(nr+1),d[:,1:2]*np.cos(a)],-1)
    if g: P=g(P,a)
    return Part(P,col,kind,(0,1),out=out,**k)
ang=lambda c:np.arctan2(c.P[...,0],c.P[...,2]); rad=lambda c:np.hypot(c.P[...,0],c.P[...,2]); G=lambda x,w:np.exp(-(x/w)**2)
def layers(base,*L):      # 바탕 위에 또렷한 색 띠 [(가림, 색), …]
    def f(c,t):
        t=t-.60*(1-c.ao)**1.12; v=ramp(t,tone(base)); 
        for m,col in L: k=np.clip(m(c),0,1)[...,None]; v=v*(1-k)+ramp(t,tone(col))*k
        return v
    return f
def fuzz(s=0,a=.05,w=5): return lambda c:.63+a*(lambda n:n/n.std())(gaussian_filter(np.random.default_rng(s+c.id).standard_normal(c.a.shape),w,mode='wrap'))+.012*np.random.default_rng(c.id).standard_normal(c.a.shape)
def knit(sw=.0085,sh=.0062,swap=False):      # 뜨개: V 자 코
    def f(c): x,y=(c.b*c.lb,c.a*c.la) if not swap else (c.a*c.la,c.b*c.lb); n=max(4,round((c.lb if not swap else c.la)/sw)); u=np.abs(((x/(c.lb if not swap else c.la)*n)%1)-.5)*2; return .63+.085*np.cos(2*pi*(y/sh+.55*u))-.13*G(u-1,.22)-.07*G(u,.14)+.012*np.random.default_rng(c.id).standard_normal(c.a.shape)
    return f
def lump(c,r,col,seed,amp=.09,kind='cloth',nu=16,nr=26,paint=None,**k):      # 북슬북슬한 방울
    q=np.random.default_rng(seed); A=nrm(q.standard_normal((26,3))); f=lambda D:1+amp*(np.max([np.exp(((D@a)-1)/.045) for a in A],0)-.45); return ell(c,(r,r,r),col,kind,nu,nr,f=f,paint=paint or fuzz(seed,.03,3),**k)
def ring(p,L,col,kind='metal',up=(0,1,0),**k): p=np.asarray(p,float); P=loft(p,L,up,0,closed=True); return Part(P,col,kind,(1,1),out=P-p[:,None],**k)      # 닫힌 고리
def leaf2(L,W,th,arc,lift,col,tip,nu=15,nw=14,den=1.):      # 작은 잎: 통통하고 끝이 뾰족, 가운데 골
    t=np.linspace(0,1,nu); an=np.radians(lift)-np.radians(arc)*t; d=np.stack([0*t,np.sin(an),np.cos(an)],-1); C_=np.concatenate([[np.zeros(3)],np.cumsum((d[1:]+d[:-1])/2*(L/(nu-1)),0)]); w=W*np.sin(pi*t**.80)**.80; w[0]=W*.10; w[-1]=W*.03; N=np.stack([0*t,np.cos(an),-np.sin(an)],-1); b=np.linspace(0,2*pi,nw+1); x=np.cos(b); q=np.sin(b); h=np.where(q>0,1.,-.6)*np.abs(q)**.85
    P=C_[:,None]+np.array([1,0,0])*(w[:,None]*x[None])[...,None]+N[:,None]*((th*(w/W)[:,None]**.7)*h[None]+.30*w[:,None]*np.abs(x[None])**1.6-.30*th*np.exp(-(x[None]/.16)**2)*(q[None]>0))[...,None]; R1,R2=tone(col),tone(tip)
    def pt(c): u=np.interp(c.j,np.arange(nw+1),x); top=np.interp(c.j,np.arange(nw+1),q)>0; g=.67+(plain(c)-.64)-.17*G(u,.05)*top*sm(.98,.80,c.a)-.05*np.abs(np.sin(np.abs(u)*4-c.a*13))**12*top*(np.abs(u)>.12)-.55*(1-c.ao)**1.2; return cat(g,np.clip(.75*sm(.45,1,np.abs(u))+.5*(~top),0,1),R1,R2)
    return Part(P,col,'clay',(0,1),paint=pt,den=den)
# ───────── 모자 ─────────
def sprout():
    I=Item('sprout'); L,W=.092,.030; t=np.linspace(0,2*pi,49); s=np.sin(t/2)**2; x=-L/2+L*s; z=W/2*np.sin(t)*(.42+.72*(1-s)); y=.0075+.010*(1-(2*s-1)**2); I.add(ring(np.stack([x,y,z],-1),rrect(.0052,.0078,.0022),'#e2cb96'))
    q=np.linspace(0,1,9); I.add(Part(loft(np.stack([-.040+.066*q,.0072+.0085*(1-(2*q-1)**2),0*q],-1),rrect(.0085,.0042,.002),(0,0,1),.5),'#cfb47c','metal',(0,1)),box((.045,.004,0),(.013,.010,.016),.0035,'#cfb47c','metal'))
    I.add(rod([(.002,.012,0),(.004,.034,.001),(.001,.056,0)],[.0062,.0048,.0052],'#8cbb58','clay',n=9,up=(0,0,1))); f=leaf2(.058,.0190,.0062,44,48,'#a8d56c','#83bb52'); I.add(f.at(T(.001,.053,0,0,66,0,1.0),T(.000,.053,0,0,-78,0,.92)@T(0,0,0,8))); return I
def ribbon():
    I=Item('ribbon'); col='#e8736e'; n,m=25,11; s=np.linspace(0,1,n); v=np.linspace(-1,1,m); F=lambda c:felt(.016)(c)
    u=.5-.5*np.cos(s*pi*1.); th=s*2*pi      # 고리: 매듭에서 나가 앞으로 돌아 뒤로 들어옴
    X=.010+.066*np.sin(s*pi)**.82; Z=.0190*np.sin(th)*np.sin(s*pi)**.35; H=.0125+.0265*np.sin(s*pi)**.95
    P=np.stack([np.stack([X-.0135*np.abs(v0)**3.2*np.sin(s*pi)**3, .004*np.sin(s*pi)+H*v0+.0035*np.sin(s*pi)*v0**3, Z*(1+.10*v0)+.0028*np.cos(v0*pi*1.5)*G(X-.030,.022)*np.sign(Z+1e-9)],-1) for v0 in v],1)
    fold=lambda c:F(c)-.13*G(np.abs(c.P[...,1])-.0060-.12*(np.abs(c.P[...,0])-.010),.0016)*sm(.062,.018,np.abs(c.P[...,0]))-.09*G(c.P[...,1]-.002,.0014)*sm(.050,.014,np.abs(c.P[...,0]))
    I.add(Part(thick(P,.0042,col,paint=fold).P,col,'cloth',(0,1),paint=fold,out=None).at(np.eye(4),np.diag([-1.,1,1,1])))
    a=np.linspace(0,1,11); w=np.linspace(-1,1,9); L=.060; Q=np.stack([np.stack([(.006+.034*a**1.05)+w0*(.0085+.0105*a)*1.0, -.006-(L-.016*(1-abs(w0))*1.0)*a*.92+w0*.012*a, .002+.004*np.sin(a*3+w0)-.004*a],-1) for w0 in w],1); I.add(thick(Q,.0040,'#e06964',paint=lambda c:F(c)-.10*G(c.P[...,1]+.012,.006)).at(np.eye(4),np.diag([-1.,1,1,1])))
    I.add(ell((0,.0015,.002),(.0135,.0175,.0170),col,'cloth',12,18,pw=.80,paint=lambda c:F(c)-.10*G(c.P[...,1]-.007,.0013)-.10*G(c.P[...,1]+.004,.0013))); return I
def party():
    I=Item('party'); H=.150; R=.071; Y=lambda c:c.P[...,1]+.0085*np.sin(ang(c)+.7); band=lambda a,b:(lambda c:soft(Y(c)-a,.0012)*soft(b-Y(c),.0012)); pc=layers('#7dbbe6',(band(.022,.036),'#f3a6bd'),(band(.062,.077),'#f8e08a'),(band(.102,.115),'#f3a6bd'))
    I.add(rev([(.060,.004),(R-.004,.0005),(R+.001,.002),(R+.0005,.005),(R*.55,H*.45),(R*.15,H*.86),(.006,H)],44,kind='clay',sp=26,paint=lambda c:pc(c,.63+(plain(c)-.64)))); I.add(lump((0,H+.018,0),.026,'#f7f3ec',3)); return I
def beret():
    I=Item('beret'); col='#a583c6'; w=lambda a,r,y:(r*(1+.020*np.sin(a*3+1)*sm(.01,.04,y)+.012*np.sin(a*5)*sm(.02,.05,y)),y+.004*np.sin(a*2+.6)*sm(.03,.06,y)); sh=lambda P,a:P+np.stack([.016*sm(.01,.07,P[...,1]),-.10*P[...,0]*sm(.02,.07,P[...,1])*.9,-.004*sm(.01,.07,P[...,1])],-1)
    I.add(rev([(.082,.004),(.0895,.0),(.0945,.003),(.0955,.009),(.0940,.015),(.0930,.0195),(.105,.0225),(.120,.033),(.1275,.049),(.1240,.066),(.106,.0810),(.070,.0905),(.032,.0930),(0,.0930)],52,col,'cloth',f=w,g=sh,sp=34,paint=lambda c:felt(.020)(c)-.14*G(c.P[...,1]+.02*c.P[...,0]-.0185,.0018)*sm(.110,.098,rad(c)))); b=(.014,.089,-.004); I.add(rod([(b[0],b[1],b[2]),(b[0]+.001,b[1]+.014,b[2]),(b[0]+.009,b[1]+.026,b[2])],[.0066,.0052,.0072],'#8f6db4','cloth',n=9)); return I
def straw():
    I=Item('straw'); col='#f1cd85'; wv=lambda c:.64+.050*np.sin(rad(c)*1150+.6*np.sin(ang(c)*7))+.010*np.sin(ang(c)*70+rad(c)*300)*sm(.03,.07,rad(c))+(plain(c)-.64)*1.2; br=lambda a,r,y:(r*(1+.010*np.sin(a*3+.4)),y+(.0050*np.sin(a*2+pi/2)+.003*np.sin(a*3))*sm(.115,.18,r)-.004*sm(.115,.185,r))
    I.add(rev([(.098,.004),(.110,.0),(.150,-.0005),(.176,.0005),(.1805,.0045),(.176,.0085),(.150,.0100),(.112,.0110),(.104,.0125)],64,col,'cloth',f=br,sp=30,paint=wv)); I.add(rev([(.1090,.008),(.1088,.034),(.1060,.060),(.0970,.084),(.079,.1015),(.050,.1120),(.022,.1155),(0,.116)],52,col,'cloth',sp=22,paint=lambda c:.64+.050*np.sin((c.a*c.la)*1150+.6*np.sin(ang(c)*7))+.010*np.sin(ang(c)*60+c.a*c.la*300)*sm(.01,.05,rad(c))+(plain(c)-.64)*1.2))
    I.add(rev([(.108,.0105),(.1125,.0100),(.1135,.013),(.1134,.030),(.1120,.0345),(.107,.0338)],52,'#e0625c','cloth',sp=16,paint=lambda c:felt(.02)(c))); return I
def flower(col,s,mid='#f2c04f',seed=0):      # 앞(z)을 보는 꽃
    p=ell((0,.60,0),(.40,.50,.17),col,'clay',7,12,paint=lambda c:.66-.22*G(c.P[...,0],.045)*sm(.75,.25,c.P[...,1])+(plain(c)-.64)); return [p.at(*[T(0,0,0,0,0,k*72+8,s) for k in range(5)]),ell((0,0,.08),(.27,.27,.16),mid,'clay',7,12,paint=lambda c:.62+.05*np.sin(c.P[...,0]*60)*np.sin(c.P[...,1]*60)).at(T(0,0,0,0,0,0,s))]
def ats(P,M): return [Part(p.P,p.col,p.kind,p.wrap,p.paint,p.den,p.out).at(*[M@m for m in p.M]) for p in P]
def garland():
    I=Item('garland'); R=.107; t=np.linspace(0,2*pi,73); I.add(ring(np.stack([(R+.0025*np.sin(t*9))*np.sin(t),.012+.0030*np.sin(t*7),(R+.0025*np.sin(t*9))*np.cos(t)],-1),circ(.0062,8),'#93c069','clay',paint=lambda c:.62+.05*np.sin(c.a*2*pi*40+c.b*6)))
    C=['#fdf1dc','#f19a7c','#93c3e4','#fdf1dc','#f5a8bd','#f19a7c','#fdf1dc','#f5a8bd','#93c3e4']; q=np.random.default_rng(4); lf=leaf2(.034,.0105,.0040,46,34,'#a5d070','#7fb858',9,10); LM=[]
    for i,c in enumerate(C):
        a=i*40+0; r=math.radians(a); s=.0275*q.uniform(.94,1.06); I.add(ats(flower(c,s),T(R*1.045*math.sin(r),.013,R*1.045*math.cos(r),-26,a))); 
        for d,e in ((21,30),(20,-34)): b=math.radians(a+d); LM.append(T(R*1.02*math.sin(b),.013+.004*(e>0),R*1.02*math.cos(b),0,a+d)@T(0,0,0,-e*.6,e*1.2,0,q.uniform(.85,1.05)))
    I.add(lf.at(*LM)); return I
def wool():
    I=Item('wool'); rib=lambda n,am:(lambda a,r,y:(r*(1-am*np.abs(np.cos(a*n/2))**7),y)); I.add(rev([(.1085,.030),(.1150,.052),(.1130,.078),(.1010,.106),(.0780,.1270),(.0480,.1395),(.0200,.1435),(0,.1440)],84,'#83b6e3','cloth',f=rib(16,.045),sp=22,paint=lambda c:(.63+(knit(.0088,.0066)(c)-.63)*.62)-.12*np.abs(np.cos(ang(c)*8))**16*sm(.02,.05,rad(c))))
    I.add(rev([(.1000,.004),(.1120,-.0005),(.1235,.0050),(.1285,.025),(.1250,.0460),(.1150,.0525),(.1020,.0500)],112,'#f5efe4','cloth',f=rib(30,.050),sp=18,paint=lambda c:.65-.17*np.abs(np.cos(ang(c)*15))**14+fuzz(2,.02,3)(c)-.63)); I.add(lump((0,.166,0),.0345,'#f8f3ea',7,.12)); return I
def fishhat():
    I=Item('fishhat'); col='#ecb353'; n=25; z=np.linspace(-1,1,n); prof=np.sqrt(np.clip(1-np.abs(z)**2.3,0,1)); w=.049*prof*(1-.22*np.clip(-z,0,1)); h=.054*prof*(1-.16*np.clip(-z,0,1)); cz=.080*z; cy=.062+.004*np.clip(-z,0,1); a=np.linspace(0,2*pi,33); P=np.stack([np.sin(a)[None]*w[:,None],cy[:,None]+np.cos(a)[None]*h[:,None],cz[:,None]*np.ones(33)],-1)
    def sc(c):      # 비늘
        x=c.P[...,2]; y=c.P[...,1]-.062; s=.0155; r=np.floor(-x/s*1.35); u=(y/s+.5*(r%2)); du=u-np.round(u); dv=(-x/s*1.35)-r; d=np.hypot(du*1.05,dv); on=sm(.020,.006,x)*sm(-.070,-.058,x)*(np.abs(c.N[...,1])<.93); t=.63+(plain(c)-.64); return t-on*(.15*G(d-.62,.07)-.05*(d<.55))-.16*G(x-.026-.55*np.clip(.02-np.abs(y),0,1),.0016)*(np.abs(y)<.030)
    I.add(Part(P[::-1],col,'clay',(0,1),paint=sc)); t=np.linspace(0,2*pi,25); I.add(ring(np.stack([.0145*np.cos(t),.058+.0130*np.sin(t),.0800+0*t],-1),circ(.0062,8),'#f0ba5e','clay',(0,0,1)),ell((0,.058,.0775),(.0125,.0110,.004),'#8a4b2a','clay',6,12))
    for s in (1,-1): I.add(ell((s*.0405,.074,.044),(.0052,.0088,.0088),'#2c2320','clay',8,12,paint=lambda c:.50+.5*(np.hypot(c.P[...,1]-.0772,c.P[...,2]-.0465)<.0022)).at(np.eye(4)))
    def fin(o,h,M,rays,cx=(0,0)): o=np.array([sg.Polygon(o).buffer(-.0025).buffer(.0050).buffer(-.0025).exterior.interpolate(x,normalized=True).coords[0] for x in np.linspace(0,1,41)][::-1]); I.add(slab(o,h,(0,0,0),'#e6a644','clay',.45,cen=cx,rings=3,plane='xy',paint=lambda c:.62-.12*np.abs(np.sin(rays(c)))**10+(plain(c)-.64)).at(M))
    fin([(-.024,-.006),(.020,-.004),(.026,.014),(.012,.030),(-.006,.032),(-.022,.018)],.0085,T(0,.114,-.006,0,90),lambda c:c.P[...,0]*230+c.P[...,1]*70,(0,.010)); tl=[(0,-.006),(.014,-.012),(.034,-.034),(.050,-.032),(.046,-.010),(.038,.002),(.052,.022),(.050,.042),(.032,.040),(.014,.014),(0,.008)]; fin(tl,.0100,T(0,.074,-.074,0,90,14),lambda c:np.arctan2(c.P[...,1],c.P[...,0]+.012)*16,(.018,.001))
    for s in (1,-1): fin([(0,-.008),(.012,-.016),(.030,-.018),(.036,-.006),(.030,.008),(.012,.010),(0,.006)],.0075,T(s*.045,.045,.012,0,90-s*38 if s>0 else 90+38,-14),lambda c:np.arctan2(c.P[...,1],c.P[...,0]+.02)*18,(.014,-.004))
    I.add(rev([(.034,.004),(.0455,.0),(.0505,.004),(.0505,.010),(.0465,.0145),(.0400,.0165),(.026,.0170),(0,.0170)],40,col,'clay',sp=14)); return I
def puff(L,c0,k=70.):      # 공들을 감싼 별모양 겉면의 반지름
    def f(D):
        t=np.stack([(lambda b:np.where(b*b-(q@q)+r*r>0,b+np.sqrt(np.maximum(b*b-(q@q)+r*r,0)),0))(D@q) for q,r in ((np.array(c)-c0,r) for c,r in L)]); m=t.max(0); return m+np.log(np.exp((t-m)*k/.1).sum(0))*.1/k
    return f
def cook():
    I=Item('cook'); col='#fcf9f4'; c0=np.array([0,.112,0]); L=[((.082*math.sin(a),.104,.082*math.cos(a)),.0560) for a in np.arange(7)*2*pi/7+.2]+[((0,.150,0),.0520)]+[((.040*math.sin(a),.146,.040*math.cos(a)),.0440) for a in np.arange(5)*2*pi/5+.5]+[((0,.085,0),.075)]
    I.add(ell(c0,(1,1,1),col,'cloth',40,84,f=puff(L,c0),paint=lambda c:.665+(felt(.012)(c)-.64))); I.add(rev([(.090,.004),(.0975,.0),(.1000,.004),(.0995,.030),(.0990,.060),(.0960,.074),(.085,.080)],56,col,'cloth',sp=18,paint=lambda c:.665+(felt(.012)(c)-.64)-.05*G(np.sin(ang(c)*11),.10)*sm(.03,.07,c.P[...,1]))); return I
def chick():
    I=Item('chick'); W_='#fbf8f1'; GR='#b7bcc4'; soft_=lambda c:.66+(plain(c)-.64); I.add(ell((0,.045,-.006),(.056,.046,.062),W_,'clay',14,22,f=lambda D:1+.05*np.clip(-D[...,2],0,1)*np.clip(D[...,1]+.4,0,1),paint=soft_),ell((0,.107,.018),(.0395,.0385,.0385),W_,'clay',14,20,paint=soft_))
    pr=np.array([(.0125,0),(.0118,.010),(.0085,.021),(.0040,.029),(.0008,.032)]); P=loft(np.stack([0*pr[:,1],.104-.010*(pr[:,1]/.032)**2.2,.050+pr[:,1]],-1),circ(1,12)[None]*np.stack([pr[:,0]*1.05,pr[:,0]*.72],-1)[:,None],(0,1,.001),.3); I.add(Part(P,'#f0b04c','clay',(0,1),paint=lambda c:.64-.22*G(c.P[...,1]-.1025+.010*np.clip((c.P[...,2]-.050)/.032,0,1)**2.2,.0009)))
    for s in (1,-1):
        I.add(ell((s*.0225,.1125,.0475),(.0052,.0068,.0045),'#2a2220','clay',8,12,paint=lambda c,s=s:.48+.6*(np.hypot(c.P[...,0]-s*.0225-.0016,c.P[...,1]-.1150)<.0017)))
        o=[(-.030,.012),(-.012,.026),(.012,.024),(.030,.008),(.046,-.012),(.036,-.013),(.038,-.022),(.024,-.018),(.022,-.027),(.006,-.020),(-.016,-.016),(-.030,-.004)]; q=np.array([sg.Polygon(o).buffer(-.002).buffer(.0045).buffer(-.0025).exterior.interpolate(x,normalized=True).coords[0] for x in np.linspace(0,1,53)][::-1]); I.add(slab(q,.013,(0,0,0),GR,'clay',.5,dome=.008,cen=(0,.003),rings=4,plane='xy',paint=lambda c:.62-.13*np.exp(-((((c.P[...,1]*.8+c.P[...,0]*.55)/.011)%1-.5)/.07)**2)*sm(-.004,.012,c.P[...,0])*0+(plain(c)-.64)-.10*np.maximum(G(np.hypot(c.P[...,0]-.018,c.P[...,1]+.008)-.016,.0011)*(c.P[...,0]>.018),G(np.hypot(c.P[...,0]-.004,c.P[...,1]+.004)-.018,.0011)*(c.P[...,0]>.004))).at(T(s*.054,.050,-.008,0,s*78,0)@np.diag([s*-1. if s>0 else -1.,1,1,1]) if False else T(s*.0525,.052,-.004,0,90+s*(-16) if s>0 else -90+16,0)@np.diag([1.22 if s>0 else -1.22,1.22,1.1,1])))
        I.add(ell((0,0,0),(.0135,.0055,.0170),'#f3aa60','clay',9,20,f=lambda D:1+.17*np.cos(np.arctan2(D[...,0],D[...,2])*5)*np.clip(D[...,2]+.2,0,1),paint=lambda c:.64+(plain(c)-.64)).at(T(s*.0235,.0125,.0475,-40,s*10)))
    for k,(x,r) in enumerate(((-.014,.9),(.014,.9),(0,1.))): I.add(ell((x,.062+.004*(k==2),-.074),(.0095,.0055,.024*r),['#a7adb8','#a7adb8','#c3c8cf'][k],'clay',8,12).at(T(0,0,0,0,0,0)))
    return I
def witch():
    I=Item('witch'); col='#4f5e96'; w=lambda a,r,y:(r*(1+.012*np.sin(a*3+.8)),y+(.0090*np.sin(a*2-.5)+.004*np.sin(a*3+1))*sm(.115,.18,r)-.006*sm(.115,.185,r)); st=lambda c:.62+(felt(.022)(c)-.64); I.add(rev([(.098,.004),(.110,.0),(.150,.0),(.1755,.001),(.1810,.0055),(.1760,.0100),(.150,.0110),(.112,.0120),(.104,.0140)],64,col,'cloth',f=w,sp=30,paint=st))
    pt=spline([(0,.004,0),(0,.055,0),(.001,.105,-.001),(.006,.150,-.003),(.020,.186,-.004),(.047,.203,-.003),(.074,.193,.000),(.092,.176,.002)],34); t=np.linspace(0,1,34); r=np.interp(t,[0,.17,.34,.50,.64,.78,.90,1],[.1085,.0930,.0725,.0520,.0350,.0225,.0125,.0050]); L=circ(1,44)[None]*(r*(1+.018*np.sin(t*42)*sm(.35,.6,t)))[:,None,None]; Pc=loft(pt,L,(0,0,1),.4); I.add(Part(Pc,col,'cloth',(0,1),paint=lambda c:st(c)-.08*G(((c.a*14)%1)-.5,.12)*sm(.45,.62,c.a)))
    I.add(rev([(.1065,.0110),(.1110,.0105),(.1115,.0140),(.1060,.0280),(.1035,.0318),(.0980,.0300)],52,'#f3cf72','cloth',sp=16)); TT=BVHTree.FromPolygons(Pc.reshape(-1,3).tolist(),faces(*Pc.shape[:2],False).tolist())
    o=[]; [o.append(((1 if k%2==0 else .46)*math.sin(k*pi/5),(1 if k%2==0 else .46)*math.cos(k*pi/5))) for k in range(10)]; o=np.array([sg.Polygon(o).buffer(-.05).buffer(.13).buffer(-.08).exterior.interpolate(x,normalized=True).coords[0] for x in np.linspace(0,1,41)][::-1]); S=slab(o*.0135,.0052,(0,0,0),'#f8dc86','clay',.5,cen=(0,0),rings=3,plane='xy',dome=.0015); M=[]
    for a,y,s in ((-22,.070,1.65),(34,.060,1.20),(12,.118,1.15),(-34,.138,.90),(-78,.082,1.2),(92,.075,1.3),(150,.062,1.6),(196,.118,1.2),(-124,.066,1.3),(64,.128,.85)):
        d=np.array([math.sin(math.radians(a)),0,math.cos(math.radians(a))]); q=TT.ray_cast((np.array([.002,y,0])+d*.4).tolist(),(-d).tolist()); 
        if q[0] is None: continue
        z=nrm(np.array(q[1])); z=z if z@d>0 else -z; x=nrm(np.cross((0,1,0),z)); R=np.eye(4); R[:3,0]=x*s; R[:3,1]=np.cross(z,x)*s; R[:3,2]=z; R[:3,3]=np.array(q[0])+z*.0008; M.append(R@T(0,0,0,0,0,a*1.7%40-20))
    I.add(S.at(*M)); return I
def crown():
    I=Item('crown'); n=96; a=np.linspace(0,2*pi,n+1); R0=.0965; dd=lambda x,y:np.abs(np.arctan2(np.sin(x-y),np.cos(x-y))); top=.052+.0070*np.cos(a*6+pi)*0; ears=sum(np.clip(1-dd(a,s*1.18)/.42,0,1)**1.15 for s in (1,-1))*.052; back=sum(np.clip(1-dd(a,pi+s*.62)/.40,0,1)**1.2 for s in (1,-1))*.016; mid=.010*np.exp(-(dd(a,0)/.26)**2)+.008*np.exp(-(dd(a,pi)/.24)**2); top=.070+ears+back+mid; top=gaussian_filter(np.tile(top[:-1],3),1.1)[n:2*n]; top=np.r_[top,top[0]]
    th=.0042; h=lambda f:f*top; fl=lambda y:R0*(1+.07*(y/.12)); rows=[]
    for f in (0,.06,.18,.34,.50,.66,.80,.92,.985): y=.002+(top-.002)*f; rows.append((fl(y)+th/2*(1 if f<.98 else .75),y))
    rows.append((fl(top),top+.0016)); 
    for f in (.985,.90,.70,.45,.20,0): y=.002+(top-.002)*f; rows.append((fl(y)-th/2*(1 if f<.98 else .75),y))
    P=np.stack([np.stack([r*np.sin(a),y*np.ones(n+1),r*np.cos(a)],-1) for r,y in rows]); o=np.stack([np.sin(a),0*a,np.cos(a)],-1); out=np.zeros(P.shape); out[:9]=o; I.add(Part(P,'#f0c568','metal',(0,1),out=out,paint=lambda c:.64+(plain(c)-.64)*1.5))
    for y,r in ((.0055,.0056),): t=a; I.add(ring(np.stack([(R0+.001)*np.sin(t),y+0*t,(R0+.001)*np.cos(t)],-1),circ(r,10),'#f3cb72'))
    e=np.arange(n+1); I.add(ring(np.stack([fl(top)*np.sin(a),top+.0008,fl(top)*np.cos(a)],-1),circ(.0034,8),'#f6d27e'))
    for s in (1,-1):      # 귀 안쪽의 오목한 세모
        o=np.array([(-.017,0),(.017,0),(.003,.038),(-.003,.038)]); o=np.array([sg.Polygon(o).buffer(-.002).buffer(.003).exterior.interpolate(x,normalized=True).coords[0] for x in np.linspace(0,1,33)][::-1]); an=math.degrees(1.18)*s; y=.066; I.add(slab(o,.0020,(0,0,0),'#c98f3c','metal',.5,cen=(0,.010),rings=2,plane='xy').at(T((fl(y+.015)+.0024)*math.sin(1.18*s),y,(fl(y+.015)+.0024)*math.cos(1.18*s),0,an)@T(0,0,0,7)))
    return I
# ───────── 안경 ─────────
def face_z(k,x,y): q=hit(k,(x,y,.4),(0,0,-1)); return None if q is None else q[2]
EYE=dict(orange=(.0480,.4055,.0425,21),fold_white=(.0535,.3910,.0465,20),sand=(.0500,.3810,.0440,20))      # 알의 가운데 x, 높이, 반지름, 바깥으로 도는 각
def lens_at(k,rx,ry,clr=.0065,cy=None):      # 얼굴에 닿지 않게 알을 놓을 앞뒤 자리
    cx,y0,_,phi=EYE[k]; y0=cy or y0; f=math.radians(phi); need=-9
    for a in np.linspace(0,2*pi,40,endpoint=False):
        for q in (1.,.5): 
            x=cx+math.cos(f)*rx*q*math.cos(a); y=y0+ry*q*math.sin(a); z=face_z(k,x,y)
            if z is not None: need=max(need,z+clr+math.sin(f)*rx*q*math.cos(a))
    return T(cx,y0,need,0,phi)
def temples(k,M,rx,col,r,up=.010,kind='clay'):      # 알의 바깥에서 머리 옆을 따라 뒤로
    a=(M@np.array([rx*math.cos(.25),up,0,1]))[:3]; P=[a]; y=a[1]
    for z in (.055,.030,.005): q=hit(k,(.4,y,z),(-1,0,0)); P.append(np.array([max((q[0] if q is not None else .1)+.0045,a[0] if z>.05 else 0),y,z]))
    P[-1]=P[-1]+np.array([0,-.004,0]); p=rod(P,r,col,kind,n=17,nr=8,up=(0,1,0)); return p.at(np.eye(4),np.diag([-1.,1,1,1]))
def glasses(k):
    I=Item('glasses'+HN[k]); r=EYE[k][2]; M=lens_at(k,r+.004,r+.004); X=np.diag([-1.,1,1,1]); a=np.linspace(0,2*pi,41); col='#94603c'; I.add(ring(np.stack([r*np.cos(a),r*np.sin(a),0*a],-1),circ(.0046,10),col,'clay',(0,0,1),paint=lambda c:.64+grain(c,(2,40),.03)).at(M,X@M),slab(circ(r-.0025,34),.0020,(0,0,0),'#e6f2f6','glass',.5,cen=(0,0),rings=2,plane='xy').at(M,X@M))
    e=(M@np.array([-(r+.0005)*math.cos(.42),(r)*math.sin(.42),0,1]))[:3]; I.add(rod([(e[0],e[1],e[2]),(e[0]*.45,e[1]+.0062,e[2]+.0025),(0,e[1]+.0078,e[2]+.0035),(-e[0]*.45,e[1]+.0062,e[2]+.0025),(-e[0],e[1],e[2])],.0040,col,'clay',n=15,nr=9,up=(0,0,1)),temples(k,M,r,col,.0034,.012)); return I
def shades(k):
    I=Item('shades'+HN[k]); cx,cy,r,phi=EYE[k]; rx,ry=r*1.08,r*.84; X=np.diag([-1.,1,1,1]); M=lens_at(k,rx+.004,ry+.004,.0060,cy+.001)
    def o(g,n=57): P=[(-.80,.92),(.0,1.0),(1.0,.96),(1.04,.40),(.80,-.72),(.30,-1.0),(-.42,-.96),(-.90,-.40),(-1.0,.30)]; q=np.array([(x*rx,y*ry) for x,y in P]); b=sg.Polygon(q).buffer(-.014).buffer(.014+g,quad_segs=10); q=np.array([b.exterior.interpolate(t,normalized=True).coords[0] for t in np.linspace(0,1,n)][::-1]); q=gaussian_filter(q[:-1],(1.8,0),mode='wrap'); return np.r_[q,q[:1]]
    I.add(slab(o(.0052),.0088,(0,0,0),'#4a3b34','clay',.42,cen=(0,0),rings=2,plane='xy').at(M,X@M),slab(o(-.0012),.0118,(0,0,.0003),'#33261f','metal',.35,cen=(0,0),rings=4,plane='xy',dome=.0022,paint=lambda c:.50+.16*sm(-.02,.035,c.P[...,1])+.30*soft(.0065-np.abs(c.P[...,0]*.75+c.P[...,1]-.012),.004)*sm(-.03,.01,c.P[...,1])).at(M,X@M))
    e=(M@np.array([-rx*.88,ry*.62,0,1]))[:3]; I.add(rod([(e[0],e[1],e[2]),(0,e[1]+.0035,e[2]+.002),(-e[0],e[1],e[2])],.0046,'#4a3b34','clay',n=9,nr=9,up=(0,0,1)),temples(k,M,rx,'#4a3b34',.0040,ry*.62)); return I
# ───────── 목과 등 ─────────
_nt=None
def notail():      # 꼬리를 뺀 몸
    global _nt
    if _nt is None: V,F,B,h=body('orange'); bad=np.array([b.lower().startswith('tail') for b in B])|h; _nt=BVHTree.FromPolygons(V.tolist(),F[~bad[F].any(1)].tolist())
    return _nt
_nh=None
def trunk():      # 머리, 팔, 다리, 꼬리를 뺀 몸통
    global _nh
    if _nh is None: V,F,B,h=body('orange'); ok=np.isin(B,['neck_01','spine_01','spine_02','spine_03','pelvis']); _nh=BVHTree.FromPolygons(V.tolist(),F[ok[F].sum(1)>=2].tolist())
    return _nh
_na=None
def noarm():      # 팔과 꼬리를 뺀 몸
    global _na
    if _na is None: V,F,B,h=body('orange'); bad=np.array([b.startswith(('upperarm','lowerarm','hand','thumb','index','middle','ring','pinky','tail','thigh','calf','foot','ball')) for b in B]); _na=BVHTree.FromPolygons(V.tolist(),F[~bad[F].any(1)].tolist())
    return _na
def rad_at(a,y): d=np.array([math.sin(a),0,math.cos(a)]); q=noarm().ray_cast((np.array([0,y,0])+d*.35).tolist(),(-d).tolist())[0]; return math.hypot(q[0],q[2]) if q is not None else .08
def hug(P,off):      # 가장 가까운 겉면에서 off 만큼 띄움
    o=[]
    for p in np.asarray(P,float).reshape(-1,3): q,n,_,_=trunk().find_nearest(p.tolist()); o.append(np.array(q)+np.array(n)*off)
    return np.array(o).reshape(np.shape(P))
RED,CRM='#d8514c','#f6dcc0'
def scarf():
    I=Item('scarf'); n=96; a=np.linspace(0,2*pi,n+1); R=np.array([rad_at(t,.288) for t in a[:-1]]); R=gaussian_filter(R,4,mode='wrap'); R=np.r_[R,R[0]]; fr=np.clip(np.cos(a),0,1)**2; y=.2905-.0090*fr+.0030*np.cos(a*3+.5); nr=22; b=np.linspace(0,2*pi,nr+1); th=.0128+.0016*np.sin(a*4+1); H=.0235+.0020*np.sin(a*3); cb,sb=np.sign(np.cos(b))*np.abs(np.cos(b))**.8,np.sin(b); fold=1+.10*np.cos(b*3+.8)
    P=np.stack([np.stack([(R+.0105+.0025*fr+(th*cb[j]*fold[j])+.0045*np.maximum(-sb[j],0))*np.sin(a),y+H*sb[j],(R+.0105+.0025*fr+(th*cb[j]*fold[j])+.0045*np.maximum(-sb[j],0))*np.cos(a)],-1) for j in range(nr+1)],1); C_=np.stack([(R+.0105)*np.sin(a),y,(R+.0105)*np.cos(a)],-1)
    ns=16; st=lambda c:np.abs(((ang(c)+.06*np.sin(c.P[...,1]*90))/(2*pi)*ns)%1-.5)/ns*2*pi*.105; pk=lambda m:(lambda c:layers(RED,(lambda c:soft(m(c)-.0118,.0010),CRM))(c,knit(.0072,.0056)(c)))
    I.add(Part(P,RED,'cloth',(1,1),paint=pk(st),out=P-C_[:,None]))
    for s,x0,x1,L,w in ((-1,-.030,-.040,.088,.0215),(1,.036,.047,.100,.0225)):
        m=15; v=np.linspace(0,1,m); u=np.linspace(-1,1,9); g=[]
        for t in v:
            row=[]
            for q in u: x=x0+(x1-x0)*t+q*w*(1-.10*math.exp(-(t/.18)**2)); yy=.288-L*t; z=noarm().ray_cast([x,yy,.4],[0,0,-1.])[0]; row.append((x,yy,(z[2] if z is not None else .08)+.0095+.0085*math.exp(-(t/.22)**2)+(.004 if s>0 else 0)+.0016*math.cos(q*4+s)))
            g.append(row)
        g=np.array(g); g[...,2]=gaussian_filter(g[...,2],(1.2,1.),mode='nearest'); g=np.maximum(g,-9); stp=lambda c,L=L:np.abs(((.288-c.P[...,1])/.0300)%1-.5)*2*.0150-.0; I.add(thick(g[:,::-1],.0085,RED,paint=(lambda c:layers(RED,(lambda c:soft(np.abs((((.288-c.P[...,1])/.0290)%1)-.5)*.0290-.0088,.0010),CRM))(c,knit(.0072,.0056)(c)))))
        e=g[-1]; 
        for q in np.linspace(.06,.94,6): i=q*8; p=np.array([np.interp(i,np.arange(9),e[:,z]) for z in range(3)]); I.add(rod([p+(0,.002,0),p+(0,-.008,.0008),p+(.0008*math.sin(q*20),-.0165,.0015)],[.0030,.0034,.0024],RED,'cloth',nr=7,up=(0,0,1)))
    return I
CU=(0,.25,.5,.75,1.); CV=[[(0,.304,-.083),(0,.272,-.100),(0,.235,-.114),(0,.205,-.124),(0,.182,-.133),(0,.164,-.143)],[(.045,.304,-.071),(.054,.270,-.090),(.064,.222,-.107),(.075,.182,-.119),(.087,.150,-.131),(.097,.124,-.142)],[(.078,.303,-.036),(.093,.285,-.056),(.112,.235,-.082),(.128,.182,-.099),(.143,.132,-.112),(.154,.094,-.122)],[(.078,.301,.030),(.100,.300,-.004),(.130,.264,-.046),(.149,.202,-.076),(.166,.137,-.093),(.180,.088,-.102)],[(.015,.285,.094),(.062,.301,.067),(.110,.301,.018),(.146,.254,-.038),(.170,.168,-.068),(.194,.084,-.082)]]
def cape_grid(nu=61,nv=23):
    A=np.array(CV); U=np.array([-1,-.75,-.5,-.25,0,.25,.5,.75,1.]); M=np.stack([A[4]*[-1,1,1],A[3]*[-1,1,1],A[2]*[-1,1,1],A[1]*[-1,1,1],A[0],A[1],A[2],A[3],A[4]]); u=np.linspace(-1,1,nu); v=np.linspace(0,1,nv); G1=CubicSpline(U,M,axis=0)(u); P=CubicSpline(np.linspace(0,1,6),G1,axis=1)(v); n=nrm(np.cross(np.gradient(P,axis=1),np.gradient(P,axis=0))); o=P-np.array([0,0,.02]); o[...,1]=0; n=n*np.sign((n*o).sum(-1,keepdims=True)); w=.0075*sm(.15,.9,v)[None]*np.cos(u*pi*5.2)[:,None]*(1-.35*np.abs(u[:,None])); P=P+n*w[...,None]
    TB=notail(); D=np.zeros(P.shape[:2])
    for k in range(10):      # 몸(꼬리 빼고)이 뚫는 곳만 밀어냄
        Q=P+n*D[...,None]; need=np.zeros(D.shape)
        for i in range(nu):
            for j in range(nv):
                q,m,_,d=TB.find_nearest(Q[i,j].tolist()); s=(Q[i,j]-np.array(q))@np.array(m); need[i,j]=max(0,.0085-s) if d<.05 else 0
        D=D+need*.8; D=np.maximum(gaussian_filter(D,(1.6,1.),mode='nearest'),D*.75)
        D=np.minimum(D,.022)*sm(.02,.16,v)[None]
    print('망토를 민 가장 큰 거리',D.max().round(4),'남은 틈',need.max().round(4)); return P+n*gaussian_filter(D,(1.,.7),mode='nearest')[...,None],u,v
def cape():
    I=Item('cape'); col='#d3454a'; P,u,v=cape_grid(); hem=lambda c:.64+(felt(.022)(c)-.64); I.add(thick(P,.0058,col,'cloth',back=.8,paint=lambda c:hem(c)+.035*np.cos(np.interp(c.i,np.arange(len(u)),u)*pi*5.2)*(c.j<23)*0-.10*G(np.minimum(np.abs(c.j-21.0),np.abs(c.j-27.5)),.35)))
    n=61; t=np.linspace(-1,1,n)*(pi-.20); R=np.array([rad_at(pi+q,.300) for q in t]); R=gaussian_filter(R,3,mode='nearest'); k=np.cos(t+pi); y=.3030-.0150*np.clip(k,0,1)**2; p=np.stack([(R+.0105)*np.sin(t+pi),y,(R+.0105)*np.cos(t+pi)],-1); I.add(Part(loft(p,rrect(.0225,.0150,.0070,3)[:,::-1],(0,1,0),.5),'#dc5254','cloth',(0,1),paint=lambda c:hem(c)-.09*G(((c.b*2)%1)-.5,.05)))
    z=.1035; yk=.2865; I.add(ell((0,yk,z),(.0120,.0105,.0095),'#dc5254','cloth',10,14,pw=.85,paint=lambda c:felt(.02)(c)-.10*np.abs(np.sin(np.arctan2(c.P[...,1]-yk,c.P[...,0])*3))**10))
    a=np.linspace(0,1,9); w=np.linspace(-1,1,7)
    for s in (1,-1): Q=np.stack([np.stack([s*(.004+.024*a**.9)+q*(.0065+.0075*a-.0050*a**4)*.8,yk-.004-(.030-.004*abs(q))*a+s*q*.0075*a,z+.002+.003*np.sin(a*3)-.003*a],-1) for q in w],1); I.add(thick(Q if s>0 else Q,.0042,'#d8494d',paint=felt(.02)))
    return I
def cape_a(P):      # 팔을 따라 들리는 정도(왼, 오른)와 자락
    x,y,z=P.T; f=lambda s:np.clip(sm(.072,.118,s*x)*(sm(-.075,-.020,z)*.80+.12)*sm(.10,.24,y),0,1); return np.stack([f(1),f(-1)],-1)
def bag():
    I=Item('bag'); O,O2,Y='#ee8347','#f29a58','#f6cf62'; M=T(0,.2060,-.1040,-13,180); fz=lambda c:felt(.018)(c); seamy=lambda c,q:fz(c)-.15*G(q(c),.0011); I.add(ell((0,-.004,.026),(.0640,.0660,.0340),O,'cloth',18,30,pw=.62,paint=lambda c:seamy(c,lambda c:np.hypot(np.maximum(np.abs(c.P[...,0])-.030,0),np.maximum(np.abs(c.P[...,1]+.004)-.032,0))-.024)*1.).at(M))
    I.add(ell((0,.032,.0290),(.0660,.0345,.0365),O2,'cloth',16,30,pw=.62,paint=lambda c:fz(c)-.14*G(c.P[...,1]-.0060-.010*(np.abs(c.P[...,0])/.06)**2*0,.0012)-.12*G(np.abs(c.P[...,0])-.055,.0011)).at(M)); I.add(ell((0,-.036,.0530),(.0400,.0230,.0170),O2,'cloth',14,24,pw=.62,paint=lambda c:fz(c)-.16*G(c.P[...,1]+.0275,.0012)).at(M)); I.add(box((0,.004,.0660),(.0190,.0230,.0070),.0028,Y,'metal').at(M),box((0,.0215,.0640),(.0090,.0260,.0050),.0020,'#c9672f','cloth',ax=1).at(M))
    for s in (1,-1): I.add(ell((s*.0625,-.030,.026),(.0110,.0240,.0220),O2,'cloth',10,16,pw=.7,paint=fz).at(M))
    t=np.linspace(0,pi,13); I.add(Part(loft(np.stack([.017*np.cos(t),.062+.022*np.sin(t),.020+0*t],-1),rrect(.0085,.0060,.0025),(0,0,1),.5),'#d9703a','cloth',(0,1)).at(M))
    P=spline([(.040,.268,-.080),(.052,.297,-.050),(.060,.303,-.010),(.062,.297,.030),(.062,.270,.066),(.066,.235,.078),(.078,.200,.066),(.090,.178,.030),(.092,.168,-.015),(.080,.160,-.060),(.055,.152,-.096)],41); P=hug(P,.0045); P=np.concatenate([spline([(.036,.246,-.118),(.038,.262,-.104),tuple(P[1])],6)[:-1],P[1:-1],spline([tuple(P[-2]),(.052,.156,-.110),(.046,.160,-.124)],5)[1:]]); P=gaussian_filter(P,(1.6,0),mode='nearest'); _,nn=zip(*[(lambda q:(q[0],np.array(q[1])))(trunk().find_nearest(p.tolist())) for p in P]); nn=nrm(gaussian_filter(np.array(nn),(2,0),mode='nearest')); tt=nrm(np.gradient(P,axis=0)); sd=nrm(np.cross(nn,tt)); L=rrect(.0165,.0062,.0028,3); W_=P[:,None]+sd[:,None]*L[None,:,0:1]+nn[:,None]*L[None,:,1:2]; I.add(Part(W_,'#e0743c','cloth',(0,1),out=W_-P[:,None],paint=lambda c:fz(c)-.12*G(np.minimum(np.abs(c.lb*c.b-.0045),np.abs(c.lb*c.b-.0125)),.0009)).at(np.eye(4),np.diag([-1.,1,1,1]))); return I
def outl(P,n=61,r=.004): b=sg.Polygon(P).buffer(-r).buffer(2*r,quad_segs=6).buffer(-r); l=b.exterior; q=np.array([l.interpolate(t,normalized=True).coords[0] for t in np.linspace(0,1,n)]); q=gaussian_filter(q[:-1],(1.0,0),mode='wrap'); q=np.r_[q,q[:1]]; return q if sg.Polygon(q).exterior.is_ccw is False else q[::-1]
def wing():      # 오른쪽 한 장(가운데가 x=0). 왼쪽은 뒤집어 씀
    I=Item('wing'); s=.00178; f=lambda L:[((x-672)*s,(590-y)*s) for x,y in L]; up=f([(674,588),(682,568),(698,544),(716,525),(736,514),(752,514),(759,525),(757,543),(748,563),(732,579),(712,588),(692,592)]); lo=f([(676,590),(694,590),(714,594),(728,603),(733,615),(729,628),(716,637),(702,635),(690,624),(681,608)]); pt=lambda c:.65+0*c.a
    for P,z,h in ((up,0,.0130),(lo,-.0025,.0120)):
        o=outl(P); c_=np.array(sg.Polygon(P).centroid.coords[0]); I.add(slab(o,h,(0,0,z),'#c4a8ea','clay',.5,cen=tuple(c_),rings=4,plane='xy',dome=.0025,paint=pt)); q=(np.array(P)-c_)*[.62,.60]+c_*[.97,1.0]; oi=outl(q,49)
        for sg_ in (1,-1): I.add(slab(oi,.0050,(0,0,0),'#f3c9de','clay',.45,cen=tuple(q.mean(0)),rings=3,plane='xy',dome=.0012,back=False,paint=pt).at(T(0,0,z+sg_*(h/2+.0012))@(np.eye(4) if sg_>0 else np.diag([1.,1,-1,1]))))
    I.add(ell((0,.002,0),(.0075,.0340,.0085),'#a98ad4','clay',12,14)); return I
def balloon():
    I=Item('balloon'); col='#ea5f5c'; I.add(ell((0,.455,0),(.0780,.0910,.0780),col,'clay',22,30,f=lambda D:1-.10*np.clip(-D[...,1],0,1)**3,paint=lambda c:.64+(plain(c)-.64)*.6+.40*soft(1-np.hypot((c.P[...,0]+.030)/.0110,(c.P[...,1]-.492)/.0190),.5)*(c.P[...,2]>0))); I.add(rev([(.0030,.372),(.0060,.366),(.0040,.361),(.0085,.352),(.0100,.348),(.0070,.3475),(0,.350)],18,'#d9504f','clay',sp=16)); t=np.linspace(0,1,25); I.add(Part(loft(np.stack([.004*np.sin(t*7),.352*t,.003*np.sin(t*5+1)-.0006],-1),circ(.0016,6),(0,0,1),.5),'#fbf7f0','cloth',(0,1),den=.6))
    for s in (1,-1): q=np.linspace(0,2*pi,17); I.add(ring(np.stack([s*(.010+.0095*np.cos(q)),.004+.0050*np.sin(q)*(1+.4*np.cos(q)),.0165+0*q],-1),circ(.0018,6),'#fbf7f0','cloth',(0,0,1)),rod([(0,.003,.0165),(s*.006,-.010,.017),(s*.008,-.022,.016)],.0016,'#fbf7f0','cloth',nr=6,up=(0,0,1)))
    I.add(ell((0,.0035,.0165),(.0038,.0034,.0034),'#fbf7f0','cloth',7,10)); return I
HATS=[sprout,ribbon,party,beret,straw,garland,wool,fishhat,cook,chick,witch,crown]
BACK=[scarf,cape,bag,wing,balloon]
def wears(): return [f() for f in HATS]+[f(k) for f in (glasses,shades) for k in HEADS]+[f() for f in BACK]
def weights(out):      # 망토의 점마다 팔 무게(a)를 더함
    p=f'/home/claude/ch1/co/data/{out}.json'; J=json.load(open(p)); g=J.get('cape')
    if g: V=np.frombuffer(base64.b64decode(g['p']),'<i2').reshape(-1,3)/32767*np.array(g['h'])+np.array(g['c']); g['a']=base64.b64encode(np.round(cape_a(V)*255).astype('u1').tobytes()).decode(); B=json.load(open('/home/claude/ch1/ref2/body_orange.json'))['B']; m=lambda n:np.array(B[n]).reshape(4,4).T; S0=np.eye(4); S0[:3,3]=(0,.5229,.0035); fx=lambda n:S0@np.linalg.inv(m('spine_03'))@m(n); J['fit']={n:[round(float(v),5) for v in fx(n).T.ravel()] for n in ('spine_03','upperarm_l','upperarm_r')}; json.dump(J,open(p,'w'))
if __name__=='__main__':
    q=sys.argv[1] if len(sys.argv)>1 else 'all'; L=wears() if q=='all' else [o for o in wears() if o.name in q.split(',')]; 
    if q=='all': bake(L[:12],'fine_hat',2048,2048,den=1300,ground=False); bake(L[12:],'fine_wear',2048,2048,den=1300,ground=False); weights('fine_wear')
    else: bake(L,'fine_test',2048,2048,den=1300,ground=False); weights('fine_test')
