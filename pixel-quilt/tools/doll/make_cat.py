# 니들펠트 고양이 인형 빚기 (사용자 그림 2026-12-01 기준: 치즈 태비, 흰 얼굴·배, 짧은 다리, 긴 몸, 목 없음)
# 모양 함수(SDF: "이 점이 몸 안인지 밖인지, 얼마나 떨어졌는지")를 부드럽게 이어 붙여 한 덩어리로 빚고,
# 마칭 큐브로 겉면을 떠낸 뒤 무늬를 칠해 glb로 저장한다.
# 자세는 뼈대의 쉬는 자세(T자, 팔을 옆으로 쭉)에 맞춘다. 관절 위치는 joints.py가 계산한다.
# 실행: python3 tools/doll/make_cat.py   → public/figure/cat-doll.glb
#
# 정점 색(COLOR_0)은 색 자체가 아니라 무늬 정보다. 고양이마다 색을 바꿔 칠하려고.
#   R = 무늬(치즈색) 양, G = 진한 줄무늬 양, B = 분홍(귀 안, 젤리) 양
import os, sys
import numpy as np
import trimesh
from skimage import measure

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from joints import joints

ROOT = os.path.join(HERE, '..', '..')
J = {k: np.array(v) for k, v in joints(os.path.join(ROOT, 'public/figure/cat-moves.glb')).items()}

# ---------- 모양 함수 ----------
def length(p): return np.sqrt((p ** 2).sum(-1))
def ellipsoid(p, c, r):
    q = (p - c) / r
    k0 = length(q); k1 = length(q / r)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
def capsule(p, a, b, ra, rb):
    """a에서 b로 가늘어지는 둥근 막대"""
    ba = b - a; pa = p - a
    h = np.clip((pa * ba).sum(-1) / (ba * ba).sum(), 0, 1)
    return length(pa - h[..., None] * ba) - (ra + (rb - ra) * h)
def smin(a, b, k):
    """부드럽게 합치기 (k가 클수록 이음매가 더 둥글게 메워짐)"""
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)

HEAD_C = np.array([0, 0.985, 0.01])
HEAD_R = np.array([0.205, 0.172, 0.18])

def body_sdf(p):
    # 머리: 볼이 통통한 넓적한 공
    d = ellipsoid(p, HEAD_C, HEAD_R)
    for s in (-1, 1):
        d = smin(d, ellipsoid(p, np.array([s * 0.11, 0.93, 0.06]), np.array([0.11, 0.095, 0.1])), 0.05)
    d = smin(d, ellipsoid(p, np.array([0, 0.925, 0.135]), np.array([0.075, 0.055, 0.06])), 0.04)   # 주둥이 살짝
    # 몸: 아래가 넓은 콩 모양, 목 없이 머리에 바로 붙음
    body = ellipsoid(p, np.array([0, 0.40, 0.0]), np.array([0.195, 0.19, 0.16]))
    body = smin(body, ellipsoid(p, np.array([0, 0.60, 0.0]), np.array([0.158, 0.165, 0.132])), 0.08)
    body = smin(body, ellipsoid(p, np.array([0, 0.76, 0.0]), np.array([0.12, 0.08, 0.11])), 0.06)
    d = smin(d, body, 0.06)
    # 다리: 짧고 통통, 둥근 발
    for s in ('l', 'r'):
        th, ca, fo = J[f'thigh_{s}'], J[f'calf_{s}'], J[f'foot_{s}']
        leg = capsule(p, th + [0, 0.02, 0], ca, 0.07, 0.062)
        leg = smin(leg, capsule(p, ca, fo + [0, 0.01, 0], 0.062, 0.058), 0.02)
        leg = smin(leg, ellipsoid(p, fo + np.array([0, -0.005, 0.03]), np.array([0.062, 0.042, 0.085])), 0.03)
        d = smin(d, leg, 0.035)
    # 팔: 쭉 편 자세로 빚음(T자). 어깨에서 부드럽게 이어짐
    for s in ('l', 'r'):
        ua, la, ha = J[f'upperarm_{s}'], J[f'lowerarm_{s}'], J[f'hand_{s}']
        out = np.sign(ha[0] - ua[0])
        arm = capsule(p, ua - [out * 0.03, 0, 0], la, 0.054, 0.048)
        arm = smin(arm, capsule(p, la, ha, 0.048, 0.044), 0.02)
        arm = smin(arm, ellipsoid(p, ha + np.array([out * 0.03, -0.003, 0.0]), np.array([0.055, 0.047, 0.05])), 0.025)
        d = smin(d, arm, 0.04)
    return d

