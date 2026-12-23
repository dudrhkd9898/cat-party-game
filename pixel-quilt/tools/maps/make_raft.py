# -*- coding: utf-8 -*-
"""바다 뗏목 미니게임 맵 (2026-12-19 첫 판): 바다 위 판자 뗏목 + 멀리 냥봉섬

실행: python3 make_raft.py            (pip bpy 5.3, numpy, shapely, triangle, scipy, opencv)
  → art/minigame-models/raft-sea-draft.blend      사용자가 열어 다듬을 수 있는 파일
  → pixel-quilt/public/maps/raft-sea.glb          게임용. 뗏목 조각은 하나씩(Plank_00~14, Log_0~2, Rope_cc_l),
                                                  상어·물고기는 따로(Shark, Fish_small, Fish_big), 섬은 종류별로 합침(K_<종류>)
  → pixel-quilt/public/maps/raft-sea.json         뗏목 칸·바다 높이·섬 자리 값
  → pixel-quilt/public/maps/raft-sea-ao.png       땅의 구석 그늘(섬 모래는 거의 트여서 하얀 그림)
  → pixel-quilt/public/maps/raft-sea-shore.png    물가까지 거리(섬 둘레 물거품)
기준: 기획서 9장 '바다 뗏목'(뗏목 약 3×2.2m, 위 판자는 한 방향으로 나란히, 멀리 냥봉섬),
      그림 art/reference/minigame-maps/raft-sea-gemini-2026-12-19.png
좌표: X 오른쪽 · Y 뒤 · Z 위, 단위 m. 원점 = 뗏목 한가운데, 판자 윗면 = 0.
멀리 보이는 섬: 평행 카메라라 멀리 두어도 작아지지 않으므로, 실제 크기로 빚은 섬을 ISL_S 배로 줄여 뗏목 뒤 수평선 자리에 둔다.
"""
import sys, os, math, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np
import bpy
import shapely
import shapely.geometry as sg
from clay import (Geo, Rnd, lin, mixc, fbm, noise1, loop_noise, T, Rz, Rx, Ry, S, rounded, spline_poly, ring_sample, arc,
                  solid, pillow, rock_poly, tube, tube_colors, scene_bvh, bake_ao, clay_material)

ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT_BLEND = os.path.join(ROOT, 'art', 'minigame-models', 'raft-sea-draft.blend')
OUT_DIR = os.path.join(ROOT, 'pixel-quilt', 'public', 'maps'); os.makedirs(OUT_DIR, exist_ok=True)
SEED = int(os.environ.get('SEED', '5'))

PAL = {k: lin(v) for k, v in dict(
    plank='#D79A62', plank_l='#E8B47A', plank_d='#B87C4C', grain='#A86E44', knot='#8A5636',
    bark='#9C6A48', bark_d='#7A5038', wood_end='#E2B27E', wood_ring='#C08A5C',
    rope='#E9D4A8', rope_d='#CDB384',
    shark='#7E93A8', shark_d='#62788E', belly='#F2EEE6', eye='#25262E',
    anchovy='#A9C4D6', anchovy_d='#6F8EA6', fish='#F08A5D', fish_d='#D9684A', fish_fin='#F6B48A',
    rock_l='#CBA295', rock_d='#9C7676', rock_p='#BD8E8A', rock_top='#CFA899', cap='#F1DEC8', cap_low='#E7C9AB',
    sand='#EBCB97', sand_l='#F3DAAA', grass='#ADA764', trunk='#B88C66', crown='#EADBB8', crown_d='#CDBB92',
    boulder='#B8A29C',
).items()}

