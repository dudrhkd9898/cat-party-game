# 냥봉섬 암벽 시험 10차 (2026-12-09): 9차에 대한 사용자 의견. 순서는 그대로(기둥 먼저 배치 → 윗면).
#  - '둥글다' = **옆에서 보았을 때** 둥근 것(위에서 본 모양이 아님). 9차에서 위에서 본 모양을 둥글게 다듬은 것은 틀렸고,
#    그 때문에 왼쪽의 '가끔 한 번 들어가는 비스듬히 눕거나 기둥 모양' 덩어리가 망가졌음 → 왼쪽을 8차 모양으로 되돌림.
#  - 고치는 것은 **바깥쪽(튀어나온 덩어리)만**: 옆 실루엣을 둥글게. 왼쪽은 앞으로 많이 나온 덩어리(out >= ROUND_OUT), 오른쪽은 round 종류.
#  - 둥글게 만들 때 고리를 층층이 쌓지 않는다(면이 바둑판처럼 됨). 영상 캡처의 선처럼 **불규칙한 면**이 나오게 평면으로 깎아서 둥글린다(round_cuts):
#    어깨 꼭짓점을 제각각 기울여 자름(Y자) / 어깨 모서리를 비스듬히·삐딱하게 깎음 / 몸통 아래쪽 모서리를 안으로 깎음. 윗면 테두리는 건드리지 않음.
#  - 윗면의 풀을 더 넓게(GRASS_IN 0.30 → 0.16).
#  실행: python3 cliff_test_v10.py (pip bpy 5.3, contourpy, shapely)
import bpy, bmesh, math, os, random
import numpy as np
from contourpy import contour_generator
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from shapely.geometry import Polygon, Point
from shapely.ops import unary_union
import shapely

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(HERE, '..', '..', '..', 'art', 'island')
SEED = 11                                  # 1차와 같음
X0, X1, Y0, Y1 = -7.6, -0.9, 0.4, 5.2
LEVEL = 1.5
WIDEN = 1.12                               # 덩어리 폭을 조금 넓혀 서로 붙임
random.seed(SEED); r2 = random.Random(5)   # r2 = 3차에서 새로 쓰는 주사위(1차 순서를 흐트러뜨리지 않게)

bpy.ops.wm.open_mainfile(filepath=os.path.join(ART, 'beach_v1.blend'))
sc = bpy.context.scene
bvh = BVHTree.FromObject(bpy.data.objects['Island'], bpy.context.evaluated_depsgraph_get())
def ground(x, y):
    h = bvh.ray_cast(Vector((x, y, 60)), Vector((0, 0, -1)))
    return h[0].z if h[0] is not None else 0.0

