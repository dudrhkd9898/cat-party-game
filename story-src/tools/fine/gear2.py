# 깔개와 방석(받은 그림 5), 침낭과 침대(7)
from gear1 import *
P5=lambda x,y:pick('05',x,y); P7=lambda x,y:pick('07',x,y); CREAM='#f3e7d0'; OAK='#c08a57'
rr2=lambda w,d,r,n=8:np.array(rrect(w,d,r,n))
seam=lambda d,w=.0016,k=.30:-k*np.exp(-(d/w)**2)-.10*np.exp(-(d/(w*4))**2)      # 박음질 골
def rim(c,y0=0.):      # 두 겹 천의 옆 이음선
    return -.26*np.exp(-((c.P[...,1]-y0)/.0012)**2)
def flat(I,o,h,y,col,paint,kind='cloth',**k): I.add(slab(o,h,(0,y,0),col,kind,.75,**{'paint':paint,**k})); return I
def r1():
    I=Item('r1'); W,D=.74,.68; A,B=tone('#e88f86'),tone(CREAM); o=rr2(W,D,.045); F=felt()
    def pt(c): s=(c.P[...,0]/W+.5)*7; m=soft((np.floor(np.clip(s,0,6.99))%2)*2-1.,.01); e=np.abs(s-np.round(s))*W/7; t=F(c)+rim(c,-.0015)-.05*np.exp(-(e/.004)**2)*(s>.5)*(s<6.5); return cat(t,m,A,B)
    flat(I,o,.017,.009,A,pt); ts=lambda col:[lathe([(0,-.001),(.0072,.000),(.0066,.012),(.0050,.026),(.0044,.030),(.0066,.0335),(.0062,.040),(.003,.043),(0,.043)],nr=7,col=col,kind='cloth',paint=lambda c:.60+.10*np.sin(np.arctan2(c.P[...,0],c.P[...,2])*5)-.25*np.exp(-((c.P[...,1]-.0305)/.0016)**2),ao=.3)]
    r=np.random.default_rng(3); X=np.linspace(-W/2+.022,W/2-.022,28); 
    for col,k in ((A,0),(B,1)): M=[T(x,.0095,s*(D/2+.036),rx=-s*90,ry=0 if s>0 else 0)@T(rz=r.uniform(-7,7)) for s in (1,-1) for x in X if int((x/W+.5)*7)%2==k]; I.add(*[p.at(*M) for p in ts(col)])
    return I
def r2():
    I=Item('r2'); R=.39; A,B=tone('#79aeda'),tone(CREAM); o=circ(R,52); F=felt()
    def pt(c): r=np.hypot(c.P[...,0],c.P[...,2])/R; m=soft(r-.655,.012)*soft(.815-r,.012); return cat(F(c)+rim(c,-.0015)+seam((r-.655)*R,.0013,.12)+seam((r-.815)*R,.0013,.12),m,A,B)
    return flat(I,o,.018,.0095,A,pt)
