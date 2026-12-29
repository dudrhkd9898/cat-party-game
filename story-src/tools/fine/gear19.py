# 곳에 놓이는 작은 물건(fine_prop, 늘 실음)과 맷돌에서 나오는 새 낱말의 물건(fine_word, 놀이가 열린 뒤 받음). 그림을 받지 않은 것들이라 받은 그림(17, 20, 28, 29)의 결에 맞춤. 앞 = +z, 바닥 y=0. python3 gear19.py [이름,이름] → fine_test
from gear18 import *
from gear13 import leafp, top, spk, scaleI, w3
from gear7 import Bask, wraps, crate
import yard as YD
def mv(I,M): [p.at(*[M@m for m in p.M]) for p in I.parts]; return I
def ren(I,n): I.name=n; return I
def lam(c,a,b): return ramp(np.clip(c,0,1),[(0,hexc(a)),(1,hexc(b))])
ang_=lambda c:np.arctan2(c.P[...,0],c.P[...,2])
def flat2(q,M,col,kind='clay',paint=None,den=1.,t=.004,**k): return [p.at(M) for p in board(q,t,min(.0015,t*.4),0,col,kind,c=0,lo=1,paint=paint,den=den,**k)]
# ───────── 숲 어귀 ─────────
def Stump(): return mv(ren(YD.Stump(),'Stump'),np.diag([1.72,1.16,1.72,1.]))
def Hive():      # 나무에 매달린 벌집: 짚을 감아 올린 고리들, 드나드는 구멍, 꿀 한 줄기. 매다는 곳 y=.43
    I=Item('Hive'); H=.372; env=CubicSpline([0,.05,.15,.25,.33,.372],[.050,.088,.122,.110,.070,.030]); y=np.linspace(0,H,72); k=H/7; g=np.abs(np.sin(y/k*pi)); r=env(y)*(.885+.115*g**.55); C1=tone('#efbc5a',.52,.55)
    def pt(c): a=ang_(c); y_=c.P[...,1]; g_=np.abs(np.sin(y_/k*pi)); return ramp(.60+.10*g_**.6-.20*np.exp(-(g_/.16)**2)+.030*np.sin(a*46+y_*170)+.022*np.sin(a*17-y_*60)+.05*c.N[...,1],C1)
    I.add(lathe(list(zip(np.r_[0,r,0],np.r_[.002,y,H+.002])),nr=30,col='#efbc5a',kind='cloth',paint=pt)); zf=float(env(.118))
    I.add(ell((0,.116,zf-.006),(.0305,.0325,.011),'#4a2f20','clay',8,18,paint=lambda c:.50-.15*sm(.0,.9,np.hypot(c.P[...,0]/.0305,(c.P[...,1]-.116)/.0325))*0)); a=np.linspace(0,2*pi,25); P=loft(np.stack([.0335*np.cos(a),.116+.0355*np.sin(a),zf+.004-.016*(np.cos(a)**2)*.35],-1),circ(.0082,8),(0,0,1),0,closed=True); I.add(Part(P,'#d99f42','cloth',(1,1),paint=lambda c:.60+.08*np.sin(c.a*2*pi*16)))
    for x,y0,l,w in ((.011,.086,.062,.0135),(-.013,.086,.036,.0105)): zz=float(env(max(y0-l,0)))+.007; I.add(rod([(x,y0+.004,zf-.001),(x,y0-l*.45,(zf+zz)/2+.004),(x+.001,y0-l,zz)],[w*.80,w*.78,w*1.22],'#f7b52e','clay',n=9,nr=12,up=(0,0,1),cap=.8,paint=lambda c:.62+.10*c.N[...,1]+.14*np.exp(-((c.N@nrm(A3(-.4,.5,.75))-1)/.03)**2)))
    I.add(rod([(0,.362,0),(.002,.400,0),(.0,.436,0)],[.0165,.0135,.0150],'#9c6d45','wood',n=8,nr=12,up=(0,0,1),paint=w3)); [I.add(leafp([(0,-.034),(.017,-.018),(.021,.008),(.010,.032),(0,.044),(-.010,.032),(-.021,.008),(-.017,-.018)],.007,c_,T(x,.412,.012,rx=-14,ry=ry,rz=rz,s=.92))) for x,ry,rz,c_ in ((.036,18,-62,'#7fb45f'),(-.034,-16,58,'#8fc06c'))]; return I
