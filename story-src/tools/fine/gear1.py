# 랜턴 여덟 (받은 그림 4)
from kit import *
W_=lambda x,y:pick('04',x,y)
WOOD='#a9764a'; WOODL='#c99a63'; ROPE='#d3b083'
def rope(pts,r,n,col=ROPE,tw=None,nr=9,closed=False,up=(0,1,.001),**k):      # 꼰 밧줄
    p=spline(pts,n) if n else np.array(pts,float); L=np.linalg.norm(np.diff(p,axis=0),axis=1).sum(); tw=tw or 1/(r*7.5); s=np.linspace(0,L,len(p))[:,None]; a=np.linspace(0,2*pi,nr+1)[None]; rr=r*(.84+.22*np.abs(np.cos(1.5*(a-s*tw*2*pi/3)))); P=loft(p,np.stack([np.cos(a)*rr,np.sin(a)*rr],-1),up,0 if closed else .5)
    def pt(c): q=np.abs(np.cos(1.5*(c.b*2*pi-c.a*L*tw*2*pi/3))); return .62+.10*q-.34*np.exp(-(q/.20)**2)+grain(c,(2,14),.03)
    return Part(P,col,'cloth',(0,1),paint=pt,**k)
def glow(core,edge,pw=1.3,cen=None,R=None):      # 속에서 빛나는 것: 가운데 밝고 가장자리 짙음
    core,edge=[hexc(q) if isinstance(q,str) else np.array(q,float) for q in (core,edge)]
    def f(c):
        d=np.linalg.norm((c.P-A3(*cen))/np.array(R),axis=-1) if cen is not None else np.zeros(c.a.shape); t=np.clip(d,0,1)**pw; return core*(1-t[...,None])+edge*t[...,None]
    return f
ring=lambda R,y,n=33,c=(0,0),k=1:[(c[0]+R*math.cos(q),y,c[1]+R*math.sin(q)*k) for q in np.linspace(0,2*pi,n)]
def flame(c,s=1.): 
    def pt(k): h=(k.P[...,1]-c[1])/(.058*s); return ramp(np.clip(1-h*.75,0,1),[(0,(255,196,92)),(.45,(255,226,140)),(1,(255,250,220))])
    return lathe([(0,0),(.008*s,.004*s),(.0125*s,.014*s),(.0115*s,.026*s),(.0065*s,.042*s),(.0018*s,.055*s),(0,.058*s)],c,10,'#ffe08a','lamp',paint=pt,round_=11)
def l1():
    I=Item('l1'); g='#c4e2e4'; jar=[(0,.006),(.055,.004),(.070,.010),(.078,.024),(.079,.05),(.079,.12),(.076,.140),(.066,.154),(.0605,.161),(.060,.176)]
    I.add(lathe(jar+[(.061,.180),(.0655,.183),(.0675,.189),(.066,.196),(.0605,.198),(.0565,.194),(.0555,.180),(.056,.163),(.062,.152),(.0715,.136),(.0735,.12),(.0735,.045),(.066,.022),(.04,.016),(0,.016)],nr=28,col=g,kind='glass',paint=lambda c:.60+.26*np.exp(-((c.P[...,1]-.190)/.010)**2)+.2*np.exp(-((c.P[...,1]-.012)/.012)**2)))
    def wax(c): h=c.P[...,1]; r=np.hypot(c.P[...,0],c.P[...,2]); w=np.exp(-((r)/.045)**2)*(h>.108)+.55*sm(.05,.118,h); return ramp(np.clip(.35+.65*w,0,1),[(0,(236,212,170)),(.5,(255,238,204)),(1,(255,248,214))])
    I.add(lathe([(0,.017),(.052,.017),(.0565,.021),(.0575,.03),(.0572,.105),(.0555,.112),(.050,.1155),(.040,.114),(.026,.1105),(0,.109)],nr=24,col='#ffeccb',kind='lamp',paint=wax),rod([(0,.105,0),(.001,.118,0),(.004,.127,.001)],.0022,'#4a3a34','clay',nr=6),flame((.003,.119,0)))
    I.add(rope(ring(.0655,.163),.0065,None,closed=True),rope([(-.062,.166,.012),(-.082,.160,.022),(-.100,.135,.026),(-.103,.108,.024),(-.092,.088,.022),(-.080,.092,.018)],.0058,22),ell((-.064,.164,.020),(.011,.010,.010),ROPE,'cloth',6,9)); return I
