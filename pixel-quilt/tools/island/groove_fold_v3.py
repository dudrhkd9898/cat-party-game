# 냥봉섬 홈 접어 넣기 4차 (2026-12-09, 사용자 그림 art/island/user_sketch_corner_points_2026-12-09.jpg: 파란 점 = 각지는 자리)
#  3차(groove_fold_v2.py)와 같은 방법(나이프로 선을 긋고 점만 옮김)에 선을 더 긋는다.
#   - 세로 선: 홈 선 + 양옆 어깨 선 + 칸 안의 '꺾임 선' 1~2줄(윤곽은 부드러운 호가 아니라 꺾은선)
#   - 가로 선 3줄: 단면이 꺾이는 높이(발치 쪽 / 몸통 / 윗모서리 깎임이 시작되는 곳)
#  단면 5가지는 그림의 민트 선을 다시 읽음: 모두 바깥으로 볼록하고 맨 위는 뒤로 깎임, 발치는 곧거나 살짝 안으로.
#  한 칸 안에서도 점마다 높이·앞뒤를 조금씩 흩어 자연스럽게(ZJ, UJ).
# 사용자가 직접 판 홈과 그 둘레는 건드리지 않는다.
# 실행: python3 groove_fold_v3.py → art/island/groove_fold_v3.blend, _close_raw.png, _beach_raw.png, _top_raw.png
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
CELL = (0.55, 1.35)              # 홈 사이 간격(불규칙)
SHOULDER = (0.05, 0.09)          # 홈 선에서 어깨 선까지
DEPTH = (0.12, 0.24)             # 홈 깊이
KINK = 0.03                      # 홈 선이 꺾이는 폭
ARC = (0.06, 0.16)               # 칸 안 꺾임 점이 바깥으로 나오는 양
STEP = (0.25, (0.10, 0.22))      # 한 칸이 통째로 앞뒤로 어긋남: 확률, 양
FACE_U = 0.16
CUT_H = (0.2, 0.52, 0.84)        # 가로 선을 긋는 높이(발치 0 ~ 윗모서리 1)
ZJ = 0.04; UJ = 0.025            # 점마다 위아래 / 앞뒤로 흩는 양
KEEP_AWAY = 0.55; SKIP_LEFT = 1.3; N_ORIG = 30363
# 단면 5가지: (높이, 바깥(+)/안(-)) 다섯 점 = 발치, 아래 꺾임, 몸통 꺾임, 깎임 시작, 윗모서리
PROFILES = [
    [(0, 0.00), (0.10, 0.00), (0.65, 0.11), (0.85, 0.05), (1, -0.12)],    # ① 위쪽에서 한 번 볼록
    [(0, 0.00), (0.17, 0.04), (0.50, 0.03), (0.81, 0.00), (1, -0.14)],    # ② 거의 곧고 발치만 살짝 안으로
    [(0, -0.04), (0.20, 0.08), (0.50, 0.11), (0.77, 0.05), (1, -0.10)],   # ③ 둥글게 볼록, 발치가 안으로
    [(0, 0.00), (0.22, 0.07), (0.45, 0.15), (0.80, 0.00), (1, -0.15)],    # ④ 가운데가 뾰족하게 볼록
    [(0, -0.02), (0.25, 0.00), (0.55, 0.01), (0.90, 0.02), (1, -0.16)],   # ⑤ 거의 수직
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
k = 15; pad = np.pad(line, ((k // 2, k // 2), (0, 0)), mode='edge')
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
    m = [x for x in must if cuts[-1] + CELL[0] < x < nxt + 0.3]
    if m: nxt = m[0]
    if nxt > LEN - 0.3: break
    cuts.append(nxt)
cuts = [c for c in cuts if not near_user(at(c)[0] + Vector((0, 0, LEVEL))) and c > SKIP_LEFT]
UP = Vector((0, 0, 1))
G = []
for g in cuts:
    lo, hi = lohi(g)
    G.append(dict(s=g, lo=lo, hi=hi, w=random.uniform(*SHOULDER), D=random.uniform(*DEPTH)))
edges_s = [cuts[0] - 0.9] + cuts + [cuts[-1] + 0.9]
cells = []
for ci, (a, b) in enumerate(zip(edges_s[:-1], edges_s[1:])):
    wl = G[ci - 1]['w'] if ci >= 1 else 0; wr = G[ci]['w'] if ci < len(G) else 0
    fr = [random.uniform(0.35, 0.65)] if b - a < 0.75 else [random.uniform(0.2, 0.4), random.uniform(0.6, 0.8)]
    arc = random.uniform(*ARC)
    bends = [(a + (b - a) * f, arc * random.uniform(0.65, 1.0)) for f in fr]     # 칸 안 꺾임 점(자리, 나온 양)
    cells.append(dict(a=a, b=b, pts=[(a + wl, 0.0)] + bends + [(b - wr, 0.0)], bends=bends,
                      step=(random.choice((-1, 1)) * random.uniform(*STEP[1]) if random.random() < STEP[0] else 0.0), pk=random.randrange(len(PROFILES))))
def contour(s, ci):                                         # 위에서 본 윤곽: 어깨 → 꺾임 점 → 어깨를 곧은 선으로 이음
    c = cells[ci]; p = c['pts']
    if s <= p[0][0]: return c['step'] + p[0][1]
    for (s0, u0), (s1, u1) in zip(p[:-1], p[1:]):
        if s <= s1: return c['step'] + u0 + (u1 - u0) * (s - s0) / max(s1 - s0, 1e-6)
    return c['step'] + p[-1][1]
LO = float(np.mean([g['lo'] for g in G])); HI = float(np.mean([g['hi'] for g in G]))
def lohi_at(s):
    ks = sorted(range(len(G)), key=lambda q: abs(G[q]['s'] - s))[:2]
    if len(ks) == 1: return G[ks[0]]['lo'], G[ks[0]]['hi']
    a, b = G[ks[0]], G[ks[1]]; t = min(max((s - a['s']) / (b['s'] - a['s'] if b['s'] != a['s'] else 1), 0), 1)
    return a['lo'] + (b['lo'] - a['lo']) * t, a['hi'] + (b['hi'] - a['hi']) * t
def su(co):
    s = ls.project(Point(co.x, co.y)); Pp, tan, nor = at(s)
    return s, (Vector((co.x, co.y, 0)) - Pp).dot(nor), tan, nor

# ---- 1) 가로 선 3줄(단면이 꺾일 높이) ----
ZC = [LO + f * (HI - LO) for f in CUT_H]
def wall_face(f):
    c = f.calc_center_median()
    if not (X0 - 0.3 < c.x < X1 + 0.3 and Y0 < c.y < Y1 and LO - 0.1 < c.z < HI + 0.1): return False
    s, u, _, _ = su(c)
    return edges_s[0] < s < edges_s[-1] and -0.55 < u < 0.5 and not near_user(c)
for zc in ZC:
    faces = [f for f in bm.faces if wall_face(f)]
    geom = list({v for f in faces for v in f.verts}) + list({e for f in faces for e in f.edges}) + faces
    bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-4, plane_co=Vector((0, 0, zc)), plane_no=UP, clear_inner=False, clear_outer=False)

# ---- 2) 세로 선: 홈 선 + 양옆 어깨 선 + 칸 안 꺾임 선 ----
role = {}                                                   # 새 점 → ('c'|'l'|'r', 홈 번호) 또는 ('b', 칸 번호, 꺾임 번호)
def vcut(s, offs, tags, lo, hi):
    Pp, tan, nor = at(s); P0 = Pp + UP * LEVEL
    pn = (Matrix.Rotation(math.radians(random.uniform(-7, 7)), 3, 'Z') @ (Matrix.Rotation(math.radians(random.uniform(-5, 5)), 3, nor) @ tan)).normalized()
    def in_band(c, pad=0.0):
        u = (c - P0).dot(nor); return -0.55 - pad < u < 0.5 + pad and lo - 0.03 - pad < c.z < hi + 0.06 + pad
    for tag, off in zip(tags, offs):
        faces = [f for f in bm.faces if abs((f.calc_center_median() - P0).dot(tan)) < 0.5 and in_band(f.calc_center_median(), 0.04)]
        before = set(bm.verts)
        geom = list({v for f in faces for v in f.verts}) + list({e for f in faces for e in f.edges}) + faces
        bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-4, plane_co=P0 + pn * off, plane_no=pn, clear_inner=False, clear_outer=False)
        for v in bm.verts:
            if v not in before and in_band(v.co): role[v] = tag
for gi, g in enumerate(G):
    vcut(g['s'], (-g['w'], 0.0, g['w']), (('l', gi), ('c', gi), ('r', gi)), g['lo'], g['hi'])
nb = 0
for ci, c in enumerate(cells):
    for bi, (bs, _) in enumerate(c['bends']):
        if near_user(at(bs)[0] + UP * LEVEL): continue
        vcut(bs, (0.0,), (('b', ci, bi),), *lohi_at(bs)); nb += 1
# 선을 그으며 생긴 여러 각 면은 점을 옮기기 전에 삼각형으로 나눠 둔다(옮긴 뒤 접혀서 뾰족한 조각이 생기지 않게)
bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4 or (len(f.verts) == 4 and any(v in role for v in f.verts))])
bm.normal_update()
hrole = {}
for v in bm.verts:
    for j, zc in enumerate(ZC):
        if abs(v.co.z - zc) < 3e-4 and (v in role or v.index >= len(me.vertices) or True): hrole[v] = j