# ───────────────────────── 뗏목 칸 ─────────────────────────
COLS, ROWS, CELL = 15, 11, 0.2            # 판자 15장(가로 3.0m) × 길이 2.2m(칸 11줄)
X0, Y0 = -COLS * CELL / 2, -ROWS * CELL / 2
PLANK_T = 0.05                            # 판자 두께(윗면 0 → 아래 -0.05)
LOG_R = 0.075; LOG_Y = [-0.85, 0.0, 0.85]; LOG_Z = -PLANK_T - LOG_R + 0.008
SEA_Z = -0.10                             # 바다 높이(통나무가 반쯤 잠김)
ROPE_COLS = [0, 3, 7, 11, 14]             # 묶은 자리(판자 번호)
# 멀리 보이는 섬
ISL_S = (0.2, 0.06, 0.16); ISL_AT = (0.0, 1.77)   # 가로·깊이·높이 배율(깊이를 많이 줄여 수평선에 얇게 앉힘)


def collection(name):
    c = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c); return c


# ───────────────────────── 뗏목 ─────────────────────────
def plank(k, rnd):
    """판자 한 장: Y 로 긴 둥근 상자. 결(Y 방향 줄무늬)·옹이·위는 밝게"""
    w = CELL - 0.012; L = ROWS * CELL
    g = pillow((w, L, PLANK_T), 7.0, 8, bump=0.0)
    # 길이 방향으로 점을 더 촘촘히: pillow 는 면마다 8칸이라 긴 판자에서는 결이 거침 → 색은 점마다 계산하므로 괜찮음
    base = PAL['plank'] * rnd.u(0.9, 1.08); sd = rnd.i(0, 999)
    knots = [(rnd.u(-L / 2 + 0.2, L / 2 - 0.2), rnd.n(w * 0.2)) for _ in range(rnd.i(0, 2))]
    def tint(V, C):
        y = V[:, 1]; x = V[:, 0]; z = V[:, 2]
        grain = noise1(x * 40 + noise1(y, 0.8, sd) * 3.0, 1.0, sd + 1)                 # 결: 가로 자리마다 다른 줄
        streak = np.clip((grain - 0.55) * 4, 0, 1)
        c = mixc(base, PAL['grain'], streak * 0.35)
        c = mixc(c, PAL['plank_l'], np.clip(z / (PLANK_T / 2), 0, 1) * 0.35)               # 윗면은 밝게
        c = mixc(c, PAL['plank_d'], np.clip(-z / (PLANK_T / 2), 0, 1) * 0.6)               # 아랫면은 어둡게
        for (ky, kx) in knots:
            d = np.hypot((y - ky) / 0.05, (x - kx) / 0.03)
            c = mixc(c, PAL['knot'], np.clip(1.2 - d, 0, 1) * 0.6)
        return c
    return g.tint(tint)


def raft_log(rnd):
    L = COLS * CELL + 0.14
    m = 9; xs = np.linspace(-L / 2, L / 2, m)
    path = np.stack([xs, np.zeros(m), np.zeros(m)], 1)
    rad = LOG_R * (1 + 0.06 * (noise1(xs, 1.5, rnd.i(0, 999)) - 0.5) * 2)
    g, meta = tube(path, rad, 14, 'flat', 'flat', up=(0, 0, 1))
    sd = rnd.i(0, 999)
    def barkf(V, C):
        n = fbm(V * np.array([3.0, 16.0, 16.0]) + sd, 2, sd)
        return C * (0.88 + 0.22 * n)[:, None]
    tube_colors(g, meta, PAL['bark'] * rnd.u(0.92, 1.06), end=PAL['wood_end'], ring=PAL['wood_ring'], core=PAL['wood_end'] * 0.95, bark_fn=barkf)
    return g


def lashing(x, y, rnd):
    """판자와 통나무가 엇갈린 자리를 감은 밧줄 두 바퀴"""
    g = Geo()
    for k, dx in enumerate((-0.045, 0.045)):
        n = 22; a = np.linspace(0, 2 * math.pi, n, endpoint=False)
        ry = LOG_R + 0.018; zc = (0.012 + (LOG_Z - LOG_R - 0.012)) / 2; rz = (0.012 - (LOG_Z - LOG_R - 0.012)) / 2
        pts = np.stack([x + dx + 0.02 * np.sin(a) * (1 if k else -1), y + ry * np.cos(a), zc + rz * np.sin(a)], 1)
        # 위쪽은 판자 윗면에 붙고 아래쪽은 통나무를 감싸도록: 위쪽 반은 납작하게
        top = pts[:, 2] > 0
        pts[top, 2] = 0.012 + (pts[top, 2] - 0.012) * 0.12
        pts = np.concatenate([pts, pts[:1]], 0)
        t, meta = tube(pts, 0.011, 6, None, None)
        g.merge(tube_colors(t, meta, PAL['rope'] * rnd.u(0.94, 1.04), bark_fn=lambda V, C: C * (0.9 + 0.1 * np.sin(V[:, 0] * 300 + V[:, 1] * 300))[:, None]))
    return g


