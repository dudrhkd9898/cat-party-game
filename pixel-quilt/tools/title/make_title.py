# -*- coding: utf-8 -*-
"""타이틀 화면용 냥봉섬 2판 (2026-12-22, 기준 그림 art/reference/nyangbong-island-gemini-2026-12-22.png)
사용자: 이 그림을 새 기준으로, 얼굴도 그림대로(더 귀여워서).
확정된 섬(art/island/surface_v1.blend)의 층 배치만 높이 지도로 읽어, 층마다 둥근 바위 덩어리 + 흘러내리는 풀 덮개로 다시 쌓는다.
얼굴(귀 두 봉우리·눈 동굴·코·입)은 그림에서 잰 비율로 새로 빚는다. 지층 줄무늬는 화면 셰이더(src/title.js)가 칠함.
실행: python3 make_title.py → /tmp/title-raw.glb → npx @gltf-transform/cli@4 quantize … public/title/title-island.glb (CLAUDE.md 참고)
"""
import os, sys, math, json
import numpy as np
import bpy, bmesh, shapely, shapely.affinity, shapely.geometry as sg, contourpy
from scipy.ndimage import gaussian_filter
from mathutils import Vector
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(HERE, '..', 'maps'))
import clay
from clay import Geo, lin, mixc, fbm, pillow, rock_poly, tube, Rnd, T, Rz, Rx, S, solid, arc, loop_noise, rounded
OUT = os.path.join(ROOT, 'pixel-quilt', 'public', 'title'); os.makedirs(OUT, exist_ok=True)
K = 0.1; SEA = 0.012; BIG = 1.42; SHIFT = (1.75, 4.6)      # 섬은 원래 m 로 만들고 마지막에 K, BIG 배
PAL = dict(rock='#ac9091', rockTop='#bfa39d', grass='#bdb653', grassTop='#c9c263', grassLow='#a39b45', lush='#9da64c', cream='#f0e6d8', creamLow='#ddccb8',
           sand='#f6dfb6', wet='#e6c795', pine='#86a561', pine2='#5f8a5a', coral='#e5886a', yellow='#f2c85f', orange='#eeab5a', creamT='#f3e4c8',
           trunk='#8f5f47', gold='#f7ca5c', ruin='#dccab6', nose='#ccb1ad', dark='#1d1416')
C = {k: lin(v) for k, v in PAL.items()}
bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT, 'art', 'island', 'surface_v1.blend'))
src = {o.name: o for o in bpy.data.objects if o.type == 'MESH'}
# ── 확정된 섬의 높이 지도 ──
bv = BVHTree.FromObject(src['Island'], bpy.context.evaluated_depsgraph_get()); ST = 0.15
X = np.arange(-42, 43, ST); Y = np.arange(-30, 28, ST); H = np.full((len(Y), len(X)), -2.0); dn = Vector((0, 0, -1))
for j, y in enumerate(Y):
    for i, x in enumerate(X):
        h = bv.ray_cast(Vector((x, y, 60)), dn)
        if h[0] is not None: H[j, i] = h[0].z
def region(th, sig=2.2, r=0.35, amin=1.6):
    """높이가 th 를 넘는 곳의 윤곽(둥글게)"""
    f = gaussian_filter((H > th).astype(float), sig); out = []
    for ln in contourpy.contour_generator(X, Y, f).lines(0.5):
        if len(ln) > 8: out.append(sg.Polygon(ln).buffer(0))
    out.sort(key=lambda p: -p.area); u = sg.Polygon()
    for p in out: u = u.symmetric_difference(p) if u.contains(p.representative_point()) else u.union(p)
    ps = [q for q in getattr(u, 'geoms', [u]) if q.area > amin]
    ps = [rounded(sg.Polygon(q.exterior, [h for h in q.interiors if sg.Polygon(h).area > 6]), r) for q in ps]
    return [q for q in ps if not q.is_empty and q.area > amin]
objs = []; coll = bpy.data.collections.new('Title'); bpy.context.scene.collection.children.link(coll); mat = clay.clay_material()
def put(g, kind, **kw):
    o = g.to_object('K_' + kind, coll, mat, kind=kind, **kw); objs.append(o); return o
rnd = Rnd(4); rock = Geo(); grass = Geo(); sand = Geo()

