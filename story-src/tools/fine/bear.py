# 곰 (받은 그림 a_bear). bear_ref.py 와 grid.py 로 잰 선대로 빚음. 단위 = 그림의 점. x 는 앞 그림의 가운데(248)에서, z 는 옆 그림에서 582-x. python3 bear.py [fast] → co/data/fine_bear.json
from sculpt import *; import sculpt as K, json, os
FT=556.; setup(.92/448.,FT)
BROWN,CREAM,EARC,NOSE_,TEAL,RED,SCRM,LINE=lin('#ba7c51'),lin('#f3d09c'),lin('#f2cb9a'),lin('#4a3029'),lin('#7fb0aa'),lin('#dc6157'),lin('#f3e3c8'),lin('#43261c')
P_=lambda D,sg=1.4:prof(D,sg)
def stack(x,y,z,A,F,B,Cz,n=2.,cx=0.):      # 줄(y)마다 반너비 A, 앞 F, 뒤 B, 가운데 Cz 인 부피. n 은 네모진 정도
    a=np.maximum(A(y),.6); c=Cz(y) if callable(Cz) else Cz; f=np.maximum(F(y)-c,.6); b=np.maximum(c-B(y),.6); e=np.where(z>c,f,b); u,v=(x-cx)/a,(z-c)/e
    if n==2.: q=np.sqrt(u*u+v*v)+1e-6; g=np.sqrt((u/a)**2+(v/e)**2+1e-12)/q
    else: au,av=np.abs(u)+1e-6,np.abs(v)+1e-6; s=au**n+av**n; q=s**(1/n); k=s**(1/n-1); g=np.hypot(k*au**(n-1)/a,k*av**(n-1)/e)+1e-9
    return (q-1)/g
# ── 머리 ──
HA=P_({117.4:0,117.8:12,119:23,121:32,125:45,130:57.5,137:69,145:77,152:81.5,160:86,170:90,176:92,188:95,200:98.3,212:102,224:104.6,236:104.8,248:102.2,260:97,272:88.5,282:78,290:66,297:49,302:30,305:0})
HF=P_({117.4:-6,117.8:3,119:12,121:21,125:33,130:45,137:57,145:66,152:71.5,160:76.5,170:81,176:83.5,188:86,200:87,212:86.6,224:85.2,236:83.5,248:81.8,260:79.6,272:76.6,282:71,290:62,297:46,302:28,305:-2})
HB=P_({117.4:-6,117.8:-15,119:-22,121:-29,125:-39,130:-49,137:-59.5,145:-68,152:-74,160:-79,170:-84.5,176:-87.3,188:-91.3,200:-94,212:-95.2,224:-94.6,236:-92.4,248:-89,260:-83.5,272:-75,282:-65,290:-53,297:-37,302:-22,305:-2})
def skull(x,y,z):
    u=np.minimum(np.abs(x)/np.maximum(HA(y),1.),1.); k=1-.092*np.exp(-((y-203)/21.)**2)*sm(.04,.42,u)*(1-sm(.74,1.,u))*(z>-4); return np.maximum(stack(x,y,-4+(z+4)/k,HA,HF,HB,-4.)*.92,np.maximum(117.2-y,y-304.8))
MA=P_({206:0,206.6:8,208.5:16,211.5:23.5,215.5:30,221:36,228:40.6,236:43.4,246:44.6,254:43.6,262:39.6,269:33,275:25,279:16.5,281.4:8,282:0},1.)
MF=P_({206:78,206.6:86,208.5:92,211.5:97,215.5:101.3,221:105.6,228:109,236:111.2,243:111.6,250:110.2,257:107,264:101.8,271:94.5,276:87.5,280:79,282:72},1.2)
def muzzle(x,y,z): return np.maximum(stack(x,y,z,MA,MF,lambda y:np.full(np.shape(y),30.),52.,2.12)*.9-1.1*sm(222,240,y),np.maximum(205.8-y,y-282.2))
def nose(x,y,z): X=np.abs(x); d=smin(ell(X,y,z,(0,222.6,103.6),(17.4,8.4,11.4)),ell(X,y,z,(0,229.5,104.6),(10.6,8.8,9.4)),8.); return d
def face0(x,y,z): return smin(skull(x,y,z),muzzle(x,y,z),1.6)
# ── 눈: 얼굴에 구멍을 파고, 그 안에 공을 넣음 ──
EYEC=(43.2,207.6); ERX,ERY=12.9,14.4
def eye_frame(s):
    g=lambda q:skull(q[:,0],q[:,1],q[:,2]); p=np.array([s*EYEC[0],EYEC[1],120.])
    for _ in range(80): p[2]-=float(g(p[None])[0])*.8
    n=nrm(grad(skull,p[None],1.)[0]); n=nrm(np.array([n[0],n[1]*.8,n[2]])); X=nrm(np.cross([0,-1,0],n)); X=X if X[0]>0 else -X; Y=np.cross(n,X); Y=Y if Y[1]>0 else -Y; a=np.linspace(0,2*np.pi,48,endpoint=False); Q=p+X*(ERX*np.cos(a))[:,None]+Y*(ERY*np.sin(a))[:,None]+n*10
    for _ in range(60): Q=Q-n*(g(Q)*.8)[:,None]
    return p,X,Y,n,(Q-p)@n
