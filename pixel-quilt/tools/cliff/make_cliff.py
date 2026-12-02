# 절벽 조각 A 만들기 (2026-12-02, 사용자 Gemini 그림 art/reference/cliff-gemini-2026-12-02.png 기준)
# Blender 5.3에서 실행: 스크립트 창에 붙여 넣고 실행하거나, MCP로 보낸다. 같은 SEED면 늘 같은 절벽이 나온다.
# 그림에서 읽은 특징:
#  - 세로로 긴 기둥 바위와 작은 덩어리 바위가 빽빽이 쌓임, 큰 면은 평평하고 모서리는 비스듬히 깎임(모따기)
#  - 큰 면에 가는 금 (→ 얕은 V자 홈으로 파서, 게임의 "오목한 틈 = 어두운 선" 규칙으로 그려지게)
#  - 윗면(하늘 보는 면)에 이끼, 이끼 위에 풀 덤불, 바위 사이 틈에 잔돌
# 좌표: Blender 기준 z가 위, 절벽 앞면은 -y 쪽(카메라 쪽)을 본다.
import bpy, bmesh, random, math
from mathutils import Vector, Matrix

SEED = 7
WIDTH, HEIGHT = 10.0, 7.0          # 절벽 조각 크기(m). 게임 고양이 키가 약 1
COL_NAME = 'Cliff_A'
rng = random.Random(SEED)

# ---------- 재질 ----------
def mat(name, hexcol):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    c = tuple(int(hexcol[i:i + 2], 16) / 255 for i in (1, 3, 5))
    b.inputs['Base Color'].default_value = (*[x ** 2.2 for x in c], 1)
    b.inputs['Roughness'].default_value = 1.0
    m.diffuse_color = (*[x ** 2.2 for x in c], 1)
    return m

M_ROCK = mat('Cliff_Rock', '#8d9198')    # 푸른 기 도는 회색 (그림의 밝은 면)
M_MOSS = mat('Cliff_Moss', '#557a2a')
M_GRASS = mat('Cliff_Grass', '#6f9a34')

# ---------- 모음 ----------
col = bpy.data.collections.get(COL_NAME)
if col:   # 다시 만들면 예전 것을 지움
    for o in list(col.objects): bpy.data.objects.remove(o, do_unlink=True)
else:
    col = bpy.data.collections.new(COL_NAME); bpy.context.scene.collection.children.link(col)

def add_obj(name, bm, mats):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    ob = bpy.data.objects.new(name, me); col.objects.link(ob)
    return ob

# ---------- 바위 한 개 ----------
def rock_bm(w, d, h, jitter=0.24, chamfer=0.13):
    """상자 모양에 흔들림을 준 볼록한 덩어리 → 큰 평평한 면 + 모서리 모따기"""
    bm = bmesh.new()
    pts = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (0, 1):
                pts.append(Vector((sx * w / 2 * (1 + rng.uniform(-jitter, jitter)),
                                   sy * d / 2 * (1 + rng.uniform(-jitter, jitter)),
                                   sz * h * (1 + rng.uniform(-jitter * 0.6, jitter * 0.6)))))
    # 면 가운데 근처에 점을 몇 개 더해서 면이 살짝 꺾이게 (모두 평평하면 너무 상자 같음)
    for _ in range(rng.randint(4, 8)):
        ax = rng.choice((0, 1, 2)); s = rng.choice((-1, 1))
        p = Vector((rng.uniform(-0.4, 0.4) * w, rng.uniform(-0.4, 0.4) * d, rng.uniform(0.1, 0.9) * h))
        if ax == 0: p.x = s * w / 2 * (1 + rng.uniform(0.0, jitter))
        elif ax == 1: p.y = s * d / 2 * (1 + rng.uniform(0.0, jitter))
        else: p.z = h * (1 + rng.uniform(0.0, jitter * 0.8)) if s > 0 else -h * rng.uniform(0, 0.05)   # 윗면이 뾰족·비스듬하게
        pts.append(p)
    vs = [bm.verts.new(p) for p in pts]
    bmesh.ops.convex_hull(bm, input=vs)
    for v in [v for v in bm.verts if not v.link_faces]: bm.verts.remove(v)
    # 거의 같은 평면의 삼각형을 합쳐 큰 면으로
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(6), verts=bm.verts[:], edges=bm.edges[:])
    # 모서리 모따기 (그림의 비스듬히 깎인 모서리)
    off = chamfer * min(w, d, h)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=off, segments=1, affect='EDGES', profile=0.5, clamp_overlap=True)   # 겹침 방지(작은 바위에서 가시 생김 막기)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return bm

