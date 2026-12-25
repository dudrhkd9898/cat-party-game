# 염색기구(2026-12-25, 기준 그림 art/reference/dye-station-gemini-2026-12-25.png · dye-clothes-gemini-2026-12-25.png): 나무 통·선반·꼭지 달린 유리병·주걱·옷걸이·디딤대·작은 양동이·수건, 그리고 흰 옷 세 벌(색은 게임이 칠함).
# 나무는 모두 단색(결은 사용자가 그림). 자리: 원점 = 통 가운데 바닥, 앞 = -Y. 옷의 앞모습 선은 src/dye-cloth.json(말풍선 그림과 같은 선). 실행: python3 make_dye.py → public/props/dye.glb · art/props/dye.blend
import json, re
from make_fish import *
WD, WL, BRASS, BAND = '#c4905f', '#d8a876', '#e0b050', '#a9a3a8'; WHITE = tone('#ffffff', '#ffffff', '#dcd9ea'); SEAM = tone('#e4e2ec', '#efedf5', '#cfcbe0')
def vat(H, N, R0, R1, th, r0, zs, bw):      # 널을 세워 두른 통. 높이, 널 수, 바닥과 위의 반지름, 널 두께(반), 모서리, 테 높이들, 테 굵기
    rad = lambda z: R0 + (R1 - R0) * np.clip(z / H, 0, 1)
    def staves(p):
        r = np.hypot(p[..., 0], p[..., 1]); w = 2 * np.pi / N; t = (np.arctan2(p[..., 0], -p[..., 1]) + w / 2) % w - w / 2; R = rad(p[..., 2]); q = np.stack([np.abs(r * np.sin(t)) - (R * w / 2 - r0 * .17 - r0), np.abs(r * np.cos(t) - R) - (th - r0), np.abs(p[..., 2] - H / 2) - (H / 2 - r0)], -1); return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r0
    B = Blob().add(staves, grain(WD, 0, 1.0), 0).add(lathe([(R0, th), (R1 - .004, H - th)], th * .53), tone('#8f6444'), 0).add(cyl((0, 0, th * 1.8), R0, th * .66, th * .33), tone('#8f6444'), 0)
    for z in zs: B.add(lambda p, z=z: np.hypot(np.maximum(np.abs(np.hypot(p[..., 0], p[..., 1]) - rad(p[..., 2]) - th) - .004, 0), np.maximum(np.abs(p[..., 2] - z) - bw, 0)) - bw * .47, tone(BAND, '#cfcad0', BAND), .002)
    return B
def tub(): return vat(.50, 18, .505, .555, .030, .020, (.125, .365), .017)
X, Y, SH = .65, .42, .655      # 선반 반폭, 앞뒤 자리, 판 윗면
def rack():
    B = Blob()
    for s in (-1, 1): B.add(cut(box((s * X, Y, .565), (.044, .135, .565), .042), box((s * X, Y, .20), (.12, .066, .27), .050), .02), grain(WD, 0, 1.02), .004).add(cyl((s * (X + .048), Y, .90), .030, .016, .012, Y90), WL, .004)
    return B.add(box((0, Y, SH - .030), (X, .150, .030), .020), grain(WL, 0, 1.0), .004).add(box((0, Y + .115, .955), (X, .020, .036), .016), grain(WL, 0, .97), .004).add(box((0, Y, .285), (X, .024, .034), .018), grain(WL, 0, .95), .004)
def tap():      # 원점 = 병 앞면에 붙는 자리
    return Blob().add(cyl((0, -.006, 0), .036, .010, .008, X90), BRASS, .006).add(tube([(0, 0, 0), (0, -.070, 0), (0, -.106, -.012), (0, -.122, -.045), (0, -.122, -.082)], (.021, .021, .022, .022, .023), .012), BRASS, .008).add(tor((0, -.122, -.084), .020, .007), BRASS, .006).add(cap((0, -.052, .010), (0, -.052, .046), .012), BRASS, .010)
