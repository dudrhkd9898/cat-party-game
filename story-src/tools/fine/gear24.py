# 보물섬(캠핑장의 두 번째 새 섬)의 물건(2026-12-30): 닻, 나무통, 뒤집힌 배, 깃발 둘, 말뚝 다섯, 큰 바위, 큰 조개, 지도 판, 보물 상자, 구덩이, 보물 열둘. 앞 = +z, 바닥 y=0. python3 gear24.py [이름,이름] → fine_test / all → fine_dig
from gear22 import *
from gear20 import AU, AL, AD, gold, ring
import gear13 as G13, gear14 as G14, gear15 as G15, yard as YD
from gear13 import spk, top, rope
SAND='#f0d3a0'; IRON='#7f8aa0'; BRS='#d9a441'
iron=lambda c:.60+.08*np.clip(c.N[...,1],-1,1)+(plain(c)-.64)*1.3+spk(c,.018,5)
def mound(R,h,seed=0): return ell((0,-.004,0),(R[0],h,R[1]),SAND,'clay',9,26,f=lambda D:1+.05*np.sin(D[...,0]*5+seed)*np.cos(D[...,2]*4+seed) if np.ndim(D)>1 else 1,paint=lambda c:.66+.05*np.clip(c.N[...,1],0,1)+spk(c,.016,2))
def Anchor():      # 모래에 박힌 닻
    I=Item('Anchor'); M=T(0,.045,0,rx=-14,rz=9); a=np.linspace(0,2*pi,25)
    I.add(rod([(0,.02,0),(0,.30,0),(0,.545,0)],[.034,.027,.024],IRON,'metal',n=9,nr=14,paint=iron).at(M)); I.add(Part(loft(np.stack([.052*np.sin(a),.600+.052*np.cos(a),0*a],-1),circ(.0125,10),(0,0,1),0,True),IRON,'metal',(1,1),paint=iron).at(M))
    I.add(rod([(-.185,.470,0),(0,.470,0),(.185,.470,0)],[.0215,.0265,.0215],BRK,'wood',n=9,nr=12,paint=w_(3)).at(M),*[ell((s*.192,.470,0),(.030,.030,.030),IRON,'metal',9,14,paint=iron).at(M) for s in (-1,1)])
    t=np.linspace(-1,1,25); P=np.stack([.235*np.sin(t*1.25)/math.sin(1.25),.030+.185*(1-np.cos(t*1.25))/(1-math.cos(1.25)),0*t],-1); I.add(rod(P,list(np.interp(np.abs(t),[0,.7,1],[.036,.029,.018])),IRON,'metal',n=25,nr=13,paint=iron).at(M))
    for s in (-1,1): o=poly([(0,.088),(.056,-.014),(.030,-.032),(0,-.020),(-.030,-.032),(-.056,-.014)],30); I.add(slab(o,.026,(0,0,0),IRON,'metal',.7,.004,cen=(0,.01),rings=3,plane='xy',back=True,paint=iron).at(M@T(s*.232,.215,0,rz=-s*24)))
    r=[(.05,.640,.02),(.135,.560,.05),(.170,.36,.075),(.150,.150,.09),(.185,.030,.130),(.290,.018,.170),(.330,.018,.080),(.255,.020,.055)]; I.add(rod(r,.0105,ROPE,'cloth',n=46,nr=9,paint=ropep(.0105))); I.add(mound((.255,.150),.075,1)); return I
