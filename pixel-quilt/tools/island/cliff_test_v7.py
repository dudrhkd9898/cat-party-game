# 냥봉섬 암벽 시험 7차 (2026-12-09): 6차 그림에 대한 사용자 의견 4가지.
#  1) 더 볼록한 느낌(사용자 옆 실루엣 그림의 왼쪽 첫 번째: 길게 비스듬한 윗면 → 불룩한 몸통 → 발치가 들어감)을 많이.
#  2) 기둥을 앞뒤로 흩트리면 윗면이 지저분해짐 → 기둥 줄은 가지런히 두고, 둥글고 큰(또는 보통) 바위 덩어리로 불규칙함을 더함.
#  3) 윗면과 기둥 윗면 모서리가 벌어지지 않게 정확히 일치.  4) 윗면에 패인 곳이 생기지 않게, 윗면 모서리에 70° 이하 각이 없게.
# 방법: 순서를 바꿈. ① 윗면 모서리 선 EDGE(꺾은선, 모든 꺾임이 완만함)를 먼저 정한다 → ② 기둥마다 윗면 앞 모서리를 EDGE의 한 구간에 그대로 맞춘다(높이도 같은 값)
#       → ③ 윗면은 EDGE 안쪽을 채운 한 장 → ④ 불규칙함은 몸통의 볼록함(PROFILES)과 발치의 둥근 바위 덩어리로.
# 섬(Island)은 건드리지 않는다. beach_v1.blend → 모음 CliffTest_v7 → art/island/cliff_test_v7.blend.  실행: python3 cliff_test_v7.py (bpy 5.3, contourpy, shapely)
import bpy, bmesh, math, os, random
import numpy as np
from contourpy import contour_generator
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from shapely.geometry import Polygon, Point, LineString, MultiPoint
import shapely

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(HERE, '..', '..', '..', 'art', 'island')
X0, X1, Y0, Y1 = -7.6, -0.9, 0.4, 5.2
LEVEL = 1.5
EDGE_OUT = 0.25                            # 윗면 모서리 선이 원래 벽 선에서 앞으로 나온 거리
BACK_IN = 0.60                             # 기둥 윗면이 선반 안쪽으로 들어간 거리(새 윗면에 덮임)
r2 = random.Random(31)

bpy.ops.wm.open_mainfile(filepath=os.path.join(ART, 'beach_v1.blend'))
sc = bpy.context.scene
bvh = BVHTree.FromObject(bpy.data.objects['Island'], bpy.context.evaluated_depsgraph_get())
def ground(x, y):
    h = bvh.ray_cast(Vector((x, y, 60)), Vector((0, 0, -1)))
    return h[0].z if h[0] is not None else 0.0

