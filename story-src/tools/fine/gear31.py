# 별섬의 물건(별 잇기, 2026-12-30): 커다란 망원경 Scope(둥근 마루 위), 초승달 의자 MoonS, 별 등불 StarL, 별자리 판 SkyB. python3 gear31.py [이름] → fine_test, all → fine_star
from gear30 import *
NV='#46558c'; GO='#e2b552'; BG=lambda c:.62+top(c,.06)+spk(c,.010,7)
star=lambda R,r=.52,n=61,rd=.10: outl([((R if j%2==0 else R*r)*math.sin(j*pi/5),(R if j%2==0 else R*r)*math.cos(j*pi/5)) for j in range(10)],n,R*rd)
def Scope():
    I=Item('Scope'); R=.60; w=wood(1.,4); pl=lambda c:.62+.045*np.sin(c.P[...,2]*46+3*np.sin(c.P[...,0]*7+np.floor((c.P[...,0]+.72)/.152)*2.1))-.30*np.exp(-((((c.P[...,0]+.72)/.152+.5)%1-.5)/.028)**2)*(c.N[...,1]>.6)+(plain(c)-.64)
    I.add(lathe([(0,.0),(R*.985,.0),(R,.008),(R,.070),(R*.985,.082),(R*.5,.0835),(0,.0835)],nr=72,col='#c9965f',kind='wood',paint=pl),hoop([(R*1.004*math.cos(t),.040,R*1.004*math.sin(t)) for t in np.linspace(0,2*pi,73)],rrect(.016,.034,.006,2),'#a2714a','wood',paint=lambda c:.60+(plain(c)-.64)))
    I.add(*[ell((R*.90*math.cos(t),.086,R*.90*math.sin(t)),(.011,.006,.011),GO,'metal',6,10) for t in np.linspace(0,2*pi,13)[:-1]])
    st=star(.200,.50,71); I.add(slab(np.stack([st[:,0],-st[:,1]],-1)[::-1],.010,(0,.0850,.225),'#f0cf76','wood',.6,.001,cen=(0,0),rings=3,paint=lambda c:.66+(plain(c)-.64)))
    H=.640; top_=A3(0,H,0); legs=[(-.300,.200),(.300,.200),(0,-.335)]
    for x,z in legs: I.add(beam((x,.084,z),(x*.10,H-.02,z*.10),.058,.046,.015,'#b07c4f',up=(0,0,1) if abs(x)>.1 else (1,0,0),mid=2,paint=w),ell((x,.092,z),(.040,.016,.040),'#8d5f3f','wood',8,16))
    I.add(hoop([(.150*math.sin(t+pi/3),.330,.150*math.cos(t+pi/3)) for t in np.linspace(0,2*pi,49)],circ(.0125,9),GO,'metal') ,lathe([(0,H-.060),(.062,H-.056),(.070,H-.040),(.070,H-.012),(.052,H+.004),(.036,H+.020),(.034,H+.070),(0,H+.074)],nr=32,col=GO,kind='metal',round_=22))
    # 통: 오른쪽 아래가 눈 대는 곳, 왼쪽 위로 하늘을 봄. 앞에서 비스듬히 보이게
    c0=A3(-.02,H+.150,.0); d=nrm(A3(-.62,.62,-.36)); u=nrm(np.cross(A3(0,1,0),d)); v=np.cross(d,u); M=np.eye(4); M[:3,0]=u; M[:3,1]=d; M[:3,2]=np.cross(u,d); M[:3,3]=c0; tb=lambda pr,col,kind='clay',**k:lathe(pr,nr=48,col=col,kind=kind,**k).at(M)
    I.add(tb([(.082,-.300),(.100,-.292),(.102,-.280),(.110,.060),(.124,.300),(.122,.312),(.100,.316)],NV,round_=0,paint=lambda c:.62+top(c,.06)+spk(c,.010,7)))
    for y,r,h in ((-.285,.1065,.034),(-.030,.1130,.026),(.170,.1215,.026),(.302,.1320,.044)): I.add(hoop([(r*math.cos(t),y,r*math.sin(t)) for t in np.linspace(0,2*pi,57)],rrect(.014,h,.005,2),GO,'metal').at(M))
    I.add(tb([(0,.296),(.112,.296),(.118,.306),(.118,.322)],'#a9d6f2','metal',paint=lambda c:.60+.25*sm(.02,.10,c.P[...,0]*.7+c.P[...,2]*.5+.03)),tb([(0,-.300),(.060,-.300),(.062,-.310),(.052,-.330),(.040,-.360),(.038,-.420),(.046,-.436),(.052,-.452),(.050,-.470),(.030,-.474),(0,-.470)],'#3a3f5c','clay',paint=BG))
    F=M@T(.0,.02,.150); I.add(lathe([(0,-.150),(.022,-.150),(.026,-.140),(.026,.060),(.032,.120),(.030,.128),(0,.130)],nr=24,col=GO,kind='metal').at(F),*[rod([(0,y,.150),(0,y,.105)],.010,GO,'metal',nr=9,up=(0,1,0)).at(M) for y in (-.08,.09)])
    s=star(.034,.50,41); 
    for y,a,k in ((-.180,.5,1.0),(-.110,1.7,.7),(.060,.2,1.25),(.105,2.0,.8),(.240,1.0,1.0),(.230,2.6,.75),(-.200,2.5,.8),(.040,-1.1,.9)):
        r=np.interp(y,[-.28,.06,.30],[.102,.110,.124]); n=A3(math.cos(a),0,math.sin(a)); m=np.eye(4); m[:3,2]=n; m[:3,1]=(0,1,0); m[:3,0]=np.cross((0,1,0),n); m[:3,3]=n*(r-.001)+A3(0,y,0); I.add(slab(s*k,.0060,(0,0,.001),'#f6d877','clay',.6,.001,cen=(0,0),rings=2,plane='xy',back=False,paint=white).at(M@m))
    I.add(ell(tuple(c0+np.cross(u,d)*0),(.052,.052,.052),GO,'metal',12,18)); return I
