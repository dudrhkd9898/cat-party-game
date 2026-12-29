# 숲의 나무·덤불·꽃·통나무·돌 (받은 그림 20, 21, 23). 여러 곳에서 함께 씀(한 그루씩 여러 번 찍어 냄). python3 nature.py [이름,이름] → co/data/fine_tree.json, co/img/fine_tree.webp
from gear6 import *
TRK='#9a6b4c'; N=lambda seed:np.random.default_rng(seed)
def lump(seed,amp=.035,n=7,fq=3.2):      # 울퉁불퉁한 덩어리의 반지름 배율
    q=N(seed); A=q.normal(0,1,(n,3)); A/=np.linalg.norm(A,axis=1,keepdims=True); ph=q.uniform(0,6.28,n); F=q.uniform(.7,1.5,n)*fq; return lambda D:1+amp*sum(np.sin((D@A[i])*F[i]+ph[i]) for i in range(n))/math.sqrt(n)*1.2
def leafy(seed,k=1.):      # 잎 덩어리의 색: 작은 혹과 초승달 모양의 옅은 그늘
    def f(c):
        q=N(seed+c.id); D=nrm(c.N); t=.62+.10*np.clip(c.N[...,1],-1,1)*k
        for i in range(9):
            d=nrm(q.normal(0,1,3)*np.array([1,.8,1])); a=np.arccos(np.clip(D@d,-1,1)); r=q.uniform(.16,.24); e=nrm(np.cross(d,[.1,1,.2])); s=(D-(D@d)[...,None]*d)@np.cross(d,e); t=t+k*(.055*(1-sm(r*.8,r*1.05,a))-.10*np.exp(-((a-r*1.08)/.045)**2)*sm(.0,-.10,s))
        n=gaussian_filter(q.standard_normal(c.a.shape),7,mode='wrap'); return t+.020*n/max(n.std(),1e-6)
    return f
def crown(I,L,col,seed,nu=10,nr=16):      # 잎 덩어리들
    for i,(x,y,z,r) in enumerate(L): I.add(ell((x,y,z),(r,r*.90,r),col,'clay',nu,nr,f=lump(seed+i,.030),paint=leafy(seed+i)))
    return I
def trunk(I,H,r,forks,col=TRK,seed=0,nr=11):      # 아래가 벌어진 줄기와 갈라진 가지
    pr=[(r*1.75,0),(r*1.42,.03),(r*1.12,.10),(r*.98,.22),(r*.92,H*.7),(r*.95,H)]
    I.add(lathe(pr,nr=nr,col=col,kind='wood',round_=9,bump=lambda a,t:1+.10*np.sin(a*4+seed)*np.clip(1-t*3,0,1)+.03*np.sin(a*3+seed),paint=lambda c:.60+grain(c,(3,30),.03)-.13*np.exp(-((np.sin(np.arctan2(c.P[...,0],c.P[...,2])*5+seed+np.sin(c.P[...,1]*9))+1)/.12)**2)))
    for x,y,z in forks: I.add(rod([(x*.10,H*.62,z*.10),(x*.55,H*.62+(y-H*.62)*.55,z*.55),(x,y,z)],[r*.62,r*.50,r*.42],col,n=5,nr=7,paint=w3,cap=0))
    return I
def TreeN(name,col,seed,s=1.,w=1.):
    I=Item(name); trunk(I,.50*s,.062*s,[(.20*s,.62*s,.05*s),(-.20*s,.62*s,.04*s),(.02,.64*s,-.18*s)],seed=seed)
    L=[(0,1.105,0,.350),(-.245*w,.800,.095,.292),(.245*w,.790,.090,.290),(.01,.815,-.215,.285)]; q=N(seed); return crown(I,[(x*s+q.uniform(-.015,.015),y*s+q.uniform(-.02,.02),z*s,r*s*q.uniform(.96,1.05)) for x,y,z,r in L],col,seed)
