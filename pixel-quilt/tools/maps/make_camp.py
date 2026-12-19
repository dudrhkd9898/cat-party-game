# -*- coding: utf-8 -*-
"""뜨거운 군고구마 맵 시안: 냥봉섬 바닷가 언덕 캠프 (2026-12-19 첫 판)

실행: python3 make_camp.py            (pip bpy 5.3, numpy, shapely, triangle)
  → art/minigame-models/potato-camp-draft.blend     사용자가 열어 다듬을 수 있는 파일(물체가 종류별로 나뉘어 있음)
  → pixel-quilt/public/maps/potato-camp.glb         게임용(종류별로 합침, 점 색 + 둘레 가림)
  → pixel-quilt/public/maps/potato-camp.json        카메라·빛·자리 값
  → pixel-quilt/public/maps/potato-camp-ao.png      땅의 구석 그늘 지도(위에서 본 것)
  → pixel-quilt/public/maps/potato-camp-shore.png   물가까지 거리 지도(바다 물거품용)
기준 그림: art/reference/minigame-maps/potato-camp-gemini-2026-12-19.png (+ 기획서 9장 '맵 초안 손질')
만드는 도구는 clay.py (윤곽 올리기·베개 돌·관·천). 좌표: X 오른쪽 · Y 뒤 · Z 위, 단위 m, 원점 = 마당 한가운데(모닥불).
"""
import sys, os, math, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np
import bpy
import shapely
import shapely.geometry as sg
from clay import (Geo, Rnd, lin, mixc, fbm, vnoise, noise1, loop_noise, T, Rz, Rx, Ry, S, rounded, spline_poly, ring_sample, arc,
                  solid, pillow, rock_poly, tube, tube_colors, shell, scene_bvh, bake_ao, clay_material)

ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT_BLEND = os.path.join(ROOT, 'art', 'minigame-models', 'potato-camp-draft.blend')
OUT_DIR = os.path.join(ROOT, 'pixel-quilt', 'public', 'maps'); os.makedirs(OUT_DIR, exist_ok=True)
FIRE_SRC = os.path.join(ROOT, 'art', 'minigame-models', 'campfire-user-2026-12-19.blend')
SEED = int(os.environ.get('SEED', '7'))
ONLY = os.environ.get('ONLY', '')            # 빨리 볼 때: 'terrain' 이면 땅·절벽만

# ───────────────────────── 색(화면 색으로 적고 계산은 선형으로) ─────────────────────────
PAL = {k: lin(v) for k, v in dict(
    rock_l='#CBA295', rock_d='#9C7676', rock_p='#BD8E8A', rock_top='#CFA899',
    cap='#F1DEC8', cap_low='#E7C9AB',
    dirt='#DFB682', dirt_l='#EBC894', dirt_d='#C59E7A', ash='#A8908A',
    grass='#ADA764', grass_l='#C4B76D', grass_d='#969558',
    stone='#D3B7A4', stone2='#C4A998', boulder='#B8A29C', boulder2='#A99490',
    t1='#F2A878', t1_band='#E0895C', t1_in='#6A3328',
    t2='#B4DEC8', t2_band='#74B8A6', t2_in='#2F4640',
    flap='#F7E6C8', rope='#EAD9B6', peg='#B9845A',
    bark='#BC8562', bark_d='#96654A', wood='#E6BC8A', wood_ring='#CC9765', pole='#D7B48B',
    trunk='#A9714F', trunk_l='#C48B63',
    leaf='#87985C', leaf_l='#AEBB6A', leaf_d='#667A48',
    bush='#A6A459', bush_l='#C6BF6C', bush_d='#7C8748',
    tuft='#BDBA62', tuft_l='#DAD27E',
    fl_w='#FFF6EA', fl_p='#F5A9B4', fl_y='#F6D56A', fl_c='#E9A640',
    fire_stone='#C7AB9C', fire_log='#6B4630', coco='#7A5238',
).items()}

# ───────────────────────── 배치 ─────────────────────────
YARD = [(-2.42, -0.95), (-2.6, -0.1), (-2.46, 0.85), (-1.8, 1.36), (-0.6, 1.5), (0.85, 1.48), (1.9, 1.3), (2.5, 0.8), (2.62, -0.1), (2.46, -0.95),
        (1.8, -1.42), (0.5, -1.57), (-1.0, -1.55), (-1.9, -1.38)]
ISLAND = [(-6.2, -1.44), (-3.7, -1.5), (-3.2, -1.7), (-2.6, -2.0), (-1.3, -2.2), (0.4, -2.26), (1.7, -2.18), (2.6, -1.92), (3.15, -1.4), (3.42, -0.5),
          (3.46, 0.6), (3.3, 1.5), (2.95, 2.25), (2.4, 2.85), (1.5, 3.25), (0.0, 3.6), (-6.2, 3.6)]
# 절벽 덩어리: (이름, 윗모양, 높이)  — 왼쪽 벽은 앞으로 올수록 왼쪽으로 물러나 얼굴이 마당 쪽을 봄
CLIFFS = [
    ('BK1', [(-6.2, 2.3), (-3.35, 1.98), (-2.85, 2.1), (-2.7, 2.6), (-2.8, 3.5), (-6.2, 3.5)], 1.02),
    ('BK2', [(-2.95, 2.25), (-2.2, 2.08), (-1.3, 2.18), (-1.15, 2.7), (-1.2, 3.5), (-2.95, 3.5)], 0.88),
    ('BK2s', [(-2.6, 1.86), (-1.85, 1.76), (-1.5, 1.92), (-1.45, 2.4), (-2.65, 2.45)], 0.5),
    ('BK3', [(-1.35, 2.05), (-0.55, 1.92), (0.45, 2.0), (0.72, 2.4), (0.7, 3.5), (-1.35, 3.5)], 1.15),
    ('BK3s', [(0.32, 1.84), (1.02, 1.88), (1.22, 2.25), (1.15, 2.75), (0.38, 2.75)], 0.6),
    ('BK4', [(0.7, 2.62), (1.75, 2.74), (2.0, 3.15), (1.85, 3.55), (0.7, 3.55)], 0.8),
    ('LF1', [(-6.2, 0.95), (-3.6, 0.7), (-3.22, 0.95), (-3.02, 1.6), (-3.1, 2.2), (-6.2, 2.4)], 0.95),
    ('LF2', [(-6.2, -0.86), (-4.25, -0.9), (-3.78, -0.62), (-3.5, 0.1), (-3.55, 0.95), (-6.2, 1.1)], 0.82),
]
SEA_Z = -1.12
TENTS = [dict(name='TentL', at=(-2.5, 0.12), face=math.radians(-33), col='t1'),      # face: 문이 보는 방향(0 = +X). 서로 마주 보되 카메라 쪽으로 조금 돌림
         dict(name='TentR', at=(2.5, 0.12), face=math.radians(213), col='t2')]
