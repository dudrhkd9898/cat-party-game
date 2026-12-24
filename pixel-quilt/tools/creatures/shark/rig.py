# 사용자가 다듬은 상어(art/creatures/shark-user-2026-12-24.blend)에 뼈대와 동작을 넣어 art/creatures/shark-rig.blend 로 저장. 실행: python3 rig.py
# 겉모양은 그대로. 다물면 안 보이는 입 안쪽 벽만 뒤로 밀어, 입을 벌렸을 때 속이 깊어 보이게 함(CAVE)
# **shark-rig.blend 를 블렌더에서 고친 뒤에는 이 파일을 다시 돌리지 말고 export.py 만 돌릴 것**(다시 돌리면 고친 것이 사라짐)
# 앞 = -Y, 위 = +Z, 길이 1m. 뼈: Root(전체) · Body · Head · Jaw(아래턱) · Spine1 · Spine2 · Tail · TailFin · Fin_L/R(가슴지느러미) · Dorsal(등지느러미)
import bpy, os, math, collections, numpy as np
import scipy.sparse as sp, scipy.sparse.linalg as sl
from mathutils import Vector, Quaternion, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); ART = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..', 'art', 'creatures'))
bpy.ops.wm.open_mainfile(filepath=os.path.join(ART, 'shark-user-2026-12-24.blend'))
FPS, SWIM, BITE = 40, 36, 18      # 헤엄 한 바퀴 0.9초, 한 입 0.45초(규칙의 CHEW_GAP 과 같아야 함: game/raft-rules.js)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
sc = bpy.context.scene; sc.render.fps = FPS

# ---------- 뼈 ----------
B = {'Root': ((0, -.12, -.30), (0, .02, -.30), None), 'Body': ((0, -.12, 0), (0, .02, 0), 'Root'), 'Head': ((0, -.12, 0), (0, -.46, 0), 'Body'), 'Jaw': ((0, -.215, -.045), (0, -.385, -.105), 'Head'),
     'Spine1': ((0, .02, 0), (0, .12, 0), 'Body'), 'Spine2': ((0, .12, 0), (0, .21, 0), 'Spine1'), 'Tail': ((0, .21, 0), (0, .30, 0), 'Spine2'), 'TailFin': ((0, .30, 0), (0, .48, 0), 'Tail'),
     'Fin_L': ((.185, -.06, -.06), (.30, .0, -.19), 'Body'), 'Fin_R': ((-.185, -.06, -.06), (-.30, .0, -.19), 'Body'), 'Dorsal': ((0, -.02, .17), (0, .03, .32), 'Body')}
arm = bpy.data.armatures.new('SharkRig'); A = bpy.data.objects.new('SharkRig', arm); coll = bpy.data.objects['Shark_Body'].users_collection[0]; coll.objects.link(A); vl = bpy.context.view_layer
if bpy.context.mode != 'OBJECT' and bpy.ops.object.mode_set.poll(): bpy.ops.object.mode_set(mode='OBJECT')
for o in vl.objects: o.select_set(False)
vl.objects.active = A; A.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
for n, (h, t, p) in B.items(): e = arm.edit_bones.new(n); e.head, e.tail = h, t; e.parent = arm.edit_bones[p] if p else None; e.use_deform = n != 'Root'
bpy.ops.object.mode_set(mode='OBJECT'); A.show_in_front = True; arm.display_type = 'OCTAHEDRAL'

# ---------- 무게 ----------
# 몸통: 앞뒤 자리(y)로 이웃 마디끼리 부드럽게 나눠 가짐
CH = ['Head', 'Body', 'Spine1', 'Spine2', 'Tail', 'TailFin']; JO = [(-.12, .09), (.02, .06), (.12, .05), (.21, .045), (.30, .035)]      # (마디 자리, 섞는 반폭)
def chain(P):
    c = [sm(j - w, j + w, P[:, 1]) for j, w in JO]; W = {n: np.zeros(len(P)) for n in CH}; up = np.ones(len(P))
    for i, n in enumerate(CH): nx = c[i] if i < len(c) else np.zeros(len(P)); W[n] = up * (1 - nx) if i < len(c) else up; up = up * nx
    return W
def body_weights(P):
    W = chain(P); x, y, z = P.T
    for s, n in ((1, 'Fin_L'), (-1, 'Fin_R')):
        h, t = np.array(B[n][0]), np.array(B[n][1]); d = (t - h) / np.linalg.norm(t - h); k = sm(-.01, .075, (P - h) @ d) * sm(.165, .205, x * s) * (z < .03)
        for m in CH: W[m] = W[m] * (1 - k)
        W[n] = k
    # 등지느러미는 뿌리 자리에서 통째로: 몸이 휘어도 지느러미가 일그러지지 않게
    k = sm(.15, .20, z) * sm(.075, .045, np.abs(x)) * (y > -.16) * (y < .12); root = chain(np.array([[0, -.02, .17]])); 
    for m in CH: W[m] = W[m] * (1 - k) + root[m][0] * k * (1 - sm(.18, .27, z))
    W['Dorsal'] = k * sm(.18, .27, z); return W

