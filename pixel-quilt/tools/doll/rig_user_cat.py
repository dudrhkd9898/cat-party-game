# 사용자 고양이(art/blender/cat1204.blend)에 게임 뼈대를 넣어 glb로 내보낸다 (임시, 2026-12-05)
# - 모양은 그대로 두고, 팔만 옆으로 쭉 편 자세(T자)로 들어 올린다(게임 동작이 T자 기준).
# - 뼈 이름은 게임 뼈대와 같고, 자리는 이 고양이 몸에 맞춘다. 게임(felt-doll.js makeFromBlender)이
#   게임 뼈를 이 자리로 옮겨서 쓴다(뼈 방향·동작은 게임 것 그대로).
# - 색은 무늬 정보 'Col'(R=무늬 1)로 칠해 두고, 게임이 고양이마다 한 색으로 바꾼다(치즈 주황, 턱시도 검정 …).
# 실행: python3 tools/doll/rig_user_cat.py   (pip install bpy)
# 결과: public/figure/cat-user.glb, art/blender/cat1204-rigged.blend
import os, math
import bpy
import numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
REPO = os.path.abspath(os.path.join(ROOT, '..'))
SRC = os.path.join(REPO, 'art/blender/cat1204.blend')
OUT_GLB = os.path.join(ROOT, 'public/figure/cat-user.glb')
OUT_BLEND = os.path.join(REPO, 'art/blender/cat1204-rigged.blend')

H_GAME = 1.24          # 내보낼 키(게임 인형 단위; 화면에서는 말판이 다시 0.2m로 맞춤)
ARM_UP = 20            # 팔이 아래로 처진 각도(재 보니 약 20°) → 이만큼 들어 올려 수평으로

bpy.ops.wm.open_mainfile(filepath=SRC)
scene = bpy.context.scene
dg = bpy.context.evaluated_depsgraph_get()

# ---------- 모양 굳히기: 고리·대칭·매끈하게 같은 설정(modifier)을 실제 모양으로 ----------
PARTS = {'Roundcube': 'cat_head', 'Roundcube.001': 'cat_body', 'Roundcube.004': 'cat_tail'}
objs = {}
for src_name, name in PARTS.items():
    o = bpy.data.objects[src_name]
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg)
    me.transform(o.matrix_world)
    me.name = name
    n = bpy.data.objects.new(name, me); scene.collection.objects.link(n)
    objs[name] = n
for o in list(bpy.data.objects):
    if o.name not in objs: bpy.data.objects.remove(o)
for a in list(bpy.data.actions): bpy.data.actions.remove(a)

# ---------- 크기: 발바닥을 0에, 키를 H_GAME으로 ----------
zmin = min(min(v.co.z for v in o.data.vertices) for o in objs.values())
zmax = max(max(v.co.z for v in o.data.vertices) for o in objs.values())
S = H_GAME / (zmax - zmin)
def T(x, y, z):
    """원본 좌표 → 내보낼 좌표"""
    return Vector((x * S, y * S, (z - zmin) * S))
for o in objs.values():
    for v in o.data.vertices: v.co = T(*v.co)
print(f'원본 키 {zmax - zmin:.3f} → {H_GAME} (배율 {S:.4f})')

# ---------- 팔을 T자로: 어깨를 축으로, 바깥으로 갈수록 서서히 더 돌림 ----------
SH_X, SH_Z = 0.5, -1.03          # 원본 좌표의 어깨(재 본 값)
body = objs['cat_body']
sx0, sx1 = 0.45 * S, 0.62 * S    # 이 사이에서 서서히 0 → 다 돌림
band = (T(0, 0, -1.5).z, T(0, 0, -0.72).z)
piv_z = T(0, 0, SH_Z).z
def sstep(a, b, x):
    t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
moved = 0
for v in body.data.vertices:
    x, y, z = v.co
    if not (band[0] < z < band[1]): continue
    w = sstep(sx0, sx1, abs(x))
    if w <= 0: continue
    a = math.radians(ARM_UP) * w * (1 if x > 0 else -1)
    px = SH_X * S * (1 if x > 0 else -1)
    dx, dz = x - px, z - piv_z
    v.co = Vector((px + dx * math.cos(a) - dz * math.sin(a), y, piv_z + dx * math.sin(a) + dz * math.cos(a)))
    moved += 1
