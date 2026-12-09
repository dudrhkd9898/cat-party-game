# 냥봉섬 홈 접어 넣기 6차 (2026-12-09, 5차 groove_fold_v5.py에 사용자 네 가지 반영)
#  ① 홈 선을 윗면(선반) 쪽으로 한두 칸 더 이어 위에서도 V자가 보이게  ② 어깨를 더 벌림  ③ 덩어리를 더 볼록하게(칸 안에 꺾임 선 추가)
#  ④ 발치는 '바닥과 매끄럽게 이어짐'으로 통일: 발치 점은 그대로 두고 홈 깊이와 볼록함이 아래로 갈수록 0이 됨
# 아래는 5차 설명(사용자가 캡처 33장으로 보여 준 손 작업 순서를 그대로 따름)
#  바탕: art/island/user_groove_example2.blend (사용자가 홈 + 덩어리 하나를 직접 만든 상태)
#  홈 하나씩:
#   1) 홈 선: 벽에 이미 윗모서리 → 발치로 이어진 세로 선이 알맞은 자리에 있으면 그대로 쓰고, 없을 때만 벽 면 위에 나이프로 긋는다
#   2) 어깨 선: 홈 양옆에 벽 면 위에서만 긋고, 바로 옆에 기존 점이 있으면 거기에 붙인다(풀밭·바닥에는 점을 만들지 않음)
#   3) 위에서 본 윤곽: 홈 선의 점을 안으로(윗모서리·발치는 덜), 어깨 점은 살짝 바깥으로
#   4) 옆에서 본 단면: 칸의 벽 점을 지금 자리에서 조금씩 바깥으로(칸마다 단면 5가지 중 하나, 맨 위·발치는 거의 그대로 → 윗모서리가 뒤로 깎여 보임)
#   5) 면 가운데 점 하나를 더 당겨 볼록한 꼭지를 만든다. 점마다 위아래·앞뒤로 조금 흩음
#  사용자가 만든 곳(원본 beach_v1과 달라진 점과 그 둘레)은 건드리지 않는다. 점은 '지금 자리에서 얼마'로만 옮긴다(벽 선에 맞추지 않음).
# 실행: python3 groove_fold_v5.py → art/island/groove_fold_v5.blend, _close_raw.png, _beach_raw.png, _top_raw.png
import bpy, bmesh, math, os, random, sys, heapq
import numpy as np
from contourpy import contour_generator
from shapely.geometry import LineString, Point
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import surface_rule
ART = os.path.join(HERE, '..', '..', '..', 'art', 'island')
random.seed(int(os.environ.get('SEED', 7)))

# ---- 손볼 값 ----
X0, X1, Y0, Y1 = -12.5, -7.9, 0.4, 8.0      # 사용자가 손댄 구간(x -7.6 ~ -0.9)의 왼쪽으로 이어지는 같은 벽
LEVEL = 1.5
CELL = (0.6, 1.3)                # 홈 사이 간격(불규칙)
SHOULDER = (0.15, 0.24)          # 홈 선에서 어깨 선까지
DEPTH = (0.14, 0.24)             # 홈 깊이
TOP_DIP = 0.06                   # 윗모서리의 홈 점을 이만큼 낮춤(위에서도 V자가 보이게)
TOP_EXT = (0.12, 0.30)           # 홈 선을 윗면으로 이어 긋는 두 점의 거리(먼 쪽에서 윗면 높이로 돌아옴)
FOOT_FADE = 0.35                 # 이 높이 아래로는 홈 깊이·볼록함이 발치로 갈수록 0(바닥과 매끄럽게 이어짐)
SH_OUT = (0.03, 0.07)            # 어깨 점이 바깥으로 나오는 양
ARC = (0.13, 0.22)               # 칸의 벽 점이 바깥으로 나오는 양
PEAK = (0.06, 0.12)              # 면 가운데 점 하나를 더 당기는 양
ZJ = 0.03; UJ = 0.015            # 점마다 위아래 / 앞뒤로 흩는 양
USE_EXIST = 0.14                 # 기존 세로 선이 홈 자리에서 이만큼 안에 있으면 그대로 씀
SNAP = 0.045                     # 어깨 선의 새 점이 기존 점과 이만큼 가까우면 거기에 붙임
KEEP_AWAY = 0.45                 # 사용자가 만든 점 둘레 이만큼은 그대로
# 단면 5가지: 높이(0 발치 ~ 1 윗모서리)마다 바깥으로 나오는 정도(0~1). 맨 위와 발치는 거의 그대로
PROFILES = [
    [(0, 0.0), (0.10, 0.1), (0.65, 1.0), (0.85, 0.5), (1, 0.0)],     # ① 위쪽에서 한 번 볼록
    [(0, 0.0), (0.17, 0.5), (0.50, 0.5), (0.81, 0.35), (1, 0.0)],    # ② 거의 곧게
    [(0, 0.0), (0.20, 0.7), (0.50, 1.0), (0.77, 0.5), (1, 0.0)],    # ③ 둥글게 볼록, 발치가 안으로
    [(0, 0.0), (0.22, 0.5), (0.45, 1.0), (0.80, 0.15), (1, 0.0)],    # ④ 가운데가 뾰족하게 볼록
    [(0, 0.0), (0.25, 0.45), (0.55, 0.5), (0.90, 0.5), (1, 0.0)],  # ⑤ 거의 수직
]
def prof(k, h):
    p = PROFILES[k]; h = min(max(h, 0), 1)
    for (h0, u0), (h1, u1) in zip(p[:-1], p[1:]):
        if h <= h1: return u0 + (u1 - u0) * (h - h0) / max(h1 - h0, 1e-6)
    return p[-1][1]

