# 꼬마 갈매기 끼룩이 (맨 처음 받은 그림 a_gull). 단위 = 그림의 점. x 는 앞 그림의 가운데(180)에서, z 는 옆 그림에서 455-x. 머리끝까지의 키를 1 로 둠. python3 chick.py [fast] → co/data/fine_chick.json
from sculpt import *; import sculpt as K, json, os
from dog import sph, cap, lid, smile, up_      # 눈꺼풀과 눈의 공
FT=546.; setup(1/337.,FT)
GRAY,WHITE,DARK=lin('#c4bbb1'),lin('#f3f0ea'),lin('#6d7384'); COVER=lin('#b9b5b2'); BEAK,LEG=lin('#f2a238'),lin('#ee9130')
# ── 머리 ──
HA=prof({209:0,209.5:11,211:21,214:33,220:46,230:60,240:69,250:75.5,260:79.5,270:82.5,280:84.6,290:86.6,300:89,310:90.7,320:91.4,330:90,340:86.5,350:80,358:72.5,364:65,369:56,373:44,377:26,379:0},1.4)
HF=prof({209:14,209.5:24,211:34,214:45,220:59,230:72,240:81,250:86,260:89,270:91.5,280:93,290:93.6,300:94,310:94,320:93.5,330:92,340:89,350:84,358:77.5,364:71,369:63,373:52,377:36,379:12},1.4)
HB=prof({209:4,209.5:-6,211:-14,214:-23,220:-35,230:-49,240:-58,250:-65,260:-70,270:-73.5,280:-75.5,290:-76.5,300:-76,310:-74.5,320:-72,330:-68,340:-62.5,350:-55,358:-50,364:-45,369:-38,373:-28,377:-14,379:8},1.4)
BA=prof({354:0,356:26,360:44,366:57,372:62,385:65,400:70.5,420:76,440:79,455:78.6,465:76,475:70,484:60,491:46,496:28,498.5:10,499:0},1.4)
BF=prof({354:18,356:44,360:58,366:67,374:72.5,380:75.5,390:80.8,400:83.4,410:84,420:82.5,430:81,440:78.7,450:75.5,460:71,470:64,480:53.5,487:42,492:31,496:18,498.5:3,499:-6},1.4)
BB=prof({354:-14,356:-36,360:-47,366:-52,374:-58,380:-64,390:-72,400:-78,410:-82,420:-84,430:-84,440:-83,450:-80,460:-75,470:-68,480:-57,487:-46,492:-36,496:-24,498.5:-12,499:-6},1.4)
def row(x,y,z,A,F,B,c,y0,y1): a=np.maximum(A(y),.6); f=np.maximum(F(y)-c,.6); b=np.maximum(c-B(y),.6); d=np.where(z>c,f,b); u,v=x/a,(z-c)/d; q=np.sqrt(u*u+v*v)+1e-6; e=(q-1)*q/np.sqrt((u/a)**2+(v/d)**2+1e-12); return np.maximum(e*.92,np.maximum(y0-y,y-y1))
skull=lambda x,y,z:row(x,y,z,HA,HF,HB,9.,208.8,379.2)
CURL=spline([(-5,214,27),(-10,203,33),(-11.5,192,34.5),(-8,181.5,31),(-.5,174.5,22),(8,173.2,12.5),(14.5,176.5,6)],7,False); CURLR=PchipInterpolator(range(7),[12,11,10,9,7.2,5,2.4])(np.linspace(0,6,len(CURL))); TUFT=spline([(11,212,13),(13.5,204,9.5),(17,198.5,5.5),(21,195.6,2)],6,False); TUFTR=PchipInterpolator(range(4),[8,6.6,4.6,2])(np.linspace(0,3,len(TUFT)))
def face0(x,y,z):
    d=skull(x,y,z)
    if float(np.min(y))<222: d=smin(d,np.minimum(cone(x,y,z,list(CURL),list(CURLR)),cone(x,y,z,list(TUFT),list(TUFTR))),3.)
    return d
