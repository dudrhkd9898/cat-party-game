# 바위 모델 100가지 만들기 (2026-12-02, 3판)
# Blender 5.3에서 실행: MCP로 보내거나 스크립트 창에서 실행(Alt+P). 같은 SEED면 늘 같은 바위가 나온다.
#  일부만 다시 만들기: 환경 변수 ROCKS_ONLY="1-50" 또는 "3,7,12" (MCP로 나눠 보낼 때)
#
# 레퍼런스: Low Poly Stones, Stylized Free Rocks(쪼개진 틈, 튀어나온 정도에 따른 밝기) + 사용자 절벽 그림 2장(모양)
# 2판에서 고친 것: 지그재그·폭이 변하는 틈, 둥근 덩어리를 겹쳐 만든 모양(상자 X), 넓은 벽 = 거대한 한 덩어리,
#   점마다 색(약한 얼룩, 자연스러운 이끼), 기둥 모양 여러 가지, 덩어리 윗면 제각각
# 3판에서 고친 것 (사용자 2026-12-02)
#  1) 꺾인 모서리: 곧은 모서리 말고도 중간에서 꺾인 것 (어떤 높이·위치에서 윗부분을 옆으로 밀어 꺾음, 면은 평평한 채로)
#  2) 틈은 모서리를 "가로지르게": 모서리에서 시작해 안으로 들어가고, 모서리 쪽이 넓게 벌어지고 안쪽으로 가늘어짐.
#     모서리와 나란한 긴 금은 만들지 않음
#  3) 넓고 평평한 면은 갈라지는 대신 "넓게 뜯겨 나가" 높이가 달라짐 (불규칙한 모양으로 한 겹 떨어져 나간 자리)
#  4) 넓은 벽은 덩어리를 붙이지 않고 한 덩어리에서 깎아 냄(사용자 그림 표시 기준): 앞면을 꺾인 세로 경계로 나눠
#     어떤 줄은 남아 기둥처럼 튀어나오고 어떤 줄은 떨어져 나가 물러남, 위만·아래만 떨어져 덩어리가 남기도. 기둥 옆면 깎인 면 늘림
#  5) 100가지: 기둥 25, 덩어리 25, 발판 15, 넓은 벽 15, 잔돌 20
# 밝기: 빛 방향은 게임의 진짜 빛이 맡고, 색에는 "튀어나온 정도"를 굽는다(열린 곳·튀어나온 곳 밝게, 틈·움푹한 곳 어둡게).
# 좌표: z가 위, 앞면은 -y(카메라 쪽). 모델마다 바닥 가운데가 원점.
import bpy, bmesh, random, math, os
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree

SEED = 21
COL_NAME = 'Rocks_100'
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
            res = bmesh.new(); res.from_mesh(me); bpy.data.meshes.remove(me)
            outward(res)
            if healthy(res): break
            res.free(); res = None; continue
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

def healthy(bm):
    """닫힌 덩어리인지(구멍·겹친 모서리 없음) + 안팎이 맞는지(부피가 +)"""
    return all(e.is_manifold for e in bm.edges) and bm.calc_volume(signed=True) > 0

def outward(bm):
    """면 방향을 바깥으로 맞춤 (뒤집혀 있으면 전부 뒤집음)"""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if bm.calc_volume(signed=True) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    bm.normal_update()

