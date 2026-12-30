# 새 랜턴 넷, 깔개 넷, 의자 넷(받은 그림 37, 38 윗줄, 2026-12-30). 앞이 +z, 바닥 y=0, 한 칸 .42. python3 gear28.py [이름,이름] → fine_test. 모두 굽기는 gear30.py
from gear2 import *
from gear2 import rr2, pillow, quilt, seam
from gear1 import glow, star_pts
from gear13 import spk, top
from gear14 import eye, smile
from gear26 import tube, path, puffy
from shapely import geometry as sg
def outl(P,n=61,r=.004): b=sg.Polygon(P).buffer(-r).buffer(2*r,quad_segs=6).buffer(-r); l=b.exterior; q=np.array([l.interpolate(t,normalized=True).coords[0] for t in np.linspace(0,1,n)]); q=gaussian_filter(q[:-1],(1.0,0),mode='wrap'); q=np.r_[q,q[:1]]; return q if sg.Polygon(q).exterior.is_ccw is False else q[::-1]
clay=lambda k=.07,s=.012:(lambda c:.64+top(c,k)+spk(c,s,7)); white=lambda c:.67+(plain(c)-.64); HONEY_='#c9955f'; DARKW='#8d5f3f'
ringp=lambda R,y,n=49,k=1.:[(R*math.cos(q),y,R*k*math.sin(q)) for q in np.linspace(0,2*pi,n)]
wd=lambda k=1.,r=4:wood(k,r)
def disc(R,h,col=HONEY_,y=0.,k=1.,n=44): return lathe([(0,y),(R*.97,y),(R,y+h*.22),(R,y+h*.74),(R*.955,y+h),(R*.5,y+h*1.02),(0,y+h*1.02)],nr=n,col=col,kind='wood',paint=lambda c:.62+.055*np.sin(c.P[...,2]*95+4*np.sin(c.P[...,0]*13+1))+.02*np.sin(c.P[...,2]*260+c.P[...,0]*20)+(plain(c)-.64)*.6)
def decal(o,zf,d,col,kind='clay',n=1.,rows=(.02,.4,.75,1.),paint=None,cen=None,**k):      # 겉면을 따라 붙는 얇은 무늬. zf(x,y) → z
    o=np.asarray(o,float); q=np.array(cen) if cen is not None else o[:-1].mean(0); P=np.array([[(x,y,zf(x,y)+d) for x,y in q+(o-q)*s] for s in rows]); out=np.zeros(P.shape); out[...,2]=1; return Part(P,col,kind,(0,1),out=out,paint=paint,**k)
# ───────── 랜턴 ─────────
def l9():      # 등대 랜턴
    I=Item('l9'); rd,wh=tone('#e0605f'),tone('#f8f0df'); I.add(disc(.088,.026,'#9a6a48')); f=lambda c:cat(.64+top(c,.04)+spk(c,.014,7),soft(.0136-np.abs(((c.P[...,1]-.0512-.0136+.0272)%.0544)-.0272),.0012),rd,wh)
    I.add(lathe([(.0665-.0135*t,.024+.136*t) for t in np.linspace(0,1,31)],nr=36,col=rd,paint=f))
    I.add(lathe([(.030,.1580),(.0660,.1580),(.0700,.1625),(.0700,.1740),(.0655,.1785),(.030,.1790)],nr=36,col='#f8f0df',kind='clay',paint=white),slab(outl([(-.0125,.0),(-.0125,.022),(-.007,.031),(.007,.031),(.0125,.022),(.0125,.0)],33,.0015),.008,(0,0,0),'#a9764f','clay',.5,cen=(0,.014),rings=2,plane='xy').at(T(0,.0800,.0608,-5)),ell((.0055,.0945,.0655),(.0022,.0022,.0018),'#f0cf74','metal',6,8))
    I.add(lathe([(.0440,.1785),(.0560,.1960),(.0580,.2130),(.0540,.2300),(.0430,.2440)],nr=32,col='#f7f3e6',kind='glass',round_=14),ell((0,.2080,0),(.0255,.0290,.0255),'#fff0b8','lamp',12,18,paint=glow('#fffbe6','#ffdf8a',1.2,(0,.208,0),(.026,.030,.026))),lathe([(0,.1790),(.0180,.1795),(.0170,.1860),(0,.1870)],nr=18,col='#c99a5c',kind='metal'))
    I.add(lathe([(0,.2420),(.0560,.2400),(.0665,.2425),(.0680,.2480),(.0600,.2580),(.0440,.2760),(.0230,.2880),(0,.2915)],nr=36,col='#df5e5e',kind='clay',round_=24,paint=clay(.08)),ell((0,.2990,0),(.0140,.0130,.0140),'#df5e5e','clay',10,16,paint=clay(.08))); return I