def BarrelT(): I=G13.barrel('BarrelT'); return I
def BoatU():      # 뒤집힌 나룻배. 길이 x: 오른쪽(+x)이 뾰족한 앞머리, 왼쪽이 반듯한 뒤
    I=Item('BoatU'); L,W,H=.66,.300,.300; n=41; u=np.linspace(-1,1,n); m=31; a=np.linspace(-pi/2,pi/2,m)
    w=W*np.interp(u,[-1,-.6,-.1,.3,.6,.82,.94,1],[.74,.90,1.,.955,.77,.48,.235,.030]); h=H*np.interp(u,[-1,-.5,0,.5,.8,1],[.80,.93,.97,.99,1.0,.985]); w=gaussian_filter(w,1.2,mode='nearest'); h=gaussian_filter(h,1.5,mode='nearest'); X=L*u+np.where(u>.55,.045*((u-.55)/.45)**2,0)
    def sec(x,hh,ww): b=np.sign(np.sin(a))*np.abs(np.sin(a))**.86; y=np.cos(a)**.62; lap=.012*(1-((np.abs(a)/(pi/2)*4.)%1)); return np.stack([np.full(m,x),hh*y,-(ww-.010)*b-np.sign(b)*lap*(np.abs(a)>.05)],-1)
    P=np.stack([sec(x,y,z) for x,y,z in zip(X,h,w)]); C0,C1='#4f9fb8','#fbf0dc'
    def pt(c):
        k=(np.abs(c.b-.5)*2*4.)%1; t=.70+(plain(c)-.64)*1.2+grain(c,(2.,60),.022)-.30*np.exp(-(np.minimum(k,1-k)/.050)**2)+.07*np.clip(c.N[...,1],0,1); band=np.floor(np.abs(c.b-.5)*2*4.)>=3; worn=soft(.5*np.sin(c.P[...,0]*9+1)+.5*np.sin(c.P[...,0]*21+c.P[...,2]*13)-.80,.05)*.8
        x=tone_(C0,c,t)*(1-band[...,None])+tone_(C1,c,t+.03)*band[...,None]; return x*(1-worn[...,None])+tone_('#d9a06a',c,t-.02)*worn[...,None]
    I.add(Part(P,C0,'wood',(0,0),out=P*np.array([.3,1,1.]),paint=pt)); T0=P[0]; o=np.stack([-T0[:,2],T0[:,1]],-1); o=np.concatenate([o,o[:1]]); I.add(slab(o,.022,(0,0,0),C1,'wood',.4,cen=(0,.10),rings=4,plane='xy',back=True,paint=lambda c:.70+(plain(c)-.64)*1.2-.22*np.exp(-((((c.P[...,1]*14)%1)-.5)/.07)**2)).at(T(X[0]+.004,0,0,ry=-90)))
    for s in (-1,1): I.add(rod(np.stack([X,np.full(n,.016),s*(w+.010)],-1),.0190,BRK,'wood',n=n,nr=10,paint=w_(3)))
    I.add(rod(np.stack([X,h+.008,0*u],-1),[.016]+[.0220]*3+[.018],BRK,'wood',n=n,nr=10,paint=w_(3)),rod([(X[-1]+.004,h[-1]+.012,0),(X[-1]+.016,h[-1]*.5,0),(X[-1]+.004,.010,0)],.0190,BRK,'wood',n=9,nr=10,paint=w_(3)))      # 용골과 앞머리
    I.add(beam((.20,.030,.385),(-.62,.030,.440),.030,.022,.008,WOODS[2],paint=w_(4)),slab(poly([(-.070,-.030),(.095,-.044),(.108,0),(.095,.044),(-.070,.030)],24),.018,(.285,.026,.380),WOODS[2],'wood',.6,cen=(0,0),rings=3,paint=w_(3)))      # 노
    p=slab(rrect(.190,.120,.010,3),.014,(0,0,0),'#e0ac78','wood',.6,cen=(0,0),rings=3,back=False,paint=w_(3)); M=T(-.235,.246,.150,rx=38,ry=2); I.add(p.at(M),*[ell((0,0,0),(.0080,.0055,.0080),'#8d7a70','metal',5,8).at(M@T(x,.009,z)) for x in (-.078,.078) for z in (-.042,.042)]); return I
def flag_(name,col,lt):
    I=Item(name); I.add(post(0,0,-.04,1.020,.0215,BRK),ell((0,1.034,0),(.034,.034,.034),BRS,'metal',10,16,paint=gold)); nu,nw=21,11; x=np.linspace(0,1,nu)[:,None]*np.ones(nw); y=np.ones(nu)[:,None]*np.linspace(1,-1,nw); X=.018+.400*x; Y=.845+y*.128*(1-.05*x)-.030*x**2; Z=.050*np.sin(x*7.0+.5*y)*x**.8
    def pt(c): b=soft(.020-np.abs(np.abs(c.P[...,1]-(.845-.030*((c.P[...,0]-.018)/.4)**2))-.086),.003)[...,None]; t=felt(.022)(c)+.06*np.sin((c.P[...,0]-.018)/.4*7+1.3)*np.clip((c.P[...,0])/.4,0,1); return tone_(col,c,t)*(1-b)+tone_(lt,c,t+.05)*b
    I.add(thick(np.stack([X,Y,Z],-1),.012,col,'cloth',paint=pt)); [I.add(coil((0,y_,0),.0215,.0070,2.0,(0,1,0))) for y_ in (.735,.955)]; I.add(mound((.120,.105),.045,2)); return I
def FlagR(): return flag_('FlagR','#e0463f','#fbe3cf')
def FlagB(): return flag_('FlagB','#3b82d0','#dcefff')
PEG=[.34,.52,.24,.66,.43]      # 말뚝의 키(왼쪽부터): 가장 긴 것은 넷째, 가장 짧은 것은 셋째
def Peg(i):
    I=Item(f'Peg{i}'); h=PEG[i]; I.add(post(0,0,-.05,h,.046,[LOG,'#b57a4d'][i%2])); I.add(lathe([(.046,h-.004),(.040,h+.010),(.024,h+.018),(0,h+.020)],nr=14,col=END,kind='wood',paint=w_(3))); y=h-.095; I.add(slab(rrect(.215,.165,.026,5),.022,(0,y,.056),'#fdeecb','wood',.5,cen=(0,0),rings=4,plane='xy',back=True,paint=lambda c:.80+(plain(c)-.64)*1.2-.10*np.exp(-((np.maximum(np.abs(c.P[...,0])/.1075,np.abs(c.P[...,1]-y)/.0825)-.86)/.022)**2)*(c.N[...,2]>.6)),*[ell((s*.088,y+.060,.069),(.0075,.0075,.005),'#8d7a70','metal',5,8) for s in (-1,1)]); I.add(mound((.105,.090),.032,i)); return I
