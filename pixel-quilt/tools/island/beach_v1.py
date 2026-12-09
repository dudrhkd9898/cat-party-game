# 냥봉섬 해변 클로즈업 1차 초안 (2026-12-09)
# 10차 섬(nyangbong_island_blockout_v10.blend)을 열어 섬·선반·얼굴은 그대로 두고, 해변 소품만 따로 물체로 놓아
# art/island/beach_v1.blend 로 저장한다(10차 파일은 고치지 않음). 렌더 beach_v1_raw.png + 칸 위치 beach_v1_cells.json.
# 해변 4칸(기획서 5장): 0 = 뗏목(출발, 왼쪽 해변), 갈림길 → 왼쪽 L1 = 모래 언덕 바위 / 오른쪽 R1 = 징검다리, R2 = 난파선 갑판(돛대로 첫 선반에 오름)
# 크기: 고양이 키 0.5, 체력 1칸 높이 차 약 0.45. 실행: python3 beach_v1.py (pip bpy 5.3)
import bpy, bmesh, math, json, os, random
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(HERE, '..', '..', '..', 'art', 'island')
random.seed(7)
bpy.ops.wm.open_mainfile(filepath=os.path.join(ART, 'nyangbong_island_blockout_v10.blend'))
sc = bpy.context.scene
dg = bpy.context.evaluated_depsgraph_get()
bvh = BVHTree.FromObject(bpy.data.objects['Island'], dg)

def ground(x, y):
    h = bvh.ray_cast(Vector((x, y, 60)), Vector((0, 0, -1)))
    return h[0].z if h[0] is not None else 0.0

# ---- 10차의 임시 뗏목·난파선·징검다리 지우기(같은 물체에 섞인 큰 나무 줄기는 남김) ----
wood = bpy.data.objects['Wood']
bm = bmesh.new(); bm.from_mesh(wood.data)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < 4.0], context='VERTS')
bm.to_mesh(wood.data); bm.free()
bpy.data.objects.remove(bpy.data.objects['RockProps'])   # 징검다리 돌 4개만 들어 있던 물체
bpy.data.objects.remove(bpy.data.objects['CatScale'])

col = bpy.data.collections.new('Beach_v1'); sc.collection.children.link(col)