body = bpy.data.objects['Shark_Body']; me = body.data; V = np.array([p.co[:] for p in me.vertices]); N = len(V); E = np.array([e.vertices[:] for e in me.edges]); mat = [m.name for m in me.materials]
inside = set(v for p in me.polygons if mat[p.material_index] == 'Mouth' for v in p.vertices); outside = set(v for p in me.polygons if mat[p.material_index] != 'Mouth' for v in p.vertices)
lip = inside & outside; cave = np.array(sorted(inside - outside)); nb = collections.defaultdict(list)
for a, b in E: nb[a].append(b); nb[b].append(a)
# 입술 한 바퀴를 양끝(입꼬리)에서 갈라 윗입술·아랫입술로
ends = [max(lip, key=lambda i: V[i, 0]), min(lip, key=lambda i: V[i, 0])]; side = {}
for s in [j for j in nb[ends[0]] if j in lip]:
    run, prev, cur = [], ends[0], s
    while cur != ends[1]: run.append(cur); nx = [j for j in nb[cur] if j in lip and j != prev]; prev, cur = cur, nx[0]
    side[np.mean(V[run, 2])] = run
low, high = side[min(side)], side[max(side)]; assert len(low) + len(high) + 2 == len(lip)
# 아래턱: 아랫입술 = 1, 윗입술 = 0, 목 뒤 = 0 으로 붙들고 그 사이를 고르게 이음(겉면과 입 안이 함께)
L = sp.csr_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (N, N)); D = sp.diags(np.asarray(L.sum(1)).ravel()); fix = np.full(N, np.nan); fix[V[:, 1] > -.165 + .10 * sm(-.04, -.13, V[:, 2]) * sm(.15, .09, np.abs(V[:, 0]))] = 0; fix[V[:, 2] > .02] = 0; fix[high] = 0; fix[low] = 1
chin = (V[:, 2] < -.10 + .3 * np.abs(V[:, 0])) & (V[:, 1] < -.31) & np.array([i not in inside for i in range(N)]); fix[chin & np.isnan(fix)] = 1      # 턱 끝은 한 덩어리로
free = np.isnan(fix); known = ~free; Lap = (D - L + 1e-7 * sp.identity(N)).tocsr(); u = np.where(known, np.nan_to_num(fix), 0.); u[free] = sl.spsolve(Lap[free][:, free].tocsc(), -(Lap[free][:, known] @ u[known])); jaw = sm(0, 1, u)
W = body_weights(V)
for m in CH: W[m] = W[m] * (1 - jaw)
W['Jaw'] = jaw
# 입 안쪽 벽을 뒤로(입술에서 먼 곳일수록)
CAVE = .085; dist = {i: 0 for i in lip}; q = collections.deque(lip)
while q:
    i = q.popleft()
    for j in nb[i]:
        if j in inside and j not in dist: dist[j] = dist[i] + 1; q.append(j)
far = max(dist.values()); [setattr(me.vertices[int(i)], 'co', V[i] + np.array([-.25 * V[i, 0], CAVE, .012]) * sm(0, .75, dist[i] / far)) for i in cave]; print('입 안', len(cave), '점, 입술에서 가장 먼 칸', far)

def give(o, W):
    o.modifiers.clear(); o.vertex_groups.clear(); keys = [k for k in W if W[k].max() > 0]; M = np.array([W[k] for k in keys]).T; order = np.argsort(-M, 1)[:, :4]; K = np.zeros_like(M); np.put_along_axis(K, order, np.take_along_axis(M, order, 1), 1); K[K < .004] = 0; K /= K.sum(1, keepdims=True)
    for c, k in enumerate(keys):
        g = o.vertex_groups.new(name=k)
        for i in np.nonzero(K[:, c])[0]: g.add([int(i)], float(K[i, c]), 'REPLACE')
    m = o.modifiers.new('뼈대', 'ARMATURE'); m.object = A; o.parent = A
give(body, W)
for o in [o for o in bpy.data.objects if o.type == 'MESH' and o is not body]:
    P = np.array([p.co[:] for p in o.data.vertices])
    if o.name == 'Shark_Teeth':      # 이빨은 하나씩: 위로 갈수록 좁으면 아랫니
        par = list(range(len(P)))
        def f(a):
            while par[a] != a: a = par[a]
            return a
        for e in o.data.edges: a, b = e.vertices; par[f(a)] = f(b)
        w = np.zeros(len(P)); ids = np.array([f(i) for i in range(len(P))])
        for k in set(ids): s = ids == k; Q = P[s]; z1, z0 = np.percentile(Q[:, 2], [70, 30]); w[s] = float(np.ptp(Q[Q[:, 2] > z1][:, 0]) < np.ptp(Q[Q[:, 2] < z0][:, 0]))
        print('아랫니', len(set(ids[w > .5])), '윗니', len(set(ids[w < .5]))); give(o, {'Jaw': w, 'Head': 1 - w})
    elif o.name.startswith('Shark_Gill'): give(o, body_weights(P))
    else: give(o, {'Head': np.ones(len(P))})

