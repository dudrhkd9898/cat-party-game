# 거리 식 → 겉면(부위마다) → npz
from view import *
from skimage.measure import marching_cubes
def grid(part,lo,hi,h):
    lo=np.array(lo,float); n=np.ceil((np.array(hi)-lo)/h).astype(int)+1; G=np.empty(tuple(n),'f4'); Y,Z=np.meshgrid(lo[1]+np.arange(n[1])*h,lo[2]+np.arange(n[2])*h,indexing='ij')
    for i in range(n[0]): q=np.stack([np.full_like(Y,lo[0]+i*h),Y,Z],-1).astype('f4').reshape(-1,3); o=np.empty(len(q),'f4'); L.evalpart(len(q),fp(q),fp(o),part); G[i]=o.reshape(Y.shape)
    v,f,_,_=marching_cubes(G,0,spacing=(h,)*3); v=v+lo; f=f[:,::-1]; e=.02; n_=np.empty_like(v)
    for k in range(3):
        d=np.zeros(3); d[k]=e; a=(v+d).astype('f4'); b=(v-d).astype('f4'); A=np.empty(len(v),'f4'); B=A.copy(); L.evalpart(len(v),fp(np.ascontiguousarray(a)),fp(A),part); L.evalpart(len(v),fp(np.ascontiguousarray(b)),fp(B),part); n_[:,k]=A-B
    n_/=np.linalg.norm(n_,axis=1,keepdims=True)+1e-9; c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); 
    if (c*n_[f[:,0]]).sum()<0: f=f[:,::-1]
    print(part,len(v),len(f)); return v,f,n_
B=dict(fur=(0,(-6.6,-9.6,-.4),(6.6,11,11.4),.065),nose=(1,(-1.3,-9.6,6),(1.3,-7.5,8),.025),lash=(2,(-3.6,-8.4,6.8),(3.6,-5,8),.018),collar=(3,(-5.2,-7.4,.8),(5.2,1.4,9),.045),tag=(4,(-1.1,-6.3,-.1),(1.1,-4.9,2.6),.022),pad=(5,(-6,-7.4,-.4),(6,11,2.3),.03))
if __name__=='__main__': np.savez('mesh.npz',**{f'{k}_{x}':a for k,(p,lo,hi,h) in B.items() for x,a in zip('vfn',grid(p,lo,hi,h))})
