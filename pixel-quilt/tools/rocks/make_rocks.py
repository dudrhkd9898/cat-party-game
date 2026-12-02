# 바위 모델 20가지 만들기 (2026-12-02, 2판)
# Blender 5.3에서 실행: MCP로 보내거나 스크립트 창에서 실행(Alt+P). 같은 SEED면 늘 같은 바위가 나온다.
#
# 레퍼런스: Low Poly Stones, Stylized Free Rocks(쪼개진 틈, 튀어나온 정도에 따른 밝기) + 사용자 절벽 그림 2장(모양)
# 1판에서 사용자 지적 → 2판에서 고친 것
#  1) 틈이 직선 → 지그재그로 자연스럽게 꺾이고 넓었다 좁았다 하는 틈. 틈 모양의 칼(가는 쐐기·판)을 만들어 바위에서 파냄(불리언).
#     바위 가장자리에서 시작해 안으로 들어가다 가늘어지며 끝나는 금, 끝까지 갈라진 틈 두 가지.
#  2) 상자 같은 모양 → 둥근 상자~찌그러진 공 사이 모양의 덩어리 2~4개를 겹쳐 합침 + 여러 방향으로 큰 면을 깎음
#  3) "넓은 벽" = 그림 2의 가장 큰 바위: 높이 6~8m, 앞뒤로 들쭉날쭉한 거대한 한 덩어리 (조각을 바둑판처럼 쌓지 않음)
#     1판의 넓은 벽은 "덩어리"로: 앞뒤로 두껍게
#  4) 색은 점마다: 돌 면은 약하게 얼룩덜룩(±5%), 이끼는 윗면·틈 근처에 경계가 부드럽고 들쭉날쭉하게
#  5) 기둥: 위가 넓은 것, 아래가 넓은 것, 가운데가 불룩한 것, 기운 것, 두 덩어리가 이어진 것, 가늘고 높은 것
#  6) 덩어리 윗면은 제각각 기울어짐 (밟는 발판 2개만 거의 평평)
# 밝기: 빛 방향은 게임의 진짜 빛이 맡고, 색에는 "튀어나온 정도"를 굽는다(열린 곳·튀어나온 곳 밝게, 틈·움푹한 곳 어둡게).
# 좌표: z가 위, 앞면은 -y(카메라 쪽). 모델마다 바닥 가운데가 원점.
import bpy, bmesh, random, math, os
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree

SEED = 21
COL_NAME = 'Rocks_20'
ROCK_HEX = '#8d9198'   # 푸른 기 도는 회색
MOSS_HEX = '#4a6a26'; MOSS2_HEX = '#6c8a34'   # 그림의 이끼처럼 짙은 올리브 초록

def to_lin(hexc):
    return Vector([((int(hexc[i:i + 2], 16) / 255)) ** 2.2 for i in (1, 3, 5)])

def smooth(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)

# ---------- 임시 물체 (불리언 계산용) ----------
def tmp_col():
    c = bpy.data.collections.get('_rocks_tmp')
    if not c:
        c = bpy.data.collections.new('_rocks_tmp'); bpy.context.scene.collection.children.link(c)
    return c

def obj_from_bm(name, bm, col):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); col.objects.link(ob)
    return ob

def kill(ob):
    me = ob.data; bpy.data.objects.remove(ob, do_unlink=True)
    if me and me.users == 0: bpy.data.meshes.remove(me)

def boolean(base, others, op):
    """base 에 others 를 합치거나(UNION) 파냄(DIFFERENCE). 결과 bmesh 를 돌려주고 임시 물체는 지움.
    MANIFOLD 방식(빠르고 튼튼)을 먼저 쓰고, 결과가 비면 EXACT 로 다시 (EXACT는 가끔 바위 전체를 지움)"""
    res = None
    for solver in ('MANIFOLD', 'EXACT'):
        base.modifiers.clear()
        for o in others:
            m = base.modifiers.new('b', 'BOOLEAN'); m.operation = op; m.solver = solver; m.object = o
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(base.evaluated_get(dg))
        if len(me.vertices) >= len(base.data.vertices) * 0.5:
            res = bmesh.new(); res.from_mesh(me); bpy.data.meshes.remove(me); break
        bpy.data.meshes.remove(me)
    if res is None:   # 둘 다 실패하면 원래 모양 그대로
        base.modifiers.clear(); res = bmesh.new(); res.from_mesh(base.data)
    for o in others + [base]: kill(o)
    return res

