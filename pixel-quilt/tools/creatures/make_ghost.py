# 안개 미로의 유령(2026-12-23, 사용자 그림 art/reference/fog-ghost-sheet-2026-12-23.png: 앞·뒤·옆·위·아래).
# 치수는 그림에서 잼(키 262점 = 1.0). 천을 뒤집어쓴 몸(주름 9개, 아래가 빔) + 고양이 귀 + 짧은 팔 + 움푹한 눈. 실행: python3 make_ghost.py → art/creatures/ghost.blend · public/props/ghost.glb
from creature import *
# 옆선(그림에서 줄마다 잰 값, 튀어나온 주름의 바깥): 높이 → 좌우 반지름 · 앞 반지름 · 뒤 반지름. 그림은 가까이서 본 원근이라 옆 윤곽(깊이 0)의 높이를 기준으로 삼음
from scipy.interpolate import PchipInterpolator as PCH
Z = np.array([.06, .10, .15, .20, .25, .30, .35, .40, .45, .50, .55, .60, .65, .70, .75, .80, .85, .90, .93, .950]); RX = np.array([.437, .424, .405, .386, .357, .331, .313, .303, .292, .283, .277, .272, .266, .258, .248, .232, .197, .137, .086, .034])
RF = np.array([.382, .366, .347, .331, .316, .301, .289, .282, .274, .270, .266, .262, .255, .247, .236, .214, .182, .124, .076, .030]); RB = np.array([.420, .402, .379, .356, .337, .314, .298, .287, .277, .272, .266, .264, .260, .255, .245, .226, .194, .136, .086, .034]); RX, RF, RB = (PCH(Z, q) for q in (RX, RF, RB)); TOP = .955
PEAK = np.radians([9, 43, 77, 114, 152, 191, 233, 279, 329]); AMP = np.array([1.05, .9, 1.0, 1.0, .95, 1.05, 1.0, 1.0, .95])      # 주름이 튀어나온 쪽(앞에서 볼 때 오른쪽으로 도는 각)
def wave(th):      # 1 = 튀어나옴, -1 = 들어감. 골이 등보다 조금 좁음
    P = np.concatenate([PEAK - 2 * np.pi, PEAK, PEAK + 2 * np.pi]); A = np.tile(AMP, 3); th = np.mod(th, 2 * np.pi); i = np.clip(np.searchsorted(P, th, 'right') - 1, 0, len(P) - 2); t = (th - P[i]) / (P[i + 1] - P[i]); c = np.cos(t * 2 * np.pi); return (1 - 2 * ((1 - c) / 2) ** 1.12) * (A[i] * (1 - t) + A[i + 1] * t)
