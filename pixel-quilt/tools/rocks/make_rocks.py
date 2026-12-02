# 바위 모델 20가지 만들기 (2026-12-02)
# Blender 5.3에서 실행: MCP로 보내거나 스크립트 창에서 실행. 같은 SEED면 늘 같은 바위가 나온다.
#
# 레퍼런스에서 가져온 것 (Low Poly Stones, Stylized Free Rocks, 사용자 절벽 그림 2장)
#  1) 쪼개진 틈: 바위를 평면으로 갈라 조각 사이에 좁은 틈을 두고(진짜로 쪼개진 모양), 큰 면에는 꺾은선으로 이어진 가는 V자 금.
#     틈과 금 안쪽은 빛이 덜 들어가서 어둡게 칠한다(아래 3).
#  2) 모양 (사용자 그림 기준): 기다란 기둥 바위(5~7각 기둥, 비스듬히 잘린 윗면, 가로로 부러지거나 세로로 쪼개짐),
#     절벽 벽을 이루는 거대하고 넓은 바위(앞면이 큰 평면 몇 장으로 깎이고, 여러 덩어리가 앞뒤로 엇갈림),
#     중간 덩어리 바위, 자잘한 돌(잔돌 무더기). 모서리는 모두 비스듬히 깎임(모따기), 모서리 귀퉁이는 떨어져 나간 면.
#  3) 밝기: 빛의 방향은 게임 화면의 진짜 빛이 맡고, 바위 색에는 "튀어나온 정도"만 굽는다.
#     튀어나온 면·모따기 테두리 = 밝게, 움푹한 면·틈·금 안쪽 = 어둡게 (레퍼런스 텍스처와 같은 경향, 밝기 차이 ±15% 정도).
#     같은 면은 같은 색 (2026-12-02 사용자 결정: 면 안에서 얼룩지지 않게, 그림자 지면 어차피 달라짐).
#  윗면(하늘 보는 면)은 일부 이끼.
# 좌표: z가 위, 앞면은 -y(카메라 쪽). 모델마다 바닥 가운데가 원점.
import bpy, bmesh, random, math, os
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

SEED = 11
COL_NAME = 'Rocks_20'
ROCK_HEX = '#8d9198'   # 푸른 기 도는 회색 (그림의 밝은 면)
MOSS_HEX = '#5f7f2e'

def to_lin(hexc):
    return [((int(hexc[i:i + 2], 16) / 255)) ** 2.2 for i in (1, 3, 5)]

# ---------- 볼록한 덩어리 다루기 (점 목록 ↔ 껍질) ----------
def hull(pts):
    bm = bmesh.new()
    vs = [bm.verts.new(p) for p in pts]
    bmesh.ops.convex_hull(bm, input=vs)
    for v in [v for v in bm.verts if not v.link_faces]: bm.verts.remove(v)
    return bm

def clip(pts, co, no):
    """평면으로 잘라 no 반대쪽만 남김 (볼록한 채로)"""
    bm = hull(pts)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, clear_outer=True)
    out = [v.co.copy() for v in bm.verts]; bm.free()
    return out

def center(pts):
    return sum(pts, Vector()) / len(pts)

def size_of(pts):
    xs = [p.x for p in pts]; ys = [p.y for p in pts]; zs = [p.z for p in pts]
    return Vector((max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs)))

def chips(pts, rng, n, depth=(0.08, 0.2), prefer=None):
    """귀퉁이가 떨어져 나간 면: 껍질의 꼭짓점 근처를 비스듬한 평면으로 깎음"""
    for _ in range(n):
        c = center(pts); s = min(size_of(pts))
        cand = pts if prefer is None else [p for p in pts if prefer(p, c)] or pts
        p = rng.choice(cand)
        d = (p - c).normalized()
        d = (d + Vector((rng.uniform(-.35, .35), rng.uniform(-.35, .35), rng.uniform(-.35, .35)))).normalized()
        new = clip(pts, p - d * s * rng.uniform(*depth), d)
        if len(new) >= 4: pts = new
    return pts

def split(pts, co, no, gap, rng, twist=0.03):
    """평면으로 쪼갬: 두 조각 사이에 틈, 한쪽은 살짝 비틀어 진짜 갈라진 것처럼"""
    a = clip(pts, co, no); b = clip(pts, co, -no)
    R = Matrix.Rotation(rng.uniform(-twist, twist), 3, Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1))).normalized())
    b = [co + R @ (p - co) + no * gap for p in b]
    return [x for x in (a, b) if len(x) >= 4]

