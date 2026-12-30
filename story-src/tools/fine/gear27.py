# 새 옷 열여섯 가지(받은 그림 35 모자 여덟, 36 옷 여덟, 2026-12-30). 자리는 wears.py 와 같음: 모자는 밑이 y=0, 머리마다 빚는 것(토끼 귀, 귀마개, 더듬이, 헬멧, 안경 셋)은 고양이 자리 그대로. python3 gear27.py [이름,이름] → fine_test, all → fine_hat2, fine_wear2
from wears import *
from gear13 import spk, top
from gear15 import orient_
from gear26 import tube, path, puffy, plates, heart
RX=np.diag([-1.,1,1,1]); clay=lambda k=.06,s=.012:(lambda c:.64+top(c,k)+spk(c,s,7)); white=lambda c:.665+(plain(c)-.64)
dst=lambda a,b:np.abs(np.arctan2(np.sin(a-b),np.cos(a-b)))
def ear_gap(a,at=66,w=20,p=4): return sum(np.exp(-(dst(a,math.radians(s*at))/math.radians(w))**p) for s in (-1,1))      # 귀가 나오는 자리(앞에서 ±66도)
def arc(k,z,off,a0=-20,a1=200,n=61,sg_=2.5):      # 머리 위를 넘는 띠의 길(앞에서 본 반원, 귀 뒤쪽)
    A=np.radians(np.linspace(a0,a1,n)); r=np.array([(lambda q:math.hypot(q[0],q[1]-.40) if q is not None else .1)(hit(k,(math.cos(a)*.4,.40+math.sin(a)*.4,z),(-math.cos(a),-math.sin(a),0))) for a in A]); r=(r+r[::-1])/2; r=gaussian_filter(r,sg_,mode='nearest')+off; return np.stack([r*np.cos(A),.40+r*np.sin(A),z+0*A],-1),A
def dome(R,H,gap,th,col,paint,n=112,kind='clay',lob=None,rows=15,lo=0.):      # 속이 빈 둥근 모자. R(y) 반지름, gap(a) 밑이 올라간 높이, lob(a,y) 배율
    a=np.linspace(pi,3*pi,n+1); y0=lo+gap(a); L=[]; O=[]; f=lambda y,d:(R(y)*(lob(a,y) if lob else 1.)+d); o=np.stack([np.sin(a),0*a,np.cos(a)],-1)
    def add(y,d,sg_): r=np.maximum(f(y,d),.0004); L.append(np.stack([r*np.sin(a),y,r*np.cos(a)],-1)); O.append(o*sg_)
    for s in (.40,.16,.03): add(y0+(H*.90-y0)*s,-th,-1.)
    add(y0-.0012,-th*.72,0.); O[-1]=O[-1]*0+[0,-1,0]; add(y0-.0020,-th*.35,0.); O[-1]=O[-1]*0+[0,-1,0]; add(y0-.0006,-th*.06,1.)
    for s in np.r_[.03,.09,np.sin(np.linspace(.10,pi/2,rows))]: add(y0+(H-y0)*s,0,1.)
    return Part(np.array(L),col,kind,(0,1),out=np.array(O)+np.array([0,.02,0]),paint=paint)
pr=lambda L:(lambda q:(lambda y:np.interp(y,q[:,1],q[:,0])))(np.array(sorted(spline(L,80).tolist(),key=lambda t:t[1])))
def on(R,a,y,d=0.):      # 둥근 모자 겉의 자리와 바깥쪽
    r=float(R(y)); s=(float(R(y+.002))-float(R(y-.002)))/.004; v=nrm(np.array([math.sin(a),-s,math.cos(a)])); return orient_(np.array([r*math.sin(a),y,r*math.cos(a)])+v*d,v)
# ───────── 모자 ─────────
def bunny(k):
    I=Item('bunny'+HN[k]); W='#fbf8f3'; P,A=arc(k,-.026,.0090); I.add(rod(P,.0100,W,'clay',nr=14,up=(0,0,1),paint=white)); i=lambda d:P[np.argmin(np.abs(np.degrees(A)-d))]
    pk=lambda c:.68+top(c,.04)+spk(c,.010,7); b=i(114); M=T(b[0],b[1]-.004,b[2],-6,0,11); o=[(-.013,0),(-.0245,.036),(-.0275,.078),(-.0205,.118),(0,.137),(.0205,.118),(.0275,.078),(.0245,.036),(.013,0)]; I.add(puffy(poly(o,60)[::-1],.0165,W,white,cen=(0,.074)).at(M),puffy(poly([(x*.62,.012+y*.80) for x,y in o],50)[::-1],.0135,'#f4b9c6',pk,cen=(0,.070)).at(M@T(0,0,.0052)))
    b=i(66); M=T(b[0],b[1]-.004,b[2],-6,0,-13); o=[(-.013,0),(-.0215,.030),(-.0235,.060),(-.014,.082),(.010,.086),(.0245,.064),(.0225,.030),(.013,0)]; I.add(puffy(poly(o,56)[::-1],.0150,W,white,cen=(0,.044)).at(M),puffy(poly([(x*.60,.010+y*.76) for x,y in o],46)[::-1],.0125,'#f4b9c6',pk,cen=(0,.042)).at(M@T(0,0,.0048)))
    I.add(ell((0,0,0),(.0375,.0245,.0205),W,'clay',16,26,paint=white,f=lambda D:1+.10*np.clip(D[...,0],0,1)).at(M@T(.0225,.070,.0105,0,0,-34))); return I
