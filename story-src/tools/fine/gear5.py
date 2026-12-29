# 곰의 창고와 집 짓는 물건 (받은 그림 17, 2026-12-29). 가운데 바닥 = (0,0,0), 앞 = +z. python3 gear5.py [이름,이름] → co/data/fine_two.json, co/img/fine_two.webp
from yard import *; from yard import log as log_
HONEY='#dfb688'; POST='#c1906a'; DOORC='#c28f66'; SIGNC='#dfb68a'; STRAW='#efcb76'; STONE='#b39c95'; BACK='#7a5238'; ARC_='#b98660'; BRASS='#cda658'; DARK='#4a3226'; w5=wood(1.,5); Q17=(1.33,.83)
HOLES=[['s',.300,-.470,.655,30],['t',.215,.165,.700,60],['o',.320,.480,.655,0],['o',.190,-.155,.720,0],['t',.370,-.360,.235,30],['s',.180,.360,.240,60]]; SPLIT=.54      # js/shapes.js 의 HOLES 와 같음. 앞벽은 문을 가운데 두고 둘로 갈라짐
rc=lambda x0,y0,x1,y1:sg.box(x0,y0,x1,y1)
def shp(k,s,x=0,y=0,a=0,g=0.,c=.012):      # □△○ 하나. s 한 변(지름), a 반시계로 돈 각, g 넓히는 폭
    p=sg.Point(0,0).buffer(s/2,quad_segs=14) if k=='o' else sg.box(-s/2,-s/2,s/2,s/2) if k=='s' else sg.Polygon([(s/math.sqrt(3)*math.cos(q),s/math.sqrt(3)*math.sin(q)) for q in np.radians([90,210,330])]); p=p.buffer(-c).buffer(c,quad_segs=4) if k!='o' else p; return sa.translate(sa.rotate(p.buffer(g,quad_segs=4),a,origin=(0,0)),x,y)
