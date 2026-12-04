# 그림 기둥 절벽 견본: 왼쪽 = 모양만, 오른쪽 = 모양 + 그림 → public/sample/painted-sample.glb (+ 그림 png)
import os, sys, numpy as np, trimesh
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from painted_wall import columns, wall_geometry, paint, DEFAULT
from columns import _tri
from shapely.geometry import Polygon

W, H, DEPTH, GAP = 2.4, 2.2, 0.8, 0.6
here = os.path.dirname(os.path.abspath(__file__))
out_dir = os.path.join(here, '../../public/sample')
scene = trimesh.Scene()
to3 = lambda v: np.c_[v[:, 1], v[:, 2], v[:, 0]]        # Blender → 화면 좌표
for k, name in enumerate(['shape', 'painted']):
    if name == 'shape': continue          # 2026-12-05: 진짜 모서리 없앰 → 그림 벽 하나만
    rng = np.random.default_rng(7)                        # 같은 모양으로 비교
    a = -W - GAP / 2 + k * (W + GAP); b = a + W
    pts = [(-DEPTH, a), (0, a), (0, b), (-DEPTH, b)]
    L = 2 * (W + DEPTH)
    cols = columns(L, rng)
    flat = [[a_, w_, 0.0, 0.0] for a_, w_, *_ in cols]          # 모양은 평평하게
    tris, uvs, ring = wall_geometry(pts, 0.0, H, flat, chamfer=None)
    v = to3(np.array([p for t in tris for p in t]))
    uv = np.array([q for t in uvs for q in t]) / np.array([L, H])
    if name == 'painted':
        img = paint(L, H, cols, rng)
        im = Image.fromarray(img[::-1]); im.save(os.path.join(out_dir, 'painted-sample.png'))
        vis = trimesh.visual.TextureVisuals(uv=uv, image=im)
    else:
        vis = trimesh.visual.TextureVisuals(uv=uv, image=Image.new('RGB', (4, 4), (0xa1, 0x8a, 0x8e)))
    m = trimesh.Trimesh(v, np.arange(len(v)).reshape(-1, 3), visual=vis, process=False)
    scene.add_geometry(m, node_name=f'{name}_wall', geom_name=f'{name}_wall')
    top = _tri(Polygon(ring).buffer(0), H, up=True)
    tv = to3(np.array([p for t in top for p in t]))
    scene.add_geometry(trimesh.Trimesh(tv, np.arange(len(tv)).reshape(-1, 3), process=False), node_name=f'{name}_top', geom_name=f'{name}_top')
g = trimesh.creation.box((2 * W + GAP + 2, 0.1, 1.6)); g.apply_translation((0, -0.05, 0.6))
scene.add_geometry(g, node_name='ground', geom_name='ground')
scene.export(os.path.join(out_dir, 'painted-sample.glb')); print('ok')
