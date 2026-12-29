# 맨 처음 받은 그림대로: 맷돌(a_mill)과 돌단, 왕관 세 조각(a_crown), 빗 셋과 병(a_goods). 앞 = +z. python3 gear17.py [이름,이름] → fine_test
from gear16 import *
STONE=pick('a_mill',480,330,6,1.03,1.05); STONED=pick('a_mill',480,275,4); CRMT=hexc('#efe3c6'); GOLD_=hexc('#e6b652'); HNDL=pick('a_mill',480,155,3)
def fbm(P,f,seed=0,n=26):      # 어느 쪽에서 보아도 고른 얼룩(자리마다의 값). f = 1 m 에 든 물결 수. 표준편차 1
    q=N(900+seed); K=q.normal(size=(n,3)); K=K/np.linalg.norm(K,axis=1,keepdims=True)*q.uniform(.55,1.45,(n,1))*f*2*pi; ph=q.uniform(0,2*pi,n); v=np.zeros(P.shape[:-1])
    for k,h in zip(K,ph): v+=np.cos(P@k+h)
    return v/math.sqrt(n/2)
def torus(R,r,y,col,kind,nr=64,nt=12,rx=1.,**k):      # 매끈한 고리
    a=np.linspace(0,2*pi,nr+1)[:,None]; b=np.linspace(0,2*pi,nt+1)[None]; o=np.stack([np.sin(a)*np.cos(b),np.sin(b)*np.ones_like(a),np.cos(a)*np.cos(b)],-1); c=np.stack([R*np.sin(a)*np.ones_like(b),y*np.ones((nr+1,nt+1)),R*np.cos(a)*np.ones_like(b)],-1); return Part(c+o*np.array([r,r*rx,r]),col,kind,(1,1),out=o,**k)
def stonep(k=1.,s=0,lo=.61):      # 다듬은 돌: 넓은 얼룩, 잔 결, 드문 작은 구멍
    def f(c): S=s+c.id%97; pit=sm(2.25,2.9,fbm(c.P,26,S+5)); return lo+k*(.020*fbm(c.P,5,S)+.012*fbm(c.P*np.array([1,2.6,1]),13,S+1)+.008*fbm(c.P,46,S+2)-.050*pit)+.075*np.clip(c.N[...,1],-.6,1)
    return f
def spinp(prof,ang,col,kind='clay',**k):      # 각도를 골라 쓰는 돌림 모양. ang 는 라디안(0 = 앞), 마지막이 처음과 같은 자리
    p=np.array(prof,float); a=np.asarray(ang,float); r=p[:,0:1]*np.ones(len(a)); y=p[:,1:2]*np.ones(len(a)); P=np.stack([r*np.sin(a),y,r*np.cos(a)],-1); d=np.gradient(p,axis=0); out=np.stack([d[:,1:2]*np.sin(a),-d[:,0:1]*np.ones(len(a)),d[:,1:2]*np.cos(a)],-1); return Part(P,col,kind,(0,1),out=out,**k)
