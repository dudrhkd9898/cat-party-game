# 냥봉섬 암벽 시험 2차 (2026-12-09): 1차에 대한 사용자 의견 3가지를 반영.
#  1) 면이 다 사각형 → 큰 모양은 두고 모서리를 몇 개 깎아 삼각·오각·육각 면을 만든다(평면으로 잘라 냄).
#  2) 덩어리 사이 빈 공간 없음 → 이웃한 덩어리가 같은 세로 평면(이음면)을 함께 쓴다. 이음에서 만나는 면 사이 각도는 80° 이상(홈 한쪽 기울기 ≤ 50°).
#  3) 윗면 실루엣 = 매끄러운 한 줄 곡선 → 모든 덩어리의 윗면 바깥 모서리가 같은 곡선(TOP) 위에 있고 높이는 선반 높이.
#     선반과 바위가 이어지는 곳은 따로 칠함: 풀 덮개(선반 풀색) + 삐죽삐죽한 풀 경계 + 일정한 폭의 밝은 바위 테.
# 확정된 선반(Island)은 건드리지 않는다. beach_v1.blend → 모음 CliffTest_v2 → art/island/cliff_test_v2.blend.
# 실행: python3 cliff_test_v2.py (pip bpy 5.3, contourpy)
import bpy, bmesh, math, os, random
import numpy as np
from contourpy import contour_generator
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(HERE, '..', '..', '..', 'art', 'island')
SEED = 23
X0, X1, Y0, Y1 = -6.9, -0.9, 0.4, 5.2      # 시험 구간(1차와 같음)
LEVEL = 1.5
RIM_OUT = 0.40                             # 윗면 바깥 모서리 곡선이 벽 선에서 앞으로 나온 거리
IN = 0.75                                  # 윗면이 선반 안쪽으로 들어간 거리(풀 덮개가 덮음)
random.seed(SEED)

bpy.ops.wm.open_mainfile(filepath=os.path.join(ART, 'beach_v1.blend'))
sc = bpy.context.scene
bvh = BVHTree.FromObject(bpy.data.objects['Island'], bpy.context.evaluated_depsgraph_get())
def ground(x, y):
    h = bvh.ray_cast(Vector((x, y, 60)), Vector((0, 0, -1)))
    return h[0].z if h[0] is not None else 0.0

