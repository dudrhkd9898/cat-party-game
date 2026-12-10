# 냥봉섬: 윗면 가장자리의 '바위 테' 지도 (2026-12-10 사용자: 영상처럼 덩어리와 만나는 윗면의 모서리를 둥글고 일정하게 정리 + 그 자리에 바위 모양 채색, 음영도 자리 맞춰서)
# 참고 영상의 돌 띠는 덩어리마다 밝은 윗면이 보이고, 그 윗면이 풀과 만나는 선이 둥글고 고르다. 덩어리 사이는 어두운 틈.
# 우리 벽은 윗모서리에서 곧바로 풀이 시작되고 그 선이 삼각형 조각을 따라 들쭉날쭉하다.
#   → 섬 모양은 그대로 두고, 위에서 내려다본 지도 한 장으로 "덩어리 윗면(바위색)"과 "덩어리 사이 틈"의 자리를 정한다.
#     화면(pixel-quilt/src/island-look.js)이 윗면(풀·모래 면)을 그릴 때 이 지도를 읽어 바위색·틈 색으로 칠한다.
# 덩어리 하나의 윗면 = 양쪽 홈 선(윗면 위로 이어진 꼬리까지) 사이, 벽 윗모서리에서 뒤로 DEPTH m 까지.
#   뒤쪽 선은 윗모서리와 나란하되 가운데가 살짝 더 깊은 둥근 선, 모퉁이는 둥글게(ROUND). 틈은 홈 선 자리에 그대로 맞춘다.
# 실행: python3 rim_map.py [결과.blend]   → pixel-quilt/public/island/island-rim.png + island-rim.json
#   SEGS="na,east,da" 테를 만들 구간(벽을 따라 이어진 순서대로, 쉼표) · DEPTH·DEPTH_J(깊이와 덩어리마다 흩는 폭 m) · BULGE(가운데가 더 깊은 정도 m) · GAP(덩어리 사이 틈 폭 m) · ROUND(모퉁이 반지름 m) · SEED
#   DEBUG=그림.png 이면 위에서 본 확인 그림(윗모서리 점·홈 선·덩어리 윗면)을 따로 저장
# 그림(RGB): R = 덩어리 윗면까지 거리, G = 테 전체(윗면 + 틈)까지 거리(둘 다 128 = 경계, 어두운 쪽이 안, 밝기 0~255 = -RANGE~+RANGE m),
#            B = 그 자리 윗면 높이(0~255 = z0~z1). 그림 위쪽 = y 큰 쪽(섬 안쪽). 물가 지도(island-shore.png)와 같은 방식.
import bpy, bmesh, json, math, os, random, sys
import numpy as np
from mathutils import Vector
from shapely.geometry import Polygon, MultiPolygon
from shapely.ops import unary_union
from scipy.ndimage import distance_transform_edt as edt
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import surface_rule, groove_lines
ART = os.path.abspath(os.path.join(HERE, '..', '..', '..', 'art', 'island'))
argv = [a for a in sys.argv[1:] if not a.startswith('-')]
SRC = os.path.abspath(argv[0]) if argv else os.path.join(ART, 'round_test_v2.blend')
LINES = os.path.join(ART, 'groove_fold_v8_lines.json')
OUT = os.path.abspath(os.path.join(HERE, '..', '..', 'public', 'island'))
SEGS = [s for s in os.environ.get('SEGS', 'na,east,da').split(',') if s]      # 폭포 오른쪽으로 이어진 벽: 나 → east → 다
DEPTH = float(os.environ.get('DEPTH', 0.45)); DEPTH_J = float(os.environ.get('DEPTH_J', 0.04))
BULGE = float(os.environ.get('BULGE', 0.06)); GAP = float(os.environ.get('GAP', 0.05)); ROUND = float(os.environ.get('ROUND', 0.11))
SEED = int(os.environ.get('SEED', 5))
LUMP_MAX = float(os.environ.get('LUMP_MAX', 2.6))      # 이웃한 두 홈이 이보다 멀면 한 덩어리로 보지 않음(m)
SLOPE_MAX = float(os.environ.get('SLOPE_MAX', 0.15))   # 윗면 뒤쪽 선이 홈 꼭대기를 이은 선에서 기울 수 있는 한도(가로 1m 에 몇 m)
PXM, FINE, RANGE, ZTOL = 50, 4, 0.25, 0.5          # 그림 1m = 50칸(계산은 4배 곱게), 거리 범위 ±0.25m, 높이 허용 폭
STEEP = surface_rule.P['STEEP']

