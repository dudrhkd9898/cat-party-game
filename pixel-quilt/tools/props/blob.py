# 둥근 소품을 빚는 도구(2026-12-23): 부푼 덩어리를 거리 함수로 녹여 붙이고 겉면을 뽑는다. 뾰족한 끝이 생기지 않는다.
# 기준 = 파스텔 구름 섬 영상: 부푼 덩어리, 물건마다 단색 하나(위는 밝게, 아래는 연보라 쪽), 덩어리 사이 얕은 골, 짙은 홈. 무늬 그림 없음.
# 좌표: Blender(Z 위), m. 점 색의 알파 = 둘레 가림(clay-look.js 가 읽음).
import os, numpy as np, bpy
from skimage.measure import marching_cubes
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
def lin(h):
    if not isinstance(h, str): return np.asarray(h, float)
    c = np.array([int(h[i:i+2], 16) for i in (1, 3, 5)]) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a * (1 - t[..., None]) + b * t[..., None]
def V(*a): return np.array(a, float)
def rotz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.]])
def rotx(a): c, s = np.cos(a), np.sin(a); return np.array([[1., 0, 0], [0, c, -s], [0, s, c]])
def roty(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1., 0], [-s, 0, c]])

# ── 덩어리들: 점 (…,3) → 거리 ──
def ell(c, r, R=None):
    c = np.array(c, float); r = np.broadcast_to(np.array(r, float), 3)
    def f(p):
        q = p - c; q = q @ R if R is not None else q; k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / r ** 2, axis=-1); return np.where(k1 > 1e-9, k0 * (k0 - 1) / np.maximum(k1, 1e-9), -r.min())
    return f
