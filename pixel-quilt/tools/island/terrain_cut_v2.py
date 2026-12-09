# 냥봉섬 지형 손보기 2차 (2026-12-09 사용자 방식): 원래 지형을 그대로 쓴다.
#  ① 벽과 바닥이 만나는 위·아래 모서리를 조금 더 부드럽게(옆에서 볼 때 벽이 둥글어 보이게) — 시험 구간만
#  ② (끔: 사용자 결정으로 면 수는 줄이지 않음. RATIO 를 1보다 작게 주면 다시 켜짐)
#  ③ 벽을 폭 0.5~1.35m의 제각각인 칸으로 나누고(벽 선이 안으로 휘는 곳은 반드시) 칸 사이에 V자 홈을 위에서 발치까지 판다(좁은 홈 30~60°·깊이 20~30cm가 대부분, 넓은 홈 80~130°·5~10cm는 15%까지). 정면에서 보면 홈 가장자리가 )( 모양: 위·아래 15~20% 지점에서 110~130°로 꺾여 벌어짐
# beach_v1.blend 를 열어 art/island/terrain_cut_v2.blend 로 저장(원본은 고치지 않음). 실행: python3 terrain_cut_v2.py (bpy 5.3, contourpy, shapely)
import bpy, bmesh, math, os, random, sys
import numpy as np
from contourpy import contour_generator
from shapely.geometry import LineString, Point
from mathutils import Vector
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import surface_rule
ART = os.path.join(HERE, '..', '..', '..', 'art', 'island')
random.seed(int(os.environ.get('SEED', 3)))

# ---- 손볼 값 ----
X0, X1, Y0, Y1 = -7.6, -0.9, 0.4, 5.2   # 시험 구간(첫 선반 벽)
LEVEL = 1.5                      # 벽 가운데 높이
SMOOTH_N = int(os.environ.get('SMOOTH', 2))   # 모서리 부드럽게 하는 횟수(클수록 둥긂)
RATIO = float(os.environ.get('RATIO', 1.0))   # 면 수를 이만큼으로 줄임(작을수록 각짐)
CELL = (0.5, 1.35)               # 칸 폭(제각각)
V_NARROW = dict(ang=(30, 60), dep=(0.20, 0.30))    # 좁은 홈: 벌어진 각·깊이
V_WIDE = dict(ang=(80, 130), dep=(0.05, 0.10))     # 넓은 홈: 얕게
WIDE_MAX = 0.15                  # 넓은 홈 비율(최대)
BEND_AT = (0.15, 0.20)           # 홈 가장자리가 꺾이는 높이(위·아래에서 벽 높이의 이만큼)
BEND_ANG = (110, 130)            # 꺾이는 각(정면에서 볼 때 홈 가장자리가 )( 모양)

bpy.ops.wm.open_mainfile(filepath=os.path.join(ART, 'beach_v1.blend'))
sc = bpy.context.scene
isl = bpy.data.objects['Island']; me = isl.data
bpy.context.view_layer.objects.active = isl

def make_ground():
    bvh = BVHTree.FromObject(isl, bpy.context.evaluated_depsgraph_get())
    def g(x, y):
        h = bvh.ray_cast(Vector((x, y, 60)), Vector((0, 0, -1)))
        return h[0].z if h[0] is not None else 0.0
    return g
