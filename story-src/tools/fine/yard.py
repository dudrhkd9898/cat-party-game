# 캠핑장 섬의 소품 (받은 그림 1, 2026-12-29): 부두, 뗏목, 모닥불, 의자, 장작 걸이, 텐트 자리, 팻말, 야자수, 돌바닥, 바위. python3 yard.py [이름,이름] → co/data/fine_yard.json
from gear4 import *; from shapely import geometry as sg
PLK='#b77f54'; BRK='#93684a'; LOG='#ab7650'; END='#d8aa78'; ROPE='#dcb986'; ST='#c2ada6'; STG='#aaa3a4'; rn=np.random.default_rng(5)
def endcap(x,r,s,ax=0,c=(0,0),y=0,seed=0):      # 통나무 단면: 나이테. ax 0 = x 쪽을 봄
    o=slab(circ(r*.90,18),.010,(0,0,0),END,'wood',.5,cen=(0,0),rings=2,back=False,paint=ringtop(.1*r,.05*r,150/r*.1*4)); return o
R90=lambda s:np.array([[0,s,0,0],[-s,0,0,0],[0,0,1,0],[0,0,0,1]],float)      # 위(y)를 x 쪽으로
def log(a,b,r,col=LOG,nr=14,knot=0,**k):      # 껍질 벗긴 통나무 a→b, 양 끝에 나이테
    a,b=A3(*a),A3(*b); d=nrm(b-a); L=np.linalg.norm(b-a); up=(0,1,.001) if abs(d[1])<.9 else (0,0.001,1); q=np.stack([a+d*r*.02,a+d*r*.0,a+d*r*.14,(a*2+b)/3,(a+b*2)/3,b-d*r*.14,b-d*r*.0,b-d*r*.02]); s=np.array([.70,.88,1,1.01,.99,1,.88,.70]); P=loft(q,circ(1,nr)[None]*(r*s)[:,None,None],up,0)
    body=Part(P,col,'wood',(0,1),paint=w_(5),**k); caps=[]
    for p,sg_ in ((a,-1),(b,1)):
        y=d*sg_; x=nrm(np.cross((0,1,.1) if abs(y[1])<.9 else (1,0,0),y)); M=np.eye(4); M[:3,0]=x; M[:3,1]=y; M[:3,2]=np.cross(x,y); M[:3,3]=p-y*.0025; caps.append(M)
    return [body,endcap(0,r,1).at(*caps)]
def post(x,z,y0,y1,r,col=BRK,**k): return log((x,y0,z),(x,y1,z),r,col,12,**k)
def coil(c,R,r,n=2,ax=(1,0,0),pitch=None,**k):      # 감은 밧줄. ax = 감는 축
    ax=nrm(A3(*ax)); u=nrm(np.cross(ax,(0,1,.01) if abs(ax[1])<.9 else (1,0,.01))); v=np.cross(ax,u); t=np.linspace(0,2*pi*n,int(14*n)+1); p=(pitch or r*1.9); P=A3(*c)+u*(np.cos(t)*(R+r*.55))[:,None]+v*(np.sin(t)*(R+r*.55))[:,None]+ax*((t/(2*pi)-n/2)*p)[:,None]; return Part(loft(P,circ(r,6),tuple(ax+.01),.6),ROPE,'cloth',(0,1),paint=ropep(r),**k)
def ropep(r):      # 꼬인 밧줄
    return lambda c:.60+.20*np.sin(c.a*c.la/r*1.25+c.b*2*pi)+.02*(plain(c)-.64)
def Pier():
    I=Item('Pier'); xs=np.linspace(-.42,.42,5); 
    for i,x in enumerate(xs): I.add(beam((x+.004*(i%2),.071,-.33-.012*(i%3)),(x-.004,.071,.33+.010*((i+1)%3)),.196,.030,.010,PLK,up=(0,1,0),paint=w_(6)))
    for z in (-.22,.22): I.add(beam((-.53,.032,z),(.53,.032,z),.050,.046,.012,BRK,paint=w_(4)))
    for x in (-.49,.49):
        for z in (-.335,.335): I.add(post(x,z,-.52 if x<0 else -.10,.225 if x<0 else .215,.052,LOG))
    return I
