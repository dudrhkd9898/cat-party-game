# 얼굴 없는 고양이(cat_*_rig.blend) → 그림 표정용 glb: 몸 그대로 + 얼굴 앞쪽에 살짝 띄운 투명한 판(재질 Draw, 그림을 앞에서 그대로 비춤)
import bpy, json, numpy as np, sys, os, subprocess, tempfile
from mathutils import Vector
OUT=tempfile.mkdtemp()
K=1.24/31.18; BOX=5.4; LIFT=.02
CZ=dict(orange=24.6,calico=24.6,hood=24.4,manul=23.3,fold_gray=23.7,fold_cream=23.4,fold_white=23.7,sand=22.9,tux=24.6)
for s in sys.argv[1:] or CZ:
    bpy.ops.wm.open_mainfile(filepath=f'/mnt/user-data/outputs/cat_{s}_rig.blend'); A=next(o for o in bpy.data.objects if o.type=='ARMATURE'); o=next(o for o in bpy.data.objects if o.type=='MESH' and any(m.type=='ARMATURE' for m in o.modifiers))
    if s=='orange': im0=next(i for i in bpy.data.images if i.name.startswith('fur')); im1=bpy.data.images.load('/home/claude/work/faces/skin_orange_fix.png'); im1.pack(); [setattr(n_,'image',im1) for n_ in o.data.materials[0].node_tree.nodes if n_.type=='TEX_IMAGE']; im1.name='fur_orange'
    me=o.data; n=len(me.vertices); v=np.empty(n*3); me.vertices.foreach_get('co',v); v=v.reshape(-1,3); W=np.array(o.matrix_world); w=(v@W[:3,:3].T+W[:3,3])/K; nr=np.array([p.normal[:] for p in me.vertices]); hg=o.vertex_groups['Head'].index; hw=np.array([sum(g.weight for g in p.groups if g.group==hg) for p in me.vertices]); cz=CZ[s]
    ok=lambda p:all(hw[i]>.02 for i in p.vertices) and any(abs(w[i,0])<4.9 and abs(w[i,2]-cz)<4.9 for i in p.vertices) and p.normal[1]<-.12 and np.mean([w[i,1] for i in p.vertices])<0
    F=[p for p in me.polygons if ok(p)]; ids=sorted({i for p in F for i in p.vertices}); ix={i:k for k,i in enumerate(ids)}
    # 귀처럼 떨어진 앞면은 뺌: 코 자리에서 이어진 것만
    adj={}; [adj.setdefault(i,set()).add(k) for k,p in enumerate(F) for i in p.vertices]; st=min(range(len(F)),key=lambda k:np.hypot(*(np.mean([w[i][[0,2]] for i in F[k].vertices],0)-[0,cz]))); seen={st}; q=[st]
    while q:
        for i in F[q.pop()].vertices:
            for j in adj[i]:
                if j not in seen: seen.add(j); q.append(j)
    F=[F[k] for k in sorted(seen)]; ids=sorted({i for p in F for i in p.vertices}); ix={i:k for k,i in enumerate(ids)}
    co=v[ids]+nr[ids]*LIFT*K/np.linalg.norm(W[:3,0]); d=bpy.data.meshes.new('Draw'); d.from_pydata(co.tolist(),[],[[ix[i] for i in p.vertices] for p in F]); d.update(); u=d.uv_layers.new(name='UVMap'); d.shade_smooth()
    P=w[ids]; [setattr(u.data[l],'uv',((P[d.loops[l].vertex_index][0]+BOX)/(2*BOX),(P[d.loops[l].vertex_index][2]-cz+BOX)/(2*BOX))) for l in range(len(d.loops))]
    d.normals_split_custom_set_from_vertices(nr[ids].tolist()); D=bpy.data.objects.new('Draw',d); bpy.context.scene.collection.objects.link(D); D.matrix_world=o.matrix_world; D.parent=o.parent; D.matrix_parent_inverse=o.matrix_parent_inverse
    for g in o.vertex_groups: D.vertex_groups.new(name=g.name)
    for k,i in enumerate(ids):
        for g in me.vertices[i].groups: D.vertex_groups[g.group].add([k],g.weight,'REPLACE')
    M=bpy.data.materials.new('Draw'); M.use_nodes=True; di=bpy.data.images.new('dummy',8,8); di.pixels=np.tile(np.r_[np.tile([1.,1,1,1,0,0,0,1],4),np.tile([0.,0,0,1,1,1,1,1],4)],4).tolist(); di.update(); di.pack(); tn=M.node_tree.nodes.new('ShaderNodeTexImage'); tn.image=di; M.node_tree.links.new(tn.outputs[0],M.node_tree.nodes['Principled BSDF'].inputs['Base Color']); d.materials.append(M); m=D.modifiers.new('a','ARMATURE'); m.object=A; me.materials[0].name='Fur'; A.animation_data_clear()
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
    for b in A.pose.bones: b.matrix_basis.identity()
    X=[D]; HB={}
    if s in ('hood','tux'):                       # 까망이와 턱시도는 수염이 있음(턱시도는 눈썹 자리 수염까지)
        if s=='tux': q_=np.load('/home/claude/work/faces/tux_whisk.npz'); V_=[];F_=[]
        for k_ in (sorted(k for k in q_ if k.endswith('_v')) if s=='tux' else []): n_=len(V_); V_+=(q_[k_]*K).tolist(); F_+=[[int(a)+n_ for a in t if a>=0] for t in q_[k_[:-2]+'_f']]
        z=dict(v=np.array(V_),f=F_) if s=='tux' else np.load('whisk_hood.npz',allow_pickle=True); wm=bpy.data.meshes.new('Whisk'); wm.from_pydata(z['v'].tolist(),[],[list(f) for f in z['f']]); wm.update(); wm.shade_smooth(); wo=bpy.data.objects.new('Whisk',wm); bpy.context.scene.collection.objects.link(wo); wo.parent=A; wo.matrix_parent_inverse=A.matrix_world.inverted(); WV=np.array(z['v'])/K; grp=[('wb' if WV[i][2]>26 else 'wc')+('_l' if WV[i][0]>0 else '_r') for i in range(len(WV))]; HB.update({b:(WV[[i for i,q in enumerate(grp) if q==b]]) for b in set(grp)}); [wo.vertex_groups.new(name=b).add([i for i,q in enumerate(grp) if q==b],1,'REPLACE') for b in sorted(set(grp))]; wk=bpy.data.materials.new('Whisk'); wk.use_nodes=True; wk.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.80,.78,.74,1) if s=='tux' else (.397,.381,.356,1); wm.materials.append(wk); q=wo.modifiers.new('a','ARMATURE'); q.object=A; X.append(wo)
    if HB:
        bpy.context.view_layer.objects.active=A; A.hide_set(False); A.hide_viewport=False; A.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); Mi=A.matrix_world.inverted()
        for b,p in sorted(HB.items()): sd=1 if b.endswith('_l') else -1; q0=p[np.abs(p[:,0])<np.abs(p[:,0]).min()+.45].mean(0); x=A.data.edit_bones.new(b); x.head=Mi@Vector((q0*K).tolist()); x.tail=Mi@Vector(((q0+[sd*.8,0,.3])*K).tolist()); x.parent=A.data.edit_bones['Head']; x.use_deform=True
        bpy.ops.object.mode_set(mode='OBJECT')
    print(s,'판 삼각형',sum(len(p.vertices)-2 for p in d.polygons),'x',P[:,0].min().round(1),P[:,0].max().round(1),'z',P[:,2].min().round(1),P[:,2].max().round(1),'머리 무게 최소',hw[ids].min().round(2))
    for x in bpy.context.view_layer.objects: x.select_set(x in (A,o,*X))
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{s}-pic.glb',use_selection=True,export_animations=False,export_image_format='AUTO',export_yup=True,export_skins=True,export_influence_nb=4,export_def_bones=False)
    json.dump(dict(pic=1,sk=s,box=BOX,cz=cz,heads={b.name:[round(x,6) for x in b.head_local] for b in A.data.bones if b.name in ('Head','ear_l','ear_r') or b.name[:3] in ('wb_','wc_')}),open(f'{OUT}/{s}-pic.json','w'))
json.dump(dict(box=BOX,cz=CZ),open('/home/claude/work/drawn/m/box.json','w'))
subprocess.run(['node','/home/claude/work/gf/pixel-quilt/tools/cats/pack.mjs',OUT],check=True)
