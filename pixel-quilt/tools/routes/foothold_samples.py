# 발판 견본 8개를 평평한 벽에 붙여 그림 두 장(게임 각도, 비스듬히)으로 찍는다.
# 실행: python3 foothold_samples.py 결과폴더
import bpy, sys, math, os
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import foothold
out = sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def mat(n, c):
    m = bpy.data.materials.new(n); m.diffuse_color = c; return m
M_WALL, M_FOOT, M_CAT = mat('벽', (0.62, 0.60, 0.57, 1)), mat('발판', (0.80, 0.74, 0.64, 1)), mat('고양이 자리', (0.95, 0.55, 0.3, 1))
# 벽: 앞면 x=0
bpy.ops.mesh.primitive_cube_add(size=1)
wall = bpy.context.active_object; wall.scale = (1.0, 4.4, 2.0); wall.location = (-0.5, 0, 0); wall.data.materials.append(M_WALL)
prev = None
for i in range(8):
    o, info = foothold.make(f'발판{i+1}', 100 + i * 7, avoid=prev)
    prev = info['shape']
    sc.collection.objects.link(o); o.data.materials.append(M_FOOT)
    y = -1.75 + i * 0.5; z = 0.35 if i % 2 else -0.25
    o.location = (0, y, z)
    for k in ('금칼',):
        if k in o.keys():
            c = bpy.data.objects[o[k]]; c.location = c.location + Vector((0, y, z))
    foothold.apply_mods(o)
    # 고양이 자리 표시 (반지름 7cm 원판)
    bpy.ops.mesh.primitive_cylinder_add(radius=foothold.CAT_R, depth=0.004, location=(min(info['d'] * 0.5, 0.09), y, z + 0.004))
    c = bpy.context.active_object; c.data.materials.append(M_CAT)
    print(i + 1, info)
sc.render.engine = 'BLENDER_WORKBENCH'
sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'MATERIAL'
sc.display.shading.show_cavity = True; sc.display.shading.show_shadows = True
sc.render.resolution_x, sc.render.resolution_y = 1600, 620
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 4.4
for name, d in (('game', (1, 0, math.tan(math.radians(12)))), ('three', (1, -0.55, 0.6))):
    d = Vector(d).normalized()
    cam.location = Vector((0.1, 0, 0.05)) + d * 10
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(out, f'footholds_{name}.png')
    bpy.ops.render.render(write_still=True)
