# 닭 (받은 그림 12, 2026-12-29). 그림의 앞·옆·뒤·위·날개 편 앞에서 잰 치수. 미터, 앞 = z, 발바닥 y=0, 키 .36. python3 hen.py → co/data/fine_hen.json, co/img/fine_hen.webp
from wears import *; from wears import ang
S=.36/377; H=lambda y:(546-y)*S; CR='#f3ead4'; RD='#e0605b'; OR='#f2ab45'
def ov(rows,nr,col,kind='clay',top=None,bot=None,n=30,pw=1.,**k):      # 높이마다 (y, 반너비, 가운데 z, 반깊이)
    r=np.array(rows,float); t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(r[:,[0,1,3]],axis=0),axis=1))]; R=PchipInterpolator(t/t[-1],r,axis=0)((1-np.cos(np.linspace(0,pi,n)))/2); a=np.linspace(0,2*pi,nr+1); g=lambda v:np.sign(v)*np.abs(v)**pw; P=np.stack([R[:,1:2]*g(np.sin(a)),R[:,0:1]*np.ones(nr+1),R[:,2:3]+R[:,3:4]*g(np.cos(a))],-1); out=P-np.array([0,(r[0,0]+r[-1,0])/2,r[:,2].mean()]); return Part(P,col,kind,(0,1),out=out,**k)
smooth=lambda c:.665+(plain(c)-.64)*.7
BODY=[(H(506),.001,-.019,.001),(H(505),.026,-.019,.022),(H(500),.0500,-.018,.038),(H(488),.0665,-.0165,.054),(H(470),.0742,-.0145,.0680),(H(447),.0768,-.0125,.0800),(H(425),.0755,-.0110,.0815),(H(403),.0725,-.0065,.0770),(H(385),.0700,-.0020,.0670),(H(372),.0690,-.0010,.0630),(H(355),.050,0,.048),(H(345),.030,0,.028),(H(342),.001,0,.001)]
HEAD=[(H(381),.001,0,.001),(H(380),.036,0,.033),(H(375),.0620,0,.0570),(H(364),.0765,0,.0700),(H(347),.0862,-.001,.0790),(H(330),.0885,-.001,.0815),(H(308),.0858,-.001,.0812),(H(284),.0822,-.001,.0782),(H(272),.0790,-.001,.0745),(H(256),.0728,-.001,.0675),(H(240),.0615,-.0005,.0575),(H(225),.0445,0,.0420),(H(215),.0255,0,.0245),(H(211),.001,0,.001)]
def on(rows,x,y):      # 앞쪽 겉면의 z
    r=np.array(sorted(rows)); f=lambda k:np.interp(y,r[:,0],r[:,k]); return f(2)+f(3)*np.sqrt(np.clip(1-(x/np.maximum(f(1),1e-6))**2,0,1))
def head_n(x,y): e=.0015; z=on(HEAD,x,y); n=nrm(np.array([-(on(HEAD,x+e,y)-on(HEAD,x-e,y))/(2*e),-(on(HEAD,x,y+e)-on(HEAD,x,y-e))/(2*e),1.])); return np.array([x,y,z]),n
def face_at(x,y,push=0.,roll=0.):      # 얼굴 겉면에 붙이는 자리(앞을 보는 틀)
    p,n=head_n(x,y); X=nrm(np.cross([0,1,0],n)); M=np.eye(4); M[:3,0]=X; M[:3,1]=np.cross(n,X); M[:3,2]=n; M[:3,3]=p+n*push; return M@T(0,0,0,0,0,roll)
