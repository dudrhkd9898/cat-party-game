# 맷돌에서 나오는 먹을 것과 물건(받은 그림 27, 29, 2026-12-30). 이름과 크기는 옛 것과 같아서 코드는 그대로. 앞 = +z, 바닥 y=0. python3 gear13.py [이름,이름] → fine_test
from gear12 import *
from wears import straw as straw_
from nature import lump
def turn(I,ry,y=0): M=T(0,y,0,ry=ry); [p.at(*[M@m for m in p.M]) for p in I.parts]; return I
def scaleI(I,s): M=np.diag([s,s,s,1.]); [p.at(*[M@m for m in p.M]) for p in I.parts]; return I
spk=lambda c,k=.02,f=5,s=0:k*(lambda g:g/max(g.std(),1e-6))(gaussian_filter(N(7+s+c.id).standard_normal(c.a.shape),f,mode='nearest'))      # 옅은 얼룩
top=lambda c,k=.10:k*np.clip(c.N[...,1],-.7,1)
def leafp(pts,t,col,M,vein=1,dome=.010,**k):      # 도톰한 잎(평면 xy, 앞 +z)
    o=poly(pts,30); cen=o[:-1].mean(0); vp=lambda c:.60+.05*c.N[...,2]-(.10*np.exp(-(c.P[...,0]/.0035)**2) if vein else 0)+spk(c,.012); return slab(o,t,(0,0,0),col,'cloth',.8,dome,cen=cen,rings=3,plane='xy',back=True,paint=vp,**k).at(M)
def Pear():
    I=Item('Pear'); pr=[(0,.004),(.030,.0),(.052,.012),(.0665,.040),(.0660,.068),(.052,.100),(.037,.124),(.029,.140),(.020,.150),(.008,.149),(0,.143)]; I.add(lathe(pr,nr=26,col='#c3c257',kind='clay',round_=17,paint=lambda c:.61+top(c,.08)+spk(c,.012,1.0)+spk(c,.018,16,3))); I.add(rod([(0,.138,0),(.003,.160,0),(.013,.186,.002)],[.0052,.0048,.0066],'#8a5d3c','wood',n=7,nr=8,paint=w3)); return I
def Banana():
    I=Item('Banana')
    for k,(z,dy,a0,L) in enumerate(((.016,0,0,1.),(-.017,.016,9,.95))):
        t=np.linspace(0,1,15); ang=np.radians(-8+a0*.6+t*84); R=.135*L; J=np.array([.083,.092+dy*.2,z*.35]); P=np.stack([J[0]-(np.sin(ang)-np.sin(ang[0]))*R*1.02,J[1]-(np.cos(ang[0])-np.cos(ang)) *0+(-(1-np.cos(ang-ang[0]))*0),np.full(15,z)],-1)
        th=np.radians(np.linspace(-100,-196+a0*.4,15)); c0=np.array([.083-.150*math.cos(math.radians(-10)),.0]); q=np.linspace(math.radians(4-a0),math.radians(-86-a0*.5),15); cx,cy=.083-.128,.105+dy*.4; P=np.stack([cx+.128*np.cos(q),cy+.092*np.sin(q)*L,z*.35+(z-z*.35)*np.sin(np.linspace(0,pi/2,15))],-1); r=np.interp(t,[0,.07,.17,.30,.50,.72,.88,.955,1.],[.0085,.0085,.0165,.0225,.0255,.0235,.0160,.0090,.0070]); a=np.linspace(0,2*pi,16); cr=1+.075*np.cos(5*a+.5)
        def pt(c): u=c.a; y=ramp(.62+top(c,.08)-.05*np.cos(c.b*2*pi*5+.5)+spk(c,.014),tone('#f2cb52')); g=sm(.20,.03,u)[...,None]; y=y*(1-g)+hexc('#b9c25a')*g; br=np.clip(sm(.915,.935,u)+sm(.060,.045,u),0,1)[...,None]; return y*(1-br)+hexc('#74583e')*br
        I.add(Part(loft(P,np.stack([np.cos(a)*cr,np.sin(a)*cr],-1)[None]*r[:,None,None],(0,0,1),.5),'#f2cb52','clay',(0,1),paint=pt))
    I.add(box((.082,.106,0),(.021,.016,.019),.004,'#8c6a4a','wood',paint=w3).at(T(0,0,0))); return I
def Grapes():
    I=Item('Grapes'); q=N(3); L=[]; R=.0205
    for y,n,r in ((.148,5,.034),(.122,7,.045),(.094,6,.040),(.067,4,.030),(.041,3,.020),(.020,1,0)):
        for i in range(n): a=i/n*2*pi+y*40; L.append(T(r*math.cos(a)+q.uniform(-.003,.003),y+q.uniform(-.003,.003),r*.90*math.sin(a),s=q.uniform(.95,1.06)))
    I.add(ell((0,0,0),(R,R,R),'#8161ad','clay',8,12,paint=lambda c:.58+top(c,.12)+.22*np.exp(-((c.N@nrm(A3(-.4,.7,.6))-1)/.05)**2)).at(*L)); I.add(rod([(0,.140,0),(.002,.172,0),(-.004,.198,0)],[.0050,.0046,.0062],'#8a5d3c','wood',n=6,nr=7,paint=w3),rod([(.001,.174,0),(.022,.183,.006),(.036,.180,.012)],.0034,'#8a5d3c','wood',n=5,nr=6,paint=w3))
    I.add(leafp([(0,-.034),(.018,-.030),(.026,-.012),(.044,-.004),(.034,.012),(.034,.032),(.014,.028),(0,.046),(-.014,.028),(-.034,.032),(-.034,.012),(-.044,-.004),(-.026,-.012),(-.018,-.030)],.007,'#73a95c',T(.050,.178,.020,rx=-20,ry=14,rz=-28,s=.86))); return I
