# 불독 (받은 그림 14). dog_ref.py 와 grid.py 로 잰 선대로 빚음. 단위 = 그림의 점. x 는 앞 그림의 가운데(201)에서, z 는 옆 그림에서 650-x. python3 dog.py [fast] → co/data/fine_dog.json
from sculpt import *; import sculpt as K, json, os
FT=518.; setup(1.62/349.,FT)
CREAM,SPOT,LIP,NOSE_,RED,GOLD=lin('#eae0cc'),lin('#a98d7d'),lin('#7f6357'),lin('#3b2f2d'),lin('#c4584d'),lin('#d0a548'); BLUSH=lin('#efb9a6')
U=lambda D,sg=1.6:prof({650-u:v for u,v in D.items()},sg)
# ── 몸통: 앞뒤 자리(옆 그림의 x)마다 등, 배, 가장 넓은 높이, 반너비 ──
TOPL=U({474:374,476:364,480:350,488:333,498:317,512:300,530:283,550:268,570:257,590:249.5,600:249,612:254,625:258,640:261.5,660:262.8,681:263,700:264.5,715:268,735:275.5,750:284,765:304,772:322,777:339,780:354,782:366,783:374},1.8)
BOTL=U({474:379,476:387,480:397,488:409,498:419.5,512:430,530:437.5,550:442,570:445,590:447,612:447,640:443.5,660:438,681:431,700:424,715:420,735:418,750:417,765:415,772:411,777:404,780:395,782:385,783:376},1.8)
CYL=U({474:377,488:378,512:379,550:379,590:374,612:370,640:367,660:366,681:369,700:376,715:383,735:389,750:389,765:385,775:380,790:376},4)
WL=U({474:8,476:33,480:56,488:77,498:90,512:101,530:107,550:110.5,570:111,590:110.5,600:109.5,612:108,625:105.5,640:103,660:101.5,681:101.8,700:103.5,715:104.5,735:103,750:98,765:87,772:73,777:58,780:41,782:22,783:6},1.8)
def torso(x,y,z):
    c=CYL(z); h=np.where(y<c,np.maximum(c-TOPL(z),.8),np.maximum(BOTL(z)-c,.8)); w=np.maximum(WL(z),.8); u,v=x/w,(y-c)/h; q=np.sqrt(u*u+v*v)+1e-6; d=(q-1)*q/np.sqrt((u/w)**2+(v/h)**2+1e-12); return np.maximum(d*.86,np.maximum(z-176.5,-133.4-z))+1.1*np.maximum(0,-116.-z)+1.1*np.maximum(0,z-158.)
# ── 목줄이 놓인 비스듬한 면: 가운데 NC, 면을 따라가는 쪽 NT(뒤 위 → 앞 아래), 머리로 가는 쪽 NN ──
NC=np.array([0,303.5,126.]); NT=nrm(np.array([0,127.,116.])); NN=nrm(np.array([0,-116.,127.])); RX,RT=95.,83.
nk=lambda x,y,z:(x,(y-NC[1])*NT[1]+(z-NC[2])*NT[2],(y-NC[1])*NN[1]+(z-NC[2])*NN[2])
def neck(x,y,z,k=0.,a=-60.,b=20.): u,t,s=nk(x,y,z); q=np.sqrt((u/(RX+k))**2+(t/(RT+k))**2)+1e-6; d=(q-1)*q/np.sqrt((u/(RX+k)**2)**2+(t/(RT+k)**2)**2+1e-12); return smax(d,np.maximum(s-b,a-s),6.)
def chain(P,Rr,n=7): C=spline(P,n,False); t=np.linspace(0,len(P)-1,len(C)); return list(C),list(PchipInterpolator(range(len(P)),Rr)(t))
LF=chain([(74,402,88),(75.5,425,93),(76,440,93.5),(76,455,94.5),(75.5,470,96),(75.5,488,97)],[37,34.5,31.5,28.2,26,25]); LH=chain([(70,420,-96),(73,438,-101),(75,451,-108),(75.5,464,-113.5),(75.5,478,-114.5),(76.5,491,-112)],[37,34,29,24.8,23.6,24])
def leg(x,y,z,F):      # 앞다리, 뒷다리(오른쪽 하나를 좌우로)
    X=np.abs(x)
    if F:
        d=cone(X,y,z,*LF); d=smin(d,ell(X,y,z,(77,409,73),(30,27,25)),9.); d=smin(d,ell(X,y,z,(76,374,82),(33.5,58,43)),12.); return d
    d=cone(X,y,z,*LH); return smin(d,ell(X,y,z,(67,383,-91),(44,75,46.5)),12.)
