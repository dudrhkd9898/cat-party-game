# 냥봉섬 홈 접어 넣기 1차 (2026-12-09): 사용자가 Blender에서 직접 판 홈 3개(art/island/user_groove_example.blend)의 방식을 그대로 따라
# 같은 구간의 나머지 벽에 홈을 이어서 판다. 사용자가 만든 홈과 그 둘레는 건드리지 않는다.
#  사용자 방식: 나이프로 홈 선을 긋되 원래 모서리를 만날 때마다 조금 꺾음 → 선을 벽 안쪽으로 밀어 넣음 → 둘레 점을 옮겨 다듬음.
#  측정값: 깊이 10~24cm(윗면 쪽 끝은 2~9cm), 둘레 점 5~20cm 이동, 가끔 한쪽을 5~11cm 바깥으로 불룩하게. 면을 도려내지 않고 접어 넣음.
# 실행: python3 groove_fold_v1.py (bpy 5.3, contourpy) → art/island/groove_fold_v1.blend, groove_fold_v1_close_raw.png, _beach_raw.png
import bpy, bmesh, math, os, random, sys
import numpy as np
from contourpy import contour_generator
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import surface_rule
ART = os.path.join(HERE, '..', '..', '..', 'art', 'island')
random.seed(int(os.environ.get('SEED', 4)))

# ---- 손볼 값 ----
X0, X1, Y0, Y1 = -7.6, -0.9, 0.4, 5.2   # 시험 구간(첫 선반 벽)
LEVEL = 1.5
CELL = (0.5, 1.35)               # 홈 사이 간격(불규칙)
DEPTH = (0.10, 0.24)             # 홈 깊이(사용자 예시에서 잰 범위)
TOP_END = (0.02, 0.09)           # 윗면 쪽 끝의 깊이
KINK = 0.035                     # 홈 선이 모서리마다 꺾이는 폭
OUT_FROM, OUT_TO = 0.15, 0.62    # 홈에서 이 거리 사이의 벽 점을 바깥으로 내밈
OUT = (0.04, 0.11)               # 내미는 양(사용자 예시에서 잰 범위)
BIG = (0.3, (0.10, 0.20))        # 돌 한 칸 가운데를 더 크게 불룩하게: 확률, 양
SIDE = 0.22                      # 홈 양옆 이만큼 안의 점을 같이 옮김
SIDE_IN = 0.18                   # 옆 점이 따라 들어가는 정도(홈 깊이의 배수)
BULGE = (0.2, (0.04, 0.08))      # 한쪽을 바깥으로 불룩하게: 확률, 폭
KEEP_AWAY = 0.55                 # 사용자가 판 홈에서 이만큼 안에는 새로 파지 않음
SKIP_LEFT = 1.3                  # 왼쪽 끝(더 높은 벽과 만나는 구석)은 파지 않음
N_ORIG = 30363                   # 원래 지형의 점 수(이보다 번호가 큰 점 = 사용자가 만든 홈)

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
def profile(s):
    Pp, tan, nor = at(s)
    def walk(sign):
        prev = ground(*Pp.xy)
        for d in np.arange(0.04, 0.8, 0.04):
            z = ground(*(Pp + nor * d * sign).xy)
            if abs(z - prev) < 0.015: return d - 0.04, prev
            prev = z
        return 0.76, prev
    df, lo = walk(1); dt, hi = walk(-1)
    return min(df, 0.5), max(lo, LEVEL - 0.6), min(dt, 0.5), min(hi, LEVEL + 0.65)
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

UP = Vector((0, 0, 1)); info = []; done = []
for g in cuts:
    Pp, tan, nor = at(g); df, lo, dt, hi = profile(g)
    P0 = Pp + UP * LEVEL
    # 1) 나이프: 벽을 세로로 지나는 면으로 그 둘레의 면만 자름(자른 자리마다 원래 모서리 위에 새 점이 생김)
    pn = (Matrix.Rotation(math.radians(random.uniform(-8, 8)), 3, 'Z') @ (Matrix.Rotation(math.radians(random.uniform(-6, 6)), 3, nor) @ tan)).normalized()
    reach_top = dt + random.uniform(0.04, 0.10)                # 윗면 위로는 조금만(길게 올리면 풀밭에 뾰족한 조각이 생김)
    def in_band(c, pad=0.0, P0=P0, nor=nor, reach_top=reach_top, df=df, lo=lo, hi=hi):   # 값을 이 홈의 것으로 묶어 둠
        u = (c - P0).dot(nor)
        return -reach_top - pad < u < df + 0.04 + pad and lo - 0.04 - pad < c.z < hi + 0.12 + pad
    faces = [f for f in bm.faces if abs((f.calc_center_median() - P0).dot(tan)) < 0.5 and in_band(f.calc_center_median(), 0.04)]
    before = set(bm.verts)
    geom = list({v for f in faces for v in f.verts}) + list({e for f in faces for e in f.edges}) + faces
    bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-4, plane_co=P0, plane_no=pn, clear_inner=False, clear_outer=False)
    bm.normal_update()
    new = [v for v in bm.verts if v not in before and in_band(v.co)]
    if len(new) < 3: continue
    D = random.uniform(*DEPTH)
    # 2) 선을 안으로 밀어 넣음(윗면 쪽 끝으로 갈수록 얕게) + 모서리마다 조금 꺾임
    umin = min((v.co - P0).dot(nor) for v in new)
    for v in new:
        u = (v.co - P0).dot(nor)
        if u < -dt and v.normal.z > 0.6:                      # 윗면 위의 점
            t = (u + dt) / min(umin + dt, -1e-3); d = D * 0.6 * (1 - t) + random.uniform(*TOP_END) * t
        else: d = D * (0.85 if u > df - 0.08 else 1.0)
        nv = v.normal.copy()
        v.co += -(nv * 0.5 + nor * 0.5 * (0 if nv.z > 0.6 else 1)).normalized() * d + tan * random.uniform(-KINK, KINK)
    done.append(dict(s=g, P0=P0, pn=pn, nor=nor, lo=lo, hi=hi, band=in_band, new=set(new)))
    info.append((round(g, 1), len(new), round(D, 2)))