def calyx(I,n,R,w,y,col,droop=.012,M=np.eye(4),t=.006,up=.004):      # 꼭지 잎: 길쭉한 잎 n 장
    for i in range(n):
        a=i/n*360; q=[(0,-w*.35),(w*.55,R*.22),(w*.42,R*.60),(0,R),(-w*.42,R*.60),(-w*.55,R*.22)]; o=poly(q,18); I.add(slab(o,t,(0,0,0),col,'cloth',.8,.003,cen=(0,R*.4),rings=3,top=lambda x,z:up-(np.maximum(z,0)/R)**2*droop,paint=lambda c:.60+top(c,.08)-.08*np.exp(-(c.P[...,0]/.003)**2),back=True).at(M@T(0,y,0,ry=a)))
    return I
def Tomato():
    I=Item('Tomato'); pr=[(0,.004),(.034,.001),(.058,.016),(.0715,.048),(.0700,.078),(.054,.106),(.032,.118),(.012,.113),(0,.107)]; I.add(lathe(pr,nr=30,col='#e5594c',kind='clay',round_=18,bump=lambda a,t:1+.018*np.cos(a*5)*np.sin(t*pi),paint=lambda c:.60+top(c,.11)+.12*np.exp(-((c.N@nrm(A3(-.45,.75,.5))-1)/.05)**2))); calyx(I,6,.062,.0185,.119,'#4f9a48',.024); I.add(rod([(0,.112,0),(.001,.130,0),(.006,.143,0)],[.0068,.0052,.0062],'#5a9a4c','clay',n=6,nr=8)); return I
def Cucumber():
    I=Item('Cucumber'); n=19; t=np.linspace(0,1,n); x=-.128+t*.246; P=np.stack([x,.0295+.018*(2*t-1)**2,.012*np.sin(t*pi)],-1); r=np.interp(t,[0,.04,.12,.3,.6,.85,.95,1.],[.012,.021,.0275,.0300,.0295,.0255,.0185,.0105]); a=np.linspace(0,2*pi,21)
    def pt(c): u=c.a; s=np.cos(c.b*2*pi*8+.6*np.sin(u*9)); y=ramp(.56+top(c,.10)+.05*s,tone('#3f8a43')); l=(sm(.30,.02,u)*(.45+.55*sm(-.2,.7,s))*.62)[...,None]; y=y*(1-l)+hexc('#a8c877')*l; w=(lambda g:sm(2.5,3.1,g/g.std()))(gaussian_filter(N(4).standard_normal(u.shape),2.2)); return y+w[...,None]*34
    I.add(Part(loft(P,np.stack([np.cos(a),np.sin(a)],-1)[None]*r[:,None,None],(0,1,.001),.55),'#3f8a43','clay',(0,1),paint=pt)); I.add(rod([(.120,.045,0),(.134,.049,0),(.146,.056,0)],[.0062,.0045,.0052],'#7fae5a','clay',n=5,nr=7)); return I
def Tofu(): I=Item('Tofu'); d=lambda c:.70+top(c,.05)+spk(c,.012,3)-.07*(lambda g:sm(2.0,2.8,g/g.std()))(gaussian_filter(N(5+c.id).standard_normal(c.a.shape),4)); I.add(*[p.at(T(0,.045,0,rx=-90)) for p in board(rc(-.076,-.056,.076,.056),.090,.012,0,'#fbf5e8','clay',c=.012,h=.05,paint=d,edge=d,back=True)]); return I
def Milk():
    I=Item('Milk'); pr=[(0,0),(.036,0),(.0445,.006),(.0455,.030),(.0455,.105),(.0410,.128),(.0285,.146),(.0265,.158),(.0325,.163),(.0330,.169),(.0285,.172)]; I.add(lathe([(0,.006),(.037,.006),(.0415,.012),(.0415,.104),(.0365,.124),(.0300,.133),(0,.133)],nr=22,col='#fbf8f0',kind='clay',paint=lambda c:.74+top(c,.03)),lathe(pr,nr=26,col='#bfe3e6',kind='glass',paint=lambda c:.74+0*c.a,ao=0),lathe([(.0470,.040),(.0478,.042),(.0478,.088),(.0470,.090)],nr=26,col='#fbf1dd',kind='cloth',paint=felt(.014)),lathe([(0,.150),(.0235,.150),(.0250,.172),(.0275,.176),(.0275,.194),(.0245,.198),(0,.199)],nr=18,col='#cfa078',kind='wood',paint=lambda c:.62+spk(c,.03,2.2))); return I
def SweetPotato():
    I=Item('SweetPotato')
    for k,M in enumerate((T(-.012,.034,.030,ry=146,rz=-4),T(.004,.040,-.014,ry=46,rz=9))):
        n=13; t=np.linspace(0,1,n); x=t*.092; r=np.interp(t,[0,.18,.42,.68,.86,.95,1.],[.0315,.0345,.0335,.0255,.0150,.0085,.0040]); a=np.linspace(0,2*pi,21); W=1+.045*np.sin(a*3+k)[None]*np.ones((n,1))+.03*np.sin(a*2+t[:,None]*7+k); P=np.stack([x[:,None]*np.ones(21),np.sin(a)[None]*r[:,None]*W*.98,np.cos(a)[None]*r[:,None]*W],-1); I.add(Part(P,'#a24c68','clay',(0,1),out=P-np.array([.03,0,0]),paint=lambda c:.58+top(c,.10)+spk(c,.03,(9,2.0))-.12*(lambda g:sm(2.1,2.9,g/g.std()))(gaussian_filter(N(9+c.id).standard_normal(c.a.shape),(1.2,4)))).at(M))
        e=P[0]; R=[]; 
        for s,dx in ((1.,0),(.955,-.004),(.86,-.0055),(.55,-.0045),(.02,-.0065)): R.append(np.stack([np.full(21,dx)+.0022*np.sin(a*6+s*9)*(s<.95),e[:,1]*s,e[:,2]*s],-1))
        I.add(Part(np.array(R),'#f3c14b','clay',(0,1),out=np.broadcast_to([-1.,0,0],(5,21,3)),paint=lambda c:(lambda r:ramp(.66+.05*np.cos(np.arctan2(c.P[...,1],c.P[...,2])*11)*sm(.004,.022,r)+spk(c,.03,3),tone('#f4c352'))*(1-sm(.0288,.0308,r)[...,None])+hexc('#93405c')*sm(.0288,.0308,r)[...,None])(np.hypot(c.P[...,1],c.P[...,2]))).at(M))
    return I