TOE_F=[(56.5,505.5,122,9.6,12.6,18.5),(73.5,505,126,10.6,13.2,19),(91.5,505.5,121,10.2,12.8,18.5),(104.5,506.5,109,8.2,11.6,17)]; TOE_H=[(63,506,-95,9.6,12,18.5),(79.5,505.5,-91.5,10.6,12.8,19),(96,506,-96,9.8,12.2,18.5),(106,507,-106,7,11,15)]
def paw(x,y,z,F):      # 도톰한 발등과 발가락 넷
    X=np.abs(x); d=ell(X,y,z,(78,502,98) if F else (81,503,-109),(30.5,19,30) if F else (28.5,17.5,28)); t=None
    for a,b,c,rx,ry,rz in (TOE_F if F else TOE_H): e=ell(X,y,z,(a,b,c),(rx,ry,rz)); t=e if t is None else smin(t,e,1.6)
    return smax(smin(d,t,4.5),y-517.6,2.4)
def body(x,y,z):
    d=smin(torso(x,y,z),neck(x,y,z,-1.5,-70.,6.),10.); d=smin(d,np.minimum(ell(x,y,z,(0,365,-88),(86,72,50.5)),ell(x,y,z,(0,379,112),(92,59,64))),12.)
    for F in (1,0):
        m=(z>20) if F else (z<-20)
        if m.any():
            X,Y,Zq=x[m],y[m],z[m]; e=d[m]; e=smin(e,leg(X,Y,Zq,F),13.); f=paw(X,Y,Zq,F); e=smin(e,f,6.); d=np.array(d); d[m]=e
    return d+BUMP(x,y,z)
def BUMP(x,y,z):      # 가슴의 옅은 주름, 목 뒤의 접힌 살, 엉덩이 가운데 골
    g=1.3*np.exp(-((y-(401+.0047*(np.abs(x)-0)**2*0+(np.abs(x)-61)*-.40))/3.6)**2)*sm(24,34,np.abs(x))*(1-sm(56,68,np.abs(x)))*sm(125,140,z); n=1.6*np.exp(-((z-(43+.05*(y-250)))/4.)**2)*(1-sm(285,325,y))*sm(0,1,1.*(y<330)); r=1.3*np.exp(-(x/9.)**2)*sm(345,400,y)*(1-sm(405,445,y))*sm(-80,-100,z); return g+n+r
# ── 머리: 줄마다 반너비, 앞, 뒤 ──
HA=prof({170.8:0,171.2:16,172:27,173.5:37,176:47,180:56,186:64.5,193:70.5,200:75,210:80.5,220:84.8,230:88.3,240:91.5,250:94.2,260:96.6,270:98.6,280:100,290:100.2,300:99,310:96,320:91,330:83.8,340:73,350:56.5,357:38,361:22,363:8,364:0},1.4)
HF=prof({170.8:160,171.2:172,172:177,173.5:183,176:190,180:200,186:214,193:226,200:234.5,210:241,220:244,230:244.4,240:243,250:240.5,260:238.5,270:236.5,280:234.5,290:231.5,300:228,310:224,320:219,330:212,340:203,350:190,357:178,361:168,364:158},1.6)
HB=prof({170.8:158,171.2:149,172:145,173.5:141,176:135,180:126.5,186:115,193:104.5,200:97,210:88,220:81,230:75.5,240:71,250:68,265:66,285:68,300:74,320:88,335:104,350:126,357:138,364:156},1.6)
HC=prof({170:160,180:163,200:162,230:157,260:153,290:153,320:156,345:159,364:158},4)
def skull(x,y,z): a=np.maximum(HA(y),.6); c=HC(y); f=np.maximum(HF(y)-c,.6); b=np.maximum(c-HB(y),.6); u,v=x/a,(z-c)/np.where(z>c,f,b); q=np.sqrt(u*u+v*v)+1e-6; d=(q-1)*q/np.sqrt((u/a)**2+(v/np.where(z>c,f,b))**2+1e-12); return np.maximum(d*.9,np.maximum(170.6-y,y-363.8))
# 주둥이: 코 위로 넘어가는 접힌 살(관), 볼살, 짙은 입술 두 덩이, 턱
ROLL=spline([(0,244.2,245.),(17,246.8,241.5),(33,255.4,233.5),(46,267.5,224.),(56,281,212),(63,296,199),(67,310,187)],6,False); ROLLR=np.interp(np.linspace(0,6,len(ROLL)),range(7),[10,10,10,10.4,11.6,13,14])
def muzzle(x,y,z): X=np.abs(x); d=ell(X,y,z,(0,296,190),(85.5,57,66.5)); d=smin(d,ell(X,y,z,(47,313,199),(41,33,43)),6.); return smin(d,cone(X,y,z,list(ROLL),list(ROLLR)),4.6)
LIPF=[(-.9,277.5),(-7,274.5),(-14,270),(-21,265.5),(-29,266.2),(-35.5,269.5),(-40.5,276.5),(-43.2,285),(-44,295),(-43.8,305),(-42,313),(-38.6,318),(-33.5,320),(-29.4,318),(-25.4,312.5),(-21,307.2),(-15,302.8),(-8.5,298.8),(-.9,296.2)]
flip_=field(raster(np.r_[spline([(-a,b) for a,b in LIPF],6,False)],(-6,54,256,328)),-6,256,.25,.6)
def lips(x,y,z): X=np.abs(x); d=ell(X,y,z,(20.5,291,251.5),(27,31,23.5)); return smax(d,-flip_(X,y)*.9,4.5)
def chin(x,y,z): X=np.abs(x); d=ell(X,y,z,(0,319,214),(41,27.5,51)); d=smin(d,ell(X,y,z,(0,338,188),(60,19,40)),12.); return smax(d,309.3+.004*X*X-y,4.)
def nose(x,y,z): X=np.abs(x); d=smin(ell(X,y,z,(0,259.5,249.5),(23.8,11.3,19.5)),ell(X,y,z,(0,268,250),(13.5,11,18.5)),7.); d=smax(d,-ell(X,y,z,(12.2,262.4,267.5),(5.4,4.4,6.5)),2.); return smax(d,-ell(X,y,z,(19.6,264.8,261),(4.6,1.9,8)),1.6)
# 앞에서 본 주름(골): 이마 가운데와 양옆, 눈 밑, 입꼬리의 보조개
GR=[([(-28,205),(-20,209),(-15,219),(-13.5,234)],4.2,2.3),([(-41,196),(-29,191.5),(-16,194),(-7,202),(-3.6,214),(-3.2,234)],4.2,2.4),([(28,205),(20,209),(15,219),(13.5,234)],4.2,2.3),([(41,196),(29,191.5),(16,194),(7,202),(3.6,214),(3.2,234)],4.2,2.4),([(-52,204),(-38,186),(-20,185),(-4,187)],4.5,1.2),([(52,204),(38,186),(20,185),(4,187)],4.5,1.2),([(-64,303),(-60.5,306),(-60.5,310),(-64,313.5)],2.8,1.3),([(64,303),(60.5,306),(60.5,310),(64,313.5)],2.8,1.3)]
def _gmap():
    u0,v0,h=-104,166,.5; V,Uu=np.mgrid[0:400,0:416]*h; Uu=Uu+u0; V=V+v0; M=np.zeros(V.shape)
    for P,w,dep in GR:
        C=spline(P,10,False); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]; t=np.linspace(0,1,80); Q=np.stack([np.interp(t*L[-1],L,C[:,i]) for i in (0,1)],1); e=np.sin(np.pi*np.clip(t*.9+.05,0,1))**.45; m=np.zeros(V.shape)
        for (a,b),k in zip(Q,e): m=np.maximum(m,k*np.exp(-((Uu-a)**2+(V-b)**2)/w**2))
        M=M+dep*m
    M=gaussian_filter(M,1.2); return lambda x,y:map_coordinates(M,[np.clip((y-v0)/h,0,399).ravel(),np.clip((x-u0)/h,0,415).ravel()],order=1).reshape(np.shape(x))