FB=[(-.50,.02),(-.44,.13),(-.33,.23),(-.17,.285),(.0,.275),(.15,.215),(.27,.13),(.335,.075),(.34,-.055),(.26,-.12),(.12,-.205),(-.05,-.255),(-.22,-.25),(-.36,-.19),(-.455,-.095)]
FT=[(.0,.045),(.07,.10),(.15,.185),(.205,.175),(.195,.09),(.170,.015),(.198,-.07),(.200,-.155),(.140,-.165),(.06,-.095),(.0,-.045)]
FD=[(-.13,.0),(-.09,.085),(-.02,.115),(.07,.095),(.15,.05),(.185,.0),(.05,-.02)]; FV=[(0,0),(.02,-.06),(.075,-.085),(.11,-.05),(.10,.01),(.05,.03)]; FP=[(0,0),(.035,.045),(.095,.055),(.115,.0),(.085,-.055),(.025,-.045)]
def flatfish(I,k,h,col,dome,puff=0,y0=0):      # 납작한 물고기(깔개와 방석)
    F=felt(.026); R=tone(col); S=lambda P:[(x*k,y*k) for x,y in P]; 
    def pt(c): x,y=c.P[...,0]/k,-c.P[...,2]/k; t=F(c)+rim(c,-.0015); up=(c.P[...,1]>0); t=t+up*seam((np.hypot(x+.50,y-.00)-.235)*k*(np.abs(y)<.22)+9*(np.abs(y)>=.215),.0020 if k<.6 else .0028,.40); return t+up*seam(np.where((x<-.425)&(x>-.51),(y+.035-.5*np.maximum(0,x+.50)),9)*k,.0022,.45)
    fins=lambda p,M,rc,r=5,z=0:Part  # 자리 맞춤
    def fn(p,x,y,rc,r=5,ry=0,hh=.92,up=0,kk=1): q=fin([(a*k*kk,b*k*kk) for a,b in p],h*hh,T(x*k,y0+h*hh/2+up,-y*k)@T(rx=-90)@T(rz=ry),R,'cloth',ribs=r,rib_c=(rc[0]*k,rc[1]*k)); I.add(q)
    fn(FT,.315,.01,(-.12,0),6); fn(FD,-.09,.245,(.03,-.22),6); fn(FV,-.17,-.215,(.03,.10),4); fn(FV,.10,-.165,(.03,.10),4,18,kk=.85)
    I.add(slab(poly(S(FB),46),h,(0,y0+h/2+.0005,0),R,'cloth',.75 if not puff else .95,dome,cen=(-.08*k,.0),rings=4 if puff else 3,paint=pt)); Y=lambda x,y:y0+h+dome*max(0,1-((x+.08)/.42)**2-(y/.27)**2)
    fn(FP,-.12,-.035,(-.10,0),4,-8,.7,Y(-.06,-.03)-y0-h*.30); e=(-.365,.075); I.add(ell((e[0]*k,Y(*e)-.001*0,-e[1]*k),(.027*k,.010*k+.001,.027*k),R,'cloth',6,14,paint=lambda c:np.full(c.a.shape,.30)+.05*c.N[...,1])); return I
def r3(): return flatfish(Item('r3'),1.10,.019,'#ee9850',.002)
def around(cs,n=72,sm_=.012):      # 동그라미를 모아 만든 구름 테두리
    from shapely.geometry import Point; from shapely.ops import unary_union; g=unary_union([Point(x,y).buffer(r,40) for x,y,r in cs]).buffer(-sm_,16).buffer(sm_*2,16).buffer(-sm_,16); e=np.array(g.exterior.coords); a=np.arctan2(e[:,1],e[:,0]); o=np.argsort(a); t=np.linspace(-pi,pi,n+1); r=np.interp(t,a[o],np.hypot(e[:,0],e[:,1])[o],period=2*pi); return np.stack([np.cos(t)*r,np.sin(t)*r],-1)
def cloudline(n,a,b,k=.16): t=np.linspace(0,2*pi,n*8+1); r=1+k*(np.abs(np.sin(t*n/2))-.62); return np.stack([a*np.cos(t)*r,b*np.sin(t)*r],-1)
def r4():
    I=Item('r4'); o=around([(-.385,-.01,.185),(-.235,.150,.175),(.0,.175,.200),(.235,.135,.170),(.395,-.01,.180),(.215,-.165,.165),(-.02,-.185,.170),(-.235,-.150,.165),(0,0,.27),(-.2,0,.2),(.2,0,.2)]); F=felt(.04); return flat(I,o,.022,.0115,'#f4eee3',lambda c:F(c)+rim(c,-.002)+.02,dome=.004,rings=4)
def r5():
    I=Item('r5'); W=.78; K=[tone(q) for q in ('#e69aa4','#93d4bb','#f1d27a','#f0bdc0','#7eaedb','#f3b8a0','#a98fd0','#f3ead6','#e5837b')]; F=felt()
    def pt(c):
        u,v=(c.P[...,0]/W+.5)*3,(c.P[...,2]/W+.5)*3; i,j=np.clip(np.floor(u),0,2).astype(int),np.clip(np.floor(v),0,2).astype(int); t=F(c)+rim(c,-.002); du,dv=[(np.abs(q-np.round(q))*W/3+9*((np.round(q)<1)|(np.round(q)>2))) for q in (u,v)]; up=c.P[...,1]>-.003; t=t+up*(seam(du,.0020,.34)+seam(dv,.0020,.34)); puff_=.05*np.sin(np.clip(u%1,0,1)*pi)*np.sin(np.clip(v%1,0,1)*pi); st=lambda d,s:-.30*np.exp(-((d-.0065)/.0012)**2)*(np.sin(s*2*pi/.020)>.1); t=t+up*(puff_+st(du,c.P[...,2])+st(dv,c.P[...,0])); C_=np.stack([ramp(t,q) for q in K]); return np.take_along_axis(C_,(j*3+i)[None,...,None],0)[0]
    return flat(I,rr2(W,W,.05),.020,.0105,K[0],pt)
