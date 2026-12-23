# 생선가게 주인 불독(2026-12-24, 사용자 그림 art/reference/bulldog-sheet-2026-12-24.png: 앞·뒤·옆·위·아래). 치수는 그림에서 잼(키 354점 = 1.0, 앞 = -Y).
# 머리와 몸은 따로(목줄이 이음매를 가림): 게임에서 고개를 돌림. 실행: python3 make_bulldog.py → art/creatures/bulldog.blend · public/props/bulldog.glb(Dog_Head, Dog_Body)
from creature import *
from scipy.interpolate import PchipInterpolator as PCH
def sup(c, r, e):      # 네모에 가까운 둥근 덩어리
    c, r, e = np.array(c, float), np.array(r, float), np.array(e, float) if np.ndim(e) else np.full(3, e)
    return lambda p: ((np.maximum(np.abs((p - c) / r), 1e-6) ** e).sum(-1) ** (1 / e.mean()) - 1) * r.min()
mir = lambda f: (lambda p: f(np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)))      # 좌우 같은 부위
# ── 머리 ──
SKULL = sup((0, .0, .795), (.212, .196, .188), 2.35); CHEEK = sup((0, .002, .702), (.245, .190, .146), 2.55); MUZ = ell((0, -.194, .728), (.090, .074, .050)); JOWL = mir(lambda p: np.minimum(ell((.108, -.196, .668), (.056, .056, .070), rotz(.30) @ roty(.10))(p), 9.)); JAW = ell((0, -.184, .624), (.088, .074, .062)); FOLD = mir(cap((.014, -.206, .812), (.112, -.182, .748), .016, .026)); BROW = mir(ell((.098, -.150, .866), (.056, .034, .024), roty(.12))); LIDS = mir(tor((.1155, -.158, .804), .0466, .0085, rotz(.50) @ rotx(np.pi / 2)))
LIP = lambda p: np.minimum(*(cap(*a)(np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)) for a in (((0, -.257, .6385), (.034, -.252, .6400), .0105), ((.034, -.252, .6400), (.057, -.240, .6480), .0105, .008))))
def head(p):
    d = smin(SKULL(p), CHEEK(p), .07); d = smin(d, BROW(p), .035); d = smin(d, JAW(p), .040); d = smin(d, MUZ(p), .030); d = smin(d, FOLD(p), .020); d = smin(d, JOWL(p), .0085); d = smin(d, LIDS(p), .010); d = smin(d, LIP(p), .006)
    return d + .0042 * np.exp(-(p[..., 0] / .0065) ** 2) * sm(.695, .710, p[..., 2]) * sm(.765, .750, p[..., 2]) * (p[..., 1] < -.2)      # 인중
NOSE = lambda p: smax(smin(ell((0, -.240, .776), (.048, .030, .024))(p), ell((0, -.243, .762), (.030, .026, .020))(p), .015), -mir(ell((.024, -.268, .768), (.011, .012, .008), roty(-.5)))(p), .008)
def _fr(F, uv):      # 앞에서 곧장 들어가 닿는 자리
    x, z = uv[:, 0], uv[:, 1]; a = np.full_like(x, -.45); b = np.zeros_like(x) - .02
    for i in range(46): y = a + .0095; s = F(np.stack([x, y, z], -1)) > 0; a = np.where(s, y, a)
    b = a + .0095
    for _ in range(20): m = (a + b) / 2; s = F(np.stack([x, m, z], -1)) > 0; a = np.where(s, m, a); b = np.where(s, b, m)
    return np.stack([x, (a + b) / 2, z], -1)
