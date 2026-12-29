# 1챕터 해변의 물건(맨 처음 받은 그림 a_beach, a_goods): 부두, 뗏목(통나무·밧줄·부서진 널), 쓰러진 통나무, 야자수, 덤불, 바위, 밧줄 울타리, 팻말, 통, 병, 조개, 게. python3 gear18.py [이름,이름] → fine_shore
from gear17 import *
from gear14 import Crab
from gear13 import barrel
from gear7 import board, crate
PLANK=['#cd9a72','#c48f67','#d6a47c','#c8946c','#d19d75']; PST='#ba8960'; CUTC='#e6bf95'; BRKC='#ad7852'; ROPC='#d9bd90'
def cutring(c,k=1.): r=np.hypot(c.uv0,c.uv1) if hasattr(c,'uv0') else None; return .64
def pole(x,z,y0,y1,r,seed=0,col=PST,face=7,**k):      # 깎아 만든 둥근 말뚝: 세로로 넓은 면이 보이고, 위는 둥글린 단면
    q=N(400+seed); ph=q.uniform(0,6.28); bp=lambda a,t:1+.012*np.cos(a*face+ph)+.010*np.sin(a*2+ph)
    pr=[(r*1.05,y0),(r*1.03,y0+(y1-y0)*.35),(r*1.0,y1-.030),(r*.985,y1-.012),(r*.94,y1-.003),(r*.86,y1)]
    b=lathe(pr,(x,0,z),22,col,'wood',bump=bp,paint=lambda c:.60+grain(c,(26,2.4),.040)+.045*np.cos(np.arctan2(c.P[...,0]-x,c.P[...,2]-z)*face+ph)-.13*np.exp(-((np.sin(np.arctan2(c.P[...,0]-x,c.P[...,2]-z)*4+ph+1.3*np.sin(c.P[...,1]*7))+1)/.055)**2)+.07*sm(y1-.03,y1-.004,c.P[...,1]))
    t=lathe([(r*.87,y1-.0005),(r*.80,y1+.0015),(r*.4,y1+.0035),(0,y1+.004)],(x,0,z),20,CUTC,'wood',paint=lambda c:.62+.045*np.sin(np.hypot(c.P[...,0]-x-.1*r,c.P[...,2]-z)/r*21+1.2*np.sin(np.arctan2(c.P[...,0]-x,c.P[...,2]-z)*3))-.10*sm(r*.72,r*.88,np.hypot(c.P[...,0]-x,c.P[...,2]-z))); return [b,t]
def plank(c,L,w,h,seed,col=None,ax='z',nail=True,r=.013,sag=0.,**k):      # 두툼한 널: 모서리가 닳고, 끝이 조금 고르지 않음. ax = 긴 쪽
    q=N(500+seed); nl=17; u=np.linspace(-1,1,nl); s=np.r_[-1.,-1+.9*r/L*2,u[1:-1],1-.9*r/L*2,1.]; m=len(s); e=np.ones(m); e[[0,-1]]=1-r/h*.9; o=rrect(w,h,r,2); y=sag*(1-s**2)+.003*np.sin(s*5+seed); wv=1+.022*np.sin(s*3.1+q.uniform(0,6))+.012*np.sin(s*8+q.uniform(0,6)); P=[]; skew=q.uniform(-.012,.012,2)
    for i,t in enumerate(s):
        a=o[:,0]*wv[i]*(1-(1-e[i])*h/w); b=o[:,1]*e[i]; l=t*L/2+(skew[0] if t<0 else skew[1])*(a/w*2)*(abs(t)>.7); P.append(np.stack([a,b+y[i],np.full(len(a),0.)+l],-1))
    P=np.array(P); cap=lambda R:[(R.mean(0)+(R-R.mean(0))*z) for z in (0,.6,.93)]; P=np.concatenate([np.stack(cap(P[0])),P,np.stack(cap(P[-1])[::-1])]); col=col or PLANK[seed%5]; sd=seed
    def pt(k_):
        a=k_.P[...,0]; l=k_.P[...,2]; t=.62+grain(k_,(26,2.0),.038)+.03*np.sin(a/w*9+1.6*np.sin(l*5+sd)+sd); g=N(520+sd); top=k_.N[...,1]>.35
        for i in range(5): a0=g.uniform(-.42,.42)*w; l0=g.uniform(-.45,.45)*L; ln=g.uniform(.10,.30)*L; t=t-.17*np.exp(-((a-a0-.006*np.sin(l*14+i))/.0026)**2)*np.exp(-((l-l0)/ln)**4)*top
        if nail:
            for z in (-1,1):
                for x_ in (-.27,.27): d=np.hypot(a-x_*w,l-z*(L/2-.055)); t=np.where((d<.0085)&top,.18,t)-.10*np.exp(-((d-.012)/.004)**2)*top
        return t+.10*np.clip(k_.N[...,1],-1,1)*(np.abs(k_.N[...,1])>.2)*.6
    p=Part(P,col,'wood',(0,1),out=P-np.array([0,0,1])*P[...,2:3]*.9-np.array([0,.0,0]),paint=pt,**k); M=T(*c) if ax=='z' else T(*c)@T(ry=90); return p.at(M)
