# -*- coding: utf-8 -*-
"""냥봉섬 미니게임 맵: '둥글고 매끈한' 덩어리를 코드로 빚는 도구 모음 (2026-12-19 첫 판)

기본 도형(상자·원기둥·공)을 그대로 쓰지 않고, 아래 방법으로 모양을 만든다.
  · 윤곽 올리기(solid):  위에서 본 둥근 윤곽선을 따라 단면(옆모습)을 돌려 세움 → 절벽 덩어리, 크림 덮개, 풀 덮개, 땅
  · 베개 돌(pillow):      상자를 둥글게 부풀린 뒤 몇 군데를 납작하게 눌러 깎음 → 테두리 돌, 큰 바위
  · 관(tube):             구부러진 길을 따라 굵기가 바뀌는 둥근 단면 → 통나무, 줄기, 밧줄, 말뚝
  · 천(shell):            휘어진 면에 두께를 주고 가장자리를 둥글림 → 텐트, 잎
색은 점마다(점 색) × 면마다(면 색)로 정해 모서리 색(Col)으로 굽는다. 무늬 그림은 쓰지 않는다.
좌표: Blender 기준 X 오른쪽 · Y 뒤(카메라에서 멀어짐) · Z 위, 단위 m.
"""
import math
import numpy as np
import bpy, bmesh
from mathutils.bvhtree import BVHTree
from mathutils import Vector
import shapely
import shapely.geometry as sg
import triangle as _tri


# ───────────────────────── 색 ─────────────────────────
def lin(hexs):
    """'#RRGGBB'(화면 색) → 빛 계산용 선형 색 (3,)"""
    h = hexs.lstrip('#'); c = np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float) / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def mixc(a, b, t):
    t = np.asarray(t, float)
    return np.asarray(a, float) * (1 - t[..., None]) + np.asarray(b, float) * t[..., None]


# ───────────────────────── 무늬(잡음) ─────────────────────────
def _h(ix, iy, iz, seed):
    x = ix.astype(np.uint32); y = iy.astype(np.uint32); z = iz.astype(np.uint32)
    n = (x * np.uint32(0x8da6b343)) ^ (y * np.uint32(0xd8163841)) ^ (z * np.uint32(0xcb1ab31f)) ^ np.uint32((seed * 0x9e3779b1) & 0xffffffff)
    n ^= n >> np.uint32(13); n *= np.uint32(0x5bd1e995); n ^= n >> np.uint32(15)
    return n.astype(np.float64) / 4294967295.0


def vnoise(p, seed=0):
    """부드러운 값 잡음 0~1. p (...,3)"""
    p = np.asarray(p, float)
    i = np.floor(p).astype(np.int64); f = p - i
    u = f * f * (3 - 2 * f)
    x0, y0, z0 = i[..., 0], i[..., 1], i[..., 2]
    def L(a, b, t): return a + (b - a) * t
    c00 = L(_h(x0, y0, z0, seed), _h(x0 + 1, y0, z0, seed), u[..., 0])
    c10 = L(_h(x0, y0 + 1, z0, seed), _h(x0 + 1, y0 + 1, z0, seed), u[..., 0])
    c01 = L(_h(x0, y0, z0 + 1, seed), _h(x0 + 1, y0, z0 + 1, seed), u[..., 0])
    c11 = L(_h(x0, y0 + 1, z0 + 1, seed), _h(x0 + 1, y0 + 1, z0 + 1, seed), u[..., 0])
    return L(L(c00, c10, u[..., 1]), L(c01, c11, u[..., 1]), u[..., 2])


def fbm(p, octv=3, seed=0, gain=0.5):
    p = np.asarray(p, float); s = 0.0; a = 1.0; tot = 0.0
    for k in range(octv):
        s = s + a * vnoise(p * (2.0 ** k), seed + k * 17); tot += a; a *= gain
    return s / tot


def noise1(s, freq, seed=0, octv=2):
    """선을 따라가는 1차원 잡음 0~1"""
    s = np.asarray(s, float)
    return fbm(np.stack([s * freq, np.zeros_like(s) + seed * 3.17, np.zeros_like(s)], -1), octv, seed)