def wall_line(ground):
    ST = 0.05
    xs = np.arange(X0 - 0.5, X1 + 0.5, ST); ys = np.arange(Y0, Y1, ST)
    Z = np.array([[ground(x, y) for x in xs] for y in ys])
    line = max((l for l in contour_generator(xs, ys, Z).lines(LEVEL)), key=len)
    line = line[(line[:, 0] > X0) & (line[:, 0] < X1)]
    if line[0, 0] > line[-1, 0]: line = line[::-1]
    k = 9; pad = np.pad(line, ((k // 2, k // 2), (0, 0)), mode='edge')
    return np.stack([np.convolve(pad[:, i], np.ones(k) / k, mode='valid') for i in (0, 1)], axis=1)

# ---- ① 모서리 부드럽게: 벽 선에서 1.1m 안쪽 띠의 점만, 이웃 평균 쪽으로 조금씩 ----
ls = LineString(wall_line(make_ground()))
bm = bmesh.new(); bm.from_mesh(me)
vs = [v for v in bm.verts if X0 - 0.4 < v.co.x < X1 + 0.4 and Y0 < v.co.y < Y1 and 0.6 < v.co.z < 2.6 and ls.distance(Point(v.co.x, v.co.y)) < 1.1]
for _ in range(SMOOTH_N): bmesh.ops.smooth_vert(bm, verts=vs, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
bm.to_mesh(me); bm.free(); me.update()
print('부드럽게 한 점', len(vs), '×', SMOOTH_N)

# ---- ② 면 줄이기(얼굴 아래 2m 보다 낮은 곳만) ----
ZHEAD = min((bpy.data.objects['FaceHoles'].matrix_world @ v.co).z for v in bpy.data.objects['FaceHoles'].data.vertices) - 2.0
n_head = sum(1 for v in me.vertices if v.co.z > ZHEAD)
if RATIO < 0.999:
    vg = isl.vertex_groups.new(name='body'); vg.add([v.index for v in me.vertices if v.co.z <= ZHEAD - 0.5], 1.0, 'REPLACE')
    md = isl.modifiers.new('dec', 'DECIMATE'); md.ratio = RATIO; md.vertex_group = 'body'; md.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier='dec')
print('얼굴 쪽 점', n_head, '→', sum(1 for v in me.vertices if v.co.z > ZHEAD), '| 면', len(me.polygons))

# ---- ③ 세로 선 + V자 홈 ----
ground = make_ground(); line = wall_line(ground)
seg = np.linalg.norm(np.diff(line, axis=0), axis=1); cum = np.concatenate([[0], np.cumsum(seg)]); LEN = cum[-1]
def at(s, span=6):
    s = min(max(s, 0), LEN - 1e-4); i = max(int(np.searchsorted(cum, s)) - 1, 0)
    t = (s - cum[i]) / max(seg[i], 1e-6); p = line[i] * (1 - t) + line[i + 1] * t
    a = line[max(i - span, 0)]; b = line[min(i + span + 1, len(line) - 1)]
    tan = Vector((b[0] - a[0], b[1] - a[1], 0)).normalized(); nor = Vector((tan.y, -tan.x, 0))
    Pp = Vector((p[0], p[1], 0))
    if ground(*(Pp + nor * 0.5).xy) > ground(*(Pp - nor * 0.5).xy): nor = -nor
    return Pp, tan, nor
def profile(s):
    """벽 단면: 발치·가운데·윗모서리 점(바깥/안으로 4cm씩 걸으며 평평해지는 첫 곳)"""
    Pp, tan, nor = at(s)
    def walk(sign):
        prev = ground(*Pp.xy)
        for d in np.arange(0.04, 0.8, 0.04):
            z = ground(*(Pp + nor * d * sign).xy)
            if abs(z - prev) < 0.015: return d - 0.04, prev
            prev = z
        return 0.76, prev
    df, lo = walk(1); dt, hi = walk(-1)
    df = min(df, 0.5); dt = min(dt, 0.5); lo = max(lo, LEVEL - 0.6); hi = min(hi, LEVEL + 0.65)   # 아래 단·위 벽까지 넘어가지 않게
    return Pp + nor * df + Vector((0, 0, lo)), Pp + Vector((0, 0, LEVEL)), Pp - nor * dt + Vector((0, 0, hi)), tan, nor
def concave(s):
    _, t1, _ = at(s - 0.35, 3); _, t2, _ = at(s + 0.35, 3); return (t2 - t1).dot(at(s)[2])
ss = np.arange(0.4, LEN - 0.4, 0.1); cv = np.array([concave(s) for s in ss])
must = [float(ss[i]) for i in range(1, len(ss) - 1) if cv[i] > 0.2 and cv[i] >= cv[i - 1] and cv[i] > cv[i + 1]]
# 칸 나누기(돌 띠 벽 때와 같은 방식): 칸 폭 CELL 사이에서 제각각, 안으로 휘는 곳이 다음 칸 안에 들어오면 거기서 나눔
cuts = [random.uniform(0.25, 0.5)]
while True:
    nxt = cuts[-1] + random.uniform(*CELL)
    m = [x for x in must if cuts[-1] + 0.35 < x < nxt + 0.3]
    if m: nxt = m[0]
    if nxt > LEN - 0.3: break
    cuts.append(nxt)
lines_s = cuts
widths = [round(b - a, 2) for a, b in zip(cuts[:-1], cuts[1:])]

def surf(s_, z):
    """높이 z 에서의 벽 면 위치(벽 선에서 바깥으로의 거리). 땅 높이가 z 를 지나는 곳"""
    Pp, tan, nor = at(s_); prev = None
    for d in np.arange(-0.7, 0.71, 0.03):
        g = ground(*(Pp + nor * d).xy)
        if g <= z: return d if prev is None else d - 0.03 * (z - g) / max(prev - g, 1e-6)
        prev = g
    return 0.7
cb = bmesh.new(); UP = Vector((0, 0, 1)); info = []
n_wide = int(len(lines_s) * WIDE_MAX); wide_idx = set(random.sample(range(len(lines_s)), n_wide)) if n_wide else set()
for k_, g in enumerate(lines_s):
    foot, midp, top, tan, nor = profile(g); Pp = at(g)[0]
    kind = V_WIDE if k_ in wide_idx else V_NARROW
    ang = math.radians(random.uniform(*kind['ang'])); dep = random.uniform(*kind['dep']); th = math.tan(ang / 2)
    near = min(g - lines_s[k_ - 1] if k_ else 9, lines_s[k_ + 1] - g if k_ + 1 < len(lines_s) else 9)
    z0, z1 = foot.z + 0.02, top.z; H = z1 - z0
    w_mid = dep * th                                        # 가운데 구간의 입구 반폭
    lean = random.uniform(-0.06, 0.06); OUTW = 0.9
    # 정면에서 본 가장자리: 위·아래 f 지점에서 꺾여 바깥으로 벌어짐(양쪽이 조금씩 다름)
    fl, fh = random.uniform(*BEND_AT), random.uniform(*BEND_AT)
    def flare(f):
        dev = math.radians(180 - random.uniform(*BEND_ANG))   # 세로선에서 벗어나는 각
        return min(f * H * math.tan(dev), max(0.42 * near - w_mid, 0.04))   # 옆 칸을 다 먹지 않게
    wl = [w_mid + flare(fl), w_mid, w_mid, w_mid + flare(fh)]   # 왼쪽 가장자리 반폭(발치, 아래 꺾임, 위 꺾임, 윗모서리)
    wr = [w_mid + flare(fl), w_mid, w_mid, w_mid + flare(fh)]
    zs = [z0, z0 + fl * H, z1 - fh * H, z1]
    rings = []
    for z, a_, b_, sh in zip(zs + [z1 + 0.22], wl + [wl[-1]], wr + [wr[-1]], (-lean, -lean * 0.6, lean * 0.6, lean, lean)):
        b = Pp + nor * surf(g, min(z, z1 - 0.01)) + UP * z + tan * sh
        k = (dep + OUTW) / dep                               # 벽 면에서의 폭이 a_, b_ 가 되게 바깥쪽을 넓힘
        rings.append([b - nor * dep, b + nor * OUTW + tan * b_ * k, b + nor * OUTW - tan * a_ * k])
    vr = [[cb.verts.new(p) for p in r] for r in rings]
    cb.faces.new(vr[0]); cb.faces.new(vr[-1][::-1])
    for a_, b_ in zip(vr[:-1], vr[1:]):
        for j in range(3): cb.faces.new((a_[j], b_[j], b_[(j + 1) % 3], a_[(j + 1) % 3]))
    info.append((round(g, 1), round(math.degrees(ang)), round(dep, 2)))
print('칸 폭', widths)
print('벽', round(LEN, 1), 'm | 안으로 휘는 곳', [round(x, 1) for x in must], '| 홈(위치, 각도, 깊이)', info)
bmesh.ops.recalc_face_normals(cb, faces=cb.faces[:])
cm = bpy.data.meshes.new('cutters'); cb.to_mesh(cm); cb.free()
cut = bpy.data.objects.new('Cutters_v2', cm); sc.collection.objects.link(cut)
nf0 = len(me.polygons)
bo = isl.modifiers.new('cut', 'BOOLEAN'); bo.operation = 'DIFFERENCE'; bo.object = cut; bo.solver = 'EXACT'; bo.use_self = True
bpy.ops.object.modifier_apply(modifier='cut')
cut.hide_render = True; cut.hide_viewport = True
b2 = bmesh.new(); b2.from_mesh(me); print('면', nf0, '→', len(me.polygons), '| 열린 모서리', sum(1 for e in b2.edges if not e.is_manifold)); b2.free()
surface_rule.apply(isl)

KEEP = {'Island', 'Sea', 'Waterfall', 'FaceHoles', 'Stone'}
for o in bpy.data.objects:
    if o.type == 'MESH' and o.name not in KEEP: o.hide_render = True; o.hide_viewport = True
cam = sc.camera; sc.cycles.samples = 48
fwd = Vector((0, math.sin(math.radians(60)), -math.cos(math.radians(60))))
def shot(name, loc, scale):
    cam.location = loc; cam.data.ortho_scale = scale
    sc.render.filepath = os.path.join(ART, name); bpy.ops.render.render(write_still=True)
beach = cam.location.copy()
shot('terrain_cut_v2_close_raw.png', Vector(((X0 + X1) / 2, 2.6, 1.6)) - fwd * 120, 8.5)
shot('terrain_cut_v2_beach_raw.png', beach, 20)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART, 'terrain_cut_v2.blend'))