FIRE_AT = (0.0, 0.0); FIRE_SCALE = 0.5
# 2026-12-19 사용자: 마당 안 장애물은 크기 절반으로 줄여 다시 배치(장작더미 쪽이 거의 못 지나가서). PROP = 줄이는 배율
PROP = 0.5
RACK = dict(at=(0.66, 0.5), rot=math.radians(30))
BENCH = dict(at=(-1.1, 0.95), rot=math.radians(7))
PALMS = [dict(at=(1.62, 2.12), h=1.55, lean=(-0.22, 0.05), seed=1), dict(at=(2.38, 1.8), h=1.75, lean=(0.2, 0.1), seed=2), dict(at=(2.92, 1.12), h=1.3, lean=(0.3, -0.08), seed=3)]
# 2026-12-19 사용자: 맵 크기 2배(넓이 2배 = 가로·세로 1.41배) · 텐트 절반 · 모닥불 절반 · 던진 고구마가 막히는 장애물 군데군데 · 지나가며 넘어뜨리는 판자 2곳
MAP_S = 1.41
sp = lambda x, y: (round(x * MAP_S, 3), round(y * MAP_S, 3))
YARD = [sp(*q) for q in YARD]; ISLAND = [sp(*q) for q in ISLAND]
CLIFFS = [(n, [sp(*q) for q in pts], h) for (n, pts, h) in CLIFFS]
for _t in TENTS: _t['at'] = sp(*_t['at'])
TENTS[0]['at'] = (-3.18, 0.2); TENTS[1]['at'] = (3.18, 0.2)    # 텐트가 작아져 테두리와 사이에 끼는 틈이 생기지 않게 안쪽으로
for _p in PALMS: _p['at'] = sp(*_p['at'])
TENT_S = 0.5
FIRE_SCALE = 0.25
RACK = dict(at=(0.43, 0.26), rot=math.radians(30))      # 모닥불(작아짐) 옆: 쓰러지면 불 속으로
BENCH = dict(at=(-1.55, 1.3), rot=math.radians(7))
# 그루터기: 고양이도 고구마도 막힘 (x, y, 반지름)
STUMPS = [(-0.55, -1.5, 0.15), (0.95, -1.3, 0.14), (0.2, 1.35, 0.15), (-2.7, 1.25, 0.14), (2.8, -1.25, 0.15), (-2.85, -1.45, 0.13), (0.8, -0.7, 0.12)]
# 판자(데바데처럼): 두 바위 사이에 세워 둔 나무판. 옆을 지나며 냥! 하면 쓰러져 길을 막음. (가운데 x, y, 바위 사이 방향(도), 판자 길이)
PALLETS = [dict(x=-1.75, y=-0.95, rot=0, len=0.9), dict(x=1.75, y=0.95, rot=0, len=0.9)]   # 화면에서 가로로 놓여 세움/쓰러짐이 잘 구별되게
PALLET_POST = 0.2                                        # 양쪽 바위 반지름


def collection(name):
    c = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c); return c


# ───────────────────────── 절벽(지층 띠) ─────────────────────────
def strata_rings(rnd, top, bottom, shoulder=0.06, flare=0.09, relief=0.02, wav=0.012, first_dark=False):
    """윗면 가장자리의 둥근 어깨 + 지층 띠들. 띠마다 색·튀어나온 정도가 다르고 경계는 살짝 물결친다."""
    bands = []; z = top - shoulder; dark = first_dark
    while z > bottom + 0.04:
        t = rnd.u(0.06, 0.11) if dark else rnd.u(0.12, 0.23)
        zb = max(z - t, bottom)
        base = PAL['rock_d'] if dark else (PAL['rock_p'] if rnd.chance(0.25) else PAL['rock_l'])
        bands.append(dict(z0=z, z1=zb, col=base * rnd.u(0.95, 1.05), off=rnd.u(-relief, relief) + (0.008 if dark else 0.0), k=len(bands)))
        z = zb; dark = not dark
    H = max(top - bottom, 1e-6)
    def d_of(band, zmid):
        fl = flare * ((top - zmid) / H) ** 1.6
        def f(s, L, info):
            return fl + band['off'] + 0.014 * (loop_noise(info['n'], max(2.0, L / 1.3), seed=band['k'] * 13 + 5) - 0.5)
        return f
    def z_of(zb, k, e):
        def f(s, L, info):
            return zb + e + wav * 2 * (loop_noise(info['n'], max(2.0, L / 1.1), seed=k * 7 + 3) - 0.5)
        return f
    rings = [dict(d=d - 0.0, z=zz, col=PAL['rock_top']) for (d, zz) in arc(shoulder, 3, 0.0, top)]
    rings[-1]['d'] = d_of(bands[0], top - shoulder) if bands else 0.0
    e = 0.007
    for b in bands:
        zm = 0.5 * (b['z0'] + b['z1'])
        first = b is bands[0]
        rings.append(dict(d=d_of(b, zm), z=(b['z0'] if first else z_of(b['z0'], b['k'], -e)), fcol=b['col'], new=first))
        last = b is bands[-1]
        rings.append(dict(d=d_of(b, zm), z=(b['z1'] if last else z_of(b['z1'], b['k'] + 1, e)), fcol=b['col'] * 0.86))
    return rings


def cliff_block(name, pts, h, rnd, coll):
    poly = rounded(sg.Polygon(pts), rnd.u(0.13, 0.19))
    g = solid(poly, 0.09, strata_rings(rnd, h, -0.02, first_dark=rnd.chance(0.4)), top=dict(z=h, col=PAL['rock_top']), area=0.06)
    ob = g.to_object('Rock_' + name, coll, MAT, kind='rock')
    return ob, poly


def cap_block(name, poly, z0, rnd, coll, thick=None, over=0.045):
    """바위 위의 폭신한 크림 덮개: 가장자리가 들쭉날쭉 흘러내림"""
    thick = thick or rnd.u(0.09, 0.13)
    base = poly.buffer(over, join_style='round')
    L = base.exterior.length; lobes = []
    for i in range(int(L / 0.42)):
        if rnd.chance(0.6):
            p = base.exterior.interpolate(rnd.u(0, L)); lobes.append(p.buffer(rnd.u(0.05, 0.095)))
    shape = rounded(shapely.unary_union([base] + lobes), 0.04)
    r = 0.065; zt = z0 + thick
    def zlow(s, L, info):
        w = loop_noise(info['n'], max(3.0, L / 0.5), seed=int(z0 * 100) + 11) ** 1.5
        return z0 - (0.035 + 0.13 * w)
    def lowc(s, L, info): return PAL['cap_low']
    rings = [dict(d=d, z=zz, col=PAL['cap']) for (d, zz) in arc(r, 4, 0.0, zt)]
    rings += [dict(d=0.004, z=lambda s, L, i: (zt - r) * 0.45 + zlow(s, L, i) * 0.55, col=mixc(PAL['cap'], PAL['cap_low'], 0.5)),
              dict(d=0.0, z=lambda s, L, i: zlow(s, L, i) + 0.02, col=PAL['cap_low']),
              dict(d=-0.014, z=lambda s, L, i: zlow(s, L, i) + 0.004, col=PAL['cap_low'] * 0.96),
              dict(d=-0.045, z=zlow, col=PAL['cap_low'] * 0.9),
              dict(d=-0.10, z=lambda s, L, i: zlow(s, L, i) + 0.03, col=PAL['cap_low'] * 0.85)]
    seed = rnd.i(0, 999)
    def ztop(xy, dist):
        p3 = np.concatenate([xy * 2.4, np.zeros((len(xy), 1)) + seed], 1)
        return zt + 0.04 * (1 - np.exp(-dist / 0.16)) + 0.022 * (fbm(p3, 2, seed) - 0.5)
    g = solid(shape, 0.06, rings, top=dict(z=ztop, col=PAL['cap'], ease=0.09), area=0.011)
    return g.to_object('Cap_' + name, coll, MAT, kind='cap')


# ───────────────────────── 땅·풀 ─────────────────────────
def dirt_color(xy, dist=None):
    r = np.linalg.norm(xy - np.array(FIRE_AT), axis=1)
    p3 = np.concatenate([xy * 0.9, np.zeros((len(xy), 1))], 1)
    n = fbm(p3, 3, 21)
    c = mixc(PAL['dirt'], PAL['dirt_l'], np.clip((n - 0.42) * 3.0, 0, 1) * 0.85)
    worn = np.exp(-((xy[:, 0] / 2.2) ** 2 + (xy[:, 1] / 1.1) ** 2))           # 가운데는 밟혀서 조금 밝음
    c = mixc(c, PAL['dirt_l'], worn * 0.35)
    ash = np.clip(1 - (r - 0.42) / 0.5, 0, 1) ** 1.5                            # 모닥불 둘레는 재가 섞여 조금 어두움
    c = mixc(c, PAL['ash'], ash * 0.38)
    return c


def grass_color(xy, dist=None):
    p3 = np.concatenate([xy * 0.8, np.zeros((len(xy), 1)) + 3.3], 1)
    n = fbm(p3, 3, 5)
    c = mixc(PAL['grass'], PAL['grass_l'], np.clip((n - 0.45) * 4.0, 0, 1))
    c = mixc(c, PAL['grass_d'], np.clip((0.40 - n) * 4.0, 0, 1) * 0.8)
    return c


