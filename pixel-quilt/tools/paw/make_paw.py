# 고양이 발 발판(2026-12-23): 벽 구멍에서 쑥 나온 통통한 고양이 발(손바닥이 위). 넓은 것 Wide · 좁은 것 Small
# 이정표(tools/sign/make_sign.py)와 같은 방법: 거리 함수로 녹여 붙이고 겉면을 뽑음. 실행: python3 make_paw.py → public/paw/paw.glb, art/paw/paw.blend
# 좌표: 벽 = y 0, 벽에서 나오는 쪽 = -y, 서는 높이 = z 0 (게임에서는 앞 = +z, 위 = +y)
import os, numpy as np, bpy
from skimage.measure import marching_cubes
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
def lin(h): c = np.array([int(h[i:i+2], 16) for i in (1, 3, 5)]) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def ell(x, y, cx, cy, rx, ry): u, v = (x - cx) / rx, (y - cy) / ry; return (np.sqrt(u * u + v * v) - 1) * min(rx, ry)
def rbox(p, h, r): q = [np.abs(a) - (b - r) for a, b in zip(p, h)]; return np.sqrt(sum(np.maximum(a, 0) ** 2 for a in q)) + np.minimum(np.maximum.reduce(q), 0) - r
def grid(lo, hi, h): return np.meshgrid(*[np.arange(l, u, h) for l, u in zip(lo, hi)], indexing='ij')
def surf(F, lo, h): v, f, n, _ = marching_cubes(F, 0, spacing=(h,) * 3); return v + lo, f

SIZE = {'Wide': (.28, .44), 'Small': (.20, .37)}                   # 반 너비 · 나온 길이(m)
ZC = -.088                                                         # 발 두께의 가운데 높이
def toes(w, L): return [(k * w * .50, -(L - (.105 if abs(k) > 1 else .080)), w * .285, k) for k in (-1.42, -.48, .48, 1.42)]
def pads(x, y, w, L):                                              # 위에서 본 젤리: 큰 것(세 갈래로 둥근) + 발가락마다 하나
    c = -(L - .27); big = smin(smin(ell(x, y, 0, c - .018, w * .34, .078), ell(x, y, -w * .33, c + .045, w * .27, .068), .035), ell(x, y, w * .33, c + .045, w * .27, .068), .035)
    return big
def beans(x, y, z, w, L):                                          # 발가락 젤리: 윗면에서 앞쪽 끝까지 감싸는 달걀 모양
    return np.minimum.reduce([(np.sqrt(((x - a) / (r * .74)) ** 2 + ((y - b + .062) / .078) ** 2 + ((z - ZC - .036) / .074) ** 2) - 1) * min(r * .74, .07) for a, b, r, _ in toes(w, L)])
def body(w, L, h=.0065):
    lo, hi = (-w - .12, -L - .08, -.24), (w + .12, .36, .06); x, y, z = grid(lo, hi, h)
    arm = rbox((x, y - (.34 - (L - .14)) / 2, z - ZC), (w * .90, (.34 + L - .14) / 2, .080), .075)
    d = arm
    t = np.minimum.reduce([(np.sqrt(((x - a) / r) ** 2 + ((y - b) / .115) ** 2 + ((z - ZC + .004) / .100) ** 2) - 1) * min(r, .1) for a, b, r, _ in toes(w, L)])
    d = smin(d, t, .022); d = smax(d, z + .004, .035)               # 윗면은 서기 좋게 평평
    p = pads(x, y, w, L); d = smin(smin(d, np.maximum(p + .008, np.abs(z + .012) - .022), .012), beans(x, y, z, w, L) + .002, .008)   # 젤리가 살짝 부풂
    v, f = surf(d, lo, h); X, Y, Z = v.T; big = np.where(Z > -.036, pads(X, Y, w, L), 1); pd = np.minimum(big, beans(X, Y, Z, w, L)); k = sm(.005, -.002, pd)[:, None]
    col = np.tile(lin('#fff0d9'), (len(v), 1)); s = sm(-.05, -.17, Z)[:, None]; col = col * (1 - s * .45) + lin('#f3cfa6') * s * .45
    rim = sm(.012, .002, np.abs(pd))[:, None]; col = col * (1 - k) + lin('#ff9fb2') * k; col = col * (1 - rim * .5) + lin('#e8788f') * rim * .5
    return v, f, col
def frame(w, h=.0075):
    hw, hh = w + .040, .122; lo, hi = (-hw - .11, -.11, ZC - hh - .11), (hw + .11, .17, ZC + hh + .11); x, y, z = grid(lo, hi, h)
    q = rbox((x, z - ZC), (hw, hh), .105)                           # 구멍 윤곽(둥근 네모)
    ring = np.hypot(np.maximum(np.abs(q - .036) - .010, 0), np.maximum(np.abs(y - .045) - .075, 0)) - .030
    v, f = surf(ring, lo, h); a = (v, f, np.ones((len(v), 3)))       # 테두리는 흰색으로 두고 게임에서 칸 종류 색을 곱함
    band = np.hypot(q - .012, y + .052) - .017; hole = np.maximum(q - .004, np.abs(y - .02) - .018)
    v, f = surf(band, lo, h); g = (v, f, np.tile(lin('#ffd24a'), (len(v), 1))); v, f = surf(hole, lo, h)
    return a, g, (v, f, np.tile(lin('#3a2560'), (len(v), 1)))

parts = {}
for n, (w, L) in SIZE.items(): parts[n + 'Paw'] = body(w, L); parts[n + 'Rim'], parts[n + 'Band'], parts[n + 'Hole'] = frame(w)
bpy.ops.wm.read_factory_settings(use_empty=True); obs = {}
for name, (v, f, c) in parts.items():
    me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], f.tolist()); a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.c_[c, np.ones(len(c))].ravel()); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); obs[name] = o
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    m = o.modifiers.new('s', 'SMOOTH'); m.iterations = 3; m.factor = .5; bpy.ops.object.modifier_apply(modifier='s')
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = .36 if 'Paw' in name else .06 if 'Hole' in name else .16; bpy.ops.object.modifier_apply(modifier='d')
    for p in o.data.polygons: p.use_smooth = True
    print(name, len(o.data.vertices), len(o.data.polygons))
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, 'public', 'paw', 'paw.glb'), export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_materials='NONE')
mt = bpy.data.materials.new('clay'); mt.use_nodes = True; n = mt.node_tree.nodes.new('ShaderNodeVertexColor'); n.layer_name = 'Col'; mt.node_tree.links.new(n.outputs[0], mt.node_tree.nodes['Principled BSDF'].inputs[0])
for k, o in obs.items(): o.data.materials.append(mt); o.location.x = .9 * k.startswith('Small')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, '..', 'art', 'paw', 'paw.blend'), compress=True)