def LineP():      # 생선 줄의 기둥: 줄 감은 곳 y=1.02, 받친 돌
    I=Item('LineP'); I.add(*pole(0,0,-.05,1.125,.043,21,'#b07a50',6,den=.8)); I.add(*[p.at(T(0,.560,0)) for p in [rope([(.0455*math.cos(q),.455+.022*q/(2*pi),.0455*math.sin(q)) for q in np.linspace(0,6*pi,46)],.0118,0,'#e0c79c',nr=7)]]); I.add(rod([(-.075,.965,.0),(.0,.968,.0),(.075,.965,.0)],[.016,.018,.016],'#a06b44',n=7,nr=9,paint=w3))
    for x,z,s,sd in ((.085,.050,.068,1),(-.070,.066,.060,4),(.010,-.086,.062,7)): I.add(rock_((x,s*.32,z),(s*1.1,s*.78,s*.95),sd,nu=9,nr=18,col='#b0a6a4'))
    return I
def LineR(): x=np.linspace(-1,1,33); return Item('LineR').add(rope(np.stack([x*.95,1.02-.13*(1-x**2),0*x],-1),.0125,0,'#e3cda2',tw=26,nr=7,den=.8))
def LineH():      # 생선을 매단 짧은 끈과 나무 집게
    I=Item('LineH'); I.add(rod([(0,.004,0),(.001,-.045,.0),(0,-.095,0)],.0046,'#e3cda2','cloth',n=6,nr=6,up=(0,0,1))); I.add(*[box((0,-.016,s*.0095),(.020,.052,.0085),.003,'#d9ab78','wood',ax=1,paint=w3) for s in (-1,1)],rod([(-.0115,-.012,0),(.0115,-.012,0)],.0050,'#a7a2a0','metal',nr=8)); return I
def fitto(I,w,name):      # 너비 w 로 맞춤(바닥 0, 가운데)
    b=np.concatenate([xf(m,p.P.reshape(-1,3)) for p in I.parts for m in p.M]); lo,hi=b.min(0),b.max(0); s=w/(hi[0]-lo[0]); return ren(mv(I,np.diag([s,s,s,1.])@T(-(lo[0]+hi[0])/2,-lo[1],-(lo[2]+hi[2])/2)),name)
def Basket(): return fitto(Bask(),.50,'Basket')
def Crate(): return crate('Crate',.32,.32,.32)
WT=lambda k=1.:(lambda c:.625+grain(c,(2.4,44),.022*k)+.05*c.N[...,1])      # 칠한 나무 토막: 결이 옅게 비침
UP=T(0,0,0,rx=-90)
def tri3(s,sg_=1): h=s*math.sqrt(3)/2; return sg.Polygon([(-s/2,sg_*h/3),(s/2,sg_*h/3),(0,-sg_*h*2/3)])
def TriBlock(): return Item('TriBlock').add(*[p.at(T(0,.085,0)@UP) for p in board(tri3(.262),.170,.016,0,'#97c266','wood',c=.013,h=.06,paint=WT(1.3),edge=WT(1.),back=True)])
def Cheese():      # 납작한 쪽이 앞(+z)
    I=Item('Cheese'); D_=[(-.052,.018,.019),(.030,-.004,.024),(-.012,-.060,.016),(.074,.036,.014),(-.092,.044,.011),(.004,.046,.012),(-.030,-.018,.008),(.022,-.096,.010)]; F_=[(-.070,.034,.017),(.012,.066,.021),(.076,.030,.014),(-.024,.022,.009),(.042,.028,.008),(-.098,.072,.009)]
    def dent(t,u,v,L):      # 파인 자국: 위쪽은 그늘, 아래쪽은 밝은 테
        for x,y,r in L: d=np.hypot(u-x,v-y)/r; ny=(v-y)/r; t=np.where(d<1,.50-.16*np.clip(ny+.1,-1,1)*1.0+.05*d,t)+.09*np.exp(-((d-1.06)/.05)**2)*(ny<.2)
        return t
    def pt(c):
        up=c.N[...,1]>.5; fr=c.N[...,2]>.5; b=.655+.045*c.N[...,1]+spk(c,.012,5); t=np.where(up,dent(b,c.P[...,0],-c.P[...,1],[(x,-z,r) for x,z,r in D_]),b); return t
    tp=lambda c:dent(.665+spk(c,.012,5),c.P[...,0],c.P[...,1],[(x,-z,r) for x,z,r in D_]); T3=sg.Polygon([(-.130,-.078),(.130,-.078),(0,.150)])      # 평면의 y 는 -z
    I.add(*[p.at(T(0,.0525,0)@UP) for p in board(T3,.105,.011,0,'#f6c95c','clay',c=.012,h=.05,paint=tp,edge=lambda c:.62+spk(c,.012,5)+.04*c.N[...,2],back=True)])
    I.add(*flat2(sg.box(-.112,.013,.112,.092).buffer(-.008).buffer(.008,quad_segs=3),T(0,0,.0765),'#f6c95c',paint=lambda c:dent(.64+spk(c,.012,5),c.P[...,0],c.P[...,1],F_),t=.004)); return I
