from quad import *
L.tilt(0.); L.earon(0); z=np.load('half.npz'); v=z['v']; bd=z['bd']; P=[[i for i in p if i>=0] for p in z['f'].tolist()]
v[bd,0]=0; v=stick(FUR,v,6); v[bd,0]=0; v=relax(FUR,v,P,12,.5,fix0=bd); 
for it in range(6):      # 찌그러진 면 둘레만 고르게(붙이기는 살짝)
    e=[np.linalg.norm(v[p]-np.roll(v[p],-1,0),axis=1) for p in P]; r=np.array([x.max()/x.min() for x in e]); B={i for p,q in zip(P,r) if q>2.6 for i in p}; E=edges(P); nb=np.zeros(len(v),bool); nb[list(B)]=True; nb[E[nb[E[:,0]],1]]=True; nb[E[nb[E[:,1]],0]]=True; deg=np.maximum(np.bincount(E.ravel(),minlength=len(v)),1)[:,None]; print('나쁜 면',(r>3).sum(),r.max().round(1))
    for _ in range(12):
        a=np.zeros_like(v); np.add.at(a,E[:,0],v[E[:,1]]); np.add.at(a,E[:,1],v[E[:,0]]); v[nb]+=.6*(a/deg-v)[nb]; v[nb]=stick(FUR,v[nb],1,.03); v[bd,0]=0

P=orient(FUR,v,P); np.savez('half1.npz',v=v,bd=bd,f=np.array([p+[-1]*(4-len(p)) for p in P]))
wire(v,P,[('front',900,1100,85,(120,1000)),('side',1750,1100,82,(790,960)),('back',800,1100,85,(700,1000))],'w.jpg')
