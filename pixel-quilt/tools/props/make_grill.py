# 생선 꼬치 굽기 소품(2026-12-25, 기준 그림 art/reference/grill-hearth-gemini-2026-12-25.png · grill-fish-gemini-2026-12-25.png · gull-sheet-gemini-2026-12-25.png):
# 돌 화덕 · 숯(불꽃은 군고구마 것 = flame.glb, take_flame.py) · Y자 받침 · 꼬치와 손잡이 · 바닷물 양동이와 바가지 · 말리는 대와 고리 · 생선(색은 게임이 구움) · 황금 참치 · 도둑 갈매기(캣타워 게임에서도 씀).
# 나무는 모두 단색(결은 사용자가 그림). 앞 = -Y. 화덕 원점 = 바닥 가운데, 생선 원점 = 꼬치(X 축, 머리가 -X). 실행: python3 make_grill.py → public/props/grill.glb · art/props/grill.blend
import sys
from make_dye import *
SPIT, FORK = .74, .76      # 꼬치 높이, 받침까지 반폭
IRON2 = '#8d8a92'
# ───────── 화덕 ─────────
def stone(c, h, a, seed):      # 둥글고 살짝 각진 돌: 상자를 크게 둥글리고 귀퉁이를 조금씩 깎음
    R = rs(seed); Q = rotz(a) @ rotx(R.uniform(-.10, .10)) @ roty(R.uniform(-.12, .12)); h = np.array(h); b = box(c, h, min(h) * .80, Q); P = [(Q @ (lambda d: d / np.linalg.norm(d))(R.uniform(-1, 1, 3) * (1, 1, .8)), R.uniform(.88, .98)) for _ in range(5)]
    def f(p):
        d = b(p); q = p - np.array(c, float)
        for n, k in P: s = np.linalg.norm((n @ Q) * h) * k * 1.06; d = -smin(-d, -(q @ n - s), .034)
        return d
    return f