def Block(): return Item('Block').add(*[p.at(T(0,.095,0)) for p in board(rc(-.150,-.095,.150,.095),.190,.020,0,'#8db4d8','wood',along='x',c=.018,h=.07,paint=WT(1.3),edge=WT(1.),back=True)])
def pawm(u,v,s):      # 발바닥 무늬(1 = 안쪽)
    m=np.hypot(u/(.40*s),(v+.10*s)/(.31*s))<1
    for x,y in ((-.40,.22),(-.15,.42),(.15,.42),(.40,.22)): m|=np.hypot((u-x*s)/(.115*s),(v-y*s)/(.150*s))<1
    return m.astype(float)
def Cup():      # 도자기 컵: 분홍, 크림색 띠와 발바닥 무늬
    I=Item('Cup'); pr=[(0,.004),(.058,.004),(.064,0),(.070,.006),(.0745,.030),(.0905,.160),(.0945,.172),(.0985,.178),(.0988,.184),(.0940,.187),(.0885,.182),(.0850,.165),(.0690,.030),(0,.022)]; A,B=tone('#ee9fb1',.55,.5),tone('#fbeedb',.66,.4); R_,Dk=tone('#ee9fb1',.55,.5),0
    def pt(c):
        y=c.P[...,1]; a=ang_(c); r=np.hypot(c.P[...,0],c.P[...,2]); out=(c.i<8.2); m=soft(.036-np.abs(y-.098),.0016)*out; p=np.zeros_like(y)
        for k in range(5): d=np.angle(np.exp(1j*(a-k*2*pi/5))); p=np.maximum(p,pawm(d*.082,y-.098,.046))
        t=.62+.05*c.N[...,1]+spk(c,.010,7); m=m*(1-gaussian_filter(p,.6)*out); return cat(t+.03*m,m,A,B)
    return I.add(lathe(pr,nr=40,col='#ee9fb1',kind='clay',paint=pt))
# ───────── 숲 마을 ─────────
def porr(R,y,seed=1,n=5,den=1.):      # 죽: 살짝 볼록한 면에 잣과 대추
    q=N(60+seed); o=[slab(circ(R,34),.010,(0,y-.004,0),'#f6ddb0','clay',.4,.012*R/.3,cen=(0,0),rings=5,back=False,den=den,top=lambda x,z:.006*R/.3*np.sin(x*17/R*.3+1)*np.sin(z*19/R*.3),paint=lambda c:.665+spk(c,.022,7)+spk(c,.012,2,3)-.05*sm(R*.86,R*.99,np.hypot(c.P[...,0],c.P[...,2])))]
    for i in range(n): a=i/n*2*pi+q.uniform(-.3,.3); r=R*q.uniform(.12,.42); o.append(ell((r*math.cos(a),y+.012*R/.3+.004,r*math.sin(a)),(R*.050,R*.026,R*.085),'#f3e6c4' if i%2 else '#b9503f','clay',6,10).at(T(r*math.cos(a),0,r*math.sin(a),ry=q.uniform(0,360))@T(-r*math.cos(a),0,-r*math.sin(a))))
    return o
