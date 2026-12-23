# 발판 두 가지 비교(2026-12-23): 나무 = 둥근 꿀색 판 + 방석 + 보라 받침 / 버섯 = 귀 달린 갓 + 크림색 대 + 이끼
# 이정표(tools/sign/make_sign.py)와 같은 방법: 거리 함수로 녹여 붙이고 겉면을 뽑음. 실행: python3 make_foothold.py → public/foothold/foothold.glb, art/foothold/foothold.blend
# 좌표: 벽 = y 0, 벽에서 나오는 쪽 = -y, 서는 높이 = z 0 (게임에서는 앞 = +z, 위 = +y). 흰색으로 둔 부품(Cushion·Cap)은 게임에서 칸 종류 색을 곱함
import os, numpy as np, bpy
from skimage.measure import marching_cubes
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
def lin(h): c = np.array([int(h[i:i+2], 16) for i in (1, 3, 5)]) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def rbox(p, h, r): q = [np.abs(a) - (b - r) for a, b in zip(p, h)]; return np.sqrt(sum(np.maximum(a, 0) ** 2 for a in q)) + np.minimum(np.maximum.reduce(q), 0) - r
def ext(d2, dz, r): a, b = d2 + r, dz + r; return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - r   # 윤곽 × 두께, 모서리 둥글게
def cap3(p, a, b, ra, rb): d = np.subtract(b, a); q = [u - v for u, v in zip(p, a)]; t = np.clip(sum(u * v for u, v in zip(q, d)) / (d @ d), 0, 1); return np.sqrt(sum((u - t * v) ** 2 for u, v in zip(q, d))) - (ra + (rb - ra) * t)
def seg(px, pz, a, b): d = np.subtract(b, a); t = np.clip(((px - a[0]) * d[0] + (pz - a[1]) * d[1]) / (d @ d), 0, 1); return np.hypot(px - a[0] - t * d[0], pz - a[1] - t * d[1])
def ear(x, y, z, cx, cy, cz, w, t, up, out):                       # 둥근 세모 귀: 밑변 가운데(cx, cz), 반 너비 w, 높이 up, 바깥으로 out 만큼 기욺
    s = np.sign(cx); u = (x - cx) * s; k = np.clip((z - cz) / up, 0, 1); return np.maximum(np.hypot(np.maximum(np.abs(u - out * k) - w * (1 - k) * .85, 0), np.maximum(np.maximum(cz - z, z - cz - up), 0)) - .016, 0) * 1.0 + np.maximum(np.abs(y - cy) - t * (1 - .45 * k), 0) * .9 - .008
def grid(lo, hi, h): return np.meshgrid(*[np.arange(l, u, h) for l, u in zip(lo, hi)], indexing='ij')
def surf(F, lo, h): v, f, n, _ = marching_cubes(F, 0, spacing=(h,) * 3); return v + lo, f
def flat(v, c): return np.tile(lin(c), (len(v), 1))
def mix(a, b, k): return a * (1 - k[:, None]) + b * k[:, None]
H = .0075

# ---- 나무 ----
WOOD = {'Wide': (.31, .44), 'Small': (.235, .38)}                  # 반 너비 · 나온 길이(m)
ZT, TH = -.050, .034                                               # 판 윗면 높이 · 반 두께
def plank(w, L, disc=False):                                       # 통통한 널 석 장을 나란히 붙인 선반(앞이 둥긂). disc = 땅에 놓는 둥근 것(가운데 = 원점)
    lo, hi = (-w - .04, -L - .06, -.16), (w + .04, L + .06 if disc else .16, .0); x, y, z = grid(lo, hi, H); zc = ZT - TH; Y0 = y if disc else np.minimum(y, 0)
    shape = lambda k: ((np.abs(x) / w) ** 2.7 + (np.abs(Y0) / (L + k)) ** 2.7) ** (1 / 2.7) - 1; ds = []
    for i, k in ((-1, -.012), (0, .010), (1, -.004)):
        ds.append(ext(smax(np.maximum(shape(k) * min(w, L) * .92, y - .13 if not disc else -9.), np.abs(x - i * w * .66) - w * .327, .030), np.abs(z - zc - .003 * i) - TH, .026))
    d = np.minimum.reduce(ds); side = np.argmin(ds, 0)
    g = np.minimum.reduce([np.maximum(np.abs(z - zc - o - .006 * np.sin(x * 24 + q)) - .0035, np.abs(x - m * w) - n * w) for o, q, m, n in ((.006, 0, -.64, .10), (-.004, 1, -.02, .17), (-.006, 2, .65, .12))]   # 앞면 결
        + [np.maximum(np.abs(x - w * m - .007 * np.sin(y * 19 + q)) - .0035, np.abs(y + L * c_) - L * n) for m, q, c_, n in ((-.78, 0, .50, .14), (.80, 2, .42, .16))])
    v, f = surf(np.maximum(d, -np.maximum(g, -d - .007)), lo, H); I = tuple(np.clip(np.rint((v - lo) / H).astype(int).T, 0, np.array(d.shape)[:, None] - 1)); Z = v[:, 2]
    c = np.array([lin(h) for h in ('#e3a75c', '#efba70', '#d99a50')])[side[I]]; c = mix(c, lin('#a9682f'), sm(ZT - .02, ZT - .075, Z) * .75)
    return v, f, mix(c, lin('#b87a3c'), sm(.004, -.002, g[I]) * sm(-.022, -.012, d[I]))