def solid(pts, chamfer):
    """볼록한 덩어리 → 큰 평평한 면 + 모서리 모따기"""
    bm = hull(pts)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(5), verts=bm.verts[:], edges=bm.edges[:])
    sz = min(size_of(pts))
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=chamfer * sz, segments=1, affect='EDGES', profile=0.5, clamp_overlap=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return bm

# ---------- 금: 큰 면에 꺾은선으로 이어진 V자 홈 ----------
def groove(bm, f_no, start, along, L, depth, gap, taper_s, taper_e):
    """start에서 along 방향으로 길이 L. 평행한 세 번 자르고 가운데 줄만 안으로 밀어 넣음"""
    cut_no = f_no.cross(along).normalized()
    for k in (-1, 1):
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=start + cut_no * gap * k, plane_no=cut_no)
    res = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=start, plane_no=cut_no)
    for v in [g for g in res['geom_cut'] if isinstance(g, bmesh.types.BMVert)]:
        t = (v.co - start).dot(along)
        if t < 0 or t > L: continue
        if abs((v.co - start).dot(f_no)) > 0.05: continue                      # 같은 면 위의 점만
        if not all(lf.normal.dot(f_no) > 0.8 for lf in v.link_faces): continue  # 모서리 점을 밀면 가시가 생김
        u = t / L
        k = min(1.0, (u / 0.25) if taper_s else 1.0, ((1 - u) / 0.25) if taper_e else 1.0)
        v.co -= f_no * depth * k

def cracks(bm, rng, n, min_area, depth=0.035, gap=0.02, front_only=False):
    for _ in range(n):
        faces = [f for f in bm.faces if f.calc_area() > min_area and (not front_only or f.normal.y < -0.5)]
        if not faces: return
        f = max(faces, key=lambda f: f.calc_area() * rng.uniform(0.6, 1.0))
        no = f.normal.copy(); c = f.calc_center_median()
        r = math.sqrt(f.calc_area())
        # 면 위의 방향 두 개
        t1 = (f.verts[1].co - f.verts[0].co).normalized(); t2 = no.cross(t1)
        ang = rng.uniform(0, math.pi)
        d = (t1 * math.cos(ang) + t2 * math.sin(ang)).normalized()
        p = c - d * r * rng.uniform(0.25, 0.45)
        segs = rng.randint(2, 4)
        for s in range(segs):
            L = r * rng.uniform(0.18, 0.32)
            groove(bm, no, p, d, L, depth, gap, s == 0, s == segs - 1)
            p = p + d * L
            turn = rng.uniform(0.25, 0.7) * rng.choice((-1, 1))                 # 꺾이는 금
            d = (d * math.cos(turn) + no.cross(d) * math.sin(turn)).normalized()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])

def merge(bms):
    """여러 조각을 한 메시로"""
    me = bpy.data.meshes.new('_tmp'); out = bmesh.new()
    for b in bms:
        b.to_mesh(me); out.from_mesh(me); b.free()
    bpy.data.meshes.remove(me)
    return out

# ---------- 밝기 굽기: 튀어나온 정도 ----------
_dirs = []
_r = random.Random(1)
for _ in range(40):                       # 반구 방향 (코사인 가중)
    u, v = _r.random(), _r.random()
    rr = math.sqrt(u); th = 2 * math.pi * v
    _dirs.append(Vector((rr * math.cos(th), rr * math.sin(th), math.sqrt(1 - u))))

