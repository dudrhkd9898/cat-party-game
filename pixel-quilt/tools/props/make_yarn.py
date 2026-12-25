# 털실 한 줄 등반 소품(2026-12-25, 사용자: 그림 없이 직접 만들어 봐. 모습은 말판 섬 = 파스텔 구름 섬 영상 기준): 풀 덮개가 흘러내린 연보라 땅 토막 4 · 바다거북(등·머리 둘·지느러미) · 돌판과 부서진 조각 셋 · 벨트(틀·굴림대·판) · 성게 · 결승 깃대 · 쉼터 깃대 · 털실 뭉치.
# 앞(카메라) = -Y, 나아가는 쪽 = +X. 땅·돌판·벨트 원점 = 고양이가 서는 윗면 가운데, 거북 원점 = 물 위. 나무는 단색(결은 사용자가 그림). 땅 옆면의 지층 줄은 게임이 그림(yarn-game.js).
# 실행: python3 make_yarn.py → public/props/yarn.glb · art/props/yarn.blend (다시 돌리면 덮어씀: 사용자가 고친 파일은 다른 이름으로)
from make_fish import *
LIME, ROCKC = '#b9dc86', '#c3a4d2'
wob = lambda p, s: .055 * np.sin(p[..., 0] * 2.3 + s) * np.sin(p[..., 2] * 2.6 + s * 2) + .035 * np.sin(p[..., 0] * 5.1 + p[..., 2] * 1.7 + s * 3) + .03 * np.sin(p[..., 1] * 3.1 + s + p[..., 2] * 2.2)
# ───────── 땅: 앞쪽 -0.78 ~ 뒤쪽 1.55, 깊이 1.75 ─────────
def rockf(W, s):
    b = box((0, .385, -.92), (W / 2 - .03, 1.165, .87), .22)
    def f(p): k = sm(-.05, -.35, p[..., 2]); q = p.copy(); q[..., 0] = p[..., 0] * (1 + (.10 / W * 2) * k * sm(-.3, -1.6, p[..., 2])); return b(q) + wob(p, s) * k * .8
    return f
def rock(W, s): return Blob().add(rockf(W, s), tone(ROCKC, '#d9c0e2', '#a98cc4'), .02)
def lid(W, s):      # 두툼한 풀 덮개: 가장자리가 둥글게 흘러내림
    r = rockf(W, s)
    def edge(p):      # a = 앞면은 x, 옆면은 모퉁이를 돌아 이어서 잰 길이. 윗면에서는 물결을 끔
        x = p[..., 0]; a = x + np.sign(x) * sm(W / 2 - .45, W / 2 - .20, np.abs(x)) * (p[..., 1] + .78); return -.175 - (.075 * np.sin(a * 4.3 + s) + .055 * np.sin(a * 9.7 + s * 2.3) + .03 * np.sin(a * 17 + s)) * sm(-.06, -.12, p[..., 2])
    return Blob().add(both(lambda p: r(p) - .050, lambda p: (edge(p) - p[..., 2]) * .75, .055), tone(LIME, '#d3ea9c', '#8fc48a'), .01)