def cap(a, b, ra, rb=None):
    a, b = np.array(a, float), np.array(b, float); rb = ra if rb is None else rb; d = b - a
    def f(p): t = np.clip(((p - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)
    return f
def tube(P, r, k=0.0):
    P = np.array(P, float); r = np.broadcast_to(np.array(r, float), len(P)); S = [cap(P[i], P[i + 1], r[i], r[i + 1]) for i in range(len(P) - 1)]
    def f(p): d = S[0](p); [d := smin(d, s(p), k) for s in S[1:]]; return d
    return f
def box(c, h, r, R=None):
    c, h = np.array(c, float), np.array(h, float) - r
    def f(p): q = p - c; q = q @ R if R is not None else q; q = np.abs(q) - h; return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
    return f
def cyl(c, rad, hz, r, R=None):      # 모서리를 둥글린 원기둥(축 = Z)
    c = np.array(c, float)
    def f(p): q = p - c; q = q @ R if R is not None else q; a = np.hypot(q[..., 0], q[..., 1]) - (rad - r); b = np.abs(q[..., 2]) - (hz - r); return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - r
    return f
def tor(c, rad, r, R=None):
    c = np.array(c, float)
    def f(p): q = p - c; q = q @ R if R is not None else q; return np.hypot(np.hypot(q[..., 0], q[..., 1]) - rad, q[..., 2]) - r
    return f
def lathe(prof, th, c=(0, 0, 0), R=None, close=False):      # 옆모습 선 [(반지름, 높이)…]을 돌려 세운 두께 th 의 그릇
    A = np.array(prof, float); c = np.array(c, float)
    def f(p):
        q = p - c; q = q @ R if R is not None else q; u = np.stack([np.hypot(q[..., 0], q[..., 1]), q[..., 2]], -1); d = None
        for a, b in zip(A[:-1], A[1:]): e = b - a; t = np.clip(((u - a) @ e) / (e @ e), 0, 1); w = np.linalg.norm(u - a - t[..., None] * e, axis=-1); d = w if d is None else np.minimum(d, w)
        return d - th
    return f
def cut(f, g, k=.01): return lambda p: -smin(-f(p), g(p), k)      # f 에서 g 를 파냄
def both(f, g, k=.01): return lambda p: -smin(-f(p), -g(p), k)
def join(L, k=.03):
    def f(p): d = L[0](p); [d := smin(d, g(p), k) for g in L[1:]]; return d
    return f
def at(f, t=(0, 0, 0), R=None, s=1.0): t = np.array(t, float); return lambda p: f((((p - t) @ R) if R is not None else (p - t)) / s) * s

# ── 색: (점, 방향, 가림) → 선형 색 ──
LAV = lin('#8f7fc0')
def tone(base, top=None, bot=None, z=None):
    """단색 하나를 위는 밝게, 아래는 연보라 쪽으로. z = (낮은 높이, 높은 높이): 키에 따라서도 밝아짐"""
    b = lin(base); t = lin(top) if top is not None else b + (1 - b) * .22; u = lin(bot) if bot is not None else b * .62 + LAV * b.mean() * .55
    def f(p, n, ao):
        c = np.broadcast_to(b, p.shape).copy(); up = sm(.15, .95, n[..., 2]) * (.75 if z is None else .35 + .65 * sm(z[0], z[1], p[..., 2])); c = mix(c, t, up); return mix(c, u, sm(.15, -.75, n[..., 2]) * .8)
    return f
def stripes(a, b, g, soft=.004):      # g(p) > 0 이면 b
    A, B = (x if callable(x) else tone(x) for x in (a, b)); return lambda p, n, ao: mix(A(p, n, ao), B(p, n, ao), sm(-soft, soft, g(p)))
def groove(c, dark, g, w=.006):      # g(p) = 홈까지 거리
    A = c if callable(c) else tone(c); D = lin(dark); return lambda p, n, ao: mix(A(p, n, ao), D, sm(w, w * .35, np.abs(g(p))))

class Blob:
    """부분을 차례로 녹여 붙임. add(모양, 색, k 녹는 폭). 색이 다른 부분끼리의 경계는 또렷하게 남는다"""
    def __init__(s): s.L = []
    def add(s, f, col, k=.02): s.L.append((f, col if callable(col) else tone(col), k)); return s
    def put(s, B, t=(0, 0, 0), R=None, sc=1.0, k=0.0):      # 다른 물건을 옮겨 붙임
        t = np.array(t, float); I = lambda p: ((p - t) @ R if R is not None else p - t) / sc
        for i, (f, c, kk) in enumerate(B.L): s.L.append(((lambda f: lambda p: f(I(p)) * sc)(f), (lambda c: lambda p, n, ao: c(I(p), n @ R if R is not None else n, ao))(c), (k if i == 0 else kk * sc)))
        return s
    def d(s, p): d = s.L[0][0](p); [d := smin(d, f(p), k) for f, _, k in s.L[1:]]; return d
    def color(s, p, n, ao):
        D = np.stack([f(p) for f, _, _ in s.L], -1); D -= D.min(-1, keepdims=True); W = np.exp(-D / .0022); W /= W.sum(-1, keepdims=True); c = np.zeros(p.shape)
        for i, (_, g, _) in enumerate(s.L):
            m = W[..., i] > .004
            if m.any(): c[m] += g(p[m], n[m], ao[m]) * W[m, i][:, None]
        return c

def surface(B, lo, hi, h, tris, ground=True, flat=False):
    """겉면 → (점, 면, 방향, 색, 가림). 먼저 굵은 칸으로 훑고 겉면 둘레만 잘게 잼"""
    lo, hi = np.array(lo, float), np.array(hi, float); n = np.ceil((hi - lo) / h).astype(int) + 1; ax = [lo[i] + np.arange(n[i]) * h for i in range(3)]; F = np.full(tuple(n), 9., 'f4'); b = 16
    for i in range(0, n[0], b):
        for j in range(0, n[1], b):
            for k in range(0, n[2], b):
                sl = (slice(i, min(i + b + 1, n[0])), slice(j, min(j + b + 1, n[1])), slice(k, min(k + b + 1, n[2]))); A = [ax[a][sl[a]] for a in range(3)]; c = np.array([(a[0] + a[-1]) / 2 for a in A]); R = np.linalg.norm([(a[-1] - a[0]) / 2 for a in A]); d = float(B.d(c[None])[0])
                if abs(d) > R * 1.6 + .02: F[sl] = d; continue
                F[sl] = B.d(np.stack(np.meshgrid(*A, indexing='ij'), -1))
    v, f, _, _ = marching_cubes(F, 0, spacing=(h,) * 3); v = v + lo
    grad = lambda v, e=h * .35: (lambda g: g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9))(np.stack([B.d(v + d) - B.d(v - d) for d in np.eye(3) * e], -1))
    snap = lambda v: v - grad(v) * np.clip(B.d(v), -h, h)[:, None]
    v = snap(snap(v)); me = bpy.data.meshes.new('t'); me.from_pydata(v.tolist(), [], f[:, ::-1].tolist()); o = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o
    if len(f) > tris: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(f); bpy.ops.object.modifier_apply(modifier='d')
    me = o.data; v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); T = np.array([p.vertices[:] for p in me.polygons]); bpy.data.objects.remove(o)
    v = snap(v); nr = grad(v); vol = np.einsum('ij,ij->i', v[T[:, 0]], np.cross(v[T[:, 1]], v[T[:, 2]])).sum(); T = T if vol > 0 else T[:, ::-1]
    if flat:      # 납작한 면이 많은 물건: 넓은 면을 따르는 방향(면을 줄여도 얼룩이 안 짐)
        fn = np.cross(v[T[:, 1]] - v[T[:, 0]], v[T[:, 2]] - v[T[:, 0]]); fn = fn * np.linalg.norm(fn, axis=1, keepdims=True) ** .5; nr = np.zeros_like(v); [np.add.at(nr, T[:, i], fn) for i in range(3)]; nr /= np.maximum(np.linalg.norm(nr, axis=1, keepdims=True), 1e-12)
    size = np.linalg.norm(hi - lo); ao = np.ones(len(v)); W = 0; acc = np.zeros(len(v))
    for t, w in ((.02, .30), (.05, .30), (.10, .25), (.18, .15)):      # 방향으로 조금씩 나가며 빈 자리를 잼(+ 바닥)
        q = v + nr * t * size; d = B.d(q); d = np.minimum(d, q[:, 2]) if ground else d; acc += w * np.clip(d / (t * size), 0, 1); W += w
    ao = np.clip(.18 + .95 * acc / W, 0, 1); return v, T, nr, np.clip(B.color(v, nr, ao), 0, 1), ao

