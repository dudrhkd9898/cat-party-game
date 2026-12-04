# 냥봉산 루트 생성기: 사용자 지형(지형2.blend)의 벽에 발판 길을 짠다.
# 결과: routes.json (버전 A/B/C). Blender 만들기는 build.py가 이 파일을 읽어서 한다.
import json, math, sys
import numpy as np
import collections
FAIL = collections.Counter()
HERE = __import__('os').path.dirname(__import__('os').path.abspath(__file__)); sys.path.insert(0, HERE)
from terrain import H, xs, R, LEVELS, comp_mask, face_x, h_at

# ---------------- 설정 (숫자만 바꾸면 됨) ----------------
# 체력 1/2/3칸 점프의 '실제 오름' 범위(m). 기준(0.24/0.48/0.72m 이하)은 그대로 두고, 칸 수를 줄이려고 등급마다 위쪽 끝 가까이에서 뽑는다
CLASS = [(0.19, 0.24), (0.40, 0.48), (0.64, 0.72)]
CLASS_LIMIT = [(0.0, 0.24), (0.24, 0.48), (0.48, 0.72)]   # 비용을 매길 때의 진짜 기준 (2026-12-04 사용자 결정: 처음 0.2/0.4/0.6의 1.2배)
HK, DY_FREE = 0.5, 0.40      # 옆으로 0.4m 넘게 뛰면 넘는 만큼의 절반을 오름에 더함
DY = (0.30, 0.45)            # 발판 사이 옆 간격(m)
STYLE = {                    # 갈래 성격별 1/2/3칸 비율
    'single': (0.38, 0.40, 0.22),
    'steep':  (0.20, 0.35, 0.45),
    'gentle': (0.70, 0.27, 0.03),
}
FOOT_W, FOOT_D = (0.28, 0.34), (0.15, 0.20)   # 발판 폭(옆), 튀어나온 길이
LEDGE_W, LEDGE_D = 1.0, 0.36                   # 벽 중간 휴식 바위
PITCH = math.radians(12)     # 지도 카메라가 내려다보는 각도(가림 검사용)
Y_LIM = (-6.6, 6.6)          # 화면 안쪽만 사용
BOX_RATE, CROWNS = 0.15, 4

FACE = {L: face_x(L) for L in LEVELS[1:]}
COMP = {L: comp_mask(L) for L in LEVELS}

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
    """지도 카메라(+x 쪽, 살짝 내려다봄)에서 점이 가려지지 않는가"""
    t = _T[_T + x < 7.42]
    return not np.any(h_at(x + t, np.full_like(t, y)) > z + t * math.tan(PITCH) + 0.02)

def terrace_ok(L, y, front_x):
    """front_x 앞(+x)에 높이 L의 단이 0.3m 이상 있는가"""
    for d in (0.1, 0.3):
        hx = h_at(front_x + d, y)
        if abs(hx - L) > 0.03: return False
    return True

def foothold_ok(L0, L1, y, z, w, d):
    if not (Y_LIM[0] < y < Y_LIM[1]): return None
    if z < L0 + 0.14 or z > L1 - 0.12: return None
    lo, hi = face_span(L1, y, w)
    if np.isnan(lo) or hi - lo > 0.12: return None
    xo = hi + d
    if not visible(xo - 0.02, y, z + 0.05): return None
    return lo, xo

def arc_clear(a, b, L1):
    """두 발판 사이 깡총 궤적이 바위에 부딪히지 않는가"""
    xc = max(a['xo'], b['xo']) - 0.06
    for t in np.linspace(0, 1, 12):
        y = a['y'] + (b['y'] - a['y']) * t
        z = a['z'] + (b['z'] - a['z']) * t + 0.12 * math.sin(math.pi * t)
        if h_at(xc, y) > z - 0.01: return False
        if xf(L1, y) > xc + 0.02 and z < L1: return False
    return True

