# 엔딩 순위 자리(2026-12-24): 왕좌 옆에서 솟는 캣타워 셋(2·3·4등). 단색, 홈·무늬 없음. python3 make_tower.py → public/props/tower.glb · art/props/tower.blend
from make_plants import *
POST, SEAT, CUSH = '#f0c9a0', '#fff0d8', ['#ff9f8a', '#9fd8c8', '#c9b3f2']
def perch(h, i):
    B = Blob().add(cyl((0, 0, .035), .27, .035, .03), tone(SEAT), .01).add(cyl((0, 0, h / 2), .085, h / 2, .03), tone(POST), .03).add(cyl((0, 0, h - .03), .29, .04, .035), tone(SEAT), .02).add(ell((0, 0, h + .015), (.235, .235, .045)), tone(CUSH[i]), .004)
    for s in (-1, 1): B.add(cap((s * .13, .20, h + .01), (s * .165, .22, h + .20), .085, .03), tone(SEAT), .03)      # 등받이 쪽 고양이 귀
    return B
F = {f'Perch{i + 2}': ((lambda h=h, i=i: perch(h, i)), (-.36, -.36, -.03), (.36, .36, h + .28), .009, 2400) for i, h in enumerate((.46, .32, .18))}
if __name__ == '__main__': run(F, 'tower')
