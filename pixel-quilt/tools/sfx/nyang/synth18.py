# 배경에 계속 깔리는 소리 4자리 x 3. 모두 고리 모양(끝=처음)으로 계산해서 이음새가 없음
import importlib.util, json, subprocess, sys, numpy as np
from scipy.io import wavfile
R = '/home/claude/sfx/'
sp = importlib.util.spec_from_file_location('s14', R+'scripts/synth14.py'); h = importlib.util.module_from_spec(sp); sp.loader.exec_module(h); w = h.w; g = w.g
SR, T, osc, bar, bell, bubble, C, pi, svf = (getattr(g, k) for k in 'SR T osc bar bell bubble C pi svf'.split()); gum, B, gl, hump, mix, pop = (getattr(w, k) for k in 'gum B gl hump mix pop'.split())
rng = g.rng; g.seed(1800)
def cn(N, lo, hi, s=.35):  # 고리 잡음 띠 (가장자리는 옥타브의 s 만큼 부드럽게)
    f = np.fft.rfftfreq(N, 1/SR); l = np.log2(np.maximum(f, 1)); m = 1/(1+np.exp(-(l-np.log2(lo))/(s/3)))/(1+np.exp((l-np.log2(hi))/(s/3))); X = m*np.exp(2j*pi*rng.random(len(f)))/np.sqrt(np.maximum(f, 20)); x = np.fft.irfft(X, N); return x/np.sqrt((x**2).mean())
def slow(N, n, depth):  # 느린 출렁임(한 바퀴에 최대 n번), 고리
    t = np.arange(N)/N; y = sum(rng.normal()*np.cos(2*pi*(k*t+rng.random())) for k in range(1, n+1)); return 1+depth*y/np.abs(y).max()
