# -*- coding: utf-8 -*-
"""타이틀 뗏목 (2026-12-22). 사용자가 만든 통나무·밧줄(art/raft/raft-parts-user-2026-12-22.blend)을 그대로 써서
art/raft/raft-ref-gemini.png 처럼 엮음: 밧줄이 통나무를 하나씩 넘고 사이로 파고듦 + 아래에 수직 받침목 + 틈마다 받침목을 감는 고리.
실행: python3 make_raft.py → art/raft/raft.blend(밧줄은 Screw + Curve 모디파이어 그대로라 고칠 수 있음), /tmp/raft-raw.glb, public/title/raft.json
"""
import os, sys, math, json
import numpy as np, bpy, bmesh, shapely, shapely.geometry as sg
from scipy.spatial import ConvexHull
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..')); sys.path.insert(0, os.path.join(HERE, '..', 'maps'))
import clay
from clay import lin
V = os.environ.get('V', 'front')      # front = 통나무 끝이 화면 앞(기준 그림처럼 끝과 밧줄이 보임) / side = 가로로 눕힘
N, LEN, GAP, BX = (7, 6.0, 0.44, 2.2) if V == 'side' else (13, 3.7, 0.44, 1.32)          # 통나무 수, 길이, 간격, 받침목 자리(±)
RK = 0.24; RR = 0.189 * RK                    # 밧줄 굵기(원본 배율 0.134 → 조금 굵게)와 반지름
SCALE = 0.43                                   # 타이틀 장면에서의 크기
bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT, 'art', 'raft', 'raft-parts-user-2026-12-22.blend'))
D = bpy.data; sc = bpy.context.scene; A, B, R0 = D.objects['Cube'], D.objects['Cube.001'], D.objects['Circle']
coll = D.collections.new('Raft'); sc.collection.children.link(coll); cu_coll = D.collections.new('Rope_paths'); sc.collection.children.link(cu_coll)
clay_mat = clay.clay_material(); rs = np.random.RandomState(5)
def base(src):
    c = np.array([v.co[:] for v in src.data.vertices]); c[:, 1] -= (c[:, 1].max() + c[:, 1].min()) / 2; c[:, 0] -= (c[:, 0].max() + c[:, 0].min()) / 2; return c
BA, BB = base(A), base(B)
def paint(o, col, end):
    """옆면 = 나무색, 잘린 끝 = 밝은 크림색"""
    me = o.data; me.materials.clear(); me.materials.append(clay_mat)
    for a in list(me.color_attributes): me.color_attributes.remove(a)
    at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); ax = max(range(3), key=lambda k: o.dimensions[k] if False else np.ptp([v.co[k] for v in me.vertices]))
    for p in me.polygons:
        cc = end if abs(p.normal[ax]) > 0.8 else col
        for l in p.loop_indices: at.data[l].color = (*cc, 1)
    me.color_attributes.active_color = at; me.color_attributes.render_color_index = 0
def log(name, src, bc, length, flip=1):
    o = src.copy(); o.data = src.data.copy(); o.name = name; o.modifiers.clear(); coll.objects.link(o)
    c = bc.copy(); c[:, 0] *= flip; half = np.abs(c[:, 0]).max(); ex = length / 2 - half; u = np.clip(np.abs(c[:, 0]) / (half * 0.75), 0, 1); c[:, 0] += np.sign(c[:, 0]) * ex * u      # 가운데만 늘림(끝 모양은 그대로)
    o.data.vertices.foreach_set('co', c.ravel());
    if flip < 0: o.data.flip_normals()
    o.location = (0, 0, 0); o.scale = (1, 1, 1); o.data.update(); return o
wood = ['#b58560', '#c4966f', '#aa7955', '#bc8c66', '#b07f5b', '#c89b75', '#ad7c58']; logs = []
for i in range(N):
    o = log('Log_%d' % (i + 1), (A, B)[i % 2], (BA, BB)[i % 2], LEN + rs.uniform(-0.22, 0.12), 1 if i % 4 < 2 else -1)
    o.location = (rs.uniform(-0.07, 0.07), (i - (N - 1) / 2) * GAP, rs.uniform(-0.012, 0.012)); paint(o, lin(wood[(i * 3) % 7]), lin('#e8c99a')); logs.append(o)
