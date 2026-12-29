# 모으는 물고기 스무 가지와 꽃 열두 가지(받은 그림 30, 31, 32, 2026-12-30). 물고기는 머리가 -x, 꽃은 앞이 +z. F1~F20, B1~B12 (차례는 co/js/goods.js 의 FISH, FLOWER). python3 gear15.py [이름,이름] → fine_fish
from gear14 import *
from matplotlib.colors import hsv_to_rgb
def fbody(X,ry,cy,rz=None,k=.86,m=30):      # 몸: 마디마다 (x, 위아래 반지름, 가운데 높이)
    n=25; t=np.linspace(0,1,len(X)); q=np.linspace(0,1,n)**.92; X,cy=[CubicSpline(t,v)(q) for v in (X,cy)]; ry=np.maximum(np.interp(q,t,ry),0); from scipy.ndimage import gaussian_filter1d as g1; r2=g1(ry,1.1); r2[:2]=ry[:2]; r2[2]=(ry[2]+r2[2])/2; rz=r2*k; a=np.linspace(0,2*pi,m+1); P=np.stack([X[:,None]*np.ones(m+1),cy[:,None]+r2[:,None]*np.sin(a),rz[:,None]*np.cos(a)],-1); return P,(X,r2,cy,rz)
def side(S,x,y): X,ry,cy,rz=S; i=lambda v:np.interp(x,X,v); return float(i(rz)*math.sqrt(max(.02,1-((y-i(cy))/i(ry))**2)))
def fineye(S,x,y,r,ring=None):
    o=[]
    for s in (-1,1):
        z=side(S,x,y); e=.004; nx=-(side(S,x+e,y)-side(S,x-e,y))/(2*e); ny=-(side(S,x,y+e)-side(S,x,y-e))/(2*e); d=nrm(A3(nx,ny,1))*np.array([1,1,s]); p=np.array([x,y,s*z])
        if ring: o.append(ell((0,0,0),(1,1,1),ring,'clay',7,14,paint=lambda c:.66+0*c.a).at(orient_(p-d*r*.15,d)@np.diag([r*1.32,r*1.32,r*.62,1.])))
        o.append(eye(tuple(p+(d*r*.16 if ring else -d*r*.10)),r,tuple(d),hl=(-.42*s,.55,.72)))
    return o
def orient_(p,d): d=nrm(A3(*d)); x=nrm(np.cross([0,1,0],d)); M=np.eye(4); M[:3,:3]=np.stack([x,np.cross(d,x),d],1); M[:3,3]=p; return M
def finp(pts,t,col,M,ribs=5,root=(0,0),tip=None,back=True,dome=.0015,kind='clay',n=34,k=.13):      # 결이 있는 지느러미(평면 xy). root 에서 부채꼴로 결이 퍼짐
    o=poly(pts,n); cen=o[:-1].mean(0)
    def pt(c): u=c.P-0; a=np.arctan2(u[...,1]-root[1],u[...,0]-root[0]); r=np.hypot(u[...,0]-root[0],u[...,1]-root[1]); lo,hi=np.percentile(a,3),np.percentile(a,97); g=np.abs(np.sin((a-lo)/max(hi-lo,1e-3)*pi*ribs)); v=.60+.03*c.N[...,2]-k*np.exp(-(g/.20)**2)*sm(.008,.022,r); return v if tip is None else cat(v,sm(tip[1],tip[2],r),tone(col),tone(tip[0]))
    return slab(o,t,(0,0,0),col,kind,.85,dome,cen=cen,rings=3,plane='xy',paint=pt,back=back).at(M)
TAIL=[(0,.012),(.022,.030),(.050,.052),(.064,.048),(.058,.022),(.052,0),(.058,-.022),(.064,-.048),(.050,-.052),(.022,-.030),(0,-.012)]; DORS=[(-.048,0),(-.034,.026),(-.012,.042),(.010,.040),(.032,.026),(.046,.004),(.040,-.012),(0,-.012),(-.040,-.012)]; PEC=[(0,.008),(.022,.024),(.046,.026),(.056,.008),(.050,-.014),(.028,-.022),(0,-.010)]
def pecs(I,S,x,y,col,s_=1.,ang=-8,spread=34,t=.010,**k): 
    for s in (-1,1): I.add(finp(PEC,t,col,T(x,y,s*(side(S,x,y)-.002),ry=-s*spread,rz=ang)@np.diag([s_,s_,s,1.]),ribs=4,**k))
def lips(I,x,y,col,w=.010,r=.0085): r=r*1.45; w=w*1.35; I.add(ell((x+.006,y+r*.50,0),(r,r*.70,w),col,'clay',7,12,paint=skin(.08)),ell((x+.0072,y-r*.52,0),(r*.92,r*.64,w*.92),col,'clay',7,12,paint=skin(.06)))
def gill(I,S,x,y0,y1,col,r=.0016,bow=.010): 
    for s in (-1,1): ys=np.linspace(y0,y1,9); xs=x+bow*(1-((ys-(y0+y1)/2)/((y1-y0)/2))**2); I.add(rod([(a,b,s*(side(S,a,b)+.0004)) for a,b in zip(xs,ys)],r,col,'clay',nr=5,cap=.6,ao=0,paint=lambda c:np.full(c.a.shape,.5)))
def body(I,P,col,paint=None,kind='clay',ctr=None): c=P.mean(1,keepdims=True); I.add(Part(P,col,kind,(0,1),out=P-c+np.array([0,0,0]),paint=paint or skin(.11,.012)))
FX=[-.112,-.100,-.076,-.036,.010,.052,.084,.104]; FR=[0,.026,.050,.071,.076,.060,.036,.022]; FC=[.082,.083,.086,.088,.088,.090,.093,.095]      # 도미 꼴
def bream(name,c,fc,eye_=.0135,ring=None,paint=None,kind='clay',k=.70,gl=None,dors=1.,belly=1,tail=TAIL,ts=1.,fk='clay',tip=None,dp=DORS):
    I=Item(name); P,S=fbody(FX,FR,FC,k=k); body(I,P,c,paint,kind); lips(I,-.112,.080,gl or c); I.add(*fineye(S,-.070,.098,eye_,ring)); gill(I,S,-.044,.050,.126,gl or fc); pecs(I,S,-.012,.070,fc,kind=fk)
    I.add(finp(dp,.012,fc,T(.004,.156,0,rz=-10)@np.diag([dors*1.05,dors,1,1.]),ribs=6,root=(-.03,-.05),kind=fk),finp(tail,.013,fc,T(.098,.095,0,rz=6)@np.diag([ts,ts,1,1.]),ribs=6,root=(-.02,0),kind=fk,tip=tip))
    if belly:
        for s in (-1,1): I.add(finp([(-.010,.004),(-.006,-.018),(.004,-.036),(.018,-.040),(.024,-.028),(.020,-.008),(.014,.006)],.009,fc,T(-.020,.022,s*.020,rx=s*16,rz=12),ribs=3,root=(0,.02),kind=fk))
        I.add(finp([(-.014,.006),(.004,-.018),(.022,-.026),(.030,-.014),(.024,.006)],.009,fc,T(.050,.040,0,rz=14),ribs=3,root=(0,.02),kind=fk))
    return I,S