def rock_solid(poly, top, bottom, seed, r=0.35, flare=0.35, relief=0.22, ds=0.38, rings=None):
    """둥근 어깨의 바위 덩어리. 옆면은 세로로 부드럽게 울룩불룩(큰 덩어리가 이어진 느낌)"""
    r = min(r, (top - bottom) * 0.45)
    def dd(base, k): return lambda s, L, i: base + k * relief * 2 * (loop_noise(i['n'], max(3.0, L / 3.2), seed=seed) - 0.5)
    rg = [dict(d=dd(d, (k / 4) ** 2), z=z, col=C['rockTop']) for k, (d, z) in enumerate(arc(r, 4, 0.0, top))]
    n = max(1, int((top - bottom) / 1.6))
    for k in range(1, n + 1):
        t = k / n; rg.append(dict(d=dd(flare * t ** 1.4, 1.0), z=top - r + (bottom - top + r) * t, col=C['rock']))
    return solid(poly, ds, rg, top=dict(z=top, col=C['rockTop']), area=3.0)

def drape(poly, z0, seed, c=('grass', 'grassTop', 'grassLow'), thick=0.4, over=0.2, drip=(0.12, 0.6), lobe=(0.25, 0.5), every=1.9, ds=0.24, area=0.5):
    """윗면을 덮고 가장자리에서 도톰하게 흘러내리는 덮개"""
    R = Rnd(seed); base = poly.buffer(over, join_style='round'); L = base.exterior.length; lobes = []
    for i in range(int(L / every)):
        if R.chance(0.7): lobes.append(base.exterior.interpolate(R.u(0, L)).buffer(R.u(*lobe)))
    shape = rounded(shapely.unary_union([base] + lobes), 0.2); r = thick * 0.62; zt = z0 + thick; A, B, D = C[c[0]], C[c[1]], C[c[2]]
    def low(s, L, i): return z0 - (drip[0] + drip[1] * loop_noise(i['n'], max(3.0, L / 2.0), seed=seed + 5) ** 1.6)
    rg = [dict(d=d, z=z, col=B) for (d, z) in arc(r, 4, 0.0, zt)]
    rg += [dict(d=0.03, z=lambda s, L, i: (zt - r) * 0.45 + low(s, L, i) * 0.55, col=A), dict(d=0.0, z=lambda s, L, i: low(s, L, i) + 0.1, col=mixc(A, D, np.array(0.5))),
           dict(d=-0.07, z=low, col=D), dict(d=-0.3, z=lambda s, L, i: low(s, L, i) + 0.08, col=D * 0.85)]
    def zt_f(xy, dist): return zt + 0.12 * (1 - np.exp(-dist / 0.6)) + 0.1 * (fbm(np.concatenate([xy * 0.35, np.zeros((len(xy), 1)) + seed], 1), 2, 3) - 0.5)
    def ct(xy, dist):
        n = fbm(np.concatenate([xy * 0.16, np.zeros((len(xy), 1)) + 2], 1), 3, 8); return mixc(B, C['lush'] if c[0] == 'grass' else A, np.clip((n - 0.46) / 0.14, 0, 1) * 0.8)
    return solid(shape, ds, rg, top=dict(z=zt_f, col=ct, ease=0.4), area=area)

# ── 층 쌓기 ── (윗면 높이, 확정된 섬에서 그 층으로 칠 높이)
LV = [(0.75, 0.68), (1.9, 1.45), (2.8, 2.35), (4.1, 3.4), (5.7, 4.95), (7.0, 6.25), (8.9, 8.1), (10.2, 9.45), (11.9, 11.2), (13.6, 12.9), (16.6, 15.7)]
FACE = sg.box(-4.2, 9.0, 4.4, 15.0)
base = region(0.68, 3.0, 0.8, 3.0); sandp = shapely.unary_union([p.buffer(0.1) for p in region(0.12, 3.0, 0.8, 2.0)] + [p.buffer(1.0) for p in base] + [q.intersection(sg.box(-9.5, -6, 9.5, 6)).buffer(0) for q in [shapely.unary_union(base).buffer(2.6)]])
for q in getattr(sandp, 'geoms', [sandp]):
    q = rounded(sg.Polygon(q.exterior), 0.9)
    if q.area < 2: continue
    rg = [dict(d=0.0, z=0.42, col=C['sand']), dict(d=0.35, z=0.3, col=C['sand']), dict(d=0.7, z=0.12, col=C['wet']), dict(d=1.0, z=-0.2, col=C['wet'])]
    sand.merge(solid(q.buffer(-0.5), 0.35, rg, top=dict(z=lambda xy, d: 0.42 + 0.16 * (1 - np.exp(-d / 1.2)), col=C['sand'], ease=0.5), area=0.6))