def Bowl():      # 나무 그릇에 담긴 죽
    I=Item('Bowl'); w=lambda c:.62+.045*np.sin(c.P[...,1]*95+1.6*np.sin(ang_(c)*2+1)+.8*np.sin(ang_(c)*5))+grain(c,(30,3),.018)+.05*c.N[...,1]-.20*np.exp(-((c.P[...,1]-.176)/.004)**2)*(c.i<8)-.20*np.exp(-((c.P[...,1]-.152)/.004)**2)*(c.i<8)
    I.add(lathe([(0,.014),(.195,.014),(.208,0),(.238,0),(.248,.014),(.256,.028),(.336,.082),(.392,.158),(.412,.222),(.408,.238),(.390,.243),(.374,.232),(.352,.176),(.30,.10),(0,.08)],nr=40,col='#c78d5b',kind='wood',paint=w)); return I.add(*porr(.360,.196,3,5))
def Cushion():      # 불독의 큰 방석: 물결 테두리, 단추로 누빈 가운데
    from gear2 import cloudline
    I=Item('Cushion'); F=felt(.022); o=cloudline(14,1.540,1.545,.105); I.add(slab(o,.210,(0,.110,0),'#c9b1dc','cloth',.98,.0,cen=(0,0),rings=2,den=.42,paint=lambda c:F(c)-.10*np.exp(-((np.hypot(c.P[...,0],c.P[...,2])-1.34)/.07)**2)))
    B=[(0,0)]+[(.70*math.cos(a),.70*math.sin(a)) for a in np.arange(6)*pi/3+pi/6]; al=np.arctan2; H=lambda x,z:.175*(1-np.clip(np.hypot(x,z)/1.33,0,1)**2.6); 
    def dp(x,z):      # 단추 자리와 단추 사이의 골
        r=np.hypot(x,z); d=np.min([np.hypot(x-a,z-b) for a,b in B],0); k=np.abs(np.sin(al(z,x)*3+pi/2)); return -.115*np.exp(-d/.20)-.050*np.exp(-(k*np.maximum(r,.05)/.11)**2)*sm(.0,.25,r)*sm(1.33,1.0,r)
    q=np.linspace(0,1.33,17); a=np.linspace(0,2*pi,61); X,Z=q[:,None]*np.cos(a),q[:,None]*np.sin(a); Y=.205+H(X,Z)+dp(X,Z); e=[(1.365,.185),(1.385,.150),(1.37,.110),(1.33,.09)]; P=np.concatenate([np.stack([X,Y,Z],-1),np.stack([np.stack([r*np.cos(a),0*a+y,r*np.sin(a)],-1) for r,y in e])]); ou=np.zeros(P.shape); ou[:17,:,1]=1; ou[17:]=P[17:]*np.array([1,0,1]); I.add(Part(P,'#f4e6f0','cloth',(0,1),out=ou,den=.46,paint=lambda c:F(c)+.02+.75*np.minimum(0,dp(c.P[...,0],c.P[...,2])+.012)))
    a=np.linspace(0,2*pi,57); I.add(Part(loft(np.stack([1.375*np.cos(a),0*a+.205,1.375*np.sin(a)],-1),circ(.036,9),(0,1,0),0,closed=True),'#ab8cc9','cloth',(1,1),den=.5,paint=lambda c:.60+.05*np.sin(c.a*2*pi*110)))
    I.add(ell((0,0,0),(.062,.034,.062),'#ab8cc9','cloth',8,14,paint=felt(.02)).at(*[T(x,.205+float(H(x,z)+dp(np.float64(x),np.float64(z)))+.012,z) for x,z in B])); return I
