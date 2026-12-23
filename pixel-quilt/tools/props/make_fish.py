# 물고기 선별 기계 소품(2026-12-23, 기준 그림 art/reference/fish-raft-gemini-2026-12-20-v3.png): 갑판 널 · 통 · 말뚝 · 부표 2 · 나무 상자 · 차양 가게 · 나룻배 · 기계(기둥 2 · 쟁반 2 · 틀 2 · 깔때기 2 · 레버 2 · 회전문 2 · 관 끝 2) · 바구니 · 물고기 3.
# 크기는 src/fish-game.js·fish-rules.js 그대로(쟁반 2.2×1.5m, 높이 1.0m). 쟁반 칸막이는 단계마다 모양이 달라 게임 코드가 둥근 상자로 짬. 실행: python3 make_fish.py → public/props/fish.glb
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
def stand(c, d): return Blob().add(box((0, 0, .035), (.31, .31, .040), .034), tone(d), .02).add(lambda p: (np.maximum(np.hypot(p[..., 0], p[..., 1]) - (.105 + .06 * sm(.45, 0, p[..., 2])), np.abs(p[..., 2] - .47) - .45)) * .9 - .01, tone(c), .02).add(tor((0, 0, .60), .108, .022), tone(d), .008).add(ell((0, 0, .955), .105), tone('#a9aec4'), .012).add(ell((.24, .24, .075), (.028, .028, .016)), IRON, .003).add(ell((-.24, .24, .075), (.028, .028, .016)), IRON, .003).add(ell((.24, -.24, .075), (.028, .028, .016)), IRON, .003).add(ell((-.24, -.24, .075), (.028, .028, .016)), IRON, .003)
def tray(c, d, w=1.1, h=.75):      # 바닥은 밝은 모래빛, 테는 팀 색. 앞 테는 낮게
    B = Blob().add(box((0, 0, -.030), (w + .03, h + .03, .030), .018), stripes(tone(d), tone('#efe2cb', '#f7ecd8'), lambda p: np.minimum(p[..., 2] + .012, np.minimum(w + .002 - np.abs(p[..., 0]), h + .002 - np.abs(p[..., 1]))), .004), .004)
    for (x, y, a, b, z) in ((0, h + .032, w + .06, .034, .060), (0, -h - .032, w + .06, .034, .040), (w + .032, 0, .034, h + .06, .060), (-w - .032, 0, .034, h + .06, .060)): B.add(box((x, y, z - .035), (a, b, z + .010), .026), tone(c), .012)
    for sx in (-1, 1):
        for sy in (-1, 1): B.add(ell((sx * (w + .035), sy * (h + .035), .075), .052), tone(d), .012)
    return B
def frame(c, d, w=1.135, h=.785, z=.44):      # 쟁반 위 틀: 네 기둥 + 뒤와 옆 윗테(앞 윗테는 안을 가려서 뺌)
    B = Blob()
    for sx in (-1, 1):
        for sy in (-1, 1): B.add(cap((sx * w, sy * h, .06), (sx * w, sy * h, z), .019), tone(c), .01); B.add(ell((sx * w, sy * h, z), .034), tone(d), .01)
    B.add(cap((-w, h, z), (w, h, z), .019), tone(c), .01)
    for sx in (-1, 1): B.add(cap((sx * w, -h, z), (sx * w, h, z), .019), tone(c), .01)
    return B
def funnel(d):
    B = Blob().add(lathe([(.175, .15), (.165, .10), (.075, -.05), (.060, -.13)], .013), tone(IRON, '#c2c7da'), .01)
    return B.add(tor((0, 0, .152), .178, .021), tone(d), .006).add(tor((0, 0, -.045), .080, .016), tone(d), .006).add(tor((0, 0, -.135), .062, .014), tone(d), .006)
def lever(d): return Blob().add(cap((0, 0, 0), (0, 0, .30), .015, .013), tone(IRON, '#c2c7da'), .01).add(ell((0, 0, .32), .044), tone(d), .008)
def lbase(): return Blob().add(box((0, 0, .032), (.070, .070, .036), .028), tone('#767c98'), .01).add(ell((0, 0, .066), (.036, .036, .026)), IRON, .008)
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
M = {
    'PlankA': (lambda: plank(1.6, 1), (-.83, -.13, -.10), (.83, .13, .02), .013, 700, True), 'PlankB': (lambda: plank(1.1, 5), (-.58, -.13, -.10), (.58, .13, .02), .012, 600, True), 'Barrel': (barrel, (-.27, -.21, -.02), (.27, .21, .39), .010, 1600), 'Mast': (mast, (-.10, -.10, -.08), (.10, .10, .50), .0075, 1200), 'BuoyBlue': (lambda: buoy('#6f97c8'), (-.13, -.13, -.02), (.13, .13, .31), .0065, 900), 'BuoyRed': (lambda: buoy('#e27f6c'), (-.13, -.13, -.02), (.13, .13, .31), .0065, 900),
    'Crate': (crate, (-.18, -.18, -.02), (.18, .18, .34), .007, 3400, True), 'Stall': (stall, (-.68, -.50, -.04), (.68, .52, 1.22), .014, 6500), 'Dinghy': (dinghy, (-.66, -.32, -.02), (.66, .32, .40), .011, 2600), 'Basket': (basket, (-.28, -.26, -.02), (.28, .26, .31), .0070, 4200), 'LeverBase': (lbase, (-.09, -.09, -.02), (.09, .09, .11), .005, 600, True),
    **{f'{n}{t}': (lambda f=f, c=c, d=d: f(c, d), *a) for t, (c, d) in TEAM.items() for n, f, a in (('Stand', stand, ((-.35, -.35, -.02), (.35, .35, 1.08), .012, 2200)), ('Tray', tray, ((-1.22, -.88, -.09), (1.22, .88, .15), .013, 3000, True)), ('Frame', frame, ((-1.2, -.85, .02), (1.2, .85, .50), .012, 2400)), ('Spout', spout, ((-.10, -.10, -.08), (.10, .10, .12), .006, 900)), ('Funnel', lambda c, d: funnel(d), ((-.21, -.21, -.17), (.21, .21, .19), .0085, 1800)), ('Lever', lambda c, d: lever(d), ((-.06, -.06, -.03), (.06, .06, .38), .006, 700)), ('Gear', lambda c, d: gear(d), ((-.23, -.23, -.01), (.23, .23, .10), .0065, 1300)))},
    'Fish0': (lambda: fish(0, '#f2c84b'), (-.13, -.08, -.02), (.09, .08, .14), .0042, 1500), 'Fish1': (lambda: fish(1, '#5cc27a'), (-.17, -.07, -.02), (.13, .07, .11), .0042, 1500), 'Fish2': (lambda: fish(2, '#a47be0'), (-.14, -.06, -.02), (.10, .06, .18), .0042, 1500), 'Fish9': (lambda: fish(0, '#dfe9f4'), (-.13, -.08, -.02), (.09, .08, .14), .0042, 1500),
}
if __name__ == '__main__': run(M, 'fish')
