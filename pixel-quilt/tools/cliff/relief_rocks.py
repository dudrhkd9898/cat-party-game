# 그림 → 절벽 바위 덩어리 (2026-12-02)
#  한 장짜리 부조(relief_build.py)는 정면은 그림과 같지만 옆에서 보면 판처럼 보이고, 픽셀 계단 경계에 선이 자글자글 붙었다.
#  여기서는 그림에서 나눈 바위 하나하나를 따로 떨어진 덩어리로 만든다:
#   1) 바위 모양: 그림 속 외곽선을 매끈하게 다듬고 꺾은선으로 단순하게 (계단 없는 깔끔한 가장자리)
#   2) 앞면: 음영으로 추론한 높이(relief_height.py)를 바위 안에서만 부드럽게 + 금은 홈
#   3) 옆면: 가장자리에서 뒤쪽 바탕판까지, 안쪽으로 조금 좁아지게 (비스듬히 보면 덩어리로 보임)
#   4) 바위 사이 틈: 진짜 빈 공간. 뒤에 그림을 입힌 바탕판을 둬서 정면에서는 그림 그대로
#  색: UV = 그림(얼룩 뺀 면 색)을 앞에서 비춤. 옆면은 바로 옆 앞면 색을 이어서 씀.
#      _SHADE = 그림 음영으로 볼 때 곱할 밝기(앞면 1, 옆면은 해 방향에 따라), _ALBEDO = 빛으로 음영 낼 때 바탕색
# 실행: python3 relief_rocks.py <분석 폴더> <출력 glb> <가로 m> [줄일 비율]
import sys, os
import numpy as np, cv2
from scipy import ndimage as ndi
import triangle   # pip install triangle (가장자리를 지키는 삼각형 나누기)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from relief_height import rock_front_height, crack_mask, light_dir

src_dir, out_glb, width_m = sys.argv[1], sys.argv[2], float(sys.argv[3])
ratio = float(sys.argv[4]) if len(sys.argv) > 4 else 0.15
A = np.load(os.path.join(src_dir, 'analysis.npz'))
rocks, crevice, moss = A['rocks'], A['crevice'], A['moss']
H, W = rocks.shape
px = width_m / W
lx, ly = light_dir(A)
sun = np.array([lx, -ly, 1.1]); sun /= np.linalg.norm(sun)   # 세계 좌표(x 오른쪽, y 위, z 앞)
BACK_Z = -0.6                                                 # 바탕판(바위 사이 틈 안쪽) 깊이
ROCK_C = np.array([0.54, 0.56, 0.59]); MOSS_C = np.array([0.33, 0.47, 0.18])
srgb2lin = lambda c: np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

