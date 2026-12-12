# 냥봉섬: 전에 만든 바위 100가지(tools/rocks/make_rocks.py → public/rocks/rocks-100.glb)에서 몇 개를 골라
# 섬 벽에 덧붙일 '바위 묶음'을 만든다(2026-12-12 사용자: 돌 100개짜리를 여기 벽에 넣는 건 어떨까).
#   - 고른 바위만 꺼낸다(100개 전부는 17MB·삼각형 32만 개라 너무 무거움).
#   - 모양은 그대로 두고 같은 평면 위의 잘게 나뉜 면만 합친다(원본은 점마다 색을 칠하려고 면을 잘게 나눠 둔 것. 섬에서는 색을 화면이 입히므로 필요 없음).
#   - 색·재질은 뺀다. 바위마다 밑면 가운데가 원점, 앞면이 Blender -Y(three.js +Z)인 것은 원본 그대로.
#   - 점마다 '움푹한 정도'(0 = 열린 곳 ~ 1 = 틈·금 속)를 재서 UV 의 첫 값에 적어 둔다: 화면이 틈을 어둡게 칠하는 데 씀
#     (둘레로 짧은 선을 여러 개 쏘아 제 몸에 막히는 비율. 재는 거리 CAV 는 바위 크기와 상관없이 짧게 → 큰 굴곡이 아니라 틈·금만 잡힘)
# 실행: python3 tools/island/rock_kit.py R042 R046 R077 R078 R079 R084 R088 R094 R096 R100   (이름 앞자리만. pip bpy 필요. 이 줄이 지금 쓰는 묶음)
#   → public/island/island-rockkit.glb, 크기·삼각형 수를 적은 public/island/island-rockkit.json
import bpy, bmesh, json, math, os, sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', '..', 'public', 'rocks', 'rocks-100.glb')
OUT = os.path.join(HERE, '..', '..', 'public', 'island', os.environ.get('NAME', 'island-rockkit'))
FLAT = float(os.environ.get('FLAT', 1.0))        # 이 각도(도)보다 덜 꺾인 이웃 면은 한 평면으로 보고 합침
CAV = float(os.environ.get('CAV', 0.09))         # 움푹한 정도를 잴 때 쏘는 선의 길이(m, 원본 크기 기준. 짧게: 좁은 틈·금만 잡히고 넓게 뜯긴 자리는 안 잡히게)
# 쏘는 방향: 면 방향을 가운데로 한 반구에 고르게 24개(가운데 쪽에 조금 더)
DIRS = []
for i in range(24):
    z = 0.12 + 0.86 * (i + 0.5) / 24; r = math.sqrt(1 - z * z); a = i * 2.399963
    DIRS.append((r * math.cos(a), r * math.sin(a), z))
want = [a for a in sys.argv[1:] if a.startswith('R')]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
info = {}
for ob in list(bpy.data.objects):
    key = ob.name.split('_')[0]
    if ob.type != 'MESH' or key not in want: bpy.data.objects.remove(ob, do_unlink=True); continue
    me = ob.data; before = sum(len(p.vertices) - 2 for p in me.polygons)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(FLAT), verts=bm.verts, edges=bm.edges, delimit=set())
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.normal_update(); tree = BVHTree.FromBMesh(bm); cav = {}
    for v in bm.verts:
        n = v.normal; a = Vector((1, 0, 0)) if abs(n.x) < 0.9 else Vector((0, 1, 0)); t1 = n.cross(a).normalized(); t2 = n.cross(t1); hit = 0
        for d in DIRS:
            if tree.ray_cast(v.co + n * 0.004, t1 * d[0] + t2 * d[1] + n * d[2], CAV)[0] is not None: hit += 1
        cav[v.index] = hit / len(DIRS)
    uv = bm.loops.layers.uv.new('cav')
    for f in bm.faces:
        for l in f.loops: l[uv].uv = (cav[l.vert.index], 0.0)
    bm.to_mesh(me); bm.free()
    for ca in list(me.color_attributes): me.color_attributes.remove(ca)
    me.materials.clear()
    ob.name = key; me.name = key; ob.location = (0, 0, 0)
    xs = [v.co for v in me.vertices]
    info[key] = dict(kind=ob.get('kind_ko', ''), tris=len(me.polygons), tris_before=before,
                     # 크기와 끝 자리(Blender 좌표: x 가로, y 앞뒤(앞 = -y), z 높이)
                     x=[round(min(p.x for p in xs), 3), round(max(p.x for p in xs), 3)],
                     y=[round(min(p.y for p in xs), 3), round(max(p.y for p in xs), 3)],
                     z=[round(min(p.z for p in xs), 3), round(max(p.z for p in xs), 3)])
missing = [w for w in want if w not in info]
if missing: raise SystemExit('없는 바위: %s' % missing)
for ob in bpy.data.objects: ob.select_set(ob.type == 'MESH')
bpy.ops.export_scene.gltf(filepath=OUT + '.glb', export_format='GLB', use_selection=True, export_materials='NONE', export_normals=False,
                          export_texcoords=True, export_yup=True, export_apply=True)
json.dump(info, open(OUT + '.json', 'w'), ensure_ascii=False, indent=0)
print('바위 %d개 · 삼각형 %d → %d · %d KB' % (len(info), sum(v['tris_before'] for v in info.values()), sum(v['tris'] for v in info.values()), os.path.getsize(OUT + '.glb') // 1024))
for k in sorted(info): print(' ', k, info[k]['kind'], info[k]['tris_before'], '→', info[k]['tris'])
