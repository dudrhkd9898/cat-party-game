# 냥봉섬 풀결: 여러 색(밝고 어두운 단계)으로 그린 풀 그림이 '한 장에 여러 개' 들어 있을 때 잘라서 시험 화면이 읽게 한다.
# (한 가지 색으로 한 장씩 그린 그림은 turf_sheet.py 를 쓴다)
# 실행(pixel-quilt 폴더에서):
#   python3 tools/island/turf_sheet_shaded.py <그림.png> [<그림2.png> …] --tufts 4 [--grid 7] [--tones 4] [--contrast 0.555] [--ppm 213.3333] [--out public/island] [--name turf-user] [--skip 0] [--only-tufts] [--gap 1] [--bright 1] [--chroma 0] [--keep 이름]
#   그림을 여러 장 주면 왼쪽부터 가로로 이어 붙여 한 장으로 읽음(바탕이 투명한 그림, --grid 를 줄 때만. 한 장에 하나씩 따로 그린 그림에)
#   이때는 한 장 = 그림 하나(잎이 서로 떨어져 있어도 한 포기로)
#   --tufts = 읽는 순서(위 줄 왼쪽부터)로 앞의 몇 개가 풀 조각인지. 나머지는 풀 가닥 묶음.
#   --grid  = 그림의 한 칸이 그림 파일에서 몇 점인지(키워서 저장한 그림). 안 주면 색이 바뀌는 자리의 간격으로 찾음. 5.25 처럼 정수가 아니어도 됨(256칸 그림을 1344점으로 키운 것).
#   --tones = 밝기 단계 수. 그림의 색을 밝기로 이만큼 나눔(어두운 것부터). 색 자체는 쓰지 않고 '몇 번째 단계인지'만 씀
#             그림의 색이 이보다 적으면(칸을 맞춘 그림처럼 몇 가지 색으로만 칠한 것) 색 하나 = 단계 하나
#             → 화면이 자리마다 풀 바탕색에 단계별 배수(json 의 tones)를 곱해 칠함. 색을 바꾸려면 json 의 tones 숫자만 고치면 됨.
#   --contrast = 그림의 밝기 차이를 얼마나 살릴지(1 = 그림 그대로, 0 = 한 색). 배수는 '그림 전체의 평균 밝기 = 바탕색 그대로'가 되게 정함
#             (밝기 배수 b = (단계 밝기 ÷ 평균 밝기)^contrast, 색은 빨강 b^1.15·초록 b·파랑 b^0.35: 어두운 단계는 차갑게, 밝은 단계는 노랗게)
#   --name  = 만드는 파일의 이름(기본 turf-user = 바닥에 깔리는 풀. 포인트 포기는 turf-clump)
#   --skip  = 읽는 순서로 앞의 몇 개를 건너뜀(아래 줄의 그림만 쓸 때: --skip 4 --tufts 4 --only-tufts)
#   --only-tufts = (건너뛴 다음) 앞의 --tufts 개만 쓰고 나머지 그림은 버림(풀 가닥이 필요 없을 때. 화면은 풀 가닥 자리에도 풀 조각 그림을 씀)
#   --ramp  = 밝기 단계마다 쓸 밝기 배수를 직접 정함(어두운 것부터, 쉼표로. 예: 0.7,0.84,0.97,1.1,1.3). 그림의 색은 '몇 번째로 밝은지'만 쓰고
#             밝기 차이는 이 값으로(색을 대강 구별만 해서 칠한 그림에). 그림 전체 평균이 1(바탕색 그대로)이 되게 맞춘 뒤 --bright 를 곱함. 안 주면 --contrast 로 정함
#   --palette = 받은 색마다 밝기 배수를 직접 정함('69C684:0.704,9AD577:0.831,…'). 칸마다 가장 가까운 색의 배수를 쓰고, 평균에 맞추지 않음
#             → 그림이 여러 판(진한 색이 있는 판·없는 판)이어도 같은 색은 같은 색으로 칠해짐. --tones·--ramp·--contrast 대신 씀
#   --min   = 이보다 칸 수가 적은 떨어진 점 무리는 버림(실수로 찍힌 점)
#   --bright = 전체 밝기 배수(1 = 그림의 평균 밝기가 바탕색 그대로. 포인트 포기를 둘레 풀보다 짙게 0.8·밝게 1.15 처럼. 밝아지면 노랗게·어두워지면 차갑게 같이 움직임)
#   --chroma = 이 값보다 색이 옅은 점(가장 큰 색 값 − 가장 작은 색 값)은 버림. 바탕이 불투명하고 회색 워터마크가 찍힌 그림에 40 쯤
#   --gap   = 심는 간격 배수(1 = 풀 조각의 평균 크기대로, 작을수록 촘촘: 0.7 이면 풀이 두 배쯤)
#   --keep  = 받은 그림을 ../art/island/turf_user/<이름>.png 로 보관(직접 만든 그림·제미나이로 만든 그림처럼 저장소에 넣어도 되는 것만)
#   --ppm   = 그림 한 칸이 화면 한 칸이 되는 기준 화면의 1m 칸 수(360줄·거리 3m = 213.3333)
# 만드는 것: <out>/<name>.png (왼쪽부터 풀 조각들, 풀 가닥 묶음들. 한 장 = 가장 큰 그림의 크기, 아래 맞춤·가운데 맞춤. 회색 밝기 = 단계 번호)
#            <out>/<name>.json
# 주의: 출처를 모르는 그림으로 만든 결과는 공개 저장소에 넣지 않는다(--out public/island/turf-try 처럼 git 이 무시하는 폴더로).
import argparse, json, os, shutil, sys
import numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('sheet', nargs='+'); ap.add_argument('--tufts', type=int, required=True)
ap.add_argument('--grid', type=float, default=0); ap.add_argument('--tones', type=int, default=4)
ap.add_argument('--ppm', type=float, default=640 / 3); ap.add_argument('--out', default='public/island')
ap.add_argument('--contrast', type=float, default=0.555); ap.add_argument('--keep', default='')
ap.add_argument('--name', default='turf-user'); ap.add_argument('--only-tufts', action='store_true')
ap.add_argument('--ramp', default=''); ap.add_argument('--min', type=int, default=0); ap.add_argument('--palette', default='')
ap.add_argument('--skip', type=int, default=0); ap.add_argument('--gap', type=float, default=1.0); ap.add_argument('--bright', type=float, default=1.0); ap.add_argument('--chroma', type=float, default=0)
a = ap.parse_args()