def Dock():      # 부두: 널 열 장, 말뚝 여섯, 아래의 긴 보. x 가 길이 쪽, 널 윗면 y=.145
    I=Item('Dock'); q=N(3); W=2.96/10
    for i in range(10): x=-1.48+W*(i+.5); I.add(plank((x,.145-.028+q.uniform(-.004,.004),q.uniform(-.018,.018)),1.06+q.uniform(-.03,.03),W-.026,.056,i,den=.62).at(T(x,.117+q.uniform(-.003,.004),q.uniform(-.016,.016),ry=q.uniform(-1.6,1.6))))
    for z in (-.36,.36): I.add(beam((-1.44,.052,z),(1.46,.052,z),.085,.072,.014,BRKC,paint=w3,den=.5))
    for i,(x,z,y0,y1) in enumerate(((-1.36,.56,-.42,.40),(-1.22,-.56,-.42,.42),(.02,.56,-.86,.41),(.12,-.56,-.86,.39),(1.33,.56,-.92,.40),(1.38,-.56,-.92,.42))): I.add(*pole(x,z,y0,y1,.092,i,den=.6))
    return I
# ── 통나무(그림 a_goods): 껍질의 긴 틈, 둥글린 끝, 나이테 단면. 길이는 x 쪽 ──
def blog(L,r,seed,col='#b27f58',broken=False,nr=26,cr=9,den=1.,wood_='#dcb98c'):
    q=N(600+seed); C=[(q.uniform(0,2*pi),q.uniform(-.40,.40),q.uniform(.10,.34),q.uniform(.45,1.)) for _ in range(cr)]+[(a+q.uniform(-.2,.2),s*.5,q.uniform(.07,.16),1.25) for a in np.linspace(0,2*pi,6)[:-1] for s in (-1,1)]
    def groove(a,u): return sum(k*np.exp(-((np.angle(np.exp(1j*(a-a0-.10*np.sin(u*9+a0*7)))))/(.045+.02*k))**2)*np.exp(-np.abs((u-u0)/l)**2.6) for a0,u0,l,k in C)
    e=r*.22; xs=np.r_[-L/2,-L/2+e*.12,-L/2+e*.45,-L/2+e,np.linspace(-L/2+.10*L,L/2-.10*L,9),L/2-e,L/2-e*.45,L/2-e*.12,L/2]; rs=np.r_[.90,.965,.992,1.,np.full(9,1.),1.,.992,.965,.90]; a=np.linspace(0,2*pi,nr+1); A,X=np.meshgrid(a,xs); g=groove(A,X/L); wv=.022*np.sin(A*3+seed+X*4)+.014*np.sin(A*5+seed*2-X*7); jag=lambda A_:.050*np.abs(np.sin(A_*2.5+seed))**.7+.075*np.maximum(0,np.sin(A_*1.5+1.1+seed))**2-.03
    R=r*rs[:,None]*(1+wv)*(1-.105*np.clip(g,0,1.3)); X2=X.copy()
    if broken: k=sm(L/2-.24,L/2,X); X2=X-k*(jag(A)*1.5+.012*np.sin(A*11)); R=R*(1+.02*k)
    P=np.stack([X2,R*np.cos(A),R*np.sin(A)],-1); I=[Part(P,col,'wood',(0,1),out=np.stack([0*X,np.cos(A),np.sin(A)],-1),den=den,paint=lambda c:(lambda a_,u:.61+grain(c,(3,30),.030)+.03*np.sin(a_*7+3*np.sin(u*6))-.30*np.clip(groove(a_,u),0,1.2)+.045*np.clip(groove(a_+.10,u)-groove(a_,u),0,1)+.06*sm(.488,.499,np.abs(u)))(np.arctan2(c.P[...,2],c.P[...,1]),c.P[...,0]/L))]
    for s in (-1,1):      # 단면
        bk=broken and s>0; b=np.linspace(0,2*pi,nr+1)*s; f=np.array([.905,.86,.80,.55,.28,0]); d=np.array([0,-.010,-.012,-.010,-.009,-.009]) if not bk else np.array([0,-.03,-.055,-.075,-.05,-.06]); B,F=np.meshgrid(b,f); D=np.repeat(d[:,None],nr+1,1); xx=s*(L/2+D); 
        if bk: xx=L/2-(jag(B)*1.5+.012*np.sin(B*11))*np.clip(F/.9,0,1)-.05*(1-F)+D*.8+.016*np.sin(B*3+F*9)*(F<.85)*(F>.1)
        Rr=r*F*(1+.022*np.sin(B*3+seed+xx*4)*(F>.7)); I.append(Part(np.stack([xx,Rr*np.cos(B),Rr*np.sin(B)],-1),wood_ if not bk else '#bd8660','wood',(0,1),out=np.stack([s*np.ones_like(B),0*B,0*B],-1),den=den*1.1,paint=(lambda c:(lambda h,b_:.63+.075*np.sin(h/r*26+.7*np.sin(b_*3+seed)+.5*np.sin(b_*5))*(h<r*.78)-.16*np.exp(-((h-r*.81)/(.05*r))**2)+.015*(plain(c)-.64)/.018)(np.hypot(c.P[...,1],c.P[...,2]),np.arctan2(c.P[...,2],c.P[...,1]))) if not bk else (lambda c:.56+grain(c,(2,14),.06)-.12*np.exp(-((np.hypot(c.P[...,1],c.P[...,2])-r*.8)/(.06*r))**2))))
    return I
