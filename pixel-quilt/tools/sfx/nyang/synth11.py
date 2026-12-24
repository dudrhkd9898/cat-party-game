# 왕관 7차: 6차 5번(crown6-e)에서 마지막 나팔만 높게. 밑에 깔린 낮은 음과 옥타브 아래 울림을 뺌
import importlib.util, json, subprocess, numpy as np
R = '/home/claude/sfx/'
sp = importlib.util.spec_from_file_location('s10', R+'scripts/synth10.py'); q = importlib.util.module_from_spec(sp); sp.loader.exec_module(q)
SR, mix, room, C, seq, add, ONE, T, pi, fade, gum, ball = (getattr(q, k) for k in 'SR mix room C seq add ONE T pi fade gum ball'.split())
def chew(m, d, v=1, bend=.13, wob=.07):  # 앞과 같은 쫀득한 나팔, 낮은 울림 없음
    t = T(d+.06); s = np.maximum(t-.03, 0); f = C(m)*(1-bend*np.exp(-t/.018)+wob*np.sin(2*pi*12*s)*np.exp(-s/.07)); ph = 2*pi*np.cumsum(f)/SR
    w = .18+.95*np.exp(-((t-.045)/.05)**2); e = np.minimum(t/.01, 1)*np.exp(-np.maximum(t-d*.45, 0)/(d*.28))
    return v*fade((sum(np.sin(k*ph)*np.exp(-(k-1)/(3*w))*(1.2 if k in (2, 3) else 1) for k in range(1, 11))*.3+.2*np.sin(ph))*e, .003, .03)
ms = (84, 88, 91, 96, 100, 103); vs = (1, .9, .8, .7, .6, .5)
E = {'a': (79, (), ms), 'b': (84, (79,), (88, 91, 96, 100, 103, 108)), 'c': (88, (84,), (91, 96, 100, 103, 108, 112))}
meta = json.load(open(R+'make3/meta.json'))
def peak(y): S = np.abs(np.fft.rfft(y[:int(.16*SR)]*np.hanning(int(.16*SR)), 1 << 17)); f = np.fft.rfftfreq(1 << 17, 1/SR); b = f < 3000; return f[b][np.argmax(S[b])], (S[f < 600]**2).sum()/(S**2).sum()
for c, (m, under, run) in E.items():
    k = 'crown7-'+c; add(k+'3', -17.5, room(mix((0, chew(m, .18)), *[(0, chew(n, .17, .38)) for n in under], *[(s, gum(n, v)) for s, n, v in zip(ball(.17, .15, .72, 6), run, vs)]), .09, .18))
    y = seq((0, 'crown-c1', 1), (.66, 'crown-c2', 1), (1.32, k+'3', 1))
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a','2',f'{R}make3/page/snd/{k}.mp3'], input=np.concatenate([y, np.zeros(int(.05*SR))]).astype(np.float32).tobytes(), check=True)
    v = np.array([np.sqrt((x**2).mean()) for x in np.array_split(y, 36)]); v /= v.max(); meta[k] = {'d': round(len(y)/SR, 1), 'e': [int(10+90*x**.6) for x in v]}
json.dump(meta, open(R+'make3/meta.json', 'w'))
for k in ('crown-c1', 'crown-c2', 'crown6-e3', 'crown7-a3', 'crown7-b3', 'crown7-c3'): p, lo = peak(ONE[k]); print(f'&&& {k:10} 나팔에서 가장 센 음 {p:6.0f}Hz, 600Hz 아래 비율 {100*lo:4.1f}%')
