# 섬 말판의 땅(2026-12-23): 지금 섬(island-slice-orig.glb)의 배치와 높이는 그대로 두고, 겉면을 둥글게 다시 뜬 뒤 윗면마다 두툼한 덮개를 얹는다.
# 기준 = 파스텔 구름 섬 영상: 둥근 바위 옆면 + 가장자리를 넘어 흘러내리는 두툼한 덮개. 색은 화면(src/board-land.js)이 칠하고, 여기서는 점마다 재 둔 값만 넣는다.
#   점 색 = (둘레 가림, 윗면 가장자리까지 가까운 정도, 물길에 가까운 정도, 벽 밑에 가까운 정도)
# 실행: python3 tools/board/make_land.py → /tmp/land-raw.glb → npx @gltf-transform/cli@4 quantize /tmp/land-raw.glb public/board/land.glb --quantize-normal 8 --quantize-color 8 --quantization-volume scene
import os, sys, json, struct, time, numpy as np, bpy
from scipy.ndimage import gaussian_filter, distance_transform_edt, label, zoom, map_coordinates
from skimage.measure import marching_cubes
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); T0 = time.time()
say = lambda *a: print(f'[{time.time() - T0:5.0f}초]', *a, flush=True)
S = 0.09                                   # 칸 크기(m)
ROCK_R, LID_R = 0.15, 0.10                # 바위와 덮개를 둥글리는 폭(m)
TRIS = (int(os.environ.get('ROCK', 78000)), int(os.environ.get('LID', 92000)))
X0, X1, Y0, Y1, Z0, Z1 = -41.4, 42.6, -29.6, 27.2, -0.55, 25.2

