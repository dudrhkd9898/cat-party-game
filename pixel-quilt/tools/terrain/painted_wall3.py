# 그림 절벽 3판 (2026-12-05, 사용자가 정리한 패턴)
# 벽 밝기를 0~3 네 단계로 칠한다 (3 = 밝은 테두리, 2 = 면, 1 = 어두워지는 곳, 0 = 어두운 띠).
#  - 가로(왼쪽→오른쪽, 해가 왼쪽): 기둥마다  3 2222222 111 0000 | 3 222222 11 000 ...
#      기둥 왼쪽 끝 1칸 밝음 → 넓은 면 → 오른쪽으로 갈수록 어두워져 오른쪽 끝이 어두운 띠 → 바로 다음 기둥의 밝은 1칸
#  - 세로(위→아래): 덩어리마다  222222 111 0 | 33 222222 ...
#      덩어리 아래쪽이 어두워지다 어두운 1줄 → 바로 아래 덩어리 윗머리 밝은 2줄
#  - 경계는 곧지 않게: 천천히 굽이치고 2~6줄마다 1칸씩 들쑥날쑥
# 실제로 튀어나온 턱(모양)도 둠: 윗면을 45°로 깎은 얇은 판. 빛과 그림자로 명암이 생기고 모서리에 밝은 선이 그려짐.
# 턱 둘레에는 어두운 줄무늬를 그리지 않음(밝은 테두리만).
import numpy as np
from painted_wall import Ring, _walk, _wave, TEX

BASE = np.array([0xa1, 0x8a, 0x8e], float)
TINT = np.array([0.99, 0.965, 1.035])        # 어두운 쪽은 보라 쪽으로
LEVEL = {3: (1.20, None), 2: (1.0, None), 1: (0.90, 0.5), 0: (0.79, 1.0)}   # (밝기 배율, 보라 섞는 정도)

DEFAULT = dict(
    W_COL=(0.22, 0.50),      # 그림 속 기둥 너비 (m)
    N0=(6, 11),              # 어두운 띠(0) 너비 (칸, 128칸 = 1m)
    N1=(0.5, 0.8),           # 어두워지는 곳(1) 너비 = 0 너비 × 이 비율
    N3=(1, 2),               # 밝은 테두리(3) 너비 (칸)
    BLOCK=(0.35, 1.0),       # 가로 마디 간격 (m)
)


def columns(L, rng, prm=DEFAULT):
    cols, s = [], 0.0
    while s < L:
        w = rng.uniform(*prm['W_COL']); cols.append([s, w]); s += w
    over = s - L
    if cols[-1][1] - over > prm['W_COL'][0] * 0.6: cols[-1][1] -= over
    else: cols.pop(); cols[-1][1] = L - cols[-1][0]
    return cols


def _bnd(base, n, rng, amp_wave=2.2):
    """곧지 않은 경계: 천천히 굽이침 + 간헐적 1칸 들쑥날쑥"""
    return base + _wave(n, rng, (30, 80), amp_wave) + _walk(n, rng, (2, 6), 1)