def bake_color(bm, rng, moss_prob, tint):
    bm.normal_update(); bm.faces.ensure_lookup_table()
    # 같은 평면의 조각(금을 파면서 잘린 면)은 다시 한 면으로
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(0.5), verts=bm.verts[:], edges=bm.edges[:])
    bm.normal_update(); bm.faces.ensure_lookup_table()
    tree = BVHTree.FromBMesh(bm)
    pts = [v.co for v in bm.verts]; c0 = center(pts); R = max(size_of(pts)) / 2
    maxd = R * 0.6
    rock = Vector(to_lin(ROCK_HEX)) * tint; moss = Vector(to_lin(MOSS_HEX))
    vals = []
    for f in bm.faces:
        n = f.normal; c = f.calc_center_median()
        # (가) 열린 정도: 면에서 반구로 빛을 쏴서 막히지 않는 비율 (틈·금·움푹한 곳 = 낮음)
        a = Vector((1, 0, 0)) if abs(n.x) < 0.9 else Vector((0, 1, 0))
        t1 = n.cross(a).normalized(); t2 = n.cross(t1)
        hit = 0
        for d in _dirs:
            w = t1 * d.x + t2 * d.y + n * d.z
            if tree.ray_cast(c + n * 0.003, w, maxd)[0] is not None: hit += 1
        ao = 1 - hit / len(_dirs)
        # (나) 볼록함: 이웃 면과 꺾인 각도 (볼록 +, 오목 -). 모따기 테두리는 양쪽이 볼록이라 밝게
        conv = []
        for e in f.edges:
            if len(e.link_faces) == 2:
                ang = e.calc_face_angle(0)
                conv.append(ang if e.is_convex else -ang)
        cv = max(-0.8, min(0.8, sum(conv) / max(len(conv), 1)))
        # (다) 튀어나옴: 덩어리 가운데에서 면이 얼마나 바깥에 있는지
        pr = max(0.0, min(1.0, (c - c0).dot(n) / R))
        b = 0.74 + 0.26 * ao + 0.14 * cv + 0.10 * (pr - 0.5)
        is_moss = n.z > 0.62 and f.calc_area() > (0.18 * R) ** 2 and rng.random() < moss_prob   # 넓은 윗면만 (금·틈 안쪽 제외)
        col = (moss if is_moss else rock) * max(0.6, min(1.15, b))
        vals.append(col)
    return vals

# ---------- 모양 4종 ----------
def pillar(rng):
    """기다란 기둥 바위: 5~7각 기둥, 위가 조금 좁고, 윗면은 비스듬히 잘림, 가로로 부러지거나 세로로 쪼개짐"""
    sides = rng.randint(5, 7); rx = rng.uniform(0.45, 0.75); ry = rx * rng.uniform(0.7, 1.0)
    h = rng.uniform(1.6, 3.2); taper = rng.uniform(0.8, 0.95)
    angs = sorted(rng.uniform(0, 2 * math.pi) for _ in range(sides))
    off = Vector((rng.uniform(-.1, .1), rng.uniform(-.1, .1), 0)) * rx
    pts = []
    for a in angs:
        k = rng.uniform(0.85, 1.12)
        pts.append(Vector((math.cos(a) * rx * k, math.sin(a) * ry * k, 0)))
        pts.append(Vector((math.cos(a) * rx * k * taper, math.sin(a) * ry * k * taper, h)) + off)
    # 윗면: 비스듬한 평면 1~2번
    for _ in range(rng.randint(1, 2)):
        tilt = math.radians(rng.uniform(14, 34)); az = rng.uniform(0, 2 * math.pi)
        no = Vector((math.sin(tilt) * math.cos(az), math.sin(tilt) * math.sin(az), math.cos(tilt)))
        pts = clip(pts, Vector((0, 0, h * rng.uniform(0.82, 0.95))), no)
    pts = chips(pts, rng, rng.randint(3, 5), (0.12, 0.28), prefer=lambda p, c: p.z > c.z)   # 윗부분 귀퉁이
    pts = chips(pts, rng, rng.randint(2, 4), (0.08, 0.18))                                   # 옆 모서리 (세로로 긴 깎인 면)
    pieces = [pts]
    r = rng.random()
    if r < 0.45:     # 가로로 부러짐 (기울어진 금)
        tilt = math.radians(rng.uniform(5, 22)); az = rng.uniform(0, 2 * math.pi)
        no = Vector((math.sin(tilt) * math.cos(az), math.sin(tilt) * math.sin(az), math.cos(tilt)))
        pieces = split(pts, Vector((0, 0, h * rng.uniform(0.35, 0.65))), no, rng.uniform(0.012, 0.022), rng, 0.004)
    elif r < 0.75:   # 세로로 쪼개짐
        az = rng.uniform(0, math.pi)
        no = Vector((math.cos(az), math.sin(az), rng.uniform(-0.15, 0.15))).normalized()
        pieces = split(pts, Vector((rng.uniform(-.08, .08) * rx, 0, 0)), no, rng.uniform(0.012, 0.022), rng, 0.003)
    bms = [solid(p, rng.uniform(0.07, 0.11)) for p in pieces]   # 쪼갠 뒤엔 깎지 않음 (틈 사이로 구멍이 뚫려 보임)
    for b in bms: cracks(b, rng, rng.randint(1, 2), 0.25, depth=0.03, gap=0.016)
    return merge(bms), 0.45