def Pine(name,col,seed,H=1.5,R=.40,tiers=4,lobes=9):
    I=Item(name); trunk(I,.30*H,.058*H/1.5,[],seed=seed); q=N(seed); y0=.20*H; na=lobes*4
    for k in range(tiers):
        f=k/(tiers-1); r=R*(1-f*.60); top=y0+(H-y0)*(k+1.42)/(tiers+.42) if k<tiers-1 else H; bot=y0+(H-y0)*k/(tiers+.10); a=np.linspace(0,2*pi,na+1); ph=q.uniform(0,6.28); lob=np.abs(np.cos((a*lobes+ph)/2))**.75; rows=[]
        for t in (0,.05,.22,.45,.68,.86,.96): rr=r*(t**.86*.90+.10*t**3); yy=top+(bot-top)*(t**1.12); m=sm(.45,1.,t); rows.append(np.stack([(rr*(1+.10*m*(lob-.62)))*np.sin(a),yy-m*.085*H/1.5*(lob-.45)*(1-.35*f)+0*a,(rr*(1+.10*m*(lob-.62)))*np.cos(a)],-1))
        e=rows[-1]; c=np.array([0,bot,0]); rows.append(e+(e-c)*[.02,0,.02]-[0,.020,0]); rows.append(c+(e-c)*[.90,1,.90]-[0,.018,0]); rows.append(c+(e-c)*[.45,0,.45]+[0,.05*H/1.5,0])
        P=np.array(rows); o=P-np.array([0,(top+bot)/2-.12,0]); I.add(Part(P,col,'clay',(0,1),out=o,paint=lambda c,p=ph,b=bot,t_=top:.60+.13*sm(b,t_,c.P[...,1])-.13*np.exp(-((np.abs(np.cos((np.arctan2(c.P[...,0],c.P[...,2])*lobes+p)/2)))/.16)**2)*sm(t_,b,c.P[...,1])+.016*(plain(c)-.64)/.018))
    return I
def berry(I,col,seed,R,n=9,r=.030):
    q=N(seed)
    for i in range(n): d=nrm(np.array([q.uniform(-1,1),q.uniform(.05,.95),q.uniform(-1,1)])); p=np.array(R)*d*.985; I.add(ell(p+[0,R[1]*.72,0],(r,r,r),col,'clay',6,9))
    return I
def Bush(name,col,seed,R=(.27,.235,.26),bc=None,nb=8):
    I=Item(name); q=N(seed); C=[]
    while len(C)<30:
        d=nrm(q.normal(0,1,3)); 
        if d[1]>-.35 and all(d@c<.915 for c in C): C.append(d)
        elif q.random()<.002: break
    C=np.array(C); f=lambda D:1+.150*(np.sqrt(np.clip(1-(np.arccos(np.clip(np.max(D@C.T,-1),-1,1))/.33)**2,0,1))-.62); I.add(ell((0,R[1]*.72,0),R,col,'clay',17,30,f=f,paint=lambda c:.62+.10*c.N[...,1]-.20*sm(.17,.33,np.arccos(np.clip(np.max(nrm((c.P-[0,R[1]*.72,0])/np.array(R))@C.T,-1),-1,1)))))
    return berry(I,bc,seed+1,R,nb) if bc else I
def Flower(name,col,cen='#f0b84e',H=.20,seed=0,n=5):
    I=Item(name); I.add(rod([(0,0,0),(.006,H*.5,.004),(0,H-.012,.012)],[.0095,.0075],'#7da552','clay',n=4,nr=5)); M=T(0,H,.014,rx=-46); q=N(seed)
    for i in range(n): a=i/n*2*pi+.2; I.add(ell((0,0,0),(.026,.030,.010),col,'clay',5,8,ao=.6).at(M@T(math.sin(a)*.036,math.cos(a)*.036,0,rz=-math.degrees(a))))
    I.add(ell((0,0,0),(.019,.019,.013),cen,'clay',5,9).at(M@T(0,0,.006)))
    for a,k in ((40,1),(200,.9),(300,.75)): I.add(ell((0,0,0),(.017,.045*k,.008),'#8bb45c','clay',5,7).at(T(0,.012,0,ry=a)@T(0,.030,.030,rx=48)))
    return I
def Tuft(name,n,seed,H=.13):
    I=Item(name); q=N(seed)
    for i in range(n): a=i/n*360+q.uniform(-20,20); h=H*q.uniform(.62,1.08); I.add(ell((0,0,0),(.0155,h/2,.009),'#97bb58','clay',5,6,f=lambda D:1-.10*np.clip(D[...,1],0,1)-.55*np.clip(D[...,1],0,1)*(np.abs(D[...,0])+np.abs(D[...,2])),paint=lambda c:.50+.24*sm(0,H,c.P[...,1]+h*.4)).at(T(0,0,0,ry=a)@T(0,h*.38,.018+.010*(n>3),rx=q.uniform(12,30))))
    return I