XB = PCH([.70, .75, .80, .824, .874, .932, .982, 1.0], [.150, .111, .078, .057, .045, .0615, .049, .049]); ZB = PCH([-.26, -.159, -.115, -.035, .044, .097, .132, .2], [.750, .750, .750, .764, .759, .781, .817, .90]); YB = PCH([.70, .80, .817, .865, .918, .962, .985], [.10, .125, .132, .141, .124, .080, .030])
def spot(p):      # > 0 = 얼굴 한쪽의 얼룩(화면 오른쪽 눈·귀 둘레)
    x, y, z = p[..., 0], p[..., 1], np.clip(p[..., 2], .70, .985); w = sm(-.07, .03, y); a = x - XB(z) * (1 - w) - .050 * w; return smin(smin(a, p[..., 2] - ZB(np.clip(y, -.26, .2)), .02), YB(z) - y, .03)
MW = .0560
def mouth(p):
    a = np.clip(np.abs(p[..., 0]) / MW, 0, 1.1); up = .7015 - .0465 * a ** 1.7; lo = .6505 + .0045 * a ** 2; g = np.minimum(up - p[..., 2], p[..., 2] - lo); return np.where((p[..., 1] < -.12) & (np.abs(p[..., 0]) < MW * 1.02), g, -.05)
def ear(sx):
    """접힌 귀: 뿌리 → 솟은 꼭대기 → 앞바깥으로 접혀 내려온 끝"""
    X = np.array([sx, 1, 1.]); C = curve(np.array([(.122, .012, .885), (.142, .012, .940), (.170, .010, .974), (.202, .004, .980), (.229, -.006, .956), (.246, -.014, .916), (.253, -.022, .874), (.252, -.026, .846)])); W0, W1 = unit(V(.46, .88, -.10)), unit(V(.52, .85, -.02)); ts = np.r_[np.linspace(0, .9, 13), .945, .975, .993]; wd = PCH([0, .2, .42, .60, .78, .90, .97, 1.], [.064, .076, .085, .083, .064, .040, .020, .004]); ns = 20; f = np.arange(ns) / ns * 2 * np.pi; R = []; N = []; S = []
    for i, t in enumerate(ts):
        c = C(t); T = unit(C(min(1, t + .01)) - C(max(0, t - .01))); w = unit(W0 * (1 - sm(.25, .7, t)) + W1 * sm(.25, .7, t)); w = unit(w - T * (w @ T)); n = np.cross(T, w); h = .0125 * min(1, .35 + wd(t) / .03); cf, sf = np.cos(f), np.sin(f); a = wd(t) * np.sign(cf) * np.abs(cf) ** .85; cup = -.22 * (a / .07) ** 2 * .07 * sm(.35, .8, t); R.append(c + w * a[:, None] + n * (h * sf + cup)[:, None]); N.append(unit(w * (cf * h / wd(t) * 1.6)[:, None] + n * sf[:, None])); S.append(sf)
    R.append(C(1.)[None]); N.append(unit(C(1.) - C(.95))[None]); S.append(np.zeros(1)); v = np.concatenate(R); n = np.concatenate(N); s = np.concatenate(S); k = len(ts); P = [[i * ns + j, i * ns + (j + 1) % ns, (i + 1) * ns + (j + 1) % ns, (i + 1) * ns + j] for i in range(k - 1) for j in range(ns)] + [[(k - 1) * ns + j, (k - 1) * ns + (j + 1) % ns, k * ns] for j in range(ns)]; v = v * X; n = n * X; q = Part('Dog_Ear_' + 'LR'[sx > 0], v, turn(v, P, n), 'Spot', n); q.side = s; return q