def leafmesh(L, up, droop, w, th, col, o=(0, 0, 0), R=None, waves=3, amp=.05, fold=.5, nu=22, nv=12, u0=.0, rib=None):
    """휘어진 통통한 잎 하나(겉면을 바로 짬): 뿌리 → 끝, 끝은 둥글고 가장자리는 둥근 물결, 가운데에 골. col(p, n, ao) → 색"""
    u = 1 - (1 - np.linspace(0, 1, nu)) ** 1.25; X = L * u * (1 - .10 * u); Z = L * (up * u - droop * u ** 2.15); tx, tz = np.gradient(X), np.gradient(Z); l = np.hypot(tx, tz); nx, nz = -tz / l, tx / l
    pr = (.30 + .70 * sm(0, .5, u) - .16 * sm(.55, 1, u)) * np.sqrt(np.clip(1 - (np.clip(u - .76, 0, 1) / .24) ** 2, 0, 1)) * np.sqrt(np.clip(u / .06, .15, 1)); W = np.maximum(w * pr * (1 + amp * np.cos(u * waves * 2 * np.pi)), 1e-4); H = th * np.clip(pr * 1.6, .02, 1)
    f = np.arange(nv) / nv * 2 * np.pi; cy, cz = np.cos(f), np.sin(f); y = W[:, None] * np.sign(cy) * np.abs(cy) ** .9; k = np.abs(y) / max(w, 1e-6); dz = H[:, None] * cz * (1 - .35 * k) - fold * w * k ** 1.7 + np.where(cz > 0, -.35 * H[:, None] * np.exp(-(y / (w * .13)) ** 2), 0)
    P = np.stack([X[:, None] + nx[:, None] * dz, y, Z[:, None] + nz[:, None] * dz], -1).reshape(-1, 3); T = [(i * nv + j, i * nv + (j + 1) % nv, (i + 1) * nv + j) for i in range(nu - 1) for j in range(nv)] + [(i * nv + (j + 1) % nv, (i + 1) * nv + (j + 1) % nv, (i + 1) * nv + j) for i in range(nu - 1) for j in range(nv)]
    T = np.array(T); n = np.zeros_like(P); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); [np.add.at(n, T[:, i], fn) for i in range(3)]; n[-nv:] = V(tx[-1] / l[-1], 0, tz[-1] / l[-1]); n[:nv] = -V(tx[0] / l[0], 0, tz[0] / l[0]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    if np.einsum('ij,ij->i', n.reshape(nu, nv, 3)[nu // 2], P.reshape(nu, nv, 3)[nu // 2] - P.reshape(nu, nv, 3)[nu // 2].mean(0)).sum() < 0: T = T[:, ::-1]; n[nv:-nv] *= -1
    U = np.repeat(u, nv); up_ = sm(-.2, .6, n[:, 2] if R is None else (n @ R.T)[:, 2]); ao = np.clip(.45 + .55 * U, 0, 1) * (.62 + .38 * up_); R = np.eye(3) if R is None else R; Q = P @ R.T + V(*o); n = n @ R.T; c = col(Q, n, ao)
    if rib is not None: c = mix(c, lin(rib), .5 * np.exp(-(P[:, 1] / (w * .12)) ** 2) * (np.tile(cz, nu) > 0) * sm(1, .8, U))
    return Q, T, n, np.clip(c, 0, 1), ao
def obj(name, B, lo, hi, h=.01, tris=3000, flat=False, ground=True):
    B, extra = B if isinstance(B, tuple) else (B, []); v, T, n, c, ao = surface(B, lo, hi, h, tris, ground, flat)
    for q in extra: T = np.r_[T, q[1] + len(v)]; v, n, c, ao = np.r_[v, q[0]], np.r_[n, q[2]], np.r_[c, q[3]], np.r_[ao, q[4]]
    m = bpy.data.meshes.new(name); m.from_pydata(v.tolist(), [], T.tolist()); m.polygons.foreach_set('use_smooth', np.ones(len(T), bool)); m.normals_split_custom_set_from_vertices(n.tolist())
    a = m.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[c, ao].astype('f').ravel()); m.color_attributes.active_color = a
    o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o); print(f'{name:14s} 점 {len(v):6d} 면 {len(T):6d}  크기 {np.round(v.max(0) - v.min(0), 2)}', flush=True); return o
def start(): bpy.ops.wm.read_factory_settings(use_empty=True)
def save(glb, blend=None):
    os.makedirs(os.path.dirname(glb), exist_ok=True); bpy.ops.export_scene.gltf(filepath=glb, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_materials='NONE', export_normals=True)
    if not blend: return
    mt = bpy.data.materials.new('clay'); mt.use_nodes = True; n = mt.node_tree.nodes.new('ShaderNodeVertexColor'); n.layer_name = 'Col'; mt.node_tree.links.new(n.outputs[0], mt.node_tree.nodes['Principled BSDF'].inputs[0]); x = 0
    for o in bpy.data.objects: o.data.materials.append(mt); w = o.dimensions.x; o.location.x = x + w / 2; x += w + .15      # 블렌더 파일에서는 한 줄로 늘어놓음
    bpy.ops.wm.save_as_mainfile(filepath=blend, compress=True)
def run(M, name):      # M = 이름: (만들기, 아래 귀퉁이, 위 귀퉁이, 칸, 면 수[, 납작한 물건])
    start(); [obj(k, a[0](), *a[1:]) for k, a in M.items()]; save(os.path.join(ROOT, 'public', 'props', name + '.glb'), os.path.join(ROOT, '..', 'art', 'props', name + '.blend'))