# ── 지붕의 곡선: 안쪽 활 모양 (그림의 앞모습에서 잼) ──
AP=[(0,2.110),(.283,2.052),(.519,1.930),(.779,1.712),(1.086,1.432),(1.40,1.140),(1.62,.935)]; _t=np.array([(-x,y) for x,y in AP[:0:-1]]+AP); _c=CubicSpline(np.arange(len(_t)),_t); _q=_c(np.linspace(0,len(_t)-1,801)); _s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(_q,axis=0),axis=1))]; _s-=_s[400]; SMAX=_s[-1]
def arch(s): s=np.asarray(s,float); return np.stack([np.interp(s,_s,_q[:,0]),np.interp(s,_s,_q[:,1])],-1)
def archn(s): d=arch(np.asarray(s)+.02)-arch(np.asarray(s)-.02); d/=np.maximum(np.linalg.norm(d,axis=-1,keepdims=True),1e-9); return np.stack([-d[...,1],d[...,0]],-1)
def gable(m=0.): s=np.linspace(-SMAX,SMAX,61); return sg.Polygon([tuple(p) for p in arch(s)-archn(s)*m]+[(1.9,0),(-1.9,0)])
ZR=1.10
def thatch(s1,s0,th,tn,seed,both=False,last=False):      # 이엉 한 겹: s0(위, 가려짐)에서 s1(아래 끝)까지. th 두께, tn 아래 끝의 두께. 다발마다 끝이 둥글고 도톰함
    r=np.random.default_rng(seed); e=[-ZR,-ZR+r.uniform(.10,.13)]
    while e[-1]<ZR-.24: e.append(e[-1]+r.uniform(.13,.30))
    e[-1]=ZR-r.uniform(.10,.13); e.append(ZR); L=r.uniform(-.034,.036,len(e)-1); L[1::2]-=.016; zs=[]; w=[]; gr=[]; bm=[]
    for i,(a,b) in enumerate(zip(e,e[1:])):
        for u in (.0,.06,.16,.32,.5,.68,.84,.94): zs.append(a+(b-a)*u); q=2*u-1; w.append(L[i]-.060*abs(q)**3.2-(.020 if u==0 else 0)); gr.append(1. if u==0 else .42 if u in (.06,.94) else 0); bm.append((1-q*q)*min(1,(b-a)/.2))
    zs.append(ZR); w.append(L[-1]-.06); gr.append(0); bm.append(0); zs,w,gr,bm=map(np.array,(zs,w,gr,bm)); R=min(.145,th*.62); cap=np.radians([0,14,28,42,56,72,90]); m_=(zs>-ZR+R)&(zs<ZR-R)
    zc=np.r_[-ZR+R-R*np.sin(cap[::-1]),zs[m_],ZR-R+R*np.sin(cap)]; f_=lambda V:np.interp(zc,zs,V); dw,dg,db=f_(w),f_(gr),f_(bm); dc=np.r_[-(1-np.cos(cap[::-1]))*R,np.zeros(int(m_.sum())),-(1-np.cos(cap))*R]; nc=len(cap); far=np.zeros(len(zc),bool); far[[0,-1]]=True; zc=np.r_[zc[0],zc,zc[-1]]; dw=np.r_[dw[0],dw,dw[-1]]; dg=np.r_[0,dg,0]; db=np.r_[0,db,0]; dc=np.r_[dc[0],dc,dc[-1]]; far=np.zeros(len(zc),bool); far[[0,-1]]=True
    T0=np.array([0,.20,.38,.52,.64,.74,.83,.90,.95]); rows=[]; lay=lambda t:th+(tn-th)*t+.010*np.sin(zc*2.7+seed); ro=.062 if not last else .115; A=np.radians([0,20,40,58,75,90])
    for t in T0: rows.append((s0+(s1-s0-ro)*t,lay(t)+.020*db*sm(.30,.95,t),dw*sm(.25,1,t),dg*sm(.42,1,t)))
    for a in A: rows.append((s1-ro+ro*np.sin(a),lay(1.)+.020*db-ro+ro*np.cos(a),dw-.018*(1-np.cos(a)),dg*(1.+.5*np.sin(a))))
    if last: rows+=[(s1-.008,np.full(len(zc),.050),dw-.02,dg),(s1-.035,np.full(len(zc),.012),dw-.02,dg*.5),(s1-.09,np.zeros(len(zc)),dw*.5,dg*0),(s1-.30,np.full(len(zc),-.004),dw*0,dg*0)]
    else: rows+=[(s1-.016,np.full(len(zc),tn-.12),dw-.02,dg)]
    def build(sgn,rows):
        P=[]
        for s_,d,w_r,g in rows: S=sgn*np.minimum(s_+w_r,SMAX+.03); dd=np.where(far,-.002,np.maximum(d+dc,.0)-.024*g); c=arch(S); n=archn(S); P.append(np.stack([c[:,0]+n[:,0]*dd,c[:,1]+n[:,1]*dd,zc],-1))
        return np.array(P)
    def straw(c):      # 지푸라기 결: 아래로 흐르는 줄, 다발 사이의 골
        z=c.P[...,2]; q=np.random.default_rng(seed+c.id); u=np.interp(z,zc,dg); v=.63+.030*np.sin(z*31+2*np.sin(c.a*5+z*7))+.018*np.sin(z*83+c.a*6)-.16*u*sm(.35,.9,c.a)
        for i in range(34): z0=q.uniform(-ZR,ZR); a0=q.uniform(0,.85); l=q.uniform(.08,.30); k=q.uniform(.06,.14); v=v-k*np.exp(-((z-z0-.012*np.sin(c.a*14+i))/.0055)**2)*sm(a0,a0+.05,c.a)*(1-sm(a0+l,a0+l+.08,c.a))
        return v
    o=[]
    for sg_ in ((1,) if both else (1,-1)):
        P=build(sg_,rows)
        if both: P=np.concatenate([build(-1,rows[1:])[::-1],P])
        o.append(Part(P,STRAW,'cloth',(0,0),paint=(lambda c,f=straw:f(c)) if not both else both_(straw),out=(P-np.array([0,1.45,0]))*np.array([1,1,0]),den=.62))
    return o
def both_(f):
    def g(c): a=c.a; c.a=np.abs(a*2-1); v=f(c); c.a=a; return v
    return g
def post_(x,z,y0,y1,w=.25,d=.21,col=POST,**k): return beam((x,y0,z),(x,y1,z),w,d,.034,col,up=(0,0,1),mid=3,paint=w5,**k)
def facet(N,D,k=9.):      # 깎은 돌: 면(방향, 거리)들로 둘러싼 모양의 반지름. 모서리는 부드럽게
    v=np.stack([np.maximum(D@n,1e-3)/d for n,d in N]); return 1/(np.log(np.exp(k*v).sum(0))/k)
