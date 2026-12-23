# 안개 미로 소품(2026-12-24, 기준 그림 art/reference/fog-maze-*-gemini-2026-12-24.png): 생울타리 덩어리 2 · 바깥 울타리 2 · 덤불 4 · 보물 상자 2 · 고양이 귀 돌문과 문짝 · 손전등 · 울타리 밑 작은 풀 덩이 · 꽃.
# 그림과 파스텔 구름 섬 영상이 부딪히면 영상 쪽(사용자): 잎 무늬 대신 부푼 덩어리, 위에는 두툼하게 흘러내리는 밝은 덮개, 밑동은 연보라.
# 울타리 한 칸 = 규칙의 벽(2.8 × 2.8m, 높이 3m). 옆은 0.08m 까지만 부풀어 길(1.2m)을 안 막음. 실행: python3 make_fog.py → public/props/fog.glb
from make_plants import *
BODY, FOOT, LID, LID2, STONE = '#5bb084', '#6d64a6', '#86dcb0', '#d2f8cc', '#b7a2d2'
def body(s):      # 청록 덩어리: 밑동으로 갈수록 연보라
    T = tone(lin(BODY) * s, '#92dba0'); F = lin(FOOT); return lambda p, n, ao: mix(T(p, n, ao), F, sm(.62, .0, p[..., 2]) * .66)
def lidded(base, lid, ph, z0=2.2, u=lambda p: p[..., 0] - p[..., 1]):      # 덮개의 아랫선이 물결치며 흘러내림
    def f(p): w = u(p); b = z0 + .15 * np.sin(w * 2.7 + ph) + .07 * np.sin(w * 5.9 + ph * 2.3); return -smin(-lid(p), -(b - p[..., 2]) * .55, .10)
    return base.add(f, tone(LID, LID2, '#7fb7b4'), .015)
def lumps(R, u0, u1):      # 크고 작은 덩어리를 흩어 놓음(줄이 안 보이게): 서로 너무 가깝지 않은 자리만
    L = []
    for t in range(700):
        r = R.uniform(.40, .52) if len(L) < 5 else R.uniform(.24, .36) if t < 350 else R.uniform(.15, .23); u, z = R.uniform(u0, u1), R.uniform(.10, 2.15) if t < 350 else R.uniform(.06, 1.7)
        if all(np.hypot(u - a, z - b) > (r + c) * .62 for a, b, c in L): L.append((u, z, r))
    return L
def hedge(seed):
    R = rs(seed); B = Blob().add(box((0, 0, 1.36), (1.34, 1.34, 1.42), .26), body(.96), .05)
    for q in range(4):
        M = rotz(q * np.pi / 2)
        for u, z, r in lumps(R, -1.12, 1.12): B.add(ell(M @ V(u, 1.47 - r * .5 + R.uniform(-.05, .0), z), (r, r * .5, r * R.uniform(.84, 1.0)), M), body(R.uniform(.92, 1.08)), .045)
    L = Blob().add(box((0, 0, 2.45), (1.43, 1.43, .50), .30), LID)
    for i in range(4):
        for j in range(4): r = R.uniform(.38, .56); q = 1.50 - r; L.add(ell((np.clip((i - 1.5) * .70 + R.uniform(-.14, .14), -q, q), np.clip((j - 1.5) * .70 + R.uniform(-.14, .14), -q, q), 2.80), (r, r, r * .55)), LID, .10)
    return lidded(B, L.d, seed * 1.7)
def strip(seed):      # 안쪽 면 = y 0, 바깥으로 0.8m. 길이 2.2m
    R = rs(seed); B = Blob().add(box((0, .42, 1.36), (1.22, .38, 1.42), .24), body(.94), .05)
    for u, z, r in lumps(R, -.86, .86): B.add(ell((u, r * .5 - .07 + R.uniform(.0, .05), z), (r, r * .5, r * R.uniform(.84, 1.0))), body(R.uniform(.92, 1.08)), .045)
    L = Blob().add(box((0, .42, 2.45), (1.30, .48, .50), .30), LID)
    for i in range(4): r = R.uniform(.40, .50); L.add(ell(((i - 1.5) * .62, .42 + R.uniform(-.06, .06), 2.80), (r, r * .9, r * .55)), LID, .10)
    return lidded(B, L.d, seed * 2.1, u=lambda p: p[..., 0])
def fogbush(seed, col, top=None): return leafy((0, 0, .24), .55, seed, 7, col, top, flat=.72, k=.03, spread=.60, low=.08)
def chest(wood, band, lock):
    W, D, H = .15, .10, .115; B = Blob().add(box((0, 0, H / 2), (W, D, H / 2), .022), tone(wood), .003)
    lid = both(cyl((0, 0, H), D + .004, W + .002, .02, roty(np.pi / 2)), lambda p: H + .004 - p[..., 2], .012); B.add(lid, tone(lin(wood) * 1.08), .002)
    for x in (-W * .72, W * .72): B.add(both(cyl((x, 0, H), D + .013, .017, .008, roty(np.pi / 2)), lambda p: H - p[..., 2], .004), tone(band), .002).add(box((x, 0, H / 2), (.017, D + .010, H / 2 + .003), .008), tone(band), .002)
    B.add(box((0, 0, H), (W + .008, D + .010, .011), .008), tone(band), .002); return B.add(ell((0, -D - .012, H - .006), (.030, .014, .034)), tone(lock), .003)
