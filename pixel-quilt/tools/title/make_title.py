# -*- coding: utf-8 -*-
"""타이틀 화면용 냥봉섬 (2026-12-22 초안)
확정된 섬(art/island/surface_v1.blend: 홈을 넣기 전 원래 지형 + 확정 얼굴)을 읽기만 하고, 타이틀에서 볼 모델로 내보낸다.
 · 크기 1/10 (섬 폭 약 8m) · 땅은 기울기·높이로 색을 나눔 · 나무는 자리·크기만 가져와 둥글게 다시 빚음
 · 앞쪽에 고양이들이 내려설 모래톱을 새로 놓음(타이틀에만 있는 무대)
실행: python3 make_title.py → public/title/title-island.glb · .json · -shore.png
"""
import os, sys, math, json
import numpy as np
import bpy, bmesh
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(HERE, '..', 'maps'))
import clay
from clay import Geo, lin, mixc, fbm, pillow, rock_poly, tube, Rnd, T, Rz, Rx, S
OUT = os.path.join(ROOT, 'pixel-quilt', 'public', 'title'); os.makedirs(OUT, exist_ok=True)
K = 0.1; SEA = 0.012; BIG = 1.42; SHIFT = (1.75, 4.6)      # 다 만든 섬을 BIG 배 키우고 오른쪽·뒤로 옮김(왼쪽은 로고 자리)
PAL = dict(rock='#e2b893', rock2='#cb9a78', rockTop='#f3d3a9', grass='#a9c95a', lush='#7fb24c', dry='#cfc862', sand='#f7e2ab', wet='#dcbd86',
           pine='#4f9a6b', pine2='#3c8463', orange='#f0934a', yellow='#f7c04f', trunk='#8d5f48', gold='#ffc23d', ruin='#efe2c9', nose='#f7c9ae', dark='#4a3148')
C = {k: lin(v) for k, v in PAL.items()}

bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT, 'art', 'island', 'surface_v1.blend'))
# 코·입 바위(확정본 10차의 RockProps)는 이 파일에 없어서 가져옴
with bpy.data.libraries.load(os.path.join(ROOT, 'art', 'island', 'nyangbong_island_blockout_v10.blend')) as (a_, b_): b_.objects = ['RockProps']
src = {o.name: o for o in bpy.data.objects if o.type == 'MESH'}
def mesh_np(name):
    o = src[name]; M = np.array(o.matrix_world); co = np.array([v.co[:] for v in o.data.vertices]) @ M[:3, :3].T + M[:3, 3]
    return co, [tuple(p.vertices) for p in o.data.polygons]
