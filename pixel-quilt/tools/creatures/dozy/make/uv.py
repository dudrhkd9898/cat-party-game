# 모든 부위를 한 장에 펴기 → uv.npz
import bpy, numpy as np, pickle, bmesh
parts=pickle.load(open('/home/claude/work/dog/parts.pkl','rb')); bpy.ops.wm.read_factory_settings(use_empty=True); V=[];F=[];PT=[];k=0
for i,(nm,p) in enumerate(parts.items()): V.append(p['v']); F+=[[j+k for j in f] for f in p['P']]; PT+=[(nm,m) for m in p['mat']]; k+=len(p['v'])
V=np.concatenate(V); me=bpy.data.meshes.new('a'); me.from_pydata(V.tolist(),[],F); o=bpy.data.objects.new('a',me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True)
c=np.array([V[f].mean(0) for f in F])
# 얼굴·귀는 크게, 안 보이는 곳은 작게
hd=np.array([1.55 if (nm=='몸' and m=='fur' and (y<-4.5 and z>3.6)) else 1.25 if (nm=='몸' and z>7.0 and y<0) else {'눈알 왼쪽':1.7,'눈알 오른쪽':1.7,'코':1.6,'눈썹 왼쪽':1.3,'눈썹 오른쪽':1.3,'속눈썹 왼쪽':.5,'속눈썹 오른쪽':.5,'목줄':.7,'메달':.8,'혀':.7}.get(nm,1.) if m not in('mouth','lip') else .35 for (nm,m),(x,y,z) in zip(PT,c)])
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=np.radians(72),island_margin=0,area_weight=.6,correct_aspect=True,scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bm=bmesh.from_edit_mesh(me); uv=bm.loops.layers.uv.active; bm.faces.ensure_lookup_table()
# 섬 찾기
seen=[-1]*len(bm.faces); n=0
for f in bm.faces:
    if seen[f.index]>=0: continue
    st=[f]; seen[f.index]=n
    while st:
        g=st.pop()
        for l in g.loops:
            for l2 in l.edge.link_loops:
                h=l2.face
                if seen[h.index]<0:
                    a=(l[uv].uv,l.link_loop_next[uv].uv); b=(l2[uv].uv,l2.link_loop_next[uv].uv) if l2.vert==l.vert else (l2.link_loop_next[uv].uv,l2[uv].uv)
                    if (a[0]-b[0]).length<1e-6 and (a[1]-b[1]).length<1e-6: seen[h.index]=n; st.append(h)
    n+=1
seen=np.array(seen); s=np.array([np.median(hd[seen==i]) for i in range(n)]); print('섬',n)
for f in bm.faces:
    for l in f.loops: l[uv].uv=l[uv].uv*s[seen[f.index]]
bmesh.update_edit_mesh(me); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True,scale=True,margin_method='FRACTION',margin=.0035,shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
U=np.empty(len(me.loops)*2,'f4'); me.uv_layers.active.data.foreach_get('uv',U); U=U.reshape(-1,2); out={}; q=0
for nm,p in parts.items(): m=sum(len(f) for f in p['P']); out[nm]=U[q:q+m]; q+=m
A=0
q=0
for f in F: u=U[q:q+len(f)]; q+=len(f); A+=abs(np.sum(u[:,0]*np.roll(u[:,1],-1)-np.roll(u[:,0],-1)*u[:,1]))/2
print('채운 넓이 %.2f'%A,U.min(),U.max()); np.savez('/home/claude/work/dog/uv.npz',uv=np.array(out,dtype=object))
