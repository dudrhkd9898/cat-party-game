# 휴식 바위 "투명 반구 해먹" 부품 (사용자가 직접 조립). 새 Blender 파일로 만든다.
# 실행: python3 make_hammock_parts.py 결과.blend 미리보기.png
# 크기는 게임 지형과 같은 단위(m): 휴식 바위 윗면 = 폭 1.0 × 깊이 0.36
import bpy, bmesh, math, sys
from mathutils import Vector

out_blend, out_png = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.unit_settings.system = 'METRIC'

# ---------------- 치수 (2026-12-04 사용자 확인) ----------------
BEAM = 0.03            # 각목 단면 3×3cm
STRAIGHT_L = 0.36      # ② 반듯한 각목 길이
DIAG_L = 0.34          # ① 45° 각목 긴 쪽 길이 (짧은 쪽 = 34 - 2×3 = 28cm)
NAIL_L, NAIL_HEAD, NAIL_D = 0.05, 0.010, 0.003
BOARD = (1.0, 0.36, 0.02)          # ④ 합판 폭 × 깊이 × 두께
HOLE_D = 0.36 * 0.8                # 구멍 지름 28.8cm (짧은 길이의 80%)
HOLE_X = 0.30                      # 한쪽 끝에서 구멍 중심까지
BOWL_R = HOLE_D / 2                # ⑤ 반구 바깥 반지름 = 구멍 반지름 (구멍에 쏙)
BOWL_T = 0.005                     # 두께 0.5cm
LIP = 0.015                        # 입구 테두리 1.5cm (구멍 가장자리에 걸림)

col = bpy.data.collections.new('해먹_부품'); sc.collection.children.link(col)

def mat_wood(name, c1, c2):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.75
    tc = nt.nodes.new('ShaderNodeTexCoord')
    wave = nt.nodes.new('ShaderNodeTexWave'); wave.wave_type = 'BANDS'; wave.bands_direction = 'Y'   # 결이 길이 방향으로
    wave.inputs['Scale'].default_value = 14.0; wave.inputs['Distortion'].default_value = 2.5
    wave.inputs['Detail'].default_value = 2.0
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = c1; ramp.color_ramp.elements[1].color = c2
    nt.links.new(tc.outputs['Object'], wave.inputs['Vector'])
    nt.links.new(wave.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    m.diffuse_color = tuple((a + b2) / 2 for a, b2 in zip(c1[:3], c2[:3])) + (1,)
    return m

M_BEAM = mat_wood('나무_각목', (0.36, 0.21, 0.10, 1), (0.50, 0.32, 0.17, 1))
M_PLY = mat_wood('나무_합판', (0.55, 0.39, 0.22, 1), (0.66, 0.50, 0.31, 1))
M_NAIL = bpy.data.materials.new('못_쇠'); M_NAIL.use_nodes = True
nb = M_NAIL.node_tree.nodes['Principled BSDF']
nb.inputs['Base Color'].default_value = (0.55, 0.56, 0.58, 1); nb.inputs['Metallic'].default_value = 1.0; nb.inputs['Roughness'].default_value = 0.35
M_NAIL.diffuse_color = (0.55, 0.56, 0.58, 1)
M_GLASS = bpy.data.materials.new('투명_반구'); M_GLASS.use_nodes = True
gb = M_GLASS.node_tree.nodes['Principled BSDF']
gb.inputs['Base Color'].default_value = (0.92, 0.97, 1.0, 1)
gb.inputs['Roughness'].default_value = 0.04; gb.inputs['IOR'].default_value = 1.45
gb.inputs['Transmission Weight'].default_value = 1.0
M_GLASS.diffuse_color = (0.80, 0.92, 1.0, 0.3)   # 화면 보기용 반투명
for attr, val in (('surface_render_method', 'BLENDED'), ('blend_method', 'BLEND')):
    try: setattr(M_GLASS, attr, val)
    except Exception: pass

def obj_from_bm(name, bm, m, loc):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); o.location = loc; o.data.materials.append(m)
    col.objects.link(o); return o

def bevel(o, w=0.002):
    b = o.modifiers.new('모따기', 'BEVEL'); b.width = w; b.segments = 1
    b.limit_method = 'ANGLE'; b.angle_limit = math.radians(40)

