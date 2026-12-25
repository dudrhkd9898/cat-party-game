"""잠든 강아지(불독): 블렌더 파일 → 게임 파일 public/props/dozy-dog.glb
python3 tools/creatures/dozy/export.py [고친 파일.blend]   (안 주면 art/creatures/dozy-dog-rig.blend)
블렌더에서 모양·색·무게를 고친 뒤 이것만 돌리면 됨. 뼈 이름과 '눈 뜨기'·'입 벌리기' 모양 이름은 그대로 둘 것(src/dozy-dog.js 가 이름으로 찾음)."""
import bpy, pathlib, subprocess, sys
H = pathlib.Path(__file__).resolve(); ROOT = H.parents[4]; src = sys.argv[1] if len(sys.argv) > 1 else str(ROOT / 'art/creatures/dozy-dog-rig.blend'); raw = '/tmp/dozy-raw.glb'
bpy.ops.wm.open_mainfile(filepath=src); obs = [o for o in bpy.data.objects if o.type == 'MESH' and o.parent and o.parent.type == 'ARMATURE']; main = next(o for o in obs if o.name == '몸'); arm = main.parent
for b in arm.pose.bones: b.matrix_basis.identity()
for o in bpy.data.objects: o.select_set(o in obs)
m = main.data.materials[0]
for o in obs:
    k = o.data.shape_keys
    if k:
        k.animation_data_clear()
        for q in k.key_blocks: q.value = 0
    o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('material_index', [0] * len(o.data.polygons))
bpy.context.view_layer.objects.active = main; bpy.ops.object.join(); main.name = main.data.name = 'Bulldog'; k = main.data.shape_keys.key_blocks; k['눈 뜨기'].name = 'eyes'; k['입 벌리기'].name = 'mouth'
for o in list(bpy.data.objects):
    if o not in (main, arm): bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath=raw, export_format='GLB', export_animations=False, export_morph=True, export_morph_normal=True, export_skins=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_yup=True)
subprocess.run(['node', str(H.parent / 'pack.mjs'), raw], check=True)
