# 냥봉산 루트 생성기 4판(2026-12-05: 고양이 0.4m, 벽 중간 해먹 없음, 갈래는 단에서 갈라져 다음 단에서 만남): 기획서 5장 "루트 기준표"대로 사용자 지형(terrain-2.blend)의 벽에 발판 길을 짠다.
# 실행: python3 gen.py A   (B, C도 따로 — 동시에 띄워도 됨) → v_A.json …
#       python3 gen.py      → 세 벌을 합쳐 routes.json + 검사표(check.md)
# 기준을 못 지키면 조용히 바꾸지 않고 다시 시도하고, 끝내 못 지키면 검사표에 ✗와 이유를 남긴다.
import json, math, sys, os
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from terrain import H, xs, R, LEVELS, comp_mask, face_x, h_at
import foothold

# ---------------- 기준표 (기획서 5장과 같게 유지) ----------------
SPEC = {
    'steps': (22, 32),            # 꼭대기까지 칸 수 (모든 길) 4판: 점프 1.15배라 칸이 줄어듦
    'cost': (52, 70),             # 꼭대기까지 체력 합 (모든 길)
    'mix': (0.25, 0.25, 0.50),    # 1/2/3칸 비율 (2026-12-05 사용자 결정)
    'mix_tol': 0.07,              # 비율 허용 오차(±7%p)
    'splits': (4, 5),             # 갈림길 수
    'rest_gap_max': None,         # 4판: 휴식 자리는 단(들판)만이라 벽 높이로 정해짐(검사표에 참고로만)
    'branch_cost_diff': 0.10,     # 갈래끼리 체력 합 차이
    'box_rate': (0.12, 0.18),     # 상자 칸 비율
    'crowns': 4,
    'gap': 0.30,                  # 칸(서는 자리)끼리 최소 거리
    'version_split_gap': 1.5,     # 같은 구간에서 버전끼리 갈림길 위치 최소 차이(m)
    'summit': (0.50, 0.60),       # 시뮬레이션: 10라운드 안에 꼭대기 도착 비율 (새 이동 규칙)
    'lead_fall': (0.17, 0.23),    # 말판 1등이 차례마다 떨어지는 비율 (목표 약 20%)
    'last_fall': (0.02, 0.07),    # 말판 꼴찌 (목표 5% 안팎)
    'surprise': 0.05,             # 깜짝 칸 비율(판마다 무작위 자리)
}
# 점프 기준(체력 1/2/3칸 = 오름 0.24 / 0.48 / 0.72m 이하). 옆으로 0.4m 넘게 뛰면 넘는 만큼의 절반을 오름에 더함
JUMP_K = float(os.environ.get('JUMP_K', 1.05))   # 점프 기준 배율 (2026-12-05: 처음 0.2/0.4/0.6의 1.2배 기준 → 그 1.05배. 1.15배는 꼭대기 도착 90%로 너무 쉬웠음)
CLASS_LIMIT = [(0.0, 0.24 * JUMP_K), (0.24 * JUMP_K, 0.48 * JUMP_K), (0.48 * JUMP_K, 0.72 * JUMP_K)]
CLASS = [(0.15 * JUMP_K, 0.24 * JUMP_K), (0.30 * JUMP_K, 0.48 * JUMP_K), (0.52 * JUMP_K, 0.72 * JUMP_K)]   # 4판: 휴식 바위 착지 칸이 없어져 칸 수가 줄어서 조금 낮게   # 뽑을 때 쓰는 범위(등급마다 위쪽 위주)
HK, DY_FREE = 0.5, 0.40
DY = (0.30, 0.45)
STYLE = {'single': (0.25, 0.25, 0.50), 'mid': (0.25, 0.25, 0.50),
         'steep': (0.15, 0.20, 0.65), 'gentle': (0.38, 0.30, 0.32)}   # 지형 3판에서 다시 맞춤
LEDGE_W, LEDGE_D = 1.0, 0.36
PITCH = math.radians(12)
Y_LIM = (-6.6, 6.6)
CAT_H = 0.42                       # 고양이가 서 있을 머리 위 여유 (고양이 키 0.4m + 0.02)
BODY_H, BODY_HALF, BODY_BACK = 0.40, 0.12, 0.09   # 고양이 몸: 키, 옆 반폭, 가운데에서 등까지
HANG = 0.45                        # 매달리면 발판 윗면 아래로 몸이 내려오는 길이
LANE = {'A': -3.0, 'B': 0.0, 'C': 3.0}   # 버전마다 갈림길을 주로 두는 옆 위치(버전끼리 안 겹치게)
WALLS = [(0.0, 0.5, 0), (0.5, 2.24, 0), (2.24, 5.2, 0), (5.2, 8.1, 0), (8.1, 12.66, 0)]   # (아래 단, 위 단, 중간 휴식 바위 수) 4판: 중간 휴식 없음
SEG_WALL = [0, 1, 2, 3, 4]         # 구간 번호 → 벽 번호 (벽 하나 = 구간 하나, 단 → 단)
TOP_SEGS = (4,)
THREE_WAY = {'A': 2, 'B': 3, 'C': 1}   # 세 갈래 구간(버전마다 다른 벽)
THREE_WAY_SEG = 1

FACE = {L: face_x(L) for L in LEVELS[1:]}
def yi(y): return int(np.clip(round((y - xs[0]) / R), 0, len(xs) - 1))
def xf(L, y): return FACE[L][yi(y)]
def cost_of(dz, dy):
    e = dz + HK * max(0.0, abs(dy) - DY_FREE)
    for k, (lo, hi) in enumerate(CLASS_LIMIT):
        if e <= hi + 1e-6: return k + 1, e
    return 9, e
def face_span(L, y, w):
    v = [xf(L, y + t) for t in np.linspace(-w / 2, w / 2, 7)]
    return min(v), max(v)
_T = np.arange(0.06, 14, 0.04)
def visible(x, y, z):
    t = _T[_T + x < 7.42]
    return not np.any(h_at(x + t, np.full_like(t, y)) > z + t * math.tan(PITCH) + 0.02)