def read(path):
    d = open(path, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; g = json.loads(d[20:20 + n]); b = d[28 + n:]; o = {}
    def acc(i): a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; return np.frombuffer(b, {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']], a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c)
    for nd in g['nodes']:
        p = g['meshes'][nd['mesh']]['primitives'][0]; P = acc(p['attributes']['POSITION']); I = acc(p['indices']).reshape(-1, 3) if 'indices' in p else np.arange(len(P)).reshape(-1, 3)
        o[nd['name']] = (np.c_[P[:, 0], -P[:, 2], P[:, 1]].astype(float), I.astype(int), acc(p['attributes']['TEXCOORD_0']) if 'TEXCOORD_0' in p['attributes'] else None)
    return o
G = read(os.path.join(ROOT, 'public', 'island', 'island-slice-orig.glb')); fmax = json.load(open(os.path.join(ROOT, 'public', 'island', 'island-slice.json')))['freshMax']

# ── 높이 지도(칸의 절반 간격) ──
s = S / 2; nx, ny = int((X1 - X0) / S) * 2, int((Y1 - Y0) / S) * 2; H = np.full((nx, ny), -2.0, 'f4'); FR = np.full((nx, ny), 50.0, 'f4')
def raster(P, F, W, out, val):
    for t in F:
        a, b, c = P[t]; i0, i1 = int(np.ceil((min(a[0], b[0], c[0]) - X0) / s - .5)), int((max(a[0], b[0], c[0]) - X0) / s - .5); j0, j1 = int(np.ceil((min(a[1], b[1], c[1]) - Y0) / s - .5)), int((max(a[1], b[1], c[1]) - Y0) / s - .5)
        i0, j0, i1, j1 = max(i0, 0), max(j0, 0), min(i1, nx - 1), min(j1, ny - 1); d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if i1 < i0 or j1 < j0 or abs(d) < 1e-12: continue
        x = X0 + (np.arange(i0, i1 + 1) + .5)[:, None] * s; y = Y0 + (np.arange(j0, j1 + 1) + .5)[None] * s
        u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d; v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d; w = 1 - u - v; m = (u > -1e-6) & (v > -1e-6) & (w > -1e-6)
        z = u * a[2] + v * b[2] + w * c[2]; q = out[i0:i1 + 1, j0:j1 + 1]; k = m & (z > q); q[k] = z[k]
        if W is not None: r = val[i0:i1 + 1, j0:j1 + 1]; r[k] = (u * W[t[0]] + v * W[t[1]] + w * W[t[2]])[k]
P, F, uv = G['Island']; raster(P, F, uv[:, 0] * fmax, H, FR); say('높이 지도', H.shape)
# ── 머리와 귀(2026-12-25 사용자: 말판 섬은 그대로, 얼굴과 귀만 타이틀 섬 모양으로) ── 치수는 tools/title/make_title.py 와 같음. 높이 16.9 선반 위만 바꿈
gX, gY = X0 + (np.arange(nx) + .5)[:, None] * s, Y0 + (np.arange(ny) + .5)[None] * s; AX = np.abs(gX) + 0 * gY
FY, HX, HTOP, SHELF, EYE, EAR = 12.72, 7.1, 19.72, 16.9, dict(x=3.45, w=1.22, z=16.72, h=1.75), dict(x=5.0, y=16.1, r=1.45, top=24.2)      # 얼굴 앞면 · 머리 반 너비 · 머리 바위 높이(풀이 덮여 20.0) · 어깨 선반
PROF = np.array([(23.7, 0.0), (23.1, .22), (22.2, .5), (21.1, .85), (19.8, 1.25), (18.4, 1.7), (17.0, 2.1), (16.2, 2.2), (14.0, 2.3)])      # 귀 옆모습 (높이, 굵어지는 폭)
rz = lambda z: np.interp(-np.asarray(z), -PROF[:, 0], PROF[:, 1]) + EAR['r']                                                          # 높이 → 귀 반지름
def dome(t, R): t = np.clip(t, 0, R); return np.sqrt(np.maximum(R * R - (R - t) ** 2, 0)) - R                                             # 가장자리에서 t 안쪽: 둥근 어깨만큼 내려감
qx, qy = np.maximum(AX - (HX - 2.9), 0), np.maximum(np.abs(gY - (FY + 19.6) / 2) - ((19.6 - FY) / 2 - 2.9), 0); din = 2.9 - np.hypot(qx, qy); din = np.where((qx == 0) & (qy == 0), 2.9, din)
headH = np.where(din > 0, HTOP + dome(din, 1.5), -9); er = np.hypot(AX - EAR['x'], gY - EAR['y']); zz = np.linspace(23.7, 14.0, 400); rr = rz(zz)
earH = np.where(er < rr[0], EAR['top'] + dome(rr[0] - er, .5), np.where(er < rr[-1], np.interp(er, rr, zz), -9))
H = H.copy(); zone = (AX < 10.5) & (gY > 11) & (H > SHELF); H[zone] = SHELF; front = (AX < 4.9) & (gY > 11.9) & (gY < FY + .6) & (H > 16.0); H[front] = 16.0      # 얼굴 앞에는 선반 턱을 두지 않음(타이틀처럼 벽이 그대로 이어짐)
HK = .30; new = np.maximum(headH, earH); k_ = np.clip(.5 + .5 * (headH - earH) / HK, 0, 1); new = np.where((headH > 0) & (earH > 0), earH * (1 - k_) + headH * k_ + HK * k_ * (1 - k_), new); H = np.maximum(H, new).astype('f4')
FORE = ((gX / 3.05) ** 2 + ((gY - 16.35) / 3.0) ** 2); bare = (new > SHELF - .3) & (new >= H - .01) | front      # FORE < 1 = 이마의 풀 자리, bare = 풀이 저절로 덮이지 않는 바위
# ── 물: 웅덩이는 바닥이 받쳐 주는 곳(+30cm)까지만 두고, 폭포는 바위 앞면을 따라 다시 드리움 ──
WZ = np.full((nx, ny), -9.0, 'f4'); wp, wf, _ = G['Waterfall']; wn = np.cross(wp[wf[:, 1]] - wp[wf[:, 0]], wp[wf[:, 2]] - wp[wf[:, 0]]); flatw = (wn[:, 2] > .7 * np.linalg.norm(wn, axis=1)) & (np.ptp(wp[wf][:, :, 1], axis=1).clip(0) + np.ptp(wp[wf][:, :, 0], axis=1) > 0); tall = np.array([(abs(wp[:, 2] - z) < .15).sum() > 20 for z in wp[wf][:, :, 2].mean(1)]); raster(wp, wf[flatw & tall], None, WZ, None)
xx, yy = np.meshgrid(X0 + (np.arange(nx) + .5) * s, Y0 + (np.arange(ny) + .5) * s, indexing='ij'); WZ[((xx + .15) / 1.05) ** 2 + ((yy - 12.35) / .62) ** 2 < 1] = 11.42
for zz in np.unique(WZ[WZ > -5].round(2)): m = abs(WZ - zz) < .02; hold = distance_transform_edt(~((abs(H - zz) < .35) & (distance_transform_edt(~m) * s < .5))) * s; WZ[m & (hold > .22)] = -9
FALLS = [(-.62, .62, 12.5, 15.45, 11.42), (-.92, .02, 12.0, 11.42, 8.43), (-.02, .92, 9.2, 8.43, 5.55), (-1.0, .12, 7.6, 5.55, 2.95), (-.05, .95, 3.4, 2.95, 1.41)]      # (x 왼쪽, 오른쪽, 어림 y, 위, 아래)

# ── 윗면(누운 땅)과 그 가장자리 ──
Hs = gaussian_filter(H, 0.07 / s); gx, gy = np.gradient(Hs, s); flat = gaussian_filter((np.hypot(gx, gy) < 0.95).astype('f4'), 0.10 / s) > 0.5; flat &= (H > -0.6) & ~bare
def drop(m, a):
    L, n = label(m); c = np.bincount(L.ravel(), minlength=n + 1); bad = c * s * s < a; bad[0] = False; return m & ~bad[L]
flat = drop(flat, 0.35); flat = ~drop(~flat, 0.12)
def noise(w, seed, oct=2):      # 0~1, 물결 길이 w(m)
    o = np.zeros((nx, ny), 'f4'); A = 0
    for k in range(oct):
        ww = w / 2 ** k; r = np.random.RandomState(seed + k).rand(int(nx * s / ww) + 4, int(ny * s / ww) + 4); i, j = np.mgrid[0:nx, 0:ny]; o += map_coordinates(r, [i * s / ww + .5, j * s / ww + .5], order=3, mode='wrap').astype('f4') * .5 ** k; A += .5 ** k
    return np.clip(o / A, 0, 1)
D, (ii, jj) = distance_transform_edt(~flat, return_indices=True); D = (D * s).astype('f4'); Hn = H[ii, jj]            # 윗면 밖의 칸: 가장 가까운 윗면까지 거리와 그 높이
wall = Hn - Hs                                                                                                      # + = 떨어지는 쪽, - = 솟는 쪽
N1, N2 = noise(0.95, 3), noise(0.42, 11, 1); sand = np.clip((1.15 - Hn) / 0.35, 0, 1)
over = 0.19 + 0.13 * N1; over *= 1 - 0.45 * sand
deep = (0.24 + 0.62 * np.clip((N1 - .34) * 2.1, 0, 1) ** 1.2 + 0.16 * N2) * (1 - 0.55 * sand); deep = np.minimum(deep, 0.62 * np.maximum(wall, 0))
lip = (~flat) & (D < over) & (wall > 0.16) & (Hn > 0.25); r = np.clip(D / np.maximum(over, 1e-3), 0, 1); deep = deep * (0.35 + 0.65 * np.sqrt(np.clip(1 - r ** 2.2, 0, 1)))
lost = distance_transform_edt(~((~flat) & (D < 0.30) & (wall > 0.22))) * s; foot = distance_transform_edt(~((~flat) & (D < 0.30) & (wall < -0.25))) * s      # 떨어지는 가장자리까지 · 벽 밑까지
wet = np.minimum(FR, distance_transform_edt(WZ < -5) * s); puff = 0.085 * np.exp(-(np.maximum(lost - .12, 0) / 0.30) ** 2) * np.clip(wet / 0.7, 0, 1)      # 가장자리는 도톰하게(물길 옆은 빼고)
top = np.where(flat, H + puff + 0.012, np.where(lip, Hn + puff, -9)).astype('f4'); bot = np.where(flat, H - 0.34, np.where(lip, Hn - deep, 9)).astype('f4')
back = (~flat) & (D < 0.22) & (wall < -0.12); top[back] = Hn[back]; bot[back] = Hn[back] - 0.3      # 벽 밑: 덮개를 벽 속으로 조금 더 넣어 틈이 안 생기게
# 이마: 도톰한 풀 한 장이 앞으로 흘러내림
ang = np.arctan2(gY - 16.35, gX * 1.0); lob = .045 * np.sin(ang * 7 + 1) + .035 * np.sin(ang * 12 + 2); e = 1 - np.sqrt(FORE) + lob * .8; edge_ = np.clip(e * 2.9, 0, .30); on = (e > 0) & (earH < 20.05)
top[on] = (20.012 + dome(edge_, .22)[on]).astype('f4'); drip = 19.36 - .78 * (.5 + .5 * np.sin(gX * 3.1 + .7)) ** 1.6 - .16 * np.sin(gX * 5.3 + 2) + 0 * gY; bot[on] = np.where(H[on] > 19.5, H[on] - .30, np.maximum(H[on] - .15, drip[on])).astype('f4')
say('윗면', round(flat.mean(), 3), '덮개 끝', int(lip.sum()))

# ── 칸마다 찬 정도 → 둥글리기 → 겉면 ──
nX, nY, nZ = nx // 2, ny // 2, int((Z1 - Z0) / S); z = Z0 + (np.arange(nZ) + .5) * S
half = lambda a: a.reshape(nX, 2, nY, 2).transpose(0, 2, 1, 3).reshape(nX, nY, 4)
def fill(lo, hi):
    lo, hi = half(lo), half(hi); V = np.zeros((nX, nY, nZ), 'f4')
    for k in range(4): V += np.clip((np.minimum(hi[..., k, None], z + S / 2) - np.maximum(lo[..., k, None], z - S / 2)) / S, 0, 1).astype('f4') / 4
    return V
def shell(V, r, tris, name):
    A = gaussian_filter(V, r / S, truncate=3.0); v, f, _, _ = marching_cubes(A, 0.5); say(name, '겉면', len(f))
    me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.astype('f4').ravel()); me.loops.add(len(f) * 3); me.loops.foreach_set('vertex_index', f[:, ::-1].ravel().astype('i4')); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, len(f) * 3, 3, dtype='i4')); me.update(calc_edges=True)
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(f); bpy.ops.object.modifier_apply(modifier='d'); me = o.data
    v = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); f = np.empty(len(me.polygons) * 3, 'i4'); me.polygons.foreach_get('vertices', f); f = f.reshape(-1, 3); bpy.data.objects.remove(o)
    at = lambda B, q: map_coordinates(B, q.T, order=1, mode='nearest'); B = gaussian_filter(A, 0.8)
    def grad(q, e=.8): g = np.stack([at(B, q + d) - at(B, q - d) for d in np.eye(3) * e], -1); return -g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)
    n = grad(v); say(name, '줄인 뒤', len(f)); return A, v, f, n