# ---- 3) 점 옮기기 ----
moved = dict(c=0, sh=0, b=0, h=0, face=0)
for v in list(bm.verts):
    r = role.get(v); hj = hrole.get(v)
    if r is None and (v.index >= N_ORIG and v.index < len(me.vertices) or near_user(v.co)): continue
    if not (X0 - 0.3 < v.co.x < X1 + 0.3 and Y0 < v.co.y < Y1): continue
    s, u, tan, nor = su(v.co)
    if s < edges_s[0] or s > edges_s[-1]: continue
    lo, hi = lohi_at(s)
    if not (-0.6 < u < 0.55 and lo + 0.03 < v.co.z < hi + 0.05): continue
    if u < -0.15 and (v.normal.z > 0.8 or v.co.z > hi - 0.2 or r is not None): continue          # 선반 윗면(풀밭)의 점은 그대로(새로 생긴 점도)
    if hj is not None and abs(v.co.z - ZC[hj]) > 3e-4: hj = None
    # 이 점이 따를 칸(들)
    if r is not None and r[0] == 'c': cis = [r[1], r[1] + 1]; se = G[r[1]]['s']
    elif r is not None and r[0] == 'l': cis = [r[1]]; se = G[r[1]]['s'] - G[r[1]]['w']
    elif r is not None and r[0] == 'r': cis = [r[1] + 1]; se = G[r[1]]['s'] + G[r[1]]['w']
    elif r is not None: cis = [r[1]]; se = cells[r[1]]['bends'][r[2]][0]
    else:
        ci = next((q for q, c in enumerate(cells) if c['a'] <= s <= c['b']), None)
        if ci is None: continue
        cis = [ci]; se = s
    wend = max(min(1.0, (s - edges_s[0]) / 0.5, (edges_s[-1] - s) / 0.5), 0)     # 구간 양 끝은 원래 지형으로 서서히
    special = r is not None or hj is not None
    if hj is not None:                                      # 가로 선의 점: 그 칸 단면이 꺾이는 높이로 + 조금 흩음
        kh = sum(PROFILES[cells[q]['pk']][hj + 1][0] for q in cis) / len(cis)
        v.co.z += max(min(((lo + kh * (hi - lo) + random.uniform(-ZJ, ZJ)) - v.co.z) * wend, 0.14), -0.14); moved['h'] += 1
    h = (v.co.z - lo) / max(hi - lo, 1e-3)
    tu = FACE_U + sum(contour(se, q) + prof(cells[q]['pk'], h) for q in cis) / len(cis)
    if special: tu += random.uniform(-UJ, UJ)
    if r is not None and r[0] == 'c':
        tu -= G[r[1]]['D'] * (0.45 if h > 0.92 else 1.0)
        v.co += tan * random.uniform(-KINK, KINK); moved['c'] += 1
    elif r is not None and r[0] in 'lr': moved['sh'] += 1
    elif r is not None: moved['b'] += 1
    else: moved['face'] += 1
    v.co += nor * max(min((tu - u) * (1 if r is not None else wend), 0.45), -0.45)
bm.normal_update(); nf0 = len(me.polygons)
bm.to_mesh(me); bm.free(); me.update()
print('벽', round(LEN, 1), 'm | 홈', [(round(g['s'], 1), round(g['D'], 2)) for g in G], '| 꺾임 선', nb)
print('칸(꺾임 수, 어긋남, 단면)', [(len(c['bends']), round(c['step'], 2), c['pk'] + 1) for c in cells])
print('옮긴 점', moved, '| 면', nf0, '→', len(me.polygons))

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
shot('groove_fold_v3_close_raw.png', Vector((cx, 2.6, 1.6)) - fwd * 120, 8.5)
shot('groove_fold_v3_beach_raw.png', Vector((0, 0.6, 1.1)) - fwd * 120, 20)
shot('groove_fold_v3_top_raw.png', Vector((cx, 2.6, 60)), 8.5, rot=(0, 0, 0))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART, 'groove_fold_v3.blend'))