def pick_class(rng, probs):
    return rng.choice(3, p=probs)

def sample_branch(rng, seg, corridor, style, tries=4000):
    """구간 하나를 오르는 갈래 하나를 무작위로 여러 번 만들어 조건을 통과한 것들을 돌려준다"""
    L0, L1, z0, z1 = seg['L0'], seg['L1'], seg['z0'], seg['z1']
    ca, cb = corridor
    out = []
    for _ in range(tries):
        steps, ok = [], True
        if seg['start'] == 'terrace':
            y = rng.uniform(ca, cb); zc = z0; dy0_free = True
        else:
            ly = seg['start_y']; y = rng.uniform(ly - LEDGE_W / 2 + 0.1, ly + LEDGE_W / 2 - 0.1); zc = z0; dy0_free = False
        prev = None
        direction = rng.choice([-1, 1])
        for n in range(30):
            rem = z1 - zc
            k = pick_class(rng, STYLE[style])
            # 이번에 뽑은 점프 크기 안에서 끝낼 수 있으면 끝낸다
            if prev is not None and 0.12 <= rem <= CLASS[k][1]:
                if seg['end'] in ('terrace', 'top'):
                    endy, ddy = prev['y'], 0.0
                else:
                    ly = seg['end_y']; a, b = ly - LEDGE_W / 2, ly + LEDGE_W / 2
                    endy = min(max(prev['y'], a + 0.15), b - 0.15)
                    ddy = abs(prev['y'] - endy)
                    if a - 0.05 < prev['y'] < b + 0.05 and rem < 0.45: ok = False; break  # 휴식 바위 바로 아래는 머리 위가 막힘
                c, e = cost_of(rem, ddy)
                if c <= k + 1:
                    steps.append({'end': True, 'y': endy, 'z': z1, 'cost': c, 'e': e})
                    break
            st = None
            for _r in range(14):   # 자리가 나쁘면 크기·방향을 바꿔 다시 (같은 점프 크기 등급 안에서)
                e = rng.uniform(*CLASS[k])
                if prev is None and dy0_free:
                    dyv, ny = 0.0, y
                else:
                    dyv = rng.uniform(*DY)
                    dr = direction if _r < 7 else -direction
                    ny = y + dr * dyv
                    if ny < ca or ny > cb: continue
                dz = e - HK * max(0.0, dyv - DY_FREE)
                if dz < 0.08: continue
                nz = zc + dz
                if nz > z1 - 0.12: continue
                w = rng.uniform(*FOOT_W); d = rng.uniform(*FOOT_D)
                fo = foothold_ok(L0, L1, ny, nz, w, d)
                if fo is None: FAIL['foothold'] += 1; continue
                c, e2 = cost_of(dz, dyv)
                cand = {'y': ny, 'z': nz, 'w': w, 'd': d, 'xi': fo[0] - 0.12, 'xo': fo[1], 'cost': c, 'e': e2}
                if prev is not None and not arc_clear(prev, cand, L1): FAIL['arc'] += 1; continue
                st = cand; direction = 1 if ny >= y else -1
                if prev is not None and rng.random() < 0.3: direction = -direction
                break
            if st is None:
                if z1 - zc <= CLASS[2][1]: continue   # 끝내기만 남았으면 다음 바퀴에서 끝내기 시도
                ok = False; break
            steps.append(st); prev = st; y, zc = ny, nz
        if not ok or not steps or not steps[-1].get('end'):
            if ok: FAIL['noend'] += 1
            continue
        foots = steps[:-1]
        if len(foots) < 1: continue
        # 끝 지점 확인: 단에 올라설 자리
        if seg['end'] == 'terrace':
            fx = xf(L1, foots[-1]['y'])
            if abs(h_at(fx - 0.2, foots[-1]['y']) - L1) > 0.03: continue
        # 시작 지점 확인: 단에 서서 첫 발판 아래까지 걸어갈 수 있는가
        if seg['start'] == 'terrace' and seg['L0'] > 0:
            f0 = foots[0]
            if abs(h_at(f0['xo'] + 0.15, f0['y']) - L0) > 0.03: continue
        # 같은 갈래 안에서 위아래로 너무 붙은 발판 금지
        bad = False
        for i in range(len(foots)):
            for j in range(i + 1, len(foots)):
                a, b = foots[i], foots[j]
                if (abs(a['y'] - b['y']) < 0.3 and abs(a['z'] - b['z']) < 0.45) or math.hypot(a['y'] - b['y'], a['z'] - b['z']) < 0.3: bad = True
        if bad: FAIL['stack'] += 1; continue
        out.append(steps)
        if len(out) >= 60: break
    return out

