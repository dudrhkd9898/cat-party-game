# 몸: 팔을 내린 자세에서 사용자가 다듬은 원래 모양과 똑같아지도록 T자 점 자리를 거꾸로 구함 → body.npz
import os, numpy as np, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
O=np.load('base.npz'); s,off=float(O['s']),O['off']; d=np.load('manul_apose.npz'); nb=int(d['nb']); Ah=d['v'][:nb]*s+off; Th=O['rbv']; Fh=O['rbf'][:,:4]; Wh=O['rbw']; Gh=list(O['rbg'])
def rigid(P,Q,w):
    w=w/w.sum(); a,b=(P*w[:,None]).sum(0),(Q*w[:,None]).sum(0); U,_,Vt=np.linalg.svd(((P-a)*w[:,None]).T@(Q-b)); D=np.diag([1,1,np.sign(np.linalg.det(Vt.T@U.T))]); R=Vt.T@D@U.T; return R,b-R@a
X={}
for g in ('upperarm','lowerarm','hand'):
    for k in 'lr':
        w=Wh[:,Gh.index(f'{g}_{k}')]; m=w>.93; R,t=rigid(Th[m],Ah[m],w[m]); e=np.linalg.norm(Th[m]@R.T+t-Ah[m],axis=1).max(); an=np.degrees(np.arccos((np.trace(R)-1)/2)); ax=np.array([R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1]]); ax/=np.linalg.norm(ax); print(f'{g}_{k}',m.sum(),'돌아간 각',an.round(2),'축',ax.round(2),'어긋남',e.round(4)); X[f'{g}_{k}']=np.c_[R,t]
# 다시 짠 몸의 점 → 원래 모델 겉면 위 같은 자리(A자)
Tr=np.vstack([Fh[:,[0,1,2]],Fh[:,[0,2,3]]]); T=BVHTree.FromPolygons(Th.tolist(),Tr.tolist()); v=O['bv']; Q=np.empty_like(v)
def bary(p,a,b,c): v0,v1,v2=b-a,c-a,p-a; d00,d01,d11,d20,d21=v0@v0,v0@v1,v1@v1,v2@v0,v2@v1; D=d00*d11-d01*d01; y=(d11*d20-d01*d21)/D; z=(d00*d21-d01*d20)/D; return 1-y-z,y,z
for i,p in enumerate(v):
    q,_,j,_=T.find_nearest(Vector(p)); a,b,c=Tr[j]; w=np.clip(bary(np.array(q),Th[a],Th[b],Th[c]),0,1); w/=w.sum(); Q[i]=w@Ah[[a,b,c]]
Q=(Q+Q[__import__('scipy.spatial',fromlist=['x']).cKDTree(v).query(v*[-1,1,1])[1]]*[-1,1,1])/2
print('A자 몸 범위',Q.min(0).round(3),Q.max(0).round(3))
def cc(v,f,*att):
    """네모 그물을 한 번 나눔. att = 점마다 값(같은 비율로 섞음)"""
    f=[[int(i) for i in q if i>=0] for q in f]; n=len(v); Y=np.hstack([v]+[a for a in att]); fp=np.array([Y[q].mean(0) for q in f]); E={}
    for i,q in enumerate(f):
        for a in range(len(q)): E.setdefault(tuple(sorted((q[a],q[(a+1)%len(q)]))),[]).append(i)
    ek=list(E); ei={k:i for i,k in enumerate(ek)}; ep=np.array([(Y[a]+Y[b]+fp[E[(a,b)][0]]+fp[E[(a,b)][1]])/4 if len(E[(a,b)])==2 else (Y[a]+Y[b])/2 for a,b in ek]); em=np.array([(Y[a]+Y[b])/2 for a,b in ek]); F_=np.zeros_like(Y); R_=np.zeros_like(Y); c=np.zeros(n); m=np.zeros(n)
    for i,q in enumerate(f):
        for a in q: F_[a]+=fp[i]; c[a]+=1
    for i,(a,b) in enumerate(ek): R_[a]+=em[i]; R_[b]+=em[i]; m[a]+=1; m[b]+=1
    vp=(F_/c[:,None]+2*R_/m[:,None]+(c-3)[:,None]*Y)/c[:,None]; out=np.vstack([vp,ep,fp]); nf=[]
    for i,q in enumerate(f):
        k=len(q)
        for a in range(k): nf.append([q[a],n+ei[tuple(sorted((q[a],q[(a+1)%k])))],n+len(ek)+i,n+ei[tuple(sorted((q[a-1],q[a])))]])
    return out,nf
BF=[[int(i) for i in q if i>=0] for q in O['bf']]; Y,BF=cc(Q,BF,O['bw']); Q=Y[:,:3]; BW=Y[:,3:]; TA=BVHTree.FromPolygons(Ah.tolist(),Fh.tolist()); Q=np.array([(lambda r:np.array(r[0]) if r[3]<.012 else p)(TA.find_nearest(Vector(p))) for p in Q]); print('나눈 몸',len(Q),len(BF))
# ── 뼈를 A자로 놓았을 때의 변환으로 되돌림 ──
bpy.ops.wm.open_mainfile(filepath=os.environ['MANUL_RIG']); from mathutils import Matrix; import math
A=bpy.data.objects['CatRig']; APOSE=dict(upperarm=42.1,lowerarm=4.4,hand=-13.5)
def turn(n,deg,axis):
    pb=A.pose.bones[n]; m0=A.matrix_world@pb.matrix; p=m0.to_translation(); pb.matrix=A.matrix_world.inverted()@(Matrix.Translation(p)@Matrix.Rotation(math.radians(deg),4,axis)@Matrix.Translation(-p)@m0); bpy.context.view_layer.update()
for k,sg in (('l',1),('r',-1)):
    for g,a in APOSE.items(): turn(f'{g}_{k}',a*sg,'Y')
G=list(O['bg']); W=BW.copy(); t=np.argsort(-W,1)[:,4:]; np.put_along_axis(W,t,0,1); W[W<.004]=0; W/=W.sum(1)[:,None]
MM=np.array([np.array(A.pose.bones[g].matrix@A.data.bones[g].matrix_local.inverted()) for g in G]); B=np.einsum('ij,jkl->ikl',W,MM); R=np.empty_like(Q); cond=np.zeros(len(Q))
for i in range(len(Q)): cond[i]=np.linalg.cond(B[i,:3,:3]); R[i]=np.linalg.solve(B[i,:3,:3],Q[i]-B[i,:3,3])
print('가장 나쁜 조건수',cond.max().round(2),'T자에서 옮긴 양 최대',''); np.savez('body.npz',A=Q,T=R,W=W,F=np.array(BF),**{'X_'+k:x for k,x in X.items()})
for z in (.13,.22,.31,.40,.46): m=np.abs(R[:,2]-z)<.014; tor=W[:,[G.index(g) for g in G if g[:5] in ('upper','lower','hand_')]].sum(1)<.3; print(z,np.abs(R[m&tor][:,0]).max().round(3))
