# 엔딩 캣타워 2판(2026-12-24 사용자가 준 사진 세 장의 디자인: 기둥 여러 개, 층층이 엇갈린 판, 둥근 구멍 숨숨집, 네 기둥에 맨 해먹, 뒤가 높은 둥근 쟁반, 둥근 바닥판, 매달린 방울, 스크래처 판).
# 재질은 흉내 내지 않고 우리 색의 단색(홈·무늬 없음). 왕좌가 맨 위 자리. Frame(바닥판·기둥·판·디딤판)이 왕좌를 이고 통째로 올라오고, 자리 셋(Seat2 쟁반·Seat3 숨숨집·Seat4 해먹)이 차례로 펴짐.
# 원점 = 왕좌 가운데 땅, 자리 물체는 높이 0 = 앉는 면. 앞 = -Y. 자리·높이는 src/throne-tower.js 와 같아야 함. python3 make_lounge.py → public/props/lounge.glb · art/props/lounge.blend
from make_plants import *
SAND, CREAM, PLATE, CUSH, STONE, GOLD, VIO = '#efc394', '#fff0d8', '#fff6e8', {2: '#ff9f8a', 3: '#8fd9c6', 4: '#c9b3f2'}, '#f3e6ee', '#f7c84a', '#8a68b8'
UP, CY, R0 = 1.45, -.22, 1.28      # 왕좌가 올라가는 높이 · 바닥판 가운데 · 반지름
AT = {2: (-.84, -.18), 3: (.84, -.14), 4: (-.10, -.80)}; H = {2: .98, 3: .76, 4: .25}
def post(B, x, y, z0, z1, cap_=False, r=.072):      # 크림색 기둥 + 가운데 굵은 스크래처 구간
    B.add(cyl((x, y, (z0 + z1) / 2), r, (z1 - z0) / 2, .02), tone(CREAM), .006); L = z1 - z0
    if L > .5: B.add(cyl((x, y, z0 + L * .5), r + .022, L * .30, .03), tone(SAND), .004)
    if cap_: B.add(ell((x, y, z1 + .03), .092), tone(GOLD, '#ffe9a0', '#c98a2e'), .01)
def ears(B, x, y, z, w, s, col=CREAM):
    for k in (-1, 1): B.add(cap((x + k * w, y, z), (x + k * w * 1.15, y + .02, z + s), s * .66, s * .13), tone(col), .03)
def frame():
    B = Blob().add(cyl((0, CY, .035), R0, .045, .04), tone(PLATE, '#fffdf8', '#dcc6dc'), .01).add(cyl((0, CY, .082), R0 - .10, .012, .011), tone('#f9c9cf', '#ffdfe2', '#d99ab4'), .004)
    post(B, -.44, .16, .08, UP); post(B, .44, .16, .08, UP); post(B, AT[2][0], AT[2][1] + .02, .08, H[2] - .09); post(B, AT[3][0] + .02, AT[3][1], .08, .22)
    B.add(cyl((0, 0, UP - .03), .60, .045, .04), tone(PLATE, '#fffdf8', '#dcc6dc'), .02)      # 왕좌를 받치는 판
    mid = cut(box((-.02, .10, .72), (.70, .27, .034), .033), cyl((.02, .02, .72), .17, .2, .01), .02); B.add(mid, tone(PLATE, '#fffdf8', '#dcc6dc'), .012)      # 가운데 층: 드나드는 둥근 구멍이 뚫린 판
    for x, y, z, c in ((-.30, -.10, .42, 2), (.30, -.10, 1.10, 3)): B.add(cyl((x, y, z), .19, .030, .028), tone(PLATE, '#fffdf8', '#dcc6dc'), .02).add(ell((x, y, z + .030), (.150, .150, .022)), tone(CUSH[c]), .004)      # 엇갈린 디딤판
    B.add(box((-.44, .045, 1.14), (.115, .026, .20), .025), tone(VIO, '#b596dc'), .006); B.add(tube([(AT[3][0], AT[3][1], .20), (.44, .16, .20)], .055), tone(SAND), .02); return B.add(tube([(AT[2][0], AT[2][1], .72), (-.44, .16, .72)], .05), tone(SAND), .02)
def seat2():      # 뒤가 높은 둥근 쟁반
    x, y = AT[2]; B = Blob().add(cyl((x, y, -.045), .41, .045, .042), tone(PLATE, '#fffdf8', '#dcc6dc'), .02).add(cyl((x, y, .005), .345, .032, .030), tone(CUSH[2]), .005)
    lip = lambda p: np.hypot(np.hypot(p[..., 0] - x, p[..., 1] - y) - .385, np.maximum(np.abs(p[..., 2] - .06) - .10 * sm(-.05, .30, p[..., 1] - y), 0) + np.maximum(.02 - (p[..., 1] - y), 0) * .6) - .034
    B.add(lip, tone(PLATE, '#fffdf8', '#dcc6dc'), .02); ears(B, x, y + .37, .10, .17, .16); return B