def Pizza():      # 세모 한 조각: 끝이 앞(+z), 빵 테두리가 뒤
    I=Item('Pizza'); tri=lambda m=0.:sg.Polygon([(0,-.128+m*2.2),(.092-m,.062),(-.092+m,.062)]).buffer(-.006).buffer(.006,quad_segs=3); up=T(0,0,0,rx=-90); I.add(*[p.at(T(0,.010,0)@up) for p in board(tri(),.018,.007,0,'#e6ad62','clay',c=0,h=.03,paint=lambda c:.62+spk(c,.03),back=True)],*[p.at(T(0,.0205,0)@up) for p in board(tri(.007),.006,.003,0,'#d8604a','clay',c=0,h=.03,paint=lambda c:.60+spk(c,.03))])
    ch=[(0,-.106),(.016,-.080),(.022,-.055),(.040,-.036),(.043,-.012),(.062,.008),(.066,.036),(.052,.050),(.030,.044),(0,.052),(-.030,.046),(-.052,.052),(-.066,.034),(-.058,.006),(-.046,-.010),(-.040,-.040),(-.022,-.052),(-.018,-.082)]; o=poly(ch,44); I.add(slab(o,.010,(0,.0262,0),'#f7da80','clay',.9,.0035,cen=(0,-.005),rings=5,top=lambda x,z:.0020*np.sin(x*150+1)*np.sin(z*130),paint=lambda c:.68+top(c,.03)+spk(c,.03,6)-.05*(lambda g:sm(1.7,2.4,g/g.std()))(gaussian_filter(N(2).standard_normal(c.a.shape),7))).at(np.diag([1,1,1,1.])))
    x=np.linspace(-.099,.099,15); I.add(Part(loft(np.stack([x,.021+.004*np.sin(np.linspace(0,pi,15)),-.066-.010*np.cos(x/.099*pi/2)],-1),rrect(.036,.040,.017,3),(0,1,.001),.5),'#e2a457','clay',(0,1),paint=lambda c:.60+top(c,.12)+spk(c,.035,8))); M=T(.012,.030,.0,ry=-34,rx=17); [p.at(*[M@m for m in p.M]) for p in I.parts]; return I
def Radish():
    I=Item('Radish'); pr=[(0,-.004),(.0035,0),(.0055,.012),(.012,.026),(.030,.044),(.046,.072),(.050,.098),(.046,.124),(.034,.140),(.016,.146),(0,.146)]
    def pt(c): y=c.P[...,1]; g=sm(.088,.132,y+.004*np.sin(np.arctan2(c.P[...,0],c.P[...,2])*5))[...,None]; b=ramp(.70+top(c,.06)+spk(c,.012,(1.2,9)),tone('#f5f1e6')); return b*(1-g)+ramp(.64+top(c,.06)+spk(c,.014),tone('#a5cc7a'))*g
    M=T(0,.012,0,rz=-14); I.add(lathe(pr,nr=24,col='#f5f1e6',kind='clay',round_=18,paint=pt).at(M))
    for a,l,s,w in ((-34,.068,1.,1.),(4,.082,1.08,1.05),(38,.062,.95,.95)):
        t=math.radians(a); e=np.array([math.sin(t)*l,.140+math.cos(t)*l*.62,.004]); I.add(rod([(math.sin(t)*.008,.138,0),(e[0]*.55,.140+(e[1]-.140)*.62,.003),tuple(e)],[.0078,.0062,.0045],'#a9cd84','clay',n=6,nr=8).at(M)); I.add(leafp([(0,-.030),(.013,-.026),(.013,-.012),(.026,-.006),(.022,.008),(.032,.020),(.022,.036),(0,.046),(-.022,.036),(-.032,.020),(-.022,.008),(-.026,-.006),(-.013,-.012),(-.013,-.026)],.008,'#7bb35f',M@T(*(e+[math.sin(t)*.018,math.cos(t)*.018,0]),rz=-a,rx=-12,ry=a*.4,s=.92*s)))
    return I
def Gam():
    I=Item('Gam'); pr=[(0,.004),(.045,.0),(.076,.018),(.0945,.062),(.0920,.104),(.070,.142),(.040,.158),(.016,.153),(0,.147)]; I.add(lathe(pr,nr=32,col='#f08b37',kind='clay',round_=18,bump=lambda a,t:1+.022*np.cos(a*4)*np.sin(t*pi),paint=lambda c:.60+top(c,.10)+.12*np.exp(-((c.N@nrm(A3(-.45,.75,.5))-1)/.05)**2))); 
    for i in range(4): o=poly([(0,-.006),(.026,.012),(.030,.034),(.016,.052),(0,.062),(-.016,.052),(-.030,.034),(-.026,.012)],22); I.add(slab(o,.009,(0,0,0),'#86a851','cloth',.8,.004,cen=(0,.028),rings=3,top=lambda x,z:.004-(np.maximum(z,0)/.06)**2*.012+np.abs(x)*.10,paint=lambda c:.60+top(c,.08)-.08*np.exp(-(c.P[...,0]/.004)**2),back=True).at(T(0,.156,0,ry=i*90+20)))
    I.add(lathe([(0,.150),(.016,.152),(.017,.160),(.010,.166),(.007,.176),(.004,.180),(0,.180)],nr=12,col='#8c7446',kind='wood')); return I
