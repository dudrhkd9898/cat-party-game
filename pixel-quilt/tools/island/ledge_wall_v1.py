# 냥봉섬 돌 띠 벽 1차 (2026-12-09): 참고 영상(강둑)의 절벽 모양대로 첫 선반 벽 한 구간을 다시 세운다.
#  영상 분석: 물가 선을 따라 한 줄로 이어진 돌 띠 / 세로 V자 홈이 불규칙한 폭의 칸으로 나눔 / 칸 앞면은 평평한 면 1~3장 /
#            위에서 보면 칸마다 바깥으로 볼록, 홈에서 안으로 들어감 / 칸마다 앞 윗모서리가 비스듬히 깎여 밝은 띠 / 칸 높이 조금씩 다름.
#  만드는 순서: ① 선반 가장자리 선을 불규칙하게 나눔(안으로 휘는 곳은 반드시) ② 칸마다 볼록한 꺾은선 + 나눈 자리는 V자로 들임
#             ③ 그 윤곽을 발치까지 곧게 내림, 윗면은 선반 높이 ④ 칸마다 윗모서리를 다르게 깎음 → 섬과 겹쳐 놓음(물체 LedgeWall_v1).
# beach_v1.blend 를 열어 art/island/ledge_wall_v1.blend 로 저장(원본은 고치지 않음). 실행: python3 ledge_wall_v1.py (bpy 5.3, contourpy, shapely)
import bpy, bmesh, math, os, random, sys
import numpy as np
from contourpy import contour_generator
from shapely.geometry import LineString, Point
from mathutils import Vector
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import surface_rule
ART = os.path.join(HERE, '..', '..', '..', 'art', 'island')
random.seed(int(os.environ.get('SEED', 5)))

# ---- 손볼 값 ----
X0, X1, Y0, Y1 = -7.6, -0.9, 0.4, 5.2   # 시험 구간(첫 선반 벽)
LEVEL = 1.25                     # 벽 앞면이 서는 선(벽 발치 가까이의 등고선)
CELL = (0.5, 1.4)                # 칸 폭(불규칙)
NOTCH_D = (0.16, 0.34)           # 홈 깊이(안으로)
NOTCH_W = (0.05, 0.12)           # 홈 입구 반폭
BULGE = (0.04, 0.16)             # 칸이 바깥으로 볼록한 정도
CHAMFER = (0.09, 0.2)            # 윗모서리 깎는 높이
LOWER = 0.25                     # 칸이 조금 낮을 확률

bpy.ops.wm.open_mainfile(filepath=os.path.join(ART, 'beach_v1.blend'))
sc = bpy.context.scene
isl = bpy.data.objects['Island']; me = isl.data
bpy.context.view_layer.objects.active = isl
bvh = BVHTree.FromObject(isl, bpy.context.evaluated_depsgraph_get())
def ground(x, y):
    h = bvh.ray_cast(Vector((x, y, 60)), Vector((0, 0, -1)))
    return h[0].z if h[0] is not None else 0.0