bpy.ops.wm.read_factory_settings(use_empty=True)
rockV = fill(np.full((nx, ny), Z0 - 1, 'f4'), np.where(flat, H - 0.05, H)); lidV = fill(bot, top)
def vox(x0, x1, y0, y1, z0, z1):      # 부피의 한 구역 (자르기, 좌표)
    i0, i1, j0, j1, k0, k1 = [int((a - b) / S) for a, b in ((x0, X0), (x1, X0), (y0, Y0), (y1, Y0), (z0, Z0), (z1, Z0))]; sl = np.s_[i0:i1, j0:j1, k0:k1]; return sl, *np.meshgrid(X0 + (np.arange(i0, i1) + .5) * S, Y0 + (np.arange(j0, j1) + .5) * S, Z0 + (np.arange(k0, k1) + .5) * S, indexing='ij')
occ = lambda d: np.clip(.5 - d / S, 0, 1).astype('f4')                                                             # 거리 → 찬 정도
def arch(x, zz, gx=0.0):      # 눈 모양(아치)까지 거리(안쪽 -)
    a, c = EYE['w'] + gx, EYE['z'] + EYE['h'] - EYE['w'] * 1.08; up = np.hypot(x, (zz - c) / 1.08) - a; lo = np.maximum(np.abs(x) - a, EYE['z'] - gx - zz); return np.where(zz > c, up, lo)
