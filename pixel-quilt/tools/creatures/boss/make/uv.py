# 조각들을 한 장(2048)에 폄 → atlas.npz : 면 모서리마다 uv, 텍셀마다 조각·꼬리표·자리
import bpy, numpy as np, pickle, cv2
N=2048; S=pickle.load(open('pieces.pkl','rb')); P=S['P']; H=pickle.load(open('head.pkl','rb')); O=np.load('base.npz'); N0=S['N0']
unit=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-12)
def mesh(v,f): me=bpy.data.meshes.new('m'); me.from_pydata(np.asarray(v).tolist(),[],[list(map(int,q)) for q in f]); me.update(); o=bpy.data.objects.new('m',me); bpy.context.scene.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active=o; o.select_set(True); return o
def unwrap(v,f,grp,method):
    """grp 가 다른 면 사이를 잘라서 폄. 반환 모서리마다 uv 목록"""
    o=mesh(v,f); me=o.data; me.uv_layers.new(name='UVMap'); E={}
    for i,p in enumerate(me.polygons):
        for k in p.edge_keys: E.setdefault(k,[]).append(i)
    for e in me.edges:
        q=E[tuple(sorted(e.vertices))]; e.use_seam=len(q)<2 or len({grp[i] for i in q})>1
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); 
    if method=='smart': bpy.ops.uv.smart_project(angle_limit=np.radians(70),island_margin=.006,area_weight=0.,correct_aspect=True,scale_to_bounds=False)
    else: bpy.ops.uv.unwrap(method=method,margin=.004)
    bpy.ops.object.mode_set(mode='OBJECT'); u=np.zeros(len(me.loops)*2,np.float32); me.uv_layers[0].data.foreach_get('uv',u); u=u.reshape(-1,2).astype(float); out=[]; k=0
    for q in f: out.append(u[k:k+len(q)]); k+=len(q)
    bpy.data.objects.remove(o); return out
X2=lambda a,b:a[...,0]*b[...,1]-a[...,1]*b[...,0]
def areas(v,f,u):
    a=b=0
    for q,w in zip(f,u):
        p=v[q]
        for i in range(1,len(q)-1): a+=np.linalg.norm(np.cross(p[i]-p[0],p[i+1]-p[0]))/2; b+=X2(w[i]-w[0],w[i+1]-w[0])/2
    return a,b
def place(v,f,u,idx,box,ppu=None,up=None):
    """idx 면들의 조각을 바로 세워 네모 box(픽셀 x0,y0,x1,y1) 안에"""
    a,b=areas(v,[f[i] for i in idx],[u[i] for i in idx]); s=np.sqrt(a/abs(b)); fl=np.array([1,1.]) if b>0 else np.array([-1,1.]); q=np.vstack([u[i] for i in idx])*fl*s; p=np.vstack([v[f[i]] for i in idx]); c=q.mean(0); q=q-c
    if up is not None: h=p@np.array(up,float); g=np.linalg.lstsq(np.c_[q,np.ones(len(q))],h,rcond=None)[0][:2]; an=np.arctan2(g[0],g[1]); R=np.array([[np.cos(an),-np.sin(an)],[np.sin(an),np.cos(an)]]); q=q@R.T
    lo,hi=q.min(0),q.max(0); x0,y0,x1,y1=box; k=min((x1-x0)/(hi-lo)[0],(y1-y0)/(hi-lo)[1]); k=min(k,ppu) if ppu else k; o=np.array([(x0+x1)/2,(y0+y1)/2]); m=(lo+hi)/2; j=0; print('  조각',len(idx),'면, 1칸에',round(k),'픽셀, 크기',((hi-lo)*k).round().tolist())
    for i in idx: n=len(f[i]); r=(q[j:j+n]-m)*k; u[i]=np.c_[o[0]+r[:,0],o[1]-r[:,1]]; j+=n      # 픽셀 좌표(y 아래로)
UV={}
bpy.ops.wm.read_factory_settings(use_empty=True)
# 머리
v,f,col=P['head']; v0=np.vstack([H['V'],v[N0:]]); 
fc=np.array([v0[q].mean(0) for q in f]); fn=np.array([unit(np.cross(v0[q][2]-v0[q][0],v0[q][3%len(q)]-v0[q][1])) for q in f]); g=np.where(np.array([c=='mouth' for c in col]),2,np.where((fn[:,1]<-.12)|np.isin(col,['earlip','earin','lidline','socket','lip']),0,1))
# 앞뒤 경계를 매끈하게: 이웃 면 다수결
nb={}; 
for i,q in enumerate(f):
    for a in range(len(q)): nb.setdefault(tuple(sorted((q[a],q[(a+1)%len(q)]))),[]).append(i)
adj=[[] for _ in f]; [(adj[a].append(b),adj[b].append(a)) for l in nb.values() if len(l)==2 for a,b in [l]]
sp=np.isin(col,['earlip','earin','lidline','socket','lip','mouth'])
for _ in range(12):
    h=g.copy()
    for i in range(len(f)):
        if sp[i] or g[i]==2: continue
        r=[g[j] for j in adj[i] if g[j]<2]; 
        if len(r)>=3 and sum(r) in (0,len(r)): h[i]=r[0]
        elif len(r)==4 and r.count(1-g[i])>=3: h[i]=1-g[i]
    g=h