def Raft():
    I=Item('Raft'); zs=(np.arange(6)-2.5)*.150; L=[.64,.60,.62,.59,.63,.60]; o=[.02,-.015,.0,.01,-.02,.015]
    for z,l,d in zip(zs,L,o): I.add(log((-l+d,.07,z),(l+d,.07,z),.071,LOG))
    for x in (-.42,.42):
        for z in zs: I.add(coil((x,.07,z),.071,.0125,2,(1,0,0)))
        t=np.linspace(zs[0],zs[-1],41); I.add(Part(loft(np.stack([x+.020*np.sin(t*42),.128+.018*np.abs(np.cos((t-zs[0])/.150*pi)),t],-1),circ(.012,6),(1,0,.01),.6),ROPE,'cloth',(0,1),paint=ropep(.012)))
    I.add(ell((-.42,.168,-.30),(.034,.028,.034),ROPE,'cloth',7,10,paint=ropep(.02)),coil((-.42,.165,-.30),.026,.011,1.6,(1,.3,0))); return I
MOORV=(.62,-.40,1.80)      # 말뚝에서 뗏목의 매듭까지 (x, 높이, 앞)
def Moor():
    I=Item('Moor'); I.add(post(0,0,-.10,.40,.066,LOG),coil((0,.285,0),.066,.0125,3,(0,1,0))); a=A3(.06,.285,.03); b=A3(*MOORV); t=np.linspace(0,1,27)[:,None]; P=a+(b-a)*t-np.array([0,1,0])*(.16*np.sin(pi*t)); P[:,1]=np.maximum(P[:,1],-.9); I.add(Part(loft(P,circ(.0115,6),(1,0,.3),.6),ROPE,'cloth',(0,1),paint=ropep(.0115),den=.7)); return I
def stone_(c,r,col=STG,seed=0,moss=0.,pw=.86):      # 둥글납작한 돌, 위에 이끼
    q=np.random.default_rng(seed); A=q.uniform(-1,1,(6,3)); ph=q.uniform(0,6.28,6); am=q.uniform(.4,1,6)
    f=lambda D:1+.055*sum(am[i]*np.sin((D@(A[i]*2.6))+ph[i]) for i in range(6))
    def pt(x):
        n=gaussian_filter(np.random.default_rng(seed+3).standard_normal(x.a.shape),9,mode='wrap'); n/=max(n.std(),1e-6); t=.60+.05*n+.06*np.clip(x.N[...,1],0,1)
        if not moss: return t
        k=soft(x.N[...,1]-(1-moss)+.10*n+.10*np.sin(x.P[...,0]*21/max(r[0]*4,.4)+seed),.035); s=1-.9*(1-x.ao); return cat(t-(.62*(1-x.ao)**1.15),k,tone(col),tone('#9cc465'))
    return ell(c,r,col,'clay',12,20,f=f,pw=pw,paint=pt)
def FirePit():
    I=Item('FirePit'); n=13; q=np.random.default_rng(2)
    for i in range(n): a=i/n*2*pi+q.uniform(-.03,.03); R=.315; s=q.uniform(.92,1.10); I.add(stone_((R*math.sin(a),.052,R*math.cos(a)),(.079*s,.072*s,.070*s),STG,i+4))
    I.add(slab(circ(.275,30),.016,(0,.006,0),'#6d4a3c','clay',.5,cen=(0,0),rings=3,back=False,paint=lambda c:.62-.22*sm(.26,.08,np.hypot(c.P[...,0],c.P[...,2]))+(plain(c)-.64)*2))
    for i in range(7): a=i/7*2*pi+.3; ca,sa=math.cos(a),math.sin(a); I.add(log((sa*.235,.030,ca*.235),(sa*.035,.155+.010*(i%2),ca*.035),.027,['#9a5b3a','#84492f'][i%2],10))
    return I
def LogBench():
    I=Item('LogBench'); I.add(log((-.47,.155,0),(.47,.155,0),.100,LOG,18),post(-.10,-.075,.20,.285,.026,LOG))
    for x in (-.27,.27): I.add(log((x,.040,-.155),(x,.040,.155),.044,LOG,10))
    return I
def Stump(): 
    I=Item('Stump0'); n=54; H=.19; root=lambda a:np.maximum(0,np.cos(a*3+.5*np.sin(a*2)+.3))**1.3
    def bp(a,t): y=1-t; return 1+(.16*root(a)*sm(.0,1.0,1-t)**2.2)+.012*np.sin(a*9+2*np.sin(a*4))
    pr=[(0,.0),(.146,.0),(.156,.007),(.153,.022),(.143,.055),(.136,.100),(.133,.150),(.133,.176),(.130,H-.003),(.124,H+.002),(.114,H+.001),(.10,H-.006)]; I.add(lathe(pr,nr=n,col=LOG,kind='wood',round_=20,bump=bp,paint=bark)); I.add(slab(circ(.1165,36),.012,(0,H-.003,0),END,'wood',.5,cen=(0,0),rings=3,back=False,paint=ringtop(.012,.008))); return I