EYEC=(46.,297.5); ERX,ERY=22.6,20.3
def eye_frame(s):
    g=lambda q:skull(q[:,0],q[:,1],q[:,2]); p=np.array([s*EYEC[0],EYEC[1],120.])
    for _ in range(80): p[2]-=float(g(p[None])[0])*.8
    n=nrm(grad(skull,p[None],1.)[0]); n=nrm(np.array([n[0],n[1]*.7,n[2]])); X=nrm(np.cross([0,-1,0],n)); X=X if X[0]>0 else -X; Y=np.cross(n,X); Y=Y if Y[1]>0 else -Y; a=np.linspace(0,2*np.pi,48,endpoint=False); Q=p+X*(ERX*np.cos(a))[:,None]+Y*(ERY*np.sin(a))[:,None]+n*14
    for _ in range(60): Q=Q-n*(g(Q)*.8)[:,None]
    return p,X,Y,n,(Q-p)@n
_f=[eye_frame(s) for s in (1,-1)]; SOCK=[q[:4] for q in _f]; FILL,RN,SINK=.88,8.5,.7; BALL=(ERX/FILL,ERY/FILL,RN); DIP=-(float(_f[0][4].mean())-SINK+RN*(1-math.sqrt(1-FILL**2)))
def head(x,y,z):
    d=face0(x,y,z)
    if float(np.min(y))<330 and float(np.max(y))>262:
        for c,X,Y,n in SOCK:
            q=np.stack([x-c[0],y-c[1],z-c[2]],-1).astype('f4'); a,b,h=q@X.astype('f4'),q@Y.astype('f4'),q@n.astype('f4'); m=(np.abs(h)<30)&(np.abs(a)<38)&(np.abs(b)<34)
            if m.any(): d=np.array(d); d[m]=smax(d[m],-np.maximum(-oval2(a[m],b[m],(0,0),ERX,ERY),-13.-h[m]),1.9)
    return d
# ── 몸: 뒤로 갈수록 가늘어져 꼬리로 이어짐. 가슴의 깃 셋, 솜털 허벅지 ──
_t=np.array([[-124,427,5,20],[-116,427,9,29],[-108,427.5,12.5,33],[-100,431,18,39],[-92,433,26,46],[-84,433.5,34.5,53],[-76,433,42,60],[-64,431,50,66],[-50,430,55,70],[-20,430,56,68]]); TY,TH,TW=[prof({z:v for z,v in zip(_t[:,0],_t[:,i])},2.2) for i in (1,2,3)]
def rump(x,y,z): h,w=np.maximum(TH(z),2.5),np.maximum(TW(z),6); yy=(y-TY(z))/h; u=x/w; q=np.sqrt(u*u+yy*yy)+1e-6; return np.maximum(np.maximum((q-1)*q/np.sqrt((u/w)**2+(yy/h)**2+1e-12)*.9,-119.-z),z+26)
def body(x,y,z):
    d=smin(row(x,y,z,BA,BF,BB,2.,353.8,499.3),rump(x,y,z),8.); X=np.abs(x); d=smin(d,ell(X,y,z,(36,486.5,-14),(21.5,16.5,20)),4.)
    if float(np.max(z))>40: g=np.maximum.reduce([cap2(x,y,(0,398),(0,416),15,12.5),cap2(X,y,(16,396),(19.5,408),10,8.5)]); d=d-2.3*sm(-.6,2.6,g)*sm(396,411,y)*sm(48,62,z)
    return d
