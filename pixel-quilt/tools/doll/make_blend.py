# Blender 시작 파일 만들기: 지금 인형 몸 + 뼈대(게임과 같은 이름·같은 자리) + 귀·꼬리 뼈 + 눈·코·입 + 그림 참고 이미지
# 사용자가 Blender에서 다듬고 glb로 내보내면 felt-doll.js가 그대로 받아 쓴다.
# 실행: python3 tools/doll/make_blend.py   (pip install bpy — Blender를 파이썬 모듈로 쓰는 것)
# 결과: art/blender/cat-doll-start.blend (+ 시험용 내보내기 public/figure/cat-doll-blender-test.glb)
import os, sys, math
import bpy
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from joints import joints

ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
REPO = os.path.abspath(os.path.join(ROOT, '..'))
J = joints(os.path.join(ROOT, 'public/figure/cat-moves.glb'))
REF = os.path.join(REPO, 'art/reference/felt-cat-gemini-2026-12-01.png')
OUT = os.path.join(REPO, 'art/blender/cat-doll-start.blend')
TEST = os.path.join(ROOT, 'public/figure/cat-doll-blender-test.glb')

def bl(v):
    """게임 좌표(y 위, z 앞) → Blender 좌표(z 위, -y 앞)"""
    return Vector((v[0], -v[2], v[1]))
def srgb2lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def hexlin(h):
    h = h.lstrip('#'); return [srgb2lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)] + [1.0]

PAL = {'base': '#F6F0E6', 'patch': '#E39446', 'dark': '#BF6A2A', 'pink': '#EBA3A0'}

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'

# ---------- 몸 불러오기 ----------
bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, 'public/figure/cat-doll.glb'))
objs = {o.name: o for o in scene.objects if o.type == 'MESH'}
body, ear_l, ear_r = objs['doll_body'], objs['doll_ear_l'], objs['doll_ear_r']
for o in (body, ear_l, ear_r):
    o.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in list(scene.objects):
    if o.type == 'EMPTY': bpy.data.objects.remove(o)

# 무늬 정보(R 무늬, G 진한 줄, B 분홍) → 실제 치즈 색으로 칠한 'Col'
pal = {k: hexlin(v) for k, v in PAL.items()}
def mix(a, b, t): return [a[i] + (b[i] - a[i]) * t for i in range(4)]
for o in (body, ear_l, ear_r):
    me = o.data
    src = me.color_attributes[0]
    codes = [None] * len(me.vertices)
    for i, d in enumerate(src.data):
        idx = me.loops[i].vertex_index if src.domain == 'CORNER' else i
        codes[idx] = list(d.color_srgb if src.data_type == 'BYTE_COLOR' else d.color)
    col = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, (r, g, b, _) in enumerate(codes):
        c = mix(mix(mix(pal['base'], pal['patch'], r), pal['dark'], g * 0.85), pal['pink'], b)
        col.data[i].color = c
    me.color_attributes.remove(src)
    me.color_attributes.active_color = me.color_attributes['Col']
    me.use_mirror_x = True   # 조각·칠하기 할 때 좌우 대칭
    for p in me.polygons: p.use_smooth = True

