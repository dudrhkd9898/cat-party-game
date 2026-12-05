# 동굴 물웅덩이 미니게임 Blender 초안 (2026-12-05)
# 사용자 Blender(MCP)와 작업 공간(pip bpy)에서 같은 결과. 이미 있는 'Cave_' 모음은 지우고 다시 만듦.
# 좌표: Blender 기준 X 오른쪽, Y 뒤(화면 위쪽), Z 위. 카메라는 앞(-Y)에서 40° 내려다봄, 원근 없음.
# 크기: 고양이 0.4m, 큰 연잎 타원 3.0 × 2.2m(화면 가로의 약 70%), 화면 높이 약 2.45m(640×360에서 1m ≈ 147칸).
# 텍스처는 1m = 160칸 기준 밑그림을 Blender 안에서 그려 둠(사용자가 그 위에 그려서 바꿔 넣음):
#   cave_leaf_top.png 512×384(잎 윗면 색) + cave_leaf_top_glow.png(빛나는 곳, 흰색 = 빛남)
#   cave_leaf_side.png 1408×16(잎 두께 옆면), cave_rock.png 256×256(돌, 이어 붙는 무늬)
import math, random
import bpy, bmesh
import numpy as np
from mathutils import Vector

PX = 160                      # 텍스처 1m당 칸 수
LEAF_A, LEAF_B = 1.5, 1.1     # 큰 연잎 반지름(가로, 세로)
PITCH = math.radians(40)
SCREEN_H = 2.45
RNG = random.Random(7)

def hexc(h, a=1.0):
    h = h.lstrip('#'); r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin(r), lin(g), lin(b), a)
def hexs(h, a=1.0):   # 그림(텍스처)에 쓰는 색: 그대로의 sRGB 값 (재질 색은 hexc)
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)) + (a,)

# ---------- 지난 초안 지우기 ----------
for c in [c for c in bpy.data.collections if c.name.startswith('Cave_')]:
    for o in list(c.objects): bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.collections.remove(c)
# 처음 파일의 기본 큐브·빛은 치움(이름이 그대로일 때만)
for n, t in (('Cube', 'MESH'), ('Light', 'LIGHT')):
    o = bpy.data.objects.get(n)
    if o and o.type == t: bpy.data.objects.remove(o, do_unlink=True)
scene = bpy.context.scene
def coll(name):
    c = bpy.data.collections.new(name); scene.collection.children.link(c); return c
C3D, CMARK, CCAT = coll('Cave_3D'), coll('Cave_2D_자리표시'), coll('Cave_고양이_크기')

# ---------- 밑그림 텍스처 (Blender 안에서 그림) ----------
def make_image(name, w, h, rgba_fn, data=False):
    img = bpy.data.images.get(name)
    if img: bpy.data.images.remove(img)
    img = bpy.data.images.new(name, w, h, alpha=True)
    if data: img.colorspace_settings.name = 'Non-Color'   # 색 공간은 그리기 전에(나중에 바꾸면 그림이 지워짐)
    arr = rgba_fn(w, h).astype(np.float32)          # (h, w, 4), 아래 줄부터
    img.pixels.foreach_set(arr.ravel())
    img.file_format = 'PNG'; img.filepath_raw = f'//textures/{name}.png'
    img.pack()   # 파일 안에 넣어 둠(저장해도 남게). 사용자 그림으로 바꿀 때는 이미지 편집기에서 열기/바꾸기
    return img

def leaf_outline(theta, a=LEAF_A, b=LEAF_B, seed=0, notch=True):
    """연잎 가장자리 반지름(각도별): 타원 + 잔물결 + 얕은 홈 여러 개 + 오른쪽 깊은 V자 틈"""
    rr = a * b / math.sqrt((b * math.cos(theta)) ** 2 + (a * math.sin(theta)) ** 2)
    rr *= 1 + 0.018 * math.sin(7 * theta + seed) + 0.012 * math.sin(13 * theta + 2 * seed)
    # 얕은 홈(그림의 위·왼쪽·아래 홈): (각도°, 반폭°, 깊이 비율)
    for ang, hw, dep in [(92, 5, 0.07), (148, 4, 0.05), (212, 5, 0.06), (262, 4, 0.06), (304, 5, 0.07), (40, 4, 0.04)]:
        d = math.degrees(math.atan2(math.sin(theta - math.radians(ang + seed * 7)), math.cos(theta - math.radians(ang + seed * 7))))
        if abs(d) < hw: rr *= 1 - dep * (1 - abs(d) / hw)
    if notch:   # 오른쪽 V자 틈: 가장자리에서 반지름의 약 60%까지 들어감
        d = math.degrees(math.atan2(math.sin(theta), math.cos(theta)))
        hw = 13
        if abs(d) < hw: rr *= 0.38 + 0.62 * (abs(d) / hw) ** 1.3
    return rr