# ---- 1. 벽 선(1차와 같은 방법) ----
ST = 0.05
xs = np.arange(X0 - 0.5, X1 + 0.5, ST); ys = np.arange(Y0, Y1, ST)
Z = np.array([[ground(x, y) for x in xs] for y in ys])
line = max((l for l in contour_generator(xs, ys, Z).lines(LEVEL) if len(l) > 20), key=len)
line = line[(line[:, 0] > X0) & (line[:, 0] < X1)]
if line[0, 0] > line[-1, 0]: line = line[::-1]
k = 9; pad = np.pad(line, ((k // 2, k // 2), (0, 0)), mode='edge')
line = np.stack([np.convolve(pad[:, i], np.ones(k) / k, mode='valid') for i in (0, 1)], axis=1)
seg = np.linalg.norm(np.diff(line, axis=0), axis=1); cum = np.concatenate([[0], np.cumsum(seg)]); L = cum[-1]
def at(s):
    s = min(max(s, 0), L - 1e-4); i = max(int(np.searchsorted(cum, s)) - 1, 0)
    t = (s - cum[i]) / max(seg[i], 1e-6); p = line[i] * (1 - t) + line[i + 1] * t
    a = line[max(i - 6, 0)]; b = line[min(i + 7, len(line) - 1)]
    tan = Vector((b[0] - a[0], b[1] - a[1], 0)).normalized(); nor = Vector((tan.y, -tan.x, 0))
    P = Vector((p[0], p[1], 0))
    if ground(*(P + nor * 0.5).xy) > ground(*(P - nor * 0.5).xy): nor = -nor
    lo = min(ground(*(P + nor * 0.55).xy), ground(*(P + nor * 0.8).xy))
    return P, tan, nor, lo, min(max(ground(*(P - nor * 0.55).xy), ground(*(P - nor * 0.8).xy), ground(*(P - nor * 1.1).xy)), lo + 1.3)
# 선반 높이를 선을 따라 부드럽게(선반 높이 덩어리의 윗면이 한 높이로 이어지게)
SS = np.arange(0, L + 0.05, 0.05)
def ledge_h(s):                             # 원래 선반 높이(낮게 깎지 않음)
    P, tan, nor, lo, hi = at(s); return max(ground(*(P - nor * d_).xy) for d_ in (0.55, 0.8, 1.1))
hs = np.array([ledge_h(s) for s in SS]); hs = np.minimum(hs, np.median(hs) + 0.25)   # 구간 끝에서 윗 선반 벽을 잡아 솟는 것만 막음
hs = np.array([hs[max(i - 8, 0):i + 9].max() for i in range(len(hs))]) + 0.03
kk = np.hanning(43)[1:-1]; kk /= kk.sum(); hs = np.convolve(np.pad(hs, 20, mode='edge'), kk, mode='valid')   # 약 2m 창: 윗면 높이가 거의 한 높이
hs[:] = np.percentile(hs, 90)                # 이 구간의 윗면은 한 높이(선반의 높은 쪽에 맞춤): 기둥 윗면과 새 윗면이 어디서나 같은 높이라 벌어지지 않고, 섬이 뚫고 나오지 않음
print('top height', round(float(hs[0]), 2))
def HI(s): return float(np.interp(s, SS, hs))
def Hf(x, y):                               # 윗면 높이 밭: 기둥 윗면의 점과 새 윗면이 똑같이 이 값을 씀 → 어디서도 벌어지지 않음
    return HI(float(cum[int(np.argmin((line[:, 0] - x) ** 2 + (line[:, 1] - y) ** 2))]))

# ---- 2. 재질 ----
def mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 1.0
    a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'tint'; nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
    return m
M_ROCK = mat('c10_rock'); M_PAINT = mat('c10_paint')
SUN = (bpy.data.objects['Sun'].matrix_world.to_3x3() @ Vector((0, 0, 1))).normalized()
FACE_COL = dict(top=(0.80, 0.64, 0.50), lit=(0.46, 0.34, 0.36), mid=(0.27, 0.19, 0.27), dark=(0.13, 0.09, 0.19))
col = bpy.data.collections.new('CliffTest_v10'); sc.collection.children.link(col)

# ---- 3. 덩어리 ----
def cut(bm, co, no, keep):
    """평면 바깥(no 쪽)을 조금 잘라 내고 메운다. keep(윗면 점)이 잘리면 하지 않음."""
    no = no.normalized()
    if any((k_ - co).dot(no) > 1e-4 for k_ in keep): return False
    if not any((v.co - co).dot(no) > 1e-3 for v in bm.verts): return False
    r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, clear_outer=True, dist=1e-5)
    ed = [e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
    if ed: bmesh.ops.edgeloop_fill(bm, edges=ed)
    return True

# 옆에서 본 실루엣 여섯 가지(사용자 그림 왼쪽부터): drop = 비스듬한 윗면이 내려오는 깊이(높이의 비율), back = 윗면 모서리가 어깨보다 물러난 거리(m),
# bottom = 바닥 앞이 어깨보다 나온(+)/들어간(-) 거리, foot = 발치에서 한 번 더 꺾여 들어가는 높이 비율(없으면 0)
PROFILES = [dict(drop=0.35, back=0.30, bottom=0.00, foot=0.14), dict(drop=0.25, back=0.18, bottom=0.14, foot=0),
            dict(drop=0.40, back=0.20, bottom=0.00, foot=0), dict(drop=0.50, back=0.36, bottom=0.06, foot=0),
            dict(drop=0.25, back=0.16, bottom=-0.10, foot=0), dict(drop=0.15, back=0.10, bottom=0.00, foot=0)]
prof_bag = []
# 볼록한 옆 실루엣(사용자 그림 첫 번째: 길게 비스듬한 윗면 → 불룩한 몸통 → 발치가 들어감)의 변형 셋
CONVEX = [dict(drop=0.35, back=0.30, bottom=0.00, foot=0.14, belly=0.08), dict(drop=0.44, back=0.34, bottom=0.02, foot=0.12, belly=0.10),
          dict(drop=0.30, back=0.24, bottom=-0.02, foot=0.16, belly=0.07)]
# 오른쪽 덩어리 종류: 튀어나온 것(round 둥근 모양, cliff 절벽 느낌) / 들어간 것(slant 비스듬히 눕게 깎인 바위, pillar 서 있는 기둥)
KIND_PF = dict(round=lambda: r2.choice(CONVEX),
               cliff=lambda: r2.choice((dict(drop=0.15, back=0.10, bottom=0.00, foot=0), dict(drop=0.25, back=0.18, bottom=0.12, foot=0))),
               slant=lambda: dict(drop=r2.uniform(0.5, 0.62), back=r2.uniform(0.36, 0.44), bottom=0.05, foot=0),
               pillar=lambda: dict(drop=0.15, back=0.08, bottom=-0.04, foot=0))
RC = [0, 0]
r3 = random.Random(77)                      # 둥글리는 깎기 전용 주사위
def next_profile():
    if not prof_bag: prof_bag.extend(r2.sample(range(6), 6))
    return PROFILES[prof_bag.pop()]
all_bm = bmesh.new(); tone_of = []
tops = []                                   # (윗면 고리 점들, 벽 쪽 방향 nor, 선반 높이 덩어리인가, 윗면 높이)
def chunk(P, tan, nor, w, d, z0, z1, lean=0.0, tone=1.0, R=random, full=False, widen=1.0, small=False, kind=None, round_side=False):
    n = R.choice((5, 5, 6, 6, 7)); a0 = R.uniform(0, 6.28)
    ang = sorted(a0 + (i + R.uniform(-0.3, 0.3)) * 6.2832 / n for i in range(n))
    jit = [(R.uniform(0.82, 1.08), R.uniform(0.82, 1.08)) for a in ang]
    base = [(math.cos(a) * w / 2 * ju, math.sin(a) * d / 2 * jv) for a, (ju, jv) in zip(ang, jit)]
    base0 = list(base); n0 = n
    bev = R.uniform(0.14, 0.30) * min(1.0, (z1 - z0) / 0.8)
    tilt = R.uniform(-0.10, 0.10); back = R.uniform(0.02, 0.10)
    spec = ((z0, R.uniform(0.92, 1.12), 0.0), (z1 - bev, 1.0, lean * 0.7), (z1, R.uniform(0.62, 0.8), lean - back))
    t = (tone * R.uniform(0.97, 1.03), tone, tone * R.uniform(0.97, 1.05))
    if full: tilt = 0.0
    bm = bmesh.new(); rings = []
    h = z1 - z0; pf = dict(drop=0.3, back=0.06, bottom=0.0, foot=0) if small else (KIND_PF[kind]() if kind else next_profile())
    roundish = False                        # 위에서 본 모양은 다듬지 않는다(9차의 잘못)
    if roundish:                            # (2) 더 둥글게: 들쭉날쭉함을 줄이고, 왼쪽 덩어리는 꼭짓점 사이에 점을 하나씩 더 넣음
        soft = [1 + ((ju + jv) / 2 - 1) * 0.3 for ju, jv in jit]; nb = []
        for i_ in range(n):
            a = ang[i_]; nb.append((math.cos(a) * w / 2 * soft[i_], math.sin(a) * d / 2 * soft[i_]))
            if kind is None:
                a2 = (a + (ang[(i_ + 1) % n] + (6.2832 if i_ == n - 1 else 0))) / 2; s2 = (soft[i_] + soft[(i_ + 1) % n]) / 2
                nb.append((math.cos(a2) * w / 2 * s2, math.sin(a2) * d / 2 * s2))
        base = nb; n = len(base)
    step_ = (2 if (roundish and kind is None) else 1)
    levels = [(z0, pf['bottom'] - (0.12 if pf['foot'] else 0))]            # (높이, 앞쪽 점이 어깨보다 나온 거리)
    if pf['foot']: levels.append((z0 + h * pf['foot'], pf['bottom']))       # 발치에서 한 번 더 꺾임(가로선 하나 더)
    belly = 0                               # 불룩함은 고리를 더 쌓지 않고 깎아서 만든다(round_cuts)
    if belly: levels.append((z0 + h * 0.38, belly))                          # 몸통 가운데가 더 불룩함
    levels.append((z1 - h * pf['drop'], 0.0)); i_sh = len(levels) - 1          # 어깨(가로선)
    if roundish: levels.append((z1 - h * pf['drop'] * 0.42, -pf['back'] * 0.36))   # 비스듬한 윗면을 한 번 더 꺾어 둥글게
    levels.append((z1, -pf['back']))                                         # 윗면 모서리              # 어깨(가로선) → 윗면 모서리
    for zz, fo in levels:
        ring = []
        for (u, v) in base:
            fr = max(0.0, min(1.0, (v / (d / 2) + 0.15) / 0.6))            # 앞쪽 점일수록 1(뒤쪽은 그대로 → 벽에 붙음)
            q = P + tan * (u * widen) + nor * (v + fo * fr + (lean if zz > z0 else 0))
            q.z = Hf(q.x, q.y) if (full and zz == z1) else zz
            ring.append(bm.verts.new(q))
        rings.append(ring)
    for ra, rb_ in zip(rings, rings[1:]):
        for i in range(n): bm.faces.new((ra[i], ra[(i + 1) % n], rb_[(i + 1) % n], rb_[i]))
    bm.faces.new(rings[-1]); bm.faces.new(rings[0][::-1])
    top_ring = [v.co.copy() for v in rings[-1]]
    top_pts = [v.co.copy() for v in rings[i_sh]]; bot_pts = [v.co.copy() for v in rings[0]]       # 깎기는 어깨 꼭짓점 기준
    cen = sum(top_pts, Vector()) / n; up = Vector((0, 0, 1)); zs = top_pts[0].z; hb = zs - z0
    for i0 in range(n0):                                                 # 주사위는 8차와 같은 순서로 굴림(왼쪽 배정이 바뀌지 않게). 둥근 덩어리는 깎지 않음
        if base0[i0][1] + lean < 0.0: continue                           # 벽 쪽 꼭짓점은 그대로
        i = i0 * step_
        outv = (top_pts[i] - cen); outv.z = 0; outv.normalize()
        k_ = r2.random(); do = not roundish
        if not small and k_ < 0.28:
            dh, dv = r2.uniform(0.04, 0.07), hb * r2.uniform(0.12, 0.28)
            if do: cut(bm, top_pts[i] - outv * dh * 0.5 - up * dv * 0.5, outv * dv + up * dh, [])
        elif not small and k_ < 0.45:
            d_top, d_bot = (0.01, r2.uniform(0.10, 0.20)) if r2.random() < 0.6 else (r2.uniform(0.08, 0.14), 0.01)
            p_top = top_pts[i] - outv * d_top; p_bot = bot_pts[i] - outv * d_bot
            side = outv.cross(up); no = (p_top - p_bot).cross(side)
            if no.dot(outv) < 0: no = -no
            if do: cut(bm, p_top, no, [])
        elif small and k_ < 0.6:
            dv = h * r2.uniform(0.35, 0.55); dh = r2.uniform(0.05, 0.09)
            cut(bm, top_pts[i] - outv * dh * 0.5 - up * dv * 0.5, outv * dv + up * dh, [])
    if round_side and not small:            # 옆 실루엣을 둥글게: 평면으로 불규칙하게 깎음(주사위 r3 → 다른 배정에 영향 없음)
        keep = top_ring; fr_i = [i for i in range(n) if base0[i][1] + lean >= 0.0]
        def rad(p): o_ = p - cen; o_.z = 0; return o_.normalized()
        def lim(i, dep):                        # 윗면 테두리를 건드리지 않는 한도: 깊이와 위로 기운 정도
            dz = max(top_ring[i].z - top_pts[i].z, 0.05); bk = (top_pts[i] - top_ring[i]).xy.length
            dep = min(dep, bk * 0.45); return dep, max(0.0, (bk - dep * 1.3) / dz)
        for i in fr_i:                                                   # 어깨 꼭짓점: 제각각 기울여 자름(Y자 모서리, 세모·오각 면)
            if r3.random() < 0.8:
                o_ = rad(top_pts[i]); sd = o_.cross(up); dep, um = lim(i, r3.uniform(0.06, 0.14))
                u_, s_ = min(r3.uniform(0.35, 1.1), um), r3.uniform(-0.55, 0.55); RC[1] += 1
                for f_ in (1, 0.6, 0.3, 0.0, -0.3):                       # 윗면 테두리에 닿으면 덜 눕혀서 다시 시도
                    no = o_ + up * (u_ * f_ if f_ >= 0 else f_) + sd * s_ * (abs(f_) if f_ else 0.5)
                    if cut(bm, top_pts[i] - no.normalized() * dep, no, keep): RC[0] += 1; break
        for i in fr_i:                                                   # 어깨 모서리: 비스듬히, 삐딱하게 깎음(가로선이 한 줄로 이어지지 않게)
            j = (i + 1) % n
            if j in fr_i and r3.random() < 0.65:
                m_ = (top_pts[i] + top_pts[j]) / 2; o_ = rad(m_); e_ = (top_pts[j] - top_pts[i]).normalized()
                (d1, u1), (d2, u2) = lim(i, r3.uniform(0.04, 0.10)), lim(j, 0.10); dep = min(d1, d2)
                u_, s_ = min(r3.uniform(0.45, 1.6), u1, u2), r3.uniform(-0.4, 0.4); RC[1] += 1
                for f_ in (1, 0.6, 0.3, 0.0, -0.3):
                    no = o_ + up * (u_ * f_ if f_ >= 0 else f_) + e_ * s_
                    if cut(bm, m_ - no.normalized() * dep, no, keep): RC[0] += 1; break
        for i in fr_i:                                                   # 몸통 아래쪽: 안으로 깎아 배가 불룩해 보이게
            if r3.random() < 0.55:
                p_ = bot_pts[i].lerp(top_pts[i], r3.uniform(0.12, 0.4)); o_ = rad(p_); sd = o_.cross(up)
                no = o_ - up * r3.uniform(0.35, 1.0) + sd * r3.uniform(-0.5, 0.5)
                RC[0] += cut(bm, p_ - no.normalized() * r3.uniform(0.04, 0.10), no, keep); RC[1] += 1
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    tp = max((f for f in bm.faces if f.normal.z > 0.9), key=lambda f: f.calc_area(), default=None)
    if tp is not None and not small: tops.append(([v.co.copy() for v in tp.verts], nor, full, z1))
    me = bpy.data.meshes.new('tmp'); bm.to_mesh(me); bm.free()
    n0 = len(all_bm.faces); all_bm.from_mesh(me); bpy.data.meshes.remove(me)
    tone_of.extend([t] * (len(all_bm.faces) - n0))
    return top_pts

n_low_seen = []; LOW_KEEP = (2, 4)
fulls = []                                  # 선반 높이 덩어리 줄(벌어진 곳 찾기용): (선 위 거리, 앞 중심, 폭, 앞으로 나온 정도)
S_SPLIT = float(cum[np.argmax((line[:, 0] > -3.75) & (cum > 3.0))])       # 여기부터 오른쪽: 왼쪽 느낌(좁은 기둥, 앞뒤 들쭉날쭉, 깊은 틈)으로 새로 놓음
right_low = 0; kinds = []
ROUND_OUT = 0.2                             # 왼쪽: 이만큼 넘게 앞으로 나온 덩어리만 옆 실루엣을 둥글게(들어간 덩어리는 8차 그대로)
s = 0.0
while s < L:
    right = s >= S_SPLIT; R = r2 if right else random                    # 왼쪽은 1차와 같은 주사위 순서 그대로
    if right:                               # (1) 튀어나온 것 한두 번 → 들어간 것 한 번
        if not kinds:
            kinds.extend([r2.choice(('round', 'round', 'cliff')) for _ in range(r2.choice((1, 2, 2)))] + [r2.choice(('slant', 'pillar'))])
        kind = kinds.pop(0)
        if kind == 'round': w = r2.uniform(0.95, 1.25) if r2.random() < 0.5 else r2.uniform(0.65, 0.85); d = w * r2.uniform(0.85, 1.0); out = d / 2 - r2.uniform(0.18, 0.26)
        elif kind == 'cliff': w = r2.uniform(0.9, 1.3); d = r2.uniform(0.7, 0.9); out = d / 2 - r2.uniform(0.16, 0.24)
        elif kind == 'slant': w = r2.uniform(0.6, 0.9); d = r2.uniform(0.6, 0.75); out = d / 2 - r2.uniform(0.38, 0.46)
        else: w = r2.uniform(0.4, 0.55); d = r2.uniform(0.45, 0.55); out = d / 2 - r2.uniform(0.26, 0.34)
    else: kind = None; w = R.uniform(0.5, 1.15)
    sm = s + w / 2; P, tan, nor, lo, hi = at(sm)
    if not right: d = R.uniform(0.5, 0.8)
    z1 = hi + R.choice((R.uniform(-0.32, -0.12), R.uniform(-0.10, 0.03), R.uniform(-0.10, 0.03)))
    if not right: out = R.uniform(0.08, 0.34)
    low = z1 < hi - 0.11
    if low and not right: n_low_seen.append(1); low = len(n_low_seen) in LOW_KEEP
    elif low: low = False
    was_low = low; low = False                                             # 줄 안의 기둥은 모두 선반 높이(낮으면 윗면과 벌어져 보임). 받침 기둥은 주사위 순서를 지키려고 그대로 둠
    lean_, tone_ = R.uniform(-0.06, 0.02), R.uniform(0.9, 1.08)
    chunk(P + nor * out, tan, nor, w, d, lo - 0.12, HI(sm), lean=lean_, tone=tone_, R=R, full=True, widen=WIDEN, kind=kind, round_side=(kind == 'round') or (not right and out >= ROUND_OUT))
    if was_low:
        chunk(P + nor * 0.02, tan, nor, w * 1.05, 0.5, lo - 0.12, HI(sm), lean=-0.02, tone=r2.uniform(0.9, 1.05), R=r2, full=True)
        fulls.append((sm, w, 0.02))
    else: fulls.append((sm, w, out))
    if R.random() < (0.4 if right else 0.3):                              # 발치의 낮은 돌
        w2 = R.uniform(0.25, 0.45)
        chunk(P + nor * (out + d / 2 + R.uniform(0.02, 0.15)) + tan * R.uniform(-0.2, 0.2), tan, nor,
              w2, w2 * R.uniform(0.8, 1.1), lo - 0.1, lo + R.uniform(0.18, 0.5), tone=R.uniform(0.92, 1.1), R=R, small=True)
    s += w * (R.uniform(0.80, 0.92) if right else R.uniform(0.72, 0.9))
# (2) 크게 벌어진 곳에 사이 덩어리를 넣어 붙임
for (sa, wa, oa), (sb, wb, ob) in zip(fulls, fulls[1:]):
    Pa, ta, na, _, _ = at(sa); Pb, tb, nb, _, _ = at(sb)
    fa, fb_ = Pa + na * (oa + 0.25), Pb + nb * (ob + 0.25)               # 앞면 가운데쯤
    gap = (fa - fb_).length - (wa + wb) / 2 * WIDEN * 0.82
    if gap > 0.02:
        sm = (sa + sb) / 2; P, tan, nor, lo, hi = at(sm)
        chunk(P + nor * (min(oa, ob) + 0.02), tan, nor, max(0.45, gap + 0.4), 0.6, lo - 0.12, HI(sm), lean=-0.03, tone=r2.uniform(0.9, 1.05), R=r2, full=True)

# (2) 뒤에 선반 높이의 이어진 바위 띠: 덩어리 윗면 사이가 비지 않고 위쪽에서 서로 이어짐(영상의 빨간 점)
BAND_F, BAND_B = 0.12, 0.55
bm = bmesh.new(); prev = None; ss = [0.0]
while ss[-1] < L: ss.append(min(ss[-1] + r2.uniform(0.3, 0.6), L))
for s_ in ss:
    P, tan, nor, lo, hi = at(s_); z = HI(s_)
    f0 = P + nor * (BAND_F + r2.uniform(-0.03, 0.03)); b0 = P - nor * BAND_B
    cur = [bm.verts.new(Vector((f0.x, f0.y, lo - 0.12))), bm.verts.new(Vector((f0.x, f0.y, z))), bm.verts.new(Vector((b0.x, b0.y, z))), bm.verts.new(Vector((b0.x, b0.y, lo - 0.12)))]
    if prev:
        for i in range(4): bm.faces.new((prev[i], prev[(i + 1) % 4], cur[(i + 1) % 4], cur[i]))
    else: bm.faces.new(cur)
    prev = cur
bm.faces.new(prev[::-1])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
me = bpy.data.meshes.new('tmp'); bm.to_mesh(me); bm.free(); n0 = len(all_bm.faces); all_bm.from_mesh(me); bpy.data.meshes.remove(me)
tone_of.extend([(0.96, 0.96, 0.98)] * (len(all_bm.faces) - n0))

me = bpy.data.meshes.new('Cliff_rocks'); all_bm.to_mesh(me); all_bm.free(); me.update()
ca = me.color_attributes.new('tint', 'FLOAT_COLOR', 'CORNER'); nsides = {}
for p in me.polygons:
    p.use_smooth = False; n = p.normal; kd = n.dot(SUN); t = tone_of[p.index]
    c = FACE_COL['top'] if n.z > 0.75 else FACE_COL['lit'] if (n.z > 0.3 or kd > 0.5) else FACE_COL['mid'] if kd > 0.0 else FACE_COL['dark']
    for li in p.loop_indices: ca.data[li].color = (c[0] * t[0], c[1] * t[1], c[2] * t[2], 1)
    nsides[len(p.vertices)] = nsides.get(len(p.vertices), 0) + 1
o = bpy.data.objects.new('Cliff_rocks', me); me.materials.append(M_ROCK); col.objects.link(o)
print('round cuts done/tried', RC, 'chunks', len(tops), 'face sides', dict(sorted(nsides.items())))

# ---- 4. 채색(따로 그림): 뾰족한 풀 없이 납작한 색 덩어리. 가장자리는 둥글게 울퉁불퉁, 짙은 테 → 풀색 → 밝은 얼룩 ----
G_MAIN, G_EDGE, G_LIGHT = (0.33, 0.52, 0.17), (0.19, 0.36, 0.13), (0.45, 0.62, 0.20)
G_LOW, G_LOW_EDGE = (0.30, 0.46, 0.20), (0.18, 0.32, 0.15)               # 낮은 덩어리의 제 풀(선반 풀과 조금 다른 색)
pb = bmesh.new(); pcol = {}
def poly(pts, z, colr):
    if len(pts) < 3: return
    f = pb.faces.new([pb.verts.new(Vector((p.x, p.y, z))) for p in pts]); pcol[f] = colr
def lumpy(pts, amp):
    """꺾은선의 변마다 점을 더 넣고 안팎으로 조금 흔들어 둥글게 울퉁불퉁한 가장자리로"""
    out_ = []; m = len(pts)
    c = sum(pts, Vector()) / m
    for i in range(m):
        a, b = pts[i], pts[(i + 1) % m]
        for t in (0.0, 0.33, 0.66):
            q = a.lerp(b, t); dirv = (q - c); dirv.z = 0
            out_.append(q + dirv.normalized() * r2.uniform(-amp, amp * 0.6))
    return out_
def shrink(pts, nor, front, backpush):
    """윗면 고리를 풀 모양으로: 앞쪽 점은 안으로 들여 바위 테를 남기고, 뒤쪽 점은 선반 쪽으로 밀어 덮개와 겹침"""
    c = sum(pts, Vector()) / len(pts); res = []
    for p in pts:
        if (p - c).dot(nor) > -0.02: res.append(p + (c - p).normalized() * front * r2.uniform(0.7, 1.4))
        else: res.append(p - nor * backpush)
    return res
def edge_dist(b):                            # 벽 선에서 앞쪽으로 얼마나 가까운가(안쪽 가장자리의 꺾임은 건드리지 않게)
    i = int(np.argmin((line[:, 0] - b.x) ** 2 + (line[:, 1] - b.y) ** 2)); P, tan, nor, lo, hi = fr[i]
    return abs((Vector((b.x, b.y, 0)) - P).dot(nor) - 0.3) if (Vector((b.x, b.y, 0)) - P).dot(nor) > -0.1 else 9
def zat(x, y):                              # 가장 가까운 벽 선 자리의 선반 높이
    i = int(np.argmin((line[:, 0] - x) ** 2 + (line[:, 1] - y) ** 2)); return HI(cum[i])
# (1) 새 윗면: 기둥 윗면들의 바깥 모서리를 그대로 따라 그린 한 장
INNER = 1.5
fr = [at(c_) for c_ in cum]                 # 벽 선의 점마다 (P, tan, nor, lo, hi)
def inner_d(i):                             # 안쪽으로 어디까지 덮을지(윗 선반 벽에 닿기 전까지)
    P, tan, nor, lo, hi = fr[i]; d_ = 0.5
    while d_ < INNER and ground(*(P - nor * (d_ + 0.1)).xy) < HI(cum[i]) + 0.25: d_ += 0.1
    return d_
ind = np.full(len(line), 1.35)             # 안쪽으로 1.35m까지 평평하게 덮음(윗 선반 벽의 아랫자락은 새 윗면에 묻힘)
step = 2
inner = [(fr[i][0] - fr[i][2] * ind[i]).xy[:] for i in range(0, len(line), step)]
outer = [(fr[i][0] + fr[i][2] * BAND_F).xy[:] for i in range(0, len(line), step)]
full_tops = [(Polygon([(p.x, p.y) for p in tp]).buffer(0), z1) for tp, nor, full, z1 in tops if full]
U0 = unary_union([Polygon(inner + outer[::-1]).buffer(0)] + [g for g, z in full_tops])      # 기둥 윗면을 합친 모양 그대로(다듬지 않음)
if U0.geom_type != 'Polygon': U0 = max(U0.geoms, key=lambda g: g.area)
U0 = Polygon(U0.exterior)
# (4) 좁게 패인 곳(70° 이하)만 찾아 메움
def nearest_top_z(pt): return min(full_tops, key=lambda gz: gz[0].distance(pt))[1]
ext = list(U0.exterior.coords)[:-1]; ccw = U0.exterior.is_ccw; fills = []
for j in range(len(ext)):
    a, b, c = Vector(ext[j - 1]), Vector(ext[j]), Vector(ext[(j + 1) % len(ext)])
    u, v = a - b, c - b
    if u.length < 0.04 or v.length < 0.04: continue
    cr = (b - a).x * (c - b).y - (b - a).y * (c - b).x
    concave = (cr < 0) if ccw else (cr > 0)
    if concave and math.degrees(u.angle(v)) <= 70 and edge_dist(b) < 0.9:          # 바깥에서 본 틈의 벌어진 각이 70° 이하
        r_ = min(u.length, v.length, 0.45)
        fills.append(Polygon([tuple(b), tuple(b + u.normalized() * r_), tuple(b + v.normalized() * r_)]).buffer(0.015, join_style=2))
U = unary_union([U0] + fills)
if U.geom_type != 'Polygon': U = max(U.geoms, key=lambda g: g.area)
U = Polygon(U.exterior)
print('narrow notches filled', len(fills))
if U.geom_type != 'Polygon': U = max(U.geoms, key=lambda g: g.area)
Uedge = U.exterior
def ztop(x, y):
    """기둥 윗면과 같은 높이 밭(Hf). 모서리에서 먼 안쪽만, 섬이 조금 높은 곳은 섬 바로 위"""
    zf = Hf(x, y) + 0.004
    if Uedge.distance(Point(x, y)) < 0.3: return zf
    return max(zf, min(ground(x, y) + 0.03, zf + 0.15))
Us = shapely.segmentize(U.buffer(0.006, join_style=2).simplify(0.0005), 0.12)   # 6mm 덮어서 기둥 윗면 테두리가 비치지 않게
pts = list(Us.exterior.coords)[:-1]
minx, miny, maxx, maxy = U.bounds; Ug = U.buffer(-0.1)
for gx in np.arange(minx, maxx, 0.2):       # 안쪽에도 점을 넣어 섬의 굴곡을 따라가게
    for gy in np.arange(miny, maxy, 0.2):
        if Ug.contains(Point(gx, gy)): pts.append((gx, gy))
tb = bmesh.new(); Uc = U.buffer(0.008, join_style=2)
for t_ in shapely.delaunay_triangles(shapely.MultiPoint(pts)).geoms:
    if not Uc.contains(t_.representative_point()) or not Uc.contains(t_.centroid): continue
    f = tb.faces.new([tb.verts.new(Vector((x, y, ztop(x, y)))) for x, y in list(t_.exterior.coords)[:-1]])
    f.normal_update()
    if f.normal.z < 0: f.normal_flip()
bmesh.ops.remove_doubles(tb, verts=tb.verts[:], dist=1e-4)
me = bpy.data.meshes.new('Ledge_top'); tb.to_mesh(me); tb.free()
for p_ in me.polygons: p_.use_smooth = True
me.normals_split_custom_set([(0, 0, 1)] * len(me.loops))   # 빛·색 계산은 평평한 선반처럼
rca = me.color_attributes.new('tint', 'FLOAT_COLOR', 'CORNER')
for d_ in rca.data: d_.color = (*FACE_COL['top'], 1)            # (3) 윗면 모서리 쪽은 벽색(바위) 그대로
fbm = bmesh.new()
for g in fills:                             # 패인 곳을 메우는 바위(윗면은 이웃 기둥 높이, 아래는 발치까지)
    pts_ = list(g.exterior.coords)[:-1]; zb = ground(g.centroid.x, g.centroid.y) - 1.2
    top_ = [fbm.verts.new(Vector((x, y, Hf(x, y)))) for x, y in pts_]; bot_ = [fbm.verts.new(Vector((x, y, zb))) for x, y in pts_]
    for j in range(len(pts_)): fbm.faces.new((bot_[j], bot_[(j + 1) % len(pts_)], top_[(j + 1) % len(pts_)], top_[j]))
    fbm.faces.new(top_)
bmesh.ops.recalc_face_normals(fbm, faces=fbm.faces[:])
fme = bpy.data.meshes.new('Cliff_fill'); fbm.to_mesh(fme); fbm.free(); fme.update()
fca = fme.color_attributes.new('tint', 'FLOAT_COLOR', 'CORNER')
for p in fme.polygons:
    n = p.normal; kd = n.dot(SUN); c = FACE_COL['top'] if n.z > 0.75 else FACE_COL['lit'] if kd > 0.5 else FACE_COL['mid'] if kd > 0.0 else FACE_COL['dark']
    for li in p.loop_indices: fca.data[li].color = (*c, 1)
fo_ = bpy.data.objects.new('Cliff_fill', fme); fme.materials.append(M_ROCK); col.objects.link(fo_)
isl = bpy.data.objects['Island']
o = bpy.data.objects.new('Ledge_top', me); me.materials.append(M_PAINT); col.objects.link(o)
# 풀: 모서리에서 일정한 거리 안쪽, 완만한 곡선으로 이어짐
GRASS_IN = 0.16
back_poly = Polygon([(fr[i][0] - fr[i][2] * 0.5).xy[:] for i in range(0, len(line), 2)] + inner[::-1]).buffer(0)
G = unary_union([U.buffer(-(GRASS_IN + 0.35)).buffer(0.35), U.intersection(back_poly)]).buffer(0.25).buffer(-0.25).intersection(U)
if G.geom_type != 'Polygon': G = max(G.geoms, key=lambda g: g.area)
gpts = list(shapely.segmentize(G, 0.1).exterior.coords)[:-1]; Gin = G.buffer(-0.1)
for gx in np.arange(minx, maxx, 0.2):
    for gy in np.arange(miny, maxy, 0.2):
        if Gin.contains(Point(gx, gy)): gpts.append((gx, gy))
gb_ = bmesh.new(); Gc = G.buffer(0.003)
for t_ in shapely.delaunay_triangles(shapely.MultiPoint(gpts)).geoms:
    if not Gc.contains(t_.centroid): continue
    f = gb_.faces.new([gb_.verts.new(Vector((x, y, ztop(x, y) + 0.01))) for x, y in list(t_.exterior.coords)[:-1]])
    f.normal_update()
    if f.normal.z < 0: f.normal_flip()
bmesh.ops.remove_doubles(gb_, verts=gb_.verts[:], dist=1e-4)
gme = bpy.data.meshes.new('Ledge_grass'); gb_.to_mesh(gme); gb_.free()
for p_ in gme.polygons: p_.use_smooth = True
gme.normals_split_custom_set([(0, 0, 1)] * len(gme.loops))
go = bpy.data.objects.new('Ledge_grass', gme); gme.materials.append(isl.data.materials[0]); col.objects.link(go); go.visible_shadow = False   # 섬과 같은 재질(풀색이 이어짐). 섬 자체는 건드리지 않음
print('new top faces', len(me.polygons))
def paint(shape, dz, colr, zfix=None):
    for g in getattr(shape, 'geoms', [shape]):
        if g.is_empty or g.area < 0.004: continue
        for t in shapely.constrained_delaunay_triangles(g.simplify(0.012)).geoms:
            f = pb.faces.new([pb.verts.new(Vector((x, y, (ztop(x, y) if zfix is None else zfix) + dz))) for x, y in list(t.exterior.coords)[:-1]]); pcol[f] = colr
for tp, nor, full, z1 in tops:                            # 낮은 덩어리: 맨 바위 윗면 + 제 풀 얼룩(둥근 모양)
    if full: continue
    c = sum(tp, Vector()) / len(tp)
    blob = Polygon([(p.x, p.y) for p in tp]).buffer(-0.16).buffer(0.07)
    paint(blob, 0.012, G_LOW_EDGE, zfix=z1); paint(blob.buffer(-0.04), 0.018, G_LOW, zfix=z1)
safe = G.buffer(-0.25)
s = 0.2
while s < L:                                # 선반 풀 위의 밝은 얼룩(둥근 덩어리)
    P, tan, nor, lo, hi = at(s); c = P - nor * r2.uniform(0.25, 1.0) + tan * r2.uniform(-0.2, 0.2)
    if safe.contains(Point(c.x, c.y)): paint(Point(c.x, c.y).buffer(r2.uniform(0.09, 0.16), resolution=3), 0.03, G_LIGHT)
    s += r2.uniform(0.5, 1.1)
for f in pb.faces:                          # 모든 칠 면이 위를 보게
    f.normal_update()
    if f.normal.z < 0: f.normal_flip()
pb.faces.index_update()
me = bpy.data.meshes.new('Cliff_paint'); pb.to_mesh(me)
ca = me.color_attributes.new('tint', 'FLOAT_COLOR', 'CORNER')
for f in pb.faces:
    for li in me.polygons[f.index].loop_indices: ca.data[li].color = (*pcol[f], 1)
pb.free()
o = bpy.data.objects.new('Cliff_paint', me); me.materials.append(M_PAINT); col.objects.link(o)
o.visible_shadow = False                    # 칠한 면끼리 그림자가 져서 판처럼 보이지 않게
for p_ in me.polygons: p_.use_smooth = True
me.normals_split_custom_set([(0, 0, 1)] * len(me.loops))   # 모두 위를 보는 면으로(한 색으로 칠한 것처럼)

# ---- 5. 렌더 ----
sc.render.resolution_x, sc.render.resolution_y = 640, 360
cam = sc.camera
th = math.radians(60); fwd = Vector((0, math.sin(th), -math.cos(th)))
def shot(name, target, scale):
    cam.data.ortho_scale = scale; cam.location = Vector(target) - fwd * 120
    sc.cycles.samples = 48; sc.render.filepath = os.path.join(ART, name); bpy.ops.render.render(write_still=True)
shot('cliff_test_v10_beach_raw.png', (0, 0.6, 1.1), 20)
trees = [o for o in bpy.data.objects if o.name.startswith('Tree_')]
for o in trees: o.hide_render = True
shot('cliff_test_v10_close_raw.png', (-4.3, 2.6, 1.4), 8)      # 1차 확대와 같은 구도(표시와 견줘 보기)
for o in trees: o.hide_render = False
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART, 'cliff_test_v10.blend'))
