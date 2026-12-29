# 맷돌에서 나오는 동물 열 가지(받은 그림 28, 2026-12-30). 이름과 크기는 옛 것과 같음. 앞 = +z(고래만 머리가 -x), 바닥 y=0. python3 gear14.py [이름,이름] → fine_test
from gear13 import *
def eye(p,r,d=(0,0,1),hl=(-.42,.55,.72),flat=.62,col='#2a2325'):      # 까만 눈과 흰 반짝임. d = 보는 쪽
    d=nrm(A3(*d)); x=nrm(np.cross([0,1,0],d)); M=np.eye(4); M[:3,:3]=np.stack([x,np.cross(d,x),d],1); M[:3,3]=p; h=nrm(A3(*hl)); k=hexc(col)
    def pt(c): n=nrm(c.P/np.array([r,r,r*flat])); w=sm(.905,.945,n@h)[...,None]; w2=(sm(.975,.985,n@nrm(A3(.35,-.35,.87)))*.45)[...,None]; b=k+26*np.clip(n[...,1:2],0,1); return b*(1-np.maximum(w,w2))+np.array([255,252,246.])*np.maximum(w,w2)
    return ell((0,0,0),(r,r,r*flat),col,'clay',11,16,paint=pt,ao=0).at(M)
def smile(c,w,drop,r=.0016,col='#5a3a34',f=None,n=9):      # 겉면을 따라 웃는 입. f(x,y) → z
    x=np.linspace(-w,w,n); y=c[1]-drop*(1-(x/w)**2)+drop*.0; return rod([(c[0]+a,b,(f(c[0]+a,b) if f else c[2])) for a,b in zip(x,y)],r,col,'clay',nr=6,cap=.6,paint=lambda q:np.full(q.a.shape,.6),ao=0)
onell=lambda c,r,k=1.0:(lambda x,y:c[2]+r[2]*k*math.sqrt(max(.02,1-((x-c[0])/r[0])**2-((y-c[1])/r[1])**2)))
skin=lambda k=.10,s=.014:(lambda c:.60+top(c,k)+spk(c,s,6)+spk(c,s*.6,1.6,3))
def legs2(a,b,c,r0,r1,r2,col,n=7,nr=8): return rod([a,b,c],[r0,r1,r2],col,'clay',n=n,nr=nr,paint=skin(.08))
def Crab():
    I=Item('Crab'); c='#e2635a'; C0=(0,.086,0); R=(.076,.055,.056); I.add(ell(C0,R,c,'clay',16,26,paint=lambda q:cat(skin()(q),sm(.052,.040,q.P[...,1]),tone(c),tone('#f0a58e'))))
    for s in (-1,1):
        I.add(rod([(s*.030,.125,.018),(s*.033,.148,.022),(s*.034,.160,.024)],[.0085,.0075,.0080],c,'clay',n=5,nr=9),ell((s*.0345,.170,.026),(.0165,.0165,.0155),c,'clay',9,14,paint=skin()),eye((s*.0345,.171,.0365),.0108,(s*.05,.05,1)))
        I.add(rod([(s*.064,.106,.012),(s*.084,.108,.020),(s*.094,.124,.024)],[.0125,.0105,.0125],c,'clay',n=6,nr=10,paint=skin()),ell((s*.100,.150,.024),(.0235,.0245,.0190),c,'clay',9,14,paint=skin()))
        I.add(rod([(s*.112,.150,.024),(s*.124,.172,.024),(s*.116,.196,.024),(s*.103,.207,.024)],[.0175,.0170,.0115,.0045],c,'clay',n=10,nr=11,paint=skin()),rod([(s*.092,.158,.024),(s*.083,.178,.025),(s*.086,.194,.025),(s*.093,.202,.025)],[.0130,.0115,.0080,.0035],c,'clay',n=8,nr=10,paint=skin()))
        for k,(z,x1,h1,x2,z2) in enumerate(((.030,.098,.058,.092,.058),(.004,.114,.070,.122,.012),(-.024,.106,.072,.124,-.034))): I.add(rod([(s*.058,.066,z*.8),(s*x1,h1,(z+z2)/2)],[.0115,.0100],c,'clay',nr=9,paint=skin()),rod([(s*x1,h1,(z+z2)/2),(s*x2,.008,z2)],[.0105,.0062],c,'clay',nr=9,paint=skin()))
    I.add(smile((0,.099,0),.0125,.0065,.0014,f=onell(C0,R,1.012))); return I