print('팔 들어 올린 점', moved)

# ---------- 뼈대 (게임과 같은 이름, 자리는 이 고양이에 맞춤; 원본 좌표로 적고 T로 옮김) ----------
J = {
    'root': (0, 0, -2.262), 'pelvis': (0, 0, -1.62),
    'spine_01': (0, 0, -1.45), 'spine_02': (0, 0, -1.25), 'spine_03': (0, 0, -1.05),
    'neck_01': (0, 0, -0.82), 'Head': (0, -0.02, -0.68), 'head_top': (0, -0.02, 0.4),
}
for s, sg in (('l', 1), ('r', -1)):
    J[f'clavicle_{s}'] = (sg * 0.08, 0, -1.0)
    J[f'upperarm_{s}'] = (sg * 0.5, 0, -1.03)
    J[f'lowerarm_{s}'] = (sg * 0.75, 0, -1.03)
    J[f'hand_{s}'] = (sg * 0.95, 0, -1.03)
    J[f'hand_tip_{s}'] = (sg * 1.08, 0, -1.03)
    J[f'thigh_{s}'] = (sg * 0.2, 0, -1.65)
    J[f'calf_{s}'] = (sg * 0.2, 0, -1.95)
    J[f'foot_{s}'] = (sg * 0.2, 0, -2.15)
    J[f'ball_{s}'] = (sg * 0.2, -0.22, -2.24)
    J[f'ball_tip_{s}'] = (sg * 0.2, -0.3, -2.24)
TAIL = [(0, 0.15, -1.43), (-0.02, 0.65, -1.62), (-0.12, 1.05, -1.45), (-0.3, 1.33, -0.85)]

arm_data = bpy.data.armatures.new('CatRig')
arm = bpy.data.objects.new('CatRig', arm_data); scene.collection.objects.link(arm)
arm['cat_codes'] = 1     # 게임에 알림: 색은 무늬 정보(고양이마다 다시 칠함)
arm.show_in_front = True
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
eb = arm_data.edit_bones
def bone(name, head, tail, parent=None, deform=True):
    b = eb.new(name); b.head = T(*head); b.tail = T(*tail); b.use_deform = deform
    if parent: b.parent = eb[parent]
    return b
bone('root', J['root'], (0, 0.25, -2.262), deform=False)
bone('pelvis', J['pelvis'], J['spine_01'], 'root')
bone('spine_01', J['spine_01'], J['spine_02'], 'pelvis')
bone('spine_02', J['spine_02'], J['spine_03'], 'spine_01')
bone('spine_03', J['spine_03'], J['neck_01'], 'spine_02')
bone('neck_01', J['neck_01'], J['Head'], 'spine_03')
bone('Head', J['Head'], J['head_top'], 'neck_01')
for s in ('l', 'r'):
    bone(f'clavicle_{s}', J[f'clavicle_{s}'], J[f'upperarm_{s}'], 'spine_03')
    bone(f'upperarm_{s}', J[f'upperarm_{s}'], J[f'lowerarm_{s}'], f'clavicle_{s}')
    bone(f'lowerarm_{s}', J[f'lowerarm_{s}'], J[f'hand_{s}'], f'upperarm_{s}')
    bone(f'hand_{s}', J[f'hand_{s}'], J[f'hand_tip_{s}'], f'lowerarm_{s}')
    bone(f'thigh_{s}', J[f'thigh_{s}'], J[f'calf_{s}'], 'pelvis')
    bone(f'calf_{s}', J[f'calf_{s}'], J[f'foot_{s}'], f'thigh_{s}')
    bone(f'foot_{s}', J[f'foot_{s}'], J[f'ball_{s}'], f'calf_{s}')
    bone(f'ball_{s}', J[f'ball_{s}'], J[f'ball_tip_{s}'], f'foot_{s}')
for i in range(3):
    bone(f'tail_0{i + 1}', TAIL[i], TAIL[i + 1], 'pelvis' if i == 0 else f'tail_0{i}')
bpy.ops.object.mode_set(mode='OBJECT')