_f=[eye_frame(s) for s in (1,-1)]; SOCK=[q[:4] for q in _f]; FILL,RN,SINK=.93,8.4,.4; BALL=(ERX/FILL,ERY/FILL,RN); DIP=-(float(_f[0][4].mean())-SINK+RN*(1-math.sqrt(1-FILL**2)))
def head(x,y,z):
    d=face0(x,y,z)
    if float(np.min(y))<240 and float(np.max(y))>176:
        for c,X,Y,n in SOCK:
            q=np.stack([x-c[0],y-c[1],z-c[2]],-1).astype('f4'); a,b,h=q@X.astype('f4'),q@Y.astype('f4'),q@n.astype('f4'); m=(np.abs(h)<22)&(np.abs(a)<26)&(np.abs(b)<27)
            if m.any(): cut=np.maximum(-oval2(a[m],b[m],(0,0),ERX,ERY),-11.-h[m]); d=np.array(d); d[m]=smax(d[m],-cut,1.3)
    return d
# ── 귀: 두툼한 테두리와 안쪽의 크림색 접시 ──
EC=np.array([75.6,141.6,-13.]); EM=R(-11,4,0)      # 위쪽이 조금 앞으로 기울음
def earq(x,y,z): q=np.stack([np.abs(x)-EC[0],y-EC[1],z-EC[2]],-1)@EM; return q[...,0],q[...,1],q[...,2]
def ear(x,y,z): a,b,h=earq(x,y,z); r=np.hypot(a,b); d=ell(a,b,h,(0,0,-1.),(34.4,34.4,22.)); cut=ell(a,b,h,(0,0,19.5),(20.8,20.8,20.5)); cut=smax(cut,-.4-h,4.); return smax(d,-cut,5.)
# ── 몸 ──
TA=P_({296:44,304:62,314:71,326:77.5,340:82.5,350:86,362:89.8,375:93.4,388:96.6,400:98.8,412:100.2,425:100.8,440:100.2,452:98.6,464:95.4,476:89.5,486:80.5,494:68,500:52,503.6:34,505:0})
TF=P_({296:30,304:42,314:50,326:58,340:66,350:71,362:76.2,375:81,388:85,400:87.4,412:88.6,425:88.4,440:86.2,452:82.4,464:76.4,476:67,486:56,494:43,500:28,503.6:14,505:-3})
TB=P_({296:-40,304:-52,314:-62,326:-69,340:-73,350:-75.4,362:-78.2,375:-81.4,388:-84.2,400:-86.2,412:-87.4,425:-87.8,440:-86.2,452:-83,464:-77.8,476:-69.4,486:-59,494:-46,500:-31,503.6:-17,505:-3})
def torso(x,y,z): return np.maximum(stack(x,y,z,TA,TF,TB,0.,2.08)*.95,np.maximum(296.5-y,y-504.8))
LA=P_({430:34,455:38.5,476:39.4,490:38.4,500:37,512:35.4,522:34.2,530:34.6,538:35.6,546:35.6,556:34.6}); LX=P_({430:48,455:55,476:55.6,490:55,500:53.6,512:52,522:50.6,530:51,538:51.8,546:52,556:51.6}); LF_=P_({430:34,455:40,476:41.6,490:40.4,500:38.4,512:35,522:32.4,530:34.6,538:39,546:41,556:40}); LB=P_({430:-46,455:-52,476:-52,490:-50,500:-48,512:-45,522:-43,530:-42.4,538:-42,546:-41.6,556:-40.6})
def leg(x,y,z):
    X=np.abs(x); d=stack(X,y,z,LA,LF_,LB,-4.,2.35,LX(y))*.95; f=ell(X,y,z,(52,546,16),(34.4,19.5,31)); d=smin(d,f,5.); g=0.      # 발등, 발가락 골 둘
    for a in (41.5,63.): g=g+2.6*np.exp(-((X-a)/1.9)**2)*sm(532,539,y)*sm(22,32,z)
    return smax(smax(d+g,430.-y,8.),y-555.8,8.)