def Whale():      # 머리가 -x, 꼬리가 +x
    I=Item('Whale'); c='#5b9ad0'; n=27; t=np.linspace(0,1,n); x=np.interp(t,[0,1],[-.36,.50]); K=np.linspace(0,1,11); ry=np.interp(t,K,[0,.165,.225,.252,.258,.245,.212,.165,.112,.066,.040]); ry=np.r_[0,.090,.140,ry[3:]]; rz=ry*1.06; cy=np.interp(t,K,[.235,.245,.250,.254,.258,.264,.276,.300,.338,.388,.440]); 
    from scipy.ndimage import gaussian_filter1d as g1; ry[3:],cy=g1(ry,1.0)[3:],g1(cy,1.2); rz=ry*1.06; a=np.linspace(0,2*pi,33); P=np.stack([x[:,None]*np.ones(33),cy[:,None]+ry[:,None]*np.sin(a)*(1-.10*np.clip(-np.sin(a),0,1)),rz[:,None]*np.cos(a)],-1)
    def pt(q): X,Y,Z_=q.P[...,0],q.P[...,1],q.P[...,2]; lim=.215-.34*np.clip(X+.20,0,1)**1.2-.05*np.exp(-((X+.36)/.05)**2); m=sm(lim+.004,lim-.004,Y); gr=np.exp(-(np.sin(np.arctan2(Y-.262,np.abs(Z_)+1e-6)*15)/.16)**2)*(X>-.30); return cat(.60+top(q,.10)+spk(q,.014,6),np.zeros(X.shape),tone(c),tone(c))*(1-m[...,None])+ramp(.68+top(q,.05)-.10*gr,tone('#f1ebdc'))*m[...,None]-(np.exp(-((Y-lim)/.0045)**2)*(X<.12))[...,None]*34
    I.add(Part(P,c,'clay',(0,1),out=P-np.stack([x[:,None]*np.ones(33),cy[:,None]*np.ones(33),0*a[None]*np.ones((n,1))],-1)+np.array([-1e-3,0,0]),paint=pt))
    for s in (-1,1):
        zf=lambda X,Y:(lambda i:rz[i]*math.sqrt(max(.02,1-((Y-cy[i])/ry[i])**2)))(int(np.argmin(np.abs(x-X)))); I.add(eye((-.205,.268,s*(zf(-.205,.268)-.004)),.026,(-.42,.05,s),hl=(-.35*s if 1 else 0,.5,.78)))
        o=poly([(0,-.055),(.075,-.050),(.150,-.020),(.185,.025),(.150,.050),(.070,.060),(0,.050)],26); I.add(slab(o,.040,(0,0,0),c,'clay',.9,.010,cen=(.07,.0),rings=3,paint=skin(),back=True).at(T(-.045,.115,s*.195,ry=-s*62,rz=-26 if s>0 else -26)@np.diag([1,1,1,1.])))
        o=poly([(-.030,0),(.010,.055),(.075,.130),(.150,.165),(.178,.150),(.150,.090),(.120,.030),(.060,-.012),(0,-.028)],28); I.add(slab(o,.040,(0,0,0),c,'clay',.9,.008,cen=(.06,.05),rings=3,paint=skin(),back=True).at(T(.480,.440,0,rz=34)@np.diag([1,1,-s,1.])))
    w='#aadcf0'; Y0=.505; X0=-.115; I.add(rod([(X0,Y0-.02,0),(X0,Y0+.050,0),(X0-.012,Y0+.090,0)],[.020,.016,.012],w,'clay',n=6,nr=10))
    for s,h,l in ((-1,.150,.085),(1,.135,.100)): I.add(rod([(X0,Y0+.045,0),(X0+s*l*.38,Y0+h*.92,0),(X0+s*l*.86,Y0+h*.98,0),(X0+s*l*1.16,Y0+h*.66,0)],[.013,.020,.026,.014],w,'clay',n=11,nr=10,paint=skin()))
    I.add(ell((X0+.060,Y0+.205,0),(.024,.032,.020),w,'clay',8,12,f=lambda D:1+.35*np.clip(D[...,1],0,1)**3).at(T(X0+.06,Y0+.205,0,rz=-40)@T(-(X0+.06),-(Y0+.205),0))); return I
