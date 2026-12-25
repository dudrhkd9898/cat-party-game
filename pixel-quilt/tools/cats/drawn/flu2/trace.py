# 당황(다시) 그림 10장(1-1~1-5, 2-1~2-5) → 눈·눈동자·코·입·혀. 단위: 그림 픽셀, 코 가운데 x = 0
import cv2, numpy as np, pickle
from skimage.morphology import skeletonize
from skimage.graph import route_through_array
from scipy.optimize import least_squares
from scipy.ndimage import gaussian_filter1d as gf
S=4; N=40; IM=[cv2.imread(f'/home/claude/work/flu2/s{n}.png') for n in (1,2)]; Y0=228; Y1=400
def cell(i): return IM[(i-1)//5],148.6+298.6*((i-1)%5)
def rs(p,n): p=np.asarray(p,float); s=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; t=np.linspace(0,s[-1],n); return np.c_[np.interp(t,s,p[:,0]),np.interp(t,s,p[:,1])]
def sm(a,s=1.2): b=gf(a,s,axis=0,mode='nearest'); b[0],b[-1]=a[0],a[-1]; return b
def runc(c,i,j): return c[i:j+1] if i<=j else np.vstack([c[i:],c[:j+1]])
def arcs(c,k,ij=None):                               # 닫힌 윤곽을 두 눈꼬리(바깥 아래, 안쪽 아래)에서 나눔 → 왼쪽에서 오른쪽으로 윗선, 아랫선
    c=c.astype(float)
    if ij is None: f=lambda v:(lambda q:q[np.argsort(c[q][:,1])[len(q)//2]])(np.nonzero(np.abs(c[:,0]-v)<.02)[0]); i,j=f(c[:,0].min()),f(c[:,0].max())
    else: i,j=[np.hypot(*(c-q).T).argmin() for q in ij]
    p,q=runc(c,i,j),runc(c,j,i)[::-1]; o=[sm(rs(p,N),1.),sm(rs(q,N),1.)]; return (o[0],o[1]) if o[0][:,1].mean()<o[1][:,1].mean() else (o[1],o[0])
D={}
for i in range(1,11):
    a,cx=cell(i); x0=max(int(cx-125),0); c=a[Y0:Y1,x0:x0+250]; b=cv2.resize(c,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC); g=cv2.GaussianBlur(b.max(2),(0,0),1.); ink=g<150; h=b.astype(int); pink=h[...,2]-h[...,0]>40
    to=lambda p:np.c_[(np.asarray(p)[:,0]+.5)/S-.5+x0,(np.asarray(p)[:,1]+.5)/S-.5+Y0]
    n,l,st,ce=cv2.connectedComponentsWithStats(cv2.morphologyEx(pink.astype(np.uint8),cv2.MORPH_OPEN,np.ones((7,7)))); k=1+st[1:,4].argmax(); nm=(l==k).astype(np.uint8); nc=max(cv2.findContours(nm,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0]; nose=to(nc); nx,ny=(nose[:,0].min()+nose[:,0].max())/2,nose[:,1].mean(); nb=nose[:,1].max(); o=np.array([nx,0]); d=dict(nx=nx,nose=nose-o,nb=nb)
    # 눈
    n,l,st,ce=cv2.connectedComponentsWithStats((~ink).astype(np.uint8),connectivity=4); inn=[k for k in range(1,n) if st[k,4]>150 and st[k,0]>0 and st[k,1]>0 and st[k,0]+st[k,2]<l.shape[1] and st[k,1]+st[k,3]<l.shape[0]]
    d['eye']=[None,None]; d['pup']=[None,None]; d['pc']=[None,None]
    for e in (0,1):
        K=[k for k in inn if (ce[k][0]/S+x0-nx)*(-1,1)[e]>16]
        if not K: continue
        el=lambda w:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*w+1,2*w+1)); m=cv2.dilate(np.isin(l,K).astype(np.uint8),el(4)); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9))); C=max(cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0]; C=to(C)-o; d['eye'][e]=C
        # 눈동자: 눈 가운데쯤의 조각(1-1 은 안쪽 조각)
        if len(K)>=2:
            lo,hi=min(st[k,0] for k in K),max(st[k,0]+st[k,2] for k in K); pk=max((k for k in K if st[k,4]>600),key=lambda k:min(st[k,0]-lo,hi-st[k,0]-st[k,2]))
            pm=cv2.dilate((l==pk).astype(np.uint8),el(4)); pc=to(max(cv2.findContours(pm,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0])-o; d['pc'][e]=pc
    # 입: 세로줄마다 선의 가운데
    X=lambda x:int(round((x+nx+.5-x0)*S-.5)); runs=lambda col:(lambda q:list(zip(np.nonzero(q==1)[0],np.nonzero(q==-1)[0])))(np.diff(np.r_[0,col.astype(int),0]))
    r=ink.copy(); r[:int((nb+5-Y0)*S)]=0; r[:,:X(-32)]=0; r[:,X(33):]=0; n,l,st,ce=cv2.connectedComponentsWithStats(r.astype(np.uint8)); k=1+st[1:,2].argmax(); M=l==k; xs=np.nonzero(M.any(0))[0]; tall=[(lambda q:(q.max()-q.min())/S)(np.nonzero(M[:,x])[0]) for x in (xs[0]+3,xs[-1]-3)]; bk=max(tall)>4.6; P=[]
    for x in range(xs[0],xs[-1]+1):
        u=runs(M[:,x]); 
        if bk and (x<xs[0]+13 or x>xs[-1]-13): continue
        P.append((x,(u[0][0]+u[-1][1]-1)/2))
    P=to(np.array(P,float))-o; w=np.linspace(P[0,0],P[-1,0],43)
    if bk: w=np.linspace((xs[0]+5+.5)/S-.5+x0-nx,(xs[-1]-5+.5)/S-.5+x0-nx,43)
    d['m']=np.c_[w,np.interp(w,P[:,0],P[:,1])]; d['br']=max(tall)/2 if bk else 0.
    # 감은 눈, 눈가 주름
    q=ink.copy(); q[int((nb-Y0)*S):]=0; n,l,st,ce=cv2.connectedComponentsWithStats(q.astype(np.uint8)); d['shut']=[None,None]; d['cr']=[None,None]; d['wr']=[None,None]
    for k in range(1,n):
        if st[k,4]<40 or st[k,2]>200 and d['eye'][0] is not None: continue
        z=l==k; xs=np.nonzero(z.any(0))[0]; lo=[];up=[]
        for x in range(xs[0],xs[-1]+1,2):
            u=runs(z[:,x]); lo.append((x,(u[-1][0]+u[-1][1]-1)/2,u[-1][1]-u[-1][0])); 
            if len(u)>1: up.append((x,(u[0][0]+u[0][1]-1)/2))
        lo=np.array(lo,float); W=to(lo[:,:2])-o; e=int(W[:,0].mean()>0)
        if np.ptp(W[:,0])>50:
            t=lo[:,2]/S; keep=t<3.6; d['shut'][e]=(W[keep],W[[0,-1]]); up=to(np.array(up,float))-o if len(up)>3 else None
            if up is not None: tip=W[-1 if e==0 else 0]; up=up[np.argsort(-np.abs(up[:,0]))]; d['cr'][e]=np.vstack([up,tip+[(-1.2,1.2)[e],-1.2]])
        elif np.ptp(W[:,0])<32 and abs(W[:,0].mean())>18: W=W[np.argsort(-np.abs(W[:,0]))]; eb=d['eye'][e]; d['cr' if (W[0,1]<W[-1,1]-4) else 'wr'][e]=W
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
        f=lambda z:np.r_[np.hypot((v[:,0]-z[0])/z[2],(v[:,1]-z[1])/z[3])*np.sqrt(z[2]*z[3])-np.sqrt(z[2]*z[3]),(.6 if i not in(3,4) else 6)*np.sqrt(len(v))*(z[3]/z[2]-b[1]/b[0])*2]
        r0=np.ptp(p[:,0])/2; z=least_squares(f,[p[:,0].mean(),p[:,1].mean(),r0,r0]).x; D[i]['pup'][e]=tuple(z); print(i,e,'눈동자',np.round(z,1),'어긋남',np.abs(f(z)[:-1]).mean().round(2))
pickle.dump((D,SH),open('/home/claude/work/flu2/d.pkl','wb'))
if __name__=='__main__':
  for i,d in D.items(): print(i,'코',round(d['nx'],1),d['nose'][:,1].min().round(1),d['nb'].round(1),'눈',[None if q is None else np.r_[q.min(0),q.max(0)].round(0).tolist() for q in d['eye']],'입',d['m'][[0,21,-1]].round(1).tolist(),'괄호',round(float(d['br']),1),'주름',[None if q is None else q[[0,-1]].round(0).tolist() for q in d['cr']+d['wr']])