# ── 팔 (오른쪽 +x 하나를 좌우로). z 를 줄여 넓적하게 ──
ZK=1.30; AP=[(80,335,-8),(93,345,-8),(106,363,-8),(118,389,-6),(126.5,414,-2.5),(131.5,433,2),(134.,443.5,5)]; AR=[21.8,22.4,23.2,24.6,25.8,25.8,23.4]
_AC=spline([(a,b,c/ZK) for a,b,c in AP],7,False); _AR=PchipInterpolator(range(7),AR)(np.linspace(0,6,len(_AC)))
def arm(x,y,z):
    d=cone(x,y,z/ZK,list(_AC),list(_AR))*1.08; d=smin(d,ell(x,y,z,(137.5,430.,29.),(15.6,13.4,11.6),R(0,10,0)),2.2); g=0.      # 엄지, 손가락 골
    for a in (20.,2.): g=g+1.9*np.exp(-((z-a)/1.7)**2)*sm(449,456,y)*sm(128,136,x)
    return d+g
SHO=(82.,338.,-8.)
def body(x,y,z):
    X=np.abs(x); d=torso(x,y,z); m=y<400
    if m.any(): st=smax(cone(X[m],y[m],z[m]/ZK,list(_AC),list(_AR))*1.08+.45,(X[m]-SHO[0])*.45+(y[m]-SHO[1])*.89-6.,6.); d=np.array(d); d[m]=smin(d[m],st,13.)
    m=y>424
    if m.any(): e=d[m]; e=smin(e,leg(x[m],y[m],z[m]),13.); d=np.array(d); d[m]=e
    return d
def tail(x,y,z): return ell(x,y,z,(0,450.6,-89.),(24.4,24.,23.4))
# ── 목도리: 두 겹으로 말린 띠, 앞에 늘어진 두 자락 ──
RX,RZ=97.,81.; _ph=np.array([0,30,54,75,90,100,122,150,180.]); _t=[296,292.5,288,284,281.5,280.4,278,277,281]; _b=[344,338,329.5,320.5,315.6,314.4,319.6,325.4,328.6]
_wr=lambda v:prof({**{a:q for a,q in zip(_ph,v)},**{-a:q for a,q in zip(_ph,v)}},3.); YT,YB=_wr(_t),_wr(_b)
def ringc(x,y,z): p=np.degrees(np.arctan2(x/RX,(z+1)/RZ)); q=np.sqrt((x/RX)**2+((z+1)/RZ)**2); r=np.hypot(RX*np.sin(np.radians(p)),RZ*np.cos(np.radians(p))); a=np.abs(p); t,b=YT(a),YB(a); return p,(q-1)*r,(y-(t+b)/2)/((b-t)/2),(b-t)/2
def scarf(x,y,z):
    p,w,v,h=ringc(x,y,z); wv=1.1*np.sin(np.radians(p)*7+v*2)+.8*np.sin(np.radians(p)*11+1); el=lambda c,o,rh,rw:(lambda u,q:(lambda k:(k-1)*k/np.sqrt((u/rh)**2+(q/rw)**2+1e-9))(np.sqrt(u*u+q*q)+1e-6))((v*h-c*h)/(rh),(w-o-wv)/rw); return smin(smin(el(-.44,-14.4,h*.58,12.6),el(.44,-12.4,h*.58,13.4),7.),el(0.,-14.6,h*.80,11.),3.)*.9