def r6():
    I=Item('r6'); R=tone('#f2cf78'); o=[(0,.002),(.10,.002),(.150,.010),(.174,.026),(.181,.046),(.176,.066),(.158,.082),(.120,.092),(.06,.096),(0,.097)]
    wr=lambda a,s:1+.009*np.sin(a*19+1.2*np.sin(a*3))*sm(.12,.32,s)*(1-sm(.62,.86,s))
    def pt(c): a=np.arctan2(c.P[...,0],c.P[...,2]); h=c.P[...,1]; w=np.sin(a*19+1.2*np.sin(a*3))*sm(.012,.03,h)*(1-sm(.070,.088,h)); return felt(.024)(c)+.075*w+seam(h-.043-.0012*np.sin(a*9),.0016,.42)
    I.add(lathe(o,nr=48,col=R,kind='cloth',round_=20,bump=wr,paint=pt)); pad=lambda c:felt(.02)(c)+.03-.16*(1-sm(.0,.45,c.N[...,1]))
    I.add(slab(poly([(0,.034),(.030,.026),(.058,-.006),(.064,-.034),(.044,-.050),(.018,-.042),(0,-.038),(-.018,-.042),(-.044,-.050),(-.064,-.034),(-.058,-.006),(-.030,.026)],36),.012,(0,.0965,.022),R,'cloth',.9,.006,paint=pad)); 
    for x,z in ((-.080,.030),(-.036,-.030-.030),(.036,-.060),(.080,.030-.0)): I.add(ell((x*.95,.093 if abs(x)>.05 else .0945,(-.028 if abs(x)>.05 else -.062)),(.0225,.0125,.028),R,'cloth',8,16,paint=pad))
    return I
def pillow(w,d,h,c,col,M=None,n=8,tuft=None,ear=.07,kind='cloth',paint=None):      # 귀가 살짝 나온 베개
    u=np.sin(np.linspace(-1,1,2*n+1)*pi/2); U,V=np.meshgrid(u,u,indexing='ij'); f=lambda a,b:a*(1-ear*(1-b*b)*.9)*.5; X=f(U,V)*w; Z=f(V,U)*d; t=np.clip((1-U**2)*(1-V**2),0,1)**.40; Yt=h*.5*t; 
    if tuft is not None: Yt=Yt+tuft(X,Z)
    top=np.stack([X,Yt,Z],-1); bot=np.stack([X,-h*.5*t*.9,Z],-1); out=[np.zeros(top.shape) for _ in (0,1)]; out[0][...,1]=1; out[1][...,1]=-1; e=lambda c:np.minimum(1-np.abs(c.a*2-1),1-np.abs(c.b*2-1)); F=felt(.024); pt=paint or (lambda c:F(c)-.24*np.exp(-(e(c)/.020)**2)+.05*np.exp(-((e(c)-.07)/.04)**2)); return [Part(top,col,kind,out=out[0],paint=pt).at(M if M is not None else T(*c)),Part(bot,col,kind,out=out[1],paint=pt).at(M if M is not None else T(*c))]
def r7():
    I=Item('r7'); R=tone('#bb9bdb'); rad=lambda X,Z:np.hypot(X,Z)
    def tf(X,Z): r=rad(X,Z); a=np.arctan2(Z,X); return -.030*np.exp(-(r/.026)**2)-.011*np.exp(-(r/.085)**2)*(1+.9*np.cos(a*8))
    def pt(c): x,z=c.P[...,0],c.P[...,2]; r=rad(x,z); a=np.arctan2(z,x); cr=np.abs(np.sin(a*4+.4*np.sin(r*30))); e=np.minimum(1-np.abs(c.a*2-1),1-np.abs(c.b*2-1)); up=c.N[...,1]>0; return felt(.022)(c)-.24*np.exp(-(e/.018)**2)-up*(.26*np.exp(-(cr/.16)**2)*sm(.115,.03,r)*sm(.008,.026,r)+.10*np.exp(-(r/.028)**2))+.05*up*cr*np.exp(-((r-.07)/.03)**2)
    I.add(pillow(.335,.335,.108,(0,.052,0),R,tuft=tf,n=14,ear=.07,paint=pt),ell((0,.0785,0),(.021,.010,.021),R,'cloth',7,16)); return I