RR=.0855      # 뗏목 통나무의 굵기(반지름), 사이 .172
def RLog(k): return Item('RLog'+'ABC'[k]).add(*blog(1.64 if k<2 else 1.02,RR,11+k*7,['#b8845c','#ae7a53','#b27e57'][k],k==2,den=.72))
def ropeloop(pts,r,seed=0,col=ROPC,nr=12,tw=None,**k):      # 세 가닥으로 꼰 굵은 밧줄
    p=np.array(pts,float); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; n=max(14,int(s[-1]/(r*.62))); u=np.linspace(0,s[-1],n); q=np.stack([CubicSpline(s,p[:,i])(u) for i in range(3)],-1); a=np.linspace(0,2*pi,nr+1); tw=tw or s[-1]/(r*6.4); ph=u/s[-1]*2*pi*tw/3*1.0; L=np.stack([np.stack([(r*(1+.17*np.cos(3*(a-f)))*.92)*np.cos(a),(r*(1+.17*np.cos(3*(a-f)))*.92)*np.sin(a)],-1) for f in ph])
    return Part(loft(q,L,k.pop('up',(1,.01,.02)),.5),col,'cloth',(0,1),paint=lambda c:(lambda w:.60+.20*w-.10*(w<-.55))(np.cos(3*(c.b*2*pi-np.interp(c.a*c.la,np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))],ph))))+.018*np.sin(c.a*c.la/r*9+c.b*30),**k)
def RRope():      # 통나무 하나를 넘어가는 밧줄(가로 z .172). 통나무 가운데가 y=0
    I=Item('RRope'); r=.0245; R=RR+r*.80; a=np.radians(np.linspace(-118,118,15)); w=.086/math.sin(math.radians(62)); return I.add(ropeloop([(0,R*math.cos(t),R*math.sin(t)*1.0) for t in a],r,den=.9))
