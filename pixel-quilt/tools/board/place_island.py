# 추상 말판(island-rules.js makeIslandRoute)을 냥봉섬 지형 위에 놓아 보기 (2026-12-17, 사용자 결정: 칸 높이 1칸 0.6m·2칸 1.2m·3칸 1.8m)
# 실행: node tools/board/dump_route.mjs 20 0 > /tmp/r.json && python3 tools/board/place_island.py /tmp/r.json <결과 이름>
#   → art/board/<이름>_map.png(위에서 본 지도) · _profile.png(길마다 옆에서 본 높이) · public/board/<이름>.json(칸마다 x,y,z)
# 방법: 길마다 손으로 그린 안내선(GUIDE)을 따라 칸을 하나씩 놓는다. 다음 칸의 높이 = 지금 칸 + 체력 × 0.6m.
#   안내선 앞쪽(최대 REACH m 안)에서 지형이 그 높이에 닿는 곳 = 벽 → 그 자리 벽에 붙인 발판.
#   지형이 그만큼 안 오르면(평평한 곳) = 옆으로 건너는 칸 → 앞으로 FLAT_STEP m, 높이 = 그 자리 땅(징검돌·통나무 같은 건너기).
#   벽에서 여러 칸이 거의 같은 자리에 쌓이면 좌우로 지그재그(ZIG m).
import json, os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
RISE = {1: 0.6, 2: 1.2, 3: 1.8}
REACH = 2.4       # 벽을 찾는 거리
FLAT_STEP = 0.8   # 평평한 곳에서 한 칸 거리 = (FLAT_STEP + 0.5 × 체력) × f, f 는 길 끝이 제단 앞에 닿게 길마다 찾음
ZIG = 0.55
ALT_OFF = 0.9     # 작은 갈림길 옆길을 안내선 옆으로 얼마나

# 안내선(Blender 좌표 x, y). 섬: 초승달이 남쪽(-y)으로 열림, 산은 북쪽, 폭포는 x=0. 제단 = 두 귀 사이 이마 (0, 16) 높이 20
GUIDE = {
  'L': [(-6, 1), (-8, 4), (-9.5, 7), (-10, 9), (-7, 10.2), (-2.6, 10.5), (-3.2, 12.4), (-4.6, 13.6), (-4.4, 14.8), (-2.6, 15.6), (-1.2, 15.8)],
  'R': [(-6, 1), (-2, 1.6), (2, 2), (4.5, 3.5), (5.5, 6), (6, 8), (4.6, 9.8), (2.6, 10.5), (3.2, 12.3), (4.6, 13.6), (4.4, 14.8), (2.6, 15.6), (1.2, 15.8)],
}
FRONT = (0, 16.2)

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

class Guide:
    def __init__(self, pts):
        P = np.array(pts, float); seg = np.linalg.norm(np.diff(P, axis=0), axis=1)
        self.P, self.cum = P, np.concatenate([[0], np.cumsum(seg)]); self.L = self.cum[-1]
    def at(self, s):
        s = min(max(s, 0), self.L); k = min(np.searchsorted(self.cum, s, 'right') - 1, len(self.P) - 2)
        t = (s - self.cum[k]) / max(1e-9, self.cum[k+1] - self.cum[k]); p = self.P[k] + (self.P[k+1] - self.P[k]) * t
        d = self.P[k+1] - self.P[k]; d = d / max(1e-9, np.linalg.norm(d))
        return p, np.array([-d[1], d[0]])   # 자리, 왼쪽 수직

def walk(route, side, g, f, cost_in):
    N = route['nodes']; s, z = 0.0, hz(*GUIDE[side][0]) + 0.1
    for id in route['main'][side]:
        c = [x for x in cost_in[id] if not N[x['from']].get('alt')][0]['cost']; zt = z + RISE[c]; hit = None
        for ds in np.arange(0.35, REACH, 0.05):
            p, _ = g.at(s + ds)
            if hz(*p) >= zt - 0.05: hit = ds; break
        if hit is not None: s += hit; z = zt
        else: s += (FLAT_STEP + 0.5 * c) * f; p, _ = g.at(s); z = hz(*p) + 0.05
    return s, z

