# 바다 뗏목의 상어(2026-12-23, 사용자 그림 art/reference/raft-shark-sheet-2026-12-23.png: 앞·뒤·옆·위·아래).
# 치수는 그림에서 잼(코끝~꼬리 끝 = 1.0, 앞 = -Y). 통통한 몸 + 등·둘째 등·가슴·배·뒷지느러미 + 꼬리, 배는 크림색, 아가미 3줄, 웃는 입과 이빨. 실행: python3 make_shark.py → art/creatures/shark.blend · public/props/shark.glb
from creature import *
from scipy.interpolate import PchipInterpolator as PCH
X0, ZC, K = 36, 493, 1319.6      # 옆모습(4배 크기로 본 점)에서: 코끝 가로 자리 · 몸 가운데 높이 · 길이
S = lambda *L: np.array([((x - X0) / K, (ZC - y) / K) for x, y in L])
TOPL = S((36, 412), (44, 390), (60, 374), (100, 344), (150, 316), (200, 295), (250, 277), (300, 262), (350, 250), (400, 241), (450, 236), (500, 234), (560, 235), (640, 244), (720, 262), (790, 285), (850, 312), (950, 356), (1050, 398), (1110, 420), (1180, 440), (1240, 462), (1268, 490))
BOTL = S((36, 414), (44, 446), (60, 482), (100, 532), (140, 566), (180, 622), (215, 664), (250, 688), (300, 711), (350, 729), (400, 742), (450, 750), (500, 755), (560, 754), (640, 747), (740, 733), (820, 706), (880, 682), (950, 643), (1020, 600), (1080, 572), (1130, 556), (1190, 540), (1240, 520), (1268, 492))
WID = np.array([(0, .004), (.006, .030), (.018, .054), (.032, .074), (.075, .102), (.129, .124), (.18, .144), (.236, .165), (.29, .182), (.343, .190), (.40, .193), (.45, .190), (.50, .179), (.557, .160), (.61, .137), (.664, .115), (.718, .093), (.77, .071), (.825, .050), (.88, .034), (.92, .022), (.934, .010)])
ST, SB, SW = PCH(*TOPL.T), PCH(*BOTL.T), PCH(*WID.T); SE = .9335
def body(p):
    s = np.clip(p[..., 1], .0, SE); t, b, w = ST(s), SB(s), SW(s); h = np.maximum((t - b) / 2, .002); c = (t + b) / 2; w = np.maximum(w, .002); u, k = np.abs(p[..., 0] / w), (p[..., 2] - c) / h; e = 2 - .30 * sm(.36, .20, s) * sm(.02, .10, s) * sm(.05, -.35, k); q = (np.maximum(u, 1e-6) ** e + np.maximum(np.abs(k), 1e-6) ** e) ** (1 / e); d = (q - 1) * np.minimum(w, h); return np.maximum(d, np.maximum(-p[..., 1], p[..., 1] - SE))
bodyF = lambda p: body(p)
# 지느러미: 앞선(E0)·뒷선(E1), 두께
yz = lambda *L: np.array([(0, y, z) for y, z in S(*L)])
def fin2(e0, e1, o, U, W, half, edge, inner):      # (u, w) 평면의 앞선·뒷선 → 거리 식 + 고리용 곡선
    out = np.r_[np.array(inner, float), np.array(e0, float), np.array(e1, float)[::-1]]; U, W, o = (np.array(x, float) for x in (U, W, o)); f = fin(out, half, edge, o, U, W, 6); T = lambda q: o + U * q[0] + W * q[1]; c0, c1 = curve(e0), curve(e1); f.E0, f.E1 = (lambda t: T(c0(t))), (lambda t: T(c1(t))); f.N = np.cross(U, W); f.half = half; f.uv = lambda t: (c0(t) + c1(t)) / 2; f.th = lambda t: float(half(f.uv(t)[None])[0]); return f
