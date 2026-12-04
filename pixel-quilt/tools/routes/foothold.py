# 발판(쐐기) 모양 만들기 — 기획서 5장 루트 기준표 "발판 모양" 줄을 그대로 옮긴 것.
# 좌표: 벽 앞면이 x=0, 앞(+x)으로 튀어나옴, y는 옆, z는 위. Blender(bpy) 안에서 쓴다.
import math, random
# bpy는 Blender 안에서 모양을 만들 때만 불러온다(루트 생성기는 params만 씀)

SHAPES = ('trap', 'cut', 'penta')   # 사다리꼴 / 앞 모서리 하나 깎음 / 오각형 (사각형은 쓰지 않음)
CAT_R = 0.07                         # 고양이 한 마리가 설 자리(반지름)
EMBED = 0.12                         # 벽 속으로 묻히는 깊이(이음매 안 보이게)

def top_outline(shape, w, d, r, flare=0.0):
    """윗면 윤곽 (x 앞, y 옆). 뒤쪽 변은 벽 속(x=-EMBED).
    flare: 벽에 붙는 쪽을 양옆으로 넓혀 옆면이 벽과 둔각으로 만나게(기둥처럼 안 보이게)"""
    hw = w / 2
    if shape == 'trap':
        f = r.uniform(0.55, 0.78) * hw                 # 앞변이 좁음
        off = r.uniform(-0.25, 0.25) * (hw - f)        # 살짝 비뚤게
        return [(-EMBED, -hw), (0, -hw), (d, -f + off), (d, f + off), (0, hw), (-EMBED, hw)]
    if shape == 'cut':
        cx, cy = r.uniform(0.35, 0.55) * d, r.uniform(0.3, 0.5) * w
        side = r.choice((-1, 1))
        if side > 0:
            return [(-EMBED, -hw), (0, -hw), (d, -hw), (d, hw - cy), (d - cx, hw), (0, hw), (-EMBED, hw)]
        return [(-EMBED, -hw), (0, -hw), (d - cx, -hw), (d, -hw + cy), (d, hw), (0, hw), (-EMBED, hw)]
    # penta: 앞이 한 점으로 모임
    k = r.uniform(0.55, 0.75) * d
    py = r.uniform(-0.2, 0.2) * hw
    return [(-EMBED, -hw), (0, -hw), (k, -hw), (d, py), (k, hw), (0, hw), (-EMBED, hw)]

def widen_back(poly, flare):
    """벽 쪽(x<=0) 점을 양옆으로 flare만큼 넓힘"""
    out = []
    for x, y in poly:
        if x <= 0.0001: y = y + flare * (1 if y > 0 else -1)
        out.append((x, y))
    return out

def inradius_ok(poly):
    """윗면(벽 앞쪽 부분)에 반지름 CAT_R 원이 들어가는가 — 앞쪽 부분의 무게중심에서 각 변까지 거리로 확인"""
    pts = [(max(x, 0.0), y) for x, y in poly]
    cx = sum(p[0] for p in pts) / len(pts); cy = sum(p[1] for p in pts) / len(pts)
    best = 9
    for i in range(len(pts)):
        (x1, y1), (x2, y2) = pts[i], pts[(i + 1) % len(pts)]
        L = math.hypot(x2 - x1, y2 - y1)
        if L < 1e-6: continue
        if max(x1, x2) <= 0.0001 and min(x1, x2) <= 0.0001 and abs(x1 - x2) < 1e-6: continue  # 벽에 붙은 뒷변은 제외
        dist = abs((x2 - x1) * (y1 - cy) - (x1 - cx) * (y2 - y1)) / L
        best = min(best, dist)
    return best >= CAT_R * 0.75 and max(p[0] for p in pts) >= CAT_R * 1.6

