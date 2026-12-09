# 냥봉섬 지형 손보기 1차 (2026-12-09 사용자 요청): 기둥을 붙이지 않고 섬 지형 자체를 깎는다.
#  1. 면 수를 줄여 조금 더 각지게(확정된 얼굴이 있는 머리 쪽은 그대로)
#  2. 벽면에 진짜 홈을 판다(V자, 각지게, 간격 불규칙, 벽 선이 움푹 들어간 곳은 반드시)
#  3. 벽 윗모서리를 각지게 깎는다(구간마다 각도·깊이 조금씩 다름)
#  4. 윗모서리와 홈 모서리가 만나는 곳을 조금, 불규칙한 방향으로 깎는다
# 2~4는 첫 선반 벽 한 구간(X0~X1)에만 시험. beach_v1.blend 를 열어 art/island/terrain_cut_v1.blend 로 저장(원본은 고치지 않음).
# 실행: python3 terrain_cut_v1.py (pip bpy 5.3, contourpy)
import bpy, bmesh, math, os, random, sys
import numpy as np
from contourpy import contour_generator
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import surface_rule
ART = os.path.join(HERE, '..', '..', '..', 'art', 'island')
random.seed(21)

# ---- 손볼 값 ----
ANGLE = 16                       # 이 각도보다 덜 꺾인 이웃 면은 한 장으로 합침(클수록 더 각짐)
X0, X1, Y0, Y1 = -7.6, -0.9, 0.4, 5.2   # 시험 구간(왼쪽 길 L1 바위 ~ 폭포 왼쪽, 첫 선반 벽)
LEVEL = 1.5
GAP = (0.55, 1.5)                # 홈 사이 간격(불규칙)
G_W = (0.22, 0.5)                # 홈 입구 폭
G_D = (0.25, 0.55)               # 홈 깊이
CHAMFER = (0.10, 0.22)           # 윗모서리 깎는 깊이
CHIP = (0.07, 0.15)              # 모서리가 만나는 곳 깎는 깊이

bpy.ops.wm.open_mainfile(filepath=os.path.join(ART, 'beach_v1.blend'))
sc = bpy.context.scene
isl = bpy.data.objects['Island']; me = isl.data
bpy.context.view_layer.objects.active = isl

# ---- 1. 면 줄이기: 얼굴(FaceHoles) 아래 2m 보다 낮은 곳만 ----
ZHEAD = min((bpy.data.objects['FaceHoles'].matrix_world @ v.co).z for v in bpy.data.objects['FaceHoles'].data.vertices) - 2.0
n_head = sum(1 for v in me.vertices if v.co.z > ZHEAD)
# 거의 같은 방향인 이웃 면들을 한 장으로 합쳐 큰 평면으로(각이 ANGLE 보다 작게 꺾인 곳은 편다) → 잔면이 줄고 꺾인 곳만 남아 각져 보임
bm = bmesh.new(); bm.from_mesh(me)
body_f = [f for f in bm.faces if all(v.co.z <= ZHEAD - 0.5 for v in f.verts)]
body_v = list({v for f in body_f for v in f.verts})
bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(ANGLE), verts=body_v, edges=list({e for f in body_f for e in f.edges}), delimit={'NORMAL'})
bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
bm.to_mesh(me); bm.free(); me.update()
print('HEAD verts', n_head, '→', sum(1 for v in me.vertices if v.co.z > ZHEAD), '| faces', len(me.polygons), '| head from z', round(ZHEAD, 2))

bvh = BVHTree.FromObject(isl, bpy.context.evaluated_depsgraph_get())
def ground(x, y):
    h = bvh.ray_cast(Vector((x, y, 60)), Vector((0, 0, -1)))
    return h[0].z if h[0] is not None else 0.0