def paint(L, H, cols, rng, ledges=(), prm=DEFAULT, sun_left=True):
    """L(m) × H(m) 벽 그림 (행 0 = 바닥, 위가 큰 행). ledges = [(u0, u1, z_top), ...] 턱 자리(m): 둘레엔 어두운 줄무늬 없음"""
    W, Ht = int(round(L * TEX)), int(round(H * TEX))
    lv = np.full((Ht, W), 2, int)
    ys = np.arange(Ht); xs = np.arange(W)
    for a, w in cols:
        u0, u1 = int(round(a * TEX)), int(round((a + w) * TEX))
        cw = u1 - u0
        if cw < 8: continue
        # ---- 가로 패턴: 3 | 2... | 1... | 0... (해가 오른쪽이면 거울)
        has0 = rng.random() < 0.85
        n0 = int(rng.integers(*prm['N0'], endpoint=True)) if has0 else 0
        n1 = max(2, int(round((n0 or 6) * rng.uniform(*prm['N1']))))
        n3 = int(rng.integers(*prm['N3'], endpoint=True))
        b3 = _bnd(np.full(Ht, n3), Ht, rng, 0.5)                    # 3 → 2 경계 (왼쪽에서 칸 수)
        b1 = _bnd(np.full(Ht, cw - n0 - n1), Ht, rng)               # 2 → 1
        b0 = _bnd(np.full(Ht, cw - n0), Ht, rng) if n0 else np.full(Ht, cw)   # 1 → 0
        rel = xs[None, u0:u1] - u0                                  # 기둥 안 위치
        if not sun_left: rel = cw - 1 - rel
        code = np.where(rel < b3[:, None], 3, np.where(rel < b1[:, None], 2, np.where(rel < b0[:, None], 1, 0)))
        # ---- 세로 패턴: 덩어리 아래 111 0 / 아래 덩어리 윗머리 33
        y = Ht
        vcode = np.full((Ht, cw), 2, int)
        while True:
            y -= int(rng.uniform(*prm['BLOCK']) * TEX)
            if y < 12: break
            if rng.random() > 0.7: continue
            line = y + _bnd(np.zeros(cw, int), cw, rng, 1.2)        # 마디 선 (기둥 너비만큼, 굽이침)
            m1 = int(rng.integers(2, 5)); m0 = int(rng.integers(1, 3)); m3 = 2
            for j in range(cw):
                yb = line[j]
                # 위 덩어리 아래쪽 (행 번호가 큰 쪽이 위)
                vcode[np.clip(yb + 1, 0, Ht - 1):np.clip(yb + 1 + m0, 0, Ht), j] = 0
                seg = slice(np.clip(yb + 1 + m0, 0, Ht), np.clip(yb + 1 + m0 + m1, 0, Ht))
                vcode[seg, j] = np.minimum(vcode[seg, j], 1)
                vcode[np.clip(yb + 1 - m3, 0, Ht):np.clip(yb + 1, 0, Ht), j] = 3   # 아래 덩어리 윗머리
        # 합치기: 세로 0/1은 더 어둡게, 세로 3은 어두운 띠가 아닌 곳만 밝게
        out = np.where(vcode <= 1, np.minimum(code, vcode), np.where((vcode == 3) & (code >= 2), 3, code))
        lv[:, u0:u1] = out
    # 꼭대기(풀 아래) 1~2줄은 1
    top = Ht - 2 + _walk(W, rng, (2, 5), 1)
    for x in range(W): lv[min(top[x], Ht - 1):, x] = np.minimum(lv[min(top[x], Ht - 1):, x], 1)
    # 턱 둘레: 어두운 줄무늬 없음 (0, 1 → 2), 밝은 테두리(3)는 남김
    for lu0, lu1, zt in ledges:
        x0, x1 = int(lu0 * TEX), int(lu1 * TEX)
        if x1 <= x0: continue
        n = x1 - x0
        lo = int((zt - 0.10) * TEX) + _walk(n, rng, (2, 5), 2)        # 들쑥날쑥한 경계로 (네모나게 비지 않게)
        hi = int((zt + 0.04) * TEX) + _walk(n, rng, (2, 5), 2)
        for i, x in enumerate(range(max(x0, 0), min(x1, W))):
            col = lv[max(lo[i], 0):min(hi[i], Ht), x]; col[col < 2] = 2
    # 색
    img = np.zeros((Ht, W, 3))
    for k, (mul, tint) in LEVEL.items():
        c = BASE * mul * (1 if tint is None else (1 - tint) + tint * TINT)
        img[lv == k] = np.minimum(c, 255)
    return np.clip(img, 0, 255).astype(np.uint8), lv


def ledge_mesh(pts, u0, u1, zb, zt, d, step=0.08):
    """윤곽 위 둘레 u0~u1, 높이 zb~zt에 앞으로 d만큼 나온 얇은 판(윗면 45° 깎음). 삼각형 + 무늬 좌표(u, z)"""
    R = Ring(pts)
    us = list(np.arange(u0, u1, step)) + [u1]
    prof = [(0.0, zb), (d, zb), (d, zt - d), (0.0, zt)]          # (앞으로 나온 정도, 높이): 아랫면 → 앞면 → 깎은 윗면
    tris, uvs = [], []
    P = []
    for u in us:
        q, n = R.at(u); P.append([(np.r_[q + n * o, z], (u, z)) for o, z in prof])
    def add(t, tu, want):
        nrm = np.cross(t[1] - t[0], t[2] - t[0])
        if np.dot(nrm, want) < 0: t = t[::-1]; tu = tu[::-1]
        tris.append(t); uvs.append(tu)
    for i in range(len(us) - 1):
        q, n = R.at((us[i] + us[i + 1]) / 2); n3 = np.r_[n, 0.0]
        wants = [np.array([0, 0, -1.0]), n3, n3 + np.array([0, 0, 1.0])]   # 아랫면, 앞면, 깎은 윗면
        for k in range(len(prof) - 1):
            (A, ua), (Bv, ub) = P[i][k], P[i][k + 1]
            (C, uc), (D, ud) = P[i + 1][k + 1], P[i + 1][k]
            add((A, D, C), (ua, ud, uc), wants[k]); add((A, C, Bv), (ua, uc, ub), wants[k])
    # 양 끝 막음
    for i, sgn in ((0, -1), (len(us) - 1, 1)):
        q0, _ = R.at(us[i]); q1, _ = R.at(us[i] + 0.01 * sgn)
        want = np.r_[(q1 - q0) / max(np.linalg.norm(q1 - q0), 1e-9), 0.0]
        ring = [p for p, _ in P[i]]; uv = [t for _, t in P[i]]
        for a, b in ((0, 1), (1, 2)):
            add((ring[0], ring[a + 1], ring[b + 1]), (uv[0], uv[a + 1], uv[b + 1]), want)
    return tris, uvs