def prism(name, prof, depth, m, loc):
    """옆모습 윤곽(x, z)을 y 방향으로 depth만큼 밀어낸 막대. 원점 = 바닥 가운데"""
    bm = bmesh.new()
    cx = sum(p[0] for p in prof) / len(prof)
    rings = [[bm.verts.new((x - cx, yy, z)) for x, z in prof] for yy in (-depth / 2, depth / 2)]
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[1])
    n = len(prof)
    for i in range(n):
        bm.faces.new((rings[0][i], rings[0][(i + 1) % n], rings[1][(i + 1) % n], rings[1][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = obj_from_bm(name, bm, m, loc); bevel(o); return o

# ① 양 끝 45° 각목 2개 (긴 쪽 34cm, 짧은 쪽 28cm, 대칭 사다리꼴)
for i in range(2):
    prism(f'각목_45도_{i + 1}', [(0, 0), (DIAG_L, 0), (DIAG_L - BEAM, BEAM), (BEAM, BEAM)], BEAM, M_BEAM, (0, -0.15 - i * 0.07, 0))
# ② 양 끝 반듯한 각목 4개 (36cm)
for i in range(4):
    prism(f'각목_반듯_{i + 1}', [(0, 0), (STRAIGHT_L, 0), (STRAIGHT_L, BEAM), (0, BEAM)], BEAM, M_BEAM, (0, 0.05 + i * 0.07, 0))
# ③ 못 8개 (머리 + 몸통 + 뾰족한 끝), 눕혀서 늘어놓음
for i in range(8):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=NAIL_HEAD / 2, radius2=NAIL_HEAD / 2, depth=0.0015,
                          matrix=__import__('mathutils').Matrix.Translation((0, 0, NAIL_L - 0.00075)))
    bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=NAIL_D / 2, radius2=NAIL_D / 2, depth=NAIL_L - 0.006,
                          matrix=__import__('mathutils').Matrix.Translation((0, 0, 0.006 + (NAIL_L - 0.006) / 2)))
    bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=0.0, radius2=NAIL_D / 2, depth=0.006,
                          matrix=__import__('mathutils').Matrix.Translation((0, 0, 0.003)))
    o = obj_from_bm(f'못_{i + 1}', bm, M_NAIL, (0.42 + (i % 4) * 0.03, -0.2 + (i // 4) * 0.08, NAIL_HEAD / 2))
    o.rotation_euler = (math.radians(90), 0, 0)
# ④ 합판 (한쪽으로 치우친 원형 구멍)
bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
for v in bm.verts: v.co = Vector((v.co.x * BOARD[0], v.co.y * BOARD[1], (v.co.z + 0.5) * BOARD[2]))
board = obj_from_bm('합판', bm, M_PLY, (0, 0.65, 0))
bm = bmesh.new()
bmesh.ops.create_cone(bm, cap_ends=True, segments=64, radius1=HOLE_D / 2, radius2=HOLE_D / 2, depth=0.1)
cutter = obj_from_bm('구멍칼', bm, M_PLY, (-BOARD[0] / 2 + HOLE_X, 0.65, 0))
bo = board.modifiers.new('구멍', 'BOOLEAN'); bo.operation = 'DIFFERENCE'; bo.object = cutter; bo.solver = 'EXACT'
bevel(board, 0.0015)
dg = bpy.context.evaluated_depsgraph_get()
me = bpy.data.meshes.new_from_object(board.evaluated_get(dg)); board.modifiers.clear(); board.data = me
bpy.data.objects.remove(cutter)
board.data.materials.clear(); board.data.materials.append(M_PLY)
# ⑤ 투명 반구 (입구가 위) + 입구 둘레 걸림 테두리(납작한 고리)
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=BOWL_R)
bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_outer=True)
bowl = obj_from_bm('투명반구', bm, M_GLASS, (0.75, 0.0, BOWL_R))
for p in bowl.data.polygons: p.use_smooth = True
sol = bowl.modifiers.new('두께', 'SOLIDIFY'); sol.thickness = BOWL_T; sol.offset = 1.0   # 안쪽으로 두께(법선이 안쪽)
dg = bpy.context.evaluated_depsgraph_get()
me = bpy.data.meshes.new_from_object(bowl.evaluated_get(dg)); bowl.modifiers.clear(); bowl.data = me
bm = bmesh.new(); bm.from_mesh(bowl.data)
# 법선 방향 확인: 바깥 반지름이 BOWL_R보다 커지면 반대로 두꺼워진 것 → 안쪽으로 다시 맞춤
maxr = max(Vector((v.co.x, v.co.y, v.co.z)).length for v in bm.verts)
if maxr > BOWL_R + 1e-4:
    k = BOWL_R / maxr
    for v in bm.verts: v.co *= k
N = 64; LIP_T = 0.004
ri, ro = BOWL_R - BOWL_T * 0.5, BOWL_R + LIP
rings = []
for (r, z) in ((ri, 0.0), (ro, 0.0), (ro, -LIP_T), (ri, -LIP_T)):
    rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / N), r * math.sin(2 * math.pi * i / N), z)) for i in range(N)])
for a_, b_ in ((0, 1), (1, 2), (2, 3), (3, 0)):
    for i in range(N):
        j = (i + 1) % N
        bm.faces.new((rings[a_][i], rings[a_][j], rings[b_][j], rings[b_][i]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(bowl.data); bm.free()
for p in bowl.data.polygons: p.use_smooth = True
bowl.data.materials.clear(); bowl.data.materials.append(M_GLASS)

# 이름표용 사용자 속성 (치수 기록)
board['치수'] = f'{BOARD[0]*100:.0f}×{BOARD[1]*100:.0f}×{BOARD[2]*100:.0f}cm, 구멍 지름 {HOLE_D*100:.1f}cm, 끝에서 {HOLE_X*100:.0f}cm'
bowl['치수'] = f'바깥 지름 {BOWL_R*200:.1f}cm, 두께 {BOWL_T*100:.1f}cm, 테두리 {LIP*100:.1f}cm'

# 미리보기 (Cycles, 적은 샘플)
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.82, 0.85, 0.9, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.8
bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, -0.0005))
floor = bpy.context.active_object; floor.name = '바닥(미리보기용)'
fm = bpy.data.materials.new('바닥'); fm.diffuse_color = (0.9, 0.9, 0.88, 1); floor.data.materials.append(fm)
sun = bpy.data.objects.new('해', bpy.data.lights.new('해', 'SUN')); sun.data.energy = 3.5
sun.rotation_euler = (math.radians(50), math.radians(10), math.radians(30)); sc.collection.objects.link(sun)
cam = bpy.data.objects.new('카메라', bpy.data.cameras.new('카메라')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 50
target = Vector((0.15, 0.25, 0.0)); cam.location = target + Vector((0.9, -1.55, 1.25))
cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.device = 'CPU'
try: sc.cycles.use_denoising = True
except Exception: pass
sc.render.resolution_x, sc.render.resolution_y = 1400, 900
sc.render.filepath = out_png
bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=out_blend, compress=True)
print('saved', out_blend)