def l10():      # 호박 랜턴
    I=Item('l10'); og='#ea9038'; C0=.0980; H=.0790; nb=11; rib=lambda a:1-.085*np.abs(np.cos(a*nb/2))**6; R=lambda y:.1100*np.sqrt(np.clip(1-np.abs((y-C0)/H)**2.35,0,1)); a=np.linspace(0,2*pi,121); ys=C0+H*np.sin(np.linspace(-pi/2,pi/2,31)); top_=lambda r,y:y-.018*np.exp(-(r/.030)**2)*(y>C0)
    P=np.array([[(R(y)*rib(q)*math.sin(q),top_(R(y)*rib(q),y),R(y)*rib(q)*math.cos(q)) for q in a] for y in ys]); I.add(Part(P,og,'clay',(0,1),out=P-A3(0,C0,0),paint=lambda c:.62+top(c,.09)+spk(c,.012,7)-.12*np.abs(np.cos(np.arctan2(c.P[...,0],c.P[...,2])*nb/2))**14))
    def zf(x,y):
        r=float(R(np.array(y))); lo,hi=0.,r
        q=math.asin(max(-.98,min(.98,x/max(r,1e-3)))); 
        for _ in range(6): q=math.asin(max(-.98,min(.98,x/max(r*float(rib(np.array(q))),1e-3))))
        return r*float(rib(np.array(q)))*math.cos(q)
    gl=lambda c:np.clip(np.array([255,214,92.])+(np.array([255,246,190.])-np.array([255,214,92.]))*sm(.0,.06,c.P[...,1]-.050)[...,None],0,255); L=[[(-.0640,.1120),(-.0530,.1330),(-.0435,.1480),(-.0325,.1330),(-.0210,.1120),(-.0420,.1085)],[(.0640,.1120),(.0530,.1330),(.0435,.1480),(.0325,.1330),(.0210,.1120),(.0420,.1085)],[(-.0090,.1010),(0,.1045),(.0090,.1010),(0,.0905)],[(-.0440,.0860),(-.0220,.0765),(0,.0740),(.0220,.0765),(.0440,.0860),(.0300,.0610),(0,.0500),(-.0300,.0610)]]
    for p in L: o=outl(p,45,.0022); I.add(decal(o,zf,.0012,'#ffdc78','lamp',paint=gl),rod([(x,y,zf(x,y)+.0010) for x,y in o],.0026,'#c9702a','clay',nr=6,cap=0,ao=0))
    I.add(tube(path([(0,.150,0),(.001,.176,0),(.010,.196,0),(.026,.206,.002)],20),np.interp(np.linspace(0,1,20),[0,.22,.6,1],[.0230,.0135,.0110,.0128]),'#7f8a4a',m=26,mod=lambda u,q:1+.10*np.cos(q*5),paint=lambda c:.60+top(c,.07)-.09*np.abs(np.cos(c.b*2*pi*2.5))**8)); I.add(disc(.0680,.0180,'#9a6a48',.012)); I.add(ell((0,0,0),(.0130,.0110,.0130),'#8d5f3f','wood',7,12).at(*[T(.050*math.sin(q),.010,.050*math.cos(q)) for q in (.6,2.5,3.8,5.7)])); return I