def BflyBody():
    I=Item('BflyBody'); c='#a9775a'; y=.060; H=(0,y+.004,.040); Rh=(.0225,.0215,.0215); I.add(ell(H,Rh,c,'clay',11,16,paint=skin()),ell((0,y,.008),(.0165,.0155,.0160),c,'clay',9,13,paint=skin()),ell((0,y-.001,-.022),(.0145,.0140,.0240),c,'clay',10,13,paint=skin()))
    for s in (-1,1): d=nrm(A3(s*.46,.42,.78)); I.add(eye(tuple(np.array(H)+np.array(Rh)*d*.95),.0058,tuple(d))); I.add(rod([(s*.008,y+.020,.046),(s*.014,y+.036,.052),(s*.022,y+.043,.050)],[.0022,.0018,.0030],c,'clay',n=7,nr=6))
    fz=onell(H,Rh,1.02); I.add(smile((0,y+.002,0),.0050,.0030,.0008,f=fz)); return I
def bwing(i,b,y_):
    I=Item(f'BflyWing{i}'); U=poly([(.010,.006),(.018,.040),(.044,.066),(.066,.068),(.077,.052),(.071,.022),(.054,.003),(.024,-.002)],34); L=poly([(.010,-.002),(.036,.002),(.060,-.006),(.064,-.024),(.050,-.040),(.034,-.040),(.018,-.026)],30)
    for o,cen in ((U,(.047,.036)),(L,(.040,-.020))): o=o[::-1]; o2=np.array(cen)+(o-np.array(cen))*.70; lob=lambda P:1.; I.add(slab(o,.0062,(0,0,0),b,'cloth',.9,.0010,cen=cen,rings=3,paint=lambda c:.62+top(c,.05)+spk(c,.012),back=True),slab(o2,.0040,(0,.0030,0),y_,'cloth',.9,.0012,cen=cen,rings=3,paint=lambda c:.66+top(c,.05)-.10*np.exp(-(np.sin((np.arctan2(-c.P[...,2]-0,c.P[...,0]))*9)/.10)**2)*sm(.03,.05,np.hypot(c.P[...,0],c.P[...,2])),back=False),slab(o2,.0040,(0,-.0030,0),y_,'cloth',.9,.0012,cen=cen,rings=2,paint=lambda c:.62+spk(c,.012),back=False).at(np.diag([1,-1,1,1.])))
    return I
def Rabbit():
    I=Item('Rabbit'); w='#f3efe8'; pk='#efb3b4'; f=skin(.07,.012); H=(0,.150,.036); R=(.064,.058,.058); I.add(ell(H,R,w,'clay',15,24,paint=f,f=lambda D:1+.05*np.clip(-D[...,1],0,1)),ell((0,.062,-.028),(.054,.056,.082),w,'clay',14,22,paint=f,f=lambda D:1+.06*np.clip(-D[...,2],0,1)),ell((0,.080,.020),(.044,.050,.044),w,'clay',9,16,paint=f),ell((0,.062,-.116),(.0185,.0185,.0185),w,'cloth',8,12,f=lump(4,.05,6,3.)))
    for s in (-1,1):
        M=T(s*.026,.196,.026,rz=-s*13,rx=-6); o=poly([(-.012,0),(-.021,.030),(-.021,.062),(-.012,.086),(0,.093),(.012,.086),(.021,.062),(.021,.030),(.012,0)],26); I.add(slab(o,.018,(0,0,0),w,'clay',.95,.002,cen=(0,.045),rings=3,plane='xy',paint=f,back=True).at(M),slab(np.array([0,.046])+(o-np.array([0,.046]))*np.array([.56,.72]),.006,(0,0,.0085),pk,'cloth',.8,.0004,cen=(0,.046),rings=2,plane='xy',paint=felt(.02),back=False).at(M))
        d=nrm(A3(s*.56,.02,.83)); I.add(eye(tuple(np.array(H)+np.array(R)*d*.955),.0112,tuple(d))); I.add(ell((s*.0085,.1335,.0905),(.0125,.0098,.0100),w,'clay',7,11,paint=f)); 
        I.add(rod([(s*.024,.052,.038),(s*.025,.020,.050),(s*.025,.010,.054)],[.0175,.0150,.0140],w,'clay',n=6,nr=11,paint=f),ell((s*.025,.0110,.060),(.0155,.0110,.0195),w,'clay',7,12,paint=f),ell((s*.044,.036,-.058),(.027,.036,.042),w,'clay',9,14,paint=f),ell((s*.046,.0115,-.030),(.0170,.0115,.030),w,'clay',7,12,paint=f))
    I.add(ell((0,.1455,.0955),(.0070,.0050,.0045),'#e89a9e','clay',6,10,f=lambda D:1-.25*np.clip(-D[...,1],0,1)*np.abs(D[...,0]))); return turn(I,-24)