for sg_ in (-1, 1):
    sl, x, y, q = vox(sg_ * EYE['x'] - 2.2, sg_ * EYE['x'] + 2.2, FY - 1.0, FY + 1.6, 15.9, 19.6); d = arch(x - sg_ * EYE['x'], q); V = rockV[sl]
    rim = np.hypot(d - .15, y - (FY - .02)) - .27; V = np.maximum(V, occ(rim)); V = np.minimum(V, 1 - occ(np.maximum(d + .06, y - (FY + 1.1)))); rockV[sl] = V; lidV[sl] *= 1 - occ(np.maximum(d - .45, np.abs(y - FY) - .9))
smax = lambda a, b, k: np.maximum(a, b) + np.maximum(k - np.abs(a - b), 0) ** 2 / (4 * k)
for sg_ in (-1, 1):      # 귀: 흰 덮개가 봉우리 모양을 따라 도톰하게 흘러내림
    sl, x, y, q = vox(sg_ * EAR['x'] - 3.6, sg_ * EAR['x'] + 3.6, EAR['y'] - 3.6, EAR['y'] + 3.6, 20.6, 25.1); dx, dy = x - sg_ * EAR['x'], y - EAR['y']; r_ = np.hypot(dx, dy); th = np.arctan2(dy, dx)
    lowz = 21.70 + .85 * (.5 + .5 * np.sin(th * 5 + sg_ * 1.3 + .8 * np.sin(th * 2))); side = (r_ - rz(q) - .30) * .94; d = smax(smax(side, q - 24.62, .75), (lowz - q) * .8, .30); lidV[sl] = np.maximum(lidV[sl], occ(np.maximum(d, rz(q) - .25 - r_)))
