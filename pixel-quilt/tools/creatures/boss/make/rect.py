# 정면 그림의 얼굴을 모델 좌표(x, z)로 편 그림 → rect0·1.png
import numpy as np, cv2
from scipy.interpolate import LinearNDInterpolator
O=np.load('base.npz'); q=np.load('cam.npz')['q']; s,off=float(O['s']),O['off']
def proj(p): # 리깅 좌표 → 그림 px
    p=(p-off)/s; D,f,th,h,cx,cy=q; x,y,z=p[...,0],p[...,1],p[...,2]-h; c,si=np.cos(th),np.sin(th); yy=y*c+z*si; zz=-y*si+z*c; dep=D+yy; return np.stack([f*x/dep+cx,-f*zz/dep+cy],-1)
A=cv2.imread('ref_bare.png'); B=cv2.imread('ref_apron.png')
# 앞치마 그림 얼굴 → 맨몸 그림 얼굴(ECC)
def gray(im): return cv2.GaussianBlur(cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32),(0,0),1.2)
W=np.array([[1.47,0,240-1.47*158],[0,1.47,110-1.47*82]],np.float32); H=np.vstack([W,[0,0,1]]).astype(np.float32)
a0,b0,a1,b1=160,92,412,235; A0=gray(A)[b0:b1,a0:a1]; H=H@np.array([[1,0,a0],[0,1,b0],[0,0,1]],np.float32)
cc,H=cv2.findTransformECC(A0,gray(B),H,cv2.MOTION_HOMOGRAPHY,(cv2.TERM_CRITERIA_EPS|cv2.TERM_CRITERIA_COUNT,400,1e-7),None,5); H=H@np.linalg.inv(np.array([[1,0,a0],[0,1,b0],[0,0,1]],float)); print('겹침 상관',round(cc,4)); np.savez('reg.npz',H=H)
a2b=lambda p:(lambda r:r[...,:2]/r[...,2:])(np.concatenate([p,np.ones(p.shape[:-1]+(1,))],-1)@H.T)
# 머리 앞면 높이 y(x,z)
v=O['rhv']; f=v[:,1]<.12; from scipy.spatial import cKDTree
import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
T=BVHTree.FromPolygons(v.tolist(),[p[:4].tolist() for p in O['rhf']])
def front(X,Z):
    Y=np.full(X.shape,np.nan)
    for i in np.ndindex(X.shape):
        r=T.ray_cast(Vector((X[i],-1,Z[i])),Vector((0,1,0)))
        if r[0] is not None: Y[i]=r[0].y
    return Y
if __name__=='__main__':
    x=np.linspace(-.42,.42,211); z=np.linspace(1.26,.63,159); X,Z=np.meshgrid(x,z); Y=front(X,Z); np.savez('front_y.npz',x=x,z=z,Y=Y); ok=~np.isnan(Y); k=8; Yf=np.where(ok,Y,0); w=ok.astype(np.float32)
    for _ in range(40): b=cv2.blur((Yf*w).astype(np.float32),(3,3)); c=cv2.blur(w,(3,3)); Yf=np.where(w>0,Yf,np.where(c>0,b/np.maximum(c,1e-6),0)); w=np.maximum(w,(c>0)*1.)
    size=((len(x)-1)*k+1,(len(z)-1)*k+1); up=lambda a:cv2.resize(a.astype(np.float32),size,interpolation=cv2.INTER_CUBIC); xx=np.linspace(-.42,.42,size[0]); zz=np.linspace(1.26,.63,size[1]); XX,ZZ=np.meshgrid(xx,zz); P=np.stack([XX,up(Yf),ZZ],-1); ia=proj(P); ib=a2b(ia); 
    R=[cv2.remap(im,u[...,0].astype(np.float32),u[...,1].astype(np.float32),cv2.INTER_CUBIC) for im,u in ((A,ia),(B,ib))]; msk=up(ok*1.)<.5
    for i,r in enumerate(R):
        r[msk]=(60,60,60); cv2.imwrite(f'rect{i}.png',r); g=r.copy()
        for t in np.arange(-.4,.41,.05): u=int((t+.42)/.84*(size[0]-1)); cv2.line(g,(u,0),(u,size[1]),(0,160,0) if abs(t)>1e-6 else (0,0,255),1); cv2.putText(g,f'{t:.2f}',(u+2,12),0,.42,(0,255,255),1)
        for t in np.arange(.65,1.26,.05): u=int((1.26-t)/.63*(size[1]-1)); cv2.line(g,(0,u),(size[0],u),(0,160,0),1); cv2.putText(g,f'{t:.2f}',(2,u-3),0,.42,(0,255,255),1)
        cv2.imwrite(f'rect{i}.png',g)
    print(size)
