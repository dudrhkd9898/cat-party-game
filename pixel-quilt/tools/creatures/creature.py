# 캐릭터를 치수로 빚는 도구(2026-12-23, 유령·상어): 부위를 거리 식으로 이어 붙인 덩어리 → 겉면 → 네모 면으로 다시 짜기(QuadriFlow) → 겉면에 다시 붙이기 → 색 경계선을 칼로 자르듯 나눔.
# 좌표: Blender(Z 위, 앞 = -Y). 색은 재질(이름 = 부위)로, 게임용 glb 에는 점 색(알파 = 둘레 가림, clay-look.js 가 읽음)으로.
import os, sys, numpy as np, bpy
from skimage.measure import marching_cubes
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..')); sys.path.insert(0, os.path.join(HERE, '..', 'props'))
from blob import lin, smin, sm, mix, V, rotx, roty, rotz, ell, cap, tor
smax = lambda a, b, k: -smin(-a, -b, k)

def spline(P, n=12, close=True):
    """점들을 지나는 부드러운 곡선"""
    P = np.array(P, float); m = len(P); out = []; at = (lambda i: P[i % m]) if close else (lambda i: P[min(max(i, 0), m - 1)])
    for i in range(m if close else m - 1):
        a, b, c, d = (at(i + k) for k in (-1, 0, 1, 2)); t = np.linspace(0, 1, n, endpoint=False)[:, None]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.concatenate(out + ([] if close else [P[-1:]]))
def poly2(P):
    """닫힌 2D 윤곽까지 거리(안쪽 -). P (n,2)"""
    A = np.array(P, float); B = np.roll(A, -1, 0)
    def f(q):
        sh = q.shape[:-1]; q = q.reshape(-1, 2); d = np.full(len(q), 9.); s = np.zeros(len(q), bool)
        for a, b in zip(A, B):
            e = b - a; w = q - a; t = np.clip((w @ e) / max(e @ e, 1e-12), 0, 1); d = np.minimum(d, np.hypot(*(w - t[:, None] * e).T)); c = (a[1] <= q[:, 1]) != (b[1] <= q[:, 1]); s ^= c & (q[:, 0] < a[0] + (q[:, 1] - a[1]) * e[0] / (e[1] if e[1] else 1e-12))
        return np.where(s, -d, d).reshape(sh)
    return f
def fin(P, half, edge, o=(0, 0, 0), U=(0, 1, 0), W=(0, 0, 1), n=8):
    """지느러미: (u, w) 평면의 윤곽 P 를 두께 half(u, w) 로 부풀림. 가장자리는 edge 폭만큼 둥글게. U·W = 윤곽의 두 축 방향"""
    U, W, o = (np.array(x, float) for x in (U, W, o)); N = np.cross(U, W); D = poly2(spline(P, n))
    def f(p):
        q = p - o; uw = np.stack([q @ U, q @ W], -1); t = half(uw); e = np.maximum(edge + D(uw), 0) / edge; return (np.hypot((q @ N) / t, e) - 1) * np.minimum(t, edge) * .8
    f.edge = lambda p: D(np.stack([(p - o) @ U, (p - o) @ W], -1)); f.side = lambda p: (p - o) @ N; return f

def grad(F, v, e=.0015): g = np.stack([F(v + d) - F(v - d) for d in np.eye(3) * e], -1) / (2 * e); return g, np.linalg.norm(g, axis=1)
def stick(F, v, n=3, lim=.02):
    """겉면에 붙임(뉴턴)"""
    for _ in range(n): g, l = grad(F, v); l = np.maximum(l, .15); v = v - g / l[:, None] * np.clip(F(v) / l, -lim, lim)[:, None]
    return v
