from view import *
def ev(fn,p,*a):
    q=np.ascontiguousarray(np.asarray(p,'f4').reshape(-1,3)); o=np.empty(len(q),'f4'); fn(len(q),fp(q),fp(o),*a); return o.astype(float).reshape(np.asarray(p).shape[:-1])
FUR=lambda p:ev(L.evalpart,p,0)
L.tilt.argtypes=[ctypes.c_float]
def grad(F,v,e=.02): g=np.stack([F(v+d)-F(v-d) for d in np.eye(3)*e],-1)/(2*e); return g,np.maximum(np.linalg.norm(g,axis=-1),.2)
def stick(F,v,n=4,lim=.12):
    for _ in range(n): g,l=grad(F,v); v=v-g/l[...,None]*np.clip(F(v)/l,-lim,lim)[...,None]
    return v
def normal(F,v,e=.03): g,l=grad(F,v,e); return g/np.maximum(np.linalg.norm(g,axis=-1,keepdims=True),1e-6)
def cast(F,o,d,t1=40.):      # o 에서 d 쪽으로 처음 닿는 곳
    o=np.asarray(o,float); d=np.broadcast_to(np.asarray(d,float),o.shape); t=np.zeros(o.shape[:-1])
    for _ in range(200): s=F(o+d*t[...,None]); t=t+np.maximum(s,0)*.8
    p=o+d*t[...,None]; return p,np.abs(F(p))<.03
PIC=dict(front=(1440,1280),side=(2120,1280),back=(1440,1280))
def eyepos(view):
    r,u,d=cam(view); ox,oy,S=ORG[view]; w,h=PIC[view]; c=r*((w/2-ox)/(100*S))+u*((oy-h/2)/(100*S)); return c,c-d/CAM[view][1]
def unproj(view,xy,F=FUR):     # 그림(4배) 점 → 모델 겉면
    xy=np.asarray(xy,float); r,u,d=cam(view); ox,oy,S=ORG[view]; c,eye=eyepos(view); q=r*((xy[...,0:1]-ox)/(100*S))+u*((oy-xy[...,1:2])/(100*S)); e=q-eye; e/=np.linalg.norm(e,axis=-1,keepdims=True); return cast(F,q-e*16,e)
def proj(view,p):     # 모델 → 그림(4배) 점
    r,u,d=cam(view); ox,oy,S=ORG[view]; w,h=PIC[view]; c,eye=eyepos(view); D=1/CAM[view][1]; q=p-eye; k=D/(q@d); return np.stack([(q@r)*k*100*S+w/2,h/2-(q@u)*k*100*S],-1)