def slabf(X0,Zc,W0,y0,y1,T,c=5.,rr=7.,lean=.17,th=24.):      # 늘어진 자락: 가운데 X0(y), 앞뒤 자리 Zc(y). th 만큼 바깥쪽이 뒤로 돌아감
    cs,sn=math.cos(math.radians(th)),math.sin(math.radians(th))
    def f(x,y,z):
        dx,dz=x-X0(y),z-Zc(y); u=dx*cs-dz*sn; w=dx*sn+dz*cs; Y=y+lean*dx; hw=W0(y); a,b=hw-np.abs(u),np.minimum(Y-y0,y1-Y); d2=np.where((a<rr)&(b<rr),rr-np.hypot(rr-np.minimum(a,rr),rr-np.minimum(b,rr)),np.minimum(a,b)); p,q=c-d2,np.abs(w)-T/2+c; return (np.hypot(np.maximum(p,0),np.maximum(q,0))+np.minimum(np.maximum(p,q),0)-c)*.95
    return f
T1X=P_({280:36,291:36.6,300:38,320:42.4,345:46.6,375:50.6,396:53.4},2); T1Z=P_({280:46,288:54,300:61,320:65.6,345:68.6,372:74.4,396:78},2); T1W=P_({280:21.6,300:22.2,345:22.8,396:23.4},2); tail1=slabf(T1X,T1Z,T1W,289.5,395.6,12.)
T2X=P_({320:22,345:20.6,365:19.8,388:19.8},2); T2Z=P_({320:71,345:78.6,365:83,388:86.4},2); T2W=P_({320:13,388:14.4},2); tail2=slabf(T2X,T2Z,T2W,326.,387.4,10.,4.,6.,.05,8.)
def knot(x,y,z): return smin(smin(ell(x,y,z,(27.,300.,69.),(11.5,13.5,10.5),R(0,20,0)),ell(x,y,z,(46.,298.,61.),(12.5,13.5,11.),R(0,30,0)),3.4),ell(x,y,z,(37.,309.,66.),(13.,12.,11.),R(0,24,0)),5.)      # 자락이 띠를 감싸 넘어오는 두 주름
def tube(C,A,B,sec):
    n,m=len(C),len(sec); sec=np.array(sec,float); P=(C[:,None]+A[:,None]*sec[None,:,:1]+B[:,None]*sec[None,:,1:]); t=np.roll(sec,-1,0)-np.roll(sec,1,0); nn=nrm(np.stack([t[:,1],-t[:,0]],1)); N=nrm(A[:,None]*nn[None,:,:1]+B[:,None]*nn[None,:,1:]); T=np.array([q for i in range(n) for k in range(m) for q in ((i*m+k,((i+1)%n)*m+k,((i+1)%n)*m+(k+1)%m),(i*m+k,((i+1)%n)*m+(k+1)%m,i*m+(k+1)%m))]); P,N=P.reshape(-1,3),N.reshape(-1,3); return P,N,T if (fnorm(P,T)*N[T].mean(1)).sum()>0 else T[:,::-1]
def put_on(x,y,f,z0=150.):
    p=np.array([x,y,z0],float)
    for _ in range(90): p[2]-=float(f(*[np.array([v]) for v in p])[0])*.8
    return p,nrm(grad(f,p[None],.8)[0])
# ── 눈알과 눈꺼풀(반지름 1 인 공) ──
def sph(be,th,r=1.): return r*np.stack([np.sin(be),np.cos(be)*np.sin(th),np.cos(be)*np.cos(th)],-1)
def cap(c,a,r,nr,na,st=1.):
    c=nrm(np.array(c,float)); X=nrm(np.cross([0,1,0],c)); Y=np.cross(c,X); P=np.array([c*r]+[r*(c*np.cos(q)+(X*np.cos(t)+Y*np.sin(t)*st)*np.sin(q)) for q in np.linspace(0,a,nr)[1:] for t in np.linspace(0,2*np.pi,na,endpoint=False)]); T=np.array([(0,1+i,1+(i+1)%na) for i in range(na)]+[q for k in range(nr-2) for i in range(na) for q in ((1+k*na+i,1+(k+1)*na+i,1+(k+1)*na+(i+1)%na),(1+k*na+i,1+(k+1)*na+(i+1)%na,1+k*na+(i+1)%na))]); N=nrm(P); T=T if (fnorm(P,T)*N[T].mean(1)).sum()>0 else T[:,::-1]; return P,N,T