# ---------- 펠트 재질 ----------
def felt_material(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    attr = m.node_tree.nodes.new('ShaderNodeVertexColor'); attr.layer_name = 'Col'
    m.node_tree.links.new(attr.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.95
    if 'Sheen Weight' in bsdf.inputs: bsdf.inputs['Sheen Weight'].default_value = 0.8
    return m
def plain_material(name, hexc, rough=0.9, emit=False):
    m = bpy.data.materials.new(name); m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = hexlin(hexc)
    bsdf.inputs['Roughness'].default_value = rough
    if emit:
        bsdf.inputs['Emission Color'].default_value = hexlin(hexc); bsdf.inputs['Emission Strength'].default_value = 1.0
    return m
wool = felt_material('wool')
for o in (body, ear_l, ear_r):
    o.data.materials.clear(); o.data.materials.append(wool)

# ---------- 뼈대 (게임과 같은 이름, 같은 자리) ----------
arm_data = bpy.data.armatures.new('CatRig')
arm = bpy.data.objects.new('CatRig', arm_data)
scene.collection.objects.link(arm)
arm.show_in_front = True
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
eb = arm_data.edit_bones
def bone(name, head, tail, parent=None):
    b = eb.new(name); b.head = bl(head); b.tail = bl(tail)
    if parent: b.parent = eb[parent]
    return b
add = lambda a, d: [a[i] + d[i] for i in range(3)]
bone('root', [0, 0, 0], [0, 0.08, 0])
bone('pelvis', J['pelvis'], J['spine_01'], 'root')
bone('spine_01', J['spine_01'], J['spine_02'], 'pelvis')
bone('spine_02', J['spine_02'], J['spine_03'], 'spine_01')
bone('spine_03', J['spine_03'], J['neck_01'], 'spine_02')
bone('neck_01', J['neck_01'], J['Head'], 'spine_03')
bone('Head', J['Head'], add(J['Head'], [0, 0.3, 0]), 'neck_01')
for s, sg in (('l', 1), ('r', -1)):
    bone(f'clavicle_{s}', J[f'clavicle_{s}'], J[f'upperarm_{s}'], 'spine_03')
    bone(f'upperarm_{s}', J[f'upperarm_{s}'], J[f'lowerarm_{s}'], f'clavicle_{s}')
    bone(f'lowerarm_{s}', J[f'lowerarm_{s}'], J[f'hand_{s}'], f'upperarm_{s}')
    bone(f'hand_{s}', J[f'hand_{s}'], add(J[f'hand_{s}'], [sg * 0.08, 0, 0]), f'lowerarm_{s}')
    bone(f'thigh_{s}', J[f'thigh_{s}'], J[f'calf_{s}'], 'pelvis')
    bone(f'calf_{s}', J[f'calf_{s}'], J[f'foot_{s}'], f'thigh_{s}')
    bone(f'foot_{s}', J[f'foot_{s}'], J[f'ball_{s}'], f'calf_{s}')
    bone(f'ball_{s}', J[f'ball_{s}'], add(J[f'ball_{s}'], [0, 0, 0.05]), f'foot_{s}')
    # 게임에 없는 뼈: 귀(맞으면 납작해짐), 꼬리(살랑)
    bone(f'ear_{s}', [sg * 0.115, 1.115, -0.005], [sg * 0.155, 1.235, -0.01], 'Head')
# 꼬리: 엉덩이 뒤에서 뒤로 뻗다가 위로 말림
TAIL = [[0, J['pelvis'][1] + 0.04, -0.13]]
for d in ([0, 0.41, -0.91], [0, 0.75, -0.66], [0, 0.98, -0.2]):
    TAIL.append(add(TAIL[-1], [x * 0.1 for x in d]))
for i in range(3):
    bone(f'tail_0{i + 1}', TAIL[i], TAIL[i + 1], 'pelvis' if i == 0 else f'tail_0{i}')
bpy.ops.object.mode_set(mode='OBJECT')

# ---------- 꼬리 몸 (줄무늬 관) ----------
import bmesh
def tail_mesh():
    bm = bmesh.new()
    pts = [bl(p) for p in TAIL]
    rings, seg = 28, 12
    verts = []
    for k in range(rings + 1):
        t = k / rings
        f = t * 3; i = min(int(f), 2); u = f - i
        p = pts[i].lerp(pts[i + 1], u)
        d = (pts[i + 1] - pts[i]).normalized()
        a = d.orthogonal().normalized(); b = d.cross(a)
        r = 0.036 - 0.01 * t
        if k == rings: r *= 0.6
        ring = [bm.verts.new(p + (a * math.cos(j / seg * 2 * math.pi) + b * math.sin(j / seg * 2 * math.pi)) * r) for j in range(seg)]
        verts.append((ring, t))
    for k in range(rings):
        A, B_ = verts[k][0], verts[k + 1][0]
        for j in range(seg):
            bm.faces.new((A[j], A[(j + 1) % seg], B_[(j + 1) % seg], B_[j]))
    bm.faces.new(list(reversed(verts[0][0]))); bm.faces.new(verts[-1][0])
    me = bpy.data.meshes.new('doll_tail'); bm.to_mesh(me); bm.free()
    col = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    tip = bl(TAIL[-1])
    for i, v in enumerate(me.vertices):
        # 고리 줄무늬
        t = (v.co - bl(TAIL[0])).length
        ring = 0.5 + 0.5 * math.cos(t * 75)
        col.data[i].color = mix(pal['patch'], pal['dark'], 0.85 if ring > 0.75 else 0)
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new('doll_tail', me); scene.collection.objects.link(o)
    me.materials.append(wool)
    return o
tail = tail_mesh()

# ---------- 뼈에 입히기 ----------
def skin(obj, auto=True, only=None):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True); arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type='ARMATURE_AUTO' if auto else 'ARMATURE_NAME')
    if only:
        # 이 부품은 정해진 뼈만 따라가게
        for vg in list(obj.vertex_groups):
            if vg.name not in only: obj.vertex_groups.remove(vg)
        if len(only) == 1:
            vg = obj.vertex_groups.get(only[0]) or obj.vertex_groups.new(name=only[0])
            vg.add(list(range(len(obj.data.vertices))), 1.0, 'REPLACE')
skin(body)
# 몸은 귀·꼬리 뼈를 따라가지 않음: 그 몫은 머리·엉덩이로 옮김 (무게 0인 점이 생기면 안 움직이고 늘어남)
move = {vg.index: ('Head' if vg.name.startswith('ear_') else 'pelvis') for vg in body.vertex_groups if vg.name.startswith(('ear_', 'tail_'))}
for v in body.data.vertices:
    for g in list(v.groups):
        if g.group in move and g.weight > 0:
            body.vertex_groups[move[g.group]].add([v.index], g.weight, 'ADD')
for vg in list(body.vertex_groups):
    if vg.name.startswith(('ear_', 'tail_')): body.vertex_groups.remove(vg)
