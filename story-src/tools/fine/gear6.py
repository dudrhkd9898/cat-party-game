# 숲 마을 집 네 채 (받은 그림 16, 2026-12-29). 가운데 바닥 = (0,0,0), 문 = +z. 그림의 1점 = .006m. python3 gear6.py [이름,이름] → co/data/fine_house.json, co/img/fine_house.webp
from gear5 import *; from yard import log as log_
BARK='#ad8b79'; MOSS='#90a856'; OAK='#d9a45c'; CAPR='#e58a74'; CRM='#f4ead8'; GRN='#9cb06a'; WICK='#dfb06c'; TEAL='#86b5a5'; CORAL='#e58b7a'; MAUVE='#a6847f'; LOGC='#c99258'; LIT=[(0,(214,150,60)),(.4,(250,206,110)),(1,(255,240,182))]; DIM='#6b6157'; PLT='#f1e4cb'; w3=wood(1.,3)
def ringq(R,w,d,r,z,col,n=44,cut=None,**k):      # 문틀과 창틀: 네모난 단면의 둥근 고리. cut 이면 그 높이 아래는 반듯하게 내려옴
    a=np.linspace(0,2*pi,n+1); q=np.stack([np.sin(a)*R,np.cos(a)*R],-1)
    c_=np.c_[q,np.full(len(q),z)]; P=loft(c_,rrect(w,d,r),(0,0,1),0,True); return Part(P,col,'wood',(1,1),paint=k.pop('paint',w3),out=P-c_[:,None],**k)
def rdoor(col,fc,M,R=.262,W=.066,y0=-.245,n=5,knobx=.155,D=.10,seed=1,zp=.028):      # 아래가 잘린 둥근 문: 문틀, 널, 손잡이. 가운데 = (0,0), 앞 +z
    a0=math.acos(y0/(R+W/2)); a=np.linspace(-a0,a0,45); r=R+W/2; q=np.stack([np.sin(a)*r,np.cos(a)*r],-1); P=[Part(loft(np.c_[q,np.full(len(q),D/2)],rrect(W,D,.022),(0,0,1),.25),fc,'wood',(0,1),paint=w3)]
    g=sg.Point(0,0).buffer(R+.006,quad_segs=16).intersection(rc(-1,y0,1,1)); P+=planks(g,2*R/n,.05,'y',z=zp,seed=seed,col=col,r=.010,c=.006,paint=wood(1.,3),tint=.035)+[back(g,zp-.022)]+knob(knobx,-.045,zp+.024); return [p.at(*[M@m for m in p.M]) for p in P]
def rwin(M,R=.115,W=.044,col=OAK,lit=True,D=.075):      # 둥근 창: 틀, 유리, 십자 창살
    P=[ringq(R+W/2,W,D,.016,D/2,col),slab(circ(R+.008,28),.010,(0,0,.018),LIT if lit else DIM,'lamp' if lit else 'glass_',.4,cen=(0,0),rings=2,plane='xy',back=False,ao=0,paint=(lambda c:.80-.5*np.clip(np.hypot(c.P[...,0],c.P[...,1])/R,0,1)**2) if lit else (lambda c:.60+.22*sm(-.05,.09,c.P[...,1]-c.P[...,0]*.5))) if lit else slab(circ(R+.008,28),.010,(0,0,.018),DIM,'metal',.4,cen=(0,0),rings=2,plane='xy',back=False,paint=lambda c:.52+.26*sm(-.05,.09,c.P[...,1]-c.P[...,0]*.5))]
    P+=[beam((-R,0,.034),(R,0,.034),.022,.022,.007,col,up=(0,1,0),paint=w3),beam((0,-R,.034),(0,R,.034),.022,.022,.007,col,up=(0,0,1),paint=w3)]; return [p.at(*[M@m for m in p.M]) for p in P]