def stonef(x,z,w=.47,h=.335,d=.43,seed=0):      # 각진 주춧돌(위가 조금 좁음), 면이 살짝 깎임
    q=np.random.default_rng(seed); N=[]
    for a in ([1,.16,0],[-1,.16,0],[0,.14,1],[0,.14,-1],[0,1,0],[0,-1,0]): n=np.array(a,float)+q.normal(0,.035,3); N.append((n/np.linalg.norm(n),1.))
    for sx in (1,-1):
        for sz in (1,-1): n=np.array([sx,.25+q.uniform(-.15,.35),sz],float)+q.normal(0,.18,3); N.append((n/np.linalg.norm(n),q.uniform(1.19,1.27)))
    for _ in range(5): n=q.normal(0,1,3); n[1]=abs(n[1])*.7; n/=np.linalg.norm(n); N.append((n,q.uniform(1.12,1.22)*max(1.,np.abs(n).sum()*.72)))
    def pt(c): n=gaussian_filter(np.random.default_rng(seed+3).standard_normal(c.a.shape),8,mode='wrap'); n/=n.std(); return .61+.030*n+.11*np.clip(c.N[...,1],0,1)
    return ell((x,h*.46,z),(w/2,h*.54,d/2),STONE,'clay',18,34,f=lambda D:facet(N,D),paint=pt)
def HBase():
    I=Item('HBase'); X,Z=Q17; I.add(*[stonef(s*(X+.045),q*(Z+.02),seed=3+int(s)+2*int(q)) for s in (1,-1) for q in (1,-1)])
    for q in (1,-1): I.add(beam((-X-.10,.068,q*(Z+.045)),(X+.10,.068,q*(Z+.045)),.13,.105,.022,POST,paint=w5,mid=5))
    for s in (1,-1): I.add(beam((s*(X+.06),.066,-Z),(s*(X+.06),.066,Z),.13,.100,.022,POST,paint=w5,mid=3))
    I.add(beam((-.575,.074,Z+.115),(.575,.074,Z+.115),.085,.100,.022,POST,paint=w5,mid=3)); R=np.linspace(-X,X,9)
    for a,b in zip(R,R[1:]): I.add(beam(((a+b)/2,.092,-Z),((a+b)/2,.092,Z),b-a-.010,.030,.008,HONEY,up=(0,1,0),paint=w5,den=.6))
    return I
def archbeam(z,w=.15,h=.125,col=ARC_): s=np.linspace(-SMAX+.02,SMAX-.02,45); c=arch(s)-archn(s)*h*.5; return Part(loft(np.c_[c,np.full(len(s),z)],rrect(h,w,.030),(0,0,1),.25),col,'wood',(0,1),paint=w5,den=.8)
YH=(1.215,1.385)      # 앞을 가로지르는 들보의 높이
def HFrame():
    I=Item('HFrame'); X,Z=Q17; x=X+.040
    for q in (1,-1):
        I.add(*[post_(s*x,q*Z,.10,1.30) for s in (1,-1)]); I.add(beam((-X-.02,sum(YH)/2,q*Z),(X+.02,sum(YH)/2,q*Z),.17,YH[1]-YH[0],.030,POST,paint=w5,mid=5)); I.add(archbeam(q*(Z+.065)))
        g=gable(.10).intersection(rc(-1.6,YH[1]-.02,1.6,3)); I.add(*[p.at(np.eye(4) if q>0 else T(ry=180)) for p in planks(g,.232,.07,'y',z=Z-.012,seed=4,col=HONEY,r=.014,paint=wood(.9,3),den=.7)+[back(g,Z-.035)]])
        top=rc(-1.25,1.045 if q>0 else .10,1.25,YH[0]+.02)
        if q>0: I.add(*planks(top,[1.045,1.24],.068,'x',z=Z,seed=8,col=HONEY,paint=w5,den=.8),back(rc(-1.26,1.0,1.26,1.25),Z-.030))
    for s in (1,-1): I.add(beam((s*x,1.20,-Z),(s*x,1.20,Z),.17,.13,.028,POST,paint=w5,mid=3))
    for s in (1,-1): I.add(beam((s*.492,.12,Z+.045),(s*.492,1.075,Z+.045),.105,.120,.022,POST,up=(0,0,1),paint=w5,mid=3))
    I.add(beam((-.600,1.110,Z+.062),(.600,1.110,Z+.062),.150,.122,.026,POST,paint=w5,mid=4))
    # 빈 간판: 널 셋
    for i,(y0,y1,x0,x1) in enumerate(((1.222,1.366,-.568,.565),(1.362,1.506,-.582,.578),(1.502,1.646,-.566,.572))): I.add(*board(rc(x0,y0,x1,y1),.075,.024,Z+.185,np.clip(hexc(SIGNC)*(1+.03*(i-1)),0,255),along='x',c=.026,paint=wood(.9,4)))
    I.add(*[box((s*.40,1.43,Z+.115),(.10,.30,.10),.016,POST,ax=1,paint=w5) for s in (1,-1)])
    return I
