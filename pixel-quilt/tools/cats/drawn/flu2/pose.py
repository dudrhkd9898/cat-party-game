# 그림 → 자세 값(점 개수가 모두 같음). 1-1 은 평소 그리신 얼굴 그대로
import pickle, numpy as np
from scipy.ndimage import gaussian_filter1d as gf
from trace import rs, sm, arcs, N
D,SH=pickle.load(open('/home/claude/work/flu2/d.pkl','rb')); T=np.linspace(0,1,N); S=2.373/72.75; EY=304.5; EX=.25
def eye(i,e):
    C=D[i]['eye'][e]
    if C is not None: return arcs(C,e)
    W,en=D[i]['shut'][e]; c=np.polyfit(W[:,0],W[:,1],4); x=np.linspace(en[0,0],en[1,0],N); y=np.polyval(c,x); w=2.0*np.sqrt(np.clip(1-np.abs(2*T-1)**5,0,1)); return np.c_[x,y-w],np.c_[x,y+w]
def pose(i):
    d=D[i]; P={}
    for e in (0,1):
        P[f't{e}'],P[f'b{e}']=eye(i,e); P[f'p{e}']=np.array(d['pup'][e] if d['pup'][e] else ((-64.5,65)[e],322.,22.,22.5),float); j=i if i in (3,4,5) else (3 if i<3 else 5); q=D[max(j,4)]['cr'][e].copy(); w=D[j]['wr'][e].copy(); P[f'c{e}']=rs(q,12); P[f'w{e}']=rs(w,12)
    P['ca']=np.array([1. if i in (4,5) else 0.]); P['wa']=np.array([1. if i in (3,4,5) else 0.]); P['ps']=np.array([1. if i<=2 else .6 if i==3 else 0.])
    n=d['nose'].astype(float); k=np.argsort(np.abs(n[:,0]-n[:,0].mean())+(n[:,1]>n[:,1].mean())*99)[0]; n=np.roll(n,-k,axis=0); n=rs(np.vstack([n,n[:1]]),61)[:-1]; n=gf(n,1.6,axis=0,mode='wrap'); P['n']=n if n[1,0]>n[0,0] else n[::-1]
    P['m']=sm(d['m'],.8 if i==1 else 1.4); P['br']=np.array([float(d['br'])]); return P
A={i:pose(i) for i in range(1,11)}
KEYS=('t0','b0','t1','b1','n','m')
def dist(a,b): e=[np.linalg.norm(a[k]-b[k],axis=1).mean() for k in KEYS]+[np.abs(a[f'p{k}']-b[f'p{k}']).max() for k in (0,1)]; return max(e),float(np.mean(e))
mix=lambda a,b,t:{k:a[k]+(b[k]-a[k])*t for k in a}
def between(a,x,b): return min((dist(mix(a,b,t),x)+(t,) for t in np.linspace(0,1,41)),key=lambda r:r[1])
nm=lambda i:f'{(i-1)//5+1}-{(i-1)%5+1}'
if __name__=='__main__':
    print('이웃 차이',[(nm(i)+'→'+nm(i+1),*[round(float(v),1) for v in dist(A[i],A[i+1])]) for i in range(1,10)])
    for i in range(2,10): r=between(A[i-1],A[i],A[i+1]); print(nm(i),'앞뒤를 섞어 나오는지',round(float(r[0]),1),round(r[1],1),'비율',round(float(r[2]),2))
    K=list(range(1,11))
    while len(K)>5:
        c=[(max(between(A[K[j-1]],A[x],A[K[j+1]])[0] for x in range(K[j-1]+1,K[j+1])),K[j]) for j in range(1,len(K)-1)]; e,x=min(c); K.remove(x); print('덜어냄',nm(x),round(float(e),1),[nm(k) for k in K])
    J=pickle.load(open('/home/claude/work/joy/d.pkl','rb')); print('평소(기쁨 1-1)와 이번 1-1, cm: 눈',(np.ptp(J[0][1]['eye'][0],axis=0)*.0365).round(2),(np.ptp(D[1]['eye'][0],axis=0)*S).round(2),'눈동자',(np.array(J[0][1]['pup'][0][2:])*.0365).round(2),(np.array(D[1]['pup'][0][2:])*S).round(2),'모양 차이',np.abs(J[1][0]-SH[0]).mean().round(3))
