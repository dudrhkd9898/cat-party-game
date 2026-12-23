# 바다 뗏목의 통나무·밧줄(2026-12-24, 사용자: "뗏목 내가 만들어준 통나무랑 밧줄로 다시 만들어줘"): art/raft/raft-parts-user-2026-12-22.blend 의 통나무 둘과 밧줄 단면을 그대로 써서, 타이틀 뗏목(tools/title/make_raft.py)과 같은 방식으로 엮는 조각을 만듦.
# 게임은 통나무가 칸마다 씹히므로 조각으로 나눔: 통나무(길이는 게임이 가운데만 늘리고 줄임, 끝 모양 그대로) · 밧줄 한 칸(통나무를 넘어 사이로 파고듦, 이웃 칸과 꼬임이 이어짐) · 틈마다 받침목을 감는 고리.
# 실행: python3 make_raft_logs.py → public/props/raftlogs.glb · art/raft/raft-sea.blend(다 엮은 모습)
import os, sys, math, numpy as np, bpy
from scipy.spatial import ConvexHull
import shapely, shapely.geometry as sg
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..')); sys.path.insert(0, HERE)
from clay import lin
CELL = .2; S = CELL / .44; RK = .24 * S; RR = .189 * RK; LEN = 2.2; COLS = 15; BEAM_Y = (-.85, 0., .85); TOP = .006      # 통나무 간격 0.44(원본) = 한 칸 0.2m. 윗면 높이 = 갑판(0)
bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT, 'art', 'raft', 'raft-parts-user-2026-12-22.blend')); D = bpy.data
def part(n):
    m = D.objects[n].data; v = np.array([q.co[:] for q in m.vertices]); v[:, :2] -= (v[:, :2].max(0) + v[:, :2].min(0)) / 2; v *= S; v[:, 2] += TOP - v[:, 2].max(); return v, [list(p.vertices) for p in m.polygons]
A, B = part('Cube'), part('Cube.001'); prof = np.array([q.co[:2] for q in D.objects['Circle'].data.vertices]); par = list(range(54)); E = [tuple(e.vertices) for e in D.objects['Circle'].data.edges]
def fnd(a):
    while par[a] != a: a = par[a]
    return a
for a, b in E: par[fnd(a)] = fnd(b)
G = {}; [G.setdefault(fnd(i), []).append(i) for i in range(54)]; STR = []      # 밧줄 가닥 셋: 원본 단면에서 가닥마다 여섯 점
for g in G.values(): c = prof[g].mean(0); g.sort(key=lambda i: math.atan2(*(prof[i] - c)[::-1])); STR.append((c + (prof[g[::3]] - c) * 1.06) * RK)
PITCH = 1.2 * RK
def section(P, axis, at):
    v, F = P; k = [i for i in range(3) if i != axis]; out = []
    for p in F:
        for a, b in zip(p, p[1:] + p[:1]):
            a, b = v[a], v[b]
            if (a[axis] - at) * (b[axis] - at) <= 0 and abs(a[axis] - b[axis]) > 1e-7: out.append((a + (b - a) * (at - a[axis]) / (b[axis] - a[axis]))[k])
    out = np.array(out); return sg.Polygon(out[ConvexHull(out).vertices])
