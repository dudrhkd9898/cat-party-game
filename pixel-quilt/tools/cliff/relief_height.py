# 그림 → 절벽: 음영으로 바위 앞면 높이를 추론하는 공통 코드 (2026-12-02)
#  relief_build.py(한 장짜리 부조)와 relief_rocks.py(바위 덩어리)가 같이 쓴다.
#  높이 = (A) 바위마다 볼록한 기본 형태: 가장자리는 둥글게 깎이고 가운데는 평평 (모서리 거리로)
#       + (B) 음영에서 읽은 면 기울기: 밝은 면 = 빛 쪽을 향함
#  면(얼룩 뺀 같은 밝기 조각)마다 기울기를 정하고, 모아서 푸리에 적분(Frankot-Chellappa)으로 하나의 표면으로 잇는다.
import json
import numpy as np, cv2
from scipy import ndimage as ndi


def light_dir(A):
    """그림 좌표(아래가 +y)에서 빛이 오는 쪽 (lx, ly)"""
    tau = np.radians(json.loads(str(A['info']))['tau_deg'])
    return np.cos(tau), np.sin(tau)


def rock_front_height(A, px, rocks=None):
    """바위 앞면 높이(m). 바위 안쪽 점에서만 의미 있음. 틈은 0. rocks = 바위 나누기(없으면 분석 결과)"""
    L, crevice = A['L'], A['crevice']
    if rocks is None: rocks = A['rocks']
    H, W = L.shape
    lx, ly = light_dir(A)
    inside = ~crevice
    loc = cv2.GaussianBlur(L, (0, 0), W / 22)
    P = np.zeros((H, W), np.float32); Q = np.zeros((H, W), np.float32)
    offset = np.zeros((H, W), np.float32)
    for r in np.unique(rocks):
        if r == 0: continue
        m = (rocks == r) & inside
        if m.sum() < 9: continue
        ys, xs = np.nonzero(m)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        sub = m[y0:y1, x0:x1]
        dt = ndi.distance_transform_edt(np.pad(sub, 1))[1:-1, 1:-1]
        R = max(dt.max(), 1.0)
        gy_, gx_ = np.gradient(cv2.GaussianBlur(dt.astype(np.float32), (0, 0), 1.0))
        gn = np.sqrt(gx_ ** 2 + gy_ ** 2) + 1e-6
        ox, oy = -gx_ / gn, -gy_ / gn                     # 바깥쪽 방향
        edge = max(2.0, 0.42 * R)
        w_e = np.clip(1 - dt / edge, 0, 1)                # 가장자리 1 → 안쪽 0
        slope_e = 1.1 * w_e                               # 가장자리 경사 (약 48도)
        # 음영 기울기: 면 밝기 - 바위 평균 (같은 면은 같은 값이라 면이 평평하게 나옴)
        Lr = L[y0:y1, x0:x1]
        s_ = (Lr - Lr[sub].mean()) / (Lr[sub].std() + 0.02)
        slope_s = np.clip(s_, -2, 2) * 0.5 * (1 - 0.6 * w_e)
        p_ = -(slope_e * ox + slope_s * lx); q_ = -(slope_e * oy + slope_s * ly)
        Pb = P[y0:y1, x0:x1]; Pb[sub] = p_[sub]
        Qb = Q[y0:y1, x0:x1]; Qb[sub] = q_[sub]
        size_m = np.sqrt(sub.sum()) * px
        ob = offset[y0:y1, x0:x1]
        ob[sub] = 0.15 + 0.25 * min(size_m, 2.2) + 0.6 * float(Lr[sub].mean() - loc[y0:y1, x0:x1][sub].mean())   # 큰 바위·밝은 바위는 앞으로
    # 푸리에 적분 (경사는 m/m, 픽셀 단위로 바꿔서)
    Pp, Qp = P * px, Q * px
    u = np.fft.fftfreq(W)[None, :] * 2 * np.pi; v = np.fft.fftfreq(H)[:, None] * 2 * np.pi
    den = u ** 2 + v ** 2; den[0, 0] = 1
    Hh = (-1j * u * np.fft.fft2(Pp) - 1j * v * np.fft.fft2(Qp)) / den
    Hh[0, 0] = 0
    shape = np.real(np.fft.ifft2(Hh)).astype(np.float32)
    # 바위마다: 가장자리 높이를 0에 맞추고 바위 앞뒤 위치를 더함
    base = np.zeros((H, W), np.float32)
    for r in np.unique(rocks):
        if r == 0: continue
        m = (rocks == r) & inside
        if m.sum() < 9: continue
        rim = m & ~cv2.erode(m.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
        base[m] = shape[m] - (np.median(shape[rim]) if rim.any() else shape[m].min())
    return np.maximum(base, 0) + offset


def crack_mask(A):
    """금: 바위 안쪽의 가는 어두운 선 (0~1, 살짝 흐리게)"""
    inside = ~A['crevice']
    dt_all = ndi.distance_transform_edt(inside)
    crack = (A['lines'] & inside & (dt_all > 2)).astype(np.float32)
    return cv2.GaussianBlur(crack, (0, 0), 0.7)
