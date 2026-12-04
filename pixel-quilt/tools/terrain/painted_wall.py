# 그림으로 깊이를 내는 기둥 절벽 (2026-12-05, beatender 영상 재분석 규칙)
# 모양: 넓은 기둥 면을 조금씩 앞뒤로 어긋나게(계단) + 몇 도씩 비틈 → 진짜 모서리에는 그리는 단계에서 밝은 선이 저절로 생김.
#       홈을 파거나 가로 마디를 모양으로 만들지 않음.
# 그림(무늬 그림, 128칸 = 1m): 깊이는 색으로
#   - 면 바탕: 거의 평평. 덩어리(가로 무늬 사이)마다 밝기 ±6%
#   - 세로 어두운 무늬: 들어간 기둥 쪽, 진짜 모서리 바로 옆. 두께 3~5칸, 모서리 쪽은 곧고 반대쪽만 2~6줄마다 1칸씩 들쑥날쑥,
#     가로 무늬와 만나면 불룩, 끝은 가늘어지다 끊기고 옆으로 비켜 다시 시작. 색 = 면 × 0.78~0.86(모서리 쪽이 더 어두움), 보라 쪽으로
#   - 어두운 무늬 옆 밝은 색: 1칸, 면 × 1.17
#   - 가로 무늬: 턱(위 밝은 1~2칸 + 아래 어두운 2~3칸) / 덩어리 경계(번지는 어두운 띠 3~5칸, 아래 덩어리가 5~10% 밝음). 기둥 1~2개 너비만
#   - 가끔 넓고 흐린 그늘 면(기둥 너비 40~70%)
import numpy as np
from shapely.geometry import Polygon

TEX = 128                           # 1m = 128칸
BASE = np.array([0xa1, 0x8a, 0x8e], float)   # 낮 절벽 바탕 (영상에서 잰 색)
TINT = np.array([0.99, 0.965, 1.035])        # 어두운 무늬: 보라 쪽으로

DEFAULT = dict(
    W_COL=(0.22, 0.50),      # 기둥 면 너비 (m) — 모양이 아니라 그림 속 기둥
    P_STEP=(0.03, 0.07),     # 기둥마다 앞으로 나온 정도 (m) → 옆 기둥과 계단 (깎은 모서리 깊이보다 크게)
    TILT=(-0.015, 0.015),    # 기둥 면 양 끝 차이 (m)
    MARK_W=(8, 12),          # 세로 어두운 무늬 두께 (칸, 128칸 = 1m)
)


class Ring:
    def __init__(self, pts):
        self.p = np.asarray(pts, float)
        seg = np.roll(self.p, -1, axis=0) - self.p
        self.len = np.linalg.norm(seg, axis=1)
        self.cum = np.r_[0, np.cumsum(self.len)]
        self.L = self.cum[-1]
        d = seg / np.maximum(self.len[:, None], 1e-9)
        self.n = np.c_[d[:, 1], -d[:, 0]]

    def at(self, s):
        s = s % self.L
        i = min(np.searchsorted(self.cum, s, side='right') - 1, len(self.len) - 1)
        t = (s - self.cum[i]) / max(self.len[i], 1e-9)
        return self.p[i] + (np.roll(self.p, -1, axis=0)[i] - self.p[i]) * t, self.n[i]


def columns(L, rng, prm=DEFAULT):
    """둘레 L을 기둥 [시작, 너비, 나온 정도, 비틈]으로"""
    cols, s = [], 0.0
    while s < L:
        w = rng.uniform(*prm['W_COL']); cols.append([s, w, rng.uniform(*prm['P_STEP']), rng.uniform(*prm['TILT'])]); s += w
    over = s - L
    if cols[-1][1] - over > prm['W_COL'][0] * 0.6: cols[-1][1] -= over
    else: cols.pop(); cols[-1][1] = L - cols[-1][0]
    return cols


