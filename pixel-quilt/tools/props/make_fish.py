# 물고기 선별 기계 소품(2026-12-23, 기준 그림 art/reference/fish-raft-gemini-2026-12-20-v3.png): 갑판 널 · 통 · 말뚝 · 부표 2 · 나무 상자 · 차양 가게 · 나룻배 · 기계(팀 색 둘씩: 기둥 · 쟁반 · 틀 · 레일 · 수레 · 깔때기 · 관 · 레버 이음쇠와 손잡이 · 회전문) · 바구니 · 물고기 3.
# 크기는 src/fish-game.js·fish-rules.js 그대로(쟁반 2.2×1.5m, 높이 0.8m). 쟁반 칸막이는 단계마다 모양이 달라 게임 코드가 둥근 상자로 짬. 실행: python3 make_fish.py → public/props/fish.glb
from make_hide import *
WOOD, WOOD2, IRON = '#c08a60', '#9a6848', '#8d93ac'; TEAM = {'Blue': ('#6f97c8', '#4f74a8'), 'Red': ('#dd7a6a', '#b85a52')}; X90 = rotx(np.pi / 2); Y90 = roty(np.pi / 2)
def grain(c, ax=0, s=1.0, f=22): return tone(lin(c) * s, lin(c) * s * .70 + .30 * lin('#ffe2bd'))      # 나무도 단색(결은 그리지 않음)
def plank(L=1.6, seed=1): R = rs(seed); return Blob().add(box((0, 0, -.045), (L / 2, .118, .045), .028), grain(WOOD, 0, R.uniform(.94, 1.05), 13), .01).add(ell((-L / 2 + .07, .055, .0), (.014, .014, .006)), IRON, .002).add(ell((-L / 2 + .07, -.055, .0), (.014, .014, .006)), IRON, .002).add(ell((L / 2 - .07, .055, .0), (.014, .014, .006)), IRON, .002).add(ell((L / 2 - .07, -.055, .0), (.014, .014, .006)), IRON, .002)
def barrel():      # 옆으로 누운 통
    r = lambda p: .150 + .030 * (1 - (p[..., 0] / .24) ** 2); f = lambda p: np.maximum(np.hypot(p[..., 1], p[..., 2] - .18) - r(p), np.abs(p[..., 0]) - .24) * .95 - .008; B = Blob().add(lambda p: f(p) + .006 * np.exp(-((np.abs((np.arctan2(p[..., 1], p[..., 2] - .18) / 6.2832 * 10) % 1 - .5) - .5) / .05) ** 2), grain(WOOD), .01)
    for x in (-.15, .15): B.add(lambda p, x=x: np.hypot(np.maximum(np.abs(p[..., 0] - x) - .020, 0), np.hypot(p[..., 1], p[..., 2] - .18) - r(p) - .004) - .010, IRON, .002)
    return B
def mast(h=.46): return Blob().add(cyl((0, 0, h / 2 - .03), .062, h / 2 + .03, .030), stripes(grain(WOOD2, 0, 1.05, 9), tone('#e2bb8c'), lambda p: p[..., 2] - h + .034), .01).add(tor((0, 0, h * .66), .064, .019), '#ecd6ac', .004).add(tor((0, 0, h * .66 + .034), .063, .019), '#ecd6ac', .004).add(tor((0, 0, h * .66 - .034), .063, .019), '#ecd6ac', .004)
def buoy(c): return Blob().add(ell((0, 0, .11), .11), stripes(tone(c), tone('#fff3e0'), lambda p: .085 - p[..., 2]), .01).add(cyl((0, 0, .222), .030, .018, .010), IRON, .006).add(tor((0, 0, .262), .024, .008, X90), IRON, .003)
def crate(s=.32):
    B = Blob().add(box((0, 0, s / 2), (s / 2 - .012, s / 2 - .012, s / 2 - .012), .02), grain(WOOD, 0, .92, 12), .004); e = s / 2 - .022
    for a in (-1, 1):
        for b in (-1, 1): B.add(box((a * e, b * e, s / 2), (.026, .026, s / 2), .012), WOOD2, .003); B.add(box((0, a * e, s / 2 + b * e), (s / 2, .026, .026), .012), WOOD2, .003); B.add(box((a * e, 0, s / 2 + b * e), (.026, s / 2, .026), .012), WOOD2, .003)
    return B