def nplate(M):      # 끈으로 건 빈 이름표
    P=board(sg.box(-.098,-.070,.098,.062),.038,.014,.030,PLT,'wood',along='x',c=.024,paint=wood(.5,1)); t=np.linspace(0,1,13); P+=[Part(loft(np.stack([-.062+.124*t,.050+.085*np.sin(pi*t)**.8,np.full(13,.030)],-1),circ(.0075,6),(0,0,1),.5),'#a77f5c','cloth',(0,1)),ell((0,.128,.026),(.014,.014,.012),'#8f6847','wood',5,9)]; return [p.at(*[M@m for m in p.M]) for p in P]
def step(w,h,d,z,col): return box((0,h/2,z),(w,h,d),.024,col,'clay' if col!=OAK else 'wood',paint=plain if col!=OAK else w3)
def on(r,a,y,tilt=0): a=np.radians(a); return T(r*math.sin(a),y,r*math.cos(a),ry=math.degrees(a),rx=tilt)      # 둥근 벽의 방향 a(도, 0=앞)에 붙이는 자리
# ── 1. 그루터기 집 ──
def HouseA():
    I=Item('HouseA'); RT=np.radians([52,98,142,185,228,268,309]); sp=np.array([.27,.25,.28,.27,.28,.25,.27]); root=lambda a:np.max([np.exp(-(np.abs(np.arctan2(np.sin(a-t),np.cos(a-t)))/s)**2.2) for t,s in zip(RT,sp)],0)
    pr=[(0,0),(.59,0),(.645,.010),(.642,.05),(.618,.12),(.600,.22),(.590,.36),(.580,.52),(.576,.72),(.582,.92),(.592,1.10),(.588,1.22),(.48,1.26),(0,1.27)]; Y=1.27
    def bp(a,t):
        i=t*27; y=np.interp(t,np.linspace(0,1,28),yy); k=root(a); g=np.sin(a*13+1.7*np.sin(a*3)+.6*np.sin(y*5)); return 1+.50*k*np.exp(-(y/.17)**1.25)+.085*k*np.exp(-((y-.3)/.33)**2)-.050*(1-k)*np.exp(-(y/.30)**2)+.014*g+.010*np.sin(a*29+3*np.sin(a*5)+y*3)
    yy=spline(pr,28)[:,1]
    def bk(c): a=np.arctan2(c.P[...,0],c.P[...,2]); y=c.P[...,1]; v=np.sin(a*13+1.7*np.sin(a*3)+.6*np.sin(y*5)); v2=np.sin(a*29+3*np.sin(a*5)+y*3); return .61+grain(c,(3,44),.022)-.24*np.exp(-((v+1)/.10)**2)-.09*np.exp(-((v2+1)/.12)**2)+.035*v
    I.add(lathe(pr,nr=128,col=BARK,kind='wood',round_=28,bump=bp,paint=bk,den=.8))
    lob=lambda a:.5+.5*np.sin(a*9+.9*np.sin(a*2)+.5*np.sin(a*5)); edge=lambda a:1.178-.105*lob(a)**1.2-.022*np.sin(a*4+1)      # 이끼 모자: 물결치며 흘러내림
    n=97; a=np.linspace(0,2*pi,n); rows=[]
    for u,(r,y) in enumerate([(0,1.500),(.10,1.500),(.25,1.494),(.40,1.472),(.52,1.432),(.600,1.375),(.645,1.300),(.663,1.225)]): k=(r/.66)**2; rows.append(np.stack([r*(1+.012*np.sin(a*5+u)*k)*np.sin(a),y+.012*np.sin(a*3+r*9)*k+.008*np.sin(a*7+2),r*np.cos(a)*(1+.012*np.sin(a*4)*k)],-1))
    e=edge(a)
    for t,r in ((.35,.668),(.65,.669),(.85,.661),(.96,.647),(1.0,.629),(.96,.609),(.80,.590)): y=1.225+(e-1.225)*t; rows.append(np.stack([r*np.sin(a),y,r*np.cos(a)],-1))
    P=np.array(rows); I.add(Part(P,MOSS,'cloth',(0,1),out=P-np.array([0,1.0,0]),paint=lambda c:felt(.045)(c)+.05*np.sin(c.P[...,0]*17+2*np.sin(c.P[...,2]*13))-.10*sm(.12,.0,c.P[...,1]-edge(np.arctan2(c.P[...,0],c.P[...,2])))))
    for x,z,ry in ((-.26,.34,20),(.24,.28,-30),(-.10,-.20,70),(.18,.05,120),(-.40,-.05,200)): I.add(*[ell((0,0,0),(.052,.022,.020),'#83a34a','cloth',7,12,f=lambda D:1-.35*np.clip(D[...,0],0,1)).at(T(x+dx,1.505-.32*(x*x+z*z)+.006,z+dz,ry=ry+rr,rz=18)) for dx,dz,rr in ((0,0,0),(.045,.03,48),(-.03,.045,-52))])
    for s,y,h in ((-1,.70,.25),(1,.76,.23)): I.add(Part(loft(spline([(s*.48,y-.05,.0),(s*.64,y+.02,.0),(s*.72,y+.11,.0),(s*(.755 if s<0 else .785),y+h,.0)],9),circ(1,14)[None]*np.interp(np.linspace(0,1,9),[0,.4,1],[.150,.100,.086])[:,None,None],(0,0,1),0),BARK,'wood',(0,1),paint=w5)); p=(s*(.755 if s<0 else .785),y+h,0); I.add(Part(loft([p,(p[0]+s*.0,p[1]+.007,0)],np.stack([circ(.086,14),circ(.072,14)]),(0,0,1),0),BARK,'wood',(0,1)),slab(circ(.078,18),.008,(p[0],p[1]+.003,0),'#d6ad83','wood',.5,cen=(0,0),rings=2,back=False,paint=ringtop(p[0],0,300)))
    I.add(lathe([(0,1.30),(.088,1.30),(.086,1.52),(.086,1.565),(.110,1.570),(.118,1.585),(.118,1.625),(.110,1.642),(.075,1.645),(.066,1.638),(.064,1.60),(0,1.60)],(.355,0,-.25),24,'#d08871','clay'))
    I.add(*rdoor(OAK,'#c58d4a',T(0,.330,.590),D=.12,zp=.045),step(.56,.085,.24,.715,'#a48c84'),*rwin(T(0,.885,.590),.115,.044),*nplate(on(.605,40,.545))); return I
