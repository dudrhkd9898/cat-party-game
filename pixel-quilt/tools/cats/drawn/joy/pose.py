# 그림 → 자세 값(점 개수가 모두 같음)
import pickle, numpy as np
from trace import rs, sm, arcs, N
D,SH=pickle.load(open('/home/claude/work/joy/d.pkl','rb')); T=np.linspace(0,1,N); NL=22; NJ=31; NT=21
CIR=[None,None]                                 # 1-1(동그라미)의 눈꼬리 자리: 1-2 에서 아랫선이 잘린 각도와 같은 곳
def eye(i,e):
    C=D[i]['eye'][e]
    if C is None:                                # 감은 눈: 가운뎃줄 + 얇은 두께(아픔과 같은 0.15cm 안팎)
        u=D[i]['shut'][e][0]; c=np.polyfit(u[:,0],u[:,1],4); x=np.linspace(u[0,0],u[-1,0],N); y=np.polyval(c,x); w=1.9*np.sqrt(np.clip(1-np.abs(2*T-1)**4,0,1)); return np.c_[x,y-w],np.c_[x,y+w]
    if i==1: c=(C.min(0)+C.max(0))/2; r=np.ptp(C,axis=0)/2; a=np.radians(np.array([(148,38),(142,32)][e])); return arcs(C,e,[c+r*[np.cos(q),np.sin(q)] for q in a])
    return arcs(C,e)
def pose(i):
    d=D[i]; P={}
    for e in (0,1): P[f't{e}'],P[f'b{e}']=eye(i,e); P[f'p{e}']=np.array(d['pup'][e] if d['pup'][e] else ((-58,58.8)[e],318.,21.1,21.6),float)
    P['ps']=np.array([1. if i==1 else 0.])       # 눈동자의 살짝 찌그러진 모양은 평소에만
    n=d['nose'].astype(float); k=np.argsort(np.abs(n[:,0]-n[:,0].mean())+ (n[:,1]>n[:,1].mean())*99)[0]; n=np.roll(n,-k,axis=0); n=rs(np.vstack([n,n[:1]]),61)[:-1]; from scipy.ndimage import gaussian_filter1d as gf; n=gf(n,1.6,axis=0,mode='wrap'); P['n']=n if (n[1,0]>n[0,0]) else n[::-1]
    l,r=d['lip']; m=np.vstack([sm(rs(l,NL),1.),sm(rs(r,NL),1.)[1:]]); P['m']=m; P['ph']=np.array([1. if d['ph'] else 0.])
    J=d['jaw']
    if J:
        P['j']=sm(rs(np.vstack([J[0],J[1][1:]]),NJ),1.2); P['tg']=sm(rs(np.vstack([d['tg'][0],d['tg'][1][1:]]),NT),1.); P['ju']=np.array([at(m,P['j'][0]),at(m,P['j'][-1])])
    return P
def at(m,p): d=np.hypot(*(np.array([lerp(m,u) for u in np.linspace(0,len(m)-1,421)])-p).T); return np.linspace(0,len(m)-1,421)[d.argmin()]
def lerp(m,u): i=int(np.clip(np.floor(u),0,len(m)-2)); return m[i]+(m[i+1]-m[i])*(u-i)
A={i:pose(i) for i in range(1,11)}
for i in range(1,6):                             # 다문 입: 턱선과 혀가 입선에 붙어 있음
    P=A[i]; q=A[6]['ju']; P['ju']=q.copy(); P['j']=np.array([lerp(P['m'],u) for u in np.linspace(q[0],q[1],NJ)]); P['tg']=np.array([lerp(P['m'],u) for u in np.linspace(q[0]+5,q[1]-5,NT)])*[1,0]+[0,max(P['j'][:,1])+3.]
KEYS=('t0','b0','t1','b1','n','m','j','tg')
def dist(a,b): e=[np.linalg.norm(a[k]-b[k],axis=1).mean() for k in KEYS]+[np.abs(a[f'p{k}']-b[f'p{k}']).max() for k in (0,1)]; return max(e),float(np.mean(e))
mix=lambda a,b,t:{k:a[k]+(b[k]-a[k])*t for k in a}
def between(a,x,b): return min((dist(mix(a,b,t),x)+(t,) for t in np.linspace(0,1,41)),key=lambda r:r[1])
nm=lambda i:f'{(i-1)//5+1}-{(i-1)%5+1}'
if __name__=='__main__':
    print('이웃 차이(가장 큰 부분, 평균 px)',[(nm(i)+'→'+nm(i+1),*[round(v,1) for v in dist(A[i],A[i+1])]) for i in range(1,10)])
    for i in range(2,10): r=between(A[i-1],A[i],A[i+1]); print(nm(i),'앞뒤를 섞어 나오는지: 가장 큰 어긋남',round(r[0],1),'평균',round(r[1],1),'비율',round(r[2],2))
    K=list(range(1,11))
    while len(K)>4:
        c=[(max(between(A[K[j-1]],A[x],A[K[j+1]])[0] for x in range(K[j-1]+1,K[j+1])),K[j]) for j in range(1,len(K)-1)]; e,x=min(c); K.remove(x); print('덜어냄',nm(x),round(e,1),[nm(k) for k in K])
    import sys; sys.path.insert(0,'/home/claude/work/tux'); import facerig as FR
    for k in (0,1): e=FR._ey[k][0]; c=D[1]['eye'][k]; print('배율',np.ptp(e,axis=0)/np.ptp(c,axis=0),'가운데',(e.min(0)+e.max(0))/2,(c.min(0)+c.max(0))/2)