# ---------- 볼록한 덩어리 (점 목록 ↔ 껍질) ----------
def hull(pts):
    bm = bmesh.new()
    vs = [bm.verts.new(p) for p in pts]
    bmesh.ops.convex_hull(bm, input=vs)
    for v in [v for v in bm.verts if not v.link_faces]: bm.verts.remove(v)
    return bm

def clip(pts, co, no):
    """평면으로 잘라 no 반대쪽만 남김"""
    bm = hull(pts)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, clear_outer=True)
    out = [v.co.copy() for v in bm.verts]; bm.free()
    return out if len(out) >= 4 else pts

def center(pts): return sum(pts, Vector()) / len(pts)

def ext(pts):
    xs = [p.x for p in pts]; ys = [p.y for p in pts]; zs = [p.z for p in pts]
    return Vector((max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs)))

def rand_dir(rng):
    return Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized()

def lump(rng, sx, sy, sz, sq=0.7, n=34):
    """둥근 상자(sq 작음)~찌그러진 공(sq 1) 사이 모양 위의 점들. 바닥 z=0"""
    p = 2.0 / sq; pts = []
    for _ in range(n):
        v = rand_dir(rng)
        r = (abs(v.x) ** p + abs(v.y) ** p + abs(v.z) ** p) ** (-1 / p) * rng.uniform(0.86, 1.05)
        pts.append(Vector((v.x * r * sx / 2, v.y * r * sy / 2, (v.z * r + 1) / 2 * sz)))
    return pts

def facets(pts, rng, n, depth=(0.04, 0.14), dir_fn=None):
    """여러 방향으로 큰 면을 깎음 (바위의 평평한 큰 면들)"""
    for _ in range(n):
        d = dir_fn(rng) if dir_fn else rand_dir(rng)
        h = max(p.dot(d) for p in pts); s = max(ext(pts))
        pts = clip(pts, d * (h - s * rng.uniform(*depth)), d)
    return pts

def chips(pts, rng, n, depth=(0.06, 0.16), prefer=None):
    """귀퉁이가 떨어져 나간 면: 아무 방향을 하나 골라 그 방향으로 가장 튀어나온 귀퉁이만 얕게 깎음
    (prefer = 'up' 이면 위쪽 귀퉁이 위주)"""
    for _ in range(n):
        s = min(ext(pts))
        d = rand_dir(rng)
        if prefer == 'up': d = (d + Vector((0, 0, 1.2))).normalized()
        q = max(pts, key=lambda p: p.dot(d))
        pts = clip(pts, q - d * s * rng.uniform(*depth), d)
    return pts

def top_cut(pts, rng, tilt_deg, at=(0.8, 0.95)):
    """윗면을 비스듬한 평면으로 자름"""
    tilt = math.radians(rng.uniform(*tilt_deg)); az = rng.uniform(0, 2 * math.pi)
    no = Vector((math.sin(tilt) * math.cos(az), math.sin(tilt) * math.sin(az), math.cos(tilt)))
    zmin = min(p.z for p in pts); zmax = max(p.z for p in pts)
    return clip(pts, Vector((center(pts).x, center(pts).y, zmin + (zmax - zmin) * rng.uniform(*at))), no)

def flat_bottom(pts, frac=0.04):
    """바닥을 평평하게 (frac 만큼 잘라 내면 바닥이 넓게 앉음)"""
    zmin = min(p.z for p in pts); s = ext(pts).z
    return clip(pts, Vector((0, 0, zmin + s * frac)), Vector((0, 0, -1)))

def move(pts, off, rz=0.0):
    R = Matrix.Rotation(rz, 3, 'Z')
    return [R @ p + off for p in pts]

