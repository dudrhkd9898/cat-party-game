# 뼈대(cat-moves.glb)의 쉬는 자세에서, 뼈 길이를 줄인 뒤 관절들의 세상 위치를 계산한다.
# felt-doll.js의 DOLL_K와 같은 값을 써야 한다.
import json, struct, sys
import numpy as np

DOLL_K = json.load(open(__file__.replace('joints.py', 'proportions.json')))

def load(path):
    b = open(path, 'rb').read(); l = struct.unpack('<I', b[12:16])[0]
    return json.loads(b[20:20 + l])

def qmat(q):
    x, y, z, w = q
    return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])

def scale_of(name, K):
    for s in ('l', 'r'):
        if name in (f'calf_{s}', f'foot_{s}', f'ball_{s}'): return K['leg']
        if name == f'thigh_{s}': return K['hipWide']
        if name in (f'clavicle_{s}', f'upperarm_{s}'): return K['shoulder']
        if name in (f'lowerarm_{s}', f'hand_{s}'): return K['arm']
    if name == 'pelvis': return K['leg']
    if name in ('spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head'): return K['spine']
    return 1.0

def joints(glb, K=DOLL_K):
    j = load(glb); N = j['nodes']
    parent = {c: i for i, n in enumerate(N) for c in n.get('children', [])}
    cache = {}
    def world(i):
        if i in cache: return cache[i]
        n = N[i]
        M = np.eye(4)
        M[:3, :3] = qmat(n.get('rotation', [0, 0, 0, 1])) @ np.diag(n.get('scale', [1, 1, 1]))
        M[:3, 3] = np.array(n.get('translation', [0, 0, 0])) * scale_of(n.get('name', ''), K)
        W = world(parent[i]) @ M if i in parent else M
        cache[i] = W; return W
    return {n['name']: world(i)[:3, 3].tolist() for i, n in enumerate(N) if 'name' in n}

if __name__ == '__main__':
    J = joints(sys.argv[1])
    for k in ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l', 'thigh_l', 'calf_l', 'foot_l', 'ball_l']:
        print(f'{k:12s}', np.round(J[k], 3))
