# 왕관 8차: 7차 1번(솔)에서 마지막 음을 길게. a 나팔 조금 길게, b 나팔 더 길게, c 나팔 조금 + 맨 끝 '통'이 울림
import importlib.util, json, subprocess, numpy as np
R = '/home/claude/sfx/'
sp = importlib.util.spec_from_file_location('s11', R+'scripts/synth11.py'); q = importlib.util.module_from_spec(sp); sp.loader.exec_module(q)
SR, mix, room, C, seq, add, ONE, T, pi, fade, gum, ball = (getattr(q, k) for k in 'SR mix room C seq add ONE T pi fade gum ball'.split()); B = q.q.B
def chew(m, d, v=1, bend=.13, wob=.07):  # 길어져도 쫀득하게: 첫 튕김은 같고, 몸통이 둥글게 이어지다 스러짐
    t = T(d+.08); s = np.maximum(t-.03, 0); f = C(m)*(1-bend*np.exp(-t/.018)+wob*np.sin(2*pi*12*s)*np.exp(-s/.07)+.012*np.sin(2*pi*6*t)*np.clip((t-.12)/.1, 0, 1)); ph = 2*pi*np.cumsum(f)/SR
    w = .18+.95*np.exp(-((t-.045)/.05)**2)+.3*np.clip((t-.05)/.05, 0, 1)*np.exp(-np.maximum(t-.1, 0)/(d*.7)); e = np.minimum(t/.01, 1)*np.exp(-np.maximum(t-d*.62, 0)/(d*.2))
    return v*fade((sum(np.sin(k*ph)*np.exp(-(k-1)/(3*w))*(1.2 if k in (2, 3) else 1) for k in range(1, 11))*.3+.2*np.sin(ph))*e, .003, .04)
ms = (84, 88, 91, 96, 100, 103); vs = (1, .9, .8, .7, .6, .5)
E = {'a': (.32, .25, 0), 'b': (.46, .36, 0), 'c': (.32, .25, 1)}; meta = json.load(open(R+'make3/meta.json'))
def heard(y): r = np.sqrt(np.convolve(y**2, np.ones(882)/882, 'same')); return np.sum(r > .2*r.max())/SR
for c, (d, s0, ring) in E.items():
    k = 'crown8-'+c; bs = ball(s0, .15, .72, 6); parts = [(0, chew(79, d))]+[(s, gum(n, .8*v)) for s, n, v in zip(bs, ms, vs)]
    if ring: parts += [(bs[-1], gum(103, .45, .75, .22)), (bs[-1], B(103, .3, .9, .3)), (bs[-1], B(91, .2, .9, .3))]
    add(k+'3', -17.5, room(mix(*parts), .09, .18)); y = seq((0, 'crown-c1', 1), (.66, 'crown-c2', 1), (1.32, k+'3', 1))
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a','2',f'{R}make3/page/snd/{k}.mp3'], input=np.concatenate([y, np.zeros(int(.05*SR))]).astype(np.float32).tobytes(), check=True)
    v = np.array([np.sqrt((x**2).mean()) for x in np.array_split(y, 36)]); v /= v.max(); meta[k] = {'d': round(len(y)/SR, 1), 'e': [int(10+90*x**.6) for x in v]}
json.dump(meta, open(R+'make3/meta.json', 'w'))
print('&&& 나팔만:', '지난번 %.2fs' % heard(q.chew(79, .18)), ' '.join(f'{c} {heard(chew(79, d)):.2f}s' for c, (d, _, _) in E.items()))
for k in ('crown7-a3', 'crown8-a3', 'crown8-b3', 'crown8-c3'): print(f'&&& {k} 전체 {len(ONE[k])/SR:.2f}s 크게 들리는 길이 {heard(ONE[k]):.2f}s 최대 {np.abs(ONE[k]).max():.2f}')