def normal(F, v): g, l = grad(F, v); return g / np.maximum(l, 1e-9)[:, None]
def shell(F, lo, hi, h, quads, sym=False, seed=0, relax=6):
    """덩어리 F 의 겉면을 네모 면으로. 반환 (점, 면 목록)"""
    lo, hi = np.array(lo, float), np.array(hi, float); n = np.ceil((hi - lo) / h).astype(int) + 1; ax = [lo[i] + np.arange(n[i]) * h for i in range(3)]; G = np.empty(tuple(n), 'f4')
    for i in range(n[0]): G[i] = F(np.stack(np.meshgrid(ax[0][i:i + 1], ax[1], ax[2], indexing='ij'), -1))[0]
    e = h * .06; G = np.where(np.abs(G) < e, np.where(G < 0, -e, e), G); v, f, _, _ = marching_cubes(G, 0, spacing=(h,) * 3); v = v + lo; me = bpy.data.meshes.new('t'); me.from_pydata(v.tolist(), [], f[:, ::-1].tolist()); me.validate(); o = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    r = bpy.ops.object.quadriflow_remesh(target_faces=quads, use_mesh_symmetry=sym, use_preserve_sharp=False, use_preserve_boundary=False, smooth_normals=False, mode='FACES', seed=seed); print('  네모 면으로', r, len(f), '→', len(o.data.polygons), flush=True)
    me = o.data; v = np.array([q.co[:] for q in me.vertices]); P = [list(q.vertices) for q in me.polygons]; bpy.data.objects.remove(o); v = stick(F, v, 3)
    E = np.array(sorted({tuple(sorted((p[i], p[(i + 1) % len(p)]))) for p in P for i in range(len(p))})); deg = np.bincount(E.ravel(), minlength=len(v))[:, None]
    for _ in range(relax): a = np.zeros_like(v); np.add.at(a, E[:, 0], v[E[:, 1]]); np.add.at(a, E[:, 1], v[E[:, 0]]); nr = normal(F, v); d = a / np.maximum(deg, 1) - v; d -= nr * (d * nr).sum(1)[:, None]; v = stick(F, v + d * .5, 1)      # 겉면을 따라서만 고르게
    v = stick(F, v, 3); return v, orient(F, v, P)
def orient(F, v, P):
    c = np.array([v[p].mean(0) for p in P]); nr = normal(F, c); fn = np.array([np.cross(v[p[1]] - v[p[0]], v[p[2]] - v[p[0]]) for p in P]); return [p if d > 0 else p[::-1] for p, d in zip(P, (nr * fn).sum(1))]
def knife(F, v, P, g, snap=.18, only=None):
    """색 경계 g(점) = 0 을 따라 면을 자름. 모서리 끝에 아주 가까우면 그 점을 경계로 옮김. only(점) = 자를 곳. 반환 (점, 면, 면마다 g > 0 인지)"""
    if only is not None: g0 = g; g = lambda q: np.where(only(q), g0(q), -1.)
    v = v.copy(); s = g(v)
    for _ in range(2):
        for p in P:
            for i in range(len(p)):
                a, b = p[i], p[(i + 1) % len(p)]
                if s[a] * s[b] < 0:
                    t = s[a] / (s[a] - s[b]); q = a if t < snap else b if t > 1 - snap else None
                    if q is not None: v[q] = v[a] + (v[b] - v[a]) * t; s[q] = 0
        k = s == 0; v[k] = stick(F, v[k], 1); s = g(v); s[k] = 0
    n0 = len(v); v = v.tolist(); s = s.tolist(); M = {}; Q = []; S = []
    def cut(a, b):
        k = (min(a, b), max(a, b))
        if k not in M:
            A, B = np.array(v[a]), np.array(v[b]); x, y = 0., 1.; ga = s[a]
            for _ in range(14): m = (x + y) / 2; q = A + (B - A) * m; x, y = (m, y) if g(q[None])[0] * ga > 0 else (x, m)
            v.append((A + (B - A) * x).tolist()); s.append(0.); M[k] = len(v) - 1
        return M[k]
    for p in P:
        R = []
        for i in range(len(p)):
            a, b = p[i], p[(i + 1) % len(p)]; R.append(a)
            if s[a] * s[b] < 0: R.append(cut(a, b))
        z = [i for i, q in enumerate(R) if s[q] == 0]; pos = any(s[q] > 0 for q in R); neg = any(s[q] < 0 for q in R)
        if not (pos and neg): Q.append(R); S.append(pos); continue
        if len(z) != 2: Q.append(R); S.append(sum(s[q] for q in R) > 0); continue
        i, j = z; A, B = R[i:j + 1], R[j:] + R[:i + 1]
        for r in (A, B):
            if len(r) >= 3: Q.append(r); S.append(sum(s[q] for q in r) > 0)
    v = np.array(v); v[n0:] = stick(F, v[n0:], 2, .004); return v, Q, np.array(S)