def Body():
    I=Item('HenBody'); I.add(ov(BODY,46,CR,n=34,paint=smooth))
    for s in (1,-1): I.add(ell((s*.0440,H(492),-.018),(.0225,.0205,.0245),CR,'clay',12,18,f=lambda D:1-.12*np.clip(-D[...,1],0,1)**2,paint=smooth))
    # 가슴 털: 가장자리가 물결인 얇은 한 겹
    U=np.linspace(-1,1,61); xs=U*60*S; C_=[(-51,383,10.5),(-36,398,12),(-19,410,13),(0,420,14.5),(19,410,13),(36,398,12),(51,383,10.5)]; ed=np.max([np.where(np.abs(U*60-a)<r,b+np.sqrt(np.clip(r*r-(U*60-a)**2,0,None)),-1e9) for a,b,r in C_],0); ed=np.where(ed<0,np.interp(U,[-1,1],[376,376]),ed); W=np.r_[np.linspace(0,1,13),1.,1.]; rows=[]
    for k,w in enumerate(W):
        y=H(360+(ed-360)*w); sd=1-sm(.90,1.,np.abs(U)); hh=(.0036*sm(0,.45,w) if k<13 else [.0020,-.0012][k-13])*sd-.0008*(1-sd); y=y-(0 if k<13 else .0010); z=on(BODY,xs,y); e=.002; nz=nrm(np.stack([-(on(BODY,xs+e,y)-on(BODY,xs-e,y))/(2*e),-(on(BODY,xs,y+e)-on(BODY,xs,y-e))/(2*e),np.ones(61)],-1)); rows.append(np.stack([xs,y,z],-1)+nz*hh[:,None])
    P=np.stack(rows); I.add(Part(P,CR,'clay',(0,0),out=np.stack([0*P[...,0],0*P[...,0],np.ones(P.shape[:2])],-1),paint=lambda c:smooth(c)-.05*sm(9,13,c.i)*0))
    # 꼬리: 몸에서 이어진 뿌리와 깃 다섯
    I.add(Part(loft(spline([(0,H(436),-.030),(0,H(428),-.056),(0,H(414),-.082),(0,H(402),-.104)],15),circ(1,26)[None]*np.stack([np.interp(np.linspace(0,1,15),[0,.35,.7,1],[.052,.047,.0350,.0270]),np.interp(np.linspace(0,1,15),[0,.35,.7,1],[.052,.045,.0285,.0170])],-1)[:,None],(0,1,0),.6),CR,'clay',(0,1),paint=smooth))
    for f,e,l,w in ((-44,16,.040,.0135),(44,16,.040,.0135),(-23,30,.047,.0150),(23,30,.047,.0150),(0,42,.051,.0165)): I.add(ell((0,0,-l*.60),(w,.0110,l*.68),CR,'clay',14,18,f=lambda D:1+.14*np.clip(-D[...,2],0,1),paint=lambda c:smooth(c)).at(T(0,H(405),-.094,0,f)@T(0,0,0,e)))
    return I
def Head():
    I=Item('HenHead'); bl=lambda c:np.clip(sum(np.exp(-(((c.P[...,0]-s*.0670)/.0165)**2+((c.P[...,1]-H(338))/.0125)**2)**1.3) for s in (1,-1)),0,1)*(c.P[...,2]>0)
    def pt(c): t=smooth(c)-.26*(1-c.ao)**1.12; v=ramp(t,tone(CR)); k=(bl(c)*.50)[...,None]; return v*(1-k)+np.array([244,170,160.])*k
    I.add(ov(HEAD,52,CR,n=38,paint=pt,ao=1.))
    q=[(388,233),(383,217),(386,201),(396,190),(408,189),(417,195),(423,179),(437,169),(452,173),(461,188),(474,183),(486,189),(491,203),(488,218),(468,224),(440,221),(412,226)]; o=outl([((446-x)*S,H(y)) for x,y in q],65,.0035); c_=np.array(sg.Polygon(o).buffer(-.006).representative_point().coords[0]); c_=np.array([(446-438)*S,H(203)]); cm=slab(o,.0190,(0,0,0),RD,'clay',.5,cen=tuple(c_),rings=7,plane='xy',dome=.0068,back=False,paint=smooth); Z_=np.array([[0,0,1,0],[0,1,0,0],[1,0,0,0],[0,0,0,1.]]); I.add(cm.at(Z_,np.diag([-1.,1,1,1])@Z_))
    for s in (1,-1): I.add(ell((s*.0102,H(361),.0760),(.0128,.0190,.0110),RD,'clay',14,18,f=lambda D:1+.16*np.clip(-D[...,1],0,1)-.20*np.clip(D[...,1],0,1),paint=smooth))
    # 윗부리: 위는 둥글고 끝이 살짝 굽음
    t=np.linspace(0,1,13); zz=.060+.0600*t; cy=H(323)-.0100*t**1.6; w=.0325*np.sqrt(np.clip(1-t**1.75,0,1)); w[-1]=.0012; hu=.0235*np.sqrt(np.clip(1-t**1.55,0,1)); hu[-1]=.0012; hd=.0075*np.sqrt(np.clip(1-t**2.2,0,1)); a=np.linspace(0,2*pi,29); ss,cc=np.sin(a),np.cos(a); P=np.stack([np.stack([w[i]*np.sign(cc)*np.abs(cc)**.95,cy[i]+np.where(ss>0,hu[i]*(1-np.abs(cc)**1.55),-hd[i]*np.abs(ss)),np.full(29,zz[i])],-1) for i in range(13)])
    ho=lambda c:sum(np.exp(-(((c.P[...,0]-s*.0080)/.0024)**2+((c.P[...,2]-.0860)/.0036)**2)) for s in (1,-1))*(c.N[...,1]>.2); I.add(Part(P,OR,'clay',(0,1),out=np.stack([P[...,0],P[...,1]-cy[:,None],0*P[...,0]+.002],-1),paint=lambda c:smooth(c)-.24*ho(c)+.03*c.N[...,1])); return I
