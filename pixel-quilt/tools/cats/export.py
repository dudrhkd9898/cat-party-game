# 얼굴 있는 고양이 .blend(사용자에게 보낸 cat_*_face.blend) → 게임 파일 public/figure/cats/<이름>.glb (2026-12-24)
#   python3 tools/cats/export.py cat_orange_face.blend [cat_manul_face.blend …]      (bpy·node 필요)
# 블렌더에서 모양·무게·색 그림을 고친 뒤 이것만 돌리면 됨. 지킬 것: 뼈 이름과 자리, 뼈대 CatRig 의 'face' 값(얼굴 치수. src/half/face.js 가 씀), 재질 이름 앞부분 Fur·Face·Eye.
# 표정 동작 아홉 개는 보여 주기용이라 게임에 안 들어감(게임에서는 face.js 가 움직임). 표정 값을 고치려면 face.js 의 FACE·SEQ·BW
import bpy, json, os, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); out = tempfile.mkdtemp()
for f in map(os.path.abspath, sys.argv[1:]):
    bpy.ops.wm.open_mainfile(filepath=f); vl = bpy.context.view_layer; A = next(o for o in bpy.data.objects if o.type == 'ARMATURE' and 'face' in o)
    if bpy.context.mode != 'OBJECT' and bpy.ops.object.mode_set.poll(): bpy.ops.object.mode_set(mode='OBJECT')
    face = A['face']; face = json.loads(face) if isinstance(face, str) else face.to_dict(); name = face['sk']; face['heads'] = {b.name: [round(x, 6) for x in b.head_local] for b in A.data.bones}
    ms = [o for o in bpy.data.objects if o.type == 'MESH' and not o.hide_render and any(m.type == 'ARMATURE' for m in o.modifiers)]; main = next(o for o in ms if o.name.startswith('animals'))
    for o in vl.objects: o.select_set(o in ms)
    vl.objects.active = main; bpy.ops.object.join(); main.name = main.data.name = 'Cat'
    for m in main.data.materials: m.name = m.name.split('_')[0]; m.use_backface_culling = True
    A.animation_data_clear(); [bpy.data.actions.remove(a) for a in list(bpy.data.actions)]
    for b in A.pose.bones: b.matrix_basis.identity()
    for o in vl.objects: o.select_set(o in (A, main))
    bpy.ops.export_scene.gltf(filepath=f'{out}/{name}.glb', use_selection=True, export_animations=False, export_image_format='JPEG', export_jpeg_quality=92, export_extras=False, export_yup=True, export_skins=True, export_influence_nb=4, export_def_bones=False)
    json.dump(face, open(f'{out}/{name}.json', 'w')); print('블렌더에서 꺼냄', name)
subprocess.run(['node', f'{HERE}/pack.mjs', out], check=True)
