# 까망이의 수염(3D 얼굴 파일에 있던 것)만 떼어 저장
import bpy, numpy as np
bpy.ops.wm.open_mainfile(filepath='/mnt/user-data/outputs/cat_hood_face.blend'); V=[];F=[]
for o in bpy.data.objects:
    if o.type!='MESH': continue
    g={v.index for v in o.vertex_groups if v.name.startswith('whisk')}
    if not g: continue
    me=o.data; W=np.array(o.matrix_world); ids=[v.index for v in me.vertices if any(x.group in g and x.weight>.5 for x in v.groups)]; ix={i:k+len(V) for k,i in enumerate(ids)}; print(o.name,len(ids),[m.name for m in me.materials]); V+=[(W[:3,:3]@np.array(me.vertices[i].co[:])+W[:3,3]).tolist() for i in ids]; F+=[[ix[i] for i in p.vertices] for p in me.polygons if all(i in ix for i in p.vertices)]
np.savez('whisk_hood.npz',v=np.array(V),f=np.array(F,dtype=object)); v=np.array(V)*31.18/1.24; print(len(V),len(F),v.min(0).round(2),v.max(0).round(2))