# 원본(아무도 손대지 않은 지형)의 점 자리: 사용자가 옮긴 점을 찾는 데 씀
bpy.ops.wm.open_mainfile(filepath=os.path.join(ART, 'beach_v1.blend'))
ORIG = [v.co.copy() for v in bpy.data.objects['Island'].data.vertices]
bpy.ops.wm.open_mainfile(filepath=os.path.join(ART, 'user_groove_example2.blend'))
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
    return max(walk(1), LEVEL - 0.6), min(walk(-1), LEVEL + 1.6)   # 이 구간 벽은 0.95 ~ 2.8m(5차는 2.15m까지만 봐서 위쪽에 홈이 없었음)
def concave(s):
    _, t1, _ = at(s - 0.35, 3); _, t2, _ = at(s + 0.35, 3); return (t2 - t1).dot(at(s)[2])
def su(co):
    s = ls.project(Point(co.x, co.y)); Pp, tan, nor = at(s)
    return s, (Vector((co.x, co.y, 0)) - Pp).dot(nor), tan, nor

bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bm.normal_update()
# 사용자가 만든 점(새 점 + 원본에서 옮겨진 점)
user_pts = [v.co.copy() for v in bm.verts if v.index >= len(ORIG) or (v.co - ORIG[v.index]).length > 0.002]
user_s = [ls.project(Point(p.x, p.y)) for p in user_pts if X0 < p.x < X1 and Y0 < p.y < Y1 and ls.distance(Point(p.x, p.y)) < 0.6 and LEVEL - 0.7 < p.z < LEVEL + 0.75]
print('벽 밖', sorted((round(p.x,1),round(p.y,1),round(p.z,1)) for p in user_pts if not (ls.distance(Point(p.x, p.y)) < 0.6 and LEVEL - 0.7 < p.z < LEVEL + 0.75))[:40])
def near_user(p): return min(((p - q).xy.length for q in user_pts), default=9) < KEEP_AWAY
print('사용자가 만든 점', len(user_pts), '| 이 구간 안', len(user_s), '| 벽', round(LEN, 1), 'm', '끝점', line[0].round(1), line[-1].round(1), '가장 긴 마디', round(float(seg.max()), 2))

print('자리 분포', sorted(round(x,1) for x in user_s))
if os.environ.get('PROBE'): sys.exit()
def raw(s):
    Pp, tan, nor = at(s); return [round(ground(*(Pp + nor * d).xy), 2) for d in (-1.2, -0.9, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.9)]
for q in (0.5, 1.5, 2.5, 3.5, 4.5): print('단면', q, raw(q))
if os.environ.get('PROBE2'): sys.exit()
LOHI = {}
def lohi_c(s):
    key = round(s * 4) / 4
    if key not in LOHI: LOHI[key] = lohi(key)
    return LOHI[key]