def LogN(name,L,r,stub=None,seed=0):      # 껍질 있는 통나무: 양 끝에 나이테
    I=Item(name); q=N(seed); n=9; x=np.linspace(-L/2,L/2,n); path=np.stack([x,r+.006*np.sin(x*5+seed),.010*np.sin(x*4+seed*2)],-1); a=np.linspace(0,2*pi,19); prof=np.stack([np.cos(a),np.sin(a)],-1)*(1+.030*np.sin(a*5+seed)+.02*np.sin(a*8))[:,None]; s=np.r_[.95,1.0,np.ones(n-4)*1.0,1.,.95]*(1+.03*np.sin(np.arange(n)*1.7+seed)); BD=loft(path,prof[None]*(r*s)[:,None,None],(0,1,.001),0); I.add(Part(BD,'#94664a','wood',(0,1),paint=lambda c:.60+grain(c,(3,44),.03)-.20*np.exp(-((np.sin(np.arctan2(c.P[...,1]-r,c.P[...,2])*6+1.4*np.sin(c.P[...,0]*4+seed))+1)/.10)**2)))
    for sg_ in (1,-1):      # 껍질 끝(통나무의 끝 점과 꼭 같은 자리에서 시작)과 나이테
        k=-1 if sg_>0 else 0; ey,ez,er=path[k][1],path[k][2],r*s[k]; I.add(Part(np.stack([BD[k],path[k]+(BD[k]-path[k])*.88+np.array([sg_*.006,0,0])]),'#94664a','wood',(0,1),out=np.broadcast_to([float(sg_),0,0],(2,)+BD[k].shape)),slab(circ(er*.93,22),.008,(0,0,0),'#e6bf8a','wood',.5,cen=(0,0),rings=2,back=False,paint=lambda c:.66+.05*np.sin(np.hypot(c.P[...,0]-.008,c.P[...,2])*(7.5/r)*2.4)+(plain(c)-.64)).at(T(sg_*(L/2+.003),ey,ez,rz=-90*sg_)))
    if stub: x0,h,ang=stub; e=np.array([x0+h*math.sin(ang),r*1.8+h*math.cos(ang),.02]); I.add(rod([(x0,r*1.2,.0),tuple((np.array([x0,r*1.6,0])+e)/2),tuple(e)],[r*.42,r*.34,r*.30],'#94664a',n=5,nr=9,paint=w3,cap=0),slab(circ(r*.30,12),.006,(0,0,0),'#d9ae7c','wood',.5,cen=(0,0),rings=1,back=False).at(T(*e,rz=-math.degrees(math.atan2(e[0]-x0,e[1]-r*1.6)))))
    return I
def Stone(name,R,seed,col='#ad9c95',nu=13,nr=24,k=26.,flat=0.):      # 깎인 바위
    q=N(seed); L=[]
    for i in range(15): n=q.normal(0,1,3); n[1]*=.8; n/=np.linalg.norm(n); L.append((n,q.uniform(.86,1.04)))
    L+=[(np.array([0,-1.,0]),.8),(nrm(np.array([q.uniform(-.2,.2),1.,q.uniform(-.2,.2)])),.86)]
    return Item(name).add(ell((0,R[1]*.62,0),R,col,'clay',nu,nr,f=lambda D:facet(L,D,k),paint=lambda c:(lambda s:.60+.12*np.clip(c.N[...,1],-.3,1)+.10*(np.clip(s,0,1)-.5)+.016*(plain(c)-.64)/.018)(np.modf(np.argmax(np.stack([(nrm((c.P-[0,R[1]*.62,0])/np.array(R))@n)/d for n,d in L]),0)*.618)[0])))
def Pebble(name,R,seed,col='#b9b2ac'): return Item(name).add(ell((0,R[1]*.35,0),R,col,'clay',7,13,f=lump(seed,.05,5,2.),paint=lambda c:.62+.09*c.N[...,1]))
def Mush():
    I=Item('MushS'); 
    for x,z,s,ry in ((0,0,1.,0),(.085,.03,.68,0)): I.add(lathe([(.018*s,0),(.020*s,.03*s),(.015*s,.075*s),(.013*s,.105*s)],(x,0,z),9,'#f0e3cb','clay'),lathe([(.012*s,.092*s),(.050*s,.090*s),(.062*s,.100*s),(.058*s,.122*s),(.036*s,.146*s),(0,.154*s)],(x,0,z),13,'#dd9a52','clay',round_=9))
    return I