def lip_rings(t, droop=(0.05, 0.13), seed=1, r=0.05):
    """풀 덮개의 바깥 가장자리: 절벽 위로 둥글게 넘어와 들쭉날쭉 흘러내림"""
    def zlow(s, L, info):
        w = loop_noise(info['n'], max(3.0, L / 0.6), seed=seed) ** 1.4
        return -(droop[0] + (droop[1] - droop[0]) * w)
    rings = [dict(d=d, z=zz, col=None) for (d, zz) in arc(r, 4, 0.0, t)]
    rings += [dict(d=0.004, z=lambda s, L, i: zlow(s, L, i) * 0.5 + (t - r) * 0.5), dict(d=0.0, z=lambda s, L, i: zlow(s, L, i) + 0.018),
              dict(d=-0.014, z=lambda s, L, i: zlow(s, L, i) + 0.003), dict(d=-0.045, z=zlow), dict(d=-0.1, z=lambda s, L, i: zlow(s, L, i) + 0.03)]
    def colf(s, L, info): return grass_color(info['Q'] + 0.0)
    for k, rg in enumerate(rings):
        dark = (0.0, 0.0, 0.0, 0.06, 0.12, 0.18, 0.22, 0.3, 0.4, 0.5)[min(k, 9)]
        rg['col'] = (lambda dk: (lambda s, L, info: grass_color(info['Q']) * (1 - dk)))(dark)
    return rings


def edge_rings(t, r=0.035):
    """풀 덮개가 흙과 만나는 안쪽 가장자리: 둥글게 내려앉음"""
    out = []
    for k in range(5):
        a = k / 4 * math.pi / 2
        out.append(dict(d=-r + r * math.sin(a), z=max(t - r + r * math.cos(a), 0.0) if k < 4 else -0.004,
                        col=(lambda kk: (lambda s, L, info: grass_color(info['Q']) * (1 - 0.05 * kk)))(k)))
    return out


def grass_pad(poly, t, seed, coll, name, ds=0.06, area=0.012, lip=False):
    rings = lip_rings(t, seed=seed) if lip else edge_rings(t)
    def ztop(xy, dist):
        p3 = np.concatenate([xy * 1.3, np.zeros((len(xy), 1)) + seed], 1)
        return t + 0.012 * (fbm(p3, 2, seed) - 0.5) + 0.006 * (1 - np.exp(-dist / 0.12))
    g = solid(poly, ds, rings, top=dict(z=ztop, col=grass_color, ease=0.06), holes_rings=edge_rings(t), area=area)
    return g.to_object(name, coll, MAT, kind='grass')


# ───────────────────────── 돌 ─────────────────────────
def stone(size, rnd, col, npow=None, sub=5, ncut=2, bump=0.035):
    cuts = [((rnd.n(0.12), rnd.n(0.12), 1.0), rnd.u(0.78, 0.86), 0.85)]           # 윗면은 늘 조금 납작하게
    for _ in range(ncut):
        a = rnd.u(0, 2 * math.pi); el = rnd.u(0.25, 1.2)
        cuts.append(((math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el)), rnd.u(0.78, 0.92), rnd.u(0.6, 0.9)))
    g = pillow(size, npow or rnd.u(3.0, 4.2), sub, cuts, bump, 1.5, seed=rnd.i(0, 9999), flat=0.12)
    hz = size[2] / 2
    def tint(V, C):
        k = np.clip((V[:, 2] + hz) / (2 * hz), 0, 1)                      # 아래쪽은 조금 어둡고 위쪽은 밝게
        n = fbm(V * 4.0 + size[0] * 31, 2, 3)
        return np.asarray(col)[None, :] * (0.86 + 0.18 * k)[:, None] * (0.96 + 0.08 * n)[:, None]
    return g.tint(tint)


def border_stones(island, yard, rnd, coll):
    """마당 가장자리의 둥근 돌 테두리(앞쪽과 오른쪽). 텐트 뒤와 들어오는 길은 비움"""
    path = island.buffer(-0.3).exterior
    L = path.length; g = Geo(); s = 0.0; n = 0
    while s < L:
        ln = rnd.u(0.26, 0.5); p = path.interpolate(s + ln / 2); q = path.interpolate(s + ln / 2 + 0.02)
        x, y = p.x, p.y
        keep = (y < 1.4 * MAP_S and x > -2.75 * MAP_S)                                                    # 뒤(절벽 밑)와 왼쪽 들어오는 길은 비움
        if keep and not rnd.chance(0.08):
            ang = math.atan2(q.y - y, q.x - x) + rnd.n(0.12)
            w = rnd.u(0.22, 0.31); h = rnd.u(0.18, 0.28)
            st = stone((ln, w, h), rnd, PAL['stone'] if rnd.chance(0.6) else PAL['stone2'])
            jx, jy = rnd.n(0.015), rnd.n(0.015)
            g.merge(st, T(x + jx, y + jy, h * 0.5 - h * 0.3) @ Rz(ang) @ Rx(rnd.n(0.07)) @ Ry(rnd.n(0.07))); n += 1
        s += ln + rnd.u(0.015, 0.05)
    print('테두리 돌', n)
    return g.to_object('Stones_border', coll, MAT, kind='stone')


def boulder(size, rnd, col=None):
    """큰 바위: 깎인 면이 보이고 모서리는 둥글며, 모서리가 살짝 밝음"""
    col = np.asarray(col if col is not None else PAL['boulder'])
    if max(size) < 0.55:                       # 작은 것은 둥근 조약돌 모양으로(뾰족해지지 않게)
        return stone(size, rnd, col, npow=rnd.u(2.5, 3.0), sub=6, ncut=3, bump=0.04)
    g, edge = rock_poly(size, rnd, npts=rnd.i(22, 26), k=rnd.u(6.5, 7.5), sub=(10 if max(size) > 0.7 else 8))
    hz = size[2] / 2
    def tint(V, C):
        k = np.clip((V[:, 2] + hz) / (2 * hz), 0, 1); n = fbm(V * 2.5 + size[0] * 17, 2, 3)
        return col[None, :] * (0.84 + 0.16 * k)[:, None] * (0.97 + 0.06 * n)[:, None] * (0.96 + 0.12 * edge)[:, None]
    return g.tint(tint)


# ───────────────────────── 통나무·장작 ─────────────────────────
def log(length, r, rnd, seg=12, bark=None, ell=1.0):
    bark = PAL['bark'] * rnd.u(0.9, 1.08) if bark is None else bark
    m = 7; xs = np.linspace(-length / 2, length / 2, m)
    path = np.stack([xs, np.zeros(m), np.zeros(m)], 1)
    rad = r * (1 + 0.05 * (noise1(xs, 3.0 / max(length, 0.2), rnd.i(0, 999)) - 0.5) * 2)
    g, meta = tube(path, rad, seg, 'flat', 'flat', ell=ell, up=(0, 0, 1))
    sd = rnd.i(0, 999)
    def barkf(V, C):
        n = fbm(V * np.array([3.0, 14.0, 14.0]) + sd, 2, sd)
        return C * (0.9 + 0.2 * n)[:, None]
    tube_colors(g, meta, bark, end=PAL['wood'], ring=PAL['wood_ring'], core=PAL['wood'] * 0.97, bark_fn=barkf)
    return g


def firewood_rack(rnd):
    g = Geo(); L = 0.44
    def pole(a, b, r=0.02):
        gg, meta = tube(np.array([a, (np.array(a) + np.array(b)) / 2, b]), r, 8, 'round', 'round')
        return tube_colors(gg, meta, PAL['pole'] * rnd.u(0.94, 1.04))
    for sy in (-1, 1):
        g.merge(pole((-0.31, sy * 0.13, 0.03), (0.31, sy * 0.13, 0.03), 0.022))
        for sx in (-1, 1):
            g.merge(pole((sx * 0.265, sy * 0.13, 0.0), (sx * 0.295, sy * 0.13, 0.47), 0.021))
    r = 0.052; rows = [(4, 0.0), (3, 0.5), (2, 0.0), (1, 0.5)]
    z = 0.052 + r
    for (cnt, _) in rows:
        for k in range(cnt):
            x = (k - (cnt - 1) / 2) * (2 * r + 0.004)
            lg = log(L * rnd.u(0.92, 1.06), r * rnd.u(0.9, 1.06), rnd, seg=10)
            g.merge(lg, T(x, rnd.n(0.012), z) @ Rz(math.pi / 2 + rnd.n(0.03)) @ Rx(rnd.u(0, 6.28)))
        z += r * 1.74
    return g


