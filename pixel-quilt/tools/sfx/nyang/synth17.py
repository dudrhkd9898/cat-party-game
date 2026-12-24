# 방울 딸랑 3번(둥근 종)을 느리게 3가지. a: 걸음마다, 달~랑 사이를 벌림  b: 두 걸음에 한 번  c: 두 걸음에 한 번, 세 번 흔들려 잦아듦
import importlib.util, json, subprocess, numpy as np
R = '/home/claude/sfx/'
sp = importlib.util.spec_from_file_location('s16', R+'scripts/synth16.py'); a = importlib.util.module_from_spec(sp); sp.loader.exec_module(a)
SR, mix, ting, add, seq, ONE, V = (getattr(a, k) for k in 'SR mix ting add seq ONE V'.split()); a.g.seed(1717)
D = lambda f, k, v: ting(f, k, v, ((1, 1), (2.76, .2)))
for i, p in enumerate(V):
    add(f'jingle2-a{i+1}', -25, mix((0, D(1180*p, .085, 1)), (.125, D(1480*p, .08, .65))))
    add(f'jingle2-b{i+1}', -25, mix((0, D(1120*p, .11, 1)), (.17, D(1400*p, .11, .65))))
    add(f'jingle2-c{i+1}', -25, mix((0, D(1050*p, .13, 1)), (.19, D(1320*p, .12, .6)), (.4, D(1180*p, .12, .32))))
meta = json.load(open(R+'make5/meta.json'))
for c, every in (('a', 1), ('b', 2), ('c', 2)):
    k = 'jingle2-'+c; st = [(.27*n, f'{k}{(n//every)%3+1}', 1) for n in range(0, 8, every)]; t0 = 2.6   # 방울 1개로 여덟 걸음 -> 여러 개로 여덟 걸음
    for n in range(0, 8, every): st += [(t0+.29*n+o, f'{k}{(n//every+j)%3+1}', v) for j, (o, v) in enumerate(((0, 1), (.07, .7), (.15, .55)))]
    y = seq(*st)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a','2',f'{R}make5/page/snd/{k}.mp3'], input=np.concatenate([y, np.zeros(int(.05*SR))]).astype(np.float32).tobytes(), check=True)
    v = np.array([np.sqrt((x**2).mean()) for x in np.array_split(y, 36)]); v /= v.max(); meta[k] = {'d': round(len(y)/SR, 1), 'e': [int(10+90*x**.6) for x in v]}
    print('=', k, f'{len(y)/SR:.1f}s 낱개 {len(ONE[k+"1"])/SR:.2f}s 최대 {np.abs(y).max():.2f}')
json.dump(meta, open(R+'make5/meta.json', 'w'))
