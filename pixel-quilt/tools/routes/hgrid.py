# 지형을 위에서 내려다본 높이 지도로 바꾼다 (칸 0.04m)
import bpy, sys, numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath=sys.argv[-1])
o = bpy.data.objects['Plane']
dg = bpy.context.evaluated_depsgraph_get()
bm_verts = [o.matrix_world @ v.co for v in o.data.vertices]
polys = [list(p.vertices) for p in o.data.polygons]
bvh = BVHTree.FromPolygons(bm_verts, polys)
R = 0.04
xs = np.arange(-7.42 + R/2, 7.42, R); ys = xs.copy()
H = np.zeros((len(ys), len(xs)), np.float32)
for j, y in enumerate(ys):
    for i, x in enumerate(xs):
        hit = bvh.ray_cast(Vector((x, y, 20)), Vector((0, 0, -1)))
        H[j, i] = hit[0].z if hit[0] else 0
import os; D = os.path.dirname(os.path.abspath(__file__)); np.save(D + '/H.npy', H); np.save(D + '/xs.npy', xs)
print(H.shape, H.min(), H.max())
