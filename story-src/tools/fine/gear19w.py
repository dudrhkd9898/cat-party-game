# 맷돌에서 나오는 새 낱말의 물건(gear19.py 가 부름): 금 김 불 복 담 쌈 삼 발 강 꿀 공 묵 노 배 구름
from gear19 import *
from gear13 import leafp, top, spk, w3
from wears import puff
def Ball():      # 물놀이 공: 여섯 폭, 위아래 동그란 마개
    I=Item('Ball'); C=[tone(c,.55,.5) for c in ('#f07f70','#fdf3e2','#5fb8b0','#fdf3e2','#f6c95a','#fdf3e2')]; R=.170; cap_=tone('#fdf3e2',.66,.4)
    def pt(c): a=(ang_(c)/(2*pi)+.04)%1*6; k=np.floor(a).astype(int)%6; f=a-np.floor(a); r=np.hypot(c.P[...,0],c.P[...,2]); s=np.minimum(f,1-f)*r*2*pi/6; t=.62+.09*c.N[...,1]-.16*np.exp(-(s/.0022)**2)*(r>.034); o=np.stack([ramp(t,q) for q in C])[k,np.arange(k.shape[0])[:,None],np.arange(k.shape[1])]; m=soft(.034-r,.0016)[...,None]; o=o*(1-m)+ramp(t-.14*np.exp(-((r-.034)/.0022)**2),cap_)*m; return o
    return I.add(ell((0,R,0),(R,R,R),'#fdf3e2','clay',20,48,paint=pt)).at_() if 0 else I.add(ell((0,R,0),(R,R,R),'#fdf3e2','clay',20,48,paint=pt).at(T(0,R,0,rx=16,rz=-12)@T(0,-R,0)))
def plate(R,col='#fbf3e6',y=0.): return lathe([(0,y+.008),(R*.60,y+.006),(R*.66,y),(R*.72,y+.004),(R*.98,y+.022),(R,y+.027),(R*.985,y+.031),(R*.74,y+.016),(R*.60,y+.013),(0,y+.013)],nr=36,col=col,kind='clay',paint=lambda c:.68+.05*c.N[...,1]-.10*np.exp(-((np.hypot(c.P[...,0],c.P[...,2])-R*.90)/.004)**2))
def Jelly():      # 도토리묵: 물결 칼로 썬 두 쪽을 앞에 뉘고, 위에 양념·깨·쪽파
    I=Item('Jelly'); I.add(plate(.215)); br='#a47a5c'; jp=lambda c:.60+.10*c.N[...,1]+spk(c,.014,9)-.05*sm(.05,.0,c.P[...,1]-.012)
    I.add(*[p.at(T(0,.070,-.035)) for p in board(rc(-.150,-.057,.150,.057),.150,.016,0,br,'clay',along='x',c=.014,h=.06,paint=jp,edge=jp,back=True)])
    x=np.linspace(-.062,.062,29); w=.0045*np.sin(x*pi*2/.0248); sl=lambda:sg.Polygon([(a,.052+b) for a,b in zip(x,w)]+[(a,-.052+b) for a,b in zip(x[::-1],w[::-1])]); 
    for X,Z,ry,y in ((-.066,.112,8,.022),(.070,.108,-12,.022)): I.add(*[p.at(T(X,y+.014,Z,rx=-78,ry=ry)) for p in board(sl(),.026,.005,0,'#b08566','clay',c=0,h=.02,paint=jp,edge=jp,back=True)])
    sa=poly([(-.085,.01),(-.055,.038),(-.010,.030),(.030,.042),(.080,.026),(.092,-.010),(.060,-.036),(.010,-.028),(-.045,-.038),(-.088,-.018)],44); I.add(slab(sa,.0085,(0,.1295,-.035),'#8c3f28','clay',.8,.002,cen=(0,0),rings=3,back=False,paint=lambda c:.56+.10*c.N[...,1]+spk(c,.03,6))); q=N(3)
    for i in range(16): I.add(ell((0,0,0),(.0036,.0022,.0060),'#f7e6bd','clay',5,7).at(T(q.uniform(-.070,.074),.1365,-.035+q.uniform(-.026,.026),ry=q.uniform(0,180))))
    for i in range(9): I.add(lathe([(.0048,0),(.0078,.0),(.0080,.005),(.0048,.005)],nr=9,col='#79b356' if i%3 else '#cfe3a5',kind='clay').at(T(q.uniform(-.064,.068),.1335,-.035+q.uniform(-.022,.022),rx=q.uniform(-30,30),rz=q.uniform(-30,30))))
    return I
