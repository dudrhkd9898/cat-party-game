# 냥봉섬 암벽 시험 3차 (2026-12-09): 사용자가 1차 그림(cliff_test_v1_close.png)에 표시한 것을 반영. 1차의 덩어리 자리·큰 모양은 그대로(같은 SEED, 같은 주사위 순서).
#  1) 선반 모서리 = 덩어리 윗면 앞 모서리: 선반 높이 덩어리는 윗면을 선반 높이에 맞추고 선반 안쪽까지 잇는다. 풀 덮개가 윗면까지 이어짐.
#     낮은 덩어리 뒤에는 선반 높이 덩어리를 받쳐서 선반 모서리가 끊기지 않게, 벌어진 곳은 사이 덩어리로 붙임.
#  2) 벌어진 틈: 덩어리 폭을 조금 넓히고(세모 표시), 크게 벌어진 곳(엑스 표시)은 사이 덩어리를 넣음.
#  3) 높이가 다른(낮은) 덩어리는 윗면을 따로 칠함: 맨 바위 윗면 + 제 풀 얼룩.
#  4) 꼭짓점·모서리를 "조금만" 깎아 삼각·오각·육각 면(전부는 아님). 윗면 고리는 그대로 둠.
#  5) 뾰족한 풀 없음. 영상처럼 납작한 색 덩어리(가장자리가 둥글게 울퉁불퉁, 짙은 테, 밝은 얼룩)로 칠함.
# 확정된 선반(Island)은 건드리지 않는다. beach_v1.blend → 모음 CliffTest_v3 → art/island/cliff_test_v3.blend.
# 실행: python3 cliff_test_v3.py (pip bpy 5.3, contourpy)
import bpy, bmesh, math, os, random
import numpy as np
from contourpy import contour_generator
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(HERE, '..', '..', '..', 'art', 'island')
SEED = 11                                  # 1차와 같음
X0, X1, Y0, Y1 = -7.6, -0.9, 0.4, 5.2
LEVEL = 1.5
WIDEN = 1.12                               # 덩어리 폭을 조금 넓혀 서로 붙임
random.seed(SEED); r2 = random.Random(5)   # r2 = 3차에서 새로 쓰는 주사위(1차 순서를 흐트러뜨리지 않게)

bpy.ops.wm.open_mainfile(filepath=os.path.join(ART, 'beach_v1.blend'))
sc = bpy.context.scene
bvh = BVHTree.FromObject(bpy.data.objects['Island'], bpy.context.evaluated_depsgraph_get())
def ground(x, y):
    h = bvh.ray_cast(Vector((x, y, 60)), Vector((0, 0, -1)))
    return h[0].z if h[0] is not None else 0.0