up_=lambda x,y:(x,y,math.sqrt(max(1e-3,1-x*x-y*y)))
def eyeball(s):      # 까만 눈, 아래쪽에 옅은 갈색 비침, 왼쪽 위의 빛
    w=cap((0,0,1),1.60,1.,15,40); k=np.clip(sm(.05,.95,-w[0][:,1])*.62*sm(1.02,.55,np.hypot(w[0][:,0],w[0][:,1]+.15)),0,1)[:,None]; c=lin('#1a1211')*(1-k)+lin('#4a2f22')*k; h=cap(up_(-.16,.42),.262,1.014,6,24); h2=cap(up_(.30,-.40),.095,1.012,3,14); F_=lambda col,m:np.broadcast_to(lin(col),(len(m[0]),3)); return merge([(*w,c),(*h,F_('#ffffff',h))])
def smile(r=1.09,w=.125,nb=36): be=np.linspace(-.90,.90,nb); u=be/.90; th=.22-.62*u*u; k=w*np.sqrt(np.clip(1-u**4,0,1))+.012; P=np.array([sph(be,th+q*k,r+.03*(1-q*q)) for q in (-1,-.5,0,.5,1)]).reshape(-1,3); T=np.array([q for i in range(4) for j in range(nb-1) for q in ((i*nb+j,(i+1)*nb+j,(i+1)*nb+j+1),(i*nb+j,(i+1)*nb+j+1,i*nb+j+1))]); N=nrm(P); T=T if (fnorm(P,T)*N[T].mean(1)).sum()>0 else T[:,::-1]; return P,N,T,np.broadcast_to(lin('#2c1610'),(len(P),3))
def lid(up,base,r=1.06,span=2.15,nb=22,nt=11):
    sg=1 if up else -1; be=np.linspace(-1.5,1.5,nb); th=np.r_[0,.045,.10,np.linspace(.17,span,nt)]; P=np.array([sph(be,sg*t,r) for t in th]).reshape(-1,3); N=nrm(P); ix=lambda i,j:i*nb+j; T=np.array([q for i in range(len(th)-1) for j in range(nb-1) for q in ((ix(i,j),ix(i+1,j),ix(i+1,j+1)),(ix(i,j),ix(i+1,j+1),ix(i,j+1)))]); col=base*(.95 if up else .99); ln=LINE; C=np.array([ln if t<.06 else (ln*.35+col*.65 if t<.12 else col) for t in th]).repeat(nb,0); T=T if (fnorm(P,T)*N[T].mean(1)).sum()>0 else T[:,::-1]
    A=sph(be,0*be,r); I=sph(be,0*be+sg*.02,.97); n=np.broadcast_to([0,-sg,0.],A.shape); Gg=np.array([q for j in range(nb-1) for q in ((j,nb+j,nb+j+1),(j,nb+j+1,j+1))]); B_=np.r_[A,I]; M=np.r_[n,n]; Gg=Gg if (fnorm(B_,Gg)*M[Gg].mean(1)).sum()>0 else Gg[:,::-1]; return merge([(P,N,T,C),(B_,M,Gg,np.broadcast_to(ln,(2*nb,3)))])
def ew(P,s,vec=False): c,X,Y,n=SOCK[0 if s>0 else 1]; q=X*(P[:,:1]*BALL[0])-Y*(P[:,1:2]*BALL[1])+n*(P[:,2:]*BALL[2]); return nrm(X*(P[:,:1]/BALL[0])-Y*(P[:,1:2]/BALL[1])+n*(P[:,2:]/BALL[2])) if vec else c-n*(DIP+BALL[2])+q
# ── 무늬 자리 ──
MUZ=trace([(0,206.6),(15,208.8),(26.5,215.4),(36.2,225),(42.4,235),(44.6,246.4),(43.2,256),(38.2,264),(30,271.2),(18.6,277.6),(0,280.6),(-18.6,277.6),(-30,271.2),(-38.2,264),(-43.2,256),(-44.6,246.4),(-42.4,235),(-36.2,225),(-26.5,215.4),(-15,208.8)],(-60,60,190,298),.3)
BEL=trace([(-32,322),(-51,340),(-62,352),(-69.6,370),(-73.4,390),(-74.2,410),(-72.2,430),(-65,448),(-55,460),(-40,471),(-22,477.6),(0,479.4),(22,477.6),(40,471),(55,460),(65,448),(72.2,430),(74.2,410),(73.4,390),(69.6,370),(62,352),(51,340),(32,322)],(-90,90,300,495),.4)
MO=[[(0,236),(0,249.6)],[(0,249.6),(-3.6,252.6),(-8.4,254.8),(-13,255.2),(-18.2,253.2),(-22,250),(-24.4,246.8)],[(0,249.6),(3.6,252.6),(8.4,254.8),(13,255.2),(18.2,253.2),(22,250),(24.4,246.8)]]
def mouth2(x,y):      # 코 밑 줄과 웃는 입(앞에서 본 자리), 안쪽 +
    d=np.full(np.shape(x),-9.)
    for L in MO:
        C=spline(L,6,False)
        for a,b in zip(C[:-1],C[1:]): d=np.maximum(d,cap2(x,y,a,b,1.75,1.75))
    return d
