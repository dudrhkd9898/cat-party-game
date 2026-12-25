# 말판 길의 마지막 구간만 새 머리(타이틀 모양의 얼굴과 귀)에 맞게 옮김(2026-12-25 사용자: 말판 섬은 그대로, 얼굴과 귀만).
# 실행: python3 tools/board/place_head.py <땅.glb> <들어갈 폴더> <나올 폴더> [이름 …]   (이름 = board-20-0-L 처럼. 안 주면 24장 모두)
# 방법: 높이 CUT 아래의 칸은 한 점도 안 옮김. 그 위의 칸은 체력대로 높이를 정하고(1칸 0.6m), 높이마다 정한 좌우 자리 WAY_X(눈 바깥쪽 → 이마)를 따라 벽에 붙임.
#   눈(가운데 ±3.45, 너비 1.22 + 테)과 코·볼(±2.7) 앞에는 어떤 칸도 놓지 않음: clear()
import json, os, subprocess, sys, numpy as np, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); PQ = os.path.abspath(os.path.join(HERE, '..', '..'))
CUT, FORE, RISE = 12.75, 20.05, {1: .6, 2: 1.2, 3: 1.8}
WAY_X = [(13.0, 4.5), (14.2, 5.5), (15.6, 6.1), (17.4, 6.0), (18.5, 5.35), (19.05, 4.6), (19.6, 3.3), (20.05, 2.1)]      # (높이, 가운데에서 바깥으로 m)
NEAR = .74
def land(p):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=p); V, F, k = [], [], 0
    for o in bpy.data.objects:
        if o.type != 'MESH' or not o.name.startswith(('Rock', 'Lid')): continue
        v = [o.matrix_world @ q.co for q in o.data.vertices]; V += v; F += [[i + k for i in q.vertices] for q in o.data.polygons]; k = len(V)
    return BVHTree.FromPolygons(V, F)
T = land(sys.argv[1]); SRC, DST = sys.argv[2], sys.argv[3]
def ground(x, y): q = T.ray_cast(Vector((x, y, 40)), Vector((0, 0, -1)))[0]; return q.z if q else -2
def face(x, z):      # 그 높이의 벽 앞면 y
    q = T.ray_cast(Vector((x, 5.0 if z > 12.9 else 9.0, z)), Vector((0, 1, 0)))[0]; return q.y if q else None
def clear(x, z, w=.40):      # 눈·코를 가리지 않는가 (w = 발판 반 너비)
    a = abs(x); eye = a - w < 5.05 and a + w > 1.85 and 16.0 < z + .75 and z < 18.75; nose = a - w < 2.75 and 14.2 < z + .75 and z < 17.9; return not (eye or nose)
def way_x(z): return np.interp(min(z, FORE), *zip(*WAY_X))
def vine_way(a, b):      # 덩굴이 지나는 자리: 눈 바깥쪽 벽을 타고 올라 이마로
    s = 1 if a[0] > 0 else -1; o = []
    for z in np.arange(a[2] + .5, min(b[2], 19.75) - .1, .45):
        x = s * max(way_x(z) - .45, abs(b[0]) + .1, 5.05 if z < 18.5 else 0); y = face(x, z)
        if y is not None: o.append([round(float(v), 2) for v in (x, y - .10, z)])
    return o
