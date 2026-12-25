# 그림 → 자세 값(점 개수가 모두 같음). A[0] = 평소 그리신 얼굴(기쁨 1-1 과 같은 것), A[1..10] = 시무룩 그림
import pickle, numpy as np
from scipy.ndimage import gaussian_filter1d as gf
from trace import rs, sm, arcs, N
D,_=pickle.load(open('/home/claude/work/sad/d.pkl','rb')); JD,SH=pickle.load(open('/home/claude/work/joy/d.pkl','rb')); T=np.linspace(0,1,N); NL=22; S=2.373/69.05; EY=317.6; KJ=.0365/S
cv=lambda p:np.c_[np.asarray(p)[:,0]*KJ,EY+(np.asarray(p)[:,1]-314.3)*KJ]                    # 기쁨 그림 좌표 → 시무룩 그림 좌표
o=JD[1]; ec=lambda q:(q.min(0)+q.max(0))/2; ux=(ec(o['eye'][0])[0]+ec(o['eye'][1])[0])/2
D[0]=dict(eye=[cv(q) for q in o['eye']],pup=[(p[0]*KJ,EY+(p[1]-314.3)*KJ,p[2]*KJ,p[3]*KJ) for p in o['pup']],nose=cv(o['nose']),lip=(cv(o['lip'][0]),cv(o['lip'][1])))
def eye(i,e):
    C=D[i]['eye'][e]
    if C is None: u=D[i]['shut'][e][0]; c=np.polyfit(u[:,0],u[:,1],4); x=np.linspace(u[0,0],u[-1,0],N); y=np.polyval(c,x); w=2.0*np.sqrt(np.clip(1-np.abs(2*T-1)**4,0,1)); return np.c_[x,y-w],np.c_[x,y+w]
    if i<=1: c=ec(C); r=np.ptp(C,axis=0)/2; a=np.radians(np.array([(-166.5,-38),(-142,-13.5)][e])); return arcs(C,e,[c+r*[np.cos(q),np.sin(q)] for q in a])
    t,b=arcs(C,e); q=np.polyfit(t[5:-5,0],t[5:-5,1],3); x=np.linspace(t[0,0],t[-1,0],N); t=np.c_[x,np.polyval(q,x)]; w=np.linspace(0,1,N)[:,None]; b=b+(t[0]-b[0])*np.clip(1-w*8,0,1)+(t[-1]-b[-1])*np.clip(1-(1-w)*8,0,1); return t,b        # 윗선은 끝까지 매끈하게
def pose(i):
    d=D[i]; P={}
    for e in (0,1): P[f't{e}'],P[f'b{e}']=eye(i,e); P[f'p{e}']=np.array(d['pup'][e] if d['pup'][e] else ((-68.3,69)[e],330.,22.,22.),float)
    P['ps']=np.array([1. if i==0 else 0.]); P['ld']=np.array([0. if i in (0,1,5) else 1.]); n=d['nose'].astype(float); k=np.argsort(np.abs(n[:,0]-n[:,0].mean())+(n[:,1]>n[:,1].mean())*99)[0]; n=np.roll(n,-k,axis=0); n=rs(np.vstack([n,n[:1]]),61)[:-1]; n=gf(n,1.6,axis=0,mode='wrap'); P['n']=n if n[1,0]>n[0,0] else n[::-1]
    l,r=d['lip']; q=np.vstack([rs(l,NL),rs(r,NL)[1:]]); P['m']=np.vstack([sm(q[:NL],1.),sm(q[NL-1:],1.)[1:]]) if i==0 else sm(rs(q,2*NL-1),2.); return P
A={i:pose(i) for i in range(0,11)}
KEYS=('t0','b0','t1','b1','n','m')
def dist(a,b): e=[np.linalg.norm(a[k]-b[k],axis=1).mean() for k in KEYS]+[np.abs(a[f'p{k}']-b[f'p{k}']).max() for k in (0,1)]; return max(e),float(np.mean(e))
mix=lambda a,b,t:{k:a[k]+(b[k]-a[k])*t for k in a}
def between(a,x,b): return min((dist(mix(a,b,t),x)+(t,) for t in np.linspace(0,1,41)),key=lambda r:r[1])
nm=lambda i:'평소' if i==0 else f'{(i-1)//5+1}-{(i-1)%5+1}'
if __name__=='__main__':
    print('이웃 차이',[(nm(i)+'→'+nm(i+1),*[round(float(v),1) for v in dist(A[i],A[i+1])]) for i in range(0,10)]); print('1-2~2-3',[round(float(v),1) for v in dist(A[2],A[8])],'1-3~2-4',[round(float(v),1) for v in dist(A[3],A[9])],'1-4~2-1',[round(float(v),1) for v in dist(A[4],A[6])])
    for i in range(1,10): r=between(A[i-1],A[i],A[i+1]); print(nm(i),'앞뒤를 섞어 나오는지',round(float(r[0]),1),round(r[1],1),'비율',round(float(r[2]),2))
    K=list(range(0,11))
    while len(K)>5:
        c=[(max(between(A[K[j-1]],A[x],A[K[j+1]])[0] for x in range(K[j-1]+1,K[j+1])),K[j]) for j in range(1,len(K)-1)]; e,x=min(c); K.remove(x); print('덜어냄',nm(x),round(float(e),1),[nm(k) for k in K])
    print('평소와 1-1: 눈',[np.ptp(D[i]['eye'][0],axis=0).round(1) for i in (0,1)],'눈동자',[np.round(D[i]['pup'][0],1) for i in (0,1)])