def lift(I,y): [p.at(*[T(0,y,0)@m for m in p.M]) for p in I.parts]; return I
def F1():      # 귤돔
    I=Item('F1'); c='#f29a35'; P,S=fbody([-.088,-.080,-.058,-.022,.022,.056,.078,.086],[0,.030,.058,.0765,.0765,.058,.032,0],[.078]*8,k=.98); q=lambda q_:.61+top(q_,.10)-.05*(lambda g:sm(1.0,2.2,g/g.std()))(gaussian_filter(N(3).standard_normal(q_.a.shape),1.6,mode='wrap'))+spk(q_,.012,8); body(I,P,c,q); lips(I,-.089,.076,'#ee9430',.011,.0080); I.add(*fineye(S,-.050,.098,.0125)); pecs(I,S,-.004,.072,'#f6b877'); I.add(finp(TAIL,.013,'#f3ac68',T(.080,.080,0)@np.diag([.92,.92,1,1.]),root=(-.02,0)))
    I.add(rod([(-.010,.150,0),(-.012,.166,0),(-.017,.178,0)],[.0062,.0055,.0066],'#6f9d4c','clay',n=6,nr=8),leafp([(0,-.030),(.014,-.016),(.018,.004),(.012,.024),(0,.036),(-.012,.024),(-.018,.004),(-.014,-.016)],.008,'#7fb35f',T(.018,.178,.004,rz=-64,rx=-24))); return I
def F2():      # 풀빛치
    I=Item('F2'); c='#5fa566'; lt='#a9cf8a'; X=[-.112,-.098,-.070,-.030,.016,.060,.092,.110]; P,S=fbody(X,[0,.023,.044,.056,.053,.037,.022,.017],[.068,.070,.074,.077,.078,.082,.088,.093],k=.66); body(I,P,c,lambda q:cat(skin(.11)(q),np.clip(sm(-.034,-.050,q.P[...,0]+.10*(q.P[...,1]-.076)**2*8)+.75*sm(.062,.040,q.P[...,1]),0,1),tone(c),tone(lt))); lips(I,-.112,.066,lt,.009,.0075); I.add(*fineye(S,-.074,.088,.0125)); gill(I,S,-.046,.044,.112,'#7db873'); fc='#93c47c'; pecs(I,S,-.018,.064,fc)
    I.add(finp(DORS,.011,fc,T(.004,.124,0,rz=-12)@np.diag([1.08,1.05,1,1.]),ribs=6,root=(-.03,-.05)),finp(TAIL,.012,fc,T(.104,.093,0,rz=8)@np.diag([.95,.98,1,1.]),root=(-.02,0)),finp([(-.014,.006),(.004,-.018),(.022,-.026),(.030,-.014),(.024,.006)],.009,fc,T(.044,.046,0,rz=20),ribs=3,root=(0,.02)))
    for s in (-1,1): I.add(finp([(-.010,.004),(-.004,-.020),(.010,-.042),(.026,-.046),(.030,-.030),(.020,-.008),(.012,.006)],.009,fc,T(-.022,.026,s*.016,rx=s*14,rz=8),ribs=3,root=(0,.02)))
    return lift(I,.014)
def balls(I,S,x0,x1,r,col,seed=0,gap=1.62,ymin=-9):      # 몸을 덮는 알갱이
    X,ry,cy,rz=S; L=[]; x=x0; k=0
    while x<x1: 
        R=float(np.interp(x,X,ry)); n=max(4,int(2*pi*R/(r*gap))); 
        for i in range(n): a=(i+.5*(k%2))/n*2*pi; y=float(np.interp(x,X,cy))+R*math.sin(a)*.96; 
        L+=[T(x,float(np.interp(x,X,cy))+R*math.sin((i+.5*(k%2))/n*2*pi)*.95,float(np.interp(x,X,rz))*math.cos((i+.5*(k%2))/n*2*pi)*.95) for i in range(n)]; x+=r*1.42; k+=1
    I.add(ell((0,0,0),(r,r,r),col,'clay',7,10,paint=lambda c:.58+top(c,.12)+.16*np.exp(-((c.N@nrm(A3(-.4,.7,.6))-1)/.05)**2),ao=.6).at(*L))
def F3():      # 포도돔
    I=Item('F3'); c='#9a78c6'; P,S=fbody([-.104,-.092,-.066,-.026,.018,.058,.084,.098],[0,.028,.054,.070,.070,.052,.030,.020],[.080]*8,k=.82); body(I,P,c); lips(I,-.105,.076,'#9673c4',.010,.0080); I.add(*fineye(S,-.060,.096,.0130)); balls(I,S,-.018,.082,.0165,'#9470c4'); fc='#a183cd'; pecs(I,S,-.018,.066,fc,1.0,spread=46); I.add(finp(DORS,.012,fc,T(-.004,.146,0,rz=-8),ribs=5,root=(-.03,-.05)),finp(TAIL,.013,fc,T(.094,.086,0,rz=4)@np.diag([.9,.92,1,1.]),root=(-.02,0))); return I
