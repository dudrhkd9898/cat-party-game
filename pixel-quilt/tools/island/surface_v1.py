# 냥봉섬 표면 규칙 시험 1차 (2026-12-09): 지형은 그대로 두고 표면 색만 규칙으로 정한다(소품·나무는 렌더에서 숨김).
# 규칙 = 참고 영상 분석(기획서 10장): ① 기울기(가파름 = 바위) ② 민물(폭포·물길)과의 거리(물가 띠 → 짙은 풀 → 풀 → 마른 땅) + 바다 높이(젖은 모래 → 모래).
# beach_v1.blend 를 열어 art/island/surface_v1.blend 로 저장(원본은 고치지 않음). 그림 surface_v1_island_raw.png, surface_v1_beach_raw.png
# 실행: python3 surface_v1.py (pip bpy 5.3) → 그 뒤 PIL로 56색·3배
import bpy, math, os
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(HERE, '..', '..', '..', 'art', 'island')

# ---- 손볼 값 ----
P = dict(
    STEEP=0.74,      # 면이 위를 보는 정도가 이보다 작으면 바위(약 42°보다 가파름)
    CLIFF=0.38,      # 이보다 작으면 어두운 바위(약 68°보다 가파름)
    BANK=0.35,       # 민물에서 이 거리 안 = 물가 띠(젖은 흙)
    LUSH_DARK=1.6,   # 짙은 풀
    LUSH=5.5,        # 풀밭 끝(이 밖은 마른 땅)
    WOBBLE=3.0,      # 풀밭 경계를 얼룩덜룩하게 흔드는 폭
    SAND_Z=1.0,      # 이 높이 아래 평지는 모래
    WET_Z=0.22,      # 이 높이 아래는 젖은 모래
    PEBBLE=0.66,     # 마른 땅의 자갈밭 얼룩(클수록 드묾)
)
# 화면에서 보이는 색(sRGB)으로 적고, 아래에서 Blender용 값으로 바꾼다
COL = dict(dry=(0.85, 0.70, 0.38), pebble=(0.74, 0.66, 0.70), lush=(0.45, 0.68, 0.27), lush_dark=(0.24, 0.50, 0.24),
           bank=(0.52, 0.42, 0.30), sand=(0.95, 0.87, 0.66), wet=(0.78, 0.68, 0.50), rock=(0.72, 0.60, 0.55), cliff=(0.52, 0.42, 0.46))
COL = {k: tuple(((c + 0.055) / 1.055) ** 2.4 for c in v) for k, v in COL.items()}

bpy.ops.wm.open_mainfile(filepath=os.path.join(ART, 'nyangbong_island_blockout_v10.blend'))
c0 = bpy.context.scene.camera
CAM10 = (c0.location.copy(), c0.data.ortho_scale)
bpy.ops.wm.open_mainfile(filepath=os.path.join(ART, 'beach_v1.blend'))
sc = bpy.context.scene
isl = bpy.data.objects['Island']; me = isl.data

# ---- 민물과의 거리: 섬의 점마다 폭포·물길 면까지 가장 가까운 거리를 적어 둠 ----
dg = bpy.context.evaluated_depsgraph_get()
wbvh = BVHTree.FromObject(bpy.data.objects['Waterfall'], dg)
att = me.attributes.new('fresh', 'FLOAT', 'POINT')
for v in me.vertices:
    hit = wbvh.find_nearest(isl.matrix_world @ v.co)
    att.data[v.index].value = hit[3] if hit[0] is not None else 99.0

# ---- 재질: 규칙을 그대로 노드로 ----
m = bpy.data.materials.new('Terrain_rule'); m.use_nodes = True
nt = m.node_tree; N = nt.nodes; L = nt.links
bsdf = N['Principled BSDF']; bsdf.inputs['Roughness'].default_value = 1.0
geo = N.new('ShaderNodeNewGeometry')
sn = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['True Normal'], sn.inputs[0])
sp = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], sp.inputs[0])
fr = N.new('ShaderNodeAttribute'); fr.attribute_name = 'fresh'

def noise(scale, detail=2.0):
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail
    L.new(geo.outputs['Position'], n.inputs['Vector'])   # 실제 위치(m) 기준이어야 얼룩 크기가 맞음
    return n.outputs[0]
def math_(op, a, b):
    n = N.new('ShaderNodeMath'); n.operation = op
    for i, x in enumerate((a, b)):
        if isinstance(x, (int, float)): n.inputs[i].default_value = x
        else: L.new(x, n.inputs[i])
    return n.outputs[0]
def less(a, b): return math_('LESS_THAN', a, b)
def mix(fac, a, b):
    n = N.new('ShaderNodeMix'); n.data_type = 'RGBA'; L.new(fac, n.inputs[0])
    for k, x in ((6, a), (7, b)):
        if isinstance(x, tuple): n.inputs[k].default_value = (*x, 1)
        else: L.new(x, n.inputs[k])
    return n.outputs[2]

nz = math_('ADD', sn.outputs['Z'], math_('MULTIPLY', math_('SUBTRACT', noise(1.3), 0.5), 0.10))   # 바위 경계도 살짝 흔듦
z = math_('ADD', sp.outputs['Z'], math_('MULTIPLY', math_('SUBTRACT', noise(0.9), 0.5), 0.35))
d = fr.outputs['Fac']
dw = math_('ADD', d, math_('MULTIPLY', math_('SUBTRACT', noise(0.55, 3.0), 0.5), P['WOBBLE']))

c = mix(less(P['PEBBLE'], noise(0.16, 1.0)), COL['dry'], COL['pebble'])
c = mix(less(dw, P['LUSH']), c, COL['lush'])
c = mix(less(dw, P['LUSH_DARK']), c, COL['lush_dark'])
c = mix(less(z, P['SAND_Z']), c, COL['sand'])
c = mix(less(sp.outputs['Z'], P['WET_Z']), c, COL['wet'])
c = mix(less(d, P['BANK']), c, COL['bank'])
c = mix(less(nz, P['STEEP']), c, COL['rock'])
c = mix(less(nz, P['CLIFF']), c, COL['cliff'])
L.new(c, bsdf.inputs['Base Color'])
me.materials[0] = m

# ---- 소품·나무는 렌더에서만 숨김(파일에는 남김) ----
KEEP = {'Island', 'Sea', 'Waterfall', 'FaceHoles', 'Stone'}
for o in bpy.data.objects:
    if o.type == 'MESH' and o.name not in KEEP: o.hide_render = True; o.hide_viewport = True

cam = sc.camera; sc.cycles.samples = 48
def shot(name, loc, scale):
    cam.location = loc; cam.data.ortho_scale = scale
    sc.render.filepath = os.path.join(ART, name); bpy.ops.render.render(write_still=True)
fwd = Vector((0, math.sin(math.radians(60)), -math.cos(math.radians(60))))
beach = cam.location.copy()
shot('surface_v1_island_raw.png', CAM10[0], CAM10[1])
shot('surface_v1_beach_raw.png', beach, 20)
shot('surface_v1_mid_raw.png', Vector((0, 6.0, 7.5)) - fwd * 120, 34)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART, 'surface_v1.blend'))