# 3) 홈 옆의 원래 점은 따라 들어가지 않는다. 오히려 조금 튀어나오게(사용자 예시 분석: 홈에서 0.2~0.65m 떨어진 벽 점이 4~11cm 바깥으로,
#    홈 바로 옆 0.15m 안과 윗면 점은 거의 그대로). 가끔 돌 한 칸 가운데를 더 크게 불룩하게(예시에서 15~36cm, 여기서는 조금 약하게).
allnew = set().union(*[d['new'] for d in done]) if done else set()
big = {k for k in range(len(done) - 1) if random.random() < BIG[0]}          # k번째와 k+1번째 홈 사이 칸
big_amt = {k: random.uniform(*BIG[1]) for k in big}
side_amt = {(k, sgn): random.uniform(*OUT) for k in range(len(done)) for sgn in (-1, 1)}
moved = 0
for v in bm.verts:
    if v in allnew or v.index >= N_ORIG or v.normal.z > 0.75: continue
    k = min(range(len(done)), key=lambda q: abs((v.co - done[q]['P0']).dot(done[q]['pn'])) + (0 if done[q]['band'](v.co) else 9), default=None)
    if k is None: continue
    d = done[k]
    if not d['band'](v.co) or v.co.z < d['lo'] + 0.05 or near_user(v.co): continue
    t = (v.co - d['P0']).dot(d['pn']); a = abs(t); out = 0.0
    if OUT_FROM < a < OUT_TO:                                               # 홈 옆 띠: 가운데(약 0.35m)에서 가장 많이
        w = math.sin(math.pi * (a - OUT_FROM) / (OUT_TO - OUT_FROM))
        out = side_amt[(k, 1 if t > 0 else -1)] * w * random.uniform(0.7, 1.15)
    kk = k if t > 0 else k - 1                                              # 이 점이 속한 칸
    if kk in big and 0 <= kk < len(done) - 1:
        wid = abs((done[kk + 1]['P0'] - done[kk]['P0']).dot(done[kk]['pn'])); pos = abs((v.co - done[kk]['P0']).dot(done[kk]['pn'])) / max(wid, 1e-3)
        if 0.15 < pos < 0.85: out += big_amt[kk] * math.sin(math.pi * (pos - 0.15) / 0.7)
    if out > 0:
        v.co += (v.normal * 0.6 + d['nor'] * 0.4).normalized() * out; moved += 1
print('바깥으로 내민 점', moved, '| 크게 불룩한 칸', sorted(big))
bm.normal_update(); nf0 = len(me.polygons)
bm.to_mesh(me); bm.free(); me.update()
print('벽', round(LEN, 1), 'm | 사용자가 판 홈의 점', len(user_pts), '| 새 홈(위치, 선의 점 수, 깊이)', info, '| 면', nf0, '→', len(me.polygons))

surface_rule.apply(isl)
KEEP = {'Island', 'Sea', 'Waterfall', 'FaceHoles', 'Stone'}
for o in bpy.data.objects:
    if o.type == 'MESH' and o.name not in KEEP: o.hide_render = True; o.hide_viewport = True
cam = sc.camera; sc.cycles.samples = 48
fwd = Vector((0, math.sin(math.radians(60)), -math.cos(math.radians(60))))
def shot(name, loc, scale):
    cam.location = loc; cam.data.ortho_scale = scale
    sc.render.filepath = os.path.join(ART, name); bpy.ops.render.render(write_still=True)
shot('groove_fold_v1_close_raw.png', Vector(((X0 + X1) / 2, 2.6, 1.6)) - fwd * 120, 8.5)
shot('groove_fold_v1_beach_raw.png', Vector((0, 0.6, 1.1)) - fwd * 120, 20)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART, 'groove_fold_v1.blend'))