geoms = lambda g: [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Polygon' and not q.is_empty]
sd = 10; Qs = [None] * len(LV); above = sg.Polygon(); led = [None] * len(LV)
for k in range(len(LV) - 1, -1, -1):      # 위층부터: 넓은 단만 남기고 좁은 턱은 윗벽에 붙여 큰 벽으로(기준 그림처럼 듬성듬성한 단)
    reg = shapely.unary_union(region(LV[k][1], 2.6 if k else 3.0, 0.45 if k else 0.8, 1.8)); w = 0.0 if k == 0 else 0.62 if k < 3 else 0.72
    ledge = reg.difference(above.buffer(0.1)); wide = shapely.unary_union([q for q in geoms(ledge.buffer(-w).buffer(w * 1.02)) if q.area > (4.2 if k > 2 else 3.0)])
    if k == len(LV) - 1: wide = reg
    cur = shapely.unary_union([above.buffer(0.02), wide.buffer(0.3).intersection(reg.buffer(0.05)), wide]).buffer(0.25).buffer(-0.25)
    Qs[k] = [rounded(sg.Polygon(q.exterior), 0.42) for q in geoms(cur) if q.area > 1.8]; led[k] = wide; above = shapely.unary_union(Qs[k])
for k, (top, th) in enumerate(LV):
    bottom = LV[k - 1][0] - 0.6 if k else 0.2; bottom = max(0.1, bottom if k < 2 else LV[k - 2][0] - 0.6)
    for q in Qs[k]:
        sd += 1; rock.merge(rock_solid(q, top, 0.2 if k == 0 else bottom, sd, r=0.15 if k == 0 else 0.35, relief=0.1 if k == 0 else 0.2, flare=0.06))
    gp = led[k].buffer(0.75).intersection(above_ := shapely.unary_union(Qs[k])) if k else shapely.unary_union(Qs[k])
    if k == 10: gp = above_.difference(FACE.buffer(0.4))      # 얼굴 앞에는 풀이 없음
    elif k >= 5: gp = gp.difference(sg.box(-1.5, 6, 1.6, 14.0))
    for w in geoms(gp.buffer(-0.3).buffer(0.3)):
        sd += 1
        if w.area > 2: grass.merge(drape(rounded(sg.Polygon(w.exterior), 0.35), top, sd, drip=(0.32, 0.75) if k else (0.12, 0.3)))

# ── 얼굴(기준 그림에서 잰 비율) ──
FY = 12.75                                                    # 얼굴 앞면
EY = 16.1; EX = 5.0
head = rounded(sg.box(-7.1, FY, 7.1, 19.6), 2.9)
rock.merge(rock_solid(head, 20.3, 12.2, 91, r=1.5, flare=0.1, relief=0.0, ds=0.3))
def ear(sx):
    p = sg.Point(sx * EX, EY).buffer(1.45, 32); prof = [(0.0, 23.7), (0.22, 23.1), (0.5, 22.2), (0.85, 21.1), (1.25, 19.8), (1.7, 18.4), (2.1, 17.0), (2.2, 16.2)]
    rg = [dict(d=d, z=z, col=C['rockTop']) for d, z in arc(0.5, 4, 0.0, 24.2)] + [dict(d=d, z=z, col=C['rock']) for d, z in prof]
    rock.merge(solid(p, 0.25, rg, top=dict(z=24.2, col=C['rockTop']), area=0.4))
    # 크림 덮개: 봉우리 모양을 따라 흘러내림
    def lowz(s, L, i): return 22.2 + 0.85 * (0.5 + 0.5 * np.sin(s / L * 2 * math.pi * 5 + sx * 1.3 + 0.8 * np.sin(s / L * 6.283 * 2))) - 0.5
    def dn_(t): return lambda s, L, i: 0.3 + np.interp(-(23.9 * (1 - t) + lowz(s, L, i) * t), [-q[1] for q in prof], [q[0] for q in prof])
    zz = lambda t: (lambda s, L, i: 23.9 * (1 - t) + lowz(s, L, i) * t)
    cr = [dict(d=d + 0.28, z=z, col=C['cream']) for d, z in arc(0.75, 5, 0.0, 24.62)] + [dict(d=dn_(t), z=zz(t), col=c) for t, c in ((0.25, C['cream']), (0.55, C['cream']), (0.85, mixc(C['cream'], C['creamLow'], np.array(.5))))]
    cr += [dict(d=lambda s, L, i: dn_(1.0)(s, L, i) - 0.08, z=lambda s, L, i: lowz(s, L, i) - 0.06, col=C['creamLow']), dict(d=lambda s, L, i: dn_(1.0)(s, L, i) - 0.42, z=lambda s, L, i: lowz(s, L, i) + 0.05, col=C['creamLow'] * 0.85)]
    cap.merge(solid(p, 0.16, cr, top=dict(z=lambda xy, d: 24.62 + 0.1 * (1 - np.exp(-d / 0.4)), col=C['cream'], ease=0.4), area=0.12))
cap = Geo(); ear(-1); ear(1)
grass.merge(drape(rounded(shapely.affinity.translate(shapely.affinity.scale(sg.Point(0, 0).buffer(1.0, 32), 2.9, 2.2), 0, 15.4), 0.4), 20.3, 77, drip=(0.3, 0.6), over=0.1))
stone = Geo(); dark = Geo(); face = Geo()
def col(g, c, lo=0.88, hi=1.08):
    z = g.verts()[:, 2]; t = (z - z.min()) / max(np.ptp(z), 1e-6); g.tint(lambda V, q: mixc(C[c] * lo, np.minimum(C[c] * hi, 1), t)); return g
for k, (r, h, z) in enumerate(((1.5, 0.3, 20.78), (1.25, 0.26, 21.04), (0.85, 0.2, 21.24))):   # 제단
    p = sg.Point(0, 15.4).buffer(r, 32); stone.merge(solid(p, 0.2, [dict(d=d, z=q, col=C['ruin']) for d, q in arc(0.1, 3, 0.0, z)] + [dict(d=0.02, z=z - h - 0.2, col=C['ruin'] * 0.85)], top=dict(z=z, col=C['ruin']), area=0.2))
# 눈 동굴: 어두운 아치 + 둥근 테
for sx in (-1, 1):
    w, h, x0, z0, y0 = 1.22, 1.75, sx * 3.45, 16.7, FY - 0.03
    arcp = [(x0 - w, z0)] + [(x0 - w * math.cos(a), z0 + h - w * 1.08 + w * 1.08 * math.sin(a)) for a in np.linspace(0, math.pi, 17)] + [(x0 + w, z0)]
    vs = [(x, y0 - 0.3, z) for x, z in arcp]; dark.add(np.array(vs), [tuple(range(len(vs)))], C['dark'])
    path = [(x0 - w - .05, y0 - 0.1, z0 - 0.05)] + [(x, y0 - 0.08, z) for x, z in arcp[1:-1]] + [(x0 + w + .05, y0 - 0.1, z0 - 0.05)]
    t = tube(path, [0.27] * len(path), 10); t = t[0] if isinstance(t, tuple) else t; t.tint(lambda V, q: np.broadcast_to(C['rock'], (len(V), 3))); rock.merge(t)
    t = tube([(x0 - w - .2, y0 - .14, z0 - .02), (x0, y0 - .2, z0 - .06), (x0 + w + .2, y0 - .14, z0 - .02)], [0.14, 0.17, 0.14], 10); t = t[0] if isinstance(t, tuple) else t; t.tint(lambda V, q: np.broadcast_to(C['rock'] * 1.1, (len(V), 3))); rock.merge(t)
for x, z, sx, sz, yy in ((-1.22, 15.75, 2.75, 2.25, 12.2), (1.22, 15.75, 2.75, 2.25, 12.2), (0, 16.85, 1.95, 1.5, 11.95)):   # 볼 두 개 + 코
    face.merge(col(pillow((sx, 2.4, sz), 2.25, 9, bump=0.015, seed=int(x * 9)), 'nose', 0.9, 1.1), T(x, yy, z))

# ── 유적 문 · 금빛 나무 ──
zc = 24.55
for sx in (-1, 1):
    for z, w, h in ((0.45, 1.0, 0.95), (1.4, 0.82, 1.15), (2.4, 0.98, 1.0)): stone.merge(col(pillow((w, 1.0, h), 6, 5, bump=0.02, seed=int(z * 9) + sx), 'ruin'), T(-EX + sx * 1.12, EY, zc + z))
stone.merge(col(pillow((3.75, 1.25, 0.85), 7, 7, bump=0.015, seed=3), 'ruin'), T(-EX, EY, zc + 3.3))
sph = pillow((2, 2, 2), 2.0, 4, bump=0.0); BV = sph.verts(); BF = sph.f
def blob(gg, c, r, cc, squash=0.92, seed=0):
    P = BV * (1 + 0.10 * (fbm(BV * 1.5 + seed * 3.1, 2, 3) - 0.5)[:, None]) * r * np.array([1, 1, squash]); t = np.clip(P[:, 2] / r * 0.5 + 0.5, 0, 1)
    gg.add(P + np.asarray(c), BF, mixc(cc * 0.78, np.minimum(cc * 1.1, 1), t))
leaf = Geo(); wood = Geo()
for dx, dy, dz, r in ((0, 0, 4.9, 1.75), (-1.75, 0.1, 3.7, 1.45), (1.75, 0, 3.75, 1.5), (-0.75, -0.9, 3.5, 1.35), (0.85, -0.9, 3.5, 1.35), (-1.0, 0.1, 4.7, 1.3), (1.05, 0.1, 4.75, 1.3), (0, 0.9, 4, 1.5)): blob(leaf, (EX + dx, EY + dy, zc + dz), r, C['gold'], seed=dx * 3)
def trunk(pts, rs):
    t = tube(pts, rs, 9); t = t[0] if isinstance(t, tuple) else t; t.tint(lambda V, q: np.broadcast_to(C['trunk'], (len(V), 3))); wood.merge(t)
trunk([(EX, EY, zc - 0.2), (EX, EY, zc + 0.5), (EX + 0.05, EY, zc + 1.5), (EX, EY, zc + 3.2)], [0.75, 0.48, 0.4, 0.42])
for s in (-1, 1): trunk([(EX, EY, zc + 1.4), (EX + s * 0.7, EY - 0.1, zc + 2.1), (EX + s * 1.3, EY, zc + 3.0)], [0.26, 0.22, 0.2])
put(rock, 'rock'); put(grass, 'grass'); put(sand, 'sand'); put(cap, 'cap'); put(stone, 'stone'); put(face, 'face'); put(dark, 'dark')

# ── 폭포: 얼굴 앞에서 해변까지, 실제 층을 따라 내려옴 ──
sb = clay.scene_bvh([o for o in objs if o['kind'] in ('rock', 'grass', 'sand')])
def ground(x, y):
    h = sb.ray_cast(Vector((x, y, 60)), dn); return h[0].z if h[0] is not None else -1.0
WX = 0.05; pr = []; y = 11.9; z = 15.4
while y > -3.6:
    g_ = max(ground(WX + o, y) for o in (-0.9, -0.45, 0, 0.45, 0.9)); z = min(z, max(g_, -0.12 if y < 0 else 0.02)); pr.append((y, z)); y -= 0.12
path = [(12.2, 15.6)]; foam = []
for (y, z) in pr:
    if path[-1][1] - z > 0.45:                                # 떨어지는 곳
        a, b = path[-1]; path += [(a - 0.28, b - 0.12), (a - 0.42, b - 0.5), (y - 0.42, z + 0.25)]; 
        if b - z > 1.1 and z < 3: foam.append((y - 0.5, z, min(1.0, 0.5 + (b - z) * 0.1)))
    elif y < path[-1][0] - 0.1: path.append((y, z + 0.14))
P = np.array(path); P[:, 1] = np.minimum.accumulate(P[:, 1]); wat = Geo(); vs = []; NW = 9
for k, (y, z) in enumerate(P):
    fade = np.clip((y + 1.0) / 6, 0, 1); hw = 0.85 + 0.75 * (1 - np.clip(y / 11.5, 0, 1)) + 0.7 * (1 - fade)
    for i in range(NW):
        u = i / (NW - 1) * 2 - 1; vs.append((WX + u * hw, y - 0.12 * (1 - u * u), z + 0.05 * (1 - u * u)))
wat.add(np.array(vs), [(k * NW + i, (k + 1) * NW + i, (k + 1) * NW + i + 1, k * NW + i + 1) for k in range(len(P) - 1) for i in range(NW - 1)], np.ones(3)); put(wat, 'water')
fo = Geo()
for y, z, r in foam:
    hw = 0.85 + 0.75 * (1 - np.clip(y / 11.5, 0, 1))
    for i in range(7): blob(fo, (WX + (i / 6 * 2 - 1) * hw * 1.05, y - 0.1 + rnd.u(-.12, .12), z + 0.12), r * rnd.u(0.5, 0.75), np.array([1., 1, 1]), 0.5, i)
put(fo, 'foam'); print('폭포 낙차', len(foam))

# ── 나무: 원래 나무 자리에서 골라(절반쯤) 조금 크게 ──
co = np.array([v.co[:] for v in src['Tree_trunk'].data.vertices]); F_ = [tuple(p.vertices) for p in src['Tree_trunk'].data.polygons]; par = list(range(len(co)))
def f_(a):
    while par[a] != a: par[a] = par[par[a]]; a = par[a]
    return a
for p in F_:
    for q in p[1:]: par[f_(q)] = f_(p[0])
dd = {}
for i in range(len(co)): dd.setdefault(f_(i), []).append(i)
spots = [tuple(co[ix][:, :2].mean(0)) for ix in dd.values()]; order = np.random.RandomState(3).permutation(len(spots)); kept = []; gb = clay.scene_bvh([o for o in objs if o['kind'] == 'grass'])
def cone(gg, x, y, z0, h, r, cc):
    for k, (a, b, w) in enumerate([(0.0, 0.5, 1.0), (0.27, 0.74, 0.8), (0.53, 1.0, 0.58)]):
        prof = [(0.3 * w, a + 0.03), (0.86 * w, a - 0.012), (1.0 * w, a + 0.03), (0.92 * w, a + 0.085), (0.5 * w, a + (b - a) * 0.58), (0.17 * w, b - 0.035), (0.02, b)]; N = 10; vs = []; cs = []
        for m, (rr, q) in enumerate(prof):
            for i in range(N): t = 2 * math.pi * (i + 0.5 * k) / N; vs.append((x + math.cos(t) * r * rr, y + math.sin(t) * r * rr, z0 + h * q)); cs.append(cc * (0.66 if m < 2 else 0.85 + 0.3 * q))
        gg.add(np.array(vs), [(j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i) for j in range(len(prof) - 1) for i in range(N)], np.minimum(np.array(cs), 1))
R = Rnd(21); nt = 0
for ix in order:
    x, y = spots[ix]; hit = gb.ray_cast(Vector((x, y, 60)), dn)
    if hit[0] is None or hit[1].z < 0.8: continue
    z = hit[0].z; low = z < 2.4
    if abs(x) < 2.6 and y < 14 or (z > 13 and abs(x) < 6.8): continue
    if any((x - a) ** 2 + (y - b) ** 2 < (1.62 if low else 1.5) ** 2 for a, b in kept): continue
    e = [gb.ray_cast(Vector((x + 0.6 * math.cos(t), y + 0.6 * math.sin(t), 60)), dn) for t in np.arange(0, 6.2, 1.57)]
    if any(q[0] is None or q[0].z < z - 0.4 for q in e): continue
    if R.chance(0.05 if low else 0.12): continue
    kept.append((x, y)); nt += 1; s = R.u(0.9, 1.2)
    if R.chance(0.52): cone(leaf, x, y, z + 0.32, 2.35 * s, 0.86 * s, C[R.pick(['pine', 'pine', 'pine2'])] * R.u(0.94, 1.06)); trunk([(x, y, z - 0.1), (x, y, z + 0.6)], [0.17, 0.14])
    else:
        cc = C[R.pick(['coral', 'coral', 'yellow', 'orange', 'creamT'])] * R.u(0.96, 1.04); trunk([(x, y, z - 0.1), (x + 0.03, y, z + 0.5), (x, y, z + 1.1)], [0.16, 0.12, 0.12]); a = R.u(0, 6.28)
        blob(leaf, (x, y, z + 1.75 * s), 0.66 * s, cc, seed=nt)
        for k in range(3): t = a + k * 2.09; blob(leaf, (x + math.cos(t) * 0.42 * s, y + math.sin(t) * 0.42 * s, z + 1.28 * s), 0.52 * s, cc, seed=nt + k)
print('나무', nt, '그루 / 원래', len(spots)); put(leaf, 'leaf'); put(wood, 'wood')
# 풀포기
tu = Geo()
for _ in range(900):
    x, y = R.u(-27, 27), R.u(-13, 17); h = gb.ray_cast(Vector((x, y, 60)), dn)
    if h[0] is None or h[1].z < 0.8 or not R.chance(0.3): continue
    for i in range(6):
        a, l = R.u(0, 6.28), R.u(0.35, 0.6); c = np.array([x, y, h[0].z - 0.03]); o_ = np.array([math.cos(a), math.sin(a), 0]); n_ = np.array([-o_[1], o_[0], 0]) * 0.05
        tu.add(np.array([c - n_, c + n_, c + o_ * l * .25 + [0, 0, l * .6] + n_ * .7, c + o_ * l * .25 + [0, 0, l * .6] - n_ * .7, c + o_ * l * .55 + [0, 0, l]]), [(0, 1, 2, 3), (3, 2, 4)], np.array([C['grassLow'], C['grassLow'], C['grass'], C['grass'], C['grassTop'] * 1.1]))
put(tu, 'grassblade')

from mathutils import Matrix
for o in objs: o.data.transform(Matrix.Translation((*SHIFT, 0)) @ Matrix.Scale(BIG * K, 4))

# ── 앞쪽 모래톱(고양이 무대). 좌표: x 오른쪽, y 뒤 ──
STAGE = dict(cx=0.0, cy=-6.55, rx=1.75, ry=0.62, h=0.15)
sg_ = Geo(); NR, NA = 26, 120; vs = [(STAGE['cx'], STAGE['cy'], STAGE['h'])]; 
def edge(t): return 1 + 0.07 * math.sin(3 * t + 1) + 0.05 * math.sin(5 * t + 2.2) + 0.025 * math.sin(9 * t)
for j in range(1, NR + 1):
    u = j / NR * 1.18
    for i in range(NA):
        t = 2 * math.pi * i / NA; x = STAGE['cx'] + math.cos(t) * STAGE['rx'] * edge(t) * u; y = STAGE['cy'] + math.sin(t) * STAGE['ry'] * edge(t) * u
        s = max(0.0, (u - 0.62) / 0.56); s = min(1, s); h = STAGE['h'] * (1 - s * s * (3 - 2 * s)) - 0.05 * s
        h += 0.010 * (fbm(np.array([[x * 3, y * 3, 0]]), 2, 4)[0] - 0.5) * 2 * (1 - s); vs.append((x, y, h))
fs = [(0, 1 + i, 1 + (i + 1) % NA) for i in range(NA)] + [(1 + (j - 1) * NA + i, 1 + j * NA + i, 1 + j * NA + (i + 1) % NA, 1 + (j - 1) * NA + (i + 1) % NA) for j in range(1, NR) for i in range(NA)]
vs = np.array(vs); wetk = np.clip(1 - (vs[:, 2] - SEA) / 0.045, 0, 1); sg_.add(vs, fs, mixc(C['sand'], C['wet'], wetk)); put(sg_, 'stage')
def tinted(b, col_):
    zz = b.verts()[:, 2]; k = (zz - zz.min()) / max(np.ptp(zz), 1e-6); b.tint(lambda V, c: mixc(C[col_] * 0.8, np.minimum(C[col_] * 1.12, 1), k)); return b
dec = Geo(); R = Rnd(5)
for x, y, s in ((-1.66, -6.42, .34), (-1.42, -6.2, .2), (-1.78, -6.72, .17), (1.72, -6.35, .3), (1.5, -6.16, .17), (1.2, -6.13, .1)):
    b = pillow((s, s * .85, s * .8), 2.7, 8, cuts=[((R.u(-1, 1), R.u(-1, 1), .6), .8, .7), ((R.u(-1, 1), -1, .3), .85, .7)], bump=.03, seed=int(s * 99)); dec.merge(tinted(b, 'rock'), T(x, y, .05 + s * .2) @ Rz(x * 5))
put(dec, 'stone')
grass = Geo()
def tuft(x, y, z, n, h):
    for i in range(n):
        a = R.u(0, 6.28); l = R.u(.35, .9) * h; H = h * R.u(.7, 1.1); w = h * .12; ox, oy = math.cos(a), math.sin(a); px, py = -oy, ox; P = []
        for t in (0, .4, .75, 1):
            c = np.array([x + ox * l * t * t * .8, y + oy * l * t * t * .8, z + H * t * (1 - .25 * t)]); ww = w * (1 - t) ** .7 + .001; P += [c - np.array([px, py, 0]) * ww, c + np.array([px, py, 0]) * ww]
        cs = [mixc(C['lush'] * .85, C['grassTop'] * 1.05, np.array(t)) for t in (0, 0, .4, .4, .75, .75, 1, 1)]
        fs = [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 7, 6)]; grass.add(np.array(P), fs, np.minimum(np.array(cs), 1))