def nut(M,s=1.):      # 알밤: 뾰족한 끝이 위, 밑은 옅은 색
    t=np.linspace(0,1,13); pr=[(.0375*s*math.sin(pi*u**.80)**.80*(1-.10*u),.066*s*(u-.04*math.sin(u*pi))) for u in t]; pr[-1]=(0,.071*s)
    def pt(c): y=c.P[...,1]/s; b=ramp(.56+top(c,.12)+.05*np.sin(np.arctan2(c.P[...,0],c.P[...,2])*17)*.5+.20*np.exp(-((c.N@nrm(A3(-.4,.6,.7))-1)/.05)**2),tone('#8a4a2f')); w=sm(.0165,.0145,y+.0016*np.sin(np.arctan2(c.P[...,0],c.P[...,2])*7))[...,None]; return b*(1-w)+ramp(.62+spk(c,.03,3),tone('#c89a68'))*w
    return lathe(pr,nr=18,col='#8a4a2f',kind='clay',paint=pt).at(M)
def Bam():
    I=Item('Bam'); I.add(nut(T(-.064,.030,.012,rz=24,rx=-24,s=.94)@T(0,-.030,0)),nut(T(-.002,.028,.050,rz=-10,rx=-30,s=.94)@T(0,-.030,0))); M=T(.040,.066,-.018,rx=30,rz=-30,ry=-10); R=.052; nu,nw=9,22; a=np.linspace(0,2*pi,nw+1); lip=lambda b:.70+.10*np.sin(b*3+.7)+.05*np.sin(b*7); rows=[]
    for s in np.linspace(0,1,nu): ph=lip(a)*s; rows.append(np.stack([R*np.sin(pi-ph*pi*1.0)*np.sin(a)*1.0,-R*np.cos(ph*pi),R*np.sin(pi-ph*pi)*np.cos(a)],-1))
    e=rows[-1]; rows.append(e*.90+np.array([0,.002,0])); 
    for s in np.linspace(1,0,6)[1:]: ph=lip(a)*s; rows.append(np.stack([R*.84*np.sin(ph*pi)*np.sin(a),-R*.84*np.cos(ph*pi),R*.84*np.sin(ph*pi)*np.cos(a)],-1))
    P=np.array(rows); out=P.copy(); out[nu+1:]*=-1; inn=lambda c:sm(.049,.046,np.linalg.norm(c.P,axis=-1)); I.add(Part(P,'#8f9152','clay',(0,1),out=out,paint=lambda c:cat(.56+top(c,.08)+spk(c,.03),inn(c),tone('#8f9152'),tone('#d9c08c'))).at(M)); q=N(2); K=[]; g=(math.sqrt(5)-1)*pi
    for i in range(46):
        z=1-2*(i+.5)/46; d=np.array([math.sqrt(1-z*z)*math.cos(g*i),z,math.sqrt(1-z*z)*math.sin(g*i)]); b=math.atan2(d[0],d[2]); 
        if math.acos(-d[1])/pi>float(lip(np.array(b)))-.03: continue
        x=nrm(np.cross(d,[.3,.2,.9])); m=np.eye(4); m[:3,:3]=np.stack([x,d,np.cross(x,d)],1); m[:3,3]=d*R*.98; K.append(M@m)
    I.add(lathe([(.0052,0),(.0030,.007),(0,.014)],nr=5,col='#9b9c5c',kind='clay').at(*K)); I.add(nut(M@T(0,-.030,0,s=.86)@T(0,0,0))); return I
# ── 물건 (29) ──
def ringpart(prof,shape,col,kind='cloth',n=48,paint=None,**k):      # 높이마다의 단면(테두리 함수)을 쌓은 겉면. prof=[(y, 배율, 안쪽?)], shape(a,y) → (x,z)
    a=np.linspace(0,2*pi,n+1); return Part(np.array([np.stack([shape(a,y)[0]*s,np.full(n+1,y),shape(a,y)[1]*s],-1) for y,s in prof]),col,kind,(0,1),paint=paint,**k)