def RBeam(): return Item('RBeam').add(beam((-.64,0,0),(.64,0,0),.105,.092,.020,'#a8744f',paint=wood(1.,5),den=.6))
def jagged(L,w,h,seed,ends=(1,1),col=None):      # 부러진 널. 긴 쪽 x
    q=N(700+seed); n=9; ys=np.linspace(-w/2,w/2,n); f=lambda s,on:[(s*(L/2-(q.uniform(0,.075) if on and i%2 else q.uniform(0,.018))),y) for i,y in enumerate(ys)]; o=f(1,ends[1])+f(-1,ends[0])[::-1]; g=sg.Polygon(o).buffer(.004).buffer(-.004); g=max(getattr(g,'geoms',[g]),key=lambda z:z.area)
    def pt(c): u=c.P[...,0]; v=c.P[...,1]; t=.62+.032*np.sin(v*150+2.2*np.sin(u*6+seed))+(plain(c)-.64)*1.4; g_=N(720+seed); [t.__isub__(.15*np.exp(-((v-g_.uniform(-.42,.42)*w-.005*np.sin(u*13+i))/.0026)**2)*np.exp(-((u-g_.uniform(-.4,.4)*L)/(g_.uniform(.1,.28)*L))**4)*(c.N[...,2]>.4)) for i in range(4)]; e=np.minimum(np.abs(u-L/2),np.abs(u+L/2)); t=t+.07*(e<.05)*(c.N[...,2]<.4); return np.where((np.hypot(np.abs(u)-L/2+.10,v-.2*w)<.008)&(c.N[...,2]>.4),.2,t)
    return board(g,h,.010,0,col or PLANK[seed%5],along='x',c=.010,paint=pt,back=True)
def flatb(I,ps,y=0): I.add(*[p.at(T(0,y,0)@T(rx=-90)) for p in ps]); return I
def RPlank(): return flatb(Item('RPlank'),jagged(.66,.190,.052,1,(1,1)))
def RPlankB(): return flatb(Item('RPlankB'),jagged(.48,.165,.050,2,(0,1)))
def RPatch(): return Item('RPatch').add(plank((0,0,0),1.0,.20,.060,7,'#cf9b72',ax='x',den=.7))
def ROar(k):      # 노: 손잡이가 -x 끝(ROar), 물갈퀴가 +x(ROarB, 자루가 길어지면 따로 옮김)
    if k: I=Item('ROarB'); o=poly([(.14,-.018),(.20,-.050),(.28,-.068),(.42,-.070),(.475,-.050),(.488,0),(.475,.050),(.42,.070),(.28,.068),(.20,.050),(.14,.018)],44); return I.add(slab(o,.024,(0,0,0),'#d3a06f','wood',.7,.007,cen=(.33,0),rings=3,back=True,paint=lambda c:.63+.035*np.sin(c.P[...,2]*170+2*np.sin(c.P[...,0]*11))+(plain(c)-.64)-.14*np.exp(-(c.P[...,2]/.005)**2)*(c.P[...,0]<.36)*sm(.40,.20,c.P[...,0])),ell((.215,0,0),(.055,.0215,.0205),'#c08c5e','wood',8,12,paint=w3))
    I=Item('ROar'); I.add(rod([(-.44,0,0),(-.415,0,0),(.0,.002,0),(.20,0,0)],[.0175,.0155,.0165,.0185],'#c08c5e',n=13,nr=12,paint=w3)); I.add(ell((-.440,0,0),(.022,.023,.023),'#c08c5e','wood',8,12,paint=w3))
    for x in (-.300,-.278,-.256): a=np.linspace(0,2*pi,17); I.add(Part(loft(np.stack([0*a+x,.0195*np.cos(a),.0195*np.sin(a)],-1),circ(.0098,7),(1,0,.01),0),ROPC,'cloth',(1,1),paint=lambda c:.60+.16*np.sin(c.a*2*pi*9+c.b*2*pi)))
    return I
def RLamp(k):      # 뗏목의 등불(받은 랜턴 그림): 몸과, 따로 밝아지는 불빛
    from gear1 import l2; L=l2(); G_=L.parts[4]; I=Item('RGlow' if k else 'RLamp'); I.parts=[G_] if k else [p for i,p in enumerate(L.parts) if i not in (4,5)]; return I
def RMast():      # 돛대와 활대. 바닥 y=0, 활대는 y=1.0 에서 x 쪽
    I=Item('RMast'); I.add(*pole(0,0,-.05,1.13,.031,31,'#a8744f',5)); I.add(rod([(-.385,1.0,.012),(-.2,1.002,.012),(.2,1.0,.012),(.385,.998,.012)],[.0205,.0215,.0215,.0200],'#a8744f',n=11,nr=11,paint=w3)); 
    for x in (-.385,.385): I.add(ell((x,1.0,.012),(.010,.0205,.0205),CUTC,'wood',7,11))
    for s in (-1,1): t=np.linspace(-.5,.5,9)*pi*1.25; I.add(ropeloop([(.044*math.sin(k)*s,1.0+.044*math.cos(k)*1.,.012+.038*math.cos(k*.8)) for k in t],.0095,3,nr=9))
    return I