def solid_from_lobes(lobes, off, col):
    """볼록한 덩어리 여러 개 → 각각 모따기 → 하나로 합침 (겹친 자리는 오목하게 꺾인 이음매가 됨).
    모따기가 모양을 망가뜨리면(겹침) 더 얇게, 그래도 안 되면 모따기 없이"""
    obs = []
    for i, pts in enumerate(lobes):
        for k in (1.0, 0.5, 0.0):
            bm = hull(pts)
            bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(4), verts=bm.verts[:], edges=bm.edges[:])
            if k: chamfer(bm, off * k * min(1.0, min(ext(pts)) / 0.8))
            outward(bm)
            if healthy(bm): break
            bm.free()
        obs.append(obj_from_bm(f'_lobe{i}', bm, col))
    if len(obs) == 1:
        bm = bmesh.new(); bm.from_mesh(obs[0].data); kill(obs[0]); return bm
    bm = boolean(obs[0], obs[1:], 'UNION'); outward(bm)
    return bm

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
    if kind == 'wedge':   # 모서리(시작점) 쪽이 넓게 벌어지고 안으로 갈수록 가늘게
        w = [wi * (1 + 1.4 * (1 - i / (n - 1)) ** 2) * (1 - 0.88 * smooth(0.35, 1.0, i / (n - 1))) for i, wi in enumerate(w)]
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

# ---------- 꺾임, 뜯겨 나감, 모서리를 가로지르는 틈 ----------
def kink(bm, rng, u, frac, amount, t=None):
    """꺾인 모서리: u 방향으로 frac 위치의 평면에서 그 너머 부분을 t 방향으로 밀어 꺾음 (밀림 = 평면에서 떨어진 거리 × amount).
    평면에서 잘라 점을 넣고 한쪽만 기울이므로 면은 평평한 채로 그 자리에서 꺾임"""
    vs = [v.co for v in bm.verts]
    lo = min(p.dot(u) for p in vs); hi = max(p.dot(u) for p in vs)
    co = center(vs); co = co + u * (lo + (hi - lo) * frac - co.dot(u))
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=u)
    if t is None:
        t = u.cross(rand_dir(rng)).normalized()
    for v in bm.verts:
        h = (v.co - co).dot(u)
        if h > 1e-6: v.co += t * h * amount
    outward(bm)

def spalls(bm, rng, col, n, depth, min_area, avoid_up=False, front=False):
    """넓고 평평한 면이 한 겹 뜯겨 나간 자리: 면의 가장자리(모서리)에 걸친 각진 다각형을 얕게 파냄.
    한쪽이 모서리로 열려 있어서 구멍이 아니라 "한 겹 떨어져 나가 높이가 달라진" 모양. 바닥은 살짝 기울이고, 일부는 2단으로"""
    if n <= 0: return bm
    bm.normal_update()
    vs = [v.co for v in bm.verts]; mind = min(ext(vs))
    cutters = []
    for k in range(n):
        cand = [f for f in bm.faces if f.calc_area() > min_area and f.normal.z > -0.3
                and not (avoid_up and f.normal.z > 0.55) and not (front and f.normal.y > -0.3)]
        if not cand: break
        f = max(cand, key=lambda f: f.calc_area() * rng.uniform(0.3, 1.0))
        no = f.normal.copy(); cf = f.calc_center_median(); r0 = math.sqrt(f.calc_area())
        e = max(f.edges, key=lambda e: e.calc_length() * rng.uniform(0.4, 1.0))       # 긴 가장자리 하나에 걸치게
        pe = e.verts[0].co.lerp(e.verts[1].co, rng.uniform(0.25, 0.75))
        c = pe.lerp(cf, rng.uniform(0.05, 0.2))
        ed = (e.verts[1].co - e.verts[0].co).normalized(); t2 = no.cross(ed)
        if t2.dot(cf - pe) < 0: t2 = -t2                                                # t2 = 면 안쪽 방향
        for tier in range(2 if rng.random() < 0.4 else 1):
            r = r0 * rng.uniform(0.3, 0.55) * (0.6 if tier else 1)
            d = min(depth * rng.uniform(0.6, 1.3) * (1.7 if tier else 1), mind * 0.22)
            tilt = (ed * rng.uniform(-1, 1) + t2 * rng.uniform(-0.2, 1)) * 0.2        # 바닥: 안쪽으로 갈수록 살짝 얕아짐
            cc = c + t2 * r * 0.35 + ed * r * rng.uniform(-0.25, 0.25) if tier else c
            m = rng.randint(5, 7)                                                       # 각진 윤곽
            b2 = bmesh.new(); bot, top = [], []
            for j in range(m):
                a = 2 * math.pi * (j + rng.uniform(-0.3, 0.3)) / m
                rr = r * rng.uniform(0.7, 1.2)
                q = ed * math.cos(a) * rr * rng.uniform(1.0, 1.5) + t2 * math.sin(a) * rr   # 가장자리 따라 조금 길쭉하게
                bot.append(b2.verts.new(cc + q - no * (d - q.dot(tilt) * 0.5)))
                top.append(b2.verts.new(cc + q + no * 0.6))
            b2.faces.new(bot[::-1]); b2.faces.new(top)
            for j in range(m):
                b2.faces.new((bot[j], bot[(j + 1) % m], top[(j + 1) % m], top[j]))
            bmesh.ops.recalc_face_normals(b2, faces=b2.faces[:])
            cutters.append(obj_from_bm('_spall', b2, col))
    if not cutters: return bm
    return boolean(obj_from_bm('_base', bm, col), cutters, 'DIFFERENCE')