def LogRack():
    I=Item('LogRack'); r=.043
    for x in (-.215,.215):
        for z in (-.13,.13): I.add(post(x,z,0,.36,.0185,LOG))
        I.add(log((x,.020,-.17),(x,.020,.17),.018,BRK,8))
    for k,(n,y) in enumerate(((4,.082),(4,.158),(3,.232))):
        for i in range(n): I.add(log(((i-(n-1)/2)*.092+(.02 if k==1 else 0)*0,y,-.185+.012*((i+k)%3)),((i-(n-1)/2)*.092,y,.180+.012*((i*2+k)%3)),r,[LOG,'#a9643f','#c37d52'][(i+k)%3],11))
    return I
RX,RY,GAP=1.10,1.00,34      # 텐트 자리의 반지름과 앞의 열린 각(반쪽)
def Site():
    I=Item('Site'); A=np.radians(np.linspace(GAP,360-GAP,8)); p=lambda a,k=1.:(RX*k*math.sin(a),RY*k*math.cos(a))
    for i,a in enumerate(A): x,z=p(a); I.add(post(x,z,0,.21+.012*(i%2),.047,LOG))
    for a,b in zip(A[:-1],A[1:]):
        for u,v in ((.06,.50),(.50,.94)): x0,z0=p(a+(b-a)*u); x1,z1=p(a+(b-a)*v); d=nrm(A3(x1-x0,0,z1-z0))*.004; I.add(beam((x0+d[0],.046,z0+d[2]),(x1-d[0],.046,z1-d[2]),.070,.092,.020,PLK if u<.3 else LOG,paint=w_(3),den=.75))
    I.add(beam((-.27,.016,RY+.10),(.27,.016,RY+.13),.098,.032,.010,PLK,paint=w_(5))); return I
def SignB():
    I=Item('SignB'); I.add(post(0,-.012,0,.60,.030,LOG)); o=np.array(sg.box(-.33,-.125,.33,.125).buffer(-.03).buffer(.03,quad_segs=4).exterior.coords)[::-1]; o=np.array([sg.LineString(o).interpolate(t,normalized=True).coords[0] for t in np.linspace(0,1,49)]); o=o+np.stack([.006*np.sin(o[:,1]*40),.005*np.sin(o[:,0]*17)],-1); I.add(slab(o,.044,(0,.43,.036),'#cf8f5e','wood',.45,cen=(0,0),rings=4,plane='xy',paint=lambda c:.66+.045*np.sin(c.P[...,1]*120+4*np.sin(c.P[...,0]*7))+(plain(c)-.64)-.16*np.exp(-((c.P[...,1]-.430-.006*np.sin(c.P[...,0]*9))/.0028)**2)*(c.N[...,2]>.5))); I.add([ell((x,.43+.085,.060),(.009,.009,.006),'#8d7a70','metal',5,9) for x in (-.29,.29)]); return I
def SignA():
    I=Item('SignA'); I.add(post(0,-.012,0,.66,.034,LOG)); P=[(-.36,-.13),(.20,-.13),(.20,-.175),(.42,0),(.20,.175),(.20,.13),(-.36,.13),(-.345,0)]; o=np.array(sg.Polygon(P).buffer(-.02).buffer(.02,quad_segs=4).buffer(.012).buffer(-.012).exterior.coords)[::-1]; o=np.array([sg.LineString(o).interpolate(t,normalized=True).coords[0] for t in np.linspace(0,1,73)]); I.add(slab(o,.046,(0,.45,.038),'#cf8f5e','wood',.42,cen=(.02,0),rings=4,plane='xy',paint=lambda c:.66+.045*np.sin(c.P[...,1]*110+4*np.sin(c.P[...,0]*6))+(plain(c)-.64)-.15*np.exp(-((c.P[...,1]-.45-.05*np.sin(c.P[...,0]*3))/.0028)**2)*(c.N[...,2]>.5))); I.add(ell((0,.45,.062),(.011,.011,.007),'#8d7a70','metal',5,9)); return I