def SignW():      # 앞에 세우는 빈 나무 팻말
    I=Item('SignW'); I.add(rod([(0,-.06,0),(0,.15,0),(0,.36,0)],[.030,.027],'#a77a55',nr=9,paint=w3)); I.add(*board(sg.Polygon([(-.205,.215),(-.198,.385),(.200,.400),(.212,.225)]),.048,.018,.034,'#dbab74',along='x',c=.024,paint=wood(1.,3),back=True)); return I
def Slate(name,R,seed,col='#b7aeac'): o=poly([(R[0]*math.cos(a)*(1+.10*math.sin(a*3+seed)),R[1]*math.sin(a)*(1+.08*math.cos(a*2+seed))) for a in np.linspace(0,2*pi,11)[:-1]],22); return Item(name).add(slab(o,.040,(0,.006,0),col,'clay',.8,.006,cen=(0,0),rings=2,back=False))
def Pier(name,r,seed,H=1.15,col='#b3a69e'):      # 물에서 솟은 돌기둥(징검돌): 위가 평평하고 y=0
    q=N(seed); A=np.sort(q.uniform(0,2*pi,8)); K=q.uniform(-.06,.06,8); pr=[(r*1.42,-H),(r*1.30,-H*.72),(r*1.22,-H*.40),(r*1.13,-.16),(r*1.09,-.055),(r*1.02,-.018),(r*.88,-.002),(r*.5,.004),(0,.006)]
    return Item(name).add(lathe(pr,nr=20,col=col,kind='clay',bump=lambda a,t:1+sum(k*np.exp(3.*(np.cos(a-b)-1)) for b,k in zip(A,K))*1.5+.03*np.sin(a*3+seed+t*5),paint=lambda c:.58+.10*np.clip(c.N[...,1],-.2,1)-.10*sm(-.25,-.95,c.P[...,1])+.016*(plain(c)-.64)/.018))
ALLN=[lambda:TreeN('TreeG','#9dc06c',3,1.06),lambda:TreeN('TreeR','#f2a08f',11,.98),lambda:TreeN('TreeY','#f3d182',23,1.02,1.05),lambda:Pine('PineN','#6aa07c',5,1.62,.43,4,9),lambda:Pine('PineL','#97ba66',9,1.36,.38,3,8),lambda:Pine('PineT','#5f9477',15,1.95,.47,5,9),
  lambda:Bush('BushG','#7fae72',31,(.27,.235,.26),'#ee9080',9),lambda:Bush('BushL','#a6c46a',37,(.24,.215,.24),'#f2c263',8),lambda:Bush('BushP','#f0a18f',41,(.25,.215,.24)),lambda:Bush('BushO','#f0cb74',47,(.25,.220,.25)),lambda:Bush('BushN','#8fb668',53,(.29,.235,.27)),
  lambda:Flower('FlowW','#fbf4e8',seed=1),lambda:Flower('FlowP','#ef9a98',seed=2,H=.175),lambda:Flower('FlowY','#f7cf73','#e39a3e',seed=3,H=.185),lambda:Tuft('Tuft1',3,1),lambda:Tuft('Tuft2',5,2,.15),lambda:Tuft('Tuft3',4,5,.105),
  lambda:LogN('LogL',.98,.105,(.10,.13,.25),1),lambda:LogN('LogM',.72,.090,None,3),lambda:LogN('LogS',.55,.085,(-.02,.10,-.3),6),
  lambda:Stone('Boul1',(.34,.33,.31),4),lambda:Stone('Boul2',(.23,.22,.22),9,'#a59690',11,20),lambda:Stone('Boul3',(.42,.30,.34),17),lambda:Pebble('Peb1',(.085,.050,.070),3),lambda:Pebble('Peb2',(.060,.036,.052),8,'#c6bfb8'),Mush,SignW,lambda:Slate('Slate1',(.16,.105),1),lambda:Slate('Slate2',(.11,.080),2),lambda:Pier('Pier1',.150,3),lambda:Pier('Pier2',.158,8)]
if __name__=='__main__':
    A=[f() for f in ALLN]; W_=sys.argv[1].split(',') if len(sys.argv)>1 else None; bake([i for i in A if not W_ or i.name in W_],'fine_tree' if not W_ else 'fine_test',2048,2048,den=300)