def tail(x,y,z): X=np.abs(x); a=ell(x,y+.22*(z+124),z,(0,420.5,-121),(17,7.8,21)); b=ell(X-.16*(z+119)*-1,y+.12*(z+119),z,(24.5,433,-118),(14.5,8,20)); return np.minimum(a,b)
# ── 날개 ── 접은 것: 옆 그림의 (x, y)에 그린 깃을 몸 옆에 얹음
def dome(d,w): return np.sqrt(np.clip(1-(1-np.clip(d/w,0,1))**2,0,1))
arcs=lambda L:np.concatenate([spline(q,8,False)[:-1] for q in L]+[[L[-1][-1]]]); FB=(414,560,364,476)
FCOV=[[(518.4,405.5),(518,409),(513.5,411.6),(506.5,412.2),(501.5,410.6)],[(501.5,410.6),(509,415),(512.8,421),(512,427.4),(507,431.6),(500,431.8),(495,428.4)],[(495,428.4),(497.2,433.5),(496,439.6),(491,444),(484,445.7),(476,443.6),(467,437.8)],[(467,437.8),(473,444),(474.8,450),(472.4,454.6),(468,457),(463,457.6)],[(463,457.6),(450,452.4),(440,445.2),(432,435),(426.3,420),(425,406),(428,393),(434,384),(443,378),(455,375),(470,375.4),(485,379.8),(498,387),(509,396),(518.4,405.5)]]
fcov=field(raster(arcs(FCOV),FB),FB[0],FB[2],.25,.5); FFE=[((484,396),(531.5,422.5),14,7.6),((476,404),(537,437),14.5,9.2),((466,414),(531.5,447.8),15,9.4),((458,426),(510,456.2),15,9.6)]; fsm=trace([(516,402),(511,418),(500,433),(486,446),(470,455.6),(452,453),(438,443),(427.6,424),(425.6,406),(429,392),(438,381.6),(455,375.4),(474,376),(494,384.6)],FB,sg=1.2)
xb=lambda z:61.-.0024*np.minimum(z+24,0)**2
def _slab(x,z,d2,T,w,lo=0.): h=x-xb(z)-lo; return smax(smax(-d2*.9,h-T*dome(d2,w),1.6),-h-7.,2.)
def fold_dark(x,y,z):
    u=455-z; d=None
    for i,(p,q,a,b) in enumerate(FFE): e=_slab(x,z,cap2(u,y,p,q,a,b),6.4,11.,10.4-1.5*i); d=e if d is None else np.minimum(d,e)
    return smax(d,fcov(u,y)-9.,2.)
def fold_gray(x,y,z): u=455-z; d2=fcov(u,y); h=x-xb(z); return smax(smax(-d2*.9,h-(35.*dome(fsm(u,y)+7.,34.)-7.*(1-dome(d2,8.))),1.5),-h-7.,2.)
# 편 것: 앞 그림(다섯째)의 (x, y) 평면. 가운데는 1290
OB=(1340,1462,306,426); OCOV=[[(1414,333.4),(1419,335.4),(1421.6,340),(1420,346.4),(1416,352),(1411.4,355)],[(1411.4,355),(1416.4,356),(1419.6,361),(1418,367.4),(1413,371.8),(1406,373.6)],[(1406,373.6),(1409.4,375.4),(1410.2,380.4),(1407.4,385.4),(1402,388.2),(1395,388.6)],[(1395,388.6),(1396.4,392.6),(1394,397.4),(1389,400),(1381.6,400)],[(1381.6,400),(1381,404.4),(1377.6,407.8),(1373,408.6),(1369.6,407.6)],[(1369.6,407.6),(1366,410.4),(1360,408),(1350,400),(1346,386),(1346,372),(1352,366),(1362,363.6),(1372,357),(1384,347),(1396,340),(1408,335),(1414,333.4)]]; ocov=field(raster(arcs(OCOV),OB),OB[0],OB[2],.25,.5)
OFE=[((1404,348),(1443.4,323.6),13,8.4),((1402,362),(1443.,351.6),13,11),((1394,377),(1431.2,376.6),13,10.6),((1384,391),(1413.8,394.6),12,9.6),((1374,402),(1395.4,407),11,8.6),((1364,409),(1377.6,413.6),9.5,8.2)]; OZ=-14.
def open_dark(x,y,z):
    u=x+1290; d=None
    for i,(p,q,a,b) in enumerate(OFE): d2=cap2(u,y,p,q,a,b); e=smax(-d2*.9,np.abs(z-OZ+.9*i-2.)-4.4*dome(d2,8.),1.5); d=e if d is None else np.minimum(d,e)
    return smax(d,ocov(u,y)-7.,2.)