def PotS():      # 가마솥에 끓는 죽: 돌 받침, 장작, 국자. 죽 윗면 y=.405
    I=Item('PotS'); q=N(4); ir='#5b5a62'
    for i in range(5): a=i/5*2*pi+.62; I.add(rock_((.225*math.sin(a),.062,.225*math.cos(a)),(.098,.088,.088),i+2,nu=9,nr=18,col='#a89d9d'))
    for ry,z,r in ((62,.0,.030),(-58,.03,.027),(8,.05,.028)): d=np.array([math.sin(math.radians(ry)),0,math.cos(math.radians(ry))]); I.add(*log_(tuple(np.array([0,.034,z])-d*.17),tuple(np.array([0,.040,z])+d*.20),r))
    I.add(lathe([(0,.128),(.11,.130),(.190,.152),(.250,.205),(.278,.275),(.280,.325),(.264,.372),(.252,.392),(.262,.404),(.290,.410),(.300,.420),(.296,.432),(.276,.434),(.252,.424),(.244,.400),(.240,.36),(0,.33)],nr=40,col=ir,kind='metal',paint=lambda c:.56+.06*c.N[...,1]+spk(c,.030,3)+spk(c,.02,12,4)-.22*np.exp(-((c.P[...,1]-.318)/.0045)**2)*(c.i<9))); 
    for s in (-1,1): I.add(rod([(s*.272,.352,-.050),(s*.325,.366,-.040),(s*.338,.372,0),(s*.325,.366,.040),(s*.272,.352,.050)],.0145,ir,'metal',n=13,nr=9))
    I.add(*porr(.243,.405,1,6,1.2)); I.add(rod([(.075,.405,-.030),(.150,.52,-.085),(.232,.665,-.140)],[.0125,.0125,.0165],'#c28a58','wood',n=9,nr=10,up=(0,0,1),paint=w3),ell((.060,.405,-.020),(.050,.026,.044),'#c28a58','wood',8,14,paint=w3)); return I
def fl(H,R,lean,c0,seed,cols,yaw=0,n=15,nr=14):      # 불꽃 혀 하나: 아래가 통통하고 끝이 휘어 뾰족. y=0 부터 H
    t=np.linspace(0,1,n); r=R*np.interp(t,[0,.06,.18,.34,.52,.70,.86,.95,1],[.30,.62,.92,1.,.82,.55,.27,.11,.015]); x=lean*H*(.55*np.sin(t*pi*1.25)*.35+t**2.4*.62); P=loft(np.stack([x,t*H,0*t],-1),circ(1,nr)[None]*r[:,None,None],(0,0,1),0); S=[(k/(len(cols)-1),hexc(v)) for k,v in enumerate(cols)]
    return Part(P,cols[0],'lamp',(0,1),paint=lambda c:ramp(np.clip(c.P[...,1]/H+.05*np.sin(ang_(c)*3+seed),0,1),S)).at(T(*c0,ry=yaw))
def Flame():      # 솥 밑의 불(흔들림은 코드에서). 바닥 y=.03
    I=Item('Flame'); O=['#ff9a3c','#fb7a34','#f2592f','#e8482c']; Y=['#fff0a8','#ffe07a','#ffc650','#ffb040']
    return I.add(fl(.30,.082,.20,(0,.03,0),1,O),fl(.215,.060,.34,(.070,.03,.012),2,O,-14),fl(.200,.056,.34,(-.072,.03,.010),3,O,194),fl(.185,.054,.16,(.004,.028,.052),4,Y,0),fl(.120,.036,.30,(.056,.028,.048),5,Y,-20),fl(.110,.034,.30,(-.054,.028,.046),6,Y,200))
def leaf_(q,L,W,col,M,cup=.25,bend=.4):      # 떨어진 잎 한 장(앞뒤 두 겹)
    u=np.linspace(0,1,7); v=np.array([-1,-.5,0,.5,1.]); w=W/2*np.interp(u,[0,.10,.30,.55,.80,1.],[.05,.45,.95,1.,.62,.03]); X=w[:,None]*v[None]; Z=(u[:,None]-.45)*L*np.ones(5); Y=cup*np.abs(X)**1.2+bend*L*((u[:,None]-.5)**2)*.5*np.ones(5); P=np.stack([X,Y,Z],-1); vein=lambda c:.62-.16*np.exp(-((c.b-.5)/.030)**2)-.08*np.exp(-(((c.a*7+np.abs(c.b-.5)*5)%1-.5)/.09)**2)+spk(c,.02,5); o=np.broadcast_to([0,1.,0],P.shape)
    return [Part(P,col,'cloth',(0,0),paint=vein,out=o,ao=.6).at(M),Part(P-np.array([0,.0025,0]),col,'cloth',(0,0),paint=lambda c:.52+spk(c,.02,5),out=-o,ao=.3,den=.35).at(M)]