def berry():
    I=Item('berry'); H=.119; R=pr([(.1075,0),(.1145,.026),(.1135,.055),(.1025,.083),(.0780,.105),(.0420,.1165),(.0010,H)]); rd='#e4596a'; I.add(dome(R,H,lambda a:.040*ear_gap(a,64,18),.0090,rd,clay(.09,.014)))
    sd=[]; 
    for y,n,o in ((.018,14,0),(.044,14,.5),(.070,12,0),(.092,8,.5)):
        for j in range(n):
            a=(j+o)*2*pi/n+.06*math.sin(j*5); 
            if y>.040*ear_gap(np.array([a]),64,18)[0]+.013: sd.append(on(R,a,y+.003*math.sin(j*3),.0006))
    I.add(ell((0,0,0),(.0042,.0072,.0028),'#f3dca4','clay',8,12,f=lambda D:1-.34*np.clip(D[...,1],0,1),paint=lambda c:.68+top(c,.05)).at(*sd))
    lf=leaf2(.066,.0200,.0070,62,16,'#79b85a','#6aa94e',15,14,1.); I.add(lf.at(*[T(0,.1175,0,0,j*45+12*math.sin(j*2.1),0,1.02+.07*math.sin(j*3.7)) for j in range(8)])); I.add(rod([(0,.114,0),(.001,.132,0),(.006,.148,.001),(.014,.157,.002)],[.0098,.0074,.0070,.0084],'#74b054','clay',n=11,nr=12,up=(0,0,1),paint=clay(.07))); return I
def explorer():
    I=Item('explorer'); kh='#c9ab7c'; g=lambda a:ear_gap(a,64,15,4); H=.108; R=pr([(.1085,0),(.1090,.030),(.1050,.058),(.0940,.082),(.0720,.0985),(.0380,.1065),(.0010,H)]); pt=lambda c:.62+top(c,.08)+spk(c,.020,9)+spk(c,.012,2)
    dent=lambda a,y:1-sm(.045,.090,y)*(.150*np.exp(-(dst(a,.62)/.42)**2)+.150*np.exp(-(dst(a,-.62)/.42)**2)); D=dome(R,H,lambda a:0*a+.004,.0070,kh,pt,lob=dent); x,z=D.P[...,0],D.P[...,2]; D.P[...,1]-=np.where(D.P[...,1]>.05,.0165*np.exp(-(x/.026)**2-((z-.010)/.050)**2),0); I.add(D)
    w=lambda a,r,y:((lambda k:(.106+(r-.106)*(1-.74*k*sm(.106,.135,r)),y+(.0085*np.sin(a*2+pi/2)*-1+.0030*np.sin(a*3))*sm(.118,.18,r)*(1-k)-.004*sm(.118,.185,r)))(g(a))); I.add(rev([(.100,.004),(.112,-.0010),(.145,-.0020),(.172,-.0010),(.1795,.0040),(.172,.0098),(.145,.0108),(.114,.0118),(.106,.0130)],128,kh,'clay',f=w,sp=32,paint=pt))
    I.add(rev([(.1075,.0105),(.1120,.0100),(.1138,.0135),(.1128,.0290),(.1108,.0335),(.1060,.0325)],64,'#8c5f42','cloth',sp=18,paint=lambda c:felt(.018)(c)-.10*G(np.minimum(np.abs(c.P[...,1]-.0145),np.abs(c.P[...,1]-.0295)),.0009)))
    M=T(.0985,.018,.050,-6,20,-20,1.42); f=outl([(0,-.010),(.0075,.006),(.0125,.028),(.0115,.050),(.004,.070),(-.006,.054),(-.0105,.030),(-.0070,.006)],53,.0015); I.add(slab(f,.0062,(0,0,.004),'#f1e6cf','clay',.5,cen=(.001,.030),rings=4,plane='xy',dome=.0014,paint=lambda c:cat(.66+(plain(c)-.64)-.14*G(np.abs(((c.P[...,1]-np.abs(c.P[...,0])*1.1)/.0115)%1-.5)-.5,.10)*(np.abs(c.P[...,0])>.0016),soft(c.P[...,1]-.0440+.3*np.abs(c.P[...,0]),.0012),tone('#f1e6cf'),tone('#6fb9ad'))).at(M),rod([(0,-.016,.0045),(.0005,.020,.0078),(.003,.060,.0070)],[.0020,.0017,.0010],'#d9c7a2','clay',n=9,nr=7,up=(0,0,1)).at(M)); return I
