# 덤불 숨바꼭질 소품(2026-12-23, 기준 그림 art/reference/minigame-maps/hide-*-gemini-2026-12-19.png): 네모 칸 덤불 3 + 단풍 3 · 돌 칸 · 화분 칸 · 낙엽 더미 · 낱장 낙엽 · 나무 울타리 · 뿅망치 · 랜턴 · 반딧불이.
# 덤불 한 칸 = 0.4m(HIDE.GRID_CELL), 높이 0.35m. 이어 붙이면 줄로 이어져 보이게 옆이 조금 납작함. 실행: python3 make_hide.py → public/props/hide.glb
from make_plants import *
TERRA, TERRA2 = '#d07a58', '#b8644a'
def cell(seed, col, top=None):      # 0.4m 칸을 꽉 채우는 부푼 덤불: 넓은 밑동 + 허리에 덩어리 여섯 + 위에 넷
    R = rs(seed); z = (.0, .36); T = lambda s: tone(lin(col) * s, top, z=z); B = Blob().add(box((0, 0, .125), (.186, .186, .135), .115), T(.95), .02)
    for i in range(7): a = i / 7 * 6.283 + seed + R.uniform(-.12, .12); q = .112 * min(1.24, 1 / max(abs(np.cos(a)), abs(np.sin(a)))); r = R.uniform(.080, .096); B.add(ell((np.cos(a) * q, np.sin(a) * q, R.uniform(.165, .195)), (r, r, r)), T(R.uniform(.97, 1.04)), .013)
    for i in range(4): a = i * 1.57 + seed * 1.9; r = R.uniform(.078, .096); B.add(ell((np.cos(a) * .066, np.sin(a) * .066, R.uniform(.255, .272)), (r, r, r * .88)), T(R.uniform(1.02, 1.09)), .013)
    return B
def pot(r, h, seed, plant):
    B = Blob().add(cut(lambda p: np.maximum(np.hypot(p[..., 0], p[..., 1]) - (r * .72 + r * .28 * np.clip(p[..., 2] / h, 0, 1)), np.abs(p[..., 2] - h / 2) - h / 2) * .93 - .006, cyl((0, 0, h), r * .80, h * .22, .01), .008), TERRA, .01)
    B.add(tor((0, 0, h * .93), r * .98, r * .17), tone(lin(TERRA) * 1.08), .006); B.add(cyl((0, 0, h * .78), r * .84, h * .06, .008), '#7a5648', .002); E = []
    if plant == 1: [E.append(leafmesh(r * 1.5, 1.5, .9, r * .42, .012, tone(G1 if i % 2 else G2, '#c9e2a0'), (0, 0, h * .84), rotz(i * 1.257 + seed), waves=0, amp=0, nu=14, nv=10)) for i in range(5)]
    if plant == 2: B.put(leafy((0, 0, 0), r * .78, seed, 5, G2, k=.010), (0, 0, h * 1.15), k=.004)
    return B, E
def move(E, t, R=None): R = np.eye(3) if R is None else R; return [(q[0] @ R.T + V(*t), q[1], q[2] @ R.T, q[3], q[4]) for q in E]
def pots():
    B = Blob(); E = []
    for (x, y), a in zip(((-.075, .065), (.085, .055), (.01, -.095)), ((.088, .17, 1, 1), (.070, .13, 4, 0), (.066, .115, 7, 2))): b, e = pot(*a); B.put(b, (x, y, 0), k=0); E += move(e, (x, y, 0))
    return B, E
def leaf1(col, L=.075): return [leafmesh(L, .10, .16, L * .34, .0055, tone(col, lin(col) * .75 + .25), (0, 0, .006), None, waves=0, amp=0, fold=.15, nu=12, nv=8)]
FALL = ('#e39a4c', '#d9774b', '#ecbb58', '#c9604a')
def pile(seed=2, n=46):
    R = rs(seed); B = Blob().add(ell((0, 0, .0), (.16, .15, .055)), tone('#c98548'), .02); E = []
    for i in range(n): q = np.sqrt((i + .5) / n); a = i * 2.39996; x, y = np.cos(a) * q * .20, np.sin(a) * q * .19; z = .062 * np.sqrt(max(0, 1 - (q * .95) ** 2)) + R.uniform(0, .008); t = rotz(R.uniform(0, 6.28)) @ roty(R.uniform(-.5, .3)) @ rotx(R.uniform(-.4, .4)); E += move(leaf1(FALL[i % 4], R.uniform(.065, .085)), (x, y, z), t)
    return B, E
