# 먹구름(받은 그림 15): 심술 난 대장 구름(얼굴, 팔, 바람 부는 얼굴)과 얼굴 없는 작은 구름 셋. 단위 = 그림의 점, x 는 앞 그림 가운데(204)에서, y 는 아래가 큼, z 앞. python3 cloud.py → co/data/cloud.json
from sculpt import *; import sculpt as K, json, os
S_=1.62/288; setup(S_,290.); TOP,MID,LOW,PINK=lin('#b4a9cb'),lin('#8c8ab0'),lin('#65668f'),lin('#dc9aa8'); BR=lin('#62638a')
def balls(L,k): 
    def f(x,y,z):
        d=None
        for a,b,c,r in L: e=np.sqrt((x-a)**2+(y-b)**2+(z-c)**2)-r; d=e if d is None else smin(d,e,k)
        return d
    return f
mir2=lambda L:[q for a,b,c,r in L for q in (((a,b,c,r),(-a,b,c,r)) if a else ((a,b,c,r),))]
BODY=mir2([(0,226,4,55),(71,246,-2,43),(105,298,-10,41),(0,296,30,73),(62,340,20,47),(0,351,12,47),(0,300,-56,50),(46,256,-50,43),(52,332,-46,38),(0,350,-38,38),(0,238,-46,40),(88,272,-42,33)])
ARM=spline([(112,326,2),(122,342,6),(128,362,11),(128.5,380,15),(125,394,18)],6,False); ARMR=np.interp(np.linspace(0,4,len(ARM)),range(5),[13,16.5,18.8,18,14.5])
def body(x,y,z): return balls(BODY,7.5)(x,y,z)
def puffed(x,y,z):      # 바람을 부는 얼굴: 볼이 부풀고 입이 동그랗게 열림
    d=smin(body(x,y,z),np.minimum(ell(x,y,z,(68,326,52),(43,42,38)),ell(x,y,z,(-68,326,52),(43,42,38))),7.); d=smin(d,ell(x,y,z,(0,334,96),(21,24,14)),8.); return smax(d,-ell(x,y,z,(0,333,112),(12.5,16,26)),4.)
def arm(x,y,z):      # 도톰한 팔과 손가락 셋, 엄지
    d=cone(x,y,z,list(ARM),list(ARMR))
    for a,b,c,q,w,r0,r1 in (((117,392,22),(113,404,26),(112,412,25),0,0,8.6,6.6),((126,396,25),(125,409,29),(123.5,417,28),0,0,9.0,7.0),((134,393,21),(136,405,24),(135.5,413,23),0,0,8.6,6.6),((114,384,26),(107,391,31),(104.5,397,31),0,0,7.8,5.8)): d=smin(d,cone(x,y,z,list(spline([a,b,c],4,False)),list(np.linspace(r0,r1,9))),2.2)
    return d
def surfz(f,x,y,z0=140.):      # 앞에서 본 겉면의 자리
    z=z0
    for _ in range(90): z-=float(f(*[np.array([v],'f4') for v in (x,y,z)])[0])*.8
    return np.array([x,y,z])
def shadecol(P,N,blush=0.):
    h=np.clip((P[:,1]-190)/200,0,1); u=np.clip(-N[:,1]*.62+.40-h*.52+.30,0,1); c=np.where((u<.5)[:,None],LOW+(MID-LOW)*(u/.5)[:,None],MID+(TOP-MID)*((u-.5)/.5)[:,None])
    if blush: w=blush*np.exp(-(((np.abs(P[:,0])-77)/22)**2+((P[:,1]-318)/14)**2))*(P[:,2]>10); c=c*(1-w[:,None])+PINK*w[:,None]
    return c
