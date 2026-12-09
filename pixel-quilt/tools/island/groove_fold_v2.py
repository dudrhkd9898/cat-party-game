# 냥봉섬 홈 접어 넣기 3차 (2026-12-09, 사용자 방법 + 사용자 그림 art/island/user_sketch_outline_profile_2026-12-09.jpg)
#  방법: 홈 선 하나 + 그 양옆에 V자의 양 꼭짓점이 될 '어깨 선' 두 줄을 같은 방향으로 긋는다(나이프) → 홈 선을 안으로 넣는다
#        → 어깨 선의 점과 덩어리 면의 점을 윤곽과 단면에 맞게 옮긴다. 면을 새로 짜지 않고 원래 지형의 점만 옮긴다.
#  윤곽(위에서 본 모양, 그림의 빨간 선): 칸마다 바깥으로 부푼 호, 칸 사이는 안으로 뾰족한 꼭지, 가끔 한 칸이 앞뒤로 어긋남.
#  단면(옆에서 본 모양, 그림의 민트 선 5가지): 모두 맨 위가 뒤로 비스듬히 깎임 + 몸통이 칸마다 다름.
# 사용자가 직접 판 홈(user_groove_example.blend)과 그 둘레는 건드리지 않는다.
# 실행: python3 groove_fold_v2.py (bpy 5.3, contourpy, shapely) → art/island/groove_fold_v2.blend, _close_raw.png, _beach_raw.png, _top_raw.png
import bpy, bmesh, math, os, random, sys
import numpy as np
from contourpy import contour_generator
from shapely.geometry import LineString, Point
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import surface_rule
ART = os.path.join(HERE, '..', '..', '..', 'art', 'island')
random.seed(int(os.environ.get('SEED', 4)))

# ---- 손볼 값 ----
X0, X1, Y0, Y1 = -7.6, -0.9, 0.4, 5.2
LEVEL = 1.5
CELL = (0.5, 1.35)               # 홈 사이 간격(불규칙)
SHOULDER = (0.05, 0.09)          # 홈 선에서 어깨 선까지(홈 입구 반폭)
DEPTH = (0.12, 0.24)             # 홈 깊이(어깨에서 안으로)
KINK = 0.03                      # 홈 선이 모서리마다 꺾이는 폭
ARC = (0.07, 0.18)               # 칸 가운데가 바깥으로 부푸는 양(윤곽의 호)
STEP = (0.25, (0.10, 0.22))      # 한 칸이 통째로 앞뒤로 어긋남: 확률, 양
FACE_U = 0.16                    # 벽 면이 서는 자리(벽 선에서 바깥으로)
KEEP_AWAY = 0.55; SKIP_LEFT = 1.3; N_ORIG = 30363
# 단면 5가지: (높이 0=발치~1=윗모서리, 벽 면에서 바깥(+)/안(-)으로). 모두 맨 위는 뒤로 비스듬히 깎임
PROFILES = [
    [(0, 0.00), (0.35, 0.03), (0.68, 0.09), (0.84, 0.06), (1, -0.13)],    # ① 위쪽이 살짝 불룩, 아래로 곧게
    [(0, 0.10), (0.12, 0.02), (0.84, 0.04), (1, -0.12)],                  # ② 곧게 내려오다 발치가 벌어짐
    [(0, 0.12), (0.18, 0.02), (0.55, -0.03), (0.84, 0.05), (1, -0.10)],   # ③ 가운데가 살짝 들어간 활 모양, 발치가 나옴
    [(0, 0.12), (0.45, -0.06), (0.86, 0.09), (1, -0.06)],                 # ④ 가운데에서 꺾여 들어갔다 나옴
    [(0, 0.03), (0.88, 0.04), (1, -0.15)],                                # ⑤ 거의 수직
]
def prof(k, h):
    p = PROFILES[k]; h = min(max(h, 0), 1)
    for (h0, u0), (h1, u1) in zip(p[:-1], p[1:]):
        if h <= h1: return u0 + (u1 - u0) * (h - h0) / max(h1 - h0, 1e-6)
    return p[-1][1]

bpy.ops.wm.open_mainfile(filepath=os.path.join(ART, 'user_groove_example.blend'))
sc = bpy.context.scene
isl = bpy.data.objects['Island']; me = isl.data
bvh = BVHTree.FromObject(isl, bpy.context.evaluated_depsgraph_get())
def ground(x, y):
    h = bvh.ray_cast(Vector((x, y, 60)), Vector((0, 0, -1)))
    return h[0].z if h[0] is not None else 0.0
