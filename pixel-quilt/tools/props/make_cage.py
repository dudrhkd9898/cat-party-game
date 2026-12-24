# 왕좌를 둘러싼 케이지와 왕관 자물쇠(2026-12-24 사용자): 창살 하나 · 가로 테 · 자물쇠 판(고양이 귀 모양) · 고리 · 땅의 구멍 테. 단색, 홈·무늬 없음.
# python3 make_cage.py → public/props/cage.glb · art/props/cage.blend. 놓기와 움직임은 src/throne-cage.js (반지름 R 이 거기와 같아야 함)
from make_plants import *
R = .80; GOLD, GTOP, GLOW = '#f7c84a', '#ffe9a0', '#c98a2e'; VIO, VTOP, VLOW = '#8a68b8', '#b596dc', '#5f4391'; g = lambda: tone(GOLD, GTOP, GLOW)
def bar():      # 바깥 = -Y. 위 끝은 안쪽으로 살짝 굽음
    return Blob().add(tube([(0, 0, -.06), (0, 0, .95), (0, .035, 1.12), (0, .10, 1.26)], [.032, .030, .029, .028], .02), tone('#fff0d8', '#fffaf0', '#d9b48c'), .004).add(ell((0, .118, 1.30), .058), g(), .012)
def hoop(): return Blob().add(tor((0, 0, 0), R, .026), g(), 0)
def foot(): return Blob().add(tor((0, 0, .012), .058, .026), tone('#e6d5ea', '#fffaf6', '#cdb8dc'), 0)
def cat(w, h, y, t, k): return join([box((0, y, 0), (w, t, h), min(t, .09) if t < .05 else .05), cap((-w * .70, y, h * .80), (-w * .82, y, h + .115 + k), .085 + k * .5, .028 + k * .3), cap((w * .70, y, h * .80), (w * .82, y, h + .115 + k), .085 + k * .5, .028 + k * .3)], .04)
def flat(f, y, t): return both(f, box((0, y, .05), (.9, t, .9), .012), .012)      # 앞뒤로 납작하게
def plate():
    B = Blob().add(flat(cat(.385, .215, 0, .07, .02), .012, .034), g(), 0); return B.add(flat(cat(.345, .175, 0, .07, 0), -.018, .036), tone(VIO, VTOP, VLOW), .003)
def shackle(): return Blob().add(tube([(.115 * np.cos(a), 0, .10 + .115 * np.sin(a)) for a in np.linspace(0, np.pi, 11)], .034, .01), tone('#fff0d8', '#ffffff', '#cbb0c9'), 0).add(cap((-.115, 0, -.10), (-.115, 0, .10), .034), tone('#fff0d8', '#ffffff', '#cbb0c9'), .004).add(cap((.115, 0, -.10), (.115, 0, .10), .034), tone('#fff0d8', '#ffffff', '#cbb0c9'), .004)
F = {'Bar': (bar, (-.09, -.09, -.10), (.09, .20, 1.38), .0065, 1100), 'Hoop': (hoop, (-.86, -.86, -.05), (.86, .86, .05), .011, 1500), 'Foot': (foot, (-.10, -.10, -.03), (.10, .10, .05), .007, 240),
     'Plate': (plate, (-.48, -.09, -.30), (.48, .08, .42), .0075, 3200), 'Shackle': (shackle, (-.17, -.05, -.15), (.17, .05, .27), .0075, 700)}
if __name__ == '__main__':
    start(); [obj(k, a[0](), *a[1:], ground=k in ('Bar', 'Foot')) for k, a in F.items()]; save(os.path.join(ROOT, 'public', 'props', 'cage.glb'), os.path.join(ROOT, '..', 'art', 'props', 'cage.blend'))