def muff(k):
    z0={'orange':-.026,'fold_white':-.034,'sand':-.030}[k]; I=Item('muff'+HN[k]); P,A=arc(k,z0,.0125,*((-22,202) if k=='sand' else (-4,184))); L=rrect(.0085,.0270,.0040,3); I.add(Part(loft(P,L,(0,0,1),.4),'#f2e9d6','clay',(0,1),paint=lambda c:.665+(plain(c)-.64)))
    x=max(P[0][0],.106)+.004; bl='#a5cdee'; 
    fz=lambda c:.66+top(c,.06)+spk(c,.016,3)
    for s in (1,-1): B=T(s*(x+(.010 if k=='sand' else .004)),.362 if k=='sand' else .392,z0+(.012 if k=='sand' else .004),0,s*90); I.add(*[ell((0,0,0),(.0225,.0225,.0215),bl,'clay',12,18,paint=fz,ao=.7).at(*[B@T(.0275*math.cos(a),.0290*math.sin(a),0) for a in np.arange(9)*2*pi/9+.2])],ell((0,0,-.003),(.026,.027,.0165),'#93bfe6','clay',10,18,paint=fz).at(B))
    return I
def pumpkin():
    I=Item('pumpkin'); H=.112; R=pr([(.1070,0),(.1195,.026),(.1215,.052),(.1100,.082),(.0830,.104),(.0420,.1115),(.0010,.1085)]); R0=lambda y:R(np.minimum(y,.1112)); lob=lambda a,y:1-.105*np.abs(np.cos(a*5))**7*sm(-.02,.02,y)*(1-.35*sm(.09,.112,y)); I.add(dome(R0,H,lambda a:.040*ear_gap(a,64,18),.0090,'#ee9440',lambda c:.63+top(c,.09)+spk(c,.012,8)-.13*np.abs(np.cos(ang(c)*5))**16*(c.P[...,1]>.004),n=160,lob=lob))
    I.add(tube(path([(0,.104,0),(.000,.120,0),(.005,.138,.000),(.016,.153,.001)],22),np.interp(np.linspace(0,1,22),[0,.20,.55,1],[.0225,.0140,.0108,.0125]),'#6f9a4c',m=30,mod=lambda u,q:1+.10*np.cos(q*6),paint=lambda c:.62+top(c,.07)-.08*np.abs(np.cos(c.b*2*pi*3))**8))
    t=np.linspace(0,1,64); I.add(rod(np.stack([.014+.066*t,.120+.010*np.sin(t*4*pi+.3)+.012*t-.010*t**2,.008+.0110*np.cos(t*4*pi)*sm(0,.12,t)],-1),np.interp(t,[0,.7,1],[.0044,.0038,.0024]),'#7dab57','clay',nr=9,paint=clay(.06))); return I
def bee(k):
    I=Item('bee'+HN[k]); P,A=arc(k,-.026,.0095); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; s/=s[-1]; n=13; bk,yl=tone('#403a38'),tone('#f3cd55'); I.add(rod(P,.0112,'#f3cd55','clay',nr=14,up=(0,0,1),paint=lambda c:(lambda v:cat(.64+(plain(c)-.64),soft(np.abs((v*n)%2-1)-.5,.035),bk,yl))(np.clip((c.a*(len(P)+5)-3)/(len(P)-1),0,1))))
    i=lambda d:P[np.argmin(np.abs(np.degrees(A)-d))]
    for sg_ in (1,-1):
        b=i(90-sg_*25); q=np.linspace(0,2*pi,22); C=[(0,-.004),(.0035,.012),(.0095,.026)]; lp=[(.0120+.0085*math.cos(-1.1+t),.0335+.0085*math.sin(-1.1+t)) for t in q]; E=lp+[(.0195,.0370),(.0275,.0500),(.0370,.0580)]; W=np.array([(sg_*x,y,.0035*math.sin(j*.24)) for j,(x,y) in enumerate(C+E)]); I.add(rod(b+W,.0036,'#403a38','clay',n=70,nr=9,up=(0,0,1)),ell(tuple(b+A3(sg_*.0450,.0640,0)),(.0195,.0195,.0195),'#f3cd55','clay',14,20,paint=clay(.08)))
    return I