# ---- 벽 선: 등고선을 넉넉히 펴서(이동 평균 0.75m) 큰 흐름만 남김. 잔굴곡은 칸이 새로 만든다 ----
ST = 0.05
xs = np.arange(X0 - 0.5, X1 + 0.5, ST); ys = np.arange(Y0, Y1, ST)
Z = np.array([[ground(x, y) for x in xs] for y in ys])
line = max((l for l in contour_generator(xs, ys, Z).lines(LEVEL)), key=len)
line = line[(line[:, 0] > X0) & (line[:, 0] < X1)]
if line[0, 0] > line[-1, 0]: line = line[::-1]
k = 15; pad = np.pad(line, ((k // 2, k // 2), (0, 0)), mode='edge')
line = np.stack([np.convolve(pad[:, i], np.ones(k) / k, mode='valid') for i in (0, 1)], axis=1)
seg = np.linalg.norm(np.diff(line, axis=0), axis=1); cum = np.concatenate([[0], np.cumsum(seg)]); LEN = cum[-1]
def at(s, span=8):
    s = min(max(s, 0), LEN - 1e-4); i = max(int(np.searchsorted(cum, s)) - 1, 0)
    t = (s - cum[i]) / max(seg[i], 1e-6); p = line[i] * (1 - t) + line[i + 1] * t
    a = line[max(i - span, 0)]; b = line[min(i + span + 1, len(line) - 1)]
    tan = Vector((b[0] - a[0], b[1] - a[1], 0)).normalized(); nor = Vector((tan.y, -tan.x, 0))
    Pp = Vector((p[0], p[1], 0))
    if ground(*(Pp + nor * 0.6).xy) > ground(*(Pp - nor * 0.6).xy): nor = -nor
    return Pp, tan, nor                     # nor = 바깥(낮은 쪽)
smp = np.arange(0.2, LEN, 0.4)
HF = float(np.median([ground(*(at(s)[0] - at(s)[2] * 1.0).xy) for s in smp]))     # 선반 높이(한 값)
FOOT = float(np.median([ground(*(at(s)[0] + at(s)[2] * 0.45).xy) for s in smp]))  # 발치 높이
print('wall', round(LEN, 1), 'm | 선반 높이', round(HF, 2), '| 발치', round(FOOT, 2))

# ---- ① 나누는 자리: 안으로 휘는 곳은 반드시 + 불규칙 간격 ----
def concave(s):
    _, t1, _ = at(s - 0.4, 4); _, t2, _ = at(s + 0.4, 4); return (t2 - t1).dot(at(s)[2])
ss = np.arange(0.5, LEN - 0.5, 0.1); cv = np.array([concave(s) for s in ss])
must = [float(ss[i]) for i in range(1, len(ss) - 1) if cv[i] > 0.2 and cv[i] >= cv[i - 1] and cv[i] > cv[i + 1]]
cuts = [0.0]
while True:
    nxt = cuts[-1] + random.uniform(*CELL)
    m = [x for x in must if cuts[-1] + 0.35 < x < nxt + 0.3]
    if m: nxt = m[0]
    if nxt > LEN - 0.45: break
    cuts.append(nxt)
cuts.append(LEN)
print('안으로 휘는 곳', [round(x, 1) for x in must], '| 칸', len(cuts) - 1, [round(b - a, 2) for a, b in zip(cuts[:-1], cuts[1:])])

# ---- ②~④ 칸 만들기 ----
bm = bmesh.new(); UP = Vector((0, 0, 1))
def P(s, out): p, _, n = at(s); return p + n * out
STEP3 = os.environ.get('STEP3') == '1'        # 1이면 ③까지만(윗모서리 깎기·높이 차 없이 한 덩어리 벽) → 사용자가 Blender에서 이어서 다듬음
NAME = 'ledge_wall_step3' if STEP3 else 'ledge_wall_v1'
OUT = []
notch = []                                   # 나눈 자리마다: (홈 꼭짓점, 반폭)
for i, c in enumerate(cuts):
    deep = random.uniform(*NOTCH_D) * (1.3 if any(abs(c - x) < 0.05 for x in must) else 1.0)   # 안으로 휘는 곳은 더 깊고 넓게
    w = random.uniform(*NOTCH_W) * (1.5 if any(abs(c - x) < 0.05 for x in must) else 1.0)
    notch.append((P(c + random.uniform(-0.04, 0.04), -deep), w))
BACK = 0.7                                   # 칸 뒤쪽(섬 안에 묻힘)
for i, (a, b) in enumerate(zip(cuts[:-1], cuts[1:])):
    (na, wa), (nb, wb) = notch[i], notch[i + 1]
    wid = b - a; push = random.uniform(0.1, 0.2) if random.random() < 0.18 else 0.0      # 가끔 한 칸이 더 튀어나옴
    nmid = 0 if wid < 0.65 else random.choice((0, 1, 1, 2))                               # 앞면 꺾임 수 → 면 1~3장
    ts = [0.0] + sorted(random.uniform(0.25, 0.75) for _ in range(nmid)) + [1.0]
    if nmid == 2 and ts[2] - ts[1] < 0.2: ts = [0.0, 0.5, 1.0]
    bul = random.uniform(*BULGE)
    front = []
    for t in ts:
        s = a + wa + (wid - wa - wb) * t
        o = push + (bul * random.uniform(0.7, 1.2) if 0 < t < 1 else random.uniform(0.0, 0.04))
        front.append((P(s, o), True))
    OUT += [na] + [p for p, _ in front]
    top = HF + 0.03 - (random.uniform(0.06, 0.2) if random.random() < LOWER else 0.0)   # 섬 윗면과 딱 겹치지 않게 3cm 위(합칠 때 구멍 방지)
    ring = [(na, False)] + front + [(nb, False), (P(b, -BACK), False), (P(a, -BACK), False)]
    cen = sum((p for p, _ in ring), Vector()) / len(ring)
    ch = random.uniform(*CHAMFER); kin = random.uniform(0.5, 0.95)                         # 깎는 높이·안쪽으로 들어가는 비율(각도)
    lo, mid, hi = [], [], []
    for j, (p, isfront) in enumerate(ring):
        _, _, n = at(a + wid * 0.5)
        cj = ch * random.uniform(0.75, 1.25) if isfront else 0.0                          # 앞 꼭짓점만 깎음(홈 쪽은 그대로 → 만나는 곳이 비스듬한 세모 면)
        if isfront and j in (1, len(front)) and random.random() < 0.6: cj *= random.uniform(1.3, 1.9)   # 홈 옆 모서리는 조금 더, 제각각
        ind = (cen - p); ind.z = 0; ind = ind.normalized() * 0.5 + (-n) * 0.5
        lo.append(bm.verts.new(p + (n * 0.05 if isfront else Vector()) + UP * (FOOT - 0.45)))   # 발치로 갈수록 살짝 넓게
        mid.append(bm.verts.new(p + UP * (top - cj)))
        hi.append(bm.verts.new(p + ind.normalized() * cj * kin + UP * top))
    n_ = len(ring)
    bm.faces.new(lo[::-1]); bm.faces.new(hi)
    for j in range(n_):
        j2 = (j + 1) % n_
        bm.faces.new((lo[j], lo[j2], mid[j2], mid[j]))
        if (mid[j].co - hi[j].co).length < 1e-6 and (mid[j2].co - hi[j2].co).length < 1e-6: continue
        bm.faces.new((mid[j], mid[j2], hi[j2], hi[j]))
if STEP3:                                    # 칸 조각 대신 윤곽 한 줄을 그대로 내린 한 덩어리(안쪽 면 없음)
    bm.clear(); OUT.append(notch[-1][0])
    ringp = OUT + [P(s_, -BACK) for s_ in np.arange(LEN, -0.01, -0.3)]   # 뒤쪽을 너무 깊이 잡으면 벽이 꺾이는 곳에서 윤곽이 꼬임
    lo = [bm.verts.new(p + UP * (FOOT - 0.45)) for p in ringp]; hi = [bm.verts.new(p + UP * (HF + 0.02)) for p in ringp]
    bm.faces.new(lo[::-1]); bm.faces.new(hi)
    for j in range(len(ringp)): bm.faces.new((lo[j], lo[(j + 1) % len(ringp)], hi[(j + 1) % len(ringp)], hi[j]))
    bp = []
else:
    bp = None
# 뒤 받침(칸 뒤 ~ 선반 안쪽, 윗면 = 선반 높이): 낮은 칸 뒤로 선반이 이어지게
if not STEP3:
    bp = [P(s, -BACK + 0.02) for s in np.arange(0, LEN + 0.01, 0.25)] + [P(s, -BACK - 0.9) for s in np.arange(LEN, -0.01, -0.25)]
    nb_ = len(bp) // 2
    lo = [bm.verts.new(p + UP * (FOOT - 0.45)) for p in bp]; hi = [bm.verts.new(p + UP * (HF + 0.015 if j < nb_ else HF - 0.25)) for j, p in enumerate(bp)]
    bm.faces.new(lo[::-1]); bm.faces.new(hi)
    for j in range(len(bp)): bm.faces.new((lo[j], lo[(j + 1) % len(bp)], hi[(j + 1) % len(bp)], hi[j]))
bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4], ngon_method='EAR_CLIP')   # 오목한 윗면은 삼각형으로 나눠야 제대로 그려짐
wm = bpy.data.meshes.new('LedgeWall'); bm.to_mesh(wm); bm.free()
wall = bpy.data.objects.new('LedgeWall_v1', wm)
if STEP3: wall.name = 'LedgeWall_step3'; sc.collection.objects.link(wall)

# ---- 선반을 벽 윗면 높이로 평평하게(가장자리에서 0.9m 안쪽까지는 HF, 1.7m에서 원래 높이로) ----
ls = LineString(line)
for v in me.vertices:
    if not (X0 - 0.3 < v.co.x < X1 + 0.3 and Y0 < v.co.y < Y1 + 1 and HF - 0.6 < v.co.z < HF + 0.5): continue
    s = ls.project(Point(v.co.x, v.co.y))
    if s < 0.15 or s > LEN - 0.15: continue
    p, _, n = at(s); d = (Vector((v.co.x, v.co.y, 0)) - p).dot(-n)       # 안쪽으로의 거리
    if d < -0.2: continue
    t = min(max((d - 0.9) / 0.8, 0), 1); t = t * t * (3 - 2 * t)
    v.co.z = HF * (1 - t) + v.co.z * t

# ---- 벽은 섬과 겹쳐 놓은 따로 물체로 둔다(불리언으로 합치면 윗면에 구멍이 생겨서). 뒤 받침 윗면이 뒤로 갈수록 섬 속으로 가라앉아 이음매가 안 보임 ----
for p in wm.polygons: p.use_smooth = False
surface_rule.apply(isl); surface_rule.apply(wall)

KEEP = {'Island', 'Sea', 'Waterfall', 'FaceHoles', 'Stone', 'LedgeWall_v1', 'LedgeWall_step3'}
for o in bpy.data.objects:
    if o.type == 'MESH' and o.name not in KEEP: o.hide_render = True; o.hide_viewport = True
cam = sc.camera; sc.cycles.samples = 48
fwd = Vector((0, math.sin(math.radians(60)), -math.cos(math.radians(60))))
def shot(name, loc, scale):
    cam.location = loc; cam.data.ortho_scale = scale
    sc.render.filepath = os.path.join(ART, name); bpy.ops.render.render(write_still=True)
beach = cam.location.copy()
shot(NAME + '_close_raw.png', Vector(((X0 + X1) / 2, 2.6, 1.6)) - fwd * 120, 8.5)
shot(NAME + '_beach_raw.png', beach, 20)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART, NAME + '.blend'))
