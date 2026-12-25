# 게임용: 굴 속에 가려지는 하체를 잘라 내고(y>YC), 늘어나는 아래팔을 촘촘하게 → gparts.pkl
from quad import *
import pickle
YC=2.6; parts=pickle.load(open('parts.pkl','rb')); L.tilt(1.); L.earon(1)
def tri(P): return sum(len(f)-2 for f in P)
a0=sum(tri(p['P']) for p in parts.values())
def compact(p,keep):
    F=[f for f,k in zip(p['P'],keep) if k]; use=np.unique(np.concatenate([np.array(f) for f in F])); ix=np.full(len(p['v']),-1); ix[use]=np.arange(len(use)); q=dict(p); q['v']=p['v'][use]; q['P']=[[int(ix[i]) for i in f] for f in F]; q['mat']=[m for m,k in zip(p['mat'],keep) if k]; q['keys']={k:x[use] for k,x in p['keys'].items()}
    if p['n'] is not None: q['n']=p['n'][use]
    if 'jw' in p: q['jw']=np.asarray(p['jw'])[use] if np.ndim(p['jw']) and len(p['jw'])==len(p['v']) else p['jw']
    return q
for nm in ('몸','발바닥 젤리'):
    p=parts[nm]; c=np.array([p['v'][f].mean(0) for f in p['P']]); parts[nm]=compact(p,c[:,1]<YC)
b=parts['몸']; print('자른 뒤',a0,'→',sum(tri(p['P']) for p in parts.values()))
# 아래팔 가운데를 잘라 내고 팔을 따라 고리 NR 줄로 다시 뽑음(늘어나도 매끈하게)
YA,YB,M,NR=-4.15,-5.12,24,20
def zipper(A,B,va,vb,cen):      # 점 수가 다른 두 고리 A(바깥쪽 몸), B 를 세모로 이음. 둘 다 각도 순서
    an=lambda v:np.unwrap(np.arctan2(v[:,2]-cen[1],v[:,0]-cen[0])); a=an(va); b_=an(vb); b_+=2*np.pi*np.round((a[0]-b_[0])/(2*np.pi)); n,m=len(A),len(B); i=k=0; T=[]
    k0=np.argmin(np.abs(np.angle(np.exp(1j*(b_-a[0]))))); B=np.roll(B,-k0); vb=np.roll(vb,-k0,0)
    a=an(va); b_=an(vb); b_+=2*np.pi*np.round((a[0]-b_[0])/(2*np.pi)); a=np.r_[a,a[0]+2*np.pi]; b_=np.r_[b_,b_[0]+2*np.pi]; a=np.maximum.accumulate(a); b_=np.maximum.accumulate(b_)
    while i<n or k<m:
        if k>=m or (i<n and a[i+1]<=b_[k+1]): T.append([int(A[i%n]),int(A[(i+1)%n]),int(B[k%m])]); i+=1
        else: T.append([int(A[i%n]),int(B[(k+1)%m]),int(B[k%m])]); k+=1
    return T