gmap=_gmap()
def face0(x,y,z):      # 눈구멍을 파기 전의 머리(목까지)
    d=skull(x,y,z); d=smin(d,neck(x,y,z,-2.5,-26.,60.),12.); d=d-1.6*np.exp(-(((np.abs(x)-52)/17)**2+((y-226)/9)**2))*(z>150)      # 눈두덩
    d=smin(d,muzzle(x,y,z),2.4); d=smin(d,smax(chin(x,y,z)+1.3,331.-y,7.),7.) if float(np.max(y))>322 else d; return d+gmap(x,y)*sm(168,196,z)
EYEC=(53.,249.6); ERX,ERY=18.4,13.4
def eye_frame(s):
    g=lambda q:smin(skull(q[:,0],q[:,1],q[:,2]),np.full(len(q),9.),.1); p=np.array([s*EYEC[0],EYEC[1],270.])
    for _ in range(80): p[2]-=float(g(p[None])[0])*.8
    n=nrm(grad(skull,p[None],1.)[0]); n=nrm(np.array([n[0],n[1]*.6-.03,n[2]])); X=nrm(np.cross([0,-1,0],n)); X=X if X[0]>0 else -X; Y=np.cross(n,X); Y=Y if Y[1]>0 else -Y; a=np.linspace(0,2*np.pi,48,endpoint=False); Q=p+X*(ERX*np.cos(a))[:,None]+Y*(ERY*np.sin(a))[:,None]+n*14
    for _ in range(60): Q=Q-n*(g(Q)*.8)[:,None]
    return p,X,Y,n,(Q-p)@n
_f=[eye_frame(s) for s in (1,-1)]; SOCK=[q[:4] for q in _f]; FILL,RN,SINK=.90,9.5,.9; BALL=(ERX/FILL,ERY/FILL,RN); DIP=-(float(_f[0][4].mean())-SINK+RN*(1-math.sqrt(1-FILL**2)))
def head(x,y,z,sock=True):
    d=face0(x,y,z)
    if sock and float(np.min(y))<290 and float(np.max(y))>212:
        for c,X,Y,n in SOCK:
            q=np.stack([x-c[0],y-c[1],z-c[2]],-1).astype('f4'); a,b,h=q@X.astype('f4'),q@Y.astype('f4'),q@n.astype('f4'); m=(np.abs(h)<26)&(np.abs(a)<34)&(np.abs(b)<28)
            if m.any(): cut=np.maximum(-oval2(a[m],b[m],(0,0),ERX,ERY),-13.-h[m]); mz=muzzle(x[m],y[m],z[m]); d=np.array(d); d[m]=smax(d[m],-np.maximum(cut,1.5-mz),1.7)      # 접힌 살(주둥이)은 파지 않음 → 눈 아래 안쪽을 덮음
    return d