NOSE = [((-1.22, 12.2, 15.75), (1.42, 1.18, 1.15)), ((1.22, 12.2, 15.75), (1.42, 1.18, 1.15)), ((0, 11.95, 16.88), (1.0, 1.15, .76))]      # 볼 두 개 + 코 (가운데, 반지름)
watV = fill(np.where(WZ > -5, WZ - .30, 9).astype('f4'), np.where(WZ > -5, WZ, -9).astype('f4'))
solid = np.maximum(rockV, lidV)
for c_, r_ in NOSE: sl, x, y, q = vox(c_[0] - 1.6, c_[0] + 1.6, c_[1] - 1.4, c_[1] + 1.4, c_[2] - 1.4, c_[2] + 1.4); d = (np.sqrt(((x - c_[0]) / r_[0]) ** 2 + ((y - c_[1]) / r_[1]) ** 2 + ((q - c_[2]) / r_[2]) ** 2) - 1) * min(r_); solid[sl] = np.maximum(solid[sl], occ(d))
rk = shell(rockV, ROCK_R, TRIS[0], 'Rock'); del rockV; ld = shell(lidV, LID_R, TRIS[1], 'Lid'); del lidV; wt = shell(watV, .07, 5200, 'Water'); del watV
half3 = zoom(solid[:nX // 2 * 2, :nY // 2 * 2, :nZ // 2 * 2].reshape(nX // 2, 2, nY // 2, 2, nZ // 2, 2).mean((1, 3, 5)), 1); del solid
AO = [(d, gaussian_filter(half3, d * .8 / (2 * S))) for d in (0.22, 0.5, 1.1)]; say('가림')
def bake(v, n):
    a = np.ones(len(v))
    for (d, B), w in zip(AO, (0.95, 0.75, 0.55)): q = (v + n * d / S + .5) / 2 - .5; a *= 1 - w * np.clip(map_coordinates(B, q.T, order=1, mode='nearest') * 1.25 - .12, 0, 1)
    return np.clip(a, 0, 1)
world = lambda v: np.c_[X0 + (v[:, 0] + .5) * S, Y0 + (v[:, 1] + .5) * S, Z0 + (v[:, 2] + .5) * S]
def look2(A, p): return map_coordinates(A.astype('f4'), [(p[:, 0] - X0) / s - .5, (p[:, 1] - Y0) / s - .5], order=1, mode='nearest')
TILE = 9.0; tot = 0
for name, (_, v, f, n) in (('Rock', rk), ('Lid', ld), ('Water', wt)):
    p = world(v); ao = bake(v, n); c = np.c_[ao, np.exp(-look2(lost, p) / 0.42), np.exp(-look2(wet, p) / 1.6), np.exp(-look2(foot, p) / 0.35)]
    if name == 'Lid': c[:, 1] = np.where((p[:, 2] > 20.9) & (np.abs(p[:, 0]) < 9), 1.0, c[:, 1])      # 귀의 덮개는 통째로 흰색
    keep = p[f][:, :, 2].max(1) > -0.12; f = f[keep]; cen = p[f].mean(1); key = np.floor(cen[:, 0] / TILE).astype(int) * 1000 + np.floor(cen[:, 1] / TILE).astype(int)
    for k in np.unique(key):
        t = f[key == k]; u, t = np.unique(t, return_inverse=True); t = t.reshape(-1, 3); m = bpy.data.meshes.new('m'); m.from_pydata(p[u].tolist(), [], t.tolist()); m.polygons.foreach_set('use_smooth', np.ones(len(t), bool)); m.normals_split_custom_set_from_vertices(n[u].tolist())
        a = m.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', c[u].astype('f4').ravel()); m.color_attributes.active_color = a; o = bpy.data.objects.new(f'{name}_{k}', m); bpy.context.scene.collection.objects.link(o); tot += len(t)
foams = []
for q, (xa, xb, yf, zt, zb) in enumerate(FALLS):      # 폭포 한 줄기: 웅덩이 앞턱을 넘어 바위 앞면을 따라 내려오며 아래가 조금 넓어지고 가운데가 도톰함
    nu, nv = 15, 40; hs = gaussian_filter(H, .10 / s); ye = []
    for x in np.linspace(xa, xb, nu): i = int((x - X0) / s); j0, j1 = int((yf - .7 - Y0) / s), int((yf + 1.6 - Y0) / s); c = hs[i, j0:j1] > (zt + zb) / 2; ye.append(Y0 + (j0 + (np.argmax(c) if c.any() else int(.9 / s))) * s)
    ye = np.array(ye); ye = np.minimum(gaussian_filter(ye, 3, mode='nearest'), ye.min() + .25); P2, C2 = [], []; xc = (xa + xb) / 2; W = (xb - xa) / 2
    for v in np.linspace(0, 1, nv):
        for i, u in enumerate(np.linspace(-1, 1, nu)):
            dome = 1 - abs(u) ** 2.6; k = np.clip(v / .10, 0, 1); a = k * np.pi / 2; w = W * (.90 + .22 * v ** 1.6)
            y = ye[i] + .40 * (1 - np.sin(a)) - .10 - .11 * dome - .24 * v ** 1.8; z_ = (zt + .03 + .05 * dome - .16 * (1 - np.cos(a))) if v < .10 else zt - .13 + .05 * dome - (v - .10) / .90 * (zt - zb - .13)
            P2.append((xc + u * w, y, z_)); C2.append((v, abs(u), 0, 1))
    F2 = [t for r in range(nv - 1) for c in range(nu - 1) for t in ((r * nu + c, (r + 1) * nu + c, r * nu + c + 1), (r * nu + c + 1, (r + 1) * nu + c, (r + 1) * nu + c + 1))]
    m = bpy.data.meshes.new('m'); m.from_pydata(P2, [], F2); m.polygons.foreach_set('use_smooth', np.ones(len(F2), bool)); a = m.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.array(C2, 'f4').ravel()); m.color_attributes.active_color = a; o = bpy.data.objects.new(f'Fall_{q}', m); bpy.context.scene.collection.objects.link(o)
    foams.append([round(xc, 2), round(float(ye.mean()) - .46, 2), zb, round(W * 1.1, 2)])
def mesh(name, v, f, col, smooth=True):
    m = bpy.data.meshes.new(name); m.from_pydata(np.asarray(v).tolist(), [], np.asarray(f).tolist()); m.polygons.foreach_set('use_smooth', np.full(len(m.polygons), smooth)); a = m.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.asarray(col, 'f4').ravel()); m.color_attributes.active_color = a; bpy.context.scene.collection.objects.link(bpy.data.objects.new(name, m))