def Gold():      # 금덩이 셋: 사다리꼴 막대, 윗면에 별 도장
    I=Item('Gold'); tz=lambda k=1.:sg.Polygon([(-.036*k,0),(.036*k,0),(.0265*k,.046*k),(-.0265*k,.046*k)]); g='#f3c043'
    def bar(M): 
        L=[p.at(M) for p in board(tz(),.142,.006,0,g,'metal',along='x',c=.006,h=.05,paint=lambda c:.62+spk(c,.012,6),edge=lambda c:.62+.05*c.N[...,1]+spk(c,.012,6),back=True)]; a=np.linspace(0,2*pi,11); s=np.stack([np.where(np.arange(11)%2,.0062,.0145)*np.sin(a),np.where(np.arange(11)%2,.0062,.0145)*np.cos(a)],-1); st=sg.Polygon(s[:-1])
        def tp(c): u,v=c.P[...,0],c.P[...,1]; e=np.minimum(.0195-np.abs(u),.058-np.abs(v)); D=shapely.distance(st,shapely.points(np.stack([u,v],-1).reshape(-1,2))).reshape(u.shape); return .64+spk(c,.010,6)-.15*np.exp(-(e/.0016)**2)-.20*soft(.0012-D,.0012)
        return L+[p.at(M@T(0,.0462,0,rx=-90)) for p in board(rc(-.0245,-.066,.0245,.066),.002,.0008,0,g,'metal',c=.003,h=.1,paint=tp)[:1]]
    import shapely
    for x,z,y,ry in ((-.052,.004,0,76),(.050,-.006,0,100),(.002,.0,.047,88)): I.add(*bar(T(x,y,z,ry=ry-90+(0 if y else 0))))
    return I
def Gim():      # 김 세 장: 얇고 살짝 물결진 짙은 초록, 소금 알갱이
    I=Item('Gim'); q=N(5)
    for k,(x,z,y,ry) in enumerate(((.014,-.022,.006,-14),(-.010,.012,.018,9),(.006,.0,.030,-3))):
        u=np.linspace(-1,1,13); v=np.linspace(-1,1,10); U,V=np.meshgrid(u,v,indexing='ij'); Y=.0075*np.sin(U*2.6+k*2)+.0055*np.sin(V*3.1+k)+.010*np.maximum(0,U*V)**1.5*(1 if k==2 else .2); P=np.stack([U*.140*(1+.012*np.sin(V*9+k)),Y,V*.108*(1+.012*np.sin(U*8+k*3))],-1)
        def pt(c): n=N(40+c.id).standard_normal(c.a.shape); g=(lambda g_:g_/g_.std())(gaussian_filter(n,(2.2,7),mode='wrap')); f=(lambda g_:g_/g_.std())(gaussian_filter(n,1.2,mode='wrap')); return .54+.055*g+.03*f+.10*np.clip(c.N[...,1],-1,1)
        I.add(thick(P,.0050,'#3f5d47','clay',back=.5,den=.9,paint=pt).at(T(x,y,z,ry=ry)))
        if k==2: Yf=lambda a,b:.0075*math.sin(a*2.6+k*2)+.0055*math.sin(b*3.1+k)+.010*max(0,a*b)**1.5; I.add(box((0,0,0),(.0052,.0040,.0050),.0012,'#fffdf5','clay').at(*[(lambda a,b:T(x,y,z,ry=ry)@T(a*.14,Yf(a,b)+.004,b*.108,ry=q.uniform(0,90)))(q.uniform(-.85,.85),q.uniform(-.85,.85)) for _ in range(22)]))
    return I
def Fire():
    I=Item('Fire'); O=['#ffa040','#fc7c34','#f45a2e','#ea4629']; Y=['#fff3b4','#ffe37e','#ffca54','#ffb443']
    return I.add(fl(.235,.066,.22,(0,0,-.006),1,O),fl(.170,.050,.36,(.048,0,.004),2,O,-18),fl(.158,.047,.36,(-.050,0,.002),3,O,198),fl(.140,.043,.18,(.003,0,.036),4,Y,0),fl(.090,.029,.32,(.036,0,.034),5,Y,-24),fl(.084,.027,.32,(-.035,0,.032),6,Y,204))