def bench(rnd):
    g = Geo(); R = 0.145; L = 1.18
    big = log(L, R, rnd, seg=16, bark=PAL['bark'], ell=1.0)
    g.merge(big, T(0, 0, 0.1 + R * 0.92) @ Rx(0.3))
    for sx in (-1, 1):
        g.merge(log(0.4, 0.058, rnd, seg=10, bark=PAL['bark_d']), T(sx * 0.36, 0, 0.056) @ Rz(math.pi / 2 + rnd.n(0.05)))
    # 옆가지 그루터기 하나
    st, meta = tube(np.array([(0, 0, 0), (0.0, 0.02, 0.05), (0.0, 0.05, 0.085)]), np.array([0.04, 0.034, 0.03]), 8, None, 'flat')
    tube_colors(st, meta, PAL['bark'], end=PAL['wood'], ring=PAL['wood_ring'], core=PAL['wood'])
    g.merge(st, T(0.22, 0.02, 0.1 + R * 1.78))
    return g


# ───────────────────────── 텐트 ─────────────────────────
def tent(col, rnd, W2=0.5, H=0.86, L=1.12):
    """A자 텐트. 안쪽 좌표: 마루(용마루)는 Y축, 문은 -Y 쪽. 천은 살짝 처지고 문 자락은 양옆으로 걷어 묶음."""
    cmain = PAL[col]; cband = PAL[col + '_band']; cin = PAL[col + '_in']
    g = Geo()
    av = [0.0, 0.1, 0.22, 0.36, 0.5, 0.64, 0.76, 0.845, 0.875, 0.94, 1.0]            # 밑단 띠 경계에 줄을 촘촘히 두어 띠가 또렷하게
    vv = np.array([-q for q in av[:0:-1]] + av); nu, nv = 13, len(vv)
    u = np.linspace(0, 1, nu)[:, None]; v = vv[None, :]
    a = np.abs(v); side = np.sign(v)
    y = (u - 0.5) * L + 0 * v
    ridge_z = H - 0.028 * np.sin(np.pi * u)
    bx = side * W2 * (1 + 0.035 * np.sin(np.pi * u))
    x = bx * a; z = ridge_z * (1 - a)
    nrm_x = side * H / math.hypot(H, W2); nrm_z = W2 / math.hypot(H, W2)        # 지붕 면의 바깥 방향
    sag = 0.034 * np.sin(np.pi * a) * (0.5 + 0.5 * np.sin(np.pi * u))
    x = x - nrm_x * sag; z = z - nrm_z * sag
    z = z - 0.02 * (1 - np.clip(a / 0.16, 0, 1)) ** 2                              # 마루를 둥글게
    sc = np.sin(2 * np.pi * u) ** 2 * np.clip((a - 0.82) / 0.18, 0, 1) ** 2        # 말뚝 사이의 밑단이 살짝 들림
    z = z + 0.022 * sc; x = x - side * 0.012 * sc
    P = np.stack([x, y + 0 * x, z], -1)
    band = np.clip((a - 0.845) / 0.03, 0, 1)
    shade = 1.0 - 0.06 * a
    co = mixc(cmain * 1.0, cband, band + 0 * u) * (shade + 0 * u)[..., None]
    inn = mixc(cin, cin * 0.55, np.clip((u - 0.05) / 0.6, 0, 1) + 0 * v)            # 안쪽은 깊을수록 어둡게
    g.merge(shell(P, 0.022, co, inn, flip=True))
    # 뒷면(막힌 삼각 벽)
    npq = 9
    p = np.linspace(0, 1, npq)[:, None]; q = np.linspace(0, 1, 7)[None, :]
    yb = L / 2 - 0.035
    bxp = (2 * p - 1) * W2 * 0.965 * (1 - q); bz = q * (H - 0.035) + 0 * p
    by = yb + 0.03 * np.sin(np.pi * p) * np.sin(np.pi * np.clip(q * 1.15, 0, 1))
    Pb = np.stack([bxp, by + 0 * bxp, bz], -1)
    cb = mixc(cmain * 0.93, cband * 0.95, np.clip((0.14 - q) / 0.03, 0, 1) + 0 * p)
    g.merge(shell(Pb, 0.02, cb, cin * 0.55, flip=True))
    # 바닥(안쪽 어두운 깔개)
    fl = sg.Polygon([(-W2 + 0.06, -L / 2 + 0.02), (W2 - 0.06, -L / 2 + 0.02), (W2 - 0.06, L / 2 - 0.08), (-W2 + 0.06, L / 2 - 0.08)])
    def fc(xy, dist): return mixc(cin * 0.9, cin * 0.5, np.clip((xy[:, 1] + L / 2) / (L * 0.6), 0, 1))
    g.merge(solid(rounded(fl, 0.05), 0.08, [dict(d=0.0, z=0.012, col=cin * 0.8), dict(d=0.01, z=0.0, col=cin * 0.8)], top=dict(z=0.012, col=fc), area=0.02))
    # 문 자락 두 장(양옆으로 걷어 묶음)
    y0 = -L / 2 + 0.01
    na, nb = 13, 8
    aa = np.linspace(0, 1, na)[:, None]; bb = np.linspace(0, 1, nb)[None, :]
    zz = (H - 0.06) * (1 - aa) ** 1.0
    half = W2 * (1 - zz / H) * 0.97                                               # 그 높이에서 텐트 반폭
    f_tab = np.interp(aa[:, 0], [0, 0.18, 0.42, 0.62, 0.8, 1.0], [0.0, 0.03, 0.42, 0.8, 0.7, 0.56])
    for k in range(3): f_tab = np.convolve(np.pad(f_tab, 1, mode='edge'), [0.25, 0.5, 0.25], 'valid')
    f = f_tab[:, None]
    gather = np.clip(f / 0.8, 0, 1)                                                # 많이 걷힌 곳일수록 주름이 깊음
    for sgn in (-1, 1):
        xo = sgn * half; xf = sgn * half * f
        xx = xo + (xf - xo) * bb
        fold = 0.012 * np.sin(bb * np.pi * 3.0 + aa * 2.0 + (0.6 if sgn > 0 else 0.0)) * gather * np.sin(np.pi * np.clip(bb, 0, 1)) ** 0.5
        yy = y0 - 0.012 - 0.045 * np.sin(np.pi * bb) * (0.35 + 0.65 * np.sin(np.pi * aa)) - fold - 0.03 * gather * bb
        zf = zz + 0 * bb + 0.02 * gather * np.sin(np.pi * bb) * 0                # 높이는 그대로
        Pf = np.stack([xx, yy, zf + 0 * xx], -1)
        cf = PAL['flap'] * (1.0 - 0.08 * (np.sin(bb * np.pi * 3.0 + aa * 2.0) * 0.5 + 0.5) * gather)[..., None]
        g.merge(shell(Pf, 0.018, cf, PAL['flap'] * 0.8, flip=(sgn > 0)))
        # 묶는 끈
        it = int(round(0.62 * (na - 1))); zt_ = float(zz[it, 0]); hw = float(half[it, 0])
        pa = (sgn * hw * 0.99, y0 + 0.0, zt_); pb = (sgn * hw * 0.78, y0 - 0.07, zt_ - 0.01)
        tie, meta = tube(np.array([pa, ((pa[0] + pb[0]) / 2 + sgn * 0.02, y0 - 0.085, zt_ + 0.004), pb]), 0.009, 6, 'round', 'round')
        g.merge(tube_colors(tie, meta, PAL['rope']))
        kn = pillow((0.04, 0.04, 0.045), 2.2, 2, bump=0.0).tint(lambda V, C: np.tile(PAL['rope'] * 0.95, (len(V), 1)))
        g.merge(kn, T(pb[0], pb[1], pb[2]))
    # 줄과 말뚝(네 귀퉁이)
    for sx in (-1, 1):
        for sy in (-1, 1):
            top = np.array([sx * W2 * (1 - 0.17 / H) , sy * (L / 2 - 0.015), 0.17 - 0.012])
            foot = np.array([sx * (W2 + 0.2), sy * (L / 2 + 0.13), 0.0])
            lean = np.array([sx * 0.045, sy * 0.03, 0.0])
            rp, meta = tube(np.array([top, (top + foot + np.array([0, 0, 0.085])) / 2 - np.array([0, 0, 0.012]), foot + lean + np.array([0, 0, 0.085])]), 0.0065, 6, 'round', 'round')
            g.merge(tube_colors(rp, meta, PAL['rope']))
            pg, meta = tube(np.array([foot - lean * 0.6 + np.array([0, 0, -0.02]), foot + lean * 0.4 + np.array([0, 0, 0.05]), foot + lean * 1.3 + np.array([0, 0, 0.115])]), np.array([0.013, 0.017, 0.019]), 7, None, 'round')
            g.merge(tube_colors(pg, meta, PAL['peg'] * rnd.u(0.92, 1.06)))
    return g