def Pants():
    I=Item('Pants'); c='#5f86b4'; den_=lambda c_:.60+felt(.022)(c_)-.64+.03*np.sin(c_.P[...,0]*900)*np.sin(c_.P[...,1]*900); W0,D0=.205,.098; n=40; a=np.linspace(0,2*pi,n+1)
    sq=lambda a,w,d,p=.72:(np.sign(np.cos(a))*np.abs(np.cos(a))**p*w,np.sign(np.sin(a))*np.abs(np.sin(a))**p*d)
    R=[]
    for y,w,d in ((.175,.110,.070),(.190,.150,.090),(.235,.205,.102),(.290,.229,.106),(.360,.216,.102),(.455,.206,.098)): x,z=sq(a,w,d); R.append(np.stack([x,np.full(n+1,y),z],-1))
    I.add(Part(np.array(R),c,'cloth',(0,1),out=np.array(R)-np.array([0,.3,0]),paint=lambda c_:den_(c_)-.22*np.exp(-(c_.P[...,0]/.0035)**2)*(c_.P[...,2]>0)*(c_.P[...,1]<.40)-.16*np.exp(-((np.hypot((np.abs(c_.P[...,0])-.215)/.105,(c_.P[...,1]-.415)/.085)-1)/.035)**2)*(c_.P[...,2]>0)*(c_.P[...,1]<.412)-.12*np.exp(-((np.hypot((c_.P[...,0]-0)/.030,(c_.P[...,1]-.415)/.115)-1)/.05)**2)*(c_.P[...,2]>0)*(c_.P[...,0]>0)))
    for s in (-1,1):
        L=[]
        for y,x0,w,d in ((.060,.128,.112,.100),(.110,.124,.112,.102),(.175,.117,.112,.104),(.230,.112,.114,.105),(.285,.108,.112,.102),(.335,.100,.104,.092)): x,z=sq(a,w,d,.80); L.append(np.stack([s*x0+x,np.full(n+1,y),z],-1))
        I.add(Part(np.array(L),c,'cloth',(0,1),out=np.array(L)-np.array([s*.118,.12,0]),paint=den_)); K=[]
        for y,m in ((.072,.93),(.060,1.06),(.034,1.075),(.030,1.05),(.030,.93),(.050,.90),(.090,.88)): x,z=sq(a,.114*m,.102*m,.80); K.append(np.stack([s*.130+x,np.full(n+1,y),z],-1))
        K=np.array(K); I.add(Part(K,'#86a6cb','cloth',(0,1),out=(K-np.array([s*.130,.05,0]))*np.array([1,.6,1])*np.array([1 if 1 else 1,1,1]),paint=den_))
    B=[]; 
    for y,m in ((.446,.96),(.448,1.025),(.460,1.04),(.492,1.04),(.506,1.02),(.509,.96),(.498,.90),(.450,.88),(.410,.86)): x,z=sq(a,.206*m,.098*m); B.append(np.stack([x,np.full(n+1,y),z],-1))
    B=np.array(B); o=(B-np.array([0,.46,0]))*np.array([1,.8,1]); o[6:]*=-1; I.add(Part(B,'#567daa','cloth',(0,1),out=o,paint=lambda c_:den_(c_)-.12*np.exp(-((np.abs(c_.P[...,1]-.477)-.020)/.003)**2))); return I
def Skirt():
    I=Item('Skirt'); c='#f0a0b4'; n=96; a=np.linspace(0,2*pi,n+1); pl=13; R=[]; w=lambda t:1+(.055*np.cos(a*pl)+.020*np.cos(a*pl*2+1))*sm(0,.5,t)
    for t in np.linspace(0,1,9): y=.440-.407*t; r=.180+.172*t**.95; k=w(t); R.append(np.stack([r*k*np.cos(a),y-.010*np.cos(a*pl)*t,r*.80*k*np.sin(a)*(.62+.0*t)],-1))
    e=R[-1]; R+= [e*np.array([.965,1,.965])+[0,-.006,0],R[-2]*np.array([.93,1,.93]),R[3]*np.array([.92,1,.92])]; P=np.array(R); o=(P-np.array([0,.2,0]))*np.array([1,.2,1]); o[-2:]*=-1; I.add(Part(P,c,'cloth',(0,1),out=o,paint=lambda c_:felt(.020)(c_)+.07*np.cos(np.arctan2(c_.P[...,2]/.5,c_.P[...,0])*pl)*sm(.43,.24,c_.P[...,1])))
    B=[]
    for y,m in ((.428,.98),(.431,1.035),(.444,1.05),(.478,1.045),(.491,1.02),(.494,.96),(.482,.90),(.43,.88),(.38,.86)): B.append(np.stack([.186*m*np.cos(a),np.full(n+1,y),.186*.50*m*np.sin(a)],-1))
    B=np.array(B)[:,::2]; o=(B-np.array([0,.44,0]))*np.array([1,.8,1]); o[6:]*=-1; I.add(Part(B,'#ee96ac','cloth',(0,1),out=o,paint=lambda c_:felt(.022)(c_)-.10*np.exp(-((c_.P[...,1]-.440)/.003)**2))); return I
def Shoes():
    I=Item('Shoes'); br='#a3664a'
    for s,z0,ry in ((-1,-.004,6),(1,.006,-4)):
        M=T(s*.041,0,z0,ry=ry); o=poly([(0,-.076),(.026,-.066),(.033,-.036),(.030,0),(.026,.030),(.026,.058),(.014,.072),(-.014,.072),(-.026,.058),(-.026,.030),(-.030,0),(-.033,-.036),(-.026,-.066)],30)[:,[0,1]]; o=o*np.array([1,-1]); I.add(slab(o,.013,(0,.0065,0),'#cf9a6e','clay',.6,0,cen=(0,0),rings=2,paint=lambda c:.60+spk(c,.02)).at(M@np.diag([1,1,-1,1.])@T(0,0,0)))
        n=26; a=np.linspace(0,2*pi,n+1); base=np.stack([np.interp(a,np.linspace(0,2*pi,31),o[:,0]),np.interp(a,np.linspace(0,2*pi,31),-o[:,1])],-1)*.93; R=[]
        for t,y0 in ((0,.011),(.12,.0165),(.35,.0235),(.6,.030),(.8,.0360),(1.,.0405)):      # 발등은 앞이 낮고 발목 쪽이 높음
            c0=np.array([0,-.026]); q=base+(c0+np.stack([.0205*np.cos(np.arctan2(base[:,1]-c0[1],base[:,0])),.0285*np.sin(np.arctan2(base[:,1]-c0[1],base[:,0]))],-1)-base)*t**1.25; f=np.clip((q[:,1]+.02)/.075,0,1); y=y0+(1-f)*t*.006-f*t*.016+np.sin(t*pi)*f*.010; R.append(np.stack([q[:,0],y,q[:,1]],-1))
        e=R[-1]; R+=[e+[0,.003,0],(e-[0,0,-.026])*[.86,1,.86]+[0,.001,-.026],(e-[0,0,-.026])*[.80,1,.80]+[0,-.022,-.026]]; P=np.array(R); o3=P-np.array([0,.02,0]); o3[-1]*=-1; I.add(Part(P,br,'clay',(0,1),out=o3,paint=lambda c:.60+top(c,.10)+spk(c,.02)-.16*np.exp(-((c.P[...,2]-.030-.4*np.abs(c.P[...,0]))/.0022)**2)*(c.P[...,1]>.016)).at(M))
        for k in range(3): zz=.022-k*.0135; yy=.0375+k*.0036; I.add(rod([(-.0165,yy-.006,zz-.002),(-.006,yy+.0025,zz),(.006,yy+.0025,zz),(.0165,yy-.006,zz-.002)],.0028,'#d3a27c','cloth',n=7,nr=6).at(M))
        I.add(slab(circ(.018,12),.003,(0,.028,-.024),'#5e3a2b','cloth',.4,cen=(0,0),rings=1,back=False).at(M))
    return turn(I,-30)