def Bok():      # 복주머니: 주름 잡힌 목, 금빛 끈과 술, 앞에 꽃무늬
    I=Item('Bok'); r_='#e25a50'; pl=11; f=.72
    pr=[(0,.004),(.040,.0),(.078,.012),(.1035,.050),(.1040,.086),(.084,.124),(.052,.148),(.0405,.158),(.0400,.166),(.052,.180),(.068,.205),(.074,.216)]; bp=lambda a,t:1+.050*np.cos(a*pl)*np.exp(-((t-.74)/.13)**2)+.075*np.cos(a*pl)*sm(.80,1.,t); 
    def pt(c):
        a=ang_(c); y=c.P[...,1]; t=felt(.018)(c)-.02+.07*np.cos(a*pl)*np.exp(-((y-.150)/.028)**2)+.05*np.cos(a*pl)*sm(.17,.21,y); X,Y=c.P[...,0],y-.074; fr=c.P[...,2]>0; R_=np.hypot(X,Y); an=np.arctan2(Y,X); pe=.030*(.80+.26*np.abs(np.cos(an*2.5+pi/4))); m=soft(pe-R_,.0014)*fr; m2=soft(.0088-R_,.0014)*fr; o=ramp(t,tone(r_,.52,.5)); m=m*(1-.8*soft(.0009-np.abs(np.sin(an*2.5+pi/4))*R_,.0010)*(R_>.0085)*(R_<.024))
        o=o*(1-m[...,None])+ramp(t+.05,tone('#f9c74f',.6,.5))*m[...,None]; o=o*(1-m2[...,None])+ramp(t,tone('#f08a3c',.6,.5))*m2[...,None]; e=np.exp(-((y-.2125)/.0035)**2)[...,None]*.0; return o*(1-e)+255*e
    L=lathe(pr,nr=66,col=r_,kind='cloth',round_=26,bump=bp,paint=pt); L.P=L.P*np.array([1,1,f]); L.out=L.out*np.array([1,1,1/f]); I.add(L)
    q=lathe([(.0755,.2150),(.0715,.2190),(.060,.205),(.040,.178),(.0,.170)],nr=66,col='#b63f39',kind='cloth',bump=lambda a,t:1+.075*np.cos(a*pl)*sm(1.,.1,t),paint=lambda c:.50+.05*np.cos(ang_(c)*pl)); q.P=q.P*np.array([1,1,f]); q.out=np.broadcast_to([0,1.,0],q.P.shape); I.add(q)
    a=np.linspace(0,2*pi,41); g='#f6c24a'
    for y in (.1575,.1665): I.add(rope(np.stack([.0445*np.cos(a),0*a+y,.0445*f*1.10*np.sin(a)],-1),.0052,0,g,nr=7,closed=True))
    z0=.0445*f*1.10+.004
    for s in (-1,1):
        t=np.linspace(0,1,15); I.add(rod(np.stack([s*.030*np.sin(t*pi)**.8,.162+.015*np.sin(t*2*pi)+.006*np.sin(t*pi),z0+.004+.006*np.sin(t*pi)],-1),.0042,g,'cloth',nr=7)); e=(s*.030,.108,z0+.036); I.add(rod([(0,.162,z0+.002),(s*.012,.140,z0+.022),e],.0042,g,'cloth',n=9,nr=7,up=(0,0,1)),ell(e,(.0082,.0082,.0082),'#f08a3c','clay',8,11),lathe([(.0045,0),(.0085,-.006),(.0100,-.026),(.0098,-.028),(0,-.028)][::-1],e,12,g,'cloth',paint=lambda c:.60+.12*np.cos(ang_(c)*9)))
    I.add(ell((0,.162,z0+.003),(.0080,.0078,.0070),g,'cloth',8,11)); return I
def Dam():      # 돌담: 흙에 박힌 둥근 돌, 기와지붕
    I=Item('Dam'); q=N(7); W=.70; H=.232; D=.108; I.add(*[p.at(T(0,H/2+.004,0)) for p in board(rc(-W/2,-H/2,W/2,H/2),D,.010,0,'#d9b98f','clay',along='x',c=.010,h=.10,paint=lambda c:.60+spk(c,.03,3)+spk(c,.02,9,2),back=True)]); C=['#b5a8a6','#a99c9e','#c3b7b1','#ab9da3','#beb0a6']
    for s in (-1,1):
        y=.012
        for k,h in enumerate((.064,.058,.056,.044)):
            x=-W/2-.012+(.03 if k%2 else 0.)
            while x<W/2-.012:
                w=q.uniform(.066,.108); w=min(w,W/2+.012-x) if W/2+.012-x-w>.03 else W/2+.012-x; a=q.uniform(0,6); I.add(ell((x+w/2,y+h/2,s*(D/2-.004)),(w/2-.0028,h/2-.0026,.0205),C[q.integers(5)],'clay',6,12,pw=.76,paint=lambda c:.61+.07*c.N[...,1]+spk(c,.018,5))); x+=w
            y+=h
    zz=.112; yt=.312; dy=.070      # 지붕: 앞뒤로 기운 판, 그 위에 수키와
    for s in (-1,1):
        b=np.array([[(x,H-.004+0*x,s*zz) for x in (-W/2-.036,W/2+.036)],[(x,yt-.012,0) for x in (-W/2-.036,W/2+.036)]]); n=nrm(A3(0,zz,s*dy)); Ls=math.hypot(zz,yt-.012-H+.004); rx=math.degrees(math.atan2(yt-.012-H+.004,zz)); M=T(0,(H+yt)/2-.004,s*zz/2)@T(ry=0 if s>0 else 180)@T(rx=rx); I.add(box((0,0,0),(W+.072,.018,Ls+.012),.006,'#6d7480','clay',paint=lambda c:.56+spk(c,.02,6)).at(M))
        for i in range(12): x=-W/2-.012+(W+.024)*i/11; P=loft(np.array([(0,0,-Ls/2-.004),(0,.0,-Ls/2*.3),(0,0,Ls/2*.4),(0,0,Ls/2+.010)]),circ(.0165,9),(0,1,0),.25); I.add(Part(P,'#7f8793','clay',(0,1),paint=lambda c:.60+.10*c.N[...,1]+spk(c,.02,7)-.16*np.exp(-((((c.P[...,2]+.2)/.044)%1-.5)/.06)**2)).at(M@T(x,.0125,0)),ell((x,.0125,Ls/2+.012),(.0178,.0178,.0060),'#8f97a2','clay',4,10).at(M))
    I.add(rod([(-W/2-.050,yt+.004,0),(-W/2*.5,yt,0),(W/2*.5,yt,0),(W/2+.050,yt+.004,0)],.0225,'#767e8a','clay',n=9,nr=14,paint=lambda c:.60+.10*c.N[...,1]+spk(c,.02,7))); [I.add(ell((s*(W/2+.052),yt+.004,0),(.008,.0270,.0270),'#8f97a2','clay',7,14)) for s in (-1,1)]; return I