# ── 귀: 접힌 얇은 판. 가로 u(앞 → 뒤), 세로 v(뿌리 → 끝) ──
EAR=np.array([[(52,185,152),(50,181,142),(55,183,127),(69,197,108),(85,231,101)],[(71,177,158),(70,170.5,146),(77,173,128),(89,190,109),(95,221,104)],[(88,193,162),(95,183.5,151),(105,189.5,132),(111,198,114),(106,212,107)],[(98,216,162),(112,200,154),(122.5,205,137),(122,210,121),(114,216,113)],[(107,239,157),(113,246.5,148),(118,244,139),(120,234,126),(117,222,117)]],float)      # [v][u]
def _ear():
    n=5; from scipy.interpolate import RectBivariateSpline as RB; S=[RB(range(5),range(5),EAR[...,k],kx=3,ky=3,s=0) for k in range(3)]; v,u=np.linspace(0,4,150),np.linspace(0,4,130); P=np.stack([s(v,u) for s in S],-1); from scipy.spatial import cKDTree; V,Uu=np.meshgrid(v,u,indexing='ij'); edge=np.minimum(np.minimum(Uu,4-Uu),4-V); t=2.7+1.5*np.exp(-(Uu/.42)**2)+.9*np.exp(-((4-V)/.4)**2)-.3*np.exp(-((4-Uu)/.4)**2); n_=nrm(np.cross(np.gradient(P,axis=0),np.gradient(P,axis=1))); m=n_[75,65]; n_=n_ if m[0]<0 else -n_; return cKDTree(P.reshape(-1,3)),t.ravel(),n_.reshape(-1,3)      # n_ 은 머리 쪽(귀 안쪽)을 봄
_et,_eh,_en=_ear()
def ear(x,y,z): q=np.stack([np.abs(x),y,z],-1).reshape(-1,3); d,i=_et.query(q,k=6,distance_upper_bound=30.); i=np.minimum(i,len(_eh)-1); d=np.where(np.isfinite(d),d,30.); w=np.exp(-(d-d[:,:1])/1.); r=(w*_eh[i]).sum(1)/w.sum(1); return (d[:,0]-r).reshape(np.shape(x))
# ── 꼬리, 목줄, 고리와 방울, 눈썹 ──
TAIL=spline([(0,300,-98),(0,296,-116),(-3,287,-130),(-7,275,-138),(-10,265,-140.5)],6,False); TAILR=np.interp(np.linspace(0,4,len(TAIL)),range(5),[19,18,15.5,12,8.4])
def tail(x,y,z): return cone(x,y,z,list(TAIL),list(TAILR))
RINGC=(0,369.5,187.5)
def tube(C,A,B,sec):      # 가운데 선 C 와 두 방향 A(바깥), B(옆)을 따라 단면 sec 를 이어 붙임. 둥글게 이어짐
    n,m=len(C),len(sec); sec=np.array(sec,float); P=(C[:,None]+A[:,None]*sec[None,:,:1]+B[:,None]*sec[None,:,1:]); t=np.roll(sec,-1,0)-np.roll(sec,1,0); nn=nrm(np.stack([t[:,1],-t[:,0]],1)); N=nrm(A[:,None]*nn[None,:,:1]+B[:,None]*nn[None,:,1:]); T=np.array([q for i in range(n) for k in range(m) for q in ((i*m+k,((i+1)%n)*m+k,((i+1)%n)*m+(k+1)%m),(i*m+k,((i+1)%n)*m+(k+1)%m,i*m+(k+1)%m))]); P,N=P.reshape(-1,3),N.reshape(-1,3); T=T if (fnorm(P,T)*N[T].mean(1)).sum()>0 else T[:,::-1]; return P,N,T
