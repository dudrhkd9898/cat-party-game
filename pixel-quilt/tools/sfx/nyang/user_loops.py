# 사용자가 준 두 소리(모닥불, 풀벌레)를 끊김 없는 반복 소리로. 원본은 건드리지 않음
import importlib.util, json, subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfiltfilt
R = '/home/claude/sfx/'; SR = 44100
sp = importlib.util.spec_from_file_location('s1', R+'scripts/synth.py'); s1 = importlib.util.module_from_spec(sp); sp.loader.exec_module(s1)
def load(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','2','-ar',str(SR),'-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(float)
def f(x, kind, hz, o=2): return sosfiltfilt(butter(o, hz, kind, fs=SR, output='sos'), x, axis=0)
def loop(x, start, length, xf):  # 끝을 앞머리와 겹쳐(같은 힘으로) 이음새를 없앰
    a = int(start*SR); n = int(length*SR); k = int(xf*SR); y = x[a:a+n].copy(); tail = x[a+n:a+n+k]; t = np.linspace(0, np.pi/2, k)[:, None]; y[:k] = y[:k]*np.sin(t)+tail*np.cos(t); return y
def aw(y): return 10*np.log10(np.mean([ (s1.aweight(y[:, c])**2).mean() for c in (0, 1)])+1e-12)
def level(y, lv=-34): return y*10**((lv-aw(y))/20)
U = '/mnt/user-data/uploads/'
x = f(load(U+'37a88818-fire_place.mp3'), 'high', 130); L = 40; best = min(np.arange(1, 59-L-2.2, .5), key=lambda s: np.percentile(np.abs(x[int(s*SR):int((s+L)*SR)]), 99.99))
y = level(loop(x, best, L, 2)); pk0 = np.abs(y).max(); lim = .32; y = np.where(np.abs(y) > lim, np.sign(y)*(lim+.12*np.tanh((np.abs(y)-lim)/.12)), y); fire = level(y)
c = f(load(U+'82f4494b-mixkit-crickets-and-insects-in-the-wild-ambience-39.wav'), 'high', 200)
plain = level(loop(c, .3, 22.5, 2.5)); lo = f(c, 'low', 5500); soft = level(loop(lo+.32*(c-lo), .3, 22.5, 2.5))   # 5.5kHz 위를 10dB 낮춤
OUT = {'fire2-a': fire, 'night-a': plain, 'night-b': soft}; meta = json.load(open(R+'make6/meta.json'))
for k, y in OUT.items():
    wavfile.write(f'{R}make6/one/{k}.wav', SR, (np.clip(y, -1, 1)*32767).astype(np.int16)); two = np.concatenate([y, y])*2.0; n = int(.3*SR); two[:n] *= np.linspace(0, 1, n)[:, None]; two[-SR:] *= np.linspace(1, 0, SR)[:, None]
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-q:a','4',f'{R}make6/page/snd/{k}.mp3'], input=np.clip(two, -.98, .98).astype(np.float32).tobytes(), check=True)
    v = np.array([np.sqrt((q**2).mean()) for q in np.array_split(two, 36)]); v /= v.max(); meta[k] = {'d': round(len(two)/SR), 'e': [int(10+90*q**.8) for q in v]}
    m = y.mean(1); d = np.abs(np.diff(np.r_[m[-2000:], m[:2000]])); r = [20*np.log10(np.sqrt((s**2).mean())) for s in (m[-SR:], m[:SR], m)]
    S = np.abs(np.fft.rfft(m))**2; fr = np.fft.rfftfreq(len(m), 1/SR); print(f'{k} {len(y)/SR:.1f}s 최대{np.abs(two).max():.2f} 이음새 {d[1999]/np.median(d):.1f}배 끝/처음/전체 {r[0]:.1f}/{r[1]:.1f}/{r[2]:.1f}dB 8kHz위 {100*S[fr>8000].sum()/S.sum():.0f}% 저음 {100*S[fr<200].sum()/S.sum():.0f}%')
print('모닥불 시작', best, '가장 큰 튐', round(pk0, 2), '->', round(np.abs(fire).max(), 2)); json.dump(meta, open(R+'make6/meta.json', 'w'))