def valve(): return Blob().add(cap((-.046, 0, 0), (.046, 0, 0), .0125), BRASS, .008).add(cap((0, -.030, 0), (0, .030, 0), .0125), BRASS, .008).add(ell((0, 0, .010), (.018, .018, .013)), BRASS, .008)
JAR = [(.0, .008), (.098, .010), (.113, .030), (.113, .235), (.098, .275), (.082, .292), (.082, .312)]
def glass(): return Blob().add(lathe(JAR, .006), tone('#ffffff', '#ffffff', '#ffffff'), .004).add(tor((0, 0, .318), .084, .011), tone('#ffffff', '#ffffff', '#ffffff'), .004)
def paint(): return Blob().add(cyl((0, 0, .112), .103, .094, .022), tone('#ffffff', '#ffffff', '#e8e6f2'), .004)
def lid(): return Blob().add(cyl((0, 0, .352), .094, .030, .022), grain(WL, 0, 1.0), .004).add(cyl((0, 0, .312), .072, .022, .008), grain(WD, 0, .95), .004)
def stand():      # 옷걸이. 원점 = 바닥
    return Blob().add(cyl((0, 0, .030), .150, .030, .024), grain(WL, 0, 1.0), .004).add(cap((0, 0, .05), (0, 0, .84), .036), grain(WL, 0, 1.0), .006).add(tube([(-.19, -.02, .775), (-.13, -.02, .735), (0, 0, .755), (.13, -.02, .735), (.19, -.02, .775)], (.024, .023, .024, .023, .024), .02), grain(WD, 0, 1.0), .010).add(ell((0, 0, .885), (.044, .044, .036)), grain(WL, 0, 1.0), .01)
def stool():      # 디딤대: 고양이는 윗단에. 원점 = 윗단 가운데 바닥, 아랫단 = 앞
    B = Blob()
    for s in (-1, 1): B.add(cut(box((s * .125, 0, .110), (.022, .105, .110), .018), box((s * .125, 0, .02), (.08, .045, .055), .03), .02), grain(WD, 0, 1.0), .004).add(box((s * .125, -.175, .050), (.022, .075, .050), .016), grain(WD, 0, 1.0), .004)
    return B.add(box((0, .005, .225), (.180, .120, .024), .020), grain(WL, 0, 1.0), .003).add(box((0, -.175, .110), (.180, .085, .022), .019), grain(WL, 0, 1.0), .003)
def paddle():      # 주걱. 원점 = 날 끝, 손잡이는 위로
    return Blob().add(ell((0, 0, .115), (.066, .020, .125)), grain(WL, 0, 1.02), .01).add(cap((0, 0, .20), (0, 0, .74), .022, .025), grain(WL, 0, 1.0), .05).add(ell((0, 0, .765), (.032, .030, .036)), grain(WL, 0, 1.0), .02)
def bucket(): return vat(.175, 11, .088, .108, .011, .008, (.045, .130), .008)
def towel():
    B = Blob().add(cut(box((0, 0, .028), (.165, .095, .028), .020), box((0, 0, .060), (.140, .072, .036), .018), .006), grain(WL, 0, 1.0), .003)
    return B.add(cap((-.085, .010, .075), (.085, .010, .075), .052), tone('#fff1dc'), .006).add(box((0, -.030, .052), (.130, .045, .022), .020), tone('#fbe6cb'), .010)
# ───────── 옷 ─────────
CL = json.load(open(os.path.join(ROOT, 'src', 'dye-cloth.json')))      # s = 그림 1칸이 몇 m
def flat(d, S1, n=14):      # 그림 선(M L C Z) → 점들(가운데 0, 위 +Z)
    T = re.findall(r'[MLCZ]|-?[\d.]+', d); P, i, op = [], 0, ''
    while i < len(T):
        if T[i].isalpha(): op = T[i]; i += 1; continue
        if op in 'ML': P.append((float(T[i]), float(T[i + 1]))); i += 2
        else: q = np.array([float(v) for v in T[i:i + 6]]).reshape(3, 2); a = np.array(P[-1]); P += [tuple((1 - t) ** 3 * a + 3 * t * (1 - t) ** 2 * q[0] + 3 * t * t * (1 - t) * q[1] + t ** 3 * q[2]) for t in np.linspace(0, 1, n + 1)[1:]]; i += 6
    return np.array([((x - 50) * S1, (50 - y) * S1) for x, y in P])
def poly(P):      # 다각형까지의 거리(안쪽 -)
    A, C = P, np.roll(P, -1, 0)
    def f(u):
        s = u.shape[:-1]; u = u.reshape(-1, 2); d = np.full(len(u), 9.); ins = np.zeros(len(u), bool)
        for a, b in zip(A, C):
            e, w = b - a, u - a; L = e @ e
            if L < 1e-12: continue
            d = np.minimum(d, np.hypot(*(w - np.clip((w @ e) / L, 0, 1)[:, None] * e).T)); c = (a[1] > u[:, 1]) != (b[1] > u[:, 1])
            if abs(e[1]) > 1e-12: ins ^= c & (u[:, 0] < e[0] * w[:, 1] / e[1] + a[0])
        return np.where(ins, -d, d).reshape(s)
    return f
