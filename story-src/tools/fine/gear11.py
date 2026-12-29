# 밤의 다리 골짜기의 물건(받은 그림 25, 2026-12-30): 층진 밤나무 셋, 돌등(켜짐·꺼짐), 널빤지와 널빤지 더미, 밧줄 묶음, 빛나는 버섯, 말뚝. 앞 = +z. python3 gear11.py [이름,이름] → fine_night
from gear9 import *
from nature import Pine
STN=['#8d899b','#817d90','#9a96a8']
def pyr(w0,w1,y0,y1,r,col,n=3,**k):      # 위로 갈수록 좁은 네모 기둥
    ys=np.linspace(y0,y1,n); L=[]; 
    for i,y in enumerate(ys): t=(y-y0)/(y1-y0); w=w0+(w1-w0)*t; L.append((y,w))
    rows=[np.stack([rrect(max(.004,L[0][1]*s),max(.004,L[0][1]*s),r*s)[:,0],np.full(13,y0+dy),rrect(max(.004,L[0][1]*s),max(.004,L[0][1]*s),r*s)[:,1]],-1) for s,dy in ((.02,0),(.90,0),(.985,r*.35))]
    rows+=[np.stack([rrect(w,w,r)[:,0],np.full(13,y),rrect(w,w,r)[:,1]],-1) for y,w in ([(y0+r,L[0][1])]+L[1:-1]+[(y1-r,L[-1][1])])]
    rows+=[np.stack([rrect(L[-1][1]*s,L[-1][1]*s,r*s)[:,0],np.full(13,y1-dy),rrect(L[-1][1]*s,L[-1][1]*s,r*s)[:,1]],-1) for s,dy in ((.985,r*.35),(.90,0),(.02,0))]
    P=np.array(rows); o=P-np.array([0,(y0+y1)/2,0]); return Part(P,col,'clay',(0,1),out=o,paint=k.pop('paint',rockp),**k)
def roof(w,y,h,col):      # 처마 끝이 살짝 들린 네모 지붕
    a=np.linspace(0,2*pi,49); sq=lambda s,rr:np.stack([np.sign(np.cos(a+pi/4))*0+0*a,0*a],-1); R=[]; 
    def ringq_(half,yy,up,k=.86):      # 둥근 네모 테두리, 귀가 up 만큼 올라감
        c,s=np.cos(a),np.sin(a); q=(np.abs(c)**6+np.abs(s)**6)**(-1/6)*half; x,z=c*q,s*q; cor=(np.abs(np.sin(2*a))**4); return np.stack([x,yy+up*cor,z],-1)
    for half,yy,up in ((w*.02,-.030,0),(w*.72,-.030,0),(w*.97,-.022,.022),(w,.004,.028),(w*.985,.030,.030),(w*.90,.050,.022),(w*.66,h*.46,.006),(w*.44,h*.76,0),(w*.27,h*.97,0),(w*.20,h,0),(.004,h*1.01,0)): R.append(ringq_(half,y+yy,up))
    P=np.array(R); return Part(P,col,'clay',(0,1),out=P-np.array([0,y+h*.3,0]),paint=rockp)
def LanS():
    I=Item('LanS'); c=STN; I.add(pyr(.385,.350,-.03,.155,.030,c[1]),pyr(.262,.198,.145,.560,.026,c[0],4),pyr(.300,.300,.545,.640,.022,c[2]))
    for sx in (-1,1):
        for sz in (-1,1): I.add(box((sx*.108,.735,sz*.108),(.030,.215,.030),.007,c[0],'clay',ax=1,paint=rockp))
    I.add(*[box((0,yy,0),(.246,.026,.246),.008,c[0],'clay',paint=rockp) for yy in (.638,.842)],roof(.200,.862,.135,'#7d7f96'),ell((0,1.032,0),(.052,.050,.052),'#85879c','clay',9,14)); return I
def glowbox(name,lit):      # 돌등의 창
    I=Item(name); f=(lambda c:(lambda e:np.stack([255-4*e,238-52*e,186-96*e],-1))(np.clip(1.25*np.hypot(c.P[...,1]-.735+.02,np.minimum(np.abs(c.P[...,0]),np.abs(c.P[...,2])))/.13-.12,0,1))) if lit else (lambda c:np.stack([70-18*c.b,66-18*c.b,92-22*c.b],-1)); I.add(box((0,.738,0),(.196,.186,.196),.006,'#ffe9b0' if lit else '#4a4760','lamp' if lit else 'clay',ax=1,ao=0 if lit else 1,paint=f)); return I
WDK=['#a37455','#96694c','#ad7d5d','#9c6e50']
def plank(L,W,t,col,M,seed=0,lo=1):      # 골이 두 줄 난 두툼한 널: 길이가 x
    q=N(seed); o=[]
    for i in range(3): w=W/3; o+=[p.at(M@T(0,t/2,(i-1)*w)@T(rx=-90)) for p in board(rc(-L/2+q.uniform(-.004,.006),-w/2,L/2+q.uniform(-.006,.004),w/2),t,.013,0,np.clip(hexc(col)*q.uniform(.95,1.05),0,255),along='x',c=.004,lo=lo,paint=wood(1.15,7),edge=wood(1.,4),back=True)]
    return o