def l2():
    I=Item('l2'); g='#7ea577'; D=[(0,.004),(.066,.004),(.071,.008),(.073,.016),(.072,.026),(.068,.031),(.062,.033),(.0635,.040),(.062,.052),(.055,.064),(.044,.072),(.040,.078),(.0405,.086),(.0435,.090),(.0435,.095)]
    I.add(lathe(D,nr=26,col=g),lathe([(.0435,.094),(.041,.099),(.036,.101),(.036,.105),(.02,.106),(0,.106)],nr=22,col='#8b8f8c',kind='metal'),lathe([(0,0),(.009,0),(.011,.003),(.011,.009),(.009,.012),(0,.013)],nr=12,col=g).at(T(0,.074,.050,rx=68)))
    I.add(lathe([(.034,.102),(.043,.116),(.0485,.135),(.0485,.155),(.043,.176),(.036,.190)],nr=26,col='#fff0c8',kind='glass'),ell((0,.142,0),(.030,.040,.030),'#ffe9a8','lamp',9,14,paint=glow('#fffbe2','#ffd98a',1.2,(0,.135,0),(.031,.042,.031))),flame((0,.120,0),.9))
    for s in (1,-1): I.add(rod([(s*.0465,.115,0),(s*.030,.128,.041),(0,.146,.0515),(-s*.030,.164,.041),(-s*.0465,.177,0)],.0028,g,'clay',14,7),rod([(s*.0465,.115,0),(s*.030,.128,-.041),(0,.146,-.0515),(-s*.030,.164,-.041),(-s*.0465,.177,0)],.0028,g,'clay',14,7))
    for y in (.109,.184): I.add(rod(ring(.0435 if y<.15 else .042,y,25),.0033,g,'clay',nr=7,cap=0))
    I.add(lathe([(.036,.188),(.044,.189),(.0465,.194),(.0465,.200),(.043,.204),(.0415,.207),(.0415,.232),(.0435,.236),(.0435,.241),(.038,.245),(.036,.248),(.036,.256),(.050,.257),(.0535,.260),(.052,.265),(.040,.272),(.022,.280),(.012,.284),(.013,.290),(.011,.297),(0,.300)],nr=24,col=g))
    for k in range(6): I.add(box((math.sin(k*pi/3+.5)*.0365,.252,math.cos(k*pi/3+.5)*.0365),(.012,.0055,.004),.0018,'#3d4a3e','clay').at(T(0,0,0)) if 0 else ell((math.sin(k*pi/3+.5)*.0355,.252,math.cos(k*pi/3+.5)*.0355),(.009,.0028,.009),'#37433a','clay',5,8))
    I.add(rod([(.050,.040,0),(.066,.060,0),(.079,.090,0),(.080,.140,0),(.079,.190,0),(.073,.215,0),(.060,.226,0),(.040,.226,0)],.0085,g,'clay',22,10,(0,0,1)).at(T(),T(s=(-1,1,1)))); I.add(rod([(-.040,.262,0),(-.048,.285,0),(-.044,.318,0),(-.024,.340,0),(0,.346,0),(.024,.340,0),(.044,.318,0),(.048,.285,0),(.040,.262,0)],.0040,g,'clay',26,8,(0,0,1))); return I
def star_pts(R,r,n=5,a0=pi/2,rnd=.35):
    P=[]; 
    for k in range(n*2): q=a0+k*pi/n; P.append((math.cos(q)*(R if k%2==0 else r),math.sin(q)*(R if k%2==0 else r)))
    p=np.array(P+[P[0]]); s=np.linspace(0,1,len(p)); X=np.stack([np.interp(np.linspace(0,1,401),s,p[:,i]) for i in (0,1)],-1)[:-1]; X=gaussian_filter(X,(400/(2*n)*rnd,0),mode='wrap'); X=np.concatenate([X,X[:1]]); return X[::8]