def Frog():
    I=Item('Frog'); g='#79b95c'; b='#d9e6ad'; f=skin(.10,.016); H=(0,.090,.012); R=(.056,.036,.043); B=(0,.052,-.004); RB=(.048,.047,.046)
    bel=lambda q:cat(f(q),sm(.0,.10,(q.N[...,2]-.50)-.35*np.abs(q.N[...,0])**2*2.2)*(q.P[...,1]>.012),tone(g),tone(b)); jaw=lambda q:cat(f(q),sm(.004,-.004,q.P[...,1]-(.0855+.0045*(q.P[...,0]/.05)**2*2))*sm(.05,.20,q.N[...,2]),tone(g),tone(b)); I.add(ell(B,RB,g,'clay',14,22,paint=bel),ell(H,R,g,'clay',14,24,paint=jaw,f=lambda D:1+.04*np.abs(D[...,0])**3))
    x=np.linspace(-.038,.038,13); fz=onell(H,R,1.008); I.add(rod([(a,.0850+.0090*(abs(a)/.038)**2.2,fz(a,.0850+.0090*(abs(a)/.038)**2.2)) for a in x],.0013,'#4c6b35','clay',nr=6,cap=.6,ao=0))
    for s in (-1,1):
        E=(s*.0315,.1205,.012); I.add(ell(E,(.0185,.0185,.0180),g,'clay',10,15,paint=f),eye((s*.0325,.1225,.0245),.0108,(s*.16,.08,1)),ell((s*.006,.1010,fz(s*.006,.101)-.0005),(.0011,.0014,.0008),'#4c6b35','clay',4,7))
        I.add(rod([(s*.038,.062,.030),(s*.046,.036,.043),(s*.044,.008,.050)],[.0130,.0105,.0100],g,'clay',n=7,nr=11,paint=f),ell((s*.052,.031,-.014),(.020,.030,.034),g,'clay',10,15,paint=f),rod([(s*.060,.012,-.012),(s*.070,.008,.014)],[.0110,.0095],g,'clay',nr=9,paint=f))
        for cx,cz,n0 in ((.045,.054,0),(.072,.016,1)):
            for k in (-1,0,1): a=math.radians(k*36+s*(8+20*n0)); I.add(rod([(s*cx,.0062,cz),(s*cx+math.sin(a)*.021,.0055,cz+math.cos(a)*.021)],[.0070,.0060],g,'clay',nr=8,paint=f))
    return turn(I,-10)
def Spider():
    I=Item('Spider'); c='#8c6d62'; f=skin(.10,.016); H=(0,.062,.030); R=(.047,.044,.042); I.add(ell((0,.074,-.030),(.056,.052,.052),c,'clay',14,22,paint=f),ell(H,R,c,'clay',14,22,paint=f))
    for s in (-1,1):
        d=nrm(A3(s*.40,.16,.90)); I.add(eye(tuple(np.array(H)+np.array(R)*d*.955),.0092,tuple(d)))
        for k,(z,x1,h1,x2,z2) in enumerate(((.034,.078,.066,.086,.066),(.014,.092,.074,.106,.034),(-.008,.092,.078,.108,-.012),(-.028,.082,.080,.096,-.056))):
            q=[(s*.034,.052,z*.8),(s*x1*.74,h1,(z+z2)*.45),(s*x1,h1*.66,z2*.82),(s*x2,.007,z2)]; I.add(*[rod([a,b],[r0,r1],c,'clay',nr=9,paint=f) for (a,b),(r0,r1) in zip(zip(q,q[1:]),((.0100,.0102),(.0102,.0092),(.0092,.0066)))])
    I.add(smile((0,.0535,0),.0105,.0048,.0013,f=onell(H,R,1.012))); return I