def back(p,z): return board(p,.004,.001,z,BACK,'clay',c=0,h=.3,den=.15)[0]
def halves(hole):      # 앞벽: 문 양옆의 두 폭. 널은 가로
    P=[]; h=[shp(k,s,x+math.copysign(SPLIT,x),y,a,.004) for k,s,x,y,a in HOLES]
    for s in (1,-1):
        p=rc(*sorted((s*.540,s*1.245))[:1],.0,sorted((s*.540,s*1.245))[1],.925)
        if hole:
            for q in h: p=p.difference(q)
        P+=planks(p,[0,.232,.464,.696,.925],.068,'x',col=HONEY,seed=12+s,paint=w5)
    return P
def HFront(): return Item('HFront').add(*halves(0))
def HMend(): return Item('HMend').add(*halves(1))
def wallside(s):
    c=(0,.665); p=rc(-.74,.105,.74,1.20).difference(sg.Point(*c).buffer(.150,quad_segs=10)); M=T(s*1.33,0,0,ry=90*s); L=planks(p,[.105,.324,.543,.762,.981,1.20],.068,'x',col=HONEY,seed=20+s,paint=w5,den=.8)+[back(p,-.024)]; a=np.linspace(0,2*pi,41); L.append(Part(loft(np.stack([c[0]+.178*np.cos(a),c[1]+.178*np.sin(a),np.full(41,.040)],-1),rrect(.072,.092,.026),(0,0,1),0,True),POST,'wood',(1,1),paint=w5)); L.append(slab(circ(.160,24),.01,(c[0],c[1],-.02),DARK,'clay',.5,cen=(0,0),rings=1,plane='xy',back=False,ao=0)); return [q.at(M) for q in L]
def HSideL(): return Item('HSideL').add(*wallside(-1))
def HSideR(): return Item('HSideR').add(*wallside(1))
def HBack(): p=rc(-1.25,.105,1.25,1.22); return Item('HBack').add(*[q.at(T(0,0,-.83,ry=180)) for q in planks(p,[.105,.328,.551,.774,.997,1.22],.068,'x',col=HONEY,seed=31,paint=w5,den=.6)+[back(p,-.024)]])
def HRoof(): return Item('HRoof').add(*thatch(SMAX+.0,SMAX-1.05,.205,.245,5,last=True),*thatch(SMAX*.735,SMAX*.735-.85,.245,.305,9),*thatch(SMAX*.455,0,.300,.350,14,both=True))
def knob(x,y,z): return [lathe([(0,0),(.018,0),(.018,.008),(.011,.016),(.012,.026),(.026,.034),(.034,.048),(.034,.060),(.024,.074),(0,.080)],nr=18,col=BRASS,kind='metal',round_=22).at(T(x,y,z,rx=90))]
def leaf(s):      # 문 한 짝: 경첩이 x=0, s 쪽으로 .44
    p=rc(*sorted((s*.004,s*.436))[:1],.012,sorted((s*.004,s*.436))[1],.932); return planks(p,.108,.058,'y',col=DOORC,seed=40+s,paint=wood(1.1,4),r=.012,back=True)+knob(s*.372,.455,.029)
def DoorL(): return Item('DoorL').add(*leaf(1))
def DoorR(): return Item('DoorR').add(*leaf(-1))
def Door(): I=Item('Door').add(*leaf(1)); return I.add(*[q.at(*[T(.88)@m for m in q.M]) for q in leaf(-1)])
def Panel(): return Item('Panel').add(*planks(rc(-.705,0,.705,.92),.235,.068,'y',col='#e2b57e',seed=2,paint=wood(.9,4),r=.012,back=True))
def bit(i):
    k,s,*_=HOLES[i]; I=Item(f'Bit{i}'); z0,z1=-.030,.052
    if k=='o':      # 통나무 조각: 껍질과 나이테
        r=s/2; f=lambda c:.62-.20*np.exp(-((np.sin(np.arctan2(c.P[...,1],c.P[...,0])*9+1)+1)/.10)**2)+grain(c,(3,20),.03); I.add(Part(np.stack([np.stack([np.cos(a)*q,np.sin(a)*q,np.full(a.shape,z)],-1) for a in [np.linspace(0,2*pi,41)] for q,z in ((r*.98,z0),(r,z0+.01),(r,z1-.018),(r*.985,z1-.006),(r*.95,z1),(r*.90,z1-.001),(r*.875,z1-.006))]),'#9a6a4a','wood',(0,1),paint=f)); I.add(slab(circ(r*.885,36),.010,(0,0,z1-.008),'#eed2a6','wood',.5,cen=(0,0),rings=3,back=False,plane='xy',paint=lambda c:.66+.045*np.sin(np.hypot(c.P[...,0]-.01,c.P[...,1])*(7.5/r)*2.6)+(plain(c)-.64))); return I
    return I.add(*board(shp(k,s,0,0,0,-.003,.016),z1-z0,.016,(z0+z1)/2,'#c08552' if k=='s' else '#efcf98',along='x',c=0,paint=wood(1.,3),h=.03))
