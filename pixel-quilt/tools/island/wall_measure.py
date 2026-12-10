# 냥봉섬 벽 재기 (2026-12-09): 벽 한 구간을 '원본'과 '결과' 두 파일에서 같은 자로 재서 숫자와 그림으로 낸다.
#  - 사용자가 직접 만든 벽(user_groove_example2.blend, 구간 user)을 원본(beach_v1.blend)과 비교해 홈·덩어리의 크기를 알아내고,
#  - 스크립트가 만든 벽(groove_fold_v8.blend, 구간 east·left·ga1·ga2·na·da)이 그 값과 비슷한지 확인하는 데 쓴다.
#  재는 법: 벽 선(높이 1.5m 등고선)을 따라 s, 벽에 수직으로 u(바깥 +).
#   벽 면 지도 = (s, 높이)마다 바깥에서 수평으로 쏜 선이 벽에 닿는 자리 u. 결과 − 원본 = 나옴(+)/들어감(−)
#   윗면 지도 = (s, u)마다 위에서 내려다본 높이
#   면 크기 = 벽 띠의 면 수(1m²당), 면 넓이, 이웃한 면 사이가 꺾인 각(사용자 벽: 1m²에 22개, 꺾인 각 가운데값 21°)
# 실행: python3 wall_measure.py <구간 user|east|left|ga1|ga2|na|da> <결과.blend> [원본.blend]   (구간은 groove_fold_v8.py의 SEGS)
#       → 숫자를 찍고 art/island/measure_<구간>_<결과 이름>.png(벽 면 지도·윗면 지도)를 만든다
import bpy, bmesh, math, os, sys
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
ART = os.path.join(HERE, '..', '..', '..', 'art', 'island')
import groove_fold_v8 as GF

SEGS = {c['name']: c for c in GF.SEGS}
SEGS['user'] = dict(name='user', X0=-7.6, X1=-0.9, Y0=0.4, Y1=5.2, S0=0.0, S1=99.0, seed=0)

def bvh_of(path):
    bpy.ops.wm.open_mainfile(filepath=path)
    return BVHTree.FromObject(bpy.data.objects['Island'], bpy.context.evaluated_depsgraph_get())
def face_map(bvh, seg, ss, hs, start=1.6):
    """hs = 높이 비율(0 발치 ~ 1 윗면). 자리마다 그 자리의 발치·윗면 높이로 잰다"""
    U = np.full((len(hs), len(ss)), np.nan)
    for j, s in enumerate(ss):
        p, t, n = seg.at(s); zf, zt = seg.zf(s), seg.zt(s)
        for i, hh in enumerate(hs):
            z = zf + hh * (zt - zf)
            h = bvh.ray_cast(Vector((p[0] + n[0] * start, p[1] + n[1] * start, z)), Vector((-n[0], -n[1], 0)), start + 1.5)
            if h[0] is not None: U[i, j] = start - h[3]
    return U
def top_map(bvh, seg, ss, us):
    Zm = np.full((len(us), len(ss)), np.nan)
    for j, s in enumerate(ss):
        p, t, n = seg.at(s)
        for i, u in enumerate(us):
            h = bvh.ray_cast(Vector((p[0] + n[0] * u, p[1] + n[1] * u, 60)), Vector((0, 0, -1)))
            if h[0] is not None: Zm[i, j] = h[0].z
    return Zm