def bend(p,R): x,z=p.P[...,0].copy(),p.P[...,2].copy(); p.P[...,0]=(R+z)*np.sin(x/R); p.P[...,2]=(R+z)*np.cos(x/R)-R; return p
def pirate():
    I=Item('pirate'); nv='#3d4570'; g_='#ecc35c'; n=132; a=np.linspace(pi,3*pi,n+1); pt=lambda c:.61+(felt(.018)(c)-.64)+top(c,.05); R=pr([(.1060,0),(.1060,.030),(.0980,.062),(.0750,.086),(.0400,.097),(.0010,.100)]); I.add(dome(R,.100,lambda a:0*a+.002,.0060,'#474f7e',pt))
    c_=np.abs(np.cos(a)); s_=np.abs(np.sin(a)); h=.034+.094*c_**1.7; rt=.1225+.066*s_**1.8; gp=ear_gap(a,62,13,4)*.036; V=np.linspace(0,1,12); G_=[]; T_=[]
    for v in V: y=gp+(h-gp)*v; r=.1115+(rt-.1115)*v**1.35+.0045*np.sin(v*pi); G_.append(np.stack([r*np.sin(a),y-.004,r*np.cos(a)],-1))
    P=np.stack(G_,1); nn=np.cross(np.gradient(P,axis=0),np.gradient(P,axis=1)); fl=(nn[...,0]*np.sin(a)[:,None]+nn[...,2]*np.cos(a)[:,None]).mean()>0; I.add(thick(P if fl else P[:,::-1],.0085,nv,'cloth',back=1.,paint=pt)); e=P[:,-1]; I.add(ring(e+[0,.0008,0],circ(.0066,10),g_,'clay',paint=lambda c:.66+(plain(c)-.64)+.05*c.N[...,1]))
    go=lambda c:.68+(plain(c)-.64)+.06*c.N[...,2]; F=[slab(outl([(-.0400,-.001),(-.0330,.0105),(-.0215,.0150),(-.0125,.0095),(-.0110,0),(-.0125,-.0095),(-.0215,-.0150),(-.0330,-.0115)],45,.002),.0072,(0,0,0),g_,'clay',.6,cen=(-.024,0),rings=3,plane='xy',dome=.0016,paint=go),slab(outl([(.0230,0),(.0330,.0125),(.0430,.0165),(.0385,0),(.0430,-.0165),(.0330,-.0125)],45,.002),.0066,(0,0,0),g_,'clay',.6,cen=(.0345,0),rings=3,plane='xy',dome=.0012,paint=go),rod([(-.014,0,0),(.004,.0006,0),(.027,0,0)],.0033,g_,'clay',n=13,nr=9,paint=go),ell((-.0265,.0035,.0046),(.0031,.0031,.0016),'#3a3140','clay',7,12,ao=0)]
    for x,l in ((-.0055,.0145),(.0030,.0125),(.0110,.0100),(.0180,.0070)): F.append(rod([(x+.0040,-l,0),(x,0,.0006),(x+.0040,l,0)],[.0026,.0032,.0026],g_,'clay',n=9,nr=9,paint=go))
    for p in F: I.add(bend(p,.124).at(T(0,.0520,.1250,-6)))
    return I
def helmet(k):
    I=Item('helmet'+HN[k]); V,F,B,h=body(k); H=V[h]; C=A3(0,.402,.004); R=max(.148,np.linalg.norm(H-C,axis=1).max()+.008); q=np.linspace(math.radians(-44),pi/2,26); I.add(rev([(max(R*math.cos(t),.0004),C[1]+R*math.sin(t)) for t in q],72,'#f2f8fb','glass',g=lambda P,a:P+[0,0,C[2]]))
    y=C[1]+R*math.sin(q[0]); r=R*math.cos(q[0]); a=np.linspace(0,2*pi,73); I.add(ring(np.stack([(r+.002)*np.sin(a),y-.004+0*a,C[2]+(r+.002)*np.cos(a)],-1),circ(1,14)*[.0165,.0150],'#f6f4ef','clay',paint=lambda c:.67+(plain(c)-.64)+top(c,.04)))
    on_=lambda th,ph,d=0.:C+(R+d)*A3(math.cos(ph)*math.sin(th),math.sin(ph),math.cos(ph)*math.cos(th)); S=[]      # 유리의 반짝임
    for t0,p0,w_,h_ in ((-36,40,.0150,.0290),(-47,19,.0085,.0120)): o=rrect(w_*2,h_*2,.0100,4); o=o*np.array([1.,1.]); Q=np.array([[on_(math.radians(t0)+(x*f_+y*f_*-.28)/R,math.radians(p0)+y*f_/R,.0014) for x,y in o] for f_ in (.02,.5,.85,1.)]); I.add(Part(Q,'#ffffff','glass',(0,1),out=Q-C,paint=lambda c:np.full(c.a.shape+(3,),255.),ao=0))
    rd='#e0525a'; b=on_(pi/2,math.radians(2)); I.add(ell(tuple(b+A3(.004,0,0)),(.0125,.0245,.0165),rd,'clay',14,20,pw=.72,paint=clay(.07)),rod([tuple(b+A3(.010,.010,0)),tuple(b+A3(.013,.045,0)),tuple(b+A3(.013,.075,0))],[.0062,.0048,.0040],rd,'clay',n=9,nr=10,up=(0,0,1),paint=clay(.06)),ell(tuple(b+A3(.013,.083,0)),(.0118,.0118,.0118),rd,'clay',12,16,paint=clay(.08))); return I