def wheel(x,y,z,r,w,M=np.eye(4),hub='#a9a8a4',col='#5a5756'): return [lathe([(0,-w/2),(r*.72,-w/2),(r*.96,-w/2+w*.12),(r,-w/2+w*.32),(r,w/2-w*.32),(r*.96,w/2-w*.12),(r*.72,w/2),(0,w/2)],nr=20,col=col,kind='clay').at(M@T(x,y,z,rx=90)),lathe([(0,0),(r*.46,0),(r*.50,w*.10),(r*.40,w*.20),(0,w*.20)],nr=14,col=hub,kind='metal').at(M@T(x,y,z+w/2*(1 if z>0 else -1),rx=90 if z>0 else -90))]
def Bus():      # 앞이 -x
    I=Item('Bus'); c='#f2c44e'; I.add(*[p for p in board(sg.Polygon([(-.152,.026),(-.156,.070),(-.146,.086),(-.130,.150),(-.112,.164),(.130,.166),(.150,.152),(.156,.120),(.156,.026)]),.136,.020,0,c,'clay',c=.012,h=.04,paint=lambda c_:.62+spk(c_,.014),back=True)]); gl='#a8d0e0'
    for s in (-1,1):
        for x0,x1 in ((-.094,-.052),(-.040,.012),(.024,.076),(.088,.134)): I.add(*[p.at(T(0,0,s*.0685,ry=0 if s>0 else 180)) for p in board(sg.Polygon([((x0+.008*(x0<-.09))*s,.098),(x1*s,.098),(x1*s,.146),((x0+.018*(x0<-.09))*s,.146)]).buffer(-.004).buffer(.004,quad_segs=2),.006,.0025,0,gl,'clay',c=0,lo=1,paint=lambda c_:.66+.10*np.sin(c_.P[...,0]*60+c_.P[...,1]*60))])
        I.add(*wheel(-.090,.028,s*.062,.029,.026),*wheel(.092,.028,s*.062,.029,.026)); I.add(ell((-.1555,.056,s*.046),(.006,.0125,.0125),'#fff2c8','clay',6,12))
    I.add(*[p.at(T(-.1405,.118,0,ry=-90)@T(rx=-14)) for p in board(rc(-.052,-.024,.052,.024).buffer(-.006).buffer(.006,quad_segs=2),.007,.0025,0,gl,'clay',c=0,lo=1,paint=lambda c_:.66+.10*np.sin(c_.P[...,0]*50+c_.P[...,1]*60))],box((-.152,.028,0),(.018,.018,.138),.006,'#b9b6b0','metal',ax=2),box((.156,.028,0),(.012,.018,.130),.005,'#8f8c88','metal',ax=2)); return turn(I,34)
def Train():      # 앞이 -x
    I=Item('Train'); r_='#e3625a'; I.add(rod([(-.108,.092,0),(.030,.092,0)],.041,r_,'clay',nr=22,cap=.10),lathe([(.0415,0),(.0440,.003),(.0440,.010),(.0415,.013)],nr=22,col='#c9504a',kind='clay').at(T(-.040,.092,0,rz=90)),lathe([(0,0),(.0165,0),(.0185,.004),(.0165,.010),(0,.012)],nr=16,col='#f6e6c2',kind='clay').at(T(-.113,.092,0,rz=90)),lathe([(0,0),(.0150,0),(.0155,.028),(.0215,.034),(.0220,.046),(.0150,.047),(.0140,.036),(0,.036)],nr=18,col='#5b5755',kind='clay').at(T(-.082,.128,0)),lathe([(0,0),(.013,0),(.013,.012),(.009,.020),(0,.023)],nr=14,col='#ecd9b0',kind='clay').at(T(-.022,.128,0)))
    I.add(box((-.030,.050,0),(.180,.026,.074),.008,r_,'clay'),*board(rc(.026,.040,.112,.168),.094,.010,0,r_,'clay',c=.010,h=.05,paint=plain,back=True)); 
    for s in (-1,1): I.add(*[p.at(T(.069,.132,s*.0475,ry=0 if s>0 else 180)) for p in board(rc(-.023,-.022,.023,.022).buffer(-.004).buffer(.004,quad_segs=2),.006,.0025,0,'#a8d0e0','clay',c=0,lo=1,paint=lambda c_:.66+.10*np.sin(c_.P[...,0]*70+c_.P[...,1]*60))]); I.add(*wheel(-.078,.022,s*.048,.0225,.018),*wheel(-.030,.022,s*.048,.0225,.018),*wheel(.066,.034,s*.054,.0350,.020))
    x=np.linspace(-.062,.062,9); I.add(Part(loft(np.stack([np.linspace(.008,.130,5),np.full(5,.176),0*np.linspace(0,1,5)],-1),np.concatenate([np.stack([x,.016-(x/.062)**2*.014],-1),np.stack([x[::-1],.004-(x[::-1]/.062)**2*.014],-1),[[x[0],.016-.014]]]),(0,1,.001),.12),'#f3e6cb','clay',(0,1)))
    for k in range(5): z=(k-2)*.0155; I.add(rod([(-.118,.044,z*.8),(-.146,.012,z*1.25)],[.0062,.0070],r_,'clay',nr=7)); 
    I.add(rod([(-.148,.010,-.043),(-.148,.010,.043)],.0068,r_,'clay',nr=8),rod([(-.117,.046,-.034),(-.117,.046,.034)],.0068,r_,'clay',nr=8)); return turn(I,34)