def arch():
    R = rs(4); B = Blob(); P = [(s * .80, z) for s in (-1, 1) for z in (.16, .55, .94, 1.30)]
    for x, z in P: B.add(box((x, 0, z), (.225 + R.uniform(-.01, .02), .25 + R.uniform(-.02, .02), .235), .10), tone(lin(STONE) * R.uniform(.93, 1.06)), .02)
    for i in range(7): a = np.pi * (i + .5) / 7; B.add(box((np.cos(a) * .80, 0, 1.46 + np.sin(a) * .80), (.215, .25 + R.uniform(-.02, .02), .235), .10, roty(-a)), tone(lin(STONE) * R.uniform(.94, 1.07)), .02)
    for s in (-1, 1):
        t = (lambda s: lambda p: np.maximum(cap((s * .52, 0, 2.18), (s * .68, 0, 2.62), .27, .085)(p), np.abs(p[..., 1]) - .17) * .9)(s); B.add(t, tone(STONE), .04); B.add(ell((s * .60, -.155, 2.38), (.105, .04, .155), roty(s * .34)), tone(PINK), .004).add(ell((s * .60, .155, 2.38), (.105, .04, .155), roty(s * .34)), tone(PINK), .004)
        B.add(ell((s * .80, 0, .02), (.36, .38, .15)), tone(lin(STONE) * .9), .05)
    return B
def door():      # 왼쪽 문짝: 돌쩌귀가 원점, +X 로 0.58m
    f = lambda p: np.where(p[..., 2] > 1.42, np.hypot(p[..., 0] - .585, p[..., 2] - 1.42) - .585, -(p[..., 0])); w = both(box((.29, 0, 1.0), (.285, .055, 1.02), .035), f, .03)
    B = Blob().add(w, tone('#d99a72', '#f2c39a'), .004)
    for z in (.42, 1.22): B.add(box((.28, 0, z), (.27, .070, .055), .03), tone('#f6dcae'), .004)
    for y in (-.085, .085): B.add(ell((.49, y, .84), .042), tone('#ffd866'), .004)
    return B
def torch(): Y = roty(np.pi / 2); return Blob().add(cyl((.045, 0, 0), .013, .045, .008, Y), '#55508a', .004).add(cyl((.098, 0, 0), .024, .016, .009, Y), '#6b64a8', .008).add(ell((.113, 0, 0), (.007, .019, .019)), tone('#c8ffd2'), .001)
b = ((-.72, -.72, -.05), (.72, .72, .72), .018, 1900); c = ((-.18, -.14, -.01), (.18, .14, .24), .0045, 1500)
F = {'HedgeA': (lambda: hedge(1), (-1.60, -1.60, -.1), (1.60, 1.60, 3.2), .032, 9000), 'HedgeB': (lambda: hedge(5), (-1.60, -1.60, -.1), (1.60, 1.60, 3.2), .032, 9000),
     'EdgeA': (lambda: strip(2), (-1.4, -.16, -.1), (1.4, 1.0, 3.2), .032, 3000), 'EdgeB': (lambda: strip(7), (-1.4, -.16, -.1), (1.4, 1.0, 3.2), .032, 3000),
     'BushG': (lambda: fogbush(3, G2), *b), 'BushRed': (lambda: fogbush(6, '#e0685f', '#ffb09c'), *b), 'BushViolet': (lambda: fogbush(8, '#9a74dc', '#d8bdff'), *b), 'BushOrange': (lambda: fogbush(11, '#ee9c4a', '#ffd79a'), *b),
     'ChestYellow': (lambda: chest('#f0ac3c', '#fff0a0', '#ffffff'), *c), 'ChestBlue': (lambda: chest('#4a9cf0', '#d2efff', '#ffffff'), *c),
     'Arch': (arch, (-1.25, -.48, -.05), (1.25, .48, 2.8), .024, 5200), 'Door': (door, (-.05, -.16, -.06), (.62, .16, 2.08), .014, 1500), 'Torch': (torch, (-.01, -.03, -.03), (.13, .03, .03), .0018, 700),
     'Puff': (lambda: leafy((0, 0, .055), .10, 4, 4, '#6cbb8e', '#a9e6ae', flat=.80, k=.008), (-.15, -.15, -.02), (.15, .15, .17), .006, 260), **{k: M[k] for k in ('FlowerS1', 'FlowerS2')}}
if __name__ == '__main__': run(F, 'fog')
