# 섬 말판의 벽에 붙이는 것(2026-12-25, 사용자: 가까이 볼 때 벽이 휑함): 벽에 반쯤 묻힌 둥근 바위 턱 셋(바위 몸 R + 흘러내리는 덮개 L 로 나눔: 말판 땅과 같은 재질로 칠해 색과 지층 줄이 이어짐) · 늘어진 덩굴 셋.
# 자리는 tools/board/dress_walls.py. 앞 = -Y(카메라 쪽), 벽은 y = 0. 실행: python3 make_walls.py → public/props/walls.glb, art/props/walls.blend
from make_plants import *
MINT, TEAL, LIME, ROSE = '#86d3b0', '#5fbfae', '#b3d982', '#f6a6bd'
def ledge(seed, w, d, h, drips):
    """턱 하나: 둥근 바위 덩어리들 + 윗면을 덮고 앞으로 흘러내린 덮개. (바위, 덮개) 로 돌려줌. 윗면 높이 0"""
    R = rs(seed); K = [ell((x * w, .02 - d * .25, -h * (.55 + .12 * abs(x))), (w * .40, d * (.95 - .35 * abs(x) * 1.6), h * (.62 - .18 * abs(x)))) for x in (-.55, -.05, .5)]
    K += [ell((R.uniform(-.35, .35) * w, .02, -h * R.uniform(1.0, 1.25)), (w * .30, d * .55, h * .40)), ell((-.85 * w, .06, -h * .45), (w * .22, d * .40, h * .34)), ell((.84 * w, .06, -h * .5), (w * .24, d * .42, h * .36))]
    rock = join(K, .10); L = [ell((x * w, .04 - d * .27, -.035), (w * .44, d * (1.02 - .32 * abs(x) * 1.6), .075)) for x in (-.55, -.02, .52)] + [ell((-.86 * w, .05, -.045), (w * .24, d * .44, .055)), ell((.86 * w, .05, -.05), (w * .25, d * .46, .055))]
    for x, l in drips: y = -d * (1.10 - .55 * (x * x)); L.append(cap((x * w, y * .92, -.05), (x * w * 1.02, y * .97, -.05 - l), .125, .10))
    return Blob().add(rock, '#b495c1'), Blob().add(join(L, .11), '#b5da7e')
def vine(seed, L, col, top, bloom, strands=5):
    """덮개 밑으로 커튼처럼 늘어진 덩굴: 가닥마다 둥근 잎이 좌우로 번갈아 내려가며 작아지고 길이는 제각각 + 꽃 몇 송이. 꼭대기(0)는 덮개 속에 묻힘"""
    R = rs(seed); B = Blob(); lens = [.55, .95, .70, 1.0, .45, .8]
    for s in range(strands):
        x = (s - (strands - 1) / 2) * .150 + R.uniform(-.02, .02); l = L * lens[(s + seed) % 6] * R.uniform(.92, 1.06); n = max(3, int(l / .066)); ph = R.uniform(0, 6); T = lin(col) * R.uniform(.92, 1.06); yy = -.05 - .035 * (s % 2)
        B.add(tube([(x + .03 * np.sin(u * 4 + ph), yy, .06 - (l + .04) * u) for u in np.linspace(0, 1, 6)], .017), lin(col) * .75, .008)
        for i in range(n + 1):
            u = i / n; r = (.074 - .030 * u) * R.uniform(.92, 1.10); sg = 1 if i % 2 else -1; q = V(x + .03 * np.sin(u * 4 + ph) + sg * r * .55, yy - .022, .02 - l * u)
            B.add(ell(q, (r, r * .55, r * .80), roty(sg * .45)), tone(T, top), .010)
            if bloom and R.rand() < .16: B.add(ell(q + V(0, -r * .55, .01), (.030, .022, .030)), tone(bloom, lin(bloom) * .4 + .6), .002)
    return B
A, Bb, Cc = ledge(3, .62, .40, .34, [(-.55, .10), (-.12, .17), (.45, .13)]), ledge(8, .44, .34, .30, [(-.32, .15), (.38, .10)]), ledge(14, .88, .46, .36, [(-.64, .10), (-.30, .18), (.18, .14), (.62, .10)])
def lim(w, d, h): return (-w * 1.25, -d * 1.5, -h * 1.9), (w * 1.25, .42, .14)
M = {}
for n, P, a, t in (('LedgeA', A, (.62, .40, .34), 900), ('LedgeB', Bb, (.44, .34, .30), 700), ('LedgeC', Cc, (.88, .46, .36), 1200)):
    for k, s in ((0, 'R'), (1, 'L')): M[f'{n}_{s}'] = ((lambda P=P, k=k: P[k]), *lim(*a), .020, t)
for n, a in (('VineMint', (5, .95, MINT, '#c8f0d6', '#fff6d8')), ('VineLime', (9, .68, LIME, '#e2f5b4', '#ff9db8')), ('VineRose', (2, .80, '#e58fb0', '#ffd0dc', '#fff3e8'))): M[n] = ((lambda a=a: vine(*a)), (-.52, -.24, -1.16), (.52, .06, .14), .0115, 1500)
if __name__ == '__main__': run({k: (*a, False, False) for k, a in M.items()}, 'walls')      # 벽에 붙는 것이라 바닥 그늘 없이