def cradle(w,z,h,col=WOOD):      # 등을 받치는 나무 받침
    L=[]
    for s in (-1,1): L+=[beam((s*w,.012,-z),(s*w*.62,h,-z*.2),.018,.018,.006,col),beam((s*w,.012,z),(s*w*.62,h,z*.2),.018,.018,.006,col)]
    return L+[beam((-w*.86,h*.52,s*z*.62),(w*.86,h*.52,s*z*.62),.012,.012,.004,col) for s in (-1,1)]
def l3():
    I=Item('l3'); o=star_pts(.150,.084); pt=glow('#fffbdc','#f8c765',1.7,(0,.185,.02),(.135,.135,.10)); I.add(slab(o,.070,(0,.195,0),'#ffdf86','lamp',.62,.018,plane='xy',cen=(0,0),rings=6,paint=pt)); 
    for s in (-1,1): I.add(beam((s*.075,.013,.052),(s*.046,.070,.034),.021,.021,.008,WOOD),beam((s*.075,.013,-.052),(s*.046,.070,-.034),.021,.021,.008,WOOD),beam((s*.050,.064,.040),(s*.050,.064,-.040),.017,.017,.006,WOOD))
    I.add(beam((-.062,.040,.044),(.062,.040,.044),.014,.014,.005,WOOD),beam((-.062,.040,-.044),(.062,.040,-.044),.014,.014,.005,WOOD)); return I
def l4():
    I=Item('l4'); S=[(0,.120,0)]; R1=tone('#d9574f'); DOT=tone('#fbe6cf')
    D=[(a,h) for a,h in ((.35,.62),(1.35,.50),(2.45,.66),(3.5,.48),(4.6,.64),(5.6,.42),(.9,.20),(2.0,.16),(3.0,.22),(4.1,.15),(5.15,.22),(.1,.95),(2.6,.93),(4.9,.97))]
    def cap(c):
        n=nrm((c.P-A3(0,.13,0))/A3(.135,.12,.135)); m=np.zeros(c.a.shape)
        for a,h in D: d=A3(math.sqrt(1-h*h)*math.sin(a),h,math.sqrt(1-h*h)*math.cos(a)); m=np.maximum(m,soft(np.sum(n*d,-1)-math.cos(.155+.03*math.sin(a*7)),.004))
        t=.62+plain(c)-.64+.10*sm(.17,.26,c.P[...,1])-.10*sm(.16,.125,c.P[...,1]); return cat(t,m*(c.P[...,1]>.128),R1,DOT)
    I.add(lathe([(.048,.122),(.095,.113),(.123,.112),(.134,.120),(.1355,.132),(.129,.152),(.114,.178),(.093,.207),(.066,.232),(.034,.247),(0,.251)],nr=34,col=R1,round_=24,paint=cap))
    def under(c): r=np.hypot(c.P[...,0],c.P[...,2]); q=np.abs(np.sin(np.arctan2(c.P[...,0],c.P[...,2])*24)); return ramp(np.clip(.9-.55*sm(.05,.12,r)-.12*(1-q),0,1),[(0,(226,160,110)),(.5,(255,214,150)),(1,(255,242,196))])
    I.add(lathe([(.122,.1125),(.085,.121),(.050,.131),(.03,.136)],nr=30,col='#ffd9a0',kind='lamp',paint=under,flip=None))
    def stem(c): h=c.P[...,1]; a=np.arctan2(c.P[...,0],c.P[...,2]); t=.70+.05*np.sin(a*19+3*np.sin(a*5))*sm(.0,.05,h); w=sm(.055,.135,h)[...,None]; return ramp(t,tone('#efe0c6'))*(1-.6*w)+np.array([255,226,164])*.6*w
    I.add(lathe([(0,.002),(.045,.002),(.058,.010),(.064,.028),(.062,.050),(.055,.080),(.049,.105),(.047,.130),(.05,.140)],nr=26,col='#efe0c6',round_=16,paint=stem)); return I
