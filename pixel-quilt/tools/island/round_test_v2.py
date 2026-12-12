# 냥봉섬: 둥근 덩어리와 평평한 덩어리를 섞어 놓는 시험 2차 (2026-12-10 사용자: 그대로인 면도 매력 있으니 섞어서 배치)
# 1차(round_test_v1.py)와 같은 방법으로 빚되, east 구간의 덩어리 가운데 일부만 둥글게 하고 나머지는 9차 모양 그대로 둔다.
#   한 덩어리 = 홈 선과 홈 선 사이의 벽. 둥글게 할 덩어리는 그 사이의 벽 면을 걷어 내고, 같은 테두리(양쪽 홈 선·윗모서리·발치) 안에
#   앞판(비스듬한 변을 가진 여섯 각 판, 원래 앞면보다 조금 앞으로) + 판에서 테두리로 내려가는 비탈 면들로 다시 채운다.
# 9차 결과(groove_fold_v8.blend)는 그대로 두고 새 파일에 만든다. 테두리 점은 하나도 옮기지 않으므로 이웃 덩어리·윗면·바닥·직접 만드신 벽은 그대로다.
# 실행: python3 round_test_v2.py      → art/island/round_test_v2.blend (+ 확인 숫자)
#   SRC·LINES·OUT 읽을 벽 파일·홈 선 기록·결과 파일(벽을 더 만든 뒤 다시 섞을 때: SRC=groove_fold_v9.blend LINES=groove_fold_v9_lines.json OUT=round_test_v3.blend)
#   STONES="1-2,2-3,3-4,4-5" 살펴볼 덩어리(east 구간의 홈 번호 쌍, 1차와 같은 순서) · FLAT="2-3" 그 가운데 그대로 둘 덩어리
#     (그대로 두는 덩어리도 주사위는 똑같이 굴려서, 둥글게 하는 덩어리는 1차에서 사용자가 좋다고 한 모양과 똑같이 나온다)
#   SEED · BULGE(앞으로 내미는 정도 m) · PLATE·PLATE_Z(앞판 크기 비율)
#   새 면에는 면 층 'stone' = 1 을 적어 둔다 → export_slice.py 가 화면으로 보낼 때 표시(누운 면도 바위색, 틈 그늘은 홈 선 가까이만).
# 돌린 뒤: python3 wall_same.py groove_fold_v8.blend round_test_v2.blend (직접 만드신 점·다른 구간이 그대로인지)
#          NAME=island-slice-round python3 export_slice.py art/island/round_test_v2.blend (시험 화면의 '벽 모양: 섞기'용 지형)
#          python3 rim_map.py art/island/round_test_v2.blend (윗면 가장자리의 바위 테 지도)
import bpy, bmesh, json, math, os, random, sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from mathutils.geometry import delaunay_2d_cdt
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import surface_rule, groove_lines
ART = os.path.abspath(os.path.join(HERE, '..', '..', '..', 'art', 'island'))
def _art(key, default):                                   # 파일 이름은 환경 변수로 바꿀 수 있다(art/island 안의 이름 또는 전체 경로)
    v = os.environ.get(key) or default; return v if os.path.isabs(v) else os.path.join(ART, v)
SRC = _art('SRC', 'groove_fold_v8.blend'); LINES = _art('LINES', 'groove_fold_v8_lines.json'); OUT = _art('OUT', 'round_test_v2.blend')
SEG = os.environ.get('SEG', 'east')
STONES = [tuple(int(x) for x in s.split('-')) for s in os.environ.get('STONES', '1-2,2-3,3-4,4-5').split(',')]
FLAT = set(tuple(int(x) for x in s.split('-')) for s in os.environ.get('FLAT', '2-3').split(',') if s)      # 그대로 둘 덩어리
SEED = int(os.environ.get('SEED', 3))
BULGE = float(os.environ.get('BULGE', 0.16))      # 앞판을 원래 앞면보다 얼마나 앞으로(m)
PLATE = float(os.environ.get('PLATE', 0.30))      # 앞판 반지름(가로) = 덩어리 폭의 이 비율
PLATE_Z = float(os.environ.get('PLATE_Z', 0.27))  # 앞판 반지름(세로) = 덩어리 높이의 이 비율(위 비탈이 땅처럼 눕지 않게 너무 키우지 않음)
DEEP = float(os.environ.get('DEEP', 0.9))         # 벽 앞면에서 이만큼보다 깊은 점이 든 면은 건드리지 않음(m)
STEEP = surface_rule.P['STEEP']

