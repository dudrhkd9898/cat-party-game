# 종이배 강가에 많이 심는 부들·야자·고사리의 가벼운 판(2026-12-25): 있는 모형의 면만 줄임. 실행: python3 tools/boat/make_light.py → public/props/boatfar.glb
import os, bpy
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'props'); WANT = {'boat': {'Cattail': 620}, 'plants': {'PalmA': 1500, 'PalmB': 1400, 'Fern': 900}}
bpy.ops.wm.read_factory_settings(use_empty=True); keep = []
for f, W in WANT.items():
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(D, f + '.glb'))
    for o in [o for o in bpy.data.objects if o not in old]:
        if o.type != 'MESH' or o.name not in W: bpy.data.objects.remove(o); continue
        bpy.context.view_layer.objects.active = o; n = len(o.data.polygons); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = W[o.name] / n; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.modifier_apply(modifier='d')
        if o.data.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
        o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); a = o.data.color_attributes; a.active_color = a[0]; print(o.name, n, '→', len(o.data.polygons), [c.name for c in a]); o.name = o.name + 'S'; keep.append(o)
bpy.ops.export_scene.gltf(filepath=os.path.join(D, 'boatfar.glb'), export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_materials='NONE', export_normals=True)