# ── 몸 ──
Z = [.30, .35, .40, .45, .50, .55, .60, .66]; RX = PCH(Z, [.238, .229, .217, .208, .204, .204, .203, .19]); RF = PCH(Z, [.218, .2165, .2130, .203, .194, .184, .172, .15]); RB = PCH(Z, [.219, .218, .212, .205, .199, .193, .185, .16])
def torso(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; zz = np.clip(z, .30, .66); a = RX(zz); b = np.where(y < 0, RF(zz), RB(zz)); q = np.sqrt((x / a) ** 2 + (y / b) ** 2); side = (q - 1) * .19; low = (np.sqrt(q ** 2 + (np.minimum(z - .30, 0) / .198) ** 2) - 1) * .19; return smax(np.where(z < .30, low, side), z - .635, .05)
ARMP = [((.176, .034, .503), .082), ((.250, .030, .408), .069), ((.292, -.010, .307), .0625)]
def arm1(p): (a, ra), (b, rb), (c, rc) = ARMP; return np.minimum(cap(a, b, ra, rb)(p), cap(b, c, rb, rc)(p))
def leg1(p):
    q = p - V(.137, .011, 0); r = np.hypot(q[..., 0] / .0775, q[..., 1] / .0885); up = smax((r - 1) * .077, np.abs(q[..., 2] - .12) - .10, .03); ft = sup((.135, -.005, .034), (.0785, .099, .042), 2.7)(p); return smax(smin(up, ft, .010), -p[..., 2], .014)
TAILP = curve([(0, .150, .232), (0, .205, .180), (0, .250, .146), (0, .284, .131)]); TAILR = PCH([0, .4, .8, 1], [.044, .036, .025, .020]); tp = [TAILP(t) for t in np.linspace(0, 1, 9)]
def tail(p): d = 9.; return np.minimum.reduce([cap(tp[i], tp[i + 1], float(TAILR(i / 8)), float(TAILR((i + 1) / 8)))(p) for i in range(8)])
TP2 = lambda t: TAILP(t / .88) if t < .88 else TAILP(1.) + unit(TAILP(1.) - TAILP(.97)) * .020 * (t - .88) / .12; TR2 = PCH([0, .35, .70, .88, .94, .975, 1.], [.044, .036, .025, .020, .0172, .0125, .003])      # 겉면 고리용: 둥근 끝까지
ARM, LEG = mir(arm1), mir(leg1)
def bodyF(p): return smin(smin(smin(torso(p), ARM(p), .022), LEG(p), .035), tail(p), .012)
BX = PCH([.150, .155, .165, .20, .25, .317, .40, .46, .50, .56, .62], [.0, .035, .078, .134, .169, .181, .170, .154, .141, .128, .12])
def belly(p): z = p[..., 2]; g = BX(np.clip(z, .150, .62)) - np.abs(p[..., 0]); g = np.minimum(g, z - .150); return np.where((p[..., 1] < -.02) & (ARM(p) > .012) & (LEG(p) > .010), np.minimum(g, .03), -.02)
def bspot(p):      # 어깨·등·꼬리의 얼룩
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; a = .066 - np.hypot(y - .031, (z - .505) * .95); a = np.where(z > .40, np.minimum(a, np.abs(x) - .192), -.02); u, w = x + .196 - .10 * (z - .335), z - .335; b = (1 - np.hypot(u / .078, w / .108)) * .07 + .006 * np.sin(np.arctan2(w, u) * 3 + 1.); b = np.where((y > .03) & (z > .2) & (z < .46), np.minimum(b, ARM(p) - torso(p) - .024), -.02); t = np.where(tail(p) < torso(p) - .004, .247 - y, -.02); return np.maximum(np.maximum(a, b), np.minimum(t, .02))
def parts():
    out = []; ns = 76; u = (np.arange(ns) + .5) / ns * 2 * np.pi; az = u - .48 * np.sin(u); C = V(0, -.02, .765); t = np.linspace(0, 1, 52); el = t + .062 * np.sin(2 * np.pi * (t - .12)) / 1.0; el = (el - el[0]) / (el[-1] - el[0]) * np.pi; R = []
    for e in el[1:-1]: R.append(rays(head, C, np.stack([np.sin(e) * np.sin(az), -np.sin(e) * np.cos(az), np.full(ns, np.cos(e))], -1)))
    R = [rays(head, C, V(0, 0, 1)[None])] + R; v, P = polar(R, ns); k = len(v); v = np.r_[v, rays(head, C, V(0, 0, -1)[None])]; P += [[k - ns + j, k, k - ns + (j + 1) % ns] for j in range(ns)]; v = relax(head, v, P, np.full(len(v), .5), 3); P = turn(v, P, normal(head, v))
    v, P = refine(head, v, P, lambda q: ((np.abs(mouth(q) + .003) < .020) | (np.abs(JOWL(q) - np.minimum(np.minimum(CHEEK(q), JAW(q)), np.minimum(MUZ(q), FOLD(q)))) < .010)) & (q[:, 1] < -.12), 2); v, P = refine(head, v, P, lambda q: (np.abs(np.hypot(np.abs(q[:, 0]) - .1155, q[:, 2] - .804) - .047) < .012) & (q[:, 1] < 0)); v, P, s = knife(head, v, P, spot); v, P, s = knife(head, v, P, mouth); c = np.array([v[p].mean(0) for p in P]); mats = np.where(spot(c) > 0, 'Spot', 'Cream').tolist(); P, L = hole(v, P, s); mats = [m for m, q in zip(mats, s) if not q]; print('  입 둘레', [len(x) for x in L]); L = max(L, key=len)
    n = normal(head, v); ao = ao_of(head, v, n, .8); out.append(Part('Dog_Head', *cavity(v, P, mats, n, ao, L, [(.0025, .0012, .5, 'Lip', .95), (.008, .0022, .1, 'Mouth', .95), (.024, .004, 0, 'Mouth', .85), (.055, .008, 0, 'Mouth', .6)], .45, into=V(0, 1, .12)))); H = out[-1]
    ns = 30; f = np.arange(ns) / ns * 2 * np.pi; NC = V(0, -.232, .774); g = [rays(NOSE, NC, V(0, -1, 0)[None], .1)]
    for e in np.linspace(0, np.pi * .80, 12)[1:]: g.append(rays(NOSE, NC, np.stack([np.sin(e) * np.cos(f), np.full(ns, -np.cos(e)), np.sin(e) * np.sin(f)], -1), .1, 40))
    nv, nP = polar(g, ns); nn = normal(NOSE, nv); out.append(Part('Dog_Nose', nv, turn(nv, nP, nn), 'Nose', nn, ao_of(NOSE, nv, nn, .4)))
    fr = lambda q: _fr(head, q)
    for sx, s in ((-1, 'L'), (1, 'R')):
        ex, ez = sx * .1155, .804; w = patch(head, f'Dog_Eye_{s}', 'EyeWhite', disc(ex, ez, .0432, .0442, 6, 30), fr, -.004, .0125); ix = ex - sx * .0052; it = patch(head, f'Dog_Iris_{s}', 'Iris', disc(ix, ez, .0338, .0358, 5, 28), fr, .0005, .0105); sh = patch(head, f'Dog_Shine_{s}', 'Shine', disc(ix - .008, ez + .013, .0090, .0098, 2, 14), fr, .0108, .0012); out += [w, it, sh, ear(sx)]
    fk = []; [fk.append(patch(head, 'f', 'Freckle', disc(sx * x, z, .0036, .0036, 1, 8), fr, .0006, .0004)) for sx in (-1, 1) for x, z in ((.078, .7335), (.052, .7280), (.097, .7120), (.069, .7085))]; out.append(merge('Dog_Freckles', fk))
    T = []
    for x, wd, h in ((-.0385, .0088, .0270), (.0385, .0088, .0270), (-.0213, .0071, .0125), (-.0071, .0071, .0118), (.0071, .0071, .0118), (.0213, .0071, .0125)):      # 아랫니
        b = _fr(head, np.array([[x, .6440]]))[0] + V(0, .0120, .004); m = 10; a = np.arange(m) / m * 2 * np.pi; prof = ((0, 1.), (.35, .94), (.65, .70), (.86, .40), (.96, .18)) if h > .02 else ((0, 1.), (.45, 1.), (.75, .86), (.92, .52), (.99, .18)); q = np.concatenate([b + V(0, 0, t * h) + np.stack([np.cos(a) * wd * r, np.sin(a) * wd * .62 * r, a * 0], -1) for t, r in prof] + [(b + V(0, 0, h))[None]]); k = len(prof); PP = [[i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j] for i in range(k - 1) for j in range(m)] + [[(k - 1) * m + j, (k - 1) * m + (j + 1) % m, k * m] for j in range(m)]; g = q - b; g[:, 2] = (g[:, 2] / h) ** 2 * wd * .9; g = unit(g); T.append(Part('t', q, turn(q, PP, g), 'Tooth', g))
    out.append(merge('Dog_Teeth', T)); nh = len(out)
    # 몸통
    ns = 64; az = np.arange(ns) / ns * 2 * np.pi; D = np.stack([np.sin(az), -np.cos(az)], -1); zs = np.r_[.632, .622, .604, .580, .555, .53, .505, .48, .455, .43, .405, .38, .355, .33, .305]; R = [np.array([[0, 0, .635]])]
    for z in zs: R.append(rays(torso, (0, 0, z), np.c_[D, np.zeros(ns)], .4))
    for e in np.linspace(0, np.pi / 2, 12)[1:-1]: R.append(rays(torso, (0, 0, .30), np.c_[D * np.cos(e), np.full(ns, -np.sin(e))], .4))
    v, P = polar(R, ns); k = len(v); v = np.r_[v, [[0, 0, .102]]]; P += [[k - ns + j, k, k - ns + (j + 1) % ns] for j in range(ns)]; P = turn(v, P, normal(torso, v)); loops = []
    for sx in (-1, 1):
        X = np.array([sx, 1, 1.]); pts = np.array([a for a, _ in ARMP] + [(.2985, -.022, .268)]); c = curve(pts * X); r = PCH([0, .42, .82, .90, .96, 1.], [.080, .067, .061, .052, .034, .010]); T = unit(c(.6) - c(.3)); U = unit(np.cross(T, [0, 1., 0])); N = np.cross(U, T); v, P, L = grow(bodyF, v, P, lambda q, sx=sx: (arm1(q * X) < .006), lambda t: c(t) - U * r(t), lambda t: c(t) + U * r(t), N, r, np.array([.34, .43, .52, .60, .68, .75, .82, .875, .920, .955, .982])); loops += L
    for sx in (-1, 1):
        X = np.array([sx, 1, 1.]); zz = PCH([0, 1], [.150, .0]); hy = lambda t: .090 + .009 * sm(.45, .72, t) - .012 * sm(.88, 1., t); yc = lambda t: .004 - .007 * sm(.45, .72, t); v, P, L = grow(bodyF, v, P, lambda q, sx=sx: (leg1(q * X) < .004) & (q[:, 2] < .22) & (q[:, 0] * sx > 0), lambda t: V(sx * .134, yc(t) - hy(t), .150 * (1 - t)), lambda t: V(sx * .134, yc(t) + hy(t), .150 * (1 - t)), V(1, 0, 0), lambda t: .0755 - .008 * sm(.90, 1., t), np.array([.36, .46, .56, .66, .76, .86, .94, .985])); loops += L
        b = np.arange(len(v)); 
    v, P, L = grow(bodyF, v, P, lambda q: tail(q) < .003, lambda t: TP2(t) - V(TR2(t), 0, 0), lambda t: TP2(t) + V(TR2(t), 0, 0), V(0, .5, .86), lambda t: float(TR2(t)), np.array([.30, .42, .54, .65, .75, .83, .89, .935, .968, .990])); loops += L
    m = near(P, len(v), loops, 4); v = relax(bodyF, v, P, m, 14); v = stick(bodyF, v, 2, .006); P = turn(v, P, normal(bodyF, v)); v, P, s = knife(bodyF, v, P, belly); v, P, s = knife(bodyF, v, P, bspot); c = np.array([v[p].mean(0) for p in P]); mats = np.where(bspot(c) > 0, 'Spot', np.where(belly(c) > 0, 'Belly', 'Cream')); n = normal(bodyF, v); out.append(Part('Dog_Body', v, P, mats, n, ao_of(lambda p: np.minimum(bodyF(p), head(p) + .02), v, n, 1.0)))
    # 목줄과 방울표
    a = np.arange(64) / 64 * 2 * np.pi; pth = np.stack([.2075 * np.sin(a), .004 - .1835 * np.cos(a), a * 0], -1); pth[:, 2] = .5835 + .221 * pth[:, 1]; pr = [(-.006, -.021), (.004, -.0235), (.0095, -.019), (.0105, 0), (.0095, .019), (.004, .0235), (-.006, .021)]; out.append(ring(pth, 0, pr, 'Dog_Collar', 'Red', unit(V(0, -.221, 1))))
    b = V(0, -.1945, .5435); a = np.arange(26) / 26 * 2 * np.pi; lp = np.stack([a * 0, b[1] - .0085 + .0125 * np.sin(a), .5285 + .027 * np.cos(a)], -1); q = np.arange(8) / 8 * 2 * np.pi; r1 = ring(lp, 0, np.stack([np.cos(q), np.sin(q)], -1) * .0052, 'Dog_Loop', 'Gold', (1, 0, 0)); m = 30; f = np.arange(m) / m * 2 * np.pi; CC = V(0, -.2085, .4750); nx = unit(V(0, -1, .10)); uy = np.cross(nx, V(1, 0, 0)); g = [CC[None] + nx * .0050]
    for r, y in ((.020, .0050), (.0285, .0048), (.0335, .0030), (.0350, 0.), (.0335, -.0030), (.0285, -.0048), (.012, -.0050)): g.append(CC + nx * y + V(1, 0, 0) * (np.cos(f) * r)[:, None] + uy * (np.sin(f) * r)[:, None])
    cv, cP = polar(g, m); e = cv - CC; h = e @ nx; rr = np.linalg.norm(e - np.outer(h, nx), axis=1); k = sm(.026, .035, rr); cn = unit(np.outer(np.sign(h + 1e-9) * (1 - k * .9), nx) + (e - np.outer(h, nx)) / .035 * k[:, None]); out.append(merge('Dog_Tag', [r1, Part('c', cv, turn(cv, cP, cn), 'Gold', cn)]))
    # 발바닥 젤리: 발 넷
    def under(uv): x, y = uv[:, 0], uv[:, 1]; return rays(bodyF, V(0, 0, 0), np.zeros((len(x), 3)) + V(0, 0, -1), 1.) if False else _un(uv)
    pads = []
    for sx in (-1, 1):
        big = [np.c_[sx * .134 + r * (.0390 * np.cos(q) * (1 - .22 * np.clip(-np.sin(q), 0, 1))), .022 - r * (.0300 * np.sin(q) - .010 * np.cos(2 * q) * (np.sin(q) < 0))] for r in (0, .5, 1) for q in ((np.arange(26 if r else 1) / 26 * 2 * np.pi),)]; pads.append(patch(bodyF, 'p', 'Pad', big, _un, .0, .0020)); [pads.append(patch(bodyF, 'p', 'Pad', disc(sx * .134 + dx, .022 - dy, .0125, .0165, 2, 14), _un, 0., .0018)) for dx, dy in ((-.050, .036), (-.0195, .060), (.0195, .060), (.050, .036))]
        hx, hy = sx * .280, .000; pads.append(patch(bodyF, 'p', 'Pad', disc(hx, hy + .004, .0110, .0165, 2, 18), _un, 0., .0014)); [pads.append(patch(bodyF, 'p', 'Pad', disc(hx + sx * dx, hy + dy, .0060, .0072, 2, 12), _un, 0., .0012)) for dx, dy in ((.010, -.026), (.0215, -.010), (.0205, .012))]
    out.append(merge('Dog_Pads', pads)); return out, nh
def _un(uv):      # 아래에서 곧장 올라가 닿는 자리
    x, y = uv[:, 0], uv[:, 1]; a = np.full_like(x, -.05)
    for _ in range(80): z = a + .006; s = bodyF(np.stack([x, y, z], -1)) > 0; a = np.where(s, z, a)
    b = a + .006
    for _ in range(18): m = (a + b) / 2; s = bodyF(np.stack([x, y, m], -1)) > 0; a = np.where(s, m, a); b = np.where(s, b, m)
    return np.stack([x, y, (a + b) / 2], -1)
def merge(name, L):
    v = np.concatenate([q.v for q in L]); n = np.concatenate([q.n for q in L]); P = []; k = 0; M = []
    for q in L: P += [[int(i) + k for i in p] for p in q.P]; M += q.mats; k += len(q.v)
    return Part(name, v, P, M, n)
MUZC, INNER, PINK = lin('#a3877f'), lin('#a56f66'), lin('#eda79b')
def shade(mat, p, n, ao):
    c = np.broadcast_to(MATS[mat], p.shape).copy()
    if mat in ('Cream', 'Belly', 'Spot'):
        c = mix(c, c + (1 - c) * .20, sm(.2, 1., n[:, 2])); c = mix(c, c * V(.86, .80, .78), sm(.1, -.9, n[:, 2]) * .7)
        if len(p) and p[:, 2].max() > .66:
            x, z = np.abs(p[:, 0]), p[:, 2]; w = np.interp(z, [.63, .65, .69, .73, .765, .80], [.046, .053, .058, .056, .048, .03]); k = sm(.016, -.006, x - w) * sm(.785, .762, z) * sm(.630, .640, z) * (p[:, 1] < -.19); c = mix(c, MUZC, k * .95); c = mix(c, lin('#8a6d67'), sm(.0040, .0005, LIP(p)) * (p[:, 1] < -.15) * .95); c = mix(c, PINK, np.exp(-(((x - .188) / .040) ** 2 + ((z - .738) / .026) ** 2)) * (p[:, 1] < 0) * .55)
    if mat == 'Mouth': c = mix(c, lin('#5c2224'), sm(.8, .5, ao) * .7)
    return c
if __name__ == '__main__':
    start(); [material(*a) for a in (('Cream', '#ecd9bd', .6, .3), ('Belly', '#f4e7d3', .6, .3), ('Spot', '#ab8f89', .6, .3), ('Nose', '#54403c', .3, .5), ('Mouth', '#a04a48', .6, .3), ('Lip', '#8a6d67', .5, .4), ('Tooth', '#fbf6ec', .3, .5), ('EyeWhite', '#f7f2ea', .3, .5), ('Iris', '#251a18', .1, .8), ('Shine', '#fffaf4', .3, .5), ('Freckle', '#7d625c', .7, .2), ('Red', '#c9594b', .45, .4), ('Gold', '#e2ae4a', .3, .6), ('Pad', '#7d615a', .6, .3))]
    L, nh = parts(); ears = {q.name: q for q in L if hasattr(q, 'side')}; o = build(L, shade)
    for x in o:      # 귀 안쪽(머리를 보는 면)은 짙은 분홍
        if x.name in ears:
            s = ears[x.name].side; a = x.data.color_attributes['Col']; t = np.array([l.vertex_index for l in x.data.loops]); C = np.empty(len(t) * 4); a.data.foreach_get('color', C); C = C.reshape(-1, 4); sg = -1 if x.name.endswith('R') else -1; k = sm(.15, .75, sg * s[t])[:, None]; C[:, :3] = C[:, :3] * (1 - k) + INNER * k; a.data.foreach_set('color', C.ravel())
    names = [q.name for q in L]; save('bulldog', o, {'Dog_Head_all': names[:nh], 'Dog_Body_all': names[nh:]})