def r8():
    I=Item('r8'); R=tone('#96d3be'); b,_=fishbody(.300,.200,.098,n=24,nr=22); F=felt(.02); b.kind='cloth'; b.col=R; Y=.050
    def pt(c): x,y=c.P[...,0],c.P[...,1]; up=c.P[...,2]>0; return F(c)+seam(c.P[...,2]*(np.abs(c.P[...,2])<.02)+9*(np.abs(c.P[...,2])>=.02),.0016,.32)+up*(seam((np.hypot(x+.150,y)-.082)*(np.abs(y)<.072)+9*(np.abs(y)>=.072),.0018,.34)+seam(np.where(x<-.112,y+.022-.35*np.maximum(0,x+.150),9),.0016,.36))
    b.paint=pt; L=T(0,Y,0,rx=-90); I.add(b.at(L)); fl=lambda P,th,x,y,z,rc,r,ry=0,k=.35: fin([(a*k,q*k) for a,q in P],th,T(x,Y+z,-y,rx=-90)@T(rz=ry),R,'cloth',ribs=r,rib_c=(rc[0]*k,rc[1]*k))
    I.add(fl(FT,.022,.132,.004,0,(-.12,0),6),fl(FD,.020,-.020,.086,0,(.03,-.22),6),fl(FV,.018,-.050,-.074,0,(.03,.10),4),fl(FV,.018,.045,-.060,0,(.03,.10),4,18,.30),fl(FP,.013,-.028,-.012,.0465,(-.10,0),4,-8)); I.add(ell((-.100,Y+.0295,-.028),(.0095,.0050,.0095),R,'cloth',6,14,paint=lambda c:np.full(c.a.shape,.26)+.06*c.N[...,1])); return I
# ── 침낭과 침대: 머리맡이 뒤(-z) ──
def quilt(w,z0,z1,h,yb,col,nz=22,nx=15,ridge=0,drop=.02,paint=None,edge=None,t=.012,crown=.35,den=.7):      # 몸을 덮는 이불. z0 발치 → z1 머리 쪽
    s=np.linspace(-1,1,nx); X=np.sign(s)*(1-(1-np.abs(s))**1.35)*w/2; g=np.linspace(0,1,nz); P=[]
    for a in g:
        ze=(edge(X) if edge is not None else 0*X)+z1; Z=z0+(ze-z0)*a; q=np.abs(s); top=h*(1-crown*q**2.4); e=sm(1.0,.80,q); foot_=1-(1-min(1,a/.10))**2; Y=yb+(top-0)*(.10+.90*e**.8)*(.25+.75*foot_)+ridge*np.cos((Z-z0)/.115*2*pi)*e; Y=np.where(q>.93,yb-drop*(q-.93)/.07+top*.10,Y); P.append(np.stack([X,Y,Z],-1))
    P=np.stack(P); return thick(P[:, ::1],t,col,'cloth',paint=paint or felt(.02),den=den)
def bagbase(w,d,h,col,y=0,r=.10,**k): F=felt(.018); return slab(rr2(w,d,r,7),h,(0,y+h/2,0),col,'cloth',1.0,.004,cen=(0,0),paint=k.pop('paint',lambda c:F(c)+seam(c.P[...,1],.0018,.36)),**k)
def cover(o,h,y,col,dome=.018,ridge=0,paint=None): 
    tp=(lambda X,Z:ridge*np.cos((-Z-.33)/.115*2*pi)*np.clip(1-(np.abs(X)/.165)**4,0,1)) if ridge else None; return slab(o,h,(0,y,0),col,'cloth',.96,dome,cen=(0,-.12),rings=9,top=tp,paint=paint)