def cushion(w, L):                                                 # 둥근 방석(테두리 파이핑, 가운데 단추 자리)
    a, b, cy = (.182, .152) if w > .3 else (.146, .126), 0, -(L / 2 + .012); rx, ry = a; lo, hi = (-rx - .04, cy - ry - .04, -.10), (rx + .04, cy + ry + .04, .03); h = .006; x, y, z = grid(lo, hi, h)
    d2 = (np.hypot(x / rx, (y - cy) / ry) - 1) * ry; i = np.clip(-d2 / .085, 0, 1); half = .012 + .022 * np.sqrt(1 - (1 - i) ** 2) - .010 * np.exp(-(np.hypot(x, y - cy) / .030) ** 2); zc = -.034
    d = smin(np.maximum(d2, np.abs(z - zc) - half), np.hypot(d2 + .002, z - zc) - .0135, .006); v, f = surf(d, lo, h); X, Y, Z = v.T
    return v, f, mix(flat(v, '#ffffff'), lin('#dcb9a4'), sm(.017, .010, np.abs((np.hypot(X / rx, (Y - cy) / ry) - 1) * ry + .002)))
def mount(w):                                                      # 벽에 붙은 고양이 얼굴 모양 등판 + 아래 받침 둘 / 받침 끝의 금색 구슬
    lo, hi = (-w - .06, -.26, -.33), (w + .06, .16, .27); x, y, z = grid(lo, hi, H); q = w * .80
    d = ext(rbox((x, z - .010), (q, .125), .105), np.abs(y - .05) - .085, .032)
    for s in (-1, 1): d = smin(d, ear(x, y, z, s * q * .62, .065, .105, .070, .036, .085, .018), .030)
    for s in (-1, 1): d = smin(d, cap3((x, y, z), (s * w * .50, .14, -.275), (s * w * .50, -.185, -.150), .040, .034), .035)
    a = surf(d, lo, H); e = np.minimum.reduce([np.sqrt((x - s * w * .50) ** 2 + (y + .195) ** 2 + (z + .160) ** 2) - .034 for s in (-1, 1)]); b = surf(e, lo, H)
    return (*a, np.ones((len(a[0]), 3))), (*b, flat(b[0], '#ffd24a'))
def post():                                                        # 땅에 놓이는 발판의 굵은 기둥(판과 함께 움직임) + 땅에 남는 부푼 받침
    lo, hi = (-.27, -.27, -.62), (.27, .27, -.08); x, y, z = grid(lo, hi, H); r = np.hypot(x, y); p = np.maximum(r - (.088 + .030 * sm(-.20, -.10, z) + .004 * np.sin(z * 30)), np.abs(z + .36) - .24)
    ring = np.hypot(np.maximum(r - .094, 0), np.maximum(np.abs(z + .185) - .010, 0)) - .020; d = smin(p, ring, .008); v, f = surf(d, lo, H); X, Y, Z = v.T
    c = mix(flat(v, '#7a58a6'), lin('#ffd24a'), sm(.034, .028, np.abs(Z + .185)) * sm(.094, .100, np.hypot(X, Y))); th = np.arctan2(y, x); R = .185 + .016 * np.sin(th * 3 + .6) + .010 * np.sin(th * 5 + 2)
    m = (np.sqrt((r / R) ** 2 + ((z + .385) / .075) ** 2) - 1) * .065; m = smax(m, .118 - r, .02); b = surf(m, lo, H); return (v, f, c), (*b, flat(b[0], '#fff3e4'))

# ---- 버섯 ----
MUSH = {'Wide': (.31, .44), 'Small': (.235, .38)}
def capm(w, L):
    cy, ry = -(L / 2 + .005), L / 2 - .002; lo, hi = (-w - .05, cy - ry - .05, -.20), (w + .05, cy + ry + .05, .10); x, y, z = grid(lo, hi, H); r = np.hypot(x / w, (y - cy) / ry)
    d = (np.sqrt(r ** 2 + ((z + .145) / .165) ** 2) - 1) * .145; d = smax(d, z + .002, .055); d = smax(d, -.142 + .035 * (1 - r ** 2) - z, .045)
    for s in (-1, 1): d = smin(d, ear(x, y, z, s * w * .56, cy + .030, -.040, .074, .036, .088, .012), .040)
    dots = np.minimum.reduce([np.sqrt((x - a * w) ** 2 + (y - cy - b * ry) ** 2 + (z - c) ** 2) - q for a, b, c, q in ((-.30, -.80, -.060, .042), (.24, -.88, -.082, .032), (.66, -.60, -.070, .040), (-.76, -.50, -.080, .030), (-.02, -.58, -.022, .022), (.02, .62, -.02, .035))])
    v, f = surf(d - .007 * sm(.006, -.008, dots), lo, H); at = dots[tuple(np.clip(np.rint((v - lo) / H).astype(int).T, 0, np.array(dots.shape)[:, None] - 1))]
    c = mix(np.full((len(v), 3), .70), np.ones(3), sm(.004, -.003, at)); return v, f, c