def mat(name, rgb, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = 1.0
    if emit: b.inputs['Emission Color'].default_value = (*rgb, 1); b.inputs['Emission Strength'].default_value = emit
    return m
M = dict(log=mat('b_log', (0.36, 0.22, 0.12)), log2=mat('b_log2', (0.46, 0.29, 0.16)), rope=mat('b_rope', (0.72, 0.6, 0.38)),
         sail=mat('b_sail', (0.86, 0.8, 0.66)), hull=mat('b_hull', (0.30, 0.19, 0.11)), deck=mat('b_deck', (0.52, 0.36, 0.2)),
         stone=mat('b_stone', (0.55, 0.52, 0.5)), rock=mat('b_rock', (0.6, 0.5, 0.44)), moss=mat('b_moss', (0.42, 0.55, 0.25)),
         cat=mat('b_cat', (1, 1, 1), emit=0.6))

def add(name, bm_, m):
    me = bpy.data.meshes.new(name); bm_.to_mesh(me); bm_.free()
    for p in me.polygons: p.use_smooth = False
    o = bpy.data.objects.new(name, me); o.data.materials.append(m); col.objects.link(o); return o

def cyl(bm_, a, b, r, seg=7):
    """a→b 원기둥(통나무·돛대)"""
    a, b = Vector(a), Vector(b); d = b - a
    res = bmesh.ops.create_cone(bm_, segments=seg, radius1=r, radius2=r * 0.92, depth=d.length, cap_ends=True)
    rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
    bmesh.ops.transform(bm_, matrix=Matrix.Translation((a + b) / 2) @ rot, verts=res['verts'])

def box(bm_, c, s, rz=0.0, rx=0.0, ry=0.0):
    res = bmesh.ops.create_cube(bm_, size=1)
    m = Matrix.Translation(c) @ (Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')) @ Matrix.Diagonal((*s, 1))
    bmesh.ops.transform(bm_, matrix=m, verts=res['verts']); return res['verts']

def rock(bm_, c, r, sq=(1, 1, 0.55), flat_top=None, jit=0.12):
    """울퉁불퉁한 돌. flat_top 이 있으면 그 높이로 윗면을 평평하게(고양이가 서는 면)"""
    res = bmesh.ops.create_icosphere(bm_, subdivisions=1, radius=r)
    for v in res['verts']:
        v.co = Vector((v.co.x * sq[0], v.co.y * sq[1], v.co.z * sq[2])) * (1 + random.uniform(-jit, jit)) + Vector(c)
        if flat_top is not None and v.co.z > flat_top: v.co.z = flat_top

# ---- 0. 뗏목: 왼쪽 해변에 끌어올린 통나무 뗏목 ----
RAFT = Vector((-7.2, -2.75, 0.0)); RZ = 0.35
lb = bmesh.new(); rb = bmesh.new()
for i in range(6):
    off = (i - 2.5) * 0.24
    a = RAFT + Vector((-0.85, off, 0.16)); b = RAFT + Vector((0.85 + random.uniform(-.08, .08), off, 0.16))
    rotm = Matrix.Rotation(RZ, 3, 'Z')
    cyl(lb, RAFT + rotm @ (a - RAFT), RAFT + rotm @ (b - RAFT), 0.115)
for xx in (-0.55, 0.55):          # 가로대 + 밧줄
    p = Matrix.Rotation(RZ, 3, 'Z') @ Vector((xx, 0, 0.3))
    box(rb, RAFT + p, (0.08, 1.5, 0.06), rz=RZ)
mast_b = RAFT + Matrix.Rotation(RZ, 3, 'Z') @ Vector((-0.35, 0.1, 0.25)); mast_t = mast_b + Vector((0.05, 0.08, 1.45))
cyl(lb, mast_b, mast_t, 0.045)
add('Raft_logs', lb, M['log']); add('Raft_ropes', rb, M['rope'])
sb = bmesh.new(); v = box(sb, (mast_t + mast_b) / 2 + Matrix.Rotation(RZ, 3, 'Z') @ Vector((0.32, 0, 0.12)), (0.58, 0.02, 0.8), rz=RZ)
add('Raft_sail', sb, M['sail'])
cell0 = RAFT + Vector((0.25, -0.15, 0.3))

# ---- 왼쪽 L1: 모래 언덕(높이 약 0.95) 위로 반쯤 묻힌 평평한 바위, 첫 선반(약 2.05) 아래 ----
L1 = Vector((-7.6, 0.75, 0)); L1.z = ground(L1.x, L1.y)
kb = bmesh.new(); rock(kb, (L1.x, L1.y, L1.z), 0.55, sq=(1.15, 0.9, 0.75), flat_top=L1.z + 0.35)
rock(kb, (L1.x + 0.55, L1.y + 0.35, L1.z), 0.3, sq=(1, 1, 0.8))      # 옆 잔돌
add('L1_rock', kb, M['rock'])
mb = bmesh.new(); rock(mb, (L1.x, L1.y, L1.z + 0.33), 0.42, sq=(1.1, 0.8, 0.08), jit=0.05)
add('L1_moss', mb, M['moss'])
cellL1 = Vector((L1.x, L1.y, L1.z + 0.36))

# ---- 오른쪽 R1: 물길 위 징검다리 돌 4개(가운데 하나가 칸) ----
stb = bmesh.new(); stones = []
for i, x in enumerate((-1.3, -0.6, 0.1, 0.8)):
    y = -0.15 + random.uniform(-0.15, 0.15); z = 0.42   # 물길 물(윗면 약 0.45)보다 돌 윗면이 확실히 높게
    rock(stb, (x, y, z), 0.36, sq=(1.1, 0.95, 0.6), flat_top=z + 0.16, jit=0.1)
    stones.append(Vector((x, y, z + 0.16)))
add('R1_stones', stb, M['stone'])
cellR1 = stones[2]

# ---- 오른쪽 R2: 오른쪽 해변에 비스듬히 얹힌 난파선 + 첫 선반 쪽으로 기운 돛대 ----
SHIP = Vector((7.0, -0.55, 0.3)); SZ = 0.42; LIST = 0.22   # 방향, 옆으로 기운 정도
R = lambda v: SHIP + (Matrix.Rotation(SZ, 3, 'Z') @ Matrix.Rotation(LIST, 3, 'X')) @ Vector(v)
hb = bmesh.new()
res = bmesh.ops.create_cube(hb, size=1)
for v_ in res['verts']:        # 배 모양: 아래가 좁고 뱃머리(+x)가 뾰족
    x, y, z = v_.co
    w = 0.62 if z > 0 else 0.32
    if x > 0: w *= 0.35
    v_.co = R((x * 3.0, y * w * 2, z * 0.8 + 0.25))
for i in range(5):              # 뱃전 판자(군데군데 부서짐)
    if i == 3: continue
    x0 = -1.3 + i * 0.6
    box(hb, R((x0, 0.62, 0.7)), (0.5, 0.06, 0.18), rz=SZ, rx=LIST)
add('R2_hull', hb, M['hull'])
db = bmesh.new(); box(db, R((-0.35, 0, 0.66)), (2.0, 1.05, 0.06), rz=SZ, rx=LIST); add('R2_deck', db, M['deck'])
ab = bmesh.new()
mb_ = R((-0.2, 0.0, 0.66)); mt = Vector((6.75, 1.5, 2.55))          # 돛대 끝이 첫 선반(약 2.4) 가장자리에 걸침
cyl(ab, mb_, mt, 0.09)
cyl(ab, mt + Vector((-0.45, -0.15, -0.35)), mt + Vector((0.45, 0.15, -0.35)), 0.04)   # 가로 활대
add('R2_mast', ab, M['log2'])
cellR2 = R((-0.6, 0.0, 0.7))

# ---- 크기 비교 고양이(키 0.5): 뗏목 위 4마리 + 칸마다 1마리 ----
def cat(p):
    b = bmesh.new()
    rock(b, (p.x, p.y, p.z + 0.15), 0.15, sq=(1, 0.8, 1), jit=0)
    rock(b, (p.x, p.y - 0.04, p.z + 0.37), 0.13, sq=(1, 1, 1), jit=0)
    for s in (-1, 1):                                         # 귀
        r_ = bmesh.ops.create_cone(b, segments=4, radius1=0.05, radius2=0, depth=0.1)
        bmesh.ops.translate(b, vec=Vector((p.x + s * 0.07, p.y - 0.04, p.z + 0.5)), verts=r_['verts'])
    add('Cat', b, M['cat'])
for i in range(4): cat(cell0 + Matrix.Rotation(RZ, 3, 'Z') @ Vector(((i % 2 - 0.5) * 0.5, (i // 2 - 0.5) * 0.45, 0)))
for p in (cellL1, cellR1, cellR2): cat(p)

# ---- 카메라: 10차와 같은 각도(위에서 30°), 해변이 꽉 차게 ----
cam = sc.camera
th = math.radians(60); fwd = Vector((0, math.sin(th), -math.cos(th)))
cam.data.ortho_scale = 20; cam.location = Vector((0, 0.6, 1.1)) - fwd * 120
sc.cycles.samples = 48
sc.render.filepath = os.path.join(ART, 'beach_v1_raw.png')
bpy.ops.render.render(write_still=True)
cells = []
for name, p in (('0 뗏목(출발)', cell0), ('L1 바위', cellL1), ('R1 징검다리', cellR1), ('R2 난파선', cellR2)):
    q = world_to_camera_view(sc, cam, p + Vector((0, 0, 0.6)))
    cells.append(dict(name=name, u=q.x, v=q.y, z=round(p.z, 2)))
json.dump(cells, open(os.path.join(ART, 'beach_v1_cells.json'), 'w'), ensure_ascii=False)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART, 'beach_v1.blend'))
print('CELLS', cells)