def Cow():
    I=Item('Cow'); w='#f2ede3'; br='#96593c'; pk='#f0b6b4'; f=skin(.08,.012); q=N(3)
    def pat(C): 
        def p(c): m=np.max([sm(1.06,.96,np.sqrt(((c.P-A3(*k[:3]))**2/np.array(k[3])**2).sum(-1))+.10*np.sin(np.arctan2(c.P[...,1]-k[1],c.P[...,2]-k[2]+c.P[...,0]-k[0])*3+k[0]*90)) for k in C],0); return cat(f(c),m,tone(w),tone(br))
        return p
    I.add(ell((0,.106,-.022),(.050,.050,.080),w,'clay',16,26,pw=.86,paint=pat([(.045,.138,-.012,(.05,.026,.030)),(.050,.090,.020,(.03,.022,.020)),(.05,.108,-.080,(.05,.030,.020)),(-.05,.128,-.050,(.05,.028,.030)),(-.05,.090,.006,(.03,.018,.020))])))
    H=(0,.158,.066); R=(.048,.046,.044); I.add(ell(H,R,w,'clay',15,24,paint=pat([(.040,.176,.080,(.034,.040,.060))]))); Mz=(0,.133,.098); I.add(ell(Mz,(.040,.029,.028),pk,'clay',12,20,paint=lambda c:.62+top(c,.08)+spk(c,.012)-.30*np.exp(-((np.hypot((np.abs(c.P[...,0])-.016)/.006,(c.P[...,1]-.142)/.0045))**2)/.7)*(c.P[...,2]>.10))); I.add(smile((0,.1235,0),.0140,-.0030,.0010,'#8a5a56',f=onell(Mz,(.040,.029,.028),1.01)))
    for s in (-1,1):
        d=nrm(A3(s*.52,.16,.84)); I.add(eye(tuple(np.array(H)+np.array(R)*d*.955),.0098,tuple(d))); I.add(rod([(s*.024,.192,.058),(s*.031,.212,.058),(s*.029,.226,.060)],[.0095,.0075,.0030],'#ecd9b4','clay',n=7,nr=9))
        o=poly([(0,-.011),(.024,-.017),(.044,-.006),(.046,.006),(.026,.014),(0,.010)],20); M=T(s*.040,.178,.052,rz=s*4)@np.diag([s,1,1,1.]); I.add(slab(o,.013,(0,0,0),br,'clay',.9,.002,cen=(.022,-.001),rings=2,plane='xy',paint=f,back=True).at(M),slab(np.array([.023,-.001])+(o-np.array([.023,-.001]))*.58,.004,(0,0,.0065),pk,'cloth',.8,cen=(.023,-.001),rings=2,plane='xy',back=False).at(M))
        for z in (.026,-.070): hf=lambda c:cat(f(c),sm(.0165,.0145,c.P[...,1]),tone(w),tone(br)); I.add(lathe([(0,0),(.0160,.0),(.0195,.004),(.0192,.015),(.0178,.022),(.0185,.070),(0,.075)],(s*.029,0,z),14,w,'clay',paint=hf))
    I.add(ell((0,.055,-.048),(.018,.014,.018),pk,'clay',7,11),rod([(0,.128,-.098),(0,.118,-.118),(0,.090,-.126),(0,.066,-.124)],[.0050,.0042,.0042,.0040],w,'clay',n=10,nr=7),ell((0,.056,-.125),(.0085,.016,.0085),br,'clay',7,10)); return turn(I,-36)
def Bee():
    I=Item('Bee'); y_='#f4ce4b'; dk='#5d3f30'; C0=(0,.110,0); R=(.063,.058,.092)
    def pt(c): z=c.P[...,2]; m=np.clip(np.exp(-(np.abs(z-.012)/.0155)**8)+np.exp(-(np.abs(z+.042)/.0140)**8),0,1); return cat(.61+top(c,.10)+spk(c,.016,6),m,tone(y_),tone(dk))
    I.add(ell(C0,R,y_,'clay',20,28,paint=pt,f=lambda D:1+.035*np.abs(np.clip(D[...,2],0,1)))); fz=onell(C0,R,1.0)
    for s in (-1,1):
        x,y=s*.0265,.122; z=fz(x,y); d=nrm(A3(x/R[0]**2,(y-C0[1])/R[1]**2,z/R[2]**2)); I.add(eye(tuple(np.array([x,y,z])-d*.002),.0105,tuple(d))); I.add(rod([(s*.016,.156,.058),(s*.020,.178,.070),(s*.028,.188,.080)],[.0040,.0034,.0062],dk,'clay',n=8,nr=8))
        for zz in (.030,-.004,-.034): I.add(rod([(s*.026,.066,zz),(s*.032,.050,zz+.004)],[.0052,.0040],dk,'clay',nr=7))
    I.add(smile((0,.104,0),.0100,.0050,.0013,f=onell(C0,R,1.008)),lathe([(.0105,0),(.0070,.010),(0,.024)],nr=10,col=dk,kind='clay').at(T(0,.110,-.088,rx=-90))); return I
