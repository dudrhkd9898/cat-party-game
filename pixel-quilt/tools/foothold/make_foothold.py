# 둥근 캣워커 + 발바닥 발판(2026-12-23). v1 캣워커(src/island-catwalk.js 의 PIECE·GROUND·REST)와 같은 구성·치수를 둥글고 통통하게. 고양이 귀·손 모양 없음, 나무 홈·무늬 없음(사용자가 블렌더로 그림).
# 발바닥 = 사용자가 만든 모델(art/foothold/paw-user-2026-12-23.blend 의 Circle·Mball.007): 모양 그대로, 게임용으로 면만 줄임.
# 실행: python3 make_foothold.py → public/foothold/foothold.glb(게임, 점 색) + art/foothold/catwalk-round-paint.blend(색칠용: 부품마다 UV + 그림 한 장)
# 좌표: 벽 = y 0, 벽에서 나오는 쪽 = -y, 서는 높이 = z 0 / 땅에 놓는 것은 땅 = z 0
import os, math, numpy as np, bpy, bmesh
from shapely.geometry import Polygon, LineString
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); ART = os.path.join(ROOT, '..', 'art', 'foothold')
def lin(h): c = np.array([int(h[i:i+2], 16) for i in (1, 3, 5)]) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
WOOD, WOOD2, PLATE, ROPE, BLUE, CORAL = '#e8b06c', '#d5955a', '#ffffff', '#f1dcb2', '#6fa3dc', '#f58a6e'

# ---- 모양 만들기: 모두 (점, 면) = 사각형 면. 색은 부품 하나에 하나 ----
def rot(v, axis, deg): a = math.radians(deg); c, s = math.cos(a), math.sin(a); M = {'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[axis]; return v @ np.array(M).T
def mv(m, x=0, y=0, z=0): return m[0] + np.array([x, y, z]), m[1], m[2]
def tn(m, axis, deg): return rot(m[0], axis, deg), m[1], m[2]
def rb(w, d, h, r, col=WOOD, puff=(0, 0, .5), mid=3):                # 둥근 상자(전체 크기 w·d·h, 모서리 반지름 r). puff = 넓은 면이 부푸는 정도(r 의 몇 배)
    H = np.array([w, d, h]) / 2; r = min(r, H.min() * .999); I = H - r; T = [math.tan(math.radians(a)) for a in (0, 22.5, 45)]
    ax = [np.unique(np.round(np.concatenate([-(I[i] + r * np.array(T)), np.linspace(-I[i], I[i], mid + 1), I[i] + r * np.array(T)]), 7)) for i in range(3)]; V, F, K = [], [], {}
    def pt(p):
        k = tuple(np.round(p, 6))
        if k not in K:
            q = np.clip(p, -I, I); n = p - q; n /= np.linalg.norm(n); x = q + r * n; u = 1 - (x / H) ** 2
            K[k] = len(V); V.append(x + np.array([np.sign(p[i]) * abs(n[i]) * puff[i] * r * u[(i + 1) % 3] * u[(i + 2) % 3] for i in range(3)]))
        return K[k]
    for i in range(3):
        a, b = (i + 1) % 3, (i + 2) % 3
        for s in (-1, 1):
            for j in range(len(ax[a]) - 1):
                for k in range(len(ax[b]) - 1):
                    q = []
                    for u, v in ((j, k), (j + 1, k), (j + 1, k + 1), (j, k + 1)): p = np.zeros(3); p[i] = s * H[i]; p[a] = ax[a][u]; p[b] = ax[b][v]; q.append(pt(p))
                    F.append(q if s > 0 else q[::-1])
    return np.array(V), F, col
def lathe(P, col=WOOD, n=20):                                         # (반지름, 높이) 목록을 z 둘레로 돌림. 처음·끝 반지름 0 = 막힘
    V, F, R = [], [], []
    for r, z in P: R.append([len(V)] * n if r < 1e-6 else list(range(len(V), len(V) + n))); V += [(0, 0, z)] if r < 1e-6 else [(r * math.cos(a), r * math.sin(a), z) for a in np.arange(n) * 2 * math.pi / n]
    for a, b in zip(R, R[1:]):
        for i in range(n): f = list(dict.fromkeys([a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]])); F.append(f)
    return np.array(V, float), F, col