def ao_of(F, v, n, size, floor=None):
    """둘레 가림: 방향으로 조금씩 나가며 빈 자리를 잼"""
    a = np.zeros(len(v)); W = 0
    for t, w in ((.02, .3), (.05, .3), (.10, .25), (.18, .15)): d = F(v + n * t * size); a += w * np.clip(d / (t * size), 0, 1); W += w
    return np.clip(.18 + .95 * a / W, 0, 1)

def polar(rings, n, close=True):
    """고리들을 이은 그물. rings = [(n,3)…] 안쪽 → 바깥, 처음은 한 점(1,3)이어도 됨"""
    v = np.concatenate(rings); P = []; o = 0
    for a, b in zip(rings[:-1], rings[1:]):
        k = o + len(a)
        for j in range(n if close else n - 1): j2 = (j + 1) % n; P.append([o, k + j, k + j2] if len(a) == 1 else [o + j, k + j, k + j2, o + j2])
        o = k
    return v, P

class Part:
    """부위 하나: 점·면·면마다 재질 이름·점마다 방향·둘레 가림"""
    def __init__(s, name, v, P, mats, n=None, ao=None): s.name, s.v, s.P, s.mats = name, np.asarray(v, float), P, [mats] * len(P) if isinstance(mats, str) else list(mats); s.n = n; s.ao = np.ones(len(s.v)) if ao is None else ao
MATS = {}
def material(name, col, rough=.55, spec=.35):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = spec; c = [*lin(col), 1]; m.diffuse_color = c
    a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; m.node_tree.links.new(a.outputs[0], b.inputs[0]); MATS[name] = lin(col); return m      # 색 = 점 색 'Col'(재질 색 + 부드러운 그늘·볼터치)
def build(parts, shade):
    """Blender 물체로. shade(재질 이름, 점, 방향, 가림) → 선형 색. 면마다 모서리 색이라 색 경계가 또렷함"""
    out = []
    for q in parts:
        me = bpy.data.meshes.new(q.name); me.from_pydata(q.v.tolist(), [], q.P); names = list(dict.fromkeys(q.mats)); [me.materials.append(bpy.data.materials[x]) for x in names]; me.polygons.foreach_set('material_index', [names.index(x) for x in q.mats]); me.polygons.foreach_set('use_smooth', [True] * len(q.P))
        L = np.array([i for p in q.P for i in p]); mt = np.array([names.index(x) for p, x in zip(q.P, q.mats) for _ in p]); n = q.n
        if n is None: me.update(); n = np.array([x.normal[:] for x in me.vertices])
        me.normals_split_custom_set_from_vertices(n.tolist()); C = np.zeros((len(L), 4), 'f4')
        for i, x in enumerate(names): k = mt == i; j = L[k]; C[k, :3] = np.clip(shade(x, q.v[j], n[j], q.ao[j]), 0, 1)
        C[:, 3] = q.ao[L]; a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', C.ravel()); me.color_attributes.active_color = a
        o = bpy.data.objects.new(q.name, me); bpy.context.scene.collection.objects.link(o); out.append(o); print(f'{q.name:10s} 점 {len(q.v):6d} 면 {len(q.P):6d} 삼각형 {sum(len(p) - 2 for p in q.P):6d}', flush=True)
    return out