def total(steps): return sum(s['cost'] for s in steps)

def far_enough(branches, cand):
    for br in branches:
        for a in br[:-1]:
            for b in cand[:-1]:
                if abs(a['y'] - b['y']) < 0.5 and abs(a['z'] - b['z']) < 0.5: return False
    return True

def ledge_ok(L1, y, z):
    lo, hi = face_span(L1, y, LEDGE_W)
    if np.isnan(lo) or hi - lo > 0.18: return None
    if not visible(hi + LEDGE_D - 0.03, y, z + 0.05): return None
    return lo, hi + LEDGE_D

def make_version(name, seed):
    rng = np.random.default_rng(seed)
    walls = [(LEVELS[i], LEVELS[i + 1]) for i in range(len(LEVELS) - 1)]
    # 벽마다 중간 휴식 바위 개수
    nmid = {0.5: 0, 2.24: 0, 5.2: 1, 8.1: 1, 12.66: 2}
    segs = []
    for L0, L1 in walls:
        k = nmid[L1]
        zs = [L0] + [L0 + (L1 - L0) * (i + 1) / (k + 1) + rng.uniform(-0.12, 0.12) for i in range(k)] + [L1]
        ledges = []
        for i in range(k):
            for _ in range(400):
                # 같은 벽의 휴식 바위끼리는 가까이(멀면 그 사이를 오르는 길이 옆으로 너무 길어짐)
                y = rng.uniform(-4.5, 4.5) if not ledges else ledges[-1]['y'] + rng.choice([-1, 1]) * rng.uniform(0.4, 1.6)
                lg = ledge_ok(L1, y, zs[i + 1])
                if lg: ledges.append({'y': y, 'z': zs[i + 1], 'xi': lg[0] - 0.15, 'xo': lg[1]}); break
            else: raise RuntimeError('ledge fail')
        for i in range(k + 1):
            seg = {'L0': L0, 'L1': L1, 'z0': zs[i], 'z1': zs[i + 1],
                   'start': 'terrace' if i == 0 else 'ledge', 'end': ('top' if L1 == LEVELS[-1] else 'terrace') if i == k else 'ledge'}
            if i > 0: seg['start_y'] = ledges[i - 1]['y']; seg['start_ledge'] = ledges[i - 1]
            if i < k: seg['end_y'] = ledges[i]['y']; seg['end_ledge'] = ledges[i]
            segs.append(seg)
    # 갈래 정하기: 첫 벽(0.5m)은 외길, 나머지는 약 2/3가 두 갈래
    for i, s in enumerate(segs):
        s['split'] = i > 0 and rng.random() < 0.68
    result = []
    for si, s in enumerate(segs):
        best = None
        for attempt in range(40):
            if s['start'] == 'ledge' or s['end'] == 'ledge':
                cy = s.get('end_y', s.get('start_y'))
                if s['start'] == 'ledge' and s['end'] == 'ledge': cy = (s['start_y'] + s['end_y']) / 2
            else:
                cy = rng.uniform(-3.0, 3.0)
            if s['split']:
                half = rng.uniform(1.8, 2.8)
                cors = [(max(Y_LIM[0], cy - half - 0.6), cy - 0.6), (cy + 0.6, min(Y_LIM[1], cy + half + 0.6))]  # 두 갈래 사이 1.2m 띄움
                styles = ['steep', 'gentle'] if rng.random() < 0.5 else ['gentle', 'steep']
                A = sample_branch(rng, s, cors[0], styles[0]); B = sample_branch(rng, s, cors[1], styles[1])
                cands = []
                for a in A[:25]:
                    for b in B[:25]:
                        ta, tb = total(a), total(b)
                        diff = abs(ta - tb) / max(ta, tb)
                        if diff > 0.10: continue
                        # 가파른 길은 칸 수가 적어야 의미가 있음
                        na, nb = len(a), len(b)
                        st_n, ge_n = (na, nb) if styles[0] == 'steep' else (nb, na)
                        if st_n >= ge_n: continue
                        if not far_enough([a], b): continue
                        score = diff * 3 + abs((ta + tb) / (na + nb) - 1.9) - 0.1 * (ge_n - st_n)
                        cands.append((score, a, b))
                if cands:
                    cands.sort(key=lambda t: t[0]); _, a, b = cands[0]
                    best = {'branches': [a, b], 'styles': styles}; break
            else:
                cor = (max(Y_LIM[0], cy - 1.8), min(Y_LIM[1], cy + 1.8))
                A = sample_branch(rng, s, cor, 'single')
                if A:
                    A.sort(key=lambda b: abs(total(b) / len(b) - 1.9))
                    best = {'branches': [A[0]], 'styles': ['single']}; break
        if best is None:
            if s['split']:
                s['split'] = False; print(name, 'seg', si, '두 갈래 실패 → 외길로')
                # 외길로 다시
                for attempt in range(40):
                    cy = s.get('end_y', s.get('start_y', rng.uniform(-3, 3)))
                    A = sample_branch(rng, s, (max(Y_LIM[0], cy - 1.8), min(Y_LIM[1], cy + 1.8)), 'single')
                    if A: best = {'branches': [A[0]], 'styles': ['single']}; break
            if best is None: raise RuntimeError(f'{name} seg {si} 실패')
        result.append((s, best))
    return to_graph(name, rng, result)

