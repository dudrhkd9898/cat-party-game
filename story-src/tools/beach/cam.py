# 해변 그림(a_beach.png, 1344x756)을 찍은 카메라: 놀이 자리(PLACE)와 그림 속 자리를 맞춰 구함. 자리는 (x 오른쪽, y 뒤, z 위)
import numpy as np
from scipy.optimize import least_squares
W,H=1344,756
C=[((2.1,.1,.085),(841,449),2),((-3.35,-2.98,.06),(400,632),1),((4.35,-1.92,.125),(988,546),1.5),((6.5,-3.86,.125),(1194,648),1.5),((-3.3,2.35,0),(420,345),1),((.95,2.85,-.07),(748,318),.6),((-5.55,-1.25,0),(240,538),1.5),((5.35,.28,0),(1102,457),1.5),((-1.25,3.42,0),(583,311),.7),((1.34,.1,.085),(784,447),2),((2.86,.1,.085),(898,447),2)]
def proj(p,q):      # p=(x0,y0,z0,pit,f,yaw)
    x0,y0,z0,pit,f,yaw=p; q=np.atleast_2d(np.asarray(q,float)); d=q-np.array([x0,y0,z0]); cy,sy=np.cos(yaw),np.sin(yaw); X=d[:,0]*cy-d[:,1]*sy; Y=d[:,0]*sy+d[:,1]*cy; Z=d[:,2]; c,s=np.cos(pit),np.sin(pit); dep=Y*c-Z*s; up=Y*s+Z*c; return np.stack([W/2+f*X/dep,H/2-f*up/dep],-1),dep
def res(p): a=np.array([c[0] for c in C]); b=np.array([c[1] for c in C]); w=np.array([c[2] for c in C]); u,_=proj(p,a); return ((u-b)*w[:,None]).ravel()
def fit(yaw=False):
    best=None
    for f in (900,1400,2000,3000):
        p0=[.3,-f/80*np.cos(.65),f/80*np.sin(.65),.65,f,0.]
        r=least_squares((lambda q:res(np.r_[q,0.])) if not yaw else res,p0[:5] if not yaw else p0,loss='soft_l1',f_scale=6,x_scale=[1,5,5,.1,500]+([.05] if yaw else [])); 
        if best is None or r.cost<best.cost: best=r
    return np.r_[best.x,0.] if not yaw else best.x
def unproj(p,uv,z=0.):      # 그림의 점 → 높이 z 인 자리
    x0,y0,z0,pit,f,yaw=p; uv=np.atleast_2d(np.asarray(uv,float)); a=(uv[:,0]-W/2)/f; b=(H/2-uv[:,1])/f; c,s=np.cos(pit),np.sin(pit); X=a; Y=c+b*s; Z=-s+b*c; cy,sy=np.cos(yaw),np.sin(yaw); dx=X*cy+Y*sy; dy=-X*sy+Y*cy; t=(np.asarray(z,float)-z0)/Z; return np.stack([x0+dx*t,y0+dy*t],-1)
if __name__=='__main__':
    for y in (False,True):
        p=fit(y); print('yaw' if y else '곧게',np.round(p,3),'pit',round(np.degrees(p[3]),1),'fov',round(2*np.degrees(np.arctan(H/2/p[4])),1)); u,_=proj(p,[c[0] for c in C])
        for c,v in zip(C,u): print('  ',c[0],c[1],np.round(v-np.array(c[1]),1))