def l11():      # 해파리 램프
    I=Item('l11'); I.add(disc(.0800,.0200,'#a8754e')); p=path([(.050,.016,0),(.066,.070,0),(.078,.140,0),(.072,.215,0),(.046,.275,0),(.006,.302,0),(-.040,.306,0)],46); I.add(tube(p,np.interp(np.linspace(0,1,46),[0,.10,.5,1],[.0165,.0115,.0100,.0090]),'#9a6a48',m=12,kind='wood',paint=lambda c:.60+grain(c,(3,40),.03)+.03*np.sin(c.a*60)),rod([(.077,.190,0),(.094,.214,.004),(.098,.236,.004)],[.0080,.0066,.0056],'#9a6a48','wood',n=9,nr=10,paint=wd(.8)),ell((-.043,.306,0),(.0105,.0100,.0100),'#8d5f3f','wood',8,12))
    cx=-.030; I.add(rod([(cx+.0085*math.cos(q),.2935+.0135*math.sin(q),0) for q in np.linspace(0,2*pi,21)],.0024,'#d9b98a','metal',nr=7,cap=0),lathe([(.0145,.2730),(.0150,.2770),(.0080,.2820),(0,.2825)],nr=20,col='#d9a86a',kind='wood').at(T(cx)))
    C0=A3(cx,.226,0); n=8; sc=lambda a,s:1+.045*np.abs(np.cos(a*n/2))*sm(.55,1.,s); a=np.linspace(0,2*pi,81); S=np.linspace(0,1,17); pr_=lambda s:(.0660*np.sin(s*pi/2)**.82,.0520*np.cos(s*pi/2)**.9-.0040*s**8); P=np.array([[(C0[0]+pr_(s)[0]*sc(q,s)*math.sin(q),C0[1]+pr_(s)[1]-.0050*abs(math.cos(q*n/2))*s**6,pr_(s)[0]*sc(q,s)*math.cos(q)) for q in a] for s in S]); I.add(Part(P,'#f7bcd8','lamp',(0,1),out=P-C0,paint=lambda c:np.clip(np.array([244,160,200.])+(np.array([255,238,222.])-np.array([244,160,200.]))*np.clip(1.15-np.hypot(c.P[...,0]-cx,(c.P[...,1]-.232)*1.1)/.060,0,1)[...,None]-16*np.abs(np.cos(np.arctan2(c.P[...,0]-cx,c.P[...,2])*n/2)**10)[...,None]*sm(.0,.05,.278-c.P[...,1])[...,None],0,255)))
    I.add(lathe([(.0630,.2225),(.0350,.2290),(0,.2320)],nr=32,col='#fbd3e2',kind='lamp').at(T(cx)))
    for i in range(9): q=i*2*pi/9+.3; r=.040 if i%2 else .028; L=.078+.016*math.sin(i*2.1); y=np.linspace(0,1,17); w=np.linspace(-1,1,4); X=cx+r*math.cos(q)+.0085*np.sin(y*7.5+i*1.7)*y**.6; Z=r*math.sin(q)+.0060*np.cos(y*6+i)*y; wd_=.0072*(1-.72*y); P=np.stack([np.stack([X+k*wd_*math.cos(q*.5),.2260-L*y,Z+k*wd_*math.sin(q*.5)],-1) for k in w],1); I.add(thick(P,.0042,'#f6a9cb','lamp',back=1.,ao=0,paint=lambda c:np.clip(np.array([252,196,218.])+(np.array([240,140,186.])-np.array([252,196,218.]))*np.clip((.226-c.P[...,1])/.085,0,1)[...,None],0,255)))
    return I
def l12():      # 무지개 램프
    I=Item('l12'); C=['#ef8d92','#f6b184','#f7dc8a','#9fd3a0','#9cc3ee','#b9a5e6']; y0=.030
    for i,c in enumerate(C): R=.1500-.0158*i; q=np.linspace(0,pi,41); P=np.stack([R*np.cos(q),y0+R*np.sin(q),0*q],-1); base=hexc(c); I.add(Part(loft(P,rrect(.0172,.0470-.0025*i,.0080,3),(0,0,1),.4),c,'lamp',(0,1),paint=lambda k,b=base:np.clip(b+(np.array([255,250,235.])-b)*(.30*np.clip(k.N[...,2],0,1)+.16*np.clip(k.N[...,1],0,1))[...,None],0,255)))
    for s in (-1,1): I.add(*[ell((s*(.1080+x),y,z),(r,r*.88,r),'#fbf8f1','clay',11,18,paint=white,ao=.7) for x,y,z,r in ((0,.036,0,.0400),(.040,.030,.004,.0320),(-.040,.028,.006,.0300),(.012,.030,.030,.0320),(-.014,.034,-.026,.0320),(.024,.058,-.004,.0270),(-.020,.056,.006,.0250),(.030,.024,-.024,.0260))])
    return I
