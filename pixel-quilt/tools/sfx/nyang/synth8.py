# 왕관 4차: 처음 3개 그대로 + 새 2개. d = 처음 나팔(3번) 음색 그대로, 3개째도 1·2개째만큼 짧게. e = 처음 종(1번)에 그 나팔을 얇게 겹침
import importlib.util, json, subprocess, numpy as np
R = '/home/claude/sfx/'
sp = importlib.util.spec_from_file_location('s7', R+'scripts/synth7.py'); z = importlib.util.module_from_spec(sp); sp.loader.exec_module(z)
SR, mix, bar, bell, room, C, brass, soften, seq, add, ONE = (getattr(z, k) for k in 'SR mix bar bell room C brass soften seq add ONE'.split())
for i, (m, lv) in enumerate(((84, -20), (88, -19), (91, -17.5))):
    last = i == 2
    add(f'crown4-d{i+1}', lv, room(mix((0, brass(C(m-12), .2, .9, .08)), (0, .3*soften(bell(C(m), .7, .2), .003)), *([(0, .6*brass(C(q), .2, .8, .08)) for q in (72, 76)]+[(.06*(k+1), .3*soften(bell(C(q), .6, .16), .003)) for k, q in enumerate((96, 100))] if last else [])), .1, .2))
    add(f'crown4-e{i+1}', lv, room(mix((0, soften(bell(C(m), .9, .24), .003)), (0, .38*brass(C(m-12), .15, .7, .08)), (0, .4*bar(C(m-24), .15, .03, .3)), *([(.07*(k+1), .4*soften(bell(C(q), .8, .2), .003)) for k, q in enumerate((96, 100, 103))]+[(.07*(k+1), .3*brass(C(q), .12, .7, .08)) for k, q in enumerate((84, 88))] if last else [])), .12, .22))
meta = json.load(open(R+'make3/meta.json'))
for c in 'de':
    k = 'crown4-'+c; y = seq(*[(.66*i, f'{k}{i+1}', 1) for i in range(3)])
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a','2',f'{R}make3/page/snd/{k}.mp3'], input=np.concatenate([y, np.zeros(int(.05*SR))]).astype(np.float32).tobytes(), check=True)
    v = np.array([np.sqrt((x**2).mean()) for x in np.array_split(y, 36)]); v /= v.max(); meta[k] = {'d': round(len(y)/SR, 1), 'e': [int(10+90*x**.6) for x in v]}
    print('&', k, [round(len(ONE[f'{k}{i}'])/SR, 2) for i in (1, 2, 3)], round(float(np.abs(y).max()), 2))
json.dump(meta, open(R+'make3/meta.json', 'w'))