def edge_cracks(rng, n, sides, frac=(0.25, 0.5), w=(0.025, 0.06), depth=0.2, through=0.0):
    """모서리를 가로지르는 틈: 바위 가장자리(왼·오른·위)에서 시작해 안으로, 모서리와 거의 직각으로 들어감"""
    specs = []
    for _ in range(n):
        side = rng.choice(sides)
        kind = 'through' if rng.random() < through else 'wedge'
        specs.append((kind, side, rng.uniform(*frac) if kind == 'wedge' else 2.0, w[0], w[1], depth))
    return specs

# ---------- 모양 ----------
def pillar(rng, style, col):
    """기다란 기둥: 단면 6~9각, 높이에 따라 굵기가 바뀜. 일부는 중간에서 꺾임"""
    h = rng.uniform(2.0, 3.8); w = rng.uniform(0.8, 1.3); d = w * rng.uniform(0.7, 0.95)
    if style == 'slim': h *= 1.15; w *= 0.8
    prof = {'top_wide': lambda t: 0.6 + 0.55 * t ** 1.5, 'bottom_wide': lambda t: 1.2 - 0.62 * t,
            'bulge': lambda t: 0.7 + 0.42 * math.sin(math.pi * t), 'lean': lambda t: 1.0 - 0.18 * t,
            'stack': lambda t: 1.0 - 0.1 * t, 'slim': lambda t: 1.0 - 0.3 * t, 'kinked': lambda t: 1.0 - 0.15 * t,
            'waist': lambda t: 1.0 - 0.1 * t}[style]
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
    if style in ('stack', 'waist'):   # 두 덩어리가 위아래로 이어짐 (사이가 잘록)
        hb = h * rng.uniform(0.4, 0.6)
        low = ring_pts(0, hb, lambda t: 1.05 - 0.15 * t)
        up = move(ring_pts(0, h - hb + 0.15, (lambda t: 0.85 + 0.15 * math.sin(math.pi * t)) if style == 'stack' else (lambda t: 0.75 + 0.35 * t)),
                  Vector((rng.uniform(-.1, .1) * w, rng.uniform(-.05, .05), hb - 0.12)), rng.uniform(-.3, .3))
        lobes = [low, up]
    else:
        lobes = [ring_pts(0, h, prof)]
    out = []
    for k_, pts in enumerate(lobes):
        if k_ == len(lobes) - 1:
            pts = top_cut(pts, rng, (15, 40), (0.85, 0.95))
            if rng.random() < 0.6: pts = top_cut(pts, rng, (10, 35), (0.9, 0.98))
        pts = chips(pts, rng, rng.randint(2, 4), (0.1, 0.22), prefer='up')
        pts = chips(pts, rng, rng.randint(2, 4), (0.05, 0.12))
        pts = facets(pts, rng, rng.randint(3, 5), (0.01, 0.03),   # 기둥 옆면을 길게 깎은 면 (얇아지지 않게 얕게)
                     lambda r: Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-0.2, 0.2))).normalized())
        out.append(flat_bottom(pts) if k_ == 0 else pts)
    bm = solid_from_lobes(out, 0.05, col)
    # 꺾인 모서리: 'kinked'는 꼭, 다른 기둥도 일부
    if style == 'kinked' or rng.random() < 0.3:
        kink(bm, rng, Vector((0, 0, 1)), rng.uniform(0.3, 0.65), rng.uniform(0.12, 0.3) * rng.choice((-1, 1)))
        if style == 'kinked' and rng.random() < 0.5:
            kink(bm, rng, Vector((0, 0, 1)), rng.uniform(0.7, 0.85), rng.uniform(0.1, 0.25) * rng.choice((-1, 1)))
    bm = spalls(bm, rng, col, rng.randint(0, 2), 0.05, 0.25, avoid_up=True)
    specs = edge_cracks(rng, rng.randint(1, 3), ('left', 'right'), (0.3, 0.6), (0.02, 0.05), 0.15, through=0.3)
    return add_cracks(bm, rng, col, specs), 0.55