base = rock_front_height(A, px)
# 금: 길게 이어진 것만 (짧은 조각은 그림의 얼룩이라 홈으로 파면 자잘한 선이 생김)
from skimage.morphology import skeletonize
sk = skeletonize(crack_mask(A) > 0.3)
n_, lab, st, _ = cv2.connectedComponentsWithStats(sk.astype(np.uint8), connectivity=8)
long_ = np.zeros(n_, bool); long_[1:] = st[1:, cv2.CC_STAT_AREA] >= max(10, W // 48)
crack = cv2.GaussianBlur(cv2.dilate(long_[lab].astype(np.float32), k3 := np.ones((3, 3), np.uint8)), (0, 0), 0.8)
groove = -np.clip(crack * 2.0, 0, 1) * 0.07                  # 금: 깊이 7cm 홈

def world(x, y, z):
    """그림 픽셀 좌표(아래가 +y) + 높이 → 세계 좌표"""
    return np.stack([(x - W / 2) * px, (H - y) * px, z], -1)

def shade_of(n):
    """그림 음영 모드에서 면 방향에 따른 밝기 (정면 = 1)"""
    f = lambda d: 0.35 + 0.75 * np.maximum(d, 0)
    return np.clip(f(n @ sun) / f(sun[2]), 0.25, 1.3)

def bilinear(img, x, y):
    return ndi.map_coordinates(img, [np.clip(y, 0, H - 1), np.clip(x, 0, W - 1)], order=1, mode='nearest')

rock_meshes = []
k5 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
for r in np.unique(rocks):
    if r == 0: continue
    m0 = ((rocks == r) & ~crevice).astype(np.uint8)
    if m0.sum() < 30: continue
    # 1) 모양 다듬기: 풀·이끼 때문에 생긴 구멍과 가시를 메우고 가장 큰 덩어리만
    m = cv2.morphologyEx(cv2.morphologyEx(m0, cv2.MORPH_OPEN, k3), cv2.MORPH_CLOSE, k5)
    n_, lab = cv2.connectedComponents(m)
    if n_ < 2: continue
    big = 1 + np.argmax(np.bincount(lab.ravel())[1:]); m = (lab == big)
    m = ndi.binary_fill_holes(m)
    m = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.5) > 0.5
    cs, _ = cv2.findContours(m.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    if not cs: continue
    cnt = max(cs, key=cv2.contourArea)
    if cv2.contourArea(cnt) < 25: continue
    poly = cv2.approxPolyDP(cnt, max(1.2, 0.004 * cv2.arcLength(cnt, True)), True)[:, 0, :].astype(np.float64)
    if len(poly) < 3: continue
    if np.sum(poly[:, 0] * np.roll(poly[:, 1], -1) - np.roll(poly[:, 0], -1) * poly[:, 1]) > 0:
        poly = poly[::-1]                                     # 세계 좌표(y 위)에서 반시계 방향이 되게
    # 가장자리 점: 1픽셀마다
    ring = []
    for i in range(len(poly)):
        a, b = poly[i], poly[(i + 1) % len(poly)]
        n = max(1, int(np.ceil(np.linalg.norm(b - a))))
        ring += [a + (b - a) * t for t in np.arange(n) / n]
    ring = np.array(ring)
    # 2) 앞면 높이: 바위 안에서만 부드럽게 (자잘한 울퉁불퉁 → 선이 생기지 않게), 바위 밖은 가장 가까운 안쪽 값
    mf = m.astype(np.float32)
    hs = cv2.GaussianBlur(base * mf, (0, 0), 1.5) / np.maximum(cv2.GaussianBlur(mf, (0, 0), 1.5), 1e-3)
    _, (iy, ix) = ndi.distance_transform_edt(~m, return_indices=True)
    hs = hs[iy, ix] + groove
    # 앞면 점: 다각형 안쪽 격자 + 가장자리
    x0, y0, bw, bh_ = cv2.boundingRect(poly.astype(np.float32).reshape(-1, 1, 2))
    gx, gy = np.meshgrid(np.arange(x0, x0 + bw + 1), np.arange(y0, y0 + bh_ + 1))
    g = np.stack([gx.ravel(), gy.ravel()], 1).astype(np.float64)
    pc = poly.astype(np.float32).reshape(-1, 1, 2)
    d_in = np.array([cv2.pointPolygonTest(pc, (float(p[0]), float(p[1])), True) for p in g])
    g = g[d_in > 0.6]
    # 가장자리를 꼭 지키는 삼각형 나누기 (오목한 모서리에서 구멍이 생기지 않게)
    nR = len(ring)
    seg_ = np.stack([np.arange(nR), (np.arange(nR) + 1) % nR], 1)
    try:
        T = triangle.triangulate({'vertices': np.concatenate([ring, g]), 'segments': seg_}, 'pQ')
    except Exception:
        continue
    pts, tri = T['vertices'], T['triangles']
    if len(tri) < 2: continue
    # 반시계(앞에서 볼 때)로 맞춤
    P = world(pts[:, 0], pts[:, 1], np.zeros(len(pts)))[:, :2]
    e1, e2 = P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]
    cr = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]
    tri[cr < 0] = tri[cr < 0][:, ::-1]
    hz = bilinear(hs, pts[:, 0], pts[:, 1])
    V_front = world(pts[:, 0], pts[:, 1], hz)
    # 3) 옆면: 가장자리 → 뒤쪽 바탕판, 깊이의 0.35배만큼 안쪽으로 좁아짐
    c = ring.mean(0)
    toc = c - ring; dist = np.linalg.norm(toc, axis=1, keepdims=True) + 1e-6; toc /= dist
    inset = np.minimum(0.35 * (hz[:nR] - BACK_Z) / px, 0.45 * dist[:, 0])
    back2 = ring + toc * inset[:, None]
    V_back = world(back2[:, 0], back2[:, 1], np.full(nR, BACK_Z))
    verts = np.concatenate([V_front, V_back])
    ib = len(pts) + np.arange(nR)
    side = [(i, ib[i], ib[(i + 1) % nR], (i + 1) % nR) for i in range(nR)]
    # 옆면 방향 (점마다, 양옆 면 평균)
    tng = V_front[np.roll(np.arange(nR), -1)] - V_front[np.roll(np.arange(nR), 1)]
    dep = V_back - V_front[:nR]
    nside = np.cross(dep, tng); nside /= np.linalg.norm(nside, axis=1, keepdims=True) + 1e-9
    # 옆면 색: 바로 옆 앞면 색 (가장자리 어두운 테를 피해 4픽셀 안쪽에서)
    uvp = ring + toc * np.minimum(4.0, 0.5 * dist)
    rock_meshes.append(dict(name=f'Rock_{r:03d}', verts=verts, tri=tri, side=side, pts=pts, uvp=uvp,
                            sh_side=shade_of(nside), nR=nR, nfront=len(pts)))
print('rocks', len(rock_meshes))