# ───────────────────────── 야자·덤불·풀포기·꽃 ─────────────────────────
def frond(Lf, Wm, rise, droop, rnd, teeth=8, fold=0.5):
    """야자 잎 한 장: 가운데 잎맥을 따라 휘고, 가장자리는 톱니, 가운데가 접힌 두툼한 잎. 안쪽 좌표: 뿌리 = 원점, +X 로 뻗음"""
    nu = teeth * 2 + 3; nv = 5
    u = np.linspace(0, 1, nu)[:, None]; v = np.linspace(-1, 1, nv)[None, :]
    cx = Lf * (u - 0.18 * u ** 2.2 * droop); cz = Lf * (rise * u - droop * u ** 2.1)
    wsm = Wm * np.sin(np.pi * np.clip(u, 0, 1) ** 0.72) ** 0.75 * (1 - 0.25 * u)
    tri = 1.0 - 0.34 * (np.arange(nu) % 2)[:, None] * (np.clip(u * 6, 0, 1) * np.clip((1 - u) * 5, 0, 1))      # 톱니: 한 줄 건너 안으로
    w = wsm * np.where(np.abs(v) > 0.75, tri, 1.0)
    # 톱니 끝이 앞(잎 끝 쪽)을 보게 가장자리 점을 살짝 앞으로
    fw = 0.05 * Lf * (np.abs(v) ** 2) * (1 - (np.arange(nu) % 2)[:, None])
    x = cx + fw + 0 * v
    yy = w * v
    z = cz - fold * wsm * np.abs(v) ** 1.25 - 0.02 * Lf * (np.abs(v) ** 2) * u
    P = np.stack([x + 0 * yy, yy, z + 0 * yy], -1)
    base = mixc(PAL['leaf_d'], PAL['leaf'], np.clip(u * 2.2, 0, 1) + 0 * v)
    co = mixc(base, PAL['leaf_l'], (np.clip(u - 0.25, 0, 1) * 0.75 + 0.35 * np.abs(v) ** 2) * np.ones_like(yy))
    th = 0.02 * (1 - 0.45 * u) * (1 - 0.35 * np.abs(v)) + 0 * yy
    return shell(P, th, co * rnd.u(0.94, 1.06), PAL['leaf_d'] * 0.9)


def palm(at, h, lean, seed):
    rnd = Rnd(1000 + seed); g_w = Geo(); g_l = Geo()
    m = 30; t = np.linspace(0, 1, m)
    bend = np.array([lean[0], lean[1]])
    px = at[0] + bend[0] * h * (t ** 1.8) + 0.05 * np.sin(t * 3.0 + seed); py = at[1] + bend[1] * h * (t ** 1.8)
    pz = h * t - 0.02
    path = np.stack([px, py, pz], 1)
    rings_n = h / 0.105
    rad = (0.098 - 0.04 * t) * (1 + 0.11 * np.abs(np.sin(np.pi * t * rings_n)) ** 0.7) * (1 + 0.35 * np.exp(-t / 0.06))
    tr, meta = tube(path, rad, 10, None, 'round')
    def barkf(V, C):
        k = np.abs(np.sin(np.pi * (V[:, 2] + 0.02) / h * rings_n)) ** 0.7
        return mixc(PAL['trunk'] * 0.9, PAL['trunk_l'], k)
    g_w.merge(tube_colors(tr, meta, PAL['trunk'], bark_fn=barkf))
    top = path[-1]
    crown = pillow((0.2, 0.2, 0.17), 2.2, 3, bump=0.0).tint(lambda V, C: np.tile(PAL['leaf_d'] * 0.9, (len(V), 1)))
    g_l.merge(crown, T(*top))
    nf = 8
    for k in range(nf):
        az = k / nf * 2 * math.pi + rnd.n(0.18) + seed
        low = (k % 2 == 0)
        Lf = h * rnd.u(0.36, 0.44) * (1.0 if low else 0.85); Lf = min(Lf, 0.78)
        fr = frond(Lf, Lf * rnd.u(0.2, 0.25), rnd.u(0.12, 0.3) if low else rnd.u(0.5, 0.78), rnd.u(0.6, 0.85) if low else rnd.u(0.35, 0.5), rnd)
        g_l.merge(fr, T(top[0], top[1], top[2] + 0.03) @ Rz(az) @ T(0.05, 0, 0))
    for k in range(rnd.i(2, 3)):
        az = rnd.u(0, 6.28)
        co = pillow((0.115, 0.115, 0.125), 2.0, 3, bump=0.0).tint(lambda V, C: np.tile(PAL['coco'] * (0.9 + 0.2 * (V[:, 2:3] > 0)), (1, 1)) * np.ones((len(V), 3)))
        g_l.merge(co, T(top[0] + math.cos(az) * 0.09, top[1] + math.sin(az) * 0.09, top[2] - 0.075))
    return g_w, g_l


def bush(r, rnd, n_leaf=None, squash=0.8):
    """둥근 잎 덤불: 속 덩어리 위에 뾰족한 잎을 비늘처럼 겹쳐 붙임"""
    g = Geo(); n_leaf = n_leaf or int(34 * (r / 0.3) ** 1.2)
    core = pillow((2 * r * 0.86, 2 * r * 0.86, 2 * r * squash * 0.86), 2.1, 4, bump=0.03, seed=rnd.i(0, 99))
    g.merge(core.tint(lambda V, C: np.tile(PAL['bush_d'] * 0.92, (len(V), 1))), T(0, 0, r * squash * 0.55))
    ga = math.pi * (3 - math.sqrt(5))
    for i in range(n_leaf):
        zf = 1 - (i + 0.5) / n_leaf * 0.98                    # 위에서 아래로
        el = math.asin(max(-0.2, min(1, zf * 1.15 - 0.15))); az = i * ga + rnd.n(0.12)
        dirv = np.array([math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el)])
        ln = r * rnd.u(0.5, 0.66); wd = ln * rnd.u(0.72, 0.86)
        lf = pillow((ln, wd, ln * 0.3), 2.0, 2, bump=0.0)
        V = lf.verts(); tpos = (V[:, 0] / ln + 0.5)                                        # 0 = 뿌리, 1 = 끝
        V[:, 1] *= np.clip(1.2 - 0.75 * tpos ** 2.2, 0.3, 1.2); V[:, 2] *= np.clip(1.2 - 0.7 * tpos, 0.35, 1.2)
        V[:, 2] += 0.22 * ln * (tpos - 0.4) ** 2                                                # 끝이 살짝 들림
        cl = mixc(PAL['bush'], PAL['bush_l'], np.clip(tpos * 1.3 - 0.25, 0, 1)) * rnd.u(0.93, 1.07)
        cl = mixc(PAL['bush_d'], cl, np.clip(tpos * 3.0, 0.45, 1))
        lf.v = [V]; lf.vc = [cl]
        # 잎을 덤불 겉에 눕혀 붙임: 잎의 +X 가 위·바깥을 보게
        up = np.array([0, 0, 1.0]); tang = up - dirv * (up @ dirv)
        if np.linalg.norm(tang) < 1e-3: tang = np.array([1.0, 0, 0])
        tang /= np.linalg.norm(tang)
        xax = (tang * 0.62 + dirv * 0.78); xax /= np.linalg.norm(xax)
        yax = np.cross(dirv, xax); yax /= np.linalg.norm(yax); zax = np.cross(xax, yax)
        M = np.eye(4); M[:3, 0] = xax; M[:3, 1] = yax; M[:3, 2] = zax
        pos = dirv * np.array([r, r, r * squash]) * 0.8 + np.array([0, 0, r * squash * 0.55])
        M[:3, 3] = pos + xax * ln * 0.22
        g.merge(lf, M)
    return g


