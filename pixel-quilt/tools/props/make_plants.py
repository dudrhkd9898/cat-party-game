# 공통 식물과 돌(2026-12-23): 둥근 나무 3 · 야자나무 2 · 덤불 3 · 고사리 · 풀포기 2 · 알갱이 풀 2 · 꽃 2 · 동글 침엽수 2 · 바위 3 · 달팽이 돌 · 테두리 돌 3.
# 실행: python3 make_plants.py → public/props/plants.glb, art/props/plants.blend. 
from blob import *
G1, G2, G3, YG = '#7fb36a', '#5fa583', '#4d9688', '#a9c46a'      # 풀빛(맵 그림의 두 가지 초록: 연두 쪽, 청록 쪽)
BARK, BARK2 = '#a9785a', '#8c5f4c'; ROCK, CREAM, PINK = '#a597a8', '#fff3e0', '#f49bb0'
rs = lambda s: np.random.RandomState(s)
def leafy(c, r, seed, n=6, col=G1, top=None, flat=.82, k=.019, spread=.62, low=.10):
    """부푼 덩어리 뭉치: 가운데 큰 것 + 둘레 n개 + 위 둘. 덩어리 사이 골이 얕게 남음"""
    R = rs(seed); B = Blob(); c = np.array(c, float); z = (c[2] - r * .6, c[2] + r * .8); T = lambda s: tone(lin(col) * s, None if top is None else top, z=z)
    B.add(ell(c, (r * .74, r * .74, r * .70 * flat)), T(.98), k)
    for i in range(n):
        a = i / n * 6.283 + R.uniform(-.22, .22) + seed; q = R.uniform(.42, .56) * r; e = R.uniform(-low * 2, low) * r
        B.add(ell(c + V(np.cos(a) * spread * r, np.sin(a) * spread * r, e), (q, q, q * .86)), T(R.uniform(.94, 1.05)), k)
    for i in range(3): a = i * 2.1 + seed * 1.7; q = R.uniform(.44, .56) * r; B.add(ell(c + V(np.cos(a) * .30 * r, np.sin(a) * .30 * r, .40 * r * flat), (q, q, q * .84)), T(R.uniform(1.0, 1.08)), k)
    return B
def trunk(P, r, col=BARK, k=.03):
    P = np.array(P, float); B = Blob().add(tube(P, r, .02), tone(col, bot=BARK2), k)
    for i in range(4): a = i * 1.57 + .5; B.add(ell(P[0] + V(np.cos(a) * r[0] * .95, np.sin(a) * r[0] * .95, .0), (r[0] * .75, r[0] * .5, r[0] * .62), rotz(a)), tone(lin(col) * .92), .05)
    return B
def tree(h, r, seed, col, lean=.08):
    B = trunk([(0, 0, -.03), (lean * .3, 0, h * .22), (lean, .01, h * .44), (lean * 1.1, 0, h * .62)], [h * .075, h * .055, h * .050, h * .045]); B.add(cap((lean, 0, h * .40), (lean + h * .16, -.02, h * .56), h * .032, h * .026), BARK, .03)
    return B.put(leafy((lean, 0, h * .70), r, seed, 7, col), k=.012)
def palm(h, seed, lean=.28, n=7):
    """통통한 야자: 마디가 볼록볼록한 줄기 + 숟가락처럼 둥근 잎(가장자리는 둥근 물결). 끝이 뾰족하지 않음"""
    R = rs(seed); t = np.linspace(0, 1, 9); P = np.stack([lean * t ** 1.7, .04 * np.sin(t * 3 + seed), h * t], 1); B = Blob(); N = len(P) - 1
    for i in range(N): a, b = P[i], P[i + 1]; r = .115 - .045 * t[i]; B.add(cap(a + (b - a) * .1, b + (b - a) * .02, r * .86, r * 1.10), tone(BARK if i % 2 else '#bb8a66', bot=BARK2), .012)
    B.add(ell((0, 0, .0), (.17, .17, .09)), BARK, .05); top = P[-1]
    E = []
    for i in range(n):
        a = i / n * 6.283 + R.uniform(-.12, .12) + seed; hi = i % 2; L = h * (.44 if hi else .47) * R.uniform(.95, 1.05); T = tone(lin(G1 if hi else G2) * R.uniform(.97, 1.05), '#c6dd86', lin(G3) * .7)
        E.append(leafmesh(L, R.uniform(.62, .78) if hi else R.uniform(.28, .40), 1.02 if hi else .88, L * .21, .040, T, top + V(0, 0, .03), rotz(a), rib='#4f9560'))
    B.add(ell(top + V(0, 0, .02), (.10, .10, .085)), G2, .03)
    for i in range(3): a = i * 2.09 + seed + .5; B.add(ell(top + V(np.cos(a) * .10, np.sin(a) * .10, -.075), .072), tone('#9a6246', '#c08a63'), .004)
    return B, E