def stall():
    B = Blob()
    for x in (-.5, .5):
        for y in (-.26, .26): B.add(cyl((x, y, .5), .032, .52, .015), grain(WOOD2, 0, 1.05, 9), .004)
    B.add(box((0, -.02, .36), (.56, .30, .030), .022), grain(WOOD, 1, 1.0, 11), .004).add(box((0, -.24, .18), (.50, .028, .17), .02), grain(WOOD, 0, .92, 9), .004); w = 9
    sag = lambda x: .030 * np.abs(np.cos(x * np.pi / 1.24 * w)); f = lambda p: (np.maximum(np.abs(p[..., 2] - (1.13 - .42 * (np.abs(p[..., 1] - .05) - .05) + .02 * np.cos(p[..., 0] * np.pi / 1.24 * 2 * w))) * .9 - .020, np.maximum(np.abs(p[..., 0]) - .62, np.abs(p[..., 1]) - .42 - 0 * sag(p[..., 0])))) - .012
    B.add(f, stripes(tone('#f28f7c', '#ffb3a2'), tone('#fff3e0', '#ffffff'), lambda p: np.cos(p[..., 0] * np.pi / 1.24 * w), .10), .004)
    for i in range(w): x = -.62 + 1.24 / w * (i + .5); B.add(ell((x, -.425, .945), (.074, .020, .058)), tone('#f28f7c' if i % 2 == 0 else '#fff3e0'), .008)
    for i, c in enumerate(('#8fb7e8', '#f2c84b', '#a47be0')): B.add(box((-.32 + .32 * i, -.06, .43), (.125, .15, .040), .02), WOOD2, .004); [B.add(ell((-.32 + .32 * i + dx, -.06 + dy, .475), (.062, .036, .030), rotz(dx * 9)), tone(c), .002) for dx, dy in ((-.05, -.06), (.05, -.02), (-.03, .06))]
    return B
def dinghy():
    f = lambda p, o: (np.sqrt((p[..., 0] / (.62 - o)) ** 2 + (p[..., 1] / (.27 - o)) ** 2 + (np.minimum(p[..., 2] - .27, 0) / (.24 - o)) ** 2) - 1) * .22; rim = lambda x: .24 + .10 * (x / .62) ** 2
    B = Blob().add(cut(lambda p: np.maximum(f(p, 0), p[..., 2] - rim(p[..., 0])), lambda p: np.maximum(f(p, .045), -(p[..., 2] - .075)), .015), stripes(grain(WOOD), tone('#d8a87c', '#f0cfa4'), lambda p: p[..., 2] - rim(p[..., 0]) + .030), .01)
    for x in (-.24, .10): B.add(box((x, 0, .185), (.055, .22 - .10 * abs(x), .018), .014), '#d8a87c', .004)
    return B
# ── 기계(기준 그림대로): 굵은 기둥 · 깊은 쟁반 · 높은 상자 틀 · 꼭대기 레일과 수레 · 줄에 매달린 깔때기 · 기둥 옆 굵은 관 ──
def bolt(c, r=.021, n=(0, 0, 1)): k = 1 - np.abs(V(*n)) * .42; return ell(c, tuple(r * k))
def bar(a, b, t=.026): a, b = V(*a), V(*b); return box((a + b) / 2, np.abs(b - a) / 2 + t, .013)      # 네모난 쇠막대
def align(d): d = V(*d); d = d / np.linalg.norm(d); u = np.cross(d, (0, 0, 1) if abs(d[2]) < .9 else (1, 0, 0)); u /= np.linalg.norm(u); return np.stack([u, np.cross(d, u), d], 1)
def stand(c, d):      # 쟁반 높이 0.8m
    B = Blob().add(box((0, 0, .040), (.40, .40, .042), .030), tone(d), .02).add(lambda p: (np.maximum(np.hypot(p[..., 0], p[..., 1]) - (.150 + .055 * sm(.30, .04, p[..., 2])), np.abs(p[..., 2] - .37) - .33)) * .9 - .012, tone(c), .025)
    B.add(tor((0, 0, .17), .172, .024), tone(d), .008).add(tor((0, 0, .56), .152, .026), tone(d), .008).add(ell((0, 0, .635), .130), tone('#a9aec4'), .012)
    for x in (-1, 1):
        for y in (-1, 1): B.add(bolt((x * .31, y * .31, .086), .034), tone(IRON, '#c2c7da'), .003)
    return B
