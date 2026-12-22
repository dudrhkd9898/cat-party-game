# 이정표(2026-12-23): 통통한 화살표 둘(운과 안전 = 네잎클로버 / 실력과 위험 = 발톱 자국) + 굵은 기둥 + 부푼 받침.
# 기준 = 파스텔 구름 섬 영상: 부푼 덩어리, 물건마다 진한 단색 하나, 짙은 색으로 파인 홈.
# 거리 함수로 덩어리를 녹여 붙인 뒤 겉면을 뽑음(모서리가 저절로 둥글다). 실행: python3 make_sign.py → public/sign/sign.glb, art/sign/sign.blend
import os, numpy as np, bpy
from skimage.measure import marching_cubes
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
def lin(h): c = np.array([int(h[i:i+2], 16) for i in (1, 3, 5)]) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def seg(px, pz, a, b):
    d = np.subtract(b, a); t = np.clip(((px - a[0]) * d[0] + (pz - a[1]) * d[1]) / (d @ d), 0, 1); return np.hypot(px - a[0] - t * d[0], pz - a[1] - t * d[1])
def poly(px, pz, P):
    d = np.full(px.shape, 9.); s = np.ones(px.shape)
    for i in range(len(P)):
        a, b = P[i], P[i - 1]; d = np.minimum(d, seg(px, pz, a, b))
        c1, c2, c3 = pz >= a[1], pz < b[1], (b[0]-a[0]) * (pz-a[1]) > (b[1]-a[1]) * (px-a[0]); f = (c1 & c2 & c3) | (~c1 & ~c2 & ~c3); s = np.where(f, -s, s)
    return d * s
def grid(lo, hi, h): ax = [np.arange(l, u, h) for l, u in zip(lo, hi)]; return np.meshgrid(*ax, indexing='ij')
def surf(F, lo, h): v, f, n, _ = marching_cubes(F, 0, spacing=(h,) * 3); return v + lo, f

# 화살표: x = 가리키는 쪽, z = 위, y = 두께. 기둥은 x 0 을 지나감
ARROW = [(-.27, -.135), (.24, -.135), (.24, -.25), (.66, 0), (.24, .25), (.24, .135), (-.27, .135)]
def arrow_d2(x, z, risk):
    d = poly(x, z, ARROW) - .055                                  # 바깥으로 둥글게 키움
    if risk:                                                       # 위험: 꼬리 쪽에 짧고 뭉툭한 가시(영상의 둥근 뿔)
        for a, b in (((-.27, .12), (-.44, .23)), ((-.30, 0), (-.50, 0)), ((-.27, -.12), (-.44, -.23))):
            t = np.clip(((x-a[0])*(b[0]-a[0]) + (z-a[1])*(b[1]-a[1])) / ((b[0]-a[0])**2 + (b[1]-a[1])**2), 0, 1)
            d = smin(d, seg(x, z, a, b) - (.075 - .05 * t), .03)
    else: d = smin(d, np.hypot(x + .29, z) - .205, .05)            # 안전: 꼬리가 동글동글
    return d
def icon(x, z, risk):
    if risk: return np.minimum.reduce([seg(x, z, (.10 + k, -.115), (.17 + k, .115)) - (.024 - .010 * np.abs(z) / .115) for k in (.0, .10, .20)])
    leaf = []                                                      # 잎 넷: 하트 모양(끝이 갈라짐)이 가운데서 만남
    for k in range(4):
        a = np.pi / 4 + k * np.pi / 2; u = (x - .245) * np.cos(a) + (z - .015) * np.sin(a); w = np.abs(-(x - .245) * np.sin(a) + (z - .015) * np.cos(a))
        leaf.append(smin(np.hypot(u - .078, w - .026) - .037, seg(u, w, (.012, 0), (.065, .010)) - .016, .02))
    return np.minimum(np.minimum.reduce(leaf), seg(x, z, (.245, 0), (.275, -.135)) - .013)
def arrow(risk, h=.0075):
    lo, hi = (-.60, -.17, -.36), (.80, .17, .36); x, y, z = grid(lo, hi, h)
    d2 = arrow_d2(x, z, risk); inside = np.clip(-d2, 0, .15) / .15
    half = .045 + .070 * np.sqrt(1 - (1 - inside) ** 2)            # 가운데로 갈수록 부푸는 두께
    d = np.maximum(d2, np.abs(y) - half); q = .035
    d = np.where((d2 > -q) & (np.abs(y) - half > -q), np.hypot(np.maximum(d2 + q, 0), np.maximum(np.abs(y) - half + q, 0)) - q, d)
    ic = icon(x, z, risk); d = np.maximum(d, -np.maximum(ic, half - .024 - np.abs(y)) )
    v, f = surf(d, lo, h)
    a, b = (lin('#ff5f86'), lin('#8c1748')) if risk else (lin('#3fd6b0'), lin('#0d6f69'))
    k = sm(.006, -.006, icon(v[:, 0], v[:, 2], risk)); return v, f, a * (1 - k)[:, None] + b * k[:, None]