def sweep(P, turns, closed=False):
    """길 P 를 따라 세 가닥 밧줄. turns = 처음부터 끝까지 도는 바퀴"""
    P = np.array(P, float); n = len(P); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); u = np.cross(T[0], [0, 0, 1.]) if abs(T[0][2]) < .9 else np.cross(T[0], [0, 1., 0]); u /= np.linalg.norm(u); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; s /= s[-1]; V = []; F = []; N = []
    U = []
    for t in T: u = u - t * (u @ t); u /= np.linalg.norm(u); U.append(u)
    U = np.array(U); W = np.cross(T, U); a = 2 * math.pi * turns * s
    for st in STR:
        k = len(V) * n * 6 if False else sum(len(x) for x in V); c = st.mean(0); r = []; nr = []
        for q in st: x = q[0] * np.cos(a) - q[1] * np.sin(a); y = q[0] * np.sin(a) + q[1] * np.cos(a); e = q - c; ex = e[0] * np.cos(a) - e[1] * np.sin(a); ey = e[0] * np.sin(a) + e[1] * np.cos(a); r.append(P + U * x[:, None] + W * y[:, None]); nr.append(U * ex[:, None] + W * ey[:, None])
        r = np.stack(r, 1); nr = np.stack(nr, 1); m = len(st); V.append(r.reshape(-1, 3)); N.append(nr.reshape(-1, 3)); F += [[k + i * m + j, k + i * m + (j + 1) % m, k + (i + 1) * m + (j + 1) % m, k + (i + 1) * m + j] for i in range(n - 1) for j in range(m)]
        F += [[k + j for j in range(m)][::-1], [k + (n - 1) * m + j for j in range(m)]]
    V = np.concatenate(V); N = np.concatenate(N); N /= np.linalg.norm(N, axis=1, keepdims=True); c = V[F[0]]; return V, ([f[::-1] for f in F] if np.cross(c[1] - c[0], c[2] - c[0]) @ N[F[0][0]] < 0 else F), N
def resample(L, step): L = np.array(L); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; n = max(6, int(round(d[-1] / step))); t = np.linspace(0, d[-1], n + 1); return np.stack([np.interp(t, d, L[:, i]) for i in range(L.shape[1])], 1)
def smooth(L, k=2):
    for _ in range(k): M = L.copy(); M[1:-1] = L[1:-1] * .5 + (L[:-2] + L[2:]) * .25; L = M
    return L
beamtop = min(section(A, 0, 0.).bounds[1], section(B, 0, 0.).bounds[1]) + .012; bv = B[0].copy(); bv[:, 2] += beamtop - bv[:, 2].max(); beam = (bv, B[1]); OBJ = {}
secs = {n: section(p, 0, 0.) for n, p in (('A', A), ('B', B))}; dip = None
for n, p in secs.items():      # 한 칸의 밧줄: 이웃 통나무와 만나는 어깨에서 내려앉았다가 등을 넘음
    three = shapely.unary_union([shapely.affinity.translate(q, dx) for q, dx in ((p, 0), (secs['B' if n == 'A' else 'A'], -CELL), (secs['B' if n == 'A' else 'A'], CELL))]); w = shapely.unary_union([q.buffer(RR * .86) for q in (three.geoms if hasattr(three, 'geoms') else [three])] + [sg.box(-CELL, -.2, CELL, -.09)])
    xs = np.linspace(-CELL / 2, CELL / 2, 61); z = np.array([w.intersection(sg.LineString([(x, -.19), (x, .2)])).bounds[3] for x in xs]); dip = (z[0] + z[-1]) / 2 if dip is None else dip; z += np.interp(xs, [-CELL / 2, 0, CELL / 2], [dip - z[0], 0, dip - z[-1]]); L = resample(smooth(np.stack([xs, xs * 0, z], 1), 4), .0112); OBJ['Rope' + n] = (sweep(L, 5 / 3), '#e6cf9f')
b = section(beam, 0, 0.); h = sg.MultiPolygon([b, sg.Point(0, dip - RR * 2.6).buffer(.07 * S)]).convex_hull.buffer(RR * .9); xy = np.array(h.exterior.coords)[:-1]; i = np.argmin(xy[:, 1]); xy = np.roll(xy, -i, 0); L = resample(np.stack([xy[:, 0] * 0, xy[:, 0], xy[:, 1]], 1), .004); L = L[L[:, 2] > -.215]; L = resample(smooth(L, 6), .0125); OBJ['RopeGap'] = (sweep(L, round(np.linalg.norm(np.diff(L, axis=0), axis=1).sum() / PITCH * 3) / 3), '#dcc390')
print('받침목 윗면', round(beamtop, 3), '아랫면', round(bv[:, 2].min(), 3), '통나무 아랫면', A[0][:, 2].min().round(3), B[0][:, 2].min().round(3), '밧줄 내려앉은 높이', round(dip, 3), '밧줄 굵기', round(RR * 2, 3))
bpy.ops.wm.read_factory_settings(use_empty=True); D = bpy.data
def obj(name, v, F, side, end=None, n=None, ao=None, smooth_=True):
    me = D.meshes.new(name); me.from_pydata(np.asarray(v).tolist(), [], F); me.polygons.foreach_set('use_smooth', [True] * len(F)); a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); C = np.zeros((len(me.loops), 4), 'f4')
    for p in me.polygons:
        e = end is not None and abs(p.normal[0]) > .8
        for l, i in zip(p.loop_indices, p.vertices): C[l] = (*(lin(end) if e else lin(side)), 1 if ao is None else ao(v[i]))
        if e: p.use_smooth = False
    a.data.foreach_set('color', C.ravel()); me.color_attributes.active_color = a
    if n is not None: me.normals_split_custom_set_from_vertices(np.asarray(n).tolist())
    elif end is not None: me.set_sharp_from_angle(angle=math.radians(38))
    o = D.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