def loop_noise(n, cycles, seed=0, octv=2):
    """닫힌 고리 위에서 끝과 처음이 이어지는 잡음 0~1 (원 위에서 읽음)"""
    a = np.arange(n) / n * 2 * np.pi
    r = cycles / (2 * np.pi)
    return fbm(np.stack([np.cos(a) * r + 31.7, np.sin(a) * r + 11.3, np.zeros(n) + seed * 5.3], -1), octv, seed)


class Rnd:
    """같은 씨앗이면 늘 같은 값(다시 만들어도 같은 모양)"""
    def __init__(self, seed): self.r = np.random.RandomState(seed)
    def u(self, a=0.0, b=1.0): return float(self.r.uniform(a, b))
    def n(self, s=1.0): return float(self.r.normal(0, s))
    def i(self, a, b): return int(self.r.randint(a, b + 1))
    def pick(self, seq): return seq[int(self.r.randint(0, len(seq)))]
    def chance(self, p): return self.r.uniform() < p


# ───────────────────────── 점·면·색 모음 ─────────────────────────
class Geo:
    def __init__(self):
        self.v = []; self.vc = []; self.f = []; self.fc = []; self.n = 0

    def add(self, verts, faces, vcol=None, fcol=None):
        verts = np.asarray(verts, float).reshape(-1, 3); base = self.n
        self.v.append(verts); self.n += len(verts)
        if vcol is None: vcol = np.ones(3)
        self.vc.append(np.array(np.broadcast_to(np.asarray(vcol, float), (len(verts), 3))))
        fcol = None if fcol is None else np.asarray(fcol, float)
        for k, fa in enumerate(faces):
            self.f.append(tuple(base + int(q) for q in fa))
            self.fc.append(None if fcol is None else (fcol[k] if fcol.ndim == 2 else fcol))
        return base

    def merge(self, g, M=None):
        if g.n == 0: return self
        V = np.concatenate(g.v);
        if M is not None: V = V @ np.asarray(M)[:3, :3].T + np.asarray(M)[:3, 3]
        base = self.n; self.v.append(V); self.vc.append(np.concatenate(g.vc)); self.n += len(V)
        for fa, c in zip(g.f, g.fc): self.f.append(tuple(base + q for q in fa)); self.fc.append(c)
        return self

    def verts(self): return np.concatenate(self.v) if self.v else np.zeros((0, 3))
    def cols(self): return np.concatenate(self.vc) if self.vc else np.zeros((0, 3))

    def xf(self, M):
        V = self.verts() @ np.asarray(M)[:3, :3].T + np.asarray(M)[:3, 3]
        self.v = [V]; self.vc = [self.cols()]
        if np.linalg.det(np.asarray(M)[:3, :3]) < 0: self.f = [tuple(reversed(f)) for f in self.f]
        return self

    def tint(self, fn):
        """점 색을 함수로 고침: fn(점들, 색들) → 새 색"""
        V = self.verts(); C = self.cols(); self.v = [V]; self.vc = [np.asarray(fn(V, C), float)]
        return self

    def to_object(self, name, coll=None, mat=None, smooth=True, sharp=None, recalc=False, kind=None):
        V = self.verts(); C = self.cols()
        me = bpy.data.meshes.new(name)
        me.from_pydata([tuple(p) for p in V], [], [tuple(f) for f in self.f])
        me.update()
        if recalc or sharp is not None or smooth:
            bm = bmesh.new(); bm.from_mesh(me)
            if recalc: bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
            for f in bm.faces: f.smooth = bool(smooth)
            if sharp is not None:
                for e in bm.edges:
                    if len(e.link_faces) == 2:
                        e.smooth = e.calc_face_angle(0.0) < sharp
            bm.to_mesh(me); bm.free()
        # 모서리 색 = 점 색 × 면 색 (알파 = 둘레 가림, 나중에 bake_ao 가 채움)
        ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
        li = np.zeros(len(me.loops), np.int64); me.loops.foreach_get('vertex_index', li)
        col = np.ones((len(me.loops), 4)); col[:, :3] = C[li]
        k = 0
        fcs = self.fc
        for p in me.polygons:      # from_pydata 는 면 순서를 지킴
            c = fcs[p.index]
            if c is not None: col[p.loop_start:p.loop_start + p.loop_total, :3] *= c
        ca.data.foreach_set('color', col.reshape(-1))
        me.color_attributes.active_color = ca; me.color_attributes.render_color_index = 0
        ob = bpy.data.objects.new(name, me)
        (coll or bpy.context.scene.collection).objects.link(ob)
        if mat is not None: me.materials.append(mat)
        if kind: ob['kind'] = kind
        return ob