def rrect(a,b,r_,n=5): return [(sx*(a-r_)+r_*math.cos(t),sy*(b-r_)+r_*math.sin(t)) for sx,sy,t0 in ((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)) for t in np.radians(np.linspace(t0,t0+90,n))]
def collar(): a=np.linspace(0,2*np.pi,110,endpoint=False); C=NC+np.outer(np.cos(a)*(RX+1.7),[1,0,0])+np.outer(np.sin(a)*(RT+1.7),NT)-NN*1.; A=nrm(np.outer(np.cos(a)/RX,[1,0,0])+np.outer(np.sin(a)/RT,NT)); return tube(C,A,np.broadcast_to(NN,A.shape),rrect(3.2,9.6,2.3))
def ring(): a=np.linspace(0,2*np.pi,40,endpoint=False); A=np.stack([0*a,np.cos(a),np.sin(a)],1); return tube(np.array(RINGC)+A*10.,A,np.broadcast_to([1.,0,0],A.shape),[(2.1*math.cos(t),2.1*math.sin(t)) for t in np.linspace(0,2*np.pi,10,endpoint=False)])
def tag():      # 둥근 방울표: 앞뒤가 납작한 동전과 위의 작은 고리
    pr=[(0,3.4),(15.2,3.4),(16.1,3.0),(17.4,3.0),(18.4,2.7),(19.1,1.8),(19.4,0),(19.1,-1.8),(18.4,-2.7),(17.4,-3.0),(16.1,-3.0),(15.2,-3.4),(0,-3.4)]; na=56; a=np.linspace(0,2*np.pi,na,endpoint=False); P=np.array([[0+q*math.cos(t),401.5+q*math.sin(t),187.5+h] for q,h in pr for t in a]); d=np.array(pr); g=np.gradient(d,axis=0); nn=nrm(np.stack([-g[:,1],g[:,0]],1)); nn[0]=nn[1]=(0,1); nn[-1]=nn[-2]=(0,-1); N=np.array([[u*math.cos(t),u*math.sin(t),v] for u,v in nn for t in a]); T=np.array([q for i in range(len(pr)-1) for k in range(na) for q in ((i*na+k,(i+1)*na+k,(i+1)*na+(k+1)%na),(i*na+k,(i+1)*na+(k+1)%na,i*na+(k+1)%na))]); T=T if (fnorm(P,T)*N[T].mean(1)).sum()>0 else T[:,::-1]
    b=np.linspace(0,2*np.pi,22,endpoint=False); A=np.stack([np.cos(b),np.sin(b),0*b],1); L=tube(np.array([0,381.,187.5])+A*3.8,A,np.broadcast_to([0,0,1.],A.shape),[(1.7*math.cos(t),1.7*math.sin(t)) for t in np.linspace(0,2*np.pi,8,endpoint=False)]); return np.r_[P,L[0]],np.r_[N,L[1]],np.r_[T,L[2]+len(P)]
def put_on(x,y,f):
    p=np.array([x,y,275.])
    for _ in range(90): p[2]-=float(f(*[np.array([v]) for v in p])[0])*.8
    return p,nrm(grad(f,p[None],1.)[0])
BROW=[(38,213.4,4.3),(43,214.8,5.1),(49.5,217.8,5.4),(55.5,221.4,4.9),(59.5,224.4,3.7)]
def _brow(): L=[(lambda q:(q[0]+q[1]*r*.30,r))(put_on(x,y,face0)) for x,y,r in BROW]; C=spline([p for p,_ in L],5,False); return C,np.interp(np.linspace(0,1,len(C)),np.linspace(0,1,len(L)),[r for _,r in L])
BRC,BRR=_brow()
def brow(x,y,z): return cone(x,y,z,list(BRC),list(BRR))

# ── 눈: 반지름 1 인 공. 게임에서 눈구멍 자리에 눌러 놓음 ──
def sph(be,th,r=1.): return r*np.stack([np.sin(be),np.cos(be)*np.sin(th),np.cos(be)*np.cos(th)],-1)
def cap(c,a,r,nr,na):
    c=nrm(np.array(c,float)); X=nrm(np.cross([0,1,0],c)); Y=np.cross(c,X); P=np.array([c*r]+[r*(c*np.cos(q)+(X*np.cos(t)+Y*np.sin(t))*np.sin(q)) for q in np.linspace(0,a,nr)[1:] for t in np.linspace(0,2*np.pi,na,endpoint=False)]); T=np.array([(0,1+i,1+(i+1)%na) for i in range(na)]+[q for k in range(nr-2) for i in range(na) for q in ((1+k*na+i,1+(k+1)*na+i,1+(k+1)*na+(i+1)%na),(1+k*na+i,1+(k+1)*na+(i+1)%na,1+k*na+(i+1)%na))]); N=nrm(P); T=T if (fnorm(P,T)*N[T].mean(1)).sum()>0 else T[:,::-1]; return P,N,T
PUP=(.13,.045); up_=lambda x,y:(x,y,math.sqrt(max(1e-3,1-x*x-y*y)))
def eyeball(s):      # 흰자, 갈색 눈동자(아래가 밝음), 검은 눈동자, 빛. 테두리는 짙은 눈꺼풀 선
    px=-s*PUP[0]; w=cap((0,0,1),1.62,1.,26,60); q=np.arccos(np.clip(w[0][:,2],-1,1)); k=sm(1.05,1.12,q)[:,None]; d=cap(up_(px,PUP[1]),1.0,1.010,16,52); kd=np.clip(-(d[0][:,1]-PUP[1])/.84,-1,1); ring_=sm(.74,.84,np.linalg.norm(d[0][:,:2]-[px,PUP[1]],axis=1)); b=cap(up_(px,PUP[1]+.01),.60,1.020,12,44); h=cap(up_(px-.19,PUP[1]+.36),.185,1.032,5,20); h2=cap(up_(px+.22,PUP[1]-.36),.075,1.030,3,12)
    c=lin('#3a2015')*(1-sm(-.3,.8,kd))[:,None]+lin('#7c4c30')*sm(-.3,.8,kd)[:,None]; c=c*(1-ring_[:,None]*.75); F_=lambda col,m:np.broadcast_to(lin(col),(len(m[0]),3)); return merge([(*w,lin('#f6f1ea')*(1-k)+lin('#3a2a28')*k),(*d,c),(*b,F_('#120d0d',b)),(*h,F_('#ffffff',h)),(*h2,F_('#b9a79c',h2))])