EYE=(46,288,22.5,19.5); LIDY=lambda s,u:-7.5-.30*s*u      # 눈 자리와 크기, 이마가 덮는 선(눈의 윗부분)
def frame(s): p=surfz(body,s*EYE[0],EYE[1]); n=nrm(grad(body,p[None],.8)[0]); X=nrm(np.cross([0,-1,0],n)); X=X if X[0]>0 else -X; Y=np.cross(n,X); Y=Y if Y[1]>0 else -Y; return p,X,Y,n
FR={s:frame(s) for s in (-1,1)}
def socket(f):      # 얼굴에 눈 들어갈 자리를 팜
    def g(x,y,z):
        d=f(x,y,z)
        for s,(p,X,Y,n) in FR.items():
            q=np.stack([x-p[0],y-p[1],z-p[2]],-1).astype('f4'); a,b,h=q@X.astype('f4'),q@Y.astype('f4'),q@n.astype('f4'); m=(np.abs(a)<34)&(np.abs(b)<30)&(np.abs(h)<22)
            if m.any(): c=np.minimum(oval2(a[m],b[m],(0,0),EYE[2]+.9,EYE[3]+.9),b[m]-LIDY(s,a[m])+.9); d=np.array(d); d[m]=smax(d[m],np.minimum(c,h[m]+9.),1.8)
        return d
    return g
def eyes():      # 졸린 듯 화난 눈: 구멍 안에 든 노란 눈알. 얼굴의 둥근 겉면을 그대로 이음
    L=[]; fan=lambda nb,nr_:np.array([(0,1+i,1+(i+1)%nb) for i in range(nb)]+[t for j in range(nr_-1) for i in range(nb) for t in ((1+j*nb+i,1+(j+1)*nb+i,1+(j+1)*nb+(i+1)%nb),(1+j*nb+i,1+(j+1)*nb+(i+1)%nb,1+j*nb+(i+1)%nb))])
    for s,(p,X,Y,n) in FR.items():
        def disc(cu,cv,ru,rv,up,col,nb=40,nr_=8,cut=False):
            a=np.linspace(0,2*np.pi,nb,endpoint=False); uv=[(cu,cv)]+[(cu+ru*q*np.cos(t),cv+rv*q*np.sin(t)) for q in np.linspace(0,1,nr_+1)[1:] for t in a]; uv=np.array(uv)
            if cut: uv[:,1]=np.maximum(uv[:,1],LIDY(s,uv[:,0])-1.5)
            e=np.hypot(uv[:,0]/EYE[2],uv[:,1]/EYE[3]); P=p+np.outer(uv[:,0],X)+np.outer(uv[:,1],Y)+np.outer(.9-6.6*e*e+up,n); T=fan(nb,nr_); N=nrm(np.broadcast_to(n,P.shape)+(P-p)*.022); T=T if (fnorm(P,T)*N[T].mean(1)).sum()>0 else T[:,::-1]; q=np.r_[0,np.repeat(np.linspace(0,1,nr_+1)[1:],nb)]; L.append((P,N,T,np.outer(1-.18*np.maximum(0,q-.6)/.4,col) if cut else np.broadcast_to(col,P.shape)))
        disc(0,0,EYE[2]*1.06,EYE[3]*1.06,0,lin('#f3e6ae'),44,11,True); disc(-s*3,.4,9.9,9.9,.35,lin('#2c222c')); disc(-s*3-3.2,-3.0,3.0,3.0,.7,lin('#ffffff'),16,2)
    return merge(L)
def brow(x,y,z,s,f=body):      # 두툼한 눈썹: 안쪽이 낮음
    P=[]; 
    for u,v,r in ((68,254,7.2),(55,257.5,9.4),(40,262.5,10.),(26,268.5,9.),(18,273.5,6.8)): p=surfz(f,s*u,v); n=nrm(grad(f,p[None],.8)[0]); P.append((p+n*r*.45,r))
    C=spline([p for p,_ in P],5,False); return cone(x,y,z,list(C),list(np.interp(np.linspace(0,len(P)-1,len(C)),range(len(P)),[r for _,r in P])))
def frown():      # 처진 입
    x=np.linspace(-19,19,15); y=313+10.5*(np.abs(x)/19)**2; P=[surfz(body,a,b)+np.array([0,0,.4]) for a,b in zip(x,y)]; return lambda X,Y,Z:cone(X,Y,Z,P,list(2.2-.9*(np.abs(x)/19)**3))