# ───────── 깔개 ─────────
FE=felt(.030)
def r9():      # 수박 깔개
    I=Item('r9'); R=.570; z0=-.300; q=np.linspace(math.radians(4),math.radians(176),61); o=np.stack([R*np.cos(q),(z0+.024)+(R*1.02)*np.sin(q)],-1); o=np.concatenate([o,[[-R*.985,z0+.006],[-R*.94,z0],[0,z0],[R*.94,z0],[R*.985,z0+.006]]]); o=outl([tuple(p) for p in o],141,.012); r=lambda c:np.hypot(c.P[...,0],c.P[...,2]-z0-.010)
    def pt2(c):
        d=r(c); t=FE(c)-.10*np.exp(-((d-.468)/.0030)**2)-.12*np.exp(-((d-.506)/.0030)**2); v=ramp(t,tone('#e3595d')); w=soft(d-.468,.0040)[...,None]; g=soft(d-.506,.0040)[...,None]; v=v*(1-w)+ramp(t,tone('#f7efdc'))*w; return v*(1-g)+ramp(t,tone('#69ab6d'))*g
    I.add(slab(o,.024,(0,.012,0),'#e3595d','cloth',.8,.003,cen=(0,z0+.20),rings=16,paint=pt2)); sd=[(-.30,-.17),(-.18,-.20),(-.05,-.17),(.09,-.21),(.21,-.17),(.32,-.20),(-.26,-.05),(-.12,-.07),(.02,-.05),(.15,-.08),(.27,-.05),(-.17,.05),(-.03,.06),(.10,.04),(.05,-.12)]
    I.add(ell((0,0,0),(.0135,.0060,.0215),'#4d342c','clay',7,14,f=lambda D:1-.25*np.clip(-D[...,2],0,1)).at(*[T(x,.0275,z,0,40*math.sin(i*2.3)) for i,(x,z) in enumerate(sd)])); return I
def r10():      # 무지개 깔개
    I=Item('r10'); C=['#b9a2df','#9ac4ea','#9fd3a4','#f6e08d','#f6bb8b','#ec8d92']; E=[.068,.132,.198,.264,.330,.392]; pr=[(0,.0245)]
    for a,b in zip([0]+E[:-1],E): pr+=[(a+(b-a)*t,.0135+.0125*math.sin(pi*t)**.55) for t in np.linspace(.08 if a else .5,.96,7)]
    pr+=[(.394,.0110),(.392,.0040),(.380,.0010)]
    def pt2(c):
        d=np.hypot(c.P[...,0],c.P[...,2]); t=FE(c)-.22*sum(np.exp(-((d-e)/.0034)**2) for e in E[:-1]); v=ramp(t,tone(C[0]))
        for e,q in zip(E[:-1],C[1:]): m=soft(d-e,.0030)[...,None]; v=v*(1-m)+ramp(t,tone(q))*m
        return v
    I.add(lathe(pr[::-1],nr=72,col=C[0],kind='cloth',paint=pt2)); return I
