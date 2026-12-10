# 냥봉섬 벽 확인 (2026-12-10): 벽을 더 만든 뒤에 "건드리면 안 되는 곳이 그대로인지" 세어 본다.
#  1) 사용자가 손으로 만든 점(user_groove_example2.blend에서 beach_v1과 달라진 점)이 새 결과에 같은 자리로 남아 있는가
#  2) 바뀐 점이 모두 만든 구간(groove_fold_v8.py의 SEGS) 둘레 안에 있는가
#  3) 이전 결과에서 이미 만든 구간이 그대로인가: 그 구간의 맨 바깥 어깨 선(이웃 구간과 만나는 이음매 선) 안쪽의 점과 면을 견준다
#     (이음매 선 바깥 = 이웃 구간과 이어지는 덩어리. 여기는 달라져도 된다)
# 실행: python3 wall_same.py <이전 결과.blend> <새 결과.blend>      (이전 결과의 _lines.json이 같은 자리에 있어야 한다)
#       예) python3 wall_same.py groove_fold_v7.blend groove_fold_v8.blend
import bpy, sys, os, json
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import groove_fold_v8 as GF
TOL = 1e-4                       # 같은 자리로 보는 거리(m)

def load(path):
    bpy.ops.wm.open_mainfile(filepath=path); me = bpy.data.objects['Island'].data
    co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    return co, [tuple(p.vertices) for p in me.polygons]

if __name__ == '__main__':
    args = [a if os.path.isabs(a) else os.path.join(GF.ART, a) for a in sys.argv[1:] if not a.startswith('-')]
    old_path, new_path = args[0], args[1]
    O, _ = load(os.path.join(GF.ART, 'beach_v1.blend'))
    A, FA = load(old_path); B, FB = load(new_path)
    LA = json.load(open(old_path.replace('.blend', '_lines.json')))
    U, FU = load(os.path.join(GF.ART, 'user_groove_example2.blend'))        # 마지막에 연다: 벽 선을 이 파일의 지형에서 찾는다
    bvh = BVHTree.FromObject(bpy.data.objects['Island'], bpy.context.evaluated_depsgraph_get())
    def ground(x, y):
        h = bvh.ray_cast(Vector((x, y, 60)), Vector((0, 0, -1))); return h[0].z if h[0] is not None else 0.0
    tb = cKDTree(B)

    # 1) 사용자가 손댄 점
    user = np.array([U[i] for i in range(len(U)) if i >= len(O) or np.linalg.norm(U[i] - O[i]) > 0.002])
    d = tb.query(user)[0]
    print('1) 사용자가 손으로 만든 점 %d개 중 새 결과에 같은 자리로 남은 점 %d개%s' % (len(user), int((d < TOL).sum()), '' if (d < TOL).all() else '  ← 달라진 점이 있음!'))

    # 2) 바뀐 점이 만든 구간 둘레 안에 있는가
    segs = {c['name']: GF.Seg(c, ground) for c in GF.SEGS}
    dU = tb.query(U)[0]; dB = cKDTree(U).query(B)[0]
    ch = np.concatenate([U[dU > TOL], B[dB > TOL]])
    owner = np.full(len(ch), '', dtype=object)
    for name, seg in segs.items():
        for i, p in enumerate(ch):
            if not owner[i] and seg.inbox(Vector(p)): owner[i] = name
    print('2) 사용자 파일에서 바뀐 점(없어짐·옮겨짐·새로 생김) %d개 | 만든 구간 둘레 밖에 있는 점 %d개%s' % (len(ch), int((owner == '').sum()), '' if (owner != '').all() else '  ← 구간 밖이 바뀜!'))
    if len(ch): print('   바뀐 곳의 범위: x %.1f ~ %.1f, y %.1f ~ %.1f, 높이 %.2f ~ %.2f' % (ch[:, 0].min(), ch[:, 0].max(), ch[:, 1].min(), ch[:, 1].max(), ch[:, 2].min(), ch[:, 2].max()))
    for p in ch[owner == ''][:10]: print('     구간 밖: x %.2f y %.2f z %.2f' % tuple(p))

    # 3) 이전 결과의 구간이 그대로인가
    ta = cKDTree(A); dA = tb.query(A)[0]; dBA = ta.query(B)[0]
    print('3) 이전 결과(%s)의 구간: 맨 바깥 어깨 선 안쪽을 견줌' % os.path.basename(old_path))
    for name in dict.fromkeys(ln['seg'] for ln in LA):
        seg = segs[name]; sh = [ln for ln in LA if ln['seg'] == name and ln['kind'] == 'shoulder']
        def prof(ln):
            P = np.array([p for p in ln['pts'] if p is not None]); s = np.array([seg.su(Vector(p))[0] for p in P]); o = np.argsort(P[:, 2]); return P[o, 2], s[o]
        profs = [prof(ln) for ln in sh]; lo = min(profs, key=lambda p: p[1].mean()); hi = max(profs, key=lambda p: p[1].mean())
        def inzone(P):
            out = np.zeros(len(P), bool)
            m = (P[:, 0] > seg.bb[0]) & (P[:, 0] < seg.bb[1]) & (P[:, 1] > seg.bb[2]) & (P[:, 1] < seg.bb[3])
            for i in np.nonzero(m)[0]:
                p = Vector(P[i]); s, u = seg.su(p)
                if not (0.02 < s < seg.LEN - 0.02 and seg.ut(s) - 1.0 < u < seg.uf(s) + 0.8 and seg.zf(s) - 0.3 < p.z < seg.zt(s) + 0.35): continue
                out[i] = np.interp(p.z, *lo) - 0.004 <= s <= np.interp(p.z, *hi) + 0.004
            return out
        zA = inzone(A); zB = inzone(B); badA = zA & (dA > TOL); badB = zB & (dBA > TOL)
        def fset(P, F, z):
            out = {}
            for f in F:
                if all(z[i] for i in f): out[frozenset(tuple(np.round(P[i], 4)) for i in f)] = f
            return out
        fa = fset(A, FA, zA); fb = fset(B, FB, zB); onlyA = [k for k in fa if k not in fb]; onlyB = [k for k in fb if k not in fa]
        def edge_dist(k):                                    # 면 가운데에서 이음매 선까지(가까운 쪽)
            c = np.mean([list(p) for p in k], axis=0); s = seg.su(Vector(c))[0]; return min(s - np.interp(c[2], *lo), np.interp(c[2], *hi) - s)
        far = [k for k in onlyA + onlyB if edge_dist(k) > 0.4]
        print('   [%s] 점: 이전 %d개 중 없어지거나 옮겨진 점 %d개, 새로 생긴 점 %d개 | 면: 이전 %d개 중 달라진 면 %d개(새 결과에만 있는 면 %d개), 그 가운데 이음매 선에서 0.4m 넘게 떨어진 면 %d개'
              % (name, int(zA.sum()), int(badA.sum()), int(badB.sum()), len(fa), len(onlyA), len(onlyB), len(far)))
        for lab, P, bad in (('없어지거나 옮겨진 점', A, badA), ('새로 생긴 점', B, badB)):
            for i in np.nonzero(bad)[0][:8]:
                p = Vector(P[i]); s, u = seg.su(p); print('       %s: x %.2f y %.2f z %.2f | 이음매 선까지 %.2f m' % (lab, p.x, p.y, p.z, min(s - np.interp(p.z, *lo), np.interp(p.z, *hi) - s)))