def chunk(rng, foothold, col):
    """덩어리: 앞뒤로 두껍고, 2~3개의 둥근 덩어리가 엉겨 붙은 모양. 윗면은 제각각 기울어짐. 발판은 윗면이 거의 평평"""
    sx = rng.uniform(1.3, 2.9); sy = sx * rng.uniform(0.7, 1.0)
    sz = rng.uniform(1.2, 2.5) if not foothold else rng.uniform(0.7, 1.4)
    lobes = []
    for k in range(rng.randint(1 if foothold else 2, 3)):
        f = 1.0 if k == 0 else rng.uniform(0.55, 0.8)
        pts = lump(rng, sx * f, sy * f * rng.uniform(0.85, 1.1), sz * (1.0 if k == 0 else rng.uniform(0.6, 1.1 if not foothold else 0.85)), rng.uniform(0.5, 0.85))
        if k: pts = move(pts, Vector((rng.choice((-1, 1)) * sx * rng.uniform(0.25, 0.42), rng.uniform(-.25, .3) * sy, 0)), rng.uniform(-.6, .6))
        pts = facets(pts, rng, rng.randint(4, 7), (0.03, 0.12))
        if foothold and k == 0:
            pts = top_cut(pts, rng, (0, 5), (0.8, 0.9))
        else:
            pts = top_cut(pts, rng, (15, 45), (0.7, 0.92))
            if rng.random() < 0.6: pts = top_cut(pts, rng, (20, 50), (0.75, 0.95))
        pts = chips(pts, rng, rng.randint(2, 4), (0.06, 0.15))
        lobes.append(flat_bottom(pts))
    bm = solid_from_lobes(lobes, 0.06, col)
    if not foothold and rng.random() < 0.4:   # 옆으로 꺾인 모양 (윗면 기울기가 중간에서 바뀜)
        kink(bm, rng, Vector((rng.choice((-1, 1)), 0, 0)), rng.uniform(0.4, 0.7), rng.uniform(0.15, 0.35), Vector((0, rng.uniform(-.3, .3), rng.choice((-1, 1)))).normalized())
    bm = spalls(bm, rng, col, rng.randint(1, 2), 0.08, 0.35, avoid_up=foothold)
    sides = ('left', 'right') if foothold else ('left', 'right', 'top')
    specs = edge_cracks(rng, rng.randint(1, 2), sides, (0.25, 0.5), (0.03, 0.07), 0.3, through=0.2 if not foothold else 0)
    return add_cracks(bm, rng, col, specs), 0.45 if foothold else 0.42

def front_y(tree, x, z, default):
    """앞(-y)에서 봤을 때 (x, z) 자리의 바위 앞면 y"""
    hit = tree.ray_cast(Vector((x, -50, z)), Vector((0, 1, 0)), 100)
    return hit[0].y if hit[0] is not None else default