def puffer(name,c,fc,spike,belly='#f4efe4',star=False,bump=False,sp='#8fc3e6'):
    I=Item(name); C0=(0,.082,0); R=(.084,.080,.080); pt=lambda q:cat(skin(.10)(q),sm(.004,-.010,q.P[...,1]-.066-.006*np.sin(np.arctan2(q.P[...,2],q.P[...,0])*3)),tone(c),tone(belly)); g=(math.sqrt(5)-1)*pi; D=[]; n=62
    for i in range(n):
        z=1-2*(i+.5)/n; d=np.array([math.sqrt(1-z*z)*math.cos(g*i),z,math.sqrt(1-z*z)*math.sin(g*i)])
        if d[0]<-.62 and -.45<d[1]<.62 and abs(d[2])<.80 or (d[0]>.86 and abs(d[1])<.4) or (abs(d[2])>.86 and abs(d[1]+.15)<.30 and -.25<d[0]<.45) or d[1]<-.90: continue
        D.append(d)
    if bump: DD=np.array(D); f=lambda q:1+.085*np.exp(-(np.arccos(np.clip(np.max(q@DD.T,-1),-1,1))/.125)**2)-.01; I.add(ell(C0,R,c,'clay',40,60,paint=lambda q:pt(q),f=f))
    else:
        I.add(ell(C0,R,c,'clay',18,30,paint=pt)); up,dn=[],[]
        for d in D:
            x=nrm(np.cross(d,[.3,.2,.9])); M=np.eye(4); M[:3,:3]=np.stack([x,d,np.cross(x,d)],1); M[:3,3]=np.array(C0)+np.array(R)*d*.965; (up if d[1]>-.18 else dn).append(M)
        co=lambda col:lathe([(.0095,0),(.0060,.0085),(.0028,.0165),(0,.0195)],nr=8,col=col,kind='clay',paint=lambda q:.58+.5*q.a*.24); I.add(co(spike).at(*up),co('#f1ece0' if star else sp).at(*dn))
    I.add(lathe([(.0062,.000),(.0070,.0045),(.0110,.0075),(.0150,.0055),(.0165,0),(.0160,-.006)],nr=18,col=fc,kind='clay').at(T(-.0815,.088,.006,rz=90)),slab(circ(.0068,12),.002,(0,0,0),'#5b4650','clay',.4,cen=(0,0),rings=1,back=False).at(T(-.0828,.088,.006,rz=90)))
    for s in (-1,1): d=nrm(A3(-.72,.30,s*.62)); I.add(eye(tuple(np.array(C0)+np.array(R)*d*.965),.0125,tuple(d),hl=(-.3*s,.55,.78))); 
    fr=lambda x,y:R[2]*math.sqrt(max(.02,1-(x/R[0])**2-((y-C0[1])/R[1])**2))
    for s in (-1,1): I.add(finp(PEC,.012,fc,T(.004,.074,s*(fr(.004,.074)-.002),ry=-s*30,rz=8)@np.diag([1.05,1.15,s,1.]),ribs=4))
    I.add(finp(TAIL,.014,fc,T(.078,.090,0,rz=6)@np.diag([.78,.80,1,1.]),root=(-.02,0)))
    if bump or star: I.add(finp(PEC,.012,fc,T(.050,.150,0,rz=52)@np.diag([.95,1.1,1,1.]),ribs=4),finp(PEC,.012,fc,T(.056,.026,0,rz=-46)@np.diag([.8,.95,1,1.]),ribs=4))
    if star:
        q=N(5)
        for d,s,r in (((-.30,.72,.62),1,.0125),((.08,.62,.78),1,.0135),((.46,.52,.72),1,.0135),((.72,.10,.68),1,.0120),((-.30,.72,-.62),1,.0125),((.10,.60,-.78),1,.0135),((.48,.50,-.72),1,.0130),((.1,.98,.1),1,.012)): d=nrm(A3(*d)); I.add(starpad(r,'#f7ecc4').at(orient_(np.array(C0)+np.array(R)*d*1.0,d)@T(rz=q.uniform(-20,20))))
        for i in range(14): d=nrm(A3(q.uniform(-.7,.9),q.uniform(.05,1),q.choice([-1,1])*q.uniform(.4,1))); I.add(ell((0,0,0),(.0026,.0026,.0012),'#f7ecc4','clay',4,7).at(orient_(np.array(C0)+np.array(R)*d,d)))
    return I
def starpad(r,col,t=.0042): a=np.linspace(0,2*pi,31); f=r*(.72+.28*np.cos(5*a)); return slab(np.stack([f*np.sin(-a),f*np.cos(a)],-1),t,(0,0,0),col,'clay',.8,.0006,cen=(0,0),rings=2,plane='xy',back=False)
def F4(): return puffer('F4','#8cc4e8','#8abfe4','#86bfe6')
def F5():      # 딸기치
    I=Item('F5'); c='#e0525c'; P,S=fbody([-.090,-.080,-.056,-.018,.024,.060,.082,.092],[0,.031,.060,.078,.076,.054,.028,0],[.090,.090,.089,.084,.082,.088,.092,.092],k=.96); body(I,P,c); lips(I,-.091,.084,'#dc4d58',.011,.0080); I.add(*fineye(S,-.050,.104,.0125)); q=N(4); L=[]
    for x in np.arange(-.050,.076,.0225):
        i=int(round(x/.0225)); R=float(np.interp(x,S[0],S[1])); n=9
        for j in range(n):
            a=(j+.5*(i%2))/n*2*pi; d=np.array([0,math.sin(a),math.cos(a)]); p=np.array([x,np.interp(x,S[0],S[2])+R*math.sin(a),np.interp(x,S[0],S[3])*math.cos(a)])
            if (abs(math.sin(a)-.12)<.42 and x<-.028) or p[1]>.150: continue
            L.append(orient_(p,d))
    I.add(ell((0,0,0),(.0030,.0050,.0016),'#f6dcae','clay',5,8).at(*L)); pecs(I,S,.004,.074,'#f6d3c0'); I.add(finp(TAIL,.013,'#e98f8e',T(.086,.094,0,rz=6)@np.diag([.9,.92,1,1.]),root=(-.02,0),tip=('#f8dcc6',.052,.030))); calyx(I,6,.052,.0175,.154,'#74ab5c',.020); I.add(rod([(0,.150,0),(.002,.172,0),(.008,.188,0)],[.0072,.0058,.0070],'#7bb162','clay',n=6,nr=8)); return I
def F6():      # 밤톨돔
    c='#8f5637'; bl='#dcc09a'; pt=lambda q:cat(skin(.11)(q),np.clip(sm(.004,-.004,q.P[...,1]-.058-.010*np.sin(np.clip((q.P[...,0]+.05)*18,-1.5,1.5))),0,1),tone(c),tone(bl)); I,S=bream('F6',c,'#a66e4a',paint=pt,k=.80,gl='#7c4a30',dors=.92,ts=.92); return I