# ---------- 모따기 ----------
def chamfer(bm, off, min_angle=25):
    bm.normal_update()
    es = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(min_angle)]
    if es:
        bmesh.ops.bevel(bm, geom=es, offset=off, segments=1, affect='EDGES', profile=0.5, clamp_overlap=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])

def solid_from_lobes(lobes, off, col):
    """볼록한 덩어리 여러 개 → 각각 모따기 → 하나로 합침 (겹친 자리는 오목하게 꺾인 이음매가 됨)"""
    obs = []
    for i, pts in enumerate(lobes):
        bm = hull(pts)
        bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(4), verts=bm.verts[:], edges=bm.edges[:])
        chamfer(bm, off * min(1.0, min(ext(pts)) / 0.8))
        obs.append(obj_from_bm(f'_lobe{i}', bm, col))
    if len(obs) == 1:
        bm = bmesh.new(); bm.from_mesh(obs[0].data); kill(obs[0]); return bm
    return boolean(obs[0], obs[1:], 'UNION')

# ---------- 자연스러운 틈 ----------
def crack_cutter(rng, tree, box, start, ang, length, wmin, wmax, kind, depth, col):
    """앞(-y)에서 본 꺾은선 틈. kind='wedge' = 앞에서 파고 들어가 끝이 뾰족한 금, 'through' = 끝까지 갈라진 틈"""
    lo, hi = box
    pts = [Vector(start)]; a = ang; tot = 0.0
    while tot < length:
        L = length * rng.uniform(0.08, 0.17)
        a = ang + max(-0.75, min(0.75, a - ang + rng.uniform(-0.65, 0.65)))   # 자연스럽게 꺾이되 큰 방향은 유지
        pts.append(pts[-1] + Vector((math.cos(a), math.sin(a))) * L); tot += L
    n = len(pts)
    w = [rng.uniform(wmin, wmax) for _ in range(n)]
    w = [(w[max(i - 1, 0)] + 2 * w[i] + w[min(i + 1, n - 1)]) / 4 for i in range(n)]   # 이웃과 섞어 부드럽게 (넓었다 좁았다)
    if kind == 'wedge':                                                                 # 끝으로 갈수록 가늘게
        w = [wi * (1 - 0.85 * smooth(0.45, 1.0, i / (n - 1))) for i, wi in enumerate(w)]
    bm = bmesh.new(); rails = []
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        nn = Vector((-t.y, t.x)); x, z = p.x, p.y; hw = w[i] / 2
        if kind == 'through':
            yf, yb = lo.y - 0.5, hi.y + 0.5
            q = [Vector((x - nn.x * hw, yf, z - nn.y * hw)), Vector((x + nn.x * hw, yf, z + nn.y * hw)),
                 Vector((x + nn.x * hw, yb, z + nn.y * hw)), Vector((x - nn.x * hw, yb, z - nn.y * hw))]
        else:
            hit = tree.ray_cast(Vector((x, lo.y - 2, z)), Vector((0, 1, 0)), (hi.y - lo.y) + 4)
            ys = hit[0].y if hit[0] is not None else lo.y
            dd = depth * rng.uniform(0.8, 1.2); k = (dd + 0.25) / dd
            q = [Vector((x - nn.x * hw * k, ys - 0.25, z - nn.y * hw * k)), Vector((x + nn.x * hw * k, ys - 0.25, z + nn.y * hw * k)),
                 Vector((x, ys + dd, z))]
        rails.append([bm.verts.new(v) for v in q])
    m = len(rails[0])
    for i in range(n - 1):
        for j in range(m):
            bm.faces.new((rails[i][j], rails[i][(j + 1) % m], rails[i + 1][(j + 1) % m], rails[i + 1][j]))
    bm.faces.new(rails[0][::-1]); bm.faces.new(rails[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return obj_from_bm('_cut', bm, col)

def add_cracks(bm, rng, col, specs):
    """specs: [(kind, 시작 쪽('top'|'left'|'right'|'bottom'|'mid'), 길이 비율, 폭 최소, 폭 최대, 깊이)]"""
    if not specs: return bm
    tree = BVHTree.FromBMesh(bm)
    vs = [v.co for v in bm.verts]
    lo = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs)))
    hi = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
    W, H = hi.x - lo.x, hi.z - lo.z
    cutters = []
    for kind, side, frac, wmin, wmax, depth in specs:
        if side == 'top':     st, ang = (rng.uniform(lo.x + W * .2, hi.x - W * .2), hi.z + 0.05), -math.pi / 2 + rng.uniform(-.5, .5)
        elif side == 'left':  st, ang = (lo.x - 0.05, rng.uniform(lo.z + H * .25, hi.z - H * .2)), rng.uniform(-.45, .45)
        elif side == 'right': st, ang = (hi.x + 0.05, rng.uniform(lo.z + H * .25, hi.z - H * .2)), math.pi + rng.uniform(-.45, .45)
        elif side == 'bottom': st, ang = (rng.uniform(lo.x + W * .2, hi.x - W * .2), lo.z - 0.05), math.pi / 2 + rng.uniform(-.5, .5)
        else:                 st, ang = (rng.uniform(lo.x + W * .3, hi.x - W * .3), rng.uniform(lo.z + H * .3, hi.z - H * .3)), rng.uniform(0, 2 * math.pi)
        span = H if abs(math.sin(ang)) > 0.7 else W
        cutters.append(crack_cutter(rng, tree, (lo, hi), st, ang, span * frac, wmin, wmax, kind, depth, col))
    base = obj_from_bm('_base', bm, col)
    return boolean(base, cutters, 'DIFFERENCE')