def leaf_mask(w, h, a=LEAF_A, b=LEAF_B):
    ys, xs = np.mgrid[0:h, 0:w]
    X = (xs + 0.5) / PX - w / PX / 2; Y = (ys + 0.5) / PX - h / PX / 2
    T = np.arctan2(Y, X); R = np.hypot(X, Y)
    Ro = np.vectorize(lambda t: leaf_outline(t, a, b))(T)
    return R <= Ro, R, T, Ro, X, Y

def leaf_top_color(w, h):
    m, R, T, Ro, X, Y = leaf_mask(w, h)
    out = np.zeros((h, w, 4))
    base = np.array(hexs('#2f6b4f')); out[m] = base
    # 16칸마다 옅은 칸선(그릴 때 크기 감 잡기용)
    grid = ((np.arange(w) % 16) == 0)[None, :] | ((np.arange(h) % 16) == 0)[:, None]
    out[m & grid] = np.array(hexs('#346f53'))
    # 가장자리 1칸 밝게, 앞쪽(카메라 쪽, 아래) 가장자리 바깥은 빨간 띠로 '앞' 표시
    edge = m & (R > Ro - 1.5 / PX); out[edge] = np.array(hexs('#9ff7e0'))
    front = (~m) & (R < Ro + 4 / PX) & (Y < -0.6); out[front] = np.array(hexs('#d94040'))
    return out

def leaf_top_glow(w, h):
    m, R, T, Ro, X, Y = leaf_mask(w, h)
    out = np.zeros((h, w, 4)); out[..., 3] = 1
    rng = np.random.default_rng(3)
    # 임시 잎맥: 가운데에서 뻗는 굵은 맥 + 갈라지는 가는 맥 (사용자가 다시 그릴 자리)
    angs = np.linspace(-np.pi, np.pi, 17)[:-1] + 0.1
    for a0 in angs:
        if abs(math.degrees(a0)) < 14: continue
        for k in range(int(1.8 * PX)):
            r = k / PX
            a1 = a0 + 0.08 * math.sin(r * 3 + a0)
            x, y = r * math.cos(a1), r * math.sin(a1)
            if r > leaf_outline(a1) - 0.04: break
            px, py = int((x + w / PX / 2) * PX), int((y + h / PX / 2) * PX)
            if 0 <= px < w and 0 <= py < h: out[py, px, :3] = 1
            if k > 40 and k % 34 == 0:   # 갈래
                for s in (-1, 1):
                    for j in range(int(0.25 * PX)):
                        a2 = a1 + s * 0.5; rx, ry = x + j / PX * math.cos(a2), y + j / PX * math.sin(a2)
                        if math.hypot(rx, ry) > leaf_outline(math.atan2(ry, rx)) - 0.04: break
                        qx, qy = int((rx + w / PX / 2) * PX), int((ry + h / PX / 2) * PX)
                        if 0 <= qx < w and 0 <= qy < h: out[qy, qx, :3] = 0.6
    edge = m & (R > Ro - 1.5 / PX); out[edge, :3] = 1
    out[~m, :3] = 0
    return out

def solid_guide(hex_base, hex_grid, step=16):
    def f(w, h):
        out = np.zeros((h, w, 4)); out[...] = hexs(hex_base)
        g = ((np.arange(w) % step) == 0)[None, :] | ((np.arange(h) % step) == 0)[:, None]
        out[g] = hexs(hex_grid); return out
    return f

IMG = {
    'top': make_image('cave_leaf_top', 512, 384, leaf_top_color),
    'glow': make_image('cave_leaf_top_glow', 512, 384, leaf_top_glow, data=True),
    'side': make_image('cave_leaf_side', 1408, 16, solid_guide('#163a35', '#1d4a43')),
    'rock': make_image('cave_rock', 256, 256, solid_guide('#2c2738', '#3a3349')),
}