beams = []
for s in (-1, 1):
    o = log('Beam_%s' % ('L' if s < 0 else 'R'), B, BB, N * GAP + 0.34, s)
    M = np.array([v.co[:] for v in o.data.vertices]); M = np.stack([-M[:, 1], M[:, 0], M[:, 2]], 1); o.data.vertices.foreach_set('co', M.ravel()); o.data.update()
    o.location = (s * BX, 0, -0.272); paint(o, lin('#9c6f50'), lin('#d6b083')); beams.append(o)
bpy.context.view_layer.update()
def section(o, axis, at):
    """물체를 axis=at 에서 자른 단면(볼록하게)"""
    vs = np.array([(o.matrix_world @ v.co)[:] for v in o.data.vertices]); k = [i for i in range(3) if i != axis]; P = []
    for e in o.data.edges:
        a, b = vs[e.vertices[0]], vs[e.vertices[1]]
        if (a[axis] - at) * (b[axis] - at) <= 0 and abs(a[axis] - b[axis]) > 1e-7: t = (at - a[axis]) / (b[axis] - a[axis]); P.append((a + (b - a) * t)[k])
    P = np.array(P); return sg.Polygon(P[ConvexHull(P).vertices])
R = R0.copy(); R.data = R0.data.copy()          # 밧줄 원본: 가닥 셋 × 18각 → 게임용으로 가닥마다 6각만 남김
co = np.array([v.co[:] for v in R.data.vertices]); par = list(range(54))
def fnd(a):
    while par[a] != a: a = par[a]
    return a
for e in R.data.edges: par[fnd(e.vertices[0])] = fnd(e.vertices[1])
gr = {}
for i in range(54): gr.setdefault(fnd(i), []).append(i)
vs = []; ed = []
for g in gr.values():
    c = co[g].mean(0); g.sort(key=lambda i: math.atan2(co[i][1] - c[1], co[i][0] - c[0])); k = len(vs); pick = g[::3]; vs += [tuple(c + (co[i] - c) * 1.06) for i in pick]; ed += [(k + j, k + (j + 1) % len(pick)) for j in range(len(pick))]
rm = D.meshes.new('RopeProfile'); rm.from_pydata(vs, ed, []); rm.materials.append(clay_mat); ropes = []
def rope(name, poly, to3):
    """닫힌 길을 따라 밧줄을 감음. 바퀴 수가 딱 떨어지게 길이를 맞춰 이음새가 안 보임"""
    L = poly.exterior.length; n = max(24, int(L / 0.022)); cu = D.curves.new(name + '_path', 'CURVE'); cu.dimensions = '3D'; cu.twist_mode = 'MINIMUM'; sp = cu.splines.new('POLY'); sp.points.add(n - 1); sp.use_cyclic_u = True
    P = np.array([poly.exterior.interpolate(L * i / n).coords[0] for i in range(n)])
    for _ in range(2): P = P * 0.5 + (np.roll(P, 1, 0) + np.roll(P, -1, 0)) * 0.25
    L = np.linalg.norm(P - np.roll(P, 1, 0), axis=1).sum()
    for p, q in zip(sp.points, P): p.co = (*to3(*q), 1)
    c = D.objects.new(name + '_path', cu); cu_coll.objects.link(c); o = D.objects.new(name, rm); coll.objects.link(o); m = o.modifiers.new('Screw', 'SCREW'); m.axis = 'Z'; m.steps = m.render_steps = 11; m.screw_offset = 1.2; m.use_smooth_shade = True; m.use_normal_calculate = True
    m.iterations = max(1, round(L / (1.2 * RK))); o.scale = (RK, RK, L / (m.iterations * 1.2)); d = o.modifiers.new('Curve', 'CURVE'); d.object = c; d.deform_axis = 'POS_Z'; ropes.append(o)
