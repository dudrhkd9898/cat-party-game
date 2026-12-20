# Water.blend 기준 그림: EEVEE, 위에서 내려다본 평행 카메라. 물 재질의 중간 값을 하나씩 출력에 이어 찍음(EXR, 선형 값 그대로)
import bpy, sys, math, json, numpy as np
src, outdir = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.open_mainfile(filepath=src, load_ui=False, use_scripts=False)
s = bpy.context.scene
cam = bpy.data.cameras.new('RefCam'); cam.type = 'ORTHO'; cam.ortho_scale = 1.4
co = bpy.data.objects.new('RefCam', cam); s.collection.objects.link(co); co.location = (0, 0, 5); s.camera = co
s.render.resolution_x = s.render.resolution_y = 480; s.render.resolution_percentage = 100
s.eevee.taa_render_samples = 16
water = bpy.data.objects['Sphere']
def export_mesh(frame):
    s.frame_set(frame); dg = bpy.context.evaluated_depsgraph_get(); ev = water.evaluated_get(dg); me = ev.to_mesh()
    me.calc_loop_triangles(); uvl = me.uv_layers.active.data
    P, UV, N = [], [], []
    for t in me.loop_triangles:
        if t.material_index != 0: continue
        for li in t.loops:
            v = me.vertices[me.loops[li].vertex_index]; P += list(v.co); N += list(me.corner_normals[li].vector) if hasattr(me, 'corner_normals') else list(v.normal); UV += list(uvl[li].uv)
    ev.to_mesh_clear(); return P, UV, N
P, UV, N = export_mesh(1); P2, _, _ = export_mesh(49)
print("MESH tris", len(P) // 9, "moved", float(np.abs(np.array(P) - np.array(P2)).max()), "matrix", [list(r) for r in water.matrix_world])
json.dump({'pos': [round(x, 5) for x in P], 'uv': [round(x, 5) for x in UV], 'nrm': [round(x, 4) for x in N]}, open(f"{outdir}/water_mesh.json", 'w'))
m = bpy.data.materials['Material']; nt = m.node_tree
for n in nt.nodes:
    if n.type == 'MIX': print("MIX", n.name, n.blend_type, n.clamp_factor, n.clamp_result)
for g in bpy.data.node_groups:
    if g.bl_idname == 'ShaderNodeTree':
        for n in g.nodes:
            if n.type == 'MIX': print("GMIX", g.name, n.name, n.blend_type, n.clamp_factor, n.clamp_result)
for l in bpy.data.lights: 
    o = [o for o in bpy.data.objects if o.data == l][0]; print("LIGHT", l.name, l.energy, tuple(l.color), 'dir', tuple(o.matrix_world.to_3x3() @ __import__('mathutils').Vector((0, 0, 1))), 'angle', l.angle, 'hidden', o.hide_render)
s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '32'
def shot(name): s.render.filepath = f"{outdir}/{name}.exr"; bpy.ops.render.render(write_still=True); print("SHOT", name, flush=True)
# 1) 장면 그대로
for f in (1, 49): s.frame_set(f); shot(f"beauty_{f:03d}")
# 2) 바닥을 한 색으로(물만 견주기 위해): 물·바닥·돌만 남김
keep = {'Sphere', 'Sphere.002', 'rock.001', 'rock.002', 'rock.003', 'Sun', 'Sun.001', 'RefCam'}
for o in bpy.data.objects:
    if o.name not in keep and o.type != 'LIGHT': o.hide_render = True
bed = bpy.data.materials['Rocky ground']; bt = bed.node_tree; bt.nodes.clear()
d = bt.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs['Color'].default_value = (0.35, 0.42, 0.55, 1); o_ = bt.nodes.new('ShaderNodeOutputMaterial'); bt.links.new(d.outputs[0], o_.inputs['Surface'])
for f in (1, 49): s.frame_set(f); shot(f"plainbed_{f:03d}")
water.hide_render = True; s.frame_set(1); shot("nowater_001"); water.hide_render = False
# 3) 물만, 중간 값
for o in bpy.data.objects:
    if o.name not in ('Sphere', 'RefCam') and o.type != 'LIGHT': o.hide_render = True
out = nt.nodes['Material Output']; out1 = nt.nodes['Material Output.001']
def emit(sock):
    for o_ in (out, out1): nt.links.new(sock, o_.inputs['Surface'])
passes = [('fac', 'Mix.007', 0), ('color', 'Mix.008', 0), ('streak', 'Invert Color', 0), ('speck', 'Group.001', 0), ('dots', 'Group.005', 0), ('edge', 'Invert Color.001', 0),
          ('glint', 'Group.009', 0), ('blotg', 'Color Ramp.002', 0), ('colnoglint', 'Mix.006', 0), ('deep', 'Hue/Saturation/Value', 0)]
s.frame_set(1)
for name, node, i in passes: emit(nt.nodes[node].outputs[i]); shot(f"p_{name}_001")
s.frame_set(49)
for name, node, i in passes[:2]: emit(nt.nodes[node].outputs[i]); shot(f"p_{name}_049")
print("DONE", flush=True)