def LeafPile():      # 가랑잎 더미
    I=Item('LeafPile'); q=N(8); C=['#e0713f','#eea24a','#d9543f','#f0c052','#c8643a','#e58b52']; I.add(ell((0,-.004,0),(.134,.078,.130),'#c0703c','cloth',8,18,f=lump(3,.08),paint=lambda c:.56+.08*c.N[...,1]+spk(c,.05,4)))
    for i in range(20): a=i*2.39996+.4; r=q.uniform(.135,.205); I.add(*leaf_(q,q.uniform(.078,.100),q.uniform(.048,.062),C[(i*5)%6],T(r*math.cos(a),.006+.0035*(i%3),r*math.sin(a),ry=q.uniform(0,360))@T(rx=q.uniform(-7,7),rz=q.uniform(-7,7)),q.uniform(.05,.35),q.uniform(.1,.4)))
    for i in range(38):
        a=i*2.39996; k=math.sqrt((i+.5)/38); r=.150*k; n=nrm(A3(math.cos(a)*k*.80,1.,math.sin(a)*k*.80)); y=.076*math.sqrt(max(0.,1-(r/.160)**2)); x=nrm(np.cross(n,A3(math.sin(a*1.7),.0,math.cos(a*1.7)))); z=np.cross(x,n); M=np.eye(4); M[:3,:3]=np.stack([x,n,z],-1); M[:3,3]=A3(r*math.cos(a),y+.004,r*math.sin(a))+n*.0030*(i%3); I.add(*leaf_(q,q.uniform(.075,.098),q.uniform(.046,.060),C[i%6],M@T(rx=q.uniform(-9,9),rz=q.uniform(-9,9)),q.uniform(-.4,.1),-q.uniform(.2,.6)))
    return I
def Firefly():      # 반딧불이: 앞이 +x. 꽁무니가 빛남
    I=Item('Firefly'); I.add(ell((-.008,.030,0),(.0295,.0235,.0230),'#ffe27a','lamp',10,16,paint=lambda c:lam((c.P[...,0]+.036)/.05,'#fff6bd','#ffd54f')),ell((.020,.031,0),(.0150,.0175,.0180),'#5a4a5e','clay',9,14),ell((.0335,.032,0),(.0125,.0130,.0135),'#6b586e','clay',9,14))
    for s in (-1,1): I.add(ell((.0405,.035,s*.0075),(.0036,.0046,.0036),'#fffaf0','lamp',6,8,paint=lambda c:np.broadcast_to(hexc('#fffaf0'),c.a.shape+(3,)).copy()),rod([(.038,.042,s*.004),(.046,.054,s*.010),(.053,.057,s*.013)],[.0015,.0013,.0020],'#6b586e','clay',n=6,nr=5),slab(poly([(0,0),(.012,.014),(.030,.018),(.044,.010),(.046,-.002),(.030,-.008),(.012,-.006)],18),.0030,(0,0,0),'#f4f7ee','clay',.5,.0012,cen=(.022,.004),rings=1,back=True,paint=lambda c:.74+spk(c,.01)).at(T(.012,.050,s*.006,rx=-s*28,ry=180-s*24)))
    return I
def Buoy(name='BuoyRed'):      # 부표(낚시찌로도 씀)
    I=Item(name); R=.109; th=np.linspace(-pi/2,pi/2,25); pr=[(R*math.cos(t)*(1.),.112+R*math.sin(t)) for t in th]; A,B=tone('#ea6a58',.52,.5),tone('#fbf1e0',.66,.4)
    I.add(lathe(pr,nr=30,col='#ea6a58',kind='clay',paint=lambda c:cat(.61+.09*c.N[...,1]+spk(c,.012,8),soft(.026-np.abs(c.P[...,1]-.112),.0022),A,B)),lathe([(0,.208),(.034,.210),(.036,.226),(.028,.236),(.016,.240),(0,.240)],nr=18,col='#8d8a92',kind='metal')); a=np.linspace(0,2*pi,21); I.add(Part(loft(np.stack([.0235*np.cos(a),.262+.0235*np.sin(a),0*a],-1),circ(.0075,8),(0,0,1),0,closed=True),'#8d8a92','metal',(1,1))); return I