# ---------- 점마다 색 ----------
_dirs = []
_r = random.Random(1)
for _ in range(20):
    u, v = _r.random(), _r.random(); rr = math.sqrt(u); th = 2 * math.pi * v
    _dirs.append(Vector((rr * math.cos(th), rr * math.sin(th), math.sqrt(1 - u))))

def densify(bm, L):
    """색을 점마다 칠할 수 있게 긴 모서리를 잘게 나눔 (면은 평평한 그대로)"""
    bmesh.ops.dissolve_degenerate(bm, dist=1e-4, edges=bm.edges[:])
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    for _ in range(9):
        long_ = [e for e in bm.edges if e.calc_length() > L]
        if not long_: break
        bmesh.ops.subdivide_edges(bm, edges=long_, cuts=1, use_grid_fill=False)
        bmesh.ops.triangulate(bm, faces=bm.faces[:])

def paint(bm, rng, moss_amt, tint, seed_off):
    bm.normal_update(); bm.verts.ensure_lookup_table()
    tree = BVHTree.FromBMesh(bm)
    vs = [v.co for v in bm.verts]
    c0 = center(vs); R = max(ext(vs)) / 2; maxd = min(1.5, R * 0.7)
    rock = to_lin(ROCK_HEX) * tint; m1 = to_lin(MOSS_HEX); m2 = to_lin(MOSS2_HEX)
    o = Vector((seed_off, seed_off * 1.7, seed_off * 0.3))
    cols = []
    for v in bm.verts:
        n = v.normal; p = v.co
        # (가) 열린 정도: 틈·움푹한 곳은 낮음
        a = Vector((1, 0, 0)) if abs(n.x) < 0.9 else Vector((0, 1, 0))
        t1 = n.cross(a).normalized(); t2 = n.cross(t1); hit = 0
        for d in _dirs:
            if tree.ray_cast(p + n * 0.004, t1 * d.x + t2 * d.y + n * d.z, maxd)[0] is not None: hit += 1
        ao = 1 - hit / len(_dirs)
        # (나) 볼록함: 꺾인 모서리에서 볼록하면 밝게
        cv = 0.0
        for e in v.link_edges:
            if len(e.link_faces) == 2:
                ang = e.calc_face_angle(0); cv += ang if e.is_convex else -ang
        cv = max(-0.6, min(0.6, cv / max(len(v.link_edges), 1)))
        # (다) 튀어나옴
        pr = max(0.0, min(1.0, (p - c0).dot(n) / R))
        shade = 0.80 + 0.22 * ao + 0.12 * cv + 0.08 * (pr - 0.5)
        # 돌 얼룩: 크고 약한 얼룩 + 작은 얼룩 (±5% 정도)
        q = p + o
        mot = 1 + 0.045 * noise.noise(q * 1.6) + 0.025 * noise.noise(q * 5.0)
        # 이끼: 하늘 보는 면 + 틈 근처, 들쭉날쭉한 경계
        up = smooth(0.25, 0.8, n.z)
        crev = (1 - ao) * smooth(-0.3, 0.2, n.z)
        mm = up * 0.95 + crev * 0.5 + 0.55 * noise.noise(q * 1.1) + 0.25 * noise.noise(q * 4.2) - (1.05 - moss_amt)
        mw = smooth(0.0, 0.18, mm)
        moss = m1.lerp(m2, 0.5 + 0.5 * noise.noise(q * 3.3 + Vector((7, 7, 7))))
        c = (rock * mot).lerp(moss, mw) * shade
        cols.append((c.x, c.y, c.z, 1.0))
    return cols

