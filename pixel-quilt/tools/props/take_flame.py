# 군고구마 캠프 맵의 불꽃만 꺼냄(2026-12-25 사용자: 꼬치 굽기의 불은 고구마 불을 가져다 쓸 것): public/maps/potato-camp.glb → public/props/flame.glb (원점 = 불꽃 바닥 가운데)
import bpy, json, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=R + '/public/maps/potato-camp.glb'); F = json.load(open(R + '/public/maps/potato-camp.json'))['fire']
for o in list(bpy.data.objects):
    if o.type != 'MESH' or 'flame' not in o.name: bpy.data.objects.remove(o)
o, = bpy.data.objects; bpy.context.view_layer.objects.active = o; o.select_set(True); o.location.x -= F['center'][0]; o.location.y -= F['center'][1]; bpy.ops.object.transform_apply(); o.name = o.data.name = 'Flame'; print(o.dimensions, len(o.data.polygons), [tuple(round(v, 3) for v in c) for c in o.bound_box][::6])
bpy.ops.export_scene.gltf(filepath=R + '/public/props/flame.glb', export_materials='NONE', export_normals=True)