def Ssam():      # 상추쌈: 가장자리가 물결치는 상추에 밥, 쌈장, 고기 한 점
    I=Item('Ssam'); def_=0; a=np.linspace(0,2*pi,91); R=[]; t=np.linspace(0,1,11); L=tone('#86c054',.50,.55); E_=tone('#cfe894',.6,.5)
    for u in t: r=.030+.064*np.sin(min(1.,u*1.25)*pi/2)**.9-.006*sm(.75,1,u); y=.002+.086*u**1.55; w=sm(.55,1.,u); R.append(np.stack([(r+w*(.0085*np.sin(a*7+.4)+.0045*np.sin(a*15)))*np.sin(a),y+w*(.0062*np.sin(a*8+1.)+.0045*np.sin(a*5)),(r+w*(.0085*np.sin(a*7+.4)+.0045*np.sin(a*15)))*np.cos(a)*.90],-1))
    R=np.array(R); P=np.concatenate([[R[0]*np.array([.02,1,.02])],R,[R[-1]*np.array([.975,1,.975])+[0,.0015,0]],R[::-1]*np.array([.93,1,.93])+np.array([0,.003,0])]); o=P-np.array([0,.075,0]); o[len(t)+2:]*=-1
    def pt(c): a_=ang_(c); y=c.P[...,1]; g=np.abs(np.sin(a_*4.5+.5*np.sin(y*60))); t_=.61+spk(c,.020,5)+.12*np.exp(-(g/.13)**2)-.04*np.cos(a_*18+y*90)*sm(.02,.07,y); m=soft(y-.078+.005*np.sin(a_*11),.020)*.85; return cat(t_,m,L,E_)
    I.add(Part(P,'#8fc65b','clay',(0,1),out=o,paint=pt)); q=N(4)
    I.add(ell((0,.060,0),(.076,.040,.068),'#fbf7ee','clay',9,20,paint=lambda c:.74+.05*c.N[...,1])); C=[]
    for i in range(60): z=q.uniform(.15,1); b=q.uniform(0,2*pi); d=A3(math.sqrt(1-z*z)*math.cos(b),z,math.sqrt(1-z*z)*math.sin(b)); C.append(T(*(A3(0,.060,0)+d*A3(.076,.041,.068)),rx=q.uniform(0,180),ry=q.uniform(0,360)))
    I.add(ell((0,0,0),(.0050,.0044,.0092),'#fffdf6','clay',5,7,paint=lambda c:.76+0*c.a,ao=.5).at(*C)); I.add(slab(poly([(-.040,.006),(-.030,.026),(.0,.024),(.030,.030),(.042,.006),(.030,-.022),(-.004,-.026),(-.032,-.020)],28),.015,(.004,.104,.004),'#a8623f','clay',.8,.003,cen=(0,0),rings=3,paint=lambda c:.60+.07*np.sin(c.P[...,0]*170)+spk(c,.03,4)).at(T(rx=6,rz=-5)))
    I.add(ell((-.004,.116,.004),(.020,.0115,.017),'#c4452f','clay',9,15,f=lump(6,.10,5,3.),paint=lambda c:.58+.10*c.N[...,1]+spk(c,.04,4))); 
    for x,z,ry in ((.020,-.010,20),(-.024,.014,-40)): I.add(slab(circ(.0092,14),.0036,(0,0,0),'#f7efd6','clay',.5,.0006,cen=(0,0),rings=1).at(T(x,.1165,z,rx=-14,rz=10,ry=ry)))
    return I
