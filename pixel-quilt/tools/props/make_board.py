# 섬 말판에 심는 것(2026-12-23): 나무·덤불·알갱이 풀·꽃(make_plants.py 와 같은 모양, 말판 색, 가벼운 면) + 제단(왕좌) + 왼쪽 귀의 돌문 + 오른쪽 귀의 큰 나무.
# 돌문과 큰 나무는 냥봉섬 기준 그림(art/reference/nyangbong-island-gemini-2026-12-22.png)에 있는 것. 실행: python3 make_board.py → public/props/board.glb, art/props/board.blend
from make_plants import *
import make_plants as mp
MINT, TEAL, ROSE, LEMON, LIME = '#86d3b0', '#5fbfae', '#f6a6bd', '#f7d173', '#b3d982'
STONE, STONE2, GOLD, CUSH, VIO = '#f3e6ee', '#cdb8dc', '#f7c84a', '#ec5f8b', '#8a68b8'
def tint(f, *a): mp.ROCK = '#bd9fcb'; return f(*a)
def throne():
    """제단: 둥근 돌 세 단 + 폭신한 방석 + 고양이 귀 모양 등받이. 서는 높이 0.52"""
    B = Blob()
    for i, (r, z, h) in enumerate([(.64, .085, .10), (.52, .235, .085), (.42, .365, .075)]): B.add(cyl((0, 0, z), r, h, .055), tone(STONE if i % 2 == 0 else '#e6d5ea', '#fffaf6', STONE2), .006)
    for i in range(10): a = i / 10 * 6.283 + .31; B.add(ell((np.cos(a) * .635, np.sin(a) * .635, .085), (.040, .040, .040)), tone(GOLD, '#ffe9a0', '#c98a2e'), .002)
    B.add(cyl((0, -.02, .465), .33, .062, .060), tone(CUSH, '#ff9dba', '#a63b74'), .004)
    for i in range(4): a = i * 1.571 + .785; B.add(ell((np.cos(a) * .325, np.sin(a) * .325 - .02, .465), .036), tone(GOLD, '#ffe9a0', '#c98a2e'), .003)
    back = join([box((0, .345, .80), (.30, .060, .36), .058), cap((-.215, .345, 1.10), (-.255, .345, 1.27), .100, .042), cap((.215, .345, 1.10), (.255, .345, 1.27), .100, .042)], .05)
    B.add(back, tone(VIO, '#b596dc', '#5f4391'), .004); B.add(join([box((0, .292, .82), (.21, .030, .25), .028), cap((-.20, .292, 1.10), (-.232, .292, 1.21), .050, .020), cap((.20, .292, 1.10), (.232, .292, 1.21), .050, .020)], .012), tone(CUSH, '#ff9dba', '#a63b74'), .003)
    for s in (-1, 1): B.add(cap((s * .315, .34, .47), (s * .315, .02, .60), .052), tone(GOLD, '#ffe9a0', '#c98a2e'), .01); B.add(ell((s * .315, -.02, .615), .066), tone(GOLD, '#ffe9a0', '#c98a2e'), .008)
    return B
def gate():
    """왼쪽 귀 위의 돌문: 통통한 기둥 둘 + 들보 둘"""
    B = Blob(); T, U = tone(STONE, '#fffaf6', STONE2), tone('#dcc9e2', '#f7ecf6', '#a88fc4')
    for s in (-1, 1): B.add(cyl((s * .62, 0, .07), .25, .10, .06), U, .02); B.add(cap((s * .62, 0, .15), (s * .58, 0, 1.55), .165, .145), T, .02); B.add(cyl((s * .60, 0, .82), .185, .055, .045), U, .008)
    B.add(box((0, 0, 1.36), (.80, .10, .085), .06), U, .012); return B.add(join([box((0, 0, 1.70), (.98, .17, .11), .09), ell((-.92, 0, 1.70), (.13, .19, .13)), ell((.92, 0, 1.70), (.13, .19, .13))], .06), T, .012)
def big():
    B = trunk([(0, 0, -.05), (.10, 0, .65), (.04, .02, 1.3), (-.05, 0, 1.9)], [.26, .19, .17, .15]); B.add(cap((.04, 0, 1.2), (.62, -.05, 1.75), .11, .08), BARK, .06); B.add(cap((.05, 0, 1.05), (-.55, .05, 1.65), .10, .08), BARK, .06)
    return B.put(leafy((0, 0, 2.35), 1.35, 3, 8, LEMON, '#fff0a8'), k=.03)
P0 = mp.M; light = lambda k, n, **kw: (P0[k][0], *P0[k][1:3], P0[k][3] * 1.2, n)
M2 = {
    'TreeRose': (lambda: tree(1.7, .62, 1, ROSE), (-.85, -.85, -.05), (.95, .85, 1.75), .026, 1300), 'TreeLemon': (lambda: tree(1.5, .56, 5, LEMON, -.08), (-.8, -.75, -.05), (.75, .75, 1.6), .024, 1200), 'TreeMint': (lambda: tree(1.9, .66, 9, MINT, .05), (-.9, -.9, -.05), (1.0, .9, 1.95), .027, 1300),
    'PineTeal': (lambda: pine(1.9, 1, TEAL), (-.62, -.62, -.05), (.62, .62, 2.05), .025, 1300), 'PineMint': (lambda: pine(1.4, 4, MINT), (-.46, -.46, -.05), (.46, .46, 1.52), .019, 1100),
    'BushMint': (lambda: bush(.30, 2, MINT), (-.42, -.42, -.05), (.42, .42, .5), .013, 700), 'BushLime': (lambda: bush(.34, 7, LIME, 6), (-.5, -.5, -.06), (.5, .5, .58), .015, 760), 'BushRose': (lambda: bush(.26, 4, TEAL, 5, tone('#ffb3c8')), (-.4, -.4, -.05), (.4, .4, .48), .012, 900),
    'GrainBlue': (lambda: grains(1, '#6f8fe6', '#b9ccff'), (-.16, -.16, -.03), (.16, .16, .16), .0075, 480), 'GrainPink': (lambda: grains(3, '#ee8fa8', '#ffd2da', 22, .085), (-.14, -.14, -.03), (.14, .14, .14), .007, 440),
    'TuftS1': (lambda: tuft(2, 5, .13, LIME), (-.12, -.12, -.03), (.12, .12, .20), .0065, 190), 'TuftS2': (lambda: tuft(6, 6, .11, MINT), (-.12, -.12, -.03), (.12, .12, .18), .0065, 210),
    'FlowerS1': P0['FlowerS1'], 'FlowerS2': P0['FlowerS2'], 'FlowerS3': P0['FlowerS3'], 'Snail': light('Snail', 900), 'RockCream': (lambda: tint(rock, (.95, .75, .80), 4, True), (-.65, -.52, -.16), (.65, .52, .80), .020, 1200), 'RockSmall': (lambda: tint(rock, (.40, .34, .30), 7), (-.3, -.26, -.06), (.3, .26, .32), .010, 500),
    'Throne': (throne, (-.75, -.72, -.05), (.75, .72, 1.40), .0095, 9000), 'Gate': (gate, (-1.25, -.35, -.10), (1.25, .35, 2.0), .017, 3600), 'BigTree': (big, (-1.9, -1.8, -.12), (1.9, 1.8, 3.8), .034, 4200),
}
if __name__ == '__main__': run(M2, 'board')