def puck(r, h, e, col=WOOD, n=20, dome=.15):                          # 둥근 원판·기둥(아래 z 0, 위 z h), 모서리 e
    c = [(e * (1 - math.cos(t)), e * (1 - math.sin(t))) for t in np.linspace(0, math.pi / 2, 5)]
    lo = [(r - e + e * math.sin(t), e - e * math.cos(t)) for t in np.linspace(0, math.pi / 2, 5)]; hi = [(a, h - b) for a, b in reversed(lo)]
    return lathe([(0, 0), ((r - e) * .6, 0)] + lo + hi + [((r - e) * .6, h + e * dome), (0, h + e * dome * 1.3)], col, n)
def rod(a, b, r, col=WOOD, n=12):                                     # 끝이 둥근 막대
    a, b = np.array(a, float), np.array(b, float); d = b - a; L = np.linalg.norm(d); P = [(r * math.sin(t), -r * math.cos(t)) for t in np.linspace(0, math.pi / 2, 4)] + [(r, L)] + [(r * math.cos(t), L + r * math.sin(t)) for t in np.linspace(0, math.pi / 2, 4)[1:]]; P[-1] = (0, L + r)
    v, f, c = lathe(P, col, n); z = d / L; x = np.cross([0, 1, 0] if abs(z[1]) < .9 else [1, 0, 0], z); x /= np.linalg.norm(x); return v @ np.stack([x, np.cross(z, x), z]) + a, f, c
def tube(P, r, col, n=8):                                             # 휘는 줄
    P = np.array(P, float); V, F = [], []
    for i, p in enumerate(P):
        t = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; t /= np.linalg.norm(t); s = np.cross(t, [0, 1, 0]); s /= np.linalg.norm(s); u = np.cross(s, t); V += [p + r * (math.cos(a) * s + math.sin(a) * u) for a in np.arange(n) * 2 * math.pi / n]
    for i in range(len(P) - 1): F += [[i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k] for k in range(n)]
    return np.array(V), F + [list(range(n))[::-1], [(len(P) - 1) * n + k for k in range(n)]], col
def outline(pts, r, c, n=48):                                         # 다각형 모서리를 둥글린 윤곽을 가운데 c 에서 본 각도 n 개로
    ring = Polygon(pts).buffer(-r, 24).buffer(r, 24).exterior; out = []
    for a in np.arange(n) * 2 * math.pi / n: g = ring.intersection(LineString([c, (c[0] + 9 * math.cos(a), c[1] + 9 * math.sin(a))])); out.append((g.x, g.y) if g.geom_type == 'Point' else list(g.geoms)[0].coords[0])
    return np.array(out)
def slab(O, c, t, col, hole=None, e=None):                            # 세운 판(윤곽 O: x·z, 두께 t: y). hole = 동그란 구멍 반지름
    n = len(O); e = e or t / 2; D = O - c; L = np.linalg.norm(D, axis=1)[:, None]; U = D / L; rows = []
    A = np.linspace(-90, 90, 7); edge = [(L - e + e * math.cos(math.radians(a)), (t / 2 - e) * np.sign(a) + e * math.sin(math.radians(a))) for a in A]
    if hole: inn = [(np.full_like(L, hole + e - e * math.cos(math.radians(a))), (t / 2 - e) * np.sign(a) + e * math.sin(math.radians(a))) for a in A[::-1]]; rows = edge + inn
    else: rows = [((L - e) * k, -t / 2 - e * .25 * (1 - k)) for k in (.02, .5)] + edge + [((L - e) * k, t / 2 + e * .25 * (1 - k)) for k in (.5, .02)]
    V = np.concatenate([np.c_[c[0] + U[:, 0] * r[:, 0], np.full(n, y), c[1] + U[:, 1] * r[:, 0]] for r, y in rows]); m = len(rows); F = []
    for i in range(m if hole else m - 1): F += [[i * n + k, i * n + (k + 1) % n, ((i + 1) % m) * n + (k + 1) % n, ((i + 1) % m) * n + k] for k in range(n)]
    return V, F + ([] if hole else [list(range(n))[::-1], [(m - 1) * n + k for k in range(n)]]), col