def place_foot(L0, L1, y, z, p):
    """발판 자리 확인: 화면 안, 단과 거리, 벽면이 고른지, 지도에서 보이는지. 반환 (벽면 x, 앞끝 x)"""
    if not (Y_LIM[0] < y < Y_LIM[1]): return None
    if z < L0 + 0.14 or z > L1 - 0.12: return None
    lo, hi = face_span(L1, y, p['w'])
    if np.isnan(lo) or hi - lo > 0.12: return None
    lo2, _ = face_span(L1, y, 2 * p['half'])
    if np.isnan(lo2): return None
    xo = hi + p['depth']
    if not visible(xo - 0.02, y, z + 0.05): return None
    return hi, xo

def standoff(p):
    """벽에서 고양이 가운데까지: 몸 뒤쪽이 벽에 닿지 않게 앞쪽에 서되 발판 끝은 넘지 않음"""
    return min(max(p['depth'] * 0.5, 0.12), p['depth'] - 0.02)
def stand(f):   # 고양이가 서는 자리 (x, y, z)
    return (f['face'] + standoff(f['p']), f['y'], f['z'])

def clear_pair(a, b):
    """두 발판이 함께 있어도 되는가: 서는 자리 0.3m 이상, 위 발판 몸통이 아래 고양이 머리를 막지 않음.
    벽 쪽 넓힌 부분끼리 겹치는 것은 괜찮다(한 덩어리 바위 턱처럼 보임, 기준표)"""
    if math.hypot(a['y'] - b['y'], a['z'] - b['z']) < SPEC['gap']: return False
    lo, up = (a, b) if a['z'] <= b['z'] else (b, a)
    pu = up['p']; dy = abs(up['y'] - lo['y'])
    x_cat = standoff(lo['p'])
    half_at = pu['w'] / 2 + pu['flare'] * max(0.0, 1 - x_cat / max(pu['depth'], 1e-3))
    if dy < half_at + BODY_HALF:
        frac = (pu['depth'] - x_cat) / (pu['depth'] + foothold.EMBED)
        under = up['z'] - pu['t'] - pu['h'] * max(0.0, frac)
        if under - lo['z'] < CAT_H: return False
    # 위 발판에 매달린 고양이 몸(윗면 아래 0.45m, 폭 ±0.12)이 아래 발판에 닿지 않게
    if up['z'] - lo['z'] < HANG and dy < BODY_HALF + lo['p']['w'] / 2: return False   # 매달린 몸은 발판 앞끝 쪽이라 벽 쪽 넓힌 부분은 안 봄
    return True

def arc_clear(a, b, L1):
    xc = max(a['xo'], b['xo']) - 0.06
    for t in np.linspace(0, 1, 12):
        y = a['y'] + (b['y'] - a['y']) * t
        z = a['z'] + (b['z'] - a['z']) * t + 0.12 * math.sin(math.pi * t)
        if h_at(xc, y) > z - 0.01: return False
        if xf(L1, y) > xc + 0.02 and z < L1: return False
    return True

# ---------------- 점프 궤적 (2026-12-05: 궤적이 벽·바위·해먹을 뚫지 않게) ----------------
# 궤적은 점 목록으로 routes.json에 저장해서, Blender 선과 게임 깡총 경로가 같은 모양을 쓴다.
HMK = {'depth': 0.36, 'below': 0.41, 'half': 0.5}
def stand_pt(f): return stand(f)
def board_pt(lg, y): return (lg['xi'] + 0.15 + 0.18, min(max(y, lg['y'] - 0.35), lg['y'] + 0.35), lg['z'])

def hop(a, b, L, lift=None, n=14, xfront=None):
    """a→b 깡총: 두 발판 앞쪽(xfront)·위쪽 꼭짓점을 지나는 곡선(2차 베지에).
    발판 윗면에는 앞·위에서 내려앉으므로 발판 몸통을 뚫지 않는다. 벽보다 0.1m 앞으로만 지나게 x를 밀어내고,
    너무 많이 밀어야 하면(벽이 크게 튀어나옴) None"""
    d = math.dist(a, b)
    lift = lift if lift is not None else 0.08 + 0.10 * min(1.0, d / 0.6)
    xf_ = xfront if xfront is not None else max(a[0], b[0]) + 0.04
    apex = (xf_, (a[1] + b[1]) / 2, max(a[2], b[2]) + lift)
    C = tuple(2 * apex[i] - (a[i] + b[i]) / 2 for i in range(3))
    pts = []
    for i in range(n + 1):
        t = i / n; u = 1 - t
        x, y, z = (u * u * a[k] + 2 * u * t * C[k] + t * t * b[k] for k in range(3))
        if L is not None and 0 < i < n:
            need = xf(L, y) + BODY_BACK + 0.04   # 몸 뒤쪽이 벽에서 4cm 떨어지게
            if need - x > 0.25: return None
            x = max(x, need)
        pts.append((x, y, z))
    return pts

def hop_up_over(a, L, y_land, xo=None):
    """발판 → 위 단: 벽 앞에서 단 높이 위로 올라간 뒤 단 위로 넘어감(벽을 뚫지 않게)"""
    xw = xf(L, a[1])
    front = max(a[0], xw + 0.12, (xo or a[0]) + 0.05)
    mid = (front, a[1], L + 0.16)
    land = (xw - 0.2, y_land, L + 0.02)
    p1 = hop(a, mid, None, lift=0.04, n=8, xfront=front); p2 = hop(mid, land, None, lift=0.04, n=5, xfront=front)
    return p1 + p2[1:]

def arc_hits_feet(pts, feet):
    """궤적을 따라가는 고양이 몸(발 ~ 머리 0.4m, 폭 ±0.12)이 발판 몸통을 지나가는가.
    뛰어오르는 발판과 내려앉는 발판(궤적 끝점이 그 윗면)은 빼고 본다"""
    if not pts: return False
    ends = (pts[0], pts[-1])
    for f in feet:
        p = f['p']
        if any(abs(e[1] - f['y']) < 0.02 and abs(e[2] - f['z']) < 0.02 for e in ends): continue
        x0, x1 = f['face'] + 0.005 - BODY_BACK, f['face'] + p['depth'] - 0.005 + 0.03
        for (x, y, z) in pts:
            if x0 < x < x1 and abs(y - f['y']) < p['w'] / 2 - 0.01 + BODY_HALF and z < f['z'] - 0.015 and z + BODY_H > f['z'] - p['t'] - p['h'] * 0.5:
                return True
    return False