def RSail():      # 바람에 부푼 천 돛. 활대(y=1.0)에 매달림, 산호색 띠와 바느질
    I=Item('RSail'); nu,nw=13,15; v=np.linspace(0,1,nu)[:,None]; u=np.linspace(-1,1,nw)[None]; w=.325*(1-.07*np.sin(v*pi))*(1-.05*(1-v)); y=.985-.645*v-.022*(1-u**2)*v**3+.012*np.cos(u*pi*2.5)*(1-v)**4; P=np.stack([w*u,y*np.ones_like(u),.020+.155*(1-u**2)*np.sin(v*pi)**.8*(1-.25*v)],-1); S,B=tone('#f6e9d0',.62,.4),tone('#e98474',.60,.4)
    def pt(c): b=c.P[...,1]; m=soft(.105-np.abs(b-.655),.004); x_=c.P[...,0]; st=lambda e:np.exp(-(e/.0022)**2)*((np.sin(x_*230)>-.2)); t=.66+(felt(.016)(c)-.64)+.03*np.sin(x_*34+b*9)*.6; t=t-.16*st(b-.655-.118)-.16*st(b-.655+.118)-.12*np.exp(-((b-.368)/.003)**2); return cat(t,m,S,B)
    return I.add(thick(P,.013,'#f6e9d0','cloth',back=.9,paint=pt))
def Perch():      # 숲길을 막은 쓰러진 통나무. 길이 x, 윗면 y=.245, 받친 돌들
    I=Item('Perch'); I.add(*[p.at(T(0,.122,0)@T(rx=25)) for p in blog(3.62,.121,41,'#ad7850',cr=16,nr=28,den=.62)]); q=N(5)
    for x,z,y,l,rz in ((-1.15,.10,.055,.13,58),(1.32,.09,.02,.12,120),(.62,-.07,.10,.10,85)): d=np.array([math.cos(math.radians(rz)),math.sin(math.radians(rz))*.55,.0]); I.add(*log_((x,.13+y,z),(x+d[0]*l,.13+y+d[1]*l,z+np.sign(z)*l*.7),.034))
    for x,z,s,sd in ((-1.30,.10,.115,1),(-1.12,-.12,.085,2),(.02,.12,.105,3),(.92,-.10,.10,4),(1.42,.11,.115,5)): I.add(rock_((x,.035,z),(s*1.15,s*.72,s*.9),sd))
    return I
def log_(a,b,r): 
    from yard import log; return log(a,b,r,'#a5714b',11)
# ── 바위: 위가 비스듬히 평평하고 둘레에 넓은 면, 모서리는 둥글게(그림 a_beach) ──
def rock_(c,R,seed,n1=5,col='#b8a09f',nu=15,nr=30,k=46.,tall=0.):
    q=N(800+seed); L=[]; a0=q.uniform(0,6.28); b0=q.uniform(-.5,.5); L.append((nrm(np.array([math.sin(b0)*.20,1.,math.cos(b0)*.20])),.74+tall*.10))
    for i in range(n1): a=a0+i/n1*2*pi+q.uniform(-.24,.24); e=math.radians(q.uniform(34,48)-tall*14); L.append((np.array([math.sin(a)*math.cos(e),math.sin(e),math.cos(a)*math.cos(e)]),q.uniform(.80,.92)))
    for i in range(7): a=a0+.45+i/7*2*pi+q.uniform(-.14,.14); e=math.radians(q.uniform(2,12)); L.append((np.array([math.sin(a)*math.cos(e),math.sin(e),math.cos(a)*math.cos(e)]),q.uniform(.90,1.)))
    L.append((np.array([0,-1.,0]),.8)); C0=A3(*c); RR_=np.array(R,float); tn=q.uniform(-1,1,len(L)); ny=np.array([nrm(n/RR_)[1] for n,d in L])
    def pt(p): D=nrm((p.P-C0)/RR_); S=np.stack([(D@n)/d for n,d in L]); i=np.argmax(S,0); m=np.sort(S,0); ed=m[-1]-m[-2]; h=(p.P[...,1]-C0[1])/RR_[1]; return .565+.115*ny[i]*(ny[i]>0)+.020*tn[i]+.045*np.exp(-(ed/.018)**2)*np.clip(p.N[...,1]+.7,0,1)-.06*sm(.25,-.35,h)+.016*fbm(p.P,1.1/RR_.max(),seed)+.010*fbm(p.P,15,seed+1)
    return ell(c,R,col,'clay',nu,nr,f=lambda D:facet(L,D,k),paint=pt)