def leaf(L,W,th,arc,lift,col,nu=15,nw=15,tip='#3f8f7c',den=1.):      # 도톰한 잎: 길이, 너비, 두께, 휘는 각, 처음 들린 각
    t=np.linspace(0,1,nu); ang=np.radians(lift)-np.radians(arc)*t**1.15; d=np.stack([0*t,np.sin(ang),np.cos(ang)],-1); C_=np.concatenate([[np.zeros(3)],np.cumsum((d[1:]+d[:-1])/2*(L/(nu-1)),0)]); w=W*np.sin(np.clip(t*.93+.07,0,1)**.80*pi)**.62*(1-.18*t); w[0]=W*.10; w[-1]=.004; N=np.stack([0*t,np.cos(ang),-np.sin(ang)],-1); b=np.linspace(0,2*pi,nw+1); x=np.cos(b); s=np.sin(b); up=np.where(s>0,s**.8,-(-np.minimum(s,0))**.8*.55); 
    P=C_[:,None]+np.array([1,0,0])*(w[:,None]*x[None])[...,None]+N[:,None]*((th*(w/W)[:,None]**.6)*up[None]-.42*w[:,None]*np.abs(x[None])**1.7-.10*th*np.exp(-(x[None]/.10)**2)*(s[None]>0))[...,None]
    R1,R2=tone(col,.55,.45),tone(tip,.55,.40)
    def pt(c): v=c.a; u=np.interp(c.j,np.arange(nw+1),x); top=np.interp(c.j,np.arange(nw+1),s); g=.70+.03*(plain(c)-.64)/.018*.4-.10*np.abs(u)**2-.20*np.exp(-(u/.045)**2)*(top>0)*sm(.98,.8,v)+.05*np.exp(-((np.abs(u)-.13)/.07)**2)*(top>0)-.05*np.sin(np.abs(u)*9+v*2)*(np.abs(u)>.25); g=g-.10*(top<0)-(.55*(1-c.ao)**1.2); return cat(g,np.clip(sm(.35,1.05,v+.25*np.abs(u))*.80+.25*(top<0),0,1),R1,R2)
    return Part(P,col,'clay',(0,1),paint=pt,den=den)
PALM=[(0,-.05,0),(.045,.40,0),(.050,.85,.0),(.0,1.30,.0),(-.075,1.72,.0)]
def Palm():
    I=Item('Palm'); n=41; p=spline(PALM,n); t=np.linspace(0,1,n); r=np.interp(t,[0,.07,.2,.6,1],[.165,.138,.118,.100,.082]); k=9.5; fr=(t*k)%1; r=r*(1+.085*fr**2-.05*(fr<.12)); I.add(Part(loft(p,circ(1,18)[None]*r[:,None,None],(0,0,1),.3),BRK,'wood',(0,1),paint=lambda c:.62+.10*((c.a*k)%1)-.26*np.exp(-((((c.a*k+.5)%1)-.5)/.045)**2)+grain(c,(60,3),.035)))
    x,y,z=PALM[-1]; I.add(ell((x,y+.035,z),(.085,.062,.085),'#4f9d92','clay',9,16)); L=leaf(.98,.235,.075,112,36,'#93c553',den=.55); M=[T(x,y+.030,z,0,a,0,s)@T(0,0,.02,e) for a,s,e in ((8,1.0,0),(62,.96,-4),(112,1.02,3),(165,.94,-6),(214,1.0,2),(262,.97,-3),(312,1.03,4))]; I.add(L.at(*M)); return I
def Fern():
    I=Item('Fern2'); L=leaf(.40,.088,.028,78,58,'#6fae72',11,11,'#3b8b80',.8); I.add(L.at(*[T(0,.0,0,0,a,0,s)@T(0,0,.01,e) for a,s,e in ((0,1,14),(47,.92,8),(92,1.02,16),(140,.94,10),(186,1,14),(230,.95,8),(276,1.03,15),(322,.92,10),(20,.72,-22),(140,.74,-24),(262,.70,-22))])); return I
def Bush(name,seed,n,R,col='#8cc2a8'):
    I=Item(name); q=np.random.default_rng(seed); 
    B=[((0,R*.60,0),R*.76)]+[((math.sin(a)*R*.56,R*q.uniform(.36,.50),math.cos(a)*R*.56),R*q.uniform(.50,.60)) for a in (np.arange(n)/n*2*pi+q.uniform(0,1))]+[((math.sin(a)*R*.30,R*.92,math.cos(a)*R*.30),R*q.uniform(.42,.50)) for a in (np.arange(3)/3*2*pi+.6)]
    for c,r in B: I.add(ell(c,(r,r*.94,r),col,'clay',10,16,paint=lambda c_:.58+.10*np.clip(c_.N[...,1],-1,1)+(plain(c_)-.64),den=.55))
    return I