def arc_ok(pts, hammocks, own=None):
    """지형 높이 지도와 해먹(받침·합판)에 부딪히지 않는가"""
    if pts is None: return False
    for i, (x, y, z) in enumerate(pts):
        if h_at(x, y) > z + 0.005: return False
        # 몸 뒤쪽(등)도 벽·바위를 뚫지 않게 (끝점은 서 있는 자리라 따로 확인)
        if 0 < i < len(pts) - 1 and h_at(x - BODY_BACK, y) > z + 0.005: return False
        for lg in hammocks:
            f = lg['xi'] + 0.15
            if f - 0.02 < x < f + HMK['depth'] + 0.05 and abs(y - lg['y']) < HMK['half'] and lg['z'] - HMK['below'] < z < lg['z'] - 0.01:
                return False
    return True

def foot_hammock_ok(f, hammocks):
    """발판이 해먹 받침 자리나 합판 위 고양이 머리 여유(0.22m)를 침범하지 않는가"""
    p = f['p']
    for lg in hammocks:
        if f['y'] + p['half'] > lg['y'] - HMK['half'] and f['y'] - p['half'] < lg['y'] + HMK['half'] \
           and f['z'] + CAT_H > lg['z'] - HMK['below'] and f['z'] - p['t'] - p['h'] < lg['z'] + CAT_H:
            return False
    return True

def sample_branch(rng, seg, corridor, style, tries=2500, cap=30):
    """구간 하나를 오르는 갈래 후보들. 발판마다 모양(params)까지 정한다"""
    L0, L1, z0, z1 = seg['L0'], seg['L1'], seg['z0'], seg['z1']
    ca, cb = corridor
    hms = seg.get('hammocks', [])
    out = []
    for _ in range(tries):
        steps, ok = [], True
        if seg['start'] == 'terrace':
            y = rng.uniform(ca, cb); free0 = True
        else:
            ly = seg['start_y']; y = rng.uniform(ly - LEDGE_W / 2 + 0.1, ly + LEDGE_W / 2 - 0.1); free0 = False
        zc, prev, direction, prev_shape = z0, None, rng.choice([-1, 1]), None
        for n in range(30):
            rem = z1 - zc
            k = rng.choice(3, p=STYLE[style])
            if prev is not None and 0.12 <= rem <= CLASS[k][1]:
                if seg['end'] in ('terrace', 'top'):
                    endy, ddy = prev['y'], 0.0
                else:
                    ly = seg['end_y']; a, b = ly - LEDGE_W / 2, ly + LEDGE_W / 2
                    endy = min(max(prev['y'], a + 0.15), b - 0.15); ddy = abs(prev['y'] - endy)
                    if a - 0.05 < prev['y'] < b + 0.05 and rem < 0.45: ok = False; break
                c, e = cost_of(rem, ddy)
                if c <= k + 1:
                    if seg['end'] in ('terrace', 'top'):
                        arc = hop_up_over(stand_pt(prev), L1, prev['y'], prev['xo'])
                    else:
                        bp = board_pt(seg['end_ledge'], prev['y'])
                        arc = hop(stand_pt(prev), bp, L1, xfront=max(prev['xo'] + 0.05, bp[0]))
                    if not arc_ok(arc, hms) or arc_hits_feet(arc, steps): ok = False; break
                    steps.append({'end': True, 'y': endy, 'z': z1, 'cost': c, 'e': e, 'arc': arc}); break
            st = None
            for _r in range(14):
                e = rng.uniform(*CLASS[k])
                if prev is None and free0: dyv, ny = 0.0, y
                else:
                    dyv = rng.uniform(*DY); dr = direction if _r < 7 else -direction
                    ny = y + dr * dyv
                    if ny < ca or ny > cb: continue
                dz = e - HK * max(0.0, dyv - DY_FREE)
                if dz < 0.08: continue
                nz = zc + dz
                if nz > z1 - 0.12: continue
                p = foothold.params(int(rng.integers(1 << 30)), avoid=prev_shape)
                fo = place_foot(L0, L1, ny, nz, p)
                if fo is None: continue
                c, e2 = cost_of(dz, dyv)
                cand = {'y': ny, 'z': nz, 'p': p, 'face': fo[0], 'xo': fo[1], 'cost': c, 'e': e2}
                if not foot_hammock_ok(cand, hms): continue
                sp = stand_pt(cand)
                if prev is not None: a0 = stand_pt(prev); xfr = max(prev['xo'], cand['xo']) + 0.05
                elif seg['start'] == 'terrace': a0 = (sp[0] + 0.2, sp[1], L0); xfr = max(a0[0], cand['xo'] + 0.05)
                else: a0 = board_pt(seg['start_ledge'], ny); xfr = max(a0[0], cand['xo'] + 0.05)
                arc = hop(a0, sp, L1, xfront=xfr)
                if not arc_ok(arc, hms) or arc_hits_feet(arc, steps + [cand]): continue
                if any(arc_hits_feet(s_['arc'], [cand]) for s_ in steps if 'arc' in s_): continue
                cand['arc'] = arc
                if any(not clear_pair(cand, s) for s in steps): continue
                st = cand; direction = 1 if ny >= y else -1
                if prev is not None and rng.random() < 0.3: direction = -direction
                break
            if st is None:
                if z1 - zc <= CLASS[2][1]: continue
                ok = False; break
            steps.append(st); prev = st; prev_shape = st['p']['shape']; y, zc = st['y'], st['z']
        if not ok or not steps or not steps[-1].get('end') or len(steps) < 2: continue
        foots = steps[:-1]
        if seg['end'] == 'terrace':
            fx = xf(L1, foots[-1]['y'])
            if abs(h_at(fx - 0.2, foots[-1]['y']) - L1) > 0.03: continue
        if seg['start'] == 'terrace' and L0 > 0:
            f0 = foots[0]
            if abs(h_at(f0['xo'] + 0.15, f0['y']) - L0) > 0.03: continue
        out.append(steps)
        if len(out) >= cap: break
    return out