bpy.ops.wm.open_mainfile(filepath=SRC)
isl = bpy.data.objects['Island']; me = isl.data
bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table(); bm.edges.ensure_lookup_table()
fresh = bm.verts.layers.float.get('fresh')
stone = bm.faces.layers.int.get('stone') or bm.faces.layers.int.new('stone')      # 다시 빚은 면 표시(내보낼 때 함께 보냄: 누운 면도 바위색으로)
n_open0 = sum(1 for e in bm.edges if len(e.link_faces) != 2)
kd = KDTree(len(bm.verts))
for v in bm.verts: kd.insert(v.co, v.index)
kd.balance()

# 홈 선 기록 → 점·모서리
lines = json.load(open(LINES)); groove = {}; groove_edges = set()
for ln in lines:
    if ln['kind'] != 'groove': continue
    vs = []
    for p in ln['pts']:
        if p is None: vs.append(None); continue
        co, idx, d = kd.find(Vector(p)); vs.append(bm.verts[idx] if d < 1e-3 else None)
    for a, b, ok in zip(vs[:-1], vs[1:], ln['link']):
        if ok and a is not None and b is not None:
            e = bm.edges.get((a, b))
            if e is not None: groove_edges.add(e)
    if ln['seg'] == SEG: groove[ln['groove']] = [v for v in vs if v is not None]
# 홈이 윗면을 파고든 자리의 면은 건드리지 않는다(2차): 덩어리의 위쪽 테두리가 벽 윗모서리를 따라 깔끔하게 지나가고,
#   그 자리는 화면에서 '윗면 바위 테'(rim_map.py)가 덩어리 윗면으로 덮어 칠한다.
notch = groove_lines.notch_faces(bm, LINES, STEEP)
bvh = BVHTree.FromBMesh(bm)
rnd = random.Random(SEED); report = []

def wall_part(vs):
    """홈 선 가운데 벽에 붙은 부분만(아래에서 위로). 홈 선은 발치 앞 바닥과 윗면 안쪽으로도 이어져 있어서(꼬리),
    가파르게 서 있는 토막이 이어진 구간 가운데 가장 높이 오르는 것을 벽 부분으로 본다."""
    if vs[0].co.z > vs[-1].co.z: vs = vs[::-1]
    steep = [(b.co.z - a.co.z) / max(math.hypot(b.co.x - a.co.x, b.co.y - a.co.y), 1e-6) >= 0.8 for a, b in zip(vs[:-1], vs[1:])]
    best = (0, 0, 1); i = 0
    while i < len(steep):
        if not steep[i]: i += 1; continue
        j = i
        while j < len(steep) and steep[j]: j += 1
        gain = vs[j].co.z - vs[i].co.z
        if gain > best[0]: best = (gain, i, j)
        i = j
    return vs[best[1]:best[2] + 1]

