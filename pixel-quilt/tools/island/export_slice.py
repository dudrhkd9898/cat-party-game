# 냥봉섬: 시험 화면(pixel-quilt/island-slice.html)에 쓸 지형을 게임용 모델(glb)로 내보낸다.
# 섬 모양은 그대로 두고(파일을 고치지 않음), 점마다 색 입히기에 쓸 값만 계산해서 함께 보낸다.
# 실행: python3 export_slice.py [결과.blend]      (기본 art/island/groove_fold_v8.blend)
#   NAME=island-slice-round python3 export_slice.py art/island/round_test_v2.blend  → 모양만 다른 비교용 지형(glb 만 만듦)
#   → pixel-quilt/public/island/island-slice.glb   물체: Island(섬), Waterfall(물길), FaceHoles·Stone(산 얼굴), CatProp(크기 비교용 임시 고양이)
#   → pixel-quilt/public/island/island-slice.json  표면 색 규칙 값(surface_rule.py 의 P·COL 그대로), 해 방향, 구간 자리
#   → pixel-quilt/public/island/island-shore.png   물가까지 거리 지도(바다의 얕은 물 띠·물거품용)
# 점마다 보내는 값(면 방향은 보내지 않음: 화면 쪽에서 면마다 다시 계산)
#   첫째 UV: u = 민물(폭포·물길)까지 거리 / FRESH_MAX   → 풀이 자라는 곳을 정하는 규칙에 씀
#            v = 세로 틈 정도 0~1(CREV)                   → 홈 바닥은 해가 비쳐도 항상 그늘로 칠함
#   둘째 UV: u = 둘레 가림 0~1(AO: 벽 밑·구석)            v = 홈 선 1 / 어깨 선 0.5 / 그 밖 0 / 둥글게 다시 빚은 돌의 면 2(round_test_v1·v2.py 가 면에 표시)
#            / 홈이 윗면을 파고든 자리의 면 3(홈 선 기록 LINES 로 찾음: 화면의 '윗면 바위 테'가 덩어리 윗면으로 덮어 칠하는 곳)
import bpy, bmesh, math, os, sys, json
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import surface_rule, groove_lines
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
args = [a for a in sys.argv[1:] if not a.startswith('--')]
SRC = args[0] if args else os.path.join(ROOT, 'art', 'island', 'groove_fold_v8.blend')
OUT = os.path.join(ROOT, 'pixel-quilt', 'public', 'island'); os.makedirs(OUT, exist_ok=True)
LINES = os.environ.get('LINES') or os.path.join(ROOT, 'art', 'island', 'groove_fold_v8_lines.json')      # 홈 선 기록(없으면 윗면 홈 표시를 건너뜀)

FRESH_MAX = 50.0     # 민물까지 거리를 0~1로 줄일 때 나누는 값(m)
STEEP = surface_rule.P['STEEP']
CREV_R = 0.5         # 세로 틈: 이 거리 안에서 옆이 막힌 정도를 봄(m)
CREV_N = 33          # 세로 틈: 수평으로 쏘는 선 수(바깥쪽 ±80°)
AO_R = 0.8           # 둘레 가림: 이 거리 안에서 반구가 막힌 정도(m)
AO_N = 48

bpy.ops.wm.open_mainfile(filepath=SRC)
isl = bpy.data.objects['Island']; me = isl.data
bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table()
bvh = BVHTree.FromBMesh(bm)
fresh_l = bm.verts.layers.float.get('fresh')
if fresh_l is None: raise SystemExit('fresh 값이 없음: surface_rule.apply 를 먼저 돌린 파일이어야 함')

# ---------- 세로 틈 정도: 벽 면의 바깥쪽(수평)으로 부채꼴로 선을 쏴서, 가까이에서 막히는 만큼 ----------
ang = [math.radians(-80 + 160 * i / (CREV_N - 1)) for i in range(CREV_N)]
crev = np.zeros(len(bm.verts)); ao = np.zeros(len(bm.verts))
up = Vector((0, 0, 1))
# 반구 방향(코사인 가중, 고정된 무늬): 모든 점이 같은 방향 묶음을 써서 값이 고르게
hemi = []
for i in range(AO_N):
    u1 = (i + 0.5) / AO_N; u2 = (i * 0.61803398875) % 1.0
    r = math.sqrt(u1); t = 2 * math.pi * u2
    hemi.append((r * math.cos(t), r * math.sin(t), math.sqrt(max(0.0, 1 - u1))))