def open_gray(x,y,z): d2=ocov(x+1290,y); return smax(-d2*.9,np.abs(z-OZ)-9.2*dome(d2,16.)-.6,1.6)
# ── 부리 ──
BB_=(56,142,292,352); _up=spline([(93,301),(100,303.8),(110,308.4),(119,312.4),(126,318),(130.6,325.4),(132,332),(131,337),(128.6,339),(126,337.6),(123.4,335)],8,False); _lo=spline([(124.6,336.2),(119,339),(110,341.6),(100,343.6),(92,345),(86,343),(81,337),(76,328)],8,False)
bup=field(raster(np.r_[[(58,298),(80,298)],_up,[(120,346),(58,346)]],BB_),BB_[0],BB_[2],.25,.5); blo=field(raster(np.r_[[(124.6,296),(124.6,336.2)],_lo,[(58,324),(58,296)]],BB_),BB_[0],BB_[2],.25,.5)
YM=prof({58:325.5,74:326,80:328.6,86:330.8,95:332.2,105:332.5,114:333,120:334.4,124:336.4,140:336.4},.8); WB=prof({58:35.5,74:34.6,80:31.4,88:26.6,96:21.6,104:17.2,112:13.4,120:9.8,126:6.6,130:4,133:2},1.2)
_bk=[(0,303),(7,304.6),(13,309),(18,314),(23.5,318.4),(29,321.8),(34,324.6),(35.4,327),(33,331.4),(28,336.4),(21.6,342),(14,346.6),(7,349),(0,349.8)]; bk=trace(_bk[:-1]+[(-a,b) for a,b in _bk[::-1][:-1]],(-44,44,294,358),sg=.5); SU=prof({58:25,76:24,88:22,100:18,110:14,120:9,128:6,132:4},2); SL=prof({58:14,76:15,88:13,100:10,112:7,122:4},2)
def _hull(x,s,S,W): t=np.maximum(1-s/S,0); q=np.sqrt((x/W)**2+t*t); return (q-1)*np.minimum(S,W)*.85
def beak(x,y,z): d=smax(np.maximum(_hull(x,bup(z,y),SU(z),WB(z)),60.-z),-bk(x,y)-.4,2.2); return smax(d,y-YM(z)-2.6*np.maximum(z-123.4,0),.9)
def jaw(x,y,z): d=smax(np.maximum(_hull(x,blo(z,y),SL(z),WB(z)*.98),60.-z),-bk(x,y)-.4,2.2); return smax(d,YM(z)+.5-y,.9)
def mouth(x,y,z): return np.maximum(np.maximum(_hull(x,np.maximum(bup(z,y),blo(z,y)),SU(z),WB(z))+1.4,np.abs(y-YM(z)-.6)-2.6),z-119.)
# ── 다리 ──
fweb=trace([(35,-31),(42,-26),(50,-15),(62,-3),(74,3.5),(78.5,8),(75,13),(66,13.6),(61,19),(57.6,31),(52,36.4),(46,33.6),(41,26.4),(34,25.4),(27,30),(20,33),(14.6,30),(15,23),(21.6,9),(26.6,-8),(28.6,-24),(30.6,-29.6)],(4,90,-42,48))
def leg(x,y,z):
    d=cone(x,y,z,*[list(v) for v in ([(36,494,-17),(35.8,512,-17),(35.4,524,-16.4),(35.2,532,-15.6)],[8.2,7.6,8.,9.6])]); 
    for q,r in (((72,540.6,8),4.6),((51.6,540.6,29.4),5.2),((20,540.6,26.4),4.8),((35.4,539,-26),6.2)): d=smin(d,cone(x,y,z,[(35.4,532,-14),q],[8.6,r]),2.)
    r_=np.hypot(x-35.4,z+15); T=3.2+12*np.exp(-(r_/15.)**1.8); f=rext(fweb(x,z)-1.,(545.6-y)*7./T,7.,2.6)*.8; return smax(smin(d,f,3.),y-545.7,1.2)