def Rk(name,R,seed,up=.14,**k): return Item(name).add(rock_((0,R[1]*up,0),R,seed,**k))
# ── 야자수: 마디가 뚜렷하고 휜 줄기, 넓고 갈라진 잎 여섯 ──
def pleaf(L,W,seed,arc=88,lift=30,nu=36):      # 길이 +z, 홈이 양쪽에 두세 개
    q=N(850+seed); cuts=[(s,t+q.uniform(-.02,.02),d) for s,t,d in ((1,.47,.30),(1,.72,.34),(-1,.40,.26),(-1,.62,.34),(-1,.82,.30))]; t=np.sort(np.r_[np.linspace(0,1,nu-20),[c[1]+e for c in cuts for e in (-.004,.004,.022,.045)]]); t=np.clip(t,0,1); n=len(t); ang=np.radians(lift)-np.radians(arc)*t**1.25; d=np.stack([0*t,np.sin(ang),np.cos(ang)],-1); C=np.concatenate([[np.zeros(3)],np.cumsum((d[1:]+d[:-1])/2*np.diff(t)[:,None]*L,0)]); Nn=np.stack([0*t,np.cos(ang),-np.sin(ang)],-1)
    env=W/2*np.interp(t,[0,.06,.16,.30,.46,.62,.78,.90,.97,1.],[.10,.30,.66,.93,1.,.95,.76,.46,.18,.02]); hw={s:env.copy() for s in (1,-1)}
    for s,t0,dp in cuts: k=(t-t0); hw[s]=hw[s]*np.where(k>=0,1-dp*np.exp(-k/.075),1.)
    x=np.array([-1,-.78,-.42,-.09,0,.09,.42,.78,1.]); top=np.array([0,.58,.92,1.05,.92,1.05,.92,.58,0]); th=.030; T_=np.interp(t,[0,.1,.8,1],[1.1,1,.8,.35])*th; P=[]
    for i in range(n):
        r=[]; X=np.array([hw[1][i]*v if v>0 else hw[-1][i]*v for v in x]); bow=-.30*np.abs(X)**1.6/ (W/2)**.6
        for j in range(len(x)): r.append(C[i]+np.array([1,0,0])*X[j]+Nn[i]*(bow[j]+T_[i]*top[j]*.62))
        for j in range(len(x)-2,0,-1): r.append(C[i]+np.array([1,0,0])*X[j]*.985+Nn[i]*(bow[j]-T_[i]*top[j]*.40))
        r.append(r[0]); P.append(r)
    P=np.array(P); m=len(x); out=np.zeros(P.shape); out[:,1:m-1]=Nn[:,None]*1.; g1,g2=tone('#a3c86c',.50,.50),tone('#78a653',.52,.40)
    def pt(c): j=c.j; u=np.interp(j,np.arange(P.shape[1]),np.r_[x,x[-2:0:-1],x[0]]); up=(j<m-1); v=c.a; t_=.66-.05*np.abs(u)-.02*np.cos(u*9)+.16*np.exp(-(u/.050)**2)*up*sm(1.,.86,v)-.045*np.exp(-((np.abs((v*17+np.abs(u)*1.5)%1-.5)-.5)/.10)**2)*(np.abs(u)>.10)*up-.10*(~up)-.03*np.exp(-((np.abs(u)-.13)/.06)**2)*up; return cat(t_,np.clip(.18+.55*np.abs(u)**1.6+.30*(~up)+.18*sm(.55,1.,v),0,1),g1,g2)
    return Part(P,'#a3c86c','clay',(0,1),out=out,paint=pt,den=.62)