def T(x=0, y=0, z=0):
    M = np.eye(4); M[:3, 3] = (x, y, z); return M


def Rz(a):
    c, s = math.cos(a), math.sin(a); M = np.eye(4); M[0, 0] = c; M[0, 1] = -s; M[1, 0] = s; M[1, 1] = c; return M


def Rx(a):
    c, s = math.cos(a), math.sin(a); M = np.eye(4); M[1, 1] = c; M[1, 2] = -s; M[2, 1] = s; M[2, 2] = c; return M


def Ry(a):
    c, s = math.cos(a), math.sin(a); M = np.eye(4); M[0, 0] = c; M[0, 2] = s; M[2, 0] = -s; M[2, 2] = c; return M


def S(x, y=None, z=None):
    y = x if y is None else y; z = x if z is None else z
    M = np.eye(4); M[0, 0] = x; M[1, 1] = y; M[2, 2] = z; return M


# ───────────────────────── 윤곽(위에서 본 모양) ─────────────────────────
def rounded(poly, r):
    """볼록한 모서리도 오목한 모서리도 반지름 r 로 둥글게"""
    q = poly.buffer(r, join_style='round', quad_segs=12).buffer(-2 * r, join_style='round', quad_segs=12).buffer(r, join_style='round', quad_segs=12)
    if q.geom_type == 'MultiPolygon': q = max(q.geoms, key=lambda g: g.area)
    return q