# ---- v1 부품을 둥글게 ----
TH = .07                                                              # 널 두께(v1 은 4.5cm)
def boards(w, ys, d, ox=()): return [mv(rb(w + (.02 if i else 0), d, TH, .032), ox[i] if ox else 0, y, -TH / 2 - .004) for i, y in enumerate(ys)]
def brace(x, out, drop): return rod((x, .03, -TH - drop), (x, -out, -TH + .006), .026, WOOD2)
def plate(w, h): r = min(w, h) * .30; T = .045; return mv(slab(outline([(-w/2, T - h), (w/2, T - h), (w/2, T), (-w/2, T)], r, (0, T - h/2)), np.array([0, T - h/2]), .062, '#ffffff'), 0, -.016, 0)      # 등판: 모서리가 둥근 판
ROUND = {
    'WideBoard': boards(.58, (-.105, -.285), .172, (-.006, .008)) + [brace(-.18, .25, .20), brace(.18, .25, .20)], 'WidePlate': [plate(.54, .33)],
    'SmallBoard': boards(.39, (-.095, -.232), .130, (.004, -.005)) + [brace(0, .19, .17)], 'SmallPlate': [plate(.36, .29)],
    'PegBoard': [mv(tn(puck(.085, .44, .04, WOOD, 20, .5), 'x', 90), 0, .06, -.088)], 'PegPlate': [plate(.24, .24)],
}
def feet(xs, ys, h, r): return [mv(puck(r, h, r * .5, WOOD2, 14), x, y, 0) for x in xs for y in ys]
GROUND = {'GWideBoard': [mv(b, 0, .195, .15 + .004) for b in boards(.58, (-.105, -.285), .172, (-.006, .008))] + feet((-.19, .19), (-.08, .08), .10, .045),
    'GSmallBoard': [mv(rb(.40, .30, TH, .032), 0, 0, .22 - TH / 2 - .004)] + feet((-.13, .13), (-.075, .075), .17, .036), 'GStump': [puck(.150, .36, .032, WOOD2, 24)]}
BRACE = {'WideBrace': [brace(-.15, .27, .20), brace(.15, .27, .20)], 'SmallBrace': [brace(0, .21, .17)], 'GPawStump': [puck(.13, .24, .045, WOOD2, 24)]}
def pillow(w, d, h, col): return rb(w, d, h, h * .49, col, (0, 0, .75), 4)
def house():
    hw, hh, hd, top, pk = .54, .40, .46, .075, .20; O = outline([(-hw / 2, 0), (hw / 2, 0), (hw / 2, hh), (0, hh + pk), (-hw / 2, hh)], .07, (0, .20)); c = np.array([0, .20]); o = [mv(rb(hw + .14, hd + .14, .075, .035, WOOD2), 0, 0, .0375)]
    o += [mv(slab(O, c, .06, WOOD, .135), 0, -hd / 2 + .03, top - .01), mv(slab(O, c, .06, WOOD), 0, hd / 2 - .03, top - .01)] + [mv(rb(.06, hd, hh, .028, WOOD, (.5, 0, 0)), s * (hw / 2 - .03), 0, top + hh / 2 - .01) for s in (-1, 1)]
    a = math.degrees(math.atan2(pk, hw / 2)); Lr = math.hypot(pk, hw / 2) + .10
    o += [mv(tn(mv(rb(Lr, hd + .13, .07, .034, WOOD2), s * (Lr / 2 - .035), 0, 0), 'y', s * a), 0, 0, top + hh + pk + .012) for s in (-1, 1)]; return o + [mv(pillow(.34, .24, .055, CORAL), 0, -hd / 2 - .20, .028)]
def hammock():
    r, fh, fw = .24, .35, .58; o = [mv(rb(.065, .065, fh + .02, .03, WOOD2), x * fw / 2, y * fw / 2, fh / 2 + .01) for x in (-1, 1) for y in (-1, 1)]
    o += [mv(rb(fw + .10, .085, .06, .029), 0, s * fw / 2, fh + .02) for s in (-1, 1)] + [mv(rb(.085, fw + .10, .06, .029), s * fw / 2, 0, fh + .055) for s in (-1, 1)]
    a = np.arange(33) * 2 * math.pi / 32; return o + [lathe([(r + .022 + .026 * math.cos(t), fh + .03 + .026 * math.sin(t)) for t in np.arange(11) * 2 * math.pi / 10], WOOD2, 32)]
