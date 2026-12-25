# 놀람 그림 6장(1-1~1-3, 2-1~2-3) → 눈·눈동자·코·입. 결과 단위는 고통 그림과 같은 픽셀(1 = 2.373/72.1cm), 코 가운데 x = 0
import cv2, numpy as np, pickle
from scipy.optimize import least_squares
from scipy.ndimage import gaussian_filter1d as gf
S=4; N=40; IM=[cv2.imread(f'/home/claude/work/sur/s{n}.png') for n in (1,2)]; Y0,Y1=150,520; HW=190
def cell(i): return IM[(i-1)//3],(248,746,1243)[(i-1)%3]
def rs(p,n): p=np.asarray(p,float); s=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; t=np.linspace(0,s[-1],n); return np.c_[np.interp(t,s,p[:,0]),np.interp(t,s,p[:,1])]
def sm(a,s=1.2): b=gf(a,s,axis=0,mode='nearest'); b[0],b[-1]=a[0],a[-1]; return b
def runc(c,i,j): return c[i:j+1] if i<=j else np.vstack([c[i:],c[:j+1]])
def arcs(c,ends=None):                               # 닫힌 윤곽을 양 옆 끝에서 나눔 → 왼쪽에서 오른쪽으로 윗선, 아랫선
    c=c.astype(float); f=lambda v:(lambda q:q[np.argsort(c[q][:,1])[len(q)//2]])(np.nonzero(np.abs(c[:,0]-v)<.02)[0]); i,j=f(c[:,0].min()),f(c[:,0].max())
    if ends is not None: i,j=[np.hypot(*(c-q).T).argmin() for q in ends]
    p,q=runc(c,i,j),runc(c,j,i)[::-1]; o=[sm(rs(p,N),1.),sm(rs(q,N),1.)]; return (o[0],o[1]) if o[0][:,1].mean()<o[1][:,1].mean() else (o[1],o[0])
el=lambda w:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*w+1,2*w+1)); big=lambda m:max(cv2.findContours(m.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0]
def run():
    D={}
    for i in range(1,7):
        a,cx=cell(i); x0=int(cx-HW); c=a[Y0:Y1,x0:x0+2*HW]; b=cv2.resize(c,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC); g=cv2.GaussianBlur(b.max(2),(0,0),1.); ink=g<150; h=b.astype(int); pink=h[...,2]-h[...,0]>40
        to=lambda p:np.c_[(np.asarray(p,float)[:,0]+.5)/S-.5+x0,(np.asarray(p,float)[:,1]+.5)/S-.5+Y0]; hw=int(round(np.percentile(cv2.distanceTransform(ink.astype(np.uint8),cv2.DIST_L2,5)[ink],97)))
        n,l,st,ce=cv2.connectedComponentsWithStats(cv2.morphologyEx(pink.astype(np.uint8),cv2.MORPH_OPEN,np.ones((7,7)))); nose=to(big(l==1+st[1:,4].argmax())); nx=(nose[:,0].min()+nose[:,0].max())/2; nb=nose[:,1].max(); o=np.array([nx,0]); d=dict(nx=nx,nose=nose-o,nb=nb,eye=[None]*2,pup=[None]*2,pc=[None]*2,shut=[None]*2,mo=None)
        n,l,st,ce=cv2.connectedComponentsWithStats((~ink).astype(np.uint8),connectivity=4); inn=[k for k in range(1,n) if st[k,4]>150 and st[k,0]>0 and st[k,1]>0 and st[k,0]+st[k,2]<l.shape[1] and st[k,1]+st[k,3]<l.shape[0]]
        for e in (0,1):
            K=[k for k in inn if (ce[k][0]/S+x0-nx)*(-1,1)[e]>40]
            if K:
                m=cv2.morphologyEx(cv2.dilate(np.isin(l,K).astype(np.uint8),el(hw)),cv2.MORPH_CLOSE,np.ones((2*hw+3,2*hw+3))); d['eye'][e]=to(big(m))-o; lo,hi=min(st[k,0] for k in K),max(st[k,0]+st[k,2] for k in K); pk=max((k for k in K if st[k,4]>600),key=lambda k:min(st[k,0]-lo,hi-st[k,0]-st[k,2])); d['pc'][e]=to(big(cv2.dilate((l==pk).astype(np.uint8),el(hw))))-o
            else:
                n2,l2,s2,c2=cv2.connectedComponentsWithStats(ink.astype(np.uint8)); k=max((k for k in range(1,n2) if (c2[k][0]/S+x0-nx)*(-1,1)[e]>40),key=lambda k:s2[k,4]); z=l2==k; xs=np.nonzero(z.any(0))[0]; d['shut'][e]=to([(x,np.nonzero(z[:,x])[0].mean()) for x in xs])-o
        M=[k for k in inn if abs(ce[k][0]/S+x0-nx)<15 and ce[k][1]/S+Y0>nb+8]
        if M: d['mo']=to(big(cv2.dilate((l==M[0]).astype(np.uint8),el(hw))))-o
        else:
            r=ink.copy(); r[:int((nb+8-Y0)*S)]=0; q=lambda x:int((x+nx-x0)*S); r[:,:q(-45)]=0; r[:,q(45):]=0; n2,l2,s2,c2=cv2.connectedComponentsWithStats(r.astype(np.uint8)); z=l2==1+s2[1:,2].argmax(); xs=np.nonzero(z.any(0))[0]; d['mo']=None; d['ml']=to([(x,np.nonzero(z[:,x])[0].mean()) for x in xs])-o
        d['hw']=hw/S; D[i]=d
    return D
def scale(D,r,yr,yt):                               # 그림 픽셀 → 고통 그림과 같은 단위
    f=lambda p:None if p is None else np.c_[np.asarray(p)[:,0]*r,(np.asarray(p)[:,1]-yr)*r+yt]
    for d in D.values(): d['nose']=f(d['nose']); d['nb']=(d['nb']-yr)*r+yt; d['mo']=f(d['mo']); d['ml']=f(d.get('ml')); [d.__setitem__(k,[f(q) for q in d[k]]) for k in ('eye','pc','shut')]
if __name__=='__main__':
    D=run(); bx=lambda p:np.r_[p.min(0),p.max(0)].round(1).tolist()
    for i,d in D.items(): print(i,'선/2',d['hw'],'코x',round(d['nx'],1),'코y',d['nose'][:,1].min().round(1),d['nb'].round(1),'눈',[None if q is None else bx(q) for q in d['eye']],'눈동자',[None if q is None else bx(q) for q in d['pc']],'감음',[None if q is None else bx(q) for q in d['shut']],'입',bx(d['mo'] if d['mo'] is not None else d['ml']))
    JD,_=pickle.load(open('/home/claude/work/joy/d.pkl','rb')); o=JD[1]; Sx=2.373/72.1; KJ=.0365/Sx; EY=304.6; cv_=lambda p:np.c_[np.asarray(p)[:,0]*KJ,EY+(np.asarray(p)[:,1]-314.3)*KJ]; print('평소: 눈',[bx(cv_(q)) for q in o['eye']],'코',bx(cv_(o['nose'])),'눈동자',[(round(p[0]*KJ,1),round(EY+(p[1]-314.3)*KJ,1),round(p[2]*KJ,1)) for p in o['pup']])