def Castle():      # 모래성
    I=Item('Castle'); sd='#e9cf9d'; ps=lambda c:.62+top(c,.07)+spk(c,.030,1.1)+spk(c,.02,7,3)-.10*(lambda g:sm(2.4,3.0,g/g.std()))(gaussian_filter(N(8+c.id).standard_normal(c.a.shape),2.0))
    def tower(x,z,r,h,m,cr=0.022):
        o=[lathe([(0,0),(r*1.14,0),(r*1.10,.012),(r*.96,h-.028),(r*1.06,h-.022),(r*1.08,h),(r*.80,h),(r*.78,h-.012),(0,h-.012)],(x,0,z),18,sd,'clay',paint=ps)]
        if m: o.append(box((0,0,0),(r*.52,cr,r*.36),.004,sd,'clay',paint=ps).at(*[T(x+r*.92*math.sin(a),h+cr*.38,z+r*.92*math.cos(a),ry=math.degrees(a)) for a in np.arange(m)*2*pi/m]))
        return o
    I.add(*tower(-.036,-.040,.046,.205,7),*tower(.062,-.036,.036,.162,6,.018),*tower(-.128,.070,.032,.100,0),*tower(.128,.070,.032,.100,0),*tower(.128,-.088,.032,.105,0),*tower(-.128,-.088,.032,.105,0),*tower(-.012,.096,.034,.092,0))
    for a,b,h in (((-.128,.070),(-.012,.096),.074),((-.012,.096),(.128,.070),.074),((.128,.070),(.128,-.088),.080),((-.128,.070),(-.128,-.088),.080),((-.128,-.088),(.128,-.088),.080)):
        a,b=np.array(a),np.array(b); d=b-a; L=np.linalg.norm(d); ry=-math.degrees(math.atan2(d[1],d[0])); m=(a+b)/2; I.add(box((m[0],h/2,m[1]),(L,h,.026),.004,sd,'clay',paint=ps) if 0 else box((0,h/2,0),(L,h,.026),.004,sd,'clay',paint=ps).at(T(m[0],0,m[1],ry=ry))); k=max(2,int(L/.040)); I.add(box((0,0,0),(.018,.018,.026),.004,sd,'clay',paint=ps).at(*[T(a[0]+d[0]*(i+.5)/k,h+.007,a[1]+d[1]*(i+.5)/k,ry=ry) for i in range(k)]))
    I.add(slab(poly([(-.022,0),(.022,0),(.022,.032),(.014,.046),(0,.050),(-.014,.046),(-.022,.032)],24),.006,(0,0,0),'#8f7550','clay',.5,cen=(0,.024),rings=2,plane='xy',back=False).at(T(-.070,.002,.0985,ry=-12.6)),box((0,.004,0),(.26,.012,.17),.005,sd,'clay',paint=ps)); return I
def bone(M,s,col='#efe6d3'):
    n=11; t=np.linspace(-1,1,n); I=[rod([(x*.062,0,0) for x in t],[.0165,.0135,.0122,.0135,.0165],col,'clay',nr=14,cap=0,paint=lambda c:.66+top(c,.06)+spk(c,.012)).at(M@T(s=s))]; 
    for e in (-1,1):
        for k in (-1,1): I.append(ell((e*.071,0,k*.0155),(.0225,.0190,.0200),col,'clay',9,14,paint=lambda c:.66+top(c,.06)+spk(c,.012)).at(M@T(s=s)))
    return I
def Bone(): return Item('Bone').add(*bone(T(0,.040,0,rz=42,rx=-62),.92))
def StarS():
    I=Item('StarS'); a=np.linspace(0,2*pi,61); R=.070; f=lambda a:R*(.735+.265*np.cos(5*a)+.045*np.cos(10*a)); o=np.stack([f(a)*np.sin(a),f(a)*np.cos(a)],-1); rows=[]; z=lambda s:.0245*(1-s**2.3)**.55*(1+.0*s)
    mo=lambda s:s*((1-s**1.1)*R*.62*np.stack([np.sin(a),np.cos(a)],-1)+s**1.1*o)
    for s in (0.001,.28,.50,.68,.82,.92,.98,1.): rows.append(np.c_[mo(s),np.full(61,z(s))])
    for s in (.97,.88,.70,.45,.001): rows.append(np.c_[mo(s),np.full(61,-z(s))])
    P=np.array(rows); I.add(Part(P,'#f7ce55','clay',(0,1),out=P*np.array([.3,.3,4.]),paint=lambda c:.64+.10*c.N[...,1]+spk(c,.012,8)).at(T(0,.062,0,rx=-6))); return I
def Cotton():
    I=Item('Cotton'); q=N(6); L=[]; g=(math.sqrt(5)-1)*pi; n=34
    for i in range(n): z=1-2*(i+.5)/n; d=np.array([math.sqrt(1-z*z)*math.cos(g*i),z,math.sqrt(1-z*z)*math.sin(g*i)]); r=q.uniform(.030,.040); L.append(T(*(np.array([0,.098,0])+d*(.098-r)*np.array([1.02,.96,1.0])),rx=q.uniform(0,360),ry=q.uniform(0,360),s=r))
    I.add(ell((0,0,0),(1,1,1),'#fbf8f1','cloth',8,12,f=lump(5,.05,7,3.),paint=lambda c:.82+.04*c.N[...,1]+spk(c,.018,3),ao=.45).at(*L),ell((0,.098,0),(.070,.070,.070),'#ebe5d9','cloth',6,10)); return I