def RockT():      # 앉을 수 있는 커다란 바위와 곁의 작은 바위
    I=Item('RockT'); I.add(stone_((0,.225,0),(.400,.300,.315),ST,21,.30,.80),stone_((.395,.075,.130),(.150,.125,.130),ST,45,.34,.82),stone_((-.330,.050,.215),(.110,.085,.095),STG,33,0,.86)); return I
def ShellT():      # 부채처럼 생긴 큰 조개
    I=Item('ShellT'); pk='#f2a79b'; cr='#fdeadb'; sp=math.radians(86); f=lambda c:(lambda r,a:cat(.62+top(c,.05)+.09*np.cos((a/sp*.5+.5)*2*pi*9)*sm(.05,.18,r),np.clip(sum(np.exp(-((r-q)/.022)**4) for q in (.150,.262)),0,1),tone(pk),tone(cr)))(np.hypot(c.P[...,0],c.P[...,1]),np.arctan2(c.P[...,0],c.P[...,1])); M=T(0,.010,0,rx=-24); I.add(scallop_(.345,9,.94,.060,pk,f,M,t=.024,sp=86,dome=.085)); o=poly([(-.110,-.030),(-.095,.022),(0,.040),(.095,.022),(.110,-.030),(0,-.036)],24); I.add(slab(o,.060,(0,.020,.010),pk,'clay',.9,.006,cen=(0,-.005),rings=2,plane='xy',back=True,paint=lambda c:.60+.08*np.cos(c.P[...,0]*150)).at(T(0,0,0,rx=-24)),mound((.215,.130),.050,3),*[p.at(T(.215,.004,.105,rx=-68,rz=28,s=.55)) for p in [scallop_(.158,8,.88,.07,'#f7d9a8',lambda c:.64+.10*np.cos(np.arctan2(c.P[...,0],c.P[...,1])*13),np.eye(4),dome=.04)]]); return I
scallop_=G15.scallop
def MapS():      # 보물 지도 판: 여기서 시작함
    I=Item('MapS'); [I.add(post(s*.315,0,-.05,.86,.034,LOG),coil((s*.315,.705,0),.034,.0085,2.2,(0,1,0))) for s in (-1,1)]; I.add(beam((-.37,.835,0),(.37,.835,0),.040,.046,.010,BRK,paint=w_(4))); w,h=.560,.400; y0=.540
    def pt(c):
        x,y=c.P[...,0],c.P[...,1]-y0; f=c.N[...,2]>.5; t=.78+(plain(c)-.64)*1.6-.10*np.exp(-((np.maximum(np.abs(x)/(w/2),np.abs(y)/(h/2))-1.)/.10)**2); B=tone_('#f3deb0',c,t); isl=1-((x/.205)**2+((y+.005+.02*np.sin(x*22))/.135)**2+.10*np.sin(np.arctan2(y,x)*5+1)); g=soft(isl,.03)[...,None]; B=B*(1-g*f[...,None])+tone_('#cfe0a0',c,t)*g*f[...,None]; ln=lambda d,k:soft(k-d,.0022)*f
        e=ln(np.abs(isl)*.075,.0032); X=np.array([-.140,-.095,-.035,.030,.075,.120]); Y=np.array([-.075,-.030,-.045,.010,.030,.060]); cs=CubicSpline(X,Y); d=np.abs(y-cs(np.clip(x,-.14,.12)))/np.sqrt(1+cs(np.clip(x,-.14,.12),1)**2); path=ln(d,.0052)*(x>-.142)*(x<.098)*(np.sin((x+.14)*2*pi/.036)>-.15)
        cx,cy=.122,.066; u,v=(x-cx+y-cy)/1.414,(x-cx-y+cy)/1.414; X_=np.maximum(ln(np.abs(u),.0072)*(np.abs(v)<.033),ln(np.abs(v),.0072)*(np.abs(u)<.033)); tr=ln(np.abs(np.hypot(x+.060,y-.062)-.018),.0040)+ln(np.abs(x+.060),.0042)*(y<.045)*(y>.008); dk=np.clip(np.maximum.reduce([e*.8,path,tr]),0,1)[...,None]; B=B*(1-dk)+tone_('#8a5a3c',c,t-.10)*dk; X_=X_[...,None]; return B*(1-X_)+tone_('#d8453f',c,t)*X_
    n,m=25,17; x=np.linspace(-w/2,w/2,n)[:,None]*np.ones(m); y=np.ones(n)[:,None]*np.linspace(h/2,-h/2,m); r=np.abs(y)/(h/2); Z=.030+.010*np.sin(x*11)+.050*np.clip(r-.88,0,1)**1.; I.add(slab(rrect(.610,.440,.020,3),.026,(0,y0,0),PLK,'wood',.4,cen=(0,0),rings=4,plane='xy',paint=hline(y0)),thick(np.stack([x*(1+.012*np.sin(y*40)),y0+y,Z],-1),.007,'#f3deb0','cloth',paint=pt,den=1.35))
    for s in (-1,1): I.add(rod([(-w/2-.010,y0+s*h/2,.046),(w/2+.010,y0+s*h/2,.046)],.0165,'#ecd19c','cloth',n=5,nr=12)); I.add(ell((s*.255,y0+.165,.040),(.010,.010,.008),'#e2574e','clay',6,10))
    # 기대어 둔 삽
    I.add(rod([(.470,.060,.060),(.400,.42,.010),(.352,.690,-.030)],.0150,'#c98d5a','wood',n=9,nr=10,paint=w_(3)),rod([(.300,.690,-.030),(.404,.690,-.030)],.0165,'#e2574e','cloth',n=5,nr=10)); o=poly([(-.060,.075),(.060,.075),(.064,-.010),(.040,-.070),(0,-.098),(-.040,-.070),(-.064,-.010)],34); I.add(slab(o,.014,(0,0,0),IRON,'metal',.7,.010,cen=(0,0),rings=3,plane='xy',back=True,paint=iron).at(T(.481,.055,.068,rx=-8,rz=10))); I.add(mound((.115,.090),.040,4).at(T(.485,0,.075))); return I