def b1():
    I=Item('b1'); G='#7ba95c'; W,D=.335,.74; I.add(bagbase(W,D,.056,G)); I.add(slab(rr2(W-.035,.36,.07,6),.022,(0,.061,-.165),CREAM,'cloth',.9,.004,paint=lambda c:felt(.03)(c)+.02*np.sin(c.P[...,0]*70+2*np.sin(c.P[...,2]*30)))); F=felt(.018)
    def pt(c): z=c.P[...,2]; r=np.cos((z-.33)/.115*2*pi); up=c.N[...,1]>.15; return F(c)+(.05*r-.20*np.exp(-((1+r)/.07)**2))*up+seam(c.P[...,1]-.073,.0018,.30)
    o=poly([(-.168,-.27),(-.150,-.345),(-.08,-.368),(.08,-.368),(.150,-.345),(.168,-.27),(.168,-.05),(.160,.030),(.09,.085),(.0,.145),(-.09,.150),(-.150,.125),(-.168,.05)],56); I.add(cover(o,.062,.084,G,.016,.0045,pt))
    I.add(slab(poly([(.150,-.020),(.158,.075),(.120,.155),(.045,.165),(.0,.130),(.05,.060)],32),.024,(0,.098,0),CREAM,'cloth',1.,.010,paint=lambda c:felt(.03)(c)).at(T(0,0,0,rz=-6)),rod([(.158,.076,.030),(.125,.1185,-.030),(.070,.133,-.075),(.012,.136,-.128),(-.030,.126,-.150)],.0095,G,'cloth',20,9,paint=F))
    I.add(rod([(.112*math.cos(q),.062+.026*math.sin(q),.3685) for q in np.linspace(0,2*pi,25)],.0115,G,'cloth',nr=9,cap=0,up=(0,0,1),paint=F),ell((0,.062,.364),(.106,.021,.010),CREAM,'cloth',8,18,paint=lambda c:felt(.03)(c)-.22+.30*np.clip((c.P[...,1]-.052)/.03,0,1)))
    I.add(pillow(.215,.140,.075,(0,.106,-.275),CREAM)); return I
def b2():
    I=Item('b2'); R,Cr=tone('#e58d88'),tone(CREAM); W,D=.335,.74; I.add(bagbase(W,D,.056,R)); F=felt(.02)
    def pt(c): s=(c.P[...,2]-.300)/-.078; m=soft((np.floor(np.clip(s+1,0,9))%2)*2-1.,.01); e=np.abs(s-np.round(s))*.078; up=c.N[...,1]>-.2; return cat(F(c)-.06*np.exp(-(e/.004)**2)+.05*np.sin((s%1)*pi)+seam(c.P[...,1]-.074,.0018,.30)*up,m,R,Cr)
    o=rr2(W+.004,.500,.095,7); I.add(cover(o-np.array([0,.122]),.064,.085,R,.018,0,pt)); I.add(slab(rr2(W+.022,.082,.036,6),.070,(0,.085,-.128),Cr,'cloth',.9,.020,paint=F,top=lambda X,Z:-.020*(np.abs(X)/.178)**2.6))
    I.add(lathe([(.012,.0),(.050,.0),(.075,.010),(.084,.026),(.078,.044),(.056,.054),(.030,.048),(.012,.034),(0,.030)],(0,.066,-.268),30,CREAM,'cloth',round_=16,bump=lambda a,s:1+.012*np.sin(a*9),paint=lambda c:felt(.024)(c)+.05*np.sin(np.arctan2(c.P[...,0],c.P[...,2])*9))); return I
