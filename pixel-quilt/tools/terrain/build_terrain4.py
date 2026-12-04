# 지형 4판 (2026-12-05): 지형 3판의 단 윤곽을 각지게 꺾고(진짜 세로 모서리), 벽에 그림 절벽 무늬(painted_wall3)를 입힌다.
# 실행: python3 build_terrain4.py   (지형 3판 높이 지도 ../routes/H.npy 가 있어야 함 → 먼저 hgrid.py terrain-3.blend)
# 결과: art/blender/terrain-4.blend (물체 'Plane', 재질 '벽_<높이>'(무늬 그림) + '윗면' + '바닥'),
#       art/blender/terrain-4-tex/벽_<높이>.png, 윤곽 기록 outlines4.json (발판 옮기기용)
# 발판·해먹 둘레(같은 벽 높이, 가로 1m 안)는 덜 꺾음: 꺾이는 각이 약 15°를 넘지 않게 → 발판 뒷면이 벽에 묻힌 채로 있음
import os, sys, json, math
import numpy as np
from skimage import measure
from scipy import ndimage
from shapely.geometry import Polygon, LineString, box
HERE = os.path.dirname(os.path.abspath(__file__)); ROUTES = os.path.join(HERE, '../routes')
sys.path.insert(0, HERE)
from painted_wall import Ring
from painted_wall3 import columns, paint, TEX
ART = os.path.join(HERE, '../../../art/blender')
H = np.load(os.path.join(ROUTES, 'H.npy')); xs = np.load(os.path.join(ROUTES, 'xs.npy')); R = xs[1] - xs[0]
LEVELS = [0.5, 2.24, 5.2, 8.1, 12.66]
HALF = 7.42
SEG = (0.35, 0.9)          # 꺾이는 간격 (m)
MAG = (0.06, 0.18)         # 앞뒤로 들고 나는 정도 (m)
MAG_NEAR = 0.04            # 발판·해먹 둘레
CORNER_DEG = 15            # 이보다 크게 꺾인 곳 = 진짜 모서리(무늬를 비움)
rng = np.random.default_rng(404)


def comp_mask(L):
    m = H >= L - 0.01
    lab, n = ndimage.label(m)
    if n == 0: return m
    sz = ndimage.sum(m, lab, range(1, n + 1))
    return lab == (np.argmax(sz) + 1)


OUT3 = json.load(open(os.path.join(HERE, 'outlines3.json')))   # 지형 3판 단 윤곽 그대로 (terrain-3.blend 윗면에서 뽑음)


def outline(L):
    pts = np.asarray(OUT3[str(L)], float)
    if not Polygon(pts).exterior.is_ccw: pts = pts[::-1]
    return pts


def outline_from_h(L):
    pad = np.pad(comp_mask(L).astype(float), 1, constant_values=0)
    c = max(measure.find_contours(pad, 0.5), key=len)
    c = measure.approximate_polygon(c, tolerance=1.5)
    pts = np.c_[xs[0] + (c[:, 1] - 1) * R, xs[0] + (c[:, 0] - 1) * R]
    pts = np.clip(pts, -HALF, HALF)
    if np.allclose(pts[0], pts[-1]): pts = pts[:-1]
    if Polygon(pts).exterior.is_ccw is False: pts = pts[::-1]
    return pts


# 발판·해먹 자리 (세 루트 모두)
feats = []
for k in 'ABC':
    fn = os.path.join(ROUTES, f'v_{k}_t3.json')
    v = json.load(open(fn if os.path.exists(fn) else os.path.join(ROUTES, f'v_{k}.json')))
    for n in v['nodes']:
        if n['kind'] == 'step': feats.append((n['face'], n['y'], n['z'], n['foot']['half']))
        elif n.get('rest') == 'ledge': feats.append((n['xi'], n['y'], n['z'], 0.6))


def near_feat(q, z0, z1, pad=0.25):
    for fx, fy, fz, half in feats:
        if z0 < fz < z1 + 0.05 and abs(q[1] - fy) < half + pad and abs(q[0] - fx) < 0.6: return True
    return False


