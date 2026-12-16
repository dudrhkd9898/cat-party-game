# 캣워커 부품을 색칠용 .blend 로 (2026-12-16 사용자: 저것들 내가 색칠하게 블렌더로 줘)
#   node tools/catwalk/dump_pieces.mjs /tmp/pieces.json → python3 tools/catwalk/export_blend.py /tmp/pieces.json <결과.blend>
#   부품마다: 모양(같은 자리 점은 합침, 면마다 한 방향), UV 펼침(Smart UV), 그림 한 장(지금 색을 구워 넣은 것) → 재질 = 그 그림
#   투명 해먹의 반구는 따로 '…_유리'(색칠 안 함). 부품은 X 방향으로 한 줄, 이름표 글자를 아래에.
import bpy, bmesh, json, sys, math
src, out = sys.argv[-2], sys.argv[-1]
data = json.load(open(src))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 1
P = lambda a, i: (a[i], -a[i + 2], a[i + 1])                 # 화면 좌표(y 위) → Blender(z 위)

glass = bpy.data.materials.new('유리'); glass.use_nodes = True
b = glass.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0.8, 0.9, 1, 1); b.inputs['Roughness'].default_value = 0.05
b.inputs['Transmission Weight'].default_value = 1.0; b.inputs['Alpha'].default_value = 0.45
glass.surface_render_method = 'BLENDED'

x = 0.0
for d in data:
    pos, col = d['pos'], d['col']
    me = bpy.data.meshes.new(d['name']); bm = bmesh.new()
    lay = bm.loops.layers.color.new('색')
    verts = {}
    def vert(p):
        k = tuple(round(v, 4) for v in p)
        if k not in verts: verts[k] = bm.verts.new(p)
        return verts[k]
    for t in range(0, len(pos), 9):
        vs = [vert(P(pos, t + 3 * c)) for c in range(3)]
        if len({id(v) for v in vs}) < 3: continue
        try: f = bm.faces.new(vs)
        except ValueError: continue
        for c, l in enumerate(f.loops):
            i = t + 3 * c; l[lay] = (col[i], col[i + 1], col[i + 2], 1.0)
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = False
    ob = bpy.data.objects.new(d['name'], me); sc.collection.objects.link(ob)
    w = max(v.co.x for v in me.vertices) - min(v.co.x for v in me.vertices)
    ob.location = (x + w / 2 - min(v.co.x for v in me.vertices) - w / 2, 0, 0); x0 = x; x += w + 0.35
    # UV 펼치기
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02)
    bpy.ops.object.mode_set(mode='OBJECT')
    # 그림 + 재질: 먼저 점 색을 빛나는 색으로 그려 그림에 굽고, 다음에 그 그림을 바탕색으로
    size = 1024 if len(me.polygons) > 400 else 512
    img = bpy.data.images.new(d['name'] + '_색', size, size); img.generated_color = (0.5, 0.45, 0.38, 1)
    mat = bpy.data.materials.new(d['name']); mat.use_nodes = True; nt = mat.node_tree; N = nt.nodes
    bsdf = N['Principled BSDF']; bsdf.inputs['Roughness'].default_value = 1.0
    ca = N.new('ShaderNodeVertexColor'); ca.layer_name = '색'
    em = N.new('ShaderNodeEmission'); outn = N['Material Output']
    nt.links.new(ca.outputs['Color'], em.inputs['Color']); nt.links.new(em.outputs['Emission'], outn.inputs['Surface'])
    tex = N.new('ShaderNodeTexImage'); tex.image = img; tex.interpolation = 'Closest'; N.active = tex
    ob.data.materials.append(mat)
    bpy.ops.object.bake(type='EMIT', margin=4)
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color']); nt.links.new(bsdf.outputs['BSDF'], outn.inputs['Surface'])
    N.remove(em); ca.location = (-700, -300); tex.location = (-400, 0)
    img.pack()
    ob.select_set(False)
    # 이름표
    cu = bpy.data.curves.new(d['name'] + '_이름', 'FONT'); cu.body = d['name']; cu.size = 0.07; cu.align_x = 'CENTER'
    t = bpy.data.objects.new(d['name'] + '_이름', cu); t.location = (ob.location.x, -0.6, 0); sc.collection.objects.link(t)
    if d['glass']:
        g = d['glass']; me2 = bpy.data.meshes.new(d['name'] + '_유리'); bm = bmesh.new(); vv = {}
        for i in range(0, len(g), 9):
            vs = []
            for c in range(3):
                p = P(g, i + 3 * c); k = tuple(round(v, 4) for v in p)
                if k not in vv: vv[k] = bm.verts.new(p)
                vs.append(vv[k])
            try: bm.faces.new(vs)
            except ValueError: pass
        bm.to_mesh(me2); bm.free()
        for p in me2.polygons: p.use_smooth = True
        o2 = bpy.data.objects.new(d['name'] + '_유리', me2); o2.location = ob.location; o2.data.materials.append(glass); sc.collection.objects.link(o2)

sun = bpy.data.lights.new('해', 'SUN'); sun.energy = 3; so = bpy.data.objects.new('해', sun); so.rotation_euler = (math.radians(50), 0, math.radians(30)); sc.collection.objects.link(so)
sc.world = bpy.data.worlds.new('하늘'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.6, 0.75, 0.85, 1)
bpy.ops.wm.save_as_mainfile(filepath=out, compress=True)
print('저장', out, '부품', len(data))