def land(W, s): return lambda: rock(W, s), (-W / 2 - .25, -1.0, -1.85), (W / 2 + .25, 1.75, .08), .042, int(2600 + W * 1300)
def grass(W, s): return lambda: lid(W, s), (-W / 2 - .25, -1.0, -.60), (W / 2 + .25, 1.75, .08), .030, int(3200 + W * 1900)
# ───────── 바다거북: 등은 평평하고 넓게 ─────────
SHELL, PLATE, RIM, SKIN = '#cf7f56', '#f2b47c', '#fff0d2', '#cfe08c'
def shell():
    s = both(ell((0, 0, -.02), (.590, .475, .400)), lambda p: p[..., 2] - .245, .10); P = np.array([(-.46, 0), (-.23, 0), (0, 0), (.23, 0), (.46, 0)] + [(x, y) for y in (-.27, .27) for x in (-.35, -.115, .115, .35)] + [(x, y) for y in (-.50, .50) for x in (-.24, 0, .24)])
    def plates(p): D = np.sort(np.stack([np.hypot(p[..., 0] - a, p[..., 1] - b) for a, b in P], -1), -1); return -smin(-(s(p) - .017), (D[..., 1] - D[..., 0]) * .5 - .016, .016)
    B = Blob().add(s, tone(SHELL, '#dc9067', '#9c5a48'), .01).add(both(plates, lambda p: .055 - p[..., 2], .02), tone(PLATE, '#ffd3a0', '#d98f60'), .004)
    return B.add(lambda p: (np.sqrt((p[..., 0] / .625) ** 2 + (p[..., 1] / .505) ** 2 + ((p[..., 2] - .035) / .062) ** 2) - 1) * .058, tone(RIM, '#ffffff', '#d8bfae'), .012).add(ell((0, 0, -.06), (.54, .43, .12)), tone('#f6dfa0'), .02).add(tube([(-.56, 0, .0), (-.68, 0, -.01), (-.75, 0, .02)], (.055, .036, .018), .02), SKIN, .02)
def head(mad):      # 원점 = 목 뿌리. 앞 = +X
    sk = lin('#f2a57c') if mad else lin(SKIN); T = tone(sk, sk + (1 - sk) * .30, sk * .75); B = Blob().add(tube([(-.10, 0, -.02), (.04, 0, .03), (.13, 0, .10)], (.105, .095, .10), .03), T, .03).add(ell((.20, 0, .150), (.158, .150, .142)), T, .05).add(ell((.300, 0, .110), (.085, .110, .078)), T, .04); D = '#4a3040'
    for y in (-1, 1):
        if mad: B.add(ell((.265, y * .098, .185), (.040, .040, .052)), '#ffffff', .003).add(ell((.300, y * .100, .178), (.018, .022, .026)), D, .002).add(cap((.300, y * .045, .222), (.262, y * .150, .262), .017), '#a5543c', .004).add(ell((.265, y * .125, .085), (.055, .050, .048)), tone('#ff8f7a'), .02)
        else: B.add(tube([(.278 - .03 * abs(t) - .012, y * (.092 + .044 * t), .186 - .026 * (1 - t * t)) for t in (-1, -.5, 0, .5, 1)], .0095, .004), D, .002).add(ell((.268, y * .122, .110), (.026, .022, .018)), tone('#ffab8e'), .008)
    m = [(.392 - .06 * t * t, .048 * t, .082 + (-.016 if mad else .016) * t * t * 1.0) for t in (-1, -.5, 0, .5, 1)]; return B.add(tube(m, .0075, .003), D, .002)
