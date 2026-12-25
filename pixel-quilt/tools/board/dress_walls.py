# 섬 말판의 벽에 붙일 자리 찾기(2026-12-25): 앞(카메라)에서 광선을 쏘아 넓고 고른 바위 면을 찾고, 바위 턱 · 덩굴을 붙일 만한 자리를 모두 적어 둠. 모양은 tools/props/make_walls.py, 화면은 src/board-plants.js(판마다 칸과 길을 피해 고름).
# 실행: python3 tools/board/dress_walls.py → public/board/land-props.json 의 walls 만 바꿈 [이름, x, y, 높이, 도는 각, 크기]
import os, json, struct, bpy, numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'board'); d = open(os.path.join(ROOT, 'land.glb'), 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; g = json.loads(d[20:20 + n]); b = d[28 + n:]
T = {5126: '<f4', 5125: '<u4', 5123: '<u2', 5122: '<i2', 5121: 'u1', 5120: 'i1'}; C = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def acc(i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; t = np.dtype(T[a['componentType']]); c = C[a['type']]; st = v.get('byteStride') or t.itemsize * c; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    q = np.lib.stride_tricks.as_strided(np.frombuffer(b, t, offset=o, count=((a['count'] - 1) * st) // t.itemsize + c), (a['count'], c), (st, t.itemsize)).astype(float); return q / {5122: 32767, 5120: 127, 5121: 255, 5123: 65535}[a['componentType']] if a.get('normalized') else q
P, F, K, k0 = [], [], [], 0
for nd in g['nodes']:
    if 'mesh' not in nd: continue
    p = g['meshes'][nd['mesh']]['primitives'][0]; q = acc(p['attributes']['POSITION']) * nd.get('scale', [1, 1, 1]) + nd.get('translation', [0, 0, 0]); i = acc(p['indices']).astype(int).reshape(-1, 3)
    P.append(np.c_[q[:, 0], -q[:, 2], q[:, 1]]); F.append(i + k0); K += [nd['name'].split('_')[0].split('.')[0]] * len(i); k0 += len(q)
P, F = np.concatenate(P), np.concatenate(F); tree = BVHTree.FromPolygons(P.tolist(), F.tolist())
def hit(x, z):      # 앞에서 본 첫 면: (y, 방향, 종류)
    h = tree.ray_cast(Vector((x, -32, z)), Vector((0, 1, 0)), 70); return None if h[0] is None else (h[0].y, h[1] if h[1].y < 0 else -h[1], K[h[2]])
def plate(x, z, w, h):      # 둘레가 모두 바위이고 고른가 → (y, 도는 각) 또는 None
    q = [hit(x + a * w, z + c * h) for a in (-1, -.5, 0, .5, 1) for c in (-1, -.4, .3, 1)]
    if any(o is None or o[2] != 'Rock' for o in q): return None
    y = np.array([o[0] for o in q]).reshape(5, 4); s = (y[4].mean() - y[0].mean()) / (2 * w); yy = y - s * w * np.array([-1, -.5, 0, .5, 1])[:, None]
    if np.ptp(yy) > .42 or abs(s) > 1.1: return None
    return float(np.median(yy[:, 1:3])), float(np.arctan(s))
R = np.random.RandomState(5); out = []
bad = lambda x, z: (abs(x) < 5.4 and z > 14.0) or (abs(x) < 9.3 and z > 16.7) or (abs(x) < 1.5 and z < 15.6)      # 얼굴과 귀, 폭포에는 안 붙임
A, Z = np.arange(-24, 24, .24), np.arange(1.0, 23.5, .24); XZ = np.stack(np.meshgrid(A, Z), -1).reshape(-1, 2); XZ = XZ + R.uniform(-.1, .1, XZ.shape); R.shuffle(XZ); cnt = {}
def put(names, w, h, sc, sink):      # 자리는 넉넉히 다 적어 두고(겹쳐도 됨), 판마다 칸을 피해 앞에서부터 고름
    k = 0
    for x, z in XZ:
        s = R.uniform(*sc)
        if bad(x, z): continue
        q = plate(x, z, w * s, h * s)
        if q is None: continue
        out.append([names[R.randint(len(names))], round(float(x), 2), round(q[0] + sink, 2), round(float(z), 2), round(-q[1], 2), round(s, 2)]); k += 1
    cnt[names[0]] = k
put(['LedgeC'], .95, .50, (.85, 1.1), .06); put(['LedgeA'], .68, .44, (.80, 1.15), .05)
# 덩굴: 덮개 바로 밑에서 바위가 이어지는 곳
k = 0
for x in R.permutation(np.arange(-24, 24, .16)):
    col = [(z, hit(x, z)) for z in np.arange(1.2, 23.5, .1)]
    for (z0, a), (z1, c) in zip(col[:-1], col[1:]):
        if a is None or c is None or a[2] != 'Rock' or c[2] != 'Lid' or bad(x, z0): continue
        q = plate(x, z0 - .50, .24, .36)
        if q is None or abs(q[0] - a[0]) > .35: continue
        nm = 'VineRose' if z0 > 16.5 or R.rand() < .18 else ['VineMint', 'VineLime'][R.randint(2)]; out.append([nm, round(float(x), 2), round(min(c[0], q[0]) + .05, 2), round(z0 + .15, 2), round(-q[1], 2), round(R.uniform(.8, 1.2), 2)]); k += 1
cnt['덩굴'] = k; put(['LedgeB'], .46, .34, (.62, 1.0), .05)
J = json.load(open(os.path.join(ROOT, 'land-props.json'))); J['walls'] = out; json.dump(J, open(os.path.join(ROOT, 'land-props.json'), 'w'), separators=(',', ':')); print(cnt, len(out), os.path.getsize(os.path.join(ROOT, 'land-props.json')))
