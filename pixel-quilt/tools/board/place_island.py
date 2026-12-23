# 추상 말판(island-rules.js makeIslandRoute)을 냥봉섬 지형 위에 놓아 보기 (2026-12-17, 사용자 결정: 칸 높이 1칸 0.6m·2칸 1.2m·3칸 1.8m)
# 실행: node tools/board/dump_route.mjs 20 0 L > /tmp/r.json && python3 tools/board/place_island.py /tmp/r.json board-20-0-L (배치 6 × 운과 안전 길 쪽 L·R = 12장, 한꺼번에 = tools/board/place_all.sh)
#   → /tmp/board/<이름>_map.png(OUT 으로 바꿈)(위에서 본 지도) · _profile.png(길마다 옆에서 본 높이) · public/board/<이름>.json(칸마다 x,y,z)
# 방법: 길마다 손으로 그린 안내선(GUIDE)을 따라 칸을 하나씩 놓는다. 다음 칸의 높이 = 지금 칸 + 체력 × 0.6m.
#   안내선 앞쪽(최대 REACH m 안)에서 지형이 그 높이에 닿는 곳 = 벽 → 그 자리 벽에 붙인 발판.
#   지형이 그만큼 안 오르면(평평한 곳) = 옆으로 건너는 칸 → 앞으로 FLAT_STEP m, 높이 = 그 자리 땅(징검돌·통나무 같은 건너기).
#   벽에서 여러 칸이 거의 같은 자리에 쌓이면 좌우로 지그재그(ZIG m).
#   폭포 물(웅덩이가 바위 앞으로 튀어나와 떠 있음)에 잠기는 땅 칸은 가까운 마른 자리로 옮김(dry). 나머지 칸은 그대로.
import json, os, struct, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
RISE = {1: 0.6, 2: 1.2, 3: 1.8}
REACH = 2.4       # 벽을 찾는 거리
FLAT_STEP = 0.8   # 평평한 곳에서 한 칸 거리 = (FLAT_STEP + 0.5 × 체력) × f, f 는 길 끝이 제단 앞에 닿게 길마다 찾음
ZIG = 0.55
WAY = 0.85        # 작은 갈림길의 두 갈래를 안내선 양옆으로 얼마나

# 안내선(Blender 좌표 x, y). 섬: 초승달이 남쪽(-y)으로 열림, 산은 북쪽, 폭포는 x=0. 제단 = 두 귀 사이 이마 (0, 16) 높이 20.
# 2026-12-23 사용자: 긴 판이든 짧은 판이든 도착지는 이마 → 귀 쪽(x ±4.6, y 13.6~15)으로 돌지 않고 두 눈 옆에서 바로 이마 앞턱(y 14)으로 오름. 어느 칸도 이마(20)보다 높지 않다.
GUIDE = {
  'L': [(-6, 1), (-8, 4), (-9.5, 7), (-10, 9), (-7, 10.2), (-2.6, 10.5), (-3.5, 12.2), (-3.2, 13.1), (-2.2, 13.8), (-1.2, 14.4), (-0.7, 15.4)],
  'R': [(-6, 1), (-2, 1.6), (2, 2), (4.5, 3.5), (5.5, 6), (6, 8), (4.6, 9.8), (2.6, 10.5), (3.5, 12.2), (3.2, 13.1), (2.2, 13.8), (1.2, 14.4), (0.7, 15.4)],
}
# 긴 판(30칸)은 칸이 많아 바깥으로 더 돌아 오름(2026-12-24): 왼쪽 = 서쪽 언덕을 한 바퀴, 오른쪽 = 동쪽 언덕을 지나. 배치 12장에서 겹치는 칸이 0 인 선
GUIDE30 = {
  'L': [(-6, 1), (-8, 3), (-12, 4.5), (-14.5, 7.5), (-14, 11), (-11, 10.5), (-8.5, 9.3), (-6, 10.4)] + GUIDE['L'][5:],
  'R': [(-6, 1), (-3, 1.2), (1, 1.8), (4.5, 3.5), (8.5, 5), (11.5, 8.5), (9, 10.5), (6.5, 8.5)] + GUIDE['R'][6:],
}
FRONT = (0, 15.2)

