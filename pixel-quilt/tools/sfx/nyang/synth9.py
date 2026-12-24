# 왕관 5차: 처음 3번(crown-c)의 1·2개째는 원본 그대로, 3개째만 5가지
import importlib.util, json, subprocess, numpy as np
R = '/home/claude/sfx/'
sp = importlib.util.spec_from_file_location('s8', R+'scripts/synth8.py'); a = importlib.util.module_from_spec(sp); sp.loader.exec_module(a)
SR, mix, bar, bell, room, C, brass, soften, seq, add, ONE = (getattr(a, k) for k in 'SR mix bar bell room C brass soften seq add ONE'.split())
g = a.z.w.q.g; T, pi, fade = g.T, np.pi, g.fade
b = lambda m, d, v=1, br=.9: v*brass(C(m), d, br, .08)          # 원본과 같은 나팔
B = lambda m, v, d=.7, k=.2: v*soften(bell(C(m), d, k), .003)
def slide(m0, m1, d, up):  # 나팔이 미끄러져 올라감
    t = T(d); f = C(m0)*(C(m1)/C(m0))**np.clip(t/up, 0, 1)**1.5; ph = 2*pi*np.cumsum(f*(1+.012*np.sin(2*pi*5.8*t)))/SR; w = .9*(.55+.45*np.clip(t/up, 0, 1))*np.minimum(t/.03, 1)
    return fade(sum(np.sin(k*ph)*np.exp(-(k-1)/(3.2*np.maximum(w, .05)))*(1.25 if k in (2, 3) else 1) for k in range(1, 13))*np.minimum(t/.018, 1), .002, .06)*.3
END = {
 'a': [(0, b(84, .24)), (0, b(79, .24, .55)), (0, b(76, .24, .5)), (0, B(96, .3))],                                   # 빰!  한 음 더 높이, 짧게
 'b': [(0, b(79, .09, .85)), (.12, b(84, .24)), (.12, b(79, .24, .5)), (.12, b(76, .24, .45)), (.12, B(96, .3))],     # 빠밤!
 'c': [(0, b(76, .075, .8)), (.095, b(79, .075, .85)), (.19, b(84, .24)), (.19, b(79, .24, .5)), (.19, b(76, .24, .45)), (.19, B(96, .3))],  # 빠라밤!
 'd': [(0, b(79, .2)), (0, b(76, .2, .5)), (0, b(72, .2, .45))]+[(.1+.055*i, .5*bar(C(m), .4, .09, .12)) for i, m in enumerate((84, 88, 91, 96))]+[(.32, B(96, .22))],  # 빰, 또로롱
 'e': [(0, slide(72, 84, .34, .16)), (.15, b(79, .19, .45)), (.15, b(76, .19, .4)), (.16, B(96, .28))]}               # 뿌왑!
meta = json.load(open(R+'make3/meta.json'))
for c, parts in END.items():
    k = 'crown5-'+c; add(k+'3', -17.5, room(mix(*parts), .1, .2)); y = seq((0, 'crown-c1', 1), (.66, 'crown-c2', 1), (1.32, k+'3', 1))
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a','2',f'{R}make3/page/snd/{k}.mp3'], input=np.concatenate([y, np.zeros(int(.05*SR))]).astype(np.float32).tobytes(), check=True)
    v = np.array([np.sqrt((x**2).mean()) for x in np.array_split(y, 36)]); v /= v.max(); meta[k] = {'d': round(len(y)/SR, 1), 'e': [int(10+90*x**.6) for x in v]}
    e = np.abs(ONE[k+'3']); r = np.sqrt(np.convolve(e**2, np.ones(882)/882, 'same')); print('&', k, f'{len(e)/SR:.2f}s 크게 들리는 길이 {np.sum(r > .25*r.max())/SR:.2f}s 최대 {e.max():.2f}')
r = ONE['crown-c3']; r = np.sqrt(np.convolve(r**2, np.ones(882)/882, 'same')); print('& 원래 3개째', f'크게 들리는 길이 {np.sum(r > .25*r.max())/SR:.2f}s')
json.dump(meta, open(R+'make3/meta.json', 'w'))