# ---------- 모양 ----------
def pillar(rng, style, col):
    """기다란 기둥: 단면 6~9각, 높이에 따라 굵기가 바뀜"""
    h = rng.uniform(2.2, 3.6); w = rng.uniform(0.85, 1.3); d = w * rng.uniform(0.75, 0.95)
    if style == 'slim': h *= 1.15; w *= 0.8
    prof = {'top_wide': lambda t: 0.6 + 0.55 * t * t ** 0.5, 'bottom_wide': lambda t: 1.2 - 0.62 * t,
            'bulge': lambda t: 0.7 + 0.42 * math.sin(math.pi * t), 'lean': lambda t: 1.0 - 0.18 * t,
            'stack': lambda t: 1.0 - 0.1 * t, 'slim': lambda t: 1.0 - 0.3 * t}[style]
    sides = rng.randint(6, 9)
    angs = [2 * math.pi * (i + rng.uniform(-0.3, 0.3)) / sides for i in range(sides)]   # 고르게 돌아가며 (몰리면 납작해짐)
    ks = [rng.uniform(0.82, 1.12) for _ in angs]
    if style == 'lean': lean = Vector((rng.choice((-1, 1)) * rng.uniform(0.25, 0.4) * w, rng.uniform(-.08, .08), 0))
    else: lean = Vector((rng.uniform(-.06, .06), rng.uniform(-.06, .06), 0)) * w
    def ring_pts(z0, z1, prof_):
        out = []
        for i in range(5):
            t = i / 4; z = z0 + (z1 - z0) * t; s = prof_(t)
            for a, k in zip(angs, ks):
                kk = k * rng.uniform(0.95, 1.05)
                out.append(Vector((math.cos(a) * w / 2 * s * kk, math.sin(a) * d / 2 * s * kk, z)) + lean * (z / h))
        return out
    if style == 'stack':          # 두 덩어리가 위아래로 이어짐 (사이가 잘록)
        hb = h * rng.uniform(0.45, 0.6)
        low = ring_pts(0, hb, lambda t: 1.05 - 0.15 * t)
        up = move(ring_pts(0, h - hb + 0.15, lambda t: 0.85 + 0.15 * math.sin(math.pi * t)),
                  Vector((rng.uniform(-.08, .08) * w, 0, hb - 0.12)), rng.uniform(-.3, .3))
        lobes = [low, up]
    else:
        lobes = [ring_pts(0, h, prof)]
    out = []
    for k_, pts in enumerate(lobes):
        if k_ == len(lobes) - 1:
            pts = top_cut(pts, rng, (15, 40), (0.85, 0.95))
            if rng.random() < 0.6: pts = top_cut(pts, rng, (10, 35), (0.9, 0.98))
        pts = chips(pts, rng, rng.randint(2, 4), (0.1, 0.22), prefer='up')
        pts = chips(pts, rng, rng.randint(2, 3), (0.05, 0.12))
        pts = facets(pts, rng, rng.randint(1, 3), (0.01, 0.03),   # 기둥 옆면을 길게 깎은 면 (얇아지지 않게 얕게)
                     lambda r: Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-0.2, 0.2))).normalized())
        out.append(flat_bottom(pts) if k_ == 0 else pts)
    bm = solid_from_lobes(out, 0.05, col)
    specs = [('wedge', rng.choice(('top', 'mid')), rng.uniform(0.35, 0.6), 0.025, 0.07, 0.18)]
    if style in ('top_wide', 'bulge', 'slim') and rng.random() < 0.7:
        specs.append(('through', rng.choice(('left', 'right')), 2.0, 0.015, 0.05, 0))
    if rng.random() < 0.5: specs.append(('wedge', rng.choice(('left', 'right')), 0.5, 0.02, 0.05, 0.12))
    return add_cracks(bm, rng, col, specs), 0.55

