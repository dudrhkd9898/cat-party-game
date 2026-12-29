# 먹구름(받은 그림 15): 심술 난 대장 구름(얼굴, 팔, 바람 부는 얼굴)과 얼굴 없는 작은 구름 셋. 단위 = 그림의 점, x 는 앞 그림 가운데(204)에서, y 는 아래가 큼, z 앞. python3 cloud.py → co/data/cloud.json
from sculpt import *; import sculpt as K, json, os
S_=1.62/288; setup(S_,290.); TOP,MID,LOW,PINK=lin('#b3a5bf'),lin('#8f88a6'),lin('#6d6a88'),lin('#d99aa2'); BR=lin('#605d7c')
def balls(L,k): 
    def f(x,y,z):
        d=None
        for a,b,c,r in L: e=np.sqrt((x-a)**2+(y-b)**2+(z-c)**2)-r; d=e if d is None else smin(d,e,k)
        return d
    return f
mir2=lambda L:[q for a,b,c,r in L for q in (((a,b,c,r),(-a,b,c,r)) if a else ((a,b,c,r),))]
BODY=mir2([(0,226,4,55),(71,246,-2,43),(105,298,-10,41),(0,296,30,73),(62,340,20,47),(0,351,12,47),(0,300,-56,50),(46,256,-50,43),(52,332,-46,38),(0,350,-38,38),(0,238,-46,40),(88,272,-42,33)])
ARM=[(115,330,4),(127,352,8),(129,378,14),(125,396,18)]
def body(x,y,z): return balls(BODY,11.)(x,y,z)
def puffed(x,y,z):      # 바람을 부는 얼굴: 볼이 부풀고 입이 동그랗게 열림
    d=smin(body(x,y,z),np.minimum(ell(x,y,z,(68,326,52),(43,42,38)),ell(x,y,z,(-68,326,52),(43,42,38))),7.); d=smin(d,ell(x,y,z,(0,334,96),(21,24,14)),8.); return smax(d,-ell(x,y,z,(0,333,112),(12.5,16,26)),4.)
def arm(x,y,z):
    d=cone(x,y,z,ARM,[16,18.5,17,15]); 
    for q,r in (((113,406,24),7.6),((124,412,27),8.0),((136,408,21),7.6),((110,392,30),6.6)): d=smin(d,cone(x,y,z,[(125,392,18),q],[9.5,r]),3.)
    return d
def surfz(f,x,y,z0=140.):      # 앞에서 본 겉면의 자리
    z=z0
    for _ in range(90): z-=float(f(*[np.array([v],'f4') for v in (x,y,z)])[0])*.8
    return np.array([x,y,z])
def shadecol(P,N,blush=0.):
    h=np.clip((P[:,1]-190)/200,0,1); u=np.clip(-N[:,1]*.62+.40-h*.52+.30,0,1); c=np.where((u<.5)[:,None],LOW+(MID-LOW)*(u/.5)[:,None],MID+(TOP-MID)*((u-.5)/.5)[:,None])
    if blush: w=blush*np.exp(-(((np.abs(P[:,0])-77)/22)**2+((P[:,1]-318)/14)**2))*(P[:,2]>10); c=c*(1-w[:,None])+PINK*w[:,None]
    return c
def eyes():      # 졸린 듯 화난 눈: 노란 눈알 위를 이마가 비스듬히 덮음
    L=[]
    for s in (-1,1):
        p=surfz(body,s*46,288); n=nrm(grad(body,p[None],.8)[0]); X=nrm(np.cross([0,-1,0],n)); X=X if X[0]>0 else -X; Y=np.cross(n,X); Y=Y if Y[1]>0 else -Y; nb,nr_=40,9; a=np.linspace(0,2*np.pi,nb,endpoint=False); P=[p+n*6.4]; C=[lin('#f3e6ae')]; r=np.linspace(0,1,nr_)[1:]
        for q in r:
            for t in a: u,v=23*q*np.cos(t),19.5*q*np.sin(t); v=max(v,-7.5+s*u*-.30-2*0); P.append(p+X*u+Y*v+n*(6.4*math.sqrt(max(0,1-q**2.4))-1.2*(q>.98))); k=math.hypot(u+s*3.,(v-.5)); C.append(lin('#33272f') if k<9.6 else (lin('#33272f')*.5+lin('#f3e6ae')*.5 if k<10.9 else lin('#f3e6ae')*(1-.10*q)))
        T=[(0,1+i,1+(i+1)%nb) for i in range(nb)]+[t for j in range(nr_-2) for i in range(nb) for t in ((1+j*nb+i,1+(j+1)*nb+i,1+(j+1)*nb+(i+1)%nb),(1+j*nb+i,1+(j+1)*nb+(i+1)%nb,1+j*nb+(i+1)%nb))]; P=np.array(P); T=np.array(T); N=np.broadcast_to(n,P.shape)*1.; N=nrm(N+(P-p)*.03); T=T if (fnorm(P,T)*N[T].mean(1)).sum()>0 else T[:,::-1]; L.append((P,N,T,np.array(C)))
        h=p+n*7.0+X*(s*-3-3.4)+Y*-3.6; a2=np.linspace(0,2*np.pi,12,endpoint=False); Hp=np.r_[[h+n*.5],[h+X*2.9*np.cos(t)+Y*2.9*np.sin(t) for t in a2]]; Th=np.array([(0,1+i,1+(i+1)%12) for i in range(12)]); Nh=np.broadcast_to(n,Hp.shape); Th=Th if (fnorm(Hp,Th)*Nh[Th].mean(1)).sum()>0 else Th[:,::-1]; L.append((Hp,Nh,Th,np.broadcast_to(lin('#ffffff'),(13,3))))
    return merge(L)