ST = 0.05
xs = np.arange(X0 - 0.5, X1 + 0.5, ST); ys = np.arange(Y0, Y1, ST)
Z = np.array([[ground(x, y) for x in xs] for y in ys])
line = max((l for l in contour_generator(xs, ys, Z).lines(LEVEL)), key=len)
line = line[(line[:, 0] > X0) & (line[:, 0] < X1)]
if line[0, 0] > line[-1, 0]: line = line[::-1]
k = 15; pad = np.pad(line, ((k // 2, k // 2), (0, 0)), mode='edge')        # 큰 흐름만 남김(잔굴곡은 칸의 호가 새로 만든다)
line = np.stack([np.convolve(pad[:, i], np.ones(k) / k, mode='valid') for i in (0, 1)], axis=1)
seg = np.linalg.norm(np.diff(line, axis=0), axis=1); cum = np.concatenate([[0], np.cumsum(seg)]); LEN = cum[-1]
ls = LineString(line)
def at(s, span=8):
    s = min(max(s, 0), LEN - 1e-4); i = max(int(np.searchsorted(cum, s)) - 1, 0)
    t = (s - cum[i]) / max(seg[i], 1e-6); p = line[i] * (1 - t) + line[i + 1] * t
    a = line[max(i - span, 0)]; b = line[min(i + span + 1, len(line) - 1)]
    tan = Vector((b[0] - a[0], b[1] - a[1], 0)).normalized(); nor = Vector((tan.y, -tan.x, 0))
    Pp = Vector((p[0], p[1], 0))
    if ground(*(Pp + nor * 0.6).xy) > ground(*(Pp - nor * 0.6).xy): nor = -nor
    return Pp, tan, nor
def lohi(s):
    Pp, tan, nor = at(s)
    def walk(sign):
        prev = ground(*Pp.xy)
        for d in np.arange(0.04, 0.8, 0.04):
            z = ground(*(Pp + nor * d * sign).xy)
            if abs(z - prev) < 0.015: return prev
            prev = z
        return prev
    return max(walk(1), LEVEL - 0.6), min(walk(-1), LEVEL + 0.65)
def concave(s):
    _, t1, _ = at(s - 0.35, 3); _, t2, _ = at(s + 0.35, 3); return (t2 - t1).dot(at(s)[2])

bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
user_pts = [v.co.copy() for v in bm.verts if v.index >= N_ORIG]
def near_user(p): return min(((p - q).xy.length for q in user_pts), default=9) < KEEP_AWAY

ss = np.arange(0.4, LEN - 0.4, 0.1); cv = np.array([concave(s) for s in ss])
must = [float(ss[i]) for i in range(1, len(ss) - 1) if cv[i] > 0.2 and cv[i] >= cv[i - 1] and cv[i] > cv[i + 1]]
cuts = [random.uniform(0.25, 0.5)]
while True:
    nxt = cuts[-1] + random.uniform(*CELL)
    m = [x for x in must if cuts[-1] + 0.35 < x < nxt + 0.3]
    if m: nxt = m[0]
    if nxt > LEN - 0.3: break
    cuts.append(nxt)
cuts = [c for c in cuts if not near_user(at(c)[0] + Vector((0, 0, LEVEL))) and c > SKIP_LEFT]

# ---- 1) 나이프 세 줄: 홈 선 + 양옆 어깨 선(같은 방향) ----
UP = Vector((0, 0, 1)); G = []
role = {}                                                   # 새 점 → ('c' 홈 선 | 'l' 왼 어깨 | 'r' 오른 어깨, 홈 번호)
for gi, g in enumerate(cuts):
    Pp, tan, nor = at(g); lo, hi = lohi(g); P0 = Pp + UP * LEVEL
    pn = (Matrix.Rotation(math.radians(random.uniform(-7, 7)), 3, 'Z') @ (Matrix.Rotation(math.radians(random.uniform(-5, 5)), 3, nor) @ tan)).normalized()
    w = random.uniform(*SHOULDER)
    def in_band(c, pad=0.0, P0=P0, nor=nor, lo=lo, hi=hi):
        u = (c - P0).dot(nor); return -0.55 - pad < u < 0.5 + pad and lo - 0.03 - pad < c.z < hi + 0.06 + pad
    for tag, off in (('l', -w), ('c', 0.0), ('r', w)):
        faces = [f for f in bm.faces if abs((f.calc_center_median() - P0).dot(tan)) < 0.5 and in_band(f.calc_center_median(), 0.04)]
        before = set(bm.verts)
        geom = list({v for f in faces for v in f.verts}) + list({e for f in faces for e in f.edges}) + faces
        bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-4, plane_co=P0 + pn * off, plane_no=pn, clear_inner=False, clear_outer=False)
        for v in bm.verts:
            if v not in before and in_band(v.co): role[v] = (tag, gi)
    G.append(dict(s=g, lo=lo, hi=hi, w=w, D=random.uniform(*DEPTH), pn=pn, P0=P0))
bm.normal_update()

# ---- 2) 칸마다 윤곽(호 + 어긋남)과 단면을 정함 ----
edges_s = [cuts[0] - 0.9] + cuts + [cuts[-1] + 0.9] if cuts else []
cells = []
for a, b in zip(edges_s[:-1], edges_s[1:]):
    cells.append(dict(a=a, b=b, arc=random.uniform(*ARC), step=(random.choice((-1, 1)) * random.uniform(*STEP[1]) if random.random() < STEP[0] else 0.0), pk=random.randrange(len(PROFILES))))
def target_u(s, h, ci):
    c = cells[ci]; pos = min(max((s - c['a']) / max(c['b'] - c['a'], 1e-3), 0), 1)
    return FACE_U + c['step'] + c['arc'] * math.sin(math.pi * pos) ** 0.8 + prof(c['pk'], h)
def lohi_at(s):                                             # 가까운 홈 둘의 발치·윗모서리 높이를 이어서
    ks = sorted(range(len(G)), key=lambda q: abs(G[q]['s'] - s))[:2]
    if len(ks) == 1: return G[ks[0]]['lo'], G[ks[0]]['hi']
    a, b = G[ks[0]], G[ks[1]]; t = min(max((s - a['s']) / (b['s'] - a['s'] if b['s'] != a['s'] else 1), 0), 1)
    return a['lo'] + (b['lo'] - a['lo']) * t, a['hi'] + (b['hi'] - a['hi']) * t

# ---- 3) 점 옮기기: 홈 선은 안으로, 어깨 선과 덩어리 면의 점은 윤곽·단면 자리로(벽 선에 수직인 방향으로만) ----
moved = dict(c=0, sh=0, face=0)
for v in bm.verts:
    r = role.get(v)
    if r is None and (v.index >= N_ORIG or near_user(v.co)): continue      # 사용자가 만든 홈과 그 둘레는 그대로
    if not (X0 - 0.3 < v.co.x < X1 + 0.3 and Y0 < v.co.y < Y1): continue
    s = ls.project(Point(v.co.x, v.co.y))
    if not cuts or s < edges_s[0] or s > edges_s[-1]: continue
    Pp, tan, nor = at(s); u = (Vector((v.co.x, v.co.y, 0)) - Pp).dot(nor)
    lo, hi = lohi_at(s)
    if not (-0.6 < u < 0.55 and lo + 0.03 < v.co.z < hi + 0.05): continue  # 벽 띠 안의 점만(바닥은 그대로)
    if v.normal.z > 0.8 and u < -0.3: continue                             # 선반 안쪽 풀밭은 그대로(새로 생긴 점도)
    h = (v.co.z - lo) / max(hi - lo, 1e-3)
    if r is not None:
        tag, gi = r; g = G[gi]
        ci = gi + (1 if tag == 'r' else 0) if tag != 'c' else gi            # 왼 어깨는 왼쪽 칸, 오른 어깨는 오른쪽 칸의 끝점
        se = g['s'] + (g['w'] if tag == 'r' else -g['w'] if tag == 'l' else 0)
        if tag == 'c':
            tu = (target_u(g['s'], h, gi) + target_u(g['s'], h, gi + 1)) / 2 - g['D'] * (0.45 if h > 0.92 else 1.0)
            v.co += tan * random.uniform(-KINK, KINK); moved['c'] += 1
        else:
            tu = target_u(se, h, ci); moved['sh'] += 1
    else:
        ci = next((q for q, c in enumerate(cells) if c['a'] <= s <= c['b']), None)
        if ci is None: continue
        w = min(1.0, (s - edges_s[0]) / 0.5, (edges_s[-1] - s) / 0.5)        # 구간 양 끝은 원래 지형으로 서서히 이어짐
        tu = u + (target_u(s, h, ci) - u) * max(w, 0); moved['face'] += 1
    v.co += nor * max(min(tu - u, 0.45), -0.45)                              # 한 번에 너무 멀리 옮기지 않음(뾰족한 조각 방지)
bm.normal_update(); nf0 = len(me.polygons)
bm.to_mesh(me); bm.free(); me.update()
print('벽', round(LEN, 1), 'm | 홈', [(round(g['s'], 1), round(g['D'], 2)) for g in G], '| 칸(호, 어긋남, 단면)', [(round(c['arc'], 2), round(c['step'], 2), c['pk'] + 1) for c in cells])
print('옮긴 점: 홈 선', moved['c'], '어깨 선', moved['sh'], '덩어리 면', moved['face'], '| 면', nf0, '→', len(me.polygons))

surface_rule.apply(isl)
KEEP = {'Island', 'Sea', 'Waterfall', 'FaceHoles', 'Stone'}
for o in bpy.data.objects:
    if o.type == 'MESH' and o.name not in KEEP: o.hide_render = True; o.hide_viewport = True
cam = sc.camera; sc.cycles.samples = 48
fwd = Vector((0, math.sin(math.radians(60)), -math.cos(math.radians(60))))
def shot(name, loc, scale, rot=None):
    old = cam.rotation_euler.copy()
    if rot: cam.rotation_euler = rot
    cam.location = loc; cam.data.ortho_scale = scale
    sc.render.filepath = os.path.join(ART, name); bpy.ops.render.render(write_still=True); cam.rotation_euler = old
cx = (X0 + X1) / 2
shot('groove_fold_v2_close_raw.png', Vector((cx, 2.6, 1.6)) - fwd * 120, 8.5)
shot('groove_fold_v2_beach_raw.png', Vector((0, 0.6, 1.1)) - fwd * 120, 20)
shot('groove_fold_v2_top_raw.png', Vector((cx, 2.6, 60)), 8.5, rot=(0, 0, 0))        # 바로 위에서(윤곽 확인용)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART, 'groove_fold_v2.blend'))