# ---------- 색(무늬 정보)과 재질 ----------
mat = bpy.data.materials.new('wool'); mat.use_nodes = True
bsdf = mat.node_tree.nodes['Principled BSDF']
vc = mat.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
mat.node_tree.links.new(vc.outputs['Color'], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 0.95
for o in objs.values():
    me = o.data
    col = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for d in col.data: d.color = (1, 0, 0, 1)
    me.color_attributes.active_color = col
    me.materials.clear(); me.materials.append(mat)
    for p in me.polygons: p.use_smooth = True

# ---------- 뼈에 입히기 ----------
def skin(obj, auto=True, only=None):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True); arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type='ARMATURE_AUTO' if auto else 'ARMATURE_NAME')
    if only:
        for vg in list(obj.vertex_groups):
            if vg.name not in only: obj.vertex_groups.remove(vg)
        if len(only) == 1:
            vg = obj.vertex_groups.get(only[0]) or obj.vertex_groups.new(name=only[0])
            vg.add(list(range(len(obj.data.vertices))), 1.0, 'REPLACE')
    bpy.ops.object.select_all(action='DESELECT'); obj.select_set(True); bpy.context.view_layer.objects.active = obj
    bpy.ops.object.vertex_group_normalize_all(lock_active=False)
    zero = [v.index for v in obj.data.vertices if sum(g.weight for g in v.groups) < 1e-6]
    print(obj.name, '무게 0인 점', len(zero))
    return zero

# 몸: 꼬리 뼈는 빼고 자동으로 (꼬리 뼈 몫은 엉덩이로)
zero = skin(body)
tail_groups = [vg for vg in body.vertex_groups if vg.name.startswith('tail_')]
if tail_groups:
    pel = body.vertex_groups['pelvis']
    for v in body.data.vertices:
        for g in list(v.groups):
            if body.vertex_groups[g.group].name.startswith('tail_') and g.weight > 0: pel.add([v.index], g.weight, 'ADD')
    for vg in tail_groups: body.vertex_groups.remove(vg)
# 다리 둘이 거의 붙어 있어서 반대쪽 다리 뼈를 따라가는 점이 생기지 않게: x 부호로 정리
for v in body.data.vertices:
    other = 'r' if v.co.x > 0.004 else ('l' if v.co.x < -0.004 else None)
    if not other: continue
    for g in list(v.groups):
        n = body.vertex_groups[g.group].name
        if n.endswith('_' + other) and g.weight > 0:
            keep = n[:-1] + ('l' if other == 'r' else 'r')
            body.vertex_groups[keep].add([v.index], g.weight, 'ADD')
            body.vertex_groups[g.group].remove([v.index])
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); bpy.context.view_layer.objects.active = body
bpy.ops.object.vertex_group_normalize_all(lock_active=False)
skin(objs['cat_head'], auto=False, only=['Head'])
# 꼬리: 자동이 잘 안 돼서(관 모양이 열려 있음) 꼬리 선에 가장 가까운 마디로 직접 나눔(마디 사이는 부드럽게)
tail = objs['cat_tail']
skin(tail, auto=False, only=['tail_01', 'tail_02', 'tail_03'])
for vg in list(tail.vertex_groups): tail.vertex_groups.remove(vg)
G = [tail.vertex_groups.new(name=f'tail_0{i + 1}') for i in range(3)]
pts = [T(*p) for p in TAIL]
def along(p):
    """꼬리 선 위 위치 (0~3, 마디 번호 + 마디 안 비율)"""
    best = (1e9, 0)
    for i in range(3):
        a, b = pts[i], pts[i + 1]; ab = b - a
        t = max(0, min(1, (p - a).dot(ab) / ab.length_squared))
        d = (a + ab * t - p).length
        if d < best[0]: best = (d, i + t)
    return best[1]
for v in tail.data.vertices:
    u = along(v.co)
    i = min(2, int(u)); f = u - i
    w = {i: 1.0}
    # 마디 끝 30% 구간은 다음 마디와 나눠 가짐
    if f > 0.7 and i < 2: k = (f - 0.7) / 0.6; w = {i: 1 - k, i + 1: k}
    if f < 0.3 and i > 0: k = (0.3 - f) / 0.6; w = {i: 1 - k, i - 1: k}
    for gi, wt in w.items(): G[gi].add([v.index], wt, 'REPLACE')

os.makedirs(os.path.dirname(OUT_BLEND), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND, compress=True)
bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format='GLB', export_animations=False, export_extras=True,
                          export_vertex_color='ACTIVE', export_yup=True, use_visible=True)
print('saved', OUT_GLB, OUT_BLEND)