for sg_ in (-1, 1):      # 눈 속: 어두운 판 한 장(동굴 안쪽에 묻힘)
    a = np.linspace(0, np.pi, 25); w_ = EYE['w'] + .22; c = EYE['z'] + EYE['h'] - EYE['w'] * 1.08; P2 = np.r_[[(-w_, EYE['z'] - .25)], np.c_[-w_ * np.cos(a), c + 1.08 * w_ * np.sin(a)], [(w_, EYE['z'] - .25)], [(0, c)]]; k = len(P2) - 1
    mesh('Eye', np.c_[P2[:, 0] + sg_ * EYE['x'], np.full(len(P2), FY + .40), P2[:, 1]], [(k, (q + 1) % k, q) for q in range(k)], np.ones((len(P2), 4)))
U_, V_ = 40, 26; sph = np.array([(np.sin(b) * np.cos(a), np.sin(b) * np.sin(a), np.cos(b)) for b in np.linspace(0, np.pi, V_) for a in np.arange(U_) / U_ * 2 * np.pi]); sf = [t for b in range(V_ - 1) for a in range(U_) for t in ((b * U_ + a, (b + 1) * U_ + a, (b + 1) * U_ + (a + 1) % U_), (b * U_ + a, (b + 1) * U_ + (a + 1) % U_, b * U_ + (a + 1) % U_))]
for c_, r_ in NOSE:      # 볼과 코: 조금 네모진 베개
    q = np.sign(sph) * np.abs(sph) ** .92; v = q * r_ + c_; n = sph / np.array(r_); n /= np.linalg.norm(n, axis=1, keepdims=True); ao = bake(np.c_[(v[:, 0] - X0) / S - .5, (v[:, 1] - Y0) / S - .5, (v[:, 2] - Z0) / S - .5], n); mesh('Nose', v, sf, np.c_[ao, ao, ao, ao])