# ───────────────────────── 상어·물고기 ─────────────────────────
def shark():
    """예전 상어(2026-12-23부터 게임은 tools/creatures/make_shark.py 의 상어를 씀)"""
    g = Geo(); L = 1.05
    xs = np.linspace(-L / 2, L / 2, 16)
    t = (xs + L / 2) / L                                                                    # 0 꼬리 → 1 코
    rad = 0.13 * np.sin(np.pi * np.clip(t * 0.92 + 0.06, 0, 1)) ** 0.75 + 0.012
    path = np.stack([xs, np.zeros_like(xs), 0.02 * np.sin(np.pi * t)], 1)
    body, meta = tube(path, rad, 14, 'round', 'round', ell=0.82)
    def bodyc(V, C):
        k = np.clip((V[:, 2] + 0.02) / 0.07, 0, 1)                                         # 위는 파랑, 아래는 하얀 배
        return mixc(PAL['belly'], PAL['shark'], k ** 0.8)
    g.merge(tube_colors(body, meta, PAL['shark'], bark_fn=bodyc))
    def fin(base, tip, r0, ell, col):
        p = np.array([base, (np.array(base) * 0.55 + np.array(tip) * 0.45) + np.array([0, 0, 0.0]), tip])
        f, mt = tube(p, np.array([r0, r0 * 0.55, 0.006]), 10, 'round', 'round', ell=ell)
        return tube_colors(f, mt, col)
    g.merge(fin((0.04, 0, 0.09), (-0.12, 0, 0.36), 0.075, 0.28, PAL['shark']))           # 등지느러미(물 위로 보이는 것)
    g.merge(fin((-L / 2 + 0.06, 0, 0.0), (-L / 2 - 0.12, 0, 0.2), 0.05, 0.3, PAL['shark_d']))
    g.merge(fin((-L / 2 + 0.06, 0, -0.01), (-L / 2 - 0.08, 0, -0.14), 0.04, 0.3, PAL['shark_d']))
    for sy in (-1, 1):
        g.merge(fin((0.12, sy * 0.08, -0.05), (-0.02, sy * 0.24, -0.13), 0.045, 0.3, PAL['shark_d']))
        e = pillow((0.035, 0.03, 0.035), 2.0, 3, bump=0.0).tint(lambda V, C: np.tile(PAL['eye'], (len(V), 1)))
        g.merge(e, T(L / 2 - 0.16, sy * 0.085, 0.045))
    return g


def fish(L, rbody, col, col_d, fin_col):
    """물고기: 둥근 몸(X 앞) + 꼬리 + 눈"""
    g = Geo()
    xs = np.linspace(-L / 2, L / 2, 12); t = (xs + L / 2) / L
    rad = rbody * np.sin(np.pi * np.clip(t * 0.85 + 0.1, 0, 1)) ** 0.7 + 0.003
    path = np.stack([xs, np.zeros_like(xs), np.zeros_like(xs)], 1)
    body, meta = tube(path, rad, 12, 'round', 'round', ell=0.55)
    g.merge(tube_colors(body, meta, col, bark_fn=lambda V, C: mixc(np.tile(col, (len(V), 1)), col_d, np.clip(V[:, 2] / rbody * 0.5 + 0.5, 0, 1) * 0.65)))
    for sz in (-1, 1):
        f, mt = tube(np.array([(-L / 2 + rbody * 0.4, 0, 0), (-L / 2 - L * 0.12, 0, sz * L * 0.1), (-L / 2 - L * 0.2, 0, sz * L * 0.17)]), np.array([rbody * 0.35, rbody * 0.22, 0.004]), 8, 'round', 'round', ell=0.25)
        g.merge(tube_colors(f, mt, fin_col))
    for sy in (-1, 1):
        e = pillow((rbody * 0.35, rbody * 0.3, rbody * 0.35), 2.0, 2, bump=0.0).tint(lambda V, C: np.tile(PAL['eye'], (len(V), 1)))
        g.merge(e, T(L / 2 - L * 0.16, sy * rbody * 0.5, rbody * 0.18))
    return g