# ---- 1. 원래 벽 선 ----
ST = 0.05
xs = np.arange(X0 - 0.5, X1 + 0.5, ST); ys = np.arange(Y0, Y1, ST)
Z = np.array([[ground(x, y) for x in xs] for y in ys])
line = max((l for l in contour_generator(xs, ys, Z).lines(LEVEL) if len(l) > 20), key=len)
line = line[(line[:, 0] > X0) & (line[:, 0] < X1)]
if line[0, 0] > line[-1, 0]: line = line[::-1]
def smooth(a, k):
    ker = np.hanning(k + 2)[1:-1]; ker /= ker.sum()
    if a.ndim == 1: return np.convolve(np.pad(a, k // 2, mode='edge'), ker, mode='valid')
    return np.stack([np.convolve(np.pad(a[:, i], k // 2, mode='edge'), ker, mode='valid') for i in range(a.shape[1])], axis=1)
line = smooth(line, 13)
seg = np.linalg.norm(np.diff(line, axis=0), axis=1); cum = np.concatenate([[0], np.cumsum(seg)]); L = cum[-1]
def at(s):
    s = min(max(s, 0), L - 1e-4); i = max(int(np.searchsorted(cum, s)) - 1, 0)
    t = (s - cum[i]) / max(seg[i], 1e-6); p = line[i] * (1 - t) + line[i + 1] * t
    a = line[max(i - 6, 0)]; b = line[min(i + 7, len(line) - 1)]
    tan = Vector((b[0] - a[0], b[1] - a[1], 0)).normalized(); nor = Vector((tan.y, -tan.x, 0))
    P = Vector((p[0], p[1], 0))
    if ground(*(P + nor * 0.5).xy) > ground(*(P - nor * 0.5).xy): nor = -nor
    lo = min(ground(*(P + nor * d).xy) for d in (0.6, 0.9, 1.2))
    hi = max(ground(*(P - nor * d).xy) for d in (0.55, 0.8, 1.1))
    return P, tan, nor, lo, hi
SS = np.arange(0, L + 0.05, 0.05); FR = [at(s) for s in SS]
hs = np.array([f[4] for f in FR]); hs = np.minimum(hs, np.median(hs) + 0.25)      # 구간 끝에서 윗 선반 벽을 잡아 솟는 것을 막음
hs = np.array([hs[max(i - 8, 0):i + 9].max() for i in range(len(hs))]); hs = smooth(hs, 41) + 0.03   # 원래 선반보다 낮아지지 않게(섬이 윗면을 뚫고 나오지 않음)
los = smooth(np.array([f[3] for f in FR]), 9)
def s_of(x, y): return float(cum[int(np.argmin((line[:, 0] - x) ** 2 + (line[:, 1] - y) ** 2))])
def HI(s): return float(np.interp(s, SS, hs))
def LO(s): return float(np.interp(s, SS, los))
def NOR(s): return FR[int(np.clip(round(s / 0.05), 0, len(FR) - 1))][2]
def TAN(s): return FR[int(np.clip(round(s / 0.05), 0, len(FR) - 1))][1]

# ---- 2. 윗면 모서리 선 EDGE: 벽 선을 앞으로 내고, 0.35~0.6m 마디의 꺾은선으로. 모든 꺾임은 완만하게(안쪽 각 115° 이상) ----
off = [(FR[i][0] + FR[i][2] * EDGE_OUT).xy[:] for i in range(len(FR))]
def angles(pts):
    out = []
    for a, b, c in zip(pts, pts[1:], pts[2:]):
        u = Vector((a[0] - b[0], a[1] - b[1])); v = Vector((c[0] - b[0], c[1] - b[1])); out.append(math.degrees(u.angle(v)))
    return out
tol = 0.03
while True:
    ev = list(LineString(off).simplify(tol).coords)
    ev = list(shapely.segmentize(LineString(ev), 0.62).coords)          # 긴 마디는 나눔(기둥 폭)
    if min(angles(ev)) >= 115 or tol > 0.3: break
    off = [tuple(p) for p in smooth(np.array(off), 9)]; tol += 0.01
EV = [Vector((x, y, 0)) for x, y in ev]
for p in EV: p.z = HI(s_of(p.x, p.y))                                    # 모서리 선의 높이(기둥 윗면과 새 윗면이 함께 씀)
print('ledge height', round(hs.min(), 2), '~', round(hs.max(), 2), 'edge vertices', len(EV), 'min corner angle', round(min(angles(ev))), 'wall length', round(L, 2))

# ---- 3. 재질 ----
def mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 1.0
    a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'tint'; nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
    return m
M_ROCK = mat('c7_rock'); M_PAINT = mat('c7_paint')
SUN = (bpy.data.objects['Sun'].matrix_world.to_3x3() @ Vector((0, 0, 1))).normalized()
FACE_COL = dict(top=(0.80, 0.64, 0.50), lit=(0.46, 0.34, 0.36), mid=(0.27, 0.19, 0.27), dark=(0.13, 0.09, 0.19))
col = bpy.data.collections.new('CliffTest_v7'); sc.collection.children.link(col)

def cut(bm, co, no, keep):
    no = no.normalized()
    if any((k_ - co).dot(no) > -1e-3 for k_ in keep): return False        # 윗면 점은 건드리지 않음
    if not any((v.co - co).dot(no) > 1e-3 for v in bm.verts): return False
    r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, clear_outer=True, dist=1e-5)
    ed = [e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
    if ed: bmesh.ops.edgeloop_fill(bm, edges=ed)
    return True
all_bm = bmesh.new(); tone_of = []
def emit(bm, tone):
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new('tmp'); bm.to_mesh(me); bm.free()
    n0 = len(all_bm.faces); all_bm.from_mesh(me); bpy.data.meshes.remove(me); tone_of.extend([tone] * (len(all_bm.faces) - n0))

# ---- 4. 기둥: 윗면 앞 모서리 = EDGE의 한 구간. 몸통은 옆 실루엣대로(볼록한 것이 많게) ----
# drop = 비스듬한 윗면이 내려오는 깊이(높이 비율), back = 어깨가 윗면 모서리보다 앞으로 나온 거리, belly = 몸통이 더 불룩한 정도, bottom = 바닥이 어깨보다 나온(+)/들어간(-) 거리, foot = 발치 꺾임 높이 비율
CONVEX = [dict(drop=0.36, back=0.30, belly=0.08, bottom=0.00, foot=0.14), dict(drop=0.44, back=0.34, belly=0.10, bottom=0.02, foot=0.12),
          dict(drop=0.30, back=0.24, belly=0.07, bottom=-0.02, foot=0.16)]
OTHERS = [dict(drop=0.25, back=0.18, belly=0, bottom=0.12, foot=0), dict(drop=0.40, back=0.20, belly=0, bottom=0.00, foot=0),
          dict(drop=0.50, back=0.34, belly=0, bottom=0.05, foot=0), dict(drop=0.25, back=0.16, belly=0, bottom=-0.08, foot=0),
          dict(drop=0.15, back=0.10, belly=0, bottom=0.00, foot=0)]
i = 0; n_pillars = 0; feet = []
while i < len(EV) - 1:
    k = min(r2.choice((1, 2, 2, 2, 3)), len(EV) - 1 - i)
    if len(EV) - 1 - (i + k) == 1 and k < 3: k += 1                       # 끝에 한 마디만 남지 않게
    front = EV[i:i + k + 1]; nf = len(front)
    sA, sB = s_of(front[0].x, front[0].y), s_of(front[-1].x, front[-1].y); sm = (sA + sB) / 2
    nors = [NOR(s_of(p.x, p.y)) for p in front]; tA = (front[1] - front[0]).normalized(); tB = (front[-1] - front[-2]).normalized()
    backR = front[-1] - nors[-1] * (EDGE_OUT + BACK_IN); backL = front[0] - nors[0] * (EDGE_OUT + BACK_IN)
    backR.z = front[-1].z; backL.z = front[0].z
    z0 = min(LO(sA), LO(sB), LO(sm)) - 0.12; ztop = min(p.z for p in front); h = ztop - z0
    pf = r2.choice(CONVEX) if r2.random() < 0.62 else r2.choice(OTHERS)   # (1) 볼록한 실루엣을 많이
    jb = r2.uniform(0.85, 1.15)
    levels = [(None, 0.0, 0.0)]                                           # (높이, 앞으로, 옆으로)  None = 윗면(EDGE 그대로)
    levels.append((ztop - h * pf['drop'], pf['back'] * jb, 0.05))
    if pf['belly']: levels.append((z0 + h * 0.36, (pf['back'] + pf['belly']) * jb, 0.07))
    if pf['foot']: levels.append((z0 + h * pf['foot'], (pf['back'] + pf['bottom']) * jb, 0.05))
    levels.append((z0, (pf['back'] + pf['bottom']) * jb - (0.12 if pf['foot'] else 0), 0.04))
    mid_push = r2.uniform(0.03, 0.09) if nf >= 3 else 0.0                  # 가운데 점을 더 내밀어 위에서 봐도 둥글게
    bm = bmesh.new(); rings = []
    for zz, fo, so in levels:
        ring = []
        for j, p in enumerate(front):
            q = p + nors[j] * (fo + (mid_push if (fo > 0 and 0 < j < nf - 1) else 0))
            if fo > 0: q = q + (tB * so if j == nf - 1 else -tA * so if j == 0 else Vector((0, 0, 0)))
            ring.append(bm.verts.new(Vector((q.x, q.y, p.z if zz is None else zz))))
        for p in (backR, backL): ring.append(bm.verts.new(Vector((p.x, p.y, p.z if zz is None else zz))))
        rings.append(ring)
    n = nf + 2
    for ra, rb_ in zip(rings, rings[1:]):
        for j in range(n): bm.faces.new((ra[j], ra[(j + 1) % n], rb_[(j + 1) % n], rb_[j])) if True else None
    bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1])
    keep = [v.co.copy() for v in rings[0]]
    cen = sum((v.co for v in rings[1]), Vector()) / n; cen.z = (z0 + ztop) / 2
    for ring in rings[1:-1]:                                              # 꼭짓점을 조금만 깎음(전부는 아님)
        for j in range(nf):
            if r2.random() < 0.3:
                p = ring[j].co.copy() if ring[j].is_valid else None
                if p is None: continue
                no = (p - cen).normalized() + Vector((0, 0, r2.uniform(-0.2, 0.4)))
                cut(bm, p - no.normalized() * r2.uniform(0.03, 0.06), no, keep)
    emit(bm, r2.uniform(0.9, 1.08))
    feet.append((sm, max(l[1] for l in levels)))
    n_pillars += 1; i += k

# ---- 5. 둥근 바위 덩어리: 기둥 줄은 그대로 두고 발치에 큰 것·보통 것을 기대어 놓아 불규칙함을 더함(선반보다 낮아 윗면에 닿지 않음) ----
def boulder(c, rx, ry, rz, zg):
    bm = bmesh.new(); r = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
    for v in r['verts']:
        k_ = 1 + r2.uniform(-0.10, 0.10); z_ = v.co.z * rz * k_ * (1.0 if v.co.z > 0 else 0.45)
        v.co = Vector((c.x + v.co.x * rx * k_, c.y + v.co.y * ry * k_, max(zg - 0.1, zg + rz * 0.35 + z_)))
    bmesh.ops.convex_hull(bm, input=bm.verts[:]); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-3)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(14), verts=bm.verts[:], edges=bm.edges[:])   # 거의 평평한 이웃 면을 합쳐 큼직한 면으로
    emit(bm, r2.uniform(0.92, 1.1))
s = r2.uniform(0.5, 1.0); n_b = 0
while s < L - 0.3:
    big = r2.random() < 0.45
    rx = r2.uniform(0.42, 0.58) if big else r2.uniform(0.24, 0.36); rz = rx * r2.uniform(0.85, 1.1)
    P, tan, nor, lo, hi = at(s); bk = max(b for s_, b in feet if abs(s_ - s) < 1.0) if any(abs(s_ - s) < 1.0 for s_, b in feet) else 0.25
    c = P + nor * (EDGE_OUT + bk + rx * r2.uniform(0.35, 0.6)); zg = ground(c.x, c.y)
    boulder(c, rx, rx * r2.uniform(0.75, 1.0), rz, zg); n_b += 1
    if r2.random() < 0.5:                                                 # 옆에 작은 돌 하나
        c2 = c + tan * (rx + r2.uniform(0.1, 0.25)) * r2.choice((-1, 1)) + nor * r2.uniform(-0.1, 0.2); r_ = r2.uniform(0.12, 0.2)
        boulder(c2, r_, r_, r_ * 0.9, ground(c2.x, c2.y))
    s += r2.uniform(1.0, 1.9)

me = bpy.data.meshes.new('Cliff_rocks'); all_bm.to_mesh(me); all_bm.free(); me.update()
ca = me.color_attributes.new('tint', 'FLOAT_COLOR', 'CORNER'); nsides = {}
for p in me.polygons:
    p.use_smooth = False; n = p.normal; kd = n.dot(SUN); t = tone_of[p.index]
    c = FACE_COL['top'] if n.z > 0.75 else FACE_COL['lit'] if (n.z > 0.3 or kd > 0.5) else FACE_COL['mid'] if kd > 0.0 else FACE_COL['dark']
    for li in p.loop_indices: ca.data[li].color = (c[0] * t, c[1] * t, c[2] * t * 1.02, 1)
    nsides[len(p.vertices)] = nsides.get(len(p.vertices), 0) + 1
o = bpy.data.objects.new('Cliff_rocks', me); me.materials.append(M_ROCK); col.objects.link(o)
print('pillars', n_pillars, 'boulders', n_b, 'face sides', dict(sorted(nsides.items())))

# ---- 6. 새 윗면: EDGE 안쪽을 채운 한 장. 모서리 점과 높이를 기둥 윗면과 똑같이 써서 벌어지지 않는다 ----
INNER = 1.35
inner = [(FR[i][0] - FR[i][2] * INNER).xy[:] for i in range(0, len(FR), 2)]
U = Polygon([(p.x, p.y) for p in EV] + inner[::-1]).buffer(0)
edge_line = LineString([(p.x, p.y) for p in EV]); ecum = np.concatenate([[0], np.cumsum([(b - a).xy.length for a, b in zip(EV, EV[1:])])]); ez = np.array([p.z for p in EV])
def ztop(x, y):
    """모서리 선 위에서는 기둥 윗면과 같은 높이. 안쪽은 그 높이를 기본으로, 섬이 조금 높은 곳은 섬 바로 위"""
    pt = Point(x, y); zf = float(np.interp(edge_line.project(pt), ecum, ez)) + 0.004
    if edge_line.distance(pt) < 0.02: return zf
    return max(zf, min(ground(x, y) + 0.03, zf + 0.15))
pts = [(p.x, p.y) for p in EV]
for a, b in zip(EV, EV[1:]):                                             # 모서리 선 위의 점(마디 사이도 직선 위에)
    for t in (0.33, 0.66): q = a.lerp(b, t); pts.append((q.x, q.y))
pts += inner
minx, miny, maxx, maxy = U.bounds; Ug = U.buffer(-0.1)
for gx in np.arange(minx, maxx, 0.2):
    for gy in np.arange(miny, maxy, 0.2):
        if Ug.contains(Point(gx, gy)): pts.append((gx, gy))
tb = bmesh.new(); Uc = U.buffer(0.002)
for t_ in shapely.delaunay_triangles(MultiPoint(pts)).geoms:
    if not Uc.contains(t_.centroid): continue
    f = tb.faces.new([tb.verts.new(Vector((x, y, ztop(x, y)))) for x, y in list(t_.exterior.coords)[:-1]])
    f.normal_update()
    if f.normal.z < 0: f.normal_flip()
bmesh.ops.remove_doubles(tb, verts=tb.verts[:], dist=1e-4)
me = bpy.data.meshes.new('Ledge_top'); tb.to_mesh(me); tb.free()
for p_ in me.polygons: p_.use_smooth = True
me.normals_split_custom_set([(0, 0, 1)] * len(me.loops))
o = bpy.data.objects.new('Ledge_top', me); me.materials.append(bpy.data.objects['Island'].data.materials[0]); col.objects.link(o)
print('new top faces', len(me.polygons))

# 풀 위의 밝은 얼룩
pb = bmesh.new(); safe = U.buffer(-0.3); s = 0.2
while s < L:
    P, tan, nor, lo, hi = at(s); c = P - nor * r2.uniform(0.2, 1.0) + tan * r2.uniform(-0.2, 0.2)
    if safe.contains(Point(c.x, c.y)):
        for t in shapely.constrained_delaunay_triangles(Point(c.x, c.y).buffer(r2.uniform(0.09, 0.16), resolution=3)).geoms:
            f = pb.faces.new([pb.verts.new(Vector((x, y, ztop(x, y) + 0.02))) for x, y in list(t.exterior.coords)[:-1]]); f.normal_update()
            if f.normal.z < 0: f.normal_flip()
    s += r2.uniform(0.5, 1.1)
me = bpy.data.meshes.new('Cliff_paint'); pb.to_mesh(me); pb.free()
ca = me.color_attributes.new('tint', 'FLOAT_COLOR', 'CORNER')
for d_ in ca.data: d_.color = (0.45, 0.62, 0.20, 1)
for p_ in me.polygons: p_.use_smooth = True
me.normals_split_custom_set([(0, 0, 1)] * len(me.loops))
o = bpy.data.objects.new('Cliff_paint', me); me.materials.append(M_PAINT); col.objects.link(o); o.visible_shadow = False

# ---- 7. 렌더 ----
sc.render.resolution_x, sc.render.resolution_y = 640, 360
cam = sc.camera
th = math.radians(60); fwd = Vector((0, math.sin(th), -math.cos(th)))
def shot(name, target, scale):
    cam.data.ortho_scale = scale; cam.location = Vector(target) - fwd * 120
    sc.cycles.samples = 48; sc.render.filepath = os.path.join(ART, name); bpy.ops.render.render(write_still=True)
shot('cliff_test_v7_beach_raw.png', (0, 0.6, 1.1), 20)
trees = [o for o in bpy.data.objects if o.name.startswith('Tree_')]
for o in trees: o.hide_render = True
shot('cliff_test_v7_close_raw.png', (-4.3, 2.6, 1.4), 8)
for o in trees: o.hide_render = False
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART, 'cliff_test_v7.blend'))
