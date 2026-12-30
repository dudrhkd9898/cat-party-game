# 마시멜로 굽기의 물건(2026-12-30): 꾸러미 상자, 막대, 마시멜로, 낙하산 대신 풍선. python3 gear23.py [이름,이름] → fine_test
from gear22 import *
from gear4 import *
WH='#fff6e9'; PK='#f7b6bd'
def mallow(c,r,h,col,M=None,nr=18,rn_=16,**k):      # 말랑한 원기둥
    p=lathe([(0,-h),(r*.72,-h),(r*.93,-h*.90),(r,-h*.62),(r*1.02,0),(r,h*.62),(r*.93,h*.90),(r*.72,h),(0,h)],nr=nr,col=col,kind='cloth',round_=rn_,paint=lambda c_:.70+(plain(c_)-.64)*1.2+.03*np.clip(c_.N[...,1],-1,1),**k); m=T(*c); return p.at(m if M is None else m@M)
def Mal(): I=Item('Mal'); I.add(mallow((0,0,0),.052,.050,WH)); return I
def MalStk():      # 막대: 손잡이 (0,0,0) 에서 -z 로 1m
    I=Item('MalStk'); I.add(rod([(0,0,.10),(.004,.006,-.25),(-.004,.002,-.62),(0,0,-1.0)],[.0135,.0125,.0105,.0075],'#a8714a','wood',n=17,nr=9,paint=w_(3))); I.add(rod([(0,0,.115),(0,0,-.02)],[.0165,.0165],'#e2574e','cloth',n=7,nr=10,paint=lambda c:.62+.10*np.sin(c.a*46)+(plain(c)-.64))); return I
def MalBox():      # 나무 상자에 담긴 마시멜로
    I=Item('MalBox'); W,D,H=.215,.160,.200; q=np.random.default_rng(3)
    for k in range(3):
        y=.032+k*.064
        for s in (-1,1): I.add(box((0,y,s*D),(W*2+.020,.056,.018),.006,[PLK,'#c98d5a','#b97f54'][k],paint=w_(4)),box((s*W,y,0),(.018,.056,D*2-.014),.006,['#c98d5a',PLK,'#b97f54'][k],ax=2,paint=w_(4)))
    for sx in (-1,1):
        for sz in (-1,1): I.add(box((sx*(W-.014),.100,sz*(D-.012)),(.026,.200,.026),.006,BRK,ax=1,paint=w_(3)))
    I.add(slab(rrect(W*2-.02,D*2-.02,.02),.020,(0,.120,0),'#f0dcc0','cloth',.5,cen=(0,0),rings=3,back=False))
    n=0
    for iy,(m,h) in enumerate(((15,.158),(9,.214),(3,.262))):
        for i in range(m): a=i*2.399+iy; r=math.sqrt((i+.45)/m)*(1-.22*iy); x,z=math.cos(a)*r*(W-.060),math.sin(a)*r*(D-.054); I.add(mallow((x,h+q.uniform(-.012,.012),z),.045,.040,[WH,WH,PK][n%3],T(0,0,0,q.uniform(-80,80),q.uniform(0,180),q.uniform(-60,60)),nr=13,rn_=11,den=.8)); n+=1
    # 앞의 이름표: 마시멜로 그림
    I.add(slab(rrect(.190,.105,.018,4),.012,(0,.098,D+.014),'#fdeecb','cloth',.5,cen=(0,0),rings=3,plane='xy',back=False)); I.add(*[slab(rrect(.036,.040,.012,4),.010,(x,.098+y,D+.024),c,'cloth',.6,.003,cen=(0,0),rings=3,plane='xy',back=False) for x,y,c in ((-.048,.0,'#fffaf0'),(.0,.006,PK),(.048,.0,'#fffaf0'))])
    # 옆에 기대어 둔 막대 셋
    for i,(x,c) in enumerate(((-.13,'#e2574e'),(-.02,'#ffc02e'),(.09,'#4fb061'))): I.add(rod([(x-.02,.0,D+.115-.02*i),(x+.02,.30,D+.050-.012*i),(x+.045,.52,D+.012-.008*i)],[.0095,.0085,.0065],'#a8714a','wood',n=9,nr=8,paint=w_(3)),rod([(x-.021,.004,D+.114-.02*i),(x-.012,.085,D+.095-.018*i)],[.0118,.0118],c,'cloth',n=5,nr=9))
    return I
def Ball3():      # 상자를 매단 풍선 셋
    I=Item('Ball3')
    for x,y,z,c,s in ((-.115,.62,.0,'#ef6f68',1.),(.105,.70,.02,'#ffc83d',1.06),(.0,.50,.085,'#6aaee6',.92)):
        pr=[(0,-.118),(.010,-.112),(.030,-.088),(.066,-.036),(.084,.020),(.082,.066),(.060,.104),(.028,.122),(0,.127)]; I.add(lathe([(r*s,v*s) for r,v in pr],(x,y,z),20,c,'clay',round_=18,paint=lambda c_:.68+(plain(c_)-.64)+.10*np.clip(c_.N[...,1]*.6+c_.N[...,2]*.5,0,1)**3),lathe([(0,-.020),(.014,-.018),(.010,-.008),(.006,0)],(x,y-.112*s,z),10,c,'clay')); I.add(rod([(x,y-.128*s,z),(x*.55,y*.42,z*.6),(x*.2,0,0)],.0030,'#fbf3e2','cloth',n=13,nr=5))
    return I
MALLOW=[Mal,MalStk,MalBox,Ball3]
if __name__=='__main__':
    A=sys.argv[1] if len(sys.argv)>1 else ''; L=[f() for f in MALLOW]; bake([o for o in L if not A or o.name in A.split(',')],'fine_test',1024,1024,den=520)