# ───────── 안경 ─────────
def rims(k,name,o,r,col,lens,lz=.0026,dy=0.,tmp=True,w=0.,clr=.0062,br=.0044):      # 테 모양 o(오른쪽 눈, 가운데 0,0). X 로 왼쪽도
    I=Item(name+HN[k]); cx,cy,_,phi=EYE[k]; rx,ry=np.abs(o).max(0); M=lens_at(k,rx+.002,ry+.002,clr,cy+dy); pt=lambda c:.665+(plain(c)-.64)+.05*np.clip(c.N[...,1],-1,1); I.add(ring(np.c_[o,0*o[:,0]],circ(r,10),col,'clay',(0,0,1),paint=pt).at(M,RX@M),slab(o*(1-r*.5/rx),.0020,(0,0,0),lens,'glass',.5,cen=(0,.002),rings=2,plane='xy').at(M,RX@M)); return I,M,pt
def star_o(R,r=.60,n=81): q=[]; [q.append(((R if j%2==0 else R*r)*math.sin(j*pi/5),(R if j%2==0 else R*r)*math.cos(j*pi/5))) for j in range(10)]; b=sg.Polygon(q).buffer(-.0050).buffer(.0105,quad_segs=8).buffer(-.0055,quad_segs=8); l=b.exterior; q=np.array([l.interpolate(t,normalized=True).coords[0] for t in np.linspace(0,1,n)]); return q[::-1]
def bridge(M,p,col,r,up=.004,paint=None): e=(M@np.array([p[0],p[1],0,1]))[:3]; return rod([(e[0],e[1],e[2]),(e[0]*.45,e[1]+up*.8,e[2]+.0025),(0,e[1]+up,e[2]+.0032),(-e[0]*.45,e[1]+up*.8,e[2]+.0025),(-e[0],e[1],e[2])],r,col,'clay',n=15,nr=9,up=(0,0,1),paint=paint)
def starg(k): o=star_o(.0470); I,M,pt=rims(k,'starg',o,.0046,'#f3d256','#fff4c8',dy=.001); I.add(bridge(M,(-.0300,.0085),'#f3d256',.0042,.002,pt),temples(k,M,.0430,'#f3d256',.0036,.0120)); return I
def heartg(k): o=heart(.0860,72)[::-1]*[1,.98]+[0,-.0030]; I,M,pt=rims(k,'heartg',o,.0048,'#f08fb0','#ffe3ec',dy=.000); I.add(bridge(M,(-.0405,.0110),'#f08fb0',.0044,.003,pt),temples(k,M,.0420,'#f08fb0',.0038,.0130)); return I
def goggle(k):
    r=EYE[k][2]*.93; a=np.linspace(0,2*pi,49); o=np.stack([r*1.05*np.cos(a),r*np.sin(a)],-1); I,M,pt=rims(k,'goggle',o,.0064,'#5b9fdc','#cfe6f7',dy=.000,clr=.0070); I.add(bridge(M,(-r*.98,.004),'#5b9fdc',.0060,.002,pt)); e=(M@np.array([r*1.05,.002,0,1]))[:3]; cy=e[1]; t0=math.atan2(e[0],e[2]); A=np.linspace(t0,pi,33); L=[]
    for t in A:
        d=np.array([math.sin(t),0,math.cos(t)]); y=cy-(.012 if k=='sand' else .004)*math.sin(min(1,(t-t0)/(pi-t0)*1.6)*pi); q=hit(k,np.array([0,y,0])+d*.4,-d); L.append((math.hypot(q[0],q[2]) if q is not None else .1,y))
    R=gaussian_filter(np.array([l[0] for l in L]),2.2,mode='nearest')+.0052; R[:3]=np.linspace(math.hypot(e[0],e[2]),R[3],4)[:3]; P=np.stack([R*np.sin(A),[l[1] for l in L],R*np.cos(A)],-1); P=np.concatenate([P,(P*[-1,1,1])[::-1][1:]]); I.add(Part(loft(P,rrect(.0050,.0150,.0022,3),(0,1,0),.4),'#4c8fcf','cloth',(0,1),paint=lambda c:felt(.014)(c))); return I