def r11():      # 바다 깔개
    I=Item('r11'); W,D=1.15,.75; f1=lambda x:-.215+.030*np.sin(x*9+.4)+.014*np.sin(x*21+1); f2=lambda x:.225+.030*np.sin(x*8.4+2.2)+.013*np.sin(x*19+.5)
    def pt(c):
        x,z=c.P[...,0],c.P[...,2]; t=FE(c); a,b,d=tone('#93c8e6'),tone('#5fa3d6'),tone('#4f8fca'); k=soft(z-f1(x),.004)*soft(f2(x)-z,.004); g=sm(-.10,.22,z+.10*np.sin(x*4)); mid_=ramp(t,b)*(1-g[...,None])+ramp(t,d)*g[...,None]; ed=np.where((z<0)[...,None],ramp(t,a),ramp(t,tone('#4b86c2'))); return ed*(1-k[...,None])+mid_*k[...,None]
    I.add(slab(rr2(W,D,.050,6),.024,(0,.012,0),'#5fa3d6','cloth',.8,.002,cen=(0,0),rings=22,paint=pt)); xs=np.linspace(-W/2+.014,W/2-.014,57)
    for f in (f1,f2): P=np.stack([xs,.0245+0*xs,f(xs)],-1); L=circ(1,10)[None]*np.stack([.0145+.0050*np.sin(xs*31+1),.0070+0*xs],-1)[:,None]; I.add(Part(loft(P,L,(0,1,0),.5),'#fbfaf4','cloth',(0,1),paint=lambda c:.68+(FE(c)-.64)*.6)); I.add(ell((0,0,0),(.0095,.0050,.0095),'#fbfaf4','cloth',6,10,paint=white).at(*[T(x,.0262,float(f(x))+s) for x,s in ((-.30,.034),(-.27,.050),(.18,.036),(.215,.052),(.42,-.036))]))
    def shell(x,z,s,ry,col,dk):
        M=T(x,.0245,z,0,ry,0,s); an=lambda P:np.arctan2(P[...,0],.030-P[...,2]); f=lambda D:(lambda a:(1-.52*sm(1.15,2.7,np.abs(a)))*(1+.045*np.cos(a*7)*(np.abs(a)<1.6)))(np.arctan2(D[...,0],-D[...,2])); return [ell((0,0,0),(.0520,.0145,.0480),col,'clay',12,60,f=f,paint=lambda c:.67+top(c,.05)-.17*np.exp(-(np.sin(an(c.P)*6.2)/.24)**2)*sm(.012,.030,np.hypot(c.P[...,0],c.P[...,2]-.030))).at(M),ell((0,.002,.027),(.0150,.0090,.0090),dk,'clay',8,14).at(M)]
    for a in ((-.350,.080,1.35,24,'#f3ddb2','#e6c68e'),(.255,-.090,1.35,-18,'#ee9f98','#df837c'),(-.075,.115,.82,-40,'#ee9f98','#df837c'),(.430,.060,.86,35,'#f3ddb2','#e6c68e')): I.add(*shell(*a))
    return I
def r12():      # 풀밭 깔개
    I=Item('r12'); g=lambda c:.62+(lambda n:n/n.std())(gaussian_filter(np.random.default_rng(3+c.id).standard_normal(c.a.shape),(1.6,1.6),mode='wrap'))*.045+spk(c,.030,9); I.add(slab(rr2(.79,.79,.070,7),.030,(0,.015,0),'#8dbb62','cloth',.9,.005,cen=(0,0),rings=16,paint=g))
    q=np.random.default_rng(8); bl=Part(loft(np.array([(0,-.004,0),(0,.012,.001),(.002,.024,.003),(.006,.036,.006)]),circ(1,7)[None]*(np.array([.0052,.0050,.0034,.0008])[:,None,None]*np.array([1.,.55])),(0,0,1),.4),'#8fc25f','clay',(0,1),paint=lambda c:.72+top(c,.10),ao=.4); M=[]
    for _ in range(26):
        x,z=q.uniform(-.35,.35,2); 
        for k in range(3): M.append(T(x+q.uniform(-.008,.008),.030,z+q.uniform(-.008,.008),0,q.uniform(0,360),0,q.uniform(.8,1.25)))
    I.add(bl.at(*M)); pe=ell((0,0,.0165),(.0082,.0042,.0135),'#fdfaf2','clay',7,10,paint=white,ao=.5); L=[]; K=[]
    for x,z,s in ((-.21,-.03,1.25),(.13,-.24,.95),(.24,.05,1.3),(.02,.24,1.05),(-.27,.27,.9)): B=T(x,.036,z,0,x*200,0,s); L+=[B@T(0,0,0,-8,i*360/8) for i in range(8)]; K.append(B)
    I.add(pe.at(*L),ell((0,.0030,0),(.0092,.0062,.0092),'#f3c64c','clay',8,12).at(*K)); return I