def ear_sdf(p, s):
    """귀: 둥글린 삼각뿔을 앞뒤로 납작하게"""
    base = np.array([s * 0.115, 1.115, -0.005]); tip = np.array([s * 0.155, 1.235, -0.01])
    q = p.copy(); q[..., 2] = base[2] + (q[..., 2] - base[2]) * 2.0
    return capsule(q, base, tip, 0.068, 0.012)

# ---------- 겉면 떠내기 ----------
def mesh_of(sdf, lo, hi, step):
    xs = [np.arange(lo[i], hi[i], step) for i in range(3)]
    X, Y, Z = np.meshgrid(*xs, indexing='ij')
    P = np.stack([X, Y, Z], -1)
    vol = sdf(P)
    v, f, n, _ = measure.marching_cubes(vol, 0.0, spacing=(step, step, step))
    v += np.array(lo)
    m = trimesh.Trimesh(v, f, process=True)
    m.fix_normals()   # 겉면이 밖을 보도록
    trimesh.smoothing.filter_taubin(m, lamb=0.5, nu=-0.53, iterations=12)
    return m

body = mesh_of(body_sdf, (-0.48, -0.02, -0.25), (0.48, 1.2, 0.3), 0.0075)
ears = [mesh_of(lambda p, s=s: ear_sdf(p, s), (s * 0.115 - 0.12 if s < 0 else 0.0, 1.03, -0.1), (0.0 if s < 0 else 0.29, 1.3, 0.09), 0.004) for s in (1, -1)]

# ---------- 무늬 칠하기 ----------
def hash3(p):
    return np.modf(np.sin(p @ np.array([12.9898, 78.233, 37.719])) * 43758.5453)[0] % 1.0
def vnoise(p, f):
    """부드러운 값 노이즈 (펠트처럼 경계가 삐뚤빼뚤하게)"""
    q = p * f; i = np.floor(q); t = q - i; t = t * t * (3 - 2 * t)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (t[:, 0] if dx else 1 - t[:, 0]) * (t[:, 1] if dy else 1 - t[:, 1]) * (t[:, 2] if dz else 1 - t[:, 2])
                out = out + w * hash3(i + np.array([dx, dy, dz]))
    return out
def sstep(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)