def chunk(rng, foothold, col):
    """덩어리: 앞뒤로 두껍고, 2~3개의 둥근 덩어리가 엉겨 붙은 모양. 윗면은 제각각 기울어짐(발판만 거의 평평)"""
    sx = rng.uniform(1.4, 2.8); sy = sx * rng.uniform(0.75, 1.0)
    sz = rng.uniform(1.3, 2.4) if not foothold else rng.uniform(0.9, 1.3)
    lobes = []
    for k in range(rng.randint(2, 3)):
        f = 1.0 if k == 0 else rng.uniform(0.55, 0.8)
        pts = lump(rng, sx * f, sy * f * rng.uniform(0.85, 1.1), sz * (1.0 if k == 0 else rng.uniform(0.6, 1.15)), rng.uniform(0.55, 0.85))
        if k: pts = move(pts, Vector((rng.choice((-1, 1)) * sx * rng.uniform(0.25, 0.42), rng.uniform(-.25, .3) * sy, 0)), rng.uniform(-.6, .6))
        pts = facets(pts, rng, rng.randint(4, 7), (0.03, 0.12))
        if foothold and k == 0:
            pts = top_cut(pts, rng, (0, 6), (0.82, 0.9))
        else:
            pts = top_cut(pts, rng, (15, 45), (0.7, 0.92))
            if rng.random() < 0.6: pts = top_cut(pts, rng, (20, 50), (0.75, 0.95))
        pts = chips(pts, rng, rng.randint(2, 4), (0.06, 0.15))
        lobes.append(flat_bottom(pts))
    bm = solid_from_lobes(lobes, 0.06, col)
    specs = [('wedge', rng.choice(('top', 'left', 'right')), rng.uniform(0.4, 0.75), 0.03, 0.09, 0.3)]
    if rng.random() < 0.4: specs.append(('through', 'top', 1.6, 0.02, 0.07, 0))
    if rng.random() < 0.6: specs.append(('wedge', 'mid', 0.3, 0.015, 0.04, 0.12))
    return add_cracks(bm, rng, col, specs), 0.6 if foothold else 0.42