def smile(r=1.075,w=.085,nb=40): be=np.linspace(-.92,.92,nb); u=be/.92; th=.10-.36*u*u; k=w*np.sqrt(np.clip(1-u**4,0,1))+.006; P=np.array([sph(be,th+q*k,r+.03*(1-q*q)) for q in (-1,-.5,0,.5,1)]).reshape(-1,3); T=np.array([q for i in range(4) for j in range(nb-1) for q in ((i*nb+j,(i+1)*nb+j,(i+1)*nb+j+1),(i*nb+j,(i+1)*nb+j+1,i*nb+j+1))]); N=nrm(P); T=T if (fnorm(P,T)*N[T].mean(1)).sum()>0 else T[:,::-1]; return P,N,T,np.broadcast_to(lin('#3f2f2c'),(len(P),3))
def lid(up,base,r=1.06,span=2.15,nb=30,nt=16):
    sg=1 if up else -1; be=np.linspace(-1.5,1.5,nb); th=np.r_[0,.035,.075,np.linspace(.14,span,nt)]; P=np.array([sph(be,sg*t,r) for t in th]).reshape(-1,3); N=nrm(P); ix=lambda i,j:i*nb+j; T=np.array([q for i in range(len(th)-1) for j in range(nb-1) for q in ((ix(i,j),ix(i+1,j),ix(i+1,j+1)),(ix(i,j),ix(i+1,j+1),ix(i,j+1)))]); col=base*(.93 if up else .97); ln=lin('#3f2f2c'); C=np.array([ln if t<.05 else (ln*.3+col*.7 if t<.1 else col) for t in th]).repeat(nb,0); T=T if (fnorm(P,T)*N[T].mean(1)).sum()>0 else T[:,::-1]
    A=sph(be,0*be,r); I=sph(be,0*be+sg*.02,.97); n=np.broadcast_to([0,-sg,0.],A.shape); Gg=np.array([q for j in range(nb-1) for q in ((j,nb+j,nb+j+1),(j,nb+j+1,j+1))]); B_=np.r_[A,I]; M=np.r_[n,n]; Gg=Gg if (fnorm(B_,Gg)*M[Gg].mean(1)).sum()>0 else Gg[:,::-1]; return merge([(P,N,T,C),(B_,M,Gg,np.broadcast_to(ln,(2*nb,3)))])
def ew(P,s,vec=False): c,X,Y,n=SOCK[0 if s>0 else 1]; q=X*(P[:,:1]*BALL[0])-Y*(P[:,1:2]*BALL[1])+n*(P[:,2:]*BALL[2]); return nrm(X*(P[:,:1]/BALL[0])-Y*(P[:,1:2]/BALL[1])+n*(P[:,2:]/BALL[2])) if vec else c-n*(DIP+BALL[2])+q
# ── 무늬 자리: 그림에서 읽은 테두리를 겉면에 쏘아 (방향, 높이) 평면의 모양으로 ──
def shoot(f,p,ax,sg,far=300.):      # ax 축의 sg 쪽 바깥에서 겉면까지
    p=np.array(p,float); p[ax]=sg*far
    for _ in range(140): p[ax]-=sg*float(f(*[np.array([v]) for v in p])[0])*.8
    return p
def loop(P,box,h,sg=.8): return field(raster(spline(P,6),box,h),box[0],box[2],h,sg)
hphi=lambda x,y,z:np.degrees(np.arctan2(x,z-HC(y)))      # 머리: 0 앞, 90 옆(+x), 180 뒤
def _headspot():
    F_=[(33,247),(25,240),(22,232),(23,222),(27,212),(32,205),(32.5,198),(26,188),(22,180),(21,175)]; B_=[(22,175),(29,195),(44,215),(64,232),(89,243)]; S_=[(526,250),(520,262),(510,272),(490,277),(465,276),(450,281),(440,280)]; f=skull; L=[]
    for x,y in F_: q=shoot(f,(x,y,0),2,1); L.append((hphi(*q),y))
    L+=[(60,166),(110,166)]
    for x,y in B_: q=shoot(f,(x,y,0),2,-1,60.) if 0 else shoot(f,(x,y,0),2,-1); L.append((hphi(*q),y))
    for u,y in S_: q=shoot(f,(0,y,650-u),0,1); L.append((hphi(*q),y))
    for x,y in [(69,278),(60,275),(50,266),(41,256)]: q=shoot(f,(x,y,0),2,1); L.append((hphi(*q),y))
    return loop(L,(-10,200,150,300),.5)