def to_graph(name, rng, result):
    nodes, edges = [], []
    def add(n): n['id'] = len(nodes); nodes.append(n); return n['id']
    start = add({'kind': 'start', 'y': 0.0, 'z': 0.0, 'x': 4.6, 'label': '출발'})
    cur_rest = start
    for si, (s, best) in enumerate(result):
        # 구간 끝 휴식 자리
        if s['end'] == 'ledge':
            lg = s['end_ledge']
            end = add({'kind': 'rest', 'rest': 'ledge', 'y': lg['y'], 'z': lg['z'], 'x': (lg['xi'] + 0.15 + lg['xo']) / 2,
                       'xi': lg['xi'], 'xo': lg['xo'], 'w': LEDGE_W})
        elif s['end'] == 'top':
            end = add({'kind': 'top', 'rest': 'terrace', 'y': 0.0, 'z': s['z1'], 'label': '왕좌'})
        else:
            end = add({'kind': 'rest', 'rest': 'terrace', 'y': 0.0, 'z': s['z1']})
        ends_y = []
        for bi, br in enumerate(best['branches']):
            prev = cur_rest
            for st in br:
                if st.get('end'):
                    edges.append({'from': prev, 'to': end, 'cost': st['cost'], 'e': round(st['e'], 3)})
                    ends_y.append(st['y'])
                else:
                    nid = add({'kind': 'step', 'y': st['y'], 'z': st['z'], 'x': (st['xi'] + 0.12 + st['xo']) / 2,
                               'xi': st['xi'], 'xo': st['xo'], 'w': st['w'], 'fall_to': cur_rest, 'segment': si,
                               'branch': bi if len(best['branches']) > 1 else None, 'style': best['styles'][bi]})
                    edges.append({'from': prev, 'to': nid, 'cost': st['cost'], 'e': round(st['e'], 3)})
                    prev = nid
        # 단 휴식 자리: 갈래가 올라오는 곳들의 가운데에 표시
        if nodes[end]['rest'] == 'terrace':
            yy = float(np.mean(ends_y)); nodes[end]['y'] = yy
            nodes[end]['x'] = float(xf(s['L1'], yy) - 0.35) if s['L1'] in FACE else 0
        nodes[end]['fall_to'] = end
        cur_rest = end
    nodes[start]['fall_to'] = start
    # 특별 칸: 상자 15%, 왕관 조각은 가파른 갈래 위주로 4개
    steps = [n for n in nodes if n['kind'] == 'step']
    for n in steps: n['special'] = None
    order = rng.permutation(len(steps))
    for i in order[:round(len(steps) * BOX_RATE)]: steps[i]['special'] = 'box'
    steep = [n for n in steps if n['style'] == 'steep' and n['special'] is None]
    other = [n for n in steps if n['style'] != 'steep' and n['special'] is None and n['z'] > 1.5]
    pool = list(rng.permutation(steep)) + list(rng.permutation(other))
    chosen = []
    for n in pool:
        if len(chosen) >= CROWNS: break
        if all(abs(n['z'] - c['z']) > 1.6 for c in chosen): chosen.append(n)
    for n in chosen: n['special'] = 'crown'
    return {'name': name, 'nodes': nodes, 'edges': edges}

