# 기둥 절벽 벽 만들기 (2026-12-05, beatender 영상 분석 규칙)
# 단 윤곽(닫힌 꺾은선)을 따라 벽을 "넓은 기둥 면 + 좁게 꺾여 들어간 홈"이 번갈아 나오는 지그재그로 세운다.
#  - 기둥 면: 너비 W_COL 사이에서 제각각, 조금씩 앞으로 튀어나온 정도가 다름
#  - 홈: 화면에서 보이는 너비 W_GROOVE, 안으로 D_GROOVE만큼 들어간 V자(한쪽은 가파르고 한쪽은 완만하게)
#  - 가로 마디: 벽을 H_BLOCK 높이 덩어리로 끊고, 덩어리마다 기둥 나누기를 새로 해서 홈 자리가 조금씩 어긋남.
#    위아래 덩어리가 다르게 튀어나와서 생기는 턱(윗면)과 처마(아랫면)도 메움
# 면마다 꼭짓점을 따로 둬서(평평한 면) 빛 계산 때 기둥 면·홈 면이 서로 다른 밝기로 나옴.
# 좌표: Blender와 같음 (x, y 수평, z 위). 결과는 삼각형 목록.
import numpy as np
from shapely.geometry import Polygon
from shapely.ops import unary_union
import trimesh

DEFAULT = dict(
    W_COL=(0.18, 0.45),     # 기둥 면 너비 (m) — 고양이 키 0.2m의 1~2배
    W_GROOVE=(0.04, 0.09),  # 홈 너비 (m) — 가까이 볼 때 약 6~13픽셀, 그중 해에서 돌아선 면(어두운 띠)이 약 4분의 3
    D_GROOVE=(0.04, 0.08),  # 홈 깊이 (m)
    P_COL=(0.025, 0.06),    # 기둥마다 앞으로 튀어나온 정도 (m), 기울임(TILT)이 있어도 0 아래로 안 가게
    H_BLOCK=(0.30, 0.90),   # 가로 마디 사이 높이 (m)
    TILT=(-0.025, 0.025),   # 기둥 면 양 끝 튀어나옴 차이 (m): 면 방향이 몇 도씩 달라짐
)


class Ring:
    """닫힌 꺾은선 위의 길이 → 위치·바깥 방향"""
    def __init__(self, pts):
        self.p = np.asarray(pts, float)
        seg = np.roll(self.p, -1, axis=0) - self.p
        self.len = np.linalg.norm(seg, axis=1)
        self.cum = np.r_[0, np.cumsum(self.len)]
        self.L = self.cum[-1]
        d = seg / np.maximum(self.len[:, None], 1e-9)
        self.n = np.c_[d[:, 1], -d[:, 0]]          # 반시계 윤곽의 바깥쪽

    def at(self, s):
        s = s % self.L
        i = min(np.searchsorted(self.cum, s, side='right') - 1, len(self.len) - 1)
        t = (s - self.cum[i]) / max(self.len[i], 1e-9)
        return self.p[i] + (np.roll(self.p, -1, axis=0)[i] - self.p[i]) * t, self.n[i]


def make_parts(L, rng, prm=DEFAULT):
    """둘레 L을 [기둥 시작, 기둥 너비, 홈 너비, 튀어나옴, 홈 깊이] 목록으로 나눔"""
    U = lambda k: rng.uniform(*prm[k])
    parts, s = [], 0.0
    while s < L:
        w, g = U('W_COL'), U('W_GROOVE')
        parts.append([s, w, g, U('P_COL'), U('D_GROOVE'), U('TILT')]); s += w + g
    over = s - L
    if parts[-1][1] - over >= prm['W_COL'][0] * 0.6: parts[-1][1] -= over
    else:
        parts.pop(); parts[-1][1] = L - parts[-1][0] - parts[-1][2]
    return parts


def mutate(parts, rng, prm=DEFAULT, q=0.35):
    """위 덩어리: 대부분 아래와 같고 일부 기둥만 튀어나옴·홈 자리가 바뀜 → 마디가 벽 전체가 아니라 군데군데 생김"""
    out = [list(x) for x in parts]
    for i, x in enumerate(out):
        if rng.random() < q:
            x[3] = rng.uniform(*prm['P_COL'])
            x[4] = rng.uniform(*prm['D_GROOVE'])
            x[5] = rng.uniform(*prm['TILT'])
            if i + 1 < len(out) and rng.random() < 0.6:          # 홈 자리를 옆으로 조금 옮김
                d = rng.uniform(-0.06, 0.06)
                d = max(-x[1] + prm['W_COL'][0] * 0.6, min(d, out[i + 1][1] - prm['W_COL'][0] * 0.6))
                x[1] += d; out[i + 1][0] += d; out[i + 1][1] -= d
    return out