# ── 맷돌 ── 그림의 점 1 = PX 미터, 높이는 .8 배(고양이가 손잡이를 잡을 수 있게)
PX=.42/131; VS=.80; MTOP=.29
def Mill():      # 둥근 물받이와 아랫돌, 앞의 주둥이와 글자 판
    I=Item('Mill'); a=np.radians(np.r_[np.linspace(0,21,15),np.linspace(26,334,45),np.linspace(339,360,15)])
    pr=[(0,0),(62,0),(76,.8),(87,4.5),(95,11),(101,21),(106,36),(110,52),(112.5,62.5),(113.3,64.4),(116,65.6),(121,66),(126,66.4),(129.4,67.8),(131,70.2),(131.7,73.5),(131.9,78),(131.9,84),(131.9,90),(131.7,94.5),(131,98),(129.4,101),(126.6,103.2),(122.8,104.3),(118,104.6),(114,104),(111,102.2),(109.3,99.2),(108.4,95),(106,88),(103.5,70),(100,50),(95,36),(87,28),(74,25),(0,25)]
    p=spinp([(r*PX,y*VS*PX) for r,y in pr],a,STONE,paint=stonep(1.,1)); X=p.P[...,0]/PX; R=np.hypot(p.P[...,0],p.P[...,2])/PX; Y=p.P[...,1]/PX/VS; fr=(p.P[...,2]>0)&(R>88); dip=(1-sm(12,27,np.abs(X)))*fr; out=(1-sm(20,42,np.abs(X)))*fr; Y2=Y-29*dip*sm(63,92,Y); R2=R+out*(12*sm(58,72,Y)*(R>110)+4*sm(60,90,Y)*(R<=110)); k=np.where(R>1e-6,R2/np.maximum(R,1e-6),1); p.P=np.stack([p.P[...,0]*np.where(fr,1,k),Y2*PX*VS,np.where(fr,np.sqrt(np.maximum((R2*PX)**2-p.P[...,0]**2,0)),p.P[...,2])],-1); I.add(p)
    I.add(lathe([(89*PX,18*VS*PX),(89*PX,60*VS*PX),(88.6*PX,103*VS*PX),(87*PX,108.5*VS*PX),(82*PX,111*VS*PX),(0,111.5*VS*PX)],nr=44,col=STONE,paint=stonep(1.,2,.60)))
    I.add(box((0,(3+28.5)*VS*PX,120.5*PX),(86*PX,57*VS*PX,21*PX),6.5*PX,CRMT,'clay',ax=0,paint=lambda c:.66+spk(c,.008,9)+.05*c.N[...,1])); return I
def pawmask(u,v): f=lambda x,y,a,b,t=0:((lambda p,q:(p/a)**2+(q/b)**2)((u-x)*math.cos(t)+(v-y)*math.sin(t),-(u-x)*math.sin(t)+(v-y)*math.cos(t))); q=np.minimum.reduce([f(-18.5,3.5,4.6,6.0,.30),f(-7.5,12.5,4.9,6.2,.08),f(7.5,12.5,4.9,6.2,-.08),f(18.5,3.5,4.6,6.0,-.30)]); th=np.arctan2(u,v+10.); R_=14.2*(1-.13*np.cos(3*(th-pi))+.03*np.cos(2*th)); return np.minimum(q,(np.hypot(u*.98,(v+10.)*1.08)/R_)**2)
def MillTop():      # 윗돌: 금테, 구멍, 손잡이. 손잡이와 발바닥은 +x 쪽. 바닥 y=0
    I=Item('MillTop'); a=np.radians(np.r_[np.linspace(0,64,14),np.linspace(68,112,27),np.linspace(116,360,46)]); H=88; pr=[(0,1),(76,1),(82,2),(86.4,5),(88.4,10),(88.8,18),(88.8,26),(88.8,34),(88.8,42),(88.8,50),(88.6,58),(87.4,63),(87.2,70),(86.4,77),(83.6,83),(78,87),(70,88.4),(50,88.8),(30,88.8),(18,88.6),(14.6,87.4),(13.0,84),(12.6,74),(12.4,56),(0,55)]
    def pt(c): u=np.arctan2(-c.P[...,2],c.P[...,0])*88/1.; v=(c.P[...,1]/PX/VS-26); m=pawmask(-u,v*VS*1.12); on=(np.hypot(c.P[...,0],c.P[...,2])>80*PX)&(c.P[...,0]>0); hole=(np.hypot(c.P[...,0],c.P[...,2])<13.3*PX)&(c.P[...,1]>40*PX*VS); t=stonep(1.,3)(c); e=np.where(on,(1-soft(m-1.,.16)),0); rim=np.where(on,np.exp(-((m-1.12)/.12)**2)*sm(-6,8,-(v+4)),0); return t-.20*gaussian_filter(e,1.)+.05*rim-.22*hole
    p=spinp([(r*PX,y*VS*PX) for r,y in pr],a,STONE,paint=pt); u=np.arctan2(-p.P[...,2],p.P[...,0])*88; v=p.P[...,1]/PX/VS-26; on=(np.hypot(p.P[...,0],p.P[...,2])>86*PX)&(p.P[...,0]>0); q=np.where(on,2.0*(1-sm(.75,1.25,pawmask(-u,v*VS*1.12))),0); k=1-q/88.; p.P[...,0]*=k; p.P[...,2]*=k; I.add(p)
    I.add(torus(90.2*PX,5.6*PX,57.5*VS*PX,GOLD_,'metal',72,12,paint=lambda c:.60+.17*np.clip(c.N[...,1],-1,1)+.012*np.sin(c.a*50)))
    hp=[(0,-6),(12.8,-6),(12.2,2),(11.4,12),(11.2,24),(11.8,33),(13.2,38.5),(15.6,42.5),(17.6,49),(18.0,55),(16.8,62),(13.6,68),(8.4,72),(3.,73.5),(0,73.6)]; I.add(lathe([(r*PX,y*PX*.92) for r,y in hp],nr=22,col=HNDL,kind='wood',round_=24,paint=lambda c:.60+grain(c,(26,2.2),.040)+.10*np.clip(c.N[...,1],-.6,1)-.08*np.exp(-(c.P[...,1]/PX/7)**2)).at(T(62*PX,88.2*VS*PX,0))); return I