def rosette(rnd, r=0.3, n=9):
    g = Geo()
    for k in range(n):
        az = k / n * 2 * math.pi + rnd.n(0.15)
        fr = frond(r * rnd.u(0.85, 1.1), r * 0.2, rnd.u(0.55, 0.95), rnd.u(0.5, 0.75), rnd, teeth=4, fold=0.35)
        g.merge(fr, Rz(az) @ T(0.02, 0, 0.0))
    return g


def tuft(rnd, h=0.15, n=None):
    g = Geo(); n = n or rnd.i(4, 6)
    for k in range(n):
        az = rnd.u(0, 6.28); out = rnd.u(0.2, 0.7); hh = h * rnd.u(0.6, 1.1); w = rnd.u(0.02, 0.028)
        d = np.array([math.cos(az), math.sin(az)])
        t = np.array([0.0, 0.55, 1.0])
        pts = np.stack([d[0] * out * hh * t ** 1.9, d[1] * out * hh * t ** 1.9, hh * t * (1 - 0.18 * out * t)], 1) + np.array([d[0] * 0.012, d[1] * 0.012, -0.01])
        bl, meta = tube(pts, np.array([w, w * 0.78, w * 0.1]), 3, None, None, ell=0.4, up=(-d[1], d[0], 0))
        V = bl.verts(); kk = np.clip(V[:, 2] / max(hh, 1e-6), 0, 1)
        bl.v = [V]; bl.vc = [mixc(PAL['tuft'] * rnd.u(0.9, 1.05), PAL['tuft_l'], kk ** 1.3)]
        g.merge(bl)
    return g


def flower(rnd, col):
    g = Geo(); h = rnd.u(0.07, 0.12); lean = (rnd.n(0.015), rnd.n(0.015))
    st, meta = tube(np.array([(0, 0, 0), (lean[0] * 0.5, lean[1] * 0.5, h * 0.5), (lean[0], lean[1], h)]), 0.0045, 4, None, None)
    g.merge(tube_colors(st, meta, PAL['tuft'] * 0.9))
    for k in range(5):
        a = k / 5 * 6.283 + rnd.u(0, 1)
        pt = pillow((0.04, 0.03, 0.012), 2.0, 1, bump=0.0).tint(lambda V, C: np.tile(col, (len(V), 1)))
        g.merge(pt, T(lean[0], lean[1], h) @ Rz(a) @ T(0.022, 0, 0) @ Ry(-0.35))
    ce = pillow((0.024, 0.024, 0.018), 2.0, 1, bump=0.0).tint(lambda V, C: np.tile(PAL['fl_c'], (len(V), 1)))
    g.merge(ce, T(lean[0], lean[1], h + 0.004))
    return g


# ───────────────────────── 모닥불(사용자 모델) ─────────────────────────
def import_campfire(coll):
    """사용자가 만든 모닥불을 절반 크기로 가져옴: 돌 고리, 장작, 불꽃 덩어리(움직임은 게임 코드가 만듦)"""
    with bpy.data.libraries.load(FIRE_SRC, link=False) as (src, dst):
        dst.objects = [n for n in src.objects if n.startswith('Cube') or n.startswith('Cylinder') or n == 'Sphere']
    stones = [o for o in dst.objects if o.name.startswith('Cube')]; logs = [o for o in dst.objects if o.name.startswith('Cylinder')]
    flame = [o for o in dst.objects if o.name.startswith('Sphere')][0]
    for o in dst.objects: coll.objects.link(o)
    bpy.context.view_layer.update()
    def world_pts(o):
        me = o.data; co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co)
        M = np.array(o.matrix_world); return co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
    allp = np.concatenate([world_pts(o) for o in stones])
    cen = np.array([(allp[:, 0].min() + allp[:, 0].max()) / 2, (allp[:, 1].min() + allp[:, 1].max()) / 2, allp[:, 2].min()])
    ring_d = max(np.ptp(allp[:, 0]), np.ptp(allp[:, 1]))
    out = {}
    def bake(objs, name, col_fn, kind):
        g = Geo()
        for o in objs:
            dg = bpy.context.evaluated_depsgraph_get(); oe = o.evaluated_get(dg); me = oe.to_mesh()
            co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co)
            M = np.array(o.matrix_world); P = co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
            P = (P - cen) * FIRE_SCALE + np.array([FIRE_AT[0], FIRE_AT[1], 0.0])
            g.add(P, [tuple(p.vertices) for p in me.polygons], col_fn(P))
            oe.to_mesh_clear()
        return g.to_object(name, coll, MAT, kind=kind)
    def stone_col(P):
        n = fbm(P * 9.0, 2, 4); k = np.clip(P[:, 2] / 0.16, 0, 1)
        return PAL['fire_stone'][None, :] * (0.8 + 0.22 * k)[:, None] * (0.94 + 0.12 * n)[:, None]
    def log_col(P):
        n = fbm(P * np.array([30.0, 30.0, 30.0]), 2, 9)
        return PAL['fire_log'][None, :] * (0.85 + 0.3 * n)[:, None]
    out['stones'] = bake(stones, 'Fire_stones', stone_col, 'stone')
    out['logs'] = bake(logs, 'Fire_logs', log_col, 'wood')
    # 불꽃: 흔들림 효과는 빼고(게임에서 다시 만듦) 부드럽게 한 단계만 나눈 모양
    for md in list(flame.modifiers):
        if md.type == 'DISPLACE': flame.modifiers.remove(md)
        elif md.type == 'SUBSURF': md.levels = 1
    dg = bpy.context.evaluated_depsgraph_get(); fe = flame.evaluated_get(dg); me = fe.to_mesh()
    co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co)
    M = np.array(flame.matrix_world); P = co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
    P = (P - cen) * FIRE_SCALE + np.array([FIRE_AT[0], FIRE_AT[1], 0.0])
    gf = Geo(); gf.add(P, [tuple(p.vertices) for p in me.polygons], np.tile(lin('#F0784E'), (len(P), 1)))
    fe.to_mesh_clear()
    fo = gf.to_object('Flame', coll, MAT_FLAME, kind='flame')
    out['flame'] = fo
    for o in dst.objects: bpy.data.objects.remove(o, do_unlink=True)
    info = dict(center=[FIRE_AT[0], FIRE_AT[1]], ring_d=float(ring_d * FIRE_SCALE), flame_z0=float(P[:, 2].min()), flame_z1=float(P[:, 2].max()),
                flame_r=float(max(np.ptp(P[:, 0]), np.ptp(P[:, 1])) / 2))
    return out, info


# ═════════════════════════ 조립 ═════════════════════════
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = clay_material('clay'); MAT_FLAME = bpy.data.materials.new('flame'); MAT_FLAME.use_nodes = True
rnd = Rnd(SEED)
C = {k: collection(k) for k in ('Rock', 'Cap', 'Ground', 'Grass', 'Stone', 'Tent', 'Wood', 'Plant', 'Fire')}

island = rounded(sg.Polygon(ISLAND), 0.3)
yard = rounded(spline_poly(YARD, 8), 0.12)
print('마당 크기', [round(v, 2) for v in yard.bounds], '넓이', round(yard.area, 1), 'm²')

# 땅(절벽 옆면 지층 + 흙 윗면)
g = solid(island, 0.11, strata_rings(rnd, 0.0, SEA_Z - 0.25, shoulder=0.05, flare=0.16, relief=0.026), top=dict(z=0.0, col=dirt_color, edge_col=False), area=0.02)
ground = g.to_object('Ground', C['Ground'], MAT, kind='ground')

# 절벽 덩어리와 크림 덮개
cliff_polys = []
for (name, pts, h) in CLIFFS:
    ob, poly = cliff_block(name, pts, h, rnd, C['Rock']); cliff_polys.append(poly)
    cap_block(name, poly, h, rnd, C['Cap'])
cliff_union = shapely.unary_union(cliff_polys)