def add_crack(bm, depth=0.035, gap=0.022):
    """앞쪽(-y)을 보는 넓은 면에 가는 금: 평행한 세 번 자르고 가운데 줄만 안으로 밀어 V자 홈"""
    fronts = [f for f in bm.faces if f.normal.y < -0.6 and f.calc_area() > 0.4]
    if not fronts: return
    f = max(fronts, key=lambda f: f.calc_area())
    c = f.calc_center_median()
    ang = rng.uniform(-1.2, 1.2) + (math.pi / 2 if rng.random() < 0.5 else 0)   # 금 방향 (앞면 위에서)
    along = Vector((math.cos(ang), 0, math.sin(ang)))
    nrm = Vector((-math.sin(ang), 0, math.cos(ang)))                              # 자르는 평면의 방향
    start = c + along * rng.uniform(-0.3, 0.3)
    L = rng.uniform(0.35, 0.8) * math.sqrt(f.calc_area())
    for k in (-1, 1):
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=start + nrm * gap * k, plane_no=nrm)
    res = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=start, plane_no=nrm)
    cut = [e for e in res['geom_cut'] if isinstance(e, bmesh.types.BMVert)]
    for v in cut:
        if not all(lf.normal.y < -0.5 for lf in v.link_faces): continue          # 앞면 안쪽 점만 (모서리 점을 밀면 가시가 생김)
        t = (v.co - start).dot(along)
        if abs(t) > L: continue
        v.co += Vector((0, 1, 0)) * depth * (1 - (t / L) ** 2)                    # 가운데가 깊고 끝으로 갈수록 얕게
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])

def finish_rock(name, bm, loc, rot):
    # 하늘을 보는 면은 이끼 (조금 기운 면까지)
    R = Matrix.Rotation(rot[2], 3, 'Z') @ Matrix.Rotation(rot[1], 3, 'Y') @ Matrix.Rotation(rot[0], 3, 'X')
    for f in bm.faces:
        n = R @ f.normal
        f.material_index = 1 if (n.z > 0.75 and rng.random() < 0.8) or (0.5 < n.z <= 0.75 and rng.random() < 0.35) else 0
    ob = add_obj(name, bm, [M_ROCK, M_MOSS])
    ob.location = loc; ob.rotation_euler = (rot[0], rot[1], rot[2])
    return ob

rocks = []
# ---------- 큰 기둥 바위: 왼쪽부터 기둥을 세우고 1~3개씩 쌓는다 ----------
x = -WIDTH / 2
i = 0
while x < WIDTH / 2:
    w = rng.uniform(0.7, 1.9)
    z = rng.uniform(-0.2, 0.3)
    y0 = rng.uniform(-0.6, 0.4)
    step = 0
    while z < HEIGHT - 0.6:
        h = min(rng.uniform(1.1, 3.2) if w > 1.1 else rng.uniform(0.6, 1.6), HEIGHT - z + 0.3)
        d = rng.uniform(0.9, 1.6)
        bm = rock_bm(w, d, h)
        if w * h > 1.6 and rng.random() < 0.65: add_crack(bm)
        if w * h > 3.0 and rng.random() < 0.4: add_crack(bm)
        # 위로 갈수록 조금씩 뒤로 물러나고(계단), 앞으로 살짝 기울여 윗면(이끼)이 정면에서도 보이게
        loc = Vector((x + w / 2 + rng.uniform(-0.1, 0.1), y0 + step * rng.uniform(0.1, 0.35) + rng.uniform(-0.3, 0.3), z))
        rot = (math.radians(rng.uniform(5, 14)), math.radians(rng.uniform(-7, 7)), math.radians(rng.uniform(-12, 12)))
        step += 1
        rocks.append(finish_rock(f'Rock_{i:02d}', bm, loc, rot)); i += 1
        z += h * rng.uniform(0.82, 0.98)       # 위 바위가 아래 바위에 살짝 겹쳐 앉도록
    x += w * rng.uniform(0.82, 0.95)

# ---------- 뒤쪽 채움 (틈 사이로 하늘이 보이지 않게, 어둡고 뒤에 있는 바위) ----------
for k in range(int(WIDTH / 1.4) + 2):
    w = rng.uniform(1.2, 2.2); h = rng.uniform(2.5, 4.0)
    for zz in (0, 2.8, 5.0):
        bm = rock_bm(w, 1.2, h)
        rocks.append(finish_rock(f'Back_{k:02d}_{int(zz)}', bm,
                                 Vector((-WIDTH / 2 + k * 1.4 + rng.uniform(-0.2, 0.2), 1.1, zz - 0.3)),
                                 (math.radians(8), 0, math.radians(rng.uniform(-6, 6)))))