def PlatB():      # 돌단: 가운데 한 장, 둘레의 휜 돌 열, 아래로 한 단 낮은 부서진 돌들. 윗면 y=.085
    I=Item('Plat'); q=N(8); cs=['#a49aa9','#aba1b1','#9d93a4','#a79dac','#a298a9']
    def wedge(r0,r1,a0,a1,y0,y1,col,s,cv=.014):      # 휜 돌: 모서리 둥긂
        na=max(4,int((a1-a0)/.13)); A=np.linspace(a0,a1,na); e=.020; gx=np.r_[0,.35,1]*e; al=np.r_[a0+gx/r1,A[1:-1],a1-gx[::-1]/r1]; ln=len(al); pr=[(r0,y0),(r0,y1-e),(r0+e*.35,y1-e*.35),(r0+e,y1),((r0+r1)/2,y1+cv*.3),(r1-e,y1),(r1-e*.35,y1-e*.35),(r1,y1-e),(r1+.004,y0)]; P=[]
        for i,b in enumerate(al): k=[0,.72,1.][min(i,ln-1-i,2)]; w=q.normal(0,.0022,len(pr)); P.append([(((r-(r0+r1)/2)*(1-(1-k)*.22)+(r0+r1)/2+w[j])*math.sin(b),y0+(y-y0)*(1-(1-k)*.16),((r-(r0+r1)/2)*(1-(1-k)*.22)+(r0+r1)/2+w[j])*math.cos(b)) for j,(r,y) in enumerate(pr)])
        P=np.array(P); cen=P.reshape(-1,3).mean(0); P=np.concatenate([(P[:1].mean(1,keepdims=True)*np.ones((1,len(pr),1))),P,(P[-1:].mean(1,keepdims=True)*np.ones((1,len(pr),1)))]); I.add(Part(P,col,'clay',(0,0),paint=stonep(1.1,s),out=P-cen+np.array([0,.03,0])))
    I.add(lathe([(.760,-.02),(.762,.062),(.752,.078),(.730,.085),(.40,.0875),(0,.088)],nr=52,col='#a89eae',paint=stonep(1.2,3,.60)))
    E=np.cumsum(np.r_[0,q.uniform(.85,1.15,11)]); E=E/E[-1]*2*pi+.2
    for i in range(11): wedge(.782,.962,E[i]+.011,E[i+1]-.011,-.03,.081+q.uniform(-.004,.004),cs[i%5],10+i)
    F=[(.15,.42),(.44,.80),(.86,1.15),(1.62,1.98),(2.02,2.30),(2.86,3.20),(3.24,3.62),(3.66,3.94),(4.46,4.80),(4.84,5.24),(5.60,5.84),(5.88,6.24)]
    for i,(a0,a1) in enumerate(F): wedge(.985,1.135+q.uniform(-.03,.02),a0+.01,a1-.01,-.05,.036+q.uniform(-.006,.006),cs[(i*2+1)%5],30+i)
    for x,z,s in ((.55,1.20,.075),(-.92,.84,.060),(1.22,-.18,.066)): I.add(ell((x,.010,z),(s,s*.52,s*.8),cs[int(s*100)%5],'clay',7,11,pw=.72,paint=stonep(1.,5)))
    return I
