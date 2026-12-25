# 면 도구: 겉면에 붙이기, 고르게 펴기, 선으로 그려 보기
from sdf import *
def edges(P): return np.array(sorted({(min(p[i],p[(i+1)%len(p)]),max(p[i],p[(i+1)%len(p)])) for p in P for i in range(len(p))}))
def relax(F,v,P,n=10,k=.5,W=None,fix0=None):
    E=edges(P); deg=np.maximum(np.bincount(E.ravel(),minlength=len(v)),1)[:,None]; W=np.ones(len(v)) if W is None else W; W=W[:,None]
    for _ in range(n):
        a=np.zeros_like(v); np.add.at(a,E[:,0],v[E[:,1]]); np.add.at(a,E[:,1],v[E[:,0]]); d=a/deg-v; nr=normal(F,v); d-=nr*(d*nr).sum(1)[:,None]; j=W[:,0]>0; v=v.copy(); v[j]=stick(F,(v+d*k*W)[j],2)
        if fix0 is not None: v[fix0,0]=0
    return v
def orient(F,v,P):
    c=np.array([v[p].mean(0) for p in P]); nr=normal(F,c); out=[]
    for p,m in zip(P,nr): q=v[p]-v[p].mean(0); out.append(p if np.cross(q,np.roll(q,-1,0)).sum(0)@m>0 else p[::-1])
    return out
def wire(v,P,cams,out,F=FUR,mark=None,occl=True):
    """cams = [(보기, 폭, 높이, 배율(1칸=점), 원점 자리)]"""
    I=[]
    E=edges(P); nr=normal(F,v)
    for view,w,h,s,org in cams:
        r,u,d=cam(view); o,i=render(view,w,h,1/s,org); im=pic(o*.5+.5,i); c=r*((w/2-org[0])/s)+u*((org[1]-h/2)/s); eye=c-d/CAM[view][1]; rel=v-eye; k=(1/CAM[view][1])/(rel@d); X=np.stack([(rel@r)*k*s+w/2,h/2-(rel@u)*k*s],-1)
        m=(v[E[:,0]]+v[E[:,1]])/2+(nr[E[:,0]]+nr[E[:,1]])*.03; dd=eye-m; dd/=np.linalg.norm(dd,axis=1,keepdims=True); vis=np.ones(len(E),bool)
        if occl:
            t=np.full(len(m),.05); 
            for _ in range(60): sdf=F(m+dd*t[:,None]); vis&=sdf>.004; t+=np.maximum(sdf,.02)
        for (a,b),q in zip(E,vis):
            if q: cv2.line(im,tuple(int(x*8) for x in X[a]),tuple(int(x*8) for x in X[b]),(150,70,20),1,cv2.LINE_AA,3)
        if mark is not None:
            for c,ids in mark: [cv2.circle(im,tuple(int(x) for x in X[j]),3,c,-1,cv2.LINE_AA) for j in ids]
        I.append(im)
    H=max(i.shape[0] for i in I); cv2.imwrite(out,np.hstack([cv2.copyMakeBorder(i,0,H-i.shape[0],0,0,cv2.BORDER_CONSTANT,value=(255,)*3) for i in I]))