def bed():
    R, w = .23, .54; v, f, c = rb(w, math.radians(164) * R, .055, .027, WOOD, (0, 0, 0), 14); a = v[:, 1] / R; q = R - v[:, 2]; o = [(np.c_[v[:, 0], np.sin(a) * q, R + .085 - np.cos(a) * q], f, c)]
    v, f, c = rb(w - .10, math.radians(112) * R, .05, .024, BLUE, (0, 0, .5), 8); a = v[:, 1] / R; q = R - .045 - v[:, 2]; o += [(np.c_[v[:, 0], np.sin(a) * q, R + .085 - np.cos(a) * q], f, c)]
    o += [mv(puck(.036, .13, .016, WOOD2, 14), x, y, 0) for x in (-.18, .18) for y in (-.10, .10)]; O = outline([(-.27, .0), (.27, .0), (.27, .20), (.22, .34), (.10, .40), (-.10, .40), (-.22, .34), (-.27, .20)], .08, (0, .18))
    return o + [mv(slab(O, np.array([0, .18]), .06, WOOD), 0, R + .035, .13)]
def scratch(H=1.35): return [puck(.062, H, .02, WOOD2, 18), mv(puck(.092, H - .30, .035, ROPE, 20), 0, 0, .17), mv(puck(.19, .075, .035, WOOD, 26), 0, 0, H - .02)] + [mv(rb(.54, .095, .06, .029, WOOD2), 0, 0, .03), mv(rb(.095, .54, .06, .029, WOOD2), 0, 0, .031)]
def bridge(L=1.0, n=7):
    sg = .11; z = lambda t: -sg * 4 * t * (1 - t); o = []
    for i in range(n): t = (i + .5) / n; o.append(mv(tn(rb(.112, .32, .048, .023), 'y', -math.degrees(math.atan2(-sg * 4 * (1 - 2 * t), L))), (t - .5) * L, 0, z(t) - .024))
    return o + [tube([((t - .5) * L, s * .12, z(t) - .052) for t in np.linspace(0, 1, 13)], .015, ROPE) for s in (-1, 1)]
# ---- 발판 위에 올려놓는 물건(칸 종류, 2026-12-23 사용자: 색 말고 물건으로). 바닥 z 0, 가운데 x·y 0, 앞 = -y ----
def ball(x, y, z, r, col, n=14, sq=1): return mv(lathe([(r * math.sin(t), -r * sq * math.cos(t)) for t in np.linspace(0, math.pi, 9)], col, n), x, y, z)
def crown(R=.088, h=.150, t=.020, n=60, k=5):
    P = [(.5, .05), (.5, .3), (.5, .6), (.5, .92), (.28, .99), (-.28, .99), (-.5, .92), (-.5, .6), (-.5, .3), (-.5, .05), (-.28, 0), (.28, 0)]; a = np.arange(n) * 2 * math.pi / n - math.pi / 2; tall = .50 + .50 * np.abs(np.cos(k * (a + math.pi / 2) / 2)) ** 1.5; V = []
    for u, v in P: z = h * v * tall; q = R * (1 + .30 * z / h) + u * t; V.append(np.c_[q * np.cos(a), q * np.sin(a), z])
    m = len(P); F = [[i * n + j, i * n + (j + 1) % n, ((i + 1) % m) * n + (j + 1) % n, ((i + 1) % m) * n + j] for i in range(m) for j in range(n)]; G = '#ffc62e'; o = [(np.concatenate(V), F, G)]
    c = np.arange(13) * 2 * math.pi / 12; o.append(lathe([(R + .004 + .016 * math.cos(q), .017 + .016 * math.sin(q)) for q in c], '#f0a51c', 36))
    for i in range(k): b = 2 * math.pi * i / k - math.pi / 2; q = R * 1.30; o.append(ball(q * math.cos(b), q * math.sin(b), h + .006, .019, G)); b += math.pi / k * 0; q = R * 1.09 + .010; o.append(ball(q * math.cos(b), q * math.sin(b), .062, .015, '#ee5f58', 12))
    return o
