# 짧은 판(10라운드) 칸 수 찾기: 2026-12-14~16 정한 규칙으로 어림
# - 칸 체력 1/2/3 = 25/25/50%, 겉보기와 다른 칸 30%(실제 +1, 지나간 칸은 진짜 값 보임), 깜짝 칸 5%
# - 체력 모자라면(겉보기 칸에서 실제가 더 들 때) 추락, 깜짝 칸 처음 밟으면 추락 → 그 구간 시작 선반
# - 주사위 1~6, 그 안에서 겉보기 체력이 되는 만큼 가장 멀리(왕관 칸이 닿으면 거기 멈춤)
# - 왼쪽 길 43, 오른쪽 길 37의 비율, 구간 6개(해변·숲·절벽·얼굴 벽·두 귀·문 앞), 왕관 칸 길마다 2개
# - 제단에 왕관 3개 없이 오면 문 앞에서 기다림, 누가 문 앞에 있으면 그 라운드 미니게임 1등이 왕관 1개
# - 꼴찌 상자 5%로 왕관, 미니게임 등수는 무작위, 받는 체력 10/9/8/7. 대결·아이템은 뺌
import random, sys

SECT_L = [3, 11, 14, 8, 5, 2]; SECT_R = [5, 9, 12, 6, 3, 2]

GAP = int(sys.argv[1]) if len(sys.argv) > 1 else 99   # 쉼터 간격(칸), 99 = 구간 끝만
def route(total_scale, rng):
    def one(sec):
        sec = [max(1, round(s * total_scale)) for s in sec]
        cells = []; start = 0
        for si, n in enumerate(sec):
            for j in range(n):
                c = rng.choices([1, 2, 3], [25, 25, 50])[0]
                hid = rng.random() < 0.3
                cells.append({'cost': c, 'shown': c, 'real': c + (1 if hid else 0), 'boo': rng.random() < 0.05,
                              'rest': start, 'crown': False})
                if (j + 1) % GAP == 0: start = len(cells)
            start = len(cells)
        mids = rng.sample(range(2, len(cells) - 2), 2)
        for m in mids: cells[m]['crown'] = True; cells[m]['boo'] = False
        return cells
    return [one(SECT_L), one(SECT_R)]

def game(scale, rounds, rng):
    R = route(scale, rng)
    seen = [set(), set()]
    P = [{'r': rng.randint(0, 1), 'pos': 0, 'crowns': 0, 'front': False} for _ in range(4)]
    taken = set(); stats = {'moves': [0] * 4, 'falls': [0] * 4}
    for rnd in range(rounds):
        order = list(range(4)); rng.shuffle(order)          # 미니게임 등수
        if any(p['front'] for p in P): P[order[0]]['crowns'] += 1
        P[order[3]]['crowns'] += rng.random() < 0.05         # 꼴찌 상자
        for rank, i in enumerate(order):
            p = P[i]; cells = R[p['r']]; L = len(cells)
            if p['front']:
                if p['crowns'] >= 3: return rnd + 1, 'crown', P, stats
                continue
            br = sorted(range(4), key=lambda q: -(P[q]['pos'] / len(R[P[q]['r']]))).index(i)
            stats['moves'][br] += 1
            s = [10, 9, 8, 7][rank]; d = rng.randint(1, 6)
            k = 0; est = 0
            for j in range(1, d + 1):
                idx = p['pos'] + j - 1
                if idx >= L: break
                c = cells[idx]; shown = c['real'] if idx in seen[p['r']] else c['shown']
                if est + shown > s: break
                est += shown; k = j
                if c['crown'] and (p['r'], idx) not in taken: break
            for j in range(k):
                idx = p['pos']; c = cells[idx]
                first = idx not in seen[p['r']]; seen[p['r']].add(idx)
                if (c['boo'] and first) or c['real'] > s:
                    p['pos'] = c['rest']; stats['falls'][br] += 1; break
                s -= c['real']; p['pos'] = idx + 1
            if p['pos'] >= L:
                p['front'] = True
                if p['crowns'] >= 3: return rnd + 1, 'crown', P, stats
            elif k and cells[p['pos'] - 1]['crown'] and (p['r'], p['pos'] - 1) not in taken:
                taken.add((p['r'], p['pos'] - 1)); p['crowns'] += 1
    return rounds, 'time', P, stats

def run(scale, rounds, games=3000, seed=1):
    rng = random.Random(seed); win = front = 0; end = 0; mv = [0] * 4; fl = [0] * 4
    for _ in range(games):
        r, how, P, st = game(scale, rounds, rng)
        win += how == 'crown'; front += any(p['front'] for p in P); end += r
        for i in range(4): mv[i] += st['moves'][i]; fl[i] += st['falls'][i]
    n = games
    cells = round((sum(max(1, round(s * scale)) for s in SECT_L) + sum(max(1, round(s * scale)) for s in SECT_R)) / 2)
    return cells, round(front / n * 100), round(win / n * 100), round(end / n, 1), round(fl[0] / mv[0] * 100), round(fl[3] / mv[3] * 100)

print('평균칸 라운드 | 꼭대기(문 앞) 도착 | 왕관 3개로 승리 | 평균 끝 라운드 | 1등 추락/차례 | 꼴찌 추락/차례')
print('기준(긴 판)', run(1.0, 16))
for sc in (0.5, 0.55, 0.6, 0.65, 0.7, 0.75):
    print(run(sc, 10))