def bush(r, seed, col, n=5, dots=None):
    B = leafy((0, 0, r * .46), r, seed, n, col, flat=.9, spread=.58, low=.12)
    if dots:
        R = rs(seed + 9)
        for i in range(11): a = i * 2.4; e = R.uniform(.25, 1.1); d = V(np.cos(a) * np.cos(e), np.sin(a) * np.cos(e), np.sin(e)); c = V(0, 0, r * .46); s = r * 1.3; [s := s - float(B.d((c + d * s)[None])[0]) * .9 for _ in range(12)]; B.add(ell(c + d * s, r * .085), dots, .002)
    return B
def blade(a, L, up, w, col, th=.5, bend=1.0, top=None):      # 끝이 둥근 통통한 잎 하나
    t = np.linspace(0, 1, 7); P = np.stack([L * t, 0 * t, L * (up * t - bend * .62 * t ** 2.2)], 1); W = w * np.array([.55, .86, 1, 1, .94, .82, .66]); f = tube(P, W, 0); S = V(1, 1, 1)
    g = lambda p: f((p @ rotz(a)) * V(1, 1, 1)); return g, tone(col, top)
def fern(seed=1, n=9, L=.30):
    R = rs(seed); B = Blob().add(ell((0, 0, .02), (.06, .06, .045)), G3, .02); E = []
    for i in range(n): hi = i % 2; E.append(leafmesh(L * R.uniform(.92, 1.08), 1.30 if hi else .80, 1.2 if hi else .95, L * .17, .020, tone(lin(G2 if hi else G1) * R.uniform(.96, 1.05), '#c3df95', G3), (0, 0, .02), rotz(i / n * 6.283 + R.uniform(-.12, .12)), nu=20, nv=10, rib='#4b8f68'))
    return B, E
def tuft(seed, n=6, h=.15, col=YG):
    R = rs(seed); B = Blob()
    for i in range(n): a = i / n * 6.283 + R.uniform(-.3, .3); o = R.uniform(.25, .6) if i else .05; l = h * R.uniform(.7, 1.1) if i else h * 1.15; P = [(np.cos(a) * .012, np.sin(a) * .012, -.01), (np.cos(a) * o * l * .45, np.sin(a) * o * l * .45, l * .55), (np.cos(a) * o * l, np.sin(a) * o * l, l)]; B.add(tube(P, [.015, .017, .013], .004), tone(lin(col) * R.uniform(.93, 1.06), '#dbe79a', G1, z=(0, h)), .012)
    return B
def grains(seed, col, top, n=26, r=.10):      # 영상의 파란 알갱이 풀: 짧은 가지 끝마다 동그란 알
    R = rs(seed); B = Blob(); ga = 2.39996
    for i in range(n): z = 1 - (i + .5) / n * .95; q = np.sqrt(1 - z * z); d = V(np.cos(i * ga) * q, np.sin(i * ga) * q, z * .95 + .08); l = r * R.uniform(.82, 1.12); s = R.uniform(.021, .029) * r / .10; B.add(cap(d * r * .2, d * l, .010, .009), tone(lin(col) * .8), .006); B.add(ell(d * l, s), tone(lin(col) * R.uniform(.92, 1.08), top), .006)
    return B
def flower(seed, col, h=.16, n=5):
    B = Blob().add(tube([(0, 0, -.01), (.012, 0, h * .5), (.0, 0, h)], .0085, .004), G1, .004); [B.add(ell((s * .035, .004, h * .30 + .012 * s), (.034, .017, .009), roty(-s * .5)), G1, .006) for s in (-1, 1)]; X = rotx(.5)
    for i in range(n): a = i / n * 6.283; B.add(at(ell((.036, 0, 0), (.032, .028, .015), roty(-.25)), (0, 0, h), X @ rotz(a)), tone(col, lin(col) * .4 + .6), .003)
    return B.add(at(ell((0, 0, .008), (.021, .021, .016)), (0, 0, h), X), '#ffd35a', .002)