for v in bm.verts:
    walls = [f for f in v.link_faces if f.normal.z < STEEP]
    nsum = Vector((0, 0, 0))
    for f in v.link_faces: nsum += f.normal * f.calc_area()
    # 둘레 가림(반구)
    if nsum.length > 1e-9:
        n = nsum.normalized(); t1 = n.orthogonal().normalized(); t2 = n.cross(t1)
        o = v.co + n * 0.03; hit = 0
        for (a, b, c) in hemi:
            d = t1 * a + t2 * b + n * c
            if bvh.ray_cast(o, d, AO_R)[0] is not None: hit += 1
        ao[v.index] = hit / AO_N
    if not walls: continue
    h = Vector((0, 0, 0))
    for f in walls: h += f.normal * f.calc_area()
    h.z = 0
    if h.length < 1e-6: continue
    h.normalize(); side = Vector((-h.y, h.x, 0))
    zs = [w.co.z for f in walls for w in f.verts]; z0, z1 = min(zs), max(zs)
    z = v.co.z if z1 - z0 < 0.12 else min(max(v.co.z, z0 + 0.05), z1 - 0.05)     # 벽 발치·꼭대기 점은 벽 안쪽 높이에서 잼
    o = Vector((v.co.x, v.co.y, z)) + h * 0.02; s = 0.0
    for a in ang:
        d = h * math.cos(a) + side * math.sin(a)
        r = bvh.ray_cast(o, d, CREV_R)
        if r[0] is not None: s += 1.0 - r[3] / CREV_R
    crev[v.index] = min(1.0, 2.0 * s / CREV_N)

# ---------- 홈 선·어깨 선 표시 ----------
flag = np.zeros(len(bm.verts))
gi = {g.name: g.index for g in isl.vertex_groups}
for v in me.vertices:
    for g in v.groups:
        if g.group == gi.get('홈 선'): flag[v.index] = 1.0
        elif g.group == gi.get('어깨 선') and flag[v.index] < 0.5: flag[v.index] = 0.5

# ---------- UV 자리에 싣기(내보낼 때 v가 뒤집히므로 미리 1 - 값) ----------
uv1 = bm.loops.layers.uv.new('data'); uv2 = bm.loops.layers.uv.new('data2')
st = bm.faces.layers.int.get('stone')
notch = groove_lines.notch_faces(bm, LINES, STEEP) if os.path.exists(LINES) else set()      # 홈이 윗면을 파고든 자리의 면
stone_groove = []
for f in bm.faces:
    stf = st is not None and f[st]
    for l in f.loops:
        i = l.vert.index; c = crev[i]
        # 다시 빚은 돌의 면: 홈 선 위의 점만 틈으로 친다. 윗테·발치 테의 점은 돌이 앞으로 불룩해지면서 '바로 앞이 막힌 것'으로 잘못 재어져
        #   돌 윗부분에 두꺼운 그늘 띠가 생겼다(재는 자리가 불룩한 면 안쪽으로 들어감). 앞판의 점은 원래 0에 가깝다.
        if stf:
            if flag[i] > 0.99: stone_groove.append(c)
            else: c = 0.0
        l[uv1].uv = (min(1.0, l.vert[fresh_l] / FRESH_MAX), 1.0 - c)
        l[uv2].uv = (ao[i], 1.0 - (2.0 if stf else 3.0 if f in notch else flag[i]))      # 다시 빚은 돌 면은 2, 윗면 홈 자리의 면은 3(면 전체가 같은 값)
if stone_groove: print('다시 빚은 돌: 홈 선 위 점의 틈 정도 최소 %.2f · 가운데 %.2f · 최대 %.2f (%d개)' % (min(stone_groove), float(np.median(stone_groove)), max(stone_groove), len(stone_groove)))
print('윗면 홈 자리의 면', len(notch), '개')
dl = bm.verts.layers.deform.active
if dl is not None: bm.verts.layers.deform.remove(dl)      # 점 묶음(홈 선·어깨 선)은 위에서 값으로 옮겼으니 뺌
out_me = bpy.data.meshes.new('IslandSlice'); bm.to_mesh(out_me); bm.free()
exp = bpy.data.objects.new('IslandSlice', out_me); bpy.context.scene.collection.objects.link(exp)

