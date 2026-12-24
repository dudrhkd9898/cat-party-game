# .blend → 게임 파일(public/props/boss.glb + boss.jpg): python3 export.py [파일.blend, 안 쓰면 art/creatures/fish-boss.blend]
# 블렌더에서 모양·무게·색 그림·동작을 고친 뒤 이것만 돌리면 게임에 들어감(동작 이름 다섯 개와 뼈 이름은 그대로 둘 것). 렌더를 끈 물체는 뺌
import bpy, numpy as np, sys, os, subprocess, tempfile, cv2
from mathutils import Vector
from mathutils.bvhtree import BVHTree
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); from motion import KO
PQ=os.path.abspath(os.path.join(HERE,'..','..','..')); SRC=os.path.abspath(sys.argv[1]) if len(sys.argv)>1 else os.path.join(PQ,'..','art','creatures','fish-boss.blend'); OUT=os.path.join(PQ,'public','props','boss')
bpy.ops.wm.open_mainfile(filepath=SRC); vl=bpy.context.view_layer; sc=bpy.context.scene; A=next(o for o in bpy.data.objects if o.type=='ARMATURE')
if bpy.context.mode!='OBJECT' and bpy.ops.object.mode_set.poll(): bpy.ops.object.mode_set(mode='OBJECT')
parts=[o for o in bpy.data.objects if o.type=='MESH' and not o.hide_render and any(m.type=='ARMATURE' for m in o.modifiers)]; miss=[n for n in KO.values() if n not in bpy.data.actions]
assert not miss, f'동작이 없음: {miss}'
for o in parts:      # 뼈대 말고 다른 모디파이어는 굳힘
    ex=[m for m in o.modifiers if m.type!='ARMATURE']
    if ex:
        for m in o.modifiers: m.show_viewport=m.type!='ARMATURE'
        me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()),preserve_all_data_layers=True,depsgraph=bpy.context.evaluated_depsgraph_get()); o.data=me; [o.modifiers.remove(m) for m in ex]
        for m in o.modifiers: m.show_viewport=True
im=max((i for i in bpy.data.images if i.size[0]>0 and i.type=='IMAGE'),key=lambda i:i.size[0]); px=cv2.imdecode(np.frombuffer(im.packed_file.data,np.uint8),1) if im.packed_file else cv2.imread(bpy.path.abspath(im.filepath)); cv2.imwrite(OUT+'.jpg',px,[1,90,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
# 둘레 가림(구석이 어두워지는 정도): 손질대에 기댄 대기 자세에서 재서 점 색의 투명도 칸에 적음
act=bpy.data.actions[KO['idle']]; A.animation_data_create(); A.animation_data.action=act; A.animation_data.action_slot=act.slots[0]; sc.frame_set(0); dg=bpy.context.evaluated_depsgraph_get(); NV={}; PV,PF,off=[],[],0; K=56; u1,u2=(np.arange(K)+.5)/K,(np.arange(K)*.6180339)%1; hd=np.stack([np.sqrt(u1)*np.cos(2*np.pi*u2),np.sqrt(u1)*np.sin(2*np.pi*u2),np.sqrt(1-u1)],1)
for o in parts: e=o.evaluated_get(dg).to_mesh(); v=np.array([p.co[:] for p in e.vertices]); NV[o.name]=(v,np.array([p.normal[:] for p in e.vertices])); PF+=[[i+off for i in p.vertices] for p in e.polygons]; PV.append(v); off+=len(v)
T=BVHTree.FromPolygons(np.vstack(PV).tolist(),PF)
for o in parts:
    v,nn=NV[o.name]; ao=np.ones(len(v)); me=o.data
    if o.name!='Boss_Glint':      # 눈 반짝임은 늘 밝게
        for i,(p,n) in enumerate(zip(v,nn)):
            t=np.cross(n,[0,0,1.] if abs(n[2])<.9 else [1.,0,0]); t/=np.linalg.norm(t)+1e-12; D=hd[:,:1]*t+hd[:,1:2]*np.cross(n,t)+hd[:,2:]*n; p0=Vector(p+n*.0025); ao[i]=1-sum((1-r[3]/.55)**.6 for r in (T.ray_cast(p0,Vector(x),.55) for x in D) if r[0] is not None)/K
    ao=np.clip(.10+.98*ao,0,1); E=np.array([e.vertices[:] for e in me.edges]); a=np.maximum(np.bincount(E.ravel(),minlength=len(ao)),1)
    for _ in range(2): ao=.5*ao+.5*(np.bincount(E[:,0],ao[E[:,1]],len(ao))+np.bincount(E[:,1],ao[E[:,0]],len(ao)))/a
    for q in list(me.color_attributes): me.color_attributes.remove(q)
    c=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); c.data.foreach_set('color',np.c_[np.ones((len(ao),3)),ao].astype(np.float32).ravel()); me.color_attributes.active_color=c
for o in vl.objects: o.select_set(o in parts)
vl.objects.active=parts[0]; bpy.ops.object.join(); B=vl.objects.active; B.name=B.data.name='Boss'; B.data.materials.clear()
for a in list(bpy.data.actions):
    if a.name not in KO.values(): bpy.data.actions.remove(a)
for k,n in KO.items(): bpy.data.actions[n].name=k
A.name='BossRig'
for o in vl.objects: o.select_set(o in (A,B))
vl.objects.active=A; raw=os.path.join(tempfile.mkdtemp(),'raw.glb')
bpy.ops.export_scene.gltf(filepath=raw,use_selection=True,export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_frame_range=False,export_anim_slide_to_zero=True,export_optimize_animation_size=True,export_materials='NONE',export_normals=True,export_texcoords=True,export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_skins=True,export_influence_nb=4,export_def_bones=False,export_rest_position_armature=True,export_yup=True)
subprocess.run(['node',os.path.join(HERE,'pack.mjs'),raw,OUT+'.glb'],check=True,cwd=PQ); print('boss.glb',os.path.getsize(OUT+'.glb')//1024,'KB · boss.jpg',os.path.getsize(OUT+'.jpg')//1024,'KB')