def wall(rng):
    """절벽 벽을 이루는 거대하고 넓은 바위: 앞면이 큰 평면 몇 장, 여러 덩어리가 앞뒤로 엇갈림"""
    w = rng.uniform(3.0, 5.0); h = rng.uniform(2.4, 4.0); d = rng.uniform(0.9, 1.4)
    pts = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (0, 1):
                pts.append(Vector((sx * w / 2 * rng.uniform(0.9, 1.05), sy * d / 2 * rng.uniform(0.85, 1.1), sz * h * rng.uniform(0.9, 1.05))))
    # 앞면을 큰 평면 몇 장으로 깎기 (조금씩 다른 방향을 보게)
    for _ in range(rng.randint(3, 5)):
        no = Vector((rng.uniform(-0.28, 0.28), -1, rng.uniform(-0.15, 0.3))).normalized()   # 앞면은 거의 평평, 살짝씩만 다른 방향
        co = Vector((rng.uniform(-w / 2, w / 2), -d / 2 + rng.uniform(0.05, 0.25), rng.uniform(0, h)))
        new = clip(pts, co, no)
        if len(new) >= 4: pts = new
    pts = chips(pts, rng, rng.randint(3, 6), (0.08, 0.2))
    # 큰 틈으로 2~4덩어리로 쪼갬 (세로·비스듬히), 덩어리마다 앞뒤 위치가 조금씩 다름
    pieces = [pts]
    for _ in range(rng.randint(1, 3)):
        pieces.sort(key=lambda p: -size_of(p).x * size_of(p).z)
        big = pieces.pop(0); c = center(big)
        az = rng.uniform(-0.6, 0.6) + (0 if rng.random() < 0.7 else math.pi / 2)
        no = Vector((math.cos(az), rng.uniform(-0.1, 0.1), math.sin(az))).normalized()
        two = split(big, c + Vector((rng.uniform(-.2, .2), 0, rng.uniform(-.2, .2))) * size_of(big).x, no, rng.uniform(0.012, 0.022), rng, 0.002)
        if len(two) == 2:   # 덩어리마다 앞뒤로 조금 엇갈림
            two[1] = [p + Vector((0, rng.uniform(-0.05, 0.09), 0)) for p in two[1]]
        pieces += two
    bms = [solid(p, rng.uniform(0.06, 0.09)) for p in pieces]
    for b in bms: cracks(b, rng, rng.randint(1, 3), 0.6, depth=0.04, gap=0.02, front_only=True)
    return merge(bms), 0.35

def boulder(rng):
    """중간 덩어리 바위: 찌그러진 공 모양을 큰 면으로 깎음"""
    sx, sy, sz = rng.uniform(1.0, 1.8), rng.uniform(0.8, 1.4), rng.uniform(0.8, 1.4)
    pts = []
    for _ in range(rng.randint(18, 28)):
        u, v = rng.uniform(-1, 1), rng.uniform(0, 2 * math.pi)
        r = math.sqrt(1 - u * u)
        pts.append(Vector((r * math.cos(v) * sx / 2, r * math.sin(v) * sy / 2, (u + 1) / 2 * sz)) * rng.uniform(0.85, 1.05))
    pts = [Vector((p.x, p.y, max(p.z, 0.0))) for p in pts]
    pts = chips(pts, rng, rng.randint(4, 8), (0.1, 0.22))
    pieces = [pts]
    if rng.random() < 0.4:
        no = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-0.3, 0.3))).normalized()
        pieces = split(pts, center(pts), no, rng.uniform(0.015, 0.03), rng, 0.01)
    bms = [solid(p, rng.uniform(0.08, 0.12)) for p in pieces]
    for b in bms: cracks(b, rng, rng.randint(0, 1), 0.3, depth=0.03, gap=0.015)
    return merge(bms), 0.5

def small_stone(rng, s):
    pts = [Vector((rng.uniform(-1, 1) * s, rng.uniform(-1, 1) * s * 0.9, rng.uniform(0, 1) * s * rng.uniform(0.5, 0.9))) for _ in range(rng.randint(9, 14))]
    pts = chips(pts, rng, rng.randint(1, 3), (0.08, 0.2))
    return pts

