# 멀리·많이 심는 식물의 가벼운 판(2026-12-23): make_plants.py 와 같은 모양을 면만 4분의 1쯤으로. 종이배 개울 둘레 숲(boat-scene.js)이 씀. 실행: python3 make_far.py → public/props/far.glb
from make_plants import *
if __name__ == '__main__': run({k: (*v[:3], v[3] * (1.25 if k[0] in 'TP' and k[:4] != 'Tuft' else 1), max(170, int(v[4] * .26)), *v[5:]) for k, v in M.items() if k[:4] in ('Tree', 'Pine', 'Bush', 'Rock', 'Fern', 'Grai', 'Snai')}, 'far')
