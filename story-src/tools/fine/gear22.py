# 캠핑장 새 놀이의 물건(2026-12-30). 앞 = +z(카메라 쪽), 바닥 y=0. python3 gear22.py [이름,이름] → fine_test. 게임에는 play_all.py 가 fine_play 에 함께 구움
from gear21 import *
WOODS=['#d9a06a','#cf935e','#e0ac78','#c98d5a']
# ── 다리와 떠 있는 팻말 ──
def BrPk():      # 다리 널빤지 한 장(길이 x)
    I=Item('BrPk'); I.add(beam((-.44,.012,0),(.44,.012,0),.168,.034,.011,PLK,paint=w_(6))); [I.add(coil((s*.385,.012,0),.088,.0085,1.6,(1,0,0),pitch=.018).at(np.diag([1,.24,1,1])@np.eye(4)) if False else ell((s*.385,.032,z),(.011,.007,.011),'#8d7a70','metal',5,9)) for s in (-1,1) for z in (-.045,.045)]; return I
def BrPo(): I=Item('BrPo'); I.add(post(0,0,-.55,.300,.036,LOG),coil((0,.222,0),.036,.0085,2.4,(0,1,0))); return I
def FloatS():      # 바다에 떠서 다음 섬을 알려 주는 팻말
    I=Item('FloatS'); [I.add(log((-.30+.012*(i%2),.035,z),(.30-.014*(i%3),.035,z),.052,[LOG,'#b57a4d'][i%2],12)) for i,z in enumerate((-.105,0,.105))]; [I.add(coil((x,.035,z),.052,.0085,1.7,(1,0,0))) for x in (-.20,.20) for z in (-.105,0,.105)]
    I.add(post(0,-.02,.05,.66,.030,BRK)); o=rrect(.74,.34,.045,5); I.add(slab(o,.036,(0,.505,.024),'#e2ab74','wood',.45,cen=(0,0),rings=5,plane='xy',paint=lambda c:.68+.045*np.sin(c.P[...,1]*105+4*np.sin(c.P[...,0]*6))+(plain(c)-.64))); I.add([ell((s*.325,.505+t*.12,.044),(.010,.010,.006),'#8d7a70','metal',5,9) for s in (-1,1) for t in (-1,1)]); I.add(floatb(.34,.115,.10,1.0,'#e2574e','#fbf0dc')); return I
# ── 볼링 ──
LW,LZ0,LZ1=.37,-1.46,1.60      # 레인의 반너비, 뒤(핀 쪽)와 앞(서는 쪽)
def Lane():
    I=Item('Lane'); q=np.random.default_rng(4)
    def pt(c):      # 레인에 그린 세모 화살표와 서는 금
        t=.70+.035*np.sin(c.P[...,2]*3+c.P[...,0]*60+c.id)+grain(c,(2.,70),.020)+(plain(c)-.64)*.8; x,z=c.P[...,0],c.P[...,2]; m=np.zeros_like(x)
        for ax,az in ((0,.12),(-.17,.34),(.17,.34)): u=(z-az); m=np.maximum(m,soft(np.minimum(.048-np.abs(x-ax)-.0*u,np.minimum(u+.055,.052-u))-.0,.004)*soft((.052-u)*.46+.0-(.048-(.048-np.abs(x-ax)))+0*u,.004)) if False else np.maximum(m,soft(np.minimum(.055-u,(u+.055)*.50-np.abs(x-ax)),.004))
        f=np.abs(z-1.335)<.014; a=ramp(t-(.62*(1-c.ao)**1.15),tone(['#e3b27e','#dba672','#e8bc8b'][c.id%3],.6,.55)); b=tone_('#e2574e',c,t); d=tone_('#fbf0dc',c,t); a=a*(1-m[...,None])+b*m[...,None]; return a*(1-f[...,None])+d*f[...,None]
    n=5; w=2*LW/n
    for i in range(n): x=-LW+w*(i+.5); I.add(beam((x,.012,LZ0),(x,.012,LZ1),w-.006,.030,.007,'#e3b27e',up=(0,1,0),paint=pt,mid=8,den=.9))
    for s in (-1,1): I.add(log((s*(LW+.050),.052,LZ0-.02),(s*(LW+.050),.052,LZ1-.02),.052,'#b57a4d',14)); [I.add(coil((s*(LW+.050),.052,z),.052,.0095,1.8,(0,0,1))) for z in (-1.0,.1,1.2)]
    return I
