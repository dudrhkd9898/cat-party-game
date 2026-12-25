def ear_surface(nu=90,nv=140):
    # 줄 = 뿌리 → 접히는 등 → 늘어진 끝, 칸 = 앞쪽 가장자리 → 뒤쪽 가장자리
    G=np.array([[(2.2,-3.7,9.3),(3.0,-2.7,9.0),(3.5,-1.6,7.9)],
                [(2.75,-3.9,10.2),(3.6,-2.7,10.05),(4.2,-1.5,8.75)],
                [(3.3,-4.05,10.4),(4.45,-2.6,9.65),(4.95,-1.4,8.75)],
                [(4.0,-4.15,9.4),(5.15,-2.9,8.9),(5.35,-1.75,8.4)],
                [(4.75,-3.95,8.15),(5.2,-3.45,7.6),(5.35,-2.75,7.85)]],float)
    from scipy.interpolate import CubicSpline as CS
    v=np.linspace(0,1,nv); A=CS(np.linspace(0,1,5),G,axis=0)(v); u=np.linspace(0,1,nu); B=CS(np.linspace(0,1,3),A,axis=1)(u); r=.17+.07*(1-v[:,None])*np.ones(nu); return B.reshape(-1,3),r.reshape(-1)
def ear_grid(h=.07):
    import hashlib; from scipy.spatial import cKDTree; from scipy.ndimage import gaussian_filter
    k=hashlib.md5(open('ear.py').read().encode()).hexdigest()[:10]; fn=f'/tmp/ear_{k}.npz'
    if os.path.exists(fn): z=np.load(fn); return z['g'],z['o'],h
    P,r=ear_surface(); o=P.min(0)-.6; n=np.ceil((P.max(0)+.6-o)/h).astype(int)+1; q=np.stack(np.meshgrid(*[o[i]+np.arange(n[i])*h for i in range(3)],indexing='ij'),-1); d,i=cKDTree(P).query(q.reshape(-1,3),workers=2); g=(d-r[i]).reshape(n).astype('f4'); g=gaussian_filter(g,1.0); np.savez(fn,g=g,o=o); return g,o,h