def params(seed, shape=None, avoid=None):
    """발판 모양 숫자만 정한다(Blender 없이). 같은 seed면 같은 모양"""
    r = random.Random(seed)
    for _ in range(40):
        sh = shape or r.choice([s for s in SHAPES if s != avoid])
        w = r.uniform(0.26, 0.36); d = r.uniform(0.14, 0.22)
        flare = r.uniform(0.10, 0.20) * (w / 0.31)   # 벽에 붙는 쪽 양옆 넓힘
        poly = widen_back(top_outline(sh, w, d, r), flare)
        if inradius_ok(poly): break
    p = {'seed': seed, 'shape': sh, 'w': w, 'd': d, 'flare': flare, 'poly': poly}
    p['t'] = r.uniform(0.07, 0.13)                        # 앞면 두께
    p['lean'] = math.radians(r.uniform(0, 10))            # 앞면이 아래로 갈수록 안쪽으로
    p['h'] = r.uniform(0.20, 0.45)                        # 쐐기 길이
    p['apex_y'] = r.uniform(-0.3, 0.3) * w                # 쐐기 끝이 가운데 또는 한쪽으로
    p['apex_w'] = r.uniform(0.7, 1.0) * (w + 2 * flare)   # 쐐기 끝도 넓게
    p['tilt'] = (math.radians(r.uniform(-2, 2)), math.radians(r.uniform(-2, 2)))
    p['bevel'] = r.uniform(0.006, 0.02)
    p['crack'] = r.random() < 0.2
    p['crack_y'] = r.uniform(-0.3, 0.3) * w
    p['crack_rot'] = math.radians(r.uniform(-25, 25))
    p['depth'] = max(x for x, _ in poly)                  # 앞으로 튀어나온 길이
    p['half'] = w / 2 + flare                             # 벽에 붙는 쪽 반폭
    return p

def make(name, seed=None, shape=None, avoid=None, p=None):
    """발판 하나를 Blender 물체로. 반환: (물체, p). 물체 원점 = 벽 앞면·윗면 높이"""
    import bpy, bmesh
    from mathutils import Matrix
    p = p or params(seed, shape, avoid)
    w, t, h, flare, poly = p['w'], p['t'], p['h'], p['flare'], p['poly']
    vs = []
    for x, y in poly:
        vs.append((x, y, 0.0))                                        # 윗면
        if x > 0.001:
            vs.append((x - t * math.tan(p['lean']), y * 0.97, -t))    # 앞면 아래
    for yy in (p['apex_y'] - p['apex_w'] / 2, p['apex_y'] + p['apex_w'] / 2):
        vs.append((-EMBED, yy, -t - h))                               # 쐐기 끝(벽 속)
    for sgn in (-1, 1):   # 벽에 붙는 옆 가장자리: 넓힌 폭으로, 위에서 아래로 조금씩 좁아짐
        vs.append((0.0, sgn * (w / 2 + flare), -t * 0.5))
        vs.append((-EMBED, sgn * (w / 2 + flare), -t * 0.5))
        vs.append((-EMBED, sgn * (w / 2 + flare * 0.6), -t - h * 0.6))
    bm = bmesh.new()
    for v in vs: bm.verts.new(v)
    bmesh.ops.convex_hull(bm, input=bm.verts)
    rot = Matrix.Rotation(p['tilt'][0], 3, 'X') @ Matrix.Rotation(p['tilt'][1], 3, 'Y')   # 윗면 ±2°
    for v in bm.verts:
        if v.co.z > -0.001: v.co = rot @ v.co
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me)
    bv = o.modifiers.new('모따기', 'BEVEL'); bv.width = p['bevel']; bv.segments = 1
    bv.limit_method = 'ANGLE'; bv.angle_limit = math.radians(30)
    if p['crack']:   # 앞면을 가로지르는 금 하나 (얇은 칼로 V자 홈)
        cu = bpy.data.objects.new(name + '_금칼', bpy.data.meshes.new(name + '_금칼'))
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bm.to_mesh(cu.data); bm.free()
        cu.scale = (0.05, 0.012, t * 2.6)
        cu.location = (p['depth'] + 0.005, p['crack_y'], -t * 0.6)
        cu.rotation_euler = (p['crack_rot'], 0, math.radians(45))
        bpy.context.scene.collection.objects.link(cu)
        bo = o.modifiers.new('금', 'BOOLEAN'); bo.operation = 'DIFFERENCE'; bo.object = cu; bo.solver = 'EXACT'
        cu.hide_render = True; cu.hide_set(True)
        o['금칼'] = cu.name
    for k in ('shape', 'w', 'd', 't', 'h', 'flare', 'crack'): o[k] = p[k]
    return o, p

def apply_mods(o):
    """모디파이어를 적용해 한 덩어리로(금 칼 물체는 지움)"""
    import bpy
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear(); old = o.data; o.data = me; bpy.data.meshes.remove(old)
    if '금칼' in o.keys():
        c = bpy.data.objects.get(o['금칼'])
        if c: bpy.data.objects.remove(c)