def wall_body(rng, W, H, D):
    """넓은 벽의 몸통: 둥근 상자에 가까운 한 덩어리를 여러 방향의 큰 면으로 깎음"""
    pts = lump(rng, W, D, H, rng.uniform(0.36, 0.45), 48)
    pts = facets(pts, rng, rng.randint(3, 5), (0.02, 0.07),
                 lambda r: Vector((r.uniform(-0.6, 0.6), -1, r.uniform(-0.4, 0.5))).normalized())
    pts = facets(pts, rng, rng.randint(2, 3), (0.03, 0.08))
    pts = top_cut(pts, rng, (20, 50), (0.8, 0.93))
    if rng.random() < 0.6: pts = top_cut(pts, rng, (25, 55), (0.85, 0.97))
    pts = chips(pts, rng, rng.randint(3, 5), (0.05, 0.12))
    return flat_bottom(pts, 0.14)

def boundary(rng, x, z0, z1):
    """세로 경계선: 위에서 아래로 2~4번 꺾이는 꺾은선 (x는 조금씩 흔들림)"""
    n = rng.randint(2, 4); out = []
    for i in range(n + 1):
        z = z0 + (z1 - z0) * i / n + (rng.uniform(-0.15, 0.15) * (z1 - z0) / n if 0 < i < n else 0)
        out.append((x + rng.uniform(-0.25, 0.25), z))
    return out

def prism(poly2d, y_front, y_back_fn, col, name='_cut'):
    """앞에서 본 다각형(x, z)을 앞(y_front)부터 뒤(y_back_fn(x, z))까지 밀어낸 칼"""
    bm = bmesh.new()
    fr = [bm.verts.new(Vector((x, y_front, z))) for x, z in poly2d]
    bk = [bm.verts.new(Vector((x, y_back_fn(x, z), z))) for x, z in poly2d]
    m = len(poly2d)
    bm.faces.new(fr); bm.faces.new(bk[::-1])
    for j in range(m):
        bm.faces.new((fr[j], fr[(j + 1) % m], bk[(j + 1) % m], bk[j]))
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return obj_from_bm(name, bm, col)

def chunk_cutter(rng, c, sx, sy, sz, col):
    """떨어져 나간 바위 조각 모양의 칼: 여러 방향으로 깎인 각진 덩어리 (파낸 자리에 비스듬한 면들이 남음)"""
    pts = lump(rng, sx, sy, sz, rng.uniform(0.45, 0.7), 30)
    pts = facets(pts, rng, rng.randint(3, 5), (0.04, 0.12))
    pts = chips(pts, rng, rng.randint(1, 3), (0.08, 0.2))
    pts = rot(pts, rng.uniform(-0.25, 0.25), rng.uniform(-0.35, 0.35), rng.uniform(-0.3, 0.3))
    cz = center(pts)
    bm = hull([p - cz + c for p in pts]); outward(bm)
    return obj_from_bm('_chunk', bm, col)

def rot(pts, rx=0.0, ry=0.0, rz=0.0, pivot=None):
    """점들을 x·y·z 축으로 돌림 (pivot 기준, 없으면 가운데)"""
    c = pivot if pivot is not None else center(pts)
    R = Matrix.Rotation(rz, 3, 'Z') @ Matrix.Rotation(ry, 3, 'Y') @ Matrix.Rotation(rx, 3, 'X')
    return [c + R @ (p - c) for p in pts]

