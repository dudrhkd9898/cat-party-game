import sys; from cape import *
from mathutils.bvhtree import BVHTree
def body(skip_head=False):   # skip_head: 머리에 붙은 겉면은 뺌
    D=json.load(open('/home/claude/ch1/ref2/cat_dump.json')); o=[o for o in D['out'] if o['sk']][0]; P=np.array(o['p']).reshape(-1,3); I=np.array(o['i']).reshape(-1,3) if o['i'] else np.arange(len(P)).reshape(-1,3); 
    if skip_head: hd=np.array([b in('Head','jaw') or b.startswith(('ear','Ear','eye','brow','cheek','lip')) for b in o['bn']]); hd|=(P[:,1]>.80); I=I[~hd[I].any(1)]
    return P,I
def signed(P,skip_head=False):
    V,I=body(skip_head); T_=BVHTree.FromPolygons(V.tolist(),I.tolist()); out=[]
    for p in P:
        q,n,i,d=T_.find_nearest(p.tolist()); out.append(((np.array(p)-np.array(q))@np.array(n)>0)*2*d-d if d is not None else 9)
    return np.array(out)
if __name__=='__main__':
    U=np.linspace(-1,1,81); W=np.array([0,.15,.3,.45,.6,.75,.9,1,1.25,1.5,1.7,1.9]); P=grid(shell,U,W); s=signed(P.reshape(-1,3)).reshape(P.shape[:2])
    print('안쪽 면(w 1.5~1.9) 몸과의 거리, 음수 = 몸 속'); 
    for j in (0,3,5,7,9,10,11): print('w%.2f'%W[j],' '.join('%4d'%round(x*1000) for x in s[::5,j]))
def push():      # 몸이 뚫고 나오는 곳만 바깥으로 부드럽게 밀어냄
    import cape; from scipy.interpolate import RectBivariateSpline
    U=np.linspace(-1,1,101); V_=np.linspace(0,1,17); p0=cape.cloth(U[:,None]*np.ones(17),np.ones(101)[:,None]*V_); n=normals(p0); n=n*np.sign((n*out_(p0)).sum(-1,keepdims=True)); n=nrm(n+out_(p0)*.6); D=np.zeros(p0.shape[:2]); clr=.0165
    for k in range(14):
        s=signed((p0+n*D[...,None]).reshape(-1,3)).reshape(D.shape); need=np.clip(clr-s,0,.03)*sm(.04,.22,V_)[None]; D=np.maximum(D+need*.8,0); D=np.maximum(gaussian_filter(D,(2.2,1.3),mode='nearest'),D*.72) if k<12 else gaussian_filter(D,(1.3,.8),mode='nearest')
    s=signed((p0+n*D[...,None]).reshape(-1,3)).reshape(D.shape); print('밀어낸 가장 큰 거리',D.max().round(3),'남은 뚫림(v>.4)',(s[:,8:]).min().round(4)); np.save('/home/claude/ch1/tools/fine/push.npy',np.concatenate([n*D[...,None]],-1)); return D
if __name__=='__main__' and 'push' in sys.argv: D=push(); [print('u%+.2f'%U_,' '.join('%3d'%round(x*1000) for x in D[i,::2])) for i,U_ in enumerate(np.linspace(-1,1,101)) if i%5==0]

def push_hood():     # 두건은 몸과 어깨 천의 바깥에
    import cape; from scipy.ndimage import spline_filter; cape.HP=None; cape.PUSH=np.stack([spline_filter(np.load(cape.PF)[...,k],order=3,mode='nearest') for k in range(3)]); U=np.linspace(-1,1,121); q=np.linspace(.10,.665,20); need=np.zeros(121)
    us=np.linspace(-1,1,161); ws=np.linspace(0,1.0,40); S=grid(shell,us,ws); n=normals(S); fl=(n*out_(S)).sum()<0; Fs=faces(161,40,fl); T_=BVHTree.FromPolygons(S.reshape(-1,3).tolist(),Fs.tolist())
    for it in range(4):
        cape.HP=np.interp(np.linspace(-1,1,101),U,need); H=grid(cape.hood,U,q); s=signed(H.reshape(-1,3),True).reshape(H.shape[:2]); t=np.zeros(s.shape)
        for i in range(len(U)):
            for j in range(len(q)):
                p=H[i,j]; c,m,_,d=T_.find_nearest(p.tolist()); t[i,j]=(p-np.array(c))@np.array(m) if d<.10 else 9
        t[:,q>.62]+=.012; a=np.clip(np.maximum(.012-s,.006-t),0,.06).max(1); need=need+a*.9; need=np.maximum(gaussian_filter(need,3.0,mode='nearest'),need*.8); need=gaussian_filter(need,2.4,mode='nearest')
    np.save('/home/claude/ch1/tools/fine/hood.npy',np.interp(np.linspace(-1,1,101),U,need)); print('두건을 민 거리(1/1000)',' '.join('%d'%round(x*1000) for x in need[::6]))
if __name__=='__main__' and 'push' in sys.argv: push_hood()