# ───────────────────────── 멀리 보이는 섬(실제 크기로 빚고 줄임) ─────────────────────────
def strata_rings(rnd, top, bottom, shoulder=0.06, flare=0.09, relief=0.02, wav=0.012):
    bands = []; z = top - shoulder; dark = False
    while z > bottom + 0.04:
        th = rnd.u(0.06, 0.11) if dark else rnd.u(0.12, 0.23)
        zb = max(z - th, bottom)
        base = PAL['rock_d'] if dark else (PAL['rock_p'] if rnd.chance(0.25) else PAL['rock_l'])
        bands.append(dict(z0=z, z1=zb, col=base * rnd.u(0.95, 1.05), off=rnd.u(-relief, relief) + (0.008 if dark else 0.0), k=len(bands)))
        z = zb; dark = not dark
    H = max(top - bottom, 1e-6)
    def d_of(band, zmid):
        fl = flare * ((top - zmid) / H) ** 1.6
        return lambda s, L, info: fl + band['off'] + 0.014 * (loop_noise(info['n'], max(2.0, L / 1.3), seed=band['k'] * 13 + 5) - 0.5)
    def z_of(zb, k, e):
        return lambda s, L, info: zb + e + wav * 2 * (loop_noise(info['n'], max(2.0, L / 1.1), seed=k * 7 + 3) - 0.5)
    rings = [dict(d=d, z=zz, col=PAL['rock_top']) for (d, zz) in arc(shoulder, 3, 0.0, top)]
    rings[-1]['d'] = d_of(bands[0], top - shoulder) if bands else 0.0
    e = 0.007
    for b in bands:
        zm = 0.5 * (b['z0'] + b['z1']); first = b is bands[0]; last = b is bands[-1]
        rings.append(dict(d=d_of(b, zm), z=(b['z0'] if first else z_of(b['z0'], b['k'], -e)), fcol=b['col'], new=first))
        rings.append(dict(d=d_of(b, zm), z=(b['z1'] if last else z_of(b['z1'], b['k'] + 1, e)), fcol=b['col'] * 0.86))
    return rings


def cliff(poly, h, rnd, bottom=-0.05):
    return solid(poly, 0.12, strata_rings(rnd, h, bottom), top=dict(z=h, col=PAL['rock_top']), area=0.08)


def cap(poly, z0, rnd, thick=0.14, over=0.06):
    base = poly.buffer(over, join_style='round')
    L = base.exterior.length; lobes = []
    for i in range(int(L / 0.5)):
        if rnd.chance(0.6):
            p = base.exterior.interpolate(rnd.u(0, L)); lobes.append(p.buffer(rnd.u(0.07, 0.13)))
    shape = rounded(shapely.unary_union([base] + lobes), 0.05)
    r = 0.08; zt = z0 + thick; sd = rnd.i(0, 99)
    def zlow(s, L, info): return z0 - (0.05 + 0.16 * loop_noise(info['n'], max(3.0, L / 0.6), seed=sd) ** 1.5)
    rings = [dict(d=d, z=zz, col=PAL['cap']) for (d, zz) in arc(r, 4, 0.0, zt)]
    rings += [dict(d=0.005, z=lambda s, L, i: (zt - r) * 0.45 + zlow(s, L, i) * 0.55, col=mixc(PAL['cap'], PAL['cap_low'], 0.5)),
              dict(d=0.0, z=lambda s, L, i: zlow(s, L, i) + 0.02, col=PAL['cap_low']),
              dict(d=-0.02, z=zlow, col=PAL['cap_low'] * 0.95), dict(d=-0.12, z=lambda s, L, i: zlow(s, L, i) + 0.04, col=PAL['cap_low'] * 0.85)]
    return solid(shape, 0.08, rings, top=dict(z=lambda xy, dist: zt + 0.05 * (1 - np.exp(-dist / 0.2)), col=PAL['cap'], ease=0.1), area=0.02)