def tray(c, d, w=1.1, h=.75):      # 바닥은 밝은 모래빛. 테는 두껍고 깊게, 앞 테는 가운데가 살짝 낮음
    B = Blob().add(box((0, 0, -.030), (w + .03, h + .03, .030), .018), stripes(tone(d), tone('#efe2cb', '#f7ecd8'), lambda p: np.minimum(p[..., 2] + .012, np.minimum(w + .002 - np.abs(p[..., 0]), h + .002 - np.abs(p[..., 1]))), .004), .004); t = .042
    dip = lambda p: np.maximum(np.abs(p[..., 0]) - .20 + .9 * np.clip(.095 - p[..., 2], 0, 1), .052 - p[..., 2])
    for (x, y, a, b, z) in ((0, h + t, w + 2 * t, t, .130), (0, -h - t, w + 2 * t, t, .095), (w + t, 0, t, h + 2 * t, .130), (-w - t, 0, t, h + 2 * t, .130)): f = box((x, y, (z - .17) / 2), (a, b, (z + .17) / 2), .026); B.add(cut(f, dip, .03) if y < 0 else f, tone(c), .008)
    for x in np.linspace(-.92, .92, 7): B.add(bolt((x, -h - 2 * t - .003, -.045), .024, (0, 1, 0)), tone(d), .003)
    for s in (-1, 1): [B.add(bolt((s * (w + 2 * t + .003), y, -.045), .024, (1, 0, 0)), tone(d), .003) for y in np.linspace(-.52, .52, 4)]; [B.add(box((s * (w + t), q * (h + t), -.02), (.066, .066, .165), .024), tone(d), .008) for q in (-1, 1)]
    return B
FZ = 1.25      # 틀 높이(쟁반 바닥에서)
def frame(c, d, w=1.142, h=.792, z=FZ):
    B = Blob()
    for sx in (-1, 1):
        for sy in (-1, 1): B.add(bar((sx * w, sy * h, .13), (sx * w, sy * h, z)), tone(c), .006)
    for s in (-1, 1): B.add(bar((-w, s * h, z), (w, s * h, z), .026 if s > 0 else .017), tone(c), .006).add(bar((s * w, -h, z), (s * w, h, z)), tone(c), .006)
    for sx in (-1, 1):
        for sy in (-1, 1): B.add(box((sx * w, sy * h, z), (.046, .046, .046), .016), tone(d), .006); B.add(bolt((sx * w, sy * h - .046, z), .017, (0, 1, 0)), tone(IRON, '#c2c7da'), .002)
    return B
def rail(c, d, w=1.142):      # 좌우로 놓인 레일 두 줄 + 옆 틀 위를 구르는 바퀴. 높이 0 = 틀 가운데
    B = Blob()
    for y in (-.052, .052): B.add(bar((-w, y, .085), (w, y, .085), .021), tone(IRON, '#c2c7da'), .004)
    for s in (-1, 1): B.add(box((s * w, 0, .088), (.044, .115, .040), .018), tone(d), .006); [B.add(cyl((s * w, y, .062), .044, .034, .010, Y90), tone('#767c98', '#a9aec4'), .003).add(cyl((s * w, y, .062), .017, .042, .008, Y90), tone(IRON, '#c2c7da'), .003) for y in (-.098, .098)]
    return B