def start(): bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()
def save(name, objs, groups, scale=1.0):
    """원본 .blend(부위별 물체) + 게임용 glb(groups = {게임 이름: [부위 이름…]} 로 합침, scale 배)"""
    b = os.path.join(ROOT, '..', 'art', 'creatures', name + '.blend'); g = os.path.join(ROOT, 'public', 'props', name + '.glb'); os.makedirs(os.path.dirname(b), exist_ok=True)
    col = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(col); [(bpy.context.scene.collection.objects.unlink(o), col.objects.link(o)) for o in objs]; bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=b, compress=True)
    new = []
    for gn, L in groups.items():
        bpy.ops.object.select_all(action='DESELECT'); c = [bpy.data.objects[x].copy() for x in L]
        for o in c: o.data = o.data.copy(); col.objects.link(o); o.select_set(True)
        bpy.context.view_layer.objects.active = c[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = o.data.name = gn; o.scale = (scale,) * 3; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); new.append(o)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in new]
    bpy.ops.export_scene.gltf(filepath=g, use_selection=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_materials='NONE', export_normals=True); [bpy.data.objects.remove(o) for o in new]; print(g, os.path.getsize(g) // 1024, 'KB', '|', b)

def hole(v, P, inside):
    """면을 빼고 남은 구멍 둘레를 차례대로. 반환 (남은 면, 둘레 [[점…]…])"""
    K = [p for p, x in zip(P, inside) if not x]; R = [p for p, x in zip(P, inside) if x]; S = {(p[i], p[(i + 1) % len(p)]) for p in K for i in range(len(p))}; nx = {}
    for p in R:
        for i in range(len(p)):
            a, b = p[i], p[(i + 1) % len(p)]
            if (b, a) in S: nx[a] = b
    L = []
    while nx:
        a = next(iter(nx)); r = [a]; b = nx.pop(a)
        while b != a and b in nx: r.append(b); b = nx.pop(b)
        L.append(r)
    return K, L

# ── 짜임: 몸은 고리 그물로, 팔·귀·지느러미는 몸에 구멍을 내고 그 둘레에서 고리를 뽑아 이음(구멍 압출) ──
unit = lambda n: n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-12)
def turn(v, P, n):
    """면의 앞뒤를 점 방향에 맞춤"""
    out = []
    for p in P: q = v[p] - v[p].mean(0); f = np.cross(q, np.roll(q, -1, 0)).sum(0); out.append(p if f @ n[p].sum(0) > 0 else p[::-1])
    return out
def adj(P, n): E = np.array(sorted({(min(p[i], p[(i + 1) % len(p)]), max(p[i], p[(i + 1) % len(p)])) for p in P for i in range(len(p))})); return E, np.maximum(np.bincount(E.ravel(), minlength=n), 1)[:, None]
def relax(F, v, P, W, n=8, k=.5):
    """겉면을 따라서만 고르게(점마다 세기 W)"""
    E, deg = adj(P, len(v)); W = W[:, None]
    for _ in range(n): a = np.zeros_like(v); np.add.at(a, E[:, 0], v[E[:, 1]]); np.add.at(a, E[:, 1], v[E[:, 0]]); nr = normal(F, v); d = a / deg - v; d -= nr * (d * nr).sum(1)[:, None]; v = np.where(W > 0, stick(F, v + d * k * W, 1), v)
    return v
def near(P, n, seed, steps, fall=True):
    """둘레 점에서 몇 칸 안인지 → 세기"""
    E, _ = adj(P, n); d = np.full(n, 99); d[seed] = 0
    for i in range(steps): m = np.minimum(d[E[:, 0]], d[E[:, 1]]) + 1; np.minimum.at(d, E[:, 0], m); np.minimum.at(d, E[:, 1], m)
    return np.clip(1 - d / (steps + 1), 0, 1) if fall else d
def grow(F, v, P, inside, E0, E1, N, half, ts, even=3, base=None, place=None):
    """몸(v, P)에서 inside(면 가운데) 인 면을 빼고, 그 둘레에서 고리를 뽑아 E0(t)~E1(t) 사이의 부위를 만듦. N = 두께 방향, half(t) = 두께의 반. place(t, 폭 자리 0~1, 앞뒤 -1~1) = 자리를 직접 줄 때"""
    ins = inside(np.array([v[p].mean(0) for p in P])); K, LL = hole(v, P, ins); L = max(LL, key=len); N = unit(np.array(N, float)); m = len(L)
    if len(LL) > 1: print('  ! 구멍이', len(LL), '개', [(len(x), v[x].mean(0).round(3).tolist()) for x in LL])
    a0, a1 = E0(ts[0]), E1(ts[0]); U = unit(a1 - a0); C = v[L].mean(0) if base is None else base; q = v[L] - C; a, b = q @ U, q @ N; ph = np.unwrap(np.arctan2(b / np.abs(b).max(), a / np.abs(a).max())); sg = np.sign(ph[-1] - ph[0]); ph0 = ph[0] + (ph - ph[0]); ev = np.arange(m) / m * 2 * np.pi * sg; ev += np.median(ph0 - ev)
    # 고른 간격은 앞·뒤 끝(각 0·π)에 점이 오게
    j = int(np.argmin(np.abs(np.angle(np.exp(1j * ev))))); ev -= np.angle(np.exp(1j * ev[j])); prev = list(L); V = [v]; k = len(v); P = list(K)
    for i, t in enumerate(ts):
        w = min(1, (i + 1) / even); f = ph0 * (1 - w) + ev * w; c = ((1 - np.cos(f)) / 2)[:, None]; c = 1 - c; R = place(t, c, np.sin(f)) if place else E0(t) * (1 - c) + E1(t) * c + N * half(t) * np.sin(f)[:, None]; R = stick(F, R, 6, .012); V.append(R); cur = list(range(k, k + m)); P += [[prev[x], prev[(x + 1) % m], cur[(x + 1) % m], cur[x]] for x in range(m)]; prev = cur; k += m
    c = V[-1].mean(0) + unit((E0(1.) + E1(1.)) / 2 - (E0(.9) + E1(.9)) / 2) * .004; V.append(stick(F, c[None], 6, .012)); P += [[prev[x], prev[(x + 1) % m], k] for x in range(m)]; return np.concatenate(V), P, L