def F7():      # 뾰족소라
    I=Item('F7'); n=150; tn=5.2; t=np.linspace(0,1,n); th=t*tn*2*pi+2.2; g=np.exp(-2.55*t); R=.050*g; r=.050*g*1.02; y=.070+.165*(1-np.exp(-1.95*t))/(1-math.exp(-1.95)); P=np.stack([R*np.cos(th),y,R*np.sin(th)],-1); a=np.linspace(0,2*pi,15); rib=1+.055*np.cos(th*4.5)[:,None]*np.clip(np.cos(a),0,1)[None]; tt=nrm(np.gradient(P,axis=0)); rad=nrm(P*np.array([1,0,1])); up=np.cross(rad,tt); up*=np.sign(up[:,1:2]); Q=P[:,None]+(np.cos(a)[None]*rib)[...,None]*r[:,None,None]*rad[:,None]+(np.sin(a)[None]*rib*1.12)[...,None]*r[:,None,None]*up[:,None]
    I.add(Part(Q,'#ecd2ac','clay',(0,1),out=Q-P[:,None],paint=lambda c:.62+top(c,.08)+.05*np.sin(c.b*2*pi*3)+spk(c,.014,5)-.05*np.cos(c.i/n*tn*2*pi*4.5))); e=Q[0]; ce=e.mean(0); d=-tt[0]; L=[]
    for s,k in ((1.0,0),(1.10,.006),(1.16,.014),(1.10,.020),(.94,.018),(.80,.006),(.55,-.016),(.05,-.028)): L.append(ce+(e-ce)*s*np.array([1,1.12 if s>.9 else 1,1])+d*k)
    I.add(Part(np.array(L),'#f0d8b4','clay',(0,1),out=np.broadcast_to(d,(8,15,3))*1.+(np.array(L)-ce)*.5,paint=lambda c:cat(.64+top(c,.06),sm(.62,.80,c.a),tone('#f0d8b4'),tone('#8d6248')))); I=turn(I,-62); [p.at(*[T(0,.004,0,rz=-9)@m for m in p.M]) for p in I.parts]; return I
def scallop(R,nr_,k,amp,col,paint,M,t=.012,sp=100,dome=.030,back=True):      # 부채꼴 조개 한 짝. 돌쩌귀가 (0,0), 위로 퍼짐, 볼록한 쪽이 +z
    n=nr_*8+1; a=np.radians(np.linspace(-sp,sp,n)); w=np.cos(np.linspace(-pi/2*0,2*pi*nr_,n)-pi*0); rows=[]; 
    for s in (.02,.14,.32,.52,.72,.88,.97,1.0): rr=R*s*(1+amp*(w-1)*.5*s)*np.clip(np.cos(a/np.radians(sp)*pi/2*.985),0,1)**.30; z=dome*np.sin(np.clip(s*1.04,0,1)*pi*.86)**.8*(1-.55*(np.abs(a)/np.radians(sp))**2)+.0062*s*w*(1 if s<.99 else .6); rows.append(np.stack([rr*np.sin(a)*k,rr*np.cos(a),z],-1))
    F_=np.array(rows); B=F_[::-1].copy(); B[...,2]-=t*np.interp(np.linspace(1,0,8),[0,.9,1],[1,1,.55])[:,None]; P=np.concatenate([F_,B]); out=np.concatenate([np.broadcast_to([0,0,1.],F_.shape),np.broadcast_to([0,0,-1.],B.shape)]); return Part(P,col,'clay',(0,0),out=out,paint=paint).at(M)
def F8():      # 부채조개
    I=Item('F8'); pk='#efb9b8'; cr='#f7ead8'; f=lambda c:(lambda r,a:cat(.60+top(c,.05)+.10*np.cos((a/math.radians(100)*.5+.5)*2*pi*9)*sm(.02,.08,r)-.04*np.exp(-(np.sin((a/math.radians(100)*.5+.5)*2*pi*4.5+pi/2)/.10)**2),np.clip(np.exp(-((r-.088)/.030)**4),0,1),tone(pk),tone(cr)))(np.hypot(c.P[...,0],c.P[...,1]),np.arctan2(c.P[...,0],c.P[...,1])); M=T(0,.020,0); I.add(scallop(.158,9,.88,.070,pk,f,M,dome=.040)); o=poly([(-.052,-.018),(-.046,.010),(0,.020),(.046,.010),(.052,-.018),(0,-.021)],24); I.add(slab(o,.030,(0,.018,.006),pk,'clay',.9,.004,cen=(0,-.005),rings=2,plane='xy',back=True,paint=lambda c:.60+.10*np.cos(c.P[...,0]*330))); return I
def F9():      # 꽃게: 납작한 등딱지, 앞으로 내린 집게
    I=Item('F9'); c='#dc6058'; f=skin(.10); C0=(0,.066,0); I.add(ell(C0,(.082,.040,.056),c,'clay',14,26,paint=f,f=lambda D:1+.05*np.cos(np.arctan2(D[...,0],D[...,2])*9)*np.exp(-(D[...,1]/.30)**2)),ell((0,.048,.006),(.066,.034,.050),c,'clay',9,18,paint=f)); x=np.linspace(-.036,.036,17); fz=onell(C0,(.082,.040,.056),1.02); I.add(rod([(a,.062-.0035*math.cos(a*340),fz(a,.062)) for a in x],.0030,c,'clay',nr=7))
    for s in (-1,1):
        I.add(rod([(s*.026,.094,.026),(s*.030,.114,.031),(s*.031,.122,.032)],[.0085,.0075,.0080],c,'clay',n=5,nr=9),ell((s*.0315,.131,.033),(.0165,.0160,.0155),c,'clay',9,14,paint=f),eye((s*.0325,.132,.0435),.0112,(s*.10,.04,1)))
        I.add(rod([(s*.066,.058,.026),(s*.090,.054,.044),(s*.092,.040,.062)],[.0150,.0140,.0160],c,'clay',n=8,nr=10,paint=f)); o=poly([(-.016,.030),(.010,.034),(.028,.018),(.030,-.010),(.018,-.034),(.004,-.040),(.010,-.022),(.004,-.008),(-.008,-.016),(-.014,-.030),(-.024,-.014),(-.026,.010)],36)*np.array([-s,1.]); I.add(slab(o[::-s],.036,(0,0,0),c,'clay',.95,.004,cen=(0,.010),rings=4,plane='xy',paint=f,back=True).at(T(s*.074,.040,.074,ry=-s*20,rz=s*24)))
        for z,x1,h1,x2,z2 in ((.006,.108,.060,.118,.014),(-.016,.108,.062,.120,-.018),(-.034,.098,.062,.110,-.048)): I.add(rod([(s*.064,.056,z*.8),(s*x1,h1,(z+z2)/2)],[.0110,.0095],c,'clay',nr=9,paint=f),rod([(s*x1,h1,(z+z2)/2),(s*x2,.007,z2)],[.0100,.0058],c,'clay',nr=9,paint=f))
    return I