def l5():
    I=Item('l5'); I.add(lathe([(0,0),(.082,0),(.088,.004),(.090,.012),(.089,.022),(.084,.028),(.075,.030),(0,.031)],nr=30,col=WOOD,kind='wood',paint=lambda c:.60+.05*np.sin(np.hypot(c.P[...,0]-.02,c.P[...,2]+.01)*430)*(c.P[...,1]>.027)-.20*np.exp(-((c.P[...,0]*.5+c.P[...,2]-.02*np.sin(c.P[...,0]*40))/.0016)**2)*(c.P[...,1]>.027)+.02*np.sin(c.P[...,1]*600))
        ,rod([(-.045,.026,0),(-.052,.075,0),(-.070,.135,0),(-.082,.190,0),(-.074,.250,0),(-.045,.300,0),(.000,.328,0),(.045,.332,0)],[.017,.014,.013,.012,.0115,.0115,.0115,.011],WOOD,'wood',26,11,(0,0,1),paint=wood(1.2,5)),rod([(-.078,.170,0),(-.100,.200,0),(-.108,.214,0)],[.011,.009,.008],WOOD,'wood',6,9,(0,0,1)))
    c0=A3(.052,.205); A=np.linspace(.62*pi,2.02*pi,24); X=[]      # 초승달
    for k,q in enumerate(A): w=.043*np.sin((k/23)*pi)**.95+.0022; X.append((c0[0]+.073*math.cos(q)-.0,c0[1]+.073*math.sin(q),w))
    p=np.array([(x,y,0) for x,y,_ in X]); r=np.array([w for *_,w in X]); L=circ(1,14)[None]*r[:,None,None]*np.array([1,.72]); I.add(Part(loft(p,L,(0,0,1),.7),'#ffdb7c','lamp',(0,1),paint=lambda c:glow('#fff8d2','#f7c45f',1.4,(.052-.055,.185,0),(.085,.085,.05))(c)))
    for q,(x,y) in enumerate(((.020,.318),(.018,.296))): I.add(rod([(x+.012*math.cos(a)*(1 if q==0 else .3),y+.013*math.sin(a),.012*math.cos(a)*(.25 if q==0 else 1)) for a in np.linspace(0,2*pi,15)],.0035,'#c08a4e','metal',nr=6,cap=0))
    I.parts[-2].at(T(0,.012,0)); return I
def l6():
    I=Item('l6'); c0=(0,.185,0); B='#b98a52'; prof=[(.045,.100),(.070,.113),(.090,.135),(.101,.160),(.1045,.185),(.101,.210),(.090,.235),(.070,.257),(.045,.270)]
    def pap(c):
        h=c.P[...,1]; a=np.arctan2(c.P[...,0],c.P[...,2]); y=np.exp(-((((h-.100)/.0243+.5)%1-.5)/.055)**2); v=np.exp(-((((a/(2*pi)*12))%1-.5)/.022)**2); g=np.exp(-(((h-.180)/.060)**2)); t=np.clip(.10+.90*g,0,1); q=ramp(t,[(0,(232,120,104)),(.5,(250,160,132)),(1,(255,208,160))]); return q*(1-.20*np.maximum(y,v*.8)[...,None])
    I.add(lathe(prof,nr=30,col='#f79a86',kind='lamp',round_=26,paint=pap,bump=lambda a,s:1+.010*np.abs(np.cos(s*pi*7))-.005))
    for y,r in ((.272,.047),(.100,.047)): I.add(lathe([(r-.008,y-.008),(r,y-.009),(r+.003,y-.005),(r+.003,y+.007),(r,y+.011),(r-.007,y+.011),(r-.009,y+.006),(r-.009,y-.005)],nr=26,col=B,kind='wood',flip=None))
    I.add(rod([(-.040,.280,0),(-.042,.305,0),(-.028,.330,0),(0,.340,0),(.028,.330,0),(.042,.305,0),(.040,.280,0)],.0055,B,'wood',18,9,(0,0,1)))
    P=[(sx*.055,.0,sz*.055) for sx,sz in ((1,1),(1,-1),(-1,-1),(-1,1))]
    for x,_,z in P: I.add(rod([(x,.005,z),(x*.62,.094,z*.62)],.0075,B,'wood',nr=9))
    for i in range(4): a,b=P[i],P[(i+1)%4]; f=lambda p:(p[0]*.86,.036,p[2]*.86); I.add(rod([f(a),f(b)],.0055,B,'wood',nr=8)); I.add(rope([(a[0]*.86+.009*math.cos(q),.036+.004*math.sin(q*2),a[2]*.86+.009*math.sin(q)) for q in np.linspace(0,2*pi,11)],.0035,None,closed=True,nr=6))
    return I
