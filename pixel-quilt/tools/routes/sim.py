# 말판 시뮬레이션: 4명·10라운드, 체력 조정 방법별 체력 추락 횟수와 꼭대기 도착 비율
import json, random, statistics as st
R = json.load(open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), 'routes.json')))
def play(v, rng, stam, costmap, carry, cap=99):
    N = v['nodes']; out = {}
    for e in v['edges']: out.setdefault(e['from'], []).append(e)
    pos=[0]*4; bank=[0]*4; falls=0; summit=None
    for rnd in range(1, 11):
        order=list(range(4)); rng.shuffle(order)
        for rank,p in enumerate(order):
            s = min(cap, stam[rank] + (bank[p] if carry else 0)); d = rng.randint(1,6)
            for k in range(d):
                if N[pos[p]]['kind']=='top': break
                e = rng.choice(out[pos[p]]); c = costmap[e['cost']]
                if c > s: falls+=1; pos[p]=N[pos[p]]['fall_to']; s=0; break
                s -= c; pos[p]=e['to']
            bank[p] = s
            if N[pos[p]]['kind']=='top' and summit is None: summit=rnd
    return falls, summit
cases=[('지금', [10,8,7,6], {1:1,2:2,3:3}, False, 99),
       ('받는 체력 +2', [12,10,9,8], {1:1,2:2,3:3}, False, 99),
       ('남은 체력 다음 라운드로 이어짐(최대 15)', [10,8,7,6], {1:1,2:2,3:3}, True, 15),
       ('남은 체력 이어짐(제한 없음)', [10,8,7,6], {1:1,2:2,3:3}, True, 99),
       ('받는 체력 2배·칸 소모 2배(2/4/6) +4', [24,20,18,16], {1:2,2:4,3:6}, False, 99),
       ('받는 체력 순위 차이 크게 12/9/7/5', [12,9,7,5], {1:1,2:2,3:3}, False, 99)]
for name, stam, cm, carry, cap in cases:
    res=[]
    for v in R['versions']:
        rng=random.Random(4); res+=[play(v,rng,stam,cm,carry,cap) for _ in range(4000)]
    sm=[r[1] for r in res if r[1]]
    print(f'{name:36s} 판당 추락 {st.mean(r[0] for r in res):5.1f}  꼭대기 도착 {len(sm)/len(res):4.0%}')