# ── 2. 버섯 집 ──
CAPP=[(0,1.580),(.14,1.570),(.28,1.530),(.42,1.450),(.545,1.330),(.645,1.180),(.720,1.030),(.765,.900),(.775,.830),(.755,.765),(.700,.735),(.640,.740)]
def capr(y): p=np.array(CAPP[:9]); return np.interp(-y,-p[:,1],p[:,0])
def HouseB():
    I=Item('HouseB'); cc=spline(CAPP,26); wob=lambda a,t:1+.010*np.sin(a*3+1)*t+.007*np.sin(a*5)*t
    I.add(lathe(CAPP[::-1],nr=72,col=CAPR,kind='clay',round_=26,bump=lambda a,t:wob(a,1-t),paint=lambda c:.64+.03*(lambda g:g/g.std())(gaussian_filter(np.random.default_rng(4).standard_normal(c.a.shape),16,mode='wrap'))-.06*sm(1.0,.74,c.P[...,1])))
    I.add(Part((lambda a:np.stack([np.stack([r*np.sin(a),np.full(len(a),y)+.010*np.cos(a*44)*k,r*np.cos(a)],-1) for r,y,k in ((.655,.742,0),(.60,.758,1),(.52,.790,1),(.44,.830,1),(.40,.850,0))]))(np.linspace(0,2*pi,133)),'#efe2cb','clay',(0,1),out=np.broadcast_to([0,-1.,0],(5,133,3)),paint=lambda c:.62-.16*np.exp(-((np.cos(np.arctan2(c.P[...,0],c.P[...,2])*44)-1)/.35)**2)))
    I.add(lathe([(0,0),(.50,0),(.565,.018),(.598,.07),(.608,.16),(.600,.28),(.572,.42),(.530,.56),(.490,.68),(.455,.80),(.44,.90)],nr=64,col=CRM,kind='clay',round_=22,bump=lambda a,t:1+.008*np.sin(a*4+2)+.006*np.sin(a*7),paint=lambda c:.66+.018*np.sin(np.arctan2(c.P[...,0],c.P[...,2])*37+3*np.sin(c.P[...,1]*4))+.02*(plain(c)-.64)/.018*.6-.10*sm(.66,.85,c.P[...,1])))
    dots=[(-42,1.36,.088),(-68,1.03,.098),(38,1.38,.080),(62,1.03,.092),(95,1.30,.110),(92,.90,.070),(128,1.08,.115),(150,1.42,.095),(180,1.10,.105),(205,1.40,.085),(232,1.06,.110),(262,1.32,.105),(-28,.93,.052),(25,.90,.060),(-97,.92,.075),(5,1.565,.075)]
    for a,y,r in dots:
        R=capr(y); y1,y0=y+.02,y-.02; n=np.array([y1-y0,-(capr(y1)-capr(y0))]); n/=np.linalg.norm(n); t=math.degrees(math.atan2(n[1],n[0])); I.add(ell((0,0,0),(r,r,.026),CRM,'clay',8,20,f=lambda D,k=a:1+.05*np.sin(np.arctan2(D[...,1],D[...,0])*2+k)).at(T(0,0,0,ry=a)@T(0,y,R-.006,rx=-t)))
    # 지붕창: 앞으로 나온 둥근 차양
    a=np.linspace(-1.62,1.62,25); I.add(Part(loft(np.stack([np.sin(a)*.205,1.185+np.cos(a)*.205,np.full(25,.655)],-1),rrect(.062,.36,.028),(0,0,1),.4),CAPR,'clay',(0,1)),*rwin(T(0,1.185,.735),.115,.046))
    I.add(*rdoor(GRN,'#82954f',T(0,.322,.570),D=.12,zp=.045),step(.56,.075,.24,.665,'#cbbfae'),*rwin(on(.560,90,.43),.145,.050),*nplate(on(.560,40,.47,-6))); return I
