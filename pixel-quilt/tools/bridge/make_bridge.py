# 폭포 뒤 돌다리 초안 (2026-12-17, 사용자: 대강 초안 만들어 주면 모양 다듬을게)
# 실행: python3 tools/bridge/make_bridge.py  → art/bridge/stone_bridge_draft_v1.blend + 상태 세 가지 그림
# 좌표: Blender 기준, 카메라(게임 화면)는 -Y 쪽(앞), 폭포는 회전판 앞, 동굴 계단은 뒤(+Y). 1 = 1m, 고양이 키 0.4m
import bpy, math, os
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(ROOT, 'art', 'bridge')
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def mat(name, hexc):
    m = bpy.data.materials.new(name); m.use_nodes = True
    c = tuple(int(hexc[i:i+2], 16) / 255 for i in (1, 3, 5))
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*[x ** 2.2 for x in c], 1)
    m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.9
    m.diffuse_color = (*[x ** 2.2 for x in c], 1)
    return m
M = {'disc': mat('회전판_돌', '#A99D8C'), 'path': mat('길_밝은돌', '#D6CBB6'), 'wall': mat('난간_돌', '#8E8474'),
     'fixed': mat('고정_돌', '#968B7A'), 'stair': mat('계단_돌', '#B3A794'), 'cat': mat('고양이_크기표시', '#E39446'), 'water': mat('폭포_자리표시', '#9FD3F0')}

def bevel(o, w=0.08, seg=3):
    b = o.modifiers.new('둥글게', 'BEVEL'); b.width = w; b.segments = seg; b.limit_method = 'ANGLE'
    o.modifiers.new('매끈', 'WEIGHTED_NORMAL'); o.data.shade_smooth() if hasattr(o.data, 'shade_smooth') else None
def box(name, size, loc, m, parent=None, w=0.08):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.name = name; o.scale = size
    bpy.ops.object.transform_apply(scale=True); o.data.materials.append(m); bevel(o, w)
    if parent: o.parent = parent
    return o
def cyl(name, r, h, loc, m, parent=None, verts=48, w=0.08):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=verts, location=loc); o = bpy.context.object; o.name = name
    o.data.materials.append(m); bevel(o, w)
    if parent: o.parent = parent
    return o

# ---- 1. 돌아가는 회전판 (원점 = 판 가운데 바닥, 판 윗면 높이 0) ----
R, T = 1.2, 0.4
disc = cyl('회전판', R, T, (0, 0, -T / 2), M['disc'], w=0.1)
pivot = bpy.data.objects.new('회전판_축(이걸 돌림)', None); sc.collection.objects.link(pivot); pivot.location = (0, 0, -T); pivot.empty_display_type = 'ARROWS'
disc.parent = pivot; disc.location = (0, 0, T / 2)
# 길: 지름을 가로지르는 밝은 돌길(폭 0.7, 살짝 도톰)
box('회전판_길', (2 * R - 0.06, 0.7, 0.08), (0, 0, T + 0.02 - 0.0), M['path'], pivot, w=0.03).location = (0, 0, T + 0.02)
# 난간: 판 가장자리를 두르고, 길 양 끝(0°·180°)만 터 둠
n = 28
for i in range(n):
    a = (i + 0.5) / n * 2 * math.pi
    if min(abs(math.atan2(math.sin(a), math.cos(a))), abs(math.atan2(math.sin(a - math.pi), math.cos(a - math.pi)))) < 0.36: continue
    s = box(f'회전판_난간_{i:02d}', (0.2, 2 * math.pi * R / n + 0.02, 0.3), (0, 0, 0), M['wall'], pivot, w=0.06)
    s.location = ((R - 0.1) * math.cos(a), (R - 0.1) * math.sin(a), T + 0.15); s.rotation_euler = (0, 0, a)

