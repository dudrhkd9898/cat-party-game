# art/creatures/shark-rig.blend → 게임 파일 public/props/shark.glb. 실행: python3 export.py [다른 파일.blend]
# 블렌더에서 모양·무게·동작을 고친 뒤 이것만 돌리면 게임에 들어감. 뼈 이름과 동작 이름(헤엄, 물기, 기본)은 그대로 둘 것
import bpy, os, sys, subprocess, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); PQ = os.path.abspath(os.path.join(HERE, '..', '..', '..')); SRC = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.join(PQ, '..', 'art', 'creatures', 'shark-rig.blend'); OUT = os.path.join(PQ, 'public', 'props', 'shark.glb'); KO = {'swim': '헤엄', 'bite': '물기', 'rest': '기본'}
bpy.ops.wm.open_mainfile(filepath=SRC); vl = bpy.context.view_layer; A = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); miss = [n for n in KO.values() if n not in bpy.data.actions]; assert not miss, f'동작이 없음: {miss}'
if bpy.context.mode != 'OBJECT' and bpy.ops.object.mode_set.poll(): bpy.ops.object.mode_set(mode='OBJECT')
parts = [o for o in bpy.data.objects if o.type == 'MESH' and not o.hide_render and any(m.type == 'ARMATURE' for m in o.modifiers)]
for o in parts: o.data.color_attributes.active_color = o.data.color_attributes['Col']
for o in vl.objects: o.select_set(o in parts)
vl.objects.active = parts[0]; bpy.ops.object.join(); S = vl.objects.active; S.name = S.data.name = 'Shark'; S.data.materials.clear(); S.data.color_attributes.active_color = S.data.color_attributes['Col']
for a in list(bpy.data.actions):
    if a.name not in KO.values(): bpy.data.actions.remove(a)
for k, n in KO.items(): bpy.data.actions[n].name = k
for o in vl.objects: o.select_set(o in (S, A))
vl.objects.active = A; raw = os.path.join(tempfile.mkdtemp(), 'raw.glb')
bpy.ops.export_scene.gltf(filepath=raw, use_selection=True, export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True, export_frame_range=False, export_anim_slide_to_zero=True, export_optimize_animation_size=True, export_materials='NONE', export_normals=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_skins=True, export_influence_nb=4, export_def_bones=False, export_rest_position_armature=True, export_yup=True)
subprocess.run(['node', os.path.join(HERE, '..', 'boss', 'pack.mjs'), raw, OUT], check=True, cwd=PQ); print('shark.glb', os.path.getsize(OUT) // 1024, 'KB')