def carton(w=.200, d=.165, h=.125):
    C, I, L = '#c4905f', '#a8744a', .012; o = [mv(rb(w, d, .014, .006, I), 0, 0, .010)] + [mv(rb(w, .012, h, .0055, C), 0, s * (d / 2 - .006), h / 2) for s in (-1, 1)] + [mv(rb(.012, d, h, .0055, C), s * (w / 2 - .006), 0, h / 2) for s in (-1, 1)]
    o += [mv(tn(mv(rb(w - .008, .075, .011, .005, '#d6a675'), 0, s * .036, 0), 'x', -s * 28), 0, s * (d / 2 - .004), h - .001) for s in (-1, 1)]                                         # 바깥으로 벌어진 뚜껑
    o += [mv(tn(mv(rb(.070, d - .008, .011, .005, '#d6a675'), s * .034, 0, 0), 'y', s * 34), s * (w / 2 - .004), 0, h - .001) for s in (-1, 1)]; return o + [mv(rb(.040, .014, h * .62, .006, '#f3e2bd'), 0, -d / 2 + .004, h * .34)]
def hive():
    P, z = [(0, 0)], 0
    for R, t in ((.082, .046), (.100, .050), (.092, .046), (.070, .040), (.040, .034)): q = t / 2; P += [(R - q + q * math.cos(a) * 1.25, z + q + q * math.sin(a)) for a in np.linspace(-1.15, 1.15, 7)]; z += t * .90
    P += [(.016, z + .008), (0, z + .010)]; return [lathe(P, '#f5b52f', 28), mv(tn(ball(0, 0, 0, .029, '#5b3420', 18, .62), 'x', 90), 0, -.090, .068)]
LEVER = [mv(rb(.165, .120, .050, .024, '#6f8ea6'), 0, 0, .025), mv(rb(.085, .034, .012, .0055, '#3e5566'), 0, 0, .052)], [rod((0, 0, .03), (0, 0, .165), .012, '#dfe6ea'), ball(0, 0, .185, .033, '#ee5f58', 18)]      # 받침 / 막대(뿌리 z .03 을 축으로 기울임)
def bell(): return [lathe([(0, .0), (.060, .0), (.071, .006), (.072, .018), (.060, .034), (.050, .062), (.044, .086), (.030, .106), (0, .113)], '#ffc62e', 26), ball(0, 0, -.004, .017, '#c9811a', 12), mv(ball(0, 0, 0, .014, '#f0a51c', 12), 0, 0, .118)]
BELL = [mv(rb(.034, .044, .200, .016, WOOD2), s * .088, 0, .100) for s in (-1, 1)] + [mv(rb(.240, .052, .038, .018, WOOD2), 0, 0, .206)] + [mv(rb(.052, .110, .022, .0105, WOOD2), s * .088, 0, .011) for s in (-1, 1)]
ITEM = {'Crown': crown(), 'Box': carton(), 'Hive': hive(), 'LeverBase': LEVER[0], 'LeverStick': LEVER[1], 'BellFrame': BELL, 'BellBody': bell()}
REST = {'House': house(), 'Hammock': hammock(), 'Bed': bed(), 'PadBase': [mv(rb(.54, .46, .06, .029, WOOD2), 0, 0, .03)], 'PadCushion': [mv(pillow(.42, .36, .085, BLUE), 0, 0, .092)], 'Scratcher': scratch(), 'Bridge': bridge(),
        'Fold': [mv(rb(.150, .36, .046, .021), x, 0, -.023) for x in (-.082, .082)] + [rod((x, -.165, -.030), (x, .165, -.030), .021, WOOD2, 10) for x in (-.17, .17)],      # 접이식 다리 한 마디(길이 0.34m = 이음 막대 사이)
        'RopeSeg': [tube([(0, 0, 0), (0, 0, -.10), (0, 0, -.20)], .019, ROPE, 8), ball(0, 0, -.20, .036, ROPE, 12, .8)]}      # 매듭 밧줄 한 마디(0.2m, 매듭은 아래)
g = np.linspace(0, math.pi / 2, 9); GLASS = [lathe([(.24 * math.sin(t), .38 - .24 * math.cos(t)) for t in g], '#dff2ff', 32)]