# ---------- 재질 ----------
def mat_image(name, img, glow=None, glow_color='#9ff7e0', strength=4.0, rough=0.9):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); bs = nt.nodes.new('ShaderNodeBsdfPrincipled')
    bs.inputs['Roughness'].default_value = rough
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = img; tx.interpolation = 'Closest'
    nt.links.new(tx.outputs['Color'], bs.inputs['Base Color'])
    if glow is not None:
        tg = nt.nodes.new('ShaderNodeTexImage'); tg.image = glow; tg.interpolation = 'Closest'
        mul = nt.nodes.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 1
        mul.inputs[6].default_value = hexc(glow_color)
        nt.links.new(tg.outputs['Color'], mul.inputs[7])
        nt.links.new(mul.outputs[2], bs.inputs['Emission Color'])
        bs.inputs['Emission Strength'].default_value = strength
    nt.links.new(bs.outputs['BSDF'], out.inputs['Surface'])
    return m
def mat_color(name, hexv, emit=None, strength=0.0, rough=0.9, alpha=1.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True; bs = m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = hexc(hexv); bs.inputs['Roughness'].default_value = rough
    if emit: bs.inputs['Emission Color'].default_value = hexc(emit); bs.inputs['Emission Strength'].default_value = strength
    if alpha < 1: bs.inputs['Alpha'].default_value = alpha
    return m
M_TOP = mat_image('Cave_LeafTop', IMG['top'], IMG['glow'])
M_SIDE = mat_image('Cave_LeafSide', IMG['side'])
M_ROCK = mat_image('Cave_Rock', IMG['rock'])
M_WATER = mat_color('Cave_Water', '#24485a', rough=0.25)
M_SHADOW = mat_color('Cave_Shadow', '#0b0a10')

def link(obj, c=C3D): c.objects.link(obj); return obj

# ---------- 연잎 (윗면 + 두께) ----------
def make_leaf(name, a=LEAF_A, b=LEAF_B, seed=0, thick=0.06, rim=0.03, at=(0, 0, 0), rot=0.0, uv_scale=1.0):
    N, K = 192, 12
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    th = [i / N * 2 * math.pi for i in range(N)]
    ro = [leaf_outline(t, a, b, seed) for t in th]
    def z_of(f): return rim * max(0.0, (f - 0.8) / 0.2) ** 2
    rings = [[bm.verts.new((f * r * math.cos(t), f * r * math.sin(t), z_of(f))) for t, r in zip(th, ro)] for f in [(k + 1) / K for k in range(K)]]
    ctr = bm.verts.new((0, 0, 0))
    bot = [bm.verts.new((0.97 * r * math.cos(t), 0.97 * r * math.sin(t), -thick)) for t, r in zip(th, ro)]
    bctr = bm.verts.new((0, 0, -thick))
    top_faces = []
    for i in range(N):
        j = (i + 1) % N
        top_faces.append(bm.faces.new((ctr, rings[0][i], rings[0][j])))
        for k in range(K - 1):
            top_faces.append(bm.faces.new((rings[k][i], rings[k + 1][i], rings[k + 1][j], rings[k][j])))
    side_faces = [bm.faces.new((rings[-1][j], rings[-1][i], bot[i], bot[j])) for i in range(N) for j in [(i + 1) % N]]
    bot_faces = [bm.faces.new((bctr, bot[(i + 1) % N], bot[i])) for i in range(N)]
    bm.normal_update()
    W, H = 512 / PX, 384 / PX
    for f in top_faces + bot_faces:
        for l in f.loops:
            x, y = l.vert.co.x / uv_scale, l.vert.co.y / uv_scale
            l[uvl].uv = (x / W + 0.5, y / H + 0.5)
    # 옆면: 둘레 길이를 따라 펼침
    L = sum((rings[-1][(i + 1) % N].co - rings[-1][i].co).length for i in range(N)); s = [0.0]
    for i in range(N): s.append(s[-1] + (rings[-1][(i + 1) % N].co - rings[-1][i].co).length)
    for i, f in enumerate(side_faces):
        u0, u1 = s[i] / L, s[i + 1] / L
        for l in f.loops:
            v = 1.0 if l.vert in rings[-1] else 0.0
            l[uvl].uv = (u1 if l.vert in (rings[-1][(i + 1) % N], bot[(i + 1) % N]) else u0, v)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.materials.append(M_TOP); me.materials.append(M_SIDE)
    for p in me.polygons: p.material_index = 1 if abs(p.normal.z) < 0.5 else 0
    for p in me.polygons: p.use_smooth = False
    ob = link(bpy.data.objects.new(name, me)); ob.location = at; ob.rotation_euler.z = rot
    return ob
leaf = make_leaf('Cave_Leaf_Big')
for i, (r, x, y, rot) in enumerate([(0.25, -2.05, 0.35, 1.2), (0.33, 1.95, 1.0, -0.6), (0.22, 2.1, -0.15, 2.4), (0.28, -1.7, 1.25, 0.5), (0.2, -0.6, -1.55, -1.9), (0.3, 0.75, -1.6, 2.9), (0.24, -2.0, -0.9, 0.9), (0.18, 0.4, 1.45, -2.2)]):
    make_leaf(f'Cave_Leaf_Small_{i + 1}', a=r * LEAF_A / LEAF_B, b=r, seed=0, thick=0.025, rim=0.012, at=(x, y, -0.015), rot=rot, uv_scale=r / LEAF_B)

# ---------- 물 ----------
bpy.ops.mesh.primitive_plane_add(size=1)
water = bpy.context.active_object; water.name = 'Cave_Water'; water.scale = (9, 7, 1); water.location = (0, 0.6, -0.03)
for c in water.users_collection: c.objects.unlink(water)
link(water); water.data.materials.append(M_WATER)

# ---------- 종유석·석순 (돌 기둥) ----------
def spike(name, length, base, at, down=True, seed=0, bend=0.06, sides=8, rings=9):
    rng = random.Random(seed)
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')
    lean = (rng.uniform(-bend, bend), rng.uniform(-bend, bend))
    rows = []
    for k in range(rings + 1):
        t = k / rings
        r = base * (1 - t) ** 0.85 * (1 + 0.12 * math.sin(t * 11 + seed)) * (1 + (0.18 if k % 3 == 1 else 0) * (1 - t))   # 굵어졌다 가늘어지는 마디
        if k == rings: r = 0.004
        z = -t * length if down else t * length
        cx, cy = lean[0] * t * t * length, lean[1] * t * t * length
        rows.append([bm.verts.new((cx + r * math.cos(a) * rng.uniform(0.85, 1.12), cy + r * math.sin(a) * rng.uniform(0.85, 1.12), z)) for a in [2 * math.pi * i / sides for i in range(sides)]])
    faces = []
    for k in range(rings):
        for i in range(sides):
            j = (i + 1) % sides
            q = (rows[k][i], rows[k][j], rows[k + 1][j], rows[k + 1][i]) if down else (rows[k][i], rows[k + 1][i], rows[k + 1][j], rows[k][j])
            f = bm.faces.new(q); faces.append((f, k, i))
    cap = bm.faces.new(rows[0][::-1] if not down else rows[0])
    bm.normal_update()
    circ = 2 * math.pi * base
    for f, k, i in faces:
        for l in f.loops:
            kk = next(n for n in range(rings + 1) if l.vert in rows[n]); ii = rows[kk].index(l.vert)
            if ii == 0 and i == sides - 1: ii = sides
            l[uvl].uv = (ii / sides * circ * PX / 256, kk / rings * length * PX / 256)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(M_ROCK)
    ob = link(bpy.data.objects.new(name, me)); ob.location = at
    return ob

# 뒤쪽 낮은 천장(동굴 입술): 화면 위쪽 끝에 걸치고, 아래로 종유석이 매달림
bpy.ops.mesh.primitive_cube_add(size=1)
lip = bpy.context.active_object; lip.name = 'Cave_Ceiling_Back'
for c in lip.users_collection: c.objects.unlink(lip)
link(lip); lip.scale = (7.0, 1.6, 0.5); lip.location = (0, 2.35, 0.95); lip.data.materials.append(M_ROCK)
# 양옆 벽(화면 밖 테두리)
for sx in (-1, 1):
    bpy.ops.mesh.primitive_cube_add(size=1); w = bpy.context.active_object; w.name = f'Cave_Wall_{"L" if sx < 0 else "R"}'
    for c in w.users_collection: c.objects.unlink(w)
    link(w); w.scale = (1.0, 7.0, 3.0); w.location = (sx * 3.0, 0.5, 1.0); w.data.materials.append(M_ROCK)
# 매달린 종유석: (x, y, 길이, 밑동 굵기) 큰 것은 양쪽 모서리, 가운데는 가늘고 짧게
HANG = [(-2.0, 1.75, 0.6, 0.30), (-1.6, 1.7, 0.45, 0.2), (-1.25, 1.75, 0.35, 0.14), (-2.3, 1.6, 0.55, 0.24),
        (-0.45, 1.75, 0.22, 0.08), (0.55, 1.75, 0.26, 0.09),
        (1.2, 1.75, 0.38, 0.15), (1.6, 1.7, 0.48, 0.22), (2.05, 1.75, 0.62, 0.3), (2.35, 1.6, 0.5, 0.2)]
for i, (x, y, L, b) in enumerate(HANG):
    spike(f'Cave_Stalactite_{i + 1}', L, b, (x, y - 0.15, 0.72), down=True, seed=i + 1)
# 떨어지는 종유석(공중) + 떨어질 자리 그림자
spike('Cave_Stalactite_Falling', 0.45, 0.12, (-0.55, 0.6, 1.15), down=True, seed=99, bend=0.0)
bpy.ops.mesh.primitive_circle_add(vertices=24, radius=0.13, fill_type='NGON')
sh = bpy.context.active_object; sh.name = 'Cave_FallShadow'
for c in sh.users_collection: c.objects.unlink(sh)
link(sh); sh.location = (-0.55, 0.6, 0.034); sh.data.materials.append(M_SHADOW)
# 앞쪽 석순(아래 왼쪽·오른쪽 모서리)
GROUND = [(-1.95, -1.75, 1.1, 0.28), (-2.25, -1.55, 0.75, 0.22), (-1.65, -2.0, 0.6, 0.18), (-2.2, -2.05, 1.35, 0.3), (-1.8, -1.45, 0.45, 0.12),
          (1.95, -1.75, 1.0, 0.28), (2.25, -1.5, 0.8, 0.22), (1.65, -2.05, 0.55, 0.17), (2.2, -2.05, 1.3, 0.3), (1.75, -1.4, 0.4, 0.12)]
for i, (x, y, L, b) in enumerate(GROUND):
    spike(f'Cave_Stalagmite_{i + 1}', L, b, (x, y, -0.05), down=False, seed=50 + i)
# 석순 밑동 바위
for sx in (-1, 1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=1)
    rk = bpy.context.active_object; rk.name = f'Cave_Rock_Front_{"L" if sx < 0 else "R"}'
    for c in rk.users_collection: c.objects.unlink(rk)
    link(rk); rk.scale = (0.75, 0.6, 0.25); rk.location = (sx * 2.05, -1.8, -0.05); rk.data.materials.append(M_ROCK)

# ---------- 2D 자리 표시(사용자가 그려 넣을 것) ----------
def marker(name, loc, size=0.12, shape='PLAIN_AXES'):
    e = bpy.data.objects.new(name, None); e.empty_display_type = shape; e.empty_display_size = size; e.location = loc; CMARK.objects.link(e); return e
for i, (x, y) in enumerate([(-2.05, -1.55), (-1.75, -1.85), (-2.35, -1.25), (-1.9, -1.15), (2.05, -1.55), (1.75, -1.85), (2.35, -1.25), (1.9, -1.15)]):
    marker(f'버섯_{i + 1}', (x, y, 0.15))
for i, (x, y) in enumerate([(-1.45, 1.25), (1.75, 1.45), (-2.25, 0.0), (2.0, 0.25), (-0.95, -1.5), (1.15, -1.55)]):
    marker(f'꽃봉오리_{i + 1}', (x, y, 0.0))
for i, (x, y) in enumerate([(-1.85, 0.85), (1.6, 1.15), (0.2, -1.6), (-2.3, -0.6)]):
    marker(f'가는풀_{i + 1}', (x, y, 0.0))
marker('찢긴구멍', (-0.85, -0.35, 0.04), 0.2, 'CIRCLE').rotation_euler.x = math.pi / 2
marker('물방울_1', (0.6, 0.55, 0.9)); marker('물방울_2', (0.25, 0.9, 1.1))
marker('물결_시작', (2.2, -0.2, 0.0), 0.3, 'SINGLE_ARROW').rotation_euler.y = -math.pi / 2

# ---------- 고양이 크기 표시(0.4m, 실제 고양이는 게임에서 사용자 고양이로) ----------
def cat(name, hexv, x, y, z=0.03):
    mat = mat_color(f'Cave_Cat_{name}', hexv)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.12)
    hd = bpy.context.active_object; hd.name = f'고양이_{name}'; hd.location = (x, y, z + 0.28)
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.07, depth=0.18)
    bd = bpy.context.active_object; bd.location = (x, y, z + 0.09)
    for o in (hd, bd):
        for c in o.users_collection: c.objects.unlink(o)
        CCAT.objects.link(o); o.data.materials.append(mat)
    bd.parent = hd; bd.location = (0, 0, -0.19)
    return hd