shade = lambda q: float(np.clip(1.02 + q[2] / .075 * .42, .42, 1)); parts = [obj('Log' + n, *p, '#ffffff', '#ffe2bd', ao=shade) for n, p in (('A', A), ('B', B))] + [obj('Beam', *beam, '#9c6f50', '#d6b083', ao=lambda q: .72)] + [obj(k, v, F, c, n=n, ao=lambda q: float(np.clip(1.0 + q[2] / .10 * .5, .45, 1))) for k, ((v, F, n), c) in OBJ.items()]
[o.select_set(True) for o in parts]; out = os.path.join(ROOT, 'pixel-quilt', 'public', 'props', 'raftlogs.glb'); bpy.ops.export_scene.gltf(filepath=out, use_selection=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_materials='NONE', export_normals=True); print({o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}, os.path.getsize(out) // 1024, 'KB')
# 다 엮은 모습(보고 고칠 수 있는 블렌더 파일)
mt = D.materials.new('clay'); mt.use_nodes = True; q = mt.node_tree.nodes.new('ShaderNodeVertexColor'); q.layer_name = 'Col'; mt.node_tree.links.new(q.outputs[0], mt.node_tree.nodes['Principled BSDF'].inputs[0]); W = ['#b58560', '#c4966f', '#aa7955', '#bc8c66', '#b07f5b', '#c89b75', '#ad7c58']; P = {o.name: o for o in parts}; [o.data.materials.append(mt) for o in parts]
def stretch(v, L): h = np.abs(v[:, 0]).max(); e = .012; k = (L / 2 - e) / (h - e); x = v[:, 0]; return np.c_[np.where(np.abs(x) > h - e, x + np.sign(x) * (L / 2 - h), x * k), v[:, 1:]]
for c in range(COLS):
    v, F = (A, B)[c % 2]; v = stretch(v, LEN); f = 1 if c % 4 < 2 else -1; v = np.stack([-v[:, 1] * f, v[:, 0] * f, v[:, 2]], 1); o = obj(f'Log_{c:02d}', v, F, W[c * 3 % 7], ao=lambda q: 1.); o.location.x = (c - 7) * CELL; o.data.materials.append(mt)
    for p in o.data.polygons:
        if abs(p.normal[1]) > .8:
            for l in p.loop_indices: o.data.color_attributes['Col'].data[l].color = (*lin('#e8c99a'), 1)
    for j, y in enumerate(BEAM_Y):
        r = P['Rope' + 'AB'[c % 2]].copy(); r.name = f'Rope_{c:02d}_{j}'; r.location = ((c - 7) * CELL, y, 0); bpy.context.scene.collection.objects.link(r)
        if c < COLS - 1: r = P['RopeGap'].copy(); r.name = f'Ring_{c:02d}_{j}'; r.location = ((c - 6.5) * CELL, y, 0); bpy.context.scene.collection.objects.link(r)
for j, y in enumerate(BEAM_Y): o = obj(f'Beam_{j}', stretch(beam[0], COLS * CELL + .16), beam[1], '#9c6f50', '#d6b083', ao=lambda q: 1.); o.location.y = y; o.data.materials.append(mt)
[D.objects.remove(o) for o in parts]; bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'art', 'raft', 'raft-sea.blend'), compress=True)
