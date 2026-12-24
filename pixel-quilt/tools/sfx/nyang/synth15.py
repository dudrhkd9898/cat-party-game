# 미니게임 3차: 파도(쏴아+철썩, 삐걱거림 없음), 덤불 4번(잔가지 위주, 잎은 작게)
import importlib.util, json, subprocess, numpy as np
R = '/home/claude/sfx/'
sp = importlib.util.spec_from_file_location('s14', R+'scripts/synth14.py'); h = importlib.util.module_from_spec(sp); sp.loader.exec_module(h)
SR, T, osc, filt, mix, bar, block, bubble, noise, pi, rng, add, seq, ONE, V, line, cloud, fade = (getattr(h, k) for k in 'SR T osc filt mix bar block bubble noise pi rng add seq ONE V line cloud fade'.split())
h.w.g.seed(1540); old = set(ONE); P = {}
def band(d, lo, hi, e, sway=.18):  # 고정된 띠 + 느린 출렁임(초당 4번). 휘거나 떨리지 않아 삐걱거리지 않음
    n = filt(filt(noise(T(d)), 'high', lo, 1), 'low', hi, 2); n /= np.sqrt((n**2).mean()); k = int(d*4)+4; m = np.interp(T(d), np.arange(k)/4, rng.uniform(1-sway, 1+sway, k)); s = int(.12*SR); m = np.convolve(np.pad(m, s, 'edge'), np.ones(s)/s, 'same')[s:-s]
    return n*line(d, e)*m
def slap(d=.5, a=1, k=.11, hi=2300):  # 철썩: 빠르지만 터지지 않게(25ms), 물이 넓게 때리는 소리
    t = T(d); e = np.minimum(t/.025, 1)**1.5*np.exp(-np.maximum(t-.03, 0)/k); n1 = filt(filt(noise(t), 'high', 300, 1), 'low', hi, 2); n2 = filt(noise(t), 'band', (140, 520))
    return 1.4*a*(n1/np.sqrt((n1**2).mean())+.8*n2/np.sqrt((n2**2).mean())*np.exp(-t/.09))*e*np.minimum((d-t)/.03, 1)
def shhh(d, up, pk, a=1, dark=1):  # 쏴아: 낮은 띠가 먼저 차오르고, 넘어간 뒤 밝은 띠가 길게 빠짐
    return mix((0, a*band(d, 200, 700, ((0, 0), (up, .55), (pk, .7), (pk+.35, .3), (d, 0)))), (0, a*band(d, 600, 1500*dark, ((0, 0), (up, .28), (pk, .75), (pk+.3, .6), (d, 0)))), (0, a*band(d, 1400, 2900*dark, ((0, 0), (up, .06), (pk, .32), (pk+.4, .3), (pk+(d-pk)*.6, .12), (d, 0)))))
add('wave3-a', -19, mix((0, shhh(2.7, .75, 1.0)), (.93, slap(.6, 1.15))))
add('wave3-b', -19, mix((0, .55*shhh(1.4, .3, .45)), (.38, slap(.4, .55, .08)), (.85, shhh(2.0, .4, .6)), (1.4, slap(.6, 1.15))))
c = cloud(); add('wave3-c', -19, mix((0, 2.0*c), (0, .55*shhh(2.5, .75, 1.0)), (.95, slap(.55, .6))))
t = T(.42); low = osc(150+110*np.sin(pi*np.clip(t/.42, 0, 1)), (1, .35, .1))*np.sin(pi*t/.42)**2
add('wave3-d', -19, mix((0, shhh(2.6, .8, 1.05, 1, .8)), (.78, 1.3*low), (.98, slap(.7, 1.0, .16, 1500))))
add('wave3-e', -19, mix((0, shhh(1.7, .28, .42)), (.36, slap(.6, 1.4, .12))))
# 덤불: 잔가지가 주인공, 잎은 아주 작게
def twig(f, a=1, k=.011): return a*mix((0, bar(f, .07, k, .45)), (0, .45*block(f*1.45, k*.6, 1, .06)))
def hush(d, a): return a*band(d, 700, 2400, ((0, 0), (d*.35, 1), (d, 0)), .1)
for i, p in enumerate(V):
    j = lambda a, b: rng.uniform(a, b)
    add(f'bush3-a{i+1}', -24, mix((0, hush(.38, .045)), *[(s, twig(j(620, 1150)*p, j(.55, 1))) for s in np.cumsum(rng.uniform(.03, .075, 6))]))
    s0 = j(.02, .04); add(f'bush3-b{i+1}', -24, mix((0, hush(.36, .045)), (s0, twig(760*p, 1, .014)), (s0+j(.09, .12), twig(980*p, .8, .012)), (s0+j(.19, .23), twig(690*p, .9, .014))))
    add(f'bush3-c{i+1}', -24, mix((0, hush(.4, .04)), *[(s, twig(j(850, 1500)*p, j(.35, .7), .007)) for s in np.cumsum(rng.uniform(.018, .04, 9))], (j(.24, .28), twig(520*p, 1.1, .02))))
for k in 'abc': P['bush3-'+k] = seq(*[(.6*i, f'bush3-{k}{i%3+1}', 1) for i in range(4)])
for k in ONE:
    if k not in old and k[-2] == '-': P[k] = ONE[k]
meta = json.load(open(R+'make4/meta.json'))
for k, y in P.items():
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a','2',f'{R}make4/page/snd/{k}.mp3'], input=np.concatenate([y, np.zeros(int(.05*SR))]).astype(np.float32).tobytes(), check=True)
    v = np.array([np.sqrt((x**2).mean()) for x in np.array_split(y, 36)]); v /= v.max(); meta[k] = {'d': round(len(y)/SR, 1), 'e': [int(10+90*x**.6) for x in v]}
json.dump(meta, open(R+'make4/meta.json', 'w'))
def buzz(y):  # 8~60Hz 로 떨리는 정도(삐걱거림의 원인)
    e = np.abs(y); e = np.convolve(e, np.ones(220)/220, 'same')[::100]; F = np.abs(np.fft.rfft(e*np.hanning(len(e))))**2; f = np.fft.rfftfreq(len(e), 100/SR); return F[(f > 8) & (f < 60)].sum()/F[f < 60].sum()
def chirpy(y):  # 음이 또렷이 솟은 정도
    n = 1024; r = []
    for i in range(0, len(y)-n, 512):
        S = np.abs(np.fft.rfft(y[i:i+n]*np.hanning(n)))**2; b = S[9:80]; r.append(b.max()/b.sum())
    return np.median(r)
for k in ('wave2-a', 'wave3-a', 'wave2-b', 'wave3-b', 'wave2-c', 'wave3-c', 'wave2-d', 'wave3-d', 'wave2-e', 'wave3-e', 'bush2-d1', 'bush3-a1', 'bush3-b1', 'bush3-c1'):
    y = ONE[k]; print(f'!{k:9} {len(y)/SR:.2f}s 최대 {np.abs(y).max():.2f} 잔떨림 {100*buzz(y):4.1f}% 또렷한 음 {chirpy(y):.2f}')