def pine(h, seed, col):
    B = trunk([(0, 0, -.03), (0, 0, h * .25), (0, 0, h * .5)], [h * .055, h * .045, h * .04]); R = rs(seed); N = 3
    for j in range(N):
        z = h * (.36 + .235 * j); r = h * (.265 - .062 * j); T = tone(lin(col) * (1 + .05 * j), None, z=(z - r * .5, z + r)); f = [ell((0, 0, z + r * .25), (r * .74, r * .74, r * .82))]; m = 7 - j
        for i in range(m): a = i / m * 6.283 + j * .5 + R.uniform(-.1, .1); f.append(ell((np.cos(a) * r * .66, np.sin(a) * r * .66, z - r * .08), (r * .40, r * .40, r * .34)))
        B.add(join(f, .05 * h), T, .010)
    return B.add(ell((0, 0, h * .97), (h * .055, h * .055, h * .07)), tone(lin(col) * 1.12), .05 * h)
def rock(s, seed, cream=False):
    R = rs(seed); s = np.array(s, float); c = V(0, 0, s[2] * .36); L = [ell(c, s * .5)]
    for i in range(3): a = i * 2.1 + seed; q = R.uniform(.52, .7); L.append(box(c + V(np.cos(a) * s[0] * .20, np.sin(a) * s[1] * .20, R.uniform(-.10, .06) * s[2]), s * .5 * q, s.min() * .20, rotz(R.uniform(0, 1.5)) @ rotx(R.uniform(-.3, .3))))
    b = join(L, .05 * s.max()); g = lambda p: p[..., 2] - c[2] + .05 * s[2] * np.sin(p[..., 0] / s[0] * 9 + seed) ; z = s[2] / 5.2
    B = Blob().add(b, stripes(tone(ROCK), tone(lin(ROCK) * .84), lambda p: np.abs(((p[..., 2] + .10 * s[2] * np.sin(p[..., 0] / s[0] * 5 + p[..., 1] / s[1] * 4 + seed)) / z) % 1 - .5) - .40, .05), .02)
    if cream:      # 크림 덮개: 윗면을 두툼하게 덮고 가장자리가 둥글게 흘러내림
        edge = lambda p: c[2] + s[2] * (.16 + .09 * np.sin(np.arctan2(p[..., 1] / s[1], p[..., 0] / s[0]) * 5 + seed) + .05 * np.sin(np.arctan2(p[..., 1], p[..., 0]) * 3 + seed * 2)); B.add(both(lambda p: b(p) - .035 * s.max() ** .5, lambda p: edge(p) - p[..., 2], .05 * s.max()), tone(CREAM, '#fffaf0', '#cdbfe0'), .004)
    return B
def snail(r=.17):
    def g(p): q = p - V(0, 0, r * .55); a = np.arctan2(q[..., 1], q[..., 0]); e = np.arccos(np.clip(q[..., 2] / np.maximum(np.linalg.norm(q / V(1, 1, .82), axis=-1), 1e-6), -1, 1)); return ((e / .62 - a / 6.2832) % 1 - .5) * .62 * r      # 꼭대기에서 감겨 내려오는 홈
    b = ell((0, 0, r * .55), (r, r, r * .82)); return Blob().add(lambda p: b(p) + .012 * np.exp(-(g(p) / .014) ** 2), groove(tone('#8d86a0', '#b7aec6'), '#5f5878', g, .012), .01).add(ell((0, 0, .01), (r * 1.18, r * 1.12, .035)), tone(CREAM), .01)