say('조각', len(bpy.data.objects), '삼각형', tot)
bpy.ops.export_scene.gltf(filepath=os.environ.get('RAW', '/tmp/land-raw.glb'), export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_materials='NONE', export_normals=True)
# ── 심을 자리: 윗면 가운데 평평한 곳. 큰 것은 벽 밑(뒤쪽)에, 알갱이 풀은 가장자리에 ──
Rn = np.random.RandomState(12); L, nL = label(flat); size = np.bincount(L.ravel()) * s * s; out = []; used = []; edge = np.minimum(lost, distance_transform_edt(flat) * s); sm = gaussian_filter(np.hypot(gx, gy), .12 / s)
I, J = np.nonzero(flat & (edge > .10) & (sm < .35) & (wet > .35) & (H > .30)); ok = lambda x, y, r: all((x - a) ** 2 + (y - b) ** 2 > (r + q) ** 2 for a, b, q in used)
def sow(kinds, n, r, test, sc=(.85, 1.15), gap=1.0):
    k = 0
    for t in Rn.permutation(len(I))[:n * 400]:
        i, j = I[t], J[t]
        if not test(i, j): continue
        x, y = X0 + (i + .5) * s, Y0 + (j + .5) * s
        if not ok(x, y, r * gap): continue
        q = Rn.uniform(*sc); used.append((x, y, r * q)); out.append([kinds[Rn.randint(len(kinds))], round(x, 2), round(y, 2), round(float(H[i, j]), 2), round(Rn.uniform(0, 6.28), 2), round(q, 2)]); k += 1
        if k >= n: break
    say(kinds[0], k)
