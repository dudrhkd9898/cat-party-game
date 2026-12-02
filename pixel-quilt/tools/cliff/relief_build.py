# 그림 → 절벽 부조 2단계: 음영으로 깊이를 추론해 높이 지도와 메시(glb)를 만든다 (2026-12-02)
#  높이 = (A) 바위마다 볼록한 기본 형태: 가장자리는 둥글게 깎이고 가운데는 평평 (모서리 거리로)
#       + (B) 음영에서 읽은 면 기울기: 밝은 면 = 빛 쪽을 향함 (Pentland의 선형 음영→형태, 주파수 공간에서 적분)
#       + (C) 금: 바위 안쪽의 가는 어두운 선을 얕은 홈으로
#       - (D) 바위 사이 틈: 뒤로 깊게
#  색 두 가지를 점마다 저장: COLOR_0 = 그림의 면 색(얼룩 뺀, 그림 음영 그대로), _ALBEDO = 음영을 뺀 바탕색(빛으로 음영 낼 때)
# 실행: python3 relief_build.py <분석 폴더> <출력 glb> <가로 m> [메시 간격 px] [줄일 비율]
import sys, os, json
import numpy as np, cv2
from scipy import ndimage as ndi

src_dir, out_glb, width_m = sys.argv[1], sys.argv[2], float(sys.argv[3])
step = int(sys.argv[4]) if len(sys.argv) > 4 else 2
ratio = float(sys.argv[5]) if len(sys.argv) > 5 else 0.3
A = np.load(os.path.join(src_dir, 'analysis.npz'))
flat, L, moss, crevice, lines, bh, rocks = A['flat'], A['L'], A['moss'], A['crevice'], A['lines'], A['bh'], A['rocks']
info = json.loads(str(A['info']))
H, W = L.shape
px = width_m / W                                    # 한 픽셀이 몇 m
tau = np.radians(info['tau_deg'])
lx, ly = np.cos(tau), np.sin(tau)                   # 그림 좌표(아래가 +y)에서 빛이 오는 쪽

# ---------- (A)+(B) 면 기울기 정하기 → 하나의 표면으로 잇기 ----------
# 면(얼룩 뺀 같은 밝기 조각)마다 기울기를 정한다:
#   바깥 기울기: 바위 가장자리에 가까울수록 바깥쪽으로 비스듬히 (둥글게 깎인 모서리)
#   음영 기울기: 바위 평균보다 밝은 면은 빛 쪽으로, 어두운 면은 반대쪽으로 기움
# 기울기(점마다 x, y 방향 경사)를 모아 푸리에 적분(Frankot-Chellappa)으로 높이를 만든다.
seg = A['seg']
inside = ~crevice
loc = cv2.GaussianBlur(L, (0, 0), W / 22)
P = np.zeros((H, W), np.float32); Q = np.zeros((H, W), np.float32)
amp = np.zeros((H, W), np.float32); offset = np.zeros((H, W), np.float32)
for r in np.unique(rocks):
    if r == 0: continue
    m = (rocks == r) & inside
    if m.sum() < 9: continue
    ys, xs = np.nonzero(m)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    sub = m[y0:y1, x0:x1]
    dt = ndi.distance_transform_edt(np.pad(sub, 1))[1:-1, 1:-1]
    R = max(dt.max(), 1.0)
    gy_, gx_ = np.gradient(cv2.GaussianBlur(dt.astype(np.float32), (0, 0), 1.0))
    gn = np.sqrt(gx_ ** 2 + gy_ ** 2) + 1e-6
    ox, oy = -gx_ / gn, -gy_ / gn                     # 바깥쪽 방향
    edge = max(2.0, 0.42 * R)
    w_e = np.clip(1 - dt / edge, 0, 1)                # 가장자리 1 → 안쪽 0
    slope_e = 1.1 * w_e                               # 가장자리 경사 (약 48도)
    # 음영 기울기: 면 밝기 - 바위 평균 (같은 면은 같은 값이라 면이 평평하게 나옴)
    Lr = L[y0:y1, x0:x1]
    s_ = (Lr - Lr[sub].mean()) / (Lr[sub].std() + 0.02)
    slope_s = np.clip(s_, -2, 2) * 0.5 * (1 - 0.6 * w_e)
    p_ = -(slope_e * ox + slope_s * lx); q_ = -(slope_e * oy + slope_s * ly)
    Pb = P[y0:y1, x0:x1]; Pb[sub] = p_[sub]
    Qb = Q[y0:y1, x0:x1]; Qb[sub] = q_[sub]
    size_m = np.sqrt(sub.sum()) * px
    ob = offset[y0:y1, x0:x1]
    ob[sub] = 0.15 + 0.25 * min(size_m, 2.2) + 0.6 * float(Lr[sub].mean() - loc[y0:y1, x0:x1][sub].mean())   # 큰 바위·밝은 바위는 앞으로
    am = amp[y0:y1, x0:x1]; am[sub] = 1