def parts(name):
    """떨어진 덩어리마다 점 묶음"""
    co, F = mesh_np(name); par = list(range(len(co)))
    def f(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for p in F:
        for q in p[1:]: par[f(q)] = f(p[0])
    d = {}
    for i in range(len(co)): d.setdefault(f(i), []).append(i)
    return [co[ix] for ix in d.values()]
objs = []
coll = bpy.data.collections.new('Title'); bpy.context.scene.collection.children.link(coll); mat = clay.clay_material()
def put(g, kind, **kw):
    o = g.to_object('K_' + kind, coll, mat, kind=kind, **kw); objs.append(o); return o

# ── 땅 ──
co, F = mesh_np('Island'); fr = np.array([a.value for a in src['Island'].data.attributes['fresh'].data])
V = co * K; tri = []
g = Geo(); fcol = []; up = []
for p in F:
    n = np.zeros(3); a = V[p[0]]
    for i in range(1, len(p) - 1): n += np.cross(V[p[i]] - a, V[p[i + 1]] - a)
    n /= max(np.linalg.norm(n), 1e-12); up.append(n[2])
up = np.array(up); cen = np.array([co[list(p)].mean(0) for p in F]); d = np.array([fr[list(p)].mean() for p in F])
nz = fbm(cen * 0.11, 3, 5); nz2 = fbm(cen * np.array([0.10, 0.10, 0.75]), 2, 9)
rock = up < 0.70
cr = mixc(C['rock2'], C['rock'], np.clip((nz2 - 0.32) / 0.3, 0, 1)); cr = mixc(cr, C['rockTop'], np.clip((up - 0.25) / 0.45, 0, 1) * 0.7)
cr = mixc(cr, C['rockTop'], np.clip((cen[:, 2] - 14) / 12, 0, 1) * 0.45)
cg = mixc(C['grass'], C['dry'], np.clip((nz - 0.5) / 0.12, 0, 1) * 0.75); cg = mixc(cg, C['lush'], np.clip(1 - d / 6.5, 0, 1))
z = cen[:, 2] + (nz - 0.5) * 0.7
cg = np.where((z < 1.0)[:, None], C['sand'], cg); cg = np.where((cen[:, 2] < 0.28)[:, None], C['wet'], cg)
fc = np.where(rock[:, None], cr, cg)
g.add(V, F, None, fc)
o = put(g, 'island')
bm = bmesh.new(); bm.from_mesh(o.data)      # 바위와 풀이 만나는 모서리는 또렷하게, 나머지는 매끈하게
bm.faces.ensure_lookup_table()
for e in bm.edges:
    if len(e.link_faces) == 2: e.smooth = bool(rock[e.link_faces[0].index] == rock[e.link_faces[1].index]) and e.calc_face_angle(0) < math.radians(50)
bm.to_mesh(o.data); bm.free()

# ── 나무 ── 원래 자리·크기에 둥근 모양으로
rnd = Rnd(11) ; sph = pillow((2, 2, 2), 2.0, 3, bump=0.0); BV = sph.verts(); BF = sph.f
def blob(gg, c, r, col, squash=0.92, seed=0):
    P = BV * (1 + 0.16 * (fbm(BV * 1.7 + seed * 3.1, 2, 3) - 0.5)[:, None]) * r * np.array([1, 1, squash])
    t = np.clip(P[:, 2] / r * 0.5 + 0.5, 0, 1); gg.add(P + c, BF, mixc(col * 0.72, np.minimum(col * 1.12, 1), t))
def cone(gg, x, y, z0, z1, r, col):
    """둥글린 세 층 침엽수"""
    prof = []; H = z1 - z0
    for k, (a, b, w) in enumerate([(0.0, 0.52, 1.0), (0.30, 0.76, 0.78), (0.56, 1.0, 0.54)]):
        prof = [(0.35 * w, a + 0.02), (0.86 * w, a - 0.015), (1.0 * w, a + 0.02), (0.93 * w, a + 0.07), (0.52 * w, a + (b - a) * 0.55), (0.16 * w, b - 0.03), (0.02, b)]
        N = 8; vs = []; cs = []
        for (rr, h) in prof:
            for i in range(N): t = 2 * math.pi * (i + 0.5 * k) / N; vs.append((x + math.cos(t) * r * rr, y + math.sin(t) * r * rr, z0 + H * h)); cs.append(mixc(col * 0.7, np.minimum(col * 1.15, 1), np.array(h)))
        fs = [(j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i) for j in range(len(prof) - 1) for i in range(N)]
        gg.add(np.array(vs), fs, np.array(cs).reshape(-1, 3))
leaf = Geo(); n = 0
for name, col in (('Tree_pine', 'pine'), ('Tree_pine2', 'pine2')):
    cone_parts = parts(name); tops = {}
    for P in cone_parts:                                   # 같은 나무의 층(가운데가 같은 것)을 하나로
        key = tuple(np.round(((P.max(0) + P.min(0)) / 2)[:2], 1)); tops.setdefault(key, []).append(P)
    for P in tops.values():
        P = np.concatenate(P) * K; a, b = P.min(0), P.max(0); c = (a + b) / 2
        cone(leaf, c[0], c[1], a[2], b[2] * 1.0 + 0.02, max(b[0] - a[0], b[1] - a[1]) / 2 * 1.08, C[col] * rnd.u(0.92, 1.08)); n += 1
for name, col in (('Tree_orange2', 'orange'), ('Tree_yellow', 'yellow')):
    for P in parts(name):
        P = P * K; a, b = P.min(0), P.max(0); blob(leaf, (a + b) / 2, (b - a).mean() / 2 * 1.12, C[col] * rnd.u(0.93, 1.05), seed=n); n += 1
print('나무 덩어리', n, '점', leaf.n)
tg = Geo(); co, F = mesh_np('Tree_trunk'); tg.add(co * K, F, C['trunk']); put(tg, 'wood')
# 오른쪽 귀의 큰 금빛 나무
P = np.concatenate(parts('BigTreeLeaves')) * K; a, b = P.min(0), P.max(0); c = (a + b) / 2
wp = mesh_np('Wood')[0] * K; wb = wp[:, 2].min(); wc = (wp.max(0) + wp.min(0)) / 2
big = Geo()
for dx, dy, dz, r in ((0, 0, .11, .155), (-.17, .02, .03, .125), (.17, -.01, .04, .13), (-.07, -.1, .0, .11), (.09, -.1, -.01, .11), (-.09, .02, .17, .1), (.1, .03, .16, .105)):
    blob(leaf, np.array([wc[0] + dx, wc[1] + dy, wb + 0.27 + dz]), r, C['gold'], seed=dx * 90)
tr = tube([(wc[0] + .02, wc[1], wb - .03), (wc[0] - .015, wc[1], wb + .1), (wc[0], wc[1], wb + .3)], [.055, .034, .04], 10); tr = tr[0] if isinstance(tr, tuple) else tr
tr.tint(lambda V, c: np.broadcast_to(C['trunk'], (len(V), 3))); put(tr, 'wood')
put(leaf, 'leaf')

# ── 얼굴(눈 동굴·코), 물길, 왼쪽 귀의 유적 문 ──
co, F = mesh_np('FaceHoles'); q = Geo(); q.add(co * K, F, C['dark']); put(q, 'dark')
q = Geo(); arch = None
for P in parts('Stone'):
    print('돌 덩어리', len(P), P.min(0).round(1), P.max(0).round(1))
co, F = mesh_np('Waterfall'); wg = Geo(); wg.add(co * K, F, lin('#c9f1f4')); put(wg, 'water')
RP = [P * K for P in parts('Stone')]
top = [P for P in RP if P[:, 2].mean() > 2.2]
if top:
    A = np.concatenate(top); cx, cy = (A[:, 0].max() + A[:, 0].min()) / 2, (A[:, 1].max() + A[:, 1].min()) / 2; z0 = A[:, 2].min()
    for sx in (-1, 1):
        for k in range(3):
            b = pillow((.095, .1, .098), 5, 5, bump=.03, seed=k + sx); b.tint(lambda V, c: np.broadcast_to(C['ruin'], (len(V), 3))); q.merge(b, T(cx + sx * .1, cy, z0 + .04 + k * .092))
    b = pillow((.36, .12, .085), 5, 6, bump=.03, seed=8); b.tint(lambda V, c: np.broadcast_to(C['ruin'], (len(V), 3))); q.merge(b, T(cx, cy, z0 + .33))
for P in RP:
    if P[:, 2].mean() > 2.2: continue
    s = P.max(0) - P.min(0); m = (P.max(0) + P.min(0)) / 2
    b = pillow(tuple(s * 1.05), 2.4, 7, bump=.02); b.tint(lambda V, c: np.broadcast_to(C['ruin'], (len(V), 3))); q.merge(b, T(*m))
for k, P in enumerate(parts('RockProps')):
    P = P * K; d_ = P.max(0) - P.min(0); m = (P.max(0) + P.min(0)) / 2; face = m[2] > 1.5; print('바위', k, (m / K).round(1), (d_ / K).round(1))
    b = pillow(tuple(d_ * (1.12 if face else 1.0)), 2.5, 8, bump=.03, seed=k); zz = b.verts()[:, 2]; t = (zz - zz.min()) / np.ptp(zz); c0 = C['nose'] if face else C['rock']
    b.tint(lambda V, c: mixc(c0 * .85, np.minimum(c0 * 1.1, 1), t)); q.merge(b, T(*m))
put(q, 'stone')

from mathutils import Matrix
for o in objs: o.data.transform(Matrix.Translation((*SHIFT, 0)) @ Matrix.Scale(BIG, 4))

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
vs = np.array(vs); wetk = np.clip(1 - (vs[:, 2] - SEA) / 0.045, 0, 1); sg_.add(vs, fs, mixc(C['sand'], C['wet'], wetk)); put(sg_, 'sand')
def tinted(b, col):
    zz = b.verts()[:, 2]; k = (zz - zz.min()) / max(np.ptp(zz), 1e-6); b.tint(lambda V, c: mixc(C[col] * 0.8, np.minimum(C[col] * 1.12, 1), k)); return b
dec = Geo(); R = Rnd(5)
for x, y, s in ((-1.66, -6.42, .34), (-1.42, -6.2, .2), (-1.78, -6.72, .17), (1.72, -6.35, .3), (1.5, -6.16, .17), (1.2, -6.13, .1)):
    b, _ = rock_poly((s, s * .85, s * .8), R); dec.merge(tinted(b, 'rock'), T(x, y, .05 + s * .2) @ Rz(x * 5))
put(dec, 'stone')
grass = Geo()
def tuft(x, y, z, n, h):
    for i in range(n):
        a = R.u(0, 6.28); l = R.u(.35, .9) * h; H = h * R.u(.7, 1.1); w = h * .12; ox, oy = math.cos(a), math.sin(a); px, py = -oy, ox; P = []
        for t in (0, .4, .75, 1):
            c = np.array([x + ox * l * t * t * .8, y + oy * l * t * t * .8, z + H * t * (1 - .25 * t)]); ww = w * (1 - t) ** .7 + .001; P += [c - np.array([px, py, 0]) * ww, c + np.array([px, py, 0]) * ww]
        cs = [mixc(C['lush'] * .8, C['grass'] * 1.1, np.array(t)) for t in (0, 0, .4, .4, .75, .75, 1, 1)]
        fs = [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 7, 6)]; grass.add(np.array(P), fs, np.minimum(np.array(cs), 1))
