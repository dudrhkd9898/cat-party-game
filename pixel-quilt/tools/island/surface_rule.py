# 냥봉섬 표면 규칙 재질(공용): 기울기 + 민물(폭포·물길)과의 거리 + 높이로 표면 색을 정한다. surface_v1.py 의 규칙을 함수로 옮긴 것.
# 쓰는 법: import surface_rule; surface_rule.apply(bpy.data.objects['Island'])   (지형 모양을 바꾼 뒤에 부른다)
import bpy
from mathutils.bvhtree import BVHTree

P = dict(STEEP=0.74, CLIFF=0.38, BANK=0.35, LUSH_DARK=1.6, LUSH=5.5, WOBBLE=3.0, SAND_Z=1.0, WET_Z=0.22, PEBBLE=0.66)
# 화면에서 보이는 색(sRGB)
COL = dict(dry=(0.85, 0.70, 0.38), pebble=(0.74, 0.66, 0.70), lush=(0.45, 0.68, 0.27), lush_dark=(0.24, 0.50, 0.24),
           bank=(0.52, 0.42, 0.30), sand=(0.95, 0.87, 0.66), wet=(0.78, 0.68, 0.50), rock=(0.72, 0.60, 0.55), cliff=(0.52, 0.42, 0.46))

def apply(isl, water='Waterfall'):
    me = isl.data
    col = {k: tuple(((c + 0.055) / 1.055) ** 2.4 for c in v) for k, v in COL.items()}
    wbvh = BVHTree.FromObject(bpy.data.objects[water], bpy.context.evaluated_depsgraph_get())
    if 'fresh' in me.attributes: me.attributes.remove(me.attributes['fresh'])
    att = me.attributes.new('fresh', 'FLOAT', 'POINT')
    for v in me.vertices:
        hit = wbvh.find_nearest(isl.matrix_world @ v.co)
        att.data[v.index].value = hit[3] if hit[0] is not None else 99.0
    m = bpy.data.materials.new('Terrain_rule'); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links
    bsdf = N['Principled BSDF']; bsdf.inputs['Roughness'].default_value = 1.0
    geo = N.new('ShaderNodeNewGeometry')
    sn = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['True Normal'], sn.inputs[0])
    sp = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], sp.inputs[0])
    fr = N.new('ShaderNodeAttribute'); fr.attribute_name = 'fresh'
    def noise(scale, detail=2.0):
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail
        L.new(geo.outputs['Position'], n.inputs['Vector']); return n.outputs[0]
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
    nz = sn.outputs['Z']                                   # 각진 면은 면마다 한 색이 되게 흔들지 않음
    z = math_('ADD', sp.outputs['Z'], math_('MULTIPLY', math_('SUBTRACT', noise(0.9), 0.5), 0.35))
    d = fr.outputs['Fac']
    dw = math_('ADD', d, math_('MULTIPLY', math_('SUBTRACT', noise(0.55, 3.0), 0.5), P['WOBBLE']))
    c = mix(less(P['PEBBLE'], noise(0.16, 1.0)), col['dry'], col['pebble'])
    c = mix(less(dw, P['LUSH']), c, col['lush'])
    c = mix(less(dw, P['LUSH_DARK']), c, col['lush_dark'])
    c = mix(less(z, P['SAND_Z']), c, col['sand'])
    c = mix(less(sp.outputs['Z'], P['WET_Z']), c, col['wet'])
    c = mix(less(d, P['BANK']), c, col['bank'])
    c = mix(less(nz, P['STEEP']), c, col['rock'])
    c = mix(less(nz, P['CLIFF']), c, col['cliff'])
    L.new(c, bsdf.inputs['Base Color'])
    if len(me.materials): me.materials[0] = m
    else: me.materials.append(m)
    return m