def bigwall(rng, col):
    """넓은 벽: 그림 2의 가장 큰 바위(노란 테두리)처럼 높이 6~10m의 "한 덩어리".
    덩어리를 붙이지 않고 깎아 낸다: 큰 몸통에서 각진 조각들이 떨어져 나간 자리를 파내면
    그 사이에 남은 부분이 기둥·덩어리처럼 튀어나온다(그림의 파란 부분). 떨어져 나간 자리는 비스듬한 면들.
    앞면 조각은 깊이가 제각각(앞뒤 입체감), 위·모서리 조각은 크게 떨어져 나가 기둥 끝 높이와 윤곽이 들쭉날쭉.
    짧은 틈이 가장자리에서 가로질러 들어옴 (좁고 긴 세로 틈은 픽셀에서 점선처럼 보여 뺌)"""
    W = rng.uniform(3.6, 5.4); H = rng.uniform(6.5, 10.0); D = rng.uniform(2.4, 3.4)
    bm = solid_from_lobes([wall_body(rng, W, H, D)], 0.09, col)
    vs = [v.co for v in bm.verts]
    xlo = min(p.x for p in vs); xhi = max(p.x for p in vs); zhi = max(p.z for p in vs); ylo = min(p.y for p in vs); yhi = max(p.y for p in vs)
    Wr = xhi - xlo
    tree = BVHTree.FromBMesh(bm)
    cutters = []
    # 남길 기둥 자리(세로 줄) 2~3개를 먼저 정하고, 그 사이를 앞면 조각으로 파냄
    keep = sorted(rng.uniform(xlo + Wr * 0.12, xhi - Wr * 0.12) for _ in range(rng.randint(2, 3)))
    gaps = [xlo] + [(keep[i] + keep[i + 1]) / 2 for i in range(len(keep) - 1)] + [xhi]
    for gx in gaps:
        for _ in range(rng.randint(1, 2)):
            sz = zhi * rng.uniform(0.35, 0.9); sx = Wr * rng.uniform(0.22, 0.38); d = rng.uniform(0.5, 1.2)
            z = rng.uniform(sz * 0.3, zhi - sz * 0.2); x = gx + rng.uniform(-0.3, 0.3) * sx
            yf = front_y(tree, x, min(max(z, 0.5), zhi - 0.5), ylo)
            sy = rng.uniform(1.2, 2.0)
            cutters.append(chunk_cutter(rng, Vector((x, yf - sy / 2 + d, z)), sx, sy, sz, col))
    # 위·윗모서리가 크게 떨어져 나감 (기둥 끝 높이가 달라지고 윤곽이 들쭉날쭉)
    for _ in range(rng.randint(1, 3)):
        x = rng.uniform(xlo, xhi); sx = Wr * rng.uniform(0.3, 0.55); sz = zhi * rng.uniform(0.2, 0.45)
        cutters.append(chunk_cutter(rng, Vector((x, (ylo + yhi) / 2 - rng.uniform(0, 0.4), zhi - sz * rng.uniform(0.05, 0.3))),
                                    sx, (yhi - ylo) * rng.uniform(0.9, 1.4), sz, col))
    # 아래 앞쪽이 떨어져 나가 위가 튀어나오거나, 아래 덩어리만 남음
    if rng.random() < 0.6:
        x = rng.uniform(xlo, xhi); sx = Wr * rng.uniform(0.25, 0.4); sz = zhi * rng.uniform(0.15, 0.3)
        yf = front_y(tree, x, sz * 0.5, ylo)
        cutters.append(chunk_cutter(rng, Vector((x, yf + rng.uniform(0.3, 0.7) - 0.6, sz * 0.4)), sx, 1.2, sz, col))
    bm = boolean(obj_from_bm('_base', bm, col), cutters, 'DIFFERENCE'); outward(bm)
    t = bm.copy(); chamfer(t, 0.07, 35); outward(t)   # 파낸 자리 모서리도 비스듬히 (망가지면 그대로)
    if healthy(t): bm.free(); bm = t
    else: t.free()
    if rng.random() < 0.3:   # 중간에서 꺾인 벽
        kink(bm, rng, Vector((0, 0, 1)), rng.uniform(0.45, 0.7), rng.uniform(0.05, 0.1) * rng.choice((-1, 1)),
             Vector((rng.uniform(-1, 1), rng.uniform(-0.4, 0.2), 0)).normalized())
    specs = edge_cracks(rng, rng.randint(2, 3), ('left', 'right', 'top'), (0.15, 0.3), (0.04, 0.09), 0.45)
    return add_cracks(bm, rng, col, specs), 0.45