def HoleD():      # 파낸 구덩이
    I=Item('HoleD'); pt=lambda c:(lambda r:tone_(SAND,c,.60+spk(c,.020,2)+.10*np.clip(c.N[...,1],0,1)-.42*sm(.135,.075,r)))(np.hypot(c.P[...,0],c.P[...,2])); a=np.linspace(0,2*pi,37); rows=[]
    for r,y in ((.002,.006),(.060,.006),(.098,.010),(.122,.026),(.146,.046),(.170,.050),(.196,.038),(.224,.014),(.240,-.006)): k=1+.05*np.sin(a*3+1)+.035*np.sin(a*5); rows.append(np.stack([r*k*np.sin(a),y*(1+.25*np.sin(a*4+2)*(r>.1)),r*k*np.cos(a)],-1))
    P=np.array(rows)[::-1]; I.add(Part(P,SAND,'clay',(0,1),out=np.broadcast_to([0,1.,0],P.shape),paint=pt)); return I
WD,DP,HB=.300,.200,.150      # 보물 상자: 너비, 앞뒤, 몸 높이
def ChestB():
    I=Item('ChestB'); 
    for k in range(3): y=.030+k*.050; I.add(box((0,y,DP/2-.012),(WD-.01,.047,.022),.007,WOODS[k],paint=w_(4)),box((0,y,-DP/2+.012),(WD-.01,.047,.022),.007,WOODS[k],paint=w_(4)),*[box((s*(WD/2-.012),y,0),(.022,.047,DP-.03),.007,WOODS[(k+1)%4],ax=2,paint=w_(4)) for s in (-1,1)])
    I.add(box((0,.012,0),(WD-.03,.018,DP-.03),.004,'#7d5230')); I.add(*[box((s*(WD/2-.006),HB/2,t*(DP/2-.006)),(.034,HB+.006,.034),.009,BRS,'metal',ax=1,paint=gold) for s in (-1,1) for t in (-1,1)]); I.add(*[beam((-WD/2,HB-.006,t*(DP/2-.002)),(WD/2,HB-.006,t*(DP/2-.002)),.026,.022,.007,BRS,'metal',paint=gold) for t in (-1,1)])
    q=np.random.default_rng(9); [I.add(lathe([(0,-.005),(.0235,-.005),(.0265,-.002),(.0265,.002),(.0235,.005),(.018,.0035),(0,.0035)],nr=16,col=AU,kind='metal',paint=gold,den=.7).at(T(q.uniform(-.105,.105),.112+.026*q.random(),q.uniform(-.060,.060),q.uniform(-42,42),q.uniform(0,180),q.uniform(-42,42)))) for _ in range(20)]; I.add(slab(rrect(WD-.05,DP-.05,.01),.012,(0,.105,0),AU,'metal',.5,.012,cen=(0,0),rings=4,back=False,paint=lambda c:.58+.10*np.sin(c.P[...,0]*150)*np.sin(c.P[...,2]*160))); return I
def ChestL():      # 뚜껑: 뒤쪽 경첩이 (0,0,0), 닫힌 모습
    I=Item('ChestL'); a=np.linspace(0,pi,15); R=DP/2; arc=lambda r:np.stack([0*a,r*np.sin(a)*.86,R-r*np.cos(a)],-1)
    P=np.stack([arc(R)+np.array([x,0,0]) for x in np.linspace(-WD/2+.006,WD/2-.006,9)]); I.add(thick(P[:,::-1],.018,WOODS[0],'wood',back=.6,paint=lambda c:.68+(plain(c)-.64)*1.2+grain(c,(60,2.),.02)-.22*np.exp(-((np.abs(((np.arctan2(c.P[...,1],c.P[...,2]-R)/pi*5)%1)-.5)-.5)/.045)**2)))
    for x in (-WD/2+.012,0,WD/2-.012): Q=np.stack([arc(R+.008)+np.array([x+d,0,0]) for d in (-.016,0,.016)]); I.add(thick(Q[:,::-1],.012,BRS,'metal',paint=gold))
    for s in (-1,1): o=np.stack([R*.93*np.cos(a),R*.93*np.sin(a)*.86],-1); o=np.concatenate([o,o[:1]]); I.add(slab(o,.014,(0,0,0),WOODS[1],'wood',.4,cen=(0,.03),rings=3,plane='xy',back=True,paint=w_(3)).at(T(s*(WD/2-.014),.002,R,ry=90*s)))
    I.add(slab(rrect(.056,.066,.012,4),.018,(0,-.004,DP+.010),AL,'metal',.6,cen=(0,0),rings=3,plane='xy',back=True,paint=gold),ell((0,.004,DP+.0205),(.0085,.0085,.004),'#5a4038','clay',6,10),box((0,-.012,DP+.0205),(.0065,.022,.006),.002,'#5a4038',ax=1)); return I