ys = [l.location.y for l in logs]
for s, bm in zip((-1, 1), beams):
    x = s * BX; secs = [section(l, 0, x) for l in logs]; bs = section(bm, 0, x).buffer(0)
    y0, y1 = min(q.bounds[0] for q in secs), max(q.bounds[2] for q in secs); under = sg.box(y0 + 0.03, bs.bounds[1], y1 - 0.03, 0.0)
    U = shapely.unary_union([q.buffer(RR * 0.86) for q in secs] + [under.buffer(RR * 0.9)]); wave = sg.Polygon(U.buffer(0.02).buffer(-0.02).exterior); rope('Rope_wave_%s' % 'LR'[s > 0], wave, lambda y, z, x=x: (x, y, z))
    for i in range(N - 1):
        yg = (secs[i].bounds[2] + secs[i + 1].bounds[0]) / 2; b = section(bm, 1, yg); top = wave.intersection(sg.LineString([(yg, -1), (yg, 1)])).bounds[3]      # 틈에서 밧줄이 내려온 높이
        h = sg.MultiPolygon([b, sg.Point(x, top - RR * 2.6).buffer(0.07)]).convex_hull.buffer(RR * 0.9); rope('Rope_ring_%s%d' % ('LR'[s > 0], i + 1), h, lambda a, z, yg=yg: (a, yg, z))
bpy.data.objects.remove(R)
for n in ('Cube', 'Cube.001', 'Cube.002', 'Circle'): D.objects[n].hide_render = True; D.objects[n].hide_set(True)
for o in logs + beams: m = o.modifiers.new('Subdivision', 'SUBSURF'); m.levels = m.render_levels = 1; o.data.shade_smooth()
# 게임용: 모디파이어를 굳혀 합치고 구석 그늘을 구움
dg = bpy.context.evaluated_depsgraph_get(); dg.update(); out = []
for L, kind in ((logs + beams, 'wood'), (ropes, 'rope')):
    for o in L:
        me = D.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); q = D.objects.new('X', me); sc.collection.objects.link(q)
        if kind == 'rope':
            for a in list(me.color_attributes): me.color_attributes.remove(a)
            at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); at.data.foreach_set('color', np.tile([*lin('#e6cf9f'), 1.0], len(at.data)))
        if kind == 'rope': bm_ = bmesh.new(); bm_.from_mesh(me); bmesh.ops.remove_doubles(bm_, verts=bm_.verts, dist=0.002); bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces); bm_.to_mesh(me); bm_.free(); me.shade_smooth()
        me.transform(__import__('mathutils').Matrix.Scale(SCALE, 4)); q['kind'] = kind; out.append(q)
bvh = clay.scene_bvh(out)
[clay.bake_ao([q], bvh, dist=0.11, rays=20) for q in out]
bpy.ops.object.select_all(action='DESELECT'); keep = []; by = {k: [q for q in out if q['kind'] == k] for k in ('wood', 'rope')}
for kind, L in by.items():
    for q in L: q.select_set(True)
    bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.join(); L[0].name = 'K_' + kind; keep.append(L[0]); bpy.ops.object.select_all(action='DESELECT')
for o in keep: o.select_set(True)
bpy.ops.export_scene.gltf(filepath='/tmp/raft-raw.glb', export_format='GLB', use_selection=True, export_yup=True, export_normals=True, export_texcoords=False, export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_animations=False)
print('면', {o.name: len(o.data.polygons) for o in keep}, '밧줄', len(ropes))
b = [min(l.location.x - LEN / 2 for l in logs), ys[0] - 0.19, max(l.location.x + LEN / 2 for l in logs), ys[-1] + 0.19]
json.dump(dict(scale=SCALE, box=[round(v * SCALE, 3) for v in b], deck=round(0.09 * SCALE, 4), water=round(-0.255 * SCALE, 4), pos=[-0.22, 5.35], yaw=0.2 if V == 'side' else 0.2 + math.pi / 2, face=0.2), open(os.path.join(ROOT, 'pixel-quilt', 'public', 'title', 'raft.json'), 'w'), indent=1)
for o in keep: D.objects.remove(o)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'art', 'raft', 'raft.blend'), compress=True)