def b3():
    I=Item('b3'); O='#ea8c42'; F=plain; z=np.array([.44,.43,.40,.33,.22,.10,-.02,-.12,-.21,-.28,-.32,-.335]); r=np.array([.006,.030,.050,.078,.108,.136,.156,.166,.164,.142,.100,.050]); q=np.linspace(0,1,34); zz=np.interp(q,np.linspace(0,1,12),z); rr=gaussian_filter(np.interp(q,np.linspace(0,1,12),r),1.2,mode='nearest'); g=1-.030*np.exp(-((((zz+.02*0)/.105)%1-.5)/.07)**2); p=np.stack([0*zz,.0+rr*.60,zz],-1); L=circ(1,26)[None]*rr[:,None,None]*np.array([1,.62]); 
    def pt(c): a=c.j/26*2*pi; z_=c.P[...,2]; k=((z_/.105+.18*np.sin(a*2+z_*9))%1)-.5; m=np.exp(-(k/.035)**2)*sm(-.3,.4,np.sin(a*1.0+np.floor(z_/.105)*2.4)); return .63+(F(c)-.64)-.26*m+.05*np.exp(-((k-.09)/.06)**2)
    I.add(Part(loft(p,L*g[:,None,None],(0,1,.001),.5),O,'cloth',(0,1),paint=pt)); y=.176; ov=[(.092*math.cos(a),0,.108*math.sin(a)) for a in np.linspace(0,2*pi,29)]; Y=lambda x,zz_:float(np.interp(-(zz_-.165),-z[::1],r*.62*2))*0+.0
    top=lambda x,zq:(lambda R:R*.60+R*.62*math.sqrt(max(0,1-(x/R)**2)))(float(np.interp(-zq,-z,r))); cz=-.150; I.add(rod([(x,top(x,q_+cz)+.001,q_+cz) for x,_,q_ in ov],.0165,CREAM,'cloth',nr=10,cap=0,paint=felt(.03))); I.add(slab(np.array([(x*.96,-q_*.96) for x,_,q_ in ov]),.006,(0,0,0),CREAM,'cloth',1.,top=lambda X,Yy:np.vectorize(top)(X,-Yy+cz)+.001,paint=lambda c:felt(.03)(c)+.02-.66*np.clip(1-(c.P[...,0]/.084)**2-((c.P[...,2]+.012)/.098)**2,0,1)**.55).at(T(0,0,cz)))
    I.add(slab(poly([(-.085,.0),(-.03,.028),(.05,.020),(.088,-.018),(.045,-.075),(-.02,-.098),(-.075,-.055)],30),.016,(0,.197,-.070),CREAM,'cloth',1.,.012,paint=felt(.03)).at(T(0,.0,0,rx=6)))
    lf=lambda:Part(loft(np.stack([0*(t_:=np.linspace(0,1,12)),t_*.185,0*t_],-1),circ(1,12)[None]*(.010+.042*np.sin(np.clip(t_*1.05-.05,0,1)**1.25*pi)**.8)[:,None,None]*np.array([1,.46]),(0,0,1),.9),'#7fae5f','cloth',(0,1),paint=lambda c:.62+(plain(c)-.64)-.28*np.exp(-(c.P[...,0]/.0028)**2)*(c.P[...,1]>.03)*(c.P[...,1]<.14))
    I.add(lf().at(T(0,.10,-.325,rx=-62),T(.02,.095,-.32,rx=-70,rz=0,ry=-46),T(-.02,.095,-.32,rx=-70,ry=46))); return I
def b4():
    I=Item('b4'); B='#8fb9d6'; I.add(box((0,.021,0),(.80,.042,.30),.016,OAK,paint=wood(1.,9))); 
    for s in (-1,1): I.add(*[beam((s*.300,.036,zz),(s*.352,.340,zz),.042,.042,.013,OAK,paint=wood(1.,3)) for zz in (0,)],ell((s*.353,.345,0),(.0225,.016,.0225),OAK,'wood',6,12))
    n=21; xs=np.linspace(-.262,.262,n); y=lambda x:.292-.150*(1-(x/.262)**2); W=np.linspace(-1,1,9); P=np.stack([np.stack([np.full(9,x),y(x)+.030*np.abs(W)**2.2*(1-(x/.262)**2),W*.125*(1-.16*(1-(x/.262)**2))],-1) for x in xs]); F=felt(.016); I.add(thick(P,.009,B,'cloth',paint=lambda c:F(c)+.05*np.sin(c.P[...,2]*90+6*c.P[...,0])*np.abs(c.P[...,0]/.26)**2-.0))
    for s in (-1,1): I.add(rod([(s*.266,.294,-.140),(s*.266,.294,.140)],.0125,OAK,'wood',nr=10),*[ell((s*.266,.294,zz),(.018,.018,.018),OAK,'wood',7,12) for zz in (-.140,.140)],rod([(s*.265,.296,-.116),(s*.267,.294,0),(s*.265,.296,.116)],.0205,B,'cloth',7,10,paint=F),*[rope([(s*.268,.298,zz),(s*.310,.312,zz*.45),(s*.345,.316,zz*.08)],.0055,10,'#efe2c8') for zz in (-.128,.128)],rope([(s*.3445+.029*math.cos(q),.314,.029*math.sin(q)) for q in np.linspace(0,2*pi,17)],.0055,None,'#efe2c8',closed=True,nr=6))
    return I