hspot=_headspot()
bphi=lambda x,y,z:np.degrees(np.arctan2(x,CYL(z)-y))      # 몸: 0 등, 90 옆(+x)
def _bodyspot():
    L=[]
    for x,z in [(10,19),(30,20.5),(45,24),(60,29)]: q=shoot(lambda a,b,c:torso(a,b,c),(x,0,z),1,-1,-240.); L.append((z,bphi(*q)))
    for u,y in [(621,285),(616,300),(614,316),(617,328),(623,337),(632,343),(642,345.5),(652,343),(663,338),(675,332),(690,328),(702,321),(711,310),(718,297),(721,284)]: q=shoot(lambda a,b,c:torso(a,b,c),(0,y,650-u),0,1); L.append((650-u,bphi(*q)))
    for x,z in [(50,-68),(35,-71.5),(16,-72),(-5,-68.5),(-17,-60),(-26,-49),(-30,-37),(-28,-26),(-27,-14),(-26,-4),(-20,8),(-8,15)]: q=shoot(lambda a,b,c:torso(a,b,c),(x,0,z),1,-1,-240.); L.append((z,bphi(*q)))
    return loop(L,(-90,60,-60,130),.5)
bspot=_bodyspot()
def weights(P):      # 점마다 뼈: 0 몸, 1~4 다리 위(앞 +x, 앞 -x, 뒤 +x, 뒤 -x), 5~8 다리 아래
    x,y,z=P.T; X=np.abs(x); f=z>0; lz=np.where(f,sm(42,64,z)*(1-sm(134,158,z)),sm(-52,-72,z)); low=np.where(f,sm(388,446,y),sm(384,446,y)); lat=np.maximum(sm(36,54,X),sm(462,478,y)); w=lz*low*lat; w=np.where(y>452,np.maximum(w,sm(452,462,y)*(X>20)),w); k=np.where(f,sm(446,474,y),sm(442,466,y)); up,dn=w*(1-k),w*k; i=np.where(f,1,3)+(x<0); I=np.stack([np.zeros(len(P)),i,i+4,np.zeros(len(P))],1).astype('u1'); W=np.stack([1-up-dn,up,dn,0*w],1); return I,W
