# 사용자가 고친 .blend 를 게임용 glb 로(모양은 그대로: 모디파이어만 굳히고 한 물체로 합침). 실행: python3 export_user.py <파일.blend> <게임 이름, 예 shark>
import sys, os, bpy
f, name = sys.argv[1:3]; HERE = os.path.dirname(os.path.abspath(__file__)); out = os.path.abspath(os.path.join(HERE, '..', '..', 'public', 'props', name + '.glb')); bpy.ops.wm.open_mainfile(filepath=f); dg = bpy.context.evaluated_depsgraph_get(); new = []
for o in [o for o in bpy.data.objects if o.type == 'MESH' and not o.hide_render]:
    m = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); q = bpy.data.objects.new('q', m); q.matrix_world = o.matrix_world; bpy.context.scene.collection.objects.link(q); q.data.transform(o.matrix_world); q.matrix_world.identity(); m.color_attributes.active_color = m.color_attributes['Col']; new.append(q)
bpy.context.view_layer.objects.active = new[0]
if bpy.context.mode != 'OBJECT' and bpy.ops.object.mode_set.poll(): bpy.ops.object.mode_set(mode='OBJECT')
for q in bpy.context.view_layer.objects: q.select_set(q in new)
bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = o.data.name = name.capitalize()
bpy.ops.export_scene.gltf(filepath=out, use_selection=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_materials='NONE', export_normals=True); print(out, os.path.getsize(out) // 1024, 'KB', '면', len(o.data.polygons), '크기', [round(x, 3) for x in o.dimensions])