# ───────── 목과 등 ─────────
def bow():
    I=Item('bow'); col='#df5058'; dt=lambda c:(lambda x,y:np.max(np.stack([soft(.0044-np.hypot(x-.0165*(i+.5*(j%2)),y-.0143*j),.0009) for i in range(-6,7) for j in range(-6,4)]),0))(c.P[...,0],c.P[...,1]); two=lambda t:(lambda c:cat(t(c),dt(c),tone(col),tone('#f8ead2'))); R=np.array([rad_at(t,.288) for t in np.linspace(0,2*pi,97)[:-1]]); R=gaussian_filter(R,4,mode='wrap'); R=np.r_[R,R[0]]; a=np.linspace(0,2*pi,97); fr=np.clip(np.cos(a),0,1)**2; I.add(ring(np.stack([(R+.0060)*np.sin(a),.2920-.0120*fr,(R+.0060)*np.cos(a)],-1),rrect(.0060,.0125,.0026,3),col,'cloth',paint=felt(.016)))
    M=T(0,.2790,float(R[0])+.0150,-4); n,m=25,11; s=np.linspace(0,1,n); v=np.linspace(-1,1,m); th=s*2*pi; X=.008+.050*np.sin(s*pi)**.82; Z=.0165*np.sin(th)*np.sin(s*pi)**.35; H=.0110+.0215*np.sin(s*pi)**.95; F=lambda c:felt(.014)(c)-.12*G(np.abs(c.P[...,1])-.0052-.12*(np.abs(c.P[...,0])-.010),.0015)*sm(.050,.015,np.abs(c.P[...,0]))
    P=np.stack([np.stack([X-.0110*np.abs(q)**3.2*np.sin(s*pi)**3,.003*np.sin(s*pi)+H*q+.003*np.sin(s*pi)*q**3,Z*(1+.10*q)],-1) for q in v],1); I.add(Part(thick(P,.0046,col).P,col,'cloth',(0,1),paint=two(F)).at(M,M@RX))
    u=np.linspace(0,1,13); w=np.linspace(-1,1,9); L=.060
    for sg_ in (1,-1):
        Q=[]
        for q in w: x=sg_*(.005+.023*u**1.05)+q*(.0080+.0085*u); y=.2790-.006-(L-.012*(1-abs(q)))*u*.95; z=np.array([(lambda h:h[2] if h is not None else .09)(noarm().ray_cast([xx,yy,.4],[0,0,-1.])[0]) for xx,yy in zip(x,y)]); Q.append(np.stack([x,y,np.maximum(gaussian_filter(z,1.5,mode='nearest')+.0062,float(R[0])+.0120-.030*u)],-1))
        I.add(thick(np.stack(Q,1),.0042,col,paint=(lambda c:cat(felt(.014)(c),(lambda x,y:np.max(np.stack([soft(.0044-np.hypot(x-.0165*(i+.5*(j%2)),y-.279-.0143*j),.0009) for i in range(-4,5) for j in range(-6,2)]),0))(c.P[...,0],c.P[...,1]),tone(col),tone('#f8ead2')))))
    I.add(ell((0,.0005,.0020),(.0125,.0145,.0150),col,'cloth',12,18,pw=.80,paint=lambda c:felt(.014)(c)-.09*G(c.P[...,1]-.006,.0012)-.09*G(c.P[...,1]+.004,.0012)).at(M)); return I
def feather(L,W,M,z,col='#fdfbf7'): o=outl([(-.004,-W*.30),(L*.45,-W*.55),(L*.84,-W*.44),(L,-W*.06),(L*.90,W*.34),(L*.50,W*.50),(-.004,W*.34)],41,.003); return slab(o,.0105,(0,0,0),col,'clay',.75,cen=(L*.48,0),rings=3,plane='xy',dome=.0016,paint=lambda c:.665+(plain(c)-.64)).at(M@T(0,0,z))
def awing():      # 천사 날개 오른쪽 한 장(가운데가 x=0)
    I=Item('awing'); A=path([(0,-.012,0),(.026,.014,0),(.066,.040,0),(.106,.074,0)],41); at_=lambda u:A[int(round(u*40))]; ps=[(.98,40,.074,.026),(.84,25,.084,.028),(.68,10,.080,.028),(.52,-7,.071,.027),(.36,-25,.060,.026),(.20,-46,.050,.024)]
    for (S,z,k,L) in ((ps,-.0050,1.,1.),([(.88,34,.050,.023),(.70,17,.053,.024),(.52,-1,.050,.024),(.34,-20,.044,.023),(.17,-42,.037,.021)],.0020,1.,1.),([(.74,28,.030,.020),(.55,10,.032,.021),(.36,-10,.030,.020),(.18,-34,.027,.019)],.0088,1.,1.)):
        for j,(u,d,l,w) in enumerate(S): p=at_(u); I.add(feather(l,w,T(p[0],p[1],0,0,0,d),z+.0006*j))
    I.add(tube(A,np.interp(np.linspace(0,1,41),[0,.3,1],[.0135,.0125,.0080]),'#fdfbf7',m=16,paint=white).at(T(0,0,.0045))); S_=np.diag([1.16,1.16,1.10,1.]); [p.at(*[S_@m for m in p.M]) for p in I.parts]; return I
