# 갈림길 구름(2026-12-23): 파스텔 구름 섬 영상의 구름 모양 = 넓적하게 부푼 큰 덩어리 몇 개가 녹아 붙은 윗부분 + 그 밑에 쏙 들어간 작은 덩어리들.
# 거리 함수로 녹여 붙인 뒤 겉면을 뽑음. 점 색 R = 해가 닿는 정도(윗부분이 아래에 드리우는 그늘까지), G = 아랫부분인 정도. 색은 게임 셰이더(src/cloud.js)가 칠함.
# 실행: python3 make_cloud.py → public/cloud/cloud.glb (Cloud0~3, 가로 약 2m)
import os, numpy as np, bpy
from skimage.measure import marching_cubes
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def ell(p, c, r): q = (p - np.array(c)) / np.array(r); n = np.linalg.norm(q, axis=-1); return (n - 1) * min(r)
# 윗부분 덩어리 [가운데, 반지름], 아랫부분 덩어리
SHAPES = [
    ([((-.38, -.10, .06), (.60, .56, .42)), ((.14, -.22, .16), (.62, .56, .48)), ((.60, .10, .02), (.46, .46, .36)), ((-.05, .34, .10), (.62, .50, .42))],
     [((-.32, -.12, -.30), (.42, .38, .30)), ((.12, -.18, -.36), (.44, .40, .32)), ((.48, .05, -.24), (.34, .34, .26)), ((0, .25, -.26), (.5, .36, .28))]),
    ([((-.48, 0, .0), (.50, .50, .36)), ((.05, -.12, .20), (.56, .56, .50)), ((.52, -.04, .04), (.52, .50, .40)), ((.1, .36, .06), (.66, .44, .38))],
     [((-.34, -.05, -.26), (.36, .36, .26)), ((.05, -.16, -.32), (.40, .40, .30)), ((.42, -.06, -.28), (.40, .38, .28)), ((.05, .24, -.24), (.5, .34, .26))]),
    ([((-.24, -.14, .14), (.66, .58, .48)), ((.44, -.10, .08), (.58, .54, .42)), ((-.62, .14, -.02), (.40, .42, .32)), ((.05, .32, .10), (.64, .46, .42))],
     [((-.22, -.16, -.34), (.46, .40, .32)), ((.32, -.12, -.30), (.42, .40, .30)), ((0, .22, -.26), (.52, .36, .28))]),
    ([((-.30, -.06, .02), (.52, .52, .40)), ((.26, -.08, .12), (.56, .54, .46)), ((0, .24, .08), (.56, .46, .42))],
     [((-.20, -.08, -.28), (.36, .36, .28)), ((.20, -.10, -.32), (.38, .38, .30)), ((0, .16, -.26), (.42, .34, .26))]),
]
def cap(p, A): d = ell(p, *A[0]); [d := smin(d, ell(p, *a), .07) for a in A[1:]]; return d
def field(p, S): return smin(cap(p, S[0]), cap(p, S[1]), .035)
SUN = np.array([-.30, -.42, .86]); SUN = SUN / np.linalg.norm(SUN)
bpy.ops.wm.read_factory_settings(use_empty=True)
for i, S in enumerate(SHAPES):
    h = .092; lo = np.array([-1.25, -.95, -.95]); ax = [np.arange(l, u, h) for l, u in zip(lo, (1.25, .95, .85))]; P = np.stack(np.meshgrid(*ax, indexing='ij'), -1)
    v, f, _, _ = marching_cubes(field(P, S), 0, spacing=(h,) * 3); v = v + lo
    e = .01; n = np.stack([field(v + d, S) - field(v - d, S) for d in np.eye(3) * e], -1); n /= np.linalg.norm(n, axis=1, keepdims=True)
    for _ in range(2): v = v - n * field(v, S)[:, None]                                   # 겉면에 딱 붙임
    lit = np.ones(len(v)); t = .05                                                        # 해 쪽으로 가며 가장 가까이 스치는 거리 = 부드러운 그늘
    for _ in range(26): d = field(v + n * .02 + SUN * t, S); lit = np.minimum(lit, np.clip(.5 + 5 * d / t, 0, 1)); t += .055
    low = np.clip(.5 + (cap(v, S[0]) - cap(v, S[1])) / .10, 0, 1)
    m = bpy.data.meshes.new(f'Cloud{i}'); m.from_pydata(v.tolist(), [], f.tolist()); m.polygons.foreach_set('use_smooth', np.ones(len(f), bool)); m.normals_split_custom_set_from_vertices(n.tolist())
    c = m.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.stack([lit, low, low * 0, low * 0 + 1], 1).astype('f').ravel()); m.color_attributes.active_color = c
    o = bpy.data.objects.new(f'Cloud{i}', m); bpy.context.scene.collection.objects.link(o); o.select_set(True); vol = np.einsum('ij,ij->i', v[f[:, 0]], np.cross(v[f[:, 1]], v[f[:, 2]])).sum(); print(i, len(v), len(f), 'vol', round(vol / 6, 2), v.min(0).round(2), v.max(0).round(2))
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, 'public', 'cloud', 'cloud.glb'), use_selection=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_materials='NONE', export_normals=True)
