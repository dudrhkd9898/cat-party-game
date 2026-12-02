# 말판 칸 돌에 얹을 풀포기·꽃, 휴식 공간 나무·덤불 (Quaternius Ultimate Nature Pack, CC0)
# 실행: python3 make_plants.py <Ultimate_Nature_Pack 압축 푼 폴더>   (pip bpy)
# 결과: pixel-quilt/public/board/plants.glb  (물체 이름 = 종류, 바닥 가운데가 원점, 높이 1m로 맞춤)
import bpy, sys, os
from mathutils import Vector
SRC = sys.argv[-1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'board', 'plants.glb')
PICK = {'Tuft_A': 'Plant_1.fbx', 'Tuft_B': 'Plant_3.fbx', 'Grass_Short': 'Grass_Short.fbx', 'Flowers': 'Flowers.fbx',
        # 휴식 공간·섬 꾸밈 (2026-12-02 섬 느낌 시험)
        'Tree_A': 'CommonTree_1.fbx', 'Tree_B': 'CommonTree_3.fbx', 'Pine': 'PineTree_1.fbx', 'Pine_Snow': 'PineTree_Snow_1.fbx',
        'Bush': 'Bush_1.fbx', 'Bush_Berry': 'BushBerries_1.fbx', 'Stump': 'TreeStump_Moss.fbx', 'Log': 'WoodLog_Moss.fbx'}

def find(name):
    for r, _, fs in os.walk(SRC):
        if name in fs and 'FBX' in r.upper(): return os.path.join(r, name)
    raise FileNotFoundError(name)

bpy.ops.wm.read_factory_settings(use_empty=True)
done = []
for nm, f in PICK.items():
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=find(f))
    objs = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.make_single_user(object=True, obdata=True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(objs) > 1: bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    for o in [o for o in bpy.data.objects if o not in before and o != ob]: bpy.data.objects.remove(o, do_unlink=True)
    bb = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
    lo = Vector([min(v[i] for v in bb) for i in range(3)]); hi = Vector([max(v[i] for v in bb) for i in range(3)])
    s = 1.0 / (hi.z - lo.z)
    ob.location = (-(lo.x + hi.x) / 2 * s, -(lo.y + hi.y) / 2 * s, -lo.z * s); ob.scale = (s, s, s)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    ob.name = nm
    for sl in ob.material_slots:   # 원본 재질의 투명값 때문에 반투명으로 나오는 것 막기
        m = sl.material
        if m and m.use_nodes:
            b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if b:
                for l in list(b.inputs['Alpha'].links): m.node_tree.links.remove(l)
                b.inputs['Alpha'].default_value = 1.0
            m.blend_method = 'OPAQUE' if hasattr(m, 'blend_method') else None
    done.append(ob)
bpy.ops.object.select_all(action='DESELECT')
for o in done: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True)
print('saved', OUT, os.path.getsize(OUT) // 1024, 'KB', [o.name for o in done])
