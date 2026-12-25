# 잠든 강아지의 간식 소품(2026-12-25, 사용자 그림 art/reference/dog-scene-2026-12-25.png·dog-props-2026-12-25.png): 굴 바위 셋과 풀 덮개, 덩굴, 밧줄 울타리, 나무 그릇, 모래 속 뼈다귀, 방석. 뚜껑 딴 깡통은 색 경계가 또렷해야 해서 src/dog-game.js 가 원기둥으로 만듦.
# 실행: python3 make_den.py → public/props/den.glb, art/props/den.blend. 바위·덮개·덩굴은 게임 자리 그대로 빚음(x 오른쪽, y 강아지 쪽, z 위). 매끈하고 광택 적게: 나뭇결 없음
from blob import *
MAUVE, MAUVE2, LINE, LIME, VINE, WOOD, WOOD2, ROPE = '#c6a5cb', '#b28fbd', '#94729f', '#ccdc66', '#8fb950', '#b9794e', '#8f5638', '#dcb27c'
rs = lambda s: np.random.RandomState(s)
class Rock:
    """옆으로 층진 둥근 바위: 층마다 볼록하고 층 사이가 얕게 들어감"""
    def __init__(s, c, r, seed, step=.60): s.c, s.r, s.seed, s.step, s.e = np.array(c, float), np.array(r, float), seed, step, ell(c, r)
    def u(s, p): return (p[..., 2] + .07 * np.sin(p[..., 0] * 1.5 + s.seed) + .05 * np.sin(p[..., 1] * 1.9 + p[..., 0] * .7 + s.seed * 2)) / s.step
    def __call__(s, p):
        u = s.u(p); i = np.floor(u); f = u - i; H = lambda k: np.sin(k * 12.9 + s.seed) * .5; j = np.where(f < .5, i - 1, i + 1); e = np.minimum(f, 1 - f); h = H(i) + (H(j) - H(i)) * .5 * (1 - sm(0, .16, e)); q = p - s.c
        return s.e(p) - .050 * (1 - np.exp(-(np.minimum(f, 1 - f) / .085) ** 2)) - .055 * h - .05 * np.sin(q[..., 0] * 2.3 + s.seed) * np.sin(q[..., 1] * 1.7 + 1)
    def col(s):
        A, B = tone(MAUVE, '#dcc0dc', '#8d6fa3'), tone(MAUVE2, '#cbaad0', '#84669b'); D = lin(LINE)
        def f(p, n, ao): u = s.u(p); i = np.floor(u); g = np.abs(u - np.round(u)) * s.step; c = np.where((i.astype(int) % 2 == 0)[..., None], A(p, n, ao), B(p, n, ao)); return mix(c, D, .55 * sm(.045, .008, g))
        return f
    def blob(s): return Blob().add(s, s.col())
    def cap(s, z0, th=.12, drip=.17):
        """바위를 덮은 도톰한 풀: 아래 가장자리가 둥글게 흘러내림"""
        def low(p): q = p - s.c; a = np.arctan2(q[..., 1], q[..., 0]) * (s.r[0] + s.r[1]) / 2 + s.seed; return z0 - drip * np.clip(np.sin(a * 5.2 + .8 * np.sin(a * 1.3)), 0, 1) ** 1.3 * (.62 + .38 * np.sin(a * 2.1 + 1)) + .05 * np.sin(a * 1.4)
        def g(p): return -smin(-(s.e(p) - th - .05), -(low(p) - p[..., 2]) * .8, .13)
        E = []; R = rs(int(s.seed * 7))
        for _ in range(200):
            if len(E) >= 24: break
            x, y = s.c[0] + R.uniform(-.8, .8) * s.r[0], s.c[1] - R.uniform(.1, .85) * s.r[1]; z = np.linspace(z0 + .1, s.c[2] + s.r[2] + .5, 90); d = g(np.stack([np.full(90, x), np.full(90, y), z], -1)); k = np.where(d < 0)[0]
            if not len(k): continue
            o = V(x, y, z[k[-1]] - .01); T = tone('#bccb4e', '#c9d65c', '#b0c048')
            for w, L in ((-.75, .12), (0, .16), (.75, .12)): q = leafmesh(L, .35, .30, .034, .014, T, o, rotz(-1.57 + w), waves=0, amp=0, nu=8, nv=6); E.append((*q[:4], np.maximum(q[4], .9)))
        return Blob().add(g, tone(LIME, '#deea86', '#a3bd50')), E
