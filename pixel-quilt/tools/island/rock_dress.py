# 냥봉섬: 벽에 바위 덧붙이기 — 놓을 자리 계산 (2026-12-12 시험 1차: 첫 선반의 모퉁이 높은 절벽 '마')
#   사용자: "돌 100개짜리를 여기 벽에다 넣는 건 어떨까" → 벽 전체를 바위로 다시 쌓지 않고, 지금 지형 벽을 바탕으로 두고
#   큰 바위 몇 개를 벽에 반쯤 묻어 덧붙이고 발치에 잔돌을 놓는다(넓은 면은 비워 둠). 섬 지형은 읽기만 한다.
# 아래 PLAN 에 '어느 바위를 어디쯤에'만 적으면, 지형(시험 화면용으로 내보낸 glb)에 맞춰 정확한 자리·방향을 계산해
#   public/island/island-rocks.json 으로 적는다(시험 화면의 src/island-rocks.js 가 읽음). 바위 모양은 tools/island/rock_kit.py 가 만든 묶음.
# 실행: python3 tools/island/rock_dress.py            (numpy 만 필요. PLAN 을 고친 뒤 다시 돌리고 시험 화면을 새로 고침)
#   좌표는 Blender 기준(x 오른쪽, y 안쪽(북), z 위). 바위의 앞면 = 묶음에서 -y 쪽.
# PLAN 항목:
#   wall  = 벽에 묻는 바위: near(벽 앞 땅 위의 한 점) 에서 가장 가까운 벽을 찾아, 벽 쪽을 등지고 서게 놓음
#           out = 벽 면에서 바위 앞면까지 튀어나오는 거리(m) · turn = 벽을 똑바로 보는 방향에서 더 돌리는 각(도) · lean = 벽 쪽으로 기대는 각 · roll = 옆으로 기우는 각
#           sink = 땅에 묻는 깊이(m) · s = 크기 배수(숫자 또는 [가로, 앞뒤, 높이]) · flip = 좌우 뒤집기
#   ground = 땅에 놓는 바위: at(자리), rz(돌린 각. 0 = 앞면이 남쪽)·그 밖은 같음
import json, math, os, struct, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(HERE, '..', '..', 'public', 'island')
TERRAIN = os.path.join(PUB, os.environ.get('TERRAIN', 'island-slice-round.glb'))
KIT = 'island-rockkit'

PLAN = [
    # 테라스 벽(높이 2m): 왼쪽에 큰 바위 하나(벽 높이의 4분의 3쯤) + 그 앞에 떨어진 모난 덩어리 + 발치 잔돌
    dict(id='R079', near=(-19.2, 11.2), out=0.50, s=0.26, lean=4, sink=0.10, tag='왼쪽 큰 바위'),
    dict(id='R042', at=(-18.5, 11.0), rz=14, s=0.36, sink=0.06, tag='그 앞에 떨어진 덩어리'),
    dict(id='R096', at=(-19.8, 11.5), rz=-30, s=0.45, tag='왼쪽 발치 잔돌'),
    dict(id='R094', at=(-18.9, 10.75), rz=15, s=0.42, sink=0.02, tag='앞에 흩어진 납작한 돌'),
    dict(id='R084', at=(-18.2, 10.35), rz=40, s=0.28, tag='앞에 떨어진 돌'),
    # 가운데는 비워 둠
    # 오른쪽: 중간 크기 둥근 바위(벽 높이의 절반쯤) + 잔돌
    dict(id='R078', near=(-17.2, 10.5), out=0.50, s=0.24, turn=8, lean=3, sink=0.08, tag='오른쪽 중간 바위'),
    dict(id='R100', at=(-17.75, 10.8), rz=-20, s=0.42, tag='그 옆 잔돌'),
    # 모퉁이(해변 쪽 3m 절벽): 선 바위 하나(벽 높이의 4분의 3쯤) + 발치의 납작한 덩어리 + 잔돌
    dict(id='R077', near=(-15.85, 9.95), out=0.55, s=0.33, lean=5, turn=-6, sink=0.14, tag='모퉁이 선 바위'),
    dict(id='R046', at=(-16.1, 9.4), rz=25, s=0.42, sink=0.10, tag='모퉁이 발치 덩어리'),
    dict(id='R088', at=(-15.55, 9.35), rz=70, s=0.36, tag='모퉁이 잔돌'),
]