def hearth():
    B, T = Blob(), ['#b3ada6', '#a3a5ac', '#bcab9a', '#aca39b', '#9b9da6', '#c2b4a3']; R = rs(4)
    for r, (z, hz, n, off, rad) in enumerate([(.062, .070, 13, .0, .490), (.165, .062, 14, .5, .480), (.272, .076, 12, .15, .468)]):
        for i in range(n):
            a = (i + off) / n * 2 * np.pi; w = np.pi * rad / n; B.add(stone((rad * np.cos(a), rad * np.sin(a), z + R.uniform(-.006, .008)), (.098 * R.uniform(.94, 1.08), w * R.uniform(1.02, 1.10), hz * R.uniform(.96, 1.10)), a, 31 * r + i), tone(T[(i * 5 + r * 2 + i // 4) % 6]), .003)
    return B.add(cyl((0, 0, .055), .43, .055, .02), tone('#5a4a4c'), .004).add(lathe([(.480, .04), (.470, .25)], .045), tone('#6f6668'), .002)      # 재가 깔린 바닥
def coal():      # 숯: 둥근 각재 토막들. 사이의 빨간 빛은 게임이 그림
    B, R = Blob(), rs(9)
    for i in range(17): a, r = i * 2.4, .29 * np.sqrt((i + .4) / 17); Q = rotz(R.uniform(0, 3.1)) @ rotx(R.uniform(-.35, .35)) @ roty(R.uniform(-.35, .35)); B.add(box((r * np.cos(a), r * np.sin(a), .150 + .055 * (1 - r / .3) + R.uniform(-.01, .02)), (.075, .040, .036), .014, Q), tone('#ffffff', '#ffffff', '#ffffff'), .004)
    return B
def fork():      # Y자 나무 받침. 원점 = 바닥
    return Blob().add(tube([(0, 0, -.02), (.008, 0, .22), (-.004, 0, .44), (0, .0, .62)], (.048, .047, .046, .046), 0), grain(WD, 0, 1.0), .01).add(tube([(0, 0, .59), (.0, -.050, .69), (.004, -.088, .85)], (.040, .038, .036), .015), grain(WD, 0, 1.02), .02).add(tube([(0, 0, .59), (.0, .050, .69), (-.004, .088, .85)], (.040, .038, .036), .015), grain(WD, 0, 1.02), .02)
def cap3(c, r, d): return cyl(c, r, .008, .005, Y90) if d else None
def spit():      # 꼬치 + 손잡이. 원점 = 축 가운데, 돌아감
    e = FORK + .15; B = Blob().add(cap((-FORK - .11, 0, 0), (e, 0, 0), .0165), grain(WL, 0, 1.0), .004).add(cap((FORK - .10, 0, 0), (e + .05, 0, 0), .028), grain(WD, 0, 1.0), .01).add(cap((-FORK - .13, 0, 0), (-FORK + .10, 0, 0), .026), grain(WD, 0, 1.0), .01)
    return B.add(box((e + .02, 0, -.075), (.022, .032, .115), .020), grain(WD, 0, .96), .006).add(cap((e + .02, 0, -.155), (e + .20, 0, -.155), .024, .030), grain(WL, 0, 1.0), .006)
def pail(): return vat(.24, 14, .115, .145, .014, .010, (.060, .180), .010)
def ladle(): return Blob().add(cut(ell((0, 0, .045), (.062, .056, .046)), ell((0, 0, .075), (.050, .044, .050)), .008), stripes(grain(WL, 0, 1.0), tone('#a87850'), lambda p: .040 - np.hypot(p[..., 0], p[..., 1]) + .25 * np.minimum(p[..., 2] - .055, 0)), .004).add(tube([(.045, 0, .062), (.13, 0, .105), (.235, 0, .150)], (.016, .015, .018), .01), grain(WL, 0, 1.0), .012)
RW, RZ = .92, 1.24      # 말리는 대 반폭, 가로대 높이
def rack():
    B = Blob()
    for s in (-1, 1):
        B.add(cap((s * RW, 0, -.02), (s * RW, 0, RZ + .13), .045, .042), grain(WD, 0, 1.0), .01).add(cap((s * (RW - .02), .02, .50), (s * (RW + .03), .30, .02), .032), grain(WD, 0, .97), .01).add(cap((s * (RW - .02), -.02, .50), (s * (RW + .03), -.26, .02), .032), grain(WD, 0, .97), .01)
    B.add(cap((-RW - .13, -.050, RZ), (RW + .13, -.050, RZ), .040), grain(WL, 0, 1.0), .004)
    for s in (-1, 1):
        for q in (-1, 1): B.add(tor((s * RW, -.026, RZ), .070, .0125, rotx(np.pi / 2) @ rotz(0) if False else roty(q * .0) @ rotx(np.pi / 2 + q * .55)), '#e6cfa0', .003)
    return B
def hook():      # 밧줄 고리. 원점 = 가로대에 걸리는 자리(위)
    return Blob().add(tor((0, 0, -.002), .048, .0085, Y90), '#e6cfa0', .003).add(cap((0, 0, -.045), (0, 0, -.095), .0075), '#e6cfa0', .004).add(ell((0, 0, -.098), (.013, .013, .011)), '#d9bd88', .003).add(tube([(0, 0, -.105), (0, 0, -.135), (.012, 0, -.156), (.030, 0, -.150), (.034, 0, -.132)], (.0055, .0055, .0055, .005, .004), .003), IRON2, .002)
# ───────── 생선: 몸통의 색은 게임이 굽는 정도로 다시 칠함(점 색 = 날것) ─────────
def plate(P, h, r, ribs=None, n=9):      # (x, z) 평면의 둥근 지느러미. ribs = (뿌리 x, z, 줄 수, 깊이)
    g = poly(spl(P, n))
    def f(p):
        k = 0. if ribs is None else ribs[3] * (.5 + .5 * np.cos(np.arctan2(p[..., 2] - ribs[1], p[..., 0] - ribs[0]) * ribs[2])); a = g(p[..., (0, 2)]) + r; b = np.abs(p[..., 1]) - (h - r) + k; return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - r
    return f
def spl(P, n):      # 닫힌 부드러운 선
    P = np.array(P, float); N = len(P); t = np.linspace(0, 1, n, endpoint=False)[:, None]; O = []
    for i in range(N): a, b, c, d = P[i - 1], P[i], P[(i + 1) % N], P[(i + 2) % N]; O.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - 3 * c + d - a) * t ** 3))
    return np.concatenate(O)
FX = np.array([-.270, -.250, -.205, -.140, -.060, .030, .110, .180, .235, .275]); UP = np.array([.030, .056, .098, .148, .160, .146, .110, .068, .042, .036]); DN = np.array([.028, .052, .088, .134, .154, .148, .112, .064, .036, .032]); WY = np.array([.028, .046, .070, .098, .104, .094, .068, .042, .023, .015])
def fishbody():      # 옆모습의 위·아래 선과 두께를 따라가는 타원 단면
    x = np.linspace(-.27, .275, 80); sp = lambda A: np.convolve(np.pad(np.interp(x, FX, A), 4, mode='edge'), np.ones(9) / 9, 'valid'); U, Dn, Y = sp(UP), sp(DN), sp(WY)
    def f(p):
        q = np.clip(p[..., 0], -.268, .273); u, d, y = np.interp(q, x, U), np.interp(q, x, Dn), np.interp(q, x, Y); z = p[..., 2]; h = np.where(z > 0, u, d); k = np.sqrt((p[..., 1] / y) ** 2 + (z / h) ** 2); s = np.sqrt((p[..., 1] / y ** 2) ** 2 + (z / h ** 2) ** 2) / np.maximum(k, 1e-6); d0 = (k - 1) / np.maximum(s, 1 / .14); e = np.abs(p[..., 0] - q); return np.where(e > 0, np.hypot(np.maximum(d0, 0), e) + np.minimum(d0, 0) * (e < .002), d0) * .82
    return f
def fish(king=False):
    top, mid, bel, fin, lip = ('#e8b32c', '#ffd75c', '#ffe9a0', '#f2bd3a', '#e2a52a') if king else ('#6f95b0', '#b9cddb', '#f3dfe4', '#b7b3c6', '#eab4bb'); A, M, L = lin(top), lin(mid), lin(bel)
    def skin(p, n, ao): z = p[..., 2]; c = mix(np.broadcast_to(L, p.shape), M, sm(-.095, -.010, z)); return mix(c, A, sm(.020, .120, z))
    gill = lambda p: np.abs(np.hypot((p[..., 0] + .195) / 1.0, (p[..., 2] - .0) / 1.15) - .112) + 9 * (p[..., 0] < -.165); body = fishbody(); wall = lambda p: body(p) + .0065 * np.exp(-(gill(p) / .0065) ** 2); F = tone(fin, '#ffffff' if not king else '#ffe79a', fin); B = Blob()
    B.add(cut(wall, ell((-.292, 0, -.004), (.034, .026, .022)), .010), skin, .006)
    B.add(at(tor((0, 0, 0), .028, .0145, Y90 @ np.eye(3)), (-.268, 0, -.002), roty(.12) @ np.diag([1, 1.0, 1.0])), tone(lip), .010)
    if king:
        B.add(plate([(-.115, .125), (-.085, .195), (-.040, .250), (-.020, .235), (.010, .190), (.075, .143), (.05, .11), (-.06, .12)], .010, .008, (-.10, .02, 34, .003)), F, .012).add(plate([(.095, .100), (.120, .175), (.145, .178), (.140, .118), (.155, .070), (.11, .07)], .009, .007), F, .008).add(plate([(.065, -.110), (.092, -.182), (.118, -.184), (.122, -.115), (.14, -.060), (.08, -.08)], .009, .007), F, .008)
        for i in range(4): x = .165 + .028 * i; B.add(plate([(x - .012, .040), (x + .004, .078 - .006 * i), (x + .020, .036)], .006, .005), F, .004).add(plate([(x - .012, -.036), (x + .004, -.072 + .006 * i), (x + .020, -.032)], .006, .005), F, .004)
        B.add(plate([(.250, .022), (.285, .085), (.335, .160), (.352, .150), (.318, .060), (.302, .0), (.318, -.060), (.352, -.150), (.335, -.160), (.285, -.085), (.250, -.022)], .010, .008, (.235, 0, 26, .003)), F, .012)
    else:
        B.add(plate([(-.105, .130), (-.080, .186), (-.045, .212), (.005, .202), (.060, .172), (.120, .132), (.135, .095), (.05, .11), (-.05, .13)], .010, .008, (-.02, -.10, 46, .0034)), F, .012)
        B.add(plate([(.245, .028), (.285, .072), (.335, .122), (.352, .108), (.334, .045), (.326, .0), (.334, -.045), (.352, -.108), (.335, -.122), (.285, -.072), (.245, -.028)], .010, .008, (.225, 0, 30, .0034)), F, .012)
        B.add(plate([(.070, -.110), (.092, -.172), (.128, -.160), (.158, -.112), (.165, -.065), (.10, -.08)], .009, .007, (.09, -.02, 30, .003)), F, .010)
    for s in (-1, 1):
        q = plate([(-.010, .024), (.040, .040), (.088, .022), (.092, -.018), (.050, -.040), (.004, -.026)], .008, .006, (-.03, 0, 26, .0028)); B.add(at(q, (-.070, s * .098, -.034), rotz(s * .42) @ roty(-.16)), F, .006)
        q = plate([(-.016, .014), (.024, .010), (.040, -.034), (.018, -.062), (-.006, -.048)], .008, .006, (0, .03, 30, .0028)); B.add(at(q, (-.050, s * .050, -.140), rotx(s * -.40)), F, .006)
    return B
def pupil(c, Q, dark, w, h, dx=0., dz=0.):      # 눈알의 색: 흰자 + 검은 눈동자(+ 작은 반짝임). 눈알 위 자리로 칠해서 또렷함
    def g(p): q = (p - c) @ Q; return 1 - np.hypot((q[..., 0] - dx) / w, (q[..., 2] - dz) / h)
    def k(p): q = (p - c) @ Q; return 1 - np.hypot((q[..., 0] - dx + .42 * w) / (.27 * w), (q[..., 2] - dz - .42 * h) / (.27 * h))
    return stripes(stripes(tone('#fffdf6', '#ffffff', '#efe8ea'), tone(dark, dark, dark), g, .09), tone('#ffffff', '#ffffff', '#ffffff'), k, .25)
def fisheye():
    B = Blob()
    for s in (-1, 1): Q = rotz(s * -.40); c = V(-.186, s * .0665, .036); B.add(ell(c, (.0365, .0215, .0365), Q), pupil(c, Q, '#2c1d20', .0225, .0225), .001)
    return B
def tip(): return Blob().add(cap((-.39, 0, 0), (-.25, 0, 0), .003, .0125), grain('#e6c08c', 0, 1.0), .002).add(cap((.24, 0, 0), (.40, 0, 0), .0125), grain('#e6c08c', 0, 1.0), .002)
# ───────── 도둑 갈매기(그림의 다섯 방향에서 잰 비율, 키 1 → 게임에서 줄여 씀). 앞 = -Y ─────────
WH, GR, GD, OR = tone('#f4f1ee', '#ffffff', '#cfc6da'), tone('#a3a5b0', '#bfc1ca', '#85869a'), tone('#7f818e', '#999ba8', '#686a7e'), tone('#f39a2c', '#ffb950', '#cf7630')
def gull():
    body = join([ell((0, .015, .385), (.278, .275, .255)), ell((0, .0, .60), (.205, .200, .24)), ell((0, -.005, .815), (.186, .186, .185))], .10); B = Blob().add(body, WH, .01)
    for x, l, w in ((-.055, .165, .048), (.055, .165, .048), (0, .20, .058)): B.add(ell((x, .29 + l * .45, .322 + .014 * (x == 0)), (w, l * .75, .026), rotx(.10) @ rotz(-x * 3)), GD, .006)
    beak = join([tube([(0, -.150, .772), (0, -.250, .772), (0, -.345, .748), (0, -.392, .700), (0, -.398, .676)], (.080, .066, .048, .027, .012), .02), ell((0, -.185, .758), (.112, .070, .052))], .03); B.add(beak, OR, .012)
    B.add(join([tube([(0, -.150, .715), (0, -.240, .715), (0, -.325, .706)], (.070, .050, .022), .02), ell((0, -.180, .715), (.100, .060, .032))], .02), tone('#dd8022', '#ee9a36', '#b5622a'), .003)
    for s in (-1, 1): B.add(ell((s * .036, -.268, .812), (.008, .011, .005)), '#a85a28', .001)
    return B
def gulleye():      # 반쯤 감은 능청스러운 눈
    B = Blob()
    for s in (-1, 1):
        c, r = V(s * .096, -.128, .842), .070; lid = lambda p, c=c, s=s: (p[..., 2] - c[2]) - .006 + s * .10 * (p[..., 0] - c[0])
        Q = rotz(s * .30); B.add(ell(c, r), pupil(c, Q, '#241b20', .027, .031, s * -.012, -.012), .001).add(both(ell(c, r + .009), lambda p, l=lid: -l(p), .006), tone('#ddd6d6', '#ebe6e4', '#c4bac8'), .001).add(both(ell(c, r + .005), lambda p, c=c, s=s: (p[..., 2] - c[2]) + .044, .006), tone('#ddd6d6', '#ebe6e4', '#c4bac8'), .001)
    return B
def legs():
    B = Blob()
    for s in (-1, 1):
        x = s * .135; B.add(ell((x, .01, .165), (.070, .070, .060)), WH, .01).add(cap((x, .01, .15), (x, .01, .030), .024, .022), OR, .012).add(ell((x + s * .012, -.055, .020), (.062, .088, .018), rotz(s * .15)), OR, .015)
        for q in (-1, 0, 1): B.add(cap((x, .0, .024), (x + s * .012 + q * .058, -.135 + .018 * abs(q), .014), .018, .014), OR, .010)
    return B
def feathers(L, base):      # 깃털 줄: (뿌리, 끝, 폭)
    B = Blob()
    for a, b, w, c in L: a, b = V(*a), V(*b); d = b - a; l = np.linalg.norm(d); Q = np.stack([d / l, V(0, 1, 0), np.cross(d / l, V(0, 1, 0))], 1); B.add(ell((a + b) / 2, (l * .55, .018, w), Q), c, .003)
    return B
def fold(s):      # 접은 날개(s = 1 오른쪽 +X). 원점은 몸과 같음. 어깨 쪽이 둥글고 뒤로 갈수록 깃털
    B = Blob(); P = lambda y, z, o=0.: V(s * (.262 - .30 * max(0, y - .10) - .10 * max(0, z - .50) + o), y, z)
    def leaf(a, b, w, c, k, o=0.): a, b = P(*a, o), P(*b, o); d = b - a; l = np.linalg.norm(d); t = d / l; n = np.cross(t, V(1, 0, 0)); n /= np.linalg.norm(n); B.add(ell((a + b) / 2, (l * .56, w, .034), np.stack([t, n, np.cross(t, n)], 1)), c, k)
    leaf((-.10, .56), (.20, .36), .112, GR, .01, .012)
    for a, b, w, c in (((.02, .35), (.23, .225), .040, GD), ((.06, .39), (.285, .245), .042, GD), ((.10, .43), (.330, .275), .042, GD), ((.13, .47), (.350, .315), .038, GD)): leaf(a, b, w, c, .004, .002)
    for a, b, w in (((-.02, .40), (.13, .295), .042), ((.03, .44), (.20, .325), .044), ((.07, .49), (.245, .365), .042)): leaf(a, b, w, GR, .004, .016)
    return B
def wing():      # 펼친 오른쪽(+X) 날개. 원점 = 어깨
    B = Blob().add(tube([(0, 0, 0), (.16, 0, .055), (.33, 0, .150), (.50, 0, .235)], (.060, .058, .046, .026), .05), GR, .02).add(ell((.17, .004, .005), (.19, .030, .085), roty(-.38)), GR, .04)
    P = [((.44, 0, .20), (.62, 0, .290), .040, GD), ((.39, 0, .16), (.60, 0, .215), .042, GD), ((.34, 0, .12), (.555, 0, .140), .044, GD), ((.27, 0, .075), (.49, 0, .068), .046, GD), ((.20, 0, .03), (.41, 0, .008), .046, GD), ((.13, 0, .0), (.32, 0, -.040), .046, GD), ((.07, 0, -.02), (.23, 0, -.070), .044, GD)]
    return B.put(feathers(P, None), k=.006)
S = {'Hearth': (hearth, (-.63, -.63, -.01), (.63, .63, .39), .0090, 9000, False), 'Coal': (coal, (-.38, -.38, .08), (.38, .38, .28), .0080, 3200, False, False), 'Fork': (fork, (-.10, -.15, -.05), (.10, .15, .92), .0085, 1600), 'Spit': (spit, (-.92, -.06, -.22), (1.16, .06, .06), .0075, 2200, False, False),
     'Pail': (pail, (-.18, -.18, -.01), (.18, .18, .26), .0050, 3600), 'Ladle': (ladle, (-.08, -.07, -.01), (.27, .07, .18), .0050, 1200, False, False), 'Rack': (rack, (-1.10, -.32, -.04), (1.10, .36, 1.43), .0110, 5200), 'Hook': (hook, (-.06, -.06, -.17), (.06, .06, .06), .0035, 900, False, False),
     'Fish': (fish, (-.31, -.17, -.24), (.38, .17, .24), .0050, 6500, False, False), 'Tuna': (lambda: fish(True), (-.31, -.17, -.24), (.38, .17, .28), .0050, 7500, False, False), 'FishEye': (fisheye, (-.24, -.12, -.01), (-.12, .12, .09), .0022, 2200, False, False), 'Skewer': (tip, (-.40, -.03, -.03), (.42, .03, .03), .0045, 500, False, False),
     'Gull': (gull, (-.32, -.43, .10), (.32, .52, 1.03), .0095, 6500, False, False), 'GullEye': (gulleye, (-.20, -.24, .74), (.20, -.03, .94), .0034, 3600, False, False), 'GullLegs': (legs, (-.25, -.19, -.01), (.25, .11, .25), .0080, 2200, False, False), 'GullFoldR': (lambda: fold(1), (.12, -.22, .14), (.36, .42, .72), .0070, 2600, False, False), 'GullFoldL': (lambda: fold(-1), (-.36, -.22, .14), (-.12, .42, .72), .0070, 2600, False, False), 'GullWing': (wing, (-.08, -.08, -.14), (.68, .08, .36), .0070, 3000, False, False)}
if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] != '--': S = {k: S[k] for k in sys.argv[1].split(',')}; start(); [obj(k, a[0](), *a[1:]) for k, a in S.items()]; save('/tmp/grill_part.glb')
    else: run(S, 'grill')