def in_region(co): return X0 - 0.3 < co.x < X1 + 0.3 and Y0 < co.y < Y1 and LEVEL - 0.75 < co.z < LEVEL + 1.7
def classify():                                             # 벽 띠의 점: 종류(벽/윗모서리/발치), s, u, 높이 h
    info = {}
    for v in bm.verts:
        if not in_region(v.co): continue
        s, u, tan, nor = su(v.co)
        if not (0.2 < s < LEN - 0.2 and -0.5 < u < 0.55): continue
        lo, hi = lohi_c(s)
        if not (lo - 0.06 < v.co.z < hi + 0.06): continue
        steep = any(abs(f.normal.z) < 0.62 for f in v.link_faces)
        if not steep: continue
        flat = any(f.normal.z > 0.8 for f in v.link_faces)
        h = (v.co.z - lo) / max(hi - lo, 1e-3)
        kind = 'rim' if (flat and h > 0.8) else 'foot' if (flat and h < 0.2) else 'wall'
        info[v] = dict(s=s, u=u, h=h, kind=kind, tan=tan, nor=nor, lo=lo, hi=hi)
    return info

# ---- 홈 자리 ----
s_from = random.uniform(0.5, 0.8)
ss = np.arange(0.4, LEN - 0.4, 0.1); cv = np.array([concave(s) for s in ss])
must = [float(ss[i]) for i in range(1, len(ss) - 1) if cv[i] > 0.2 and cv[i] >= cv[i - 1] and cv[i] > cv[i + 1]]
cuts = [s_from]
while True:
    nxt = cuts[-1] + random.uniform(*CELL)
    m = [x for x in must if cuts[-1] + CELL[0] < x < nxt + 0.3]
    if m: nxt = m[0]
    if nxt > LEN - 0.5: break
    cuts.append(nxt)
cuts = [c for c in cuts if not near_user(at(c)[0] + Vector((0, 0, LEVEL)))]

UP = Vector((0, 0, 1)); role = {}; G = []; how = []
def wall_faces_near(P0, tan, nor, lo, hi, info):
    out = []
    for f in bm.faces:
        c = f.calc_center_median()
        if abs((c - P0).dot(tan)) > 0.55 or abs(f.normal.z) > 0.75: continue
        if not (lo - 0.05 < c.z < hi + 0.05) or not all(v in info for v in f.verts): continue
        out.append(f)
    return out
def knife(s, off, tag, info, snap):
    Pp, tan, nor = at(s); lo, hi = lohi_c(s); P0 = Pp + UP * LEVEL
    pn = (Matrix.Rotation(math.radians(random.uniform(-6, 6)), 3, 'Z') @ (Matrix.Rotation(math.radians(random.uniform(-4, 4)), 3, nor) @ tan)).normalized()
    faces = wall_faces_near(P0, tan, nor, lo, hi, info)
    before = set(bm.verts)
    geom = list({v for f in faces for v in f.verts}) + list({e for f in faces for e in f.edges}) + faces
    bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-4, plane_co=P0 + pn * off, plane_no=pn, clear_inner=False, clear_outer=False)
    new = [v for v in bm.verts if v not in before]
    weld = {}
    for v in new:
        tgt = None
        if snap:                                            # 바로 옆에 기존 점이 있으면 거기에 붙인다
            near = [e.other_vert(v) for e in v.link_edges]
            near = [w for w in near if w in before and w not in role and (w.co - v.co).length < SNAP and not near_user(w.co)]
            if near: tgt = min(near, key=lambda w: (w.co - v.co).length)
        if tgt is not None: weld[v] = tgt; role[tgt] = tag
        else: role[v] = tag
    if weld: bmesh.ops.weld_verts(bm, targetmap=weld)
    return len(new), len(weld)