u=unwrap(v,f,g,'MINIMUM_STRETCH'); [print('덩어리',k,(g==k).sum()) for k in range(3)]
place(v,f,u,np.nonzero(g==0)[0],(8,8,1340,1040),up=(0,0,1)); place(v,f,u,np.nonzero(g==1)[0],(1350,400,2040,1040),up=(0,0,1))
dep=lambda p:np.clip((p[:,1]-v[[i for i,c in enumerate(col) if c=='mouth' for i in f[i]]][:,1].min())/.11,0,1)
for i in np.nonzero(g==2)[0]: d=dep(v[f[i]]); u[i]=np.c_[np.full(len(d),1360.),30+d*100]
UV['head']=u
# 눈알(두 눈이 같은 그림), 눈꺼풀, 코, 색 견본
for sd in 'RL':
    v,f,_=P['eye'+sd]; s=1 if sd=='R' else -1; C=np.array([.0856*s,-.1254,.955]); q=(v-C)*[s,1,1]; ia=unit(q[0]); e1=unit(np.cross([0,0,1.],ia)); e1=e1 if e1[0]>0 else -e1; e2=np.cross(ia,e1); e2=e2 if e2[2]>0 else -e2; an=np.arccos(np.clip(q@ia/.14,-1,1)); d=np.stack([q@e1,q@e2],1); d=d/np.maximum(np.linalg.norm(d,axis=1),1e-9)[:,None]; w=np.c_[1520+d[:,0]*an*520,1380-d[:,1]*an*520]; UV['eye'+sd]=[w[x] for x in f]
    for k in ('up','dn'): v,f,_=P[f'lid_{k}{sd}']; m=25; i=np.arange(len(v)); w=np.c_[1360+(i%m)/(m-1)*300,150+(i//m)/9*110]; UV[f'lid_{k}{sd}']=[w[x] for x in f]
v,f,_=P['nose']; w=np.c_[1860+v[:,0]*3600,180-(v[:,2]-.941)*3600]; UV['nose']=[w[x] for x in f]
SW=dict(white=(1390,30),glint=(1420,30),tongue=(1450,30))
for k in ('tuftR','tuftL','fangR','fangL','glintR','glintL','tongue'): v,f,c=P[k]; UV[k]=[np.tile(np.array(SW[c[0]],float),(len(x),1)) for x in f]
# 몸
_b=np.load('body.npz'); bv,bf=_b['T'],_b['F'].tolist(); P['body']=(_b['A'],bf,['body']*len(bf)); u=unwrap(_b['A'],bf,np.zeros(len(bf),int),'smart'); a,b=areas(_b['A'],bf,u); q=np.vstack(u); lo,hi=q.min(0),q.max(0); k=min(2032/(hi-lo)[0],990/(hi-lo)[1]); print('몸: 1칸에',round(k*np.sqrt(abs(b)/a)),'픽셀',((hi-lo)*k).round()); UV['body']=[np.c_[8+(w[:,0]-lo[0])*k,1050+(hi[1]-w[:,1])*k] for w in u]
# 텍셀
PID=list(P); TAG=sorted({c for p in P.values() for c in p[2]}); pos=np.zeros((N,N,3),np.float32); pid=np.full((N,N),-1,np.int16); tag=np.full((N,N),-1,np.int16); q3=np.zeros((N,N,3),np.float32)
for k,nm in enumerate(PID):
    v,f,c=P[nm]; vv=v0 if nm=='head' else bv if nm=='body' else v
    for x,w,t in zip(f,UV[nm],c):
        for i in range(1,len(x)-1):
            j=[0,i,i+1]; a=w[j]-.5; D=X2(a[1]-a[0],a[2]-a[0]); 
            if abs(D)<1e-6: 
                X=int(round(a[0,0])); Y=int(round(a[0,1])); pos[Y-6:Y+7,X-6:X+7]=vv[x[0]]; pid[Y-6:Y+7,X-6:X+7]=k; tag[Y-6:Y+7,X-6:X+7]=TAG.index(t); continue
            x0,y0=np.maximum(np.floor(a.min(0)-1).astype(int),0); x1,y1=np.minimum(np.ceil(a.max(0)+1).astype(int),N-1); X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); p=np.stack([X,Y],-1)-a[0]; w1=X2(p,a[2]-a[0])/D; w2=X2(a[1]-a[0],p)/D; w0=1-w1-w2; m=np.minimum(np.minimum(w0,w1),w2)>-.03; B=np.stack([w0,w1,w2],-1)[m]; pos[Y[m],X[m]]=B@vv[[x[z] for z in j]]; q3[Y[m],X[m]]=B@(bv if nm=='body' else v)[[x[z] for z in j]]; pid[Y[m],X[m]]=k; tag[Y[m],X[m]]=TAG.index(t)
pickle.dump(dict(UV=UV,PID=PID,TAG=TAG),open('uv.pkl','wb')); np.savez('texel.npz',pos=pos,q3=q3,pid=pid,tag=tag); print('채운 비율 %.2f'%(pid>=0).mean())
c=np.random.default_rng(1).integers(80,240,(len(PID)+1,3)).astype(np.uint8); im=np.where((pid>=0)[...,None],c[pid],40).astype(np.uint8)
for nm in PID:
    for w in UV[nm]: cv2.polylines(im,[np.round(w*8).astype(int)],True,(20,20,20),1,cv2.LINE_AA,3)
cv2.imwrite('uv.png',cv2.resize(im,(1400,1400),interpolation=cv2.INTER_AREA))