def Jaw():
    I=Item('HenJaw'); t=np.linspace(0,1,10); zz=.058+.0470*t; cy=H(328)-.0075*t**1.5; w=.0290*np.sqrt(np.clip(1-t**1.9,0,1)); w[-1]=.001; h=.0125*np.sqrt(np.clip(1-t**2,0,1)); h[-1]=.001; a=np.linspace(0,2*pi,23); ss,cc=np.sin(a),np.cos(a); P=np.stack([np.stack([w[i]*cc,cy[i]+np.where(ss>0,.0020*ss*(w[i]>.002),h[i]*ss),np.full(23,zz[i])],-1) for i in range(10)]); red=lambda c:layers('#e49a38',(lambda c:soft(c.N[...,1]-.45,.2)*soft(.90-np.hypot(c.P[...,0]/.0275,(c.P[...,2]-.058)/.047),.06),'#b8504a'))(c,smooth(c)); I.add(Part(P,'#e49a38','clay',(0,1),out=np.stack([P[...,0],P[...,1]-cy[:,None],0*P[...,0]+.002],-1),paint=red)); return I
EX,EY=.0444,H(299)
def Eyes():      # 뜬 눈: 흰자, 검은자, 반짝임
    I=Item('HenEyes')
    for s in (1,-1):
        M=face_at(s*EX,EY,-.0030); I.add(ell((0,0,0),(.0200,.0222,.0085),'#fdfbf6','clay',12,24,paint=lambda c:.68+0*c.a).at(M),ell((0,0,0),(.0148,.0178,.0056),'#2d211d','clay',12,24,paint=lambda c:layers('#2b201d',(lambda c:soft(.0128-np.hypot(c.P[...,0]*1.05,c.P[...,1]+.0062),.008)*soft(-.0010-c.P[...,1],.012)*.75,'#7a5140'),(lambda c:soft(1-np.hypot((c.P[...,0]+.0046)/.0046,(c.P[...,1]-.0078)/.0054),.25),'#ffffff'),(lambda c:soft(1-np.hypot((c.P[...,0]-.0052)/.0022,(c.P[...,1]+.0070)/.0024),.4)*.8,'#ffffff'))(c,.62+.35*(np.hypot((c.P[...,0]+.0046)/.0046,(c.P[...,1]-.0078)/.0054)<1.1))).at(face_at(s*EX,EY,.0024)@T(-s*.0010,0,0)))
    return I
def arcs(name,f,r=.0021,col='#4a3027'):      # 감은 눈, 웃는 눈
    I=Item(name); t=np.linspace(-1,1,17)
    for s in (1,-1):
        P=[]
        for q in t: x,y=q*.0165,f(q); p,n=head_n(s*EX+x,EY+y); P.append(p+n*.0014)
        I.add(rod(P,[.0010,r,r,r,.0010],col,'clay',nr=8,up=(0,0,1),paint=lambda c:.6+0*c.a))
    return I
def Lids():      # 윗눈꺼풀(반쯤 덮음)
    I=Item('HenLids')
    for s in (1,-1): I.add(ell((0,0,0),(.0216,.0238,.0135),CR,'clay',14,26,paint=smooth).at(face_at(s*EX,EY,-.0036)))
    for p in I.parts: P=p.P; k=np.minimum(P[...,1],0); p.P=np.stack([P[...,0],np.where(P[...,1]<.0015,.0015+.0*k,P[...,1]),np.where(P[...,1]<.0015,P[...,2]*.96,P[...,2])],-1)
    return I