def rubble(rng, kind, col):
    """자잘한 돌: 무더기 / 납작한 돌 / 크고 작은 돌이 섞인 줄 / 몇 개만"""
    n = {'pile': rng.randint(10, 16), 'flat': rng.randint(5, 8), 'mixed': rng.randint(7, 11), 'few': rng.randint(2, 4)}[kind]
    R = {'pile': 0.6, 'flat': 0.75, 'mixed': 1.0, 'few': 0.45}[kind]
    lo_, hi_ = {'pile': (0.14, 0.32), 'flat': (0.14, 0.32), 'mixed': (0.12, 0.5), 'few': (0.25, 0.5)}[kind]
    sizes = sorted((rng.uniform(lo_, hi_) for _ in range(n)), reverse=True)
    lobes = []
    for s in sizes:
        pts = lump(rng, s * 2, s * 1.8, s * (0.9 if kind != 'flat' else 0.45) * 2, rng.uniform(0.55, 0.9), 18)
        pts = facets(pts, rng, rng.randint(2, 4), (0.04, 0.14))
        a = rng.uniform(0, 2 * math.pi); rr = R * math.sqrt(rng.random()) * (0.6 if kind == 'pile' else 1.0)
        x, y = math.cos(a) * rr, math.sin(a) * rr * (0.5 if kind == 'mixed' else 1.0)
        # 무더기: 가운데가 높은 원뿔 모양으로 (돌끼리 반쯤 묻히게)
        z = max(0.0, (1 - rr / (R * 0.6)) * R * 0.35 - s * 0.4) if kind == 'pile' else 0.0
        lobes.append(move(pts, Vector((x, y, z)), rng.uniform(0, 6.3)))
    # 돌끼리는 합치지 않고 한 메시에 모음 (겹친 곳은 그대로)
    me = bpy.data.meshes.new('_tmp'); out = bmesh.new()
    for pts in lobes:
        b = hull(pts); bmesh.ops.dissolve_limit(b, angle_limit=math.radians(4), verts=b.verts[:], edges=b.edges[:])
        chamfer(b, 0.025); b.to_mesh(me); out.from_mesh(me); b.free()
    bpy.data.meshes.remove(me)
    return out, 0.35

# ---------- 100가지 ----------
PILLAR_STYLES = ['top_wide', 'bottom_wide', 'bulge', 'lean', 'stack', 'slim', 'kinked', 'waist']
PILLAR_KO = {'top_wide': '위가 넓음', 'bottom_wide': '아래가 넓음', 'bulge': '가운데 불룩', 'lean': '기울어짐',
             'stack': '두 덩어리', 'slim': '가늘고 높음', 'kinked': '꺾임', 'waist': '잘록'}
RUBBLE_KO = {'pile': '무더기', 'flat': '납작한 돌', 'mixed': '섞인 줄', 'few': '몇 개'}
PLAN = []
for k in range(25):
    st = PILLAR_STYLES[k % len(PILLAR_STYLES)]
    PLAN.append(('Pillar', PILLAR_KO[st], lambda r, c, st=st: pillar(r, st, c)))
for k in range(25): PLAN.append(('Chunk', '', lambda r, c: chunk(r, False, c)))
for k in range(15): PLAN.append(('Foothold', '', lambda r, c: chunk(r, True, c)))
for k in range(15): PLAN.append(('BigWall', '', lambda r, c: bigwall(r, c)))
for k in range(20):
    rk = ('pile', 'flat', 'mixed', 'few')[k % 4]
    PLAN.append(('Rubble', RUBBLE_KO[rk], lambda r, c, rk=rk: rubble(r, rk, c)))
KOR = {'Pillar': '기둥', 'Chunk': '덩어리', 'Foothold': '발판', 'BigWall': '넓은 벽', 'Rubble': '잔돌'}