def bigwall(rng, col):
    """넓은 벽: 그림 2의 가장 큰 바위처럼 높이 6~8m의 거대한 "한 덩어리".
    몸통 하나를 여러 방향의 큰 면으로 깎아 앞뒤 입체감을 주고, 앞·옆에 혹(튀어나온 바위) 2~3개가 몸통에 깊이 붙음.
    조각을 나란히 세우지 않아서 바둑판처럼 보이지 않음. 긴 금이 가장자리에서 안으로 파고듦"""
    W = rng.uniform(3.8, 5.0); H = rng.uniform(7.0, 9.0); D = rng.uniform(2.0, 2.8)
    body = lump(rng, W, D, H, rng.uniform(0.38, 0.48), 48)   # 둥근 상자에 가깝게 (옆면이 곧게 서도록)
    # 앞면: 서로 다른 방향을 보는 큰 면 4~6장 (어떤 면은 왼쪽·위를, 어떤 면은 오른쪽·아래를 봄)
    body = facets(body, rng, rng.randint(4, 6), (0.02, 0.09),
                  lambda r: Vector((r.uniform(-0.75, 0.75), -1, r.uniform(-0.5, 0.6))).normalized())
    body = facets(body, rng, rng.randint(2, 3), (0.03, 0.08))
    body = top_cut(body, rng, (25, 55), (0.78, 0.92))
    if rng.random() < 0.7: body = top_cut(body, rng, (30, 60), (0.82, 0.96))
    body = chips(body, rng, rng.randint(3, 5), (0.05, 0.12))
    lobes = [flat_bottom(body, 0.14)]   # 바닥이 넓게 땅에 앉음
    # 혹: 몸통에 깊이 파묻힌 바위 (앞으로 튀어나오거나 옆으로 비어져 나옴)
    for k in range(rng.randint(2, 3)):
        s_ = rng.uniform(0.35, 0.6) * W
        pts = lump(rng, s_, s_ * rng.uniform(0.7, 1.0), s_ * rng.uniform(0.8, 1.4), rng.uniform(0.55, 0.8), 30)
        side = rng.choice((-1, 1))
        zt = rng.uniform(0, max(0.0, H * 0.75 - max(p.z for p in pts)))     # 혹이 몸통 위로 삐져나가지 않게
        pts = move(pts, Vector((side * W * rng.uniform(0.15, 0.4), -D * rng.uniform(0.15, 0.35), zt)), rng.uniform(-.5, .5))
        pts = facets(pts, rng, rng.randint(3, 5), (0.03, 0.1)); pts = top_cut(pts, rng, (15, 50))
        pts = chips(pts, rng, 2, (0.06, 0.14))
        lobes.append(flat_bottom(pts) if min(p.z for p in pts) < 0.3 else pts)
    bm = solid_from_lobes(lobes, 0.09, col)
    specs = [('wedge', 'top', rng.uniform(0.45, 0.7), 0.05, 0.16, 0.7),
             ('wedge', rng.choice(('left', 'right')), rng.uniform(0.35, 0.55), 0.04, 0.12, 0.55),
             ('wedge', 'bottom', rng.uniform(0.25, 0.45), 0.04, 0.1, 0.5),
             ('wedge', 'mid', 0.22, 0.02, 0.06, 0.25)]
    if rng.random() < 0.6: specs.append(('wedge', 'top', 0.3, 0.03, 0.08, 0.4))
    return add_cracks(bm, rng, col, specs), 0.5

def rubble(rng, kind, col):
    """자잘한 돌: 무더기 / 납작한 돌 / 크고 작은 돌이 섞인 줄"""
    n = {'pile': rng.randint(10, 16), 'flat': rng.randint(5, 8), 'mixed': rng.randint(7, 11)}[kind]
    R = {'pile': 0.6, 'flat': 0.75, 'mixed': 1.0}[kind]
    sizes = sorted((rng.uniform(0.14, 0.32) if kind != 'mixed' else rng.uniform(0.12, 0.5) for _ in range(n)), reverse=True)
    lobes, placed = [], []
    for s in sizes:
        pts = lump(rng, s * 2, s * 1.8, s * (0.9 if kind != 'flat' else 0.45) * 2, rng.uniform(0.6, 0.9), 18)
        pts = facets(pts, rng, rng.randint(2, 4), (0.04, 0.14))
        a = rng.uniform(0, 2 * math.pi); rr = R * math.sqrt(rng.random()) * (0.6 if kind == 'pile' else 1.0)
        x, y = math.cos(a) * rr, math.sin(a) * rr * (0.5 if kind == 'mixed' else 1.0)
        # 무더기: 가운데가 높은 원뿔 모양으로 (돌끼리 반쯤 묻히게)
        z = max(0.0, (1 - rr / (R * 0.6)) * R * 0.35 - s * 0.4) if kind == 'pile' else 0.0
        pts = move(pts, Vector((x, y, z)), rng.uniform(0, 6.3))
        placed.append((x, y, max(p.z for p in pts), s)); lobes.append(pts)
    # 돌끼리는 합치지 않고 한 메시에 모음 (겹친 곳은 그대로)
    me = bpy.data.meshes.new('_tmp'); out = bmesh.new()
    for pts in lobes:
        b = hull(pts); bmesh.ops.dissolve_limit(b, angle_limit=math.radians(4), verts=b.verts[:], edges=b.edges[:])
        chamfer(b, 0.025); b.to_mesh(me); out.from_mesh(me); b.free()
    bpy.data.meshes.remove(me)
    return out, 0.35