# 푸리에 적분 (경사는 m/m, 픽셀 단위로 바꿔서)
Pp, Qp = P * px, Q * px
u = np.fft.fftfreq(W)[None, :] * 2 * np.pi; v = np.fft.fftfreq(H)[:, None] * 2 * np.pi
den = u ** 2 + v ** 2; den[0, 0] = 1
Hh = (-1j * u * np.fft.fft2(Pp) - 1j * v * np.fft.fft2(Qp)) / den
Hh[0, 0] = 0
shape = np.real(np.fft.ifft2(Hh)).astype(np.float32)
# 바위마다: 가장자리 높이를 0에 맞추고 바위 앞뒤 위치를 더함
base = np.zeros((H, W), np.float32)
for r in np.unique(rocks):
    if r == 0: continue
    m = (rocks == r) & inside
    if m.sum() < 9: continue
    rim = m & ~cv2.erode(m.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
    base[m] = shape[m] - (np.median(shape[rim]) if rim.any() else shape[m].min())
base = np.maximum(base, 0) + offset
sfs_h = 0

# ---------- (C) 금: 바위 안쪽 가는 선 → 홈 ----------
dt_all = ndi.distance_transform_edt(inside)
crack = (lines & inside & (dt_all > 2)).astype(np.float32)
crack = cv2.GaussianBlur(crack, (0, 0), 0.7)
crack_h = -np.clip(crack * 1.6, 0, 1) * 0.07        # 깊이 7cm

# ---------- (D) 틈: 뒤로 ----------
hgt = base + sfs_h + crack_h
crev_h = -0.45
hgt[crevice] = crev_h
hgt = cv2.bilateralFilter(hgt.astype(np.float32), 5, 0.06, 2)   # 자잘한 계단만 다듬고 경계는 유지
hgt = cv2.GaussianBlur(hgt, (0, 0), 0.9)                          # 픽셀 계단을 살짝 둥글게 (바위 모양은 그대로)

# ---------- 색 ----------
lin = np.where(flat <= 0.04045, flat / 12.92, ((flat + 0.055) / 1.055) ** 2.4).astype(np.float32)
# 바탕색: 음영을 뺀 색. 바위 회색 / 이끼 초록 두 가지로 고정 (어두운 곳에서 색이 튀지 않게), 틈은 조금 진하게
rock_c = np.array([0.54, 0.56, 0.59], np.float32); moss_c = np.array([0.33, 0.47, 0.18], np.float32)
alb = np.where(moss[..., None], moss_c, rock_c).astype(np.float32)
alb = np.where(crevice[..., None], alb * 0.7, alb)
alb = cv2.GaussianBlur(alb, (0, 0), 0.7)
alb_lin = np.where(alb <= 0.04045, alb / 12.92, ((alb + 0.055) / 1.055) ** 2.4).astype(np.float32)

np.savez_compressed(os.path.join(src_dir, 'height.npz'), h=hgt, px=px)
cv2.imwrite(os.path.join(src_dir, 'b_height.png'), np.clip((hgt - hgt.min()) / (np.ptp(hgt) + 1e-6) * 255, 0, 255).astype(np.uint8))
# 확인용: 높이 지도를 그림 빛 방향으로 비춘 모습 (그림 음영과 비슷해야 함)
gy, gx = np.gradient(hgt, px)
nz = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1)
shade = np.clip((-gx * lx - gy * ly) * nz * 0.8 + nz * 0.6, 0, 1)
cv2.imwrite(os.path.join(src_dir, 'b_shade.png'), (shade * 255).astype(np.uint8))