# ───────── 의자 ─────────
def c5():      # 조개 의자
    I=Item('c5'); pk='#eda9ab'; F=lambda c:.64+(felt(.014)(c)-.64)+top(c,.04); n=5; A=math.radians(78); a=np.linspace(-A,A,81); lob=lambda q:np.abs(np.cos(q/A*pi*n/2+(pi/2)*(n%2==0))); Rm=lambda q:.300*(1+.050*lob(q)**.8-.045*(np.abs(q)/A)**3); S=np.r_[.02,.12,.25,.4,.55,.7,.82,.91,.97,1.]; yb=.150; zc=-.110
    th=lambda s,q:(.026+.026*lob(q)**.75)*np.clip(1-s**5,0,1)**.5+.0; ww=.78; f=np.array([[(s*Rm(q)*math.sin(q)*ww,yb+s*Rm(q)*math.cos(q),zc+float(th(s,q))-.035*s**2) for q in a] for s in S]); b=np.array([[(s*Rm(q)*math.sin(q)*ww,yb+s*Rm(q)*math.cos(q),zc-float(th(s,q))*.62-.035*s**2) for q in a[::-1]] for s in S]); P=np.concatenate([f,b,f[:,:1]],1); mid_=P.copy(); mid_[...,2]=zc-.035*np.repeat(S[:,None],P.shape[1],1)**2; o=P-mid_; o[...,:2]+=(P[...,:2]-np.array([0,yb]))*.10*np.repeat(S[:,None],P.shape[1],1)[...,None]**6
    I.add(Part(P,pk,'cloth',(0,1),out=o,paint=lambda c:F(c)-.17*np.exp(-(np.cos(np.arctan2(c.P[...,0]/ww,c.P[...,1]-yb)/A*pi*n/2)/.17)**2)*sm(.08,.3,c.a)))
    I.add(slab(rr2(.330,.290,.040,5),.105,(0,.108,.010),pk,'cloth',.40,cen=(0,0),rings=2,paint=lambda c:F(c)+seam(c.P[...,1]-.142,.0016,.25)))
    for s in (1,-1): I.add(Part(loft(np.array([(s*.172,.232,-.110),(s*.174,.238,-.02),(s*.176,.232,.070),(s*.176,.222,.140)]),circ(1,20)[None]*np.array([.040,.044,.046,.045])[:,None,None],(0,1,.001),.5),pk,'cloth',(0,1),paint=F),box((s*.176,.140,.012),(.066,.170,.272),.024,pk,'cloth',ax=2,paint=F),rod([(s*.176+.032*math.cos(q)*(1-.05*q),.222+.032*math.sin(q)*(1-.05*q),.158) for q in np.linspace(0,5.4,25)],.0036,'#d98f92','cloth',nr=6))
    I.add(slab(rr2(.268,.250,.045,6),.074,(0,.188,.030),'#f7ecd8','cloth',.85,.012,cen=(0,0),rings=5,paint=lambda c:felt(.020)(c)+seam(c.P[...,1]-.176,.0018,.34)+seam(c.P[...,1]-.200,.0014,.16))); I.add(lathe([(0,0),(.0150,0),(.0185,.006),(.0230,.050),(.0230,.060)],nr=14,col='#a8754e',kind='wood').at(*[T(sx*.150,0,z) for sx in (-1,1) for z in (.125,-.110)])); return I