def main():
    q=.62 if 'fast' not in sys.argv else .4; k=lambda n:int(n*q); mix=lambda c,d,w:c*(1-w[:,None])+d*w[:,None]
    Hd=surf(head,(-106,168,34),(106,368,262),1.25,k(15000),'머리',3); Bd=surf(body,(-118,240,-146),(118,520,182),1.6,k(17000),'몸',4); Er=surf(ear,(44,164,92),(132,252,178),1.,k(3200),'귀',3); Lp=surf(lips,(-50,254,224),(50,326,280),.8,k(3000),'입술',2); Jw=surf(chin,(-62,304,150),(62,360,270),1.1,k(2400),'턱',3); Ns=surf(nose,(-28,244,226),(28,284,274),.6,k(2400),'코',2)
    Mo=surf(lambda x,y,z:np.minimum(ell(x,y,z,(0,309,236),(29,17,27)),ell(x,y,z,(0,286,252),(4.2,14,17.5))),(-34,266,204),(34,330,274),1.,k(1100),'입속',2); Br=surf(brow,(30,206,200),(70,236,252),.6,k(1000),'눈썹',2); Co,Rg,Tg=collar(),ring(),tag(); Tl=surf(tail,(-32,252,-154),(26,322,-76),.9,k(1700),'꼬리',3)
    eb=[eyeball(s) for s in (1,-1)]; EW=[(ew(e[0],s),e[1],e[2]) for e,s in zip(eb,(1,-1))]; both=lambda v:[oc(v),mir(v)]; bal=[oc(cap_) for cap_ in EW]
    # 머리: 무늬, 볼그레한 볼
    def fh(P0):
        v=np.minimum(hspot(hphi(*P0.T),P0[:,1]),muzzle(*P0.T)-1.4); v=np.where(nk(*P0.T)[2]<-8,-5.,v); v=np.where(P0[:,1]>300,-5.,v); e=P0[:,0]-21.-np.maximum(0,P0[:,1]-175)*.38; t=1-sm(184,190,P0[:,1]); hi=np.where((P0[:,0]>0)&(P0[:,0]<40),e,v); return np.minimum(hi,np.maximum(v,e))*t+v*(1-t)
    Hq,sd,_=crisp(Hd,fh); P=Hq[0]; col=np.where(sd[:,None]>0,SPOT,CREAM); b=.62*np.exp(-(((np.abs(P[:,0])-86)/17)**2+((P[:,1]-282)/12)**2+((P[:,2]-190)/26)**2)); col=mix(col,BLUSH,b*(sd<=0))
    H0=oc(Hq); near=[*both(Er),oc(Lp),oc(Jw),oc(Ns),*both(Br),*bal]; put('Head',paint(*Hq,col,1.,24,[*near,oc(Bd),oc(Co)]))
    dots=[]; 
    for s in (-1,1):
        for x,y in ((28,280),(36,288),(20,286.5),(28,293.5)):
            p=shoot(lips,(s*x,y,0),2,1); n=nrm(grad(lips,p[None],.8)[0]); dots.append(surf(lambda a,b_,c,p=p,n=n:(lambda h,rr:np.sqrt((rr/1.35)**2+(h/.6)**2)-1)((a-p[0])*n[0]+(b_-p[1])*n[1]+(c-p[2])*n[2],np.sqrt(np.maximum(0,(a-p[0])**2+(b_-p[1])**2+(c-p[2])**2-((a-p[0])*n[0]+(b_-p[1])*n[1]+(c-p[2])*n[2])**2))),p-2.6,p+2.6,.35,60,'점',0))
    put('Lips',paint(*Lp,LIP,1.,14,[H0,oc(Ns),oc(Jw)]),*[paint(*d,lin('#54403a'),0) for d in dots]); put('Mouth',paint(*Mo,lin('#4b2523'),0)); put('Jaw',paint(*Jw,CREAM*.985,1.,16,[H0,oc(Lp)])); put('Nose',paint(*Ns,NOSE_,.8,8,[H0,oc(Lp)]))
    er=Er[0]; _,i=_et.query(er*[1,1,1]); put('Ear',paint(*Er,mix(np.broadcast_to(SPOT,er.shape),lin('#7a5a50'),sm(.2,1.6,((er-_et.data[i])*_en[i]).sum(1))),1.,20,[H0])); put('Brow',paint(*Br,lin('#efe2d0'),.7,9,[H0])); put('Collar',paint(*Co,RED,.8,12,[H0,oc(Bd)])); put('Ring',paint(*Rg,GOLD,.7,8,[oc(Co),oc(Bd)])); put('Tag',paint(*Tg,GOLD,.7,9,[oc(Bd)]))
    t=((Tl[0]-TAIL[0])@nrm(TAIL[-1]-TAIL[0])); a=np.arctan2(Tl[0][:,0]+4,Tl[0][:,2]+130); Tq,sd,_=crisp(Tl,lambda P0:(P0-TAIL[0])@nrm(TAIL[-1]-TAIL[0])-(31+2.6*np.sin(np.arctan2(P0[:,0]+4,P0[:,2]+130)*4+.6)+1.4*np.sin(np.arctan2(P0[:,0]+4,P0[:,2]+130)*7)),1.6); put('Tail',paint(*Tq,np.where(sd[:,None]>0,lin('#f3e9da'),SPOT*.96),.9,14,[oc(Bd)]))
    # 몸: 등의 무늬
    fb=lambda P0:np.where((P0[:,2]>-88)&(P0[:,2]<58),bspot(np.clip(P0[:,2],-89,59),np.clip(bphi(*P0.T),-59,129)),-9.); Bq,sd,_=crisp(Bd,fb); put('Body',paint(*Bq,np.where(sd[:,None]>0,SPOT,CREAM),1.,30,[H0,oc(Co),oc(Tl)])); I,W=weights(Bq[0]); OUT['Body'].update(ji=b64(I,'u1'),jw=b64(np.round(W*255),'u1'))
    unit=lambda n,e,c=None:OUT.__setitem__(n,enc(e[0],e[1],np.c_[np.clip(e[3] if c is None else c,0,1),np.ones(len(e[0]))],np.asarray(e[2]).ravel()))
    for e,s,n in zip(eb,(1,-1),('EyeL','EyeR')): unit(n,e,paint(ew(e[0],s),ew(e[1],s,True),e[2],e[3],.40,9,[H0],own=False,shade=(.62,.60,.56))[3])
    for n,c in (('L',SPOT),('R',CREAM)): unit('LidUp'+n,lid(True,c)); unit('LidLow'+n,lid(False,c))
    unit('Smile',smile()); g=lambda v_:[float(v_[0]),-float(v_[1]),float(v_[2])]; r5=lambda v_:[round(float(q_),5) for q_ in v_]; m3=lambda *v_:r5(M3(np.array(v_,float))); c,X,Y,n=SOCK[0]; bc=BRC[len(BRC)//2]; bn=nrm(grad(face0,bc[None],.8)[0])
    fit=dict(eye=dict(c=r5(M3(c-n*(DIP+BALL[2]))),X=r5(g(X)),Y=r5(g(-Y)),n=r5(g(n)),R=r5(np.array(BALL)*CFG['S'])),brow=dict(c=r5(M3(bc)),n=r5(g(bn))),jaw=m3(0,301,158),neck=m3(*NC),ear=m3(62,184,136),tail=m3(0,300,-100),ring=m3(0,361,186),tag=m3(0,379.5,187.5),up=[m3(76,404,88),m3(74,404,-94)],low=[m3(76,456,95),m3(75.5,452,-109)])
    f='/home/claude/ch1/co/data/fine_dog.json'; json.dump(dict(S=CFG['S'],geo=OUT,fit=fit),open(f,'w'),separators=(',',':')); print('불독',os.path.getsize(f)//1024,'KB',sum(len(v['i']) for v in OUT.values())*3//4//2//3,'면',round(time.time()-T0,1),'초')
if __name__=='__main__': main()