taper = lambda a, b, lo, hi: lambda q: a + (b - a) * sm(lo, hi, q[..., 1])
Y, Zv = (0, 1, 0), (0, 0, 1)
DORSAL = fin2(S((512, 236), (548, 196), (585, 150), (626, 103), (676, 70), (722, 54)), S((800, 290), (775, 255), (763, 212), (762, 160), (773, 106), (772, 74)), (0, 0, 0), Y, Zv, taper(.037, .0125, .19, .325), .020, S((800, 330), (640, 340), (512, 330)))
SECOND = fin2(S((945, 354), (972, 344), (1000, 335), (1018, 332)), S((1082, 414), (1058, 397), (1047, 370), (1040, 342)), (0, 0, 0), Y, Zv, taper(.017, .009, .08, .12), .012, S((1082, 440), (1020, 440), (950, 420)))
TAILU = fin2(S((1105, 414), (1145, 374), (1190, 320), (1235, 277), (1282, 244), (1322, 230)), S((1262, 482), (1290, 430), (1318, 375), (1338, 332), (1355, 288), (1361, 250)), (0, 0, 0), Y, Zv, taper(.026, .0115, .03, .19), .017, S((1240, 520), (1180, 520), (1100, 500)))
TAILL = fin2(S((1120, 560), (1160, 604), (1200, 645), (1245, 682), (1282, 696)), S((1262, 498), (1274, 530), (1290, 580), (1309, 632), (1317, 672)), (0, 0, 0), Y, Zv, lambda q: .024 + (.0110 - .024) * sm(-.03, -.14, q[..., 1]), .016, S((1240, 470), (1180, 470), (1110, 490)))
ANAL = fin2(S((990, 612), (1022, 616), (1048, 628), (1064, 632)), S((1088, 560), (1086, 592), (1084, 612), (1082, 624)), (0, 0, 0), Y, Zv, lambda q: np.full(q.shape[:-1], .010), .010, S((1080, 540), (1040, 550), (1000, 570)))
def pair(sx, o, W, e0, e1, half, edge, inner): W = np.array(W, float); W /= np.linalg.norm(W); return fin2(e0, e1, np.array(o) * [sx, 1, 1], Y, W * [sx, 1, 1], half, edge, inner)
PEC = [pair(sx, (.148, 0, -.083), (.775, 0, -.632), [(.338, .015), (.368, .058), (.404, .110), (.448, .156), (.490, .186), (.516, .194)], [(.505, .010), (.507, .045), (.516, .085), (.527, .122), (.537, .155), (.535, .178)], taper(.040, .014, .0, .19), .020, [(.49, -.05), (.42, -.06), (.35, -.04)]) for sx in (-1, 1)]
PEL = [pair(sx, (.078, 0, -.112), (.72, 0, -.69), [(.612, -.004), (.634, .028), (.658, .053), (.683, .069), (.699, .073)], [(.706, -.008), (.707, .017), (.710, .037), (.713, .053), (.712, .066)], taper(.015, .008, .0, .06), .012, [(.70, -.035), (.66, -.045), (.62, -.03)]) for sx in (-1, 1)]
FINS = [(DORSAL, .030), (SECOND, .016), (TAILU, .030), (TAILL, .030), (ANAL, .008), *[(f, .022) for f in PEC], *[(f, .012) for f in PEL]]
def F(p):
    d = body(p)
    for f, k in FINS: d = smin(d, f(p), k)
    return d
# 색 경계: 등(파랑)과 배(크림)
LINE = PCH(*np.array([(-.01, .040), (0, .040), (.03, .034), (.064, .022), (.095, .010), (.124, .002), (.16, -.003), (.19, -.006), (.234, -.013), (.276, -.040), (.306, -.066), (.335, -.105), (.36, -.113), (.50, -.115), (.617, -.110), (.66, -.098), (.70, -.085), (.745, -.058), (.79, -.045), (.835, -.040), (.95, -.04)]).T)
def belly(p):      # > 0 = 크림색
    g = LINE(np.clip(p[..., 1], -.01, .95)) - p[..., 2]; g = np.minimum(g, .835 - p[..., 1])
    for f in PEC + PEL: q = f(p); k = (q < body(p)) & (q < .03); s = f.side(p); s = s * np.sign(f.N[2]); g = np.maximum(g, np.minimum(np.minimum(-s - .003, (.022 if f in PEC else .012) - q), (.492 if f in PEC else .694) - p[..., 1])); r = .010 if f in PEC else .007; g = np.where(k, np.minimum(-s * 1.0 - .0005, -f.edge(p) - r), g)
    k = np.minimum.reduce([DORSAL(p), SECOND(p), TAILU(p), TAILL(p)]); a = ANAL(p); k = (k < body(p)) & (k < .03); return np.where(k, -.02, np.where((a < body(p)) & (a < .03), .02, g))
