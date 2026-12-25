# 그림 → 자세 값(점 개수가 모두 같음). A[1] = 평소 그리신 얼굴(기쁨 1-1 과 같은 것)
import pickle, numpy as np
from scipy.ndimage import gaussian_filter1d as gf
from trace import rs, sm, arcs, N
D,_=pickle.load(open('/home/claude/work/pain/d.pkl','rb')); JD,SH=pickle.load(open('/home/claude/work/joy/d.pkl','rb')); T=np.linspace(0,1,N); S=2.373/72.1; EY=304.6; KJ=.0365/S; TH=4.2
cv=lambda p:np.c_[np.asarray(p)[:,0]*KJ,EY+(np.asarray(p)[:,1]-314.3)*KJ]; o=JD[1]; J1=dict(eye=[cv(q) for q in o['eye']],pup=[(p[0]*KJ,EY+(p[1]-314.3)*KJ,p[2]*KJ,p[3]*KJ) for p in o['pup']],nose=cv(o['nose'])); lp=cv(np.vstack([o['lip'][0],o['lip'][1][1:]]))
OLD=D[1]; D[1]={**OLD,**J1,'m':np.vstack([rs(lp[:len(o['lip'][0])],22),rs(lp[len(o['lip'][0])-1:],22)[1:]]),'mb':None}
def eye(i,e):
    d=D[i]
    if d['eye'][e] is not None: return arcs(d['eye'][e],e)
    u,v=d['chev'][e]; f=lambda p:(lambda c:c[0]+(c[1]-c[0])*T[:,None])(np.array([p[0],p[-1]])); u,v=f(u),f(v); h=TH/2; w=np.array([0,1.])*h; t,b=u-w,v+w; tip=(1,-1)[e]*np.array([1.6,0]); t[-1]=b[-1]=(u[-1]+v[-1])/2+tip; return (t,b) if e==0 else (t[::-1],b[::-1])
def pose(i):
    d=D[i]; P={}
    for e in (0,1):
        P[f't{e}'],P[f'b{e}']=eye(i,e); P[f'p{e}']=np.array(d['pup'][e] if d['pup'][e] else ((-66.4,66.6)[e],307.,16.7,16.9),float)
        P[f'c{e}']=rs(D[i if i in (4,7) else 4]['cr'][e],12); P[f'w{e}']=rs(D[i if i in (3,4,7,8) else 4 if i in (5,6) else 3]['wr'][e],12); j=i if i in (2,3,8,9) else (2 if i in (1,10) else 3); q=D[j]['fl'][e]; a=arcs(D[j]['eye'][e],e)[0]; c=a[np.hypot(*(a-q[0]).T).argmin()]; z=rs(np.vstack([c,q]),30); s=np.linspace(0,1,30); z=np.c_[np.polyval(np.polyfit(s,z[:,0],2),s),np.polyval(np.polyfit(s,z[:,1],3),s)]; z[0]=c; P[f'f{e}']=rs(gf(z,2.,axis=0,mode='nearest'),12)
    P['ca']=np.array([1. if i in (4,7) else 0.]); P['wa']=np.array([1. if i in (3,4,7,8) else 0.]); P['fa']=np.array([1. if i in (2,3,8,9) else 0.]); P['k']=np.array([1. if i in (5,6) else 0.]); P['ps']=np.array([1. if i in (1,10) else 0.])
    n=d['nose'].astype(float); k=np.argsort(np.abs(n[:,0]-n[:,0].mean())+(n[:,1]>n[:,1].mean())*99)[0]; n=np.roll(n,-k,axis=0); n=rs(np.vstack([n,n[:1]]),61)[:-1]; n=gf(n,1.6,axis=0,mode='wrap'); P['n']=n if n[1,0]>n[0,0] else n[::-1]
    P['m']=np.vstack([sm(d['m'][:22],1.),sm(d['m'][21:],1.)[1:]]) if i==1 else sm(d['m'],1.2); P['mb']=sm(d['mb'],1.2) if d['mb'] is not None else P['m'].copy(); return P
A={i:pose(i) for i in range(1,11)}
KEYS=('t0','b0','t1','b1','n','m','mb')
def dist(a,b): e=[np.linalg.norm(a[k]-b[k],axis=1).mean() for k in KEYS]+[np.abs(a[f'p{k}']-b[f'p{k}']).max() for k in (0,1)]; return max(e),float(np.mean(e))
mix=lambda a,b,t:{k:a[k]+(b[k]-a[k])*t for k in a}
nm=lambda i:f'{(i-1)//5+1}-{(i-1)%5+1}'
def ring(t,b,k,e):                               # 눈 모양 윤곽. k 가 커지면 바깥쪽부터 갈라져 > < 가 됨
    if e: t,b=t[::-1],b[::-1]
    if k<.02: return np.vstack([t,b[::-1][1:]])
    um=min(k,1)*.86; u=np.linspace(0,um,24); I=lambda p:np.c_[np.interp(u,T,p[:,0]),np.interp(u,T,p[:,1])]; tt,bb=I(t),I(b); g=np.maximum(bb[:,1]-tt[:,1],0)/2; w=np.minimum(TH*1.05,g); w=w+(g-w)*(u/um)**5; up,lo=tt+np.c_[0*w,w],bb-np.c_[0*w,w]; 
    def cap(p,q): c,r=(p+q)/2,np.hypot(*(p-q))/2; a=np.linspace(0,np.pi,7)[1:-1,None]; v=(p-c)/max(r,1e-6); s=np.array([-1.,0]) if not e else np.array([1.,0]); return c+r*(np.cos(a)*v+np.sin(a)*s)      # 획의 끝을 둥글게
    return np.vstack([t,b[::-1][1:],cap(b[0],lo[0]),lo,up[::-1],cap(up[0],t[0])])
if __name__=='__main__':
    print('되돌아가는 그림이 같은지',[(nm(a),nm(b),round(float(dist(A[a],A[b])[0]),1)) for a,b in ((5,6),(4,7),(3,8),(2,9))]); print('평소와 1-1 cm: 눈',(np.ptp(J1['eye'][0],axis=0)*S).round(2),(np.ptp(OLD['eye'][0],axis=0)*S).round(2),'눈동자',np.round(np.array(J1['pup'][0][2:])*S,2),np.round(np.array(OLD['pup'][0][2:])*S,2))
