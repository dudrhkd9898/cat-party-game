# 사용자가 다듬은 마눌고양이(A자 자세)와 그림의 윤곽을 겹쳐 봄
import os, bpy, numpy as np, cv2
from scipy.optimize import minimize
bpy.ops.wm.open_mainfile(filepath=os.environ['MANUL_SCULPT'])
V=[];F=[];n=0
for nm in ('Manul_Body','Manul_Head'):
    o=bpy.data.objects[nm]; v=np.array([o.matrix_world@q.co for q in o.data.vertices]); f=[list(p.vertices) for p in o.data.polygons]; V.append(v); F+= [[i+n for i in p] for p in f]; n+=len(v); print(nm,v.min(0).round(3),v.max(0).round(3))
v=np.concatenate(V); F=np.array(F); np.savez('manul_apose.npz',v=v,f=F,nb=len(V[0])); T=np.concatenate([F[:,:3],F[:,[0,2,3]]])
M=np.load('masks.npz')
def orient(k):
    x,y,z=v.T
    return {'back':np.stack([-x,-z],1),'side':np.stack([y,-z],1),'top':np.stack([x,-y],1),'front':np.stack([x,-z],1)}[k]
def ras(p,shape,s=4):
    im=np.zeros((shape[0]*s,shape[1]*s),np.uint8); q=np.round((p*s)*16).astype(np.int32)
    for t in T[::1]: cv2.fillConvexPoly(im,q[t],255,cv2.LINE_8,4)
    return cv2.resize(im,(shape[1],shape[0]),interpolation=cv2.INTER_AREA)>127
A=cv2.imread('ref_bare.png'); vis=[]
for k in ('back','side','top','front'):
    m=M[k]; bx=M[k+'_box']; P=orient(k); 
    # 옆모습은 얼굴이 왼쪽: 모델 앞은 -y → y 가 커지면 오른쪽
    ys,xs=np.where(m); lo,hi=P.min(0),P.max(0); s0=(ys.max()-ys.min()+1)/(hi[1]-lo[1]); c=np.array([(xs.min()+xs.max()+1)/2,(ys.min()+ys.max()+1)/2]); pc=(lo+hi)/2
    def f(q,ret=False):
        r=ras((P-pc)*q[0]+c+q[1:],m.shape,2); i=(r&m).sum()/(r|m).sum(); return r if ret else -i
    b=minimize(f,[s0,0,0],method='Nelder-Mead',options=dict(initial_simplex=[[s0,0,0],[s0*1.05,0,0],[s0,3,0],[s0,0,3]],maxiter=60,xatol=.05,fatol=1e-4)); r=f(b.x,True); print(k,'겹침',round(-b.fun,4),'배율',b.x[0].round(1),b.x[1:].round(1))
    im=cv2.resize(A[bx[1]:bx[3],bx[0]:bx[2]],None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC)
    for q,col in ((m,(0,255,0)),(r,(255,80,255))):
        cs,_=cv2.findContours(cv2.resize(q.astype(np.uint8)*255,None,fx=4,fy=4,interpolation=cv2.INTER_LINEAR)//128,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); cv2.drawContours(im,cs,-1,col,1,cv2.LINE_AA)
    vis.append(cv2.resize(im,None,fx=640/im.shape[0],fy=640/im.shape[0],interpolation=cv2.INTER_AREA))
cv2.imwrite('ovl.png',np.hstack(vis))