def cart(c, d): B = Blob().add(box((0, 0, .090), (.100, .102, .056), .026), tone(c), .01).add(cyl((0, 0, .022), .034, .030, .012), tone(d), .008).add(tor((0, 0, -.012), .024, .0095, X90), tone(IRON, '#c2c7da'), .004); [B.add(bolt((x * .062, -.102, z), .017, (0, 1, 0)), tone(d), .002) for x in (-1, 1) for z in (.066, .114)]; return B
def funnel(c, d):      # 높이 0 = 수레 고리. 줄 네 가닥 끝에 큰 깔때기
    B = Blob().add(lathe([(.232, -.285), (.222, -.340), (.098, -.500), (.080, -.590)], .017), tone(IRON, '#c2c7da'), .01)
    B.add(tor((0, 0, -.285), .234, .029), tone(c), .006).add(tor((0, 0, -.495), .104, .020), tone(d), .006).add(tor((0, 0, -.592), .084, .020), tone(d), .006)
    for i in range(10): a = i * .6283; B.add(ell((.243 * np.cos(a), .243 * np.sin(a), -.262), .016), tone(IRON, '#d5d9ea'), .002)
    for i in range(4): a = i * np.pi / 2 + .785; e = V(np.cos(a), np.sin(a), 0); B.add(cap((0, 0, -.012), e * .228 + V(0, 0, -.268), .0095), '#ecd6ac', .003); B.add(ell(e * .228 + V(0, 0, -.262), .021), '#ecd6ac', .003)
    return B.add(ell((0, 0, -.020), (.024, .024, .020)), '#ecd6ac', .004)
def pipe(c, d):      # 쟁반 밑 기둥 옆에서 나와 앞으로 굽는 굵은 관(오른쪽 기계용, 왼쪽은 뒤집어 씀)
    P = [(.27, -.10, .60), (.28, -.20, .47), (.32, -.40, .41), (.40, -.66, .385), (.45, -.80, .335)]; e = V(*P[4]) - V(*P[3]); e /= np.linalg.norm(e); T = V(*P[4]); inn = cap(T - e * .09, T + e * .20, .070)
    face = lambda p: np.maximum(tube(P, .088, .03)(p), (p - T) @ e)
    B = Blob().add(cut(face, inn, .006), stripes(tone(lin(d) * .55), tone(c), lambda p: inn(p) - .012, .004), .01)
    for q, k, r in ((T - e * .012, e, .090), (T - e * .10, e, .088), (V(*P[1]), V(*P[1]) - V(*P[0]) + V(0, -.05, 0), .088)): B.add(tor(q, r, .018, align(k)), tone(d), .005)
    return B
def hinge(d): return Blob().add(box((0, 0, 0), (.052, .034, .052), .018), tone(d), .01).add(ell((0, -.044, 0), .036), tone(IRON, '#c2c7da'), .006)      # 앞(-Y)으로 튀어나온 이음쇠
def knob(d): return Blob().add(ell((0, 0, 0), .052), tone(d), .006).add(cyl((0, 0, .056), .024, .018, .008), tone(IRON, '#c2c7da'), .004)
def gear(d, L=.19, t=.02):
    B = Blob()
    for k in range(4): a = k * np.pi / 2; e = V(np.cos(a), np.sin(a), 0); B.add(cap((0, 0, .035), e * (L - t) + V(0, 0, .035), t * .95, t * 1.15), tone(d), .012)
    return B.add(cyl((0, 0, .04), .042, .042, .018), tone(IRON, '#c2c7da'), .010)
