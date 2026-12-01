"""Blender를 코드로 조종해서 매달린 치즈 고양이를 만들고 GLB로 내보낸다.

실행: blender --background --python cat_blender.py -- 출력경로.glb
     (또는 pip의 bpy 모듈: python cat_blender.py 출력경로.glb)

좌표: 발판 윗면이 y=0(Blender에서는 z=0), 벽은 앞쪽이 +y(Blender)/+z(게임).
Blender는 z가 위, glTF로 내보내면 y가 위로 바뀐다.
"""
import sys, math
import bpy
from mathutils import Vector, Quaternion

out = sys.argv[-1] if sys.argv[-1].endswith(".glb") else "cat_blender.glb"

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# 게임 좌표 (x, y위, z앞) → Blender 좌표 (x, -z... ) : Blender에서 앞을 -y로 두면 glTF 변환 후 +z가 앞
def B(x, y, z):
    return Vector((x, -z, y))

# ---------- 메타볼로 몸 전체를 한 덩어리로 ----------
mb = bpy.data.metaballs.new("CatBody")
mb.resolution = 0.06
mb.render_resolution = 0.04
mb.threshold = 0.6
obj = bpy.data.objects.new("CatBody", mb)
scene.collection.objects.link(obj)

def ellipsoid(c, sx, sy, sz, stiff=2.0):
    e = mb.elements.new(type="ELLIPSOID")
    e.co = c
    e.size_x, e.size_y, e.size_z = sx, sy, sz
    e.radius = 1.0
    e.stiffness = stiff
    return e

def capsule(a, b, r, stiff=2.0):
    d = b - a
    e = mb.elements.new(type="CAPSULE")
    e.co = (a + b) / 2
    e.size_x = d.length / 2
    e.radius = r
    e.stiffness = stiff
    e.rotation = Vector((1, 0, 0)).rotation_difference(d.normalized())
    return e

# 머리, 몸
ellipsoid(B(0, -1.05, 0.75), 0.62, 0.55, 0.55)
ellipsoid(B(0, -2.0, 0.6), 0.55, 0.5, 0.75)
# 팔과 앞발
for s in (-1, 1):
    capsule(B(s * 0.45, -1.5, 0.68), B(s * 0.5, -0.05, 0.78), 0.17)
    ellipsoid(B(s * 0.5, 0.05, 0.82), 0.24, 0.22, 0.18)
    capsule(B(s * 0.28, -2.45, 0.62), B(s * 0.3, -3.0, 0.72), 0.18)
# 꼬리
pts = [B(0.35, -2.55, 0.35), B(0.85, -2.75, 0.45), B(1.12, -2.3, 0.55), B(1.05, -1.8, 0.62)]
for a, b in zip(pts, pts[1:]):
    capsule(a, b, 0.11)

bpy.context.view_layer.objects.active = obj
obj.select_set(True)
bpy.ops.object.convert(target="MESH")
body = bpy.context.active_object
body.name = "Cat"

# 매끈하게: 다시 그물 짜기 + 부드럽게 + 면 수 줄이기
rm = body.modifiers.new("Remesh", "REMESH"); rm.mode = "VOXEL"; rm.voxel_size = 0.035
sm = body.modifiers.new("Smooth", "SMOOTH"); sm.iterations = 6; sm.factor = 0.6
dc = body.modifiers.new("Decimate", "DECIMATE"); dc.ratio = 0.25
for m in list(body.modifiers):
    bpy.ops.object.modifier_apply(modifier=m.name)
bpy.ops.object.shade_smooth()

# ---------- 꼭짓점 색: 몸통 주황, 배는 크림색, 등과 머리에 줄무늬 ----------
mesh = body.data
col = mesh.color_attributes.new("Col", "BYTE_COLOR", "CORNER")
ORANGE = (0.95, 0.62, 0.22, 1)
DARK = (0.77, 0.43, 0.11, 1)
CREAM = (1.0, 0.92, 0.8, 1)
PINK = (0.95, 0.6, 0.68, 1)
for poly in mesh.polygons:
    for li in poly.loop_indices:
        v = mesh.vertices[mesh.loops[li].vertex_index].co
        x, y, z = v.x, v.z, -v.y          # 게임 좌표로 되돌림
        c = ORANGE
        # 줄무늬: 머리 위와 몸통 옆
        if (y > -1.2 and y < -0.7 and z < 0.95 and math.sin(x * 14) > 0.55) or \
           (y < -1.6 and y > -2.5 and abs(x) > 0.32 and math.sin(y * 11) > 0.5):
            c = DARK
        # 배와 턱
        if z > 1.0 and y < -1.15 and y > -2.6 and abs(x) < 0.35:
            c = CREAM
        if y > -0.15:                       # 앞발 끝
            c = CREAM
        col.data[li].color = c
mesh.color_attributes.active_color = col

mat = bpy.data.materials.new("Fur")
mat.use_nodes = True
nt = mat.node_tree
bsdf = nt.nodes["Principled BSDF"]
attr = nt.nodes.new("ShaderNodeVertexColor"); attr.layer_name = "Col"
nt.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
bsdf.inputs["Roughness"].default_value = 0.85
body.data.materials.append(mat)

def simple_mat(name, rgba, rough=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = rgba
    b.inputs["Roughness"].default_value = rough
    return m

def sphere(name, c, r, mat, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=r, location=c)
    o = bpy.context.active_object; o.name = name; o.scale = scale
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat)
    return o

# 귀 (원뿔) + 귀 안쪽
ear_mat = simple_mat("Ear", ORANGE, 0.85)
inner_mat = simple_mat("EarInner", PINK, 0.7)
for s in (-1, 1):
    bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.24, depth=0.42, location=B(s * 0.36, -0.58, 0.72))
    e = bpy.context.active_object; e.rotation_euler = (0, s * -0.35, 0)
    bpy.ops.object.shade_smooth(); e.data.materials.append(ear_mat)
    bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.13, depth=0.26, location=B(s * 0.36, -0.62, 0.86))
    i = bpy.context.active_object; i.rotation_euler = (0, s * -0.35, 0)
    i.data.materials.append(inner_mat)

# 눈 (반짝이는 흰 점 포함), 코, 수염
eye_mat = simple_mat("Eye", (0.08, 0.05, 0.04, 1), 0.15)
hi_mat = simple_mat("Shine", (1, 1, 1, 1), 0.2)
nose_mat = simple_mat("Nose", PINK, 0.4)
wh_mat = simple_mat("Whisker", (1, 0.97, 0.92, 1), 0.6)
for s in (-1, 1):
    sphere("Eye", B(s * 0.22, -0.98, 1.22), 0.085, eye_mat, (1, 0.7, 1.3))
    sphere("Shine", B(s * 0.22 + 0.03, -0.93, 1.29), 0.025, hi_mat)
    for k in (-1, 1):
        a = B(s * 0.2, -1.18 + k * 0.04, 1.24)
        b = B(s * 0.62, -1.12 + k * 0.1, 1.15)
        bpy.ops.mesh.primitive_cylinder_add(vertices=4, radius=0.008, depth=(b - a).length, location=(a + b) / 2)
        w = bpy.context.active_object
        w.rotation_mode = "QUATERNION"
        w.rotation_quaternion = Vector((0, 0, 1)).rotation_difference((b - a).normalized())
        w.data.materials.append(wh_mat)
sphere("Nose", B(0, -1.13, 1.29), 0.05, nose_mat, (1.2, 0.8, 0.8))

bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_vertex_color="ACTIVE", export_yup=True)
tri = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == "MESH" for p in o.data.polygons)
print("exported", out, "triangles", tri)