# ── 왕관 ── 그림의 점 1 = CX 미터. 앞이 0도, 조각은 0·120·240도를 가운데로 하고 이가 빠진 끝이 서로 맞물림
CX=.172/123; CG=hexc('#ecc056'); GEM=[pick('a_crown',200,290,4,1.,1.12),pick('a_crown',672,592,4,1.,1.15),pick('a_crown',1064,592,4,1.,1.12)]
_h0=np.array([(0,99),(10,99),(15,100),(18.5,103),(22,109),(26,118.5),(30,130),(34,142.5),(37,149.5),(39.5,151.5),(42,150.5),(45,146),(48,137),(50.5,125),(53,111),(55.5,102.5),(58,99.5),(61,98),(66,97)],float); _h1=np.array([(0,113),(6,111.5),(12,105),(17,97),(22,91),(26,89.5),(30,92),(35,100),(40,108),(45,112.5),(49,112),(53,107),(57,101),(61,98),(66,97)],float)
from scipy.interpolate import PchipInterpolator as PCH
hA=PCH(_h0[:,0],_h0[:,1]); hB=PCH(_h1[:,0],_h1[:,1])
zig=lambda y:2.3*(2/pi)*np.arcsin(np.sin((np.asarray(y,float)+6)/30.*2*pi))      # 부러진 자리(도): 높이에 따라 들쭉날쭉
def tri_in(p,V):      # 둥근 세모 안쪽까지의 거리(+)
    d=None
    for (x0,y0),(x1,y1) in zip(V,V[1:]+V[:1]): ex,ey=x1-x0,y1-y0; l=math.hypot(ex,ey); s=((p[0]-x0)*ey-(p[1]-y0)*ex)/l; d=s if d is None else -np.logaddexp(-d/2.2,-s/2.2)*2.2
    return d