def stem(w, L, ground):
    cy, ry = -(L / 2 + .005), L / 2 - .002; lo, hi = (-w - .02, cy - ry - .02, -.62 if ground else -.40), (w + .02, .16, -.05); x, y, z = grid(lo, hi, H); r = np.hypot(x / w, (y - cy) / ry); a = np.arctan2((y - cy) / ry, x / w)
    dish = np.maximum((r - .86) * ry * .9, np.abs(z + .118 - .030 * (1 - r ** 2)) - .016 + .004 * np.cos(a * 26) * sm(.25, .5, r)) - .006; P = (x, y, z); k = w / .31
    s = cap3(P, (0, cy, -.56), (0, cy, -.10), .098 * k, .070 * k) if ground else smin(cap3(P, (0, .12, -.265), (0, -.07, -.262), .092 * k, .084 * k), cap3(P, (0, -.07, -.262), (0, cy, -.11), .084 * k, .072 * k), .02)
    v, f = surf(smin(dish, s, .04), lo, H); X, Y, Z = v.T; return v, f, mix(flat(v, '#fff0d9'), lin('#eebf94'), sm(-.24, -.13, Z) * .55)
def moss(a, b, c, t, seed, zg=False):                              # 우글우글한 이끼 덩어리(벽: 가운데 높이 c / 땅: 바닥 높이 c)
    if zg: lo, hi = (-a - .06, -b - .06, c - .05), (a + .06, b + .06, c + t + .04); x, y, z = grid(lo, hi, H); u, v_, n = x, y, z - c
    else: lo, hi = (-a - .06, -t - .05, c - b - .06), (a + .06, .15, c + b + .06); x, y, z = grid(lo, hi, H); u, v_, n = x, z - c, np.minimum(y, 0)
    th = np.arctan2(v_ / b, u / a); k = 1 + .09 * np.sin(th * 5 + seed) + .06 * np.sin(th * 8 + seed * 2); bump = 1 + .13 * np.sin(u * 34 + seed) * np.sin(v_ * 38 + seed)
    d = (np.sqrt((np.hypot(u / a, v_ / b) / k) ** 2 + (n / (t * bump)) ** 2) - 1) * min(t, b) * .8
    v, f = surf(d, lo, H); X, Y, Z = v.T; k = sm(-.2, .9, np.sin(X * 31 + seed) * np.sin((Y + Z) * 27)); return v, f, mix(flat(v, '#8db843'), lin('#6f9c37'), k)

P = {}
for n, (w, L) in WOOD.items(): P[n + 'Plank'] = (*plank(w, L), 3000); P[n + 'Cushion'] = (*cushion(w, L), 1100); m, b = mount(w); P[n + 'Mount'] = (*m, 1700); P[n + 'Band'] = (*b, 700)
P['PlankG'] = (*plank(.29, .25, True), 3000); p, b = post(); P['Post'] = (*p, 900); P['Foot'] = (*b, 700)
for n, (w, L) in MUSH.items():
    P[n + 'Cap'] = (*capm(w, L), 2400); P[n + 'Stem'] = (*stem(w, L, False), 1300); P[n + 'Moss'] = (*moss(w * .80, .150, -.245, .066, 1.3 if n == 'Wide' else 4.1), 1300)
P['StemG'] = (*stem(*MUSH['Wide'], True), 1300); P['MossG'] = (*moss(.20, .18, -.40, .085, 2.2, True), 900)
bpy.ops.wm.read_factory_settings(use_empty=True); obs = {}
for name, (v, f, c, want) in P.items():
    me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], f.tolist()); a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.c_[np.clip(c, 0, 1), np.ones(len(c))].ravel()); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); obs[name] = o
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    m = o.modifiers.new('s', 'SMOOTH'); m.iterations = 2; m.factor = .5; bpy.ops.object.modifier_apply(modifier='s')
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, want / len(f)); bpy.ops.object.modifier_apply(modifier='d')
    for p in o.data.polygons: p.use_smooth = True
    print(name, len(f), '->', len(o.data.polygons))
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, 'public', 'foothold', 'foothold.glb'), export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_materials='NONE')
mt = bpy.data.materials.new('clay'); mt.use_nodes = True; n = mt.node_tree.nodes.new('ShaderNodeVertexColor'); n.layer_name = 'Col'; mt.node_tree.links.new(n.outputs[0], mt.node_tree.nodes['Principled BSDF'].inputs[0])
for k, o in obs.items():
    o.data.materials.append(mt); mush = any(s in k for s in ('Cap', 'Stem', 'Moss')); o.location.x = (2 if k in ('Post', 'Foot', 'PlankG', 'StemG', 'MossG') else 1 if k.startswith('Small') else 0) * .9; o.location.z = -.8 * mush
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, '..', 'art', 'foothold', 'foothold.blend'), compress=True)