# ---------- 내보내기 ----------
names = ['Waterfall', 'FaceHoles', 'Stone']
# 크기 비교용 임시 고양이(해변 클로즈업에서 쓰던 덩어리 고양이 하나): 발밑 가운데를 원점으로 옮겨서 보냄. 세울 자리는 화면 쪽에서 정함
cat = bpy.data.objects.get('Cat')
if cat is not None:
    cm = cat.data.copy(); cm.transform(cat.matrix_world)
    zs = [v.co.z for v in cm.vertices]; xs = [v.co.x for v in cm.vertices]; ys = [v.co.y for v in cm.vertices]
    off = Vector(((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, min(zs)))
    for v in cm.vertices: v.co -= off
    co = bpy.data.objects.new('CatProp', cm); bpy.context.scene.collection.objects.link(co); names.append('CatProp')
    print('임시 고양이 크기', round(max(xs) - min(xs), 2), round(max(ys) - min(ys), 2), round(max(zs) - min(zs), 2))
for o in bpy.data.objects: o.select_set(False)
isl.name = 'Island_src'; exp.name = 'Island'
for o in [exp] + [bpy.data.objects[n] for n in names]:
    o.hide_set(False); o.hide_viewport = False; o.select_set(True)
NAME = os.environ.get('NAME', 'island-slice')
glb = os.path.join(OUT, NAME + '.glb')
bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_yup=True, export_apply=False,
                          export_normals=False, export_texcoords=True, export_materials='NONE', export_animations=False,
                          export_cameras=False, export_lights=False, export_extras=False)

if NAME != 'island-slice':                                  # 비교용 지형: 물가 지도·규칙 값은 기본 것과 같이 씀
    print('내보냄', glb, os.path.getsize(glb) // 1024, 'KB'); sys.exit(0)

# ---------- 물가까지 거리 지도(바다의 얕은 물 띠·물거품용) ----------
# 위에서 내려다본 격자(SHORE_CELL/2 간격)로 땅 높이를 재서 바다 높이보다 높은 곳 = 땅. 칸마다 물가까지 거리(바다 쪽 +, 땅 쪽 -)를
# 흑백 그림으로 저장한다(밝기 0~255 = SHORE_MIN~SHORE_MAX m). 그림 위쪽 = 섬 안쪽(y 큰 쪽).
from scipy.ndimage import distance_transform_edt as edt
from PIL import Image
SEA_Z = 0.1; SHORE_CELL = 0.1; SHORE_MIN, SHORE_MAX = -0.5, 3.5
SX0, SX1, SY0, SY1 = -45.0, 45.0, -33.0, 30.0
fine = SHORE_CELL / 2; nx = int(round((SX1 - SX0) / fine)); ny = int(round((SY1 - SY0) / fine))
src_bm = bmesh.new(); src_bm.from_mesh(me); top_bvh = BVHTree.FromBMesh(src_bm)
land = np.zeros((ny, nx), dtype=bool); down = Vector((0, 0, -1))
for j in range(ny):
    y = SY0 + (j + 0.5) * fine
    for i in range(nx):
        hit = top_bvh.ray_cast(Vector((SX0 + (i + 0.5) * fine, y, 60.0)), down, 80.0)
        land[j, i] = hit[0] is not None and hit[0].z > SEA_Z
src_bm.free()
sd = np.where(land, -(edt(land) - 0.5), edt(~land) - 0.5) * fine
sd = sd.reshape(ny // 2, 2, nx // 2, 2).mean(axis=(1, 3))            # 반으로 줄이며 평균 → 칸보다 고운 자리
img = np.clip((sd - SHORE_MIN) / (SHORE_MAX - SHORE_MIN), 0, 1) * 255
Image.fromarray(img[::-1].round().astype(np.uint8), 'L').save(os.path.join(OUT, 'island-shore.png'), optimize=True)
shore_meta = dict(file='island-shore.png', x0=SX0, x1=SX1, y0=SY0, y1=SY1, min=SHORE_MIN, max=SHORE_MAX, seaZ=SEA_Z)

# ---------- 화면 쪽이 함께 읽는 값 ----------
sun = bpy.data.objects.get('Sun'); to_sun = None
if sun is not None:
    d = sun.matrix_world.to_quaternion() @ Vector((0, 0, 1)); to_sun = [round(d.x, 4), round(d.y, 4), round(d.z, 4)]
views = []
vp = os.path.splitext(SRC)[0] + '_views.json'
if os.path.exists(vp):
    for nm, c, zt in json.load(open(vp)): views.append(dict(name=nm, x=round(c[0], 2), y=round(c[1], 2), top=round(zt, 2)))
meta = dict(src=os.path.basename(SRC), freshMax=FRESH_MAX, P=surface_rule.P, COL=surface_rule.COL, toSun=to_sun, segs=views, shore=shore_meta,
            note='좌표는 Blender 기준(x 오른쪽, y 안쪽, z 위). 화면(three.js)에서는 (x, z, -y)')
json.dump(meta, open(os.path.join(OUT, 'island-slice.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('내보냄', glb, os.path.getsize(glb) // 1024, 'KB')
print('세로 틈 정도: 0.2 넘는 점', int((crev > 0.2).sum()), '· 0.5 넘는 점', int((crev > 0.5).sum()), '/', len(crev))
print('둘레 가림: 평균', round(float(ao.mean()), 3), '· 0.3 넘는 점', int((ao > 0.3).sum()))