def check(v):
    """모든 길(출발 → 꼭대기)의 칸 수와 체력 합"""
    nodes, edges = v['nodes'], v['edges']
    out = {}
    for e in edges: out.setdefault(e['from'], []).append(e)
    paths = []
    def walk(n, cnt, cost, mix):
        if nodes[n]['kind'] == 'top': paths.append((cnt, cost, mix)); return
        for e in out.get(n, []):
            m = list(mix); m[e['cost'] - 1] += 1
            walk(e['to'], cnt + 1, cost + e['cost'], m)
    walk(0, 0, 0, [0, 0, 0])
    return paths

SEEDS = {'A': 11, 'B': 23, 'C': 37}
if __name__ == '__main__' and len(sys.argv) > 1 and sys.argv[1] in SEEDS:
    v = make_version(sys.argv[1], SEEDS[sys.argv[1]])
    json.dump(v, open(HERE + f'/v_{sys.argv[1]}.json', 'w'), ensure_ascii=False, default=float)
    sys.exit()
if __name__ == '__main__':
    vs = [json.load(open(HERE + f'/v_{k}.json')) for k in SEEDS]
    for v in vs:
        name = v['name']
        p = check(v)
        cnt = [x[0] for x in p]; cost = [x[1] for x in p]
        mix = np.sum([x[2] for x in p], 0); mix = mix / mix.sum()
        nsplit = sum(1 for n in v['nodes'] if n['kind'] == 'step' and n['branch'] == 1)
        print(name, '길 가짓수', len(p), '칸 수', min(cnt), '~', max(cnt), '체력 합', min(cost), '~', max(cost),
              '칸당', round(np.mean(cost) / np.mean(cnt), 2), '비율 1/2/3', np.round(mix, 2),
              '상자', sum(1 for n in v['nodes'] if n.get('special') == 'box'), '왕관', sum(1 for n in v['nodes'] if n.get('special') == 'crown'))
    json.dump({'about': '냥봉산 루트. 좌표는 Blender 좌표(z 위, 지도 카메라는 +x 쪽에서 -x를 봄). cost = 체력 소모 칸 수. fall_to = 체력이 바닥나면 떨어지는 휴식 자리.',
               'cost_rule': {'class_rise_m': CLASS, 'side_free_m': DY_FREE, 'side_factor': HK},
               'versions': vs}, open(HERE + '/routes.json', 'w'), ensure_ascii=False, indent=1, default=float)
