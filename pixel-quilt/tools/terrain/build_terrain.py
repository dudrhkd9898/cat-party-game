# 매끈한 단 윤곽(smooth_outline.py)으로 지형을 다시 세운다: 단마다 수직 벽 + 평평한 윗면.
# 실행: python3 build_terrain.py 결과.blend 미리보기폴더
# 원본 terrain-2.blend와 같은 크기·같은 단 높이, 물체 이름도 같은 'Plane'(루트 생성기가 그대로 읽을 수 있게)
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from smooth_outline import smooth_masks, LEVELS, xs, R
from skimage import measure

out_blend, out_dir = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.unit_settings.system = 'METRIC'
HALF = 7.42

def outline(field):
    """0.5 등고선 하나(가장 긴 것)를 단순화한 꺾은선 (x, y), 반시계 방향"""
    pad = np.pad(field, 1, constant_values=0)
    cs = sorted(measure.find_contours(pad, 0.5), key=len, reverse=True)
    c = measure.approximate_polygon(cs[0], tolerance=0.12)   # 칸(4cm) 단위 0.12 = 약 5mm 오차 안에서 점 줄이기
    pts = np.c_[xs[0] + (c[:, 1] - 1) * R, xs[0] + (c[:, 0] - 1) * R]
    pts = np.clip(pts, -HALF, HALF)
    if np.allclose(pts[0], pts[-1]): pts = pts[:-1]
    area = 0.5 * np.sum(pts[:, 0] * np.roll(pts[:, 1], -1) - np.roll(pts[:, 0], -1) * pts[:, 1])
    if area < 0: pts = pts[::-1]
    return pts, len(cs)

bm = bmesh.new()
def slab(pts, z0, z1):
    """윤곽 pts를 z0~z1로 세운 덩어리(옆면 매끈 표시, 위·아래 평평)"""
    lo = [bm.verts.new((x, y, z0)) for x, y in pts]
    hi = [bm.verts.new((x, y, z1)) for x, y in pts]
    top = bm.faces.new(hi); top.smooth = False
    bot = bm.faces.new(lo[::-1]); bot.smooth = False
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        f = bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
        # 지형 가장자리(네모 테두리)에 붙은 면은 평평하게, 단 벽은 매끈하게
        (x1, y1), (x2, y2) = pts[i], pts[j]
        on_edge = (abs(x1) > HALF - 1e-3 and abs(x1 - x2) < 1e-6) or (abs(y1) > HALF - 1e-3 and abs(y1 - y2) < 1e-6)
        f.smooth = not on_edge

fields = smooth_masks()
# 바닥(0m 단): 지형 전체 네모, 두께 0.2m
slab(np.array([(-HALF, -HALF), (HALF, -HALF), (HALF, HALF), (-HALF, HALF)]), -0.2, 0.0)
prev = 0.0
report = []
for L in LEVELS:
    pts, ncont = outline(fields[L])
    slab(pts, prev, L)
    report.append(f'{L}m 단: 윤곽 점 {len(pts)}개, 등고선 {ncont}개')
    prev = L
me = bpy.data.meshes.new('Plane'); bm.to_mesh(me); bm.free()
o = bpy.data.objects.new('Plane', me); sc.collection.objects.link(o)
mat = bpy.data.materials.new('지형'); mat.diffuse_color = (0.78, 0.76, 0.72, 1); me.materials.append(mat)
print('\n'.join(report))

# 미리보기: 원본과 같은 방향들
sc.render.engine = 'BLENDER_WORKBENCH'
sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'MATERIAL'
sc.display.shading.show_cavity = True; sc.display.shading.show_shadows = True
sc.render.resolution_x = sc.render.resolution_y = 900
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; c = Vector((0, 0, 6.3)); size = 25
cam.data.ortho_scale = size * 0.75
for name, d in {'front': (0, -1, 0.15), 'right': (1, 0, 0.15), 'top': (0, -0.01, 1), 'three': (0.8, -1, 0.6)}.items():
    d = Vector(d).normalized(); cam.location = c + d * size * 2
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); cam.data.clip_end = size * 5
    sc.render.filepath = os.path.join(out_dir, f'terrain3_{name}.png'); bpy.ops.render.render(write_still=True)
bpy.data.objects.remove(cam)
bpy.ops.wm.save_as_mainfile(filepath=out_blend, compress=True)
print('saved', out_blend)