def get_material():
    m = bpy.data.materials.get('Rock20') or bpy.data.materials.new('Rock20')
    m.use_nodes = True
    nt = m.node_tree; bsdf = nt.nodes.get('Principled BSDF')
    ca = nt.nodes.get('RockCol') or nt.nodes.new('ShaderNodeVertexColor')
    ca.name = 'RockCol'; ca.layer_name = 'Col'
    nt.links.new(ca.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 1.0
    return m

def parse_only(txt):
    """"1-50" 또는 "3,7,12" → 번호 집합"""
    if not txt: return None
    out = set()
    for part in txt.split(','):
        if '-' in part:
            x, y = part.split('-'); out |= set(range(int(x), int(y) + 1))
        elif part.strip(): out.add(int(part))
    return out

def build_all(layout=True, only=None):
    col = bpy.data.collections.get(COL_NAME)
    if not col:
        col = bpy.data.collections.new(COL_NAME); bpy.context.scene.collection.children.link(col)
    if not only:   # 전부 다시 만들 때는 예전 것을 지움
        for o in list(col.objects): kill(o)
    old_col = bpy.data.collections.get('Rocks_20')   # 2판 모음은 숨김
    if old_col: old_col.hide_viewport = True; old_col.hide_render = True
    tc = tmp_col(); mat = get_material()
    out = []
    counts = {}
    CELL = {'Pillar': 2.2, 'Chunk': 4.0, 'Foothold': 4.0, 'BigWall': 7.5, 'Rubble': 2.6}
    ROW_Y = {'Rubble': 0.0, 'Pillar': 8.0, 'Chunk': 18.0, 'Foothold': 32.0, 'BigWall': 44.0}
    for i, (kind, style_ko, fn) in enumerate(PLAN):
        k_in = counts.get(kind, 0); counts[kind] = k_in + 1
        name = f'R{i + 1:03d}_{kind}'
        if only and i + 1 not in only: continue
        old = bpy.data.objects.get(name)
        if old: kill(old)
        rng = random.Random(SEED * 1000 + i)
        bm, moss_amt = fn(rng, tc)
        vs = [v.co for v in bm.verts]
        lo = Vector((min(p.x for p in vs), min(p.y for p in vs), min(p.z for p in vs)))
        hi = Vector((max(p.x for p in vs), max(p.y for p in vs), max(p.z for p in vs)))
        bmesh.ops.translate(bm, verts=bm.verts[:], vec=-Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z)))
        if kind != 'Rubble': densify(bm, max(0.2, min(0.45, max(hi - lo) * 0.065)))   # 잔돌은 작아서 나누지 않음
        cols = paint(bm, rng, moss_amt, rng.uniform(0.95, 1.05), i * 13.7)
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
        ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        ca.data.foreach_set('color', [x for c in cols for x in c])
        me.color_attributes.active_color_name = 'Col'
        me.validate()
        me.materials.append(mat)
        ob = bpy.data.objects.new(name, me); col.objects.link(ob)
        ob['kind_ko'] = KOR[kind]; ob['style_ko'] = style_ko
        if layout:   # 종류마다 몇 줄씩 (한 줄에 10개): 앞에서부터 잔돌, 기둥, 덩어리, 발판, 넓은 벽
            ob.location = Vector(((k_in % 10) * CELL[kind], ROW_Y[kind] + (k_in // 10) * CELL[kind] * 0.9, 0))
        out.append(ob)
    if not tc.objects: bpy.data.collections.remove(tc)
    return col, out

if __name__ == '__main__' or True:
    col, obs = build_all(layout=os.environ.get('ROCKS_NO_LAYOUT') is None, only=parse_only(os.environ.get('ROCKS_ONLY', '')))
    print('made', len(obs))
    out = os.environ.get('ROCKS_EXPORT')
    if out:
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs: o.select_set(True)
        bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_extras=True)
        print('saved', out, os.path.getsize(out) // 1024, 'KB')
