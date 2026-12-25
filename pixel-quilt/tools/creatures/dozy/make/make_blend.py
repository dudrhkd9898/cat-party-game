# parts.pkl + uv.npz + bulldog_color.png → bulldog.blend (1칸 = 1m, 불독은 -Y 를 봄)
import bpy, numpy as np, pickle, sys
from mathutils import Vector
SC=.24; OUT=sys.argv[1]; parts=pickle.load(open('parts.pkl','rb')); T=np.load('uv.npz',allow_pickle=True)['uv'].item()
bpy.ops.wm.read_factory_settings(use_empty=False)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for d in (bpy.data.meshes,bpy.data.materials,bpy.data.lights,bpy.data.cameras,bpy.data.collections): [d.remove(x) for x in list(d)]
S=bpy.context.scene; S.name='불독'; S.view_settings.view_transform='Standard'
col=bpy.data.collections.new('불독'); S.collection.children.link(col); st=bpy.data.collections.new('촬영 (카메라·빛)'); S.collection.children.link(st)
img=bpy.data.images.load('/home/claude/work/dog/bulldog_color.png'); img.name='bulldog_color'; img.pack(); img.filepath='//bulldog_color.png'; img.filepath_raw='//bulldog_color.png'
KIND=dict(fur='불독 무광',lip='불독 무광',mouth='불독 무광',lash='불독 무광',brow='불독 무광',collar='불독 무광',pad='불독 무광',eye='눈알',nose='코',gold='메달',tongue='혀'); RG={'불독 무광':(.86,.18),'눈알':(.25,.5),'코':(.45,.18),'메달':(.4,.18),'혀':(.5,.18)}
def mat(n):
    if n in bpy.data.materials: return bpy.data.materials[n]
    m=bpy.data.materials.new(n); m.use_nodes=True; b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value,b.inputs['Specular IOR Level'].default_value=RG[n]
    i=m.node_tree.nodes.new('ShaderNodeTexImage'); i.image=img; i.location=(-340,250); m.node_tree.links.new(i.outputs[0],b.inputs['Base Color']); return m
root=bpy.data.objects.new('불독 (전체)',None); root.empty_display_size=.4; col.objects.link(root); body=None
for nm,p in parts.items():
    me=bpy.data.meshes.new(nm); me.from_pydata((p['v']*SC).tolist(),[],p['P']); ks=[KIND[k] for k in p['mat']]; ms=list(dict.fromkeys(ks)); [me.materials.append(mat(k)) for k in ms]
    me.polygons.foreach_set('material_index',[ms.index(k) for k in ks]); me.polygons.foreach_set('use_smooth',[True]*len(p['P'])); u=me.uv_layers.new(name='UV'); u.data.foreach_set('uv',T[nm].astype('f4').ravel()); me.update(); assert not me.validate(verbose=True)
    o=bpy.data.objects.new(nm,me); col.objects.link(o); o.parent=root
    if p['keys']:
        o.shape_key_add(name='기본',from_mix=False)
        for k,v in p['keys'].items(): kb=o.shape_key_add(name=k,from_mix=False); kb.data.foreach_set('co',(v*SC).astype('f4').ravel()); kb.slider_min,kb.slider_max=0,1; kb.value=0
        if nm=='몸': body=o
        else:       # 몸의 막대 하나만 움직이면 속눈썹·혀도 따라감
            for k in p['keys']:
                d=o.data.shape_keys.key_blocks[k].driver_add('value').driver; d.type='AVERAGE'; v=d.variables.new(); v.name='v'; v.targets[0].id_type='KEY'; v.targets[0].id=body.data.shape_keys; v.targets[0].data_path=f'key_blocks["{k}"].value'
W=bpy.data.worlds[0] if bpy.data.worlds else bpy.data.worlds.new('배경'); S.world=W; W.use_nodes=True; b=next(x for x in W.node_tree.nodes if x.type=='BACKGROUND'); b.inputs[0].default_value=(1,1,1,1); b.inputs[1].default_value=.62
def aim(o,to): o.rotation_euler=(Vector(to)-o.location).to_track_quat('-Z','Y').to_euler()
C0=Vector((0,0,1.0))
for n,loc,size,e in (('큰 빛',(-3.6,-5.0,4.6),2.9,240),('채움 빛',(5.0,-3.0,2.6),3.8,45),('뒤 빛',(1.2,5.2,4.2),2.4,90)):
    l=bpy.data.lights.new(n,'AREA'); l.energy=e; l.size=size; o=bpy.data.objects.new(n,l); st.objects.link(o); o.location=loc; aim(o,C0)
c=bpy.data.cameras.new('카메라'); c.lens=70; o=bpy.data.objects.new('카메라',c); st.objects.link(o); o.location=(6.6,-9.4,3.6); aim(o,(0.05,.0,1.05)); S.camera=o
S.render.resolution_x,S.render.resolution_y=1400,1000
for sc in bpy.data.screens:
    for a in sc.areas:
        if a.type=='VIEW_3D':
            for sp in a.spaces:
                if sp.type=='VIEW_3D': sp.shading.type='MATERIAL'; sp.region_3d.view_perspective='CAMERA'
bpy.context.view_layer.objects.active=body; body.select_set(True); body.active_shape_key_index=1
bpy.ops.wm.save_as_mainfile(filepath=OUT,compress=True)