# ── 눈 ──
PUP=(.20,-.10)
def eyeball(s):
    px=-s*PUP[0]; w=cap((0,0,1),1.62,1.,15,40); q=np.arccos(np.clip(w[0][:,2],-1,1)); k=sm(1.03,1.12,q)[:,None]; c0=up_(px,PUP[1]); d=cap(c0,.80,1.012,10,36); kd=np.clip(-(d[0][:,1]-PUP[1])/.72,-1,1); r_=np.linalg.norm(d[0][:,:2]-[px,PUP[1]],axis=1); g=(sm(.45,.95,kd)*sm(.30,.46,r_)*(1-sm(.60,.70,r_)))[:,None]; h=cap(up_(px-.17,PUP[1]+.40),.185,1.030,4,14); h2=cap(up_(px+.22,PUP[1]-.30),.07,1.028,3,12); F_=lambda col,m:np.broadcast_to(lin(col),(len(m[0]),3))
    return merge([(*w,lin('#fbfaf7')*(1-k)+lin('#8a8480')*k),(*d,lin('#120d0e')*(1-g)+lin('#6b3a24')*g),(*h,F_('#ffffff',h)),(*h2,F_('#b7aca4',h2))])
def ew(P,s,vec=False): c,X,Y,n=SOCK[0 if s>0 else 1]; q=X*(P[:,:1]*BALL[0])-Y*(P[:,1:2]*BALL[1])+n*(P[:,2:]*BALL[2]); return nrm(X*(P[:,:1]/BALL[0])-Y*(P[:,1:2]/BALL[1])+n*(P[:,2:]/BALL[2])) if vec else c-n*(DIP+BALL[2])+q
def shoot(f,p,ax,sg,far=200.):
    p=np.array(p,float); p[ax]=sg*far
    for _ in range(140): p[ax]-=sg*float(f(*[np.array([v]) for v in p])[0])*.8
    return p
def _mask():      # 얼굴의 흰 자리: (앞에서 옆으로 도는 각, 높이)
    phi=lambda q:math.degrees(math.atan2(q[0],q[2]-9)); L=[(-14,372),(-14,284)]
    for x,y in [(2,284.6),(8,284),(11.4,272),(16,263),(23,255.4),(32,250),(42,247.6)]: q=shoot(skull,(x,y,0),2,1); L.append((phi(q),y))
    for u,y in [(401,248),(411,251.6),(420,259.6),(426.6,271),(430,285),(430.6,297.6),(437,303.4),(446,306.6),(453,314.6),(456.4,325),(455.6,335),(451.4,345),(446.6,353.4),(439,361),(430,367.4)]: q=shoot(skull,(0,y,455-u),0,1); L.append((phi(q),y))
    L+=[(58,373),(58,385),(-14,385)]; return field(raster(np.array(L),(-20,120,236,392),.4),-20,236,.4,.9)