def spline_poly(pts, sub=8):
    """제어점을 지나는 부드러운 닫힌 곡선(Catmull-Rom) → 다각형"""
    P = np.asarray(pts, float); n = len(P); out = []
    for i in range(n):
        p0, p1, p2, p3 = P[(i - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]
        for k in range(sub):
            t = k / sub; t2 = t * t; t3 = t2 * t
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    return sg.Polygon(out).buffer(0)


def ring_sample(coords, ds):
    """닫힌 선을 같은 간격으로 다시 찍음 → 점 (n,2), 고체 바깥쪽 법선 (n,2), 길이 좌표 s (n,), 전체 길이"""
    P = np.asarray(coords, float)
    if np.allclose(P[0], P[-1]): P = P[:-1]
    seg = np.linalg.norm(np.roll(P, -1, 0) - P, axis=1); L = seg.sum()
    n = max(8, int(round(L / ds))); cum = np.concatenate([[0], np.cumsum(seg)])
    s = np.arange(n) * L / n
    j = np.clip(np.searchsorted(cum, s, side='right') - 1, 0, len(P) - 1)
    t = (s - cum[j]) / np.maximum(seg[j], 1e-12)
    Q = P[j] * (1 - t[:, None]) + P[(j + 1) % len(P)] * t[:, None]
    tg = np.roll(Q, -1, 0) - np.roll(Q, 1, 0); tg /= np.maximum(np.linalg.norm(tg, axis=1, keepdims=True), 1e-12)
    N = np.stack([tg[:, 1], -tg[:, 0]], 1)
    for _ in range(2): N = N + 0.5 * (np.roll(N, 1, 0) + np.roll(N, -1, 0)); N /= np.linalg.norm(N, axis=1, keepdims=True)
    return Q, N, s, L


def arc(r, n=4, d0=0.0, z0=0.0):
    """윗면 가장자리의 둥근 어깨: (바깥으로 d, 아래로 z) 점들. 시작 = 윗면 (d0-r, z0), 끝 = 벽 (d0, z0-r)"""
    out = []
    for k in range(n + 1):
        a = k / n * math.pi / 2
        out.append((d0 - r + r * math.sin(a), z0 - r + r * math.cos(a)))
    return out


def solid(poly, ds, rings, top=None, holes_rings=None, area=0.012):
    """윤곽 올리기. poly = 윗면 모양(shapely, 구멍 가능).
    rings: 위에서 아래로 내려가는 고리 목록. 고리 하나 = dict(d=바깥으로 민 거리, z=높이, col=점 색, fcol=이 고리와 다음 고리 사이 면 색, new=True 면 앞 고리와 잇지 않고 새로 시작)
           d·z·col·fcol 은 값이거나 함수 f(s 배열, 전체 길이, 고리 정보) → 배열. 첫 고리가 윗면의 가장자리가 된다.
    top:   dict(z=높이 값 또는 함수 f(xy, 가장자리까지 거리), col=색 또는 함수 f(xy, 거리), ease=가장자리 높이에서 윗면 높이로 넘어가는 폭)
    holes_rings: 구멍 가장자리에 쓸 고리 목록(없으면 rings)
    면 방향은 늘 고체 바깥쪽."""
    poly = sg.polygon.orient(poly, 1.0)
    g = Geo(); tops = []
    for ri, ring in enumerate([poly.exterior] + list(poly.interiors)):
        Q, N, s, L = ring_sample(ring.coords, ds); n = len(Q)
        spec = rings if (ri == 0 or holes_rings is None) else holes_rings
        info = dict(Q=Q, N=N, s=s, L=L, n=n, hole=ri > 0, index=ri)
        def ev(v, dflt):
            v = dflt if v is None else v
            return v(s, L, info) if callable(v) else v
        prev = None
        for k, rg in enumerate(spec):
            d = np.broadcast_to(np.asarray(ev(rg.get('d'), 0.0), float), (n,))
            z = np.broadcast_to(np.asarray(ev(rg.get('z'), 0.0), float), (n,))
            c = np.asarray(ev(rg.get('col'), (1.0, 1.0, 1.0)), float)
            V = np.concatenate([Q + N * d[:, None], z[:, None]], 1)
            base = g.add(V, [], np.broadcast_to(c, (n, 3)))
            if k == 0: tops.append((base, n, V[:, :2].copy(), z.copy()))
            if prev is not None and not rg.get('new'):
                fc = ev(spec[k - 1].get('fcol'), None) if spec[k - 1].get('fcol') is not None else None
                fc = None if fc is None else np.asarray(fc, float)
                for i in range(n):
                    g.f.append((prev + i, base + i, base + (i + 1) % n, prev + (i + 1) % n))
                    g.fc.append(None if fc is None else (fc[i] if fc.ndim == 2 else fc))
            prev = base
    if top is not None:
        allv = []; segs = []; idmap = []; off = 0
        for (base, n, xy, z) in tops:
            allv.append(xy); segs += [(off + i, off + (i + 1) % n) for i in range(n)]; idmap += list(range(base, base + n)); off += n
        A = dict(vertices=np.concatenate(allv), segments=np.array(segs))
        inner = sg.Polygon(tops[0][2], [t[2] for t in tops[1:]]).buffer(0)
        hp = []
        for t in tops[1:]:
            hpoly = sg.Polygon(t[2]).buffer(0)
            if hpoly.area > 1e-6: hp.append(hpoly.representative_point().coords[0])
        if hp: A['holes'] = np.array(hp)
        R = _tri.triangulate(A, 'pq28a%.5fY' % area)
        TV = R['vertices']; TT = R['triangles']; nb = len(idmap)
        if not np.allclose(TV[:nb], A['vertices'], atol=1e-7): raise RuntimeError('윗면 채우기: 가장자리 점 순서가 바뀜')
        zb = np.concatenate([t[3] for t in tops]); zedge = float(zb.mean())
        dist = shapely.distance(inner.boundary, shapely.points(TV))
        zt = top.get('z', zedge); ct = top.get('col', (1.0, 1.0, 1.0))
        ztv = np.array(np.broadcast_to(np.asarray(zt(TV, dist) if callable(zt) else zt, float), (len(TV),)))
        ctv = np.array(np.broadcast_to(np.asarray(ct(TV, dist) if callable(ct) else ct, float), (len(TV), 3)))
        bl = np.clip(dist / max(top.get('ease', 0.08), 1e-6), 0, 1); bl = bl * bl * (3 - 2 * bl)
        zin = zedge * (1 - bl) + ztv * bl
        e0 = g.add(np.concatenate([TV[nb:], zin[nb:, None]], 1), [], ctv[nb:]) if len(TV) > nb else g.n
        mp = np.array(idmap + list(range(e0, e0 + len(TV) - nb)))
        if top.get('edge_col', True):
            C = g.cols(); V = g.verts(); C[mp[:nb]] = ctv[:nb]; g.v = [V]; g.vc = [C]
        for a_, b_, c_ in TT:
            g.f.append((int(mp[a_]), int(mp[b_]), int(mp[c_]))); g.fc.append(None)
    return g


# ───────────────────────── 베개 돌 ─────────────────────────
def pillow(size, n_pow=3.0, sub=6, cuts=(), bump=0.03, bump_f=1.6, seed=0, flat=0.0):
    """상자를 둥글게 부풀린 돌. size=(가로, 세로, 높이) 전체 크기, n_pow 가 클수록 각짐(2 = 공).
    cuts: [(방향 벡터, 남기는 비율 0~1, 세기)] 그 방향의 튀어나온 부분을 눌러 납작한 면을 만듦. flat: 바닥을 이만큼(비율) 잘라 평평하게."""
    k = sub; faces = []; verts = []; idx = {}
    def vid(p):
        key = tuple(np.round(p, 6))
        if key not in idx: idx[key] = len(verts); verts.append(p)
        return idx[key]
    axes = [((1, 0, 0), (0, 1, 0), (0, 0, 1)), ((-1, 0, 0), (0, 0, 1), (0, 1, 0)), ((0, 1, 0), (0, 0, 1), (1, 0, 0)),
            ((0, -1, 0), (1, 0, 0), (0, 0, 1)), ((0, 0, 1), (1, 0, 0), (0, 1, 0)), ((0, 0, -1), (0, 1, 0), (1, 0, 0))]
    for nrm, ua, va in axes:
        nrm = np.array(nrm, float); ua = np.array(ua, float); va = np.array(va, float)
        for i in range(k):
            for j in range(k):
                def P(a, b): return nrm + ua * (2 * a / k - 1) + va * (2 * b / k - 1)
                faces.append((vid(P(i, j)), vid(P(i + 1, j)), vid(P(i + 1, j + 1)), vid(P(i, j + 1))))
    V = np.array(verts)
    # 가장자리에 점이 몰리지 않게 살짝 펴고 → n 제곱 노름으로 부풀림
    V = np.tan(V * 0.72) / math.tan(0.72)
    nn = (np.abs(V) ** n_pow).sum(1) ** (1.0 / n_pow)
    V = V / nn[:, None]
    for (dv, keep, strength) in cuts:
        dv = np.asarray(dv, float); dv /= np.linalg.norm(dv)
        h = (V @ dv); lim = keep * h.max()
        over = np.clip(h - lim, 0, None)
        V = V - dv[None, :] * (over * strength)[:, None]
    if bump:
        nrm = V / np.maximum(np.linalg.norm(V, axis=1, keepdims=True), 1e-9)
        V = V + nrm * ((fbm(V * bump_f + seed * 7.7, 2, seed) - 0.5) * 2 * bump)[:, None]
    if flat:
        zmin = V[:, 2].min(); cut = zmin + flat * (V[:, 2].max() - zmin)
        V[:, 2] = np.maximum(V[:, 2], cut)
    V = V * (np.asarray(size, float) / 2)
    g = Geo(); g.add(V, faces)
    return g


def rock_poly(size, rnd, npts=13, k=20.0, sub=12, bump=0.012, flat=0.1, base=-0.62):
    """각진 면이 보이되 모서리는 둥근 바위: 무작위 점들의 볼록 껍질을 부드럽게 감싼 모양.
    k 가 클수록 모서리가 또렷함. 돌려주는 것: Geo, 모서리 정도(점마다 0~1: 색을 입힐 때 모서리를 밝게)"""
    from scipy.spatial import ConvexHull
    ga = math.pi * (3 - math.sqrt(5)); pts = []
    for i in range(npts):
        z = 1 - 2 * (i + 0.5) / npts; r = math.sqrt(max(0.0, 1 - z * z)); a = i * ga + rnd.u(-0.6, 0.6)
        pts.append(np.array([math.cos(a) * r, math.sin(a) * r, z]) * rnd.u(0.8, 1.14))
    pts = np.array(pts); pts[:, 2] = np.maximum(pts[:, 2], base)                 # 아래는 눌러 앉힘
    HV = pts[ConvexHull(pts).vertices]
    sp = pillow((2, 2, 2), 2.0, sub, bump=0.0)
    D = sp.verts(); D = D / np.linalg.norm(D, axis=1, keepdims=True)
    sup = (D @ HV.T) * k; sup -= sup.max(1, keepdims=True)
    w = np.exp(sup); w /= w.sum(1, keepdims=True)
    P = w @ HV
    ws = -np.sort(-w, axis=1)
    t = np.clip((ws[:, 2] / np.maximum(ws[:, 0], 1e-9)) / 0.5, 0, 1); edge = 1 - t * t * (3 - 2 * t)
    if bump:
        nr = P / np.maximum(np.linalg.norm(P, axis=1, keepdims=True), 1e-9)
        P = P + nr * ((fbm(P * 1.3 + rnd.u(0, 50), 2, 7) - 0.5) * 2 * bump)[:, None]
    if flat:
        zmin = P[:, 2].min(); P[:, 2] = np.maximum(P[:, 2], zmin + flat * (P[:, 2].max() - zmin))
    ext = P.max(0) - P.min(0); P = (P - (P.max(0) + P.min(0)) / 2) / ext * np.asarray(size, float)
    g = Geo(); g.add(P, sp.f)
    return g, edge


# ───────────────────────── 관 ─────────────────────────
def tube(path, radius, seg=10, cap0='round', cap1='round', twist=0.0, ell=1.0, up=(0, 0, 1)):
    """길(path, (m,3))을 따라 둥근 단면을 이어 붙임. radius: 숫자 또는 (m,) 배열. cap: 'round'(둥글게 닫음) | 'flat'(모서리만 살짝 깎아 평평하게) | None.
    돌려주는 것: Geo, 고리마다의 정보(중심·축·반지름) — 색을 입힐 때 씀"""
    P = np.asarray(path, float); m = len(P)
    R = np.broadcast_to(np.asarray(radius, float), (m,)).copy()
    tg = np.gradient(P, axis=0); tg /= np.maximum(np.linalg.norm(tg, axis=1, keepdims=True), 1e-12)
    u = np.asarray(up, float); a0 = np.cross(tg[0], u)
    if np.linalg.norm(a0) < 1e-4: a0 = np.cross(tg[0], (1, 0, 0))
    a0 /= np.linalg.norm(a0); frames = []
    a = a0
    for i in range(m):
        a = a - tg[i] * (a @ tg[i]); a /= np.linalg.norm(a); b = np.cross(tg[i], a); frames.append((a.copy(), b.copy()))
    rings = []          # (중심, a, b, 반지름, 축 방향 좌표 t)
    def capr(i, sgn, kind):
        out = []
        if kind == 'round':
            for q in (0.35, 0.7, 0.92):           # 끝에서 바깥으로 둥글게 닫음
                ang = q * math.pi / 2
                out.append((P[i] + tg[i] * sgn * R[i] * math.sin(ang) * 0.9, frames[i][0], frames[i][1], R[i] * math.cos(ang)))
        elif kind == 'flat':
            bv = min(R[i] * 0.22, 0.02)
            out.append((P[i] + tg[i] * sgn * bv * 0.7, frames[i][0], frames[i][1], R[i] - bv * 0.3))
            out.append((P[i] + tg[i] * sgn * bv, frames[i][0], frames[i][1], R[i] - bv))
            out.append((P[i] + tg[i] * sgn * bv, frames[i][0], frames[i][1], R[i] * 0.55))
        return out
    pre = capr(0, -1, cap0)[::-1] if cap0 else []
    post = capr(m - 1, 1, cap1) if cap1 else []
    for c in pre: rings.append(c + ('cap0',))
    for i in range(m): rings.append((P[i], frames[i][0], frames[i][1], R[i], 'body'))
    for c in post: rings.append(c + ('cap1',))
    g = Geo(); V = []; tags = []
    ang = np.arange(seg) / seg * 2 * np.pi
    for k, (c, a, b, r, tag) in enumerate(rings):
        th = ang + twist * k
        V.append(c[None, :] + (np.cos(th)[:, None] * a[None, :] * ell + np.sin(th)[:, None] * b[None, :]) * r); tags.append(tag)
    nr = len(rings); faces = []
    for k in range(nr - 1):
        for i in range(seg):
            faces.append((k * seg + i, k * seg + (i + 1) % seg, (k + 1) * seg + (i + 1) % seg, (k + 1) * seg + i))
    VV = np.concatenate(V)
    extra = []
    if cap0:
        c0 = rings[0][0] - tg[0] * (rings[0][3] * (0.25 if cap0 == 'round' else 0.0)); extra.append(c0)
        ci = len(VV) + len(extra) - 1
        faces += [(ci, (i + 1) % seg, i) for i in range(seg)]
    if cap1:
        c1 = rings[-1][0] + tg[-1] * (rings[-1][3] * (0.25 if cap1 == 'round' else 0.0)); extra.append(c1)
        ci = len(VV) + len(extra) - 1; o = (nr - 1) * seg
        faces += [(ci, o + i, o + (i + 1) % seg) for i in range(seg)]
    if extra: VV = np.concatenate([VV, np.array(extra)])
    g.add(VV, faces)
    meta = dict(seg=seg, nr=nr, tags=tags, n_pre=len(pre), n_body=m, n_post=len(post), caps=(bool(cap0), bool(cap1)))
    return g, meta


def tube_colors(g, meta, body, end=None, ring=None, core=None, bark_fn=None):
    """관에 색 입히기: 몸통 색, 끝면 색(통나무 단면), 나이테 색"""
    V = g.verts(); C = np.tile(np.asarray(body, float), (len(V), 1)); seg = meta['seg']; nr = meta['nr']
    if bark_fn is not None: C = bark_fn(V, C)
    def setring(k, col): C[k * seg:(k + 1) * seg] = col
    if end is not None:
        if meta['caps'][0] and meta['tags'][0] == 'cap0' and meta['n_pre'] == 3:
            setring(0, ring if ring is not None else end); setring(1, end)
            C[nr * seg] = core if core is not None else end
        if meta['caps'][1] and meta['n_post'] == 3:
            setring(nr - 1, ring if ring is not None else end); setring(nr - 2, end)
            C[nr * seg + (1 if meta['caps'][0] else 0)] = core if core is not None else end
    g.v = [V]; g.vc = [C]
    return g


# ───────────────────────── 천(두께 있는 면) ─────────────────────────
def shell(P, thick, col_out=None, col_in=None, rim=True, flip=False):
    """격자 면 P (nu, nv, 3)에 두께를 줌. 바깥 면 + 안쪽 면 + 둥근 테두리. col_out/col_in: (nu,nv,3) 또는 색"""
    P = np.asarray(P, float); nu, nv, _ = P.shape
    du = np.gradient(P, axis=0); dv = np.gradient(P, axis=1)
    N = np.cross(du, dv); N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-12)
    if flip: N = -N
    th = np.broadcast_to(np.asarray(thick, float), (nu, nv))[..., None]
    A = P + N * th * 0.5; B = P - N * th * 0.5
    co = np.broadcast_to(np.asarray(col_out if col_out is not None else (1, 1, 1), float), (nu, nv, 3))
    ci = np.broadcast_to(np.asarray(col_in if col_in is not None else co, float), (nu, nv, 3))
    g = Geo()
    a0 = g.add(A.reshape(-1, 3), [], co.reshape(-1, 3)); b0 = g.add(B.reshape(-1, 3), [], ci.reshape(-1, 3))
    def ia(i, j): return a0 + i * nv + j
    def ib(i, j): return b0 + i * nv + j
    fa = []
    for i in range(nu - 1):
        for j in range(nv - 1):
            q1 = (ia(i, j), ia(i + 1, j), ia(i + 1, j + 1), ia(i, j + 1)); q2 = (ib(i, j), ib(i, j + 1), ib(i + 1, j + 1), ib(i + 1, j))
            if flip: q1 = q1[::-1]; q2 = q2[::-1]
            fa.append(q1); fa.append(q2)
    # 테두리: 가장자리를 한 바퀴 돌며 바깥 면과 안쪽 면을 이음(가운데를 살짝 부풀려 둥글게)
    if rim:
        loop = [(i, 0) for i in range(nu)] + [(nu - 1, j) for j in range(1, nv)] + [(i, nv - 1) for i in range(nu - 2, -1, -1)] + [(0, j) for j in range(nv - 2, 0, -1)]
        Pm = []
        cen = P.reshape(-1, 3).mean(0)
        for (i, j) in loop:
            # 테두리 바깥 방향 = 면 안에서 가장자리 밖으로
            ii = min(max(i, 1), nu - 2) if nu > 2 else i; jj = min(max(j, 1), nv - 2) if nv > 2 else j
            out = P[i, j] - P[ii, jj]
            if np.linalg.norm(out) < 1e-9: out = P[i, j] - cen
            out /= max(np.linalg.norm(out), 1e-9)
            Pm.append(P[i, j] + out * float(th[i, j, 0]) * 0.5)
        m0 = g.add(np.array(Pm), [], np.array([co[i, j] for (i, j) in loop]))
        L = len(loop)
        for q in range(L):
            (i, j) = loop[q]; (i2, j2) = loop[(q + 1) % L]
            f1 = (ia(i, j), m0 + q, m0 + (q + 1) % L, ia(i2, j2)); f2 = (m0 + q, ib(i, j), ib(i2, j2), m0 + (q + 1) % L)
            if not flip: f1 = f1[::-1]; f2 = f2[::-1]
            fa.append(f1); fa.append(f2)
    for f in fa: g.f.append(f); g.fc.append(None)
    return g