# ───────── 세기 ─────────
def Bundle():      # 빗 열 개 한 묶음, 빨간 리본
    I=Item('Bundle'); C=[pick('a_goods',*p) for p in ((220,170),(500,215),(860,190))]; w=.106; n=5; pts=[(-w,.150),(-w*.92,.166),(w*.92,.166),(w,.150)]; g=2*w/(n*2-1)
    for i in range(n): x1=w-i*g*2; pts+=[(x1-.001,.020),(x1-g*.22,.006),(x1-g*.78,.006),(x1-g+.001,.020)]+([(x1-g,.074),(x1-g*2,.074)] if i<n-1 else [])
    o=np.array(sg.Polygon(pts).buffer(0).exterior.coords); o=o if sg.Polygon(o).exterior.is_ccw else o[::-1]; e=np.roll(o[:-1],-1,0)-o[:-1]; e/=np.maximum(np.linalg.norm(e,axis=1,keepdims=True),1e-9); nn=np.stack([e[:,1],-e[:,0]],-1); nn=nn+np.roll(nn,1,0); nn/=np.maximum((nn**2).sum(1,keepdims=True)/2,.4); nn=np.r_[nn,nn[:1]]; t=.0285
    for i in range(10):
        z=(i-4.5)*.0296; R=[np.c_[o-nn*d,np.full(len(o),z+zz)] for d,zz in ((.0052,-t/2),(0,-t/2+.0055),(0,t/2-.0055),(.0052,t/2))]; P=np.array(R); out=np.stack([np.c_[nn*k,np.full(len(o),s)] for k,s in ((.6,-.8),(1,0),(1,0),(.6,.8))]); I.add(Part(P,C[i%3],'clay',(0,1),out=out,ao=.7,paint=lambda c:.62+.05*c.N[...,1]))
        if i in (0,9): I.add(*[p.at(T(0,0,z+(t/2-.0005 if i else -t/2+.0005),ry=0 if i else 180)) for p in [board(sg.Polygon(o).buffer(-.0052),.001,.0003,0,C[i%3],'clay',c=0,h=.2,paint=lambda c:.63+spk(c,.012,7))[0]]])
    rb='#e2574f'; X=w+.004; a=[(-X,.10),(-X,.158),(-X+.010,.1705),(X-.010,.1705),(X,.158),(X,.10),(X,.045),(X-.012,.030)]; band=lambda P,wd:Part(loft(P,rrect(wd,.0050,.0022,2),(0,0,1),.1),rb,'cloth',(0,1),paint=felt(.02))
    I.add(band(np.array([(-X+.012,.030,0)]+[(x,y,0) for x,y in a]),.030)); Zz=.1505; I.add(Part(loft(np.array([(0,.03,-Zz),(0,.10,-Zz),(0,.158,-Zz),(0,.1715,-Zz+.012),(0,.1715,0),(0,.1715,Zz-.012),(0,.158,Zz),(0,.10,Zz),(0,.03,Zz)]),rrect(.030,.0050,.0022,2),(1,0,0),.1),rb,'cloth',(0,1),paint=felt(.02)))
    for s in (-1,1): t_=np.linspace(0,1,19); lp=np.stack([s*.060*np.sin(t_*pi)**.8*(1+.12*np.cos(t_*pi)),.176+.034*np.sin(t_*2*pi)*.75+.016*np.sin(t_*pi),.010*np.sin(t_*pi)],-1); I.add(Part(loft(lp,rrect(.030,.0070,.0030,2),(0,0,1),.1),rb,'cloth',(0,1),paint=felt(.02)),Part(loft(spline([(0,.176,.004),(s*.022,.1785,.022),(s*.040,.1755,.046)],7),rrect(.024,.0060,.0028,2),(0,1,0),.1),rb,'cloth',(0,1),paint=felt(.02)))
    I.add(ell((0,.181,0),(.0155,.0125,.0165),rb,'cloth',8,12,paint=felt(.02))); return I