def column_ring(pts, parts, s0, sun=None, prm=DEFAULT, depth_k=1.0):
    """한 덩어리 높이의 벽 윤곽: 기둥 면과 홈이 번갈아 나오는 닫힌 꺾은선.
    sun(수평 해 방향, 해가 있는 쪽)을 주면 홈의 두 면 중 해에서 돌아선 면을 넓게(어두운 홈이 넓게 보이게, 영상처럼 2~4px)"""
    R = Ring(pts)
    out = []
    for a, w, g, p, d, tl in parts:
        for ss, pp in ((a, p + tl), (a + w, p - tl)):          # 양 끝 튀어나옴을 다르게 → 기둥 면이 살짝 돌아가 면마다 밝기가 조금씩 다름
            q, n = R.at(s0 + ss); out.append(q + n * max(pp, 0.0) * depth_k)
        q0, n0 = R.at(s0 + a + w); q1, _ = R.at(s0 + a + w + g)
        t = 0.5
        if sun is not None:
            # 홈 첫 면(기둥 끝 → 홈 바닥)의 방향은 대략 '앞으로 가는 쪽'을 바라봄
            fwd = (q1 - q0) / max(np.linalg.norm(q1 - q0), 1e-9)
            t = 0.78 if np.dot(fwd, sun) < 0 else 0.22        # 첫 면이 해 반대쪽이면 첫 면을 길게
        q, n = R.at(s0 + a + w + g * t); out.append(q - n * d * depth_k)
    ring = np.array(out)
    if not Polygon(ring).is_valid and depth_k > 0.1:          # 좁은 곳에서 꼬이면 얕게 다시
        return column_ring(pts, parts, s0, sun, prm, depth_k * 0.5)
    if not Polygon(ring).is_valid: ring = np.asarray(pts, float)
    return ring


def blocks(z0, z1, rng, prm=DEFAULT):
    """가로 마디 높이들"""
    zs, z = [z0], z0
    while z1 - z > prm['H_BLOCK'][1]:
        z += rng.uniform(*prm['H_BLOCK'])
        if z1 - z < prm['H_BLOCK'][0] * 0.6: break
        zs.append(z)
    zs.append(z1)
    return zs


def _tri(poly, z, up):
    """평평한 다각형(구멍 가능)을 높이 z의 삼각형으로"""
    tris = []
    geoms = [poly] if poly.geom_type == 'Polygon' else list(getattr(poly, 'geoms', []))
    for g in geoms:
        if g.geom_type != 'Polygon' or g.area < 1e-7: continue
        v, f = trimesh.creation.triangulate_polygon(g, engine='earcut')
        for a, b, c in f:
            A, Bv, Cv = [np.r_[v[k], z] for k in (a, b, c)]
            n = np.cross(Bv - A, Cv - A)
            tris.append((A, Bv, Cv) if (n[2] > 0) == up else (A, Cv, Bv))
    return tris


def column_wall(pts, z0, z1, rng, prm=DEFAULT, top=True, bottom=False, sun=None):
    """윤곽 pts(반시계)를 z0~z1 기둥 벽으로. 삼각형 목록 [(A,B,C), ...] (바깥이 앞면)"""
    zs = blocks(z0, z1, rng, prm)
    R = Ring(pts); s0 = rng.uniform(0, R.L)
    parts = make_parts(R.L, rng, prm)
    rings = []
    for k in range(len(zs) - 1):
        if k: parts = mutate(parts, rng, prm)
        rings.append(column_ring(pts, parts, s0, sun, prm))
    tris = []
    for (za, zb), r in zip(zip(zs[:-1], zs[1:]), rings):
        n = len(r)
        for i in range(n):
            p, q = r[i], r[(i + 1) % n]
            a, b, c, d = np.r_[p, za], np.r_[q, za], np.r_[q, zb], np.r_[p, zb]
            tris += [(a, b, c), (a, c, d)]
    # 마디마다 턱(아래 덩어리가 더 나온 곳 = 윗면)과 처마(위 덩어리가 더 나온 곳 = 아랫면)
    for k in range(1, len(rings)):
        lo, hi = Polygon(rings[k - 1]).buffer(0), Polygon(rings[k]).buffer(0)
        tris += _tri(lo.difference(hi), zs[k], up=True)
        tris += _tri(hi.difference(lo), zs[k], up=False)
    if top: tris += _tri(Polygon(rings[-1]).buffer(0), zs[-1], up=True)
    if bottom: tris += _tri(Polygon(rings[0]).buffer(0), zs[0], up=False)
    return tris, rings


def to_mesh(tris):
    """삼각형 목록 → trimesh (꼭짓점 공유 안 함 = 면마다 평평한 빛)"""
    v = np.array([p for t in tris for p in t], float)
    f = np.arange(len(v)).reshape(-1, 3)
    return trimesh.Trimesh(v, f, process=False)