# ---- 2. 고정 부분 ----
box('받침_왼쪽(왼쪽 길 절벽에서)', (1.3, 0.7, 0.4), (-R - 0.65 - 0.03, 0, -0.2), M['fixed'])
box('받침_오른쪽(오른쪽 길 절벽에서)', (1.3, 0.7, 0.4), (R + 0.65 + 0.03, 0, -0.2), M['fixed'])
# 뒤쪽 동굴: 입구 테 + 계단 8칸(한 칸 0.3m 높이·0.32m 깊이) → 위 선반(2.4m 위)
y0 = R + 0.03
box('동굴_계단_받침', (1.0, 0.5, 0.4), (0, y0 + 0.25, -0.2), M['fixed'])
for k in range(8):
    box(f'동굴_계단_{k + 1}', (1.0, 0.32, 0.3 * (k + 1)), (0, y0 + 0.5 + 0.16 + k * 0.32, 0.3 * (k + 1) / 2), M['stair'], w=0.04)
box('위_선반(계단 끝, 여기서 왼쪽·오른쪽 위 길로)', (2.6, 1.0, 0.4), (0, y0 + 0.5 + 8 * 0.32 + 0.5, 2.4 - 0.2), M['fixed'])
for s in (-1, 1): box(f'동굴_입구_기둥_{"왼" if s < 0 else "오른"}', (0.35, 0.4, 1.6), (s * 0.68, y0 + 0.3, 0.8), M['wall'])
box('동굴_입구_윗돌', (1.7, 0.45, 0.35), (0, y0 + 0.3, 1.6 + 0.17), M['wall'])

# ---- 3. 참고(내보내지 않음): 고양이 크기, 폭포 자리 ----
ref = bpy.data.collections.new('참고_내보내지_않음'); sc.collection.children.link(ref)
for nm, x in (('고양이_0.4m_왼쪽받침', -R - 0.7), ('고양이_0.4m_회전판', 0.35)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.14, location=(x, 0, 0.14)); c = bpy.context.object; c.name = nm; c.scale = (1, 1, 1.43); c.data.materials.append(M['cat'])
    for col in c.users_collection: col.objects.unlink(c)
    ref.objects.link(c)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -R - 0.5, 1.0)); w = bpy.context.object; w.name = '폭포_물줄기_자리(앞)'; w.scale = (1.4, 1, 3.5); w.rotation_euler = (math.pi / 2, 0, 0); w.data.materials.append(M['water'])
for col in w.users_collection: col.objects.unlink(w)
ref.objects.link(w)

# ---- 4. 돌아가는 모습(애니메이션): 0° 건너기 → 90° 지름길 → 135° 막힘 → 180°(= 건너기) ----
for f, deg in ((1, 0), (30, 0), (45, 90), (75, 90), (90, 135), (120, 135), (135, 180)):
    pivot.rotation_euler = (0, 0, math.radians(deg)); pivot.keyframe_insert('rotation_euler', frame=f)
sc.frame_start, sc.frame_end = 1, 135
mk = sc.timeline_markers
for f, t in ((1, '건너기 0°'), (45, '지름길 90°'), (90, '막힘 135°'), (135, '다시 건너기 180°')): mk.new(t, frame=f)

# ---- 5. 그림 세 장 ----
cam = bpy.data.objects.new('카메라', bpy.data.cameras.new('카메라')); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (5.2, -7.0, 6.2); cam.rotation_euler = (math.radians(55), 0, math.radians(36)); cam.data.lens = 40
sun = bpy.data.objects.new('해', bpy.data.lights.new('해', 'SUN')); sc.collection.objects.link(sun); sun.rotation_euler = (math.radians(45), math.radians(15), math.radians(30)); sun.data.energy = 3
sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'MATERIAL'
sc.display.shading.show_shadows = True; sc.display.shading.show_cavity = True
sc.render.resolution_x, sc.render.resolution_y = 900, 640
for f, nm in ((1, 'cross'), (45, 'short'), (90, 'closed')):
    sc.frame_set(f); sc.render.filepath = os.path.join(OUT, f'stone_bridge_draft_v1_{nm}.png'); bpy.ops.render.render(write_still=True)
sc.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'stone_bridge_draft_v1.blend'))
print('저장', OUT)