def Sam():      # 인삼: 사람처럼 갈라진 뿌리, 잔뿌리, 손바닥 잎과 빨간 열매
    I=Item('Sam'); c_='#ecd2a4'; rg=lambda c:.64+spk(c,.014,(2,10))-.12*np.exp(-(((c.a*c.la/.0125+.25*np.sin(c.b*9))%1-.5)/.10)**2)*(N(3+c.id).random()*.0+.8); R=lambda P,r,**k:rod(P,r,c_,'clay',up=(0,0,1),paint=rg,cap=.7,**k)
    I.add(R([(0,.176,0),(.001,.160,0),(-.002,.130,0),(0,.100,0),(.002,.080,0)],[.0125,.0215,.0275,.0255,.0200],n=17,nr=16)); I.add(R([(.004,.094,0),(.020,.066,.004),(.026,.036,.004),(.038,.004,.0)],[.0170,.0150,.0105,.0032],n=13,nr=12),R([(-.004,.094,0),(-.019,.064,.0),(-.022,.034,.004),(-.034,.008,.004)],[.0170,.0145,.0098,.0030],n=13,nr=12)); I.add(R([(.018,.142,0),(.040,.126,.004),(.056,.104,.004),(.070,.096,0)],[.0095,.0080,.0052,.0022],n=11,nr=10),R([(-.018,.138,0),(-.040,.128,.004),(-.058,.112,.002),(-.072,.110,0)],[.0095,.0076,.0050,.0022],n=11,nr=10))
    for p in (((.026,.040,.002),(.044,.034,.004),(.056,.022,.0)),((-.024,.036,.003),(-.042,.034,.004),(-.052,.022,.002)),((.056,.104,.004),(.066,.112,.006),(.078,.114,.002)),((.036,.010,.0),(.044,-.0,.004),(.058,-.002,.0)),((-.020,.062,.004),(-.034,.060,.010),(-.044,.050,.012))): I.add(R(p,[.0040,.0030,.0014],n=7,nr=7))
    I.add(rod([(0,.170,0),(.001,.196,0),(0,.216,0)],[.0062,.0050,.0056],'#7fae58','clay',n=6,nr=9,up=(0,0,1)))
    for k,(a,b) in enumerate(((-66,24),(0,34),(66,24))):
        t=math.radians(a); e=A3(math.sin(t)*.046,.216+math.cos(t)*.030,.004+.004*(k==1)); I.add(rod([(0,.214,0),tuple(A3(0,.214,0)*.4+e*.6+A3(0,.004,0)),tuple(e)],.0036,'#7fae58','clay',n=7,nr=7,up=(0,0,1)))
        for j,(d,s) in enumerate(((-50,.72),(0,1.),(50,.72))): I.add(leafp([(0,-.024),(.013,-.012),(.0155,.006),(.008,.024),(0,.034),(-.008,.024),(-.0155,.006),(-.013,-.012)],.0062,'#79b154',T(*e,rz=-a*.8-d,rx=-16)@T(0,.022*s,0,s=s),dome=.005))
    for x,y,z in ((0,.232,.014),(.0125,.226,.016),(-.0125,.226,.016),(.0,.220,.020),(.007,.238,.008),(-.008,.238,.008)): I.add(ell((x,y,z),(.0088,.0088,.0088),'#e0463c','clay',8,11,paint=lambda c:.60+.08*c.N[...,1]+.2*np.exp(-((c.N@nrm(A3(-.4,.6,.7))-1)/.03)**2)))
    return I
def Foot():      # 고양이 발바닥: 발목에서 올라온 앞발, 분홍 젤리. 젤리가 앞(+z)
    I=Item('Foot'); c_='#fbf0e0'; pk='#f1a0a4'; fu=lambda c:.70+.06*c.N[...,1]+spk(c,.014,6)
    I.add(ell((0,.108,-.002),(.086,.082,.050),c_,'clay',16,26,pw=.92,paint=fu),lathe([(0,.0),(.050,.0),(.058,.006),(.058,.020),(.056,.044),(.050,.070),(0,.074)],(0,0,-.004),26,c_,'clay',round_=16,paint=fu)); 
    for x,y,s in ((-.0670,.166,.92),(-.0245,.192,1.06),(.0245,.192,1.06),(.0670,.166,.92)): I.add(ell((x,y,.0),(.0285*s,.0330*s,.0360*s),c_,'clay',12,18,paint=fu),ell((x*1.01,y+.002,.0290*s),(.0150*s,.0185*s,.0120*s),pk,'clay',9,14,paint=lambda c:.62+.09*c.N[...,1]))
    o=poly([(0,.034),(.020,.026),(.036,.004),(.040,-.018),(.026,-.030),(.010,-.024),(0,-.026),(-.010,-.024),(-.026,-.030),(-.040,-.018),(-.036,.004),(-.020,.026)],40); I.add(slab(o,.020,(0,0,0),pk,'clay',.95,.008,cen=(0,0),rings=4,plane='xy',back=False,paint=lambda c:.62+.09*c.N[...,1]).at(T(0,.112,.0435))); a=np.linspace(0,2*pi,41); I.add(ring_(np.stack([.0635*np.cos(a),0*a+.030,-.004+.0635*np.sin(a)],-1),.010,'#7fc4bd')); I.add(ell((0,.026,.062),(.0135,.0150,.0120),'#f6c24a','metal',10,14)); return I
