# 생선가게(2026-12-24, 기준 그림 fish-raft-gemini-2026-12-20-v3.png 의 줄무늬 차양 가게를 크게): 주인 불독(tools/creatures/make_bulldog.py)이 가운데 진열대 뒤에 섬.
# 자리: 원점 = 가게 앞면 가운데의 갑판 위, 앞 = -Y. 나무는 모두 단색(결·홈은 사용자가 그림). 얼음 위의 생선은 fish.glb 를 src/fish-scene.js 가 얹음. 실행: python3 make_shop.py → public/props/shop.glb
from make_fish import *
CORAL, CREAM, TEAL, ICE = '#f28f7c', '#fff3e0', '#5d9a92', '#e4f3f8'; W0, W1 = 1.36, 13      # 차양 반폭 · 줄 수
AY0, AZ0, AY1, AZ1 = .62, 1.27, 1.10, 1.52      # 차양 앞 끝 · 뒤 끝
BED = np.arctan2(.22, .46)      # 진열대 기울기
def frame2():      # 바닥 단 · 기둥 넷 · 들보 · 뒷벽 · 옆벽 · 선반
    B = Blob().add(box((0, .64, .055), (1.30, .42, .055), .030), grain(WOOD, 0, .96), .004)
    for x in (-1.25, 1.25): B.add(cyl((x, .64, .63), .046, .65, .020), grain(WOOD2, 0, 1.05), .004).add(cyl((x, 1.00, .69), .046, .71, .020), grain(WOOD2, 0, 1.05), .004).add(box((x, .82, .36), (.024, .17, .27), .018), tone(TEAL, '#8fc4ba'), .004).add(cap((x, .64, 1.21), (x, 1.0, 1.41), .030), grain(WOOD2, 0, 1.05), .012)
    for a in (-1, 1): B.add(cap((a * 1.25, .64, 1.04), (a * 1.05, .64, 1.21), .024), grain(WOOD2, 0, 1.05), .012)
    B.add(cap((-1.25, .64, 1.21), (1.25, .64, 1.21), .034), grain(WOOD2, 0, 1.05), .012).add(cap((-1.25, 1.0, 1.42), (1.25, 1.0, 1.42), .034), grain(WOOD2, 0, 1.05), .012)
    B.add(box((0, 1.00, .74), (1.24, .026, .66), .020), tone(TEAL, '#8fc4ba'), .004)
    for s in (-1, 1): B.add(box((s * .82, .90, .47), (.38, .090, .020), .016), tone('#e2bb8c'), .004); [B.add(box((s * .82 + t * .30, .95, .42), (.020, .045, .045), .014), WOOD2, .006) for t in (-1, 1)]
    return B
def awning():      # 볼록한 줄무늬 천 + 물결 끝자락
    s = 2 * W0 / W1; L = np.hypot(AY1 - AY0, AZ1 - AZ0); d = V(0, AY1 - AY0, AZ1 - AZ0) / L; nn = V(0, -d[2], d[1]); c0 = V(0, AY0, AZ0)
    def cloth(p): q = p - c0; u, w = q @ d, q @ nn; puff = .020 * np.abs(np.cos((p[..., 0] + W0) / s * np.pi + np.pi / 2)) ** .7; k = np.clip(u / L, 0, 1); e = np.stack([np.abs(p[..., 0]) - W0 + .02, np.abs(u - L / 2) - L / 2, np.abs(w - puff + .030 * 4 * k * (1 - k) * .5) - .014], -1); return (np.linalg.norm(np.maximum(e, 0), axis=-1) + np.minimum(e.max(-1), 0)) * .85 - .012
    st = lambda p: np.where(np.floor((p[..., 0] + W0) / s) % 2 == 0, -1., 1.) * np.abs(((p[..., 0] + W0) / s + .5) % 1 - .5) * s * 1.6
    B = Blob().add(cloth, stripes(tone(CORAL, '#ffb3a2'), tone(CREAM, '#ffffff'), st, .006), .004)
    for i in range(W1): x = -W0 + s * (i + .5); B.add(both(ell((x, AY0 - .022, AZ0 - .012), (s * .54, .024, .125)), lambda p, x=x: np.maximum(np.abs(p[..., 0] - x) - s * .475, p[..., 2] - AZ0 - .012), .012), tone(CORAL if i % 2 == 0 else CREAM), .003)
    B.add(cap((-W0, AY1 + .005, AZ1 + .012), (W0, AY1 + .005, AZ1 + .012), .030), tone(CREAM), .006); return B