PAD=[((118.6,437.6),(9.2,12.2),22),((136.2,452.6),(3.7,4.7),30),((129.2,460.0),(3.9,4.5),46),((119.4,456.4),(3.5,5.0),36)]
padf=lambda P0:np.where((P0[:,2]>8)&(P0[:,1]>420),np.max([oval2(P0[:,0],P0[:,1],c,rx,ry,a) for c,(rx,ry),a in PAD],0),-9.)
SA=[-180,-168,-145,-122,-106,-80,-55.6,-33,-10.7,34,52,74,103,131,160,180]; SC=['c','r','t','c','r','t','c','r','t','t','c','r','t','r','c']      # 띠의 줄무늬(앞 0°, +x 쪽이 +)
COLS=dict(t=TEAL,r=RED,c=SCRM)
def bands(q,vals,cuts,per=False):      # 겉면을 경계마다 잘라 띠로 나눔 → 점마다 어느 띠인지. per = 한 바퀴 도는 각(도)
    dv=(lambda P0,c:57.3*np.sin(np.radians(vals(P0)-c))) if per else (lambda P0,c:vals(P0)-c)
    for c in cuts:
        q,_,_=split(q,dv(q[0],c),None,lambda P0,c=c:dv(P0,c))
    P,N,T=q; M=P[T].mean(1); t=np.digitize(vals(M),cuts); lab=np.zeros(len(P),int); lab[T.ravel()]=np.repeat(t,3); return q,lab
def weights(P):      # 뼈: 0 몸, 1 다리 +x, 2 다리 -x, 3 팔 +x, 4 팔 -x. 다리(어깨) 모양에 든 만큼 다리(팔)를 따라감
    x,y,z=P.T; w=sm(-6.,7.,torso(x,y,z)-leg(x,y,z))*sm(430,452,y); w=np.where(y>504,1.,w); X=np.abs(x); st=cone(X,y,z/ZK,list(_AC),list(_AR))*1.08; a=sm(-2.,7.,torso(x,y,z)-st)*(1-sm(376,392,y))*sm(80,90,X); w=w*(1-a); return np.stack([np.zeros(len(P)),np.where(x>0,1,2),np.where(x>0,3,4),0*x],1).astype('u1'),np.stack([1-w-a,w,a,0*w],1)