# ── 보물 열둘: 크기 0.26m 남짓, 가운데가 (0,.13,0) ──
def coin_(M,s=1.): 
    e=lambda c:.66+.10*np.clip(c.N[...,1],-1,1)*0+(plain(c)-.64)*.9+.10*soft(.0045-np.abs(np.hypot(c.P[...,0],c.P[...,2])-.0),.002)*0; I=[lathe([(0,-.011),(.066,-.011),(.0735,-.007),(.0750,0),(.0735,.007),(.066,.011),(.0600,.0105),(.0575,.0070),(0,.0070)],nr=36,col=AU,kind='metal',paint=gold).at(M@T(s=s))]
    return I+[p.at(M@T(s=s)@T(0,.0085,0,rx=-90)) for p in paw_(0,-.006,0,.95,AL)]
from gear12 import paw as paw_
def Tr1():      # 금화
    I=Item('Tr1'); [I.add(*coin_(T(x,.020+i*.0225,z,rx=q,ry=i*47))) for i,(x,z,q) in enumerate(((0,-.01,0),(.008,-.004,2),(-.006,-.012,-2),(.004,-.006,1)))]; I.add(*coin_(T(-.050,.080,.098,rx=68,ry=-20))); I.add(*coin_(T(.098,.020,.060,rx=6,rz=-6))); return I
def Tr2():      # 유리구슬: 안에 소용돌이
    I=Item('Tr2'); 
    def pt(c): n=nrm(c.P-np.array([0,.13,0])); u,v=n[...,0],n[...,1]; r=np.hypot(u,v); a=np.arctan2(v,u)+r*2.6; w=.5+.5*np.sin(a*2); k=soft(w-.55,.16)[...,None]*(1-sm(.70,.97,r))[...,None]; A=hexc('#b4ebf8')*(1-.16*sm(.55,1.,r)[...,None])+30*np.clip(n[...,1:2],0,1); B=hexc('#f2744f')*(1-k)+hexc('#ffd35a')*k if False else np.where(np.sin(a*2+1.2)[...,None]>.2,hexc('#f4794f'),hexc('#ffcf4a')); X=A*(1-k)+B*k; hl=np.exp(-(((u+.42)/.17)**2+((v-.46)/.12)**2))[...,None]; h2=np.exp(-(((u-.45)/.25)**2+((v+.55)/.10)**2))[...,None]*.35; return X*(1-hl)+255*hl+h2*60
    I.add(ell((0,.13,0),(.120,.120,.120),'#a5dff0','clay',26,40,paint=pt,ao=0)); I.add(lathe([(.060,.0),(.088,.004),(.090,.016),(.074,.030),(.062,.026),(.058,.006)],nr=30,col=BRS,kind='metal',paint=gold)); return I
def Tr3():      # 소라: 감아 올린 껍데기
    I=Item('Tr3'); n=150; t=np.linspace(0,1,n); th=t*2*pi*3.6; s=np.exp(-2.35*t); r=.082*s; L=.255*(1-s*.92); C=np.stack([r*np.cos(th),L,r*np.sin(th)],-1); m=20; b=np.linspace(0,2*pi,m+1); rad=np.stack([np.cos(th),0*th,np.sin(th)],-1); up=np.array([0,1.,0]); R_=.080*s; P=np.stack([C[i]+(rad[i]*np.cos(b)[:,None]*1.0+up*np.sin(b)[:,None]*1.25)*R_[i]*(1+.05*np.cos(th[i]*6)*np.clip(np.cos(b-.7),0,1)[:,None]) for i in range(n)])
    def pt(c): u=c.a/max(c.a.max(),1e-6); q=np.sin(c.a*62+c.b*0); st=soft(np.sin(np.arctan2(c.P[...,2],c.P[...,0])*5+c.P[...,1]*30)-.35,.25); return cat(.66+top(c,.08)+spk(c,.012,4),st*.8,tone('#fbe3c2'),tone('#e99a63'))
    p=Part(P,'#fbe3c2','clay',(0,1),out=P-C[:,None],paint=pt); M=T(.0,.112,.0,rz=62,ry=0)@T(0,-.115,0); I.add(p.at(M)); d=np.array([-math.sin(0),0,1.]); e=P[0]; ce=e.mean(0); rows=[ce+(e-ce)*k+np.array([0,0,-1.])*h for k,h in ((1.,.0),(1.16,.006),(1.24,.012),(1.12,.016),(.86,.010),(.55,-.010),(.02,-.022))]; I.add(Part(np.array(rows),'#f3a08c','clay',(0,1),out=np.broadcast_to([0,0,-1.],(7,m+1,3))+(np.array(rows)-ce)*4,paint=lambda c:.64+top(c,.05)).at(M)); return I