def c6():      # 버섯 의자
    I=Item('c6'); R1=tone('#df5a50'); DOT=tone('#fbecd2'); D=[(a,h) for a,h in ((.45,.50),(1.55,.40),(2.65,.52),(3.75,.42),(4.85,.52),(5.75,.36),(1.0,.12),(2.1,.10),(3.2,.14),(4.3,.10),(5.4,.13),(.15,.14),(.2,.93),(2.4,.86),(4.4,.88))]
    def cp(c):
        n=nrm((c.P-A3(0,.135,0))/A3(.185,.115,.185)); m=np.zeros(c.a.shape)
        for a,h in D: d=A3(math.sqrt(1-h*h)*math.sin(a),h,math.sqrt(1-h*h)*math.cos(a)); m=np.maximum(m,soft(np.sum(n*d,-1)-math.cos(.17+.04*math.sin(a*7)),.004))
        return cat(.63+top(c,.07)+(plain(c)-.64),m*(c.P[...,1]>.130),R1,DOT)
    I.add(lathe([(.080,.128),(.140,.117),(.170,.116),(.1830,.124),(.1850,.137),(.1760,.162),(.1540,.192),(.1200,.216),(.0780,.231),(.0380,.2365),(0,.2375)],nr=44,col=R1,kind='clay',round_=30,paint=cp),lathe([(.170,.1165),(.120,.128),(.070,.140),(.05,.146)],nr=40,col='#f4dfc0',kind='clay',paint=lambda c:.62-.10*np.abs(np.sin(np.arctan2(c.P[...,0],c.P[...,2])*22))**6,flip=None))
    I.add(lathe([(0,.001),(.085,.001),(.102,.012),(.108,.036),(.104,.066),(.094,.096),(.086,.124),(.084,.150)],nr=36,col='#f3e6cb',kind='clay',round_=22,paint=lambda c:.66+.045*np.sin(np.arctan2(c.P[...,0],c.P[...,2])*17+2*np.sin(np.arctan2(c.P[...,0],c.P[...,2])*5))*sm(.0,.06,c.P[...,1])+(plain(c)-.64))); return I
def c7():      # 그네의 틀. 앉는 널과 줄은 c7s(가운데가 줄을 맨 곳)
    I=Item('c7'); w=lambda k=3:wood(1.,k); Y=.640; X=.330
    for s in (-1,1):
        I.add(*[beam((s*X,.030,z*.185),(s*(X-.012),Y+.020,z*.026),.040,.040,.012,HONEY_,up=(1,0,0),paint=w(4)) for z in (-1,1)],beam((s*X,.022,-.225),(s*X,.022,.225),.050,.044,.013,HONEY_,paint=w(5)),beam((s*(X-.005),.210,-.150),(s*(X-.005),.210,.150),.030,.034,.010,HONEY_,paint=w(3)))
    I.add(rod([(-.400,Y,0),(0,Y+.002,0),(.400,Y,0)],[.0225,.0225,.0225],HONEY_,'wood',n=9,nr=14,paint=w(5))); 
    for s in (-1,1): I.add(rod([(s*.150,Y+.030*math.cos(q),.030*math.sin(q)) for q in np.linspace(0,2*pi,19)],.0100,'#e0c795','cloth',nr=9,cap=0,paint=lambda c:.62+.12*np.sin(c.a*120+c.b*6)))
    return I
def c7s():
    I=Item('c7s'); H=.430; rp=lambda c:.62+.12*np.sin(c.a*c.la*330+c.b*6.28)+(plain(c)-.64)
    for s in (-1,1):
        for z in (-1,1): I.add(rod([(s*.150,-.026,z*.006),(s*.150,-.12,z*.030),(s*.150,-H+.012,z*.078)],.0082,'#e0c795','cloth',n=15,nr=9,paint=rp),ell((s*.150,-H-.020,z*.078),(.0125,.0100,.0125),'#d9bd88','cloth',7,12))
        I.add(ell((s*.150,-.034,0),(.0150,.0170,.0150),'#d9bd88','cloth',9,12,paint=rp))
    I.add(beam((-.178,-H,0),(.178,-H,0),.200,.026,.010,HONEY_,paint=wood(1.,6))); I.add(*pillow(.300,.190,.075,(0,-H+.034,0),'#f0d179',M=T(0,-H+.036,0),tuft=lambda X,Z:-.010*np.exp(-(X**2+Z**2)/.0009))); return I