cat('치즈', '#E39446', -0.1, 0.05); cat('고등어', '#8E9BB1', -0.75, 0.4, 0.33); cat('턱시도', '#34333B', 0.6, -0.25); cat('딸기', '#E9A0B4', 1.0, -1.42, -0.22)

# ---------- 빛 ----------
world = scene.world or bpy.data.worlds.new('World'); scene.world = world; world.use_nodes = True
bg = world.node_tree.nodes.get('Background'); bg.inputs['Color'].default_value = hexc('#15131f'); bg.inputs['Strength'].default_value = 0.45
def light(name, kind, loc, color, energy, size=0.5):
    ld = bpy.data.lights.new(name, kind); ld.color = hexc(color)[:3]; ld.energy = energy
    if kind == 'AREA': ld.size = size
    if kind == 'POINT': ld.shadow_soft_size = size
    ob = bpy.data.objects.new(name, ld); ob.location = loc; C3D.objects.link(ob); return ob
lw = light('Cave_Light_Ceiling_Warm', 'AREA', (-0.3, 0.4, 3.2), '#ffe2b0', 150, 1.2)            # 천장 틈의 약한 따뜻한 빛
light('Cave_Light_Leaf_Glow', 'AREA', (0, 0, 0.05), '#7ff0d8', 60, 3.0).rotation_euler.x = math.pi  # 잎 빛(아래에서 위로) → 고양이 림 라이트
for i, (x, y, col) in enumerate([(-2.0, -1.6, '#7ff0d8'), (2.0, -1.6, '#7ff0d8'), (-1.8, -1.9, '#c79bff'), (1.8, -1.9, '#c79bff')]):
    light(f'Cave_Light_Mushroom_{i + 1}', 'POINT', (x, y, 0.25), col, 8, 0.1)