bpy.ops.wm.open_mainfile(filepath=SRC)
me = bpy.data.objects['Island'].data
bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bm.normal_update()

# ---------- 벽 윗모서리의 점: 벽 면과 땅 면(풀·모래로 칠해지는 누운 면)이 만나는 모서리 가운데, 땅 면이 위쪽에 있는 것 ----------
#   다시 빚은 돌의 면(면 층 stone)은 누워 있어도 벽으로 친다: 윗면은 '원래 윗모서리 뒤의 땅'에서 시작하기 때문
st = bm.faces.layers.int.get('stone')
is_wall = lambda f: f.normal.z < STEEP or (st is not None and f[st])
top_pts = []
for e in bm.edges:
    if len(e.link_faces) != 2: continue
    f, g = e.link_faces
    if is_wall(f) == is_wall(g): continue
    wall, flat = (f, g) if is_wall(f) else (g, f)
    if flat.calc_center_median().z <= wall.calc_center_median().z: continue          # 발치(누운 면이 아래)는 뺌
    for v in e.verts: top_pts.append((v.co.x, v.co.y, v.co.z))
top_pts = np.array(sorted(set(top_pts)))
bm.free()

# ---------- 홈 선: 벽에 붙은 부분의 꼭대기(윗모서리 자리)와 윗면 위로 이어진 꼬리 ----------
split_groove = groove_lines.split_groove
grooves = {}
for ln in json.load(open(LINES)):
    if ln['kind'] != 'groove' or ln['seg'] not in SEGS: continue
    pts, i0, i1 = split_groove([p for p in ln['pts'] if p is not None])
    grooves[(ln['seg'], ln['groove'])] = dict(foot=np.array(pts[i0][:2]), top=np.array(pts[i1]), tail=[np.array(p[:2]) for p in pts[i1 + 1:]])

rnd = random.Random(SEED); caps = []; report = []; dbg = []
unit = lambda v: v / max(float(np.linalg.norm(v)), 1e-9)
# 구간을 적은 순서대로 홈을 한 줄로 잇는다(구간 안에서는 홈 번호 순). 이웃한 두 홈 사이 = 덩어리 하나(구간이 바뀌는 자리의 덩어리도 포함)
chain = [(seg, g) for seg in SEGS for g in sorted(k[1] for k in grooves if k[0] == seg)]
name = lambda k: '%s%d' % k
lumps = []
for ka, kb in zip(chain[:-1], chain[1:]):
    if np.linalg.norm(grooves[kb]['top'][:2] - grooves[ka]['top'][:2]) > LUMP_MAX: report.append('%s-%s: 너무 멀어서 건너뜀' % (name(ka), name(kb))); continue
    lumps.append((ka, kb))
frames = {}
for ka, kb in lumps:                                     # 덩어리마다 벽을 따라가는 쪽 t, 바깥쪽 o
    A, B = grooves[ka], grooves[kb]
    t = unit(B['top'][:2] - A['top'][:2]); o = np.array([t[1], -t[0]])
    if o.dot(A['foot'] - A['top'][:2]) + o.dot(B['foot'] - B['top'][:2]) < 0: o = -o
    frames[(ka, kb)] = (t, o)
side = {}
for g in chain:                                          # 홈마다 옆선 하나(이웃한 두 덩어리가 같은 선을 씀): 앞으로 0.9m ~ 홈 꼭대기 ~ 꼬리 ~ 뒤로 1.6m
    outs = [frames[k][1] for k in frames if g in k]
    if not outs: continue
    G = grooves[g]; top = G['top'][:2]
    o = unit(sum(outs)); line = [top] + G['tail']
    back = unit(line[-1] - line[0]) if np.linalg.norm(line[-1] - line[0]) > 0.12 else -o
    if back.dot(-o) < 0.3: back = unit(back - o)          # 꼬리가 옆으로 많이 누워 있으면 뒤쪽으로 조금 세움
    side[g] = [top + o * 0.9] + line + [line[-1] + back * 1.6]
    dbg.append(('side', side[g]))
