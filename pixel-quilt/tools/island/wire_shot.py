# 냥봉섬: 모서리 선(철사)을 겹쳐 찍기. 면이 깔끔한지, 선이 어디로 지나는지 볼 때 쓴다.
# 실행: python3 wire_shot.py <파일.blend> <결과 앞이름> <cx> <cy> <cz> <가로 m> [보기,보기] [돌림 도]
#   보기: game(게임 각도) · high(조금 위에서) · top(바로 위) · front(정면) · side/side2(옆)
#   → <결과 앞이름>_<보기>_w.png(선 있음), <결과 앞이름>_<보기>.png(선 없음)
#   LINES=<groove_fold_v6_lines.json>을 주면 홈 선(빨강)·어깨 선(노랑)을 굵게 겹쳐 그린다. WIRE_ONLY=1 선 있는 그림만, RES_X·RES_Y·SAMPLES
import bpy, bmesh, math, os, sys
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import surface_rule
args = [a for a in sys.argv[1:] if not a.startswith('--')]
path, out, cx, cy, cz, scale = args[0], args[1], float(args[2]), float(args[3]), float(args[4]), float(args[5])
views = args[6].split(',') if len(args) > 6 else ['game', 'top']
yaw = math.radians(float(args[7])) if len(args) > 7 else 0.0
bpy.ops.wm.open_mainfile(filepath=path)
sc = bpy.context.scene; isl = bpy.data.objects['Island']
if 'Terrain_rule' not in [m.name for m in isl.data.materials if m]: surface_rule.apply(isl)
KEEP = {'Island', 'Sea', 'Waterfall', 'FaceHoles', 'Stone'}
for o in bpy.data.objects:
    if o.type == 'MESH' and o.name not in KEEP: o.hide_render = True
w = isl.copy(); w.data = isl.data.copy(); w.name = 'Wire'; sc.collection.objects.link(w)      # 철사 물체(가까운 면만)
bm = bmesh.new(); bm.from_mesh(w.data)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if (f.calc_center_median() - Vector((cx, cy, cz))).length > scale * 1.3], context='FACES')
bm.to_mesh(w.data); bm.free()
mod = w.modifiers.new('w', 'WIREFRAME'); mod.thickness = scale * 0.0022; mod.use_replace = True
mat = bpy.data.materials.new('wire'); mat.use_nodes = True; nt = mat.node_tree; nt.nodes.clear()
em = nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = (0.02, 0.02, 0.03, 1)
nt.links.new(em.outputs[0], nt.nodes.new('ShaderNodeOutputMaterial').inputs[0])
w.data.materials.clear(); w.data.materials.append(mat)
if os.environ.get('LINES'):                                  # 홈 선·어깨 선을 굵은 대롱으로
    import json
    from mathutils import Matrix
    for kind, col in (('groove', (1.0, 0.12, 0.05, 1)), ('shoulder', (1.0, 0.8, 0.1, 1))):
        tb = bmesh.new()
        for ln in json.load(open(os.environ['LINES'])):
            if ln['kind'] != kind: continue
            P = [Vector(p) if p else None for p in ln['pts']]
            for a, b, ok in zip(P[:-1], P[1:], ln['link']):
                if not ok or a is None or b is None: continue
                d = b - a
                if d.length < 1e-4: continue
                M = Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
                bmesh.ops.create_cone(tb, cap_ends=False, segments=6, radius1=scale * (0.0045 if kind == 'groove' else 0.003), radius2=scale * (0.0045 if kind == 'groove' else 0.003), depth=d.length, matrix=M)
        tm = bpy.data.meshes.new('Lines_' + kind); tb.to_mesh(tm); tb.free(); to = bpy.data.objects.new('Lines_' + kind, tm); sc.collection.objects.link(to)
        m2 = bpy.data.materials.new('line_' + kind); m2.use_nodes = True; n2 = m2.node_tree; n2.nodes.clear()
        e2 = n2.nodes.new('ShaderNodeEmission'); e2.inputs[0].default_value = col; e2.inputs[1].default_value = 1.6
        n2.links.new(e2.outputs[0], n2.nodes.new('ShaderNodeOutputMaterial').inputs[0]); tm.materials.append(m2)
        to.visible_shadow = False
cam = sc.camera; cam.data.type = 'ORTHO'; sc.cycles.samples = int(os.environ.get('SAMPLES', 24))
sc.render.resolution_x = int(os.environ.get('RES_X', 960)); sc.render.resolution_y = int(os.environ.get('RES_Y', 540))
T = Vector((cx, cy, cz))
def rot(v): return Vector((v.x * math.cos(yaw) - v.y * math.sin(yaw), v.x * math.sin(yaw) + v.y * math.cos(yaw), v.z))
DIRS = dict(game=(0, math.sin(math.radians(60)), -math.cos(math.radians(60))), high=(0, 0.6, -0.8), top=(0, 0.001, -1), front=(0, 1, -0.12), side=(1, 0.25, -0.1), side2=(-1, 0.25, -0.1))
for vname in views:
    fwd = rot(Vector(DIRS[vname])).normalized(); cam.location = T - fwd * 120; cam.rotation_euler = fwd.to_track_quat('-Z', 'Y').to_euler(); cam.data.ortho_scale = scale
    for wire in (True, False):
        if not wire and os.environ.get('WIRE_ONLY'): continue
        w.hide_render = not wire
        sc.render.filepath = '%s_%s%s.png' % (out, vname, '_w' if wire else ''); bpy.ops.render.render(write_still=True)