# 입: 앞에서 본 웃는 모양
MW = .134
def mouth(p):      # > 0 = 입 안
    a = np.clip((p[..., 0] / MW) ** 2, 0, 1.2); up = -.0695 + .0225 * a; lo = -.1085 + .0615 * a; g = np.minimum(up - p[..., 2], p[..., 2] - lo); return np.where((p[..., 1] < .31) & (np.abs(p[..., 0]) < MW * 1.02), g, -.05)
def ray(x, z, y1=.30):      # 앞에서 곧장 들어가 몸에 닿는 자리
    a = np.full_like(x, -.02); b = np.full_like(x, y1)
    for _ in range(24): m = (a + b) / 2; s = body(np.stack([x, m, z], -1)) > 0; a = np.where(s, m, a); b = np.where(s, b, m)
    return np.stack([x, (a + b) / 2, z], -1)
def side(y, z, sx):      # 옆에서 곧장 들어가 닿는 자리
    a = np.full_like(y, .30); b = np.zeros_like(y)
    for _ in range(24): m = (a + b) / 2; s = body(np.stack([m, y, z], -1)) > 0; a = np.where(s, m, a); b = np.where(s, b, m)
    return np.stack([a * sx, y, z], -1)
def parts():
    ns = 44; th = np.arange(ns) / ns * 2 * np.pi + np.pi / 2; ss = np.r_[.0035, .010, .020, .033, .048, np.linspace(.065, .30, 14), np.linspace(.318, .90, 34)[0:], .915, .926]; R = [np.array([[0, .0004, float(ST(0) + SB(0)) / 2]])]
    for s in ss: t, b, w = float(ST(s)), float(SB(s)), float(SW(s)); R.append(np.c_[w * np.cos(th), np.full(ns, s), (t + b) / 2 + (t - b) / 2 * np.sin(th)])
    v, P = polar(R, ns); k = len(v); v = np.r_[v, [[0, SE, float(ST(SE) + SB(SE)) / 2]]]; P += [[k - ns + j, k, k - ns + (j + 1) % ns] for j in range(ns)]; loops = []
    for (f, kk), ts, mg in zip(FINS, (np.r_[.16, .28, .41, .54, .67, .79, .89, .96], np.r_[.30, .55, .77, .93], np.r_[.18, .30, .43, .56, .69, .81, .91, .97], np.r_[.20, .36, .52, .68, .82, .93], np.r_[.45, .72, .92], *[np.r_[.14, .26, .39, .53, .67, .80, .90, .97]] * 2, *[np.r_[.30, .52, .74, .92]] * 2), (.008, .004, .006, .006, .003, .007, .007, .004, .004)):
        v, P, L = grow(F, v, P, lambda q: f(q) < mg, f.E0, f.E1, f.N, f.th, ts); loops += L
    m = near(P, len(v), loops, 4); v = relax(F, v, P, m, 14); v = stick(F, v, 2, .006); P = turn(v, P, normal(F, v))
    v, P = refine(F, v, P, lambda q: (np.abs(belly(q)) < .011) & (np.minimum.reduce([f(q) for f in PEC + PEL]) < .03)); v, P = refine(F, v, P, lambda q: (np.abs(mouth(q) + .004) < .024) & (q[:, 1] < .30), 2); v, P, s = knife(F, v, P, belly); mats = np.where(s, 'Belly', 'Blue'); n0 = len(v)
    # 입은 크림색 면 안에서만 자름: 재질을 함께 나르려고 면마다 다시 가름
    v, P, s = knife(F, v, P, mouth); c = np.array([v[p].mean(0) for p in P]); mats = np.where(belly(c) > 0, 'Belly', 'Blue').tolist(); P, L = hole(v, P, s); mats = [x for x, q in zip(mats, s) if not q]; print('  입 둘레', [len(x) for x in L], '입꼬리', v[max(L, key=len)][np.argmax(v[max(L, key=len)][:, 0])].round(3)); L = max(L, key=len)
    n = normal(F, v); ao = ao_of(F, v, n, 1.0); r = v[L]; o_ = n[L].copy(); c = np.stack([r[:, 0] * .86, r[:, 1] * 0, -.083 + .028 * (r[:, 0] / MW) ** 2], -1); q = r - c; q[:, 1] = 0; q = unit(q); n[L] = unit(o_ * .85 - q * .5); V, N, A = [v], [n], [ao]; k = len(v); prev = np.array(L); half = np.abs(r[:, 0]) / MW
    for dp, sh, t, mat, a in ((.0035, .0016, .5, 'Belly', .95), (.010, .0030, .1, 'Belly', .8), (.030, .0040, 0, 'Mouth', .75), (.075, .0100, 0, 'Mouth', .5)):      # 입술 → 입 안
        R = r - o_ * dp * (1 - .75 * half[:, None] ** 3) - q * sh * (1 - .8 * half[:, None] ** 2); V.append(R); N.append(unit(-q + o_ * t)); A.append(np.full(len(R), a)); cur = np.arange(k, k + len(R)); mm = len(R); P += [[int(x) for x in (prev[(j + 1) % mm], prev[j], cur[j], cur[(j + 1) % mm])] for j in range(mm)]; mats += [mat] * mm; prev = cur; k += mm
    # 입 안쪽 막음: 위아래 둘레를 가로로 짝지어 이음
    I = list(map(int, prev)); x = V[-1][:, 0]; i0, i1 = int(np.argmin(x)), int(np.argmax(x)); a = [I[(i0 + j) % mm] for j in range((i1 - i0) % mm + 1)]; b = [I[(i0 - j) % mm] for j in range((i0 - i1) % mm + 1)]; vv = np.concatenate(V); i = j = 0
    while i < len(a) - 1 or j < len(b) - 1:
        if j == len(b) - 1 or (i < len(a) - 1 and vv[a[i + 1], 0] <= vv[b[j + 1], 0]): f = [a[i], b[j], a[i + 1]]; i += 1
        else: f = [a[i], b[j], b[j + 1]]; j += 1
        if len(set(f)) == 3: P.append(f); mats.append('Mouth')
    v, n, ao = np.concatenate(V), np.concatenate(N), np.concatenate(A); N2 = n.copy(); N2[I] = unit(o_ + 1e-6); w = []
    for p, mt in zip(P, mats): w.append(turn(v, [p], N2 if all(x in set(I) for x in p) else n)[0])
    out = [Part('Shark_Body', v, w, mats, n, ao)]
    # 이빨: 위 9 · 아래 8, 둥근 세모뿔
    tv, tp, tn = [], [], []; k = 0
    def tooth(x, up, wd, ln):
        nonlocal k; a = (x / MW) ** 2; z = (-.0695 + .0225 * a) if up else (-.1085 + .0615 * a); d = -1 if up else 1; b = ray(np.array([x]), np.array([z - d * .004]))[0]; nn = normal(body, b[None])[0]; b = b - nn * .0085; tx = unit(np.array([1., 0, 0]) - nn * nn[0]); sl = (.045 if up else .123) * x / MW ** 2 * 1.0; tx = unit(tx + np.array([0, 0, sl]) * .6); dz = np.array([0, 0, d]); dz = unit(dz - tx * (dz @ tx)); dy = np.cross(tx, dz); m = 10; f = np.arange(m) / m * 2 * np.pi; R = []
        for t, r in ((0, 1.), (.30, .90), (.58, .66), (.80, .38), (.94, .16)): R.append(b + dz * (t * ln - .003) + tx * (np.cos(f) * wd * r)[:, None] + dy * (np.sin(f) * wd * .52 * r)[:, None])
        R.append((b + dz * (ln - .003))[None]); q = np.concatenate(R); P = [[i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j] for i in range(4) for j in range(m)] + [[4 * m + j, 4 * m + (j + 1) % m, 5 * m] for j in range(m)]; h = ((q - b) @ dz)[:, None]; g = unit(q - b - dz * h + dz * .25 * wd); g[-1] = dz; tv.append(q); tn.append(g); tp.extend([[i + k for i in p] for p in turn(q, P, g)]); k += len(q)
    for i in range(9): x = (i - 4) * .0250; tooth(x, True, .0132 * (1 - .30 * (abs(i - 4) / 4) ** 2), .0290 * (1 - .50 * (abs(i - 4) / 4) ** 1.5))
    for i in range(8): x = (i - 3.5) * .0250; tooth(x, False, .0126 * (1 - .28 * (abs(i - 3.5) / 3.5) ** 2), .0265 * (1 - .48 * (abs(i - 3.5) / 3.5) ** 1.5))
    out.append(Part('Shark_Teeth', np.concatenate(tv), tp, 'Tooth', np.concatenate(tn)))
    for sx, s in ((-1, 'L'), (1, 'R')):
        def cap3(name, cy, cz, ry, rz, up, bul, mat, nr=5, ns=24):      # 옆 겉면에 붙은 볼록한 원판
            g = []
            for i in range(nr + 1): t = i / nr; a = np.arange(ns if i else 1) / ns * 2 * np.pi; q = side(cy + ry * t * np.cos(a), cz + rz * t * np.sin(a), sx); g.append(q + normal(body, q) * (up + bul * np.sqrt(max(0, 1 - (t * .99) ** 2))))
            vv, PP = polar(g, ns); b = normal(body, side(vv[:, 1], vv[:, 2], sx)); e = np.zeros_like(vv); e[:, 1] = (vv[:, 1] - cy) / ry; e[:, 2] = (vv[:, 2] - cz) / rz; nn = unit(b + e * 1.1 * bul / max(ry, .001)); return Part(name, vv, turn(vv, PP, nn), mat, nn)
        ey, ez = .160, .0415; out += [cap3(f'Shark_Eye_{s}', ey, ez, .0285, .0295, -.003, .0185, 'Eye', 6, 28), cap3(f'Shark_Shine_{s}', ey - .0065, ez + .0135, .0082, .0082, .0128, .0012, 'Shine', 2, 14)]
        q = ray(np.array([sx * .068]), np.array([.0125]))[0]; nn = normal(body, q[None])[0]; a = np.arange(14) / 14 * 2 * np.pi; u = unit(np.cross([0, 0, 1.], nn)); w = np.cross(nn, u); g = [q[None] - nn * .001, q + nn * .0008 + (u * np.cos(a)[:, None] * .0062 + w * np.sin(a)[:, None] * .0078) * .6, q + nn * .0002 + (u * np.cos(a)[:, None] * .0062 + w * np.sin(a)[:, None] * .0078)]; vv, PP = polar(g, 14); g = np.tile(nn, (len(vv), 1)); out.append(Part(f'Shark_Nostril_{s}', vv, turn(vv, PP, g), 'Nostril', g))
        gv, gp, gn = [], [], []; k = 0      # 아가미: 겉면을 따라 휜 가는 홈
        for y0, zt, zb in ((.316, .047, -.066), (.349, .049, -.067), (.383, .046, -.062)):
            t = np.linspace(0, 1, 15); z = zt + (zb - zt) * t; y = y0 + .0135 * np.sin(np.pi * t ** .9) - .010 * t ** 2; c = side(y, z, sx); nn = normal(body, c); tg = unit(np.gradient(c, axis=0)); bb = np.cross(nn, tg); r = .0034 * np.sqrt(np.clip(1 - (2 * t - 1) ** 4, .02, 1)); f = np.linspace(0, 1, 5) * np.pi
            q = np.concatenate([c + nn * (-.0012 + .0022 * np.sin(a)) + bb * (r * np.cos(a))[:, None] for a in f]); m = len(t); g = np.concatenate([unit(nn * (.4 + np.sin(a)) + bb * np.cos(a) * .5) for a in f]); PP = [[i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j] for i in range(4) for j in range(m - 1)]; gv.append(q); gn.append(g); gp += [[i + k for i in p] for p in turn(q, PP, g)]; k += len(q)
        out.append(Part(f'Shark_Gill_{s}', np.concatenate(gv), gp, 'Gill', np.concatenate(gn)))
    for q in out: q.v = q.v - V0
    return out
V0 = np.array([0, .5, 0])      # 몸 가운데가 원점
def shade(mat, p, n, ao):
    c = np.broadcast_to(MATS[mat], p.shape).copy(); p = p + V0
    if mat == 'Blue': c = mix(c, lin('#9bb9d0'), sm(.1, .95, n[:, 2]) * .45); return mix(c, lin('#6385a3'), sm(.1, -.8, n[:, 2]) * .55)
    if mat == 'Belly': return mix(c, lin('#cfcac6'), sm(-.2, -1., n[:, 2]) * .45)
    if mat == 'Mouth': return mix(c, lin('#4f1a20'), sm(.8, .5, ao) * .7)
    return c
if __name__ == '__main__':
    start(); [material(*a) for a in (('Blue', '#7f9db8', .5, .4), ('Belly', '#f0ece4', .55, .35), ('Mouth', '#8c3b3d', .6, .3), ('Tooth', '#fbf7ee', .3, .5), ('Eye', '#1f1d22', .1, .8), ('Shine', '#fffaf4', .3, .5), ('Nostril', '#8b8f96', .7, .2), ('Gill', '#3f5f80', .7, .2))]
    o = build(parts(), shade); save('shark', o, {'Shark': [q.name for q in o]})
