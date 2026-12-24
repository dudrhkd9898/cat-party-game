# 리깅 파일에서 머리·몸·뼈·무게를 뽑음 → base.npz (키 1.236 크기, T자)
import os, bpy, numpy as np
bpy.ops.wm.open_mainfile(filepath=os.environ['MANUL_RIG']); O={}
for nm,k in (('manul_body','b'),('manul_head','h'),('ref_original_body','rb'),('ref_original_head','rh'),('cage_head','ch'),('cage_body','cb')):
    o=bpy.data.objects[nm]; M=o.matrix_world; O[k+'v']=np.array([M@q.co for q in o.data.vertices]); O[k+'f']=np.array([list(p.vertices)+[-1]*(5-len(p.vertices)) for p in o.data.polygons]); g=[x.name for x in o.vertex_groups]; W=np.zeros((len(o.data.vertices),len(g)))
    for i,q in enumerate(o.data.vertices):
        for e in q.groups: W[i,e.group]=e.weight
    O[k+'w']=W; O[k+'g']=np.array(g); print(nm,O[k+'v'].shape,g)
a=bpy.data.objects['CatRig']; B=a.data.bones; O['bn']=np.array([b.name for b in B]); O['bh']=np.array([a.matrix_world@b.head_local for b in B]); O['bt']=np.array([a.matrix_world@b.tail_local for b in B]); O['bp']=np.array([b.parent.name if b.parent else '' for b in B]); O['bm']=np.array([np.array(b.matrix_local) for b in B])
for n,h,t,p in zip(O['bn'],O['bh'],O['bt'],O['bp']): print(f'{n:11s} {p:11s}',h.round(3),t.round(3))
d=np.load('manul_apose.npz'); nb=int(d['nb']); x=d['v'][nb:]; y=O['rhv']; s=(y.max(0)-y.min(0))/(x.max(0)-x.min(0)); off=y.mean(0)-x.mean(0)*s.mean(); print('배율',s,'옮김',off,'어긋남',np.abs(x*s.mean()+off-y).max()); O['s']=s.mean(); O['off']=off
np.savez('base.npz',**O)