# ---- 블렌더로 ----
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def build(name, parts, shade=False):
    V, F, C, k = [], [], [], 0
    for v, f, c in parts: V.append(v); F += [[i + k for i in q] for q in f]; C.append(np.tile(lin(c) if isinstance(c, str) else c, (len(v), 1))); k += len(v)
    me = bpy.data.meshes.new(name); me.from_pydata(np.concatenate(V).tolist(), [], F); b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
    if shade: N = np.array([v.normal[:] for v in me.vertices]); k_ = (np.clip(-N[:, 2], 0, 1) ** .8 * .34)[:, None]; C = [np.concatenate(C) * (1 - k_) + np.concatenate(C) * lin('#c79ad0') * 1.05 * k_]      # 아래를 보는 면은 연보라 그늘(참고 영상). 게임용만
    a = me.color_attributes.new('색', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.concatenate(C), np.ones(k)].ravel()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
# 사용자 발바닥: 붙여 온 뒤 게임용 사본만 겹친 점 합치기 + 면 줄이기(모양은 그대로)
with bpy.data.libraries.load(os.path.join(ART, 'paw-user-2026-12-23.blend')) as (src, dst): dst.objects = ['Circle', 'Mball.007']
USER = dst.objects
for o in USER: sc.collection.objects.link(o)
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); MW = {o.name: np.array(o.matrix_world).copy() for o in USER}
def paw(o, want, col):                                                # 베벨 수정자는 뺀 겉면(촘촘한 면에 베벨이 걸려 작은 가시가 생김)
    me = o.data.copy(); M = MW[o.name]; v = np.array([p.co[:] for p in me.vertices]) @ M[:3, :3].T + M[:3, 3]; f = [list(p.vertices) for p in me.polygons]; me = bpy.data.meshes.new('paw'); me.from_pydata(v.tolist(), [], f); b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=.0006); b.to_mesh(me); b.free()
    q = bpy.data.objects.new('tmp', me); sc.collection.objects.link(q); n = tris(q)
    if n <= want: sc.collection.objects.unlink(q); return np.array([p.co[:] for p in me.vertices]), [list(p.vertices) for p in me.polygons], col
    m = q.modifiers.new('d', 'DECIMATE'); m.ratio = want / n; m.use_symmetry = True; m.symmetry_axis = 'X'
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(q.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    v = np.array([p.co[:] for p in me.vertices]); f = [list(p.vertices) for p in me.polygons]; sc.collection.objects.unlink(q); return v, f, col
jc = np.array(USER[1].data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3]); body, jelly = paw(USER[0], 3600, '#fff8ef'), paw(USER[1], 2912, jc); jelly[0][:, 2] += .003
yb, zt = body[0][:, 1].max(), jelly[0][:, 2].max(); PAW = {}
for n, s, gap in (('WidePaw', .84, -.012), ('SmallPaw', .63, -.012)): PAW[n] = [((v - [0, yb, zt]) * s + [0, gap, 0], f, c) for v, f, c in (body, jelly)]
yc = (body[0][:, 1].max() + body[0][:, 1].min()) / 2; PAW['GPaw'] = [((v - [0, yc, zt]) * .84 + [0, 0, 0], f, c) for v, f, c in (body, jelly)]
print('발바닥 크기', {k: np.round(np.ptp(np.concatenate([p[0] for p in q]), 0), 3).tolist() for k, q in PAW.items()})
game = {n: build(n, p, True) for n, p in {**ROUND, **GROUND, **BRACE, **PAW, **ITEM, **REST, 'Glass': GLASS}.items()}
print({n: tris(o) for n, o in game.items()})
for o in sc.objects: o.select_set(o.name in game)
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, 'public', 'foothold', 'foothold.glb'), use_selection=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_materials='NONE', export_texcoords=False)
for o in game.values(): bpy.data.objects.remove(o)