def barrel(name,lie=False):
    I=Item(name); H=.360; Rm=.180; R=lambda y:Rm*(.835+.165*(1-((y-H/2)/(H/2))**2)); n=16; ys=np.linspace(0,H,9); A=[]; 
    a=np.linspace(-pi/n+.010,pi/n-.010,5); e=np.array([.965,1.,1.004,1.,.965]); P=np.array([[(R(y)*k*math.sin(b),y,R(y)*k*math.cos(b)) for b,k in zip(a,e)] for y in ys]); C=['#cd9862','#c38c57','#d5a26d']
    for j in range(3): I.add(Part(P,C[j],'wood',(0,0),out=P*np.array([1,0,1]),paint=wood(.75,4)).at(*[T(ry=360/n*i) for i in range(n) if i%3==j]))
    I.add(lathe([(R(y)*.97,y) for y in ys],nr=24,col='#7d5230',kind='wood',paint=lambda c:np.full(c.a.shape,.45),ao=.2)); 
    for y in (.082,H-.082): I.add(lathe([(R(y-.018)*1.004,y-.018),(R(y-.016)*1.040,y-.016),(R(y)*1.046,y),(R(y+.016)*1.040,y+.016),(R(y+.018)*1.004,y+.018)],nr=30,col='#a49c96',kind='metal'))
    for y,s in ((H,1),(0,-1)): I.add(lathe([(R(y)*.99,y-s*.004),(R(y)*.985,y+s*.002),(R(y)*.90,y+s*.002),(R(y)*.875,y-s*.014)][::s],nr=26,col='#b67d4a',kind='wood',paint=w3),*[p.at(T(0,y-s*.018,0,rx=-90*s)) for p in planks(sg.Polygon(circ(R(y)*.90,28)[:-1]),.076,.010,along='y',gap=.003,seed=3+s,col='#cc9964',r=.003,c=0,lo=1,paint=wood(.8,4))],slab(circ(R(y)*.89,20),.004,(0,y-s*.026,0),'#7d5230','wood',.4,cen=(0,0),rings=1,back=True))
    if lie: M=T(0,.180,0)@T(rz=90)@T(0,-H/2,0); [p.at(*[M@m for m in p.M]) for p in I.parts]
    return I
def Pail():
    I=Item('Pail'); r_='#dc6660'; I.add(lathe([(0,.004),(.092,0),(.104,.006),(.112,.030),(.140,.176),(.152,.180),(.158,.188),(.160,.214),(.158,.232),(.148,.238),(.138,.234),(.136,.200),(.110,.05),(0,.05)],nr=34,col=r_,kind='clay',paint=lambda c:.61+top(c,.08)+spk(c,.012)),slab(circ(.1335,30),.006,(0,.206,0),'#86b9da','clay',.4,cen=(0,0),rings=4,back=False,top=lambda x,z:.0018*np.sin(x*50+z*20),paint=lambda c:.62+.08*np.sin(c.P[...,0]*38+3*np.sin(c.P[...,2]*30)))); t=np.linspace(0,1,19); a=pi*t; I.add(rope(np.stack([.166*np.cos(a),.206-.112*np.sin(a),.040+.142*np.sin(a)],-1),.0105,0,'#e8d3ab',nr=8)); 
    for s in (-1,1): I.add(ell((s*.160,.207,.040),(.012,.012,.012),'#e8d3ab','cloth',6,9))
    return I
def Hat():      # 갓
    I=Item('Hat'); k='#4a4848'; mesh_=lambda c:.56+.02*np.sin(np.hypot(c.P[...,0],c.P[...,2])*900)+spk(c,.012); I.add(lathe([(0,.0),(.17,.004),(.262,-.004),(.285,-.010),(.291,-.004),(.285,.006),(.225,.018),(.158,.030),(.137,.040),(.128,.060),(.108,.176),(.100,.190),(.086,.196),(0,.198)],nr=44,col=k,kind='clay',paint=mesh_)); t=np.linspace(0,1,15); I.add(rod(np.stack([.118*np.cos(pi*t),-.004-.066*np.sin(pi*t),.05+.05*np.sin(pi*t)],-1),.0072,'#3d3b3b','cloth',nr=7).at(T(0,0,0))); M=T(0,.076,0,rx=0); [p.at(*[M@m for m in p.M]) for p in I.parts]; return I
def HatS(): I=straw_(); I.name='HatS'; b=np.concatenate([xf(m,p.P.reshape(-1,3)) for p in I.parts for m in p.M]); lo,hi=b.min(0),b.max(0); s=.58/(hi[0]-lo[0]); M=np.diag([s,s,s,1.])@T(-(lo[0]+hi[0])/2,-lo[1],-(lo[2]+hi[2])/2); [p.at(*[M@m for m in p.M]) for p in I.parts]; return I
def Flag(): I=Item('Flag'); I.add(lathe([(0,-.01),(.016,-.01),(.015,.30),(.014,.610),(.010,.625),(0,.626)],nr=12,col='#b27d4e',kind='wood',paint=w3),*[p.at(T(.012,.500,0)) for p in board(sg.Polygon([(0,-.092),(.225,-.004),(0,.096)]).buffer(-.008).buffer(.008,quad_segs=2),.020,.008,0,'#8fbfb0','cloth',c=0,h=.06,paint=felt(.02),back=True)]); return I
FOOD=[Pear,Banana,Grapes,Tomato,Cucumber,Tofu,Milk,SweetPotato,Pizza,Radish,Gam,Bam]; GOODS=[Pants,Skirt,Shoes,Bus,Train,Castle,Bone,StarS,Cotton,lambda:barrel('Tong'),lambda:barrel('Barrel',True),Pail,Hat,HatS,Flag]
if __name__=='__main__':
    W_=sys.argv[1].split(',') if len(sys.argv)>1 else None; A=[f() for f in FOOD+GOODS]; bake([i for i in A if not W_ or i.name in W_],'fine_test',2048,2048,den=620)