for gi, g in enumerate(cuts):
    info = classify()
    # 1) 기존 세로 선 찾기: 윗모서리 점 → 발치 점, 벽의 선만 따라, 홈 자리에서 벗어나지 않게
    starts = [v for v, d in info.items() if d['kind'] == 'rim' and abs(d['s'] - g) < USE_EXIST and v not in role]
    goals = {v for v, d in info.items() if d['kind'] == 'foot' and abs(d['s'] - g) < USE_EXIST and v not in role}
    best = None
    if starts and goals:
        dist = {v: 0.0 for v in starts}; prev = {}; pq = [(0.0, i, v) for i, v in enumerate(starts)]; cnt = len(pq)
        while pq:
            d, _, v = heapq.heappop(pq)
            if d > dist.get(v, 1e9): continue
            if v in goals: best = v; break
            for e in v.link_edges:
                w = e.other_vert(v)
                if w not in info or w in role or abs(info[w]['s'] - g) > USE_EXIST or info[w]['kind'] == 'rim': continue
                nd = d + e.calc_length() * (1 + 6 * abs(info[w]['s'] - g))
                if nd < dist.get(w, 1e9): dist[w] = nd; prev[w] = v; cnt += 1; heapq.heappush(pq, (nd, cnt, w))
    w_ = random.uniform(*SHOULDER); lo, hi = lohi_c(g)
    if best is not None:
        path = [best]
        while path[-1] in prev: path.append(prev[path[-1]])
        if len(path) >= 3 and not any(near_user(v.co) for v in path):
            for v in path: role[v] = ('c', gi)
            gs = float(np.mean([info[v]['s'] for v in path])); how.append('기존 선')
        else: best = None
    if best is None:
        knife(g, 0.0, ('c', gi), info, snap=False); gs = g; how.append('새로 그음')
    # 2) 어깨 선 두 줄(벽 면 위에서만, 기존 점이 가까우면 붙임)
    for tag, off in (('l', -w_), ('r', w_)):
        knife(gs, off, (tag, gi), classify(), snap=True)
    G.append(dict(s=gs, w=w_, D=random.uniform(*DEPTH), lo=lo, hi=hi))

# ---- 칸: 홈과 홈 사이. 꺾임 자리 1~2곳, 단면 하나 ----
cells = []
for a, b in zip(G[:-1], G[1:]):
    sa, sb = a['s'] + a['w'], b['s'] - b['w']
    fr = [random.uniform(0.35, 0.65)] if sb - sa < 0.6 else [random.uniform(0.22, 0.4), random.uniform(0.6, 0.78)]
    arc = random.uniform(*ARC)
    pts = [(sa, random.uniform(*SH_OUT))] + [(sa + (sb - sa) * f, arc * random.uniform(0.7, 1.0)) for f in fr] + [(sb, random.uniform(*SH_OUT))]
    cells.append(dict(sa=sa, sb=sb, pts=pts, pk=random.randrange(len(PROFILES)), peak=random.uniform(*PEAK)))
nb = 0
for ci, c in enumerate(cells):                              # 칸 안 꺾임 선(벽 면 위에서만, 기존 점이 가까우면 붙임)
    for bs, _ in c['pts'][1:-1]:
        n, w = knife(bs, 0.0, ('b', ci), classify(), snap=True); nb += 1
# 선을 그으며 생긴 여러 각 면은 삼각형으로 나눠 둔다(점을 옮긴 뒤 접히지 않게)
rv = set(role)
bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4 or (len(f.verts) == 4 and any(v in rv for v in f.verts))])
bm.normal_update()
info = classify()

def contour(c, s):
    p = c['pts']
    if s <= p[0][0]: return p[0][1]
    for (s0, u0), (s1, u1) in zip(p[:-1], p[1:]):
        if s <= s1: return u0 + (u1 - u0) * (s - s0) / max(s1 - s0, 1e-6)
    return p[-1][1]

# ---- 점 옮기기(지금 자리에서, 벽에 수직인 방향으로) ----
moved = dict(홈=0, 어깨=0, 면=0, 꼭지=0); tops = []
topv = {}                                                   # 홈마다 맨 위 점(윗모서리가 둥글어 '윗모서리 점'으로 안 잡히는 곳도 있어서)
for v, r in role.items():
    if r[0] == 'c' and v in info and (r[1] not in topv or v.co.z > topv[r[1]].co.z): topv[r[1]] = v
print('홈 맨 위 점 높이', [(round(info[v]['h'], 2), info[v]['kind']) for v in topv.values()])
for ci, c in enumerate(cells):                              # 면 가운데 점 하나: 가장 많이 나오는 꺾임 자리의 몸통 높이에 가장 가까운 기존 점
    sp = max(c['pts'][1:-1], key=lambda q: q[1])[0]; hp = max(PROFILES[c['pk']], key=lambda q: q[1])[0]
    cand = [v for v, d in info.items() if v not in role and d['kind'] == 'wall' and c['sa'] < d['s'] < c['sb'] and not near_user(v.co)]
    c['peak_v'] = min(cand, key=lambda v: abs(info[v]['s'] - sp) + 0.6 * abs(info[v]['h'] - hp)) if cand else None