# 풀 덮개: 섬 가장자리를 넘어 흘러내리는 큰 덮개(마당 자리는 뚫림) + 마당 안 작은 풀 섬
gp = island.buffer(0.05, join_style='round').difference(yard)
if gp.geom_type == 'MultiPolygon': gp = max(gp.geoms, key=lambda q: q.area)
grass_pad(gp, 0.034, 3, C['Grass'], 'Grass_main', ds=0.07, area=0.03, lip=True)
PADS = [(sp(*c), ra, rb) for (c, ra, rb) in [((-1.75, -1.18), 0.3, 0.17), ((1.55, -1.2), 0.26, 0.15), ((2.02, 0.98), 0.24, 0.16), ((-1.55, 1.18), 0.22, 0.13), ((0.3, -1.38), 0.2, 0.11), ((-2.05, 0.7), 0.16, 0.1)]]
for k, ((px, py), ra, rb) in enumerate(PADS):
    pts = []
    for q in range(9):
        a = q / 9 * 6.283; rr = 1 + 0.28 * (rnd.u() - 0.5)
        pts.append((px + math.cos(a) * ra * rr, py + math.sin(a) * rb * rr))
    grass_pad(rounded(spline_poly(pts, 6), 0.03), 0.028, 20 + k, C['Grass'], 'Grass_pad%d' % k, ds=0.045, area=0.006)

border_stones(island, yard, rnd, C['Stone'])
# 큰 바위들: 마당 가장자리 하나(+ 작은 돌), 절벽 밑, 들어오는 길 모퉁이, 바다에 솟은 돌
gb = Geo()
BOULDERS = [((1.5, 1.12, 0.0), (0.46, 0.37, 0.3), 0.3), ((1.08, 1.7, 0.0), (0.2, 0.17, 0.14), 1.1), ((-3.02, 1.55, 0.0), (0.74, 0.62, 0.56), 0.5), ((-0.42, 1.78, 0.0), (0.3, 0.25, 0.21), 2.0),
            ((-3.1, -1.28, 0.0), (0.62, 0.5, 0.42), 0.2), ((-3.3, 0.55, 0.0), (0.5, 0.42, 0.36), 1.3), ((3.92, -1.72, SEA_Z + 0.02), (0.75, 0.6, 0.5), 0.7), ((3.5, -2.35, SEA_Z), (0.4, 0.34, 0.26), 2.2)]
BOULDERS = [((pos[0] * MAP_S, pos[1] * MAP_S, pos[2]), size, rz) for (pos, size, rz) in BOULDERS]
# 판자 양쪽 바위
for pl in PALLETS:
    a = math.radians(pl['rot']); d = pl['len'] / 2 + PALLET_POST - 0.03
    for sgn in (-1, 1):
        BOULDERS.append(((pl['x'] + math.cos(a) * d * sgn, pl['y'] + math.sin(a) * d * sgn, 0.0), (PALLET_POST * 2.2, PALLET_POST * 2.1, 0.42), rnd.u(0, 6.28)))
for (pos, size, rz) in BOULDERS:
    b = boulder(size, rnd, PAL['boulder'] if rnd.chance(0.6) else PAL['boulder2'])
    gb.merge(b, T(pos[0], pos[1], pos[2] + size[2] * 0.5 - size[2] * 0.14) @ Rz(rz))
gb.to_object('Stones_boulders', C['Stone'], MAT, kind='stone')

if ONLY != 'terrain':
    for td in TENTS:
        tg = tent(td['col'], rnd)
        # 텐트 안쪽 좌표의 문(-Y)이 face 방향을 보게 돌림
        tg.xf(T(td['at'][0], td['at'][1], 0.0) @ Rz(td['face'] + math.pi / 2) @ S(TENT_S))
        tg.to_object(td['name'], C['Tent'], MAT, kind='cloth')
    fire, fire_info = import_campfire(C['Fire'])
    rk = firewood_rack(rnd); rk.xf(T(RACK['at'][0], RACK['at'][1], 0) @ Rz(RACK['rot']) @ S(PROP)); rk.to_object('Wood_rack', C['Wood'], MAT, kind='rack')
    bn = bench(rnd); bn.xf(T(BENCH['at'][0], BENCH['at'][1], 0) @ Rz(BENCH['rot']) @ S(PROP)); bn.to_object('Wood_bench', C['Wood'], MAT, kind='wood')
    gw = Geo(); gl = Geo()
    for pd in PALMS:
        a, b = palm(pd['at'], pd['h'], pd['lean'], pd['seed']); gw.merge(a); gl.merge(b)
    # 그루터기: 짧은 통나무를 세워 둠(윗면 = 나이테)
    for (x, y, r) in STUMPS:
        st_ = log(0.22, r, rnd, seg=14)
        gw.merge(st_, T(x, y, 0.11) @ Ry(math.pi / 2) @ Rx(rnd.u(0, 6.28)))
    gw.to_object('Wood_palms', C['Wood'], MAT, kind='wood'); gl.to_object('Plant_palms', C['Plant'], MAT, kind='leaf')
    # 덤불
    gbu = Geo()
    BUSHES = [(sp(*c), r) for (c, r) in [((2.05, 2.25), 0.3), ((2.95, 1.75), 0.26), ((1.35, 2.05), 0.22), ((-3.0, 0.95), 0.27), ((-2.2, 1.72), 0.2), ((3.3, 0.45), 0.2), ((-0.95, 1.78), 0.17), ((3.25, -0.75), 0.17), ((-3.25, -0.72), 0.2)]]
    for (pos, r) in BUSHES:
        gbu.merge(bush(r, rnd), T(pos[0], pos[1], 0.02) @ Rz(rnd.u(0, 6.28)))
    for (pos, r) in [(sp(*c), r) for (c, r) in [((0.12, 1.7), 0.3), ((-1.32, 1.6), 0.24), ((2.78, -1.28), 0.22), ((-2.95, -0.2), 0.2)]]:
        gbu.merge(rosette(rnd, r), T(pos[0], pos[1], 0.03))
    gbu.to_object('Plant_bushes', C['Plant'], MAT, kind='leaf')
    # 풀포기와 꽃: 풀 덮개 위에만, 마당에서는 가장자리 쪽에 조금
    gt = Geo(); gfw = Geo(); placed = 0
    ring_zone = island.buffer(-0.12).difference(yard.buffer(-0.02)).difference(cliff_union.buffer(0.06))
    minx, miny, maxx, maxy = ring_zone.bounds
    tries = 0
    pts_t = []
    while placed < 230 and tries < 14000:
        tries += 1
        x = rnd.u(max(minx, -3.6 * MAP_S), maxx); y = rnd.u(miny, min(maxy, 2.4 * MAP_S))
        if not ring_zone.contains(sg.Point(x, y)): continue
        if any((x - a) ** 2 + (y - b) ** 2 < 0.12 ** 2 for (a, b) in pts_t): continue
        if any((x - td['at'][0]) ** 2 + (y - td['at'][1]) ** 2 < 0.45 ** 2 for td in TENTS): continue
        pts_t.append((x, y)); placed += 1
        gt.merge(tuft(rnd, h=rnd.u(0.09, 0.16)), T(x, y, 0.03))
        if rnd.chance(0.2):
            col = rnd.pick([PAL['fl_w'], PAL['fl_p'], PAL['fl_y'], PAL['fl_w']])
            for q in range(rnd.i(1, 3)):
                gfw.merge(flower(rnd, col), T(x + rnd.n(0.07), y + rnd.n(0.07), 0.03))
    for (px, py), ra, rb in PADS:
        for q in range(2):
            gt.merge(tuft(rnd, h=rnd.u(0.09, 0.14)), T(px + rnd.n(ra * 0.35), py + rnd.n(rb * 0.35), 0.026))
    gt.to_object('Plant_tufts', C['Plant'], MAT, kind='leaf'); gfw.to_object('Plant_flowers', C['Plant'], MAT, kind='leaf')
    print('풀포기', placed)