def angular(pts, z0, z1):
    """매끈한 윤곽 → 0.35~0.9m마다 꺾이는 꺾은선 (앞뒤로 번갈아 들고 남)"""
    R_ = Ring(pts); out = []; s = rng.uniform(0, 0.3); sign = rng.choice([-1, 1])
    while s < R_.L - 0.2:
        q, n = R_.at(s)
        on_edge = abs(q[0]) > HALF - 0.02 or abs(q[1]) > HALF - 0.02
        if near_feat(q, z0, z1):
            # 발판·해먹이 붙는 곳은 지형 3판 벽면 그대로(촘촘히 따라감) → 루트를 옮기지 않아도 발판이 벽에 붙어 있음
            out.append(q); s += 0.08; continue
        if rng.random() < 0.75: sign = -sign
        mag = rng.uniform(*MAG)
        # 바로 앞뒤가 발판 자리면 덜 꺾음 (발판 옆 벽이 발판을 덮거나 멀어지지 않게)
        if near_feat(q, z0, z1, pad=0.6): mag = min(mag, MAG_NEAR)
        out.append(q if on_edge else q + n * sign * mag)
        s += rng.uniform(*SEG)
    poly = Polygon(out).buffer(0)
    if poly.geom_type != 'Polygon': poly = max(poly.geoms, key=lambda g: g.area)
    return poly


def pin_feats(p, z0, z1):
    """발판·해먹이 붙는 자리는 벽면을 원래 자리(지형 3판 벽면)에 딱 맞춤: 뒤는 채우고 앞은 깎아서 평평한 판.
    그래서 루트(발판 위치·궤적)는 그대로 쓰고, 그 양옆에는 진짜 모서리가 생김"""
    for fx, fy, fz, half in feats:
        if not (z0 < fz < z1 + 0.05): continue
        h = half + 0.03
        p = p.union(box(fx - 0.6, fy - h, fx, fy + h)).difference(box(fx, fy - h, fx + 1.0, fy + h))
        if p.geom_type != 'Polygon': p = max(p.geoms, key=lambda g: g.area)
    return p


polys, prev = {}, None
for L in LEVELS:
    z0 = 0.0 if prev is None else LEVELS[LEVELS.index(L) - 1]
    p = angular(outline(L), z0, L)
    # (위 단을 아래 단 안쪽으로 자르지 않음: 자르면 발판 자리 벽까지 바뀜. 지형 3판이 이미 안쪽에 있음)
    p = Polygon(np.asarray(p.exterior.coords)[:-1]) if p.exterior.is_ccw else Polygon(np.asarray(p.exterior.coords)[:-1][::-1])
    polys[L] = p; prev = p

# 기록 (발판 옮기기용)
json.dump({str(L): np.asarray(p.exterior.coords)[:-1].tolist() for L, p in polys.items()}, open(os.path.join(HERE, 'outlines4.json'), 'w'))

# ---------- 무늬 그림 ----------
os.makedirs(os.path.join(ART, 'terrain-4-tex'), exist_ok=True)
from PIL import Image
tex_info = {}
for i, L in enumerate(LEVELS):
    z0 = 0.0 if i == 0 else LEVELS[i - 1]; h = L - z0
    P = np.asarray(polys[L].exterior.coords)[:-1]
    seg = np.linalg.norm(np.roll(P, -1, axis=0) - P, axis=1); cum = np.r_[0, np.cumsum(seg)]; Lp = cum[-1]
    # 진짜 모서리: 꺾인 각이 CORNER_DEG보다 큰 꼭짓점
    corners = []
    for j in range(len(P)):
        a = P[j] - P[j - 1]; b = P[(j + 1) % len(P)] - P[j]
        ang = abs(math.degrees(math.atan2(a[0] * b[1] - a[1] * b[0], a @ b)))
        if ang > CORNER_DEG: corners.append(cum[j])
    def sun_of(u, P=P, cum=cum):
        j = min(np.searchsorted(cum, u, side='right') - 1, len(P) - 1)
        t = P[(j + 1) % len(P)] - P[j]
        return t[1] > 0          # u가 화면 오른쪽(+y)으로 가면 해(화면 왼쪽)가 그림 왼쪽
    cols = columns(Lp, rng, corners=corners)
    img, _ = paint(Lp, h, cols, rng, corners=corners, sun_of=sun_of)
    fn = os.path.join(ART, 'terrain-4-tex', f'벽_{L}.png')
    Image.fromarray(img[::-1]).save(fn, optimize=True)
    tex_info[L] = (fn, Lp, h, cum)
    print(f'{L}m 벽: 둘레 {Lp:.1f}m, 꼭짓점 {len(P)}개, 진짜 모서리 {len(corners)}개, 그림 {img.shape[1]}x{img.shape[0]}')