# ---------- 메시 (Blender로 만들고 줄여서 glb) ----------
import bpy, bmesh
bpy.ops.wm.read_factory_settings(use_empty=True)
ys = np.arange(0, H, step); xs = np.arange(0, W, step)
ny, nx = len(ys), len(xs)
X, Y = np.meshgrid(xs, ys)
verts = np.stack([(X - W / 2) * px, hgt[Y, X], -(Y - H) * px], -1).reshape(-1, 3)   # Blender: x 가로, z 위, y = 앞뒤(앞이 -y)
verts[:, 1] *= -1                                   # 튀어나온 쪽이 -y(카메라 쪽)
idx = np.arange(ny * nx).reshape(ny, nx)
a, b_, c, d = idx[:-1, :-1].ravel(), idx[:-1, 1:].ravel(), idx[1:, 1:].ravel(), idx[1:, :-1].ravel()
faces = np.concatenate([np.stack([a, d, c], 1), np.stack([a, c, b_], 1)])
me = bpy.data.meshes.new('CliffRelief')
me.from_pydata(verts.tolist(), [], faces.tolist())
me.update()
# 그림 음영 = 원본 해상도의 평평한 색 그림을 앞에서 비춘 것처럼 입힘(면 색이 번지지 않게), 바탕색 = 점마다 저장
col1 = me.color_attributes.new('_ALBEDO', 'FLOAT_COLOR', 'POINT')
c1 = np.concatenate([alb_lin[Y, X].reshape(-1, 3), np.ones((ny * nx, 1), np.float32)], 1)
col1.data.foreach_set('color', c1.ravel())
uvl = me.uv_layers.new(name='UVMap')
uv_v = np.stack([X / (W - 1), 1 - Y / (H - 1)], -1).reshape(-1, 2)
li = np.zeros(len(me.loops), np.int64); me.loops.foreach_get('vertex_index', li)
uvl.data.foreach_set('uv', uv_v[li].ravel())
mat = bpy.data.materials.new('CliffRelief'); mat.use_nodes = True
img = bpy.data.images.load(os.path.join(src_dir, 'flat_full.png')); img.pack()
tex = mat.node_tree.nodes.new('ShaderNodeTexImage'); tex.image = img
bsdf = mat.node_tree.nodes['Principled BSDF']; mat.node_tree.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 1.0
me.materials.append(mat)
ob = bpy.data.objects.new('CliffRelief', me); bpy.context.scene.collection.objects.link(ob)
bpy.context.view_layer.objects.active = ob; ob.select_set(True)
mod = ob.modifiers.new('dec', 'DECIMATE'); mod.ratio = ratio; mod.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier='dec')
for p in ob.data.polygons: p.use_smooth = True   # 점을 공유해 파일을 작게 (각진 면은 보는 화면에서 나눔)
print('verts', len(ob.data.vertices), 'faces', len(ob.data.polygons))
bpy.ops.export_scene.gltf(filepath=out_glb, export_format='GLB', export_yup=True, export_attributes=True,
                          export_vertex_color='NONE', export_image_format='WEBP' if False else 'AUTO')
print('saved', out_glb, os.path.getsize(out_glb) // 1024, 'KB')