def case():      # 비스듬한 얼음 진열대(왼쪽·오른쪽 같은 것). 원점 = 가운데 앞 아래
    R = rotx(BED); c = V(0, .235, .500); T = lambda p: (p - c) @ R; w = .455
    B = Blob().add(box((0, .245, .205), (w - .035, .200, .205), .030), grain(WOOD, 0, 1.0), .004)
    for x in (-w + .045, w - .045): B.add(box((x, .055, .195), (.042, .034, .195), .018), grain(WOOD2, 0, 1.05), .004)
    B.add(box((0, .052, .150), (w - .05, .022, .034), .016), grain(WOOD2, 0, 1.05), .004)
    B.add(lambda p: cut(box((0, 0, 0), (w, .262, .070), .026), box((0, 0, .062), (w - .040, .222, .070), .020), .008)(T(p)), tone(CREAM, '#ffffff'), .004)
    g = rs(4); L = [ell((x, y, .012 + g.uniform(-.004, .006)), tuple(g.uniform(.030, .046) * V(1, 1, .72)), rotz(g.uniform(0, 3)) @ rotx(g.uniform(-.4, .4))) for x in np.arange(-w + .075, w - .05, .060) for y in np.arange(-.19, .20, .058)]; base = box((0, 0, 0), (w - .036, .220, .026), .010)
    def ice(p): q = T(p); d = base(q); [d := np.minimum(d, f(q)) for f in L]; return d
    return B.add(ice, tone(ICE, '#ffffff', '#b9dcea'), .004)
def center():      # 가운데 손질대: 앞판에 생선 무늬 판 · 두꺼운 상판 · 도마
    B = Blob().add(box((0, .155, .185), (.345, .120, .185), .030), tone(TEAL, '#8fc4ba'), .004).add(box((0, .145, .385), (.385, .160, .030), .024), tone('#e2bb8c'), .004)
    B.add(box((.02, .145, .425), (.210, .105, .018), .016), tone('#f3d9b0'), .003)
    return B
def emblem():      # 손질대 앞판의 생선 무늬
    f = lambda p: np.minimum(ell((-.025, .030, .215), (.125, .022, .075))(p), smin(ell((.125, .030, .245), (.050, .018, .030), roty(.7))(p), ell((.125, .030, .185), (.050, .018, .030), roty(-.7))(p), .012)); return Blob().add(f, tone(CREAM, '#ffffff'), .012).add(ell((-.085, .009, .230), (.013, .010, .013)), '#4a3a44', .001)
def sign():      # 지붕 위 생선 간판. 원점 = 가운데 아래
    c = V(0, 0, .245); body = ell(c, (.245, .050, .150)); tail = lambda p: smin(ell((.285, 0, .325), (.090, .034, .050), roty(.75))(p), ell((.285, 0, .165), (.090, .034, .050), roty(-.75))(p), .03); f = lambda p: smin(body(p), tail(p), .045); belly = lambda p: (.205 + .25 * (p[..., 0] / .245) ** 2 * .3) - p[..., 2] - np.where(p[..., 0] > .17, .5, 0)
    B = Blob().add(f, stripes(tone('#f2c04f', '#ffdf8f'), tone(CREAM, '#ffffff'), belly, .006), .01).add(ell((.02, 0, .395), (.085, .030, .045), roty(.35)), tone('#e39a3e'), .025).add(ell((.045, -.052, .225), (.048, .016, .026), roty(-.5)), tone('#e39a3e'), .012)
    B.add(ell((-.125, -.040, .285), (.036, .020, .036)), '#ffffff', .001).add(ell((-.132, -.055, .285), (.021, .012, .024)), '#3b2b3a', .001).add(ell((-.140, -.064, .294), (.007, .005, .007)), '#ffffff', .001).add(tube([(-.232, -.030, .222), (-.200, -.047, .208), (-.168, -.050, .214)], .0065), '#a86a35', .004)
    for x in (-.13, .13): B.add(cap((x, .015, -.03), (x, .015, .20), .020), WOOD2, .004)
    return B
def lantern():      # 매다는 등. 원점 = 고리
    B = Blob().add(lambda p: ell((0, 0, -.150), (.088, .088, .100))(p) + .0035 * np.cos(p[..., 2] * 190), tone('#ffd28a', '#ffeabf', '#f3a862'), .004); [B.add(cyl((0, 0, z), .044, .014, .008), tone('#8a5a4a'), .004) for z in (-.050, -.250)]
    return B.add(tor((0, 0, -.022), .018, .0065, X90), tone('#8a5a4a'), .003).add(cap((0, 0, -.262), (0, 0, -.315), .0085, .0125), tone(CORAL), .004)