# ── 3. 바구니 집 ──
def weave(nb,hb,amp):      # 엮은 바구니: 줄마다 반 칸씩 엇갈린 둥근 마디
    def h(a,s): j=np.floor(s/hb); fv=s/hb-j; fu=(a*nb/(2*pi)+.5*(j%2))%1; return amp*((1-np.abs(2*fu-1)**3.2)*(1-np.abs(2*fv-1)**2.6))
    return h
def wicker(nb,hb,sy):
    def f(c):
        a=np.arctan2(c.P[...,0],c.P[...,2]); s=sy(c); j=np.floor(s/hb); fv=s/hb-j; fu=(a*nb/(2*pi)+.5*(j%2))%1; e=(1-np.abs(2*fu-1)**5)*(1-np.abs(2*fv-1)**4); r=np.sin(j*37.7+np.floor(a*nb/(2*pi)+.5*(j%2))*11.3); return .30+.37*np.clip(e,0,1)**.55+.030*r+.018*np.sin(fv*19+fu*3+r*5)+grain(c,(2,14),.012)
    return f
def surf_(pr,nr,n,wv,col,paint,**k):      # 돌려 만든 겉면에 짜임을 얹음. 길이(s)를 따라
    p=spline(pr,n); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; d=np.gradient(p,axis=0); nn=np.stack([d[:,1],-d[:,0]],-1); nn/=np.linalg.norm(nn,axis=1,keepdims=True); a=np.linspace(0,2*pi,nr+1); H=wv(a[None],s[:,None]); r=p[:,:1]+nn[:,:1]*H; y=p[:,1:]+nn[:,1:]*H; P=np.stack([r*np.sin(a),y*np.ones_like(a),r*np.cos(a)],-1); o=np.stack([nn[:,:1]*np.sin(a),nn[:,1:]*np.ones_like(a),nn[:,:1]*np.cos(a)],-1); q=Part(P,col,'wood',(0,1),out=o,paint=paint(lambda c:np.interp(c.j if False else c.i,np.arange(n),s)),**k); return q