for x, y, n, h in ((-1.5, -6.42, 12, .2), (-1.28, -6.22, 9, .13), (1.52, -6.3, 12, .19), (1.33, -6.24, 8, .12), (-.75, -6.12, 7, .1), (.8, -6.1, 6, .09)): tuft(x, y, .1, n, h)
put(grass, 'grassblade')

# ── 구석 그늘 → 내보내기 ──
sol = [o for o in objs if o['kind'] not in ('water', 'grassblade', 'foam')]
bvh = clay.scene_bvh(sol)
for o in objs:
    if o['kind'] in ('water', 'grassblade', 'foam'): continue
    clay.bake_ao([o], bvh, dist=0.3 if o['kind'] != 'leaf' else 0.18, rays=20 if o['kind'] != 'leaf' else 10)
# 물가까지 거리(0~MAX m)
from scipy.ndimage import distance_transform_edt as edt
from PIL import Image
BOX = [-5.2, -8.0, 8.8, 9.4]; PPM = 110; MAX = 1.0; W = int((BOX[2] - BOX[0]) * PPM); H = int((BOX[3] - BOX[1]) * PPM)
lb = clay.scene_bvh([o for o in objs if o['kind'] in ('rock', 'sand', 'stage', 'stone')]); land = np.zeros((H, W), bool); dn = Vector((0, 0, -1))
for j in range(H):
    for i in range(W):
        h = lb.ray_cast(Vector((BOX[0] + (i + .5) / PPM, BOX[1] + (j + .5) / PPM, 9)), dn, 20); land[j, i] = h[0] is not None and h[0].z > SEA