def tone_(h,c,t): return ramp(t-(.62*(1-c.ao)**1.15),tone(h,.6,.5))
def Pin():      # 통나무 핀: 아래는 나무껍질, 위는 크림색에 빨간 띠
    I=Item('Pin'); pr=[(.0,.0),(.030,.0),(.034,.004),(.041,.035),(.0475,.075),(.0485,.100),(.044,.130),(.033,.165),(.0255,.190),(.0245,.205),(.0285,.226),(.0310,.246),(.0275,.266),(.016,.279),(0,.283)]
    def pt(c):
        y=c.P[...,1]; t=.68+(plain(c)-.64)+.03*np.sin(y*150+3*np.sin(np.arctan2(c.P[...,0],c.P[...,2])*2)); a=tone_('#fbeccb',c,t+.04); w=tone_('#c98d5a',c,t-.02); r=tone_('#e2574e',c,t); k=soft(.060+.004*np.sin(np.arctan2(c.P[...,0],c.P[...,2])*5)-y,.0025)[...,None]; a=a*(1-k)+w*k
        for y0 in (.182,.202): m=soft(.0062-np.abs(y-y0),.0018)[...,None]; a=a*(1-m)+r*m
        return a
    I.add(lathe(pr,nr=16,col=CR,kind='wood',round_=20,paint=pt)); return I
def Cone(R=.098):      # 솔방울: 어긋나게 겹친 비늘
    I=Item('Cone'); I.add(ell((0,0,0),(R*.74,R*.80,R*.74),'#7a4a30','wood',12,16,paint=lambda c:.50+(plain(c)-.64))); g=math.pi*(3-5**.5); n=86; sh=lambda a:np.stack([np.sign(np.sin(a))*np.abs(np.sin(a))**.8*.5,np.cos(a)*(.62+.12*np.cos(2*a))],-1); o=sh(np.linspace(0,2*pi,10))
    def scale():
        r=[0,.62,1.]; P=[]
        for k in r: P.append(np.stack([o[:,0]*k,.10*(1-k**2)+0*o[:,0],o[:,1]*k],-1))
        P.append(np.stack([o[:,0]*.96,-.10+0*o[:,0],o[:,1]*.96],-1)); P.append(np.stack([o[:,0]*.3,-.12+0*o[:,0],o[:,1]*.3],-1)); P=np.stack(P); out=np.zeros(P.shape); out[:2,:,1]=1; out[2]=np.stack([o[:,0],0*o[:,0]+.4,o[:,1]],-1); out[3:,:,1]=-1; return Part(P,'#b0764a','wood',(0,1),out=out,paint=lambda c:.56+.30*sm(.35,.95,c.a/.62)*(c.a<.66)+(plain(c)-.64),den=1.6)
    L=scale(); M=[]
    for i in range(n):
        y=1-2*(i+.5)/n; a=i*g; r=math.sqrt(max(0,1-y*y)); nrm_=np.array([r*math.sin(a),y,r*math.cos(a)]); up=np.array([0,1,0])-nrm_*y; l=np.linalg.norm(up); up=up/l if l>.05 else np.array([1,0,0]); sd=np.cross(up,nrm_); lift=.42; f=nrm_*math.sin(lift)-up*math.cos(lift)*-1.; f=up*math.cos(lift)+nrm_*math.sin(lift); nn=np.cross(f,sd)*-1.; nn=nn if (nn@nrm_)>0 else -nn; s=R*.40*(1-.25*abs(y)); m=np.eye(4); m[:3,0]=sd*s; m[:3,1]=nn*s*.8; m[:3,2]=f*s; m[:3,3]=nrm_*np.array([R*.80,R*.90,R*.80]); M.append(m)
    I.add(L.at(*M)); return I
def BackS():      # 핀 뒤의 낮은 울타리와 그물
    I=Item('BackS'); X=(-1.34,-.46,.46,1.34)
    for x in X: I.add(post(x,0,-.02,.46+.015*(abs(x)>1),.040,LOG),coil((x,.375,0),.040,.0090,2.2,(0,1,0)))
    for y,r in ((.405,.016),(.050,.016)): I.add(rod([(-1.38,y,0),(0,y-.010,.004),(1.38,y,0)],r,BRK,'wood',n=9,nr=8,paint=w_(3)))
    for a,b in zip(X,X[1:]):
        m=7
        for i in range(m):
            for s in (-1,1): x0=a+(b-a)*(i+.5+s*.5)/m; x1=x0-s*(b-a)/m*2.0; t=np.linspace(0,1,4); xs=np.clip(x0+(x1-x0)*t,a+.02,b-.02); I.add(rod(np.stack([xs,.060+.335*t,.012*np.sin(t*pi)+.004*s],-1),.0046,'#e9cf9e','cloth',nr=4,paint=lambda c:plain(c),den=.6))
    return I
GAME=[BrPk,BrPo,FloatS,Lane,Pin,Cone,BackS]
if __name__=='__main__':
    A=sys.argv[1] if len(sys.argv)>1 else ''; L=[f() for f in GAME]; bake([o for o in L if not A or o.name in A.split(',')],'fine_test',2048,2048,den=430)
