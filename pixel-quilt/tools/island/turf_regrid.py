# 냥봉섬 풀결: 칸 크기가 들쭉날쭉한 픽셀 그림(AI 로 만든 그림 등)을 고른 칸에 다시 찍는다.
# 실행(pixel-quilt 폴더에서):
#   python3 tools/island/turf_regrid.py <그림.png> <결과.png> [--cell 14] [--pitch 14.5] [--colors 6] [--native <결과_1배.png>]
#   그림(바탕 투명)마다:
#     ① 그림 전체의 색을 --colors 가지로 묶음(어두운 것부터)
#     ② 색이 바뀌는 자리를 세로·가로로 모아 칸의 경계(금)를 찾음. 너무 가까운 금(--pitch 의 0.62배 미만, 흐릿하게 번진 반 칸)은 하나로,
#        너무 먼 사이는 --pitch 간격으로 고르게 나눔
#     ③ 칸마다 가장 많은 색 하나로 칠함(칸의 절반 넘게 바탕이면 빈 칸)
#   결과 = 그림마다 원래 자리 가까이에 놓은 한 장(한 칸 = --cell 점, 모든 칸이 한 격자에 맞음, 바탕 투명).
#   --native 를 주면 한 칸 = 한 점으로 줄인 것도 저장.
#   turf_sheet_shaded.py 에 넣을 때는 --grid 에 --cell 값을 줌.
import argparse
import numpy as np, cv2
from scipy import ndimage
from scipy.signal import find_peaks
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('sheet'); ap.add_argument('out')
ap.add_argument('--cell', type=int, default=14); ap.add_argument('--pitch', type=float, default=14.5)
ap.add_argument('--colors', type=int, default=6); ap.add_argument('--native', default='')
a = ap.parse_args(); K, P0, C = a.colors, a.pitch, a.cell

im = cv2.imread(a.sheet, cv2.IMREAD_UNCHANGED)
if im.ndim < 3 or im.shape[2] < 4: raise SystemExit('바탕이 투명한 그림(PNG)이어야 함')
im = im.astype(np.int32); fg = im[..., 3] > 127; H, W = fg.shape
lab, n = ndimage.label(fg, structure=np.ones((3, 3)))
boxes = [(sl[1].start, sl[0].start, sl[1].stop, sl[0].stop) for i, sl in enumerate(ndimage.find_objects(lab)) if (lab[sl] == i + 1).sum() > 2000]
# ① 색 묶기(같은 결과가 나오게 난수 고정)
cv2.setRNGSeed(7)
_, lbl, cen = cv2.kmeans(im[fg][:, :3].astype(np.float32), K, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 60, 0.5), 5, cv2.KMEANS_PP_CENTERS)
order = np.argsort(cen @ np.array([0.114, 0.587, 0.299], np.float32)); rank = np.empty(K, int); rank[order] = np.arange(K)
cls = np.full(fg.shape, K, np.int32); cls[fg] = rank[lbl.ravel()]                       # K = 바탕
pal = np.array([cen[order[i]][::-1] for i in range(K)]).round().astype(np.uint8)       # RGB, 어두운 것부터

def grid(c, axis):
    """그림 하나(c)의 칸 경계 자리들. axis 0 = 세로 금(가로 위치), 1 = 가로 금"""
    d = np.diff(c, axis=1 if axis == 0 else 0) != 0
    prof = np.convolve(d.sum(axis=0 if axis == 0 else 1).astype(float), np.ones(3) / 3, mode='same')
    pk, pr = find_peaks(prof, distance=5, height=max(2.0, prof.max() * 0.08))
    pos, wt = list((pk + 1).astype(float)), list(pr['peak_heights'])
    merged = True
    while merged:                                                                       # 가까운 금 합치기(높이로 가중 평균)
        merged = False
        for i in range(len(pos) - 1):
            if pos[i + 1] - pos[i] < 0.62 * P0:
                w = wt[i] + wt[i + 1]; pos[i] = (pos[i] * wt[i] + pos[i + 1] * wt[i + 1]) / w; wt[i] = w
                del pos[i + 1], wt[i + 1]; merged = True; break
    full = []
    for p, q in zip(pos[:-1], pos[1:]):                                                 # 먼 사이는 고르게 나눔
        k = max(1, int(round((q - p) / P0))); full += [p + (q - p) * t / k for t in range(k)]
    return [int(round(v)) for v in full + [pos[-1]]]

GW, GH = -(-W // C), -(-H // C)
can = np.zeros((GH, GW, 4), np.uint8); taken = np.zeros((GH, GW), bool)
for (x0, y0, x1, y1) in sorted(boxes, key=lambda b: (b[1], b[0])):
    ox, oy = max(0, x0 - 2), max(0, y0 - 2); c = cls[oy:y1 + 2, ox:x1 + 2]
    gx, gy = grid(c, 0), grid(c, 1)                                                    # ②
    g = np.full((len(gy) - 1, len(gx) - 1), -1, int)
    for j in range(len(gy) - 1):                                                        # ③
        for i in range(len(gx) - 1):
            cell = c[gy[j]:gy[j + 1], gx[i]:gx[i + 1]].ravel()
            if cell.size == 0: continue
            cnt = np.bincount(cell, minlength=K + 1)
            if cnt[:K].sum() >= 0.5 * cell.size: g[j, i] = int(cnt[:K].argmax())
    ys, xs = np.nonzero(g >= 0); g = g[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    left, top = int(round((ox + gx[xs.min()]) / C)), int(round((oy + gy[ys.min()]) / C))    # 원래 자리 가까이
    h, w = g.shape; m = g >= 0; reg = (slice(top, top + h), slice(left, left + w))
    if top + h > GH or left + w > GW or (taken[reg] & m).any(): raise SystemExit('그림이 겹치거나 밖으로 나감: --cell 을 바꿔 보기')
    can[reg][m] = np.concatenate([pal[g[m]], np.full((m.sum(), 1), 255, np.uint8)], axis=1); taken[reg] |= m
    print('그림', (x0, y0), '→ 칸', (left, top), '크기', (w, h), '· 칸 폭', np.diff(gx).min(), '~', np.diff(gx).max(), '점 · 칸 높이', np.diff(gy).min(), '~', np.diff(gy).max(), '점')
Image.fromarray(can, 'RGBA').resize((GW * C, GH * C), Image.NEAREST).save(a.out)
if a.native: Image.fromarray(can, 'RGBA').save(a.native)
print('그림', len(boxes), '개 · 색', ['#%02X%02X%02X' % tuple(int(v) for v in p) for p in pal], '· 결과', (GW * C, GH * C), '(칸', (GW, GH), ')')