L, Rr, Bk = Rock((-2.78, 3.36, .42), (1.50, 1.34, 1.72), 1.3), Rock((2.88, 3.32, .38), (1.48, 1.30, 1.66), 4.1), Rock((0, 4.75, .6), (4.5, 1.9, 2.55), 2.2, .72)
def onface(rock, x, z, off=.055, cap=None):
    y = np.linspace(rock.c[1] - rock.r[1] - .6, rock.c[1], 500); p = np.stack([np.full(500, x), y, np.full(500, z)], -1); d = rock(p); d = np.minimum(d, cap(p)) if cap else d; k = np.where(d < off)[0]; return V(x, y[k[0]] if len(k) else rock.c[1], z)
def vine(rock, cap, a, b, sag, seed, n=16):
    """바위 앞에 걸린 덩굴. a → b (x, z), b 가 None 이면 한 줄로 늘어짐. 잎은 번갈아 달린 둥근 잎"""
    R = rs(seed); t = np.linspace(0, 1, n); cf = cap[0].L[0][0]
    XZ = [(a[0] + .05 * np.sin(q * 5 + seed), a[1] - sag * q) for q in t] if b is None else [(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q - sag * (1 - abs(2 * q - 1) ** 3)) for q in t]
    P = np.array([onface(rock, x, z, .05, cf) for x, z in XZ]); P[0, 1] += .10; P[-1, 1] += .10 * (b is not None)      # 끝은 풀 덮개 속으로
    for _ in range(4): P[1:-1] = P[1:-1] * .5 + (P[:-2] + P[2:]) * .25
    B = Blob().add(tube(P, .024, .01), tone('#a3c85c', '#bfdc78', '#7fa64c'))
    for i in range(1, n - 1 if b is not None else n, 2 if b is not None else 3):
        d = P[min(i + 1, n - 1)] - P[i - 1]; d /= np.linalg.norm(d); s = 1 if i // (2 if b is not None else 3) % 2 else -1; m = np.cross(d, V(0, -1, 0)); w = m * s * .85 + V(0, 0, -.35) + V(0, -.25, 0); w /= np.linalg.norm(w); u = np.cross(V(0, -1, .5), w); u /= np.linalg.norm(u); F = np.stack([w, u, np.cross(w, u)], 1); r = R.uniform(.85, 1.15)
        B.add(ell(P[i] + w * .074 * r, V(.066, .044, .015) * r, F), tone(lin('#a2ca5e') * R.uniform(.94, 1.06), '#c2df80', '#7fa94e'), .004)
    return B
def post():
    B = Blob().add(cyl((0, 0, .24), .088, .29, .022), stripes(tone(WOOD, '#c98a5e', WOOD2), tone('#d8a273', '#dfb084'), lambda p: np.minimum(p[..., 2] - .515, .070 - np.hypot(p[..., 0], p[..., 1])), .004), 0)
    for z in (.375, .418): B.add(tor((0, 0, z), .092, .024), tone(ROPE, '#ecca98', '#b98a58'), .002)
    return B
def rope():
    t = np.linspace(0, 1, 46); c = np.stack([t, 0 * t, -.15 * 4 * t * (1 - t)], 1); B = Blob()
    for k in range(3): a = t * 60 + k * 2.094; B.add(tube(c + np.stack([0 * t, np.cos(a) * .013, np.sin(a) * .013], 1), .0155, .003), tone(ROPE, '#ecca98', '#b98a58'), .002)
    return B