def place(route):
    N, E = route['nodes'], route['edges']
    cost_in = {}
    for e in E:
        if not e.get('vine') and not e.get('bridge') and not e.get('altar'): cost_in.setdefault(e['to'], []).append(e)
    pos = {route['start']: (*GUIDE['L'][0], hz(*GUIDE['L'][0]) + 0.1)}
    info = {}
    for side in 'LR':
        g = Guide(GUIDE[side])
        lo, hi = 0.2, 6.0
        for _ in range(30):   # 평평한 곳 한 칸 거리 배수 f: 마지막 칸이 안내선 끝 0.8m 앞에 오게
            f = (lo + hi) / 2
            if walk(route, side, g, f, cost_in)[0] < g.L - 0.8: lo = f
            else: hi = f
        s, z = 0.0, hz(*GUIDE[side][0]) + 0.1
        zig = 1; stack = 0; kinds = []
        for id in route['main'][side]:
            e = [x for x in cost_in[id] if not N[x['from']].get('alt')][0]
            c = e['cost']; zt = z + RISE[c]
            hit = None
            for ds in np.arange(0.35, REACH, 0.05):
                p, _ = g.at(s + ds)
                if hz(*p) >= zt - 0.05: hit = ds; break
            if hit is not None:   # 벽에 붙인 발판
                s += hit; z = zt; kind = 'wall'
                stack = stack + 1 if hit < 0.6 else 0
            else:                 # 옆으로 건너는 칸
                s += (FLAT_STEP + 0.5 * c) * f; p, _ = g.at(s); z = hz(*p) + 0.05; kind = "cross"; stack = 0
            p, nrm = g.at(s)
            off = 0.0
            if stack: zig = -zig; off = ZIG * zig
            q = p + nrm * off
            pos[id] = (float(q[0]), float(q[1]), float(z)); kinds.append(kind)
            info[id] = {'kind': kind, 's': float(s)}
        info[side] = {'f': round(f, 2), 'end_s': float(s), 'guide_L': float(g.L), 'top_z': float(z), 'wall': kinds.count('wall'), 'cross': kinds.count('cross')}
    # 작은 갈림길 옆길: 같은 출발 칸 수 자리의 큰길 칸 옆
    for n in N:
        if n.get('alt'):
            main = route['main'][n['side']][n['idx'] - 1]; x, y, z = pos[main]
            g = Guide(GUIDE[n['side']]); _, nrm = g.at(info[main]['s'])
            k = 1 + round(abs(n['y'] - N[main]['y']) / 0.3) - 1
            sgn = 1 if n['side'] == 'L' else -1   # 길 안쪽(섬 가운데 쪽)으로
            q = np.array([x, y]) - nrm * ALT_OFF * k * sgn
            pos[n['id']] = (float(q[0]), float(q[1]), float(z))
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
    route = json.load(open(sys.argv[1])); name = sys.argv[2] if len(sys.argv) > 2 else 'board-20-0'
    pos, info = place(route)
    N, E = route['nodes'], route['edges']
    for side in 'LR': print(side, info[side])
    print('altar z', hz(0, 16), 'bridge span', info.get('bridge_span'))
    os.makedirs(os.path.join(ROOT, 'public', 'board'), exist_ok=True)
    def cost_of(i):
        es = [e for e in E if e['to'] == i and not e.get('vine') and not e.get('bridge') and not e.get('altar')]
        m = [e for e in es if not N[e['from']].get('alt')] or es
        return m[0]['cost'] if m else 0
    nodes = [{'id': n['id'], 'kind': n['kind'], 'side': n['side'], 'special': n['special'], 'cost': cost_of(n['id']), 'at': info.get(n['id'], {}).get('kind', 'wall'), 'pos': pos[n['id']]} for n in N]
    vines = [[e['from'], e['to']] for e in E if e.get('vine')]
    br = [{'node': n['id'], 'ins': [e['from'] for e in E if e['to'] == n['id']]} for n in N if n['kind'] == 'bridge']
    links = [[e['from'], e['to']] for e in E if not e.get('vine') and not e.get('altar') and not e.get('bridge')]
    json.dump({'length': route['length'], 'layout': route['layout'], 'nodes': nodes, 'vines': vines, 'bridges': br, 'links': links},
              open(os.path.join(ROOT, 'public', 'board', name + '.json'), 'w'))
    # ---- 그림
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    from matplotlib import font_manager as fm
    for f in ['/usr/share/fonts/truetype/nanum/NanumGothic.ttf', '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc']:
        if os.path.exists(f): fm.fontManager.addfont(f); plt.rcParams['font.family'] = fm.FontProperties(fname=f).get_name(); break
    out = os.path.join(ROOT, '..', 'art', 'board'); os.makedirs(out, exist_ok=True)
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
    ax.set_title(f"냥봉섬 {'짧은' if route['length'] == 20 else '긴'} 판 배치 {route['layout'] + 1}: 위에서 본 길 (왼쪽 길 주황 점선 · 오른쪽 길 파랑 점선 = 안내선)")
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