def mesh_stats(path, seg, s0, s1, label):
    """벽 띠의 면이 얼마나 큰지: 1m²당 면 수, 면 넓이 가운데값, 이웃한 면 사이가 꺾인 각"""
    bpy.ops.wm.open_mainfile(filepath=path)
    bm = bmesh.new(); bm.from_mesh(bpy.data.objects['Island'].data); bm.normal_update(); wall = set()
    for f in bm.faces:
        c = f.calc_center_median()
        if not seg.inbox(c) or f.normal.z > GF.NZ_BAND: continue
        s, u = seg.su(c)
        if s0 < s < s1 and seg.ut(s) - 0.06 < u < seg.uf(s) + 0.2 and seg.zf(s) - 0.08 < c.z < seg.zt(s) + 0.08: wall.add(f)
    ar = np.array([f.calc_area() for f in wall]); tri = sum(len(f.verts) - 2 for f in wall)
    ang = np.array([math.degrees(e.link_faces[0].normal.angle(e.link_faces[1].normal)) for e in {e for f in wall for e in f.edges} if len(e.link_faces) == 2 and all(lf in wall for lf in e.link_faces)])
    print('  면 크기(%s): 벽 %.1f m²에 면 %d개 = 1m²당 %.0f개(삼각형으로 세면 %.0f개), 면 넓이 가운데값 %.0f cm² | 이웃 면 사이가 꺾인 각: 가운데값 %.0f°, 5° 미만 %d%%, 8° 미만 %d%%' % (
        label, ar.sum(), len(wall), len(wall) / ar.sum(), tri / ar.sum(), np.median(ar) * 1e4, np.median(ang), 100 * (ang < 5).mean(), 100 * (ang < 8).mean()))
    bm.free()

