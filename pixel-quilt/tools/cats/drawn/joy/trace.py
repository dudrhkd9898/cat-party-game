# 기쁨 그림 10장(1-1~1-5, 2-1~2-5) → 눈·눈동자·코·입·혀. 단위: 그림 픽셀, 코 가운데 x = 0
import cv2, numpy as np, pickle
from skimage.morphology import skeletonize
from skimage.graph import route_through_array
from scipy.optimize import least_squares
from scipy.ndimage import gaussian_filter1d as gf
S=4; N=40; IM=[cv2.imread(f'/home/claude/work/joy/s{n}.png') for n in (1,2)]; Y0=235; Y1=435
def cell(i): return IM[(i-1)//5],(149+298.6*((i-1)%5))*1493/1500
def rs(p,n): p=np.asarray(p,float); s=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; t=np.linspace(0,s[-1],n); return np.c_[np.interp(t,s,p[:,0]),np.interp(t,s,p[:,1])]
def sm(a,s=1.2): b=gf(a,s,axis=0,mode='nearest'); b[0],b[-1]=a[0],a[-1]; return b
def runc(c,i,j): return c[i:j+1] if i<=j else np.vstack([c[i:],c[:j+1]])
def arcs(c,k,ij=None):                               # 닫힌 윤곽을 두 눈꼬리(바깥 아래, 안쪽 아래)에서 나눔 → 왼쪽에서 오른쪽으로 윗선, 아랫선
    c=c.astype(float)
    if ij is None: i=(-c[:,0]+.8*c[:,1]).argmax(); j=(c[:,0]+.8*c[:,1]).argmax()
    else: i,j=[np.hypot(*(c-q).T).argmin() for q in ij]
    p,q=runc(c,i,j),runc(c,j,i)[::-1]; o=[sm(rs(p,N),1.),sm(rs(q,N),1.)]; return (o[0],o[1]) if o[0][:,1].min()<o[1][:,1].min()-.01 else (o[1],o[0])
D={}
for i in range(1,11):
    a,cx=cell(i); x0=max(int(cx-125),0); c=a[Y0:Y1,x0:x0+250]; b=cv2.resize(c,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC); g=cv2.GaussianBlur(b.max(2),(0,0),1.); ink=g<150; h=b.astype(int); pink=h[...,2]-h[...,0]>40
    to=lambda p:np.c_[(np.asarray(p)[:,0]+.5)/S-.5+x0,(np.asarray(p)[:,1]+.5)/S-.5+Y0]
    n,l,st,ce=cv2.connectedComponentsWithStats(cv2.morphologyEx(pink.astype(np.uint8),cv2.MORPH_OPEN,np.ones((7,7)))); k=1+st[1:,4].argmax(); nm=(l==k).astype(np.uint8); nc=max(cv2.findContours(nm,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0]; nose=to(nc); nx,ny=(nose[:,0].min()+nose[:,0].max())/2,nose[:,1].mean(); nb=nose[:,1].max(); o=np.array([nx,0]); d=dict(nx=nx,nose=nose-o,nb=nb)
    # 눈
    n,l,st,ce=cv2.connectedComponentsWithStats((~ink).astype(np.uint8),connectivity=4); inn=[k for k in range(1,n) if st[k,4]>150 and st[k,0]>0 and st[k,1]>0 and st[k,0]+st[k,2]<l.shape[1] and st[k,1]+st[k,3]<l.shape[0]]
    d['eye']=[None,None]; d['pup']=[None,None]; d['pc']=[None,None]
    for e in (0,1):
        K=[k for k in inn if (ce[k][0]/S+x0-nx)*(-1,1)[e]>16 and st[k,1]/S+Y0+st[k,3]/S<ny-2+ (8 if i==1 else 4)]
        if not K: continue
        el=lambda w:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*w+1,2*w+1)); m=cv2.dilate(np.isin(l,K).astype(np.uint8),el(4)); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9))); C=max(cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0]; C=to(C)-o; d['eye'][e]=C
        # 눈동자: 눈 가운데쯤의 조각(1-1 은 안쪽 조각)
        if len(K)>=2:
            ec=(C[:,0].min()+C[:,0].max())/2; pk=min((k for k in K if st[k,4]>900),key=lambda k:abs(ce[k][0]/S+x0-nx-ec)+(0 if i==1 else 0)) if i!=1 else min(K,key=lambda k:st[k,4])
            pm=cv2.dilate((l==pk).astype(np.uint8),el(4)); pc=to(max(cv2.findContours(pm,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0])-o; d['pc'][e]=pc
    # 입
    r=ink.copy(); r[:int((nb+1.2-Y0)*S)]=0; r[pink]=0; X=lambda x:int(round((x+nx+.5-x0)*S-.5)); r[:,:max(X(-60),0)]=0; r[:,X(61):]=0; n,l,st,ce=cv2.connectedComponentsWithStats(r.astype(np.uint8)); k=1+st[1:,2].argmax(); M=l==k
    if i==1: M=np.isin(l,[q for q in range(1,n) if st[q,2]>40])
    sk=skeletonize(M); ys,xs=np.nonzero(sk); cost=np.where(sk,1.,400.); W=lambda p:to(np.array([(q[1],q[0]) for q in p],float))-o; route=lambda p,q:route_through_array(cost,p,q,fully_connected=True,geometric=True)[0]
    # 끝점
    nb8=cv2.filter2D(sk.astype(np.uint8),-1,np.ones((3,3)))-1; en=[(y,x) for y,x in zip(ys,xs) if nb8[y,x]==1]; cxp=X(0); L=min(en,key=lambda q:q[1]); R=max(en,key=lambda q:q[1]); cen=[(y,x) for y,x in zip(ys,xs) if abs(x-cxp)<=2]
    p=route(L,R); near=[q for q in p if abs(q[1]-cxp)<=8]; cu=min(near,key=lambda q:q[0]); pl,pr=route(L,cu),route(cu,R)
    d['lip']=(W(pl),W(pr)); d['ph']=min(q[0] for q in cen)<cu[0]-6; bot=max(cen); d['jaw']=None
    if bot[0]>cu[0]+20:
        s2=sk.copy(); lipset=set(p); LL=[q for q in pl if q[1]<cxp-30]; RR=[q for q in pr if q[1]>cxp+30]
        def toset(a,B): c2=cost.copy(); [c2.__setitem__(q,1.) for q in B]; best=min((route_through_array(c2,a,q,fully_connected=True,geometric=True) for q in B[::6]),key=lambda z:z[1])[0]; T=set(B); j=next(t for t,q in enumerate(best) if q in T); return best[:j+1]
        jl,jr=toset(bot,LL),toset(bot,RR); d['jaw']=(W(jl[::-1]),W(jr)); mids=sorted(y for y,x in cen if cu[0]+16<y<bot[0]-8); tt=(mids[len(mids)//2],[x for y,x in cen if y==mids[len(mids)//2]][0]); JL,JR=jl[10:],jr[10:]; d['tg']=(W(toset(tt,JL)[::-1]),W(toset(tt,JR)))
    # 감은 눈
    if d['eye'][0] is None:
        q=ink.copy(); q[int((ny-4-Y0)*S):]=0; n,l,st,ce=cv2.connectedComponentsWithStats(q.astype(np.uint8)); d['shut']=[None,None]
        for k in range(1,n):
            if st[k,2]<120: continue
            z=skeletonize(l==k); y,x=np.nonzero(z); u=to(np.c_[x,y])-o; u=u[np.argsort(u[:,0])]; d['shut'][int(u[:,0].mean()>0)]=(u,st[k,4]/st[k,2]/S)
    D[i]=d
# 눈동자 맞추기: 1-1 의 눈동자 모양(각도별 반지름)을 옮기고 늘여서 보이는 테두리에 맞춤
A_=np.linspace(-np.pi,np.pi,73)
SH=[]
for e in (0,1):
    p=D[1]['pc'][e]; c=(p.min(0)+p.max(0))/2; q=(p-c)/(np.ptp(p,axis=0)/2); th=np.arctan2(q[:,1],q[:,0]); r=np.hypot(*q.T); o=np.argsort(th); rr=np.interp(A_,th[o],r[o],period=2*np.pi); SH.append(gf(rr[:-1],1.,mode='wrap')); D[1]['pup'][e]=(*c,*(np.ptp(p,axis=0)/2)); print('1-1 눈동자',e,np.round(D[1]['pup'][e],1))
for i in range(2,11):
    for e in (0,1):
        p=D[i]['pc'][e]
        if p is None: continue
        E=D[i]['eye'][e]; far=np.array([np.hypot(*(E-q).T).min() for q in p])>1.6; v=p[far]; b=D[1]['pup'][e][2:]
        f=lambda z:np.r_[np.hypot((v[:,0]-z[0])/z[2],(v[:,1]-z[1])/z[3])*np.sqrt(z[2]*z[3])-np.sqrt(z[2]*z[3]),(.6 if i!=4 else 6)*np.sqrt(len(v))*(z[3]/z[2]-b[1]/b[0])*2]
        z=least_squares(f,[p[:,0].mean(),p[:,1].min()+20,20,20]).x; D[i]['pup'][e]=tuple(z); print(i,e,'눈동자',np.round(z,1),'어긋남',np.abs(f(z)[:-1]).mean().round(2))
pickle.dump((D,SH),open('/home/claude/work/joy/d.pkl','wb'))
for i,d in D.items(): print(i,'코',round(d['nx'],1),d['nose'][:,1].min().round(1),d['nb'].round(1),'눈',[None if q is None else np.r_[q.min(0),q.max(0)].round(0).tolist() for q in d['eye']],'입 끝',d['lip'][0][0].round(1),d['lip'][0][-1].round(1),d['lip'][1][-1].round(1),'인중',d['ph'],'턱',None if d['jaw'] is None else (d['jaw'][0][0].round(1),d['jaw'][0][-1].round(1),d['jaw'][1][-1].round(1),'혀',d['tg'][0][0].round(1),d['tg'][0][-1].round(1),d['tg'][1][-1].round(1)))