def paint(v, part):
    x, y, z = v[:, 0], v[:, 1], v[:, 2]
    n1 = vnoise(v, 18) - 0.5; n2 = vnoise(v, 45) - 0.5
    R = np.zeros(len(v)); G = np.zeros(len(v)); Bp = np.zeros(len(v))
    if part == 'ear':
        front = z > -0.005 + 0.004 * n2
        rim = np.abs(x) - (0.115 + (y - 1.115) * 0.33)
        R[:] = 1
        Bp[:] = np.where(front, sstep(1.13, 1.16, y) * (1 - sstep(1.21, 1.23, y)) * (1 - sstep(-0.01, 0.015, np.abs(rim) - 0.035)), 0)
        R -= Bp
        return R, G, Bp
    head = sstep(0.82, 0.86, y + 0.02 * n1)
    # 얼굴 흰 부분 (그림처럼): 주둥이·턱 둥근 흰 판 + 두 눈 사이로 이마까지 올라가는 좁은 흰 줄
    front = sstep(0.03, 0.1, z)
    muzzle = 1 - sstep(0.85, 1.05, length(np.stack([x / 0.125, (y - 0.915) / 0.06, np.zeros_like(x)], -1)) + 0.12 * n1)
    chin = 1 - sstep(0.865, 0.89, y + 0.01 * n1)
    blazew = 0.014 + 0.05 * np.clip((1.0 - y) / 0.06, 0, 1)
    blaze = (1 - sstep(blazew - 0.008, blazew + 0.008, np.abs(x) + 0.006 * n1)) * (1 - sstep(1.06, 1.09, y)) * sstep(0.9, 0.93, y)
    white_face = np.maximum(np.maximum(muzzle, blaze) * front, chin)
    orange_head = head * (1 - white_face)
    # 머리 줄무늬: 이마에 세로줄(가운데 흰 줄 양옆으로 휘어짐), 눈꼬리에서 볼 옆으로 가로줄, 뒤통수 줄
    fx = np.abs(x) - 0.03
    fore = sstep(0.5, 0.8, np.sin(fx * 70 - (y - 1.03) * 18 + n1 * 1.5)) * sstep(1.02, 1.05, y) * sstep(0.02, 0.08, z) * sstep(0.03, 0.05, np.abs(x))
    cheek = sstep(0.55, 0.85, np.sin((y - 0.96) * 80 + (np.abs(x) - 0.13) * 25 + n1 * 2)) * sstep(0.12, 0.16, np.abs(x)) * sstep(0.93, 0.95, y) * (1 - sstep(1.0, 1.02, y))
    ang = np.arctan2(x, -z + 0.25)
    back = sstep(0.55, 0.8, np.sin(ang * 9 + n1 * 2.0)) * sstep(1.0, 1.05, y) * (1 - sstep(-0.02, 0.06, z))
    top_stripes = np.maximum(fore, back)
    G += orange_head * np.maximum(top_stripes, cheek)
    R += orange_head
    # 몸: 흰 바탕에 옆구리·등 치즈색 얼룩
    bodyz = 1 - head
    blob = np.zeros(len(v))
    for c, r in [((0.15, 0.55, -0.03), 0.085), ((-0.16, 0.5, -0.02), 0.075), ((-0.14, 0.36, -0.07), 0.06), ((0.0, 0.62, -0.13), 0.1), ((0.09, 0.71, -0.06), 0.06)]:
        blob = np.maximum(blob, 1 - sstep(r * 0.75, r * 1.1, length(v - np.array(c)) + 0.03 * n1 + 0.015 * n2))
    # 어깨 바깥쪽에 살짝
    for s in (1, -1):
        blob = np.maximum(blob, (1 - sstep(0.05, 0.075, length(v - np.array([s * 0.16, 0.72, -0.02])) + 0.02 * n1)))
    R += bodyz * blob
    G += bodyz * blob * sstep(0.62, 0.85, np.sin(y * 70 + n1 * 3)) * 0.7
    # 손바닥 젤리(분홍): T자 자세에서 손바닥은 아래(-y)
    for s in ('l', 'r'):
        h = J[f'hand_{s}'] + np.array([np.sign(J[f'hand_{s}'][0]) * 0.035, -0.045, 0])
        Bp = np.maximum(Bp, 1 - sstep(0.018, 0.026, length(v - h)))
        for k in (-1, 0, 1):
            t = J[f'hand_{s}'] + np.array([np.sign(J[f'hand_{s}'][0]) * 0.075, -0.03, k * 0.022])
            Bp = np.maximum(Bp, 1 - sstep(0.008, 0.013, length(v - t)))
    R = np.clip(R, 0, 1) * (1 - Bp)
    return R, np.clip(G, 0, 1), Bp

def colorize(m, part):
    R, G, Bp = paint(np.asarray(m.vertices), part)
    rgba = np.stack([R, G, Bp, np.ones_like(R)], -1)
    m.visual = trimesh.visual.ColorVisuals(m, vertex_colors=(rgba * 255).round().astype(np.uint8))

colorize(body, 'body')
for e in ears: colorize(e, 'ear')

scene = trimesh.Scene()
scene.add_geometry(body, node_name='doll_body', geom_name='doll_body')
scene.add_geometry(ears[0], node_name='doll_ear_l', geom_name='doll_ear_l')
scene.add_geometry(ears[1], node_name='doll_ear_r', geom_name='doll_ear_r')
out = os.path.join(ROOT, 'public/figure/cat-doll.glb')
scene.export(out)
print('saved', out, 'body', len(body.vertices), 'verts', len(body.faces), 'faces', '| ears', [len(e.faces) for e in ears])
