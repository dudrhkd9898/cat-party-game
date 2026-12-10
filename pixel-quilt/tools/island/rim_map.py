# 냥봉섬: 윗면 가장자리의 '바위 테' 지도 (2026-12-10 사용자: 영상처럼 덩어리와 만나는 윗면의 모서리를 둥글고 일정하게 정리 + 그 자리에 바위 모양 채색, 음영도 자리 맞춰서)
# 참고 영상의 돌 띠는 덩어리마다 밝은 윗면이 보이고, 그 윗면이 풀과 만나는 선이 둥글고 고르다. 덩어리 사이는 어두운 틈.
# 우리 벽은 윗모서리에서 곧바로 풀이 시작되고 그 선이 삼각형 조각을 따라 들쭉날쭉하다.
#   → 섬 모양은 그대로 두고, 위에서 내려다본 지도로 "덩어리 윗면(바위색)"과 "덩어리 사이 틈"의 자리를 정한다.
#     화면(pixel-quilt/src/island-look.js)이 윗면(풀·모래 면)을 그릴 때 이 지도를 읽어 바위색·틈 색으로 칠한다.
# 덩어리 하나의 윗면 = 양쪽 홈 선(윗면 위로 이어진 꼬리까지) 사이, 벽 윗모서리에서 뒤로 DEPTH m 까지.
#   뒤쪽 선은 윗모서리와 나란하되 가운데가 살짝 더 깊은 둥근 선, 모퉁이는 둥글게(ROUND). 틈은 홈 선 자리에 그대로 맞춘다.
# 직접 만드신 벽(구간 이름 user, 2026-12-10 사용자: 직접 만든 곳도 넣어줘)은 홈 선 기록이 없으므로 모양에서 찾는다:
#   벽 선(손대기 전 지형의 등고선)을 따라가는 좌표 (s, u) 로 윗모서리를 촘촘히 재고, 윗모서리가 뒤로 쑥 들어간 꼭지(V 홈이 윗면을 파고든 끝)를 홈 자리로 본다.
#   벽이 굽어 있으므로 덩어리 윗면도 그 좌표에서 만든 뒤 땅 좌표로 옮긴다(옆선 = 벽에 수직인 선). 벽 모양은 읽기만 한다.
# 세밀하게 칠하기용 둘째 지도(2026-12-10 사용자: 이끼가 넘어온 구역 · 윗면과 앞면이 이어지는 곳의 음영 나누기 · 홈 그늘):
#   덩어리 안에서의 가로 자리, 벽이 뻗은 방향, 덩어리마다 다른 값 하나를 담는다 → 화면이 덩어리마다 해 쪽·해 반대쪽을 가려 칠할 수 있다.
# 실행: python3 rim_map.py [결과.blend]   → pixel-quilt/public/island/island-rim.png · island-rim2.png · island-rim.json
#   SEGS="user|na,east,da" 테를 만들 구간(벽을 따라 이어진 순서대로 쉼표, 서로 이어지지 않는 벽은 | 로 가름. user = 직접 만드신 벽)
#   DEPTH·DEPTH_J(깊이와 덩어리마다 흩는 폭 m) · BULGE(가운데가 더 깊은 정도 m) · GAP(덩어리 사이 틈 폭 m) · ROUND(모퉁이 반지름 m) · SEED
#   USER_RECESS(직접 만드신 벽: 윗모서리가 둘레보다 이만큼 넘게 들어간 꼭지 = 홈, m) · USER_S="0.65,1.47,…"(홈 자리를 직접 적기, 벽 선 위 m)
#   DEBUG=그림.png 이면 위에서 본 확인 그림(윗모서리 점·홈 선·덩어리 윗면)을 따로 저장
# 그림 1 (island-rim.png, RGB): R = 덩어리 윗면까지 거리, G = 테 전체(윗면 + 틈)까지 거리(둘 다 128 = 경계, 어두운 쪽이 안, 밝기 0~255 = -RANGE~+RANGE m),
#            B = 그 자리 벽 윗모서리의 높이(0~255 = z0~z1). 덩어리 윗면은 벽 앞쪽으로도 0.9m 까지 이어 그려 둔다(벽 앞면이 자기 덩어리를 찾는 데 씀).
# 그림 2 (island-rim2.png, RGB): R = 덩어리 안 가로 자리(0 = 밖에서 볼 때 왼쪽 홈, 255 = 오른쪽 홈), G = 벽이 오른쪽으로 뻗은 방향(각도 -180~180° → 0~255),
#            B = 덩어리마다 다른 값(0~255). 그림 위쪽 = y 큰 쪽(섬 안쪽). 물가 지도(island-shore.png)와 같은 방식.
import bpy, bmesh, json, math, os, random, sys
import numpy as np
from mathutils import Vector
from shapely.geometry import Polygon, MultiPolygon
from shapely.ops import unary_union
from scipy.ndimage import distance_transform_edt as edt
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import surface_rule, groove_lines
ART = os.path.abspath(os.path.join(HERE, '..', '..', '..', 'art', 'island'))
argv = [a for a in sys.argv[1:] if not a.startswith('-')]
SRC = os.path.abspath(argv[0]) if argv else os.path.join(ART, 'round_test_v2.blend')
LINES = os.path.join(ART, 'groove_fold_v8_lines.json')
OUT = os.path.abspath(os.path.join(HERE, '..', '..', 'public', 'island'))
CHAINS = [[s for s in grp.split(',') if s] for grp in os.environ.get('SEGS', 'user|na,east,da').split('|')]      # 폭포 왼쪽(직접 만드신 벽) | 폭포 오른쪽(나 → east → 다)
CHAINS = [c for c in CHAINS if c]
SEGS = [s for grp in CHAINS for s in grp]
DEPTH = float(os.environ.get('DEPTH', 0.45)); DEPTH_J = float(os.environ.get('DEPTH_J', 0.04))
BULGE = float(os.environ.get('BULGE', 0.06)); GAP = float(os.environ.get('GAP', 0.05)); ROUND = float(os.environ.get('ROUND', 0.11))
SEED = int(os.environ.get('SEED', 5))
LUMP_MAX = float(os.environ.get('LUMP_MAX', 2.6))      # 이웃한 두 홈이 이보다 멀면 한 덩어리로 보지 않음(m)
SLOPE_MAX = float(os.environ.get('SLOPE_MAX', 0.15))   # 윗면 뒤쪽 선이 홈 꼭대기를 이은 선에서 기울 수 있는 한도(가로 1m 에 몇 m)
USER_BOX = dict(name='user', X0=-7.6, X1=-0.9, Y0=0.4, Y1=5.2, S0=0.0, S1=99.0, seed=0)      # 직접 만드신 벽이 있는 곳(wall_measure.py 와 같음)
USER_RECESS = float(os.environ.get('USER_RECESS', 0.10))
USER_S = [float(v) for v in os.environ.get('USER_S', '').split(',') if v]
PXM, FINE, RANGE, ZTOL = 50, 4, 0.5, 0.5          # 그림 1m = 50칸(계산은 4배 곱게), 거리 범위 ±0.5m, 높이 허용 폭
FRONT = 0.9                                       # 덩어리 자리를 벽 앞쪽으로 이만큼 이어 둠(m)
STEEP = surface_rule.P['STEEP']