def run(name):
    j = json.load(open(f'{SRC}/{name}.json')); L, y_, k_ = name.split('-')[1:]; r = json.loads(subprocess.run(['node', os.path.join(HERE, 'dump_route.mjs'), L, y_, k_], capture_output=True, text=True).stdout)
    N = {n['id']: n for n in j['nodes']}; links = [tuple(l) for l in j['links']]; into = {}; [into.setdefault(b, []).append(a) for a, b in links]; log = []
    todo = [n['id'] for n in j['nodes'] if n['kind'] in ('step', 'shelf') and n['pos'][2] > CUT]; todo += [i for i in N if N[i]['kind'] in ('step', 'shelf') and i not in todo and any(a in todo for a in into.get(i, []))]
    # 높이 정하기: 길마다 남은 오르막을 체력에 비례하게 나눠, 마지막 칸이 이마 바로 아래(END)에 오게 함(배율 0.62 ~ 1.45). 갈래는 다시 만나는 쉼터 바로 아래까지
    main = set(r['main']['L'] + r['main']['R']); plan = {i: N[i]['pos'][2] for i in N if i not in todo}; END = 19.88
    def climb(ids, z0, end, lo, hi):
        t = sum(RISE[N[q]['cost']] for q in ids); k = np.clip((end - z0) / t, lo, hi); z = z0
        for q in ids: z += k * RISE[N[q]['cost']]; plan[q] = z
    for sd in 'LR':
        m = r['main'][sd]; ids = [q for q in m if q in todo]
        if ids: climb(ids, plan.get(m[m.index(ids[0]) - 1], N[r['start']]['pos'][2]), END, .62, 1.45)
    for f in r['forks'][1:]:
        a_ = next((w['cells'] for w in f['ways'] if w['cells'][0] not in main), None); e = f['rejoin']
        if not a_: continue
        ids = [q for q in a_ if q in todo]
        if e in todo and not ids and plan[e] - plan[a_[-1]] > 2.6: todo.append(a_[-1]); ids = [a_[-1]]
        if ids: q0 = a_.index(ids[0]); climb(ids, plan[a_[q0 - 1]] if q0 else plan[f['at']], plan[e] - (.8 * RISE[N[e]['cost']] if e in todo else .3), .5, 1.6)
    old = {i: list(N[i]['pos']) for i in todo}; done = {i: N[i]['pos'] for i in N if i not in todo and N[i]['kind'] not in ('front', 'top')}; left = list(todo); guard = 0
    while left and guard < 999:
        guard += 1; i = next((q for q in left if all(a in done for a in into.get(q, []))), None)
        if i is None: raise SystemExit(f'{name}: 차례를 못 정함 {left}')
        left.remove(i); n = N[i]; src = into[i]; side = 1 if n['side'] == 'R' else -1; a = max((done[q] for q in src), key=lambda p: p[2]); low = min((done[q] for q in src), key=lambda p: p[2]); rest = [q for q in r['main'][n['side']] if plan[q] > FORE - .12] if i in main else [i]; z = plan[i]; wall = z <= FORE - .12; alt = n.get('way') or 0
        want = np.interp(min(z, FORE), *zip(*WAY_X)); x0 = abs(a[0]); lim = 2.5      # 앞 칸에서 좌우로 너무 멀지 않게
        want = np.clip(want + (.55 if alt > 0 else -.1 if alt < 0 else 0) * (z < 19), x0 - lim, x0 + lim); best = None
        for dx in np.arange(-2.4, 2.41, .1):
            x = side * (want + dx)
            if side * x < .55 and wall: continue
            if wall:
                y = face(x, z)
                if y is None or y > 15.4 or not clear(x, z, .55 if n['kind'] == 'shelf' else .40): continue
                q = (x, y, z)
            else:      # 이마 위: 들어온 자리에서 왕좌 앞까지 고르게
                u = (rest.index(i) + 1) / (len(rest) + 1); x = side * (2.5 - 1.8 * u + dx * .5); y = 13.9 + 1.1 * u + (dx * 7 % 1 - .5) * .8; g = ground(x, y)
                if abs(g - 20) > .3 or not .55 <= abs(x) <= 2.7: continue
                q = (float(x), float(y), g + .05)
            d = min((np.linalg.norm(np.subtract(q, p)) for p in done.values()), default=9); step = np.linalg.norm(np.subtract(q[:2], a[:2])); c = abs(dx) + 16 * max(0, NEAR - d) + 1.2 * max(0, step - 2.2) + .8 * max(0, abs(q[0] - low[0]) - 1.2)
            if best is None or c < best[0]: best = (c, q, d)
        if best is None: raise SystemExit(f'{name}: 칸 {i} 자리 없음 (높이 {z:.1f})')
        n['pos'] = [float(v) for v in best[1]]; n['at'] = 'wall' if wall else 'cross'; n.pop('lift', None); done[i] = n['pos']; log.append((i, n['kind'][:2], [round(v, 1) for v in n['pos']], round(best[2], 2)))
    fr = next(n for n in j['nodes'] if n['kind'] == 'front'); tp = next(n for n in j['nodes'] if n['kind'] == 'top'); fr['pos'] = [0, 15.2, ground(0, 15.2) + .05]; tp['pos'] = [0, 16.0, fr['pos'][2] + .6]
    j['bends'] = {f'{a}-{b}': vine_way(N[a]['pos'], N[b]['pos']) for a, b in j['vines'] if b in todo}
    json.dump(j, open(f'{DST}/{name}.json', 'w')); D = {i: N[i]['pos'] for i in N}; gaps = [np.linalg.norm(np.subtract(D[a], D[b])) for a, b in links if b in todo]; ids = [i for i in todo]
    close = min(np.linalg.norm(np.subtract(D[a], D[b])) for a in ids for b in D if a != b and N[b]['kind'] not in ('top',)); bad = [i for i in ids if N[i]['at'] == 'wall' and not clear(D[i][0], D[i][2])]; last = [D[i] for i in N if N[i]['kind'] == 'step' and D[i][2] > 18.4]
    print(name, '옮긴 칸', len(ids), '사이 가장 먼', round(max(gaps), 2), '가장 가까운', round(close, 2), '얼굴 앞', bad, flush=True); return log
names = sys.argv[4:] or sorted(f[:-5] for f in os.listdir(SRC) if f.startswith('board-') and f.endswith('.json'))
if __name__ == '__main__':
    os.makedirs(DST, exist_ok=True)
    for q in names:
        try: l = run(q)
        except SystemExit as e: print('!!', e); continue
        if len(names) < 4: print('  ', l)
