# 폭포 뒤 동굴의 물건 (받은 그림 22, 2026-12-29): 빛나는 수정, 고사리, 책상·의자·펼친 책·등잔. 앞 = +z. python3 gear8.py [이름,이름] → fine_cave_
from gear7 import *
N=lambda seed:np.random.default_rng(seed)
def gem(I,x,z,h,r,col,lean=(0,0),n=6,seed=0,y0=-.03):      # 육각 수정: 아래는 짙고 위는 밝으며 모서리가 빛남
    q=N(seed); a0=q.uniform(0,1.05); k=[(r*.80,0),(r*.94,h*.30),(r,h*.66),(r*.985,h*.735),(r*.52,h*.90),(r*.06,h)]; c=hexc(col); lo=c*.80; hi=np.clip(c+(255-c)*.62,0,255); M=T(x,y0,z,rx=lean[1],rz=-lean[0])
    for i in range(n):      # 면마다 따로(각진 면)
        a,b=a0+i*2*pi/n,a0+(i+1)*2*pi/n; P=np.array([[(rr*((1-t)*math.sin(a)+t*math.sin(b)),y,rr*((1-t)*math.cos(a)+t*math.cos(b))) for t in (0,.5,1)] for rr,y in k]); m=(a+b)/2; tone_=.80+.34*(.5+.5*math.sin(m*1.0+.9)); 
        def pt(c_,tn=tone_):
            y=c_.P[...,1]/h; e=np.abs(c_.b*2-1); t=np.clip(y,0,1); v=lo+(hi-lo)*(t**1.1)[...,None]; v=v*tn; ed=np.exp(-((1-e)/.10)**2)+.8*np.exp(-((y-.70)/.018)**2)*(y<.76); v=v+(255-v)*np.clip(ed*.55,0,.75)[...,None]; return np.clip(v+10*np.sin(y*9+m*3)[...,None]*(1-t[...,None]),0,255)
        I.add(Part(P,col,'lamp',(0,0),paint=pt,out=np.broadcast_to([math.sin(m),.2,math.cos(m)],P.shape)).at(M))
    return I
def Cry1(): I=Item('Cry1'); gem(I,0,0,.56,.088,'#a98af0',(0,2),seed=1); gem(I,-.145,.02,.33,.066,'#6fd6e6',(-15,0),seed=2); gem(I,.120,.055,.28,.058,'#b79af5',(17,-8),seed=3); return I      # 보라가 큰 것
def Cry2(): I=Item('Cry2'); gem(I,0,0,.54,.092,'#74dede',(0,2),seed=4); gem(I,-.155,.03,.32,.068,'#7be3df',(-16,0),seed=5); gem(I,.150,.02,.34,.062,'#b092f3',(20,0),seed=6); gem(I,-.040,.115,.20,.050,'#8ae6e4',(-4,-14),seed=7); return I      # 하늘빛이 큰 것
def Cry3(): I=Item('Cry3'); gem(I,0,0,.30,.060,'#74dede',(4,2),seed=8); gem(I,.09,.02,.20,.045,'#b092f3',(18,-6),seed=9); return I
def Fern1(name='Fern1',n=7,L=.42,seed=1,m=8):      # 고사리: 활처럼 휜 줄기마다 도톰한 작은 잎이 양쪽으로 줄지어 남
    I=Item(name); q=N(seed); Ms=[]; tip=[]
    for i in range(n):
        ry=T(0,0,0,ry=i/n*360+q.uniform(-14,14)); l=L*q.uniform(.80,1.10); lift=math.radians(q.uniform(56,70)); arc=math.radians(q.uniform(62,88)); th=lambda s:lift-arc*s/l; g=np.linspace(0,l,60); py=np.cumsum(np.sin(th(g)))*(g[1]-g[0]); pz=np.cumsum(np.cos(th(g)))*(g[1]-g[0])+.012; pos=lambda s:np.array([0,np.interp(s,g,py),np.interp(s,g,pz)])
        I.add(rod([tuple(pos(s)) for s in np.linspace(0,l*.96,6)],[.011,.008,.004],'#7fa850','clay',nr=5,cap=0).at(ry))
        for k in range(m):
            t=(k+.9)/(m+.55); s=t*l; w=.092*math.sin(min(1.,t*1.5+.25)*pi/2)*(1-t**2.4)*1.02+.016; a=math.radians(20+34*t); tn=np.array([0,math.sin(th(s)),math.cos(th(s))]); up=np.array([0,math.cos(th(s)),-math.sin(th(s))])
            for sd in (1,-1):
                d=nrm(np.array([sd,0,0])*math.cos(a)+tn*math.sin(a)-up*.22); y=nrm(up-d*(up@d)); x=np.cross(y,d); M=np.eye(4); M[:3,:3]=np.stack([x*l/m*1.02,y*.030,d*w],1); M[:3,3]=pos(s); Ms.append(ry@M)
        y=np.array([0,math.cos(th(l)),-math.sin(th(l))]); d=np.array([0,math.sin(th(l)),math.cos(th(l))]); M=np.eye(4); M[:3,:3]=np.stack([np.array([1.,0,0])*.044,y*.026,d*.060],1); M[:3,3]=pos(l*.90); Ms.append(ry@M)
    q0=ell((0,0,.48),(.50,.42,.54),'#86b45a','clay',5,7,f=lambda D:1-.18*np.clip(D[...,2],0,1),ao=.5,paint=lambda c:.60+.10*c.N[...,1]-.17*np.exp(-(c.P[...,0]/.07)**2)*(c.N[...,1]>0)+.06*c.P[...,2]); q0.wb=None; q0.la=.09; return I.add(q0.at(*Ms))