# ───────────────────────── 둘레 가림(구석 그늘) ─────────────────────────
def scene_bvh(objs):
    V = []; F = []; off = 0
    deps = bpy.context.evaluated_depsgraph_get()
    for o in objs:
        me = o.data; M = np.array(o.matrix_world)
        co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
        me.calc_loop_triangles(); tr = np.zeros(len(me.loop_triangles) * 3, np.int64); me.loop_triangles.foreach_get('vertices', tr)
        V.append(co); F.append(tr.reshape(-1, 3) + off); off += len(co)
    V = np.concatenate(V); F = np.concatenate(F)
    return BVHTree.FromPolygons([tuple(p) for p in V], [tuple(int(k) for k in f) for f in F], all_triangles=True)


def _hemi(n):
    out = []
    for i in range(n):
        u1 = (i + 0.5) / n; u2 = (i * 0.61803398875) % 1.0
        r = math.sqrt(u1); t = 2 * math.pi * u2
        out.append((r * math.cos(t), r * math.sin(t), math.sqrt(max(0.0, 1 - u1))))
    return out


def bake_ao(objs, bvh, dist=0.45, rays=20, power=1.0, floor=0.0):
    """점마다 둘레가 막힌 정도를 재서 색의 알파에 넣음(1 = 트임, 0 = 꽉 막힘). 화면에서 그늘 색으로 물들임."""
    hemi = _hemi(rays)
    for o in objs:
        me = o.data; M = o.matrix_world; M3 = M.to_3x3()
        me.calc_loop_triangles()
        nv = len(me.vertices); ao = np.ones(nv)
        vn = [None] * nv
        # 점 법선(면적 가중)
        acc = np.zeros((nv, 3))
        for p in me.polygons:
            n = np.array(p.normal) * p.area
            for vi in p.vertices: acc[vi] += n
        for i, v in enumerate(me.vertices):
            n = Vector(acc[i])
            if n.length < 1e-12: continue
            n = (M3 @ n).normalized(); t1 = n.orthogonal().normalized(); t2 = n.cross(t1)
            o3 = M @ v.co + n * 0.012; hit = 0.0
            for (a, b, c) in hemi:
                d = t1 * a + t2 * b + n * c
                h = bvh.ray_cast(o3, d, dist)
                if h[0] is not None: hit += 1.0 - 0.5 * (h[3] / dist)
            ao[i] = 1.0 - hit / rays
        ao = np.clip(floor + (1 - floor) * ao ** power, 0, 1)
        ca = me.color_attributes['Col']; col = np.zeros(len(me.loops) * 4); ca.data.foreach_get('color', col); col = col.reshape(-1, 4)
        li = np.zeros(len(me.loops), np.int64); me.loops.foreach_get('vertex_index', li)
        col[:, 3] = ao[li]; ca.data.foreach_set('color', col.reshape(-1))


def clay_material(name='clay'):
    """Blender 에서 볼 때 쓰는 재질: 모서리 색(Col) × 둘레 가림(알파) → 바탕색"""
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; bsdf = nt.nodes.get('Principled BSDF')
    at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'Col'
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1.0
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[3].default_value = 0.45; mr.inputs[4].default_value = 1.0
    nt.links.new(at.outputs['Alpha'], mr.inputs[0])
    nt.links.new(at.outputs['Color'], mx.inputs[6]); nt.links.new(mr.outputs[0], mx.inputs[7])
    nt.links.new(mx.outputs[2], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.95
    for k in ('Specular IOR Level',):
        if k in bsdf.inputs: bsdf.inputs[k].default_value = 0.1
    return m