def fishbody(L,Hh,W,n=26,nr=18,tail=.16):      # 물고기 몸: 앞(머리)이 -x
    s=np.linspace(0,1,n); prof=np.interp(s,[0,.04,.12,.28,.45,.65,.82,.94,1],[.10,.36,.66,.94,1,.84,.52,.27,tail]); prof=gaussian_filter(prof,1.0,mode='nearest'); p=np.stack([(s-.5)*L,0*s,0*s],-1); a=np.linspace(0,2*pi,nr+1); L_=np.stack([np.cos(a)*W/2,np.sin(a)*Hh/2],-1)[None]*prof[:,None,None]; return Part(loft(p,L_,(0,1,0),.7),'#fff',wrap=(0,1)),prof
def fin(pts,th,M,col,kind='clay',ribs=4,cen=None,rib_c=None,**k):     # 결이 있는 지느러미
    o=poly(pts,30); q=np.array(cen or o[:-1].mean(0)); rc=np.array(rib_c if rib_c is not None else pts[0],float)
    def pt(c): d=c.P[...,:2]-rc if not hasattr(pt,'z') else c.P[...,:2]-rc; a=np.arctan2(d[...,1],d[...,0]); m=pt.am; r=np.linalg.norm(d,axis=-1); v=np.abs(((a-m[0])/(m[1]-m[0])*ribs)%1-.5); return .64-.26*np.exp(-((.5-v)/.075)**2)*sm(.25,.45,r/pt.R)+(plain(c)-.64)
    d=o-rc; a=np.arctan2(d[:,1],d[:,0]); rr=np.linalg.norm(d,axis=1); k0=rr>rr.max()*.4; pt.am=(a[k0].min()-.02,a[k0].max()+.02); pt.R=rr.max(); s=slab(o,th,(0,0,0),col,kind,.9,0,cen=q,rings=4,plane='xy',paint=pt,**k); return s.at(*(M if isinstance(M,list) else [M]))
def l7():
    I=Item('l7'); teal=tone(W_(760,545)); b,pr=fishbody(.235,.135,.120); b.kind='lamp'; Y=.146
    def pt(c): 
        x=c.P[...,0]; g=np.clip(np.linalg.norm((c.P-A3(.02,.0,0))/A3(.125,.072,.066),axis=-1),0,1)**1.8; q=np.array([255,246,196])*(1-g[...,None])+np.array([246,198,98])*g[...,None]
        for px,py in ((.030,.030),(.052,.012),(.012,.040),(.070,.026)): q=q+(np.array([255,253,232])-q)*np.exp(-(((x-px)**2+(c.P[...,1]-py)**2)/.007**2))[...,None]*.8
        return q
    b.paint=pt; I.add(b.at(T(0,Y,0))); h,_=fishbody(.235,.139,.124); P=h.P; e=-.030; keep=P[:,:,0].mean(1)<e+.012; Q=P[keep]; x=Q[...,0]+.016*(1-(Q[...,1]/.07)**2)*sm(-.075,-.02,Q[...,0]); Q=np.stack([x,Q[...,1],Q[...,2]],-1); last=Q[-1]; ce=last.mean(0); Q=np.concatenate([Q,(ce+(last-ce)*.985+A3(.004,0,0))[None],(ce+(last-ce)*.94+A3(.003,0,0))[None]])
    def hd(c):
        t=.62+(plain(c)-.64)+.05*np.clip(c.P[...,1]/.06,-1,1); r=ramp(t,teal); bl=np.exp(-(((c.P[...,0]+.060)**2+(c.P[...,1]+.022)**2)/.013**2))[...,None]*.35*(np.abs(c.P[...,2])>.02)[...,None]; r=r*(1-bl)+np.array([240,150,130])*bl
        m=np.exp(-(((c.P[...,1]+.020+.10*np.maximum(0,(c.P[...,0]+.117))-(np.abs(c.P[...,2])>9)*0)/.0018))**2)*(c.P[...,0]<-.093); return r*(1-.6*m[...,None])
    I.add(Part(Q,teal,'clay',(0,1),paint=hd,out=Q-A3(-.03,0,0)).at(T(0,Y,0)))
    for s in (1,-1): I.add(ell((-.068,Y+.014,s*.0505),(.0095,.0105,.006),'#2b3438','clay',7,12),ell((-.071,Y+.018,s*.0560),(.0027,.0027,.0017),'#ffffff','lamp',4,8,paint=lambda c:np.full(c.a.shape+(3,),255.)))
    F=W_(815,470); I.add(fin([(-.050,0),(-.035,.030),(-.008,.042),(.022,.036),(.045,.018),(.060,.004),(.02,-.004)],.012,T(.0,Y+.062,0),F,rib_c=(.0,-.05),ribs=6),fin([(0,0),(.030,.028),(.058,.060),(.072,.055),(.066,.020),(.062,.0),(.068,-.025),(.070,-.052),(.055,-.056),(.028,-.028)],.013,T(.108,Y+.006,0),F,rib_c=(-.01,0),ribs=6))
    I.add(fin([(0,0),(.016,.016),(.040,.018),(.048,.004),(.040,-.014),(.016,-.016)],.010,[T(.0,Y-.024,.060,ry=-24,rz=-10),T(.0,Y-.024,-.060,ry=24,rz=-10)],F,rib_c=(-.004,0),ribs=4)); 
    for x in (-.048,.062): I.add(slab(np.array([(z*.98,y) for z,y in rrect(.120,.070,.016)*1.0+np.array([0,0])]),.020,(0,0,0),WOOD,'wood',.35,plane='xy',cen=(0,0),top=None).at(T(x,.036,0,ry=90)))
    I.add(beam((-.05,.044,.046),(.064,.044,.046),.016,.016,.005,WOOD),beam((-.05,.044,-.046),(.064,.044,-.046),.016,.016,.005,WOOD)); return I