def PalmS():
    I=Item('PalmS'); path=spline([(0,-.06,0),(.012,.10,0),(.040,.45,0),(.105,.90,0),(.215,1.34,0),(.335,1.66,0)],53); t=np.linspace(0,1,53); n=6.0; f=(t*n)%1; r=np.interp(t,[0,.08,.25,.55,.85,1],[.215,.178,.158,.140,.124,.120])*(1+.050*np.sin(np.clip(f,0,1)*pi)**.7-.055*np.exp(-(np.minimum(f,1-f)/.045)**2)); I.add(Part(loft(path,circ(1,20)[None]*r[:,None,None],(0,0,1),.2),'#c18c60','wood',(0,1),den=.62,paint=lambda c:(lambda g:.60+.055*np.sin(g*pi)-.30*np.exp(-(np.minimum(g,1-g)/.030)**2)+.05*np.exp(-((g-.10)/.05)**2)+grain(c,(34,3),.028)-.07*sm(.10,.0,c.a))(((c.i-3)/52*n)%1)))
    x,y,z=.345,1.695,0; I.add(ell((x-.012,y-.050,z),(.150,.105,.150),'#b3794c','wood',9,16,paint=lambda c:.56+.10*c.N[...,1]+grain(c,(10,10),.03)))
    A=[(4,1.0,30,96),(66,.94,34,84),(122,1.0,28,90),(176,.90,40,74),(232,.98,30,90),(300,.96,32,88)]
    for k in range(2): I.add(pleaf(.86,.43,k).at(*[T(x,y+.012+.010*(i%2),z,0,a,0,s*(1. if k==0 else 1.))@T(0,.0,.035,e-32) for i,(a,s,e,b) in enumerate(A) if i%2==k]))
    I.add(ell((x,y+.030,z),(.060,.030,.060),'#93bd62','clay',7,12)); return I
# ── 덤불: 겹겹이 드리운 잎 조각. 흰빛으로 굽고 심을 때 색을 곱함 ──
def BushF():
    I=Item('BushF'); R,H=.36,.56; col='#dfe3d6'; prof=lambda p:(R*np.sin(np.minimum(p,pi/2+.15))**.86*np.where(p>1.75,1.-.16*(p-1.75),1.),H*(.46+.54*np.cos(p))+.045*np.exp(-(p/.30)**2))      # p: 0 꼭대기 → 2.2 바닥
    rows=[(.0,.62,5),(.36,.98,8),(.74,1.34,10),(1.10,1.70,11),(1.46,2.06,11),(1.84,2.30,10)]
    for k,(p0,p1,n) in enumerate(rows):
        na=n*5; a=np.linspace(0,2*pi,na+1); ph=k*1.9+.4; lob=np.abs(np.cos((a*n+ph)/2))**.50; tt=np.array([0,.36,.66,.88,1.]); P=[]
        for t in tt: p=p0+(p1-p0)*t*(1-.42*(1-lob)*sm(.25,1.,t)); r,y=prof(p); o=1+(.085*t**1.4+.060*lob*np.sin(min(t,.92)*pi*.62))*(1.25 if k==0 else 1); P.append(np.stack([r*o*np.sin(a),y+0*a,r*o*np.cos(a)],-1))
        e=P[-1]; c0=np.array([0,1,0])*e[:,1:2]; P.append(c0+(e-c0)*[.965,1,.965]-np.array([0,.030,0])); P.append(c0+(e-c0)*[.83,1,.83]+np.array([0,.004,0])); P=np.array(P); I.add(Part(P,col,'clay',(0,1),out=P-np.array([0,H*.42,0]),den=.55,paint=lambda c,p=ph,n=n:(lambda v,l:.575+.12*np.clip(c.N[...,1],-.6,1)+.12*sm(.2,.9,v)-.20*np.exp(-(l/.17)**2)*sm(.35,.8,v)-.22*sm(.36,.0,v)*(1 if n>5 else 0)+.015*(plain(c)-.64)/.018)(np.clip(c.i/4,0,1),np.abs(np.cos((np.arctan2(c.P[...,0],c.P[...,2])*n+p)/2)))))
    return I
