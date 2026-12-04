# 말판 화면용으로 내보내기: 지형 + 루트(버전마다 발판·해먹) → glb
# 실행: python3 export_board.py ../../../art/blender/terrain-3-routes.blend ../../public/route
# 좌표는 Blender 그대로(glTF가 y-위로 바꿈). 화면 쪽에서 묶음을 돌려 맞춘다(route-board.js).
import bpy, sys, os
from mathutils import Matrix

src, out = sys.argv[-2], sys.argv[-1]
os.makedirs(out, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=src)
sc = bpy.context.scene

def realize_instances(col):
    """해먹(컬렉션 인스턴스)을 진짜 물체로 풀기"""
    made = []
    for e in [o for o in col.all_objects if o.instance_type == 'COLLECTION' and o.instance_collection]:
        ic = e.instance_collection
        off = Matrix.Translation(-ic.instance_offset)
        for src_o in ic.all_objects:
            if src_o.type != 'MESH': continue
            o = bpy.data.objects.new(f"{e.name}_{src_o.name}", src_o.data)
            o.matrix_world = e.matrix_world @ off @ src_o.matrix_world
            for c in e.users_collection: c.objects.link(o)
            made.append(o)
        bpy.data.objects.remove(e)
    return made

def export(objs, path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.hide_set(False); o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True,
                              export_yup=True, export_materials='EXPORT', export_extras=True)
    print('saved', path, len(objs))

# 모든 모음을 켜기(내보내기는 보이는 것만 고를 수 있어서)
def unexclude(lc):
    lc.exclude = False
    for ch in lc.children: unexclude(ch)
unexclude(bpy.context.view_layer.layer_collection)

export([bpy.data.objects['Plane']], os.path.join(out, 'terrain.glb'))
for v in ('A', 'B', 'C'):
    col = bpy.data.collections[f'{v}_발판']
    realize_instances(col)
    objs = [o for o in col.all_objects if o.type == 'MESH']
    export(objs, os.path.join(out, f'route_{v}.glb'))