# ---------- 동작 ----------
R0 = {n: A.data.bones[n].matrix_local.to_3x3() for n in B}
for pb in A.pose.bones: pb.rotation_mode = 'QUATERNION'
def turn(n, *rots):      # 기본 자세에서 세상 축으로 돌림(라디안): ('Z', 각) = 좌우, ('X', 각) = 앞이 아래로 +, ('Y', 각) = 옆으로 기울임
    q = Quaternion()
    for ax, a in rots: q = Quaternion({'X': (1, 0, 0), 'Y': (0, 1, 0), 'Z': (0, 0, 1)}[ax], a) @ q
    A.pose.bones[n].rotation_quaternion = (R0[n].inverted() @ q.to_matrix() @ R0[n]).to_quaternion()
def move(n, v): A.pose.bones[n].location = R0[n].inverted() @ Vector(v)
def key(f):
    for pb in A.pose.bones: pb.keyframe_insert('rotation_quaternion', frame=f); pb.keyframe_insert('location', frame=f)
def rest():
    for pb in A.pose.bones: pb.rotation_quaternion = Quaternion(); pb.location = (0, 0, 0)
def action(name, frames, pose):
    act = bpy.data.actions.new(name); act.use_fake_user = True; A.animation_data_create(); A.animation_data.action = act
    for fr in range(frames + 1): rest(); pose(fr); key(fr)
    act.use_frame_range = True; act.frame_start, act.frame_end = 0, frames; return act
# 헤엄: 머리에서 꼬리로 흘러가는 물결(꼬리로 갈수록 크게). 마디마다 그 자리의 기울기만큼 돌림
wave = lambda s, t: (.020 - .045 * s + .165 * s * s) * math.sin(2 * math.pi * (t - s / 1.15)); mid = {'Head': -.30, 'Body': -.05, 'Spine1': .07, 'Spine2': .165, 'Tail': .255, 'TailFin': .40}
def swim(f):
    t = f / SWIM; X = lambda y: wave(y + .495, t); yaw = {n: -math.atan2(X(y + .01) - X(y - .01), .02) for n, y in mid.items()}; yaw['Head'] *= .8; c = 2 * math.pi * t
    move('Root', (X(-.12), 0, .008 * math.sin(2 * c))); turn('Body', ('Z', yaw['Body']), ('Y', .06 * math.sin(c - 1.2)))
    for n, p in (('Head', 'Body'), ('Spine1', 'Body'), ('Spine2', 'Spine1'), ('Tail', 'Spine2'), ('TailFin', 'Tail')): turn(n, ('Z', yaw[n] - yaw[p]))
    turn('Fin_L', ('Y', .10 * math.sin(c - .6)), ('X', .07 * math.sin(c))); turn('Fin_R', ('Y', .10 * math.sin(c - .6)), ('X', -.07 * math.sin(c))); turn('Dorsal', ('Y', -.09 * math.sin(c - 1.9)))
# 물기: 0 = 콱 다문 순간 → 머리를 흔들어 뜯음 → 고개를 들며 크게 벌림 → 다시 콱
def curve(f, pts):
    for (a, x), (b, y) in zip(pts, pts[1:]):
        if a <= f <= b: k = (f - a) / (b - a); return x + (y - x) * k * k * (3 - 2 * k)
    return pts[-1][1]
def bite(f):
    o = curve(f, [(0, -.03), (4, -.03), (12, .60), (15, .66), (18, -.03)]); up = curve(f, [(0, .17), (3, .12), (7, .0), (14, -.30), (16, -.26), (18, .17)]); sh = curve(f, [(0, 0), (2, .20), (5, -.20), (8, .10), (11, 0), (18, 0)]); go = curve(f, [(0, -.055), (4, -.03), (13, .035), (18, -.055)])
    move('Root', (0, go, 0)); turn('Body', ('X', up * .25)); turn('Head', ('X', up * .75), ('Z', sh), ('Y', sh * .5)); turn('Jaw', ('X', o)); turn('Spine1', ('X', -up * .2)); turn('Spine2', ('X', -up * .2))
action('헤엄', SWIM, swim); action('물기', BITE, bite); action('기본', 1, lambda f: None); A.animation_data.action = bpy.data.actions['헤엄']; sc.frame_start, sc.frame_end = 0, SWIM - 1; sc.frame_set(0)
out = os.path.join(ART, 'shark-rig.blend'); bpy.ops.wm.save_as_mainfile(filepath=out, compress=True); print('저장', out, os.path.getsize(out) // 1024, 'KB')