def fin(L, w): return Blob().add(join([cap((0, 0, 0), (L * .35, 0, 0), .050, .055), at(ell((0, 0, 0), (L * .58, w, .036), rotz(.18)), (L * .62, .02, 0))], .05), tone(SKIN, '#e4eeaa', '#9dbb74'), .02)
# ───────── 돌판: 윗면이 평평한 두툼한 돌. 금을 따라 셋으로 나뉨 ─────────
sl = lambda p: both(ell((0, 0, -.085), (.520, .430, .185)), lambda p: p[..., 2], .035)(p) + .010 * np.sin(p[..., 0] * 9) * np.sin(p[..., 1] * 8 + p[..., 2] * 12)
ST = tone('#d8cfdc', '#f4eef2', '#9d8cb8'); c1 = lambda p: p[..., 0] + .14 + .10 * np.sin(p[..., 1] * 6 + 1) + .16 * p[..., 2]; c2 = lambda p: p[..., 0] - .19 + .09 * np.sin(p[..., 1] * 7 + 3) - .2 * p[..., 2]
def slab(): return Blob().add(lambda p: np.maximum(sl(p), -(np.minimum(np.abs(c1(p)), np.abs(c2(p))) * -1 + .009 - np.clip(-p[..., 2] - .03, 0, 1) * .25) * -1) if False else sl(p) + .020 * np.exp(-(np.minimum(np.abs(c1(p)), np.abs(c2(p))) / .013) ** 2), groove(ST, '#a896b8', lambda p: np.minimum(np.abs(c1(p)), np.abs(c2(p))), .011), .01)
def chunk(k): g = (lambda p: c1(p) + .006, lambda p: np.maximum(-c1(p) + .006, c2(p) + .006), lambda p: -c2(p) + .006)[k]; return Blob().add(both(sl, lambda p: g(p) * .85, .016), ST, .01)
# ───────── 벨트: 판이 굴림대를 돌아감. 윗면 z = 0 ─────────
BW, BR = 2.3, .115
def frame():
    B = Blob()
    for y in (-.47, .47): B.add(box((0, y, -.150), (BW / 2 - .06, .042, .080), .040), grain(WOOD, 0, 1.06), .004); [B.add(ell((x, y * 1.10, -.150), (.040, .018, .040)), tone('#fff0d2'), .004) for x in (-BW / 2 + .17, 0, BW / 2 - .17)]
    for x in (-.78, .78): [B.add(cap((x, y, -.20), (x * 1.04, y * 1.04, -1.7), .058, .066), grain(WOOD2, 0, 1.06), .01) for y in (-.45, .45)]; B.add(cap((x, -.44, -.42), (x, .44, -.42), .036), grain(WOOD2, 0, 1.0), .01)
    return B
def roller(): return Blob().add(cyl((0, 0, 0), BR - .030, .42, .02, X90), tone('#e9d3b4'), .004).add(cyl((0, 0, 0), .032, .50, .012, X90), tone('#a98a9c'), .004)
def pad():      # 앞으로 가는 쪽(+X)을 가리키는 꺾쇠가 도드라짐
    B = Blob().add(box((0, 0, -.020), (.098, .415, .022), .018), tone('#8fb8dc', '#b5d5ee', '#6f8fc0'), .004)
    for y in (-.20, .20): B.add(tube([(-.040, y - .085, .001), (.042, y, .001), (-.040, y + .085, .001)], .016, .004), tone('#ffffff'), .002)
    return B
# ───────── 성게 · 깃대 · 털실 ─────────
def urchin():      # 원점 = 바닥
    B, R = Blob(), rs(3); T = tone('#8a6bb0', '#a98bca', '#5e4688'); c = V(0, 0, .165); B.add(ell(c, .118), T, .02); n = 46
    for i in range(n):
        z = 1 - (i + .5) / n * 1.94; a = i * 2.39996; d = V(np.cos(a) * np.sqrt(1 - z * z), np.sin(a) * np.sqrt(1 - z * z), z); d /= np.linalg.norm(d)
        if d[1] < -.62 and abs(d[0]) < .62 and -.45 < d[2] < .62: continue
        B.add(cap(c + d * .10, c + d * R.uniform(.185, .215), .024, .011), stripes(T, tone('#f3a8c0'), lambda p, c=c: np.linalg.norm(p - c, axis=-1) - .172, .012), .012)
    for x in (-1, 1): B.add(ell(c + V(x * .044, -.108, .022), (.031, .018, .036)), '#ffffff', .003).add(ell(c + V(x * .038, -.124, .016), (.013, .009, .017)), '#3b2540', .002).add(cap(c + V(x * .014, -.126, .046), c + V(x * .078, -.112, .074), .010), '#4b3570', .003)
    return B.add(tube([c + V(-.026, -.122, -.042), c + V(0, -.127, -.031), c + V(.026, -.122, -.042)], .0065, .002), '#3b2540', .002)