def wall_geometry(pts, z0, z1, cols, s0=0.0, sun=None, chamfer=(0.015, 0.03)):
    """기둥 벽 삼각형 + 무늬 좌표(u = 둘레 길이 m, v = 높이 m). 기둥 사이는 계단 면으로 이음.
    정면에서 보면 계단 옆면은 안 보여서 모서리 선이 안 생김 → 기둥마다 해 쪽 모서리를 45°로 깎은 좁은 면(chamfer)을 둠.
    이 깎은 면이 해를 받아 밝은 띠가 되고, 앞면과 꺾이는 곳에 손그림 밝은 선이 생김(진짜 모서리)"""
    R = Ring(pts)
    ring, us = [], []
    rng = np.random.default_rng(len(cols))
    for a, w, p, tl in cols:
        c = rng.uniform(*chamfer) if chamfer else 0.0
        q0, n0 = R.at(s0 + a); q1, _ = R.at(s0 + a + w)
        fwd = (q1 - q0) / max(np.linalg.norm(q1 - q0), 1e-9)
        at_start = sun is None or np.dot(fwd, sun) < 0         # 해가 기둥 시작 쪽에 있으면 시작 모서리를 깎음
        pa, pb = max(p + tl, 0.0), max(p - tl, 0.0)
        pts_col = [(a, pa - c), (a + c, pa), (a + w, pb)] if at_start else [(a, pa), (a + w - c, pb), (a + w, pb - c)]
        for ss, pp in pts_col:
            q, n = R.at(s0 + ss); ring.append(q + n * pp); us.append(ss)
    ring = np.array(ring); n = len(ring)
    tris, uvs = [], []
    for i in range(n):
        j = (i + 1) % n
        p, q = ring[i], ring[j]
        ua, ub = us[i], us[j] if j else R.L
        A, Bv, C, D = np.r_[p, z0], np.r_[q, z0], np.r_[q, z1], np.r_[p, z1]
        tris += [(A, Bv, C), (A, C, D)]
        uvs += [((ua, z0), (ub, z0), (ub, z1)), ((ua, z0), (ub, z1), (ua, z1))]
    return tris, uvs, ring


def _walk(n, rng, every=(2, 6), amp=2):
    """간헐적으로 1칸씩 들쑥날쑥 (2~6줄마다 -1/0/+1, ±amp 안에서)"""
    out = np.zeros(n, int); v = 0; i = 0
    while i < n:
        run = int(rng.integers(*every, endpoint=True))
        out[i:i + run] = v; i += run
        v = int(np.clip(v + rng.choice([-1, 0, 0, 1]), -amp, amp))
    return out


def _wave(n, rng, wl=(40, 90), amp=2.5):
    """느린 굽이 (직선 느낌 없애기): 무작위 점을 코사인으로 이음"""
    out = np.zeros(n); x = 0; v0 = rng.uniform(-amp, amp)
    while x < n:
        L = int(rng.uniform(*wl)); v1 = rng.uniform(-amp, amp)
        t = np.arange(min(L, n - x)) / L
        out[x:x + len(t)] = v0 + (v1 - v0) * (1 - np.cos(np.pi * t)) / 2
        x += L; v0 = v1
    return np.round(out).astype(int)