def heightmap():
    cache = '/tmp/H.npy'
    if os.path.exists(cache): return np.load(cache)
    os.environ['TERRAIN'] = 'island-slice-orig.glb'
    p = os.path.join(ROOT, 'tools', 'island', 'rock_dress.py'); s = open(p).read()
    g = {'__file__': p}
    exec(s.split("PLAN = [")[0] + "PLAN=[]\n# ---------- 지형" + s.split("# ---------- 지형")[1].split("def find_wall")[0], g)
    TRI = g['TRI']; st = 0.25; xs = np.arange(-41, 42, st); ys = np.arange(-29, 27, st)
    H = np.full((len(ys), len(xs)), -3.0)
    for tri in TRI:
        a, b, c = tri; den = (b[1]-c[1])*(a[0]-c[0]) + (c[0]-b[0])*(a[1]-c[1])
        if abs(den) < 1e-12: continue
        i0 = int(np.ceil((tri[:,0].min()+41)/st)); i1 = int(np.floor((tri[:,0].max()+41)/st))
        j0 = int(np.ceil((tri[:,1].min()+29)/st)); j1 = int(np.floor((tri[:,1].max()+29)/st))
        if i1 < i0 or j1 < j0: continue
        X, Y = np.meshgrid(xs[i0:i1+1], ys[j0:j1+1])
        w0 = ((b[1]-c[1])*(X-c[0]) + (c[0]-b[0])*(Y-c[1]))/den; w1 = ((c[1]-a[1])*(X-c[0]) + (a[0]-c[0])*(Y-c[1]))/den; w2 = 1-w0-w1
        m = (w0 >= -1e-6) & (w1 >= -1e-6) & (w2 >= -1e-6); z = w0*a[2] + w1*b[2] + w2*c[2]
        sub = H[j0:j1+1, i0:i1+1]; sub[m] = np.maximum(sub[m], z[m])
    np.save(cache, H); return H

H = heightmap(); ST = 0.25
def hz(x, y):
    fx, fy = (x+41)/ST, (y+29)/ST; i, j = int(fx), int(fy); u, v = fx-i, fy-j
    return (H[j,i]*(1-u)*(1-v) + H[j,i+1]*u*(1-v) + H[j+1,i]*(1-u)*v + H[j+1,i+1]*u*v)