def pole(h, r):      # 꼭대기 = 고양이 귀가 달린 공
    B = Blob().add(cyl((0, 0, .04), r * 3.4, .055, .035), tone('#d9c0e2'), .02).add(cap((0, 0, 0), (0, 0, h), r, r * .88), tone('#fff3e0', '#ffffff', '#d9c2cf'), .02); k = r * 2.35; B.add(ell((0, 0, h + k * .7), (k, k, k * .92)), tone('#ffd25e', '#ffe796', '#e0a040'), .008)
    for s in (-1, 1): B.add(join([cap((s * k * .52, 0, h + k * 1.2), (s * k * .80, 0, h + k * 1.98), k * .34, k * .10)], .01), tone('#ffd25e', '#ffe796', '#e0a040'), .012)
    return B
def yarn(col):      # 털실 뭉치: 방향이 다른 여섯 묶음으로 감긴 실
    A = np.array([(0, 0, 1), (.9, .2, .35), (-.5, .8, .3), (-.4, -.85, .35), (.6, -.7, -.4), (-.8, 0, -.6), (.3, .8, -.5)], float); A /= np.linalg.norm(A, axis=1, keepdims=True); G = np.array([np.cross(a, V(.31, .72, .62)) for a in A]); G /= np.linalg.norm(G, axis=1, keepdims=True)
    def f(p): r = np.linalg.norm(p, axis=-1); u = p / np.maximum(r, 1e-6)[..., None]; D = u @ A.T; k = D.argmax(-1); t = np.arcsin(np.clip(np.take_along_axis(u @ G.T, k[..., None], -1)[..., 0], -1, 1)); s = np.sort(D, -1); return (r - .30 - .011 * np.abs(np.cos(t * 17)) ** .7 - .012 * sm(0, .10, s[..., -1] - s[..., -2])) * .72
    b = lin(col); return Blob().add(at(f, (0, 0, .30)), tone(col, b + (1 - b) * .30, b * .62), .01)
M = {**{k: v for n, W, s in (('A', 2.6, 1.0), ('B', 4.0, 2.3), ('C', 4.4, 4.1), ('D', 5.2, 5.7)) for k, v in ((f'Rock{n}', land(W, s)), (f'Lid{n}', grass(W, s)))},
     'Shell': (shell, (-.80, -.56, -.22), (.68, .56, .32), .011, 9000), 'Head': (lambda: head(0), (-.24, -.2, -.16), (.44, .2, .34), .007, 4200), 'HeadMad': (lambda: head(1), (-.24, -.2, -.16), (.44, .2, .34), .007, 4600), 'FinF': (lambda: fin(.42, .115), (-.08, -.16, -.08), (.56, .20, .08), .008, 900), 'FinB': (lambda: fin(.24, .085), (-.08, -.14, -.08), (.36, .16, .08), .008, 700),
     'Slab': (slab, (-.58, -.5, -.32), (.58, .5, .04), .009, 6500), **{f'Slab{k}': ((lambda k: lambda: chunk(k))(k), (-.58, -.5, -.32), (.58, .5, .04), .011, 1800) for k in range(3)},
     'Belt': (frame, (-1.2, -.56, -1.8), (1.2, .56, .02), .014, 6000), 'Roller': (roller, (-.12, -.54, -.12), (.12, .54, .12), .009, 1200), 'Pad': (pad, (-.12, -.44, -.05), (.12, .44, .03), .0075, 1300),
     'Urchin': (urchin, (-.25, -.25, -.06), (.25, .25, .41), .006, 9000), 'GoalPole': (lambda: pole(1.75, .040), (-.2, -.2, -.04), (.2, .2, 2.1), .010, 3600), 'RestPole': (lambda: pole(.70, .026), (-.12, -.12, -.04), (.12, .12, .92), .008, 2400),
     'BallBlue': (lambda: yarn('#6fa3e0'), (-.34, -.34, -.04), (.34, .34, .64), .0085, 9000), 'BallRed': (lambda: yarn('#ee8472'), (-.34, -.34, -.04), (.34, .34, .64), .0085, 9000)}
if __name__ == '__main__': run(M, 'yarn')