def Crown(k):
    I=Item(f'Crown{k}'); H=hA if k==0 else hB; g=.30; a=np.unique(np.r_[np.linspace(0,1,63),.5+np.array([24,28,32,35,37,39,41,43,45,47,49,51,53,55])/120,.5-np.array([24,28,32,35,37,39,41,43,45,47,49,51,53,55])/120]); W=24.; ro=lambda f:122.4+.9*np.cos(2*pi*f)
    side_=[.0,.04,.10,.18,.27,.36,.44,.50,.57,.64,.71,.78,.85,.92,1.]; yf=lambda f,hh:(lambda yb:f/.5*yb if f<=.5 else yb+(f-.5)/.5*(hh-yb))(min(87.,.82*hh)); loop=[('o',f) for f in side_]+[('t',t) for t in (30,62,90,118,150)]+[('i',f) for f in side_[::-1]]+[('b',.5)]; P=[]; Rr=[]
    for s in a:
        row=[]
        for kind,f in loop:
            th=-60+s*120; h=float(H(abs(np.clip(th,-65,65)))); hh=h-W/2
            if kind=='o': y=max(2.6,yf(f,hh)); r=ro(y/hh)-(2.6-min(2.6,yf(f,hh)))*.9
            elif kind=='t': y=hh+W/2*math.sin(math.radians(f)); r=ro(1)-W/2+W/2*math.cos(math.radians(f))
            elif kind=='i': y=max(2.6,yf(f,hh)); r=ro(1)-W+(1.6 if f==0 else 0)
            else: y=0; r=ro(0)-W/2
            if kind=='b': y=0
            z0=float(zig(y))*float(np.exp(-(min(s,1-s)*120/5.5)**2)); th=(-60+g)*(1-s)+(60-g)*s+z0
            if kind=='o' and k==0: t_=tri_in((abs(th),y*1.),[(41.6,137),(28.,95.5),(51.2,92.)]) if False else tri_in((-abs(th),y),[(-41.6,138),(-27.0,95.),(-52.2,92.)]); r-=8.5*float(sm(-1.5,5.5,np.array(t_)))
            q=math.radians(th+120*k); row.append((r*CX*math.sin(q),y*CX,r*CX*math.cos(q))); Rr.append(0)
        row.append(row[0]); P.append(row)
    P=np.array(P); q0=np.radians(120*k); 
    def pt(c):
        th=np.degrees(np.arctan2(c.P[...,0],c.P[...,2]))-120*k; th=(th+180)%360-180; y=c.P[...,1]/CX; r=np.hypot(c.P[...,0],c.P[...,2])/CX; t=.605+spk(c,.012,14)+spk(c,.006,2,3)+.085*np.clip(c.N[...,1],-.4,1)-.05*np.exp(-(y/7)**2)
        if k==0: m=tri_in((-np.abs(th),y),[(-41.6,138),(-27.0,95.),(-52.2,92.)]); t=t-.25*sm(-.8,2.6,m)*(r>105)+.05*np.exp(-((m+1.8)/1.6)**2)*(r>112)
        return t-.30*(1-sm(0,2.4,60-g-np.abs(th-zig(y))))
    O=np.zeros(P.shape); cn=lambda i,j:None
    ctr=np.stack([np.array([(ro(.5)-W/2)*CX*math.sin(math.radians(-60+s*120+120*k)),0,(ro(.5)-W/2)*CX*math.cos(math.radians(-60+s*120+120*k))]) for s in a])[:,None]; O=P-ctr; O[...,1]=P[...,1]-P[...,1].max(1,keepdims=True)*.5; O[...,1]*=.25; I.add(Part(P,CG,'metal',(0,1),out=O,paint=pt))
    for sg_,s in ((-1,0),(1,1)):      # 부러진 면
        fr=np.linspace(0,1,19); C_=[]
        for u in (0,.5,2.5,6,12,18,21.5,23.5,24):
            top=float(H(60.))-W/2+math.sqrt(max(0,(W/2)**2-(u-W/2)**2)); C_.append([(lambda y:(lambda q:((ro(1)-u)*CX*math.sin(q),y*CX,(ro(1)-u)*CX*math.cos(q)))(math.radians(120*k+sg_*(60-g)+zig(y))))(.6+f*(top-.6)) for f in fr])
        C_=np.array(C_); q=math.radians(120*k+sg_*60); I.add(Part(C_,CG,'metal',(0,0),out=np.broadcast_to([sg_*math.cos(q),0,-sg_*math.sin(q)],C_.shape),paint=lambda c:.50+spk(c,.02,4)))
    M=T(0,49.5*CX,0,ry=120*k)@T(0,0,121.*CX,rx=90); I.add(lathe([(37.2*CX,-9*CX),(37.4*CX,-1.5*CX),(37*CX,1.8*CX),(35.4*CX,4.4*CX),(32.6*CX,5.4*CX),(30.2*CX,4.6*CX),(28.8*CX,2.6*CX),(28*CX,-2*CX)],nr=34,col=CG,kind='metal',paint=lambda c:.62+.05*np.sin(c.a*3)+spk(c,.008,6)).at(M),ell((0,0,0),(28.*CX,16.5*CX,28.*CX),GEM[k],'metal',13,30,paint=lambda c:.56+.20*np.clip(c.N[...,1],-1,1)-.10*np.exp(-((c.N[...,1]-.12)/.16)**2)).at(M)); return I
# ── 빗 셋과 병 ──
def comb(name,outline,slots,col,t=.027,r=.0086,c=.0080):      # 눕힌 빗: 이가 앞(+z). slots = [(x, 너비, 안쪽 끝, 바깥 끝, 기울기)]
    I=Item(name); p=sg.Polygon(outline).buffer(0)
    for x,w,v0,v1,k in slots: s=sg.Polygon([(x-w/2+k*0,v0),(x+w/2,v0),(x+w/2+k*.05+w*.16,v1),(x-w/2+k*.05-w*.16,v1)]).union(sg.Point(x,v0).buffer(w/2,quad_segs=8)); p=p.difference(s)
    p=p if p.geom_type=='Polygon' else max(p.geoms,key=lambda g:g.area); p=p.buffer(-c).buffer(c,quad_segs=6); p=p.buffer(.004,quad_segs=6).buffer(-.004,quad_segs=6); p=p.simplify(.0006); I.add(*[q.at(T(0,t/2,0,rx=-90)@np.diag([1.,-1.,1.,1.])) for q in board(p,t,r,0,col,'clay',c=0,h=.012,paint=lambda c_:.65+spk(c_,.010,12)+spk(c_,.005,2,2),edge=lambda c_:.60+spk(c_,.008,6)+.06*c_.N[...,2],back=True)]); [setattr(q,'ao',.32) for q in I.parts]; return I