def Moon():      # 초승달과 잠든 얼굴(스스로 빛남). 앞 +z
    I=Item('Moon'); R=.158; c0=np.array([-.016,.170]); r1=.120; c1=c0+np.array([.0800,.0290]); d=np.linalg.norm(c1-c0); ax=(c1-c0)/d; pe=np.array([-ax[1],ax[0]]); h=(d*d+R*R-r1*r1)/(2*d); w=math.sqrt(R*R-h*h); e0,e1=c0+ax*h+pe*w,c0+ax*h-pe*w; A=lambda p,c:math.atan2(*(p-c)[::-1]); a0,a1=A(e0,c0),A(e1,c0); a1+=2*pi*(a1<a0); b0,b1=A(e0,c1),A(e1,c1); b1+=2*pi*(b1<b0); t=.5-.5*np.cos(np.linspace(0,pi,40)); out=c0+R*np.stack([np.cos(a0+(a1-a0)*t),np.sin(a0+(a1-a0)*t)],-1); I_=c1+r1*np.stack([np.cos(b0+(b1-b0)*t),np.sin(b0+(b1-b0)*t)],-1)
    C_=(out+I_)/2; hw=np.maximum(np.linalg.norm(out-I_,axis=1)/2,.0035); D=nrm(np.c_[out-I_,0*hw]); D[0]=D[1]; D[-1]=D[-2]; ph=np.linspace(0,2*pi,23); P=np.stack([np.c_[C_+D[:,:2]*(hw*math.cos(p))[:,None],.050*np.clip(hw/hw.max(),0,1)**.62*math.sin(p)] for p in ph],1); o=P-np.c_[C_,0*hw][:,None]; mid=(out[20]+I_[20])/2; q=math.atan2(ax[1],ax[0]); cq,sq=math.cos(q),math.sin(q)
    def pt(c):
        x,y=c.P[...,0]-mid[0],c.P[...,1]-mid[1]; u,v=x*cq+y*sq,-x*sq+y*cq; b_=lam(.45+3.2*(c.P[...,1]-.17)-1.6*(c.P[...,0]+.02),'#ffcc52','#fff1ae'); f=(c.P[...,2]>0); K=hexc('#7a4a34')
        for s_ in (-1,1): U,V=u-s_*.0305,v-.016; r=np.hypot(U,V*1.1); m=(np.exp(-((r-.0135)/.0030)**4)*(V<.001)*f)[...,None]; b_=b_*(1-m)+K*m; m=(sm(.0125,.0085,np.hypot(u-s_*.040,(v+.013)*1.35))*f*.8)[...,None]; b_=b_*(1-m)+hexc('#ff9c88')*m
        r=np.hypot(u,v+.008); m=(np.exp(-((r-.0080)/.0024)**4)*(v<-.0085)*f)[...,None]; return b_*(1-m)+K*m
    return I.add(Part(P,'#ffd86a','lamp',(0,1),out=o,paint=pt))
PROP=[Stump,Hive,LineP,LineR,LineH,lambda:Fish(F2,'Fish0',.19),lambda:Fish(F11,'Fish1',.26),lambda:Fish(F17,'Fish2',.19),Basket,Crate,TriBlock,Cheese,Block,Cup,Bowl,Cushion,PotS,Flame,LeafPile,Firefly,Buoy,Bundle,Moon]
if __name__=='__main__':
    from gear19w import WORD
    n=sys.argv[1].split(',') if len(sys.argv)>1 else None
    if n: L=[f() for f in PROP+WORD]; L=[i for i in L if i.name in n]; bake(L,'fine_test',2048,2048,den=560)
    else:
        L=[f() for f in PROP]; [dens(i,.62) for i in L if i.name in ('Cushion',)]; [dens(i,1.3) for i in L if i.name in ('Fish0','Fish1','Fish2','Firefly','Cup','Cheese')]; bake(L,'fine_prop',2048,2048,den=430)
        L=[f() for f in WORD]; [dens(i,1.35) for i in L if i.name in ('Gold','Sam','Ssam','Foot','Bok')]; bake(L,'fine_word',2048,2048,den=520)
