# 그림 → 절벽 부조(앞에서 보는 3D) 1단계: 그림 분석 (2026-12-02)
# 사용자 Gemini 그림의 바위 하나하나를 그대로 옮기기 위해
#  1) 얼룩덜룩한 결을 지우고 면마다 한 색인 "평평한 색" 그림을 만든다 (평균 이동 + 작은 조각 나누기)
#  2) 바위 사이 깊은 틈(아주 어두운 곳), 금(가는 어두운 선), 이끼(초록)를 찾는다
#  3) 틈을 경계로 바위를 하나씩 나눈다 (분수령 나누기)
#  4) 그림의 빛 방향을 밝기 기울기로 추정한다
# 결과는 npz(다음 단계 입력)와 확인용 그림으로 저장.
# 실행: python3 relief_analyze.py <그림> <출력 폴더> [작업 폭 px] [틈 기준(기본 0.72)]
import sys, os, json
import numpy as np, cv2
from skimage.segmentation import slic, watershed
from skimage.feature import peak_local_max
from scipy import ndimage as ndi

src, out = sys.argv[1], sys.argv[2]
work_w = int(sys.argv[3]) if len(sys.argv) > 3 else 512
crev_k = float(sys.argv[4]) if len(sys.argv) > 4 else 0.72   # 주변 밝기의 몇 배보다 어두우면 틈 (그늘진 바위 옆면을 틈으로 착각하면 낮춘다)
os.makedirs(out, exist_ok=True)
bgr = cv2.imread(src)
h0, w0 = bgr.shape[:2]
W = work_w; H = round(h0 * W / w0)
bgr = cv2.resize(bgr, (W, H), interpolation=cv2.INTER_AREA)

# ---------- 1) 얼룩 지우기: 평균 이동(경계는 살리고 결은 지움) → 작은 조각마다 한 색 ----------
ms = cv2.pyrMeanShiftFiltering(bgr, sp=9, sr=22, maxLevel=1)
rgb = cv2.cvtColor(ms, cv2.COLOR_BGR2RGB).astype(np.float32) / 255
seg = slic(rgb, n_segments=int(W * H / 90), compactness=12, start_label=0)
flat = np.zeros_like(rgb)
for k in range(seg.max() + 1):
    m = seg == k
    if m.any(): flat[m] = np.median(rgb[m], axis=0)
L = flat @ np.array([0.3, 0.59, 0.11], np.float32)          # 면마다 한 밝기
orig = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB).astype(np.float32) / 255
Lo = orig @ np.array([0.3, 0.59, 0.11], np.float32)

# ---------- 2) 이끼·틈·금 ----------
hsv = cv2.cvtColor(ms, cv2.COLOR_BGR2HSV).astype(np.float32)
hue, sat, val = hsv[..., 0] * 2, hsv[..., 1] / 255, hsv[..., 2] / 255
moss = (hue > 55) & (hue < 150) & (sat > 0.22) & (val > 0.12)
moss = cv2.morphologyEx(moss.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)).astype(bool)
# 깊은 틈: 그림에서 가장 어두운 쪽 (바위 사이 그림자)
# 위쪽은 안개로 대비가 낮아서, 그림 전체가 아니라 "주변보다 얼마나 어두운가"로 판단
thr_dark = float(np.percentile(L, 14))
loc = cv2.GaussianBlur(L, (0, 0), W / 22)
crevice = ((L < loc * crev_k) | (L < thr_dark * 0.8 * crev_k / 0.72)) & ~moss
crevice = cv2.morphologyEx(crevice.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)).astype(bool)
# 넓은 어두운 곳은 틈이 아니라 그늘진 바위 면 (틈은 좁다) → 틈에서 뺌
rw = max(4, W // 55)
wide = cv2.morphologyEx(crevice.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (rw * 2 + 1, rw * 2 + 1))).astype(bool)
wide = cv2.dilate(wide.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
crevice = crevice & ~wide
# 가는 어두운 선(금·외곽선): 원본 밝기에서 "블랙햇"(주변보다 가늘게 어두운 곳)
bh = cv2.morphologyEx((Lo * 255).astype(np.uint8), cv2.MORPH_BLACKHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))).astype(np.float32) / 255
lines = (bh > 0.09) & ~moss
lines = cv2.morphologyEx(lines.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (2, 1))).astype(bool) | \
        cv2.morphologyEx(lines.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (1, 2))).astype(bool)

