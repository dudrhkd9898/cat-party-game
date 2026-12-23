# 종이배 개울 경주 소품(2026-12-23, 기준 그림 art/reference/minigame-maps/boat-creek-gemini-2026-12-21.png 과 v2-a·b): 종이배 2 · 노 · 물대포 · 물레방아(바퀴·기둥·집) · 통나무 · 쓰러지는 나무(토막 3·머리) · 비버 댐(통나무 더미·문) · 비버 · 곰 · 벌집 · 벌 · 오리 2 · 종유석 · 간헐천 테 · 풍선 3 · 푯말 · 선착장 · 부들 · 연잎 2 · 결승 기둥 · 물방울 표식.
# 크기는 src/boat-game.js·boat-rules.js 그대로. 실행: python3 make_boat.py → public/props/boat.glb
from make_fish import *
PAPER = {'Blue': ('#a9c6ee', '#5f8dcb'), 'Red': ('#f5b3a6', '#e0705f')}; FUR, FUR2 = '#a9785a', '#e6c49c'; X = np.pi
def eyes(B, c, d, r=.012, w='#ffffff', sp=1): [B.add(ell(V(*c) * V(1, s, 1), r), w, .001).add(ell(V(*c) * V(1, s, 1) + V(*d) * V(1, s, 1), r * .62), '#3b2b3a', .001) for s in (-1, 1)]; return B
def pboat(c, d):      # 접은 종이배: 도톰한 종이, 뱃머리와 꽁무니가 들려 있고 테두리는 도톰한 띠. 앞 = -Y, 바닥 z 0
    H = .16; e = lambda y: np.clip(np.abs(y) / .45, 0, 1); hw = lambda y, z: (.100 + .115 * np.clip(z / H, 0, 1.3)) * np.sqrt(np.clip(1 - e(y) ** 2.6, 0, 1)); rim = lambda y: H * (.84 + .50 * e(y) ** 2); keel = lambda y: .105 * e(y) ** 3
    out = lambda p, o: np.maximum((np.abs(p[..., 0]) - hw(p[..., 1], p[..., 2]) + o) * .8, -(p[..., 2] - keel(p[..., 1]) - o) * .9); B = Blob()
    B.add(lambda p: -smin(-np.maximum(np.maximum(out(p, .012), (p[..., 2] - rim(p[..., 1]) + .010) * .9), np.abs(p[..., 1]) - .445), out(p, .040), .012) - .012, tone(c, lin(c) * .5 + .5), .01)
    for s in (-1, 1): ys = np.linspace(-.440, .440, 23); B.add(tube([(s * (hw(y, rim(y)) - .010), y, rim(y)) for y in ys], [.0165] * len(ys), .004), tone(d), .003)
    peak = lambda p: np.maximum(np.abs(p[..., 0]) * .88 + (p[..., 2] - .27) * .48, np.maximum(np.abs(p[..., 1]) - .020, .05 - p[..., 2])) - .010; return B.add(peak, tone(c, lin(c) * .4 + .6), .012)