for v, d in info.items():
    if near_user(v.co): continue
    r = role.get(v); nor = d['nor']; h = d['h']
    if r is not None and r[0] == 'c':
        g = G[r[1]]; k = min(1.0, max(h, 0) / FOOT_FADE)
        v.co -= nor * g['D'] * k; moved['홈'] += 1
        if v is topv.get(r[1]) and h > 0.7: v.co.z -= TOP_DIP; tops.append((v, nor.copy(), v.co.z + TOP_DIP))
        if d['kind'] == 'wall': v.co += d['tan'] * random.uniform(-0.02, 0.02)
        continue
    ci = next((q for q, c in enumerate(cells) if c['sa'] - 0.02 <= d['s'] <= c['sb'] + 0.02), None)
    if ci is None: continue
    c = cells[ci]
    if d['kind'] == 'foot': continue                        # 발치 점은 그대로
    du = contour(c, d['s']) * prof(c['pk'], h) * min(1.0, max(h, 0) / FOOT_FADE)
    if v is c['peak_v']: du += c['peak']; moved['꼭지'] += 1
    if d['kind'] == 'wall':
        du += random.uniform(-UJ, UJ); v.co.z += random.uniform(-ZJ, ZJ)
    v.co += nor * du
    moved['어깨' if r is not None else '면'] += 1
# 홈 선을 윗면으로 한두 칸 더: 윗모서리 홈 점에서 뒤로 가는 선을 두 번 나눠, 가까운 점은 반쯤 낮고 먼 점에서 윗면 높이로 돌아옴
ext = 0
print('윗모서리 홈 점', len(tops), [(round(v.co.z,2), round(hi,2), [(round((e.other_vert(v).co-v.co).xy.length,2), round((e.other_vert(v).co-v.co).xy.normalized().dot(-nor.xy),2), round(e.other_vert(v).co.z,2), e.other_vert(v) in role) for e in v.link_edges]) for v, nor, hi in tops][:3])
for v, nor, hi in tops:
    best = None
    for e in v.link_edges:
        w = e.other_vert(v); dv = w.co - v.co; hl = Vector((dv.x, dv.y, 0))
        if w in role or hl.length < TOP_EXT[0] + 0.08 or abs(w.co.z - hi) > 0.25: continue
        dot = hl.normalized().dot(-nor)
        if dot > 0.35 and (best is None or dot > best[0]): best = (dot, e, w)
    if best is None: continue
    _, e, w = best; z_far = w.co.z
    for dist, zf in ((TOP_EXT[1], 0.0), (TOP_EXT[0], 0.5)):
        L = e.calc_length()
        if L < dist + 0.08: continue
        e2, nv = bmesh.utils.edge_split(e, v, dist / L)
        nv.co.z = z_far - TOP_DIP * zf; role[nv] = ('t', 0); ext += 1
        e = bm.edges.get((v, nv)) or e
bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3 and any(x in role for x in f.verts)])
bm.normal_update(); nf0 = len(me.polygons)
bm.to_mesh(me); bm.free(); me.update()
print('홈', [(round(g['s'], 1), round(g['D'], 2), w) for g, w in zip(G, how)])
print('꺾임 선', nb, '| 윗면으로 이은 점', ext)
print('칸(꺾임 수, 단면)', [(len(c['pts']) - 2, c['pk'] + 1) for c in cells], '| 옮긴 점', moved, '| 면', nf0, '→', len(me.polygons))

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
cx, cy = float(line[:, 0].mean()), float(line[:, 1].mean())
shot('groove_fold_v5_close_raw.png', Vector((cx, cy, 1.6)) - fwd * 120, 8.5)
mid = at((G[0]['s'] + G[-1]['s']) / 2)[0]
shot('groove_fold_v5_zoom_raw.png', Vector((mid.x, mid.y, 1.9)) - fwd * 120, 5.5)
shot('groove_fold_v5_beach_raw.png', Vector((0, 0.6, 1.1)) - fwd * 120, 20)
shot('groove_fold_v5_top_raw.png', Vector((cx, cy, 60)), 8.5, rot=(0, 0, 0))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART, 'groove_fold_v5.blend'))