def ring_(p,r,col): return Part(loft(p,circ(r,9),(0,1,0),0,closed=True),col,'cloth',(1,1),paint=lambda c:.62+.05*np.sin(c.a*2*pi*46))
def Pool():      # 강 한 토막: 풀밭 사이를 굽이쳐 흐르는 물. 물 윗면 y=.052
    I=Item('Pool'); a=np.linspace(0,2*pi,61); f=lambda a:1+.05*np.sin(a*3+1)+.035*np.sin(a*5); o=np.stack([.335*np.cos(a)*f(a),.195*np.sin(a)*f(a)],-1); cz=lambda x:.060*np.sin(x*9.5+.3); hw=lambda x:.066+.022*np.sin(x*7+2); G1,E1=tone('#a9cf72',.55,.45),tone('#c39a6c',.55,.45); W1=tone('#7cc7d6',.6,.6)
    def h(x,z): d=np.abs(-z-cz(x))-hw(x); return -.026*sm(.012,-.010,d)
    def pt(c):
        x,z=c.P[...,0],c.P[...,2]; d=np.abs(-z-cz(x))-hw(x); t=.63+spk(c,.025,5)+spk(c,.014,2,3); t=t-.05*np.exp(-((d-.020)/.010)**2); m=np.clip(soft(.008-d,.004)+soft(.046-c.P[...,1],.010),0,1); return cat(t,m,G1,E1)
    q=np.linspace(0,1,17); X=np.array([o*s for s in q]); Y=.062+h(X[...,0],-X[...,1])+.004*np.sin(X[...,0]*23)*np.cos(X[...,1]*27); e=[np.c_[o[:,0]*k,np.full(61,0.),-o[:,1]*k]+np.outer(np.ones(61),[0,y,0]) for k,y in ((1.012,.052),(1.016,.040),(1.010,.012),(.985,.0))]; e[0][:,1]+=h(o[:,0]*1.01,-o[:,1]*1.01); P=np.concatenate([np.stack([X[...,0],Y,-X[...,1]],-1),np.stack(e)]); ou=np.zeros(P.shape); ou[:17,:,1]=1; ou[17:]=P[17:]*np.array([1,0,1]); I.add(Part(P,'#a9cf72','cloth',(0,1),out=ou,paint=pt))
    x=np.linspace(-.352,.352,41); v=np.linspace(-1,1,9); XX=x[:,None]*np.ones(9); ZZ=cz(x)[:,None]+hw(x)[:,None]*v[None]*1.03; lim=np.interp(np.abs(XX),[0,.352],[1,1]); inside=lambda X_,Z_:np.minimum(1,1.012*np.vectorize(lambda a_:float(f(a_)))(np.arctan2(Z_/.195,X_/.335))/np.maximum(np.hypot(X_/.335,Z_/.195),1e-6)); k=inside(XX,ZZ); XX,ZZ=XX*k,ZZ*k; 
    def wp(c): y_=np.abs(-c.P[...,2]-cz(c.P[...,0]))/hw(c.P[...,0]); t=.60+.05*np.sin(c.P[...,0]*60+3*np.sin(c.P[...,2]*40)); f_=soft(np.sin(c.P[...,0]*34+4*np.sin(-c.P[...,2]*26+1)+(-c.P[...,2]-cz(c.P[...,0]))*70)-.86,.10)*sm(.92,.7,y_)*.8+soft(y_-.86,.05)*.85; return ramp(t,W1)*(1-f_[...,None])+np.array([252,253,250.])*f_[...,None]
    I.add(Part(np.stack([XX,np.full(XX.shape,.052),-ZZ],-1),'#7cc7d6','clay',(0,0),out=np.broadcast_to([0,1.,0],XX.shape+(3,)),paint=wp,ao=.4))
    for x_,z_,s,sd in ((-.215,-.130,.034,1),(-.180,-.150,.022,2),(.205,.112,.032,3),(.030,.150,.024,4)): I.add(rock_((x_,.060+s*.3,z_),(s*1.2,s*.85,s),sd,nu=8,nr=16,col='#b3aaa8'))
    from nature import Tuft
    for x_,z_,s in ((-.080,-.142,.42),(.160,-.120,.46),(-.245,.050,.42),(.110,.140,.38)): I.add(*mv(Tuft('t',5,3),T(x_,.058,z_,s=s)).parts)
    return I