def Pole(): I=Item('PoleL'); I.add(post(0,0,-.05,1.44,.045,LOG)); I.add(coil((0,1.33,0),.043,.0085,2.6,(0,1,0))); return I
def arcstone(r0,r1,a0,a1,q,g=.011,j=.010,rd=.030):      # 둥글게 두른 돌 하나의 테두리
    n=9; a=np.linspace(a0,a1,n); jr=lambda:q.uniform(-j,j); P=[((r1+jr()*.4)*math.sin(t),(r1+jr()*.4)*math.cos(t)) for t in a]+[((r0+jr()*.4)*math.sin(t),(r0+jr()*.4)*math.cos(t)) for t in a[::-1]]; s=sg.Polygon(P).buffer(0).buffer(-g); s=s.buffer(-rd).buffer(rd,quad_segs=5); s=max(s.geoms,key=lambda z:z.area) if s.geom_type!='Polygon' else s; l=sg.polygon.orient(s,1.).exterior; return np.array([l.interpolate(t,normalized=True).coords[0] for t in np.linspace(0,1,29)])
def Plaza():
    I=Item('Plaza'); q=np.random.default_rng(8); pt=lambda c:.64+.030*(lambda n:n/n.std())(gaussian_filter(np.random.default_rng(c.id).standard_normal(c.a.shape),8,mode='nearest'))+.012*np.random.default_rng(c.id+1).standard_normal(c.a.shape)-.05*(c.N[...,1]<.6)
    I.add(slab(circ(1.035,56),.050,(0,.022,0),'#b08e78','clay',.5,cen=(0,0),rings=5,back=False,den=.45)); add=lambda o,h=.0:I.add(slab(o,.060,(0,.054+h,0),[ST,'#bba49f','#cab6ad','#b7a3a3'][q.integers(4)],'clay',.34,rings=3,back=False,paint=pt,den=.75)); add(circ(.272,34)[::1])
    for r0,r1,n,o in ((.285,.505,8,.2),(.515,.785,9,.0),(.795,1.045,16,.1)):
        w=q.uniform(.75,1.25,n) if n<16 else q.uniform(.85,1.2,n); e=np.r_[0,np.cumsum(w)/w.sum()]*2*pi+o
        for a0,a1 in zip(e[:-1],e[1:]): add(arcstone(r0,r1,a0,a1,q),q.uniform(-.003,.003))
    for a0,a1,r in ((.62,.86,1.10),(.95,1.16,1.12)): add(arcstone(r,r+.21,a0,a1,q),-.018)
    return I
def Rocks(): return [Item('Rock1').add(stone_((0,.13,0),(.200,.205,.165),ST,21,0,.78)),Item('Rock2').add(stone_((0,.075,0),(.225,.140,.165),ST,33,.42,.84)),Item('Rock3').add(stone_((0,.10,0),(.175,.165,.150),ST,45,.34,.80)),Item('Rock4').add(stone_((0,.030,0),(.075,.055,.062),ST,52,0,.86))]
BW,BD=1.24,.68
def Bed():      # 꽃밭 둘레의 낮은 통나무
    I=Item('Bed'); 
    for x in (-BW,BW):
        for z in (-BD,BD): I.add(post(x,z,0,.17,.044,LOG))
    for z in (-BD,BD):
        for i in range(4): a=-BW+.05+i*(2*BW-.1)/4; I.add(beam((a+.006,.036,z),(a+(2*BW-.1)/4-.006,.036,z),.062,.072,.018,[PLK,LOG][i%2],paint=w_(3),den=.75))
    for x in (-BW,BW):
        for i in range(2): a=-BD+.05+i*(BD-.05); I.add(beam((x,.036,a+.006),(x,.036,a+BD-.05-.006),.062,.072,.018,[LOG,PLK][i%2],paint=w_(3),den=.75))
    return I
def Pebble(): return Item('Pebble').add(stone_((0,.012,0),(.042,.026,.034),'#cdb7a8',61,0,.9))
YARD=[Pier,Raft,Moor,FirePit,LogBench,Stump,LogRack,Site,SignB,SignA,Palm,Fern,lambda:Bush('Bush1',3,6,.27),lambda:Bush('Bush2',9,7,.33),Pole,Plaza,Rocks,Bed,Pebble]
if __name__=='__main__':
    L=[]; [L.extend(o if isinstance(o,list) else [o]) for o in (f() for f in YARD)]
    if len(sys.argv)>1 and sys.argv[1]!='all': L=[o for o in L if o.name in sys.argv[1].split(',')]; bake(L,'fine_test',2048,2048,den=420)
    else: bake(L,'fine_yard',2048,2048,den=330)