def bedframe(I,W=.76,D=.80,crown=False,H=.40):
    X,Z=W/2-.028,D/2-.028
    post=lambda h:beam((0,.0,0),(0,h,0),.056,.056,.014,OAK,up=(0,0,1),paint=wood(1.,4)); 
    if not crown: I.add(post(H).at(T(-X,0,-Z),T(X,0,-Z)),post(.215).at(T(-X,0,Z),T(X,0,Z)))
    I.add(beam((0,.125,-Z),(0,.125,Z),.030,.085,.010,OAK,up=(0,1,.001),paint=wood(1.,5)).at(T(-X),T(X)),beam((-X,.125,Z),(X,.125,Z),.030,.105,.010,OAK,paint=wood(1.,6)))
    n=33; xs=np.linspace(-X,X,n); arch=(lambda x:.345+.045*(1-(x/X)**2)) if not crown else (lambda x:.315+.030*(1-(x/X)**2)+.050*np.exp(-(x/.055)**2)+.034*(np.exp(-((x-.175)/.045)**2)+np.exp(-((x+.175)/.045)**2)))
    o=np.concatenate([np.stack([xs,arch(xs)],-1),np.array([(X,.24),(X,.10),(0,.09),(-X,.10),(-X,.24)]),np.array([(xs[0],arch(xs[0]))])]); hb=slab(o,.030,(0,0,-Z),OAK,'wood',.6,cen=(0,.2),rings=3,plane='xy',paint=lambda c:.62+.05*np.sin(c.P[...,1]*60+4*np.sin(c.P[...,0]*7))-.18*np.exp(-(np.sin(c.P[...,1]*48+3*np.sin(c.P[...,0]*6+1))/.10)**2)*.8); I.add(hb)
    rl=[(x,arch(x)+.006,-Z) for x in xs[1:-1]]; I.add(rod(rl,.017,OAK,'wood',nr=9,paint=wood(.8,3)))
    I.add(slab(rr2(W-.075,D-.075,.045),.110,(0,.175,0),'#f7efe0','cloth',.45,.004,cen=(0,0),den=.4,paint=lambda c:felt(.016)(c)-.16*np.exp(-((c.P[...,1]+.0)/.0018)**2))); return X,Z
def blanket(I,col,fold,W=.705,z0=.374,z1=-.115,yb=.165,h=.092):
    F=felt(.016); fo=lambda c:F(c)+.030*np.sin(c.P[...,0]*26+3*np.sin(c.P[...,2]*9))*sm(.0,.2,c.N[...,1])-.10*(c.P[...,1]<.13); I.add(quilt(W,z0,z1,h,yb,col,nz=14,nx=15,drop=.045,paint=fo,t=.012,crown=.10),quilt(W+.008,z1+.085,z1-.030,h+.010,yb+.001,fold,nz=7,nx=15,drop=.040,paint=F,t=.018,crown=.10))
def b5():
    I=Item('b5'); bedframe(I); blanket(I,'#8ccbb0','#b3dfcc'); I.add(pillow(.36,.19,.105,(0,.262,-.258),CREAM,M=T(0,.268,-.262,rx=14))); return I
def b6():
    I=Item('b6'); R=tone('#b99bd6'); lob=lambda a,s:1+.022*np.abs(np.cos(a*6.5))-.012; a_=lambda c:np.arctan2(c.P[...,0],c.P[...,2])
    pt=lambda c:felt(.020)(c)-.24*np.exp(-(np.cos(a_(c)*6.5)/.10)**2)*sm(.02,.09,c.P[...,1])+.03; I.add(lathe([(.20,.050),(.232,.10),(.262,.150),(.305,.178),(.345,.165),(.372,.120),(.374,.070),(.350,.022),(.30,.004),(.15,.002),(0,.002)][::-1],nr=52,col=R,kind='cloth',round_=26,bump=lob,paint=pt))
    I.add(lathe([(0,.080),(.02,.080),(.08,.104),(.15,.110),(.205,.096),(.235,.070),(.24,.05)][::-1],nr=40,col=R,kind='cloth',round_=16,bump=lambda a,s:1+.0*a,paint=lambda c:felt(.020)(c)+.03-.24*np.exp(-(np.cos(a_(c)*3)/.10)**2)*sm(.235,.10,np.hypot(c.P[...,0],c.P[...,2])))); return I