# ---- 1. 벽 선(1차와 같은 방법) ----
ST = 0.05
xs = np.arange(X0 - 0.5, X1 + 0.5, ST); ys = np.arange(Y0, Y1, ST)
Z = np.array([[ground(x, y) for x in xs] for y in ys])
line = max((l for l in contour_generator(xs, ys, Z).lines(LEVEL) if len(l) > 20), key=len)
line = line[(line[:, 0] > X0) & (line[:, 0] < X1)]
if line[0, 0] > line[-1, 0]: line = line[::-1]
k = 9; pad = np.pad(line, ((k // 2, k // 2), (0, 0)), mode='edge')
line = np.stack([np.convolve(pad[:, i], np.ones(k) / k, mode='valid') for i in (0, 1)], axis=1)
seg = np.linalg.norm(np.diff(line, axis=0), axis=1); cum = np.concatenate([[0], np.cumsum(seg)]); L = cum[-1]
def at(s):
    s = min(max(s, 0), L - 1e-4); i = max(int(np.searchsorted(cum, s)) - 1, 0)
    t = (s - cum[i]) / max(seg[i], 1e-6); p = line[i] * (1 - t) + line[i + 1] * t
    a = line[max(i - 6, 0)]; b = line[min(i + 7, len(line) - 1)]
    tan = Vector((b[0] - a[0], b[1] - a[1], 0)).normalized(); nor = Vector((tan.y, -tan.x, 0))
    P = Vector((p[0], p[1], 0))
    if ground(*(P + nor * 0.5).xy) > ground(*(P - nor * 0.5).xy): nor = -nor
    lo = min(ground(*(P + nor * 0.55).xy), ground(*(P + nor * 0.8).xy))
    return P, tan, nor, lo, min(max(ground(*(P - nor * 0.55).xy), ground(*(P - nor * 0.8).xy), ground(*(P - nor * 1.1).xy)), lo + 1.3)
# 선반 높이를 선을 따라 부드럽게(선반 높이 덩어리의 윗면이 한 높이로 이어지게)
SS = np.arange(0, L + 0.05, 0.05); hs = np.array([at(s)[4] for s in SS])
hs = np.array([hs[max(i - 5, 0):i + 6].max() for i in range(len(hs))])
kk = np.hanning(17)[1:-1]; kk /= kk.sum(); hs = np.convolve(np.pad(hs, 7, mode='edge'), kk, mode='valid')
def HI(s): return float(np.interp(s, SS, hs))

# ---- 2. 재질 ----
def mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 1.0
    a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'tint'; nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
    return m
M_ROCK = mat('c3_rock'); M_PAINT = mat('c3_paint')
SUN = (bpy.data.objects['Sun'].matrix_world.to_3x3() @ Vector((0, 0, 1))).normalized()
FACE_COL = dict(top=(0.80, 0.64, 0.50), lit=(0.46, 0.34, 0.36), mid=(0.27, 0.19, 0.27), dark=(0.13, 0.09, 0.19))
col = bpy.data.collections.new('CliffTest_v3'); sc.collection.children.link(col)

# ---- 3. 덩어리 ----
def cut(bm, co, no, keep):
    """평면 바깥(no 쪽)을 조금 잘라 내고 메운다. keep(윗면 점)이 잘리면 하지 않음."""
    no = no.normalized()
    if any((k_ - co).dot(no) > 1e-4 for k_ in keep): return False
    if not any((v.co - co).dot(no) > 1e-3 for v in bm.verts): return False
    r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, clear_outer=True, dist=1e-5)
    ed = [e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
    if ed: bmesh.ops.edgeloop_fill(bm, edges=ed)
    return True

all_bm = bmesh.new(); tone_of = []
tops = []                                   # (윗면 고리 점들, 벽 쪽 방향 nor, 선반 높이 덩어리인가, 윗면 높이)
def chunk(P, tan, nor, w, d, z0, z1, lean=0.0, tone=1.0, R=random, full=False, widen=1.0):
    n = R.choice((5, 5, 6, 6, 7)); a0 = R.uniform(0, 6.28)
    ang = sorted(a0 + (i + R.uniform(-0.3, 0.3)) * 6.2832 / n for i in range(n))
    base = [(math.cos(a) * w / 2 * R.uniform(0.82, 1.08), math.sin(a) * d / 2 * R.uniform(0.82, 1.08)) for a in ang]
    bev = R.uniform(0.14, 0.30) * min(1.0, (z1 - z0) / 0.8)
    tilt = R.uniform(-0.10, 0.10); back = R.uniform(0.02, 0.10)
    spec = ((z0, R.uniform(0.92, 1.12), 0.0), (z1 - bev, 1.0, lean * 0.7), (z1, R.uniform(0.62, 0.8), lean - back))
    t = (tone * R.uniform(0.97, 1.03), tone, tone * R.uniform(0.97, 1.05))
    if full: tilt = 0.0                     # 선반 높이 덩어리는 윗면이 선반과 한 면
    bm = bmesh.new(); rings = []
    for zz, sc_, sh in spec:
        ring = []
        for (u, v) in base:
            u2 = u * widen; v2 = v * sc_ + sh
            if full and v < 0: v2 = v * 2.6 - 0.25                       # 뒤쪽을 선반 안으로 깊이 넣어 선반과 이어지게(윗면도 같은 자리까지)
            q = P + tan * (u2 * (sc_ if not (full and v < 0) else 1.0)) + nor * v2
            q.z = zz + (u * tilt if zz > z0 else 0)
            ring.append(bm.verts.new(q))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(rings[-1]); bm.faces.new(rings[0][::-1])
    top_pts = [v.co.copy() for v in rings[-1]]; mid_pts = [v.co.copy() for v in rings[1]]; bot_pts = [v.co.copy() for v in rings[0]]
    cen = sum(mid_pts, Vector()) / n; cen.z = (z0 + z1) / 2
    # (4) 조금만 깎기: 어깨 꼭짓점(네 면이 만나는 곳) 몇 개 + 세로 모서리 몇 개. 깊이 2~6cm. 윗면 고리는 그대로.
    for i in range(n):
        if (mid_pts[i] - P).dot(nor) < -0.05: continue                   # 벽에 묻힌 쪽은 건너뜀
        if r2.random() < 0.45:                                           # 꼭짓점 → 작은 삼각형 면
            no = (mid_pts[i] - cen).normalized() + Vector((0, 0, r2.uniform(0.1, 0.5)))
            cut(bm, mid_pts[i] - no.normalized() * r2.uniform(0.025, 0.06), no, top_pts)
        if r2.random() < 0.28:                                           # 세로 모서리 → 좁고 긴 면(이웃 면이 오각·육각이 됨)
            e_mid = (mid_pts[i] + bot_pts[i]) / 2; no = (e_mid - cen); no.z = 0
            no = no.normalized() + Vector((0, 0, r2.uniform(-0.25, 0.1)))
            cut(bm, e_mid - no.normalized() * r2.uniform(0.02, 0.05), no, top_pts)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new('tmp'); bm.to_mesh(me); bm.free()
    n0 = len(all_bm.faces); all_bm.from_mesh(me); bpy.data.meshes.remove(me)
    tone_of.extend([t] * (len(all_bm.faces) - n0))
    tops.append((top_pts, nor, full, z1))
    return top_pts

fulls = []                                  # 선반 높이 덩어리 줄(벌어진 곳 찾기용): (선 위 거리, 앞 중심, 폭, 앞으로 나온 정도)
s = 0.0
while s < L:
    w = random.uniform(0.5, 1.15)
    sm = s + w / 2; P, tan, nor, lo, hi = at(sm)
    d = random.uniform(0.5, 0.8)
    z1 = hi + random.choice((random.uniform(-0.32, -0.12), random.uniform(-0.10, 0.03), random.uniform(-0.10, 0.03)))
    out = random.uniform(0.08, 0.34)
    low = z1 < hi - 0.11
    lean_, tone_ = random.uniform(-0.06, 0.02), random.uniform(0.9, 1.08)
    chunk(P + nor * out, tan, nor, w, d, lo - 0.12, z1 if low else HI(sm), lean=lean_, tone=tone_, full=not low, widen=WIDEN)
    if low:                                 # 낮은 덩어리 뒤를 선반 높이 덩어리로 받침(선반 모서리가 끊기지 않게)
        chunk(P + nor * 0.02, tan, nor, w * 1.05, 0.5, lo - 0.12, HI(sm), lean=-0.02, tone=r2.uniform(0.9, 1.05), R=r2, full=True)
        fulls.append((sm, w, 0.02))
    else: fulls.append((sm, w, out))
    if random.random() < 0.3:               # 발치의 낮은 돌(1차와 같은 자리)
        w2 = random.uniform(0.25, 0.45)
        chunk(P + nor * (out + d / 2 + random.uniform(0.02, 0.15)) + tan * random.uniform(-0.2, 0.2), tan, nor,
              w2, w2 * random.uniform(0.8, 1.1), lo - 0.1, lo + random.uniform(0.18, 0.5), tone=random.uniform(0.92, 1.1))
    s += w * random.uniform(0.72, 0.9)
# (2) 크게 벌어진 곳에 사이 덩어리를 넣어 붙임
for (sa, wa, oa), (sb, wb, ob) in zip(fulls, fulls[1:]):
    Pa, ta, na, _, _ = at(sa); Pb, tb, nb, _, _ = at(sb)
    fa, fb_ = Pa + na * (oa + 0.25), Pb + nb * (ob + 0.25)               # 앞면 가운데쯤
    gap = (fa - fb_).length - (wa + wb) / 2 * WIDEN * 0.82
    if gap > 0.02:
        sm = (sa + sb) / 2; P, tan, nor, lo, hi = at(sm)
        chunk(P + nor * (min(oa, ob) + 0.02), tan, nor, max(0.45, gap + 0.4), 0.6, lo - 0.12, HI(sm), lean=-0.03, tone=r2.uniform(0.9, 1.05), R=r2, full=True)

me = bpy.data.meshes.new('Cliff_rocks'); all_bm.to_mesh(me); all_bm.free(); me.update()
ca = me.color_attributes.new('tint', 'FLOAT_COLOR', 'CORNER'); nsides = {}
for p in me.polygons:
    p.use_smooth = False; n = p.normal; kd = n.dot(SUN); t = tone_of[p.index]
    c = FACE_COL['top'] if n.z > 0.75 else FACE_COL['lit'] if (n.z > 0.3 or kd > 0.5) else FACE_COL['mid'] if kd > 0.0 else FACE_COL['dark']
    for li in p.loop_indices: ca.data[li].color = (c[0] * t[0], c[1] * t[1], c[2] * t[2], 1)
    nsides[len(p.vertices)] = nsides.get(len(p.vertices), 0) + 1
o = bpy.data.objects.new('Cliff_rocks', me); me.materials.append(M_ROCK); col.objects.link(o)
print('chunks', len(tops), 'face sides', dict(sorted(nsides.items())))

# ---- 4. 채색(따로 그림): 뾰족한 풀 없이 납작한 색 덩어리. 가장자리는 둥글게 울퉁불퉁, 짙은 테 → 풀색 → 밝은 얼룩 ----
G_MAIN, G_EDGE, G_LIGHT = (0.33, 0.52, 0.17), (0.19, 0.36, 0.13), (0.45, 0.62, 0.20)
G_LOW, G_LOW_EDGE = (0.30, 0.46, 0.20), (0.18, 0.32, 0.15)               # 낮은 덩어리의 제 풀(선반 풀과 조금 다른 색)
pb = bmesh.new(); pcol = {}
def poly(pts, z, colr):
    if len(pts) < 3: return
    f = pb.faces.new([pb.verts.new(Vector((p.x, p.y, z))) for p in pts]); pcol[f] = colr
def lumpy(pts, amp):
    """꺾은선의 변마다 점을 더 넣고 안팎으로 조금 흔들어 둥글게 울퉁불퉁한 가장자리로"""
    out_ = []; m = len(pts)
    c = sum(pts, Vector()) / m
    for i in range(m):
        a, b = pts[i], pts[(i + 1) % m]
        for t in (0.0, 0.33, 0.66):
            q = a.lerp(b, t); dirv = (q - c); dirv.z = 0
            out_.append(q + dirv.normalized() * r2.uniform(-amp, amp * 0.6))
    return out_
def shrink(pts, nor, front, backpush):
    """윗면 고리를 풀 모양으로: 앞쪽 점은 안으로 들여 바위 테를 남기고, 뒤쪽 점은 선반 쪽으로 밀어 덮개와 겹침"""
    c = sum(pts, Vector()) / len(pts); res = []
    for p in pts:
        if (p - c).dot(nor) > -0.02: res.append(p + (c - p).normalized() * front * r2.uniform(0.7, 1.4))
        else: res.append(p - nor * backpush)
    return res
# 선반 덮개(선반 풀이 덩어리 윗면 뒤쪽까지 이어짐)
prev = None
for s in np.arange(0, L + 1e-3, 0.12):
    P, tan, nor, lo, hi = at(s); z = HI(s) + 0.012
    a = P - nor * 1.35; b = P + nor * 0.0
    if prev:
        f = pb.faces.new([pb.verts.new(Vector((q.x, q.y, zz))) for q, zz in ((prev[0], prev[2]), (a, z), (b, z), (prev[1], prev[2]))]); pcol[f] = G_MAIN
    prev = (a, b, z)
for top_pts, nor, full, z1 in tops:
    flat = [Vector((p.x, p.y, 0)) for p in top_pts]
    if full:                                # (1) 선반 높이 덩어리: 선반 풀이 윗면 앞 모서리 가까이까지. 앞에 바위 테가 조금 남음
        poly(lumpy(shrink(flat, nor, 0.09, 0.3), 0.025), z1 + 0.014, G_EDGE)
        poly(lumpy(shrink(flat, nor, 0.15, 0.3), 0.025), z1 + 0.018, G_MAIN)
    elif z1 > 1.2 and r2.random() < 0.75:   # (3) 낮은 덩어리: 맨 바위 윗면에 제 풀 얼룩(뒤쪽에 붙음)
        c = sum(flat, Vector()) / len(flat)
        blob = [c + (p - c) * r2.uniform(0.45, 0.7) - nor * 0.06 for p in flat]
        poly(lumpy(blob, 0.02), z1 + 0.012, G_LOW_EDGE)
        poly(lumpy([c + (p - c) * 0.42 - nor * 0.07 for p in flat], 0.02), z1 + 0.018, G_LOW)
s = 0.2
while s < L:                                # 선반 풀 위의 밝은 얼룩(둥근 덩어리)
    P, tan, nor, lo, hi = at(s); c = P - nor * r2.uniform(0.25, 1.1) + tan * r2.uniform(-0.2, 0.2); rr = r2.uniform(0.10, 0.22)
    poly([c + Vector((math.cos(a_) * rr * r2.uniform(0.7, 1.2), math.sin(a_) * rr * r2.uniform(0.5, 0.9), 0)) for a_ in np.linspace(0, 6.28, 8)[:-1]], HI(s) + 0.022, G_LIGHT)
    s += r2.uniform(0.5, 1.1)
for f in pb.faces:                          # 모든 칠 면이 위를 보게
    f.normal_update()
    if f.normal.z < 0: f.normal_flip()
pb.faces.index_update()
me = bpy.data.meshes.new('Cliff_paint'); pb.to_mesh(me)
ca = me.color_attributes.new('tint', 'FLOAT_COLOR', 'CORNER')
for f in pb.faces:
    for li in me.polygons[f.index].loop_indices: ca.data[li].color = (*pcol[f], 1)
pb.free()
o = bpy.data.objects.new('Cliff_paint', me); me.materials.append(M_PAINT); col.objects.link(o)
o.visible_shadow = False                    # 칠한 면끼리 그림자가 져서 판처럼 보이지 않게
for p_ in me.polygons: p_.use_smooth = True
me.normals_split_custom_set([(0, 0, 1)] * len(me.loops))   # 모두 위를 보는 면으로(한 색으로 칠한 것처럼)

# ---- 5. 렌더 ----
sc.render.resolution_x, sc.render.resolution_y = 640, 360
cam = sc.camera
th = math.radians(60); fwd = Vector((0, math.sin(th), -math.cos(th)))
def shot(name, target, scale):
    cam.data.ortho_scale = scale; cam.location = Vector(target) - fwd * 120
    sc.cycles.samples = 48; sc.render.filepath = os.path.join(ART, name); bpy.ops.render.render(write_still=True)
shot('cliff_test_v3_beach_raw.png', (0, 0.6, 1.1), 20)
trees = [o for o in bpy.data.objects if o.name.startswith('Tree_')]
for o in trees: o.hide_render = True
shot('cliff_test_v3_close_raw.png', (-4.3, 2.6, 1.4), 8)      # 1차 확대와 같은 구도(표시와 견줘 보기)
for o in trees: o.hide_render = False
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART, 'cliff_test_v3.blend'))