def puff(d, S1, h, r, y=0, grow=0.):      # 납작한 모양을 두께 h 로, 가장자리는 r 로 둥글게
    g = poly(flat(d, S1))
    def f(p): a = g(p[..., (0, 2)]) - grow + r; b = np.abs(p[..., 1] - y) - (h - r); return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - r
    return f
def line(d, S1, r, y, n=8): q = flat(d, S1, n); return tube([(a, y, b) for a, b in q], r, .004)
def cloth(k):      # 기준 그림 dye-clothes-gemini-2026-12-25.png: 두툼한 천, 가장자리는 도톰한 테
    c = CL[k]; S1 = c['s']; B = Blob().add(puff(c['main'], S1, .046, .044, 0, .002), WHITE, .01)
    if 'back' in c: B.add(puff(c['back'], S1, .016, .014, .026, .006), SEAM, .004)
    for d in c['parts']: B.add(puff(d, S1, .017, .015, -.046), WHITE, .003)
    for d in c['lines']: B.add(line(d, S1, .0125 if k == 'vest' else .006, -.036 if k == 'vest' else -.058), WHITE, .004)
    for x, y in c.get('dots', []): B.add(ell(((x - 50) * S1, -.055, (50 - y) * S1), (.020, .014, .020)), WHITE, .002)
    if k == 'vest':
        for x in (23.4, 76.6): B.add(cap(((x - 11.5 - 50) * S1, -.060, (50 - 61.5) * S1), ((x + 11.5 - 50) * S1, -.060, (50 - 61.5) * S1), .009), WHITE, .004)
    if k == 'apron':
        q = flat(c['main'], S1, 8); B.add(tube([(a, -.034, b) for a, b in q * [.985, 1]], .0125, .004), WHITE, .004)
        for i, d in enumerate(c['straps']): B.add(line(d, S1, .019 if i == 0 else .013, .0), WHITE, .006)
    return B
def hat():      # 벙거지: 돌려 세운 진짜 둥근 모자. 원점 = 그림과 같은 가운데
    R = [(.0, .172), (.085, .170), (.140, .150), (.160, .115), (.203, -.016)]; dent = lambda p: np.minimum(ell((-.142, -.055, .150), (.030, .030, .012), roty(-.5))(p), ell((.142, -.055, .150), (.030, .030, .012), roty(.5))(p))
    return Blob().add(cut(lathe(R, .017), dent, .02), WHITE, .01).add(lathe([(.203, -.018), (.236, -.060), (.268, -.112)], .017), WHITE, .006).add(tor((0, 0, -.020), .208, .014), WHITE, .006).add(tor((0, 0, -.114), .269, .020), WHITE, .010)
S = {'Tub': (tub, (-.62, -.62, -.01), (.62, .62, .53), .0095, 9000), 'Rack': (rack, (-.75, .24, -.01), (.75, .60, 1.16), .0100, 5200, True), 'Tap': (tap, (-.05, -.16, -.10), (.05, .02, .07), .0042, 1200, False, False), 'Valve': (valve, (-.07, -.05, -.02), (.07, .05, .03), .0040, 500, False, False),
     'Glass': (glass, (-.13, -.13, -.01), (.13, .13, .34), .0060, 2400, False, False), 'Paint': (paint, (-.12, -.12, .0), (.12, .12, .22), .0070, 900, False, False), 'Lid': (lid, (-.11, -.11, .28), (.11, .11, .39), .0060, 900, False, False), 'Stand': (stand, (-.23, -.17, -.01), (.23, .17, .94), .0085, 2200), 'Stool': (stool, (-.20, -.28, -.01), (.20, .14, .26), .0075, 2600, True),
     'Paddle': (paddle, (-.08, -.04, -.02), (.08, .04, .82), .0070, 900, False, False), 'Bucket': (bucket, (-.13, -.13, -.01), (.13, .13, .19), .0036, 3400), 'Towel': (towel, (-.18, -.11, -.01), (.18, .11, .14), .0065, 1300), 'Hat': (hat, (-.31, -.31, -.16), (.31, .31, .21), .0080, 3600, False, False),
     'Vest': (lambda: cloth('vest'), (-.27, -.09, -.28), (.27, .07, .28), .0070, 4200, False, False), 'Apron': (lambda: cloth('apron'), (-.26, -.09, -.33), (.26, .07, .32), .0072, 4200, False, False)}
if __name__ == '__main__': run(S, 'dye')