def c8():      # 고양이 피아노와 걸상(두 칸 × 두 칸, 피아노가 뒤)
    I=Item('c8'); O='#cf9a62'; w=lambda k=4:wood(1.,k); zb=-.330; W=.770; I.add(box((0,.360,zb+.045),(W-.05,.470,.090),.012,O,ax=0,paint=w(6)),box((0,.612,zb+.075),(W,.032,.170),.012,O,paint=w(5)),box((0,.150,zb+.120),(W-.06,.240,.030),.008,'#b9834f',paint=w(6)))
    for s in (-1,1): I.add(box((s*(W/2-.022),.190,zb+.150),(.044,.380,.290),.014,O,ax=1,paint=w(4)),box((s*(W/2-.022),.480,zb+.090),(.044,.240,.170),.014,O,ax=1,paint=w(4)),box((s*(W/2-.030),.020,zb+.160),(.060,.040,.330),.014,O,ax=2,paint=w(4)),box((s*(W/2-.022),.355,zb+.215),(.044,.060,.190),.018,O,ax=2,paint=w(4)))
    I.add(box((0,.316,zb+.205),(W-.080,.030,.185),.008,O,paint=w(5)),box((0,.334,zb+.304),(W-.06,.044,.024),.009,O,paint=w(4)),beam((-W/2+.045,.430,zb+.118),(W/2-.045,.430,zb+.118),.024,.150,.008,'#c48c55',paint=w(7)),box((0,.512,zb+.130),(W-.07,.018,.040),.007,O,paint=w(4)),box((0,.445,zb+.142),(.30,.016,.026),.006,'#b9834f',paint=w(3)))
    n=14; kw=(W-.100)/n; I.add(box((0,.340,zb+.215),(W-.098,.028,.150),.004,'#fbf7ec','clay',paint=lambda c:.69-.36*np.exp(-((((c.P[...,0]+(W-.1)/2)/kw+.5)%1-.5)/.045)**2)*(np.abs(c.N[...,1])>.5)-.30*np.exp(-((((c.P[...,0]+(W-.1)/2)/kw+.5)%1-.5)/.045)**2)*(c.N[...,2]>.5))); x0=-(W-.1)/2; bk=[i for i in range(1,n) if i%7 in (1,2,4,5,6)]; I.add(box((0,0,0),(.0230,.018,.090),.004,'#3a332f','clay',ax=2,paint=lambda c:.62+top(c,.10)).at(*[T(x0+i*kw,.361,zb+.186) for i in bk]))
    for s in (-1,1): E=T(s*.225,.622,zb+.070,0,0,-s*6); o=outl([(-.058,-.004),(-.050,.040),(-.026,.076),(-.004,.088),(.018,.076),(.044,.040),(.058,-.004)],45,.006)*np.array([s,1.]); o=o if sg.Polygon(o).exterior.is_ccw is False else o[::-1]; I.add(slab(o,.052,(0,0,0),O,'wood',.8,.004,cen=(0,.030),rings=3,plane='xy',paint=lambda c:.62+.04*np.sin(c.P[...,1]*90+3*np.sin(c.P[...,0]*30))).at(E),slab(outl([(-.032,.004),(-.024,.034),(0,.062),(.024,.034),(.032,.004)],33,.004),.010,(0,0,.0255),'#eeb0a2','clay',.8,.003,cen=(0,.024),rings=2,plane='xy').at(E))
    for x in (-.026,.026): I.add(box((x,.034,zb+.175),(.024,.010,.060),.005,'#e2b04e','metal',ax=2))
    M=T(0,0,.215); I.add(lathe([(0,.150),(.090,.150),(.104,.155),(.108,.166),(.104,.178),(.088,.184),(0,.185)],nr=34,col=O,kind='wood',round_=20,paint=lambda c:.62+.05*np.sin(c.P[...,2]*90+4*np.sin(c.P[...,0]*14))).at(M)); I.add(*[beam((.060*sx,.155,.060*sz),(.078*sx,.004,.078*sz),.026,.026,.008,O,up=(0,0,1),paint=w(3)).at(M) for sx in (-1,1) for sz in (-1,1)]); return I
A28=[l9,l10,l11,l12,r9,r10,r11,r12,c5,c6,c7,c7s,c8]
if __name__=='__main__':
    q=sys.argv[1] if len(sys.argv)>1 else 'all'; bake([f() for f in A28 if q=='all' or f.__name__ in q.split(',')],'fine_test',2048,2048,den=600)