for x, y, n, h in ((-1.5, -6.42, 12, .2), (-1.28, -6.22, 9, .13), (1.52, -6.3, 12, .19), (1.33, -6.24, 8, .12), (-.75, -6.12, 7, .1), (.8, -6.1, 6, .09)): tuft(x, y, .1, n, h)
put(grass, 'grassblade')

# ── 구석 그늘 → 내보내기 ──
sol = [o for o in objs if o['kind'] not in ('water', 'grassblade')]
bvh = clay.scene_bvh(sol)
for o in objs:
    if o['kind'] in ('water', 'grassblade'): continue
    clay.bake_ao([o], bvh, dist=0.32 if o['kind'] != 'leaf' else 0.2, rays=20 if o['kind'] != 'leaf' else 10)
# 물가까지 거리(0~MAX m)
from scipy.ndimage import distance_transform_edt as edt
from PIL import Image
BOX = [-5.2, -8.0, 8.8, 9.4]; PPM = 110; MAX = 1.0; W = int((BOX[2] - BOX[0]) * PPM); H = int((BOX[3] - BOX[1]) * PPM)
lb = clay.scene_bvh([o for o in objs if o['kind'] in ('island', 'sand', 'stone')]); land = np.zeros((H, W), bool); dn = Vector((0, 0, -1))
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