def fence(L=1.0, seed=1):
    R = rs(seed); B = Blob(); W = lambda s: tone(lin('#b07d58') * s, '#d8a87c')
    for z, d in ((.17, .012), (.30, -.012)): B.add(tube([(-L / 2, d, z + .01), (0, d, z - .008), (L / 2, d, z + .012)], [.030, .034, .030], .01), W(1.02), .004)
    for x in (-L / 2, 0, L / 2): h = .42 + R.uniform(-.02, .03); B.add(cyl((x, 0, h / 2 - .02), .047, h / 2 + .02, .022), stripes(W(.95), tone('#e2bb8c'), lambda p, h=h: p[..., 2] - h + .032), .008)
    return B
def hammer():      # 장난감 뿅망치: 손잡이 끝이 원점, +X 로 뻗음(hide-game.js 의 망치와 같은 자리)
    L = .335; B = Blob().add(tube([(0, 0, 0), (L * .5, 0, .0), (L, 0, 0)], [.018, .015, .017]), '#ffd24a', .004); B.add(ell((0, 0, 0), .024), '#f0a93c', .006); Y = rotx(np.pi / 2); w = lambda p: np.hypot(p[..., 0] - L, p[..., 2]) - (.054 + .007 * np.cos(p[..., 1] * 2 * np.pi / .026))
    B.add(lambda p: np.maximum(w(p) * .6, np.abs(p[..., 1]) - .062), tone('#ff6f66', '#ffa79a'), .003); return B.add(cyl((L, .082, 0), .068, .024, .018, Y), tone('#ffd24a', '#ffeaa0'), .004).add(cyl((L, -.082, 0), .068, .024, .018, Y), tone('#ffd24a', '#ffeaa0'), .004)
def lantern():
    B = Blob().add(cyl((0, 0, .022), .058, .022, .014), '#5d5a7c', .004).add(ell((0, 0, .085), (.050, .050, .058)), tone('#ffe08a', '#fff4c4', '#ffc766'), .003).add(cyl((0, 0, .142), .044, .012, .010), '#5d5a7c', .003).add(ell((0, 0, .160), (.026, .026, .018)), '#5d5a7c', .008)
    for i in range(4): a = i * 1.5708 + .785; B.add(tube([(np.cos(a) * .050, np.sin(a) * .050, .03), (np.cos(a) * .060, np.sin(a) * .060, .085), (np.cos(a) * .042, np.sin(a) * .042, .14)], .0065, .004), '#5d5a7c', .003)
    return B.add(tor((0, 0, .200), .032, .0065, rotx(np.pi / 2)), '#5d5a7c', .003)
def firefly(): return Blob().add(ell((0, 0, .03), (.030, .024, .024)), tone('#ffe88a', '#fffbd6', '#ffd25c'), .004).add(ell((.030, 0, .034), .015), '#5d5a7c', .003).add(ell((-.004, .020, .052), (.020, .012, .006), rotx(-.5)), '#eaf6ff', .002).add(ell((-.004, -.020, .052), (.020, .012, .006), rotx(.5)), '#eaf6ff', .002)
def rockcell(): b = rock((.36, .35, .46), 3, True); return b
C = ((-.24, -.24, -.03), (.24, .24, .39), .0085, 1500); M = {
    'CellA': (lambda: cell(1, G1), *C), 'CellB': (lambda: cell(2, G2), *C), 'CellC': (lambda: cell(3, '#57a092'), *C), 'FallA': (lambda: cell(1, '#e0954c'), *C), 'FallB': (lambda: cell(2, '#d9764e'), *C), 'FallC': (lambda: cell(3, '#e6b456'), *C),
    'RockCell': (rockcell, (-.26, -.26, -.10), (.26, .26, .50), .009, 1700), 'PotCell': (pots, (-.22, -.22, -.03), (.22, .22, .30), .0065, 3600), 'LeafPile': (pile, (-.2, -.2, -.07), (.2, .2, .09), .009, 300),
    **{f'Leaf{i}': (lambda c=c: (Blob().add(ell((-.004, 0, .006), .003), c), leaf1(c)), (-.012, -.008, -.002), (.008, .008, .014), .0015, 40) for i, c in enumerate(FALL)},
    'Fence': (fence, (-.58, -.08, -.06), (.58, .08, .48), .010, 2200), 'Hammer': (hammer, (-.04, -.12, -.09), (.42, .12, .09), .0052, 3000), 'Lantern': (lantern, (-.08, -.08, -.01), (.08, .08, .25), .0042, 1800), 'Firefly': (firefly, (-.04, -.05, -.005), (.06, .05, .07), .0028, 900),
}
if __name__ == '__main__': run(M, 'hide')
