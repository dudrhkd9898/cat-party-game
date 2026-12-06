# 동굴 초안(.blend)에서 게임용 배경 glb 내보내기: 큰 연잎·고양이 크기 표시·2D 자리 표시·빛·카메라는 빼고 (큰 연잎은 게임이 leaf_shape.json으로 만듦)
# 실행: python3 export_cave_glb.py  (pip bpy)
import bpy, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(HERE, '../../..'))
bpy.ops.wm.open_mainfile(filepath=os.path.join(REPO, 'art/blender/cave-pool-draft.blend'))
bpy.ops.object.select_all(action='DESELECT')
keep = []
for o in bpy.data.collections['Cave_3D'].objects:
    if o.type != 'MESH' or o.name in ('Cave_Leaf_Big', 'Cave_FallShadow', 'Cave_Stalactite_Falling'): continue
    o.select_set(True); keep.append(o.name)
out = os.path.join(REPO, 'pixel-quilt/public/cave/cave-scene.glb')
bpy.ops.export_scene.gltf(filepath=out, use_selection=True, export_format='GLB', export_apply=True, export_yup=True)
print('내보냄', len(keep), out)
