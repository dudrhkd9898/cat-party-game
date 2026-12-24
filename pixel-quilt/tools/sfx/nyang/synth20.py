# 밤 풀벌레를 직접 만듦: 실제 풀벌레(8~10kHz)보다 훨씬 낮고 둥글게(1.6~2.6kHz)
import importlib.util, json, subprocess, numpy as np
from scipy.io import wavfile
R = '/home/claude/sfx/'
sp = importlib.util.spec_from_file_location('s18', R+'scripts/synth18.py'); L = importlib.util.module_from_spec(sp); sp.loader.exec_module(L)
SR, T, osc, C, pi, put, cn, slow, times, hump, aw, rng, gum, B = (getattr(L, k) for k in 'SR T osc C pi put cn slow times hump aw rng gum B'.split()); oo = L.w.oo; L.g.seed(2020)
def cricket(f, n, rate, a, bend=.03):  # 귀뚤: 짧은 떨림 n번
    d = n/rate; t = T(d); p = (t*rate) % 1; e = np.sin(pi*np.clip(p/.62, 0, 1))**2*np.interp(t/d, (0, .3, 1), (.55, 1, .75)); return a*osc(f*(1+bend*np.sin(pi*np.clip(p/.62, 0, 1))), (1, .08))*e
def ring(f, d, a, rate=19):  # 방울벌레: 리이잉
    t = T(d); return a*(osc(np.full(len(t), f), (1, .06))+.5*osc(np.full(len(t), f*1.004), (1,)))*(.6+.4*np.sin(2*pi*rate*t))*hump(t/d, .4)
def loop(D, fn): N = int(D*SR); y = .035*cn(N, 180, 600)*slow(N, 6, .2); fn(y); return y
def A(y):
    for t in np.arange(0, 12, 1.5): put(y, cricket(2150, 4, 17, 1), t+rng.uniform(0, .12))
    for t in np.arange(.8, 12, 2.0): put(y, cricket(1780, 3, 14, .45), t+rng.uniform(0, .25))
    for t in (2.6, 7.1, 10.4): put(y, cricket(2480, 6, 21, .3), t)
def Bb(y):
    for t, f, d, a in ((0, 2050, 1.5, 1), (2.4, 2050, 1.3, .85), (4.9, 2300, 1.6, .7), (7.2, 2050, 1.5, 1), (9.7, 2300, 1.4, .75)): put(y, ring(f, d, a), t)
    for t in (1.7, 4.2, 6.6, 9.1, 11.4): put(y, cricket(1700, 3, 13, .32), t)
def Cc(y):
    for t in np.arange(0, 16, 2.0): put(y, cricket(2150, 4, 17, .8), t+rng.uniform(0, .15))
    for t in np.arange(1.1, 16, 2.7): put(y, cricket(1780, 3, 14, .4), t+rng.uniform(0, .2))
    for s in (4.3, 12.2): put(y, .5*oo(.34, 60, 62, 60), s); put(y, .5*oo(.62, 60, 63, 57), s+.5)
meta = json.load(open(R+'make6/meta.json'))
for k, D, fn, lv in (('night2-a', 12, A, -36), ('night2-b', 12, Bb, -36), ('night2-c', 16, Cc, -36)):
    y = loop(D, fn); y *= 10**((lv-aw(y))/20); wavfile.write(f'{R}make6/one/{k}.wav', SR, (np.clip(y, -1, 1)*32767).astype(np.int16)); two = np.concatenate([y, y])*2.0; n = int(.3*SR); two[:n] *= np.linspace(0, 1, n); two[-SR:] *= np.linspace(1, 0, SR)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a','4',f'{R}make6/page/snd/{k}.mp3'], input=np.clip(two, -.98, .98).astype(np.float32).tobytes(), check=True)
    v = np.array([np.sqrt((x**2).mean()) for x in np.array_split(two, 36)]); v /= v.max(); meta[k] = {'d': round(len(two)/SR), 'e': [int(10+90*x**.8) for x in v]}
    S = np.abs(np.fft.rfft(y))**2; f = np.fft.rfftfreq(len(y), 1/SR); print(f'#{k} 최대{np.abs(two).max():.2f} 중심{int((S*f).sum()/S.sum())}Hz 4kHz위 {100*S[f>4000].sum()/S.sum():.2f}% 이음새차 {abs(y[0]-y[-1]):.4f}')
json.dump(meta, open(R+'make6/meta.json', 'w'))