def lolly_tree(rnd, h):
    """둥근 막대 사탕 같은 작은 나무(그림 속 크림색 나무)"""
    g = Geo()
    tr, meta = tube(np.array([(0, 0, 0), (rnd.n(0.02), rnd.n(0.02), h * 0.5), (rnd.n(0.03), rnd.n(0.03), h * 0.75)]), np.array([0.05, 0.04, 0.035]), 8, None, 'round')
    g.merge(tube_colors(tr, meta, PAL['trunk']))
    cr = pillow((h * 0.55, h * 0.55, h * 0.62), 2.1, 4, bump=0.02, seed=rnd.i(0, 99))
    hz = h * 0.31
    g.merge(cr.tint(lambda V, C: mixc(PAL['crown_d'], PAL['crown'], np.clip((V[:, 2] + hz) / (2 * hz), 0, 1))), T(0, 0, h * 0.82))
    return g


def island(rnd):
    """초승달 섬: 가운데 고양이 귀 봉우리, 둘레 지층 절벽 + 크림 덮개, 앞쪽 모래 석호, 작은 나무들"""
    G = {'rock': Geo(), 'cap': Geo(), 'ground': Geo(), 'leaf': Geo(), 'wood': Geo(), 'stone': Geo()}
    outer = sg.Point(0, 0).buffer(1.0, quad_segs=32)
    outer = shapely.affinity.scale(outer, 6.4, 3.0)
    lagoon = shapely.affinity.scale(sg.Point(0, 0).buffer(1.0, quad_segs=32), 3.4, 1.9)
    lagoon = shapely.affinity.translate(lagoon, 0, -1.55)
    land = outer.difference(lagoon).difference(sg.box(-10, -10, 10, -2.2))
    land = rounded(land, 0.25)
    if land.geom_type != 'Polygon': land = max(land.geoms, key=lambda q: q.area)
    sand = solid(land, 0.15, [dict(d=d, z=zz, col=PAL['sand_l']) for (d, zz) in arc(0.12, 3, 0.0, 0.16)] + [dict(d=0.12, z=-0.2, col=PAL['sand'] * 0.9)],
                 top=dict(z=0.16, col=lambda xy, d: mixc(PAL['sand'], PAL['sand_l'], np.clip(1 - d / 0.6, 0, 1) * 0.6)), area=0.08)
    G['ground'].merge(sand)
    # 절벽 덩어리: 뒤쪽과 양 끝(카메라 쪽 석호는 비움). (가운데 x, y, 반폭, 반깊이, 높이)
    blocks = [(-5.1, -0.9, 0.9, 0.8, 1.15), (-4.0, 0.35, 0.85, 0.9, 1.45), (-2.6, 1.3, 0.95, 0.85, 1.25), (-1.3, 1.95, 0.8, 0.7, 1.0),
              (1.35, 1.95, 0.8, 0.7, 1.05), (2.65, 1.3, 0.95, 0.85, 1.3), (4.05, 0.35, 0.85, 0.9, 1.5), (5.15, -0.9, 0.9, 0.8, 1.1),
              (-3.3, -0.75, 0.55, 0.5, 0.65), (3.35, -0.75, 0.55, 0.5, 0.7)]
    for (x, y, hx, hy, h) in blocks:
        pts = [(x + math.cos(a) * hx * rnd.u(0.85, 1.12), y + math.sin(a) * hy * rnd.u(0.85, 1.12)) for a in np.linspace(0, 2 * math.pi, 9, endpoint=False)]
        poly = rounded(sg.Polygon(pts).convex_hull, 0.22)
        G['rock'].merge(cliff(poly, h, rnd)); G['cap'].merge(cap(poly, h, rnd))
    # 가운데 봉우리 + 고양이 귀
    peak = rounded(sg.Polygon([(-1.25, 1.2), (1.25, 1.2), (1.45, 2.4), (0.0, 2.85), (-1.45, 2.4)]), 0.35)
    PH = 2.3
    G['rock'].merge(solid(peak, 0.12, strata_rings(rnd, PH, -0.05, flare=0.35), top=dict(z=lambda xy, d: PH + 0.25 * (1 - np.exp(-d / 0.4)), col=PAL['rock_top'], ease=0.2), area=0.08))
    G['cap'].merge(cap(peak, PH + 0.18, rnd, thick=0.18, over=0.1))
    for sx in (-1, 1):
        ear, meta = tube(np.array([(sx * 0.72, 2.05, PH + 0.2), (sx * 0.8, 2.05, PH + 0.62), (sx * 0.9, 2.05, PH + 0.98)]), np.array([0.5, 0.3, 0.04]), 12, None, 'round', ell=0.6)
        G['cap'].merge(tube_colors(ear, meta, PAL['cap'], bark_fn=lambda V, C: mixc(PAL['cap_low'], PAL['cap'], np.clip((V[:, 2] - PH) / 0.6, 0, 1))))
    # 나무: 모래 위 석호 둘레와 절벽 사이
    spots = [(-2.2, -0.6), (-1.7, 0.4), (-0.7, 0.85), (0.6, 0.9), (1.6, 0.45), (2.25, -0.55), (-3.9, -1.0), (3.95, -1.05), (-0.2, 1.1), (2.9, 0.2), (-2.9, 0.25)]
    for (x, y) in spots:
        if land.buffer(-0.1).contains(sg.Point(x, y)):
            G['leaf'].merge(lolly_tree(rnd, rnd.u(0.55, 0.85)), T(x, y, 0.15))
    # 바다에 솟은 돌
    for (x, y, s) in [(-6.6, -1.7, 0.35), (6.7, -1.8, 0.3), (-5.6, -2.4, 0.2), (5.9, -2.5, 0.24), (-2.2, -2.9, 0.16), (2.4, -3.0, 0.14)]:
        G['stone'].merge(pillow((s * 1.4, s * 1.1, s), 3.0, 4, bump=0.03, seed=rnd.i(0, 99)).tint(lambda V, C: np.tile(PAL['boulder'], (len(V), 1))), T(x, y, s * 0.2))
    return G, land


