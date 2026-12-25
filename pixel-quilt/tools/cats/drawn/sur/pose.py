# 그림 → 자세 값(점 개수가 모두 같음). A[1] 의 눈·눈동자·코 = 평소 그리신 얼굴(기쁨 1-1), 입은 평소 ㅅ입(사용자, 2026-12-25 08:25. 1-1 에는 웃는 입이 그려져 있음)
import pickle, numpy as np
from scipy.ndimage import gaussian_filter1d as gf
from scipy.optimize import least_squares
from trace import rs, sm, arcs, N, run, scale
S=2.373/72.1; EY=304.6; KJ=.0365/S; T=np.linspace(0,1,N); R_=.662; YR=296.1
RAW=run(); D=run(); scale(D,R_,YR,EY); JD,SH=pickle.load(open('/home/claude/work/joy/d.pkl','rb')); o=JD[1]
cv=lambda p:np.c_[np.asarray(p)[:,0]*KJ,EY+(np.asarray(p)[:,1]-314.3)*KJ]; JP=[np.array([p[0]*KJ,EY+(p[1]-314.3)*KJ,p[2]*KJ,p[3]*KJ]) for p in o['pup']]; OLD=D[1]; D[1]={**OLD,'eye':[cv(q) for q in o['eye']],'nose':cv(o['nose'])}
lp=cv(np.vstack([o['lip'][0],o['lip'][1][1:]])); LIP=np.vstack([rs(lp[:len(o['lip'][0])],22),rs(lp[len(o['lip'][0])-1:],22)[1:]]); LIP=np.vstack([sm(LIP[:22],1.),sm(LIP[21:],1.)[1:]])
def pup(i,e):
    if i==1: return JP[e]
    p=D[i]['pc'][e]
    if p is None: return np.array([*pup(2,e)[:2]+[0,7.],*pup(2,e)[2:]])
    if i>2: return np.r_[(p.min(0)+p.max(0))/2,np.ptp(p,axis=0)/2]
    E=D[i]['eye'][e]; v=p[np.array([np.hypot(*(E-q).T).min() for q in p])>1.6]; f=lambda z:np.hypot(v[:,0]-z[0],v[:,1]-z[1])-z[2]; z=least_squares(f,[p[:,0].mean(),p[:,1].mean(),np.ptp(p[:,0])/2]).x; print('1-2 눈동자',e,z.round(1),'어긋남',np.abs(f(z)).mean().round(2)) if __name__=='__main__' else 0; return np.array([z[0],z[1],z[2],z[2]])
def eye(i,e):
    d=D[i]
    if d['eye'][e] is not None: return arcs(d['eye'][e])
    W=d['shut'][e]; c=np.polyfit(W[:,0],W[:,1],4); x=np.linspace(W[0,0]+.6,W[-1,0]-.6,N); y=np.polyval(c,x); w=2.*np.sqrt(np.clip(1-np.abs(2*T-1)**5,0,1)); return np.c_[x,y-w],np.c_[x,y+w]
def pose(i):
    d=D[i]; P={}; z=np.zeros((12,2))
    for e in (0,1): P[f't{e}'],P[f'b{e}']=eye(i,e); P[f'p{e}']=pup(i,e).astype(float); P[f'c{e}']=P[f'w{e}']=P[f'f{e}']=z
    P['ca']=P['wa']=P['fa']=P['k']=np.zeros(1); P['ps']=np.array([{4:0.,5:0.,6:.5}.get(i,1.)])
    n=d['nose'].astype(float); k=np.argsort(np.abs(n[:,0]-n[:,0].mean())+(n[:,1]>n[:,1].mean())*99)[0]; n=np.roll(n,-k,axis=0); n=rs(np.vstack([n,n[:1]]),61)[:-1]; n=gf(n,1.6,axis=0,mode='wrap'); P['n']=n if n[1,0]>n[0,0] else n[::-1]
    if d['mo'] is not None: u,v=arcs(d['mo']); P['m'],P['mb']=sm(rs(u,43),1.),sm(rs(v,43),1.); P['mb'][[0,-1]]=P['m'][[0,-1]]
    else: q=d['ml']; x=np.linspace(q[0,0],q[-1,0],43); P['m']=np.c_[x,np.polyval(np.polyfit(q[:,0],q[:,1],4),x)]; P['mb']=P['m'].copy()
    return P
A={i:pose(i) for i in range(1,7)}; A[1]['m'],A[1]['mb']=LIP,LIP.copy()
mix=lambda a,b,t:{k:a[k]+(b[k]-a[k])*t for k in a}
nm=lambda i:f'{(i-1)//3+1}-{(i-1)%3+1}'
if __name__=='__main__':
    c=lambda q:(np.ptp(q,axis=0)*S).round(2); print('평소와 1-1 cm: 눈',c(D[1]['eye'][0]),c(OLD['eye'][0]),'눈동자 지름',np.round(2*JP[0][2:]*S,2),c(OLD['pc'][0]),'눈 가운데',np.round([q.min(0)/2+q.max(0)/2 for q in (D[1]['eye'][0],OLD['eye'][0])],1).tolist(),'코 가운데 y',[(q[:,1].min()/2+q[:,1].max()/2).round(1) for q in (D[1]['nose'],OLD['nose'])])
    for i in A: print(nm(i),'눈 cm',(np.ptp(np.vstack([A[i]['t0'],A[i]['b0']]),axis=0)*S).round(2),'눈동자 지름',(2*A[i]['p0'][2]*S).round(2),'입',(np.ptp(np.vstack([A[i]['m'],A[i]['mb']]),axis=0)*S).round(2))