def water_tris():
    """지형 파일의 물(Waterfall) 삼각형, Blender 좌표"""
    b = open(os.path.join(ROOT, 'public', 'island', 'island-slice-orig.glb'), 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20+n]); B = b[28+n:]
    def acc(i):
        a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; dt = np.dtype({5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']]); k = {'SCALAR': 1, 'VEC3': 3}[a['type']]
        o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or dt.itemsize * k
        return np.array([np.frombuffer(B, dt, k, o + q * st) for q in range(a['count'])])
    out = []
    for p in J['meshes'][next(x for x in J['nodes'] if x.get('name') == 'Waterfall')['mesh']]['primitives']:
        P = acc(p['attributes']['POSITION']).astype(float); P = np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1); I = acc(p['indices']).ravel() if 'indices' in p else np.arange(len(P)); out.append(P[I].reshape(-1, 3, 3))
    return np.concatenate(out)

WT = water_tris()
def waters(x, y):
    """(x, y) 의 물 높이들"""
    a, b, c = WT[:, 0], WT[:, 1], WT[:, 2]; den = (b[:,1]-c[:,1])*(a[:,0]-c[:,0]) + (c[:,0]-b[:,0])*(a[:,1]-c[:,1]); ok = abs(den) > 1e-9; d = np.where(ok, den, 1)
    u = ((b[:,1]-c[:,1])*(x-c[:,0]) + (c[:,0]-b[:,0])*(y-c[:,1]))/d; v = ((c[:,1]-a[:,1])*(x-c[:,0]) + (a[:,0]-c[:,0])*(y-c[:,1]))/d; w = 1-u-v
    return (u*a[:,2] + v*b[:,2] + w*c[:,2])[ok & (u >= 0) & (v >= 0) & (w >= 0)]
BODY, SHALLOW, TOP = 0.9, 0.25, 0.18   # 땅에서 BODY 까지(발판 + 고양이) 물이 없어야 함. 단 깊이 SHALLOW 까지의 얕은 개울은 발판 다리가 잠기는 것이라 괜찮음(발판 윗면 = 땅 + TOP)
def cell_water(x, y):
    """그 자리에 땅 칸을 놓으면: (잠기나, 얕은 물 위라면 발판을 얼마나 높일지)"""
    h = hz(x, y); Z = np.concatenate([waters(x + 0.22 * np.cos(a) * r, y + 0.22 * np.sin(a) * r) for r in (0, 1) for a in np.arange(0, 6.28, 0.785)]); Z = Z[(Z > h) & (Z < h + BODY)]
    return bool((Z > h + SHALLOW).any()), float(max(0, (Z.max() if len(Z) else -9) + 0.12 - (h + TOP)))
def dry(pos, info, E, N):
    """물에 잠기는 땅 칸을 가까운 자리로. 이웃 칸과의 거리는 되도록 그대로, 뛰는 길도 물을 덜 지나게"""
    moved = {}
    for id in [i for i in pos if N[i]['kind'] == 'step' and info[i]['kind'] == 'cross' and cell_water(*pos[i][:2])[0]]:
        x0, y0, _ = pos[id]; h0 = hz(x0, y0); near = [pos[e['from'] if e['to'] == id else e['to']] for e in E if id in (e['from'], e['to']) and not e.get('vine') and not e.get('bridge')]; best = None
        gap = lambda x, y: [float(np.hypot(x - q[0], y - q[1])) for q in near]; g0 = gap(x0, y0)
        for x in np.arange(x0 - 2, x0 + 2.01, 0.1):
            for y in np.arange(y0 - 1.6, y0 + 0.31, 0.1):
                h = hz(x, y)
                if h < 0.2 or abs(h - h0) > 0.4: continue
                sink, lift = cell_water(x, y)
                if sink: continue
                cost = np.hypot(x - x0, y - y0) + sum(2 * max(0, 0.75 - d) + 1.5 * max(0, d - max(d0, 1.8)) for d, d0 in zip(gap(x, y), g0))
                for q in near:
                    for t in np.linspace(0.1, 0.9, 9):
                        zz = h + (q[2] - h) * t; Z = waters(x + (q[0] - x) * t, y + (q[1] - y) * t); cost += 0.05 * bool(((Z > zz + 0.3) & (Z < zz + 1.1)).any())
                if best is None or cost < best[0]: best = (cost, (float(x), float(y), float(h + 0.05 + lift)), lift)
        assert best, f'칸 {id}: 마른 자리를 못 찾음'
        pos[id] = best[1]; info[id]['lift'] = round(best[2], 3); moved[id] = f'({x0:.2f}, {y0:.2f}) → ({best[1][0]:.2f}, {best[1][1]:.2f}), 이웃까지 {np.round(g0, 1).tolist()} → {np.round(gap(*best[1][:2]), 1).tolist()}m, 높임 {best[2]:.2f}'
    return moved

class Guide:
    def __init__(self, pts):
        P = np.array(pts, float); seg = np.linalg.norm(np.diff(P, axis=0), axis=1)
        self.P, self.cum = P, np.concatenate([[0], np.cumsum(seg)]); self.L = self.cum[-1]
    def at(self, s):
        s = min(max(s, 0), self.L); k = min(np.searchsorted(self.cum, s, 'right') - 1, len(self.P) - 2)
        t = (s - self.cum[k]) / max(1e-9, self.cum[k+1] - self.cum[k]); p = self.P[k] + (self.P[k+1] - self.P[k]) * t
        d = self.P[k+1] - self.P[k]; d = d / max(1e-9, np.linalg.norm(d))
        return p, np.array([-d[1], d[0]])   # 자리, 왼쪽 수직

def find(g, s, z, c, off, f):
    """안내선 옆 off m 를 따라 다음 칸 찾기: (앞으로 간 거리, 높이, 벽인지)"""
    zt = z + RISE[c]
    for ds in np.arange(0.35, REACH, 0.05):
        p, n = g.at(s + ds); q = p + n * off
        if hz(*q) >= zt - 0.05: return ds, zt, True
    ds = (FLAT_STEP + 0.5 * c) * f; p, n = g.at(s + ds); q = p + n * off
    return ds, hz(*q) + 0.05, False

NEAR = 0.62      # 두 칸 사이가 이보다 가까우면 발판이 겹쳐 보임
def spread(pos, info, N):
    """겹쳐 놓인 칸을 옆으로 벌림. 벽 칸은 높이를 지키고 벽에 붙이고, 땅 칸은 그 자리 땅에"""
    out, ids = [], sorted(i for i in pos if N[i]['kind'] in ('step', 'shelf'))
    far = lambda i, q: min(np.linalg.norm(np.subtract(q, pos[j])) for j in ids if j != i)
    for i in ids:
        if N[i]['kind'] != 'step' or far(i, pos[i]) >= NEAR: continue
        x0, y0, z0 = pos[i]; best = None
        for dx in np.arange(-1.6, 1.61, 0.1):
            if info[i]['kind'] == 'wall':
                ys = [y for y in np.arange(y0 - 1.2, y0 + 1.21, 0.05) if hz(x0 + dx, y) >= z0 - 0.05]
                if not ys: continue
                q = (float(x0 + dx), float(ys[0]), z0)
            else:
                h = hz(x0 + dx, y0) + 0.05
                if abs(h - z0) > 0.35: continue
                q = (float(x0 + dx), y0, float(h))
            if far(i, q) < NEAR + 0.13: continue
            c = abs(dx) + abs(q[1] - y0)
            if best is None or c < best[0]: best = (c, q)
        if best: pos[i] = best[1]; out.append((i, round(best[0], 2)))
        else: out.append((i, '못 벌림'))
    return out

def place(route):
    N, E = route['nodes'], route['edges']
    look = lambda a, b: next(e['cost'] for e in E if e['from'] == a and e['to'] == b and not e.get('vine') and not e.get('bridge'))
    z0 = hz(*GUIDE['L'][0]) + 0.1; pos = {route['start']: (*GUIDE['L'][0], z0)}; info = {}
    def lay(g, ids, prev, s, z, f, keep):
        """칸을 차례로 놓음. keep 이면 pos·info 에 적음. 마지막 s, z 를 돌려줌"""
        zig, stack = 1, 0
        for id in ids:
            c = look(prev, id); base = WAY * (N[id].get('way') or 0); ds, z, wall = find(g, s, z, c, base, f); s += ds; stack = stack + 1 if wall and ds < 0.6 else 0; off = base
            if stack: zig = -zig; off += ZIG * zig * (0.5 if base else 1)     # 벽에서 거의 같은 자리에 쌓이면 좌우로
            if keep: p, n = g.at(s); q = p + n * off; pos[id] = (float(q[0]), float(q[1]), float(z)); info[id] = {'kind': 'wall' if wall else 'cross', 's': float(s)}
            prev = id
        return s, z
    for side in 'LR':
        g = Guide(GUIDE[side]); ids = route['main'][side]; best = None
        for f in np.arange(0.4, 3.0, 0.02):   # 평평한 곳 한 칸 거리 배수 f: 마지막 칸이 안내선 끝 0.8m 앞, 제단 높이 가까이 오게
            s, z = lay(g, ids, route['start'], 0.0, z0, f, False); bad = abs(s - (g.L - 0.8)) + max(0, s - g.L) * 6 + max(0, z - 20.6) * 0.8
            if best is None or bad < best[0]: best = (bad, f)
        f = float(best[1])
        s, z = lay(g, ids, route['start'], 0.0, z0, f, True); k = [info[i]['kind'] for i in ids]
        info[side] = {'f': round(f, 2), 'end_s': float(s), 'guide_L': float(g.L), 'top_z': float(z), 'wall': k.count('wall'), 'cross': k.count('cross')}
        for fk in route['forks'][1:]:   # 작은 갈림길의 다른 갈래: 같은 쉼터에서 안내선 반대쪽 옆으로
            w = next(w for w in fk['ways'] if N[w['cells'][0]].get('alt')); at = fk['at']
            if N[at]['side'] != side: continue
            end = info[fk['rejoin']]['s'] - info[at]['s']; ff = f
            for _ in range(12):   # 다음 쉼터를 지나치지 않게
                if lay(g, w['cells'], at, info[at]['s'], pos[at][2], ff, False)[0] - info[at]['s'] < end - 0.3: break
                ff *= 0.8
            lay(g, w['cells'], at, info[at]['s'], pos[at][2], ff, True)
    info['spread'] = spread(pos, info, N)
    info['moved'] = dry(pos, info, E, N)
    # 돌다리: 들어오는 두 칸을 폭포 쪽(x = 0)으로 당김(그 높이의 절벽이 끝나는 곳까지, 4m 안), 다리는 둘 사이 조금 위
    for n in N:
        if n['kind'] == 'bridge':
            ins = [e['from'] for e in E if e['to'] == n['id']]
            for i in ins:
                x, y, z = pos[i]; d = -np.sign(x); moved = 0.0
                while moved < 4.0 and abs(x) > 1.2 and hz(x + d * 0.1, y) >= z - 1.0: x += d * 0.1; moved += 0.1
                pos[i] = (float(x), y, z)
            a, b = np.array(pos[ins[0]]), np.array(pos[ins[1]]); m = (a + b) / 2; m[2] = max(a[2], b[2]) + 0.3
            pos[n['id']] = tuple(float(v) for v in m); info['bridge_span'] = float(np.linalg.norm(a[:2] - b[:2]))
    zf = max(pos[route['main'][s][-1]][2] for s in 'LR')
    pos[route['front']] = (FRONT[0], FRONT[1], max(zf, hz(*FRONT)) + 0.05)
    pos[route['top']] = (FRONT[0], FRONT[1] + 0.8, pos[route['front']][2] + 0.6)
    return pos, info

if __name__ == '__main__':
    route = json.load(open(sys.argv[1])); GUIDE.update(GUIDE30 if route['length'] == 30 else {}); name = sys.argv[2] if len(sys.argv) > 2 else 'board-20-0-L'
    pos, info = place(route)
    N, E = route['nodes'], route['edges']
    for side in 'LR': print(side, info[side])
    print('벌린 칸', info['spread']); print('물에서 옮긴 칸', info['moved'])
    print('altar z', hz(0, 16), 'bridge span', info.get('bridge_span'))
    os.makedirs(os.path.join(ROOT, 'public', 'board'), exist_ok=True)
    def cost_of(i):
        es = [e for e in E if e['to'] == i and not e.get('vine') and not e.get('bridge') and not e.get('altar')]
        m = [e for e in es if not N[e['from']].get('alt')] or es
        return m[0]['cost'] if m else 0
    nodes = [{'id': n['id'], 'kind': n['kind'], 'side': n['side'], 'special': n['special'], 'way': n.get('way', 0), 'cost': cost_of(n['id']), 'at': info.get(n['id'], {}).get('kind', 'wall'), 'pos': pos[n['id']], **({'lift': info[n['id']]['lift']} if info.get(n['id'], {}).get('lift') else {})} for n in N]
    vines = [[e['from'], e['to']] for e in E if e.get('vine')]
    br = [{'node': n['id'], 'ins': [e['from'] for e in E if e['to'] == n['id']]} for n in N if n['kind'] == 'bridge']
    links = [[e['from'], e['to']] for e in E if not e.get('vine') and not e.get('altar') and not e.get('bridge')]
    json.dump({'length': route['length'], 'layout': route['layout'], 'luck': route['luck'], 'nodes': nodes, 'vines': vines, 'bridges': br, 'links': links},
              open(os.path.join(ROOT, 'public', 'board', name + '.json'), 'w'))
    # ---- 그림
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    from matplotlib import font_manager as fm
    for f in ['/usr/share/fonts/truetype/nanum/NanumGothic.ttf', '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc']:
        if os.path.exists(f): fm.fontManager.addfont(f); plt.rcParams['font.family'] = fm.FontProperties(fname=f).get_name(); break
    out = os.environ.get('OUT', '/tmp/board'); os.makedirs(out, exist_ok=True)
    xs = np.arange(-41, 42, ST); ys = np.arange(-29, 27, ST)
    X0, X1, Y0, Y1 = -17, 15, -1, 18
    mx = (xs >= X0) & (xs <= X1); my = (ys >= Y0) & (ys <= Y1)
    fig, ax = plt.subplots(figsize=(13, 8.2))
    ax.imshow(H[np.ix_(my, mx)], origin='lower', extent=[X0, X1, Y0, Y1], cmap='terrain', vmin=-2, vmax=26, alpha=0.85)
    cs = ax.contour(xs[mx], ys[my], H[np.ix_(my, mx)], levels=[1.5, 3, 5, 7, 10, 13, 16, 20], colors='k', linewidths=0.35, alpha=0.6)
    ax.clabel(cs, fontsize=7, fmt='%gm')
    for side, col in (('L', '#d9480f'), ('R', '#1864ab')):
        G = np.array(GUIDE[side]); ax.plot(G[:, 0], G[:, 1], '--', color=col, lw=1, alpha=0.5)
    COL = {1: '#2f9e44', 2: '#f2a900', 3: '#e03131'}
    for e in E:
        if e.get('altar'): continue
        a, b = pos[e['from']], pos[e['to']]
        st = dict(color='#2b8a3e', lw=2.5, ls=':') if e.get('vine') else dict(color='#7048e8', lw=2.2) if e.get('bridge') else dict(color='#212529', lw=1.1)
        ax.plot([a[0], b[0]], [a[1], b[1]], **st, zorder=3)
    SP = {'crown': '왕관', 'box': '상자', 'hive': '벌집', 'lever': '레버', 'bell': '종'}
    for n in N:
        x, y, z = pos[n['id']]
        if n['kind'] == 'step':
            c = [e['cost'] for e in E if e['to'] == n['id'] and not e.get('vine') and not e.get('bridge')][0]
            mk = 'o' if info.get(n['id'], {}).get('kind', 'wall') == 'wall' else 'D'
            ax.scatter(x, y, s=70, c=COL[c], marker=mk, edgecolors='k', linewidths=0.8, zorder=5)
        elif n['kind'] == 'shelf': ax.scatter(x, y, s=150, c='#8d6e4b', marker='s', edgecolors='k', zorder=5)
        elif n['kind'] == 'bridge': ax.scatter(x, y, s=170, c='#7048e8', marker='h', edgecolors='k', zorder=5); ax.text(x, y + 0.45, '돌다리', ha='center', fontsize=8)
        elif n['kind'] in ('start', 'front', 'top'): ax.scatter(x, y, s=180, c='#ffd43b', marker='*', edgecolors='k', zorder=6); ax.text(x, y - 0.75, {'start': '뗏목 출발', 'front': '제단 앞', 'top': ''}[n['kind']], ha='center', fontsize=8)
        if n['special']: ax.text(x + 0.3, y + 0.25, SP[n['special']], fontsize=8, weight='bold', zorder=7, bbox=dict(boxstyle='round,pad=0.1', fc='white', ec='none', alpha=0.8))
    ax.scatter([], [], c=COL[1], label='체력 1 (0.6m)', edgecolors='k'); ax.scatter([], [], c=COL[2], label='체력 2 (1.2m)', edgecolors='k'); ax.scatter([], [], c=COL[3], label='체력 3 (1.8m)', edgecolors='k')
    ax.scatter([], [], c='w', marker='o', edgecolors='k', label='● 벽에 붙인 발판'); ax.scatter([], [], c='w', marker='D', edgecolors='k', label='◆ 옆으로 건너는 칸')
    ax.scatter([], [], c='#8d6e4b', marker='s', label='쉼터 선반'); ax.plot([], [], ':', color='#2b8a3e', lw=2.5, label='덩굴'); ax.plot([], [], color='#7048e8', lw=2.2, label='돌다리 길')
    ax.legend(loc='lower right', fontsize=8, framealpha=0.9)
    ax.set_title(f"냥봉섬 {'짧은' if route['length'] == 20 else '긴'} 판 배치 {route['layout'] + 1}, 운과 안전 = {route['luck']}: 위에서 본 길 (왼쪽 길 주황 점선 · 오른쪽 길 파랑 점선 = 안내선)")
    ax.set_xlim(X0, X1); ax.set_ylim(Y0, Y1); ax.set_aspect('equal'); ax.grid(alpha=0.25)
    fig.tight_layout(); fig.savefig(os.path.join(out, name + '_map.png'), dpi=90); plt.close(fig)
    # 옆에서 본 높이
    fig, axs = plt.subplots(1, 2, figsize=(13, 4.6), sharey=True)
    for ax, side in zip(axs, 'LR'):
        g = Guide(GUIDE[side]); ss = np.arange(0, g.L, 0.05); ax.fill_between(ss, -1, [hz(*g.at(s)[0]) for s in ss], color='#adb5bd', alpha=0.7, label='지형(안내선 위)')
        S = [0] + [info[i]['s'] for i in route['main'][side]]; Z = [pos[route['start']][2]] + [pos[i][2] for i in route['main'][side]]
        ax.plot(S, Z, '-', color='#212529', lw=1)
        for i, sv, zv in zip(route['main'][side], S[1:], Z[1:]):
            c = [e['cost'] for e in E if e['to'] == i and not e.get('vine') and not e.get('bridge') and not N[e['from']].get('alt')][0]
            ax.scatter(sv, zv, c=COL[c], s=40, marker='o' if info[i]['kind'] == 'wall' else 'D', edgecolors='k', zorder=4)
            if N[i]['kind'] == 'shelf': ax.scatter(sv, zv, s=140, facecolors='none', edgecolors='#8d6e4b', marker='s', linewidths=2, zorder=5)
        ax.axhline(20, color='#c92a2a', ls='--', lw=0.8); ax.text(0.2, 20.3, '제단 높이 20m', color='#c92a2a', fontsize=8)
        ax.set_title(f"{'왼쪽' if side == 'L' else '오른쪽'} 길: {len(route['main'][side])}칸, 끝 높이 {info[side]['top_z']:.1f}m (벽 발판 {info[side]['wall']} · 건너는 칸 {info[side]['cross']})", fontsize=10)
        ax.set_xlabel('안내선을 따라 간 거리 (m)'); ax.grid(alpha=0.3)
    axs[0].set_ylabel('높이 (m)'); axs[0].legend(fontsize=8, loc='upper left')
    fig.tight_layout(); fig.savefig(os.path.join(out, name + '_profile.png'), dpi=90); plt.close(fig)
    print('saved', out)