def main():
    q=1. if 'fast' not in sys.argv else .55; k=lambda n:int(n*q); mix=lambda c,d,w:c*(1-w[:,None])+d*w[:,None]
    Hd=surf(head,(-110,112,-100),(110,310,116),1.2,k(6400),'머리',3); Er=surf(ear,(36,102,-46),(116,184,18),.8,k(1500),'귀',2); Bd=surf(body,(-112,290,-96),(112,560,96),1.6,k(7000),'몸',3); Ar=surf(arm,(48,304,-50),(166,474,52),1.1,k(1900),'팔',3); Tl=surf(tail,(-28,422,-116),(28,478,-62),1.,k(600),'꼬리',1)
    Sc=surf(scarf,(-106,268,-90),(106,352,88),1.2,k(3400),'목도리',2); T1=surf(lambda x,y,z:smin(tail1(x,y,z),knot(x,y,z),5.),(2,278,32),(92,404,104),.9,k(1900),'긴 자락',2); T2=surf(tail2,(-2,320,58),(44,394,100),.8,k(600),'짧은 자락',2); Ns=surf(nose,(-22,210,86),(22,242,120),.6,k(900),'코',1)
    eb=[eyeball(s) for s in (1,-1)]; bal=[oc((ew(e[0],s),e[1],e[2])) for e,s in zip(eb,(1,-1))]; both=lambda v:[oc(v),mir(v)]; OUT.clear()
    # 머리: 주둥이(크림색), 입
    Hd=dense(Hd,lambda P0:(np.abs(P0[:,0])<28)&(P0[:,1]>234)&(P0[:,1]<259)&(P0[:,2]>70),face0,2); fm=lambda P0:np.where(P0[:,2]>40,MUZ(P0[:,0],P0[:,1])-.5*sm(232,252,P0[:,1]),-9.); Hq,s1,_=crisp(Hd,fm,1.8); 
    fl=lambda P0:np.where(P0[:,2]>70,mouth2(P0[:,0],P0[:,1]),-9.); 
    for c in (-1.6,-.6): Hq,_,s1=split(Hq,fl(Hq[0])-c,s1)
    Hq,s2,s1=split(Hq,fl(Hq[0]),s1); P=Hq[0]; col=np.where(s1[:,None]>0,CREAM,BROWN); col=np.where(s2[:,None]>0,LINE,col); H0=oc(Hq); put('Head',paint(*Hq,col,1.,22,[*both(Er),oc(Ns),oc(Sc),*bal]))
    # 귀: 안쪽 접시
    fe=lambda P0:(lambda a,b,h:np.where((h>-6)&(h<9),16.6-np.hypot(a,b),-9.))(*earq(*P0.T)); Eq,s,_=crisp(Er,fe,1.2); put('Ear',paint(*Eq,np.where(s[:,None]>0,EARC,BROWN),.5,16,[H0])); put('Nose',paint(*Ns,NOSE_,.7,7,[H0]))
    # 몸: 배의 크림색
    fb=lambda P0:np.where(P0[:,2]>4,BEL(P0[:,0],P0[:,1]),-9.); Bq,s,_=crisp(Bd,fb); toe=lambda P0:np.where((P0[:,1]>537)&(P0[:,1]<553.5)&(P0[:,2]>26),1.15*np.minimum(1,np.minimum((P0[:,1]-537)/6,(553.5-P0[:,1])/3))-np.min([np.abs(np.abs(P0[:,0])-a) for a in (41.5,63.)],0),-9.); Bq,_,s=split(Bq,toe(Bq[0])+1.2,s); Bq,tl,s=split(Bq,toe(Bq[0]),s); B0=oc(Bq); bsoft=1-.95*sm(80,92,np.abs(Bq[0][:,0]))*sm(384,362,Bq[0][:,1]); A0=both(Ar); scs=[oc(Sc),oc(T1),oc(T2)]; put('Body',paint(*Bq,np.where(tl[:,None]>0,lin('#87502f'),np.where(s[:,None]>0,CREAM,BROWN)),1.,26,[*A0,*scs,oc(Tl)],soft=bsoft)); I,W=weights(Bq[0]); OUT['Body'].update(ji=b64(I,'u1'),jw=b64(np.round(W*255),'u1'))
    Ar=dense(Ar,lambda P0:(P0[:,2]>12)&(P0[:,1]>447)&(P0[:,1]<465)&(P0[:,0]>114)&(P0[:,0]<141),arm,1); Aq,s,_=crisp(Ar,padf,1.); nail=lambda P0:np.where((P0[:,1]>453)&(P0[:,1]<466)&(P0[:,0]>132),1.1*np.minimum(1,(P0[:,1]-453)/5)-np.min([np.abs(P0[:,2]-a) for a in (20.,2.)],0),-9.); Aq,_,s=split(Aq,nail(Aq[0])+1.1,s); Aq,tl,s=split(Aq,nail(Aq[0]),s); near=1-sm(394,356,Aq[0][:,1])*.95*sm(84,96,Aq[0][:,0]); put('Arm',paint(*Aq,np.where(tl[:,None]>0,lin('#8f5836'),np.where(s[:,None]>0,lin('#f3c795'),BROWN)),1.,24,[B0],soft=near)); put('Tail',paint(*Tl,BROWN,1.,16,[B0]))
    # 목도리: 줄무늬
    ph=lambda P0:(lambda p,w,v,h:p+1.3*np.sin(v*2.6))(*ringc(*P0.T)); Sq,lab=bands(Sc,ph,SA[1:-1],True); C_=np.array([COLS[c] for c in SC])[lab]; put('Scarf',paint(*Sq,C_,1.,13,[H0,B0,oc(T1)]))
    yl=lambda P0:P0[:,1]+.17*(P0[:,0]-T1X(P0[:,1])); q1,l1=bands(T1,yl,[317.4,343.6,371.4]); put('Tail1',paint(*q1,np.array([SCRM,RED,SCRM,TEAL])[l1],1.,12,[H0,B0,oc(Sc),oc(T2)])); q2,l2=bands(T2,lambda P0:P0[:,1],[359.4]); put('Tail2',paint(*q2,np.array([TEAL,RED])[l2],1.,12,[B0,oc(Sc),oc(T1)]))
    # 늘어난 목(목이 길어질 때만 보임): 높이 1 인 기둥
    a=np.linspace(0,2*np.pi,36,endpoint=False); Pn=np.array([[66*math.sin(t),FT-y/CFG['S'],-4+58*math.cos(t)] for y in np.linspace(0,1,7) for t in a]); Nn=np.array([[math.sin(t)/66,0,math.cos(t)/58] for _ in range(7) for t in a]); Tn=np.array([q for i in range(6) for k_ in range(36) for q in ((i*36+k_,(i+1)*36+k_,(i+1)*36+(k_+1)%36),(i*36+k_,(i+1)*36+(k_+1)%36,i*36+(k_+1)%36))]); Tn=Tn if (fnorm(Pn*[1,1e-3,1],Tn)*nrm(Nn)[Tn].mean(1)).sum()>0 else Tn[:,::-1]; put('Neck',paint(Pn,nrm(Nn),Tn,BROWN*.94,0))
    unit=lambda n,e,c=None:OUT.__setitem__(n,enc(e[0],e[1],np.c_[np.clip(e[3] if c is None else c,0,1),np.ones(len(e[0]))],np.asarray(e[2]).ravel()))
    for e,s,n in zip(eb,(1,-1),('EyeL','EyeR')): unit(n,e,paint(ew(e[0],s),ew(e[1],s,True),e[2],e[3],.35,7,[H0],own=False,shade=(.6,.6,.6))[3])
    unit('LidUp',lid(True,BROWN)); unit('LidLow',lid(False,BROWN)); unit('Smile',smile())
    # 벌린 입: 웃는 줄 아래로 열리는 자리(세로 줄마다 겉면의 점)
    nx,nt=15,9; xs=np.linspace(-1,1,nx)*13.6; top=lambda x:np.interp(abs(x),[0,3.6,8.4,13.6],[249.8,252.6,254.8,255.0]); GA=[]
    for x in xs: y0=float(top(x)); L=max(.3,268.5-13.4*(x/13.9)**2-y0); GA.append([(lambda p,n:p+n*.55)(*put_on(x,y0+L*t,face0)) for t in np.linspace(0,1,nt)])
    GA=M3(np.array(GA)); g=lambda v_:[float(v_[0]),-float(v_[1]),float(v_[2])]; r5=lambda v_:[round(float(q_),5) for q_ in v_]; m3=lambda *v_:r5(M3(np.array(v_,float))); c,X,Y,n=SOCK[0]
    fit=dict(eye=dict(c=r5(M3(c-n*(DIP+BALL[2]))),X=r5(g(X)),Y=r5(g(-Y)),n=r5(g(n)),R=r5(np.array(BALL)*CFG['S'])),head=m3(0,300,-4),neck=m3(0,300,-1),arm=m3(*SHO),leg=m3(52,470,-4),tail=m3(0,451,-70),tail1=m3(38,298,70),tail2=m3(20,330,74),ear=m3(74,166,-12),gape=[[r5(p) for p in row] for row in GA],H=.92)
    f='/home/claude/ch1/co/data/fine_bear.json'; json.dump(dict(S=CFG['S'],geo=OUT,fit=fit),open(f,'w'),separators=(',',':')); print('곰',os.path.getsize(f)//1024,'KB',sum(len(v['i']) for v in OUT.values())*3//4//2//3,'면',round(time.time()-T0,1),'초')
if __name__=='__main__': main()