def feather(P,h,bend,lines,name,dome=.004):      # 깃이 물결인 날개 한 장(xy 평면)
    I=Item(name); o=outl(P,81,.0022); c_=np.array(sg.Polygon(P).representative_point().coords[0]); p=slab(o,h,(0,0,0),CR,'clay',.5,cen=tuple(c_),rings=6,plane='xy',dome=dome,paint=lambda c:smooth(c)-.24*np.max([G(l(c.P[...,0],c.P[...,1]),.0014) for l in lines],0)); q=p.P; q[...,2]+=bend(q[...,0],q[...,1]); I.add(p); return I
def curve_d(L,r):      # 점들을 이은 선까지의 거리
    l=sg.LineString(np.array(L)); import shapely; return lambda x,y:shapely.distance(shapely.points(np.stack([x,y],-1)),l)
def scal(cs,r,a0,a1): return lambda x,y:np.min([np.where((lambda g:(g>a0)&(g<a1))(np.degrees(np.arctan2(y-b,x-a))),np.abs(np.hypot(x-a,y-b)-r),9) for a,b in cs],0)
def Fold():      # 접은 날개: 옆모습(x 뒤로, y 위). 어깨가 (0,0)
    f=lambda L:[((x-446)*S,(385-y)*S) for x,y in L]; P=f([(429,408),(432,390),(449,378),(478,376),(506,383),(524,397),(537,416),(549,435),(546,447),(536,447),(538,457),(523,459),(519,467),(500,467),(478,463),(455,452),(438,432)]); q=lambda L:f(L); r=14*S
    l1=[scal(q([(491,432),(508,421),(519,406)]),r,-100,25),scal(q([(470,441),(484,449)]),r,-120,0),curve_d(q([(536,447),(522,436),(508,432)]),0),curve_d(q([(523,459),(510,450),(497,446)]),0)]; return feather(P,.0190,lambda x,y:-4.2*(x-.030)**2-2.6*(y+.030)**2,l1,'HenFold',.0050)
def Wing():      # 편 날개: 앞모습. 어깨가 (0,0)
    f=lambda L:[((x-1360)*S,(390-y)*S) for x,y in L]; P=f([(1352,372),(1383,353),(1412,335),(1436,319),(1451,314),(1455,325),(1447,340),(1451,350),(1438,362),(1441,373),(1427,383),(1427,394),(1412,402),(1408,412),(1394,415),(1385,424),(1371,421),(1362,408),(1352,396)]); q=f; r=13*S
    l=[curve_d(q([(1447,340),(1425,350),(1405,358)]),0),curve_d(q([(1438,362),(1418,368),(1400,371)]),0),curve_d(q([(1427,383),(1409,386),(1393,385)]),0),curve_d(q([(1412,402),(1398,399),(1385,394)]),0),curve_d(q([(1394,415),(1384,407),(1376,399)]),0),scal(q([(1398,357),(1392,372),(1380,385)]),r,-95,35)]; return feather(P,.0150,lambda x,y:-1.6*x*x,l,'HenWing',.0030)
def Leg():      # 다리 하나. 엉덩이 자리가 (0,0), 발바닥 y=-H(500)
    I=Item('HenLeg'); y0=-H(499); an=y0+.0160; I.add(rod([(0,.008,0),(0,-.012,.001),(0,an,.002)],[.0110,.0088,.0086],OR,'clay',n=11,nr=16,up=(0,0,1),paint=smooth),ell((0,an-.0035,.003),(.0125,.0112,.0135),OR,'clay',10,18,paint=smooth))
    for a,l,w in ((0,.0410,.0084),(43,.0365,.0080),(-43,.0365,.0080),(180,.0200,.0072)): r=math.radians(a); d=np.array([math.sin(r),0,math.cos(r)]); b=np.array([0,y0+.0082,.002]); I.add(rod([b,b+d*l*.55+(0,.0004,0),b+d*l*.82+(0,-.0010,0),b+d*l+(0,-.0042,0)],[w*1.0,w*.96,w*.92,w*.42],OR,'clay',n=13,nr=14,up=(0,1,0),paint=smooth))
    return I
def hen(): return [Body(),Head(),Jaw(),Eyes(),arcs('HenShut',lambda q:-.0050+.0046*q*q),arcs('HenJoy',lambda q:.0062-.0112*q*q),Lids(),Fold(),Wing(),Leg()]
if __name__=='__main__': bake(hen(),'fine_hen',1024,1024,den=1100,ground=False,q=92)