Image.fromarray((np.clip(edt(~land) / PPM / MAX, 0, 1) * 255).astype(np.uint8)[::-1]).save(os.path.join(OUT, 'title-shore.png'))
kinds = {}
for o in objs: kinds.setdefault(o['kind'], []).append(o)
bpy.ops.object.select_all(action='DESELECT'); keep = []
for k, L in kinds.items():
    for o in L: o.select_set(True)
    bpy.context.view_layer.objects.active = L[0]
    if len(L) > 1: bpy.ops.object.join()
    L[0].name = 'K_' + k; keep.append(L[0]); bpy.ops.object.select_all(action='DESELECT')
for o in keep: o.select_set(True)
glb = '/tmp/title-raw.glb'      # 다음: npx @gltf-transform/cli@4 quantize 로 줄여 public/title/title-island.glb
bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_yup=True, export_apply=False, export_normals=True, export_texcoords=False,
                          export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True,
                          export_animations=False, export_cameras=False, export_lights=False, export_extras=False)
json.dump(dict(sea_z=SEA, shore=dict(box=BOX, max=MAX, file='title-shore.png'), stage=STAGE), open(os.path.join(OUT, 'title-island.json'), 'w'), indent=1)
print('glb %.2f MB' % (os.path.getsize(glb) / 1e6), {k: len(L[0].data.polygons) for k, L in kinds.items()})
