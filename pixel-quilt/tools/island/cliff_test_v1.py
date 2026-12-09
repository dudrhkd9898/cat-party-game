# 냥봉섬 암벽 시험 1차 (2026-12-09): 영상(gower_games "Fawndell" 강둑) 느낌으로 첫 선반 벽 한 구간만 바꿔 본다.
# 영상 분석: 벽 한 장이 아니라 각진 바위 덩어리를 가장자리를 따라 줄 세움 / 덩어리 = 평평한 윗면 + 비스듬한 면 + 옆면 몇 개 /
#            면 하나가 거의 한 색, 외곽선 없이 틈만 어두운 보라 / 풀이 윗면을 덮고 삐죽삐죽 넘어옴 / 틈에 풀포기·이끼.
# 확정된 선반(Island)은 건드리지 않는다. 선반 옆면 앞에 바위를 따로 놓아 덮기만 한다.
# beach_v1.blend 를 열어 모음 CliffTest_v1 을 더하고 art/island/cliff_test_v1.blend 로 저장. 렌더 2장(해변 구도, 확대).
# 실행: python3 cliff_test_v1.py (pip bpy 5.3, contourpy)
import bpy, bmesh, math, os, random
import numpy as np
from contourpy import contour_generator
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(HERE, '..', '..', '..', 'art', 'island')
SEED = 11
X0, X1, Y0, Y1 = -7.6, -0.9, 0.4, 5.2      # 시험 구간: 왼쪽 길 L1 바위 ~ 폭포 왼쪽, 첫 선반 벽(높이 약 0.95 → 2.05)
LEVEL = 1.5                                # 벽 한가운데 높이(이 등고선을 따라 바위를 놓음)
random.seed(SEED)

bpy.ops.wm.open_mainfile(filepath=os.path.join(ART, 'beach_v1.blend'))
sc = bpy.context.scene
bvh = BVHTree.FromObject(bpy.data.objects['Island'], bpy.context.evaluated_depsgraph_get())
def ground(x, y):
    h = bvh.ray_cast(Vector((x, y, 60)), Vector((0, 0, -1)))
    return h[0].z if h[0] is not None else 0.0