def Tr4():      # 낡은 열쇠
    I=Item('Tr4'); M=T(0,.13,0,rz=-38); a=np.linspace(pi,3*pi,41); f=.054*(1+.16*np.cos(3*a)); I.add(Part(loft(np.stack([f*np.sin(a),.098+f*np.cos(a),0*a],-1),circ(.0165,10),(0,0,1),0,True),AU,'metal',(1,1),paint=gold).at(M)); I.add(rod([(0,.040,0),(0,-.130,0)],.0170,AU,'metal',n=7,nr=14,paint=gold).at(M),*[lathe([(.017,y-.010),(.0255,y-.006),(.0255,y+.006),(.017,y+.010)],nr=20,col=AL,kind='metal',paint=gold).at(M) for y in (.030,.004)],box((.036,-.112,0),(.060,.026,.020),.005,AU,'metal',paint=gold).at(M),box((.030,-.070,0),(.048,.024,.020),.005,AU,'metal',paint=gold).at(M),box((.058,-.098,0),(.018,.028,.020),.005,AU,'metal',ax=1,paint=gold).at(M),ell((0,.098,0),(.020,.020,.014),'#e2574e','metal',9,14).at(M)); I.add(rod([(-.060,.030,.0),(-.072,.10,.012),(-.040,.170,.02)],.0065,'#e2574e','cloth',n=9,nr=7).at(T(-.03,.04,.0))) if False else None; return I
def Tr5():      # 유리병 편지: 옥빛 병, 코르크 마개, 말린 편지가 비침
    I=Item('Tr5'); M=T(0,.125,0,rz=-28)@T(0,-.125,0)@T(s=1.12); pr=[(0,0),(.050,0),(.062,.006),(.068,.022),(.068,.128),(.062,.150),(.040,.172),(.030,.186),(.029,.205),(.035,.210),(.036,.220),(.030,.226),(0,.226)]
    def pt(c): x,y=c.P[...,0],c.P[...,1]; t=.66+.10*np.clip(c.N[...,2],0,1)+.05*np.clip(c.N[...,1],-1,1); A=tone_('#8fd6cf',c,t); k=soft(np.minimum(.036-np.abs(x-.15*(y-.08)),np.minimum(y-.026,.146-y)),.006)*np.clip(c.N[...,2]*3,0,1); p=tone_('#f6e7c1',c,t+.06); rib=soft(.0065-np.abs(y-.086),.002)*k; A=A*(1-k[...,None]*.88)+p*k[...,None]*.88; A=A*(1-rib[...,None])+tone_('#e2574e',c,t)*rib[...,None]; hl=np.exp(-((x+.040)/.007)**2)*soft(np.minimum(y-.030,.135-y),.02)*(c.N[...,2]>0); return A+hl[...,None]*70
    I.add(lathe(pr,nr=34,col='#8fd6cf',kind='clay',round_=0,paint=pt).at(M),lathe([(0,.215),(.026,.215),(.029,.232),(.031,.252),(.024,.260),(0,.261)],nr=20,col='#c79a6c',kind='wood',paint=lambda c:.62+spk(c,.03,2.2)).at(M),Part(loft(np.stack([.033*np.sin(np.linspace(0,2*pi,21)),np.full(21,.197),.033*np.cos(np.linspace(0,2*pi,21))],-1),circ(.0055,8),(0,1,.001),0,True),ROPE,'cloth',(1,1)).at(M)); return I
def Tr6():      # 나침반
    I=Item('Tr6'); M=T(0,.125,0,rx=14)
    def pt(c): x,y=c.P[...,0],c.P[...,1]; r=np.hypot(x,y); a=np.arctan2(x,y); t=.82+(plain(c)-.64); B=tone_('#fdf3dc',c,t); tk=soft(.0032-np.abs(((a/(2*pi)*12+.5)%1-.5)*r*2*pi/12),.0012)*(r>.068)*(r<.082); cr=np.minimum(np.abs(a),np.abs(np.abs(a)-pi)); st=soft((.050*np.abs(np.cos(2*a))**6+.016)-r,.002)*.55; k=np.clip(tk+st,0,1)[...,None]; return B*(1-k)+tone_('#b98a4a',c,t-.1)*k
    I.add(slab(circ(.090,44),.012,(0,0,-.004),'#fdf3dc','cloth',.4,cen=(0,0),rings=8,plane='xy',back=False,paint=pt).at(M)); I.add(lathe([(0,-.024),(.086,-.024),(.104,-.016),(.110,0),(.108,.014),(.100,.020),(.091,.016),(.090,.0)],nr=44,col=AU,kind='metal',paint=gold).at(M@T(rx=90))); I.add(Part(loft(np.stack([.026*np.sin(np.linspace(0,2*pi,25)),.140+.026*np.cos(np.linspace(0,2*pi,25)),0*np.linspace(0,1,25)],-1),circ(.0070,8),(0,0,1),0,True),AU,'metal',(1,1),paint=gold).at(M),lathe([(0,.104),(.016,.104),(.016,.118),(.009,.122),(0,.122)],nr=14,col=AL,kind='metal',paint=gold).at(M))
    for s,c in ((1,'#e2574e'),(-1,'#5b6f95')): o=poly([(-.0135,0),(0,s*.074),(.0135,0)],24)[::s]; I.add(slab(np.asarray(sg.Polygon([(-.0135,0),(0,s*.076),(.0135,0)]).exterior.coords)[::(-1 if s>0 else 1)] if False else o,.007,(0,0,.010),c,'metal',.4,cen=(0,s*.016),rings=2,plane='xy',back=True).at(M@T(rz=-24)))
    I.add(ell((0,0,.015),(.010,.010,.006),AL,'metal',7,12,paint=gold).at(M)); return I