part_x = None                                          # 여러 장일 때 장마다 차지하는 가로 범위(점)
if len(a.sheet) == 1: im = np.asarray(Image.open(a.sheet[0]).convert('RGBA')).astype(int)
else:                                                  # 여러 장: 아래를 맞춰 가로로 이어 붙임(장마다 폭을 칸의 배수로 채우고 사이에 빈 칸 하나)
    if not a.grid or abs(a.grid - round(a.grid)) > 0.01: sys.exit('그림을 여러 장 줄 때는 --grid 를 정수로 줌')
    if a.keep: sys.exit('--keep 은 그림이 한 장일 때만')
    g0 = int(round(a.grid)); ims = [np.asarray(Image.open(f).convert('RGBA')).astype(int) for f in a.sheet]; hh = max(x.shape[0] for x in ims)
    hh = -(-hh // g0) * g0; parts = []
    for x in ims:
        if (x[..., 3] > 127).all(): sys.exit('여러 장을 이어 붙일 때는 바탕이 투명한 그림만')
        ww = -(-x.shape[1] // g0) * g0 + g0; parts.append(np.pad(x, ((hh - x.shape[0], 0), (0, ww - x.shape[1]), (0, 0))))
    im = np.concatenate(parts, axis=1); edges = np.cumsum([0] + [q.shape[1] for q in parts]); part_x = list(zip(edges[:-1], edges[1:]))
H, W = im.shape[:2]
if (im[..., 3] < 128).any(): fg = im[..., 3] > 127      # 투명 배경이면 투명도로
else:                                                   # 아니면 네 귀퉁이의 색(바탕: 흰색·검정 등)과 다른 점
    bg = np.median(np.concatenate([im[sy, sx, :3].reshape(-1, 3) for sy in (slice(0, 4), slice(-4, None)) for sx in (slice(0, 4), slice(-4, None))]), axis=0)
    fg = np.abs(im[..., :3] - bg).max(axis=2) > 16
if a.chroma: fg &= (im[..., :3].max(axis=2) - im[..., :3].min(axis=2)) > a.chroma      # 색이 옅은 점은 그림이 아닌 것으로(회색 워터마크·바탕의 얼룩)
edge_x = ((np.abs(np.diff(im[..., :3], axis=1)).sum(axis=2) > 40) | (np.diff(fg.astype(int), axis=1) != 0)).sum(axis=0)
edge_y = ((np.abs(np.diff(im[..., :3], axis=0)).sum(axis=2) > 40) | (np.diff(fg.astype(int), axis=0) != 0)).sum(axis=1)
P = a.grid
if not P:                                              # 한 칸의 크기 찾기: 색이 바뀌는 자리가 가장 고르게 되풀이되는 간격
    cand = [(abs((edge_x * np.exp(2j * np.pi * np.arange(len(edge_x)) / p)).sum()), p) for p in np.arange(2, 16.01, 0.25)]
    top = max(cand)[0]; P = max(p for sc, p in cand if sc >= 0.8 * top)   # 칸 크기의 약수(절반 등)도 똑같이 잘 맞으므로, 잘 맞는 것 가운데 가장 큰 간격
if abs(P - round(P)) < 0.01: P = int(round(P))         # 정수가 아니면 그대로 씀(칸의 경계가 점 사이에 걸침: 칸 안쪽의 점만 읽음)
def phase(e):                                          # 칸의 경계가 놓인 자리(0 ~ P): 색이 바뀌는 자리가 가장 많이 걸리는 어긋남
    at = np.arange(len(e)) + 1.0
    return max(((e[np.abs((at - o + P / 2) % P - P / 2) < 0.5].sum()), -o) for o in np.arange(0, P, 1 if isinstance(P, int) else 0.25))[1] * -1
ox, oy = phase(edge_x), phase(edge_y)
nx, ny = int((W - ox) / P + 1e-6), int((H - oy) / P + 1e-6)
small = np.zeros((ny, nx, 3)); on = np.zeros((ny, nx), bool)
m = 1 if P >= 4 else 0                                 # 칸 가장자리 한 줄은 빼고(번진 색) 가운데의 중간값
cut = lambda o, k: (int(np.ceil(o + k * P + m - 1e-6)), int(np.floor(o + (k + 1) * P - m + 1e-6)))
for j in range(ny):
    for i in range(nx):
        (ya, yb), (xa, xb) = cut(oy, j), cut(ox, i)
        c = im[ya:yb, xa:xb].reshape(-1, 4); f = fg[ya:yb, xa:xb].ravel()
        if f.mean() > 0.5: small[j, i] = np.median(c[f][:, :3], axis=0); on[j, i] = True

if a.min:                                              # 떨어진 작은 점 무리 버리기(8방향으로 이어진 칸끼리 한 무리)
    from scipy import ndimage
    lab, n = ndimage.label(on, structure=np.ones((3, 3)))
    for i in range(1, n + 1):
        if (lab == i).sum() < a.min: on[lab == i] = False; print('떨어진 점', int((lab == i).sum()), '칸을 버림')

def runs(v):
    r, s = [], None
    for i, x in enumerate(list(v) + [False]):
        if x and s is None: s = i
        if not x and s is not None: r.append((s, i)); s = None
    return r
boxes = []
if part_x is None:                                     # 한 장: 비어 있는 줄·칸으로 그림을 나눔(위 줄 왼쪽부터)
    for (y0, y1) in runs(on.any(axis=1)):
        for (x0, x1) in runs(on[y0:y1].any(axis=0)):
            yy = runs(on[y0:y1, x0:x1].any(axis=1)); boxes.append((x0, y0 + yy[0][0], x1, y0 + yy[-1][1]))
else:                                                  # 여러 장: 장마다 칠한 칸 전체가 그림 하나
    for (p0, p1) in part_x:
        c0, c1 = int(np.ceil((p0 - ox) / P - 1e-6)), int(np.floor((p1 - ox) / P + 1e-6)); sub = on[:, c0:c1]
        if not sub.any(): sys.exit('칠한 곳이 없는 그림이 있음')
        yy, xx = np.nonzero(sub.any(axis=1))[0], np.nonzero(sub.any(axis=0))[0]; boxes.append((int(c0 + xx[0]), int(yy[0]), int(c0 + xx[-1] + 1), int(yy[-1] + 1)))
if a.skip and not a.only_tufts: sys.exit('--skip 은 --only-tufts 와 함께 씀')
if a.only_tufts:                                       # 앞의 몇 개만 씀: 나머지 그림의 칸은 없는 것으로(밝기 단계도 쓰는 그림만으로 나눔)
    boxes = boxes[a.skip:a.skip + a.tufts]; keep_on = np.zeros_like(on)
    for (x0, y0, x1, y1) in boxes: keep_on[y0:y1, x0:x1] = True
    on &= keep_on
elif len(boxes) <= a.tufts: sys.exit(f'그림 {len(boxes)}개를 찾았는데 풀 조각이 {a.tufts}개라면 풀 가닥 묶음이 없음')

# 밝기 단계: 칠한 칸의 밝기를 --tones 무리로 나눔(어두운 것부터 0, 1, …)
lum = small @ np.array([0.299, 0.587, 0.114]); v = lum[on]
uniq = np.unique(np.round(v, 1))
if a.palette:                                          # 받은 색마다 배수를 직접: 단계 = 팔레트의 색(배수가 작은 것부터), 칸마다 가장 가까운 색
    pal = sorted(((float(b), [int(h.strip().lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)]) for h, b in (x.split(':') for x in a.palette.split(','))), key=lambda t: t[0])
    pcol = np.array([c for _, c in pal], float); a.tones = len(pal)
    dd = ((small[on][:, None, :] - pcol[None]) ** 2).sum(axis=2); tone_on = dd.argmin(axis=1)
    if np.sqrt(dd.min(axis=1)).max() > 30: print('주의: 팔레트에 없는 색이 있음(가장 가까운 색으로 칠함)')
    cen = pcol @ np.array([0.299, 0.587, 0.114])
elif len(uniq) <= a.tones:                               # 몇 가지 색으로만 칠한 그림(turf_regrid.py 로 칸을 맞춘 그림 등): 색 하나 = 단계 하나
    if len(uniq) < a.tones: print('색이', len(uniq), '가지뿐이라 밝기 단계도', len(uniq), '개로')
    a.tones = len(uniq); cen = uniq.astype(float)
else:
    cen = np.quantile(v, (np.arange(a.tones) + 0.5) / a.tones)
if a.palette: tone = np.full(on.shape, -1); tone[on] = tone_on
else:
    for _ in range(80):
        lab = np.argmin(np.abs(v[:, None] - cen[None]), axis=1)
        cen = np.array([v[lab == i].mean() if (lab == i).any() else cen[i] for i in range(a.tones)])
    tone = np.full(on.shape, -1); tone[on] = np.argmin(np.abs(v[:, None] - np.sort(cen)[None]), axis=1)
    cen = np.sort(cen)

cw, ch = max(b[2] - b[0] for b in boxes), max(b[3] - b[1] for b in boxes)
sheet = np.zeros((ch, cw * len(boxes), 4), np.uint8)
for k, (x0, y0, x1, y1) in enumerate(boxes):
    w, h = x1 - x0, y1 - y0; dx = k * cw + (cw - w) // 2; dy = ch - h
    t = tone[y0:y1, x0:x1]; g = np.where(t >= 0, np.round(255 * (t + 1) / a.tones), 0).astype(np.uint8)
    sheet[dy:dy + h, dx:dx + w, :3] = g[..., None]; sheet[dy:dy + h, dx:dx + w, 3] = np.where(t >= 0, 255, 0)
os.makedirs(a.out, exist_ok=True)
Image.fromarray(sheet, 'RGBA').save(os.path.join(a.out, a.name + '.png'))
# 단계별 배수(풀 바탕색 × 이 값. 화면 색 기준): 그림 전체의 평균 밝기가 바탕색 그대로가 되게 → 풀밭 색 구역이 그대로 읽힘
n_t = np.array([(tone == i).sum() for i in range(a.tones)], float); mean = float((cen * n_t).sum() / n_t.sum())
if a.palette: bs = np.array([b for b, _ in pal]) * a.bright       # 받은 색마다 정한 배수 그대로(평균에 맞추지 않음)
elif a.ramp:                                           # 밝기 배수를 직접: 그림 전체 평균 = 1 이 되게 맞춤
    r = np.array([float(x) for x in a.ramp.split(',')])
    if len(r) != a.tones: sys.exit(f'--ramp 값이 {len(r)}개인데 밝기 단계는 {a.tones}개')
    bs = r / ((r * n_t).sum() / n_t.sum()) * a.bright
else: bs = (cen / mean) ** a.contrast * a.bright
mul = [[round(float(b ** 1.15), 3), round(float(b), 3), round(float(b ** 0.35), 3)] for b in bs]
tw, th = boxes[:a.tufts], None
plant = [float(np.mean([b[2] - b[0] for b in tw])), float(np.mean([b[3] - b[1] for b in tw]))]      # 풀 조각의 평균 크기(칸): 심는 간격을 정할 때 씀(가장 큰 그림에 맞춘 한 장의 크기는 빈 곳이 많음)
meta = {'file': a.name + '.png', 'cell': [int(cw), int(ch)], 'tufts': a.tufts, 'strays': len(boxes) - a.tufts, 'ppm': round(a.ppm, 4),
        'size': [round(cw / a.ppm, 5), round(ch / a.ppm, 5)], 'plant': [round(plant[0] * a.gap / a.ppm, 5), round(plant[1] * a.gap / a.ppm, 5)], 'tones': mul,
        'note': '여러 색으로 그린 풀 그림을 잘라 만든 것. 그림의 회색 밝기 = 밝기 단계 번호(255 × (번호 + 1) / 단계 수), tones = 단계마다 풀 바탕색에 곱하는 값(어두운 것부터), plant = 풀 조각의 평균 크기(m) × 간격 배수: 심는 간격의 기준'}
json.dump(meta, open(os.path.join(a.out, a.name + '.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
if a.keep:
    keep = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'art', 'island', 'turf_user'); os.makedirs(keep, exist_ok=True)
    shutil.copyfile(a.sheet[0], os.path.join(keep, a.keep + '.png'))
print('한 칸', P, '점 · 원래 그림', (nx, ny), '칸 · 그림', len(boxes), '개', [(b[2] - b[0], b[3] - b[1]) for b in boxes], '· 한 장', (int(cw), int(ch)), '칸 · 풀 크기(m)', meta['size'])
print('밝기 단계', [round(float(c)) for c in cen], '칸 수', [int((tone == i).sum()) for i in range(a.tones)], '대표 색', ['#%02X%02X%02X' % tuple(np.median(small[tone == i], axis=0).astype(int)) if (tone == i).any() else '-' for i in range(a.tones)], '배수', mul)