def F10():      # 보라조개
    I=Item('F10'); c='#b39ad8'; f=lambda q:.62+top(q,.07)+.06*np.cos((np.arctan2(q.P[...,0],q.P[...,1])/math.radians(96)*.5+.5)*2*pi*7)*sm(.02,.07,np.hypot(q.P[...,0],q.P[...,1])); I.add(scallop(.122,7,1.0,.075,c,f,T(0,.050,-.056,rx=94)@np.diag([1,1,1,1.]),dome=.046,sp=100),scallop(.122,7,1.0,.075,c,f,T(0,.054,-.058,rx=50)@np.diag([1,1,-1,1.]),dome=.046,sp=100)); I.add(ell((-.018,.056,.0),(.050,.022,.040),'#f3e7d4','clay',10,16,paint=skin(.06)),ell((.030,.054,.004),(.036,.020,.036),'#f3e7d4','clay',10,16,paint=skin(.06))); return turn(I,-8)
def silver(c0): return lambda q:.56+.26*np.clip(q.N[...,1],-1,1)**1+.16*np.exp(-((q.N[...,1]-.55)/.16)**2)-.10*np.exp(-((q.N[...,1]+.10)/.20)**2)+spk(q,.010,8)
def F11(): I,S=bream('F11','#c3c8cd','#bcc2c8',.0135,'#eef0f0',silver(0),'metal',k=.62,gl='#a9afb6',fk='metal'); return I
def grad(stops):      # 머리에서 꼬리로 색이 바뀜
    X=np.array([s[0] for s in stops]); C=np.array([hexc(s[1]) for s in stops])
    def f(q): x=q.P[...,0]+.25*(q.P[...,1]-.09); k=np.stack([np.interp(x,X,C[:,i]) for i in range(3)],-1); return np.clip(k*(1+(skin(.13)(q)-.62)*1.35)[...,None],0,255)
    return f
def F12():
    st=[(-.11,'#f4a55f'),(-.04,'#f0905c'),(.02,'#e5809a'),(.09,'#a88bd6'),(.15,'#9a86d8')]; I,S=bream('F12','#f0905c','#ee9468',.0135,'#fbf1e2',grad(st),k=.66,gl='#e08a55',belly=1); [setattr(p,'paint',(lambda f0,co:lambda q:np.clip(np.array(co)*(1+(f0(q)-.60)*1.5)[...,None],0,255))(p.paint,hexc(co))) for p,co in zip([q for q in I.parts if q.uvp is not None][3:4],['#a48ad8'])]; return I
def F13(): return puffer('F13','#f4b7cb','#f3bccd','#f4b7cb',belly='#f8e9e6',bump=True)
def F14():      # 해파리
    I=Item('F14'); c='#f0a9c0'; n=48; a=np.linspace(0,2*pi,n+1); w=lambda k:1+.030*k*np.cos(a*9); R=[]
    for r,y,k in ((.001,.200,0),(.034,.195,0),(.062,.178,0),(.082,.150,0),(.090,.122,.4),(.091,.102,1),(.086,.094,1.),(.076,.098,.8),(.060,.112,.3),(.001,.120,0)): R.append(np.stack([r*w(k)*np.cos(a),y+.0035*k*np.cos(a*9),r*w(k)*np.sin(a)],-1))
    P=np.array(R); o=P-np.array([0,.135,0]); o[6:]=[0,-1,0]; I.add(Part(P,c,'clay',(0,1),out=o,paint=lambda q:.64+top(q,.10)+.05*np.exp(-((q.N@nrm(A3(-.45,.75,.5))-1)/.06)**2)+spk(q,.010,8))); q=N(6)
    for i in range(9): b=i/9*2*pi+.2; r0=.052 if i%2 else .034; L=.088+.018*q.random(); x,z=r0*math.cos(b),r0*math.sin(b); k=q.uniform(-1,1); I.add(rod([(x,.108,z),(x*1.12+.006*k,.108-L*.35,z*1.12),(x*1.30-.008*k,.108-L*.70,z*1.25),(x*1.42+.010*k,.108-L,z*1.35)],[.0110,.0100,.0085,.0070],c,'clay',n=11,nr=9,paint=skin(.07)))
    return I
def F15():      # 불가사리
    I=Item('F15'); a=np.linspace(0,2*pi,66); R=.108; f=lambda b:R*(.735+.265*np.cos(5*b)+.045*np.cos(10*b)); o=np.stack([f(a)*np.sin(a),f(a)*np.cos(a)],-1); mo=lambda s:s*((1-s**1.1)*R*.58*np.stack([np.sin(a),np.cos(a)],-1)+s**1.1*o); z=lambda s:.026*(1-s**2.4)**.55; c='#ee9355'
    P=np.array([np.c_[mo(s),np.full(66,z(s))] for s in (.001,.25,.48,.68,.82,.92,.98,1.)]+[np.c_[mo(s),np.full(66,-z(s))] for s in (.97,.86,.6,.001)]); M=T(0,.098,0,rx=-7); I.add(Part(P,c,'clay',(0,1),out=P*np.array([.3,.3,4.]),paint=lambda q:.62+.10*q.N[...,1]+spk(q,.016,7)).at(M)); L=[]
    for i in range(5):
        for r_,k in ((.050,1.),(.064,.95),(.077,.85),(.089,.72)): b=i*2*pi/5+(.035 if int(r_*1000)%2 else -.035); L.append(M@T(r_*math.sin(b),r_*math.cos(b),.0205*(1-(r_/.112)**3)**.6+.0010,s=k))
    I.add(ell((0,0,0),(.0052,.0052,.0034),'#f3a268','clay',6,10).at(*L)); return I
def F16(): return puffer('F16','#46599e','#5268ac','#5468ad',star=True)
LONG=[(0,.012),(.020,.032),(.046,.066),(.072,.082),(.082,.074),(.070,.046),(.050,.012),(.054,-.012),(.074,-.044),(.078,-.076),(.064,-.080),(.040,-.052),(.016,-.024),(0,-.012)]
def F17():      # 황금치
    I,S=bream('F17','#e0b04c','#dfae4e',.0130,'#f7e9bd',silver(0),'metal',k=.66,gl='#c79a3c',dors=1.18,ts=1.12,tail=LONG,fk='metal',dp=[(-.046,0),(-.036,.026),(-.022,.052),(-.008,.062),(.010,.046),(.030,.030),(.050,.010),(.044,-.010),(0,-.012),(-.040,-.012)]); 
    for s in (-1,1): I.add(finp([(-.010,.004),(.002,-.030),(.022,-.056),(.034,-.054),(.030,-.030),(.016,.004)],.008,'#dfae4e',T(-.004,.026,s*.014,rx=s*18,rz=18),ribs=3,root=(0,.02),kind='metal'))
    return I