# ---------- 잔돌: 바위 윗면과 바닥에 ----------
depsgraph = bpy.context.evaluated_depsgraph_get()
def top_spots(min_area=0.12):
    spots = []
    for ob in rocks:
        if ob.name.startswith('Back'): continue
        mw = ob.matrix_world
        for p in ob.data.polygons:
            n = (mw.to_3x3() @ p.normal).normalized()
            if n.z > 0.62 and p.area > min_area:
                spots.append((mw @ p.center, n, p.area))
    return spots

spots = top_spots()
j = 0
for (c, n, a) in spots:
    for _ in range(rng.randint(0, 2) if c.z < HEIGHT - 1 else 0):
        s = rng.uniform(0.14, 0.4)
        bm = rock_bm(s, s * rng.uniform(0.8, 1.2), s * rng.uniform(0.6, 1.0), jitter=0.3, chamfer=0.1)
        off = Vector((rng.uniform(-0.4, 0.4), rng.uniform(-0.4, 0.1), 0)) * math.sqrt(a)
        finish_rock(f'Pebble_{j:03d}', bm, c + off - Vector((0, 0, 0.03)), (rng.uniform(-0.3, 0.3), 0, rng.uniform(0, 6.28))); j += 1
for _ in range(40):    # 바닥 잔돌 무더기
    s = rng.uniform(0.15, 0.45)
    bm = rock_bm(s, s, s * 0.8, jitter=0.3, chamfer=0.1)
    finish_rock(f'Pebble_{j:03d}', bm, Vector((rng.uniform(-WIDTH / 2, WIDTH / 2), rng.uniform(-1.0, -0.4), -0.05)), (0, 0, rng.uniform(0, 6.28))); j += 1

# ---------- 풀 덤불: 이끼 낀 윗면 일부에, 가늘고 끝이 뾰족한 잎을 부채꼴로 ----------
def tuft_bm(size):
    bm = bmesh.new()
    for b in range(rng.randint(14, 24)):
        a = rng.uniform(0, 2 * math.pi)
        lean = rng.uniform(0.35, 0.9)
        L = size * rng.uniform(0.6, 1.0)
        wdt = size * 0.07
        base = Vector((math.cos(a), math.sin(a), 0)) * size * 0.15
        out = Vector((math.cos(a), math.sin(a), 0))
        side = Vector((-math.sin(a), math.cos(a), 0)) * wdt
        mid = base + out * L * lean * 0.45 + Vector((0, 0, L * 0.6))
        tip = base + out * L * lean + Vector((0, 0, L * (0.85 - lean * 0.3)))
        v = [bm.verts.new(base - side), bm.verts.new(base + side), bm.verts.new(mid + side * 0.6), bm.verts.new(mid - side * 0.6), bm.verts.new(tip)]
        bm.faces.new((v[0], v[1], v[2], v[3])); bm.faces.new((v[3], v[2], v[4]))
    return bm

t = 0
for (c, n, a) in spots:
    if rng.random() < 0.5:
        ob = add_obj(f'Grass_{t:02d}', tuft_bm(rng.uniform(0.6, 1.0)), [M_GRASS])
        ob.location = c + Vector((rng.uniform(-0.2, 0.2), rng.uniform(-0.2, 0.0), -0.02)); t += 1

# ---------- 보기 좋게: 해와 정면 카메라 (게임과 비슷한 각도) ----------
sun = bpy.data.objects.get('Cliff_Sun')
if not sun:
    sun = bpy.data.objects.new('Cliff_Sun', bpy.data.lights.new('Cliff_Sun', 'SUN')); col.objects.link(sun)
sun.data.energy = 3.0
sun.rotation_euler = (math.radians(50), math.radians(-25), math.radians(-30))
cam = bpy.data.objects.get('Cliff_Cam')
if not cam:
    cam = bpy.data.objects.new('Cliff_Cam', bpy.data.cameras.new('Cliff_Cam')); col.objects.link(cam)
cam.data.type = 'ORTHO'; cam.data.ortho_scale = WIDTH * 1.05
cam.location = (0, -20, HEIGHT / 2 + 2.4); cam.rotation_euler = (math.radians(83), 0, 0)   # 게임 말판 각도(거의 정면)
cam2 = bpy.data.objects.get('Cliff_Cam_Ref')
if not cam2:
    cam2 = bpy.data.objects.new('Cliff_Cam_Ref', bpy.data.cameras.new('Cliff_Cam_Ref')); col.objects.link(cam2)
cam2.data.type = 'ORTHO'; cam2.data.ortho_scale = WIDTH * 0.95
cam2.location = (0, -17, HEIGHT / 2 + 12); cam2.rotation_euler = (math.radians(55), 0, 0)     # 그림 각도(위에서 내려다봄)
bpy.context.scene.camera = cam
print('rocks', len(rocks), 'pebbles', j, 'grass', t)