arc=lambda P,n=60:[tuple(q) for q in spline(P,n)]
def CombA(): o=arc([(-.152,.040),(-.1535,.005),(-.143,-.034),(-.112,-.068),(-.062,-.090),(0,-.0975),(.062,-.090),(.112,-.068),(.143,-.034),(.1535,.005),(.152,.040)],46)+[(.150,.058),(-.150,.058)]; return comb('CombA',o,[(-.1105+i*.0368,.0150,-.010-.012*(1-((i-3)/3)**2),.09,(i-3)*.02) for i in range(7)],pick('a_goods',220,170,4))
def CombB(): o=[(x,y) for x,y in np.array(sg.box(-.160,-.056,.160,.056).buffer(-.022).buffer(.022,quad_segs=8).exterior.coords)]; return comb('CombB',o,[(-.1240+i*.0354,.0145,-.014,.09,0) for i in range(8)],pick('a_goods',500,215,4))
def CombC():
    o=arc([(.176,.052),(.180,.010),(.172,-.030),(.142,-.054),(.080,-.060),(.010,-.058),(-.030,-.047),(-.070,-.030),(-.120,-.030),(-.172,-.034),(-.198,-.018),(-.202,.006),(-.186,.026),(-.140,.031),(-.090,.030),(-.056,.032),(-.030,.046)],70)+[(-.012,.058),(.170,.058)]; return comb('CombC',o,[(.022+i*.0310,.0135,-.012,.09,0) for i in range(5)],pick('a_goods',800,215,4))
def Bottle():
    I=Item('Bottle'); I.add(lathe([(0,.004),(.046,.004),(.057,.008),(.0625,.020),(.064,.040),(.064,.108),(.0625,.126),(.055,.142),(.044,.152),(.036,.160),(.0345,.170),(.037,.176),(.0435,.179),(.046,.185),(.044,.192),(.038,.194),(.034,.190),(.031,.180),(.030,.166),(.034,.158),(.046,.148),(.055,.136),(.0585,.122),(.0595,.105),(.0595,.030),(.050,.014),(0,.012)],nr=30,col='#bfe4e6',kind='glass')); return I
def Cork():      # 마개와 안에 든 말린 편지
    I=Item('Cork'); I.add(lathe([(0,.168),(.028,.168),(.0305,.186),(.0375,.192),(.040,.200),(.0405,.222),(.038,.232),(.030,.237),(0,.2385)],nr=26,col='#c79a6c',kind='wood',paint=lambda c:.62+spk(c,.03,2.2)-.07*sm(2.1,2.9,(lambda g:g/g.std())(gaussian_filter(N(4).standard_normal(c.a.shape),1.6)))+.07*c.N[...,1])); M=T(.004,.076,.002,rz=-17,rx=6); t=np.linspace(0,2*pi*1.62,40); r=.0165-.0058*t/t[-1]; S=np.stack([r*np.cos(t),np.zeros(40),r*np.sin(t)],-1); P=np.stack([S+np.array([0,y,0]) for y in np.linspace(-.053,.053,7)],0); I.add(thick(P,.0026,'#e6dfc4','cloth',paint=felt(.02)).at(M)); a=np.linspace(0,2*pi,20); I.add(Part(loft(np.stack([.0190*np.cos(a),0*a,.0190*np.sin(a)],-1),circ(.0034,8),(0,1,.0001),0),'#a87a52','cloth',(1,1),paint=felt(.03)).at(M)); return I
CORE=[Mill,MillTop,PlatB,lambda:Crown(0),lambda:Crown(1),lambda:Crown(2),CombA,CombB,CombC]
def dens(I,k): [setattr(p,'den',p.den*k) for p in I.parts]; return I
if __name__=='__main__':
    n=sys.argv[1].split(',') if len(sys.argv)>1 else None
    if n==['core']: bake([f() for f in TOOL2]+[dens(f(),k) for f,k in zip(CORE,(1.,1.15,.62,1.9,1.9,1.9,1.7,1.7,1.7))],'fine_sign',2048,1024,den=470)      # 어느 곳에서나 처음부터 쓰는 묶음
    else: L=[f() for f in CORE+[Bottle,Cork]]; L=[i for i in L if not n or i.name in n]; bake(L,'fine_test',2048,2048,den=(900 if len(L)<4 else 640) if n else 620)
