# 냥봉섬: 홈 선 기록(groove_fold_v8_lines.json)을 읽는 공용 도우미 (round_test_v2.py · export_slice.py · rim_map.py 가 함께 씀)
# 홈 선 하나는 발치 앞 바닥 → 벽 → 윗면 안쪽으로 이어진 점들이다. 여기서는 그 가운데 '벽에 붙은 부분'과 '윗면 위의 꼬리'를 가른다.
import json, math
from mathutils import Vector
from mathutils.kdtree import KDTree


def split_groove(pts):
    """점들(좌표)을 아래에서 위로 놓고, 가파르게 서 있는 토막이 이어진 구간 가운데 가장 높이 오르는 것을 벽 부분으로 본다.
    (아래→위로 놓은 점들, 벽 발치 번호, 벽 꼭대기 번호)를 돌려준다. 꼭대기 번호 뒤의 점 = 윗면 위의 꼬리."""
    pts = list(pts)
    if pts[0][2] > pts[-1][2]: pts = pts[::-1]
    steep = [(b[2] - a[2]) / max(math.hypot(b[0] - a[0], b[1] - a[1]), 1e-6) >= 0.8 for a, b in zip(pts[:-1], pts[1:])]
    best = (0, 0, 1); i = 0
    while i < len(steep):
        if not steep[i]: i += 1; continue
        j = i
        while j < len(steep) and steep[j]: j += 1
        if pts[j][2] - pts[i][2] > best[0]: best = (pts[j][2] - pts[i][2], i, j)
        i = j
    return pts, best[1], best[2]


def groove_verts(bm, lines_path, segs=None):
    """홈 선마다 메시의 점을 찾아 {(구간, 홈 번호): (아래→위로 놓은 점들, 벽 발치 번호, 벽 꼭대기 번호)} 를 돌려준다."""
    bm.verts.ensure_lookup_table()
    kd = KDTree(len(bm.verts))
    for v in bm.verts: kd.insert(v.co, v.index)
    kd.balance()
    out = {}
    for ln in json.load(open(lines_path)):
        if ln['kind'] != 'groove' or (segs and ln['seg'] not in segs): continue
        vs = []
        for p in ln['pts']:
            if p is None: continue
            co, idx, d = kd.find(Vector(p))
            if d < 1e-3 and (not vs or vs[-1].index != idx): vs.append(bm.verts[idx])
        if len(vs) < 3: continue
        if vs[0].co.z > vs[-1].co.z: vs = vs[::-1]
        _, i0, i1 = split_groove([tuple(v.co) for v in vs])
        out[(ln['seg'], ln['groove'])] = (vs, i0, i1)
    return out


def notch_faces(bm, lines_path, steep, dz=0.06, segs=None):
    """홈이 윗면을 파고든 자리의 면: 홈 선의 벽 꼭대기와 그 뒤(윗면 위의 꼬리)의 점에 닿은 가파른 면 가운데, 벽 꼭대기보다 아래로 내려가지 않는 것.
    (벽 앞면의 홈 비탈은 꼭대기 아래로 내려가므로 들어가지 않는다.) 윗면 쪽 V 홈의 비탈만 고르는 것."""
    faces = set()
    for (seg, g), (vs, i0, i1) in groove_verts(bm, lines_path, segs).items():
        zt = vs[i1].co.z
        for v in vs[i1:]:
            for f in v.link_faces:
                if f.normal.z < steep and min(w.co.z for w in f.verts) >= zt - dz: faces.add(f)
    return faces