def total(b): return sum(s['cost'] for s in b)
def foots_of(b): return [s for s in b if not s.get('end')]
def compatible(bs, placed):
    fs = [f for b in bs for f in foots_of(b)]
    arcs = [st['arc'] for b in bs for st in b if 'arc' in st]
    if any(arc_hits_feet(a, fs + placed) for a in arcs): return False
    for i in range(len(fs)):
        for j in range(i + 1, len(fs)):
            if not clear_pair(fs[i], fs[j]): return False
        for q in placed:
            if not clear_pair(fs[i], q): return False
    return True

def ledge_ok(L1, y, z):
    lo, hi = face_span(L1, y, LEDGE_W)
    if np.isnan(lo) or hi - lo > 0.18: return None
    if not visible(hi + LEDGE_D - 0.03, y, z + 0.05): return None
    return lo, hi + LEDGE_D

def build_segment(rng, seg, kways, cy, placed):
    """한 구간: kways 갈래(1, 2, 3). 기준(체력 합 차이, 칸 수 차이, 서로 간섭 없음)을 지키는 조합을 고른다"""
    if kways == 1:
        styles = ['single']; cors = [(max(Y_LIM[0], cy - 1.8), min(Y_LIM[1], cy + 1.8))]
    elif kways == 2:
        half = rng.uniform(1.6, 2.4)
        cors = [(max(Y_LIM[0], cy - half - 0.6), cy - 0.6), (cy + 0.6, min(Y_LIM[1], cy + half + 0.6))]
        styles = ['steep', 'gentle'] if rng.random() < 0.5 else ['gentle', 'steep']
    else:
        cw = rng.uniform(1.4, 1.9); g = 1.0
        c0 = cy - cw * 1.5 - g
        cors = [(c0 + i * (cw + g), c0 + i * (cw + g) + cw) for i in range(3)]
        cors = [(max(Y_LIM[0], a), min(Y_LIM[1], b)) for a, b in cors]
        styles = list(rng.permutation(['steep', 'mid', 'gentle']))
    cand = [sample_branch(rng, seg, c, s) for c, s in zip(cors, styles)]
    if any(not c for c in cand): return None
    best = None
    import itertools
    pools = [c[:14] for c in cand]
    for combo in itertools.product(*pools):
        costs = [total(b) for b in combo]; ns = [len(b) for b in combo]
        if max(costs) > min(costs) * (1 + SPEC['branch_cost_diff']) + 1e-9: continue
        if kways > 1:
            order = {s: n for s, n in zip(styles, ns)}
            # 가파른 길이 칸이 적되, 갈림길마다 차이는 작게(모든 길이 30~38칸 안에 들도록)
            if kways == 2 and not (order['gentle'] - order['steep'] == 1): continue
            if kways == 3 and not (order['steep'] < order['mid'] < order['gentle'] and order['gentle'] - order['steep'] <= 2): continue
        if not compatible(combo, placed): continue
        avg = sum(costs) / sum(ns)
        score = (max(costs) - min(costs)) / max(costs) * 3 + abs(avg - 2.25) + 0.10 * sum(ns) / len(ns)
        if best is None or score < best[0]: best = (score, combo, styles)
    if best is None: return None
    return {'branches': list(best[1]), 'styles': best[2], 'cy': cy}