# ---------- Blender 파일 ----------
import bpy, bmesh
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def mat_color(name, col):
    m = bpy.data.materials.new(name); m.use_nodes = True
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = col
    m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1.0
    m.diffuse_color = col; return m
def mat_image(name, fn):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; bsdf = nt.nodes['Principled BSDF']; bsdf.inputs['Roughness'].default_value = 1.0
    tn = nt.nodes.new('ShaderNodeTexImage'); img = bpy.data.images.load(fn); img.pack(); tn.image = img
    tn.interpolation = 'Closest'
    nt.links.new(tn.outputs['Color'], bsdf.inputs['Base Color'])
    return m
mats = [mat_color('바닥', (0.63, 0.54, 0.56, 1)), mat_color('윗면', (0.61, 0.70, 0.34, 1))] + [mat_image(f'벽_{L}', tex_info[L][0]) for L in LEVELS]
bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')
def face(vs, mi, uvs=None, smooth=False):
    f = bm.faces.new([bm.verts.new(v) for v in vs]); f.material_index = mi; f.smooth = smooth
    if uvs:
        for lp, uv in zip(f.loops, uvs): lp[uvl].uv = uv
    return f
# 바닥 덩어리 (-0.2 ~ 0)
sq = [(-HALF, -HALF), (HALF, -HALF), (HALF, HALF), (-HALF, HALF)]
face([(x, y, 0.0) for x, y in sq], 1)
for j in range(4):
    (x1, y1), (x2, y2) = sq[j], sq[(j + 1) % 4]
    face([(x1, y1, -0.2), (x2, y2, -0.2), (x2, y2, 0.0), (x1, y1, 0.0)], 0)
for i, L in enumerate(LEVELS):
    z0 = 0.0 if i == 0 else LEVELS[i - 1]
    fn, Lp, h, cum = tex_info[L]
    P = np.asarray(polys[L].exterior.coords)[:-1]
    for j in range(len(P)):
        (x1, y1), (x2, y2) = P[j], P[(j + 1) % len(P)]
        u1, u2 = cum[j] / Lp, cum[j + 1] / Lp
        face([(x1, y1, z0), (x2, y2, z0), (x2, y2, L), (x1, y1, L)], 2 + i, [(u1, 0), (u2, 0), (u2, 1), (u1, 1)])
    # 윗면 (삼각형으로)
    import trimesh
    v2, f2 = trimesh.creation.triangulate_polygon(polys[L], engine='earcut')
    for a, b, c in f2:
        A, B, C = [(v2[k][0], v2[k][1], L) for k in (a, b, c)]
        n = np.cross(np.subtract(B, A), np.subtract(C, A))
        face([A, B, C] if n[2] > 0 else [A, C, B], 1)
me = bpy.data.meshes.new('Plane'); bm.to_mesh(me); bm.free()
for m in mats: me.materials.append(m)
o = bpy.data.objects.new('Plane', me); sc.collection.objects.link(o)
out = os.path.join(ART, 'terrain-4.blend')
bpy.ops.wm.save_as_mainfile(filepath=out)
print('saved', os.path.abspath(out))