for (ga, gb) in STONES:
    A, B = wall_part(groove[ga]), wall_part(groove[gb])
    za0, za1 = A[0].co.z, A[-1].co.z; zb0, zb1 = B[0].co.z, B[-1].co.z
    mid = lambda L: sum((v.co for v in L), Vector()) / len(L)
    t = mid(B) - mid(A); t.z = 0; t.normalize(); o = Vector((t.y, -t.x, 0)); O = A[0].co.copy()
    S = lambda p: (p - O).dot(t); U = lambda p: (p - O).dot(o)
    def s_at(L, z):                                  # 홈 선의 높이 z 에서의 가로 자리
        L = sorted(L, key=lambda v: v.co.z)
        if z <= L[0].co.z: return S(L[0].co)
        for a, b in zip(L[:-1], L[1:]):
            if z <= b.co.z: return S(a.co) + (S(b.co) - S(a.co)) * (z - a.co.z) / max(b.co.z - a.co.z, 1e-6)
        return S(L[-1].co)
    # 씨앗 면: 두 홈 선 가운데, 가운데 높이에서 벽 쪽으로 쏜 선이 닿는 면
    zc = (max(za0, zb0) + min(za1, zb1)) / 2
    pm = O + t * ((s_at(A, zc) + s_at(B, zc)) / 2) + Vector((0, 0, zc - O.z)) + o * ((U(mid(A)) + U(mid(B))) / 2 + 1.5)
    hit = bvh.ray_cast(pm, -o, 4.0)
    if hit[0] is None: report.append('%d-%d: 씨앗 면을 못 찾음' % (ga, gb)); continue
    seed = bm.faces[hit[2]]
    # 벽 면만 고른다: 윗면 안쪽으로 깊이 물러난 홈 꼬리 둘레의 면은 그대로 둔다.
    u_seed = U(seed.calc_center_median()); u_lo = u_seed - DEEP
    region = {seed}; stack = [seed]
    while stack:
        f = stack.pop()
        for e in f.edges:
            if e in groove_edges: continue
            for g in e.link_faces:
                if g in region or g in notch or g.normal.z >= STEEP: continue
                c = g.calc_center_median(); sc = S(c)
                if not (s_at(A, c.z) - 0.03 <= sc <= s_at(B, c.z) + 0.03) or min(U(v.co) for v in g.verts) < u_lo: continue
                region.add(g); stack.append(g)
    # 테두리 고리
    bedges = [e for f in region for e in f.edges if sum(1 for g in e.link_faces if g in region) == 1]
    bedges = list(set(bedges)); nb = {}
    for e in bedges:
        for v in e.verts: nb.setdefault(v, []).append(e)
    if any(len(x) != 2 for x in nb.values()): report.append('%d-%d: 테두리가 한 고리가 아님(면 %d)' % (ga, gb, len(region))); continue
    loop = [bedges[0].verts[0]]; e = bedges[0]
    while True:
        v = e.other_vert(loop[-1])
        if v is loop[0]: break
        loop.append(v); e = [x for x in nb[v] if x is not e][0]
    if len(loop) != len(bedges): report.append('%d-%d: 테두리 고리가 여러 개' % (ga, gb)); continue
    P2 = [(S(v.co), v.co.z) for v in loop]
    if sum(P2[i][0] * P2[(i + 1) % len(P2)][1] - P2[(i + 1) % len(P2)][0] * P2[i][1] for i in range(len(P2))) < 0: loop.reverse(); P2.reverse()
    # 원래 앞면(바깥을 똑바로 보는 면)의 평면: u = a + b·s + c·z
    import numpy as np
    front = [f for f in region if f.normal.dot(o) > 0.85] or list(region)
    M = np.array([[1, S(v.co), v.co.z] for f in front for v in f.verts]); Y = np.array([U(v.co) for f in front for v in f.verts])
    coef = np.linalg.lstsq(M, Y, rcond=None)[0]
    u_med = float(np.median(Y))                      # 평면이 심하게 기울게 맞춰져도 앞판이 엉뚱한 깊이로 가지 않게 가운데값 둘레로 묶음
    plane = lambda s, z: u_med + max(-0.06, min(0.06, float(coef[0] + coef[1] * s + coef[2] * z) - u_med))
    # 앞판: 비스듬한 변을 가진 여섯 각 판
    ss = [p[0] for p in P2]; zz = [p[1] for p in P2]
    zs = sorted(zz); z0, z1 = zs[int(0.15 * len(zs))], zs[int(0.85 * len(zs))]      # 테두리의 아래·위(튀는 점 몇 개는 빼고)
    s0, s1 = s_at(A, (z0 + z1) / 2), s_at(B, (z0 + z1) / 2); W, H = s1 - s0, z1 - z0
    cs, cz = s0 + W * (0.5 + rnd.uniform(-0.05, 0.05)), z0 + H * (0.5 + rnd.uniform(-0.05, 0.03))
    th0 = rnd.uniform(0, 60); plate = []
    for k in range(6):
        th = math.radians(th0 + 60 * k + rnd.uniform(-11, 11)); r = 1 + rnd.uniform(-0.16, 0.16)
        plate.append((cs + PLATE * W * r * math.cos(th), cz + PLATE_Z * H * r * math.sin(th)))
    bulge = BULGE * (1 + rnd.uniform(-0.2, 0.2))
    if (ga, gb) in FLAT: report.append('%d-%d: 폭 %.2fm 높이 %.2fm · 그대로 둠(평평한 덩어리)' % (ga, gb, W, H)); continue
    # 테두리 고리 안을 삼각형으로 채운다(앞판의 변은 반드시 모서리로 남게). 펼친 좌표 = (가로, 높이 - 0.5 × 깊이):
    #   윗모서리의 점들은 높이가 비슷하고 깊이만 달라서, 깊이를 섞어야 서로 겹치지 않는다. 펼친 그림에서 겹치지 않게 나누므로 접히는 면이 없다.
    #   테두리 점끼리만 이은 면은 땅처럼 누울 수 있는데, 새 면에는 모두 '돌' 표시를 해 두어 화면에서 풀·모래가 아니라 바위색으로 칠한다.
    kf = [0.5]; D2 = lambda sv, zv, uv: Vector((sv, zv - kf[0] * uv))
    n0 = len(P2)
    cons = [(i, (i + 1) % n0) for i in range(n0)] + [(n0 + k, n0 + (k + 1) % 6) for k in range(6)]
    plate0 = plate; ok = False
    for kf[0], shrink in [(k_, s_) for k_ in (0.5, 0.25, 0.0, 0.8) for s_ in (1.0, 0.85, 0.7)]:   # 펼친 그림에서 변이 엇갈리면 깊이를 섞는 정도·앞판 크기를 바꿔 다시
        bco = [D2(S(v.co), v.co.z, U(v.co)) for v in loop]
        if sum(bco[i].x * bco[(i + 1) % n0].y - bco[(i + 1) % n0].x * bco[i].y for i in range(n0)) < 0: continue
        plate = [(cs + (q[0] - cs) * shrink, cz + (q[1] - cz) * shrink) for q in plate0]
        coords = bco + [D2(q[0], q[1], plane(q[0], q[1]) + bulge) for q in plate] + [D2(cs, cz, plane(cs, cz) + bulge + 0.02)]
        vc, ve, vf, ov, oe, of_ = delaunay_2d_cdt(coords, cons, [list(range(n0))], 1, 1e-5)
        if len(vc) == len(coords): ok = True; break
    if not ok: report.append('%d-%d: 삼각형 나누기에서 점 수가 달라짐(%d → %d)' % (ga, gb, len(coords), len(vc))); continue
    order = [x[0] for x in ov]                        # 결과 점 → 넣은 점 번호
    fr = sum(v[fresh] for v in loop) / len(loop) if fresh is not None else 0
    bmesh.ops.delete(bm, geom=list(region), context='FACES')
    def new_vert(sv, zv, extra=0.0):
        v = bm.verts.new(O + t * sv + Vector((0, 0, zv - O.z)) + o * (plane(sv, zv) + bulge + extra))
        if fresh is not None: v[fresh] = fr
        return v
    allv = loop + [new_vert(*q) for q in plate] + [new_vert(cs, cz, 0.02)]      # 테두리 + 앞판의 여섯 점 + 가운데(살짝 더 볼록)
    made = 0; flipped = 0; flat = 0
    for tri in vf:
        vs = [allv[order[i]] for i in tri]
        if len(set(vs)) < 3: continue
        nrm = (vs[1].co - vs[0].co).cross(vs[2].co - vs[0].co)
        if nrm.length < 1e-10: continue
        if nrm.dot(o) < 0: flipped += 1
        try:
            nf = bm.faces.new(vs); made += 1; nf.normal_update(); flat += nf.normal.z >= STEEP; nf[stone] = 1
        except ValueError: pass
    ys = [v.co.y for v in loop]
    report.append('%d-%d: 폭 %.2fm 높이 %.2fm · 걷어 낸 면 %d → 새 면 %d · 테두리 점 %d(y %.2f~%.2f) · 앞으로 %.0fcm · 앞판 크기 %.0f%% · 뒤를 보는 새 면 %d · 누운 새 면(바위색 윗면이 됨) %d' % (ga, gb, W, H, len(region), made, n0, min(ys), max(ys), bulge * 100, shrink * 100, flipped, flat))
    bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table(); bm.edges.ensure_lookup_table(); bm.normal_update()
    bvh = BVHTree.FromBMesh(bm)

bm.normal_update()
n_open1 = sum(1 for e in bm.edges if len(e.link_faces) != 2)
zero = sum(1 for f in bm.faces if f.calc_area() < 1e-9)
bm.to_mesh(me); bm.free(); me.update()
surface_rule.apply(isl)                               # 민물까지 거리 다시 계산 + 표면 규칙 재질(Blender 에서 볼 때)
bpy.ops.wm.save_as_mainfile(filepath=OUT)
for r in report: print(r)
print('열린 모서리(면이 둘이 아닌 모서리): 전 %d → 후 %d · 넓이 0인 면 %d · 점 %d 면 %d' % (n_open0, n_open1, zero, len(me.vertices), len(me.polygons)))
print('저장', OUT)