def l8():
    I=Item('l8'); X=.545
    post=lathe([(0,0),(.030,0),(.034,.004),(.035,.010),(.0335,.10),(.0335,.44),(.034,.535),(.032,.541),(.027,.543),(0,.544)],nr=16,col=WOOD,kind='wood',bump=lambda a,s:1+.018*np.sin(a*3+s*5)+.012*np.sin(a*5-s*3),paint=lambda c:np.where(c.P[...,1]>.5415,.74-.10*(np.sin(np.hypot(c.P[...,0],c.P[...,2])*900)>.3),.60+.05*np.sin(np.arctan2(c.P[...,0],c.P[...,2])*7+np.sin(c.P[...,1]*22)*1.4)-.20*np.exp(-(np.sin(np.arctan2(c.P[...,0],c.P[...,2])*2.5+np.sin(c.P[...,1]*9)*.8+1)/.07)**2)))
    I.add(post.at(T(-X),T(X))); 
    for y in (.478,.491): I.add(rope(ring(.037,y,23),.0062,None,closed=True,nr=7).at(T(-X),T(X)))
    y=lambda x:.485-.155*(1-(x/X)**2); xs=np.linspace(-X,X,30); I.add(rod([(x*.985,y(x),.036*(1 if abs(x)>X*.96 else .4)) for x in xs],.0042,'#7a5638','cloth',nr=6))
    b=[lathe([(0,0),(.010,0),(.0115,.003),(.0115,.018),(.009,.022),(.004,.024),(.0035,.034),(0,.035)],nr=10,col='#6f4c34'),lathe([(0,-.040),(.010,-.037),(.0175,-.028),(.0195,-.017),(.0165,-.006),(.011,.001),(.0,.002)],nr=14,col='#ffe9a0',kind='lamp',round_=11,paint=lambda c:ramp(np.clip(1-np.hypot(c.P[...,0],c.P[...,2])/.022+.25,0,1),[(0,(250,200,104)),(.5,(255,232,150)),(1,(255,250,214))]))]
    M=[T(x,y(x)-.034,.014) for x in np.linspace(-.42,.42,7)]; I.add(*[p.at(*M) for p in b]); return I
LAMPS=[l1,l2,l3,l4,l5,l6,l7,l8]