user_seg = None
if 'user' in SEGS:                                    # 벽 선 = 손대기 전 지형(beach_v1.blend)의 등고선. 벽을 따라 s, 바깥으로 u
    import groove_fold_v8 as GF
    from mathutils.bvhtree import BVHTree
    bpy.ops.wm.open_mainfile(filepath=os.path.join(ART, 'beach_v1.blend'))
    b0 = BVHTree.FromObject(bpy.data.objects['Island'], bpy.context.evaluated_depsgraph_get())
    def ground(x, y):
        h = b0.ray_cast(Vector((x, y, 60)), Vector((0, 0, -1))); return h[0].z if h[0] is not None else 0.0
    user_seg = GF.Seg(USER_BOX, ground)

bpy.ops.wm.open_mainfile(filepath=SRC)
me = bpy.data.objects['Island'].data
bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bm.normal_update()

# ---------- 벽 윗모서리: 벽 면과 땅 면(풀·모래로 칠해지는 누운 면)이 만나는 모서리 가운데, 땅 면이 위쪽에 있는 것 ----------
#   다시 빚은 돌의 면(면 층 stone)은 누워 있어도 벽으로 친다: 윗면은 '원래 윗모서리 뒤의 땅'에서 시작하기 때문
st = bm.faces.layers.int.get('stone')
is_wall = lambda f: f.normal.z < STEEP or (st is not None and f[st])
top_pts = []; top_edges = []
for e in bm.edges:
    if len(e.link_faces) != 2: continue
    f, g = e.link_faces
    if is_wall(f) == is_wall(g): continue
    wall, flat = (f, g) if is_wall(f) else (g, f)
    if flat.calc_center_median().z <= wall.calc_center_median().z: continue          # 발치(누운 면이 아래)는 뺌
    for v in e.verts: top_pts.append((v.co.x, v.co.y, v.co.z))
    top_edges.append((tuple(e.verts[0].co), tuple(e.verts[1].co)))