OUT = os.environ.get('OUT', os.path.join(ROOT, 'public', 'board')); J0 = json.load(open(os.path.join(ROOT, 'public', 'board', 'land-props.json')))
if os.environ.get('SOW'):      # 처음부터 다시 심을 때만
    hi = lambda i, j: H[i, j]; g = lambda i, j: H[i, j] > 1.35; dist = distance_transform_edt(flat) * s
    sow(['TreeRose', 'TreeLemon', 'TreeMint', 'PineTeal', 'PineMint', 'PineTeal'], 120, .52, lambda i, j: g(i, j) and dist[i, j] > .55 and hi(i, j) < 17 and (foot[i, j] < 1.4 or abs(X0 + i * s) > 13))
    sow(['TreeRose', 'TreeLemon'], 12, .52, lambda i, j: hi(i, j) >= 17 and hi(i, j) < 21 and dist[i, j] > .55)
    sow(['RockCream', 'RockSmall', 'Snail', 'RockSmall'], 60, .34, lambda i, j: dist[i, j] > .4 and hi(i, j) > .4, (.6, 1.05))
    sow(['BushMint', 'BushLime', 'BushRose', 'BushMint'], 150, .30, lambda i, j: g(i, j) and dist[i, j] > .32 and foot[i, j] < .9, (.7, 1.15))
    sow(['GrainBlue', 'GrainPink', 'GrainBlue'], 170, .16, lambda i, j: lost[i, j] < .75 and dist[i, j] > .2 and hi(i, j) > .6, (.9, 1.5))
    sow(['TuftS1', 'TuftS2', 'TuftS1', 'FlowerS1', 'FlowerS2', 'FlowerS3'], 900, .10, lambda i, j: g(i, j) and hi(i, j) < 17.5 and dist[i, j] > .15, (.9, 1.5))
    sow(['FlowerS1', 'FlowerS3', 'GrainPink'], 90, .10, lambda i, j: hi(i, j) >= 17.5, (.9, 1.5))
else:      # 있던 나무·덤불·꽃은 그대로 두고, 땅이 바뀐 자리의 것만 뺌
    T_ = top.copy(); T_[T_ < -5] = H[T_ < -5]; near = lambda x, y: T_[int((x - X0) / s), int((y - Y0) / s)]
    face = lambda x, y: abs(x) < 4.9 and y < 13.6
    for q in J0['props']:
        if q[3] < SHELF - .4 or (abs(near(q[1], q[2]) - q[3]) < .10 and not face(q[1], q[2])): out.append(q)
    say('그대로 둔 것', len(out), '뺀 것', len(J0['props']) - len(out))
ears = [[-EAR['x'], EAR['y'], 24.62], [EAR['x'], EAR['y'], 24.62]]
walls = [q for q in J0.get('walls', []) if not (q[3] > SHELF - .2 and abs(q[1]) < 9.3) and not (abs(q[1]) < 5.4 and q[3] > 14.0)]      # 벽의 턱과 덩굴: 얼굴과 귀에는 안 붙임
json.dump(dict(ears=ears, foams=foams, props=out, walls=walls), open(os.path.join(OUT, 'land-props.json'), 'w'), separators=(',', ':')); say('벽 장식', len(walls), '/', len(J0.get('walls', [])))
np.savez_compressed('/tmp/land-map.npz', H=H, flat=flat, lost=lost.astype('f4'), foot=foot.astype('f4'), wet=wet.astype('f4'), x0=X0, y0=Y0, s=s); say('끝')