def scale():      # 접시저울. 원점 = 고리
    B = Blob().add(tor((0, 0, -.022), .018, .0065, X90), IRON, .003).add(cyl((0, 0, -.105), .066, .024, .014, X90), tone('#f2c04f', '#ffe09a'), .004).add(cyl((0, -.020, -.105), .050, .010, .006, X90), tone(CREAM), .002).add(cap((0, -.031, -.105), (.020, -.031, -.078), .0045), tone('#c9594b'), .001).add(lathe([(.0, -.345), (.055, -.338), (.090, -.310)], .0075), tone('#c9cfdf', '#f3f6fb'), .004)
    for a in (0, 2.1, 4.2): B.add(cap((.02 * np.cos(a), .02 * np.sin(a), -.165), (.090 * np.cos(a), .090 * np.sin(a), -.310), .0048), IRON, .003)
    return B
def jar(c): return Blob().add(cyl((0, 0, .055), .046, .055, .022), tone(c), .004).add(cyl((0, 0, .118), .036, .013, .010), tone(CREAM), .003)
def tub():      # 얼음 통: 생선 꼬리가 삐죽
    r = lambda z: .135 + .10 * z; B = Blob().add(cut(lambda p: np.maximum(np.hypot(p[..., 0], p[..., 1]) - r(p[..., 2]), np.abs(p[..., 2] - .125) - .115) * .97 - .010, lambda p: np.maximum(np.hypot(p[..., 0], p[..., 1]) - r(p[..., 2]) + .018, .10 - p[..., 2]), .008), tone('#7fa6c4', '#b4cfe2'), .01)
    for z in (.055, .195): B.add(lambda p, z=z: np.hypot(np.hypot(p[..., 0], p[..., 1]) - r(p[..., 2]) - .010, np.maximum(np.abs(p[..., 2] - z) - .010, 0)) - .009, IRON, .002)
    g = rs(9); L = [ell((x, y, .185 + g.uniform(-.008, .012)), g.uniform(.028, .042)) for x in np.arange(-.12, .13, .05) for y in np.arange(-.12, .13, .05) if np.hypot(x, y) < .125]; return B.add(lambda p: np.minimum.reduce([f(p) for f in L]), tone(ICE, '#ffffff', '#b9dcea'), .004)
def tray2():      # 납작한 생선 상자(얼음)
    B = Blob().add(cut(box((0, 0, .055), (.215, .150, .055), .016), box((0, 0, .085), (.192, .127, .065), .014), .006), grain(WOOD, 0, 1.05), .004); g = rs(6); L = [ell((x, y, .062 + g.uniform(-.004, .006)), g.uniform(.024, .034)) for x in np.arange(-.165, .17, .045) for y in np.arange(-.10, .11, .045)]
    for a in (-1, 1): [B.add(box((a * .190, b * .126, .055), (.022, .022, .058), .010), WOOD2, .003) for b in (-1, 1)]
    return B.add(lambda p: np.minimum.reduce([f(p) for f in L]), tone(ICE, '#ffffff', '#b9dcea'), .004)
S = {'Frame': (frame2, (-1.36, .18, -.02), (1.36, 1.10, 1.56), .0125, 9000, True), 'Awning': (awning, (-1.44, .54, 1.09), (1.44, 1.18, 1.62), .0100, 12000, False, False), 'Case': (case, (-.50, -.05, -.02), (.50, .54, .72), .0085, 9000, True), 'Center': (center, (-.41, -.04, -.02), (.41, .42, .46), .0075, 5000, True), 'Emblem': (emblem, (-.17, -.01, .12), (.20, .06, .31), .0045, 1600, False, False), 'Sign': (sign, (-.27, -.09, -.06), (.39, .08, .47), .0060, 4200, False, False),
     'Lantern': (lantern, (-.11, -.11, -.34), (.11, .11, .01), .0050, 2600, False, False), 'Scale': (scale, (-.11, -.11, -.36), (.11, .11, .01), .0045, 2800, False, False), 'JarA': (lambda: jar('#e7a98c'), (-.06, -.06, -.01), (.06, .06, .14), .0045, 700), 'JarB': (lambda: jar('#f2c84b'), (-.06, -.06, -.01), (.06, .06, .14), .0045, 700), 'JarC': (lambda: jar('#a8c98a'), (-.06, -.06, -.01), (.06, .06, .14), .0045, 700),
     'Tub': (tub, (-.19, -.19, -.01), (.19, .19, .26), .0065, 3600), 'Tray2': (tray2, (-.23, -.17, -.01), (.23, .17, .13), .0060, 3600, True)}
if __name__ == '__main__': run(S, 'shop')
