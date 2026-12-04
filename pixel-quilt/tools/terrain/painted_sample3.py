# 그림 절벽 4판 견본 → public/sample/painted-sample.glb (wall-sample.html?sample=painted)
# 앞면 윤곽을 각지게 꺾어서(진짜 세로 모서리) 빛으로 면마다 명암이 생김. 모서리 둘레엔 어두운 무늬 없음.
import os, sys, numpy as np, trimesh
from PIL import Image
from shapely.geometry import Polygon
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from painted_wall3 import columns, paint, wall_from_polygon
from columns import _tri

H, DEPTH = 2.2, 0.8
here = os.path.dirname(os.path.abspath(__file__)); out_dir = os.path.join(here, '../../public/sample')
to3 = lambda v: np.c_[v[:, 1], v[:, 2], v[:, 0]]
rng = np.random.default_rng(11)
a, b = 0.3, 2.7
# 앞면: 0.35~0.9m마다 꺾임, 앞뒤로 들어갔다 나왔다 (꺾이는 각도 약 20~45°)
front, y, x = [(0.0, a)], a, 0.0
while True:
    y += rng.uniform(0.35, 0.9)
    if y > b - 0.3: break
    x = float(np.clip(x + rng.choice([-1, 1]) * rng.uniform(0.15, 0.35), -0.35, 0.15))
    front.append((x, y))
front.append((0.0, b))
pts = [(-DEPTH, a)] + front + [(-DEPTH, b)]
tris, uvs, corner_u = wall_from_polygon(pts, 0.0, H)
P = np.asarray(pts); L = float(np.sum(np.linalg.norm(np.roll(P, -1, axis=0) - P, axis=1)))
corners = list(corner_u)
cols = columns(L, rng, corners=corners)
img, lv = paint(L, H, cols, rng, corners=corners)
im = Image.fromarray(img[::-1]); im.save(os.path.join(out_dir, 'painted-sample.png'))
scene = trimesh.Scene()
v = to3(np.array([p for t in tris for p in t])); uv = np.array([q for t in uvs for q in t]) / np.array([L, H])
scene.add_geometry(trimesh.Trimesh(v, np.arange(len(v)).reshape(-1, 3), visual=trimesh.visual.TextureVisuals(uv=uv, image=im), process=False), node_name='painted_wall', geom_name='painted_wall')
top = _tri(Polygon(pts).buffer(0), H, up=True)
tv = to3(np.array([p for t in top for p in t]))
scene.add_geometry(trimesh.Trimesh(tv, np.arange(len(tv)).reshape(-1, 3), process=False), node_name='painted_top', geom_name='painted_top')
g = trimesh.creation.box((W := 2.4 + 3, 0.1, 1.6)); g.apply_translation((1.5, -0.05, 0.6))
scene.add_geometry(g, node_name='ground', geom_name='ground')
scene.export(os.path.join(out_dir, 'painted-sample.glb')); print('ok', im.size, 'corners', len(corners))