def DeskB():
    I=Item('DeskB'); c='#c98f58'; W,D,H=.98,.50,.46; I.add(*[p.at(T(0,H-.030,z,ry=0)@T(rx=-90)) for i,z in enumerate((-.168,0,.168)) for p in board(rc(-W/2,-.080,W/2,.080),.060,.016,0,np.clip(hexc(c)*(1+.05*(i-1)),0,255),along='x',c=.012,paint=wood(1.1,7),back=True)])
    for sx in (-1,1):
        for sz in (-1,1): I.add(beam((sx*.425,0,sz*.205),(sx*.360,H-.055,sz*.150),.082,.082,.016,'#b97f4c',up=(0,0,1),mid=1,paint=w3))
        I.add(beam((sx*.405,.145,-.17),(sx*.405,.145,.17),.050,.046,.010,'#b97f4c',paint=w3))
    return I.add(beam((-.39,.150,0),(.39,.150,0),.046,.050,.010,'#b97f4c',paint=w3),box((0,H-.085,0),(.78,.05,.32),.01,'#a8703f',paint=w3))
def StoolR():
    I=Item('StoolR'); c='#c98f58'; I.add(slab(circ(.150,30),.062,(0,.245,0),c,'wood',.9,.004,cen=(0,0),rings=4,paint=lambda c_:.64+.045*np.sin(np.hypot(c_.P[...,0]-.012,c_.P[...,2])*150)+grain(c_,(2,30),.02)))
    for i in range(4): a=pi/4+i*pi/2; I.add(rod([(math.sin(a)*.150,0,math.cos(a)*.150),(math.sin(a)*.100,.225,math.cos(a)*.100)],[.030,.027],'#b97f4c',nr=10,paint=w3))
    for i in range(4): a=pi/4+i*pi/2; b=a+pi/2; I.add(rod([(math.sin(a)*.130,.095,math.cos(a)*.130),(math.sin(b)*.130,.095,math.cos(b)*.130)],.016,'#b97f4c',nr=8,paint=w3,cap=0))
    return I
def BookO():      # 펼친 책. 가운데 바닥이 (0,0,0)
    I=Item('BookO'); W,D=.205,.255; I.add(*[p.at(T(0,.008,0,rx=-90)) for p in board(rc(-W-.012,-D/2-.010,W+.012,D/2+.010),.014,.005,0,'#a8593c','cloth',along='y',c=.012,paint=felt(.02),back=True)])
    for s in (1,-1):
        n=11; x=np.linspace(0,1,n); top=.030+.030*np.sin(np.clip(x*1.25,0,1)*pi)**1.0*(1-x*.35)+.004; P=[]
        for z in (-D/2,-D/2+.001,-D/2+.004,D/2-.004,D/2-.001,D/2): e=.0 if abs(abs(z)-D/2)<.0005 else 1.; P.append(np.stack([s*x*W,np.where(e,top,.016),np.full(n,z)],-1))
        I.add(Part(np.array(P),'#f6ead0','cloth',(0,0),out=np.broadcast_to([0,1.,0],(6,n,3)),paint=lambda c:.70-.14*np.exp(-((c.P[...,0])/.020)**2)-.05*((np.abs(((c.P[...,2]+.10)/.022)%1-.5)<.10)&(np.abs(c.P[...,0])>.032)&(np.abs(c.P[...,0])<.178)&(np.abs(c.P[...,2])<.095)).astype(float)*2.6))
        I.add(Part(np.array([[(s*W,.014,z),(s*W,top[-1],z)] for z in np.linspace(-D/2,D/2,4)]),'#eadbb8','cloth',(0,0),out=np.broadcast_to([float(s),0,0],(4,2,3)),paint=lambda c:.62+.10*np.sin(c.P[...,1]*900)))
    return I
def LampO():      # 손잡이 달린 등잔
    I=Item('LampO'); m='#6f655d'; I.add(lathe([(0,0),(.072,0),(.078,.008),(.076,.022),(.058,.034),(.052,.050),(.058,.058),(.050,.066),(0,.066)],nr=22,col=m,kind='metal'),lathe([(.044,.064),(.058,.085),(.062,.115),(.054,.150),(.042,.176)],nr=20,col='#ffe9ae',kind='lamp',paint=glow('#fffbe6','#f6c46a',1.4,(0,.115,.02),(.055,.060,.060))),lathe([(.040,.172),(.060,.174),(.066,.184),(.058,.198),(.036,.212),(.030,.226),(.034,.234),(.018,.246),(0,.248)],nr=22,col=m,kind='metal'))
    I.add(*[rod([(s*.056,.050,0),(s*.082,.075,0),(s*.086,.125,0),(s*.074,.170,0),(s*.058,.186,0)],.0062,m,'metal',12,7,(0,0,1)) for s in (1,-1)]); a=np.linspace(-.35,pi+.35,17); I.add(rod([(.044*math.cos(t),.268+.046*math.sin(t),0) for t in a],.0062,m,'metal',nr=7,up=(0,0,1))); return I
CAVE=[Cry1,Cry2,Cry3,Fern1,lambda:Fern1('Fern2',6,.34,5,7),DeskB,StoolR,BookO,LampO]
if __name__=='__main__':
    A=[f() for f in CAVE]; W_=sys.argv[1].split(',') if len(sys.argv)>1 else None; bake([i for i in A if not W_ or i.name in W_],'fine_cavein' if not W_ else 'fine_test',1024,1024,den=330)