RB_=['#ea7d78','#f0a964','#f1d571','#9fcd8d','#86b5e2','#a78fd6','#c69ad0']
def F18():      # 무지개돔
    C=np.array([hexc(h) for h in RB_]); E=np.array([-.052,-.026,.000,.026,.052,.080])
    def pt(q): x=q.P[...,0]+.10*((q.P[...,1]-.088)/.07)**2*.12; i=np.clip(np.searchsorted(E,x),0,6); return np.clip(C[i]*(1+(skin(.13)(q)-.62)*1.35)[...,None],0,255)
    I,S=bream('F18','#ea7d78','#f0a964',.0135,'#fbf1e2',pt,k=.68,gl='#dc6f6c')
    fans=[p for p in I.parts if p.uvp is not None]
    def rf(p,ax,lo,hi,ks): f0=p.paint; K=C[ks]; p.paint=lambda q:np.clip(K[np.clip(((q.P[...,ax]-lo)/(hi-lo)*len(ks)).astype(int),0,len(ks)-1)]*(1+(f0(q)-.60)*1.5)[...,None],0,255)
    for p in fans[:2]: rf(p,1,-.018,.020,[1,3,4][::-1])
    rf(fans[2],0,-.040,.046,[0,1,2,3,4,5]); rf(fans[3],1,-.050,.052,[5,4,3,2,1]); [rf(p,1,-.042,.002,[3,2,1]) for p in fans[4:6]]; rf(fans[6],1,-.024,.004,[5,4]); return I
def F19():
    I=Whale(); I.name='F19'; I.parts=I.parts[:-4]; M=np.diag([.30,.30,.30,1.])@T(.02,-.015,0); [p.at(*[M@m for m in p.M]) for p in I.parts]; return I
def F20():      # 달물고기: 빛나는 초승달
    I=Item('F20'); n=33; t=np.linspace(0,1,n); b=np.radians(np.linspace(62,298,n)); R=.078; w=.040*np.sin(np.clip(t,0,1)*pi)**.62+.0015; P=np.stack([R*np.cos(b)*1.0,.112+R*np.sin(b)*1.08,0*b],-1); a=np.linspace(0,2*pi,19); cn=np.stack([np.cos(b),np.sin(b),0*b],-1); Q=P[:,None]+w[:,None,None]*(np.cos(a)[None,:,None]*cn[:,None]*1.0+np.sin(a)[None,:,None]*np.array([0,0,.82])); hot=lambda q:np.clip(np.array([238,204,104.])+(np.array([250,228,150.])-np.array([238,204,104.]))*np.clip(.25+.6*np.abs(q.N[...,2])+.25*q.N[...,1],0,1)[...,None],0,255); I.add(Part(Q,'#fdf0b4','lamp',(0,1),out=Q-P[:,None],paint=hot))
    for s in (-1,1): I.add(eye((-.082,.135,s*.0290),.0092,(-.25,.05,s),hl=(-.4*s,.55,.72)),finp(PEC,.009,'#e3bd62',T(-.050,.082,s*.026,ry=-s*30,rz=-24)@np.diag([.8,.95,s,1.]),ribs=3,kind='lamp'))
    I.add(finp(TAIL,.010,'#e3bd62',T(-.036,.128,0,rz=8)@np.diag([.62,.72,1,1.]),root=(-.02,0),kind='lamp'),smile((-.112,.104,0),.0001,.0001,.0008)); I.parts.pop(); I.add(rod([(-.1165,.110,-.012),(-.1190,.108,0),(-.1165,.110,.012)],.0014,'#b58d4a','clay',n=7,nr=5,ao=0)); return I
# ── 꽃 ──
GRN='#77a865'
def stem(I,H=.165,col=GRN,lv=1,kind='clay',bend=.010): 
    f=skin(.08,.012) if kind=='clay' else (lambda q:np.clip(hexc(col)+(255-hexc(col))*.35*np.ones(q.a.shape)[...,None],0,255)); I.add(rod([(0,-.006,0),(-bend*.3,H*.35,0),(bend*.2,H*.75,0),(bend,H,0)],[.0185,.0170,.0160,.0150],col,kind,n=6,nr=10,paint=f,up=(0,0,1)))
    if lv:
        for s in (-1,1): o=poly([(0,-.010),(.022,-.022),(.052,-.022),(.080,-.006),(.092,.010),(.070,.016),(.036,.014),(.006,.010)],18)*np.array([s,1.]); I.add(slab(o[::s],.011,(0,0,0),col,kind,.9,.003,cen=(s*.045,-.002),rings=2,plane='xy',back=True,paint=(lambda c,s=s:.60+top(c,.06)-.11*np.exp(-((c.P[...,1]+.004-.10*np.abs(c.P[...,0])*0-(np.abs(c.P[...,0])-.045)*.12)/.0028)**2)) if kind=='clay' else f).at(T(s*.008,.040,.004,ry=-s*18,rz=s*22)))
    return I
def petal(pts,t,col,M,dome=.006,cup=0.,paint=None,kind='clay',n=20,vein=.10,cen=None,back=False): o=poly(pts,n); cen=o[:-1].mean(0) if cen is None else cen; r=max(np.abs(o[:,1]).max(),1e-3); return slab(o,t,(0,0,0),col,kind,.9,dome,cen=cen,rings=2 if not cup else 3,plane='xy',back=back,top=(lambda x,y:cup*(np.abs(x)/r)**2+cup*.6*np.clip(y/r,0,1)**2) if cup else None,paint=paint or (lambda c:.60+top(c,.07)+.03*c.N[...,2]+spk(c,.010,7)-vein*np.exp(-(c.P[...,0]/.0030)**2)*sm(.95*r,.35*r,c.P[...,1]))).at(M)
FM=lambda y=.290,z=.012,rx=-10:T(.010,y-.052,z,rx=rx)@np.diag([1.48,1.48,1.48,1.])      # 꽃송이가 놓이는 자리(앞을 보고 조금 위로)
def ringof(I,n,pts,t,cols,r0,M,a0=0,tilt=0,**k): 
    for i in range(n): I.add(petal(pts,t,cols[i%len(cols)],M@T(0,0,0,rz=-(a0+i*360/n))@T(0,r0,0,rx=tilt),**k))