# ---- 벽이 지나는 선(등고선) ----
ST = 0.05
xs = np.arange(X0 - 0.5, X1 + 0.5, ST); ys = np.arange(Y0, Y1, ST)
Z = np.array([[ground(x, y) for x in xs] for y in ys])
line = max((l for l in contour_generator(xs, ys, Z).lines(LEVEL)), key=len)
line = line[(line[:, 0] > X0) & (line[:, 0] < X1)]
if line[0, 0] > line[-1, 0]: line = line[::-1]
k = 9; pad = np.pad(line, ((k // 2, k // 2), (0, 0)), mode='edge')
line = np.stack([np.convolve(pad[:, i], np.ones(k) / k, mode='valid') for i in (0, 1)], axis=1)
seg = np.linalg.norm(np.diff(line, axis=0), axis=1); cum = np.concatenate([[0], np.cumsum(seg)]); LEN = cum[-1]
def at(s, span=6):
    s = min(max(s, 0), LEN - 1e-4); i = max(int(np.searchsorted(cum, s)) - 1, 0)
    t = (s - cum[i]) / max(seg[i], 1e-6); p = line[i] * (1 - t) + line[i + 1] * t
    a = line[max(i - span, 0)]; b = line[min(i + span + 1, len(line) - 1)]
    tan = Vector((b[0] - a[0], b[1] - a[1], 0)).normalized(); nor = Vector((tan.y, -tan.x, 0))
    Pp = Vector((p[0], p[1], 0))
    if ground(*(Pp + nor * 0.5).xy) > ground(*(Pp - nor * 0.5).xy): nor = -nor
    return Pp, tan, nor
def wall(s):
    """벽의 발치·윗모서리: (발치 점, 윗모서리 점) — 선에서 바깥/안으로 걸어가며 땅이 평평해지는 곳을 찾음"""
    Pp, tan, nor = at(s)
    # 바깥·안으로 4cm씩 걸으며 땅이 평평해지는(4cm에 2cm도 안 변하는) 첫 곳 = 발치·윗모서리. 아래 단까지 넘어가지 않게 0.7m 안에서만
    def walk(sign):
        prev = ground(*Pp.xy)
        for d in np.arange(0.04, 0.7, 0.04):
            z = ground(*(Pp + nor * d * sign).xy)
            if abs(z - prev) < 0.02: return d - 0.04, prev
            prev = z
        return 0.66, prev
    df, lo = walk(1); dt, hi = walk(-1)
    return Pp + nor * df + Vector((0, 0, lo)), Pp - nor * dt + Vector((0, 0, hi)), tan, nor

# ---- 2. 홈 자리: 움푹 들어간 곳(벽 선이 바깥쪽으로 휘는 곳 = 안으로 패인 곡선)은 반드시 + 나머지는 불규칙 간격 ----
def concave(s):
    _, t1, n1 = at(s - 0.35, 3); _, t2, _ = at(s + 0.35, 3); _, _, n = at(s)
    return (t2 - t1).dot(n)          # +면 벽 선이 바깥쪽으로 휨 → 안으로 움푹
ss = np.arange(0.4, LEN - 0.4, 0.1); cv = np.array([concave(s) for s in ss])
must = [ss[i] for i in range(1, len(ss) - 1) if cv[i] > 0.22 and cv[i] >= cv[i - 1] and cv[i] > cv[i + 1]]
grooves = []
for s in must:
    if all(abs(s - g) > 0.45 for g in grooves): grooves.append(float(s))
s = random.uniform(0.3, 0.8)
while s < LEN - 0.3:
    if all(abs(s - g) > 0.5 for g in grooves): grooves.append(s)
    s += random.uniform(*GAP)
grooves.sort()
print('wall', round(LEN, 1), 'm | 움푹 들어간 곳', [round(x, 1) for x in must], '| 홈', len(grooves))

cb = bmesh.new()
def prism(pts_bottom, pts_top):
    """아래·위 다각형(같은 점 수)을 이어 붙인 덩어리"""
    vb = [cb.verts.new(p) for p in pts_bottom]; vt = [cb.verts.new(p) for p in pts_top]; n = len(vb)
    cb.faces.new(vb[::-1]); cb.faces.new(vt)
    for i in range(n): cb.faces.new((vb[i], vb[(i + 1) % n], vt[(i + 1) % n], vt[i]))
def cube(center, ax, half):
    """축 3개(ax)와 반 크기(half)로 놓는 상자"""
    c = Vector(center); pts = []
    for sz in (-1, 1):
        ring = [c + ax[0] * half[0] * sx + ax[1] * half[1] * sy + ax[2] * half[2] * sz for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        pts.append(ring)
    prism(pts[0], pts[1])
UP = Vector((0, 0, 1))

mouths = []     # 홈 입구의 윗모서리 양 끝(4번에서 깎을 자리)
for g in grooves:
    foot, top, tan, nor = wall(g)
    w = random.uniform(*G_W); dep = random.uniform(*G_D); skew = random.uniform(-0.35, 0.35) * w   # 꼭짓점을 한쪽으로 치우쳐 비대칭
    lean = random.uniform(-0.12, 0.12)                                                          # 홈이 살짝 기울어짐
    def tri(base, zoff, wk, side, d):
        # 입구 폭 wk 는 벽 표면에서의 폭(바깥쪽은 네모로 열어 둠), 안쪽으로 V자
        b = base + UP * zoff + tan * side
        return [b + nor * 1.0 - tan * wk / 2, b + nor * 1.0 + tan * wk / 2, b + nor * 0.04 + tan * wk / 2, b - nor * d + tan * skew, b + nor * 0.04 - tan * wk / 2]
    # 바닥은 발치 높이에서 끝냄(아래 땅은 파지 않음), 아래로 갈수록 얕고 좁게
    prism(tri(foot, 0.06, w * random.uniform(0.6, 0.9), -lean, dep * 0.6), tri(top, 0.5, w, lean, dep))
    mouths += [(top + tan * (lean - w / 2), tan, nor, -1), (top + tan * (lean + w / 2), tan, nor, 1)]

# ---- 3. 윗모서리 깎기: 홈 사이 구간을 0.5~0.9m 조각으로 나눠 조각마다 다른 각도·깊이로(곧은 면 = 각진 느낌) ----
cuts = [0.0] + grooves + [LEN]
for a, b in zip(cuts[:-1], cuts[1:]):
    n = max(1, round((b - a) / random.uniform(0.55, 0.9)))
    for i in range(n):
        s0 = a + (b - a) * i / n; s1 = a + (b - a) * (i + 1) / n
        _, t0, tan, nor = wall((s0 + s1) / 2)
        _, p0, _, _ = wall(s0); _, p1, _, _ = wall(s1)
        along = (p1 - p0); along.z = 0
        if along.length < 0.15: continue
        tdir = along.normalized(); ndir = Vector((tdir.y, -tdir.x, 0))
        if ndir.dot(nor) < 0: ndir = -ndir
        ang = math.radians(random.uniform(32, 58)); pn = (ndir * math.cos(ang) + UP * math.sin(ang)).normalized()   # 깎는 면이 보는 방향
        dcut = random.uniform(*CHAMFER)
        corner = (p0 + p1) / 2; corner.z = max(p0.z, p1.z)
        ax3 = tdir.cross(pn).normalized()
        cube(corner - pn * dcut + pn * 0.45, (tdir, ax3, pn), (along.length / 2 + 0.03, 0.9, 0.45))

# ---- 4. 윗모서리와 홈 모서리가 만나는 곳: 작은 상자로 조금, 방향은 제각각 ----
for p, tan, nor, side in mouths:
    if random.random() < 0.15: continue                       # 가끔은 그대로 둠
    d = (nor * random.uniform(0.3, 1.0) + UP * random.uniform(0.4, 1.0) + tan * side * random.uniform(-0.2, 0.9)).normalized()
    a1 = d.cross(Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-1, 1)))).normalized(); a2 = d.cross(a1)
    chip = random.uniform(*CHIP)
    cube(p + d * (0.3 - chip) - nor * 0.05, (a1, a2, d), (0.3, 0.3, 0.3))

bmesh.ops.recalc_face_normals(cb, faces=cb.faces[:])
cm = bpy.data.meshes.new('cutters'); cb.to_mesh(cm); cb.free()
cut = bpy.data.objects.new('Cutters_v1', cm); sc.collection.objects.link(cut)
nf0 = len(me.polygons)
bo = isl.modifiers.new('cut', 'BOOLEAN'); bo.operation = 'DIFFERENCE'; bo.object = cut; bo.solver = 'EXACT'; bo.use_self = True
bpy.ops.object.modifier_apply(modifier='cut')
cut.hide_render = True; cut.hide_viewport = True             # 깎는 틀은 파일에 남겨 둠(어디를 팠는지 확인용)
for p in me.polygons: p.use_smooth = False
print('faces', nf0, '→', len(me.polygons))

surface_rule.apply(isl)

# ---- 소품·나무는 렌더에서 숨기고 그림 뽑기 ----
KEEP = {'Island', 'Sea', 'Waterfall', 'FaceHoles', 'Stone'}
for o in bpy.data.objects:
    if o.type == 'MESH' and o.name not in KEEP: o.hide_render = True; o.hide_viewport = True
cam = sc.camera; sc.cycles.samples = 48
fwd = Vector((0, math.sin(math.radians(60)), -math.cos(math.radians(60))))
def shot(name, loc, scale):
    cam.location = loc; cam.data.ortho_scale = scale
    sc.render.filepath = os.path.join(ART, name); bpy.ops.render.render(write_still=True)
beach = cam.location.copy()
shot('terrain_cut_v1_close_raw.png', Vector(((X0 + X1) / 2, 2.6, 1.6)) - fwd * 120, 8.5)
shot('terrain_cut_v1_beach_raw.png', beach, 20)
shot('terrain_cut_v1_mid_raw.png', Vector((0, 6.0, 7.5)) - fwd * 120, 34)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART, 'terrain_cut_v1.blend'))