# ---------- 지형 읽기(glb 의 Island 메시) ----------
def read_glb_mesh(path, name):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin0 = 20 + n + 8
    def acc(i):
        a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; off = bin0 + bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        dt = {5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        return np.frombuffer(b, dt, a['count'] * k, off).reshape(-1, k) if k > 1 else np.frombuffer(b, dt, a['count'], off)
    nd = next(x for x in j['nodes'] if x.get('name') == name); pr = j['meshes'][nd['mesh']]['primitives'][0]
    P = acc(pr['attributes']['POSITION']).astype(np.float64); I = acc(pr['indices']).astype(np.int64).reshape(-1, 3)
    P = np.stack([P[:, 0], -P[:, 2], P[:, 1]], axis=1)          # glTF(y 위) → Blender(z 위)
    return P[I]                                                  # 삼각형마다 점 셋

TRI = read_glb_mesh(TERRAIN, 'Island')
V0, E1, E2 = TRI[:, 0], TRI[:, 1] - TRI[:, 0], TRI[:, 2] - TRI[:, 0]
NRM = np.cross(E1, E2); NRM /= np.linalg.norm(NRM, axis=1, keepdims=True) + 1e-12

def ray(o, d, tmax=1e9):
    """지형과 만나는 가장 가까운 곳까지의 거리와 그 면의 방향(없으면 None)"""
    o = np.asarray(o, float); d = np.asarray(d, float)
    p = np.cross(d, E2); det = (E1 * p).sum(1); ok = np.abs(det) > 1e-12; inv = np.where(ok, 1 / np.where(ok, det, 1), 0)
    t0 = o - V0; u = (t0 * p).sum(1) * inv; q = np.cross(t0, E1); v = (q * d).sum(1) * inv; t = (E2 * q).sum(1) * inv
    hit = ok & (u >= -1e-9) & (v >= -1e-9) & (u + v <= 1 + 1e-9) & (t > 1e-6) & (t < tmax)
    if not hit.any(): return None
    i = np.where(hit)[0][np.argmin(t[hit])]; return float(t[i]), NRM[i]

def ground(x, y, top=60.0):
    r = ray((x, y, top), (0, 0, -1)); return None if r is None else top - r[0]

def find_wall(x, y, z0, reach=3.5):
    """(x, y) 에서 가장 가까운 벽: 닿는 점(평면), 벽이 바라보는 방향(평면 단위 벡터)"""
    best = None
    for hp in (0.45, 0.9):
        for a in np.arange(0, 360, 4.0):
            d = (math.cos(math.radians(a)), math.sin(math.radians(a)), 0.0); r = ray((x, y, z0 + hp), d, reach)
            if r is not None and (best is None or r[0] < best[0]): best = (r[0], a, hp)
    if best is None: raise SystemExit('벽을 못 찾음: %s' % ((x, y),))
    dist, a0, hp = best; ns = []
    for hp2 in (0.3, 0.6, 0.9, 1.2):                       # 그 둘레의 벽 방향을 평균(한 면의 기울기에 휘둘리지 않게)
        for da in (-14, -7, 0, 7, 14):
            a = math.radians(a0 + da); r = ray((x, y, z0 + hp2), (math.cos(a), math.sin(a), 0.0), dist + 0.6)
            if r is not None and abs(r[1][2]) < 0.8: n = r[1][:2] / (np.linalg.norm(r[1][:2]) + 1e-9); ns.append(n if n @ np.array([math.cos(a), math.sin(a)]) < 0 else -n)
    n = np.mean(ns, axis=0); n /= np.linalg.norm(n)
    c = np.array([x, y]) + dist * np.array([math.cos(math.radians(a0)), math.sin(math.radians(a0))])
    return c, n

def resolve(e, kit):
    k = kit[e['id']]; s = e.get('s', 1.0); s = [s, s, s] if not isinstance(s, (list, tuple)) else list(s)
    o = dict(id=e['id'], s=[round(v, 4) for v in s], lean=e.get('lean', 0), roll=e.get('roll', 0), flip=bool(e.get('flip')), tag=e.get('tag', ''))
    if 'near' in e:
        x, y = e['near']; z0 = ground(x, y); c, n = find_wall(x, y, z0)
        front = -k['y'][0] * s[1]                                # 원점에서 앞면까지
        p = c + n * (e.get('out', 0.4) - front) + np.array([-n[1], n[0]]) * e.get('side', 0.0)
        zf = ground(*(c + n * 0.2)); zb = min(z0, zf) if zf is not None else z0
        rz = math.degrees(math.atan2(n[0], -n[1])) + e.get('turn', 0)
        o.update(p=[round(float(p[0]), 3), round(float(p[1]), 3), round(zb - e.get('sink', 0.08), 3)], rz=round(rz, 1))
        # 벽 꼭대기(바위 뒤쪽 땅의 높이)와 바위 꼭대기를 견줘 봄
        zt = ground(*(c - n * 0.6)); o['_info'] = '벽 발치 %.2f · 벽 꼭대기 %.2f · 바위 꼭대기 %.2f(벽 높이의 %d%%) · 벽 방향 %d°' % (zb, zt, o['p'][2] + k['z'][1] * s[2], round((o['p'][2] + k['z'][1] * s[2] - zb) / max(zt - zb, 1e-6) * 100), round(rz - e.get('turn', 0)))
    else:
        x, y = e['at']; z0 = ground(x, y)
        o.update(p=[round(x, 3), round(y, 3), round(z0 - e.get('sink', 0.05), 3)], rz=e.get('rz', 0))
        o['_info'] = '땅 %.2f · 바위 꼭대기 %.2f' % (z0, o['p'][2] + k['z'][1] * s[2])
    return o

if __name__ == '__main__':
    kit = json.load(open(os.path.join(PUB, KIT + '.json')))
    out = [resolve(e, kit) for e in PLAN]
    for o in out: print(o['id'], o.get('tag', ''), o['p'], 'rz', o['rz'], 's', o['s'], '|', o.pop('_info'))
    json.dump(dict(kit=KIT + '.glb', note='tools/island/rock_dress.py 가 만든 파일(직접 고치지 않음). 좌표는 Blender 기준', rocks=out),
              open(os.path.join(PUB, 'island-rocks.json'), 'w'), ensure_ascii=False, indent=1)
    used = sorted(set(o['id'] for o in out)); print('바위 %d개(종류 %d: %s) · 삼각형 %d' % (len(out), len(used), ' '.join(used), sum(kit[o['id']]['tris'] for o in out)))