def brow(x,y,z,s,f=body):      # 두툼한 눈썹: 안쪽이 낮음
    P=[]; 
    for u,v,r in ((74,252,7.),(62,256,9.4),(44,263,10.2),(28,270,9.4),(20,274,7.4)): p=surfz(f,s*u,v); n=nrm(grad(f,p[None],.8)[0]); P.append((p+n*r*.45,r))
    return cone(x,y,z,[p for p,_ in P],[r for _,r in P])
def frown():      # 처진 입
    x=np.linspace(-19,19,15); y=313+10.5*(np.abs(x)/19)**2; P=[surfz(body,a,b)+np.array([0,0,.4]) for a,b in zip(x,y)]; return lambda X,Y,Z:cone(X,Y,Z,P,list(2.2-.9*(np.abs(x)/19)**3))
def small(L,k,name,w,tris): 
    f=balls(L,k); xs=[a-r for a,_,_,r in L]+[a+r for a,_,_,r in L]; ys=[b-r for _,b,_,r in L]+[b+r for _,b,_,r in L]; zs=[c-r for *_,c,r in L]+[c+r for *_,c,r in L]; setup(w/(max(xs)-min(xs)),(max(ys)+min(ys))/2); P,N,T=surf(f,(min(xs)-3,min(ys)-3,min(zs)-3),(max(xs)+3,max(ys)+3,max(zs)+3),1.3,tris,name); h=np.clip((P[:,1]-min(ys))/(max(ys)-min(ys)),0,1); u=np.clip(-N[:,1]*.55+.78-h*.55,0,1); c=np.where((u<.5)[:,None],LOW+(MID-LOW)*(u/.5)[:,None],MID+(TOP-MID)*((u-.5)/.5)[:,None]); put(name,paint(P,N,T,c,.75,16))
if __name__=='__main__':
    lo,hi=(-152,166,-114),(152,404,112); Bd=surf(body,lo,hi,1.8,9000,'몸'); Pf=surf(puffed,lo,hi,1.8,10000,'바람 부는 몸'); E=eyes(); Fr=surf(frown(),(-28,304,70),(28,332,118),.7,700,'입',2); Ar=surf(arm,(90,306,-20),(152,424,46),1.1,2200,'팔'); Bw=[surf(lambda x,y,z,s=s:brow(x,y,z,s),(min(s*8,s*86),238,40),(max(s*8,s*86),288,120),.9,900,'눈썹',3) for s in (-1,1)]; B0=oc(Bd)
    occ_=[oc(Ar),mir(Ar)]; put('Boss',paint(*Bd,shadecol(Bd[0],Bd[1],.62),.8,30,occ_),paint(*Fr,lin('#4a4560'),0)); put('BossBlow',paint(*Pf,(lambda c,P:np.where((((P[:,0]/12.)**2+((P[:,1]-333)/15.5)**2<1)&(P[:,2]>70)&(P[:,2]<103))[:,None],lin('#3d3350'),c))(shadecol(Pf[0],Pf[1],.75),Pf[0]),.8,30,occ_)); Q=M3(E[0]); m=nrm(E[1]*[1,-1,1]); OUT['BossEyes']=enc(Q,m,np.c_[np.clip(E[3],0,1),np.ones(len(Q))],np.asarray(flip(E[2])).ravel())
    for n,b in zip(('BossBrowL','BossBrowR'),Bw): put(n,paint(*b,BR,.6,10,[B0]))
    put('BossArm',paint(*Ar,shadecol(Ar[0],Ar[1]),.8,16,[B0])); fit=dict(sh=[round(115*S_,4),round((290-330)*S_,4),round(4*S_,4)],mouth=[0,round((290-333)*S_,4),round(112*S_,4)],brow=[round(46*S_,4),round((290-262)*S_,4)])
    small([(0,0,0,37),(-37,23,2,30),(41,23,0,27),(3,30,16,28),(-8,18,-18,26),(20,14,-16,24)],7.,'DarkS',.86,1500); small([(0,0,0,45),(-43,25,2,33),(58,0,-6,26),(80,30,-2,26),(20,32,16,40),(-12,26,-22,32),(44,24,-18,28)],8.,'Dark',1.22,2000)
    g=(math.sqrt(5)-1)*math.pi; RB=[(0,0,0,38)]+[(46*math.sqrt(1-z*z)*math.cos(g*i),46*z,46*math.sqrt(1-z*z)*math.sin(g*i),19.5+2.5*math.sin(i*2.1)) for i in range(20) for z in (1-2*(i+.5)/20,)]; small(RB,5.,'DarkR',.80,2600)
    f='/home/claude/ch1/co/data/cloud.json'; json.dump(OUT,open(f,'w'),separators=(',',':')); json.dump(fit,open('/tmp/cloudfit.json','w')); print('먹구름',os.path.getsize(f)//1024,'KB',sum(len(v['i']) for v in OUT.values())*3//4//2//3,'면',fit)