# ---------- 카메라 (40° 내려다보기, 원근 없음) ----------
cam = scene.camera if scene.camera else bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
if cam.name not in scene.collection.objects and not cam.users_collection: scene.collection.objects.link(cam)
scene.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = SCREEN_H * 16 / 9
d = Vector((0, math.cos(PITCH), -math.sin(PITCH))); up = Vector((0, math.sin(PITCH), math.cos(PITCH)))
tgt = Vector((0, 0, 0)) + up * 0.245          # 연잎 가운데가 화면 가운데보다 조금 아래
cam.location = tgt - d * 15; cam.rotation_euler = (math.pi / 2 - PITCH, 0, 0)
cam.data.clip_start = 0.1; cam.data.clip_end = 40
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = 640, 360, 100
try: scene.render.filter_size = 0.0
except Exception: pass
try: scene.render.engine = 'BLENDER_EEVEE'
except Exception: pass

# ---------- 픽셀 번짐 비슷하게: 컴포지터 Glare(안개 번짐) ----------
try:
    ng = bpy.data.node_groups.get('Cave_Compositor') or bpy.data.node_groups.new('Cave_Compositor', 'CompositorNodeTree')
    ng.nodes.clear()
    rl = ng.nodes.new('CompositorNodeRLayers'); gl = ng.nodes.new('CompositorNodeGlare')
    for k, v in (('glare_type', 'FOG_GLOW'), ('threshold', 1.0), ('size', 7), ('mix', -0.6)):
        try: setattr(gl, k, v)
        except Exception: pass
    for sock, v in (('Type', 'Fog Glow'), ('Threshold', 1.0), ('Strength', 0.6), ('Size', 0.3)):
        try: gl.inputs[sock].default_value = v
        except Exception: pass
    try:
        go = ng.nodes.new('NodeGroupOutput'); ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
        ng.links.new(rl.outputs['Image'], gl.inputs['Image']); ng.links.new(gl.outputs['Image'], go.inputs[0])
        scene.compositing_node_group = ng
    except Exception as e:
        print('컴포지터 연결 다른 방식 필요:', e)
except Exception as e:
    print('컴포지터 설정 건너뜀:', e)

print('완료: 물체', len(C3D.objects), '자리표시', len(CMARK.objects), '고양이', len(CCAT.objects))