def core(I,r,col,M,d=.62,kind='clay'): I.add(ell((0,0,0),(r,r,r*d),col,kind,9,18,paint=skin(.08,.012) if kind=='clay' else None).at(M))
def B1():      # 방울꽃
    I=Item('B1'); I.add(rod([(-.050,-.006,0),(-.058,.075,0),(-.072,.170,0),(-.066,.240,0),(-.038,.276,0),(0,.276,0),(.022,.254,.002)],[.0170,.0155,.0145,.0135,.0130,.0125,.0120],GRN,'clay',n=15,nr=10,paint=skin(.08,.012),up=(0,0,1))); 
    for s,M in ((-1,T(-.060,.030,.004,ry=18,rz=128)),(1,T(-.040,.018,.006,ry=-16,rz=48))): o=poly([(0,-.012),(.030,-.020),(.062,-.016),(.092,.004),(.066,.018),(.032,.018),(0,.012)],28); I.add(slab(o,.012,(0,0,0),GRN,'clay',.9,.003,cen=(.045,0),rings=3,plane='xy',back=True,paint=lambda c:.60+top(c,.06)-.11*np.exp(-(c.P[...,1]/.0028)**2)).at(M))
    M=T(.030,.252,.004,rz=24,rx=8)@np.diag([1.38,1.38,1.38,1.]); n=60; a=np.linspace(0,2*pi,n+1); w=lambda k:1+.085*k*np.cos(a*5); R=[]; pk='#ee9fb2'
    for r,y,k in ((.004,.004,0),(.026,-.002,0),(.041,-.018,.1),(.049,-.042,.25),(.054,-.068,.45),(.064,-.090,.9),(.074,-.100,1.2),(.071,-.104,1.2),(.056,-.090,.8),(.046,-.060,.4),(.004,-.020,0)): R.append(np.stack([r*w(k)*np.sin(a),y+.006*k*np.cos(a*5)*-1,r*w(k)*np.cos(a)],-1))
    P=np.array(R); o=P*np.array([1,.3,1]); o[8:]*=-1; I.add(Part(P,pk,'clay',(0,1),out=o,paint=lambda c:.62+top(c,.07)-.07*np.exp(-((np.cos(np.arctan2(c.P[...,0],c.P[...,2])*5)+1)/.10)**2)*(c.a<.65)-.14*(c.a>.72)).at(M)); calyx(I,5,.034,.016,.006,GRN,.012,M=M); I.add(ell((0,-.088,.0),(.011,.016,.011),'#f3da7c','clay',7,10).at(M)); return I
def B2():
    I=stem(Item('B2')); M=FM(); ringof(I,8,[(0,-.010),(.015,.008),(.0195,.034),(.014,.056),(0,.064),(-.014,.056),(-.0195,.034),(-.015,.008)],.016,['#f4d36a'],.030,M); I.add(ell((0,0,.007),(.043,.043,.021),'#efb23f','clay',10,24,paint=lambda c:.62+top(c,.06)+spk(c,.030,2.4)).at(M)); return I
def B3():
    I=stem(Item('B3')); q=N(5); L=[(-.058,.262,.004,.034),(-.028,.268,.016,.038),(.012,.264,.022,.038),(.052,.266,.010,.036),(.080,.262,.0,.028),(-.082,.258,0,.026),(-.036,.302,.004,.038),(.006,.318,.0,.044),(.046,.304,.004,.038),(-.010,.292,.026,.036),(.030,.288,.028,.034),(-.050,.284,-.012,.034),(.020,.276,-.026,.040),(.062,.284,-.012,.032),(0,.300,-.026,.040)]; U=T(0,.243,0)@np.diag([1.42,1.42,1.42,1.])@T(0,-.290,0); I.add(*[ell((x,y,z),(r,r*.94,r),'#fbf9f4','clay',9,14,paint=lambda c:.80+top(c,.05)+spk(c,.010,7),ao=.45).at(U) for x,y,z,r in L]); return I
def B4():
    I=stem(Item('B4')); M=FM(); ringof(I,5,[(0,-.012),(.018,.004),(.036,.030),(.034,.056),(.016,.070),(-.016,.070),(-.034,.056),(-.036,.030),(-.018,.004)],.018,['#8dbde9'],.016,M,cup=.004,vein=.14); core(I,.0215,'#f6e5a2',M@T(0,0,.012)); return I
def B5():
    I=stem(Item('B5')); g=(math.sqrt(5)-1)*pi; n=34; L=[]; C0=np.array([.008,.238,.002]); 
    for i in range(n): z=1-2*(i+.5)/n; d=np.array([math.sqrt(1-z*z)*math.cos(g*i),z,math.sqrt(1-z*z)*math.sin(g*i)]); L.append(T(*(C0+d*np.array([.088,.090,.088])),s=1.72))
    I.add(ell((0,0,0),(.0185,.0185,.0185),'#8f72c2','clay',8,12,paint=lambda c:.58+top(c,.12)+.20*np.exp(-((c.N@nrm(A3(-.4,.7,.6))-1)/.05)**2),ao=.6).at(*L),ell(tuple(C0),(.078,.080,.078),'#6d549c','clay',7,12)); return I
def B6():
    I=stem(Item('B6')); M=FM(rx=-6); a=np.linspace(0,2*pi,81); o=lambda R:np.stack([R*(1+.022*np.cos(a*8))*np.sin(-a),R*(1+.022*np.cos(a*8))*np.cos(a)],-1); I.add(slab(o(.078),.030,(0,0,0),'#f0943e','clay',.9,0,cen=(0,0),rings=2,plane='xy',back=True,paint=skin(.08,.014)).at(M),slab(o(.0705),.010,(0,0,.0125),'#fbe6bf','clay',.6,0,cen=(0,0),rings=3,plane='xy',back=False,paint=lambda c:.70+spk(c,.012)).at(M))
    sg=[(0,.0105),(.0075,.018),(.0222,.050),(.0190,.0625),(0,.0662),(-.0190,.0625),(-.0222,.050),(-.0075,.018)]; fl=lambda c:.60+spk(c,.05,(9,1.6))+.08*np.sin(c.P[...,1]*230+c.P[...,0]*90)
    for i in range(8): I.add(petal(sg,.009,'#f3983f',M@T(0,0,.0165,rz=-(22.5+i*45)),dome=.0018,paint=fl,n=26,back=False))
    I.add(lathe([(0,.0),(.0050,.001),(.0075,.0045),(.0100,.0030),(.0105,-.002)],nr=14,col='#fbe6bf',kind='clay').at(M@T(0,0,.0205,rx=90))); return I