def FPost(): return Item('FPost').add(*pole(0,0,-.05,.46,.083,3,'#a9704a',6,den=.8),ropeloop([(.090*math.cos(t),.335+.012*t/(2*pi),.090*math.sin(t)) for t in np.linspace(0,2*pi,17)],.0175,1,up=(0,1,.01),nr=9))
def FRope(): x=np.linspace(0,1,11); return Item('FRope').add(ropeloop(np.stack([x,.340-.150*(1-(2*x-1)**2),0*x],-1),.0185,2,up=(0,0,1),nr=9,tw=24,den=.6))
def Sign2():      # 널 세 장을 댄 팻말. 앞 +z, 글은 (0, .66)
    I=Item('Sign2'); I.add(beam((0,-.08,0),(.004,.99,0),.105,.090,.020,'#a9734a',up=(0,0.0001,1),mid=5,paint=wood(1.,5))); q=N(2)
    for i,(y,h,x,w,c) in enumerate(((.835,.176,.004,.78,'#c58f63'),(.655,.184,-.006,.80,'#bd865a'),(.480,.170,.006,.77,'#c89467'))):
        o=np.array(sg.box(-w/2,-h/2,w/2,h/2).buffer(-.022).buffer(.022,quad_segs=3).segmentize(.085).exterior.coords)[:-1]; o=o+np.stack([.007*np.sin(o[:,1]*46+i*2),.0045*np.sin(o[:,0]*15+i)],-1); M=T(x,y,0,rz=(-1.6,.5,1.8)[i])
        for p in board(sg.Polygon(o),.050,.012,.072,c,along='x',c=.012,back=True,paint=lambda k,i=i:.63+.034*np.sin(k.P[...,1]*150+2.4*np.sin(k.P[...,0]*5+i))+(plain(k)-.64)*1.2-.15*np.exp(-((k.P[...,1]-.02-.010*np.sin(k.P[...,0]*8+i))/.0026)**2)*np.exp(-((k.P[...,0]-.2*(1-i))/.17)**4)*(k.N[...,2]>.4)): p.at(*[M@m for m in p.M]); I.add(p)
        for u in (-.030,.030): I.add(ell((x+u,y,.100),(.0085,.0085,.005),'#7a6458','metal',5,9))
    return I
def shell(f,n,w,y=0.,M=None): I=named(f(),n); (M is not None) and [p.at(*[M@m for m in p.M]) for p in I.parts]; I=fitw(I,w); b=np.concatenate([xf(m,p.P.reshape(-1,3)) for p in I.parts for m in p.M]); return lift(I,-b[:,1].min()+y)
def Fish(f,n,w): return shell(f,n,w)
def CrateF():      # 생선이 담긴 상자(열 마리 한 묶음)
    I=crate('CrateF',.34,.20,.27,False,3,True); q=N(12)
    for i,(f,x,z,y,ry,rx) in enumerate(((F11,-.060,.040,.120,12,72),(F17,.050,.045,.125,-16,70),(F2,-.02,-.055,.130,168,-74),(F11,.060,-.040,.150,200,-70),(F17,-.075,-.030,.160,24,80),(F2,.03,.020,.178,-30,82))):
        G_=fitw(f(),.190); M=T(x,y+.030,z,0,ry,0)@T(rx=rx)@T(0,-.045,0); I.add(*[p.at(*[M@m for m in p.M]) for p in G_.parts])
    for p in I.parts[-1:]: pass
    return I
SHORE=[Dock,lambda:RLog(0),lambda:RLog(1),lambda:RLog(2),RRope,RBeam,RPlank,RPlankB,RPatch,lambda:ROar(0),lambda:ROar(1),lambda:RLamp(0),lambda:RLamp(1),RMast,RSail,Perch,PalmS,BushF,lambda:Rk('Rk1',(.60,.62,.53),1),lambda:Rk('Rk2',(.40,.96,.37),2,tall=1.,up=.2),lambda:Rk('Rk3',(.31,.32,.27),7),lambda:Rk('Rk4',(.150,.150,.125),5,nu=10,nr=20),FPost,FRope,Sign2,lambda:barrel('Barrel',True),lambda:Bottle().add(lathe([(0,.003),(.044,.003),(.050,.006),(.044,.0095),(0,.0095)],nr=22,col='#d3e6e2',kind='clay')),Cork,Crab,lambda:shell(F7,'ShellA',.20,M=T(rx=12)@T(rz=74)),lambda:shell(F8,'ShellB',.19),lambda:shell(F10,'ShellC',.14),lambda:shell(F15,'Star',.15),lambda:Fish(F2,'Fish0',.24),lambda:Fish(F17,'Fish1',.26),lambda:Fish(F11,'Fish2',.25),lambda:crate('Crate',.33,.33,.33)]; ICON=[CrateF]
if __name__=='__main__':
    n=sys.argv[1].split(',') if len(sys.argv)>1 else None; L=[f() for f in SHORE+(ICON if n else [])]
    if n: L=[i for i in L if i.name in n]; bake(L,'fine_test',2048,2048,den=560)
    else: [dens(i,1.5) for i in L if i.name in ('ShellA','ShellB','ShellC','Star','Crab','Cork','Fish0','Fish1','Fish2')]; bake(L,'fine_shore',2048,2048,den=430)
