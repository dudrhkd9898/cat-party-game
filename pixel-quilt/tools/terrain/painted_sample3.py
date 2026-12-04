# 그림 절벽 3판 견본 → public/sample/painted-sample.glb (wall-sample.html?sample=painted 로 봄)
import os, sys, numpy as np, trimesh
from PIL import Image
from shapely.geometry import Polygon
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from painted_wall import wall_geometry
from painted_wall3 import columns, paint, ledge_mesh
from columns import _tri

W, H, DEPTH = 2.4, 2.2, 0.8
here = os.path.dirname(os.path.abspath(__file__)); out_dir = os.path.join(here, '../../public/sample')
to3 = lambda v: np.c_[v[:, 1], v[:, 2], v[:, 0]]
rng = np.random.default_rng(11)
a, b = 0.3, 0.3 + W
pts = [(-DEPTH, a), (0, a), (0, b), (-DEPTH, b)]
L = 2 * (W + DEPTH)
F0 = DEPTH                                   # 앞면이 시작하는 둘레 위치
ledges = [(F0 + 0.35, F0 + 1.05, 0.30, 0.62, 0.08), (F0 + 1.45, F0 + 2.15, 1.05, 1.32, 0.07), (F0 + 0.15, F0 + 0.55, 1.55, 1.78, 0.06)]
cols = columns(L, rng)
img, lv = paint(L, H, cols, rng, ledges=[(u0, u1, zt) for u0, u1, zb, zt, d in ledges])
im = Image.fromarray(img[::-1]); im.save(os.path.join(out_dir, 'painted-sample.png'))
scene = trimesh.Scene()
def add(name, tris, uvs, image):
    v = to3(np.array([p for t in tris for p in t]))
    uv = np.array([q for t in uvs for q in t]) / np.array([L, H])
    m = trimesh.Trimesh(v, np.arange(len(v)).reshape(-1, 3), visual=trimesh.visual.TextureVisuals(uv=uv, image=image), process=False)
    scene.add_geometry(m, node_name=name, geom_name=name)
tris, uvs, ring = wall_geometry(pts, 0.0, H, [[c[0], c[1], 0.0, 0.0] for c in cols], chamfer=None)
add('painted_wall', tris, uvs, im)
lt, lu = [], []
for u0, u1, zb, zt, d in ledges:
    t, u = ledge_mesh(pts, u0, u1, zb, zt, d); lt += t; lu += u
add('painted_ledge', lt, lu, im)
top = _tri(Polygon(ring).buffer(0), H, up=True)
tv = to3(np.array([p for t in top for p in t]))
scene.add_geometry(trimesh.Trimesh(tv, np.arange(len(tv)).reshape(-1, 3), process=False), node_name='painted_top', geom_name='painted_top')
g = trimesh.creation.box((W + 3, 0.1, 1.6)); g.apply_translation((1.5, -0.05, 0.6))
scene.add_geometry(g, node_name='ground', geom_name='ground')
scene.export(os.path.join(out_dir, 'painted-sample.glb')); print('ok', im.size)