def edge(seed, L=.34): R = rs(seed); return Blob().add(join([box((-L * .10, 0, .085), (L * .40, .112, .092), .07, rotz(R.uniform(-.1, .1))), box((L * .16, .006, .080), (L * .34, .118, .088), .07, rotz(R.uniform(-.12, .12)) @ roty(R.uniform(-.12, .12)))], .02), stripes(tone(ROCK), tone(lin(ROCK) * .85), lambda p: np.abs((p[..., 2] + .012 * np.sin(p[..., 0] * 14 + seed)) / .062 % 1 - .5) - .38, .05), .02)
M = {      # 이름: (만들기, 아래 귀퉁이, 위 귀퉁이, 칸, 면 수)
    'TreeA': (lambda: tree(1.7, .62, 1, G1), (-.85, -.85, -.05), (.95, .85, 1.75), .022, 4200), 'TreeB': (lambda: tree(2.0, .68, 5, G2, -.10), (-1.0, -.9, -.05), (.9, .9, 2.05), .024, 4200), 'TreeC': (lambda: tree(1.35, .52, 9, YG, .05), (-.7, -.7, -.05), (.8, .7, 1.45), .019, 3600),
    'PalmA': (lambda: palm(1.7, 2), (-.75, -.95, -.06), (1.2, .95, 2.25), .016, 1500), 'PalmB': (lambda: palm(1.35, 6, -.2, 6), (-.95, -.8, -.06), (.75, .8, 1.85), .014, 1300),
    'BushA': (lambda: bush(.30, 2, G1), (-.42, -.42, -.05), (.42, .42, .5), .011, 2200), 'BushB': (lambda: bush(.36, 7, G2, 6), (-.5, -.5, -.06), (.5, .5, .58), .013, 2400), 'BushC': (lambda: bush(.28, 4, G3, 5, tone(PINK)), (-.4, -.4, -.05), (.4, .4, .48), .008, 5200),
    'Fern': (lambda: fern(), (-.36, -.36, -.12), (.36, .36, .30), .009, 200), 'TuftA': (lambda: tuft(1), (-.12, -.12, -.03), (.12, .12, .22), .0055, 700), 'TuftB': (lambda: tuft(4, 8, .19, G1), (-.16, -.16, -.03), (.16, .16, .27), .006, 900),
    'TuftS1': (lambda: tuft(2, 5, .13), (-.12, -.12, -.03), (.12, .12, .20), .0065, 190), 'TuftS2': (lambda: tuft(6, 6, .11, G1), (-.12, -.12, -.03), (.12, .12, .18), .0065, 210), 'TuftS3': (lambda: tuft(9, 4, .15), (-.12, -.12, -.03), (.12, .12, .22), .0065, 170), 'FlowerS1': (lambda: flower(1, '#fff1ee', .12), (-.09, -.09, -.02), (.09, .09, .19), .0055, 260), 'FlowerS2': (lambda: flower(2, PINK, .10), (-.09, -.09, -.02), (.09, .09, .17), .0055, 260), 'FlowerS3': (lambda: flower(3, '#ffdc6a', .11), (-.09, -.09, -.02), (.09, .09, .18), .0055, 260),
    'GrainBlue': (lambda: grains(1, '#6f8fe6', '#b9ccff'), (-.16, -.16, -.03), (.16, .16, .16), .0055, 2600), 'GrainPink': (lambda: grains(3, '#ee8fa8', '#ffd2da', 22, .085), (-.14, -.14, -.03), (.14, .14, .14), .005, 2300),
    'FlowerA': (lambda: flower(1, '#fff1ee'), (-.09, -.09, -.02), (.09, .09, .23), .0042, 900), 'FlowerB': (lambda: flower(2, PINK, .13), (-.09, -.09, -.02), (.09, .09, .20), .0042, 900),
    'PineA': (lambda: pine(1.9, 1, G3), (-.62, -.62, -.05), (.62, .62, 2.05), .021, 4200), 'PineB': (lambda: pine(1.4, 4, G2), (-.46, -.46, -.05), (.46, .46, 1.52), .016, 3800),
    'RockA': (lambda: rock((.62, .52, .50), 1), (-.42, -.38, -.10), (.42, .38, .50), .012, 1400), 'RockB': (lambda: rock((.95, .75, .80), 4, True), (-.65, -.52, -.16), (.65, .52, .80), .017, 2400), 'RockC': (lambda: rock((.30, .26, .22), 7), (-.22, -.20, -.05), (.22, .20, .24), .007, 800), 'Snail': (lambda: snail(), (-.23, -.23, -.05), (.23, .23, .27), .0065, 2400),
    'EdgeA': (lambda: edge(1), (-.22, -.17, -.03), (.22, .17, .21), .008, 700), 'EdgeB': (lambda: edge(2, .27), (-.19, -.17, -.03), (.19, .17, .21), .008, 700), 'EdgeC': (lambda: edge(3, .42), (-.26, -.17, -.03), (.26, .17, .21), .008, 700),
}
if __name__ == '__main__': run(M, 'plants')