def rubble(rng, kind):
    """자잘한 돌: 무더기(돌 9~16개를 큰 것부터 쌓음) 또는 납작한 돌 몇 개"""
    n = rng.randint(9, 16) if kind == 'pile' else rng.randint(4, 7)
    R = rng.uniform(0.45, 0.7) if kind == 'pile' else rng.uniform(0.5, 0.8)
    sizes = sorted((rng.uniform(0.12, 0.3) if kind == 'pile' else rng.uniform(0.18, 0.34) for _ in range(n)), reverse=True)
    bms, placed = [], []          # placed: (x, y, 윗면 높이, 크기)
    for s in sizes:
        pts = small_stone(rng, s)
        if kind == 'flat': pts = [Vector((p.x, p.y, p.z * 0.5)) for p in pts]
        a = rng.uniform(0, 2 * math.pi); rr = R * math.sqrt(rng.random()) * (0.6 if kind == 'pile' else 1.0)
        x, y = math.cos(a) * rr, math.sin(a) * rr
        # 먼저 놓인 돌 위에 걸쳐 앉기 (가운데가 높은 무더기)
        z = 0.0
        for (px, py, top, ps) in placed:
            if math.hypot(x - px, y - py) < (s + ps) * 0.8: z = max(z, top - s * 0.45)
        rot = Matrix.Rotation(rng.uniform(0, 6.3), 3, 'Z') @ Matrix.Rotation(rng.uniform(-.35, .35), 3, 'X')
        pts = [rot @ p + Vector((x, y, z)) for p in pts]
        placed.append((x, y, max(p.z for p in pts), s))
        bms.append(solid(pts, rng.uniform(0.08, 0.14)))
    return merge(bms), 0.25

# ---------- 20가지 ----------
PLAN = [('Pillar', pillar)] * 7 + [('Wall', wall)] * 5 + [('Boulder', boulder)] * 4 + \
       [('Rubble', lambda r: rubble(r, 'pile'))] * 2 + [('Rubble', lambda r: rubble(r, 'flat'))] * 2
KOR = {'Pillar': '기둥', 'Wall': '넓은 벽', 'Boulder': '덩어리', 'Rubble': '잔돌'}

def get_material():
    m = bpy.data.materials.get('Rock20') or bpy.data.materials.new('Rock20')
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get('Principled BSDF')
    ca = nt.nodes.get('RockCol') or nt.nodes.new('ShaderNodeVertexColor')
    ca.name = 'RockCol'; ca.layer_name = 'Col'
    nt.links.new(ca.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 1.0
    return m

def build_all(layout=True):
    col = bpy.data.collections.get(COL_NAME)
    if col:
        for o in list(col.objects): bpy.data.objects.remove(o, do_unlink=True)
    else:
        col = bpy.data.collections.new(COL_NAME); bpy.context.scene.collection.children.link(col)
    mat = get_material()
    rows = {'Pillar': 0, 'Wall': 1, 'Boulder': 2, 'Rubble': 3}
    xcur = {k: 0.0 for k in rows}
    out = []
    for i, (kind, fn) in enumerate(PLAN):
        rng = random.Random(SEED * 1000 + i)
        bm, moss_prob = fn(rng)
        # 바닥 가운데를 원점으로
        pts = [v.co for v in bm.verts]
        mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
        mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
        bmesh.ops.translate(bm, verts=bm.verts[:], vec=-Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z)))
        cols = bake_color(bm, rng, moss_prob, rng.uniform(0.95, 1.05))
        name = f'R{i + 1:02d}_{kind}'
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
        ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
        data = []
        for p, c in zip(me.polygons, cols):
            for _ in p.loop_indices: data += [c.x, c.y, c.z, 1.0]
        ca.data.foreach_set('color', data)
        me.color_attributes.active_color_name = 'Col'
        me.materials.append(mat)
        ob = bpy.data.objects.new(name, me); col.objects.link(ob)
        ob['kind_ko'] = KOR[kind]
        if layout:   # 종류마다 한 줄씩
            w = mx.x - mn.x
            ob.location = Vector((xcur[kind] + w / 2, rows[kind] * 6.0, 0))
            xcur[kind] += w + 0.8
        out.append(ob)
    return col, out

if __name__ == '__main__' or True:
    col, obs = build_all(layout=os.environ.get('ROCKS_NO_LAYOUT') is None)
    print('made', len(obs), [o.name for o in obs])
    out = os.environ.get('ROCKS_EXPORT')
    if out:
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs: o.select_set(True)
        bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True)
        print('saved', out, os.path.getsize(out) // 1024, 'KB')