# ═════════════════════════ 조립 ═════════════════════════
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = clay_material('clay')
rnd = Rnd(SEED)
C = {k: collection(k) for k in ('Raft', 'Creatures', 'Island')}

raft_objs = []
for k in range(COLS):
    x = X0 + (k + 0.5) * CELL
    raft_objs.append(plank(k, rnd).xf(T(x, 0, -PLANK_T / 2)).to_object('Plank_%02d' % k, C['Raft'], MAT, kind='wood'))
for i, y in enumerate(LOG_Y):
    raft_objs.append(raft_log(rnd).xf(T(0, y, LOG_Z)).to_object('Log_%d' % i, C['Raft'], MAT, kind='wood'))
for c in ROPE_COLS:
    for i, y in enumerate(LOG_Y):
        raft_objs.append(lashing(X0 + (c + 0.5) * CELL, y, rnd).to_object('Rope_%02d_%d' % (c, i), C['Raft'], MAT, kind='rope'))

creatures = [shark().to_object('Shark', C['Creatures'], MAT, kind='shark'),
             fish(0.13, 0.02, PAL['anchovy'], PAL['anchovy_d'], PAL['anchovy_d']).to_object('Fish_small', C['Creatures'], MAT, kind='fish'),
             fish(0.36, 0.075, PAL['fish'], PAL['fish_d'], PAL['fish_fin']).to_object('Fish_big', C['Creatures'], MAT, kind='fish')]

