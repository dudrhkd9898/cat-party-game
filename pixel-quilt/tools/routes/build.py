# routes.json을 읽어 사용자 지형 파일에 발판·휴식 바위·연결선을 만들고 저장한다.
# 실행: blender 없이 pip bpy로  python3 build.py 지형.blend routes.json 결과.blend 미리보기폴더
import bpy, bmesh, json, math, sys, random, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import foothold
from mathutils import Vector

src, rj, out_blend, out_dir = sys.argv[-4:]
bpy.ops.wm.open_mainfile(filepath=src)
data = json.load(open(rj))
COST_COL = {1: (0.30, 0.80, 0.35, 1), 2: (0.98, 0.80, 0.20, 1), 3: (0.92, 0.30, 0.25, 1)}

def mat(name, col, emit=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.diffuse_color = col
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = col
    if emit:
        b.inputs['Emission Color'].default_value = col
        b.inputs['Emission Strength'].default_value = emit
    return m

M_FOOT = mat('발판', (0.62, 0.58, 0.52, 1))
M_LEDGE = mat('휴식바위', (0.50, 0.62, 0.78, 1))
M_REST = mat('휴식자리_표시', (0.35, 0.55, 0.95, 1), 1.0)
M_BOX = mat('상자', (0.70, 0.50, 0.28, 1))
M_CROWN = mat('왕관조각', (1.0, 0.82, 0.15, 1), 1.5)
M_COST = {c: mat(f'선_{c}칸', col, 1.5) for c, col in COST_COL.items()}
terrain = bpy.data.objects['Plane']
terrain.hide_render = False; terrain.hide_viewport = False; terrain.hide_set(False)
for c in terrain.users_collection: c.hide_render = False
if not terrain.data.materials: terrain.data.materials.append(mat('지형', (0.78, 0.76, 0.72, 1)))

def new_col(name, parent):
    c = bpy.data.collections.new(name); parent.children.link(c); return c

def link(o, col): col.objects.link(o); return o

def ledge_mesh(name, xi, xo, y, w, z, t, hang, floor):
    """옆에서 보면 위는 평평, 아래는 벽 쪽으로 비스듬히 붙은 쐐기. 낮으면 바닥까지 기둥."""
    bm = bmesh.new()
    rnd = random.Random(hash(name) & 0xffff)
    bot = z - t - hang
    if bot - floor < 0.15: bot = floor - 0.02; prof = [(xi, z), (xo, z), (xo, bot), (xi, bot)]
    else: prof = [(xi, z), (xo, z), (xo, z - t), (xi, bot)]
    # 앞쪽 위 모서리를 살짝 모따기, 앞면을 조금 기울여 돌 느낌
    lean = rnd.uniform(0.0, 0.03)
    vs = []
    for yy in (y - w / 2, y + w / 2):
        ring = []
        for (px, pz) in prof:
            jx = (lean if px == xo and pz < z else 0) + rnd.uniform(-0.008, 0.008) * (px == xo)
            ring.append(bm.verts.new((px - jx, yy + rnd.uniform(-0.01, 0.01), pz)))
        vs.append(ring)
    n = len(prof)
    bm.faces.new(vs[0][::-1]); bm.faces.new(vs[1])
    for i in range(n):
        bm.faces.new((vs[0][i], vs[0][(i + 1) % n], vs[1][(i + 1) % n], vs[1][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me)
    bv = o.modifiers.new('모따기', 'BEVEL'); bv.width = 0.012; bv.segments = 1; bv.limit_method = 'ANGLE'
    return o

def curve(name, pts, m, col, r=0.012):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 2
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, v in zip(sp.points, pts): p.co = (*v, 1)
    o = bpy.data.objects.new(name, cu); o.data.materials.append(m); return link(o, col)

def text(name, s, loc, m, col, size=0.16):
    cu = bpy.data.curves.new(name, 'FONT'); cu.body = s; cu.size = size; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    cu.extrude = 0.004
    o = bpy.data.objects.new(name, cu); o.location = loc
    o.rotation_euler = (math.radians(90), 0, math.radians(90))  # +x 쪽 카메라를 보게
    o.data.materials.append(m); return link(o, col)


def prim(name, kind, size, loc, m, col):
    """연산자(ops) 대신 bmesh로 작은 표시 물체를 만든다(배경 실행에서 활성 물체가 바뀌지 않는 문제 피함)"""
    bm = bmesh.new()
    if kind == 'cube':
        bmesh.ops.create_cube(bm, size=size)
    elif kind == 'cone':
        bmesh.ops.create_cone(bm, cap_ends=True, segments=5, radius1=size, radius2=size * 0.6, depth=size * 1.2)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); o.location = loc; o.data.materials.append(m); return link(o, col)

def ring(name, loc, r, m, col):
    pts = [(loc[0] + r * 0.6 * math.cos(a), loc[1] + r * math.sin(a), loc[2]) for a in [i * math.pi / 12 for i in range(25)]]
    return curve(name, pts, m, col, 0.016)

def stand_point(n):
    """고양이가 서는 자리(윗면 가운데)"""
    if n['kind'] == 'step':
        return Vector((n['x'], n['y'], n['z'] + 0.02))
    if n.get('rest') == 'ledge':
        return Vector(n['stand'])
    return Vector((n['x'], n['y'], n['z'] + 0.02))

# 해먹 원본(사용자 조립 파일)을 불러와 원본 모음으로(장면에는 안 보이게 두고 자리마다 복제해서 씀)
HAMMOCK_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../art/blender/hammock.blend')
with bpy.data.libraries.load(HAMMOCK_FILE, link=False) as (src_d, dst_d):
    dst_d.objects = [nm for nm in src_d.objects]
HAMMOCK_COL = bpy.data.collections.new('해먹_원본')
for o in dst_d.objects:
    if o is None or o.type != 'MESH' or o.name.startswith('바닥'): continue
    HAMMOCK_COL.objects.link(o)
HAMMOCK_COL.instance_offset = (-0.0672, 0.3023, 0.4096)   # 합판 윗면·벽 쪽 가운데가 휴식 자리 높이에 오게
root = new_col('루트', bpy.context.scene.collection)
for v in data['versions']:
    N = v['name']; nodes = v['nodes']
    vc = new_col(f'Route_{N}', root)
    c_foot = new_col(f'{N}_발판', vc); c_line = new_col(f'{N}_연결선', vc); c_mark = new_col(f'{N}_표시', vc)
    for n in nodes:
        k = n['kind']
        if k == 'step':
            # 기준표의 쐐기 발판(모양 숫자는 routes.json의 foot)
            p = dict(n['foot']); p['poly'] = [tuple(q) for q in p['poly']]; p['tilt'] = tuple(p['tilt'])
            o, _ = foothold.make(f"{N}_칸{n['id']:02d}", p=p)
            o.location = (n['face'], n['y'], n['z'])
            if '금칼' in o.keys():
                c = bpy.data.objects[o['금칼']]; c.location = c.location + Vector((n['face'], n['y'], n['z']))
            link(o, c_foot); foothold.apply_mods(o)
            o.data.materials.append(M_FOOT)
            o['칸번호'] = n['id']; o['특별'] = n.get('special') or ''
            sp = n.get('special')
            if sp == 'box':
                prim(f"{N}_상자{n['id']:02d}", 'cube', 0.08, stand_point(n) + Vector((0, 0, 0.04)), M_BOX, c_mark)
            elif sp == 'crown':
                prim(f"{N}_왕관{n['id']:02d}", 'cone', 0.05, stand_point(n) + Vector((0, 0, 0.04)), M_CROWN, c_mark)
        elif n.get('rest') == 'ledge':
            # 사용자가 조립한 해먹을 그대로 불러 놓기(고치지 않음, 좌우 뒤집기만)
            hm = n['hammock']
            e = bpy.data.objects.new(f"{N}_해먹{n['id']:02d}", None)
            e.instance_type = 'COLLECTION'; e.instance_collection = HAMMOCK_COL
            e.location = (hm['face'], n['y'], n['z'])
            e.rotation_euler = (0, 0, math.radians(-90))     # 해먹 파일의 +y(벽에서 나오는 쪽) → 게임 +x
            e.scale = (hm['mirror'], 1, 1)
            link(e, c_foot)
        # 휴식 자리 표시(파란 고리)
        if k in ('rest', 'start', 'top'):
            ring(f"{N}_휴식{n['id']:02d}", stand_point(n), 0.16, M_REST, c_mark)
            if n.get('label'):
                text(f"{N}_글자{n['id']}", n['label'], stand_point(n) + Vector((0.05, 0, 0.25)), M_REST, c_mark, 0.2)
    # 연결선: 깡총 궤적 모양
    for i, e in enumerate(v['edges']):
        a, b = nodes[e['from']], nodes[e['to']]
        pa, pb = stand_point(a), stand_point(b)
        if a['kind'] in ('start',) or a.get('rest') == 'terrace':
            pa = Vector((pb.x + 0.28, pb.y, a['z'] + 0.02))        # 단 위에서 발판 바로 앞까지 걸어옴
        if b.get('rest') == 'terrace' or b['kind'] == 'top':
            pb = Vector(((a['face'] if 'face' in a else a['xi']) - 0.15, pa.y, b['z'] + 0.02))       # 벽 위 단 가장자리로 올라섬
        if b.get('rest') == 'ledge':
            yy = min(max(pa.y, b['y'] - b['w'] / 2 + 0.15), b['y'] + b['w'] / 2 - 0.15); pb = Vector((pb.x, yy, pb.z))
        if a.get('rest') == 'ledge':
            yy = min(max(pb.y, a['y'] - a['w'] / 2 + 0.15), a['y'] + a['w'] / 2 - 0.15); pa = Vector((pa.x, yy, pa.z))
        pts = []
        xfront = max(pa.x, pb.x) + 0.05
        for t in [j / 10 for j in range(11)]:
            p = pa.lerp(pb, t); p.z += 0.14 * math.sin(math.pi * t); p.x = pa.x + (pb.x - pa.x) * t
            if 0 < t < 1: p.x = max(p.x, xfront - 0.05 * (1 - math.sin(math.pi * t)))
            pts.append(tuple(p))
        curve(f"{N}_선{i:03d}", pts, M_COST[e['cost']], c_line)
        mid = Vector(pts[5]) + Vector((0.06, 0, 0.09))
        text(f"{N}_비용{i:03d}", str(e['cost']), mid, M_COST[e['cost']], c_line, 0.13)

# 미리보기: 지도 카메라(+x 쪽에서, 살짝 내려다봄)
sc = bpy.context.scene
sc.render.engine = 'BLENDER_WORKBENCH'
sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'MATERIAL'
sc.display.shading.show_cavity = True; sc.display.shading.show_shadows = False
sc.render.resolution_x, sc.render.resolution_y = 1400, 1460
cam = bpy.data.objects.new('지도카메라', bpy.data.cameras.new('지도카메라')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 16.2; cam.data.clip_end = 200
pitch = math.radians(12)
d = Vector((math.cos(pitch), 0, math.sin(pitch)))
center = Vector((0, 0, 6.33))
cam.location = center + d * 60
cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
lc = bpy.context.view_layer.layer_collection.children['루트']
names = [v['name'] for v in data['versions']]
for N in names:
    for M in names:
        lcm = lc.children[f'Route_{M}']; lcm.exclude = (M != N)
        if M == N:
            for ch in lcm.children: ch.exclude = False
    bpy.context.view_layer.update()
    sc.render.filepath = f'{out_dir}/route_{N}.png'
    bpy.ops.render.render(write_still=True)
# 저장할 때는 A만 켜 두고 B, C는 꺼 둠(바깥 목록에서 체크로 켜기)
for M in names:
    lcm = lc.children[f'Route_{M}']; lcm.exclude = False
    for ch in lcm.children: ch.exclude = False
    lcm.exclude = (M != names[0])
bpy.ops.wm.save_as_mainfile(filepath=out_blend, compress=True)
print('saved', out_blend)