hmask=_mask(); bmask=field(raster(spline([(-10,340),(60,340),(61,371),(60,385),(59,400),(61,415),(66,430),(72,443),(80,453),(90,461),(105,467),(125,470),(145,467),(157,460),(165,451),(172,445),(190,441),(190,525),(-10,525)],8),(-14,196,336,530),.4),-14,336,.4,1.)
def main():
    q=.62 if 'fast' not in sys.argv else .4; k=lambda n:int(n*q); mix=lambda c,d,w:c*(1-w[:,None])+d*w[:,None]
    Hd=surf(head,(-98,164,-84),(98,384,102),1.5,k(6500),'머리',3); Bd=surf(body,(-88,350,-126),(88,506,90),1.5,k(6000),'몸',3); Tl=surf(tail,(-44,408,-146),(44,446,-92),1.,k(1100),'꼬리',2); Fg=surf(fold_gray,(46,368,-72),(104,464,40),1.1,k(1500),'접은 밝은',2); Fd=surf(fold_dark,(40,376,-98),(96,474,20),1.,k(1700),'접은 짙은',2); Og=surf(open_gray,(50,326,-30),(138,416,2),1.,k(1400),'편 밝은',2); Od=surf(open_dark,(68,306,-26),(172,428,-2),1.,k(2000),'편 짙은',2)
    Bk=surf(beak,(-40,296,58),(40,344,138),.9,k(1500),'윗부리',2); Jw=surf(jaw,(-40,322,58),(40,354,130),.9,k(900),'아랫부리',2); Mo=surf(mouth,(-38,316,62),(38,344,126),1.,k(400),'입속',1); Lg=surf(leg,(6,484,-44),(86,550,44),1.,k(1500),'다리',2)
    eb=[eyeball(s) for s in (1,-1)]; EW=[(ew(e[0],s),e[1],e[2]) for e,s in zip(eb,(1,-1))]; both=lambda v:[oc(v),mir(v)]; bal=[oc(e) for e in EW]
    fh=lambda P:np.where(P[:,1]<215,-5.,np.minimum(hmask(np.degrees(np.arctan2(np.abs(P[:,0]),P[:,2]-9)),P[:,1]),9)); Hq,sd,_=crisp(Hd,fh,2.); put('Head',paint(*Hq,np.where(sd[:,None]>0,WHITE,GRAY),1.,24,[oc(Bk),oc(Jw),*bal,oc(Bd)])); H0=oc(Hd)
    fb=lambda P:bmask(np.degrees(np.arctan2(np.abs(P[:,0]),P[:,2]-2)),P[:,1]); Bq,sd,_=crisp(Bd,fb,2.); put('Body',paint(*Bq,np.where(sd[:,None]>0,WHITE,GRAY),1.,26,[H0,*both(Fg),*both(Fd),oc(Tl)]),paint(*Tl,DARK,.9,12,[oc(Bd)])); B0=oc(Bd)
    put('Fold',paint(*Fd,DARK,1.,14,[oc(Fg)]),paint(*Fg,COVER,1.,14,[oc(Fd)])); put('Wing',paint(*Od,DARK,1.,12,[oc(Og)]),paint(*Og,GRAY,1.,12,[oc(Od)])); put('Leg',paint(*Lg,LEG,.9,12,[B0]))
    ns=[surf(lambda x,y,z,s=s:ell(x,y,z,(s*10.2,313.6,102.6),(1.2,1.1,3.2),R(18,0,0)),(s*10.2-6,307,96),(s*10.2+6,320,110),.4,120,'콧구멍',0) for s in (-1,1)]
    put('Beak',paint(*Bk,BEAK,.9,12,[H0,oc(Jw)]),paint(*Mo,lin('#8a3b26'),0),*[paint(*n,lin('#b5611f'),0) for n in ns]); put('Jaw',paint(*Jw,BEAK*.93,.8,10,[H0,oc(Bk)]))
    unit=lambda n,e,c=None:OUT.__setitem__(n,enc(e[0],e[1],np.c_[np.clip(e[3] if c is None else c,0,1),np.ones(len(e[0]))],np.asarray(e[2]).ravel()))
    for e,s,n in zip(eb,(1,-1),('EyeL','EyeR')): unit(n,e,paint(ew(e[0],s),ew(e[1],s,True),e[2],e[3],.40,9,[H0],own=False,shade=(.62,.60,.56))[3])
    unit('LidUp',lid(True,WHITE*.97,nb=20,nt=9)); unit('LidLow',lid(False,WHITE*.98,nb=20,nt=9)); unit('Smile',smile()); g=lambda v:[float(v[0]),-float(v[1]),float(v[2])]; r5=lambda v:[round(float(q_),5) for q_ in v]; m3=lambda *v:r5(M3(np.array(v,float))); c,X,Y,n=SOCK[0]
    fit=dict(eye=dict(c=r5(M3(c-n*(DIP+BALL[2]))),X=r5(g(X)),Y=r5(g(-Y)),n=r5(g(n)),R=r5(np.array(BALL)*CFG['S'])),neck=m3(0,366,8),jaw=m3(0,328,70),fold=m3(60,382,4),wing=m3(58,376,-14),leg=m3(36,496,-16))
    f='/home/claude/ch1/co/data/fine_chick.json'; json.dump(dict(S=CFG['S'],geo=OUT,fit=fit),open(f,'w'),separators=(',',':')); print('끼룩이',os.path.getsize(f)//1024,'KB',sum(len(v['i']) for v in OUT.values())*3//4//2//3,'면',round(time.time()-T0,1),'초')
if __name__=='__main__': main()