zero = [v.index for v in body.data.vertices if sum(g.weight for g in v.groups) < 1e-6]
if zero: print('WARNING zero-weight verts', len(zero))
skin(ear_l, auto=False, only=['ear_l'])
skin(ear_r, auto=False, only=['ear_r'])
skin(tail, auto=True, only=['tail_01', 'tail_02', 'tail_03'])
for o in (body, tail):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.vertex_group_normalize_all(lock_active=False)

# ---------- 얼굴: 앞에서 광선을 쏴 겉면에 붙임 ----------
dg = bpy.context.evaluated_depsgraph_get()
body_eval = body.evaluated_get(dg)
bvh = BVHTree.FromObject(body_eval, dg)
def on_face(x, y):
    hit, n, _, _ = bvh.ray_cast(Vector((x, -1.0, y)), Vector((0, 1, 0)))
    return (hit, n) if hit else (Vector((x, -0.18, y)), Vector((0, -1, 0)))
bead = plain_material('eye_bead', '#15100e', rough=0.08)
shine = plain_material('eye_shine', '#fffaf2', emit=True)
nose_m = plain_material('nose', '#E48E92', rough=0.9)
mouth_m = plain_material('mouth', '#6b3b33', rough=0.9)
def to_head(o):
    """머리뼈에 붙임 (지금 자리 그대로)"""
    mw = o.matrix_world.copy()
    o.parent = arm; o.parent_type = 'BONE'; o.parent_bone = 'Head'
    o.matrix_world = mw
parts = []
for s, name in ((1, 'eye_l'), (-1, 'eye_r')):
    p, n = on_face(s * 0.074, 0.99)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.03, segments=20, ring_count=14, location=p - n * 0.004)
    e = bpy.context.object; e.name = name; e.scale = (1, 0.62, 1.08)
    e.rotation_euler = (-n).to_track_quat('Y', 'Z').to_euler()
    e.data.materials.append(bead); parts.append(e)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0085, segments=10, ring_count=6, location=p + n * 0.014 + Vector((-s * 0.008, 0, 0.011)))
    h = bpy.context.object; h.name = f'{name}_shine'; h.data.materials.append(shine); parts.append(h)
p, n = on_face(0, 0.945)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.02, segments=14, ring_count=10, location=p + n * 0.002)
nose = bpy.context.object; nose.name = 'nose'; nose.scale = (1.25, 0.6, 0.75); nose.data.materials.append(nose_m); parts.append(nose)
# 입: ㅅ 모양 실
curve = bpy.data.curves.new('mouth', 'CURVE'); curve.dimensions = '3D'; curve.bevel_depth = 0.0035; curve.bevel_resolution = 2
for pts in ([(-0.032, 0.912), (-0.016, 0.904), (0, 0.915), (0.016, 0.904), (0.032, 0.912)], [(0, 0.932), (0, 0.915)]):
    sp = curve.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for i, (x, y) in enumerate(pts):
        q, nn = on_face(x, y); q = q + nn * 0.003
        sp.points[i].co = (q.x, q.y, q.z, 1)
mouth = bpy.data.objects.new('mouth', curve); scene.collection.objects.link(mouth)
curve.materials.append(mouth_m)
bpy.ops.object.select_all(action='DESELECT'); mouth.select_set(True); bpy.context.view_layer.objects.active = mouth
bpy.ops.object.convert(target='MESH'); mouth = bpy.context.object; parts.append(mouth)
for o in parts: to_head(o)

# ---------- 그림 참고 이미지 (내보내기에는 안 들어감: 숨김 표시만) ----------
if os.path.exists(REF):
    img = bpy.data.images.load(REF); img.pack()
    ref = bpy.data.objects.new('REFERENCE_image', None)
    ref.empty_display_type = 'IMAGE'; ref.data = img; ref.empty_display_size = 2.2
    ref.location = (1.05, 0.3, 0.6); ref.rotation_euler = (math.radians(90), 0, 0)
    ref.empty_image_offset = (-0.5, -0.5)
    scene.collection.objects.link(ref)
    ref.hide_select = True

# ---------- 보기 좋게: 빛, 카메라 ----------
sun = bpy.data.objects.new('light', bpy.data.lights.new('light', 'SUN')); sun.data.energy = 3; sun.rotation_euler = (math.radians(50), 0, math.radians(30))
scene.collection.objects.link(sun)
cam = bpy.data.objects.new('camera', bpy.data.cameras.new('camera')); cam.location = (0.0, -3.2, 0.65); cam.rotation_euler = (math.radians(90), 0, 0)
scene.collection.objects.link(cam); scene.camera = cam

# 열었을 때: 앞모습, 색이 보이는 화면
for scr in bpy.data.screens:
    for area in scr.areas:
        if area.type == 'VIEW_3D':
            for sp in area.spaces:
                if sp.type == 'VIEW_3D': sp.shading.type = 'MATERIAL'
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True)
print('saved', OUT)

# ---------- 시험 삼아 내보내기 (사용자가 할 설정과 똑같이) ----------
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.export_scene.gltf(filepath=TEST, export_format='GLB', use_visible=True, export_animations=False, export_skins=True,
                          export_apply=False, export_yup=True, export_extras=False)
print('exported', TEST)
