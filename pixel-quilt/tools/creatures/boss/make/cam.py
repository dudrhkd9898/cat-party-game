# 정면 그림의 카메라(원근)를 사용자 모델의 윤곽에 맞춤 → cam.npz ; 앞치마 그림 얼굴을 맨몸 그림에 겹치는 변환 → 같이 저장
import numpy as np, cv2
from scipy.optimize import minimize
d=np.load('manul_apose.npz'); v,F=d['v'],d['f']; T=np.concatenate([F[:,:3],F[:,[0,2,3]]]); M=np.load('masks.npz'); m=M['front']; bx=M['front_box']
def proj(q,p):
    """q = 거리, 초점(px), 기울기, 높이, 가운데 x, y"""
    D,f,th,h,cx,cy=q; x,y,z=p[:,0],p[:,1],p[:,2]-h; c,s=np.cos(th),np.sin(th)
    yy=y*c+z*s; zz=-y*s+z*c     # 카메라가 위로 th 만큼 올라가 내려다봄
    dep=D+yy; return np.stack([f*x/dep+cx, -f*zz/dep+cy],1),dep
def ras(P,s=2):
    im=np.zeros((m.shape[0]*s,m.shape[1]*s),np.uint8); q=np.round(((P-bx[:2])*s)*16).astype(np.int32)
    for t in T: cv2.fillConvexPoly(im,q[t],255,cv2.LINE_8,4)
    return cv2.resize(im,(m.shape[1],m.shape[0]),interpolation=cv2.INTER_AREA)>127
def cost(u): q=u*S; r=ras(proj(q,v)[0]); return -(r&m).sum()/(r|m).sum()
S=np.array([1.,100,.1,.1,100,100]); best=None
for D in (2.0,3.2):
    for th in (0.,.12):
        x0=np.array([D,335*D,th,.51,286,256])/S; b=minimize(cost,x0,method='Nelder-Mead',options=dict(maxiter=260,xatol=1e-3,fatol=1e-5,initial_simplex=np.vstack([x0]+[x0+np.eye(6)[i]*[.3,.6,.6,.3,.03,.03][i] for i in range(6)]))); print(D,th,round(-b.fun,4),(b.x*S).round(3),flush=True)
        if best is None or b.fun<best.fun: best=b
b=minimize(cost,best.x,method='Nelder-Mead',options=dict(maxiter=300,xatol=1e-4,fatol=1e-6)); q=b.x*S; print('맞춤',round(-b.fun,4),q.round(4)); np.savez('cam.npz',q=q)
r=ras(proj(q,v)[0]); A=cv2.imread('ref_bare.png')[bx[1]:bx[3],bx[0]:bx[2]]; im=cv2.resize(A,None,fx=2.4,fy=2.4,interpolation=cv2.INTER_CUBIC)
for k,col in ((m,(0,255,0)),(r,(255,80,255))): cs,_=cv2.findContours((cv2.resize(k.astype(np.uint8)*255,(im.shape[1],im.shape[0]))>127).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); cv2.drawContours(im,cs,-1,col,1,cv2.LINE_AA)
cv2.imwrite('camfit.png',im)
