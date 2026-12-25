"""룰렛 기계: 블렌더 파일 → 게임 파일 public/props/slot.glb
python3 tools/props/slot/export.py [고친 파일.blend]   (안 주면 art/props/slot-machine.blend. 처음부터 만든 코드 = make.py <나올.blend>)
물체 이름은 그대로 둘 것. 움직이는 것 = 레버·왕관·귀 왼쪽·귀 오른쪽(원점을 축으로), 전구 01~26 은 자리만 쓰고 모양은 01 하나.
큰 원통·작은 원통은 자리만 표시한 것이라 빼고 src/slot-machine.js 가 사진을 둘러 붙여 만듦. 점 색 = 재질 색 × 구석 그늘."""
import bpy, json, pathlib, subprocess, sys, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
H = pathlib.Path(__file__).resolve(); ROOT = H.parents[4]; src = sys.argv[1] if len(sys.argv) > 1 else str(ROOT / 'art/props/slot-machine.blend'); raw = '/tmp/slot-raw.glb'
bpy.ops.wm.open_mainfile(filepath=src); O = {o.name: o for o in bpy.data.objects if o.type == 'MESH'}; bulbs = sorted(n for n in O if n.startswith('전구')); MOVE = {'레버': 'Lever', '왕관': 'Crown', '귀 왼쪽': 'EarL', '귀 오른쪽': 'EarR', bulbs[0]: 'Bulb'}; SKIP = {'큰 원통', '작은 원통', '나사', *bulbs[1:]}
at = [[round(v, 4) for v in O[n].matrix_world.translation] for n in bulbs]
for n in ('나사', *bulbs[1:]): bpy.data.objects.remove(O.pop(n))
for o in O.values(): w = o.matrix_world.copy(); o.parent = None; o.matrix_world = w
bpy.context.view_layer.update()
# 앞판·모서리 판·구멍처럼 한 겹인 면은 앞(블렌더 -Y)이나 안쪽을 보게 뒤집음
import bmesh
def flip(n, pick):
    bm = bmesh.new(); bm.from_mesh(O[n].data); L = [f for f in bm.faces if pick(f, f.calc_center_median())]; bmesh.ops.reverse_faces(bm, faces=L); bm.to_mesh(O[n].data); bm.free(); return len(L)
cream = [m.name for m in O['몸통'].data.materials]; print('뒤집은 면', flip('몸통', lambda f, c: c.y < .2 and f.normal.y > .5 and cream[f.material_index] != '보라'), flip('받침 구멍', lambda f, c: True), *[flip(n, lambda f, c: True) for n in O if n.startswith('귀퉁이')])
# 구석 그늘: 점마다 바깥쪽 여러 방향으로 빛줄기를 쏘아 막힌 만큼
V, F, k = [], [], 0
for o in O.values(): V += [o.matrix_world @ v.co for v in o.data.vertices]; F += [[i + k for i in p.vertices] for p in o.data.polygons]; k = len(V)
V += [Vector((x, y, 0)) for x, y in ((-30, -30), (30, -30), (30, 30), (-30, 30))]; F.append([k, k + 1, k + 2, k + 3]); T = BVHTree.FromPolygons(V, F); R = np.random.default_rng(3).normal(size=(56, 3)); R /= np.linalg.norm(R, axis=1)[:, None]
for n, o in O.items():
    me = o.data; ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); M = o.matrix_world; ao = []
    for v in me.vertices:
        p, q = M @ v.co, np.array((M.to_3x3() @ v.normal).normalized()); hit = tot = 0
        for r in R:
            c = float(r @ q)
            if c < .08: continue
            tot += c; h = T.ray_cast(p + Vector(q) * .02, Vector(r), 1.6)[3]
            if h is not None: hit += c * (1 - h / 1.6) ** .6
        ao.append(1 - .72 * hit / max(tot, 1e-6))
    for f in me.polygons:
        m = me.materials[f.material_index]; c = np.array(m.diffuse_color[:3])
        flat = n == '몸통' and m.name == '크림' and abs(f.normal.y) > .9 and f.center.y < .2      # 넓은 앞판은 점이 테두리에만 있어 통째로 어두워지므로 그늘을 넣지 않음
        for l in f.loop_indices: a = 1 if n == bulbs[0] or flat else ao[me.loops[l].vertex_index]; ca.data[l].color = (*(c * (a ** np.array([.9, 1.05, 1.0]))), 1)
G = {}
for n in ('matte', 'gold', 'red', 'bulb'): G[n] = bpy.data.materials.new(n)
for n, o in O.items():
    kind = [{'금': 'gold', '빨강': 'red', '전구': 'bulb'}.get(m.name, 'matte') for m in o.data.materials]; idx = [kind[f.material_index] for f in o.data.polygons]; o.data.materials.clear(); ks = list(dict.fromkeys(idx)); [o.data.materials.append(G[q]) for q in ks]; o.data.polygons.foreach_set('material_index', [ks.index(q) for q in idx])
for n in ('큰 원통', '작은 원통'): bpy.data.objects.remove(O.pop(n))
body = [o for n, o in O.items() if n not in MOVE]
for o in bpy.data.objects: o.select_set(o in body)
bpy.context.view_layer.objects.active = O['몸통']; bpy.ops.object.join(); O['몸통'].name = 'Body'
for n, e in MOVE.items(): O[n].name = e
for o in list(bpy.data.objects):
    if o.type != 'MESH': bpy.data.objects.remove(o)
for o in bpy.data.objects: o.select_set(True)
bpy.context.scene['bulbs'] = json.dumps(at)
bpy.ops.export_scene.gltf(filepath=raw, export_format='GLB', export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_yup=True, export_extras=True)
N = 0
for o in bpy.data.objects: o.data.calc_loop_triangles(); N += len(o.data.loop_triangles) * (len(at) if o.name == 'Bulb' else 1)
print('삼각형(전구 26개 포함)', N); subprocess.run(['node', str(H.parent / 'pack.mjs'), raw], check=True)