# ---------- Blender로 메시 만들기 → glb ----------
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
# 바위에 입힐 그림: 그림 속 가는 어두운 붓질(금·풀잎·틈 테두리)을 지움. 금과 가장자리는 이제 진짜 모양(홈, 덩어리 경계)과
# 손그림 선이 그리므로, 그림에 남아 있으면 같은 자리에 선이 겹치거나 자잘한 선으로 보인다. 넓은 그늘은 그대로 둔다.
full = cv2.imread(os.path.join(src_dir, 'flat_full.png')).astype(np.float32)
kk = max(5, int(round(full.shape[1] / W * 3.5)) | 1)
closed = cv2.morphologyEx(full, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (kk, kk)))
diff = (closed - full) @ np.array([0.11, 0.59, 0.3], np.float32) / 255
w_ = np.clip((diff - 0.03) / 0.05, 0, 1)[..., None]
cv2.imwrite(os.path.join(src_dir, 'rocks_tex.png'), (full * (1 - w_) + closed * w_).astype(np.uint8))

def make_mat(name, tex_file):
    mat = bpy.data.materials.new(name); mat.use_nodes = True
    img = bpy.data.images.load(os.path.join(src_dir, tex_file)); img.pack()
    tex = mat.node_tree.nodes.new('ShaderNodeTexImage'); tex.image = img
    bsdf = mat.node_tree.nodes['Principled BSDF']; mat.node_tree.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 1.0
    return mat
mat = make_mat('CliffRocks', 'rocks_tex.png')
mat_back = make_mat('CliffBack', 'flat_full.png')
uv_of = lambda p: np.stack([p[:, 0] / (W - 1), 1 - p[:, 1] / (H - 1)], -1)
alb_of = lambda p: srgb2lin(np.where(moss[np.clip(p[:, 1].round().astype(int), 0, H - 1), np.clip(p[:, 0].round().astype(int), 0, W - 1)][:, None], MOSS_C, ROCK_C))
to_blender = lambda v: np.stack([v[:, 0], -v[:, 2], v[:, 1]], -1)      # 세계(y 위, z 앞) → Blender(z 위, 앞이 -y)

def make_obj(name, verts, faces, corner_uv, corner_shade, corner_alb, mat=mat):
    me = bpy.data.meshes.new(name)
    me.from_pydata(to_blender(verts).tolist(), [], [list(f) for f in faces])
    me.update()
    uvl = me.uv_layers.new(name='UVMap'); uvl.data.foreach_set('uv', corner_uv.ravel())
    for nm, val in (('_SHADE', corner_shade), ('_ALBEDO', corner_alb)):
        ca = me.color_attributes.new(nm, 'FLOAT_COLOR', 'CORNER')
        ca.data.foreach_set('color', np.concatenate([val, np.ones((len(val), 1))], 1).ravel())
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    return ob

for R in rock_meshes:
    nf, nR = R['nfront'], R['nR']
    faces = [tuple(t) for t in R['tri']] + R['side']
    cu, cs, ca = [], [], []
    uv_front, alb_front = uv_of(R['pts']), alb_of(R['pts'])
    uv_side, alb_side = uv_of(R['uvp']), alb_of(R['uvp'])
    for t in R['tri']:
        cu += [uv_front[i] for i in t]; cs += [[1, 1, 1]] * 3; ca += [alb_front[i] for i in t]
    for (a, b, c_, d) in R['side']:
        for v in (a, b, c_, d):
            j = v if v < nf else v - nf                   # 뒤쪽 점은 같은 번호의 가장자리 점 색
            cu.append(uv_side[j]); s = R['sh_side'][j]; cs.append([s, s, s]); ca.append(alb_side[j])
    ob = make_obj(R['name'], R['verts'], faces, np.array(cu), np.array(cs), np.array(ca))
    mod = ob.modifiers.new('dec', 'DECIMATE'); mod.ratio = ratio; mod.use_collapse_triangulate = True
    for p in ob.data.polygons: p.use_smooth = True

# 바탕판: 바위 사이 틈 안쪽. 그림을 그대로 입혀 정면에서는 틈 색이 그림과 같게
corners = np.array([[0, 0], [W - 1, 0], [W - 1, H - 1], [0, H - 1]], np.float64)
bv = world(corners[:, 0], corners[:, 1], np.full(4, BACK_Z - 0.02))
make_obj('Back', bv, [(3, 2, 1, 0)], uv_of(corners)[[3, 2, 1, 0]], np.ones((4, 3)), np.tile(srgb2lin(ROCK_C * 0.55), (4, 1)), mat_back)

bpy.ops.export_scene.gltf(filepath=out_glb, export_format='GLB', export_yup=True, export_apply=True,
                          export_attributes=True, export_vertex_color='NONE')
tris = sum(len(o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.polygons) for o in bpy.data.objects)
print('saved', out_glb, os.path.getsize(out_glb) // 1024, 'KB', 'faces', tris)