def straps(col):
    P=spline([(.040,.268,-.080),(.052,.297,-.050),(.060,.303,-.010),(.062,.297,.030),(.062,.270,.066),(.066,.235,.078),(.078,.200,.066),(.090,.178,.030),(.092,.168,-.015),(.080,.160,-.060),(.055,.152,-.096)],41); P=hug(P,.0045); P=np.concatenate([spline([(.036,.246,-.118),(.038,.262,-.104),tuple(P[1])],6)[:-1],P[1:-1],spline([tuple(P[-2]),(.052,.156,-.110),(.046,.160,-.124)],5)[1:]]); P=gaussian_filter(P,(1.6,0),mode='nearest'); nn=nrm(gaussian_filter(np.array([np.array(trunk().find_nearest(p.tolist())[1]) for p in P]),(2,0),mode='nearest')); tt=nrm(np.gradient(P,axis=0)); sd=nrm(np.cross(nn,tt)); L=rrect(.0165,.0062,.0028,3); W_=P[:,None]+sd[:,None]*L[None,:,0:1]+nn[:,None]*L[None,:,1:2]; return Part(W_,col,'cloth',(0,1),out=W_-P[:,None],paint=lambda c:felt(.016)(c)-.12*G(np.minimum(np.abs(c.lb*c.b-.0045),np.abs(c.lb*c.b-.0125)),.0009)).at(np.eye(4),RX)
def shellbag():
    I=Item('shellbag'); M=T(0,.2060,-.1040,-13,180); C0=(0,0,.012); R=(.0610,.0670,.0370); cen=[(0,0,1)]+[(math.sin(a)*.74,math.cos(a)*.74,.62) for a in np.radians([0,60,120,180,240,300])]+[(math.sin(a),math.cos(a),.10) for a in np.radians(np.arange(30,390,60))]; pl=plates(C0,R,cen); D_=nrm(np.array(cen,float)); I.add(ell(C0,R,'#74aa62','clay',30,46,f=lambda D:1+.035*sm(.0,.085,(lambda d:np.sort(d,-1)[...,-1]-np.sort(d,-1)[...,-2])(D@D_.T)),paint=lambda q:(lambda d:.62+top(q,.07)+spk(q,.012,7)-.22*np.exp(-(d/.018)**2)+.05*sm(.03,.12,d))(pl(q.P))).at(M))
    a=np.linspace(0,2*pi,97); I.add(ring(np.stack([.0635*np.sin(a),.0695*np.cos(a),.0085+0*a],-1),circ(1,14)*[.0100,.0125],'#eee3b6','clay',(0,0,1),paint=lambda c:.665+(plain(c)-.64)-.15*np.exp(-(np.sin(np.arctan2(c.P[...,0],c.P[...,1])*7)/.13)**2)).at(M),ell((0,0,.004),(.060,.066,.012),'#d9c893','clay',8,26).at(M),straps('#9c6d4c')); return I
