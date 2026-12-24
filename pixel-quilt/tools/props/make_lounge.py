# 엔딩 캣타워(2026-12-24 사용자): 왕좌 밑 바닥이 열리고 왕좌가 솟으며 서로 이어진 네 자리의 캣타워가 됨. 단색, 홈·무늬 없음.
# 기둥(Trunk)은 왕좌를 이고 올라오고, 자리 셋(Seat2·3·4)은 기둥에서 팔을 뻗어 나옴(원점 = 기둥 축, 높이 0 = 앉는 면). Petal·Rim = 바닥 문. 앞 = -Y.
# 자리·높이는 src/throne-tower.js 와 같아야 함. python3 make_lounge.py → public/props/lounge.glb · art/props/lounge.blend
from make_plants import *
POST, SEAT, CUSH, STONE, GOLD, VIO = '#f0c9a0', '#fff0d8', {2: '#ff9f8a', 3: '#9fd8c8', 4: '#c9b3f2'}, '#f3e6ee', '#f7c84a', '#8a68b8'
UP = 1.30
AT = {2: (-1.16, -.22), 3: (1.12, -.26), 4: (-.30, -1.02)}; H = {2: 1.02, 3: .74, 4: .30}
def ears(B, x, y, z, w, s, lean=0): 
    for k in (-1, 1): B.add(cap((x + k * w, y, z), (x + k * w * 1.18, y + .02, z + s), s * .46, s * .16), tone(SEAT), .03)
def trunk_():
    B = Blob().add(cyl((0, 0, .40), .205, .95, .05), tone(POST), .01).add(ell((0, 0, UP - .02), (.50, .50, .13)), tone(SEAT), .08).add(cyl((0, 0, UP - .02), .52, .045, .04), tone(SEAT), .02)
    for z, r in ((.12, .27), (.60, .26)): B.add(tor((0, 0, z), r - .05, .055), tone(VIO, '#b596dc'), .01)
    for a, z in ((.55, .52), (2.6, .86)):      # 디딤판 둘
        x, y = np.sin(a) * .30, -abs(np.cos(a)) * .30; B.add(cyl((x, y, z), .15, .03, .028), tone(SEAT), .03).add(ell((x, y, z + .03), (.115, .115, .022)), tone(GOLD, '#ffe9a0'), .004)
    return B
def arm_(B, i):
    x, y = AT[i]; d = np.hypot(x, y); u, v = x / d, y / d; z = {2: -.42, 3: -.34, 4: -.10}[i]
    return B.add(tube([(u * .12, v * .12, z), (u * d * .45, v * d * .45, z + .02), (u * d * .80, v * d * .80, -.13), (x, y, -.07)], [.105, .095, .090, .11], .03), tone(POST), .02)
def seat2():
    x, y = AT[2]; B = Blob().add(box((x, y, -.045), (.50, .33, .045), .043), tone(SEAT), .02); arm_(B, 2); B.add(box((x, y, .0), (.43, .27, .035), .033), tone(CUSH[2]), .005); ears(B, x - .30, y + .29, -.02, .12, .17); return B
def seat3():
    x, y = AT[3]; B = Blob().add(cyl((x, y, -.045), .36, .045, .042), tone(SEAT), .02); arm_(B, 3); B.add(cyl((x, y, 0), .295, .035, .033), tone(CUSH[3]), .005); ears(B, x, y + .30, -.02, .15, .18)
    return B.add(tube([(x + .27, y - .02, -.06), (x + .275, y - .02, -.36)], .009), tone(VIO), .003).add(ell((x + .275, y - .02, -.41), .062), tone('#ff8fb0', '#ffc2d4'), .002)
def seat4():
    x, y = AT[4]; B = Blob().add(ell((x, y, -.06), (.56, .40, .09)), tone(SEAT), .02); arm_(B, 4)
    B.add(lambda p: np.hypot(np.hypot((p[..., 0] - x) / 1.34, p[..., 1] - y) - .345, p[..., 2] - .015) - .062, tone(SEAT, '#fffaf0'), .03); return B.add(ell((x, y, -.02), (.44, .31, .055)), tone(CUSH[4]), .008)
def petal():      # 바닥 문 한 조각(45도), 바깥이 -Y
    a = np.pi / 8; s, c = np.sin(a), np.cos(a)
    def f(p):
        r = np.hypot(p[..., 0], p[..., 1]); w = np.maximum(p[..., 0] * c + p[..., 1] * s, -p[..., 0] * c + p[..., 1] * s) + .022
        d = np.maximum(np.maximum(w, r - .985), .16 - r); q = np.stack([d + .03, np.abs(p[..., 2] - .03) - .005], -1); return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - .025
    return Blob().add(f, tone(STONE, '#fffaf6', '#cdb8dc'), .004).add(ell((0, -.80, .055), (.052, .052, .022)), tone(GOLD, '#ffe9a0', '#c98a2e'), .004)
def rim(): return Blob().add(tor((0, 0, .02), 1.03, .055), tone(GOLD, '#ffe9a0', '#c98a2e'), .003)
F = {'Trunk': (trunk_, (-.60, -.60, -.60), (.60, .60, UP + .16), .012, 3600), 'Seat2': (seat2, (-1.74, -.62, -.58), (.16, .26, .26), .011, 3600), 'Seat3': (seat3, (-.16, -.70, -.52), (1.56, .24, .28), .010, 3600),
     'Seat4': (seat4, (-.96, -1.50, -.24), (.24, .16, .14), .011, 3200), 'Petal': (petal, (-.44, -1.05, -.02), (.44, -.08, .10), .009, 900, True), 'Rim': (rim, (-1.12, -1.12, -.06), (1.12, 1.12, .10), .014, 2200)}
if __name__ == '__main__': run(F, 'lounge')
