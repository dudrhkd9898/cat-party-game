# 지형 분석: 단 높이, 단마다 이어진 큰 덩어리, 벽 앞면(+x 쪽) 위치
import numpy as np
from scipy import ndimage
H = np.load(__import__('os').path.join(__import__('os').path.dirname(__file__), 'H.npy')); xs = np.load(__import__('os').path.join(__import__('os').path.dirname(__file__), 'xs.npy'))
R = 0.04
LEVELS = [0.0, 0.5, 2.24, 5.2, 8.1, 12.66]

def comp_mask(L):
    """높이 L 이상인 곳 중 가장 큰 이어진 덩어리"""
    m = H >= L - 0.01
    lab, n = ndimage.label(m)
    if n == 0: return m
    sz = ndimage.sum(m, lab, range(1, n + 1))
    return lab == (np.argmax(sz) + 1)

def face_x(L):
    """줄(y)마다 높이 L 덩어리의 가장 앞(+x) 위치. 없으면 nan"""
    m = comp_mask(L)
    xf = np.full(len(xs), np.nan)
    for j in range(len(xs)):
        idx = np.where(m[j])[0]
        if len(idx): xf[j] = xs[idx.max()] + R / 2
    return xf

def h_at(x, y):
    i = np.clip(np.round((x - xs[0]) / R).astype(int), 0, len(xs) - 1)
    j = np.clip(np.round((y - xs[0]) / R).astype(int), 0, len(xs) - 1)
    return H[j, i]

if __name__ == '__main__':
    for L in LEVELS[1:]:
        xf = face_x(L)
        ok = ~np.isnan(xf)
        print(L, 'rows', ok.sum(), 'x range', np.nanmin(xf).round(2), np.nanmax(xf).round(2))