top_pts = np.array(sorted(set(top_pts)))
bm.free()
# 윗모서리를 1cm 마다 찍은 점(자리마다의 윗모서리 높이를 재는 데 씀)
EP = []
for a, b in top_edges:
    a, b = np.array(a), np.array(b); n = max(1, int(math.ceil(np.linalg.norm(b - a) / 0.01)))
    for k in range(n + 1): EP.append(a + (b - a) * k / n)
EP = np.array(EP)

# ---------- 홈 선(스크립트로 만든 벽): 벽에 붙은 부분의 꼭대기(윗모서리 자리)와 윗면 위로 이어진 꼬리 ----------
split_groove = groove_lines.split_groove
grooves = {}
for ln in json.load(open(LINES)):
    if ln['kind'] != 'groove' or ln['seg'] not in SEGS: continue
    pts, i0, i1 = split_groove([p for p in ln['pts'] if p is not None])
    grooves[(ln['seg'], ln['groove'])] = dict(foot=np.array(pts[i0][:2]), top=np.array(pts[i1]), tail=[np.array(p[:2]) for p in pts[i1 + 1:]])

report = []; dbg = []; caps = []
unit = lambda v: v / max(float(np.linalg.norm(v)), 1e-9)
name = lambda k: '%s%d' % k

def edge_heights(S, U, Z, W, front):
    """덩어리 안 가로 자리마다의 윗모서리 높이: 가로 4cm 칸마다 가장 앞쪽(바깥쪽) 점의 높이. front(S) = 앞쪽 선(이보다 10cm 넘게 뒤에 있는 점은 홈 안쪽이라 뺌)"""
    es = []; ez = []
    for s0 in np.arange(-0.06, W + 0.06, 0.04):
        m = (S >= s0) & (S < s0 + 0.04) & (U >= front(s0 + 0.02) - 0.10)
        if m.any(): i = int(np.argmax(np.where(m, U, -9))); es.append(s0 + 0.02); ez.append(float(Z[i]))
    return np.array(es), np.array(ez)

def round_cap(poly):
    cap = poly.buffer(-GAP / 2)
    return cap.buffer(-ROUND).buffer(ROUND).buffer(ROUND * 0.4).buffer(-ROUND * 0.4)       # 볼록한 모퉁이는 둥글게, 오목하게 꺾인 곳은 조금 메움