# ---- 1. 벽 선(등고선)을 찾아 매끄럽게 ----
ST = 0.05
xs = np.arange(X0 - 0.5, X1 + 0.5, ST); ys = np.arange(Y0, Y1, ST)
Z = np.array([[ground(x, y) for x in xs] for y in ys])
line = max((l for l in contour_generator(xs, ys, Z).lines(LEVEL)), key=len)
line = line[(line[:, 0] > X0) & (line[:, 0] < X1)]
if line[0, 0] > line[-1, 0]: line = line[::-1]
def smooth(a, k):
    pad = np.pad(a, ((k // 2, k // 2),) + ((0, 0),) * (a.ndim - 1), mode='edge')
    ker = np.hanning(k + 2)[1:-1]; ker /= ker.sum()
    return np.stack([np.convolve(pad[:, i], ker, mode='valid') for i in range(a.shape[1])], axis=1) if a.ndim > 1 else np.convolve(pad, ker, mode='valid')
line = smooth(line, 15)                    # 약 1m 창: 윗면 실루엣이 한 줄의 부드러운 곡선이 되게
seg = np.linalg.norm(np.diff(line, axis=0), axis=1); cum = np.concatenate([[0], np.cumsum(seg)])
L = cum[-1]
def frame(s):
    s = min(max(s, 0), L - 1e-4); i = max(int(np.searchsorted(cum, s)) - 1, 0)
    t = (s - cum[i]) / max(seg[i], 1e-6); p = line[i] * (1 - t) + line[i + 1] * t
    a = line[max(i - 8, 0)]; b = line[min(i + 9, len(line) - 1)]
    tan = Vector((b[0] - a[0], b[1] - a[1], 0)).normalized(); nor = Vector((tan.y, -tan.x, 0))
    P = Vector((p[0], p[1], 0))
    if ground(*(P + nor * 0.6).xy) > ground(*(P - nor * 0.6).xy): nor = -nor
    return P, tan, nor
# 선반 높이·발치 높이를 선을 따라 재고 부드럽게(윗면 높이가 출렁이지 않게)
SS = np.arange(0, L + 0.05, 0.05)
lo_a, hi_a = [], []
for s in SS:
    P, tan, nor = frame(s)
    lo = min(ground(*(P + nor * d).xy) for d in (0.6, 0.9, 1.2))
    hi_a.append(min(max(ground(*(P - nor * d).xy) for d in np.arange(0.3, 1.45, 0.1)), lo + 1.6)); lo_a.append(lo)
hi_a = np.array(hi_a); hi_a = np.array([hi_a[max(i - 6, 0):i + 7].max() for i in range(len(hi_a))])   # 주변 최댓값: 선반보다 낮아지지 않게
hi_a = np.minimum(hi_a, np.median(hi_a) + 0.12)          # 구간 끝에서 윗 선반 벽을 잡아 솟는 것을 막음
hi_a = smooth(hi_a, 15); lo_a = smooth(np.array(lo_a), 9)
def HI(s): return float(np.interp(s, SS, hi_a))
def LO(s): return float(np.interp(s, SS, lo_a))
print('wall length', round(L, 2), 'ledge height', round(hi_a.min(), 2), '~', round(hi_a.max(), 2))

# ---- 2. 재질 ----
def mat(name, rgb, tint=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 1.0
    b.inputs['Base Color'].default_value = (*rgb, 1)
    if tint:
        a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'tint'
        mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
        mx.inputs[6].default_value = (*rgb, 1); nt.links.new(a.outputs['Color'], mx.inputs[7]); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    return m
M_ROCK = mat('c2_rock', (1, 1, 1), tint=True)
M_GRASS = mat('c2_grass', (1, 1, 1), tint=True)
SUN = (bpy.data.objects['Sun'].matrix_world.to_3x3() @ Vector((0, 0, 1))).normalized()
FACE_COL = dict(top=(0.80, 0.64, 0.50), lit=(0.46, 0.34, 0.36), mid=(0.27, 0.19, 0.27), dark=(0.13, 0.09, 0.19))   # 윗면 크림 → 그늘 보라
col = bpy.data.collections.new('CliffTest_v2'); sc.collection.children.link(col)

# ---- 3. 덩어리 하나: 이음면을 함께 쓰는 기둥을 만들고 평면으로 모서리를 깎는다 ----
def cut(bm, co, no, keep):
    """평면 바깥쪽(no 방향)을 잘라 내고 자른 자리를 면으로 메운다. keep 의 점이 잘려 나가면 하지 않음."""
    no = no.normalized()
    if any((k - co).dot(no) > 1e-4 for k in keep): return False
    if not any((v.co - co).dot(no) > 1e-3 for v in bm.verts): return False
    r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, clear_outer=True, dist=1e-5)
    ed = [e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
    if ed: bmesh.ops.edgeloop_fill(bm, edges=ed)
    return True

def block(tops, mids, bots):
    """고리 3개(윗면·어깨·바닥, 각 4점: 안-왼, 안-오, 밖-오, 밖-왼)로 기둥을 만든다"""
    bm = bmesh.new()
    R = [[bm.verts.new(p) for p in ring] for ring in (bots, mids, tops)]
    for a, b in zip(R, R[1:]):
        for i in range(4): bm.faces.new((a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]))
    bm.faces.new(R[2]); bm.faces.new(R[0][::-1])
    return bm

all_bm = bmesh.new(); tone_of = []         # 덩어리마다 색을 조금 다르게
def emit(bm, tone):
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new('tmp'); bm.to_mesh(me); bm.free()
    n0 = len(all_bm.faces); all_bm.from_mesh(me); bpy.data.meshes.remove(me); all_bm.faces.ensure_lookup_table()
    tone_of.extend([tone] * (len(all_bm.faces) - n0))

# 이음 자리: 폭을 들쭉날쭉하게 나눔
seams = [0.0]
while seams[-1] < L - 0.5: seams.append(min(seams[-1] + random.uniform(0.45, 0.95), L))
if L - seams[-2] < 0.45: seams.pop(-2)
bulge = [random.uniform(0.04, 0.34) for _ in seams]      # 이음마다가 아니라 덩어리마다 따로 씀(아래)
foot = []
for i in range(len(seams) - 1):
    sa, sb = seams[i], seams[i + 1]; w = sb - sa
    (Pa, ta, na), (Pb, tb, nb) = frame(sa), frame(sb)
    za, zb = HI(sa) + 0.005, HI(sb) + 0.005; z0 = min(LO(sa), LO(sb)) - 0.15
    h = min(za, zb) - z0
    # 윗면: 네 점 모두 정해진 곡선 위(안쪽 선, 바깥 TOP 곡선)
    T = [Pa - na * IN + Vector((0, 0, za)), Pb - nb * IN + Vector((0, 0, zb)), Pb + nb * RIM_OUT + Vector((0, 0, zb)), Pa + na * RIM_OUT + Vector((0, 0, za))]
    # 어깨(가장 튀어나온 띠)와 바닥: 앞쪽만 이음면을 따라 앞으로 나옴 → 이웃과 같은 평면을 씀
    bl, br = random.uniform(0.03, 0.30), random.uniform(0.03, 0.30)
    zr = z0 + h * random.uniform(0.35, 0.72)
    fl, fr = bl * random.uniform(0.5, 1.15), br * random.uniform(0.5, 1.15)
    Mi = [Vector((T[0].x, T[0].y, zr)), Vector((T[1].x, T[1].y, zr)), Pb + nb * (RIM_OUT + br) + Vector((0, 0, zr)), Pa + na * (RIM_OUT + bl) + Vector((0, 0, zr))]
    B = [Vector((T[0].x, T[0].y, z0)), Vector((T[1].x, T[1].y, z0)), Pb + nb * (RIM_OUT + fr) + Vector((0, 0, z0)), Pa + na * (RIM_OUT + fl) + Vector((0, 0, z0))]
    bm = block(T, Mi, B)
    front = ((Mi[2] - Mi[3]).normalized(), (Mi[3] - Mi[2]).normalized())      # 어깨 앞 모서리 방향(왼→오, 오→왼)
    # (가) 이음 쪽 앞 모서리를 깎음: 윗면 모서리 점은 지나가기만 하고(윗면 실루엣 그대로), 어깨 모서리를 잘라 냄.
    #      홈 한쪽 기울기 = atan(g/c) ≤ 50° → 이웃과 만나는 각도 ≥ 80°
    for side in (0, 1):
        if random.random() < 0.8:
            corner_top, corner_mid, nrm, d_ = (T[3], Mi[3], na, front[0]) if side == 0 else (T[2], Mi[2], nb, front[1])
            c = random.uniform(0.12, 0.34) * w; g = c * math.tan(math.radians(random.uniform(22, 48)))
            p1 = corner_mid + d_ * c; p2 = corner_mid - nrm * g
            no = (p1 - corner_top).cross(p2 - corner_top)
            if no.dot(corner_mid - corner_top) < 0: no = -no
            cut(bm, corner_top, no, T)
    # (나) 어깨·바닥의 꼭짓점을 비스듬히 잘라 삼각형 면을 만듦(옆의 사각형은 오각·육각이 됨)
    cen = (T[0] + T[2] + B[0] + B[2]) / 4
    for k in range(random.randint(3, 5)):
        cand = [v.co.copy() for v in bm.verts if (v.co - T[0]).dot(na) > IN + 0.05 and v.co.z < min(za, zb) - 0.08]
        if not cand: break
        p = random.choice(cand); no = (p - cen).normalized() + Vector((random.uniform(-.35, .35), random.uniform(-.35, .35), random.uniform(-.5, .5)))
        no.normalize()
        cut(bm, p - no * random.uniform(0.05, 0.15), no, T)
    # (다) 가끔 어깨 위쪽을 넓게 비스듬히 깎음(윗면 모서리 선을 지나는 평면 → 실루엣은 그대로)
    if random.random() < 0.45:
        e = (T[2] - T[3]).normalized(); out = (na + nb).normalized()
        no = (out * math.cos(a_ := math.radians(random.uniform(38, 62))) + Vector((0, 0, 1)) * math.sin(a_))
        no = (no - e * no.dot(e)).normalized()
        cut(bm, T[3] - Vector((0, 0, random.uniform(0.02, 0.10))), no, T)
    emit(bm, random.uniform(0.9, 1.08))
    foot.append(((Pa + Pb) / 2 + (na + nb).normalized() * (RIM_OUT + max(bl, br, fl, fr)), (ta + tb).normalized(), (na + nb).normalized(), z0 + 0.15))

# 발치의 낮은 돌 몇 개(벽에 붙여 놓음, 모서리 깎음)
for P, tan, nor, zg in foot:
    if random.random() > 0.3: continue
    w = random.uniform(0.28, 0.5); d = w * random.uniform(0.7, 1.0); hh = random.uniform(0.2, 0.45)
    c = P + nor * (d / 2 - 0.08) + tan * random.uniform(-0.25, 0.25); zg = ground(c.x, c.y)
    def ring(z, k): return [c + tan * (sx * w / 2 * k) + nor * (sy * d / 2 * k) + Vector((0, 0, z)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    bm = block(ring(zg + hh, 0.8), ring(zg + hh * 0.55, 1.0), ring(zg - 0.1, 0.95))
    cen = c + Vector((0, 0, zg + hh * 0.4))
    for k in range(3):
        p = random.choice([v.co.copy() for v in bm.verts if v.co.z > zg + 0.05]); no = ((p - cen).normalized() + Vector((random.uniform(-.3, .3), random.uniform(-.3, .3), random.uniform(0, .4)))).normalized()
        cut(bm, p - no * random.uniform(0.04, 0.09), no, [])
    emit(bm, random.uniform(0.95, 1.1))

me = bpy.data.meshes.new('Cliff_rocks'); all_bm.to_mesh(me); all_bm.free(); me.update()
ca = me.color_attributes.new('tint', 'FLOAT_COLOR', 'CORNER')
nsides = {}
for p in me.polygons:
    p.use_smooth = False; n = p.normal; k = n.dot(SUN); t = tone_of[p.index]
    c = FACE_COL['top'] if n.z > 0.75 else FACE_COL['lit'] if (n.z > 0.3 or k > 0.5) else FACE_COL['mid'] if k > 0.0 else FACE_COL['dark']
    for li in p.loop_indices: ca.data[li].color = (c[0] * t, c[1] * t, c[2] * t * 1.02, 1)
    nsides[len(p.vertices)] = nsides.get(len(p.vertices), 0) + 1
o = bpy.data.objects.new('Cliff_rocks', me); me.materials.append(M_ROCK); col.objects.link(o)
print('rocks', len(seams) - 1, 'face sides', dict(sorted(nsides.items())))

# ---- 4. 선반과 이어지는 곳을 따로 칠함: 풀 덮개 + 삐죽삐죽한 경계. 바위 테(밝은 윗면)는 일정한 폭으로 남김 ----
G_MAIN, G_EDGE, G_TUFT = (0.33, 0.52, 0.17), (0.20, 0.38, 0.13), (0.42, 0.62, 0.20)   # 선반 풀색에 맞춤 / 경계의 짙은 풀 / 밝은 풀포기
gb = bmesh.new(); gcol = {}
def tri(a, b, c, colr):
    f = gb.faces.new([gb.verts.new(a), gb.verts.new(b), gb.verts.new(c)]); gcol[f] = colr
def quad(a, b, c, d, colr):
    f = gb.faces.new([gb.verts.new(a), gb.verts.new(b), gb.verts.new(c), gb.verts.new(d)]); gcol[f] = colr
RIM = 0.26                                  # 풀 끝에서 윗면 바깥 모서리까지 남기는 바위 테의 폭
prev = None; step = 0.12
for s in np.arange(0, L + 1e-3, step):
    P, tan, nor = frame(s); z = HI(s)
    a = P - nor * (IN + 0.6) + Vector((0, 0, z + 0.012)); b = P + nor * (RIM_OUT - RIM - 0.10) + Vector((0, 0, z + 0.024))
    if prev: quad(prev[0], a, b, prev[1], G_MAIN)
    prev = (a, b)
s = 0.0
while s < L:                                # 경계의 풀 조각: 짙은 풀이 테 쪽으로 삐죽삐죽
    P, tan, nor = frame(s); z = HI(s) + 0.03; wd = random.uniform(0.10, 0.20)
    base = P + nor * (RIM_OUT - RIM - 0.13); ln = random.uniform(0.08, 0.20)
    tip = base + nor * ln + tan * random.uniform(-0.08, 0.08)
    tri(base - tan * wd / 2 + Vector((0, 0, z)), base + tan * wd / 2 + Vector((0, 0, z)), tip + Vector((0, 0, z)), random.choice((G_EDGE, G_EDGE, G_MAIN)))
    if random.random() < 0.12:              # 가끔 테를 넘어 앞으로 늘어진 풀
        t2 = P + nor * (RIM_OUT + 0.06) + tan * random.uniform(-0.05, 0.05)
        tri(base - tan * 0.07 + Vector((0, 0, z)), base + tan * 0.07 + Vector((0, 0, z)), t2 + Vector((0, 0, z - random.uniform(0.10, 0.22))), G_MAIN)
    s += wd * random.uniform(0.55, 0.9)
for P, tan, nor, zg in foot:                # 발치의 풀포기
    if random.random() > 0.55: continue
    b0 = P + nor * random.uniform(0.02, 0.15) + tan * random.uniform(-0.3, 0.3); b0.z = ground(b0.x, b0.y)
    for i in range(random.randint(2, 4)):
        d_ = (tan * random.uniform(-1, 1) + nor * random.uniform(0, 0.6)).normalized()
        tri(b0 - tan * 0.035, b0 + tan * 0.035, b0 + d_ * random.uniform(0.04, 0.09) + Vector((0, 0, random.uniform(0.14, 0.26))), G_TUFT)
gb.faces.index_update()
me = bpy.data.meshes.new('Cliff_grass'); gb.to_mesh(me)
ca = me.color_attributes.new('tint', 'FLOAT_COLOR', 'CORNER')
for f in gb.faces:
    for li in me.polygons[f.index].loop_indices: ca.data[li].color = (*gcol[f], 1)
gb.free()
o = bpy.data.objects.new('Cliff_grass', me); me.materials.append(M_GRASS); col.objects.link(o)

# ---- 5. 렌더 ----
sc.render.resolution_x, sc.render.resolution_y = 640, 360
cam = sc.camera
th = math.radians(60); fwd = Vector((0, math.sin(th), -math.cos(th)))
def shot(name, target, scale):
    cam.data.ortho_scale = scale; cam.location = Vector(target) - fwd * 120
    sc.cycles.samples = 48; sc.render.filepath = os.path.join(ART, name); bpy.ops.render.render(write_still=True)
shot('cliff_test_v2_beach_raw.png', (0, 0.6, 1.1), 20)
trees = [o for o in bpy.data.objects if o.name.startswith('Tree_')]
for o in trees: o.hide_render = True                           # 확대 그림은 벽이 잘 보이게 나무를 잠깐 숨김(파일에는 그대로)
shot('cliff_test_v2_close_raw.png', (-4.3, 2.6, 1.4), 8)
for o in trees: o.hide_render = False
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART, 'cliff_test_v2.blend'))