def paint(L, H, cols, rng, prm=DEFAULT, sun_left=True):
    """둘레 L(m) × 높이 H(m) 벽 그림 (행 0 = 바닥). 모양은 평평한 벽, 깊이는 모두 그림으로.
    sun_left: 해가 그림의 왼쪽(u가 작은 쪽)에 있음 → 어두운 무늬 왼쪽·위쪽 밝은 테두리가 더 밝음"""
    W, Ht = int(round(L * TEX)), int(round(H * TEX))
    ys = np.arange(Ht)
    # 어두운 세로 무늬가 없는 경계는 밝기 차이도 없어야 함 → 그런 경계의 기둥은 합침
    merged = [list(cols[0])]
    for c in cols[1:]:
        if rng.random() < 0.75: merged.append(list(c))
        else: merged[-1][1] += c[1]
    cols = merged
    # 기둥 경계: 곧은 세로선이 아니라 천천히 굽이치는 선
    bounds = [int(round(a * TEX)) for a, *_ in cols] + [W]
    bpath = [b + _wave(Ht, rng, (40, 100), 2.5) for b in bounds]
    bpath[0] = np.zeros(Ht, int); bpath[-1] = np.full(Ht, W)
    shade = np.ones((Ht, W))
    xs = np.arange(W)
    colmask = []
    breaks = {}
    for ci in range(len(cols)):
        m = (xs[None, :] >= bpath[ci][:, None]) & (xs[None, :] < bpath[ci + 1][:, None])
        colmask.append(m)
        cw = bounds[ci + 1] - bounds[ci]
        hs, y = [], 0
        while True:                                     # 가로 무늬: 0.35~1.0m 간격 (기둥마다 따로)
            y += int(rng.uniform(0.35, 1.0) * TEX)
            if y > Ht - 10: break
            if rng.random() < 0.7: hs.append(y)
        # 가로 경계도 굽이치게 (기둥 너비 안에서 ±2칸)
        lines = [(yb + _wave(W, rng, (12, 30), 1.8)) for yb in hs]
        breaks[ci] = lines
        b = rng.uniform(0.96, 1.04)
        below = np.zeros((Ht, W), bool)
        level = np.full((Ht, W), b)
        for ln in lines:
            above = ys[:, None] > ln[None, :]
            b = b / rng.uniform(1.04, 1.08)            # 위 덩어리가 조금 더 어두움(아래가 나와 빛 받음)
            level = np.where(above, b, level)
        shade = np.where(m, level, shade)
        # 넓고 흐린 그늘 면 (가장자리도 굽이침)
        if rng.random() < 0.15:
            span = max(6, int(cw * rng.uniform(0.4, 0.7)))
            edge = bpath[ci] if rng.random() < 0.5 else None
            for y in range(Ht):
                x0 = bpath[ci][y] if edge is not None else bpath[ci + 1][y] - span
                t = np.clip((xs - x0) / span, 0, 1) if edge is not None else np.clip((x0 + span - xs) / span, 0, 1)
                k = 1 - 0.10 * (1 - t) ** 0.8
                inside = (xs >= x0) & (xs < x0 + span)
                shade[y, inside] *= k[inside]
    # 덩어리 밝기 경계가 곧은 선으로 보이지 않게 가로로 살짝 번지게 (5칸)
    k5 = np.array([1, 2, 3, 2, 1], float) / 9
    sp = np.pad(shade, ((0, 0), (2, 2)), mode='edge')
    shade = sum(k5[i] * sp[:, i:i + W] for i in range(5))
    face = np.tile(BASE, (Ht, W, 1)) * shade[..., None]
    Kd = np.ones((Ht, W))          # 어두운 무늬 배율 (1 = 없음)
    Kl = np.ones((Ht, W))          # 밝은 테두리 배율
    LS, LS2, LW, LW2 = (1.22, 1.08, 1.12, 1.04)          # 해 쪽 테두리 / 반대쪽 테두리 (영상: 1px 1.18~1.34, 다음 1~2px 1.04~1.14)

    def put_light(y, x, k):
        if 0 <= y < Ht and 0 <= x < W and Kd[y, x] >= 1: Kl[y, x] = max(Kl[y, x], k)

    def vband(cpath, y0, y1, wbase):
        """세로 어두운 무늬: 가운데 선 cpath(y), 양쪽 가장자리 모두 간헐적으로 1칸씩 들쑥날쑥(±2), 양쪽에 밝은 테두리"""
        n = y1 - y0
        if n < 6: return
        thick = _wave(n, rng, (25, 60), wbase * 0.22)            # 두께가 길이를 따라 천천히 굵어졌다 가늘어짐
        wl = np.maximum(1, wbase // 2 + thick // 2 + _walk(n, rng, (2, 6), 1)); wr = np.maximum(1, wbase - wbase // 2 + thick - thick // 2 + _walk(n, rng, (2, 6), 1))
        cutl = [int(rng.integers(0, 4)), int(rng.integers(0, 4))]; cutr = [int(rng.integers(0, 4)), int(rng.integers(0, 4))]
        for i, y in enumerate(range(y0, y1)):
            # 끝은 뾰족하지 않고 뭉툭하게, 왼쪽·오른쪽 가장자리가 끝나는 줄이 조금씩 다름(깨진 돌 끝)
            l = wl[i] if cutl[0] <= i < n - cutl[1] else max(1, wl[i] - 3)
            r = wr[i] if cutr[0] <= i < n - cutr[1] else max(1, wr[i] - 3)
            c = cpath[y]; xa, xb = c - l, c + r
            if xb - xa < 1: continue
            for x in range(max(xa, 0), min(xb + 1, W)):
                t = (x - xa) / max(xb - xa, 1)
                k = 0.78 + 0.06 * (t if sun_left else 1 - t)   # 해 반대쪽(그늘 쪽)이 조금 더 밝게 빠짐
                if x in (xa, xb): k = max(k, 0.87)              # 가장자리 1칸은 살짝 덜 어둡게(번짐)
                Kd[y, x] = min(Kd[y, x], k)
            # 밝은 테두리: 실루엣을 따라 바로 붙여서
            sl, sr = (LS, LW) if sun_left else (LW, LS)
            s2l, s2r = (LS2, LW2) if sun_left else (LW2, LS2)
            if rng.random() > 0.08: put_light(y, xa - 1, sl); put_light(y, xa - 2, s2l)
            if rng.random() > 0.08: put_light(y, xb + 1, sr); put_light(y, xb + 2, s2r)

    def hband(cx0, cx1, line, thick):
        """가로 어두운 무늬: 굽이치는 선 line(x), 위아래 가장자리 들쑥날쑥(±1), 위(해 쪽)는 진한 밝은 테두리, 아래는 옅게"""
        n = cx1 - cx0
        if n < 6: return
        up = thick // 2 + _walk(n, rng, (2, 5), 1); dn = thick - thick // 2 + _walk(n, rng, (2, 5), 1)
        for i, x in enumerate(range(cx0, cx1)):
            if not 0 <= x < W: continue
            e = min(i, n - 1 - i); sc = 1.0 if e >= 2 else 0.6
            yc = line[x]; ya, yb = yc - int(round(dn[i] * sc)), yc + int(round(up[i] * sc))
            for y in range(max(ya, 0), min(yb + 1, Ht)):
                t = (y - ya) / max(yb - ya, 1)
                k = 0.80 + 0.05 * t
                if y in (ya, yb): k = max(k, 0.87)
                Kd[y, x] = min(Kd[y, x], k)
            if rng.random() > 0.1: put_light(yb + 1, x, LS); put_light(yb + 2, x, LS2)
            if rng.random() > 0.1: put_light(ya - 1, x, LW); put_light(ya - 2, x, LW2)

    for ci in range(len(cols)):
        # 기둥 경계를 따라 세로 무늬 (마디마다 끊기고 옆으로 비켜 다시)
        if ci + 1 < len(cols):
            wbase = int(rng.integers(*prm['MARK_W'], endpoint=True))
            cuts = sorted(int(ln[min(bounds[ci + 1], W - 1)]) for ln in breaks.get(ci, []) + breaks.get(ci + 1, []) if rng.random() < 0.6)
            # 끊는 자리: 옆 기둥 가로 무늬 높이 + 0.3~1.0m마다 무작위
            y = 0
            while True:
                y += int(rng.uniform(0.3, 1.0) * TEX)
                if y >= Ht: break
                cuts.append(y)
            cuts = sorted(set(cuts))
            y = 0
            for c in cuts + [Ht]:
                if c - y < 12: continue
                if c < Ht and rng.random() < 0.25: continue    # 가끔은 안 끊고 이어감
                gap = int(rng.uniform(0.02, 0.07) * TEX) if c < Ht else 0
                shift = int(rng.integers(-3, 4))
                if rng.random() < 0.85:                         # 가끔은 한 토막을 통째로 비움
                    vband(bpath[ci + 1] + shift, y, c - gap // 2, wbase + int(rng.integers(-2, 3)))
                y = c + gap - gap // 2
        # 기둥 안 짧은 무늬
        if rng.random() < 0.25:
            x0 = int(rng.uniform(bounds[ci] + 0.3 * (bounds[ci + 1] - bounds[ci]), bounds[ci] + 0.7 * (bounds[ci + 1] - bounds[ci])))
            ya = int(rng.uniform(0, 0.6) * Ht)
            vband(x0 + _wave(Ht, rng, (30, 60), 1.5), ya, min(Ht, ya + int(rng.uniform(0.15, 0.4) * Ht)), max(4, int(rng.integers(*prm['MARK_W'], endpoint=True)) - 3))
        for ln in breaks[ci]:
            hband(bounds[ci] + int(rng.integers(0, 3)), bounds[ci + 1] - int(rng.integers(0, 3)), ln, int(rng.integers(3, 6, endpoint=True)))
    # 꼭대기 풀 아래 그늘 (굽이침)
    top = Ht - 2 + _walk(W, rng, (2, 5), 1)
    for x in range(W):
        Kd[min(top[x], Ht - 1):, x] = np.minimum(Kd[min(top[x], Ht - 1):, x], 0.84)
    img = np.where((Kd < 1)[..., None], face * Kd[..., None] * TINT, face * Kl[..., None])
    return np.clip(img, 0, 255).astype(np.uint8)


def _old_paint_unused():
    pass


def _dark(c, k): return c * k * TINT


def paint_v1(L, H, cols, rng, prm=DEFAULT):
    """둘레 L(m) × 높이 H(m) 벽 그림. 반환: (H*TEX, L*TEX, 3) 0~255, 아래 줄이 위(높은 곳)가 되게 뒤집지 않은 상태(행 0 = 바닥)"""
    W, Ht = int(round(L * TEX)), int(round(H * TEX))
    img = np.tile(BASE, (Ht, W, 1)).astype(float)
    shade = np.ones((Ht, W))                       # 덩어리 밝기·흐린 그늘 (곱)
    marks = []                                      # 나중에 칠할 무늬 (덩어리 밝기 위에)
    C = [(int(round(a * TEX)), int(round((a + w) * TEX)), p) for a, w, p, _ in cols]
    breaks_of = {}
    for ci, (u0, u1, p) in enumerate(C):
        cw = (u1 - u0)
        # 가로 무늬 높이들 (기둥 너비의 1~3배 간격), 일부는 옆 기둥과 같은 높이
        hs, y = [], 0
        while rng.random() < 0.65:                  # 가로 무늬는 드물게: 기둥 너비의 2~5배 간격, 없는 기둥도 있음
            y += int(cw * rng.uniform(2.0, 5.0))
            if y > Ht - 6: break
            hs.append(y)
        if ci and rng.random() < 0.35 and breaks_of.get(ci - 1): hs = sorted(set(hs + [rng.choice(breaks_of[ci - 1])]))
        breaks_of[ci] = hs
        b = rng.uniform(0.95, 1.05); prev = 0
        kinds = [('ledge' if rng.random() < 0.5 else 'step') for _ in hs]
        for yb, kd in zip(hs + [Ht], kinds + [None]):
            shade[prev:yb, u0:u1] *= b
            if kd == 'step': b = b / rng.uniform(1.05, 1.10)          # 위 덩어리가 더 어두움(아래가 나와 빛 받음)
            elif kd: b = b * rng.uniform(0.96, 1.04)
            prev = yb
        for yb, kd in zip(hs, kinds):
            # 가로 무늬는 기둥 너비만큼(양 끝 1~2칸 들쑥날쑥)
            a0, a1 = u0 + rng.integers(0, 3), u1 - rng.integers(0, 3)
            marks.append(('h', kd, yb, a0, a1))
        # 넓고 흐린 그늘 면
        if rng.random() < 0.15:
            frac = rng.uniform(0.4, 0.7); left = rng.random() < 0.5
            span = max(4, int(cw * frac)); xs = np.arange(span)
            k = 1 - 0.12 * np.clip(1 - xs / span, 0, 1) ** 0.7
            if left: shade[:, u0:u0 + span] *= k[None, :]
            else: shade[:, u1 - span:u1] *= k[::-1][None, :]
    img *= shade[..., None]
    face = img.copy()

    def vmark(xe, side, y_from, y_to, w0, light):
        """세로 어두운 무늬: xe = 곧은 쪽(모서리) 칸, side = +1 오른쪽으로 / -1 왼쪽으로 뻗음"""
        y = y_from
        while y < y_to:
            seg = int(rng.uniform(0.3, 1.2) * TEX); gap = int(rng.uniform(0.04, 0.15) * TEX)
            ya, yb = y, min(y_to, y + seg); w = w0; run = 0
            off = rng.integers(-1, 2) if y > y_from else 0
            for yy in range(ya, yb):
                if run <= 0: w = int(np.clip(w + rng.choice([-1, 0, 1]), 2, 6)); run = rng.integers(2, 7)
                run -= 1
                ww = w
                left_end, right_end = yy - ya, yb - 1 - yy
                if min(left_end, right_end) < 4: ww = max(1, min(ww, 1 + min(left_end, right_end)))   # 끝은 가늘게
                if any(abs(yy - hb) <= 3 for hb in hb_rows.get(xe, [])): ww += 2                       # 가로 무늬와 만나면 불룩
                x0 = xe + off
                for t in range(ww):
                    x = x0 + side * t
                    if 0 <= x < W:
                        k = 0.78 + 0.08 * (t / max(ww - 1, 1))                                       # 모서리 쪽이 더 어두움
                        img[yy, x] = _dark(face[yy, x], k)
                if light:
                    x = x0 - side
                    if 0 <= x < W: img[yy, x] = np.minimum(face[yy, x] * 1.17, 255)
            y = yb + gap

    # 가로 무늬가 있는 높이(세로 무늬가 불룩해질 자리)
    hb_rows = {}
    for kind, kd, yb, a0, a1 in marks:
        for xe in (a0, a1): hb_rows.setdefault(xe, []).append(yb)
    for ci in range(len(C)):
        u0, u1, p = C[ci]; nu0, nu1, np_ = C[(ci + 1) % len(C)]
        if rng.random() < 0.7:
            # 모서리 = 이 기둥 끝. 들어간 쪽 기둥에 칠함
            if p < np_: vmark(u1 - 1, -1, 0, Ht, rng.integers(*prm['MARK_W'], endpoint=True), light=False)
            else: vmark(u1 % W, +1, 0, Ht, rng.integers(*prm['MARK_W'], endpoint=True), light=False)
        if rng.random() < 0.2:   # 기둥 안 무늬(진짜 모서리 없음 → 밝은 색을 직접 칠함), 짧게
            xe = int(rng.uniform(u0 + 0.3 * (u1 - u0), u0 + 0.7 * (u1 - u0)))
            ya = int(rng.uniform(0, 0.6) * Ht)
            vmark(xe, rng.choice([-1, 1]), ya, min(Ht, ya + int(rng.uniform(0.15, 0.4) * Ht)), rng.integers(3, 6), light=True)
    for kind, kd, yb, a0, a1 in marks:
        for x in range(max(a0, 0), min(a1, W)):
            j = rng.integers(-1, 2) if rng.random() < 0.25 else 0
            if kd == 'ledge':                       # 위 밝은 1~2칸 + 아래 어두운 2~3칸
                for d in range(0, 2):
                    y = yb + d + j
                    if 0 <= y < Ht and (d == 0 or rng.random() < 0.5) and rng.random() < 0.85:   # 밝은 선은 군데군데 끊김
                        img[y, x] = np.minimum(face[y, x] * 1.17, 255)
                for d in range(1, 4):
                    y = yb - d + j
                    if 0 <= y < Ht: img[y, x] = _dark(face[y, x], 0.8 if d < 3 else 0.88)
            else:                                   # 번지는 어두운 띠
                for d in range(-4, 5):
                    y = yb + d + j
                    if 0 <= y < Ht:
                        k = 0.82 if abs(d) <= 1 else 0.82 + (abs(d) - 1) * 0.06
                        img[y, x] = _dark(face[y, x], min(k, 1.0))
    # 꼭대기 풀 아래 그늘 1~2칸 (들쑥날쑥)
    for x in range(W):
        for d in range(1 + (rng.random() < 0.5)):
            img[Ht - 1 - d, x] = _dark(face[Ht - 1 - d, x], 0.84)
    return np.clip(img, 0, 255).astype(np.uint8)