# ---- 색칠용 파일: 부품마다 UV 를 펼치고 바탕색을 그림 한 장에 구움 ----
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 1
def tint(ps, h): return [(v, f, h) for v, f, _ in ps]
def paint(name, parts, x, y, px=1024):
    o = build(name, parts); o.location = (x, y, 0); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.012); bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new(name + '_색', px, px); mat = bpy.data.materials.new(name); mat.use_nodes = True; nt = mat.node_tree; N = nt.nodes; bs = N['Principled BSDF']; bs.inputs['Roughness'].default_value = 1; out = N['Material Output']
    ca = N.new('ShaderNodeVertexColor'); ca.layer_name = '색'; em = N.new('ShaderNodeEmission'); tex = N.new('ShaderNodeTexImage'); tex.image = img; N.active = tex; tex.select = True
    nt.links.new(ca.outputs[0], em.inputs[0]); nt.links.new(em.outputs[0], out.inputs[0]); o.data.materials.append(mat); bpy.ops.object.bake(type='EMIT', margin=8)
    nt.links.new(tex.outputs[0], bs.inputs[0]); nt.links.new(bs.outputs[0], out.inputs[0]); N.remove(em); N.remove(ca); img.pack()
    cu = bpy.data.curves.new(name + '_이름', 'FONT'); cu.body = name; cu.size = .06; cu.align_x = 'CENTER'; t = bpy.data.objects.new(name + '_이름', cu); t.location = (x, y - .62, 0); sc.collection.objects.link(t); return o
W, S, G, Pg = ROUND, ROUND, GROUND, ROUND; x = 0; row = [('둥근_넓은판', W['WideBoard']), ('둥근_넓은판_등판', tint(W['WidePlate'], PLATE)), ('둥근_작은판', W['SmallBoard']), ('둥근_작은판_등판', tint(W['SmallPlate'], PLATE)), ('둥근_원통', W['PegBoard']), ('둥근_원통_등판', tint(W['PegPlate'], PLATE)), ('땅_넓은판', G['GWideBoard']), ('땅_작은판', G['GSmallBoard']), ('땅_그루터기', G['GStump'])]
for i, (n, p) in enumerate(row): paint(n, p, i * .95, 0)
for i, (n, p) in enumerate([('쉼터_집', REST['House']), ('쉼터_투명해먹', REST['Hammock']), ('쉼터_반달침대', REST['Bed']), ('쉼터_방석', REST['PadBase'] + REST['PadCushion']), ('스크래처_기둥', REST['Scratcher']), ('출렁다리_1m', REST['Bridge']), ('접이식다리_한마디', REST['Fold']), ('밧줄_한마디', REST['RopeSeg'])]): paint(n, p, i * 1.35, -2.2)
for i, (n, p) in enumerate([('물건_왕관', ITEM['Crown']), ('물건_상자', ITEM['Box']), ('물건_벌집', ITEM['Hive']), ('물건_레버_받침', LEVER[0]), ('물건_레버_막대', LEVER[1]), ('물건_종_틀', BELL), ('물건_종', ITEM['BellBody'])]): paint(n, p, i * .95, 1.1)
gl = build('쉼터_투명해먹_유리', GLASS); gl.location = (1.35, -2.2, 0); m = bpy.data.materials.new('유리'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.8, .92, 1, 1); b.inputs['Alpha'].default_value = .3; b.inputs['Roughness'].default_value = .08; m.surface_render_method = 'BLENDED'; gl.data.materials.append(m)
for i, (n, p) in enumerate([('발바닥_넓은것', PAW['WidePaw']), ('발바닥_넓은것_받침', BRACE['WideBrace']), ('발바닥_작은것', PAW['SmallPaw']), ('발바닥_작은것_받침', BRACE['SmallBrace']), ('발바닥_땅_기둥', BRACE['GPawStump'])]): paint(n, p, i * .95, 2.2)
for o in USER: o.location.x += 5.2; o.location.y += 3.5; o.name = {'Circle': '내가만든_발바닥_원본', 'Mball.007': '내가만든_젤리_원본'}[o.name]
su = bpy.data.objects.new('해', bpy.data.lights.new('해', 'SUN')); su.data.energy = 3; su.rotation_euler = (math.radians(50), 0, math.radians(30)); sc.collection.objects.link(su); sc.world = bpy.data.worlds.new('하늘'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.6, .75, .85, 1)
bpy.ops.object.select_all(action='DESELECT'); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART, 'catwalk-round-paint.blend'), compress=True)
