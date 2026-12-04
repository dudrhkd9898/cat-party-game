# 기둥 절벽 견본: 기둥 너비·홈 비율 세 가지를 나란히 (좁게 / 추천 / 넓게) → public/sample/wall-sample.glb
# 실행: python3 wall_sample.py
import os, sys, numpy as np, trimesh
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from columns import column_wall, DEFAULT

VARIANTS = {
    'narrow': dict(DEFAULT, W_COL=(0.10, 0.25), W_GROOVE=(0.03, 0.06), D_GROOVE=(0.03, 0.06)),
    'mid': dict(DEFAULT),
    'wide': dict(DEFAULT, W_COL=(0.35, 0.80), W_GROOVE=(0.06, 0.12), D_GROOVE=(0.05, 0.10)),
}
W, H, DEPTH, GAP = 2.4, 2.2, 0.8, 0.6
SUN = np.array([0.55, -0.83])   # 해가 있는 수평 방향 (Blender x = 카메라 쪽, y = 오른쪽): 앞 왼쪽 위에서 비춤
scene = trimesh.Scene()
y0 = -(3 * W + 2 * GAP) / 2
for k, (name, prm) in enumerate(VARIANTS.items()):
    rng = np.random.default_rng(10 + k)
    a, b = y0 + k * (W + GAP), y0 + k * (W + GAP) + W
    pts = [(-DEPTH, a), (0, a), (0, b), (-DEPTH, b)]          # 반시계, 앞면(x=0)이 카메라 쪽
    tris, _ = column_wall(pts, 0.0, H, rng, prm, top=True, sun=SUN)
    wall = [t for t in tris if not (np.allclose([p[2] for p in t], H) )]
    top = [t for t in tris if np.allclose([p[2] for p in t], H)]
    for part, tt in (('wall', wall), ('top', top)):
        v = np.array([p for t in tt for p in t], float)
        v3 = np.c_[v[:, 1], v[:, 2], v[:, 0]]                   # Blender (x, y, z) → 화면 (y, z, x)
        m = trimesh.Trimesh(v3, np.arange(len(v3)).reshape(-1, 3), process=False)
        scene.add_geometry(m, node_name=f'{name}_{part}', geom_name=f'{name}_{part}')
# 앞 바닥
g = trimesh.creation.box((3 * W + 2 * GAP + 2, 0.1, 1.6)); g.apply_translation((0, -0.05, 0.6))
scene.add_geometry(g, node_name='ground', geom_name='ground')
out = os.path.join(os.path.dirname(__file__), '../../public/sample/wall-sample.glb')
scene.export(out); print('saved', os.path.abspath(out), sum(len(x.faces) for x in scene.geometry.values()), 'tris')