def measure(segname, result, orig):
    cfg = SEGS[segname]
    b0 = bvh_of(orig)
    def ground(x, y):
        h = b0.ray_cast(Vector((x, y, 60)), Vector((0, 0, -1))); return h[0].z if h[0] is not None else 0.0
    seg = GF.Seg(cfg, ground)
    s0 = max(cfg['S0'] - 0.3, 0.1); s1 = min(cfg['S1'] + 0.3, seg.LEN - 0.1)
    ss = np.arange(s0, s1, 0.02); us = np.arange(-0.9, 0.5, 0.02)
    zf = float(np.median(seg.ZF[(seg.S > s0) & (seg.S < s1)])); zt = float(np.median(seg.ZT[(seg.S > s0) & (seg.S < s1)]))
    zs = np.arange(0.05, 0.975, 0.025)                       # 높이 비율
    U0 = face_map(b0, seg, ss, zs); Z0 = top_map(b0, seg, ss, us)
    b1 = bvh_of(result); U1 = face_map(b1, seg, ss, zs); Z1 = top_map(b1, seg, ss, us)
    D = U1 - U0
    # 가운데 높이의 윤곽에서 홈(가장 들어간 곳)과 그 양옆 어깨(다시 나오다가 멈추는 곳)를 찾는다
    mid = D[len(zs) // 2]; sm = np.convolve(np.nan_to_num(mid), np.ones(5) / 5, mode='same')
    gro = [i for i in range(8, len(ss) - 8) if sm[i] < -0.035 and sm[i] == sm[i - 8:i + 9].min()]
    keep = []
    for i in gro:
        if not keep or ss[i] - ss[keep[-1]] > 0.3: keep.append(i)
    def shoulder(i0, step):
        i = i0; best = i0
        while 0 < i + step < len(mid) - 1 and abs(ss[i + step] - ss[i0]) < 0.75:
            i += step
            if mid[i] > mid[best] + 0.004: best = i
            elif abs(ss[i] - ss[best]) > 0.08: break
        return best
    print('[%s] %s  (원본 %s) 벽 높이 %.2f m, 잰 구간 s %.1f ~ %.1f' % (segname, os.path.basename(result), os.path.basename(orig), zt - zf, s0, s1))
    rows = []
    for i in keep:
        il, ir = shoulder(i, -1), shoulder(i, 1); dep = [float(np.nanmin(D[k, max(i - 10, 0):i + 11])) for k in (1, len(zs) // 4, len(zs) // 2, 3 * len(zs) // 4, len(zs) - 2)]
        w = ss[ir] - ss[il]; rel = (mid[il] - mid[i], mid[ir] - mid[i]); ang = math.degrees(math.atan2(ss[i] - ss[il], max(rel[0], 1e-3)) + math.atan2(ss[ir] - ss[i], max(rel[1], 1e-3)))
        # 윗면: 원래 평평하던 곳이 얼마나 뒤까지 낮아졌나(홈이 파고든 깊이)
        j0, j1 = max(i - 12, 0), i + 13; flat0 = Z0[:, j0:j1] > zt - 0.04; low = flat0 & (Z1[:, j0:j1] < Z0[:, j0:j1] - 0.03)
        edge0 = np.nanmedian([us[np.where(Z0[:, j] > zt - 0.04)[0].max()] for j in range(j0, j1) if (Z0[:, j] > zt - 0.04).any()])
        reach = edge0 - us[np.where(low)[0].min()] if low.any() else 0.0
        rows.append((ss[i], dep, w, rel, ang, reach))
        print('  홈 s=%.2f | 깊이(발치→꼭대기) %s | 입구 폭 %.2f (왼 %.2f / 오른 %.2f) | 어깨에서 바닥까지 %.2f / %.2f | 벌어진 각 %3.0f° | 윗면으로 %.2f m' % (ss[i], ' '.join('%+.2f' % d for d in dep), w, ss[i] - ss[il], ss[ir] - ss[i], rel[0], rel[1], ang, reach))
    edges = [ss[0]] + [r[0] for r in rows] + [ss[-1]]
    for a, b in zip(edges[:-1], edges[1:]):
        m = (ss > a + 0.3) & (ss < b - 0.3)
        if m.sum() < 5: continue
        prof = [float(np.nanmean(D[k][m])) for k in (1, len(zs) // 4, len(zs) // 2, 3 * len(zs) // 4, len(zs) - 2)]
        print('  덩어리 %.2f~%.2f | 나옴(발치→꼭대기) %s | 가운데 높이: 왼끝 %+.2f 오른끝 %+.2f' % (a + 0.3, b - 0.3, ' '.join('%+.2f' % d for d in prof), mid[m][0], mid[m][-1]))
    mesh_stats(orig, seg, s0 + 0.3, s1 - 0.3, '원본'); mesh_stats(result, seg, s0 + 0.3, s1 - 0.3, '결과')
    if rows:
        print('  요약: 홈 %d개, 간격 %s | 입구 폭 %.2f~%.2f | 어깨에서 바닥까지 %.2f~%.2f | 각 %.0f~%.0f°' % (len(rows), ' '.join('%.2f' % (b[0] - a[0]) for a, b in zip(rows[:-1], rows[1:])), min(r[2] for r in rows), max(r[2] for r in rows), min(min(r[3]) for r in rows), max(max(r[3]) for r in rows), min(r[4] for r in rows), max(r[4] for r in rows)))
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    fig, axs = plt.subplots(2, 1, figsize=(18, 7.5))
    im = axs[0].imshow(D, origin='lower', extent=[ss[0], ss[-1], zs[0] * (zt - zf), zs[-1] * (zt - zf)], aspect='equal', cmap='RdBu', vmin=-0.35, vmax=0.35)
    axs[0].set_title('%s / %s : wall face, out(+ blue) / in(- red) vs original   [x = along wall (m), y = height above foot (m)]' % (segname, os.path.basename(result))); plt.colorbar(im, ax=axs[0], fraction=0.012)
    im = axs[1].imshow(Z1, origin='lower', extent=[ss[0], ss[-1], us[0], us[-1]], aspect='equal', cmap='terrain', vmin=zf - 0.1, vmax=zt + 0.1)
    axs[1].contour(ss, us, Z1, levels=list(np.linspace(zf + 0.2, zt - 0.05, 5)) + [zt - 0.02], colors='k', linewidths=0.6)
    axs[1].set_title('top-down height map (y = across wall, + = outside)'); plt.colorbar(im, ax=axs[1], fraction=0.012)
    for ax in axs: ax.set_xticks(np.arange(math.floor(ss[0]), ss[-1], 0.25), minor=True); ax.grid(which='both', alpha=.15)
    fig.tight_layout(); out = os.path.join(ART, 'measure_%s_%s.png' % (segname, os.path.splitext(os.path.basename(result))[0])); fig.savefig(out, dpi=70); print('  그림', os.path.basename(out))

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('-')]
    segname = args[0]; result = args[1] if os.path.isabs(args[1]) else os.path.join(ART, args[1])
    orig = (args[2] if os.path.isabs(args[2]) else os.path.join(ART, args[2])) if len(args) > 2 else os.path.join(ART, 'beach_v1.blend' if segname == 'user' else 'user_groove_example2.blend')
    measure(segname, result, orig)