def BeeWing(): o=poly([(0,-.006),(.022,-.026),(.056,-.034),(.086,-.018),(.094,.010),(.078,.032),(.044,.030),(.016,.014),(0,.006)],30)[::-1]; return Item('BeeWing').add(slab(o,.0085,(0,0,0),'#f4f0e3','cloth',.9,.0012,cen=(.05,0),rings=3,paint=lambda c:.72+top(c,.04)-.06*np.exp(-(np.sin(np.arctan2(c.P[...,2],c.P[...,0])*9)/.10)**2)*sm(.02,.05,c.P[...,0]),back=True))
def Duck():
    I=Item('Duck'); y_='#f3d465'; o_='#ee9a3c'; f=skin(.10,.014); H=(0,.292,.046); R=(.086,.083,.082); I.add(ell(H,R,y_,'clay',17,26,paint=f)); P=[]; n=17
    B=(0,.140,-.012); I.add(ell(B,(.098,.084,.126),y_,'clay',18,28,paint=f,f=lambda D:1+.16*np.clip(-D[...,2],0,1)**2*np.clip(D[...,1]+.25,0,1)+.03*np.clip(D[...,2],0,1)),ell((0,.205,.030),(.062,.050,.056),y_,'clay',8,16,paint=f))
    for a,l in ((-16,.058),(0,.070),(16,.058)): I.add(rod([(math.sin(math.radians(a))*.02,.196,-.110),(math.sin(math.radians(a))*.055,.196+l*.62,-.128-l*.22)],[.026,.012],y_,'clay',n=5,nr=10,paint=f))
    for a,l,z in ((-22,.026,.040),(4,.036,.036),(26,.024,.036)): I.add(rod([(math.sin(math.radians(a))*.010,.368,z),(math.sin(math.radians(a))*.034,.374+l*.75,z-.010)],[.0110,.0050],y_,'clay',n=5,nr=8,paint=f))
    for s in (-1,1):
        d=nrm(A3(s*.50,.14,.86)); I.add(eye(tuple(np.array(H)+np.array(R)*d*.958),.0150,tuple(d)))
        o=poly([(.060,.030),(.034,.052),(-.018,.046),(-.062,.018),(-.090,.006),(-.070,-.014),(-.074,-.030),(-.046,-.034),(-.030,-.050),(.012,-.046),(.048,-.018)],36); M=np.eye(4); M[:3,:3]=np.stack([A3(0,0,1),nrm(A3(-s*.22,1,0)),A3(-s,-.22,0)*1/np.linalg.norm([1,.22])*1],1); M[:3,2]=np.cross(M[:3,0],M[:3,1]); M[:3,3]=(s*.092,.146,-.020); m=slab(o,.030,(0,0,0),'#efcd58','clay',.9,.006,cen=(0,0),rings=3,plane='xy',paint=lambda c:.60+spk(c,.014,6)-.12*np.exp(-((np.abs(c.P[...,1]+.012+.25*c.P[...,0])-.0)/.003)**2)*(c.P[...,0]<-.010),back=True).at(M); I.add(m)
        I.add(rod([(s*.040,.075,.0),(s*.044,.018,.012)],[.0125,.0110],o_,'clay',nr=10)); F=poly([(-.014,-.020),(-.040,.040),(-.030,.050),(-.014,.044),(0,.056),(.014,.044),(.030,.050),(.040,.040),(.014,-.020)],30); I.add(slab(F*np.array([1,-1])[None][::1] if 0 else np.c_[F[:,0],-F[:,1]][::-1],.013,(s*.046,.0068,.018),o_,'clay',.9,.002,cen=(0,-.018),rings=3,paint=skin(.08)))
    I.add(ell((0,.270,.130),(.047,.0150,.040),'#f0a044','clay',10,20,paint=skin(.10),f=lambda D:1+.10*np.clip(D[...,2],0,1)*np.abs(D[...,0])),ell((0,.259,.122),(.036,.0105,.030),'#dd8432','clay',8,16,paint=skin(.08)))
    for s in (-1,1): I.add(ell((s*.012,.2835,.134),(.0024,.0014,.0030),'#a95f22','clay',4,6))
    return turn(I,-28)