def twist(path,R,r,turns,n=3,col=WICK,up=(0,0,1),nr=7,closed=False,**k):      # 꼬아 만든 굵은 줄
    p=np.asarray(path,float); t,a,b=frames(p,up); L=np.linspace(0,1,len(p)); o=[]
    for i in range(n): q=2*pi*(turns*L+i/n); c_=p+(a*np.cos(q)[:,None]+b*np.sin(q)[:,None])*R; P=loft(c_,circ(r,nr),up,0 if closed else .5,closed); e=0 if closed else 3; o.append(Part(P,col,'wood',(0,1),paint=lambda c:.63+grain(c,(2,30),.03),out=P-np.concatenate([c_[:1]]*e+[c_]+[c_[-1:]]*e)[:,None],**k))
    return o
def HouseC():
    I=Item('HouseC'); body=[(.52,.0),(.60,.045),(.660,.15),(.690,.29),(.692,.42),(.678,.56),(.655,.70),(.64,.76)]; hb=.0905
    I.add(surf_(body,106,38,weave(20,hb,.034),WICK,lambda sy:wicker(20,hb,sy),den=.9),lathe([(0,.0),(.50,.0),(.53,.02)],nr=30,col=WICK,kind='wood'))
    lid=[(.680,.880),(.668,.935),(.610,.985),(.520,1.040),(.40,1.095),(.26,1.140),(.13,1.165),(.03,1.172)]; I.add(surf_(lid,86,27,weave(16,.0935,.030),WICK,lambda sy:wicker(16,.0935,sy),den=.9),ell((0,1.165,0),(.075,.020,.075),WICK,'wood',7,16))
    for y,R,ph in ((.795,.690,0),(.885,.694,.3)): a=np.linspace(pi,3*pi,79); I.add(*twist(np.stack([np.sin(a)*R,np.full(79,y),np.cos(a)*R],-1),.027,.033,9,3,up=(0,1,.001),nr=6,closed=True,den=.7))
    a=np.linspace(-pi/2,pi/2,23); I.add(Part(loft(np.stack([np.sin(a)*.150,1.165+np.cos(a)*.150,0*a],-1),circ(.029,10),(0,0,1),.4),WICK,'wood',(0,1),paint=lambda c:.63+grain(c,(2,30),.03)))
    a=np.linspace(-pi/2,pi/2,61); h=np.stack([np.sin(a)*.665,.94+np.cos(a)*.755,0*a],-1); h=np.concatenate([[(-.665,.80,0),(-.665,.87,0)],h,[(.665,.87,0),(.665,.80,0)]]); I.add(*twist(h,.034,.041,7.5,3,nr=8))
    for s in (1,-1): I.add(*[Part(loft(np.stack([s*.672+np.cos(q)*.088,np.full(17,y),np.sin(q)*.088],-1),circ(.022,7),(0,1,.001),0,True),WICK,'wood',(1,1),out=None) for q in [np.linspace(0,2*pi,17)] for y in (.900,.940,.980)])
    I.add(*rdoor(TEAL,'#76a596',T(0,.325,.625),D=.16,zp=.095),step(.58,.070,.24,.790,OAK),*rwin(on(.690,90,.43),.130,.046,lit=False),*nplate(on(.690,37,.50))); return I