def small(L,k,name,w,tris): 
    f=balls(L,k); xs=[a-r for a,_,_,r in L]+[a+r for a,_,_,r in L]; ys=[b-r for _,b,_,r in L]+[b+r for _,b,_,r in L]; zs=[c-r for *_,c,r in L]+[c+r for *_,c,r in L]; setup(w/(max(xs)-min(xs)),(max(ys)+min(ys))/2); P,N,T=surf(f,(min(xs)-3,min(ys)-3,min(zs)-3),(max(xs)+3,max(ys)+3,max(zs)+3),1.3,tris,name); h=np.clip((P[:,1]-min(ys))/(max(ys)-min(ys)),0,1); u=np.clip(-N[:,1]*.50+.82-h*.62,0,1); c=np.where((u<.5)[:,None],LOW+(MID-LOW)*(u/.5)[:,None],MID+(TOP-MID)*((u-.5)/.5)[:,None]); put(name,paint(P,N,T,c,.75,16))
if __name__=='__main__':
    lo,hi=(-152,166,-114),(152,404,112); Bd=surf(socket(body),lo,hi,1.7,11000,'몸',3); Pf=surf(socket(puffed),lo,hi,1.7,12000,'바람 부는 몸',3); E=eyes(); Fr=surf(frown(),(-28,304,70),(28,332,118),.7,700,'입',2); Ar=surf(arm,(90,304,-20),(152,428,46),1.,2600,'팔'); Bw=[surf(lambda x,y,z,s=s:brow(x,y,z,s),(min(s*8,s*86),238,40),(max(s*8,s*86),288,120),.9,900,'눈썹',3) for s in (-1,1)]; B0=oc(Bd)
    occ_=[oc(Ar),mir(Ar)]; put('Boss',paint(*Bd,shadecol(Bd[0],Bd[1],.62),.8,30,occ_),paint(*Fr,lin('#4a4560'),0)); Pq,sd,_=split(Pf,np.where(Pf[0][:,2]>60,1-(Pf[0][:,0]/11.2)**2-((Pf[0][:,1]-333)/14.8)**2,-1)); put('BossBlow',paint(*Pq,np.where(sd[:,None]>0,lin('#3d3350'),shadecol(Pq[0],Pq[1],.75)),.8,30,occ_)); Q=M3(E[0]); m=nrm(E[1]*[1,-1,1]); OUT['BossEyes']=enc(Q,m,np.c_[np.clip(E[3],0,1),np.ones(len(Q))],np.asarray(flip(E[2])).ravel())
    for n,b in zip(('BossBrowL','BossBrowR'),Bw): put(n,paint(*b,BR,.6,10,[B0]))
    put('BossArm',paint(*Ar,shadecol(Ar[0],Ar[1]),.8,16,[B0])); fit=dict(sh=[round(115*S_,4),round((290-330)*S_,4),round(4*S_,4)],mouth=[0,round((290-333)*S_,4),round(112*S_,4)],brow=[round(46*S_,4),round((290-262)*S_,4)])
    small([(0,0,0,37),(-37,23,2,30),(41,23,0,27),(3,30,16,28),(-8,18,-18,26),(20,14,-16,24)],7.,'DarkS',.86,3000); small([(0,0,0,45),(-43,25,2,33),(58,0,-6,26),(80,30,-2,26),(20,32,16,40),(-12,26,-22,32),(44,24,-18,28)],8.,'Dark',1.22,4000)
    g=(math.sqrt(5)-1)*math.pi; RB=[(0,0,0,38)]+[(46*math.sqrt(1-z*z)*math.cos(g*i),46*z,46*math.sqrt(1-z*z)*math.sin(g*i),19.5+2.5*math.sin(i*2.1)) for i in range(20) for z in (1-2*(i+.5)/20,)]; small(RB,5.,'DarkR',.80,5000)
    f='/home/claude/ch1/co/data/cloud.json'; json.dump(OUT,open(f,'w'),separators=(',',':')); json.dump(fit,open('/tmp/cloudfit.json','w')); print('먹구름',os.path.getsize(f)//1024,'KB',sum(len(v['i']) for v in OUT.values())*3//4//2//3,'면',fit)