def Nail(): return Item('Nail').add(lathe([(0,0),(.005,.003),(.012,.020),(.021,.040),(.030,.060),(.0335,.069),(.035,.078),(.035,.12),(.035,.17),(.035,.222),(.037,.230),(.042,.236)],nr=22,col='#a9abb2',kind='metal'),lathe([(.0,.232),(.066,.232),(.074,.234),(.080,.239),(.083,.247),(.083,.262),(.080,.271),(.074,.277),(.064,.280),(.03,.281),(0,.281)],nr=28,col='#a9abb2',kind='metal'))
def Saw():
    I=Item('Saw'); L=[(-.150,.172),(-.150,.062)]; n=9; x0,x1=-.135,.262
    for i in range(n): a=x0+(x1-x0)*i/n; d=(x1-x0)/n; L+=[(a,.058-.010*i/n),(a+d*.30,.030-.010*i/n),(a+d*.62,.030-.010*i/n)]
    L+=[(.268,.052),(.268,.100),(.255,.112)]; I.add(*board(sg.Polygon(L),.016,.005,0,'#a3a8b2','metal',along='x',c=.004,h=.02,back=True,paint=lambda c:.62+grain(c,(2,50),.02)))
    o=sg.Polygon([tuple(p) for p in poly([(-.130,.020),(-.120,.110),(-.150,.205),(-.215,.222),(-.262,.196),(-.268,.150),(-.258,.100),(-.272,.045),(-.240,.012),(-.180,.006)],60)]).difference(sg.Polygon([tuple(p) for p in poly([(-.170,.060),(-.172,.120),(-.195,.168),(-.222,.160),(-.222,.110),(-.226,.066),(-.200,.048)],40)])); I.add(*board(o,.052,.020,0,'#c4784e',along='y',c=0,h=.02,back=True,paint=wood(.9,3)))
    I.add(*[ell((x,y,z),(.010,.010,.006),'#d8d3c6','metal',6,12) for x,y in ((-.138,.150),(-.136,.095)) for z in (.028,-.028)]); return I
ALL=[HBase,HFrame,HSideL,HSideR,HBack,HRoof,HFront,HMend,Door,DoorL,DoorR,Panel,Nail,Saw]+[(lambda i=i:bit(i)) for i in range(6)]
def PlankB():      # 다리에 놓는 널(받은 그림 25): 골이 두 줄 난 두툼한 널. 가운데가 (0,0,0), 길이가 z
    I=Item('PlankB'); q=np.random.default_rng(3)
    for i in range(3): I.add(*[p.at(T(ry=90)@T(0,0,(i-1)*.077)@T(rx=-90)) for p in board(rc(-.47+q.uniform(-.004,.006),-.0385,.47+q.uniform(-.006,.004),.0385),.076,.014,0,np.clip(hexc('#a87a5a')*q.uniform(.95,1.05),0,255),along='x',c=.004,lo=1,paint=wood(1.15,7),edge=wood(1.,4),back=True)])
    return I
SHED=[HBase,HFrame,HSideL,HSideR,HBack,HRoof,HFront,HMend,DoorL,DoorR]+[(lambda i=i:bit(i)) for i in range(6)]; TOOL=[Door,Panel,Nail,Saw,PlankB]      # 창고는 2·3챕터에서만, 물건은 맷돌이 있는 모든 챕터에서
if __name__=='__main__':
    N=sys.argv[1].split(',') if len(sys.argv)>1 else None
    if N: bake([i for i in [f() for f in ALL] if i.name in N],'fine_test',2048,2048,den=300)
    else: bake([f() for f in SHED],'fine_shed',2048,2048,den=300); bake([f() for f in TOOL],'fine_tool',1024,1024,den=300)