def flag(d): return Blob().add(cap((0, 0, 0), (0, 0, .30), .009, .008), tone('#fff3e0'), .004).add(ell((0, 0, .305), .015), '#ffd24a', .002).add(box((.062, 0, .245), (.058, .008, .038), .008), tone(d), .004)
def oar(): return Blob().add(cap((0, 0, 0), (.34, 0, 0), .0125, .011), tone('#c08a60', '#dcae82'), .01).add(ell((.40, 0, 0), (.075, .042, .013)), tone('#e8bf8e', '#f6dcb6'), .02).add(ell((0, 0, 0), .020), '#9a6848', .006)
def cannon(d): return Blob().add(ell((0, 0, .0), (.075, .075, .060)), tone(d), .01).add(cap((0, -.03, .045), (0, -.21, .078), .034, .040), tone('#a9aec4', '#d5d9ea'), .012).add(tor((0, -.215, .079), .036, .014, rotx(-1.39)), tone('#ffd24a'), .004).add(ell((0, .045, .055), (.030, .030, .034)), '#8fd8ef', .006)
def wheel(R=1.7, n=4):      # 물레방아 바퀴: 굵은 테 + 살 8 + 물받이 판 n(규칙의 판 자리)
    f = lambda p: p @ rotx(0); B = Blob(); Q = lambda g: (lambda p: g(np.stack([p[..., 0], p[..., 2], p[..., 1]], -1)))
    for y in (-.13, .13): B.add(Q(tor((0, 0, y), R, .070)), tone(WOOD), .01); B.add(Q(tor((0, 0, y), R * .52, .045)), tone(WOOD2), .01)
    for i in range(8): a = i * X / 4; e = V(np.sin(a), 0, -np.cos(a)); [B.add(cap(e * .1 + V(0, y, 0), e * R + V(0, y, 0), .055, .050), tone(WOOD, '#dcae82'), .02) for y in (-.13, .13)]
    for i in range(16): a = i * X / 8; e = V(np.sin(a), 0, -np.cos(a)); big = i % (16 // n) == 0; M_ = roty(-a); B.add(box(e * (R + (.02 if big else -.02)), (.26 if big else .13, .20 if big else .16, .035), .030, M_), tone('#dcae82' if big else WOOD2), .012)
    return B.add(Q(cyl((0, 0, 0), .20, .24, .06)), tone(WOOD2), .03).add(Q(cyl((0, 0, 0), .10, .30, .04)), tone(IRON), .01)
def wpost(): return Blob().add(cyl((0, 0, .72), .17, .78, .07), tone(WOOD2, '#c08a60'), .03).add(box((0, 0, .06), (.26, .26, .16), .09), tone(ROCK), .03).add(ell((0, 0, 1.5), (.20, .20, .10)), tone(WOOD, '#dcae82'), .03)
def mill():      # 방앗간: 통통한 나무 벽 + 부푼 지붕 + 돌 받침
    B = Blob().add(box((0, 0, .22), (.82, .66, .26), .12), tone(ROCK), .02).add(box((0, 0, .92), (.74, .58, .58), .10), tone('#e9c79c', '#f7e2c2'), .02)
    for sx in (-1, 1):
        for sy in (-1, 1): B.add(cyl((sx * .72, sy * .56, .92), .062, .58, .03), tone(WOOD2), .01)
    tile = lambda p: (lambda u: .042 * np.sqrt(np.abs(np.sin(u * X)) + .01) * (.62 + .38 * np.sqrt(np.abs(np.cos((p[..., 0] / .29 + .5 * np.floor(u)) * X)) + .01)))((2.12 - p[..., 2]) / .185)      # 둥근 기와가 줄줄이 부풂
    roof = lambda p: np.maximum((np.abs(p[..., 1]) * .70 + (p[..., 2] - 2.06) * .72) - tile(p), np.maximum(np.abs(p[..., 0]) - .86, 1.40 - p[..., 2])) * .85 - .05
    B.add(roof, tone('#dd7a6a', '#f29c88'), .02).add(cap((-.90, 0, 2.12), (.90, 0, 2.12), .075), tone('#b85a52'), .02)
    B.add(box((0, -.60, .66), (.19, .05, .34), .045), tone(WOOD2), .008).add(ell((0, -.60, 1.00), (.19, .05, .14)), tone(WOOD2), .008).add(ell((.12, -.665, .70), .025), '#ffd24a', .002)
    for x in (-.45, .45): B.add(cyl((x, -.59, 1.02), .125, .035, .025, rotx(X / 2)), tone(WOOD2), .006); B.add(cyl((x, -.615, 1.02), .090, .028, .015, rotx(X / 2)), tone('#ffe08a', '#fff4c4', '#ffd27a'), .002)
    return B
def log(L=1.0, r=.17): return Blob().add(cyl((0, 0, 0), r, L / 2, .06, roty(X / 2)), tone(BARK, '#c4946e', BARK2), .02).add(cyl((-L / 2 - .004, 0, 0), r * .80, .014, .010, roty(X / 2)), tone('#f0cfa0'), .002).add(cyl((L / 2 + .004, 0, 0), r * .80, .014, .010, roty(X / 2)), tone('#f0cfa0'), .002).add(cyl((-L / 2 - .012, 0, 0), r * .36, .012, .008, roty(X / 2)), tone('#d8a87c'), .002).add(cyl((L / 2 + .012, 0, 0), r * .36, .012, .008, roty(X / 2)), tone('#d8a87c'), .002).add(cap((.12, 0, .10), (.20, .02, .25), .045, .038), tone(BARK), .03)
def dampile(L=1.0, seed=1):      # 비버 댐: 통통한 나뭇가지를 엇갈려 쌓은 더미
    R = rs(seed); B = Blob().add(box((0, 0, .10), (L / 2, .16, .15), .10), tone('#8c5f4c'), .02)
    for i in range(20): x = -L / 2 + L * (i + .5) / 20; a = R.uniform(-.75, .75); t = R.uniform(-.35, .35); e = V(np.cos(a) * .27, np.sin(t) * .10, np.sin(a) * .20); c = V(np.clip(x, -L / 2 + .16, L / 2 - .16), R.uniform(-.17, .13), R.uniform(.12, .32)); q = R.uniform(.036, .050); B.add(cap(c - e, c + e, q, q * .85), tone(lin((BARK, '#c08a60', '#9a6848')[i % 3]) * R.uniform(.94, 1.06)), .004); B.add(ell(c + e * 1.12, q * .62), tone('#f0cfa0'), .002)
    return B
def animal(col, belly, s, ear, nose, tail=None):      # 앉은 동물: 통통한 몸 + 큰 머리. 앞 = -Y
    B = Blob().add(ell((0, 0, .30 * s), (.24 * s, .21 * s, .30 * s)), tone(col), .02).add(ell((0, -.105 * s, .27 * s), (.165 * s, .13 * s, .21 * s)), tone(belly), .02).add(ell((0, -.04 * s, .66 * s), (.215 * s, .195 * s, .185 * s)), tone(col), .05 * s)
    for q in (-1, 1): B.add(ell((q * .15 * s, -.02 * s, .82 * s), ear * s), tone(col), .03 * s); B.add(ell((q * .15 * s, -.05 * s, .82 * s), ear * s * .58), tone(belly), .004); B.add(ell((q * .15 * s, -.16 * s, .06 * s), (.085 * s, .12 * s, .07 * s)), tone(lin(col) * .86), .03 * s); B.add(cap((q * .19 * s, -.05 * s, .42 * s), (q * .10 * s, -.19 * s, .30 * s), .060 * s, .055 * s), tone(lin(col) * .92), .02 * s)
    B.add(ell((0, -.205 * s, .615 * s), (.10 * s, .075 * s, .075 * s)), tone(belly), .02 * s).add(ell((0, -.275 * s, .645 * s), (.034 * s, .024 * s, .026 * s)), nose, .003)
    for q in (-1, 1): B.add(ell((q * .085 * s, -.200 * s, .725 * s), .022 * s), '#3b2b3a', .002).add(ell((q * .078 * s, -.218 * s, .734 * s), .007 * s), '#ffffff', .0005)
    return B
def beaver():      # 통통한 볼, 작은 귀, 앞니 둘, 옆으로 보이는 넓적한 꼬리
    s = .62; B = animal('#b98058', '#ecc89a', s, .046, '#5a3f3c')
    for q in (-1, 1): B.add(ell((q * .085 * s, -.205 * s, .60 * s), .068 * s), tone('#ecc89a'), .02 * s); B.add(box((q * .021 * s, -.262 * s, .528 * s), (.019 * s, .014 * s, .044 * s), .008), '#ffffff', .001)
    return B.add(ell((.30 * s, .10 * s, .085 * s), (.27 * s, .150 * s, .050 * s), rotz(.35)), tone('#7d5a5e', '#a07f80'), .02)
def bear(): return animal('#9a6a52', '#e0b78e', 1.0, .075, '#4a3538')
def hive():
    B = Blob()
    for i, (z, r) in enumerate(((.10, .115), (.19, .175), (.29, .205), (.39, .195), (.48, .150), (.55, .085))): B.add(ell((0, 0, z), (r, r, .066)), tone('#f0b84a' if i % 2 else '#e6a33c', '#ffdc86', '#c98434'), .006)
    return B.add(cyl((0, -.205, .30), .050, .02, .012, rotx(X / 2)), '#6b4632', .003).add(cap((0, 0, .56), (0, 0, .72), .018), '#9a6848', .02)
def bee(): return Blob().add(ell((0, 0, 0), (.032, .024, .024)), stripes(tone('#ffd24a', '#ffec9c'), '#4a3538', lambda p: .006 - np.abs(np.abs(p[..., 0] + .004) - .013), .001), .004).add(ell((0, .016, .028), (.013, .020, .005), rotx(.5)), '#eef6ff', .001).add(ell((0, -.016, .028), (.013, .020, .005), rotx(-.5)), '#eef6ff', .001).add(ell((.030, 0, .002), .0155), '#4a3538', .003)
def duck(s, col, top): B = Blob().add(ell((0, .02 * s, .10 * s), (.135 * s, .19 * s, .12 * s)), tone(col, top), .03 * s).add(ell((0, .19 * s, .17 * s), (.05 * s, .07 * s, .05 * s), rotx(.6)), tone(col, top), .05 * s).add(ell((0, -.13 * s, .27 * s), .098 * s), tone(col, top), .05 * s).add(ell((0, -.235 * s, .255 * s), (.045 * s, .052 * s, .020 * s)), tone('#f59a4a'), .006 * s); [B.add(ell((q * .118 * s, .03 * s, .13 * s), (.035 * s, .11 * s, .07 * s)), tone(lin(col) * .93, top), .008 * s).add(ell((q * .060 * s, -.198 * s, .295 * s), .013 * s), '#3b2b3a', .001) for q in (-1, 1)]; return B
def stal(): return Blob().add(join([ell((0, 0, .55), (.27, .27, .20)), ell((0, 0, .34), (.20, .20, .24)), ell((0, 0, .12), (.125, .125, .22)), ell((0, 0, -.08), (.070, .070, .14))], .08), stripes(tone(ROCK), tone(lin(ROCK) * .84), lambda p: np.sin(p[..., 2] * 34 + np.sin(p[..., 0] * 9)) - .55, .15), .02).add(ell((.17, .06, .60), (.13, .13, .14)), tone(ROCK), .05)
def geyser():
    R = rs(3); B = Blob()
    for i in range(11): a = i / 11 * 6.283; r = R.uniform(.13, .19); B.add(ell((np.cos(a) * .92, np.sin(a) * .92, .03), (r, r, r * .62)), tone(lin(ROCK if i % 3 else CREAM) * R.uniform(.96, 1.04)), .03)
    return B
def balloon(c): return Blob().add(ell((0, 0, .27), (.215, .215, .255)), tone(c, lin(c) * .35 + .65), .02).add(ell((0, 0, .015), (.036, .036, .022)), tone(lin(c) * .85), .02).add(ell((-.085, -.13, .37), (.035, .022, .055), rotz(.5)), '#ffffff', .002)
def signb(): return Blob().add(cyl((0, .03, .26), .036, .30, .018), tone(WOOD2, '#c08a60'), .01).add(join([box((0, -.01, .50), (.215, .030, .062), .028), box((.006, -.012, .40), (.205, .030, .060), .028)], .004), tone(WOOD, '#e2b88c'), .006)
def dock():
    B = Blob(); [B.add(box((-1.32 + .24 * i, 0, .10 + .004 * (i % 3)), (.112, .50, .038), .030), tone(lin(WOOD) * (1 + .05 * ((i * 7) % 3 - 1)), '#e2b88c'), .002) for i in range(12)]
    for x in (-1.38, 0, 1.38):
        for y in (-.46, .46): B.add(cyl((x, y, .06), .075, .30, .035), tone(WOOD2, '#d8a87c'), .006)
    return B
def cattail(seed=1):
    R = rs(seed); B = Blob(); E = []
    for i in range(4): a = i * 1.7 + seed; h = R.uniform(.46, .66); t = V(np.cos(a) * .07, np.sin(a) * .07, h); B.add(tube([(np.cos(a) * .02, np.sin(a) * .02, -.03), t * V(.5, .5, .5), t], [.010, .009, .008], .004), G1, .01); B.add(cap(t - V(0, 0, .02), t + V(0, 0, .09), .024, .022), tone('#9a6246', '#c08a63'), .003)
    for i in range(5): E.append(leafmesh(R.uniform(.34, .46), 1.9, .9, .030, .010, tone(G1 if i % 2 else G2, '#c9e2a0'), (0, 0, 0), rotz(i * 1.26 + .4), waves=0, amp=0, nu=16, nv=8))
    return B, E
def lily(fl): 
    q = lambda p: np.maximum(np.hypot(p[..., 0], p[..., 1]) - .20, np.abs(p[..., 2] - .012) - .004) - .010; notch = cap((0, 0, .0), (.30, .06, .0), .012, .06); B = Blob().add(cut(q, lambda p: notch(p * V(1, 1, 0)), .012), tone(G1, '#b5d98c'), .004); E = []
    if fl: [E.append(leafmesh(.085, .9 if j else .45, .5, .026, .012, tone('#f7a9bd', '#ffe3e8'), (-.05, .03, .03), rotz(i * 6.283 / n + j * .4), waves=0, amp=0, nu=10, nv=8)) for j, n in ((0, 7), (1, 5)) for i in range(n)]; B.add(ell((-.05, .03, .055), (.022, .022, .016)), '#ffd35a', .002)
    return B, E
def goal(): return Blob().add(cyl((0, 0, .95), .062, 1.0, .03), tone('#fff3e0'), .01).add(ell((0, 0, .06), (.24, .24, .15)), tone('#f0b45c', '#ffdca0'), .02).add(ell((0, 0, 1.99), .095), tone('#ff6f66', '#ffa79a'), .006).add(tor((0, 0, 1.70), .066, .020), tone('#ff6f66'), .004).add(tor((0, 0, 1.40), .066, .020), tone('#ff6f66'), .004)
def drop(): return Blob().add(join([ell((0, 0, .0), .085), ell((0, 0, .075), (.050, .050, .060)), ell((0, 0, .135), (.022, .022, .040))], .05), tone('#ffd23f', '#fff0a8', '#f5a93a'), .02)
def crown(): return leafy((0, 0, 0), .62, 5, 7, G1)
def segm(i): r = .17 - i * .02; return Blob().add(cyl((0, 0, 0), r, .46, .05), tone((BARK, '#b5835f', '#a06f53')[i], bot=BARK2), .02).add(cap((r * .5, 0, .10), (r * 1.7, .02, .28), .045, .035), tone(BARK), .03).add(cyl((0, 0, .462), r * .78, .010, .008), tone('#f0cfa0'), .002).add(cyl((0, 0, -.462), r * .78, .010, .008), tone('#f0cfa0'), .002)
def stump(): return Blob().add(cyl((0, 0, .10), .19, .16, .05), tone(BARK, bot=BARK2), .02).add(cyl((0, 0, .264), .150, .010, .008), tone('#f0cfa0'), .002).add(join([ell((np.cos(a) * .19, np.sin(a) * .19, .0), (.12, .08, .09), rotz(a)) for a in (.4, 1.9, 3.3, 5.0)], .02), tone(lin(BARK) * .92), .05)
def gatep(): B = Blob(); [B.add(cyl((-.30 + .15 * i, 0, .06), .070, .26, .035), tone(lin(WOOD) * (1 + .06 * (i % 2)), '#e2b88c'), .004) for i in range(5)]; return B.add(cap((-.36, -.075, .16), (.36, -.075, .12), .036), tone(WOOD2), .006)
M = {
    **{f'{n}{t}': (lambda f=f, c=c, d=d: f(c, d), *a) for t, (c, d) in PAPER.items() for n, f, a in (('Boat', pboat, ((-.26, -.50, -.03), (.26, .50, .32), .0055, 7000)), ('Flag', lambda c, d: flag(d), ((-.03, -.03, -.02), (.14, .03, .34), .0055, 500)), ('Cannon', lambda c, d: cannon(d), ((-.10, -.28, -.08), (.10, .10, .14), .006, 1100)))},
    'Oar': (oar, (-.03, -.05, -.03), (.49, .05, .03), .0055, 700), 'Wheel': (wheel, (-2.0, -.36, -2.0), (2.0, .36, 2.0), .024, 9000, True), 'WheelPost': (wpost, (-.30, -.30, -.12), (.30, .30, 1.64), .018, 1300), 'Mill': (mill, (-1.05, -.85, -.06), (1.05, .85, 2.30), .020, 9000), 'Log': (log, (-.56, -.20, -.20), (.56, .20, .32), .012, 1200), 'Stump': (stump, (-.34, -.34, -.12), (.34, .34, .32), .012, 1100), **{f'Trunk{i}': (lambda i=i: segm(i), (-.20, -.20, -.50), (.36, .20, .50), .012, 900) for i in range(3)}, 'Crown': (crown, (-.80, -.80, -.62), (.80, .80, .62), .020, 2600),
    'DamA': (lambda: dampile(1.0, 1), (-.62, -.36, -.08), (.62, .32, .62), .014, 4600), 'DamGate': (gatep, (-.42, -.14, -.24), (.42, .10, .36), .010, 1500), 'Beaver': (beaver, (-.22, -.22, -.03), (.42, .30, .62), .0085, 3800), 'Bear': (bear, (-.32, -.34, -.03), (.32, .28, .96), .0125, 3800), 'Hive': (hive, (-.23, -.25, .0), (.23, .23, .76), .0095, 2200), 'Bee': (bee, (-.04, -.045, -.03), (.055, .045, .045), .0026, 700), 'Duck': (lambda: duck(1, '#fff6ea', '#ffffff'), (-.18, -.32, -.05), (.18, .32, .40), .0085, 1800), 'Duckling': (lambda: duck(.6, '#ffdc6a', '#fff2b0'), (-.11, -.20, -.03), (.11, .20, .25), .0055, 1500),
    'Stal': (stal, (-.34, -.34, -.26), (.36, .34, .80), .013, 1600), 'Geyser': (geyser, (-1.16, -1.16, -.12), (1.16, 1.16, .18), .020, 3200), **{f'Balloon{i}': (lambda c=c: balloon(c), (-.24, -.24, -.02), (.24, .24, .55), .011, 1100) for i, c in enumerate(('#ff7f74', '#ffd24a', '#a98ae8'))}, 'Sign': (signb, (-.26, -.08, -.06), (.26, .10, .60), .009, 1100, True), 'Dock': (dock, (-1.50, -.58, -.28), (1.50, .58, .40), .018, 4600, True), 'Cattail': (cattail, (-.12, -.12, -.05), (.12, .12, .80), .0075, 1300), 'LilyA': (lambda: lily(0), (-.24, -.24, -.01), (.24, .24, .04), .0065, 700), 'LilyB': (lambda: lily(1), (-.24, -.24, -.01), (.24, .24, .09), .0065, 800), 'GoalPost': (goal, (-.28, -.28, -.12), (.28, .28, 2.12), .016, 1700), 'Drop': (drop, (-.10, -.10, -.10), (.10, .10, .20), .0065, 600),
}
if __name__ == '__main__': run(M, 'boat')
