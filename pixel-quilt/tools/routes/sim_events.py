# 왕관 칸 수 + 판 사건(2026-12-16) 어림. sim_short.py 의 규칙에 더해:
# - 라운드 제한 없음(누가 왕관 3개로 제단에 오면 끝)
# - 2라운드마다 사건 하나: 밀물(맨 아래 +2칸) / 밤바람(맨 위 -1칸) / 까마귀(왕관 부자에게서 1개 → 아무 칸) / 낙석(고양이마다 30% 노림, 25%는 못 피해 추락)
# - 숲 벌집 칸: 멈추면 같은 길 위아래 2칸 안 고양이가 1칸씩 떨어짐
# 대결·아이템·돌다리·종은 뺌. 쉼터는 5칸마다.
import random, sys
SECT_L = [3, 11, 14, 8, 5, 2]; SECT_R = [5, 9, 12, 6, 3, 2]; GAP = 5

def one(sec, scale, K, rng):
    sec = [max(1, round(s * scale)) for s in sec]
    cells = []; start = 0
    for n in sec:
        for j in range(n):
            c = rng.choices([1, 2, 3], [25, 25, 50])[0]
            cells.append({'shown': c, 'real': c + (rng.random() < 0.3), 'boo': rng.random() < 0.05, 'rest': start, 'crown': False, 'bee': False})
            if (j + 1) % GAP == 0: start = len(cells)
        start = len(cells)
    L = len(cells)
    for m in rng.sample(range(1, L - 2), K): cells[m]['crown'] = True; cells[m]['boo'] = False
    f0 = sec[0]; f1 = f0 + sec[1]
    cand = [i for i in range(f0, f1) if not cells[i]['crown']]
    if cand: cells[rng.choice(cand)]['bee'] = True
    return cells

def game(scale, K, rng, cap=80):
    R = [one(SECT_L, scale, K, rng), one(SECT_R, scale, K, rng)]
    seen = [set(), set()]
    P = [{'r': rng.randint(0, 1), 'pos': 0, 'crowns': 0, 'front': False} for _ in range(4)]
    src = {'칸': 0, '제단 앞': 0, '상자': 0, '까마귀': 0}
    prog = lambda q: 1.0 if P[q]['front'] else P[q]['pos'] / len(R[P[q]['r']])
    def fall(p):
        p['pos'] = R[p['r']][min(p['pos'], len(R[p['r']]) - 1)]['rest']
    for rnd in range(cap):
        order = list(range(4)); rng.shuffle(order)
        if any(p['front'] for p in P): P[order[0]]['crowns'] += 1; src['제단 앞'] += 1
        if rng.random() < 0.05: P[order[3]]['crowns'] += 1; src['상자'] += 1
        if rnd % 2 == 1:
            ev = rng.randrange(4); live = [q for q in range(4) if not P[q]['front']]
            if live:
                if ev == 0:
                    q = min(live, key=prog); P[q]['pos'] = min(P[q]['pos'] + 2, len(R[P[q]['r']]) - 1)
                elif ev == 1:
                    q = max(live, key=prog); P[q]['pos'] = max(0, P[q]['pos'] - 1)
                elif ev == 2:
                    rich = max(P, key=lambda p: (p['crowns'], rng.random()))
                    if rich['crowns'] > 0:
                        rich['crowns'] -= 1; r = rng.randint(0, 1); R[r][rng.randrange(1, len(R[r]) - 1)]['crown'] = True
                else:
                    for q in live:
                        if rng.random() < 0.3 and rng.random() < 0.25: fall(P[q])
        for rank, i in enumerate(order):
            p = P[i]; cells = R[p['r']]; L = len(cells)
            if p['front']:
                if p['crowns'] >= 3: return rnd + 1, src
                continue
            s = [10, 9, 8, 7][rank]; d = rng.randint(1, 6); k = 0; est = 0
            for j in range(1, d + 1):
                idx = p['pos'] + j - 1
                if idx >= L: break
                c = cells[idx]; sh = c['real'] if idx in seen[p['r']] else c['shown']
                if est + sh > s: break
                est += sh; k = j
                if c['crown']: break
            for j in range(k):
                idx = p['pos']; c = cells[idx]; first = idx not in seen[p['r']]; seen[p['r']].add(idx)
                if (c['boo'] and first) or c['real'] > s: p['pos'] = c['rest']; break
                s -= c['real']; p['pos'] = idx + 1
            if p['pos'] >= L:
                p['front'] = True
                if p['crowns'] >= 3: return rnd + 1, src
            elif k:
                c = cells[p['pos'] - 1]
                if c['crown']: c['crown'] = False; p['crowns'] += 1; src['칸'] += 1
                if c['bee']:
                    for q in P:
                        if q is not p and not q['front'] and q['r'] == p['r'] and abs(q['pos'] - p['pos']) <= 2: q['pos'] = max(0, q['pos'] - 1)
    return cap, src

def run(scale, K, games=2000, seed=5):
    rng = random.Random(seed); ends = []; tot = {}
    for _ in range(games):
        r, s = game(scale, K, rng); ends.append(r)
        for k, v in s.items(): tot[k] = tot.get(k, 0) + v
    ends.sort(); n = len(ends); allc = sum(tot.values())
    cells = round((sum(max(1, round(s * scale)) for s in SECT_L) + sum(max(1, round(s * scale)) for s in SECT_R)) / 2)
    share = ' '.join(f"{k} {round(v / allc * 100)}%" for k, v in tot.items())
    return f"{cells}칸 왕관 칸 길마다 {K}: 끝 라운드 보통 {ends[n // 2]} (80% {ends[n // 10]}~{ends[n * 9 // 10]}, 가장 느린 1% {ends[n * 99 // 100]}) | 왕관 출처 {share}"

if __name__ == '__main__':
    for sc in (0.5, 0.75):
        for K in (2, 3, 4):
            print(run(sc, K))