def spout(c, d): return Blob().add(lathe([(.050, .10), (.050, -.02), (.062, -.05)], .012), tone(c), .01).add(tor((0, 0, -.052), .064, .017), tone(d), .005)
def basket():
    r = lambda z: .165 + .045 * np.clip(z / .20, 0, 1); weave = lambda p: .0065 * np.sin(p[..., 2] * 2 * np.pi / .036) * np.sign(np.sin(np.arctan2(p[..., 1], p[..., 0]) * 13))
    wall = lambda p: np.maximum(np.abs(np.hypot(p[..., 0], p[..., 1]) - r(p[..., 2])) - .012 - weave(p), np.abs(p[..., 2] - .10) - .10) * .7; B = Blob().add(wall, tone('#d9a866', '#f0cd92', '#b9854c'), .01).add(cyl((0, 0, .012), .165, .012, .008), '#b9854c', .004)
    for z, k in ((.205, .022), (.012, .016)): B.add(tor((0, 0, z), r(z), k), tone('#e2b676'), .006)
    for s in (-1, 1): B.add(tube([(s * .215, -.06, .20), (s * .245, -.04, .27), (s * .245, .04, .27), (s * .215, .06, .20)], .014, .01), tone('#e2b676'), .006)
    return B
def fish(kind, c, R0=.06):      # 0 동글 · 1 길쭉 · 2 넓적. 바닥에 놓인 높이는 게임과 같음, +X 가 머리
    b = {0: (R0, R0 * .82, R0 * .86), 1: (R0 * 1.75, R0 * .62, R0 * .66), 2: (R0 * 1.10, R0 * .46, R0 * 1.20)}[kind]; z = R0 * (.8, .6, 1.12)[kind]; T = tone(c, lin(c) * .5 + .5); D = lin(c) * .78; B = Blob().add(ell((0, 0, z), b), T, .01)
    if kind == 2: b = (R0 * 1.10, R0 * .46, R0 * 1.2)
    for s in (-1, 1): B.add(ell((-b[0] - .020, 0, z + s * .020), (.026, .010, .019), roty(s * .7)), tone(D), .012); B.add(ell((-.004, s * b[1] * .98, z - .006), (.020, .009, .014), rotz(s * -.4)), tone(D), .006); B.add(ell((b[0] * .55, s * b[1] * .72, z + b[2] * .25), .0125), '#ffffff', .001); B.add(ell((b[0] * .55 + .0055, s * (b[1] * .72 + .0065), z + b[2] * .25 + .001), .0075), '#3b2b3a', .001)
    return B.add(ell((-.006, 0, z + b[2] * .96), (.028, .009, .018)), tone(D), .008).add(ell((b[0] * .99, 0, z - .004), (.010, .013, .008)), tone(D), .003)
def isle(L, seed):      # 뒤쪽 바위섬: 지층 줄이 있는 보라 기둥 여럿 + 크림색 덮개 + 모래톱. L = [(x, y, 반지름, 높이)]
    R = rs(seed); B = Blob().add(ell((0, -.10, -.02), (max(abs(x) + r for x, y, r, h in L) * 1.12, max(abs(y) + r for x, y, r, h in L) * 1.15, .13)), tone('#f0d6a8', '#fae7c4'), .03); lay = lambda p: np.sin(p[..., 2] * 19 + .55 * np.sin(p[..., 0] * 3.1 + p[..., 1] * 2.3)) - .30
    for x, y, r, h in L:
        a, b = R.uniform(0, 6), R.uniform(.05, .09); f = lambda p, x=x, y=y, r=r, h=h, a=a, b=b: (lambda q, t: smax(q - r * (1 - .20 * np.clip(p[..., 2] / h, 0, 1) + b * np.cos(3 * t + a) + .035 * np.cos(5 * t)), p[..., 2] - h, .10))(np.hypot(p[..., 0] - x, p[..., 1] - y), np.arctan2(p[..., 1] - y, p[..., 0] - x)) * .85
        B.add(f, stripes(tone('#a48dab', '#c3aec6'), tone('#8b7598', '#a994b4'), lay, .25), .03)
        t = lambda p, x=x, y=y: np.arctan2(p[..., 1] - y, p[..., 0] - x); B.add(lambda p, x=x, y=y, r=r, h=h, a=a, t=t: smax(np.sqrt(((p[..., 0] - x) / (r * .93)) ** 2 + ((p[..., 1] - y) / (r * .93)) ** 2 + ((p[..., 2] - h + .02) / .15) ** 2) * .12 - .12, (h - .10 - .055 * np.sin(4 * t(p) + a)) - p[..., 2], .03), tone('#f3dfc2', '#fff2dc'), .015)
    return B