def PlkS():
    I=Item('PlkS'); L=1.18; W=.27; t=.088; q=N(5); k=0
    for y,zs,ry,x0 in ((0,(-.30,0,.30),0,0),(t+.004,(-.20,.10),3,.02),(2*t+.008,(-.14,.15),-5,-.02)):
        for z in zs: I.add(*plank(L*q.uniform(.95,1.03),W,t,WDK[k%4],T(x0+q.uniform(-.03,.03),y,z,ry=ry+q.uniform(-3,3)),20+k)); k+=1
    I.add(*plank(L*.98,W,t,WDK[1],T(.03,3*t+.012,-.05,ry=13),40),*plank(L*.95,W,t,WDK[2],T(-.02,4*t+.016,.06,ry=-9),41)); return I
def Coil(name,seed=0,R=.185,r=.036,turns=3.6):
    I=Item(name); q=N(seed); th=np.linspace(0,2*pi*turns,int(turns*17)); y=r+th/(2*pi)*r*1.86; rr=R+.008*np.sin(th*1.3+seed); P=np.stack([rr*np.cos(th),y,rr*np.sin(th)],-1); a0=seed*1.1; e0=np.array([[R*1.95,r,-.10-R*.4],[R*1.6,r,-R*.62],[R*1.25,r,-R*.34]]); e1=np.array([[0,0,0]]); d=np.array([-math.sin(th[-1]),0,math.cos(th[-1])]); n_=np.array([math.cos(th[-1]),0,math.sin(th[-1])]); p1=P[-1]; tail=np.array([p1+d*.07+n_*.012+[0,.004,0],p1+d*.13+n_*.055-[0,.045,0],p1+d*.17+n_*.10-[0,.14,0],[*(p1+d*.20+n_*.15)[[0]],r+.02,(p1+d*.20+n_*.15)[2]],[*(p1+d*.24+n_*.24)[[0]],r,(p1+d*.24+n_*.24)[2]]]); A=np.concatenate([e0,P[1:],tail]); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(A,axis=0),axis=1))]; I.add(rope(np.array([np.interp(np.linspace(0,s[-1],int(s[-1]/.055)),s,A[:,i]) for i in range(3)]).T,r,0,'#cfae85',tw=int(s[-1]/.115),nr=9)); return I
def Mush(name,col,L):      # 빛나는 버섯 무리: [(x, z, 크기)]
    I=Item(name); c=hexc(col)
    for x,z,s in L:
        capf=lambda q_,s=s:np.clip(c+(255-c)*np.clip(.30+.62*np.exp(-((q_.P[...,1]-.150*s)/(.052*s))**2)+.10*q_.N[...,1],0,.92)[...,None],0,255)
        I.add(lathe([(0,.108*s),(.030*s,.104*s),(.066*s,.098*s),(.078*s,.106*s),(.079*s,.122*s),(.070*s,.152*s),(.050*s,.176*s),(.024*s,.189*s),(0,.192*s)],(x,0,z),16,col,'lamp',paint=capf),lathe([(.030*s,-.01),(.027*s,.02*s),(.021*s,.06*s),(.024*s,.112*s)],(x,0,z),10,col,'lamp',paint=lambda q_:np.clip(c+(255-c)*.62*np.ones(q_.a.shape)[...,None]*(1-.0*q_.a[...,None])-28*(1-np.clip(q_.P[...,1]/.06,0,1))[...,None],0,255)))
    return I
def StakeB(): I=Item('StakeB'); I.add(lathe([(0,-.05),(.050,-.05),(.050,.10),(.047,.52),(.042,.565),(.020,.585),(0,.587)],nr=13,col='#94694c',kind='wood',paint=lambda c:.60+grain(c,(3,50),.035)),*wraps(.40,.047)); return I
NIGHT=[lambda:Pine('PineD1','#4f8089',1,1.42,.43,3,8),lambda:Pine('PineD2','#7c9c74',4,1.40,.44,3,8),lambda:Pine('PineD3','#467a74',8,1.55,.45,3,8),lambda:Pine('PineD4','#5d8f96',12,1.12,.36,3,7),LanS,lambda:glowbox('LanG',1),lambda:glowbox('LanU',0),PlkS,lambda:Coil('Coil1',0),lambda:Coil('Coil2',2),lambda:Mush('MushY','#ffdf95',[(0,0,1.25),(.13,.05,.72)]),lambda:Mush('MushM','#8ff0dc',[(0,0,1.),(-.10,.06,.62)]),lambda:Mush('MushV','#e0b4f4',[(0,0,1.05)]),StakeB]
if __name__=='__main__':
    A=[f() for f in NIGHT]; W_=sys.argv[1].split(',') if len(sys.argv)>1 else None; bake([i for i in A if not W_ or i.name in W_],'fine_night' if not W_ else 'fine_test',2048,1024,den=300)