def Tr7():      # 진주 목걸이: 조개 위에
    I=Item('Tr7'); I.add(scallop_(.205,9,.92,.06,'#f4b3a8',lambda c:.64+top(c,.05)+.08*np.cos(np.arctan2(c.P[...,0],c.P[...,1])*16),T(0,.030,-.045,rx=-12),t=.016,sp=88,dome=.040)); n=22
    for i in range(n): a=(i+.5)/n*2*pi; r=.0150+.0055*(math.cos(a)>.2)*0+(.0085*max(0,-math.cos(a))**2); p=(.088*math.sin(a)*(1-.10*math.cos(a)),.128+.092*math.cos(a),.028+.010*math.cos(a*2)-.020*math.cos(a)); I.add(ell(p,(r,r,r),'#fdf6ee','clay',10,14,paint=lambda c:.80+.10*np.clip(c.N[...,1],-1,1)+.10*np.exp(-((c.N[...,0]+.4)**2+(c.N[...,1]-.5)**2+(c.N[...,2]-.75)**2)/.05)))
    return I
def gemf(R,h1,h2,c,col,n=8):      # 깎은 보석: 위 h1, 아래 h2
    a=np.linspace(0,2*pi,n*4+1); pol=lambda r:r/np.cos((a%(2*pi/n))-pi/n)*math.cos(pi/n); rows=[(0.001,h1),(.52*R,h1),(.60*R,h1*.96),(.97*R,h1*.12),(R,0),(.97*R,-h1*.10),(.42*R,-h2*.62),(.001,-h2)]; P=np.array([np.stack([pol(r)*np.sin(a),np.full(len(a),y),pol(r)*np.cos(a)],-1) for r,y in rows])[::-1]; 
    def pt(c): q=np.arctan2(c.P[...,0],c.P[...,2]); f=np.sin(np.floor(q/(2*pi/n))*2.4)*.5+.5; y=c.P[...,1]; t=.46+.30*f*(y<h1*.9)+.34*(y>h1*.93)+.10*np.clip(c.N[...,1],-1,1); return t
    return Part(P,tone(col,.62,.85),'metal',(0,1),out=P*np.array([1,1,1.])+np.array([0,1e-4,0]),paint=pt,den=1.3).at(c)
def Tr8():      # 보석 반지
    I=Item('Tr8'); a=np.linspace(0,2*pi,49); I.add(Part(loft(np.stack([.078*np.sin(a),.092+.078*np.cos(a),0*a],-1),np.stack([np.cos(np.linspace(0,2*pi,13))*.0135,np.sin(np.linspace(0,2*pi,13))*.0190],-1),(0,0,1),0,True),AU,'metal',(1,1),paint=gold)); I.add(lathe([(.012,.160),(.030,.166),(.046,.182),(.044,.188),(.026,.180),(0,.176)],nr=20,col=AL,kind='metal',paint=gold),gemf(.056,.030,.034,T(0,.208,0,rx=16),'#e0486a'),*[rod([(.038*math.sin(b),.176,.038*math.cos(b)),(.052*math.sin(b),.204,.052*math.cos(b)),(.044*math.sin(b),.222,.044*math.cos(b))],.0050,AL,'metal',n=6,nr=7,paint=gold).at(T(0,.0,0)) for b in (pi/4,3*pi/4,5*pi/4,7*pi/4)]); return I
def Tr9():      # 해적 망원경: 세 도막
    I=Item('Tr9'); M=T(0,.125,0,rz=-58)@T(0,-.145,0); 
    for y0,y1,r,c in ((.0,.125,.046,'#7a4a34'),(.110,.215,.037,'#8a553b'),(.200,.290,.029,'#7a4a34')): I.add(lathe([(r*.7,y0),(r,y0+.004),(r,y1-.004),(r*.7,y1)],nr=26,col=c,kind='wood',paint=lambda q:.62+spk(q,.02,4)+(plain(q)-.64)).at(M))
    for y,r in ((.006,.050),(.120,.0495),(.212,.040),(.286,.0325)): I.add(lathe([(r*.86,y-.012),(r,y-.009),(r*1.04,y),(r,y+.009),(r*.86,y+.012)],nr=28,col=AU,kind='metal',paint=gold).at(M))
    I.add(ell((0,.0,0),(.041,.006,.041),'#a9def0','glass' if False else 'clay',7,22,paint=lambda c:.70+.16*np.exp(-(((c.P[...,0]+.014)/.012)**2+((c.P[...,2]-.012)/.012)**2))).at(M),ell((0,.292,0),(.020,.006,.020),'#5a4038','clay',6,16).at(M)); return I