def Honey():      # 꿀단지: 넘쳐흐르는 꿀, 꿀 뜨는 막대
    I=Item('Honey'); A,B=tone('#e6cfa8',.56,.5),tone('#f3a927',.56,.55); drip=lambda a:.150-.018-.020*np.maximum(0,np.cos(a*3+.4))**1.5-.036*np.maximum(0,np.cos(a*2-1.1))**3-.010*np.cos(a*5)
    def pt(c): a=ang_(c); y=c.P[...,1]; m=soft(y-drip(a),.0020)*(c.i>3); t=.61+.05*c.N[...,1]+spk(c,.012,7); e=np.exp(-((y-drip(a)-.004)/.004)**2)*.12; ln=np.exp(-((y-.040)/.0022)**2)*.14+np.exp(-((y-.047)/.0022)**2)*.14; return cat(t+e*m-ln*(1-m),m,A,B)
    I.add(lathe([(0,.004),(.056,.004),(.064,.0),(.074,.006),(.090,.034),(.0975,.070),(.0945,.106),(.082,.136),(.075,.148),(.076,.156),(.086,.160),(.0885,.168),(.086,.176),(.078,.178),(.070,.172),(.068,.160),(0,.158)],nr=48,col='#e6cfa8',kind='clay',paint=pt)); I.add(slab(circ(.0705,28),.008,(0,.166,0),'#f3a927','clay',.4,.004,cen=(0,0),rings=3,back=False,paint=lambda c:.64+.06*np.sin(np.hypot(c.P[...,0]-.02,c.P[...,2])*170)))
    M=T(.016,.150,.004,rz=-21,rx=6); I.add(rod([(0,.030,0),(0,.075,0),(0,.128,0)],[.0062,.0060,.0084],'#b97f4e','wood',n=7,nr=10,up=(0,0,1),paint=w3).at(M)); I.add(lathe([(0,0),(.012,.002)]+[v for k in range(4) for v in ((.0185-.001*abs(k-1.5),.004+k*.010),(.0185-.001*abs(k-1.5),.0095+k*.010),(.0125,.0115+k*.010),(.0125,.0130+k*.010))][:-1]+[(.0075,.047),(0,.050)],nr=20,col='#c58d59',kind='wood',paint=w3).at(M@T(0,-.006,0)))
    o=poly([(-.026,.016),(0,.020),(.026,.016),(.029,0),(.026,-.016),(0,-.020),(-.026,-.016),(-.029,0)],26); return I
def OarW(): I=Item('Oar'); I.parts=ROar(0).parts+ROar(1).parts; return mv(I,T(.232,.022,0,s=.545)@T(rx=-14))
def Dinghy():      # 나무배: 널을 겹쳐 댄 겉, 난간, 앉는 널 둘, 하늘색 띠. 앞이 +x
    I=Item('Dinghy'); n=35; t=np.linspace(-1,1,n); L=.60; W=lambda t:.245*np.clip(1-np.abs(t)**2.5,0,1)**.62; W0=lambda t:np.where(t<0,np.maximum(W(t),.158),W(t)); top_=lambda t:.262+.055*t**2+.018*np.maximum(t,0)**2; kl=lambda t:.028+.085*np.maximum(np.abs(t)-.45,0)**2*2.1; m=17; ph=np.linspace(0,pi,m); sc=lambda t,q,d=0.:(lambda w,y1,y0:(-(w-d)*np.sign(np.cos(q))*np.abs(np.cos(q))**.72,y1-(y1-y0-d)*np.sin(q)**.80))(np.maximum(W0(t),.004+d*1.0),top_(t),kl(t))
    P=[]; d=.017
    for u in t: 
        x=u*L; x_in=min(x,L-.045); u2=x_in/L; o=[(x,sc(u,q)[1],sc(u,q)[0]) for q in ph]; i=[(x_in,sc(u2,q,d)[1],sc(u2,q,d)[0]) for q in ph[::-1]]; P.append(o+i+[o[0]])
    P=np.array(P,float); C0=np.stack([t*L,np.full(n,.17),0*t],-1); ou=P-C0[:,None]; ou[:,m:2*m]*=-1; ou[:,-1]=ou[:,0]; BL=tone('#7fb6cf',.55,.5); BR_=tone('#c08a5a',.52,.5)
    def pt(c): j=c.j; o_=j<m-.5; q=np.where(o_,j,2*m-1-j)/(m-1)*pi; k=np.minimum(q,pi-q); y=(k/(pi/2))*5; f=y%1; t_=.60+grain(c,(40,2.4),.026)-.22*np.exp(-(f/.07)**2)*(y>.3)-.10*np.exp(-((1-f)/.10)**2)+.05*np.exp(-((f-.2)/.15)**2)-.05*(~o_); return cat(t_,soft(1-y,.03)*o_,BR_,BL)
    I.add(Part(P,'#c08a5a','wood',(0,1),out=ou,paint=pt))
    for s in (-1,1): I.add(rod([(u*L,float(top_(u))+.006,s*max(float(W0(u))-.006,.0)) for u in np.linspace(-1.,.985,29)],.0150,'#a26d43','wood',nr=9,paint=w3))
    tr=[(float(sc(-1.,q)[0]),float(sc(-1.,q)[1])) for q in np.linspace(0,pi,19)]; I.add(*[p.at(T(-L+.012,0,0,ry=-90)) for p in board(sg.Polygon(tr).buffer(.001),.026,.006,0,'#c08a5a','wood',along='x',c=0,h=.05,paint=w3,back=True)])
    ys=float(top_(-1.))+.006; I.add(rod([(-L*1.0,ys,-.172),(-L*1.0,ys+.004,0),(-L*1.0,ys,.172)],.0165,'#a26d43','wood',n=7,nr=9,paint=w3),ell((L*.985,.345,0),(.022,.030,.018),'#a26d43','wood',8,12,paint=w3))
    for x,w in ((-.250,.070),(.130,.074)): u=x/L; hw=float(W0(np.float64(u)))-.020; I.add(box((x,.205,0),(w,.022,hw*2),.006,'#d3a06f','wood',ax=2,paint=w3))
    I.add(box((-.02,.052,0),(.66,.012,.15),.004,'#b98455','wood',paint=w3)); return I