for ka, kb in lumps:
    A, B = grooves[ka], grooves[kb]; t, o = frames[(ka, kb)]; O = A['top'][:2]; lab = '%s-%s' % (name(ka), name(kb))
    W = float((B['top'][:2] - O).dot(t)); zt = float((A['top'][2] + B['top'][2]) / 2)
    # 이 덩어리의 윗모서리: 두 홈 사이, 꼭대기 높이 둘레의 점
    rel = top_pts[:, :2] - O; S = rel @ t; U = rel @ o
    m = (S > 0.04) & (S < W - 0.04) & (np.abs(top_pts[:, 2] - zt) < 0.4) & (U > -0.7) & (U < 0.7)
    if m.sum() < 3: report.append('%s: 윗모서리 점을 못 찾음(%d개)' % (lab, int(m.sum()))); continue
    # 홈 둘레의 점은 뒤로 물러나 있으므로 앞쪽 절반의 점만으로 윗모서리 자리를 정한다. 기울기는 점이 넉넉하고 뚜렷할 때만 조금 따른다
    us = np.sort(U[m]); front = m & (U >= us[len(us) // 2])
    sl = 0.0
    if front.sum() >= 4 and np.ptp(S[front]) > W * 0.5: sl = float(max(-SLOPE_MAX, min(SLOPE_MAX, np.polyfit(S[front], U[front], 1)[0])))
    ic = float(np.mean(U[front]) - sl * np.mean(S[front]))
    d0 = DEPTH + rnd.uniform(-DEPTH_J, DEPTH_J)
    def back_u(s):                                       # 뒤쪽 선: 윗모서리와 나란하고 가운데가 더 깊음
        k = max(-1.0, min(1.0, (s - W / 2) / (W / 2)))
        return ic + sl * s - d0 - BULGE * (1 - k * k)
    P = lambda s, u: O + t * s + o * u
    region = Polygon([P(s, back_u(s)) for s in np.linspace(-1.2, W + 1.2, 49)] + [P(W + 1.2, 1.6), P(-1.2, 1.6)])
    between = Polygon(side[ka] + side[kb][::-1])
    if not between.is_valid: between = between.buffer(0)
    cap = between.intersection(region).buffer(-GAP / 2)
    cap = cap.buffer(-ROUND).buffer(ROUND).buffer(ROUND * 0.4).buffer(-ROUND * 0.4)       # 볼록한 모퉁이는 둥글게, 오목하게 꺾인 곳은 조금 메움
    if cap.is_empty: report.append('%s: 윗면이 비었음' % lab); continue
    if isinstance(cap, MultiPolygon): cap = max(cap.geoms, key=lambda q: q.area)
    zc = float(np.median(top_pts[m, 2])) + 0.08           # 윗면 높이(윗모서리 점들의 가운데 + 뒤로 갈수록 조금 높아지는 만큼)
    caps.append(dict(a=name(ka), b=name(kb), poly=cap, z=zc, W=W))
    report.append('%s: 폭 %.2fm · 윗모서리가 홈 꼭대기보다 %.0fcm 앞 · 윗면 깊이 %.0fcm(가운데 +%.0fcm) · 넓이 %.2fm² · 높이 %.2fm' % (lab, W, (ic + sl * W / 2) * 100, d0 * 100, BULGE * 100, cap.area, zc))
    dbg.append((O, t, o, W, ic, sl))

if not caps: raise SystemExit('만든 윗면이 없음: ' + ' / '.join(report))
band = unary_union([c['poly'] for c in caps]).buffer(GAP * 0.75).buffer(-GAP * 0.75)      # 윗면 + 그 사이 틈 = 테 전체
x0, y0, x1, y1 = band.bounds
x0, y0 = math.floor((x0 - 0.5) * 2) / 2, math.floor((y0 - 0.5) * 2) / 2
x1, y1 = math.ceil((x1 + 0.5) * 2) / 2, math.ceil((y1 + 0.5) * 2) / 2
res = PXM * FINE; nx, ny = int(round((x1 - x0) * res)), int(round((y1 - y0) * res))
px = lambda c: [((x - x0) * res, (y1 - y) * res) for x, y in c]
def raster(geom, mode='1', fill=1, img=None):
    img = img or Image.new(mode, (nx, ny), 0); d = ImageDraw.Draw(img)
    for q in (geom.geoms if hasattr(geom, 'geoms') else [geom]):
        d.polygon(px(q.exterior.coords), fill=fill)
        for h in q.interiors: d.polygon(px(h.coords), fill=0)
    return img
def sdf(mask):
    sd = np.where(mask, -(edt(mask) - 0.5), edt(~mask) - 0.5) / res
    return sd.reshape(ny // FINE, FINE, nx // FINE, FINE).mean(axis=(1, 3))
m_cap = np.array(raster(unary_union([c['poly'] for c in caps]))).astype(bool)
m_band = np.array(raster(band)).astype(bool)
zimg = Image.new('F', (nx, ny), 0.0)
for c in caps: raster(c['poly'].buffer(GAP), fill=c['z'], img=zimg)
zf = np.array(zimg); has = zf > 0
idx = edt(~has, return_distances=False, return_indices=True); zf = zf[idx[0], idx[1]]                # 빈 곳은 가장 가까운 윗면의 높이
zf = zf.reshape(ny // FINE, FINE, nx // FINE, FINE).mean(axis=(1, 3))
z0 = math.floor(min(c['z'] for c in caps) - 1.0); z1 = math.ceil(max(c['z'] for c in caps) + 1.0)
enc = lambda sd: np.clip(0.5 + sd / (2 * RANGE), 0, 1) * 255
rgb = np.stack([enc(sdf(m_cap)), enc(sdf(m_band)), np.clip((zf - z0) / (z1 - z0), 0, 1) * 255], axis=-1).round().astype(np.uint8)
os.makedirs(OUT, exist_ok=True)
Image.fromarray(rgb, 'RGB').save(os.path.join(OUT, 'island-rim.png'), optimize=True)
meta = dict(file='island-rim.png', src=os.path.basename(SRC), x0=x0, x1=x1, y0=y0, y1=y1, range=RANGE, z0=z0, z1=z1, ztol=ZTOL, gap=GAP,
            lumps=[dict(a=c['a'], b=c['b'], x=round(c['poly'].centroid.x, 2), y=round(c['poly'].centroid.y, 2), z=round(c['z'], 2)) for c in caps],
            note='R = 덩어리 윗면까지 거리, G = 테 전체까지 거리(128 = 경계, 어두운 쪽이 안, ±range m), B = 윗면 높이(z0~z1). 그림 위쪽 = y 큰 쪽')
json.dump(meta, open(os.path.join(OUT, 'island-rim.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for r in report: print(r)
print('바위 테 지도 %d×%d칸 (x %.1f~%.1f, y %.1f~%.1f) · 덩어리 윗면 %d개 · 테 넓이 %.2fm²' % (rgb.shape[1], rgb.shape[0], x0, x1, y0, y1, len(caps), band.area))
print('저장', os.path.join(OUT, 'island-rim.png'))

if os.environ.get('DEBUG'):                               # 위에서 본 확인 그림: 회색 점 = 윗모서리, 빨강 = 홈 옆선, 밝은 면 = 덩어리 윗면
    k = 160; W_, H_ = int((x1 - x0) * k), int((y1 - y0) * k)
    im = Image.new('RGB', (W_, H_), (60, 110, 60)); d = ImageDraw.Draw(im)
    q = lambda p: ((p[0] - x0) * k, (y1 - p[1]) * k)
    for g_ in (band.geoms if hasattr(band, 'geoms') else [band]): d.polygon([q(p) for p in g_.exterior.coords], fill=(40, 30, 50))
    for c in caps: d.polygon([q(p) for p in c['poly'].exterior.coords], fill=(220, 195, 205))
    for it in dbg:
        if isinstance(it[0], str): d.line([q(p) for p in it[1]], fill=(230, 60, 60), width=1)
        else:
            O, t, o, W, ic, sl = it
            d.line([q(O + t * 0 + o * ic), q(O + t * W + o * (ic + sl * W))], fill=(255, 230, 80), width=1)
    for p in top_pts:
        if x0 < p[0] < x1 and y0 < p[1] < y1: d.ellipse([q(p)[0] - 2, q(p)[1] - 2, q(p)[0] + 2, q(p)[1] + 2], fill=(150, 150, 160))
    im.save(os.environ['DEBUG'])