# ---------- 3) 바위 나누기: 틈을 경계로, 안쪽 거리의 봉우리를 씨앗으로 분수령 ----------
solid = ~(crevice | (lines & (bh > 0.11 * loc / max(loc.mean(), 1e-3))))
dt = ndi.distance_transform_edt(solid)
min_r = max(3, W // 90)
peaks = peak_local_max(dt, min_distance=min_r * 2, threshold_abs=min_r, labels=solid.astype(int))
markers = np.zeros(dt.shape, np.int32)
for i, (y, x) in enumerate(peaks): markers[y, x] = i + 1
rocks = watershed(-dt, markers, mask=solid | crevice)        # 틈도 가까운 바위에 붙임(나중에 낮게)
# 너무 작은 조각은 이웃 바위로 합침
for r in np.unique(rocks):
    if r == 0: continue
    m = rocks == r
    if m.sum() < (min_r * 2) ** 2:
        ring = cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & ~m
        nb = rocks[ring]; nb = nb[nb > 0]
        if nb.size: rocks[m] = np.bincount(nb).argmax()

# 이웃 조각 사이 경계에 어두운 선이 없으면 한 바위로 합침 (분수령이 큰 판을 억지로 나눈 것 되돌리기)
dark = np.clip((loc - L) / np.maximum(loc, 1e-3), 0, 1) + bh * 2
parent = {}
def find(a):
    while parent.get(a, a) != a: a = parent[a]
    return a
for _ in range(2):
    pairs = {}
    for dy, dx in ((0, 1), (1, 0)):
        a = rocks[:H - dy, :W - dx]; b = rocks[dy:, dx:]
        m = (a != b) & (a > 0) & (b > 0)
        aa, bb = a[m], b[m]; dd = np.maximum(dark[:H - dy, :W - dx][m], dark[dy:, dx:][m])
        for x, y, v in zip(np.minimum(aa, bb), np.maximum(aa, bb), dd):
            pairs.setdefault((x, y), []).append(v)
    area = np.bincount(rocks.ravel())
    big = (W / 5) ** 2                                 # 합친 뒤 이보다 크면 합치지 않음
    for (x, y), vs in sorted(pairs.items(), key=lambda kv: np.mean(kv[1])):
        if len(vs) >= 6 and np.mean(vs) < 0.10:      # 경계가 밝음 = 진짜 갈라진 곳이 아님
            fx, fy = find(x), find(y)
            if fx != fy and area[fx] + area[fy] < big:
                parent[fy] = fx; area[fx] += area[fy]
    for r in np.unique(rocks):
        if r and find(r) != r: rocks[rocks == r] = find(r)

# ---------- 4) 빛 방향: 밝기 기울기의 평균 방향 (Lee-Rosenfeld 방식, 대략) ----------
gx = cv2.Sobel(L, cv2.CV_32F, 1, 0, ksize=3); gy = cv2.Sobel(L, cv2.CV_32F, 0, 1, ksize=3)
mask = solid & ~moss
mx, my = gx[mask].mean(), gy[mask].mean()
tau = float(np.arctan2(my, mx))          # 그림 좌표(아래가 +y)에서 빛이 오는 쪽으로 밝아지는 방향
mag = float(np.sqrt(mx ** 2 + my ** 2) / (np.abs(gx[mask]).mean() + np.abs(gy[mask]).mean() + 1e-6))
info = dict(W=W, H=H, tau_deg=float(np.degrees(tau)), grad_ratio=mag, n_rocks=int(len(np.unique(rocks)) - 1), dark_thr=thr_dark)
print(json.dumps(info))
np.savez_compressed(os.path.join(out, 'analysis.npz'), flat=flat, L=L, moss=moss, crevice=crevice, lines=lines, bh=bh, rocks=rocks, seg=seg, info=json.dumps(info))

# ---------- 원본 해상도의 평평한 색 그림 (모델에 입힐 그림) ----------
full = cv2.imread(src)
msf = cv2.pyrMeanShiftFiltering(full, sp=9, sr=22, maxLevel=1)
rgbf = cv2.cvtColor(msf, cv2.COLOR_BGR2RGB).astype(np.float32) / 255
segf = slic(rgbf, n_segments=int(w0 * h0 / 70), compactness=12, start_label=0)
flatf = np.zeros_like(rgbf)
sums = np.zeros((segf.max() + 1, 3)); np.add.at(sums, segf.ravel(), rgbf.reshape(-1, 3))
cnt = np.bincount(segf.ravel(), minlength=segf.max() + 1)[:, None]
flatf = (sums / np.maximum(cnt, 1))[segf].astype(np.float32)      # 조각마다 평균 색 = 면마다 한 색
cv2.imwrite(os.path.join(out, 'flat_full.png'), cv2.cvtColor((flatf * 255).astype(np.uint8), cv2.COLOR_RGB2BGR))

# ---------- 확인용 그림 ----------
cv2.imwrite(os.path.join(out, 'a_flat.png'), cv2.cvtColor((flat * 255).astype(np.uint8), cv2.COLOR_RGB2BGR))
dbg = (flat * 255).astype(np.uint8).copy()
dbg[crevice] = (20, 20, 40); dbg[lines & ~crevice] = (255, 60, 60); dbg[moss] = (60, 220, 60)
cv2.imwrite(os.path.join(out, 'a_masks.png'), cv2.cvtColor(dbg, cv2.COLOR_RGB2BGR))
rng = np.random.default_rng(1); pal = rng.integers(40, 255, (rocks.max() + 1, 3)).astype(np.uint8); pal[0] = 0
cv2.imwrite(os.path.join(out, 'a_rocks.png'), pal[rocks])