G, land = island(rnd)
M_isl = T(ISL_AT[0], ISL_AT[1], SEA_Z) @ S(*ISL_S)
isl_objs = []
for kind, g in G.items():
    if g.n: isl_objs.append(g.xf(M_isl).to_object('Island_' + kind, C['Island'], MAT, kind=kind))

# 구석 그늘: 뗏목은 뗏목끼리, 섬은 섬끼리(섬은 줄인 크기라 재는 거리도 줄임)
from clay import scene_bvh as _bvh
bake_ao(raft_objs, _bvh(raft_objs), dist=0.18, rays=16)
bake_ao(isl_objs, _bvh(isl_objs), dist=0.45 * ISL_S[2], rays=14)

# 땅의 구석 그늘 지도: 섬 모래만 읽음 → 거의 트인 하얀 그림
import cv2
AO_BOX = (-2.0, 1.5, 2.0, 3.5)
cv2.imwrite(os.path.join(OUT_DIR, 'raft-sea-ao.png'), np.full((32, 64), 250, np.uint8))
# 물가까지 거리(섬 둘레 물거품). 섬이 줄어든 만큼 거리도 줄인 섬 기준으로 넓혀 적음(물거품 띠가 섬 크기에 맞게)
land_s = shapely.affinity.translate(shapely.affinity.scale(land, ISL_S[0], ISL_S[1], origin=(0, 0)), ISL_AT[0], ISL_AT[1])
SBOX = (-4.0, 1.0, 4.0, 3.0); SPPM = 96; SHORE_MAX = 2.0; SHORE_K = 3.0
sw = int((SBOX[2] - SBOX[0]) * SPPM); sh = int((SBOX[3] - SBOX[1]) * SPPM)
sx_ = SBOX[0] + (np.arange(sw) + 0.5) / SPPM; sy_ = SBOX[1] + (np.arange(sh) + 0.5) / SPPM
gx, gy = np.meshgrid(sx_, sy_)
dd = shapely.distance(land_s.buffer(0.03), shapely.points(np.stack([gx.ravel(), gy.ravel()], 1))).reshape(sh, sw) * SHORE_K
cv2.imwrite(os.path.join(OUT_DIR, 'raft-sea-shore.png'), np.clip(dd[::-1] / SHORE_MAX * 255, 0, 255).astype(np.uint8))

meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
tri_total = 0
for o in meshes:
    o.data.calc_loop_triangles(); tri_total += len(o.data.loop_triangles)
print('삼각형 수', tri_total)
bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)

# 섬은 종류별로 합쳐 K_<종류>, 뗏목 조각·상어·물고기는 하나씩(게임이 이름으로 찾음)
for o in isl_objs: o.name = 'K_' + o.get('kind')
bpy.ops.object.select_all(action='DESELECT')
for o in meshes: o.select_set(True)
glb = os.path.join(OUT_DIR, 'raft-sea.glb')
bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_yup=True, export_apply=False, export_normals=True, export_texcoords=False,
                          export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True,
                          export_animations=False, export_cameras=False, export_lights=False, export_extras=False)
print('glb', round(os.path.getsize(glb) / 1e6, 2), 'MB')
info = dict(sea_z=SEA_Z, ao=dict(box=AO_BOX, file='raft-sea-ao.png'), shore=dict(box=SBOX, ppm=SPPM, max=SHORE_MAX, file='raft-sea-shore.png'),
            raft=dict(cols=COLS, rows=ROWS, cell=CELL, x0=X0, y0=Y0, plank_t=PLANK_T, log_y=LOG_Y, log_z=LOG_Z, log_r=LOG_R, rope_cols=ROPE_COLS),
            island=dict(at=ISL_AT, s=ISL_S, front=float(land_s.bounds[1]), back=float(land_s.bounds[3])), tris=tri_total)
json.dump(info, open(os.path.join(OUT_DIR, 'raft-sea.json'), 'w'), ensure_ascii=False, indent=1)
print('끝', json.dumps(info['island']))