def seat3():      # 둥근 구멍 숨숨집: 지붕에 걸터앉음
    x, y = AT[3]; h = H[3]; body = cut(box((x, y, -.30), (.345, .305, .255), .075), join([cyl((x, y - .30, -.31), .170, .22, .02, rotx(np.pi / 2)), cyl((x + .34, y + .02, -.29), .12, .2, .02, roty(np.pi / 2)), box((x, y, -.30), (.27, .23, .19), .06)], .01), .02)
    B = Blob().add(body, lambda p, n, a: mix(tone(SAND, '#ffe0b8', '#c88f6a')(p, n, a), np.broadcast_to(lin('#7a4a5c'), p.shape), sm(.30, .22, np.maximum(np.maximum(np.abs(p[..., 0] - x) - .045, np.abs(p[..., 1] - y)), .0)) * (np.abs(p[..., 2] + .30) < .20)), .004)
    B.add(tor((x, y - .305, -.31), .178, .024, rotx(np.pi / 2)), tone(PLATE), .004).add(box((x, y, -.035), (.40, .355, .036), .035), tone(PLATE, '#fffdf8', '#dcc6dc'), .008).add(box((x, y, .006), (.335, .29, .031), .030), tone(CUSH[3]), .005); ears(B, x, y + .30, -.01, .19, .19); return B
def seat4():      # 네 기둥에 맨 해먹
    x, y = AT[4]; hx, hy = .53, .30; Z = .24
    def cloth(p):
        u, v = (p[..., 0] - x) / hx, (p[..., 1] - y) / hy; q = np.clip(1 - u ** 2, 0, 1) ** .8 * np.clip(1 - v ** 2, 0, 1) ** .8; z = Z - .06 - .19 * q - .03 * (1 - np.abs(u) ** 6) * (1 - np.abs(v) ** 6); w = np.maximum(np.abs(u) - (1 - .10 * (1 - v ** 2)), np.abs(v) - (1 - .16 * (1 - u ** 2))) * hy
        e = np.stack([np.abs(p[..., 2] - z) * .8 - .003, w + .022], -1); return np.linalg.norm(np.maximum(e, 0), axis=-1) + np.minimum(e.max(-1), 0) - .022
    B = Blob().add(cloth, tone(CUSH[4], '#e6d8ff', '#a08bd0'), .004)
    for a in (-1, 1):
        for b in (-1, 1): X, Y = x + a * (hx + .035), y + b * (hy + .02); B.add(cyl((X, Y, .02), .058, .24, .02), tone(CREAM), .004).add(ell((X, Y, .29), .078), tone(GOLD, '#ffe9a0', '#c98a2e'), .01).add(ell((x + a * hx * .97, y + b * hy * .95, Z - .055), .040), tone(PLATE), .02)
    return B
def pom(): return Blob().add(cap((0, 0, 0), (0, 0, -.26), .008), tone(VIO), .002).add(ell((0, 0, -.31), .068), tone('#ff8fb0', '#ffc2d4'), .002)
def petal():      # 바닥 문 한 조각(45도), 바깥이 -Y
    a = np.pi / 8; s, c = np.sin(a), np.cos(a); R = R0 + .05
    def f(p):
        r = np.hypot(p[..., 0], p[..., 1]); w = np.maximum(p[..., 0] * c + p[..., 1] * s, -p[..., 0] * c + p[..., 1] * s) + .022
        d = np.maximum(np.maximum(w, r - R), .16 - r); q = np.stack([d + .045, np.abs(p[..., 2] - .03) - .002], -1); return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - .034
    return Blob().add(f, tone(STONE, '#fffaf6', '#cdb8dc'), .004).add(ell((0, -R + .20, .055), (.060, .060, .022)), tone(GOLD, '#ffe9a0', '#c98a2e'), .004)
def rim(): return Blob().add(tor((0, 0, .02), R0 + .09, .055), tone(GOLD, '#ffe9a0', '#c98a2e'), .003)
F = {'Frame': (frame, (-1.34, -1.56, -.03), (1.34, 1.12, UP + .04), .0135, 9000), 'Seat2': (seat2, (-1.34, -.66, -.12), (-.36, .30, .34), .009, 3400), 'Seat3': (seat3, (.36, -.56, -.60), (1.32, .28, .26), .009, 4200),
     'Seat4': (seat4, (-.76, -1.24, -.24), (.56, -.36, .40), .0085, 5200), 'Pom': (pom, (-.09, -.09, -.40), (.09, .09, .02), .005, 500), 'Petal': (petal, (-.56, -R0 - .10, -.02), (.56, -.08, .12), .010, 1600), 'Rim': (rim, (-1.46, -1.46, -.06), (1.46, 1.46, .10), .015, 2400)}
if __name__ == '__main__': run(F, 'lounge')