def b7():
    I=Item('b7'); W='#f1f1f3'; f=lambda c:.63+(plain(c)-.64)*1.2; n=10; M7=[]
    for k in range(n): a=k*2*pi/n; M7.append(T(.300*math.cos(a),.098+.012*(k%2),.300*math.sin(a),s=(1,1+.1*(k%3==0),1)))
    I.add(ell((0,0,0),(.128,.112,.128),W,'cloth',11,18,paint=f,den=.7,ao=.25).at(*M7))
    for x,z,r in ((0,0,.16),(-.12,.07,.13),(.13,.05,.13),(-.05,-.12,.13),(.09,-.10,.12),(.02,.13,.12)): I.add(ell((x,.092,z),(r,.088,r),W,'cloth',9,16,paint=f,den=.35))
    I.add(slab(star_pts(.135,.080),.050,(0,0,0),'#f2cc62','cloth',.95,.022,plane='xy',cen=(0,0),rings=5,paint=felt(.016)).at(T(.10,.262,-.225,rx=-34,rz=-12,ry=-8))); return I
def b8():
    I=Item('b8'); X,Z=bedframe(I,.80,.80,True); H=.80; post=lathe([(0,0),(.020,0),(.0245,.006),(.0245,.03),(.0215,.04),(.0215,.40),(.0225,H-.03),(.0225,H)],nr=12,col=OAK,kind='wood',paint=lambda c:.60+.05*np.sin(np.arctan2(c.P[...,0],c.P[...,2])*5+np.sin(c.P[...,1]*15))); M=[T(sx*X,0,sz*Z) for sx in (-1,1) for sz in (-1,1)]; I.add(post.at(*M),ell((0,H+.030,0),(.028,.028,.028),OAK,'wood',9,14).at(*M),lathe([(.012,H-.002),(.030,H-.002),(.033,H+.004),(.028,H+.010),(.012,H+.011)],nr=14,col=OAK,kind='wood').at(*M))
    I.add(beam((0,H-.022,-Z),(0,H-.022,Z),.034,.044,.009,OAK,paint=wood(1.,4)).at(T(-X),T(X)),beam((-X,H-.022,0),(X,H-.022,0),.034,.044,.009,OAK,paint=wood(1.,4)).at(T(0,0,-Z),T(0,0,Z)))
    n=14; a=np.linspace(0,1,n); P=[]      # 묶은 커튼 한 폭
    for q in a:
        y=.755-q*.52; t=.44; wd=.20*(1-sm(0,1,min(1,q/t)))**.9+.040 if q<t else .040+.070*sm(0,1,(q-t)/(1-t)); s=np.linspace(0,1,13); x=.016+s*wd; z=.013*np.sin(s*pi*4)*(.35+.65*min(1,abs(q-t)*3.2)); P.append(np.stack([x,np.full(13,y),z],-1))
    F=felt(.014); cu=thick(np.stack(P),.006,CREAM,'cloth',paint=lambda c:F(c)+.09*np.sin(np.clip((c.P[...,0]-.016),0,1)*0+c.b*0)+.06*np.clip(c.P[...,2]/.012,-1,1)); K=[(sx,sz) for sx in (-1,1) for sz in (-1,1)]; I.add(cu.at(*[T(sx*X,0,sz*Z,ry=0,s=(-sx,1,1)) for sx,sz in K]),rod([(.034+.034*math.cos(q),.526+.004*math.sin(2*q),.026*math.sin(q)) for q in np.linspace(0,2*pi,17)],.0085,'#e9d9ba','cloth',nr=7,cap=0).at(*[T(sx*X,0,sz*Z,s=(-sx,1,1)) for sx,sz in K]))
    blanket(I,'#efe0c2','#f6ecd6',W=.735); I.add(pillow(.36,.19,.10,(0,.262,-.258),'#f8f0e0',M=T(0,.268,-.262,rx=14))); return I
RUGS=[r1,r2,r3,r4,r5,r6,r7,r8]; BEDS=[b1,b2,b3,b4,b5,b6,b7,b8]