# ───────────────────────── 규칙용 자리 값(게임 규칙이 읽음: src/game/camp-layout.js) ─────────────────────────
def write_layout():
    # 고양이가 다닐 수 있는 곳 = 흙 마당 + 둘레 풀밭 조금. 돌 테두리·절벽 밑동 안쪽까지만
    play = yard.buffer(0.2, join_style='round').intersection(island.buffer(-0.5)).difference(cliff_union.buffer(0.14))
    if play.geom_type != 'Polygon': play = max(play.geoms, key=lambda g: g.area)
    play = play.simplify(0.02)
    circles = []; boxes = []
    def keep(x, y, r): return play.buffer(r).contains(sg.Point(x, y)) or play.distance(sg.Point(x, y)) < r
    for (pos, size, rz) in BOULDERS:
        r = max(size[0], size[1]) * 0.42
        if pos[2] == 0.0 and keep(pos[0], pos[1], r): circles.append(dict(x=pos[0], y=pos[1], r=round(r, 3), id='boulder'))
    for pd in PALMS:
        if keep(pd['at'][0], pd['at'][1], 0.12): circles.append(dict(x=pd['at'][0], y=pd['at'][1], r=0.12, id='palm'))
    boxes.append(dict(x=BENCH['at'][0], y=BENCH['at'][1], hx=0.6 * PROP, hy=0.17 * PROP, rot=round(BENCH['rot'], 4), id='bench'))
    boxes.append(dict(x=RACK['at'][0], y=RACK['at'][1], hx=0.33 * PROP, hy=0.24 * PROP, rot=round(RACK['rot'], 4), id='rack'))
    tents = []
    for td in TENTS:
        a = td['face']; rot = a + math.pi / 2; d = (math.cos(a), math.sin(a))
        boxes.append(dict(x=td['at'][0], y=td['at'][1], hx=0.52 * TENT_S, hy=0.58 * TENT_S, rot=round(rot, 4), id=td['name']))
        dd = 0.58 * TENT_S + 0.27
        tents.append(dict(name=td['name'], x=td['at'][0], y=td['at'][1], face=round(a, 4), door=[round(td['at'][0] + d[0] * dd, 3), round(td['at'][1] + d[1] * dd, 3)]))
    for (x, y, r) in STUMPS:
        if keep(x, y, r): circles.append(dict(x=x, y=y, r=r, id='stump'))
    js = ('// 자동으로 만든 파일: pixel-quilt/tools/maps/make_camp.py 가 씀(직접 고치지 않음)\n'
          '// 군고구마 캠프 맵의 규칙용 자리 값. 좌표 = 마당 가운데 기준 m (x 오른쪽, y 뒤쪽)\n'
          'export const CAMP = ' + json.dumps(dict(
              bound=[[round(x, 3), round(y, 3)] for x, y in list(play.exterior.coords)[:-1]],
              fire=dict(x=FIRE_AT[0], y=FIRE_AT[1], r=round(0.86 * FIRE_SCALE, 3)), circles=circles, boxes=boxes, tents=tents,
              pallets=[dict(x=pl['x'], y=pl['y'], rot=round(math.radians(pl['rot']), 4), len=pl['len']) for pl in PALLETS],
              box=[round(v, 3) for v in play.bounds]), ensure_ascii=False) + ';\n')
    open(os.path.join(ROOT, 'pixel-quilt', 'src', 'game', 'camp-layout.js'), 'w', encoding='utf-8').write(js)
    print('규칙용 자리 값: 다닐 수 있는 곳 %.1f m², 동그라미 %d, 네모 %d' % (play.area, len(circles), len(boxes)))
write_layout()

# ───────────────────────── 구석 그늘 ─────────────────────────
import time
t0 = time.time()
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
bvh = scene_bvh(meshes)
bake_ao([o for o in meshes if o.get('kind') not in ('flame',)], bvh, dist=0.42, rays=18)
print('구석 그늘(점마다) %.1f초' % (time.time() - t0))

# 땅의 구석 그늘 지도(위에서 본 것): 땅·풀을 뺀 물체가 땅 가까이를 얼마나 가리는지
t0 = time.time()
BOX = (-4.6 * MAP_S, -2.7 * MAP_S, 4.6 * MAP_S, 3.9 * MAP_S); PPM = 64
W_ = int((BOX[2] - BOX[0]) * PPM); H_ = int((BOX[3] - BOX[1]) * PPM)
others = [o for o in meshes if o.get('kind') not in ('ground', 'grass', 'flame', 'rack')]
bvh2 = scene_bvh(others)
from mathutils import Vector
hem = []
NR = 14
for i in range(NR):
    u1 = (i + 0.5) / NR; u2 = (i * 0.61803398875) % 1.0; r_ = math.sqrt(u1); th = 2 * math.pi * u2
    hem.append(Vector((r_ * math.cos(th), r_ * math.sin(th), math.sqrt(1 - u1))))
ao = np.ones((H_, W_), np.float32)
isl_b = island.buffer(0.1)
xs = BOX[0] + (np.arange(W_) + 0.5) / PPM; ys = BOX[1] + (np.arange(H_) + 0.5) / PPM
inside = shapely.contains_xy(isl_b, *np.meshgrid(xs, ys))
RD = 0.55
for j in range(H_):
    row = inside[j]
    if not row.any(): continue
    yv = float(ys[j])
    for i in np.nonzero(row)[0]:
        o3 = Vector((float(xs[i]), yv, 0.045)); hit = 0.0
        for d in hem:
            hh = bvh2.ray_cast(o3, d, RD)
            if hh[0] is not None: hit += 1.0 - 0.6 * (hh[3] / RD)
        ao[j, i] = 1.0 - hit / NR
print('구석 그늘 지도 %dx%d %.1f초' % (W_, H_, time.time() - t0))
import cv2
ao8 = cv2.GaussianBlur(ao, (0, 0), 1.6)
cv2.imwrite(os.path.join(OUT_DIR, 'potato-camp-ao.png'), np.clip(ao8[::-1] * 255, 0, 255).astype(np.uint8))

# 물가까지 거리 지도(바다 물거품): 0 = 물가, 1 = SHORE_MAX m 밖
SBOX = (-11.5, -7.5, 11.5, 10.0); SPPM = 28; SHORE_MAX = 2.0
sw = int((SBOX[2] - SBOX[0]) * SPPM); sh = int((SBOX[3] - SBOX[1]) * SPPM)
foot = island.buffer(0.2)                                    # 절벽 밑동(아래로 갈수록 넓어짐)
sx_ = SBOX[0] + (np.arange(sw) + 0.5) / SPPM; sy_ = SBOX[1] + (np.arange(sh) + 0.5) / SPPM
gx, gy = np.meshgrid(sx_, sy_)
dd = shapely.distance(foot, shapely.points(np.stack([gx.ravel(), gy.ravel()], 1))).reshape(sh, sw)
cv2.imwrite(os.path.join(OUT_DIR, 'potato-camp-shore.png'), np.clip(dd[::-1] / SHORE_MAX * 255, 0, 255).astype(np.uint8))

# ───────────────────────── 저장·내보내기 ─────────────────────────
tri_total = 0
for o in meshes:
    o.data.calc_loop_triangles(); tri_total += len(o.data.loop_triangles)
print('삼각형 수', tri_total)
bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)

# 종류별로 합쳐서 내보냄(그리는 횟수를 줄임). 파일(.blend)에는 나뉜 채로 남김
bpy.ops.object.select_all(action='DESELECT')
groups = {}
for o in meshes: groups.setdefault(o.get('kind', 'misc'), []).append(o)
exp = []
for kind, objs in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    objs[0].name = 'K_' + kind; exp.append(objs[0])
bpy.ops.object.select_all(action='DESELECT')
for o in exp: o.select_set(True)
glb = os.path.join(OUT_DIR, 'potato-camp.glb')
bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_yup=True, export_apply=False, export_normals=True, export_texcoords=False,
                          export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True,
                          export_animations=False, export_cameras=False, export_lights=False, export_extras=False)
print('glb', round(os.path.getsize(glb) / 1e6, 2), 'MB')
info = dict(
    yard=[round(v, 3) for v in yard.bounds], yard_outline=[[round(x, 3), round(y, 3)] for x, y in ring_sample(yard.exterior.coords, 0.15)[0]],
    sea_z=SEA_Z, ao=dict(box=BOX, ppm=PPM, file='potato-camp-ao.png'), shore=dict(box=SBOX, ppm=SPPM, max=SHORE_MAX, file='potato-camp-shore.png'),
    tents=[dict(name=t['name'], at=t['at'], face=t['face']) for t in TENTS], rack=RACK, bench=BENCH,
    fire=fire_info if ONLY != 'terrain' else None, tris=tri_total)
json.dump(info, open(os.path.join(OUT_DIR, 'potato-camp.json'), 'w'), ensure_ascii=False, indent=1)
print('끝')