def base(h=.0085):
    lo, hi = (-.50, -.50, -.10), (.50, .50, 2.06); x, y, z = grid(lo, hi, h); r = np.hypot(x, y); th = np.arctan2(y, x)
    R = .36 + .035 * np.sin(th * 3 + .6) + .02 * np.sin(th * 5 + 2)
    mound = (np.sqrt((r / R) ** 2 + ((z - .0) / .13) ** 2) - 1) * .11
    disc = np.hypot(np.maximum(r - .20, 0), np.maximum(np.abs(z - .135) - .012, 0)) - .028
    bend = .02 * np.sin(z * 2.6); rp = np.hypot(x - bend * sm(.2, .6, z) * sm(1.0, .7, z), y)
    rad = .098 - .030 * sm(.15, .75, z) + .006 * np.sin(z * 21)     # 아래가 굵고 살짝 우글한 기둥
    post = np.maximum(rp - rad, np.abs(z - .95) - .85); collar = 9.
    for c in (.62, 1.21, 1.80): collar = np.minimum(collar, np.hypot(np.maximum(r - .075, 0), np.maximum(np.abs(z - c) - .012, 0)) - .022)
    ball = np.sqrt(x**2 + y**2 + ((z - 1.90) / .92) ** 2) - .105
    ears = np.minimum(*[np.sqrt((x - s * .068) ** 2 + (y * 1.3) ** 2 + ((z - 1.985) * .8) ** 2) - .036 for s in (-1, 1)])
    head = smin(ball, ears, .035)
    d = smin(smin(smin(mound, disc, .012), post, .03), smin(collar, head, .012), .012); v, f = surf(d, lo, h)
    X, Y, Z = v.T; rr = np.hypot(X, Y); w = Z + .02 * np.sin(np.arctan2(Y, X) * 2 + Z * 5)
    col = np.tile(lin('#7a58a6'), (len(v), 1)); s = sm(.35, .5, np.abs(((w * 7.5) % 1) - .5) * 1.05); col = col * (1 - .22 * s[:, None])   # 보라 기둥 + 지층 줄
    k = sm(.165, .158, Z)[:, None]; col = col * (1 - k) + lin('#5f7683') * k
    k = np.clip(sm(.100, .092, Z) + sm(.235, .245, rr) * (Z < .3), 0, 1)[:, None]; col = col * (1 - k) + lin('#fff3e4') * k
    k = np.max([sm(.040, .034, np.abs(Z - c)) * sm(.066, .072, rr) for c in (.62, 1.21, 1.80)] + [sm(1.80, 1.812, Z)], 0)[:, None]; col = col * (1 - k) + lin('#ffd24a') * k
    return v, f, col

bpy.ops.wm.read_factory_settings(use_empty=True); obs = {}
for name, (v, f, c) in {'Base': base(), 'Safe': arrow(False), 'Risk': arrow(True)}.items():
    me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], f.tolist()); a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.c_[c, np.ones(len(c))].ravel()); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); obs[name] = o
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    m = o.modifiers.new('s', 'SMOOTH'); m.iterations = 3; m.factor = .5; bpy.ops.object.modifier_apply(modifier='s')
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = .32; bpy.ops.object.modifier_apply(modifier='d')
    for p in o.data.polygons: p.use_smooth = True
    print(name, len(o.data.vertices), len(o.data.polygons))
os.makedirs(os.path.join(ROOT, '..', 'art', 'sign'), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, 'public', 'sign', 'sign.glb'), export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_materials='NONE')
obs['Safe'].location.z = 1.505; obs['Risk'].location.z = .915; obs['Risk'].rotation_euler.z = np.pi
mt = bpy.data.materials.new('clay'); mt.use_nodes = True; n = mt.node_tree.nodes.new('ShaderNodeVertexColor'); n.layer_name = 'Col'; mt.node_tree.links.new(n.outputs[0], mt.node_tree.nodes['Principled BSDF'].inputs[0])
for o in obs.values(): o.data.materials.append(mt)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, '..', 'art', 'sign', 'sign.blend'), compress=True)