# ---- 1. 벽이 지나는 선(등고선) 찾기 ----
ST = 0.05
xs = np.arange(X0 - 0.5, X1 + 0.5, ST); ys = np.arange(Y0, Y1, ST)
Z = np.array([[ground(x, y) for x in xs] for y in ys])
lines = [l for l in contour_generator(xs, ys, Z).lines(LEVEL) if len(l) > 20]
line = max(lines, key=len)
line = line[(line[:, 0] > X0) & (line[:, 0] < X1)]
if line[0, 0] > line[-1, 0]: line = line[::-1]
# 2.5cm 격자 계단을 펴기(이동 평균)
k = 9; pad = np.pad(line, ((k // 2, k // 2), (0, 0)), mode='edge')
line = np.stack([np.convolve(pad[:, i], np.ones(k) / k, mode='valid') for i in (0, 1)], axis=1)
seg = np.linalg.norm(np.diff(line, axis=0), axis=1); cum = np.concatenate([[0], np.cumsum(seg)])
def at(s):
    """선 위 거리 s 의 점, 진행 방향, 아래쪽(벽 바깥) 방향, 아래·위 땅 높이"""
    s = min(max(s, 0), cum[-1] - 1e-4); i = int(np.searchsorted(cum, s)) - 1; i = max(i, 0)
    t = (s - cum[i]) / max(seg[i], 1e-6); p = line[i] * (1 - t) + line[i + 1] * t
    a = line[max(i - 6, 0)]; b = line[min(i + 7, len(line) - 1)]
    tan = Vector((b[0] - a[0], b[1] - a[1], 0)).normalized(); nor = Vector((tan.y, -tan.x, 0))
    P = Vector((p[0], p[1], 0))
    if ground(*(P + nor * 0.5).xy) > ground(*(P - nor * 0.5).xy): nor = -nor
    lo = min(ground(*(P + nor * 0.55).xy), ground(*(P + nor * 0.8).xy))
    return P, tan, nor, lo, min(max(ground(*(P - nor * 0.55).xy), ground(*(P - nor * 0.8).xy), ground(*(P - nor * 1.1).xy)), lo + 1.3)
print(sc.view_settings.view_transform, sc.view_settings.look, 'wall length', round(cum[-1], 2), 'max jump', round(seg.max(), 2), [ (round(line[i,0],1), round(line[i,1],1)) for i in range(0, len(line), 12)])

# ---- 2. 재질: 면마다 한 색(납작한 음영), 바위마다 색을 조금씩 다르게(점 색 tint 를 곱함) ----
def mat(name, rgb, tint=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 1.0
    b.inputs['Base Color'].default_value = (*rgb, 1)
    if tint:
        a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'tint'
        mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
        mx.inputs[6].default_value = (*rgb, 1); nt.links.new(a.outputs['Color'], mx.inputs[7]); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    return m
M_ROCK = mat('c_rock', (1, 1, 1), tint=True)                # 색은 면마다 칠함(아래 FACE_COL)
SUN = (bpy.data.objects['Sun'].matrix_world.to_3x3() @ Vector((0, 0, 1))).normalized()   # 해가 있는 쪽
FACE_COL = dict(top=(0.78, 0.63, 0.50), lit=(0.40, 0.30, 0.33), mid=(0.25, 0.18, 0.26), dark=(0.13, 0.09, 0.19))   # 윗면 크림 → 그늘 보라
M_GAP = mat('c_gap', (0.13, 0.09, 0.16))                   # 틈: 진한 보라
M_GRASS = mat('c_grass', (0.30, 0.50, 0.16), tint=True)
M_MOSS = mat('c_moss', (0.36, 0.52, 0.14))
col = bpy.data.collections.new('CliffTest_v1'); sc.collection.children.link(col)

def finish(name, bm, m, tints=None, face_shade=False):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]) if face_shade else None
    me = bpy.data.meshes.new(name); bm.to_mesh(me); me.update()
    if tints is not None and face_shade:      # 면 방향으로 3~4단계 색을 정해 면 하나를 한 색으로(영상의 납작한 면 색)
        ca = me.color_attributes.new('tint', 'FLOAT_COLOR', 'CORNER')
        for p in me.polygons:
            n = p.normal; k = n.dot(SUN)
            c = FACE_COL['top'] if n.z > 0.75 else FACE_COL['lit'] if (n.z > 0.25 or k > 0.45) else FACE_COL['mid'] if k > -0.1 else FACE_COL['dark']
            t = tints[p.vertices[0]]
            for li in p.loop_indices: ca.data[li].color = (c[0] * t[0], c[1] * t[1], c[2] * t[2], 1)
    elif tints is not None:
        ca = me.color_attributes.new('tint', 'FLOAT_COLOR', 'POINT')
        for i, v in enumerate(bm.verts): ca.data[i].color = (*tints[v.index], 1)
    bm.free()
    for p in me.polygons: p.use_smooth = False
    o = bpy.data.objects.new(name, me); o.data.materials.append(m); col.objects.link(o); return o

# ---- 3. 바위 덩어리: 각진 기둥(아래 고리 → 어깨 고리 → 윗면 고리). 면이 적어서 면 하나가 한 색으로 보인다 ----
rb = bmesh.new(); rock_t = {}
def chunk(P, tan, nor, w, d, z0, z1, lean=0.0, tone=1.0):
    n = random.choice((5, 5, 6, 6, 7)); a0 = random.uniform(0, 6.28)
    ang = sorted(a0 + (i + random.uniform(-0.3, 0.3)) * 6.2832 / n for i in range(n))
    base = [(math.cos(a) * w / 2 * random.uniform(0.82, 1.08), math.sin(a) * d / 2 * random.uniform(0.82, 1.08)) for a in ang]
    bev = random.uniform(0.14, 0.30) * min(1.0, (z1 - z0) / 0.8)   # 윗모서리를 깎는 높이
    tilt = random.uniform(-0.10, 0.10)                              # 윗면이 좌우로 살짝 기울어짐
    back = random.uniform(0.02, 0.10)                               # 윗면이 선반 쪽으로 물러나 앞쪽 깎인 면이 넓어짐
    rings = []
    for zz, sc_, sh in ((z0, random.uniform(0.92, 1.12), 0.0), (z1 - bev, 1.0, lean * 0.7), (z1, random.uniform(0.62, 0.8), lean - back)):
        ring = []
        for (u, v) in base:
            q = P + tan * (u * sc_) + nor * (v * sc_ + sh)
            q.z = zz + (u * tilt if zz > z0 else 0)
            ring.append(rb.verts.new(q))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(n): rb.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    rb.faces.new(rings[-1]); rb.faces.new(rings[0][::-1])
    t = (tone * random.uniform(0.97, 1.03), tone, tone * random.uniform(0.97, 1.05))
    for r in rings:
        for v in r: rock_t[v] = t
    return rings[-1]

tops = []                                   # 풀을 얹을 윗면들
s = 0.0
while s < cum[-1]:
    w = random.uniform(0.5, 1.15)
    P, tan, nor, lo, hi = at(s + w / 2)
    d = random.uniform(0.5, 0.8)
    z1 = hi + random.choice((random.uniform(-0.32, -0.12), random.uniform(-0.10, 0.03), random.uniform(-0.10, 0.03)))
    out = random.uniform(0.08, 0.34)        # 벽에서 앞으로 나온 정도(들쭉날쭉)
    top = chunk(P + nor * out, tan, nor, w, d, lo - 0.12, z1, lean=random.uniform(-0.06, 0.02), tone=random.uniform(0.9, 1.08))
    tops.append((sum((v.co for v in top), Vector()) / len(top), P, tan, nor, hi, z1))
    if random.random() < 0.3:               # 앞에 떨어져 놓인 낮은 돌
        w2 = random.uniform(0.25, 0.45)
        chunk(P + nor * (out + d / 2 + random.uniform(0.02, 0.15)) + tan * random.uniform(-0.2, 0.2), tan, nor,
              w2, w2 * random.uniform(0.8, 1.1), lo - 0.1, lo + random.uniform(0.18, 0.5), tone=random.uniform(0.92, 1.1))
    s += w * random.uniform(0.72, 0.9)     # 조금 겹치게(틈이 가늘게 남음)
rb.verts.index_update()
finish('Cliff_rocks', rb, M_ROCK, tints={v.index: rock_t[v] for v in rb.verts}, face_shade=True)

# ---- 4. 틈 사이로 보이는 어두운 바탕(원래 벽을 가림) ----
gb = bmesh.new(); prev = None
for s in np.arange(0, cum[-1], 0.15):
    P, tan, nor, lo, hi = at(s)
    a = gb.verts.new(P + nor * 0.30 + Vector((0, 0, lo - 0.1))); b = gb.verts.new(P + nor * 0.02 + Vector((0, 0, hi - 0.12)))
    if prev: gb.faces.new((prev[0], a, b, prev[1]))
    prev = (a, b)
finish('Cliff_gap', gb, M_GAP)

# ---- 5. 풀: 선반의 풀이 바위 윗면으로 삐죽삐죽 넘어옴 + 틈의 풀포기 + 옆면 이끼 ----
fb = bmesh.new(); grass_t = {}
def blade(base, dirv, ln, wd, zup, tone):
    side = Vector((-dirv.y, dirv.x, 0))
    vs = [fb.verts.new(base - side * wd / 2), fb.verts.new(base + side * wd / 2), fb.verts.new(base + dirv * ln + Vector((0, 0, zup)))]
    fb.faces.new(vs)
    for v in vs: grass_t[v] = (tone, tone, tone * 0.9)
for c, P, tan, nor, hi, z1 in tops:
    if z1 < hi - 0.11: continue             # 낮은 바위는 맨 돌로 둠
    for i in range(random.randint(4, 7)):   # 선반 쪽 가장자리에서 바깥으로 뻗는 풀 조각
        b0 = c - nor * random.uniform(0.02, 0.16) + tan * random.uniform(-0.4, 0.4); b0.z = max(z1, hi) + 0.015
        blade(b0, (nor + tan * random.uniform(-0.5, 0.5)).normalized(), random.uniform(0.22, 0.42), random.uniform(0.14, 0.24),
              -0.01, random.choice((0.85, 1.0, 1.0, 1.2)))
s = 0.3
while s < cum[-1]:                          # 바위 발치·틈의 풀포기
    P, tan, nor, lo, hi = at(s)
    b0 = P + nor * random.uniform(0.45, 0.6); b0.z = ground(b0.x, b0.y)
    for i in range(random.randint(2, 4)):
        d_ = (tan * random.uniform(-1, 1) + nor * random.uniform(-0.2, 0.6)).normalized()
        blade(b0 + tan * random.uniform(-0.08, 0.08), d_, random.uniform(0.04, 0.09), 0.07, random.uniform(0.14, 0.26), random.choice((1.0, 1.25, 1.45)))
    s += random.uniform(0.5, 1.3)
fb.verts.index_update()
finish('Cliff_grass', fb, M_GRASS, tints={v.index: grass_t[v] for v in fb.verts})

sc.render.resolution_x, sc.render.resolution_y = 640, 360
cam = sc.camera
th = math.radians(60); fwd = Vector((0, math.sin(th), -math.cos(th)))
def shot(name, target, scale):
    cam.data.ortho_scale = scale; cam.location = Vector(target) - fwd * 120
    sc.cycles.samples = 48; sc.render.filepath = os.path.join(ART, name); bpy.ops.render.render(write_still=True)
shot('cliff_test_v1_beach_raw.png', (0, 0.6, 1.1), 20)        # 해변 클로즈업과 같은 구도
trees = [o for o in bpy.data.objects if o.name.startswith('Tree_')]
for o in trees: o.hide_render = True                           # 확대 그림은 벽이 잘 보이게 나무를 잠깐 숨김(파일에는 그대로)
shot('cliff_test_v1_close_raw.png', (-4.3, 2.6, 1.4), 8)      # 시험 구간 확대
for o in trees: o.hide_render = False
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART, 'cliff_test_v1.blend'))