for s_ in (1,-1):
    v=b['v']; P=b['P']; c=np.array([v[f].mean(0) for f in P]); rm=(c[:,1]>YB)&(c[:,1]<YA)&(c[:,2]<2.45)&(s_*c[:,0]>2.45); E={}
    for f,r in zip(P,rm):
        if r:
            for x,y in zip(f,f[1:]+f[:1]): E[(x,y)]=1
    nx={x:y for (x,y) in E if (y,x) not in E}; loops=[]
    while nx:
        a=next(iter(nx)); l=[a]; 
        while True:
            z=nx.pop(l[-1])
            if z==l[0]: break
            l.append(z)
        loops.append(l)
    loops.sort(key=lambda l:-v[l][:,1].mean()); print('고리',[(len(l),v[l].min(0).round(2).tolist(),v[l].max(0).round(2).tolist()) for l in loops]); assert len(loops)==2
    A,B=loops; y0=v[A][:,1].min()-.05; y1=v[B][:,1].max()+.05; Y=np.linspace(y0,y1,NR); th=np.arange(M)*2*np.pi/M; rings=[]; k=len(v)
    for y in Y:
        t=np.clip((y+1.9)/-3.7,0,1); cx,cz=4.15-.2*t,1.15-.2*t; o=np.stack([np.full(M,s_*cx),np.full(M,y),np.full(M,cz)],1); d=np.stack([np.cos(th),0*th,np.sin(th)],1); r=np.zeros(M)
        for _ in range(60): r-=np.clip(FUR(o+d*r[:,None])*.8,-.12,.12)
        rings.append(o+d*r[:,None])
    ix=k+np.arange(NR*M).reshape(NR,M); nw=np.concatenate(rings); Q=[f for f,r in zip(P,rm) if not r]; mt=[m for m,r in zip(b['mat'],rm) if not r]; ad=[]
    def order(l):      # 각도가 커지는 쪽으로
        w=v[l]; q=np.arctan2(w[:,2]-1.0,w[:,0]-s_*4.03); return l if np.sum(np.angle(np.exp(1j*np.diff(np.r_[q,q[0]]))))>0 else l[::-1]
    A,B=np.array(order(A)),np.array(order(B)); ad+=zipper(A,ix[0],v[A],rings[0],(s_*4.03,1.)); ad+=[[int(ix[j,i]),int(ix[j,(i+1)%M]),int(ix[j+1,(i+1)%M]),int(ix[j+1,i])] for j in range(NR-1) for i in range(M)]; ad+=[t[::-1] for t in zipper(B,ix[-1],v[B],rings[-1],(s_*4.03,1.))]
    g=normal(FUR,np.r_[v,nw]); V2=np.r_[v,nw]; f0=ad[60]; n0=np.cross(V2[f0[1]]-V2[f0[0]],V2[f0[2]]-V2[f0[0]]); ad=ad if n0@g[f0[0]]>0 else [f[::-1] for f in ad]
    Q+=ad; mt+=['fur']*len(ad); use=np.zeros(len(V2),bool); use[np.concatenate([np.array(f) for f in Q])]=1; r_=np.cumsum(use)-1; b['keys']={k_:np.r_[x,nw][use] for k_,x in b['keys'].items()}; b['v']=V2[use]; b['P']=[[int(r_[i]) for i in f] for f in Q]; b['mat']=mt
E={}
for f in b['P']:
    for x,y in zip(f,f[1:]+f[:1]): E[(x,y)]=E.get((x,y),0)+1
op=[(x,y) for x,y in E if (y,x) not in E]; oy=np.array([b['v'][list(e)].mean(0) for e in op]); print('어긋남',sum(n>1 for n in E.values()),'열린 선',len(op),'자른 자리 아닌 열린 선',((oy[:,1]<YC-.6)).sum(),oy[oy[:,1]<YC-.6][:4].round(2))
b.pop('jw',None); v=b['v']; W=np.zeros(len(v)); q=(np.abs(v[:,0])>2.3)&(v[:,2]<2.8)&(((v[:,1]>-4.65)&(v[:,1]<-3.7))|((v[:,1]<-4.8)&(v[:,1]>-5.6))); W[q]=1; v2=relax(FUR,v,b['P'],14,.45,W); d=v2-v; b['v']=v2; b['keys']={k:x+d for k,x in b['keys'].items()}; fn=normal(FUR,b['v']); bad=sum(np.cross(b['v'][f[1]]-b['v'][f[0]],b['v'][f[2]]-b['v'][f[0]])@fn[f[0]]<0 for f in b['P']); print('뒤집힌 면',bad)
b['n']=normal(FUR,b['v'])
print('모두',sum(tri(p['P']) for p in parts.values()),{k:tri(p['P']) for k,p in parts.items()}); pickle.dump(parts,open('gparts.pkl','wb'))
wire(b['v'],b['P'],[('front',1250,1200,150,(625,1640)),('q',1000,1200,110,(420,1150))],'w.jpg')