def smax(a, b, k): return -smin(-a, -b, k)
M = {
    'IsleA': (lambda: isle([(.10, .30, .62, 1.50), (-.62, .05, .46, .98), (.72, -.05, .44, .86), (.10, -.42, .36, .56), (-1.10, -.18, .24, .34)], 3), (-1.55, -1.05, -.10), (1.45, 1.15, 1.75), .026, 6500), 'IsleB': (lambda: isle([(-.15, .25, .58, 1.28), (.62, .10, .46, .92), (-.72, -.08, .36, .60), (.20, -.38, .30, .42)], 8), (-1.35, -.95, -.10), (1.30, 1.05, 1.50), .025, 5500),
    'PlankA': (lambda: plank(1.6, 1), (-.83, -.13, -.10), (.83, .13, .02), .013, 700, True), 'PlankB': (lambda: plank(1.1, 5), (-.58, -.13, -.10), (.58, .13, .02), .012, 600, True), 'Barrel': (barrel, (-.27, -.21, -.02), (.27, .21, .39), .010, 1600), 'Mast': (mast, (-.10, -.10, -.08), (.10, .10, .50), .0075, 1200), 'BuoyBlue': (lambda: buoy('#6f97c8'), (-.13, -.13, -.02), (.13, .13, .31), .0065, 900), 'BuoyRed': (lambda: buoy('#e27f6c'), (-.13, -.13, -.02), (.13, .13, .31), .0065, 900),
    'Crate': (crate, (-.18, -.18, -.02), (.18, .18, .34), .007, 3400, True), 'Stall': (stall, (-.68, -.50, -.04), (.68, .52, 1.22), .014, 6500), 'Dinghy': (dinghy, (-.66, -.32, -.02), (.66, .32, .40), .011, 2600), 'Basket': (basket, (-.28, -.26, -.02), (.28, .26, .31), .0070, 4200),
    **{f'{n}{t}': (lambda f=f, c=c, d=d: f(c, d), *a) for t, (c, d) in TEAM.items() for n, f, a in (('Stand', stand, ((-.44, -.44, -.02), (.44, .44, .88), .013, 3000)), ('Tray', tray, ((-1.26, -.91, -.21), (1.26, .91, .16), .012, 6000, True, False)), ('Frame', frame, ((-1.22, -.87, .08), (1.22, .87, 1.32), .012, 4200, True, False)), ('Rail', rail, ((-1.22, -.16, -.01), (1.22, .16, .15), .0085, 3600, True, False)), ('Cart', cart, ((-.13, -.14, -.06), (.13, .14, .17), .006, 1800, True, False)), ('Funnel', funnel, ((-.29, -.29, -.64), (.29, .29, .02), .0085, 5200, False, False)), ('Pipe', pipe, ((.13, -.95, .18), (.58, .04, .74), .0085, 3200)), ('Hinge', lambda c, d: hinge(d), ((-.07, -.10, -.07), (.07, .05, .07), .005, 700, True, False)), ('Knob', lambda c, d: knob(d), ((-.07, -.07, -.07), (.07, .07, .09), .005, 700, False, False)), ('Gear', lambda c, d: gear(d), ((-.23, -.23, -.01), (.23, .23, .10), .0065, 1300)))},
    'Fish0': (lambda: fish(0, '#f2c84b'), (-.13, -.08, -.02), (.09, .08, .14), .0042, 1500), 'Fish1': (lambda: fish(1, '#5cc27a'), (-.17, -.07, -.02), (.13, .07, .11), .0042, 1500), 'Fish2': (lambda: fish(2, '#a47be0'), (-.14, -.06, -.02), (.10, .06, .18), .0042, 1500), 'Fish9': (lambda: fish(0, '#dfe9f4'), (-.13, -.08, -.02), (.09, .08, .14), .0042, 1500),
}
if __name__ == '__main__': run(M, 'fish')
