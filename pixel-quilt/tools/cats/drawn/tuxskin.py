# 턱시도의 털 그림을 다른 고양이와 같은 펼친 자리(uv_basic)로 옮김 → skins/skin_tux.png, 얼굴 조각을 뺀 cat_tux_rig.blend, 수염 → tux_whisk.npz
import bpy, numpy as np, cv2, os
S='/home/claude/work/skins/'; g=np.load(S+'geo_basic.npz'); UV=np.load(S+'uv_basic.npz',allow_pickle=True)['uv']; bpy.ops.wm.open_mainfile(filepath='/mnt/user-data/outputs/tuxedo_cat_rig.blend')
o=bpy.data.objects['animals_cat']; me=o.data; F=[list(p.vertices) for p in me.polygons]; V=np.array([o.matrix_world@v.co for v in me.vertices])*31.18/1.24; print('면',len(F),len(g['f']),'점 차이',np.abs(V-g['v']).max().round(4) if len(V)==len(g['v']) else '다름','면 같음',np.array_equal(np.array(F),g['f']))
u=np.empty(len(me.loops)*2,np.float32); me.uv_layers[0].data.foreach_get('uv',u); u=u.reshape(-1,2); T=np.array([u[p.loop_start:p.loop_start+4] for p in me.polygons]); im=bpy.data.images['tuxedo_body']; N=2048; a=np.array(im.pixels[:],np.float32).reshape(N,N,4)[::-1,:,:3]
mx=np.zeros((N,N),np.float32); my=mx.copy(); hit=np.zeros((N,N),np.uint8)
for q,t in zip(UV,T):
    q=np.c_[q[:,0]*N-.5,(1-q[:,1])*N-.5]; t=np.c_[t[:,0]*N-.5,(1-t[:,1])*N-.5]
    for ix in ((0,1,2),(0,2,3)):
        p,s=q[list(ix)],t[list(ix)]; x0,y0=np.floor(p.min(0)-1.5).astype(int).clip(0,N-1); x1,y1=np.ceil(p.max(0)+1.5).astype(int).clip(0,N-1); X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); M=np.array([p[1]-p[0],p[2]-p[0]]).T; d=np.linalg.det(M)
        if abs(d)<1e-6: continue
        w=np.linalg.inv(M)@np.stack([X.ravel()-p[0,0],Y.ravel()-p[0,1]]); w1,w2=w; w0=1-w1-w2; e=np.minimum(np.minimum(w0,w1),w2); tol=1.2/np.sqrt(abs(d)); k=(e>-tol); inn=e>=-1e-4; xs,ys=X.ravel(),Y.ravel(); kk=k&(inn|(hit[ys,xs]<2)); r=np.outer(w0,s[0])+np.outer(w1,s[1])+np.outer(w2,s[2]); mx[ys[kk],xs[kk]]=r[kk,0]; my[ys[kk],xs[kk]]=r[kk,1]; hit[ys[kk],xs[kk]]=np.where(inn[kk],2,np.maximum(hit[ys[kk],xs[kk]],1))
out=cv2.remap(a,mx,my,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); m=(hit>0).astype(np.uint8)
for _ in range(16):
    s=cv2.blur(out*m[...,None],(3,3)); w=cv2.blur(m.astype(np.float32),(3,3)); n=(m==0)&(w>1e-3); out[n]=s[n]/w[n][:,None]; m[n]=1
cv2.imwrite(S+'skin_tux.png',(np.clip(out[...,::-1],0,1)*255).round().astype(np.uint8)); print('덮은 칸',(hit>1).mean().round(3))
W={}
for x in bpy.data.objects:
    if x.name.startswith('whisker_'): W[x.name+'_v']=np.array([x.matrix_world@v.co for v in x.data.vertices])*31.18/1.24; W[x.name+'_f']=np.array([(list(p.vertices)+[-1])[:4] for p in x.data.polygons])
np.savez('/home/claude/work/faces/tux_whisk.npz',**W); print({k:W[k].shape for k in list(W)[:4]}, {k:(W[k].min(0).round(1).tolist(),W[k].max(0).round(1).tolist()) for k in W if k.endswith('L_v')})