# ── 4. 통나무집 ──
def HouseD():
    I=Item('HouseD'); X,Z,r=.545,.545,.0775; ys=[.0775+.150*i for i in range(5)]
    lg=lambda a,b,q=r,seed=0:log_(a,b,q,LOGC,13)
    for y in ys:
        for q in (1,-1): I.add(*lg((-X-.115,y,q*Z),(X+.115,y,q*Z)),*lg((q*X,y+.0,-Z-.115),(q*X,y+.0,Z+.115)) if False else [])
        for s in (1,-1): I.add(*lg((s*X,y+.002,-Z-.115),(s*X,y+.002,Z+.115)))
    ap=1.335; sl=.93; wd=lambda y:(ap-y)/sl-.115
    for y in (.8275,.9775,1.1275,1.262):
        for q in (1,-1): w=max(.05,wd(y+.02)+.035); I.add(*log_((-w,y,q*Z),(w,y,q*Z),r,LOGC,12))
    I.add(*[back(sg.Polygon([(-.60,.75),(.60,.75),(.0,1.33)]),0).at(T(0,0,Z-.02),T(0,0,-Z+.02,ry=180))])
    # 지붕: 겹친 널 다섯 줄씩, 용마루, 앞뒤 박공널
    th=math.atan(sl); L=(.80)/math.cos(th); 
    for s in (1,-1):
        for k in range(5):
            u0=L*(k/5)-.015; u1=L*((k+1)/5)+.045; c=lambda u,h:(s*(u*math.cos(th)+h*math.sin(th)),1.352-u*math.sin(th)+h*math.cos(th)); h=.050+.016*0; m=(u0+u1)/2; x,y=c(m,.050); I.add(box((0,0,0),(1.40+.012*((k*7)%3-1),.052,u1-u0),.020,np.clip(hexc(MAUVE)*(1+.05*(((k*3)%4)/3-.5)),0,255),'wood',paint=wood(.8,3)).at(T(x,y,0,ry=90)@T(rx=(math.degrees(th)+4.2)*(1 if s>0 else -1))))
        for q in (1,-1): p=np.array([(s*.02,1.300,q*(Z+.105)),(s*.80,1.300-.78*sl,q*(Z+.105))]); I.add(beam(p[0],p[1],.10,.060,.020,OAK,up=(0,0,1),paint=w3,mid=3))
    I.add(rod([(0,1.392,-.725),(0,1.392,-.4),(0,1.392,0),(0,1.392,.4),(0,1.392,.725)],.068,MAUVE,nr=16,paint=w3,cap=.35))
    # 귀: 도톰한 반달 + 안쪽
    for s in (1,-1):      # 왼쪽 귀를 그리고 오른쪽은 뒤집음
        def ear(P,c,n=48): g=sg.Polygon([(-s*a,b) for a,b in P]).buffer(-c).buffer(c,quad_segs=5).exterior; q=np.array([g.interpolate(t,normalized=True).coords[0] for t in np.linspace(0,1,n+1)]); A=((q[:-1,0]*q[1:,1]-q[1:,0]*q[:-1,1]).sum()); return q if A>0 else q[::-1]
        o=ear([(.185,-.06),(.205,.12),(.178,.27),(.125,.415),(.060,.405),(-.060,.285),(-.150,.130),(-.200,-.06)],.040); i_=ear([(.110,-.02),(.140,.12),(.122,.235),(.088,.320),(.050,.305),(-.036,.205),(-.098,.090),(-.120,-.02)],.022); M=T(s*.385,1.115,.235); I.add(slab(o,.20,(0,0,0),MAUVE,'clay',.95,.030,cen=(0,.12),rings=4,plane='xy').at(M),*[p.at(M) for p in board(sg.Polygon([tuple(q) for q in i_[:-1]]),.030,.012,.118,CRM,'clay',c=0,paint=plain,edge=plain)])
    I.add(*rdoor(CORAL,'#d2705f',T(0,.322,Z+.075),y0=-.250),step(.56,.070,.22,Z+.21,OAK),*rwin(T(0,.955,Z+.060),.108,.042,lit=False),*rwin(T(X+.055,.395,0,ry=90),.125,.044,lit=False),*nplate(T(.420,.455,Z+.080))); return I
ALL6=[HouseA,HouseB,HouseC,HouseD]
if __name__=='__main__':
    N=sys.argv[1].split(',') if len(sys.argv)>1 else None; bake([f() for f in ALL6 if not N or f.__name__ in N],'fine_house' if not N else 'fine_test',2048,2048,den=330)