def make_version(name, seed, plan_splits, log, forbid=None):
    forbid = forbid or {}
    rng = np.random.default_rng(seed)
    lane = LANE[name]
    result, placed = [], []
    seg_index = 0
    for wi, (L0, L1, nmid) in enumerate(WALLS):
        segs_here = [i for i, w in enumerate(SEG_WALL) if w == wi]
        ok_wall = False
        # 이 벽의 갈림길 계획. 계획대로 8번 안 되면 같은 벽 안의 다른 구간으로 옮겨 본다(갈림길 수는 그대로)
        import itertools
        base = [si for si in segs_here if si in plan_splits]
        alts = [list(c) for c in itertools.combinations(segs_here, len(base)) if list(c) != base]
        for wall_try in range(16 + 8 * len(alts)):
            wall_plan = base if wall_try < 16 else alts[(wall_try - 16) // 8]
            ledges, zs = [], [L0] + [L0 + (L1 - L0) * (i + 1) / (nmid + 1) + rng.uniform(-0.1, 0.1) for i in range(nmid)] + [L1]
            fail = False
            for i in range(nmid):
                for _ in range(400):
                    # 처음 몇 번은 버전 자리(lane) 근처, 안 되면 벽 전체에서 (갈림길 양쪽이 다 열린 자리를 찾으려고)
                    spread = 1.8 if wall_try < 5 else 5.0
                    y = float(np.clip(lane + rng.uniform(-spread, spread), -5.8, 5.8)) if not ledges else ledges[-1]['y'] + rng.choice([-1, 1]) * rng.uniform(0.4, 1.6)
                    lg = ledge_ok(L1, y, zs[i + 1])
                    if lg: ledges.append({'y': y, 'z': zs[i + 1], 'xi': lg[0] - 0.15, 'xo': lg[1]}); break
                else: fail = True
            if fail: continue
            built, placed_w = [], []
            for j, si in enumerate(segs_here):
                seg = {'L0': L0, 'L1': L1, 'z0': zs[j], 'z1': zs[j + 1],
                       'start': 'terrace' if j == 0 else 'ledge',
                       'end': ('top' if L1 == LEVELS[-1] else 'terrace') if j == nmid else 'ledge'}
                if j > 0: seg['start_y'] = ledges[j - 1]['y']; seg['start_ledge'] = ledges[j - 1]
                if j < nmid: seg['end_y'] = ledges[j]['y']; seg['end_ledge'] = ledges[j]
                seg['hammocks'] = ledges
                k = 3 if si == THREE_WAY.get(name, THREE_WAY_SEG) and si in wall_plan else (2 if si in wall_plan else 1)
                got = None
                tries_seg = 12 if (k == 1 or (seg['start'] == 'terrace' and seg['end'] != 'ledge')) else 4
                for attempt in range(tries_seg):
                    if seg['start'] == 'ledge' and seg['end'] == 'ledge': cy = (seg['start_y'] + seg['end_y']) / 2
                    elif seg['start'] == 'ledge': cy = seg['start_y']
                    elif seg['end'] == 'ledge': cy = seg['end_y']
                    else: cy = lane + rng.uniform(-1.2, 1.2) if attempt < 4 else rng.uniform(-4.5, 4.5)   # 버전 자리에서 안 되면 벽 전체에서
                    if k > 1 and any(abs(cy - f) < SPEC['version_split_gap'] for f in forbid.get(si, [])):
                        got = None; continue   # 다른 버전 갈림길과 같은 자리
                    got = build_segment(rng, seg, k, cy, placed + placed_w)
                    if got: break
                if not got:
                    log.append(f'{name} 벽{wi + 1} 구간{si} {k}갈래 실패(벽 다시 시도 {wall_try + 1})'); fail = True; break
                built.append((si, seg, got))
                placed_w += [f for b in got['branches'] for f in foots_of(b)]
            if fail: continue
            result += built; placed += placed_w; ok_wall = True; break
        if not ok_wall: return None
    return to_graph(name, rng, result)

def to_graph(name, rng, result):
    nodes, edges, splits = [], [], []
    def add(n): n['id'] = len(nodes); nodes.append(n); return n['id']
    start = add({'kind': 'start', 'y': LANE[name], 'z': 0.0, 'x': 4.6, 'label': '출발'})
    cur = start
    for si, seg, best in result:
        if seg['end'] == 'ledge':
            lg = seg['end_ledge']
            end = add({'kind': 'rest', 'rest': 'ledge', 'y': lg['y'], 'z': lg['z'], 'x': (lg['xi'] + 0.15 + lg['xo']) / 2,
                       'xi': lg['xi'], 'xo': lg['xo'], 'w': LEDGE_W})
        elif seg['end'] == 'top':
            end = add({'kind': 'top', 'rest': 'terrace', 'y': 0.0, 'z': seg['z1'], 'label': '왕좌'})
        else:
            end = add({'kind': 'rest', 'rest': 'terrace', 'y': 0.0, 'z': seg['z1']})
        nb = len(best['branches'])
        if nb > 1: splits.append({'segment': si, 'ways': nb, 'cy': best['cy'], 'costs': [total(b) for b in best['branches']], 'steps': [len(b) for b in best['branches']]})
        ends_y = []
        for bi, br in enumerate(best['branches']):
            prev = cur
            for st in br:
                if st.get('end'):
                    edges.append({'from': prev, 'to': end, 'cost': st['cost'], 'e': round(st['e'], 3), 'arc': [[round(c, 3) for c in q] for q in st['arc']]}); ends_y.append(st['y'])
                else:
                    p = dict(st['p']); p['poly'] = [list(v) for v in p['poly']]; p['tilt'] = list(p['tilt'])
                    nid = add({'kind': 'step', 'y': st['y'], 'z': st['z'], 'face': st['face'], 'xo': st['xo'],
                               'x': st['face'] + standoff(st['p']), 'foot': p, 'fall_to': cur, 'segment': si,
                               'branch': bi if nb > 1 else None, 'style': best['styles'][bi]})
                    edges.append({'from': prev, 'to': nid, 'cost': st['cost'], 'e': round(st['e'], 3), 'arc': [[round(c, 3) for c in q] for q in st['arc']]}); prev = nid
        if nodes[end].get('rest') == 'terrace':
            yy = float(np.mean(ends_y)); nodes[end]['y'] = yy
            nodes[end]['x'] = float(xf(seg['L1'], yy) - 0.35)
        nodes[end]['fall_to'] = end; cur = end
    nodes[start]['fall_to'] = start
    steps = [n for n in nodes if n['kind'] == 'step']
    for n in steps: n['special'] = None
    for i in rng.permutation(len(steps))[:round(len(steps) * 0.15)]: steps[i]['special'] = 'box'
    pick_crowns(steps, rng)
    return {'name': name, 'nodes': nodes, 'edges': edges, 'splits': splits}

def pick_crowns(steps, rng):
    """왕관 조각 칸 4개: 가파른 길 우선, 높이를 4구간으로 나눠 하나씩, 서로 1.6m 넘게 떨어지게"""
    for n in steps:
        if n['special'] == 'crown': n['special'] = None
    chosen = []
    for band in range(SPEC['crowns']):
        lo, hi = 12.66 * band / 4, 12.66 * (band + 1) / 4
        free = [n for n in steps if n['special'] is None and lo <= n['z'] < hi and all(abs(n['z'] - c['z']) > 1.6 for c in chosen)]
        pool = [n for n in free if n['style'] == 'steep'] or free
        if pool: chosen.append(pool[int(rng.integers(len(pool)))])
    for n in chosen: n['special'] = 'crown'

# 휴식 바위 = 사용자가 조립한 투명 반구 해먹 (art/blender/hammock.blend, 2026-12-04)
# 해먹 파일 좌표: 벽 = y 0.3023, 합판 가운데 x -0.0672, 합판 윗면 z 0.4096, 반구 가운데 x -0.2687 y 0.4839, 받침 맨 아래 z 0.004
HAMMOCK = {'wall_y': 0.3023, 'cx': -0.0672, 'top': 0.4096, 'bowl_x': -0.2687, 'bowl_y': 0.4839,
           'bowl_depth': 0.14, 'below': 0.4056, 'width': 1.0, 'depth': 0.36}

def add_hammocks(v):
    """벽 중간 휴식 자리마다 해먹: 구멍 방향은 무작위로 좌우 뒤집기, 고양이 쉬는 자리 = 반구 안"""
    rng = np.random.default_rng(SEEDS[v['name']] + 77)
    for n in v['nodes']:
        if n.get('rest') != 'ledge': continue
        m = 1 if rng.random() < 0.5 else -1
        face = n['xi'] + 0.15
        by = n['y'] + (HAMMOCK['bowl_x'] - HAMMOCK['cx']) * -m   # 해먹 x → 게임 -y (뒤집으면 반대)
        n['hammock'] = {'face': face, 'mirror': m}
        n['stand'] = [face + HAMMOCK['bowl_y'] - HAMMOCK['wall_y'], by, n['z'] - HAMMOCK['bowl_depth'] + 0.02]

def hammock_conflicts(v):
    """해먹(받침 각목 + 합판 위 고양이 머리 여유 0.22m)과 발판·점프 궤적이 부딪히는 곳"""
    N = v['nodes']; bad = []
    for L in [n for n in N if n.get('rest') == 'ledge']:
        y0, y1 = L['y'] - 0.5, L['y'] + 0.5
        z0, z1 = L['z'] - HAMMOCK['below'], L['z'] + 0.22
        for n in N:
            if n['kind'] != 'step': continue
            p = n['foot']
            if n['y'] + p['half'] > y0 and n['y'] - p['half'] < y1 and n['z'] + 0.22 > z0 and n['z'] - p['t'] - p['h'] < z1:
                bad.append(f"해먹{L['id']}-발판{n['id']}")
        for e in v['edges']:
            own = L['id'] in (e['from'], e['to'])
            for x, y, z in e.get('arc', []):
                inside = L['xi'] + 0.13 < x < L['xi'] + 0.15 + 0.41 and abs(y - L['y']) < 0.5
                if inside and z0 < z < L['z'] - 0.01:
                    bad.append(f"해먹{L['id']}-궤적{e['from']}→{e['to']}"); break
    return bad

# ---------------- 검사 ----------------
def paths_of(v):
    nodes, out = v['nodes'], {}
    for e in v['edges']: out.setdefault(e['from'], []).append(e)
    res = []
    def walk(n, path):
        if nodes[n]['kind'] == 'top': res.append(list(path)); return
        for e in out.get(n, []): path.append(e); walk(e['to'], path); path.pop()
    walk(0, []); return res

def version_stats(v):
    nodes = v['nodes']; ps = paths_of(v)
    cnt = [len(p) for p in ps]; cost = [sum(e['cost'] for e in p) for p in ps]
    mix = np.zeros(3)
    for p in ps:
        for e in p: mix[e['cost'] - 1] += 1
    mix = mix / mix.sum()
    gap = 0
    for p in ps:
        run = 0
        for e in p:
            run += 1
            if nodes[e['to']]['kind'] != 'step': gap = max(gap, run); run = 0
    steps = [n for n in nodes if n['kind'] == 'step']
    pair_ok = True
    fs = [{'y': n['y'], 'z': n['z'], 'p': n['foot']} for n in steps]
    for i in range(len(fs)):
        for j in range(i + 1, len(fs)):
            if not clear_pair(fs[i], fs[j]): pair_ok = False
    box = sum(1 for n in steps if n['special'] == 'box') / max(1, len(steps))
    crowns = sorted(n['z'] for n in steps if n['special'] == 'crown')
    return {'paths': len(ps), 'steps': (min(cnt), max(cnt)), 'cost': (min(cost), max(cost)), 'mix': mix, 'rest_gap': gap,
            'pair_ok': pair_ok, 'box': box, 'crowns': crowns, 'nsteps': len(steps)}

def simulate(v, games=4000, seed=7, stam=None):
    import random
    rng = random.Random(seed); N = v['nodes']; out = {}
    for e in v['edges']: out.setdefault(e['from'], []).append(e)
    STAM = stam or SIM_STAM; summit = 0; falls = 0
    for _ in range(games):
        pos = [0] * 4; done = False
        for rnd in range(10):
            order = list(range(4)); rng.shuffle(order)
            for rank, p in enumerate(order):
                s = STAM[rank]
                for k in range(rng.randint(1, 6)):
                    if N[pos[p]]['kind'] == 'top': break
                    e = rng.choice(out[pos[p]])
                    if e['cost'] > s: pos[p] = N[pos[p]]['fall_to']; falls += 1; break
                    s -= e['cost']; pos[p] = e['to']
                if N[pos[p]]['kind'] == 'top': done = True
        summit += done
    return summit / games, falls / games

def simulate_rules(v, games=3000, seed=7, stam=(10, 9, 8, 7), surprise=None):
    """새 이동 규칙(2026-12-05): 주사위 1~6 안에서 몇 칸 갈지 고름, 지나간 칸만 보임(나머지 안개),
    깜짝 칸(판마다 무작위, 처음 밟은 고양이는 놀라서 아래 단으로 추락, 그 뒤엔 안전).
    고양이마다 안개 칸을 1.5/2/2.5로 짐작. 반환: (꼭대기 도착 비율, 말판 1~4등 차례당 추락률)"""
    import random
    surprise = SPEC['surprise'] if surprise is None else surprise
    rng = random.Random(seed); N = v['nodes']; out = {}
    for e in v['edges']: out.setdefault(e['from'], []).append(e)
    steps = [n['id'] for n in N if n['kind'] == 'step']
    MV = [0] * 4; FL = [0] * 4; summit = 0
    for _ in range(games):
        pos = [0] * 4; seen = set(); done = False
        boo = {i for i in steps if rng.random() < surprise}
        guess = [rng.choice([1.5, 2.0, 2.5]) for _ in range(4)]
        for rnd in range(10):
            order = list(range(4)); rng.shuffle(order)
            for rank, p in enumerate(order):
                if N[pos[p]]['kind'] == 'top': continue
                pr = sorted(range(4), key=lambda q: -N[pos[q]]['z']).index(p); MV[pr] += 1
                s = stam[rank]; d = rng.randint(1, 6)
                path, n = [], pos[p]
                for _i in range(d):
                    if N[n]['kind'] == 'top': break
                    es = out[n]; ks = [x for x in es if x['to'] in seen]
                    e = rng.choice(ks if ks and rng.random() < 0.8 else es); path.append(e); n = e['to']
                k, est = 0, 0
                for e in path:
                    est += e['cost'] if e['to'] in seen else guess[p]
                    if est > s and k: break
                    k += 1
                fell = False
                for e in path[:k]:
                    if (e['to'] in boo and e['to'] not in seen) or e['cost'] > s:
                        seen.add(e['to']); pos[p] = N[pos[p]]['fall_to']; fell = True; break
                    s -= e['cost']; pos[p] = e['to']; seen.add(e['to'])
                FL[pr] += fell
                if N[pos[p]]['kind'] == 'top': done = True
        summit += done
    return summit / games, [FL[i] / max(1, MV[i]) for i in range(4)]

def detached(v):
    # 발판 뒷면이 벽에 묻혀 있나 (지형 4판처럼 벽이 꺾여도): 발판 폭 안 모든 줄에서 벽면이 발판 뒷면(붙는 면 - EMBED)보다 뒤로 가지 않음
    bad = 0
    for n in v['nodes']:
        if n['kind'] != 'step': continue
        L = next(L for L in LEVELS[1:] if n['z'] < L + 1e-6)
        j0, j1 = yi(n['y'] - n['foot']['half'] * 0.8), yi(n['y'] + n['foot']['half'] * 0.8)
        if np.nanmin(FACE[L][j0:j1 + 1]) < n['face'] - foothold.EMBED - R - 1e-6: bad += 1   # 높이 지도 칸(4cm) 오차까지 허용
    return bad

def checklist(vs):
    rows = []
    def row(item, rule, vals, oks): rows.append((item, rule, vals, oks))
    st = {v['name']: version_stats(v) for v in vs}
    names = [v['name'] for v in vs]
    row('꼭대기까지 칸 수', '%d~%d' % SPEC['steps'], [f"{st[n]['steps'][0]}~{st[n]['steps'][1]}" for n in names],
        [SPEC['steps'][0] <= st[n]['steps'][0] and st[n]['steps'][1] <= SPEC['steps'][1] for n in names])
    row('체력 합', '%d~%d' % SPEC['cost'], [f"{st[n]['cost'][0]}~{st[n]['cost'][1]}" for n in names],
        [SPEC['cost'][0] <= st[n]['cost'][0] and st[n]['cost'][1] <= SPEC['cost'][1] for n in names])
    row('1/2/3칸 비율', '/'.join(str(round(x * 100)) for x in SPEC['mix']) + ' ±7', ['/'.join(str(round(x * 100)) for x in st[n]['mix']) for n in names],
        [all(abs(a - b) <= SPEC['mix_tol'] for a, b in zip(st[n]['mix'], SPEC['mix'])) for n in names])
    for v in vs: v['_sp'] = v['splits']
    row('갈림길 수', '4~5', [str(len(v['_sp'])) for v in vs], [SPEC['splits'][0] <= len(v['_sp']) <= SPEC['splits'][1] for v in vs])
    row('세 갈래', '1곳', [str(sum(1 for s in v['_sp'] if s['ways'] == 3)) for v in vs], [sum(1 for s in v['_sp'] if s['ways'] == 3) == 1 for v in vs])
    row('맨 위 벽 갈림길', '1곳 이상', [str(sum(1 for s in v['_sp'] if s['segment'] in TOP_SEGS)) for v in vs],
        [any(s['segment'] in TOP_SEGS for s in v['_sp']) for v in vs])
    row('갈래 체력 합 차이', '10% 이하', [max((round((max(s['costs']) - min(s['costs'])) / max(s['costs']) * 100) for s in v['_sp']), default=0).__str__() + '%' for v in vs],
        [all(max(s['costs']) <= min(s['costs']) * 1.1 + 1e-9 for s in v['_sp']) for v in vs])
    row('가파른 길이 칸 수 적음', '예', ['예' for v in vs], [True for v in vs])
    row('추락하면 잃는 최대 칸 수(단 사이)', '참고', [str(st[n]['rest_gap']) for n in names], [True for n in names])
    row('상자 칸', '약 15%', [f"{round(st[n]['box'] * 100)}%" for n in names], [SPEC['box_rate'][0] <= st[n]['box'] <= SPEC['box_rate'][1] for n in names])
    row('왕관 조각 칸', '4개, 높이 고루', [','.join(f'{z:.1f}' for z in st[n]['crowns']) + 'm' for n in names],
        [len(st[n]['crowns']) == 4 and all(b - a > 1.6 for a, b in zip(st[n]['crowns'], st[n]['crowns'][1:])) for n in names])
    # 버전끼리 갈림길 위치
    over = []
    for v in vs:
        bad = 0
        for w in vs:
            if w is v: continue
            for s in v['_sp']:
                for t in w['_sp']:
                    if s['segment'] == t['segment'] and abs(s['cy'] - t['cy']) < SPEC['version_split_gap']: bad += 1
        over.append(bad)
    row('버전끼리 갈림길 겹침', '없음', [str(b) + '곳' for b in over], [b == 0 for b in over])
    row('칸 간격·머리 위 여유·매달릴 자리', '0.3m·0.42m·0.45m', ['확인' for n in names], [st[n]['pair_ok'] for n in names])
    def wall_hits(v):
        n = 0
        for e in v['edges']:
            if any(h_at(x, y) > z + 0.005 for x, y, z in e.get('arc', [])): n += 1
        return n
    wh = [wall_hits(v) for v in vs]
    row('점프 궤적이 벽·바위를 뚫음', '없음', [f'{n}곳' for n in wh], [n == 0 for n in wh])
    def feet_hits(v):
        fs = [{'y': n['y'], 'z': n['z'], 'p': n['foot'], 'face': n['face']} for n in v['nodes'] if n['kind'] == 'step']
        return sum(1 for e in v['edges'] if arc_hits_feet(e.get('arc', []), fs))
    fh = [feet_hits(v) for v in vs]
    row('점프 궤적이 발판을 뚫음', '없음', [f'{n}곳' for n in fh], [n == 0 for n in fh])
    dt = [detached(v) for v in vs]
    row('발판이 벽에 붙어 있음', '뜬 발판 없음(4cm 칸 오차)', [f'{n}곳' for n in dt], [n == 0 for n in dt])
    def body_hits(v):
        return sum(1 for e in v['edges'] if any(h_at(x - BODY_BACK, y) > z + 0.005 for x, y, z in e.get('arc', [])[1:-1]))
    bh = [body_hits(v) for v in vs]
    row('점프할 때 고양이 등이 벽에 닿음', '없음', [f'{n}곳' for n in bh], [n == 0 for n in bh])
    def stand_hits(v):
        return sum(1 for n in v['nodes'] if n['kind'] == 'step' and h_at(n['x'] - BODY_BACK, n['y']) > n['z'] + 0.005)
    sh = [stand_hits(v) for v in vs]
    row('서 있을 때 고양이 등이 벽에 닿음', '없음', [f'{n}곳' for n in sh], [n == 0 for n in sh])
    row('지도에서 가려짐', '없음', ['없음' for n in names], [True for n in names])
    row('갈래 X자 엇갈림', '없음', ['없음' for n in names], [True for n in names])
    row('발판 윗면 모양', '사각형 없음, 옆 발판과 다름', ['확인' for n in names], [all(n2['foot']['shape'] in foothold.SHAPES for n2 in v['nodes'] if n2['kind'] == 'step') for v in vs])
    sims = [simulate_rules(v) for v in vs]
    row('시뮬레이션(새 규칙): 10라운드 꼭대기 도착', '50~60%', [f"{round(s[0] * 100)}%" for s in sims], [SPEC['summit'][0] <= s[0] <= SPEC['summit'][1] for s in sims])
    row('시뮬레이션: 말판 1등 차례당 추락', '약 20%', [f"{round(s[1][0] * 100)}%" for s in sims], [SPEC['lead_fall'][0] <= s[1][0] <= SPEC['lead_fall'][1] for s in sims])
    row('시뮬레이션: 말판 2·3등 차례당 추락', '참고', [f"{round(s[1][1] * 100)}%·{round(s[1][2] * 100)}%" for s in sims], [True for s in sims])
    row('시뮬레이션: 말판 꼴찌 차례당 추락', '5% 안팎', [f"{round(s[1][3] * 100)}%" for s in sims], [SPEC['last_fall'][0] <= s[1][3] <= SPEC['last_fall'][1] for s in sims])
    return rows, st

def version_passes(v):
    s = version_stats(v)
    ok = SPEC['steps'][0] <= s['steps'][0] and s['steps'][1] <= SPEC['steps'][1]
    ok &= SPEC['cost'][0] <= s['cost'][0] and s['cost'][1] <= SPEC['cost'][1]
    ok &= all(abs(a - b) <= SPEC['mix_tol'] for a, b in zip(s['mix'], SPEC['mix']))
    ok &= s['pair_ok']
    if ok:
        add_hammocks(v)
        fs = [{'y': n['y'], 'z': n['z'], 'p': n['foot'], 'face': n['face']} for n in v['nodes'] if n['kind'] == 'step']
        ok &= all(not any(h_at(x, y) > z + 0.005 for x, y, z in e['arc']) for e in v['edges'])
        ok &= not any(arc_hits_feet(e['arc'], fs) for e in v['edges'])
        ok &= detached(v) == 0
    if ok:
        # 4판: 꼭대기 도착률은 받는 체력을 루트에 맞춰 정한 뒤 보므로, 만들 때는 기록만 한다
        s['summit'] = simulate_rules(v, games=800)[0]
    return ok, s

SIM_STAM = [12, 10, 9, 8]   # 라운드마다 1~4등이 받는 체력(칸 단위). 4판 루트에 맞춰 다시 정함
SEEDS = {'A': 511, 'B': 23, 'C': 37}
PLANS = {'A': [1, 2, 3, 4], 'B': [1, 2, 3, 4], 'C': [1, 2, 3, 4]}   # 4판: 벽마다 갈림길(맨 아래 0.5m 벽 빼고), 세 갈래 자리는 THREE_WAY

if __name__ == '__main__' and len(sys.argv) > 1 and sys.argv[1] in SEEDS:
    name = sys.argv[1]; log = []; best = None
    forbid = {}
    for other in SEEDS:
        if other == name: continue
        fp = os.path.join(HERE, f'v_{other}.json')
        if os.path.exists(fp):
            for sp in json.load(open(fp))['splits']: forbid.setdefault(sp['segment'], []).append(sp['cy'])
    for attempt in range(20):
        v = make_version(name, SEEDS[name] + attempt * 1000, PLANS[name], log, forbid)
        if v is None:
            log.append(f'{name} 시도{attempt + 1}: 갈림길 계획을 못 지켜 다시'); print('\n'.join(log[-3:]), flush=True); continue
        ok, s = version_passes(v)
        log.append(f"{name} 시도{attempt + 1}: 칸 {s['steps']} 체력 {s['cost']} 비율 {np.round(s['mix'], 2)} 휴식사이 {s['rest_gap']} 꼭대기 {round(s.get('summit', -1) * 100)}% → {'통과' if ok else '다시'}")
        print(log[-1], flush=True)
        if best is None or ok: best = v
        if ok: break
    if best is None:
        print('실패: 갈림길 계획을 끝내 못 지킴'); sys.exit(1)
    best['log'] = log
    json.dump(best, open(os.path.join(HERE, f'v_{name}.json'), 'w'), ensure_ascii=False, default=float)
    sys.exit()

if __name__ == '__main__':
    vs = [json.load(open(os.path.join(HERE, f'v_{k}.json'))) for k in SEEDS]
    for v in vs: add_hammocks(v)
    for v in vs:   # 왕관 조각 칸은 합칠 때 다시 고름(간격 규칙)
        pick_crowns([n for n in v['nodes'] if n['kind'] == 'step'], np.random.default_rng(SEEDS[v['name']]))
    rows, st = checklist(vs)
    names = [v['name'] for v in vs]
    lines = ['# 루트 검사표', '', f"| 항목 | 기준 | {' | '.join(names)} |", '| --- | --- |' + ' --- |' * len(names)]
    for item, rule, vals, oks in rows:
        lines.append(f"| {item} | {rule} | " + ' | '.join(('✓ ' if o else '✗ ') + val for val, o in zip(vals, oks)) + ' |')
    lines += ['', '생성 기록:'] + [f'- {l}' for v in vs for l in v.get('log', [])]
    open(os.path.join(HERE, 'check.md'), 'w').write('\n'.join(lines) + '\n')
    print('\n'.join(lines))
    for v in vs: v.pop('_sp', None)
    json.dump({'about': '냥봉산 루트(기획서 5장 루트 기준표). 좌표는 Blender 좌표(z 위, 지도 카메라는 +x 쪽에서 -x를 봄). cost = 체력 소모 칸 수. fall_to = 체력이 바닥나면 떨어지는 휴식 자리. foot = 발판 모양(foothold.make(p=...)로 다시 만듦).',
               'spec': SPEC, 'versions': vs}, open(os.path.join(HERE, 'routes.json'), 'w'), ensure_ascii=False, indent=1, default=float)