def Tr10():      # 황금 생선 뼈
    I=Item('Tr10'); M=T(0,.128,0,rz=-22); g=dict(kind='metal',paint=gold); I.add(rod([(-.105,0,0),(0,.004,0),(.110,0,0)],.0115,AU,'metal',n=9,nr=11,paint=gold).at(M)); o=poly([(-.105,.0),(-.120,.050),(-.165,.052),(-.200,.018),(-.205,-.012),(-.180,-.040),(-.130,-.046)],34)[::-1]; I.add(slab(o,.034,(0,0,0),AU,'metal',.8,.006,cen=(-.155,.004),rings=4,plane='xy',back=True,paint=gold).at(M),ell((-.166,.016,.022),(.0115,.0115,.006),'#5a4038','clay',7,12).at(M))
    for x,h in ((-.070,.062),(-.028,.068),(.014,.060),(.054,.046)): I.add(rod([(x+.012,-h,0),(x,0,0),(x+.012,h,0)],[.0085,.0110,.0085],AU,'metal',n=9,nr=9,paint=gold).at(M))
    for s in (-1,1): o=poly([(.104,0),(.150,s*.062),(.176,s*.070),(.168,s*.030),(.140,-s*.002)],24)[::s]; I.add(slab(o,.022,(0,0,0),AU,'metal',.8,.004,cen=(.146,s*.034),rings=3,plane='xy',back=True,paint=gold).at(M))
    return I
def Tr11():      # 요술 램프
    I=Item('Tr11'); I.add(lathe([(0,.0),(.058,.0),(.064,.006),(.058,.016),(.026,.030),(.022,.044),(.040,.056),(.082,.074),(.100,.098),(.096,.122),(.070,.142),(.044,.150),(.040,.156),(.046,.162),(.036,.180),(.016,.192),(.010,.200),(.017,.210),(.012,.222),(0,.226)],nr=36,col=AU,kind='metal',paint=gold)); I.add(rod([(.070,.096,0),(.130,.104,0),(.172,.138,0),(.196,.176,0)],[.040,.026,.019,.023],AU,'metal',n=15,nr=14,cap=.2,paint=gold)); t=np.linspace(0,1,21); I.add(rod(np.stack([-.078-.092*np.sin(pi*t)*(1+.25*t),.132-.082*t+.030*np.sin(pi*t*1.0)*(1-t),0*t],-1),.0105,AU,'metal',n=21,nr=10,paint=gold)); I.add(*[ell((.0995*math.sin(b),.100,.0995*math.cos(b)),(.0105,.0125,.0075),['#e2574e','#3b82d0','#4fb061'][i%3],'metal',7,11).at(T(0,0,0)) for i,b in enumerate(np.linspace(0,2*pi,10)[:-1])]); return I
def Tr12():      # 별 보석
    I=Item('Tr12'); n=5; a=np.linspace(0,2*pi,n*2*4+1); q=(a/(2*pi)*n)%1; k=1-np.abs(q*2-1); R=.128*(.47+.53*np.abs(1-2*np.abs(q-.0*1)) ) if False else .128*(.50+.50*np.abs(2*q-1)**1.0); rows=[]
    for s,z in ((.001,.056),(.35,.040),(.62,.026),(.86,.013),(1.,.0),(.86,-.013),(.45,-.034),(.001,-.050)): rows.append(np.stack([R*s*np.sin(a),R*s*np.cos(a),np.full(len(a),z)],-1))
    P=np.array(rows); 
    def pt(c): b=np.arctan2(c.P[...,0],c.P[...,1]); f=np.floor((b/(2*pi)*n*2)%(n*2)); return .56+.22*((f%2)==0)+.10*np.sin(f*1.7)+.10*np.clip(c.N[...,1],-1,1)+.12*np.exp(-(np.hypot(c.P[...,0]+.02,c.P[...,1]-.03)/.03)**2)
    I.add(Part(P,tone('#8fd8ff',.60,.9),'metal',(0,1),out=P*np.array([.3,.3,6.]),paint=pt,den=1.2).at(T(0,.156,0,rx=-6))); I.add(lathe([(0,.0),(.050,.0),(.056,.008),(.042,.020),(.022,.028),(.017,.052),(.024,.066),(0,.070)],nr=24,col=AU,kind='metal',paint=gold)); return I
ISLE=[Anchor,BarrelT,BoatU,FlagR,FlagB]+[lambda i=i:Peg(i) for i in range(5)]+[RockT,ShellT,MapS,HoleD,ChestB,ChestL]; TREAS=[Tr1,Tr2,Tr3,Tr4,Tr5,Tr6,Tr7,Tr8,Tr9,Tr10,Tr11,Tr12]
def Crab_(): I=G14.Crab(); I.name='CrabT'; return I
if __name__=='__main__':
    A=sys.argv[1] if len(sys.argv)>1 else ''; L=[f() for f in ISLE+[Crab_]+TREAS]
    if A=='all': bake(L,'fine_dig',2048,2048,den=430)
    else: bake([o for o in L if not A or o.name in A.split(',')],'fine_test',2048,2048,den=430)