def Beaver():
    I=Item('Beaver'); c='#a2673f'; dk='#6f4a39'; lt='#d3a67c'; f=skin(.10,.018); H=(0,.375,.030); R=(.150,.135,.125); bel=lambda q:cat(f(q),sm(.0,.12,q.N[...,2]-.62-.5*q.N[...,0]**2)*(q.P[...,1]<.30),tone(c),tone('#bd8558')); I.add(ell((0,.180,-.010),(.160,.178,.140),c,'clay',18,28,paint=bel,f=lambda D:1+.07*np.clip(-D[...,1],0,1)),ell(H,R,c,'clay',18,28,paint=f))
    for s in (-1,1):
        d=nrm(A3(s*.52,.10,.85)); I.add(eye(tuple(np.array(H)+np.array(R)*d*.958),.0230,tuple(d))); I.add(ell((s*.108,.488,.014),(.036,.038,.022),c,'clay',9,14,paint=f),ell((s*.108,.488,.031),(.021,.022,.010),'#7f4f33','clay',7,11)); I.add(ell((s*.030,.345,.146),(.036,.030,.026),lt,'clay',9,14,paint=f))
        I.add(rod([(s*.140,.262,.045),(s*.158,.196,.085),(s*.100,.158,.140),(s*.070,.166,.152)],[.040,.038,.030,.026],c,'clay',n=11,nr=12,paint=f),ell((s*.066,.170,.154),(.027,.024,.022),dk,'clay',8,12,paint=f)); 
        for k in (-1,0,1): I.add(rod([(s*.060+k*.012,.166,.166),(s*.056+k*.014,.152,.176)],[.0085,.0060],dk,'clay',nr=7))
        I.add(ell((s*.088,.026,.105),(.052,.026,.070),dk,'clay',9,14,paint=f)); I.add(*[rod([(s*.088+k*.026,.020,.150),(s*.088+k*.032,.016,.182)],[.0165,.0125],dk,'clay',nr=9,paint=f) for k in (-1,0,1)])
    I.add(ell((0,.374,.160),(.030,.022,.018),'#4c332c','clay',9,14,paint=lambda q:.60+.22*np.exp(-((q.N@nrm(A3(-.35,.75,.6))-1)/.05)**2)),*[box((s*.0115,.305,.150),(.021,.044,.014),.004,'#fbf7ee','clay',ax=1) for s in (-1,1)])
    o=poly([(-.045,0),(-.078,.080),(-.092,.170),(-.072,.250),(0,.285),(.072,.250),(.092,.170),(.078,.080),(.045,0)],36); hatch=lambda q:.58+top(q,.05)-.13*np.maximum(np.exp(-(np.sin((q.P[...,0]+q.P[...,1])*70)/.16)**2),np.exp(-(np.sin((q.P[...,0]-q.P[...,1])*70)/.16)**2)); I.add(slab(o,.040,(0,0,0),dk,'clay',.9,.008,cen=(0,.14),rings=4,plane='xy',paint=hatch,back=True).at(T(.110,.060,-.110,rz=-52,rx=-14))); return turn(I,-12)
ANI=[Crab,Whale,BflyBody,lambda:bwing(0,'#f0a864','#f6d777'),lambda:bwing(1,'#ee9fb0','#fbe2c2'),lambda:bwing(2,'#86bce4','#d3eede'),Rabbit,Frog,Spider,Cow,Bee,BeeWing,Duck,Beaver]
if __name__=='__main__':
    W_=sys.argv[1].split(',') if len(sys.argv)>1 else None; A=[f() for f in ANI]; bake([i for i in A if not W_ or i.name in W_],'fine_test',2048,1024,den=560)
