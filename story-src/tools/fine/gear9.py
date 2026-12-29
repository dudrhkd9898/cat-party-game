# 고양이 얼굴 바위의 돌(받은 그림 23): 문을 두른 돌 아치, 앞 계단의 돌기둥, 책방 간판. 앞 = +z. python3 gear9.py [이름,이름] → fine_gate
from gear8 import *
STO=('#dcc6b8','#d3baac','#e4d1c2','#cdb3a7')
def arcst(r0,r1,a0,a1,g=.012,n=6,cy=0.,w=None): t=np.linspace(math.radians(a0),math.radians(a1),n); return sg.Polygon([(r1*math.cos(q),cy+r1*math.sin(q)) for q in t]+[(r0*math.cos(q),cy+r0*math.sin(q)) for q in t[::-1]]).buffer(-g)
rockp=lambda c:.62+.05*np.clip(c.N[...,1],-1,1)+.022*(lambda g:g/max(g.std(),1e-6))(gaussian_filter(np.random.default_rng(5+c.id).standard_normal(c.a.shape),9,mode='nearest'))
def ArchD(w=.545,s=.50,t=.215,D=.42):
    I=Item('ArchD'); q=N(3); e=np.linspace(0,180,10); 
    for i,(a,b) in enumerate(zip(e,e[1:])): I.add(*board(arcst(w,w+t+q.uniform(-.012,.02),a,b,.008,5,s),D+q.uniform(-.03,.03),.045,0,STO[i%4],'clay',c=.022,h=.06,paint=rockp,edge=rockp,back=True))
    for sx in (-1,1):
        ys=[-.04,.255,s]; 
        for k,(y0,y1) in enumerate(zip(ys,ys[1:])): x0,x1=sorted((sx*w,sx*(w+t+q.uniform(0,.025)))); I.add(*board(rc(x0,y0,x1,y1).buffer(-.008),D+q.uniform(-.02,.04),.045,0,STO[(k*2+(sx>0))%4],'clay',c=.022,h=.06,paint=rockp,edge=rockp,back=True))
    return I
def blockp(w,h,d,y,col,seed): 
    q=N(seed); L=[(np.array(v,float),1.) for v in ((1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1))]+[(nrm(np.array(v,float)+q.normal(0,.12,3)),1.30+q.uniform(-.05,.05)) for v in ((1,1,1),(1,1,-1),(-1,1,1),(-1,1,-1),(1,-1,1),(-1,-1,1))]; return ell((0,y+h/2,0),(w/2,h/2,d/2),col,'clay',15,28,f=lambda D:facet(L,D,18.),paint=rockp)
def GateP(): I=Item('GateP'); return I.add(box((0,.17,0),(.42,.38,.46),.055,STO[0],'clay',paint=rockp),box((.01,.505,0),(.38,.30,.42),.055,STO[2],'clay',paint=rockp))
def GateB(): return Item('GateB').add(box((0,.20,0),(.44,.52,.54),.06,STO[1],'clay',paint=rockp))
def ShopS():      # 책방 간판: 글자는 게임에서. 앞면 가운데가 (0,0,0)
    I=Item('ShopS'); I.add(*sign(1.02,.34,0,0,0,0,.05,.060,.042,'#a8744a','#e0b27c')); I.add(*[rope([(sx*.36,.15,0),(sx*.36,.30,-.02),(sx*.33,.42,-.06)],.012,9,'#dfc49a') for sx in (-1,1)]); return I
def LPole(): I=Item('LPole'); I.add(lathe([(0,-.05),(.062,-.05),(.060,.4),(.054,1.4),(.050,2.30),(.044,2.35),(0,2.36)],nr=14,col=BR,kind='wood',paint=lambda c:.60+grain(c,(3,60),.035)-.10*np.exp(-((np.sin(np.arctan2(c.P[...,0],c.P[...,2])*5+np.sin(c.P[...,1]*4))+1)/.10)**2)),*wraps(2.12,.053)); return I
LAMPC=['#efe3cf','#f0625a','#ffc62f','#4f98e4','#5fbb62','#a585d6']      # 안 켜진 것, 빨 노 파 초 보
def LampR(i):      # 둥근 종이 등(그림 24). 매다는 점이 (0,.17,0), 가운데가 (0,0,0)
    I=Item(f'LampR{i}'); t=np.linspace(.42,pi-.42,9); pr=[(.128*math.sin(a),-.128*math.cos(a)) for a in t]; c=hexc(LAMPC[i]); rib=lambda y:np.exp(-((np.abs(((y+.128)/.032)%1-.5)-.5)/.13)**2)
    def pt(q): y=q.P[...,1]; e=np.clip((.5+.5*q.N[...,2])*.9+.12,0,1); v=(c+(255-c)*(.40 if i else .55)*np.exp(-((y+.012)/.075)**2)[...,None]*e[...,None]); return np.clip(v*(1-(.17 if i else .13)*rib(y))[...,None]*(1 if i else .93),0,255)
    I.add(lathe(pr,nr=18,col=LAMPC[i],kind='lamp',paint=pt)); cp=lambda y,u:lathe([(0,y),(.054,y),(.057,y+u*.018),(.046,y+u*.027),(0,y+u*.028)][::int(u)],nr=10,col='#b07d4c',kind='wood',paint=w3); I.add(cp(.110,1),cp(-.110,-1)); a=np.linspace(-.5,pi+.5,7); return I.add(rod([(.020*math.cos(k),.146+.020*math.sin(k),0) for k in a],.0062,'#b07d4c','wood',nr=5,up=(0,0,1)))
GATE=[ArchD,GateP,GateB,ShopS,LPole,*[lambda i=i:LampR(i) for i in range(6)]]
if __name__=='__main__':
    A=[f() for f in GATE]; W_=sys.argv[1].split(',') if len(sys.argv)>1 else None; bake([i for i in A if not W_ or i.name in W_],'fine_gate' if not W_ else 'fine_test',1024,1024,den=300)