def Cloud():      # 뭉게구름: 크고 작은 둥근 덩어리, 아래는 평평하고 연보랏빛
    I=Item('Cloud'); L=[((-.02,.150,.0),.128),((.150,.128,.010),.100),((-.180,.120,.006),.098),((.285,.092,.0),.076),((-.310,.086,.0),.070),((.085,.225,-.012),.086),((-.100,.220,-.016),.080),((.215,.165,-.028),.070),((.040,.090,.062),.082),((-.115,.085,.058),.076),((.175,.080,.054),.064),((.392,.068,0),.050),((-.408,.064,0),.046)]; A,B=tone('#fdfaf4',.80,.2),tone('#c6bfe2',.82,.4)
    for (x,y,z),r in L:
        p=ell((x,y,z),(r,r,r*.92),'#fdfaf4','cloth',11,18,paint=lambda c:cat(.75+.03*c.N[...,1],np.clip(.60*sm(.120,.015,c.P[...,1])+.22*sm(.1,-.8,c.N[...,1]),0,1),A,B),ao=.28); p.P[...,1]=np.where(p.P[...,1]<.045,.045-(.045-p.P[...,1])*.30,p.P[...,1])-.018; I.add(p)
    return I
def BodyW():      # 머리 없는 눈사람 몸(낱말 '몸'): 눈덩이 둘, 단추, 나뭇가지 팔, 줄무늬 목도리
    I=Item('Body'); sn=lambda c:.76+.035*c.N[...,1]+spk(c,.012,4)+spk(c,.010,1.4,3); I.add(ell((0,.140,0),(.155,.146,.150),'#fbfaf8','cloth',16,28,f=lump(4,.018,6,2.),paint=sn),ell((0,.322,0),(.116,.106,.112),'#fbfaf8','cloth',14,24,f=lump(9,.018,6,2.),paint=sn))
    for y,z in ((.352,.108),(.306,.1105),(.196,.1435),(.140,.1500)): I.add(lathe([(0,0),(.0125,0),(.0150,.0035),(.0150,.0070),(.0115,.0095),(.0100,.0080),(0,.0080)],nr=16,col='#5b4740',kind='clay').at(T(0,y,z-.004,rx=90-(8 if y>.33 else 0))))
    w=lambda P,r:rod(P,r,'#a06f46','wood',n=10,nr=8,up=(0,0,1),paint=w3)
    for s in (-1,1): I.add(w([(s*.085,.335,.0),(s*.170,.372,.010),(s*.262,.428,.004)],[.0125,.0105,.0078]),w([(s*.205,.394,.008),(s*.244,.392,.026),(s*.272,.398,.034)],[.0070,.0062,.0048]),w([(s*.222,.404,.006),(s*.224,.440,-.004),(s*.232,.466,-.006)],[.0068,.0060,.0046]))
    a=np.linspace(0,2*pi,65); C_=[tone(c,.55,.5) for c in ('#81b2ab','#f3e4ca','#de655a')]
    def st(c): k=np.floor(c.a*15).astype(int)%3; o=np.stack([ramp(felt(.02)(c)-.02+.05*np.cos(c.b*2*pi),q) for q in C_]); f=c.a*15-np.floor(c.a*15); return o[k,np.arange(k.shape[0])[:,None],np.arange(k.shape[1])]
    I.add(Part(loft(np.stack([.0905*np.sin(a),.428+.006*np.cos(a*2),.0880*np.cos(a)],-1),rrect(.040,.052,.018,3),(0,1,0),0,closed=True),'#81b2ab','cloth',(1,1),paint=st))
    def tl(c): u=c.a*4; k=np.minimum(np.floor(u).astype(int),3)%3; o=np.stack([ramp(felt(.02)(c)-.02,q) for q in C_]); return o[k,np.arange(k.shape[0])[:,None],np.arange(k.shape[1])]
    I.add(Part(loft(spline([(.040,.428,.095),(.052,.385,.122),(.058,.320,.128),(.066,.255,.140)],13),rrect(.052,.016,.007,2),(0,0,1),.25),'#81b2ab','cloth',(0,1),paint=tl)); return I
WORD=[Ball,Jelly,Gold,Gim,Fire,Bok,Dam,Ssam,Sam,Foot,Pool,Honey,OarW,Dinghy,Cloud,BodyW]