# ---------- 스크립트로 만든 벽: 이웃한 두 홈의 꼭대기를 이은 곧은 선을 기준으로 ----------
def chord_chain(segs, rnd, tag):
    # 구간을 적은 순서대로 홈을 한 줄로 잇는다(구간 안에서는 홈 번호 순). 이웃한 두 홈 사이 = 덩어리 하나(구간이 바뀌는 자리의 덩어리도 포함)
    chain = [(seg, g) for seg in segs for g in sorted(k[1] for k in grooves if k[0] == seg)]
    lumps = []
    for ka, kb in zip(chain[:-1], chain[1:]):
        if np.linalg.norm(grooves[kb]['top'][:2] - grooves[ka]['top'][:2]) > LUMP_MAX: report.append('%s-%s: 너무 멀어서 건너뜀' % (name(ka), name(kb))); continue
        lumps.append((ka, kb))
    frames = {}
    for ka, kb in lumps:                                     # 덩어리마다 벽을 따라가는 쪽 t, 바깥쪽 o
        A, B = grooves[ka], grooves[kb]
        t = unit(B['top'][:2] - A['top'][:2]); o = np.array([t[1], -t[0]])
        if o.dot(A['foot'] - A['top'][:2]) + o.dot(B['foot'] - B['top'][:2]) < 0: o = -o
        frames[(ka, kb)] = (t, o)
    side = {}
    for g in chain:                                          # 홈마다 옆선 하나(이웃한 두 덩어리가 같은 선을 씀): 앞으로 0.9m ~ 홈 꼭대기 ~ 꼬리 ~ 뒤로 1.6m
        outs = [frames[k][1] for k in frames if g in k]
        if not outs: continue
        G = grooves[g]; top = G['top'][:2]
        o = unit(sum(outs)); line = [top] + G['tail']
        back = unit(line[-1] - line[0]) if np.linalg.norm(line[-1] - line[0]) > 0.12 else -o
        if back.dot(-o) < 0.3: back = unit(back - o)          # 꼬리가 옆으로 많이 누워 있으면 뒤쪽으로 조금 세움
        side[g] = [top + o * FRONT] + line + [line[-1] + back * 1.6]
        dbg.append(('side', side[g]))
    for ka, kb in lumps:
        A, B = grooves[ka], grooves[kb]; t, o = frames[(ka, kb)]; O = A['top'][:2]; lab = '%s-%s' % (name(ka), name(kb))
        W = float((B['top'][:2] - O).dot(t)); zt = float((A['top'][2] + B['top'][2]) / 2)
        # 이 덩어리의 윗모서리: 두 홈 사이, 꼭대기 높이 둘레의 점
        rel = top_pts[:, :2] - O; S = rel @ t; U = rel @ o
        m = (S > 0.04) & (S < W - 0.04) & (np.abs(top_pts[:, 2] - zt) < 0.4) & (U > -0.7) & (U < 0.7)
        if m.sum() < 3: report.append('%s: 윗모서리 점을 못 찾음(%d개)' % (lab, int(m.sum()))); continue
        # 홈 둘레의 점은 뒤로 물러나 있으므로 앞쪽 절반의 점만으로 윗모서리 자리를 정한다. 기울기는 점이 넉넉하고 뚜렷할 때만 조금 따른다
        us = np.sort(U[m]); front = m & (U >= us[len(us) // 2])
        sl = 0.0
        if front.sum() >= 4 and np.ptp(S[front]) > W * 0.5: sl = float(max(-SLOPE_MAX, min(SLOPE_MAX, np.polyfit(S[front], U[front], 1)[0])))
        ic = float(np.mean(U[front]) - sl * np.mean(S[front]))
        d0 = DEPTH + rnd.uniform(-DEPTH_J, DEPTH_J)
        def back_u(s):                                       # 뒤쪽 선: 윗모서리와 나란하고 가운데가 더 깊음
            k = max(-1.0, min(1.0, (s - W / 2) / (W / 2)))
            return ic + sl * s - d0 - BULGE * (1 - k * k)
        P = lambda s, u: O + t * s + o * u
        region = Polygon([P(s, back_u(s)) for s in np.linspace(-1.2, W + 1.2, 49)] + [P(W + 1.2, 1.6), P(-1.2, 1.6)])
        between = Polygon(side[ka] + side[kb][::-1])
        if not between.is_valid: between = between.buffer(0)
        cap = round_cap(between.intersection(region))
        if cap.is_empty: report.append('%s: 윗면이 비었음' % lab); continue
        if isinstance(cap, MultiPolygon): cap = max(cap.geoms, key=lambda q: q.area)
        # 가로 자리마다의 윗모서리 높이(1cm 마다 찍은 윗모서리 점에서)
        relE = EP[:, :2] - O; SE = relE @ t; UE = relE @ o
        mE = (SE > -0.08) & (SE < W + 0.08) & (np.abs(EP[:, 2] - zt) < 0.4) & (UE > -0.7) & (UE < 0.7)
        es, ez = edge_heights(SE[mE], UE[mE], EP[mE, 2], W, lambda s: ic + sl * s)
        if len(es) < 2: es, ez = np.array([0.0, W]), np.array([zt, zt])
        r = np.array([-o[1], o[0]])                           # 밖에서 벽을 볼 때 오른쪽
        flip = float(t.dot(r)) < 0                            # 이 덩어리의 t 가 왼쪽을 향하면 가로 자리를 뒤집어 적는다
        caps.append(dict(a=name(ka), b=name(kb), poly=cap, strip=between, z=float(np.median(ez)), W=W, kind='chord', O=O, t=t, o=o, es=es, ez=ez, r=r, flip=flip, chain=tag))
        report.append('%s: 폭 %.2fm · 윗모서리가 홈 꼭대기보다 %.0fcm 앞 · 윗면 깊이 %.0fcm(가운데 +%.0fcm) · 넓이 %.2fm² · 윗모서리 높이 %.2f~%.2fm' % (lab, W, (ic + sl * W / 2) * 100, d0 * 100, BULGE * 100, cap.area, ez.min(), ez.max()))
        dbg.append((P(0, ic), P(W, ic + sl * W)))

# ---------- 직접 만드신 벽: 벽 선을 따라가는 좌표 (s, u) 에서 ----------
def user_chain(seg, rnd, tag):
    c = USER_BOX; line, cum, N = seg.line, seg.cum, seg.N; LEN = seg.LEN
    def P(s, u):                                            # (s, u) → 땅 좌표. 벽에 수직인 방향은 선의 점 사이에서 고르게 이어 줌
        s = min(max(s, 0.0), LEN - 1e-4); i = seg.idx(s); k = (s - cum[i]) / max(seg.seg[i], 1e-9)
        n = unit(N[i] * (1 - k) + N[min(i + 1, len(N) - 1)] * k)
        return line[i] * (1 - k) + line[i + 1] * k + n * u
    def R(s):                                               # 밖에서 벽을 볼 때 오른쪽(= 벽이 오른쪽으로 뻗은 방향)
        _, _, n = seg.at(s); return np.array([-n[1], n[0]])
    # 윗모서리 점을 (s, u, z) 로. 이 벽의 윗면 높이 둘레의 점만
    box = (EP[:, 0] > c['X0'] - 0.6) & (EP[:, 0] < c['X1'] + 0.6) & (EP[:, 1] > c['Y0']) & (EP[:, 1] < c['Y1'])
    sel = []
    for q in EP[box]:
        s_, u_ = seg.su(Vector(q))
        if 0.02 < s_ < LEN - 0.02 and abs(u_) < 1.0 and abs(q[2] - seg.zt(s_)) < 0.45: sel.append((s_, u_, q[2]))
    sel = np.array(sel)
    zmed = float(np.median(sel[:, 2]))
    sel = sel[np.abs(sel[:, 2] - zmed) < 0.3]              # 왼쪽 끝의 높은 벽(윗면이 0.7m 더 높음)은 뺌
    # 윗모서리 선: 가로 2cm 칸마다 가장 앞쪽 점. 빈 칸은 이웃 값으로 이어 줌
    ds = 0.02; grid = np.arange(sel[:, 0].min(), sel[:, 0].max() + ds, ds)
    ue = np.full(len(grid), np.nan); ze = np.full(len(grid), np.nan)
    bi = np.clip(((sel[:, 0] - grid[0]) / ds).round().astype(int), 0, len(grid) - 1)
    for i in np.argsort(sel[:, 1]): ue[bi[i]] = sel[i, 1]; ze[bi[i]] = sel[i, 2]          # 뒤쪽 점부터 써서 앞쪽 점이 남게
    ok = ~np.isnan(ue); ue = np.interp(grid, grid[ok], ue[ok]); ze = np.interp(grid, grid[ok], ze[ok])
    s_lo, s_hi = float(grid[0]), float(min(grid[-1], LEN - 0.03))
    if USER_S: cuts = sorted(USER_S)
    else:
        # 홈 자리 = 윗모서리가 양옆(±0.45m 안의 가장 앞선 자리) 가운데 한쪽보다 USER_RECESS 넘게, 다른 쪽보다 5cm 넘게 들어간 꼭지. 깊은 것부터, 0.4m 안에 둘은 두지 않음
        win = int(round(0.45 / ds)); rec = np.zeros(len(grid))
        for i in range(len(grid)):
            l = ue[max(0, i - win):i + 1].max() - ue[i]; r_ = ue[i:i + win + 1].max() - ue[i]
            rec[i] = max(l, r_) if min(l, r_) >= 0.05 else 0.0     # 한쪽이 턱처럼 솟은 홈(옆 덩어리가 앞으로 나온 자리)도 잡히게 낮은 쪽 문턱은 작게
        picked = []
        for i in np.argsort(-rec):
            if rec[i] < USER_RECESS: break
            if grid[i] - s_lo < 0.4 or s_hi - grid[i] < 0.4: continue
            if all(abs(grid[i] - grid[j]) > 0.4 for j in picked): picked.append(int(i))
        cuts = sorted(float(grid[i]) for i in picked)
        for s_ in cuts: report.append('user: 홈 자리 %.2fm (x %.2f, y %.2f) · 둘레보다 %.0fcm 들어감' % (s_, *P(s_, np.interp(s_, grid, ue)), rec[int(round((s_ - grid[0]) / ds))] * 100))
    cuts = [s_lo] + [s_ for s_ in cuts if s_lo + 0.3 < s_ < s_hi - 0.3] + [s_hi]          # 양 끝(높은 벽과 만나는 모퉁이 · 폭포 쪽 끝)도 옆선
    for s_ in cuts: dbg.append(('side', [P(s_, FRONT), P(s_, -1.0)]))
    for n_, (sa, sb) in enumerate(zip(cuts[:-1], cuts[1:]), 1):
        lab = 'user%d' % n_; W = sb - sa
        m = (grid > sa + 0.04) & (grid < sb - 0.04)
        if m.sum() < 3: report.append('%s: 너무 좁아서 건너뜀' % lab); continue
        S = grid[m] - sa; U = ue[m]
        us = np.sort(U); front = U >= us[len(us) // 2]       # 홈 쪽으로 물러난 자리는 빼고 앞쪽 절반으로 윗모서리 자리를 정함
        sl = 0.0
        if front.sum() >= 4 and np.ptp(S[front]) > W * 0.5: sl = float(max(-SLOPE_MAX, min(SLOPE_MAX, np.polyfit(S[front], U[front], 1)[0])))
        ic = float(np.mean(U[front]) - sl * np.mean(S[front]))
        d0 = DEPTH + rnd.uniform(-DEPTH_J, DEPTH_J)
        def back_u(s):
            k = max(-1.0, min(1.0, (s - W / 2) / (W / 2)))
            return ic + sl * s - d0 - BULGE * (1 - k * k)
        # (s, u) 에서 윗면을 만들고(옆선 = 벽에 수직, 앞 = 벽 앞 0.9m, 뒤 = 둥근 뒤쪽 선) 모퉁이를 다듬은 뒤 땅 좌표로 옮김
        flat = Polygon([(0, FRONT), (W, FRONT)] + [(s, back_u(s)) for s in np.linspace(W, 0, 41)])
        cap_su = round_cap(flat)
        if cap_su.is_empty: report.append('%s: 윗면이 비었음' % lab); continue
        if isinstance(cap_su, MultiPolygon): cap_su = max(cap_su.geoms, key=lambda q: q.area)
        to_xy = lambda poly: Polygon([P(sa + s, u) for s, u in poly.segmentize(0.02).exterior.coords])
        cap = to_xy(cap_su); strip = to_xy(Polygon([(0, FRONT), (W, FRONT), (W, -1.0), (0, -1.0)]))
        if not cap.is_valid: cap = cap.buffer(0)
        if not strip.is_valid: strip = strip.buffer(0)
        if isinstance(cap, MultiPolygon): cap = max(cap.geoms, key=lambda q: q.area)
        es = grid[(grid >= sa - 0.06) & (grid <= sb + 0.06)] - sa; ez = ze[(grid >= sa - 0.06) & (grid <= sb + 0.06)]
        caps.append(dict(a='%.2f' % sa, b='%.2f' % sb, poly=cap, strip=strip, z=float(np.median(ez)), W=W, kind='user', sa=sa, P=P, R=R, es=es, ez=ez, chain=tag, name=lab))
        report.append('%s: 벽 선 %.2f~%.2fm(폭 %.2fm) · 윗모서리가 벽 선보다 %.0fcm 앞 · 윗면 깊이 %.0fcm(가운데 +%.0fcm) · 넓이 %.2fm² · 윗모서리 높이 %.2f~%.2fm' % (lab, sa, sb, W, (ic + sl * W / 2) * 100, d0 * 100, BULGE * 100, cap.area, ez.min(), ez.max()))
        dbg.append((P(sa, ic), P(sb, ic + sl * W)))
    dbg.append(('edge', [P(s_, u_) for s_, u_ in zip(grid, ue)]))

for ci, segs in enumerate(CHAINS):
    # 덩어리마다 흩는 값: 폭포 오른쪽 벽(나 → east → 다)은 처음 만든 때와 같은 순서로 뽑아 같은 모양이 나오게 하고, 다른 벽은 따로 뽑는다
    if segs == ['user']: user_chain(user_seg, random.Random(SEED + 100), 'user')
    elif 'user' in segs: raise SystemExit('직접 만드신 벽(user)은 다른 구간과 한 줄로 잇지 않는다: SEGS 에서 | 로 가를 것')
    else: chord_chain(segs, random.Random(SEED if segs == ['na', 'east', 'da'] else SEED + 200 + ci), '+'.join(segs))

if not caps: raise SystemExit('만든 윗면이 없음: ' + ' / '.join(report))
bands = []
for tag in dict.fromkeys(c['chain'] for c in caps):                                        # 윗면 + 그 사이 틈 = 테 전체(이어진 벽마다)
    bands.append(unary_union([c['poly'] for c in caps if c['chain'] == tag]).buffer(GAP * 0.75).buffer(-GAP * 0.75))
band = unary_union(bands)
x0, y0, x1, y1 = band.bounds
x0, y0 = math.floor((x0 - 0.5) * 2) / 2, math.floor((y0 - 0.5) * 2) / 2
x1, y1 = math.ceil((x1 + 0.5) * 2) / 2, math.ceil((y1 + 0.5) * 2) / 2
res = PXM * FINE; nx, ny = int(round((x1 - x0) * res)), int(round((y1 - y0) * res))
px = lambda c: [((x - x0) * res, (y1 - y) * res) for x, y in c]
def raster(geom, mode='1', fill=1, img=None):
    img = img or Image.new(mode, (nx, ny), 0); d = ImageDraw.Draw(img)
    for q in (geom.geoms if hasattr(geom, 'geoms') else [geom]):
        d.polygon(px(q.exterior.coords), fill=fill)
        for h in q.interiors: d.polygon(px(h.coords), fill=0)
    return img
def sdf(mask):
    sd = np.where(mask, -(edt(mask) - 0.5), edt(~mask) - 0.5) / res
    return sd.reshape(ny // FINE, FINE, nx // FINE, FINE).mean(axis=(1, 3))
small = lambda a: a.reshape(ny // FINE, FINE, nx // FINE, FINE).mean(axis=(1, 3))
m_cap = np.array(raster(unary_union([c['poly'] for c in caps]))).astype(bool)
m_band = np.array(raster(band)).astype(bool)
# 덩어리 자리마다: 윗모서리 높이 · 가로 자리 · 벽이 뻗은 방향 · 덩어리마다 다른 값. 빈 곳은 가장 가까운 덩어리의 값으로 채움
zf = np.zeros((ny, nx), np.float32); tt = np.zeros((ny, nx), np.float32); ang = np.zeros((ny, nx), np.float32); sd_ = np.zeros((ny, nx), np.float32)
has = np.zeros((ny, nx), bool)
rnd_seed = random.Random(SEED * 7 + 3)
for c in caps:
    c['seed'] = rnd_seed.random()
    if c['kind'] == 'chord':
        mk = np.array(raster(c['strip'].buffer(GAP))).astype(bool); rr, cc = np.nonzero(mk)
        xx = x0 + (cc + 0.5) / res; yy = y1 - (rr + 0.5) / res
        s_ = (xx - c['O'][0]) * c['t'][0] + (yy - c['O'][1]) * c['t'][1]
        zf[rr, cc] = np.interp(s_, c['es'], c['ez'])
        k = np.clip(s_ / c['W'], 0, 1); tt[rr, cc] = 1 - k if c['flip'] else k
        ang[rr, cc] = math.atan2(c['r'][1], c['r'][0]); sd_[rr, cc] = c['seed']; has[rr, cc] = True
    else:
        # 굽은 벽: 덩어리를 가로로 48토막 내어 토막마다 값을 채움(토막 = 벽에 수직인 두 선 사이)
        n = 48; W = c['W']; sa = c['sa']; P = c['P']
        for i in range(n):
            a_, b_ = W * i / n - (GAP if i == 0 else 0), W * (i + 1) / n + (GAP if i == n - 1 else 0.002)
            quad = Polygon([P(sa + a_, FRONT), P(sa + b_, FRONT), P(sa + b_, -1.0), P(sa + a_, -1.0)])
            if not quad.is_valid: quad = quad.buffer(0)
            if quad.is_empty: continue
            mk = np.array(raster(quad)).astype(bool); rr, cc = np.nonzero(mk)
            sm = W * (i + 0.5) / n; r = c['R'](sa + sm)
            zf[rr, cc] = np.interp(sm, c['es'], c['ez']); tt[rr, cc] = (i + 0.5) / n
            ang[rr, cc] = math.atan2(r[1], r[0]); sd_[rr, cc] = c['seed']; has[rr, cc] = True
idx = edt(~has, return_distances=False, return_indices=True)
zf, tt, ang, sd_ = [a[idx[0], idx[1]] for a in (zf, tt, ang, sd_)]
zlo, zhi = min(float(c['ez'].min()) for c in caps), max(float(c['ez'].max()) for c in caps)
z0 = math.floor((zlo - 0.6) * 2) / 2; z1 = math.ceil((zhi + 0.6) * 2) / 2
enc = lambda sd: np.clip(0.5 + sd / (2 * RANGE), 0, 1) * 255
rgb = np.stack([enc(sdf(m_cap)), enc(sdf(m_band)), np.clip((small(zf) - z0) / (z1 - z0), 0, 1) * 255], axis=-1).round().astype(np.uint8)
# 방향은 4배 곱게 계산한 칸을 평균하면 ±180° 둘레에서 어긋나므로 칸 가운데 값을 그대로 씀
pick = lambda a: a[FINE // 2::FINE, FINE // 2::FINE]
rgb2 = np.stack([np.clip(small(tt), 0, 1) * 255, (pick(ang) / (2 * math.pi) + 0.5) * 255, np.clip(pick(sd_), 0, 1) * 255], axis=-1).round().astype(np.uint8)
os.makedirs(OUT, exist_ok=True)
Image.fromarray(rgb, 'RGB').save(os.path.join(OUT, 'island-rim.png'))
Image.fromarray(rgb2, 'RGB').save(os.path.join(OUT, 'island-rim2.png'))
meta = dict(file='island-rim.png', file2='island-rim2.png', src=os.path.basename(SRC), x0=x0, x1=x1, y0=y0, y1=y1, range=RANGE, z0=z0, z1=z1, ztol=ZTOL, gap=GAP, front=FRONT,
            lumps=[dict(a=c['a'], b=c['b'], wall=c['chain'], x=round(c['poly'].centroid.x, 2), y=round(c['poly'].centroid.y, 2), z=round(c['z'], 2)) for c in caps],
            note='그림 1: R = 덩어리 윗면까지 거리, G = 테 전체까지 거리(128 = 경계, 어두운 쪽이 안, ±range m), B = 그 자리 벽 윗모서리의 높이(z0~z1). '
                 '그림 2: R = 덩어리 안 가로 자리(0 왼쪽 홈 ~ 1 오른쪽 홈, 밖에서 볼 때), G = 벽이 오른쪽으로 뻗은 방향(-180~180°), B = 덩어리마다 다른 값. 그림 위쪽 = y 큰 쪽')
json.dump(meta, open(os.path.join(OUT, 'island-rim.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for r in report: print(r)
print('바위 테 지도 %d×%d칸 (x %.1f~%.1f, y %.1f~%.1f, 높이 %.1f~%.1f) · 덩어리 윗면 %d개 · 테 넓이 %.2fm²' % (rgb.shape[1], rgb.shape[0], x0, x1, y0, y1, z0, z1, len(caps), band.area))
print('저장', os.path.join(OUT, 'island-rim.png'), '· island-rim2.png · island-rim.json')

if os.environ.get('DEBUG'):                               # 위에서 본 확인 그림: 회색 점 = 윗모서리, 빨강 = 홈 옆선, 밝은 면 = 덩어리 윗면, 노랑 = 윗모서리 자리(앞쪽 선), 하늘색 = 잰 윗모서리 선
    k = 160; W_, H_ = int((x1 - x0) * k), int((y1 - y0) * k)
    im = Image.new('RGB', (W_, H_), (60, 110, 60)); d = ImageDraw.Draw(im)
    q = lambda p: ((p[0] - x0) * k, (y1 - p[1]) * k)
    for g_ in (band.geoms if hasattr(band, 'geoms') else [band]): d.polygon([q(p) for p in g_.exterior.coords], fill=(40, 30, 50))
    for c in caps: d.polygon([q(p) for p in c['poly'].exterior.coords], fill=(220, 195, 205))
    for it in dbg:
        if isinstance(it[0], str): d.line([q(p) for p in it[1]], fill=(230, 60, 60) if it[0] == 'side' else (90, 200, 255), width=1)
        else: d.line([q(it[0]), q(it[1])], fill=(255, 230, 80), width=1)
    for p in top_pts:
        if x0 < p[0] < x1 and y0 < p[1] < y1: d.ellipse([q(p)[0] - 2, q(p)[1] - 2, q(p)[0] + 2, q(p)[1] + 2], fill=(150, 150, 160))
    im.save(os.environ['DEBUG'])