def rocket():
    I=Item('rocket'); M=T(0,.2030,-.1010,-11,180); wh='#f7f3ea'; rd='#e2555a'; B=M@T(0,0,.0330); pt=lambda c:.665+(plain(c)-.64); I.add(lathe([(.0200,-.0500),(.0285,-.0450),(.0335,-.0250),(.0360,.0020),(.0350,.0240),(.0310,.0400)],nr=32,col=wh,kind='clay',round_=22,paint=pt).at(B),lathe([(.0318,.0385),(.0322,.0420),(.0285,.0560),(.0195,.0720),(.0085,.0830),(0,.0860)],nr=30,col=rd,kind='clay',round_=20,paint=clay(.08)).at(B),lathe([(0,-.0600),(.0165,-.0590),(.0225,-.0550),(.0250,-.0490),(.0235,-.0440)],nr=26,col='#a9aeb8',kind='clay',round_=14).at(B))
    a=np.linspace(0,2*pi,33); W=B@T(0,.0100,.0325,2); I.add(ring(np.stack([.0165*np.cos(a),.0165*np.sin(a),0*a],-1),circ(.0042,10),'#c6ccd6','clay',(0,0,1)).at(W),ell((0,0,-.001),(.0160,.0160,.0050),'#8ec6ea','clay',9,24,paint=lambda c:.64+.30*soft(.0052-np.hypot(c.P[...,0]+.0055,(c.P[...,1]-.0060)*1.3),.002)).at(W))
    fin=[(-.004,.020),(.010,.012),(.0235,-.010),(.0260,-.034),(.0170,-.031),(.0050,-.022),(-.004,-.020)]; o=outl(fin,45,.004)
    for r in (90,-90,0): I.add(slab(o,.0110,(0,0,0),rd,'clay',.7,cen=(.010,-.008),rings=3,plane='xy',dome=.0014,paint=clay(.06)).at(B@T(0,0,0,0,r-90)@T(.0310,-.0200,0)))
    for x in (-.0150,.0150): I.add(ell((x,-.0660,.004),(.0088,.0150,.0088),'#f2913d','lamp',10,14,f=lambda D:1+.30*np.clip(-D[...,1],0,1)**2,paint=lambda c:.62+.1*c.N[...,1]).at(B),ell((x,-.0610,.0085),(.0056,.0092,.0062),'#f8d45c','lamp',8,12).at(B))
    I.add(straps('#dd5a58')); return I
def rcape():      # 무지개 망토
    I=Item('rcape'); C=['#f2a3a0','#f7c48e','#f8e49a','#a9d8a0','#a3c6ef','#c3abe2']; P,u,v=cape_grid(); nv=len(v); V=lambda c:np.where(c.j<nv+1,c.j,np.where(c.j>nv+2.5,2*nv+2-c.j,nv-1))/(nv-1); mk=lambda th:(lambda c:soft(V(c)+.010*np.cos(np.interp(c.i,np.arange(len(u)),u)*pi*3.0)-th,.020)); f=layers(C[0],*[(mk(t),q) for t,q in zip((.20,.36,.52,.68,.84),C[1:])]); I.add(thick(P,.0058,C[0],'cloth',back=.8,paint=lambda c:f(c,.645+(felt(.016)(c)-.64))))
    n=61; t=np.linspace(-1,1,n)*(pi-.20); R=gaussian_filter(np.array([rad_at(pi+q,.300) for q in t]),3,mode='nearest'); k=np.cos(t+pi); y=.3030-.0150*np.clip(k,0,1)**2; p=np.stack([(R+.0105)*np.sin(t+pi),y,(R+.0105)*np.cos(t+pi)],-1); I.add(Part(loft(p,rrect(.0225,.0150,.0070,3)[:,::-1],(0,1,0),.5),'#f2a3a0','cloth',(0,1),paint=lambda c:felt(.016)(c)-.09*G(((c.b*2)%1)-.5,.05))); s5=star_o(.0165,.62,41); I.add(slab(s5,.0080,(0,.2865,.1040),'#f5d468','clay',.6,cen=(0,0),rings=3,plane='xy',dome=.0020,paint=lambda c:.68+(plain(c)-.64))); return I
PER=(bunny,muff,bee,helmet); ONE=(berry,explorer,pumpkin,pirate); GL=(starg,heartg,goggle); BK=(bow,awing,shellbag,rocket,rcape)
def weights2(out):
    p=f'/home/claude/ch1/co/data/{out}.json'; J=json.load(open(p)); g=J.get('rcape')
    if g: V=np.frombuffer(base64.b64decode(g['p']),'<i2').reshape(-1,3)/32767*np.array(g['h'])+np.array(g['c']); g['a']=base64.b64encode(np.round(cape_a(V)*255).astype('u1').tobytes()).decode(); J['fit']=json.load(open('/home/claude/ch1/co/data/fine_wear.json'))['fit']; json.dump(J,open(p,'w'))
if __name__=='__main__':
    q=sys.argv[1] if len(sys.argv)>1 else 'all'; H_=lambda ok:[f(k) for f in PER if ok(f) for k in HEADS]+[f() for f in ONE if ok(f)]; W_=lambda ok:[f(k) for f in GL if ok(f) for k in HEADS]+[f() for f in BK if ok(f)]
    if q=='all': bake(H_(lambda f:1),'fine_hat2',2048,2048,den=1000,ground=False); bake(W_(lambda f:1),'fine_wear2',2048,2048,den=1100,ground=False); weights2('fine_wear2')
    else: ok=lambda f:f.__name__ in q.split(','); bake(H_(ok)+W_(ok),'fine_test',2048,2048,den=1000,ground=False); weights2('fine_test')