HEM = lambda th, w: .118 + .020 * np.sin(th) ** 2 - .019 * w      # 천 끝의 높이
def cloth(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; r = np.hypot(x, y); th = np.arctan2(x, -y); w = wave(th); fold = .036 * (1 - sm(.10, .60, z)) ** 1.2 * (w - 1)
    zz = np.clip(z, .06, .950); a = RX(zz); b = np.where(y < 0, RF(zz), RB(zz)); s, c = np.sin(th), np.cos(th); R = 1 / np.sqrt((s / a) ** 2 + (c / b) ** 2) + fold
    side = (r - R) * .9; q = np.sqrt((x / .236) ** 2 + (y / .222) ** 2 + ((z - .775) / .180) ** 2); dome = (q - 1) * .2; t = sm(.78, .86, z); return side * (1 - t) + dome * t, HEM(th, w) - z      # 정수리는 타원 공으로 이어 뾰족해지지 않게
UX, UY = .944, .330; OE = np.array([.003, -.070, 0.])      # 귀가 선 평면: 안쪽 끝이 앞으로 조금 돌아감
def ear(sx):
    U, W = np.array([sx * UX, UY, 0.]), np.array([0, 0, 1.]); N = np.cross(W, U) * sx; N = N if N[1] > 0 else -N      # N = 뒤쪽
    D = poly2(spline(np.array([(.224, .80), (.241, .89), (.238, .955), (.224, .993), (.197, 1.000), (.156, .982), (.098, .942), (.060, .86), (.14, .78)]) / [UX, 1], 8)); o = OE * [sx, 1, 1]
    def f(p):
        q = p - o; u, w, n = q @ U, q @ W, q @ N; d = D(np.stack([u, w], -1)); e = np.clip(-d / .024, 0, 1); rd = np.sqrt(np.clip(1 - (1 - e) ** 2, 0, 1)); h = np.clip((1.0 - w) / .16, 0, 1)
        back, front = sides(d, rd, h); return np.maximum(np.maximum(n - back, front - n), d) * .7
    def sides(d, rd, h): return (.018 + .080 * h ** .9) * rd * np.clip(.35 + -d / .055, 0, 1), -.016 * rd + (.016 + .062 * h ** .8) * sm(.018, .046, -d)
    def at(u, w, s):      # 윤곽 안의 자리(가로, 높이) → 뒷면(s = 1)~앞면(s = -1)의 점
        d = D(np.stack([u, w], -1)); e = np.clip(-d / .024, 0, 1); rd = np.sqrt(np.clip(1 - (1 - e) ** 2, 0, 1)); b, f_ = sides(d, rd, np.clip((1. - w) / .16, 0, 1)); n = np.where(s > 0, b, f_); return o + u[:, None] * U + w[:, None] * W + n[:, None] * N
    f.at = at
    f.hull = lambda p: (lambda q: (lambda u, w, n: np.maximum(np.maximum(n - .018 - .080 * np.clip((1. - w) / .16, 0, 1) * np.clip(.35 - D(np.stack([u, w], -1)) / .055, 0, 1), -.016 - n), D(np.stack([u, w], -1))))(q @ U, q @ W, q @ N))(p - o)
    f.inner = lambda p: sm(.020, .034, -D(np.stack([(p - o) @ U, (p - o) @ W], -1))) * (((p - o) @ N) > -.012) ; f.N = N; return f
EARS = [ear(-1), ear(1)]
def arm(sx): return lambda p: np.minimum(cap((sx * .205, .012, .508), (sx * .310, -.004, .582), .104, .078)(p), cap((sx * .310, -.004, .582), (sx * .396, -.020, .640), .078, .058)(p))
ARMS = [arm(-1), arm(1)]
TH = .022
def solid(p):
    d, _ = cloth(p)
    for a in ARMS: d = smin(d, a(p), .045)
    for e in EARS: d = smin(d, e(p), .030)
    return d
def F(p):
    d0, hem = cloth(p); d = solid(p); inner = smax(d0 + TH, p[..., 2] - .52, .09); return smax(smax(d, -inner, .012), hem, .014)
# 눈: 앞에서 본 자리(가로, 높이), 반지름
EYES = [(-.0915, .701, .0445, .0605), (.0905, .701, .0445, .0605)]; PUP = [(-.0770, .688), (.0760, .688)]
eyeg = lambda E: lambda p: np.where(p[..., 1] < -.05, 1 - np.hypot((p[..., 0] - E[0]) / E[2], (p[..., 2] - E[1]) / E[3]), -1) * .05
def front(x, z, F=solid):      # 앞에서 곧장 들어가 겉면에 닿는 자리
    a = np.full_like(x, -.40); b = np.full_like(x, .0)
    for _ in range(22): m = (a + b) / 2; s = F(np.stack([x, m, z], -1)) > 0; a = np.where(s, m, a); b = np.where(s, b, m)
    return np.stack([x, a, z], -1)
EL = [curve([(.074, .918), (.106, .948), (.156, .980), (.194, .996)]), curve([(.238, .855), (.241, .90), (.238, .955), (.226, .988)])]      # 귀 안쪽 선·바깥 선(가로, 높이)
def parts():
    ns, th = 90, np.arange(90) / 90 * 2 * np.pi + PEAK[0]; dirs = np.stack([np.sin(th), -np.cos(th)], -1); body = lambda p: cloth(p)[0]; hem = HEM(th, wave(th))
    def at(z, dr=0):      # 몸 바깥에서 가운데로 들어가 겉면에 닿는 자리
        a = np.zeros(ns); b = np.full(ns, .6)
        for _ in range(24): m = (a + b) / 2; s = body(np.c_[dirs * m[:, None], z]) > 0; b = np.where(s, m, b); a = np.where(s, a, m)
        return np.c_[dirs * (a + dr)[:, None], z]
    top = np.array([[0, 0.004, .954]]); R = [top]; TOPZ = [.952, .944, .930, .908, .880, .848, .812, .775, .738, .700, .662, .624, .586, .548, .510]
    for z in TOPZ: R.append(at(np.full(ns, z)))
    for s in np.linspace(0, 1, 14)[1:]: R.append(at(.510 + (hem + .014 - .510) * s))
    R += [at(hem + .005, -.0022), at(hem, -.009) * [1, 1, 1] - [0, 0, .001], at(hem, -.013) - [0, 0, .001], at(hem + .005, -.0198), at(hem + .014, -TH)]; nin = len(R)
    for s in np.linspace(0, 1, 8)[1:]: R.append(at(hem + .014 + (.470 - hem - .014) * s, -TH - .010 * s))
    e = R[-1]; [R.append(np.c_[e[:, :2] * k, np.full(ns, z)]) for k, z in ((.90, .497), (.66, .514), (.34, .520))]; R.append(np.array([[0, 0.004, .521]]))
    v, P = polar(R[:-1], ns); k = len(v); v = np.r_[v, R[-1]]; P += [[k - ns + j, k, k - ns + (j + 1) % ns] for j in range(ns)]; q0 = len(top) + ns * (nin - 1); out0 = np.arange(len(v)) < q0      # out0 = 천의 바깥쪽
    loops = []
    for i, sx in enumerate((-1, 1)):      # 팔: 구멍 → 고리 7단
        X = np.array([sx, 1, 1.]); c = curve(np.array([(.205, .012, .508), (.310, -.004, .582), (.396, -.020, .640), (.432, -.028, .664)]) * X); r = PCH([0, .45, .84, .90, .96, 1], [.104, .078, .058, .053, .038, .012]); ax = unit(np.array([sx * .82, -.09, .56])); U = unit(np.cross([0, 1., 0], ax)); N = np.cross(ax, U)
        v, P, L = grow(solid, v, P, lambda q, a=ARMS[i]: (a(q) < .012) & (q[:, 2] > .2) & (cloth(q)[0] > -.010), lambda t: c(t) - U * r(t), lambda t: c(t) + U * r(t), N, r, np.array([.36, .46, .57, .68, .78, .87, .94, .985])); loops += L
    for i, sx in enumerate((-1, 1)):      # 귀: 구멍 → 고리 7단
        U = np.array([sx * UX, UY, 0.]); o = OE * [sx, 1, 1]; w3 = lambda q: o + U * q[0] / UX + np.array([0, 0, q[1]]); EA = EARS[i]; NN = EA.N
        def place(t, c, sn, E=EA): q = EL[0](t) * (1 - c) + EL[1](t) * c; return E.at(q[:, 0] / UX, q[:, 1], sn)
        v, P, L = grow(solid, v, P, lambda q, E=EA: (E.hull(q) < .004) & (q[:, 2] > .80), lambda t: w3(EL[0](t)), lambda t: w3(EL[1](t)), NN, None, np.array([.22, .36, .49, .62, .74, .85, .94]), place=place); loops += L
    m = near(P, len(v), loops, 4); m[:len(out0)] *= out0; v = relax(solid, v, P, m, 24); v, P = refine(solid, v, P, lambda q: (np.abs(np.maximum(eyeg(EYES[0])(q), eyeg(EYES[1])(q))) < .017) & (q[:, 1] < -.05) & (q[:, 2] > .55)); vis = np.ones(len(v), bool); vis[:len(out0)] = out0; vis2 = vis.copy(); vis2[1 + ns * (nin - 6):len(out0)] = False; v[vis2] = stick(solid, v[vis2], 3, .006)
    n = np.zeros_like(v); n[vis2] = normal(solid, v[vis2]);  j = 1 + ns * (nin - 6); up = [(.9, .45), (.35, .95), (-.35, .95), (-.9, .45)]
    for q, (a, b) in enumerate(up): I = np.arange(j + ns * q, j + ns * (q + 1)); o_ = normal(solid, v[I] * [1, 1, 0] + [0, 0, .20]); n[I] = unit(o_ * a + np.array([0, 0, -b]))      # 천 끝을 둥글게 만 자리
    I = np.arange(j + ns * 4, len(out0)); fn = np.zeros_like(v); [np.add.at(fn, p, np.cross(v[p[2]] - v[p[0]], v[p[-1]] - v[p[1]]) if len(p) > 3 else np.cross(v[p[1]] - v[p[0]], v[p[2]] - v[p[0]])) for p in P]; fn = unit(fn); fn *= -np.sign((fn[I] * v[I] * [1, 1, 0]).sum()) if len(I) else 1; n[I] = fn[I]
    P = turn(v, P, n); eyes = []
    for E in EYES: v, P, _ = knife(solid, v, P, eyeg((E[0], E[1], E[2] + .0065, E[3] + .0065)), only=lambda q: (q[:, 1] < -.05) & (q[:, 2] > .55)); v, P, s = knife(solid, v, P, eyeg(E), only=lambda q: (q[:, 1] < -.05) & (q[:, 2] > .55)); P, L = hole(v, P, s); eyes.append(max(L, key=len))
    n = np.r_[n, np.zeros((len(v) - len(n), 3))]; z = (np.linalg.norm(n, axis=1) < .5) | ((v[:, 1] < -.05) & (v[:, 2] > .55) & (np.linalg.norm(n, axis=1) < .5)); n[z] = normal(solid, v[z]); ao = ao_of(F, v, n, 1.5); V, N, A = [v], [n], [ao]; k = len(v); out = []
    for E, L in zip(EYES, eyes):      # 눈 구멍의 벽: 둘레를 안으로 세 단(가장자리가 둥글게 말림)
        r = v[L]; c = np.array([E[0], 0, E[1]]); q = r - c; q[:, 1] = 0; q = unit(q); o_ = n[L].copy(); n[L] = unit(o_ * .9 - q * .45); prev = np.array(L)
        for sh, dp, t in ((.0022, .0025, .55), (.0036, .009, .12), (.0040, .034, .0)): R = r - q * sh; R[:, 1] += dp; V.append(R); N.append(unit(-q + o_ * t)); A.append(np.full(len(R), .95 if dp < .005 else .8 if dp < .02 else .6)); cur = np.arange(k, k + len(R)); m = len(R); P += [[int(x) for x in (prev[(j + 1) % m], prev[j], cur[j], cur[(j + 1) % m])] for j in range(m)]; prev = cur; k += m
    v, n, ao = np.concatenate(V), np.concatenate(N), np.concatenate(A); P = turn(v, P, n); out.append(Part('Ghost_Body', v, P, 'Cloth', n, ao))
    def cap3(name, cx, cz, rx, rz, dep, bul, mat, nr=6, ns=28):      # 겉면을 따라 휜 볼록한 원판(눈알·눈동자·반짝임)
        g = []
        for i in range(nr + 1): t = i / nr; a = np.arange(ns if i else 1) / ns * 2 * np.pi; x, z = cx + rx * t * np.cos(a), cz + rz * t * np.sin(a); s = front(x, z); s[:, 1] += dep - bul * np.sqrt(max(0, 1 - (t * .985) ** 2)); g.append(s)
        vv, PP = polar(g, ns); nn = unit(np.stack([(vv[:, 0] - cx) / rx * .55, np.full(len(vv), -1.), (vv[:, 2] - cz) / rz * .55], -1) + normal(solid, front(vv[:, 0], vv[:, 2])) * .8); return Part(name, vv, turn(vv, PP, nn), mat, nn)
    for i, (E, Q) in enumerate(zip(EYES, PUP)):
        s = 'LR'[i]; out += [cap3(f'Ghost_Eye_{s}', E[0], E[1], E[2] * 1.03, E[3] * 1.03, .015, .013, 'EyeWhite'), cap3(f'Ghost_Pupil_{s}', Q[0], Q[1], .0250, .0340, .0055, .0080, 'Pupil', 4, 24), cap3(f'Ghost_Shine_{s}', Q[0] - .006, Q[1] + .014, .0064, .0084, -.0020, .0012, 'Shine', 2, 14)]
    for q in out: q.v = q.v - V0
    return out
V0 = np.array([0, 0, .09])      # 천 끝이 바닥(0)에 오게
CREAM, SHADE, IN, DEEP, PINK = lin('#f1ebe0'), lin('#c6c2dc'), lin('#d9d3de'), lin('#938b98'), lin('#f0b7ae')
def shade(mat, p, n, ao):
    p = p + V0
    c = np.broadcast_to(MATS[mat], p.shape).copy()
    if mat == 'EyeWhite': return mix(c, lin('#bdb8d2'), sm(-.02, .055, p[:, 2] - .701) * .65)
    if mat != 'Cloth': return c
    d0, _ = cloth(p); out = np.maximum(sm(-.016, -.006, d0), p[:, 2] > .60); th = np.arctan2(p[:, 0], -p[:, 1]); w = wave(th); k = 1 - sm(.12, .56, p[:, 2])      # 주름 골짜기 = 연보라
    c = mix(c, SHADE, sm(.15, -.95, w) * k * .75); c = mix(c, c * .93, sm(.2, -.8, n[:, 2]) * .6)
    for e in EARS: c = mix(c, lin('#cbc5dd'), e.inner(p) * sm(-.1, -.5, n @ e.N) * (p[:, 2] > .80) * .95)
    for sx in (-1, 1): c = mix(c, PINK, np.exp(-(((p[:, 0] - sx * .139) / .032) ** 2 + ((p[:, 2] - .603) / .019) ** 2)) * (p[:, 1] < 0) * .62)
    return mix(IN + (DEEP - IN) * sm(.18, .50, p[:, 2])[:, None], c, out)
if __name__ == '__main__':
    start(); [material(*a) for a in (('Cloth', '#f1ebe0', .8, .2), ('EyeWhite', '#f0edf3', .35, .5), ('Pupil', '#2b2022', .12, .8), ('Shine', '#fffaf2', .3, .5))]
    o = build(parts(), shade); save('ghost', o, {'Ghost': [q.name for q in o]})