def penv(N, pts):  # (초, 값) 고리 곡선
    d = N/SR; p = sorted(pts); xs = [p[-1][0]-d]+[a for a, _ in p]+[p[0][0]+d]; ys = [p[-1][1]]+[b for _, b in p]+[p[0][1]]; y = np.interp(np.arange(N)/SR, xs, ys); k = int(.12*SR); K = np.zeros(N); K[:k] = np.hanning(k); K /= K.sum(); return np.fft.irfft(np.fft.rfft(y)*np.fft.rfft(np.roll(K, -k//2)), N)
def put(y, x, t): i = (int(t*SR)+np.arange(len(x))) % len(y); np.add.at(y, i, x)
def glide_noise(N, fc, q): x = cn(N, 80, 5000); return svf(np.tile(x, 2), np.tile(fc, 2), q)[N:]
def poisson(d, rate): t = 0; out = []; 
def times(d, n, spread=.6): return [(i+.5+rng.uniform(-spread, spread)/1)*d/n % d for i in range(n)]
def aw(y): return 10*np.log10((g.s1.aweight(np.asarray(y))**2).mean()+1e-12)
OUT = {}
def add(name, y, lv=-34):
    f = np.fft.rfftfreq(len(y), 1/SR); y = np.fft.irfft(np.fft.rfft(y)*(1/(1+(60/np.maximum(f, 1))**4)), len(y)); y = y*10**((lv-aw(y))/20); pk = np.abs(y).max()
    if pk > .7: y = np.tanh(y/.7)*.7
    OUT[name] = y; wavfile.write(f'{R}make6/one/{name}.wav', SR, (y*32767).astype(np.int16))
# ── 모닥불 12초 ──
D = 12; N = D*SR
def twigs(y, n, lo, hi, a, soft=False):
    for t in times(D, n, 2.5):
        k = rng.choice([1, 1, 2, 3]); s = t
        for _ in range(k):
            f = rng.uniform(lo, hi); v = .7*a*np.exp(np.clip(rng.normal(0, .3), -.6, .4)); put(y, v*(pop(f*.6, f)[:int(.12*SR)]*np.linspace(1, 0, int(.12*SR)) if soft else mix((0, bar(f, .08, .012, .35)), (0, .3*bar(f*.5, .1, .02, .2)))), s % D); s += rng.uniform(.03, .09)
bed = cn(N, 110, 420)*slow(N, 9, .3); y = .17*bed; twigs(y, 34, 480, 1150, 1.5); add('fire-a', y)
y = .15*cn(N, 110, 420)*slow(N, 9, .3)+.05*cn(N, 700, 1700)*slow(N, 14, .4); twigs(y, 40, 380, 820, 1.4, True); add('fire-b', y)
y = .16*cn(N, 110, 420)*slow(N, 9, .3); twigs(y, 26, 480, 1100, 1.3)
for t, m in zip(times(D, 11, .35), rng.permutation([72, 76, 79, 81, 84, 76, 79, 84, 88, 74, 81])): put(y, .9*gum(int(m), 1, .7, .2), t)
add('fire-c', y)
# ── 흐르는 물 12초 (방울 음이 휘지 않게) ──
drop = lambda f, a, d=.07: a*bubble(f, d, 1.1)
y = .13*cn(N, 280, 900)*slow(N, 12, .25)
for _ in range(330): put(y, drop(rng.uniform(420, 1250), .55*np.exp(rng.normal(0, .5)), rng.uniform(.04, .09)), rng.uniform(0, D))
add('water-a', y)
y = .3*cn(N, 260, 850)*slow(N, 10, .22)+.15*cn(N, 850, 1900)*slow(N, 16, .28)
for t in times(D, 9, .4): put(y, 1.7*bubble(rng.uniform(260, 420), .14, 1.5), t)
for _ in range(210): put(y, drop(rng.uniform(450, 1150), .5), rng.uniform(0, D))
add('water-b', y)
y = .16*cn(N, 260, 850)*slow(N, 10, .22)
for _ in range(120): put(y, drop(rng.uniform(450, 1100), .5), rng.uniform(0, D))
for t in times(D, 10, .35):
    r = [int(m) for m in rng.choice([[91, 88, 84], [88, 84, 81], [84, 88], [93, 91, 88, 84], [81, 84]][rng.integers(5)], 1)] if False else [[91, 88, 84], [88, 84, 81], [84, 88], [93, 91, 88, 84], [81, 84]][rng.integers(5)]
    for i, m in enumerate(r): put(y, .75*gum(m, 1, .3, .08), (t+.1*i) % D)
add('water-c', y)
# ── 바람 14초 ──
D = 14; N = D*SR
def fc(pts): return np.exp(penv(N, [(a, np.log(b)) for a, b in pts]))
P1 = ((0, 380), (2.5, 560), (4.5, 440), (7, 700), (9.5, 480), (12, 420)); A1 = ((0, .35), (2.5, .9), (4.5, .45), (7, 1), (9.5, .5), (12, .3))
add('wind-a', 1.0*glide_noise(N, fc(P1), 9)/.25*penv(N, A1)*.5+.35*cn(N, 160, 520)*penv(N, A1)*slow(N, 14, .2))
P2 = ((0, 230), (3, 330), (6, 260), (9, 390), (12, 250)); A2 = ((0, .4), (3, .95), (6, .5), (9, 1), (12, .45))
add('wind-b', (glide_noise(N, fc(P2), 7)+.6*glide_noise(N, fc(P2)*2.0, 9)+.3*glide_noise(N, fc(P2)*3.0, 10))*2*penv(N, A2)+.2*cn(N, 300, 900)*penv(N, A2))
P3 = ((0, 420), (1.6, 900), (2.8, 520), (5.2, 480), (6.8, 1000), (8.2, 560), (10, 500), (11.6, 820), (13, 460)); A3 = ((0, .35), (1.6, 1), (2.8, .5), (5.2, .3), (6.8, 1), (8.2, .45), (10, .3), (11.6, .85), (13, .4))
add('wind-c', 1.6*glide_noise(N, fc(P3), 6)*penv(N, A3)+.5*cn(N, 260, 1000)*penv(N, A3)*slow(N, 20, .2)+.5*glide_noise(N, fc(P3)*.5, 5)*penv(N, A3))
# ── 섬 18초: 느린 파도 셋 + 새 ──
D = 18; N = D*SR
def surf(y, t0, a, L=6.0):  # 고리 위의 파도 하나: 낮은 띠가 차오르고, 넘어간 뒤 밝은 띠가 길게 빠짐
    for lo, hi, pts, v in ((190, 650, ((0, 0), (1.6, .5), (2.1, .8), (3.0, .35), (L, 0)), 1), (600, 1500, ((0, 0), (1.6, .2), (2.15, .8), (3.0, .5), (L, 0)), .8), (1400, 2700, ((0, 0), (1.8, .05), (2.25, .3), (3.2, .22), (L, 0)), .6)):
        d = int(L*SR); e = np.interp(np.arange(d)/SR, *zip(*pts)); k = int(.15*SR); e = np.convolve(np.pad(e, k), np.hanning(k)/np.hanning(k).sum(), 'same')[k:-k]; n = cn(N, lo, hi)[:d]; put(y, a*v*n*e, t0)
def tweet(kind, a):
    if kind == 0: return a*mix(*[(s, gl(.09, ((0, 1750), (.5, 2350), (1, 1900)), (1, .1), .012, .03)*v) for s, v in ((0, 1), (.15, .8), (.3, .6))])
    if kind == 1: return a*mix((0, gl(.16, ((0, 2250), (1, 1650)), (1, .1), .015, .04)), (.22, .8*gl(.2, ((0, 1650), (.5, 2050), (1, 1800)), (1, .1), .015, .05)))
    return a*mix(*[(.085*i, (1-.12*i)*gl(.06, ((0, 2000), (.5, 2450), (1, 2050)), (1, .08), .01, .02)) for i in range(5)])
def isle(ws, birds, extra=None):
    y = .10*cn(N, 200, 700)*slow(N, 8, .2)
    for t, a in ws: surf(y, t, a)
    for t, k, a in birds: put(y, tweet(k, a), t)
    if extra: extra(y)
    return y
add('isle-a', isle(((.5, 1), (6.4, .75), (12.2, .95)), ((4.6, 0, .55), (10.8, 1, .5), (16.8, 2, .4))))
add('isle-b', isle(((0, .8), (9, .95)), ((6.8, 1, .4),), lambda y: [put(y, .8*gum(m, 1, .8, .2), t) for t, m in ((3.8, 79), (4.05, 84), (7.6, 81), (12.9, 76), (13.2, 79), (13.4, 84), (16.6, 88))]))
add('isle-c', isle(((1, .55), (7, .45), (13, .55)), ((2.2, 0, .6), (3.6, 2, .45), (5.9, 1, .55), (8.8, 0, .5), (10.6, 1, .55), (12.0, 2, .45), (15.2, 0, .6), (17.0, 1, .45))))
meta = {}
for k, y in OUT.items():
    two = np.concatenate([y, y]); n = int(1.0*SR); two = two.copy(); two[:int(.3*SR)] *= np.linspace(0, 1, int(.3*SR)); two[-n:] *= np.linspace(1, 0, n); two *= 10**(6/20)   # 페이지에서는 6dB 크게
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a','4',f'{R}make6/page/snd/{k}.mp3'], input=np.clip(two, -.98, .98).astype(np.float32).tobytes(), check=True)
    v = np.array([np.sqrt((x**2).mean()) for x in np.array_split(two, 36)]); v /= v.max(); meta[k] = {'d': round(len(two)/SR), 'e': [int(10+90*x**.8) for x in v]}
    S = np.abs(np.fft.rfft(y))**2; f = np.fft.rfftfreq(len(y), 1/SR); dd = np.abs(np.diff(np.concatenate([y[-2000:], y[:2000]]))); seam = dd[1999]/np.median(dd)
    e = np.abs(y); e = np.convolve(e, np.ones(220)/220, 'same')[::100]; F = np.abs(np.fft.rfft((e-e.mean())))**2; ff = np.fft.rfftfreq(len(e), 100/SR)
    print(f'+{k:8}{len(y)/SR:4.0f}s 최대{np.abs(two).max():.2f} 중심{int((S*f).sum()/S.sum()):5}Hz 이음새{seam:4.1f}배 잔떨림{100*F[(ff>8)&(ff<60)].sum()/F[(ff>0)&(ff<60)].sum():3.0f}%')
json.dump(meta, open(R+'make6/meta.json', 'w'))