def B7():      # 새벽꽃: 겹겹이 말린 꽃잎
    I=stem(Item('B7')); M=FM(.288,.006,-14); pk='#efc0c4'; pt=[(0,-.020),(.022,-.010),(.038,.016),(.036,.042),(.018,.056),(-.018,.056),(-.036,.042),(-.038,.016),(-.022,-.010)]
    for n,r0,s,t,z,a0 in ((6,.030,1.10,10,-.008,0),(5,.021,.96,24,.004,30),(5,.013,.80,42,.013,8)): 
        for i in range(n): I.add(petal(pt,.010,pk,M@T(0,0,z,rz=-(a0+i*360/n))@T(0,r0,0,rx=t)@np.diag([s,s,1,1.]),dome=.001,cup=.010,vein=0,paint=lambda c:.62+top(c,.06)+.05*sm(.02,.055,c.P[...,1])-.07*sm(.02,-.01,c.P[...,1])))
    for k,(r,h,a0) in enumerate(((.0235,.030,0),(.0165,.036,140),(.0098,.041,260))):      # 가운데는 돌돌 말림
        a=np.linspace(0,math.radians(300),19)+math.radians(a0); P=np.array([np.stack([r*(1-.06*v)*np.cos(a)*np.interp(np.arange(19),[0,18],[1,.86]),r*(1-.06*v)*np.sin(a)*np.interp(np.arange(19),[0,18],[1,.86]),np.full(19,.010+h*v)],-1) for v in (0,.35,.7,1.)]); I.add(thick(P,.0075,pk,'clay',back=.7,paint=lambda c:.62+.05*c.N[...,2]).at(M))
    I.add(ell((0,0,.030),(.0055,.0055,.014),pk,'clay',6,9).at(M)); return I
def B8():
    I=stem(Item('B8')); M=FM(); n=121; a=np.linspace(0,2*pi,n)[::-1]; f=lambda s:1+s**1.5*(.075*np.cos(a*6)+.030*np.cos(a*18+1)); z=lambda s:.004+s**1.6*(.0080*np.cos(a*6)+.0055*np.sin(a*12))+.010*s; R=[np.c_[.079*s*f(s)*np.sin(a),.079*s*f(s)*np.cos(a),z(s)+(.006 if s<.98 else .0)] for s in (.01,.30,.52,.70,.84,.94,1.)]+[np.c_[.079*s*f(s)*np.sin(a),.079*s*f(s)*np.cos(a),z(s)-.007] for s in (.98,.80,.45,.01)]; P=np.array(R); out=np.concatenate([np.broadcast_to([0,0,1.],(7,n,3)),np.broadcast_to([0,0,-1.],(4,n,3))]); I.add(Part(P,'#62b7b9','clay',(0,1),out=out,paint=lambda c:.60+.05*c.N[...,2]+top(c,.09)-.16*np.exp(-((np.cos(np.arctan2(c.P[...,0],c.P[...,1])*6)+1)/.10)**2)*sm(.076,.045,np.hypot(c.P[...,0],c.P[...,1]))-.05*np.exp(-(np.sin(np.arctan2(c.P[...,0],c.P[...,1])*18)/.22)**2)).at(M)); core(I,.0265,'#a5dcd0',M@T(0,0,.012)); return I
LEAF=[(0,-.010),(.013,.008),(.0195,.028),(.0135,.050),(0,.070),(-.0135,.050),(-.0195,.028),(-.013,.008)]
def B9():
    I=stem(Item('B9')); M=FM(); ringof(I,6,LEAF,.012,['#9ed0a8'],.016,M@T(0,0,-.004),30,tilt=0,cup=.006,vein=.16); ringof(I,6,LEAF,.012,['#a8d8b1'],.013,M@T(0,0,.006),0,tilt=12,cup=.006,vein=.16); core(I,.0165,'#f0e3ad',M@T(0,0,.017)); return I
def B10():
    I=stem(Item('B10')); M=FM(); ringof(I,5,LEAF,.012,['#dd5f5f'],.020,M@T(0,0,-.004),36,cup=.006,vein=.14); ringof(I,5,LEAF,.012,['#e46a68'],.018,M@T(0,0,.005),0,tilt=8,cup=.006,vein=.14); core(I,.0265,'#efb24c',M@T(0,0,.013)); return I
def B11():
    I=stem(Item('B11'),col='#9fc46a',kind='lamp'); a=np.linspace(0,2*pi,61); R=.082; f=lambda b:R*(.765+.235*np.cos(5*b)+.035*np.cos(10*b)); o=np.stack([f(a)*np.sin(a),f(a)*np.cos(a)],-1); mo=lambda s:s*((1-s**1.1)*R*.66*np.stack([np.sin(a),np.cos(a)],-1)+s**1.1*o); z=lambda s:.026*(1-s**2.4)**.55; P=np.array([np.c_[mo(s),np.full(61,z(s))] for s in (.001,.25,.48,.68,.82,.92,.98,1.)]+[np.c_[mo(s),np.full(61,-z(s))] for s in (.97,.86,.6,.001)]); hot=lambda q:np.clip(np.array([240,204,96.])+(np.array([252,232,150.])-np.array([240,204,96.]))*np.clip(1.15-np.hypot(q.P[...,0],q.P[...,1])/.070,0,1)[...,None],0,255); I.add(Part(P,'#fdf0b4','lamp',(0,1),out=P*np.array([.3,.3,4.]),paint=hot).at(FM(.284,.006,-4))); return I
def B12():
    I=stem(Item('B12')); M=FM(); ringof(I,7,[(0,-.012),(.013,.004),(.026,.030),(.026,.052),(.012,.064),(-.012,.064),(-.026,.052),(-.026,.030),(-.013,.004)],.016,['#f1a878','#f2dc83','#a5dcb8','#91bdeb','#b9a0de','#c795d0','#ee9fae'],.020,M,cup=.004,vein=.10); core(I,.0265,'#f3e6bd',M@T(0,0,.012)); return I
SEA_=[F1,F2,F3,F4,F5,F6,F7,F8,F9,F10,F11,F12,F13,F14,F15,F16,F17,F18,F19,F20]; BLM=[B1,B2,B3,B4,B5,B6,B7,B8,B9,B10,B11,B12]
if __name__=='__main__':
    W_=sys.argv[1].split(',') if len(sys.argv)>1 else None; A=[f() for f in SEA_+BLM if not W_ or f.__name__ in W_]; bake(A,'fine_fish' if not W_ else 'fine_test',2048,2048,den=560)