def bowl():
    R0 = lambda p: np.arctan2(p[..., 1], p[..., 0]); out = lambda p: cyl((0, 0, .12), .42, .13, .035)(p * V(1, 1, 1)) + .05 * (.25 - p[..., 2]) - .012 * np.abs(np.sin(R0(p) * 6)) ** .5 * (p[..., 2] < .23) + .012
    return Blob().add(cut(out, cyl((0, 0, .24), .325, .15, .05), .03), stripes(tone('#b97c50', '#cf9666', '#8d5a3a'), tone('#8d5a3c', '#a26a46'), lambda p: .325 - np.hypot(p[..., 0], p[..., 1]), .012))
def bone():
    B = Blob().add(lambda p: ell((0, 0, -.05), (.50, .33, .15))(p) - .015 * np.sin(p[..., 0] * 9 + 1) * np.sin(p[..., 1] * 11), tone('#ecc98d', '#f6dcaa', '#cfa56c')); a, b = V(-.27, -.07, .115), V(.27, .09, .20); d = (b - a) / np.linalg.norm(b - a); m = V(-d[1], d[0], 0); I = tone('#f8e9cf', '#fff6e4', '#d9bd9a')
    B.add(cap(a, b, .062), I, .004)
    for q, s in ((a, -1), (b, 1)):
        for w in (-1, 1): B.add(ell(q + d * s * .035 + m * w * .066, .082), I, .035)
    return B
def cushion():
    B = Blob(); O, I = tone('#b48fb8', '#c9a7ca', '#8a6b9b'), tone('#e3c9cc', '#f0dcd8', '#c0a0b4')
    for i in range(11): a = i / 11 * 6.283; q = V(np.cos(a), np.sin(a), 0); B.add(ell(q * 1.30 + V(0, 0, .16), (.36, .46, .20), rotz(a)), stripes(O, I, lambda p: np.maximum(1.42 - np.hypot(p[..., 0], p[..., 1]), 0) * (p[..., 2] > .16) + (p[..., 2] - .24) * .5, .02), .05)
    return B.add(ell((0, 0, .06), (1.25, 1.25, .12)), tone('#d9b9cf', '#e6cadb'), .05)
cL, cR, cB = L.cap(1.60), Rr.cap(1.54), Bk.cap(2.35, .15, .22)
M = {'RockL': (L.blob, (-4.6, 1.8, -.05), (-1.0, 4.9, 2.35), .026, 11000), 'RockR': (Rr.blob, (1.1, 1.8, -.05), (4.7, 4.9, 2.3), .026, 11000), 'RockB': (Bk.blob, (-4.9, 2.6, -.05), (4.9, 5.4, 3.45), .055, 5000),
     'CapL': (lambda: cL, (-4.7, 1.7, .9), (-1.0, 5.0, 2.5), .030, 6500, False, False), 'CapR': (lambda: cR, (1.0, 1.7, .85), (4.8, 5.0, 2.45), .030, 6500, False, False), 'CapB': (lambda: cB, (-5, 2.6, 1.7), (5, 5.6, 3.6), .055, 6000, False, False)}
VN = {'VineA': (L, cL, (-3.55, 1.66), (-2.72, 1.60), .56, 1), 'VineB': (Rr, cR, (2.95, 1.56), (3.60, 1.58), .54, 2), 'VineC': (Rr, cR, (3.80, 1.60), None, .72, 3), 'VineD': (L, cL, (-2.02, 1.72), None, .62, 4), 'VineE': (Rr, cR, (1.95, 1.64), None, .54, 6)}
for k, a in VN.items(): x0, x1 = a[2][0] - .22, (a[3] or a[2])[0] + .22; M[k] = ((lambda a: lambda: vine(*a))(a), (x0, 1.6, .55), (x1, 3.2, 2.0), .0085, 1700, False, False)
M |= {'Post': (post, (-.14, -.14, -.05), (.14, .14, .56), .0075, 1000), 'Rope': (rope, (-.03, -.05, -.20), (1.03, .05, .05), .0055, 1300, False, False), 'Bowl': (bowl, (-.48, -.48, -.02), (.48, .48, .30), .011, 3200), 'Bone': (bone, (-.55, -.40, -.01), (.55, .40, .32), .010, 3000), 'Cushion': (cushion, (-1.8, -1.8, 0), (1.8, 1.8, .42), .03, 4500)}
if __name__ == '__main__': run(M, 'den')