def MoonS():      # 초승달 의자
    I=Item('MoonS'); yl='#f4d26c'; a=np.linspace(math.radians(-172),math.radians(8),57); n=len(a); R=.330; cx,cy=0,.395; t=np.linspace(0,1,n); th=.020+.082*np.sin(pi*t)**.85; C=np.stack([cx+R*np.cos(a)*(1.0),cy+R*np.sin(a),0*a],-1); I.add(tube(C,th,yl,m=26,up=(0,0,1),flat=1.05,paint=lambda c:.64+top(c,.08)+spk(c,.012,8)))
    I.add(*pillow(.330,.200,.085,(0,.176,.0),'#8fa6de',M=T(0,.180,.004),tuft=lambda X,Z:-.012*np.exp(-(X**2+Z**2)/.0011))); I.add(slab(star(.026,.50,41)[:,[0,1]]*[1,1],.010,(0,0,0),'#f8e08f','cloth',.7,.001,cen=(0,0),rings=2,plane='xy').at(T(0,.222,.016,-90))); 
    for s in (-1,1): I.add(tube(path([(s*.150,.110,-.010),(s*.185,.050,-.070),(s*.195,.012,-.100)],9),np.linspace(.030,.022,9),'#e3bd55',m=14,up=(0,0,1),paint=clay(.06)),tube(path([(s*.150,.110,.010),(s*.185,.050,.070),(s*.195,.012,.100)],9),np.linspace(.030,.022,9),'#e3bd55',m=14,up=(0,0,1),paint=clay(.06)))
    e=C[-1]; I.add(rod([tuple(e+(0,.004,0)),tuple(e+(-.052,.018,0)),tuple(e+(-.092,-.014,0)),tuple(e+(-.096,-.060,0))],.0036,'#b9a36a','cloth',n=15,nr=7),puffy(star(.044,.50,51),.0170,'#fbe48e',lambda c:np.clip(np.array([250,222,120.])+(np.array([255,246,196.])-np.array([250,222,120.]))*np.clip(1-np.hypot(c.P[...,0],c.P[...,1])/.036,0,1)[...,None],0,255),'lamp').at(T(e[0]-.096,e[1]-.092,e[2]))); return I
def StarL():      # 별 등불
    I=Item('StarL'); w=wood(1.,4); I.add(lathe([(0,0),(.095,0),(.105,.010),(.096,.034),(.050,.052),(.034,.070)],nr=30,col='#a2714a',kind='wood',round_=16,paint=clay(.05)),rod([(0,.050,0),(.006,.40,0),(0,.740,0)],[.0270,.0215,.0195],'#b07c4f','wood',n=11,nr=12,paint=w),hoop([(.0245*math.cos(t),.600,.0245*math.sin(t)) for t in np.linspace(0,2*pi,21)],circ(.0075,8),'#e6d3a8','cloth')); I.add(puffy(star(.150,.52,81,.13),.058,'#fbe48e',lambda c:np.clip(np.array([247,206,96.])+(np.array([255,246,196.])-np.array([247,206,96.]))*np.clip(1.12-np.hypot(c.P[...,0],c.P[...,1])/.115,0,1)[...,None],0,255),'lamp').at(T(0,.822,0))); return I
def SkyB():      # 별자리 판(글과 그림은 게임에서 얹음): 나무 틀, 남색 천
    I=Item('SkyB'); w=wood(1.,5); W,H=.86,.60; y0=.36; I.add(*[beam((s*(W/2-.01),.0,-.012),(s*(W/2-.01),y0+H+.05,-.012),.056,.050,.016,'#b07c4f',up=(0,0,1),mid=2,paint=w) for s in (-1,1)],box((0,y0+H/2,0),(W-.03,H,.030),.008,'#34406e',ax=0,paint=lambda c:.60+(felt(.02)(c)-.64)),*[box((0,y,.004),(W+.02,.052,.052),.016,'#c08a57',paint=w) for y in (y0,y0+H)],*[ell((s*(W/2-.01),y0+H+.070,-.012),(.036,.030,.034),GO,'metal',10,16) for s in (-1,1)]); return I
A31=[Scope,MoonS,StarL,SkyB]
if __name__=='__main__':
    q=sys.argv[1] if len(sys.argv)>1 else ''; bake([f() for f in A31 if q in ('','all') or f.__name__ in q.split(',')],'fine_star' if q=='all' else 'fine_test',2048,2048 if q!='all' else 1024,den=420)