# ---------- 20가지 ----------
PLAN = [('Pillar', lambda r, c, s=s: pillar(r, s, c)) for s in ('top_wide', 'bottom_wide', 'bulge', 'lean', 'stack', 'slim')] + \
       [('Chunk', lambda r, c, f=f: chunk(r, f, c)) for f in (False, False, False, False, False, True, True)] + \
       [('BigWall', lambda r, c: bigwall(r, c))] * 3 + \
       [('Rubble', lambda r, c, k=k: rubble(r, k, c)) for k in ('pile', 'flat', 'mixed', 'pile')]
KOR = {'Pillar': '기둥', 'Chunk': '덩어리', 'BigWall': '넓은 벽', 'Rubble': '잔돌'}
STYLE_KO = ['위가 넓음', '아래가 넓음', '가운데 불룩', '기울어짐', '두 덩어리', '가늘고 높음'] + [''] * 5 + ['발판', '발판'] + [''] * 3 + ['무더기', '납작한 돌', '섞인 줄', '무더기']

def get_material():
    m = bpy.data.materials.get('Rock20') or bpy.data.materials.new('Rock20')
    m.use_nodes = True
    nt = m.node_tree; bsdf = nt.nodes.get('Principled BSDF')
    ca = nt.nodes.get('RockCol') or nt.nodes.new('ShaderNodeVertexColor')
    ca.name = 'RockCol'; ca.layer_name = 'Col'
    nt.links.new(ca.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 1.0
    return m

def build_all(layout=True, only=None):
    col = bpy.data.collections.get(COL_NAME)
    if not col:
        col = bpy.data.collections.new(COL_NAME); bpy.context.scene.collection.children.link(col)
    if not only:   # 전부 다시 만들 때는 예전 것(1판 포함)을 지움
        for o in list(col.objects): kill(o)
    tc = tmp_col(); mat = get_material()
    out = []; xcur = {}
    for i, (kind, fn) in enumerate(PLAN):
        name = f'R{i + 1:02d}_{kind}'
        if only and i + 1 not in only: continue
        old = bpy.data.objects.get(name)
        if old: kill(old)
        rng = random.Random(SEED * 1000 + i)
        bm, moss_amt = fn(rng, tc)
        vs = [v.co for v in bm.verts]
        lo = Vector((min(p.x for p in vs), min(p.y for p in vs), min(p.z for p in vs)))
        hi = Vector((max(p.x for p in vs), max(p.y for p in vs), max(p.z for p in vs)))
        bmesh.ops.translate(bm, verts=bm.verts[:], vec=-Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z)))
        if kind != 'Rubble': densify(bm, max(0.12, min(0.3, max(hi - lo) * 0.045)))   # 잔돌은 작아서 나누지 않음
        cols = paint(bm, rng, moss_amt, rng.uniform(0.95, 1.05), i * 13.7)
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
        ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        ca.data.foreach_set('color', [x for c in cols for x in c])
        me.color_attributes.active_color_name = 'Col'
        me.validate()
        me.materials.append(mat)
        ob = bpy.data.objects.new(name, me); col.objects.link(ob)
        ob['kind_ko'] = KOR[kind]; ob['style_ko'] = STYLE_KO[i]
        if layout:   # 종류마다 한 줄씩 (Blender 화면에서 보기 좋게): 뒤에서부터 넓은 벽, 덩어리, 기둥, 잔돌
            row = {'BigWall': 3, 'Chunk': 2, 'Pillar': 1, 'Rubble': 0}[kind]
            w = hi.x - lo.x; xc = xcur.get(kind, 0.0)
            ob.location = Vector((xc + w / 2, row * 7.0, 0)); xcur[kind] = xc + w + 1.0
        out.append(ob)
    if not tc.objects: bpy.data.collections.remove(tc)
    return col, out

if __name__ == '__main__' or True:
    col, obs = build_all(layout=os.environ.get('ROCKS_NO_LAYOUT') is None)
    print('made', len(obs))
    out = os.environ.get('ROCKS_EXPORT')
    if out:
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs: o.select_set(True)
        bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True)
        print('saved', out, os.path.getsize(out) // 1024, 'KB')