def curve(P):
    """점들을 지나는 곡선 t 0~1(길이로 고르게)"""
    P = np.array(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; d /= d[-1]; from scipy.interpolate import PchipInterpolator as H; f = H(d, P); return lambda t: f(t)
def refine(F, v, P, where, times=1):
    """where(면 가운데) 인 네모·세모 면을 넷(셋)으로 나눔. 이웃 면에는 새 점만 끼워 넣어 틈이 안 생김"""
    for _ in range(times):
        c = np.array([v[p].mean(0) for p in P]); W = where(c); M = {}; new = []; k = len(v)
        for p, w in zip(P, W):
            if w and len(p) in (3, 4):
                for i in range(len(p)):
                    e = tuple(sorted((p[i], p[(i + 1) % len(p)])))
                    if e not in M: M[e] = k + len(new); new.append((v[e[0]] + v[e[1]]) / 2)
        Q = []
        for p, w, cc in zip(P, W, c):
            mids = [M.get(tuple(sorted((p[i], p[(i + 1) % len(p)])))) for i in range(len(p))]
            if w and len(p) in (3, 4): m = k + len(new); new.append(cc); Q += [[p[i], mids[i], m, mids[i - 1]] for i in range(len(p))]
            else: Q.append([x for i in range(len(p)) for x in (p[i], mids[i]) if x is not None])
        v = np.r_[v, stick(F, np.array(new), 3, .01)] if new else v; P = Q
    return v, P

def rays(F, C, D, r1=.6, n=70):
    """C 에서 D 쪽으로 가장 바깥 겉면(밖에서 안으로 훑음)"""
    D = unit(np.asarray(D, float)); r = np.linspace(r1, .0, n); C = np.asarray(C, float); out = np.zeros(len(D)); b = np.zeros(len(D)); found = np.zeros(len(D), bool)
    for i in range(1, n): s = F(C + D * r[i]) < 0; new = s & ~found; out[new] = r[i - 1]; b[new] = r[i]; found |= s
    for _ in range(22): m = (out + b) / 2; s = F(C + D * m[:, None]) > 0; out = np.where(s, m, out); b = np.where(s, b, m)
    return C + D * ((out + b) / 2)[:, None]
def cavity(v, P, mats, n, ao, L, steps, lip=.5, half=None, tag='Mouth', into=None):
    """입 안: 구멍 둘레 L 을 안으로 여러 단 밀고 위아래를 짝지어 막음. steps = [(깊이, 오므림, 입술 방향 섞기, 재질, 가림)]. into = 미는 쪽(없으면 겉면의 반대)"""
    r = v[L]; o_ = n[L].copy(); G = -o_ if into is None else unit(np.broadcast_to(np.asarray(into, float), r.shape)); w = np.abs(r[:, 0]).max() if half is None else half; h = np.abs(r[:, 0]) / w; zc = np.interp(r[:, 0], *(lambda o: (r[o, 0], np.convolve(np.pad(r[o, 2], 6, 'edge'), np.ones(13) / 13, 'valid')))(np.argsort(r[:, 0]))); c = np.stack([r[:, 0] * .86, r[:, 1] * 0, zc], -1); q = r - c; q[:, 1] = 0; q = unit(q); n = n.copy(); n[L] = unit(o_ * .85 - q * lip); V, N, A = [v], [n], [ao]; k = len(v); prev = np.array(L); P = list(P); mats = list(mats)
    for dp, sh, t, mat, a in steps:
        R = r + G * dp * (1 - .75 * h[:, None] ** 3) - q * sh * (1 - .8 * h[:, None] ** 2); V.append(R); N.append(unit(-q + o_ * t)); A.append(np.full(len(R), a)); cur = np.arange(k, k + len(R)); m = len(R); P += [[int(x) for x in (prev[(j + 1) % m], prev[j], cur[j], cur[(j + 1) % m])] for j in range(m)]; mats += [mat] * m; prev = cur; k += m
    I = list(map(int, prev)); x = V[-1][:, 0]; i0, i1 = int(np.argmin(x)), int(np.argmax(x)); a = [I[(i0 + j) % m] for j in range((i1 - i0) % m + 1)]; b = [I[(i0 - j) % m] for j in range((i0 - i1) % m + 1)]; vv = np.concatenate(V); i = j = 0
    while i < len(a) - 1 or j < len(b) - 1:
        if j == len(b) - 1 or (i < len(a) - 1 and vv[a[i + 1], 0] <= vv[b[j + 1], 0]): f = [a[i], b[j], a[i + 1]]; i += 1
        else: f = [a[i], b[j], b[j + 1]]; j += 1
        if len(set(f)) == 3: P.append(f); mats.append(tag)
    n = np.concatenate(N); N2 = n.copy(); N2[I] = unit(o_ + 1e-6); S = set(I); P = [turn(vv, [p], N2 if all(x in S for x in p) else n)[0] for p in P]; return vv, P, mats, n, np.concatenate(A)
def ring(path, w, prof, name, mat, up=(0, 0, 1)):
    """닫힌 길을 따라 단면 prof(바깥, 위) 를 돌린 띠(목줄)"""
    path = np.asarray(path, float); T = unit(np.roll(path, -1, 0) - np.roll(path, 1, 0)); O = unit(np.cross(T, np.asarray(up, float))); U = np.cross(O, T); prof = np.asarray(prof, float); m, n = len(prof), len(path); v = np.concatenate([path + O * a + U * b for a, b in prof]); pn = unit(np.stack([np.roll(prof, -1, 0)[:, 1] - np.roll(prof, 1, 0)[:, 1], -(np.roll(prof, -1, 0)[:, 0] - np.roll(prof, 1, 0)[:, 0])], -1)); c = prof.mean(0); pn *= np.sign(((prof - c) * pn).sum(1).mean()); nn = np.concatenate([O * a + U * b for a, b in pn]); P = [[i * n + j, i * n + (j + 1) % n, ((i + 1) % m) * n + (j + 1) % n, ((i + 1) % m) * n + j] for i in range(m) for j in range(n)]; return Part(name, v, turn(v, P, nn), mat, nn)
def patch(F, name, mat, uv, at, up, bul=0., n=None):
    """겉면에 붙인 원판: uv = [고리마다 (점들의 두 자리)], at(uv) → 겉면 점, up = 띄움"""
    g = [at(np.asarray(q, float)) for q in uv]; k = len(g[-1]); v, P = polar(g, k); b = normal(F, v); t = np.concatenate([np.full(len(q), i / (len(g) - 1)) for i, q in enumerate(g)]); c = v[0]; e = v - c; e -= b * (e * b).sum(1)[:, None]; R = np.linalg.norm(e[-k:], axis=1).mean(); nn = unit(b + e / R * (1.1 * bul / R)); v = v + b * (up + bul * np.sqrt(np.clip(1 - (t * .99) ** 2, 0, 1)))[:, None]; return Part(name, v, turn(v, P, nn), mat, nn)
def disc(cu, cv, ru, rv, nr=5, ns=24, ang=0.): return [np.c_[cu + ru * i / nr * np.cos(a + ang), cv + rv * i / nr * np.sin(a + ang)] for i in range(nr + 1) for a in (np.arange(ns if i else 1) / ns * 2 * np.pi,)]
