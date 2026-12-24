# 미니게임 14자리 x 3 (2026-12-24). 통통·말랑·쫀득, 파열음 없이
import importlib.util, json, subprocess, sys, numpy as np
from scipy.io import wavfile
R = '/home/claude/sfx/'
sp = importlib.util.spec_from_file_location('s12', R+'scripts/synth12.py'); z = importlib.util.module_from_spec(sp); sp.loader.exec_module(z)
q = z.q; q5 = q.q.a.a.z.w.q; g = q5.g
SR, T, osc, env, filt, mix, bar, block, bell, bubble, room, C, fade, noise, svf, pi = (getattr(g, k) for k in 'SR T osc env filt mix bar block bell bubble room C fade noise svf pi'.split())
chew, gum, ball, hump, spring, soften, pop, rng = z.chew, z.gum, z.ball, q5.hump, q5.spring, q5.soften, q5.pop, g.rng
g.seed(2412); ONE = {}; P = {}
def add(name, lv, x):
    g.s1.TARGET['_'] = lv; y = g.s1.finish(x, '_'); ONE[name] = y; wavfile.write(f'{R}make4/one/{name}.wav', SR, (y*32767).astype(np.int16))
def seq(*parts):
    n = max(int(s*SR)+len(ONE[k]) for s, k, v in parts); y = np.zeros(n)
    for s, k, v in parts: i = int(s*SR); y[i:i+len(ONE[k])] += v*ONE[k]
    return np.tanh(y/.95)*.95 if np.abs(y).max() > .95 else y
B = lambda m, v, d=.7, k=.2: v*soften(bell(C(m), d, k), .003)
V = (1, 1.12, .9)
def tone(f, h=(1, .2, .05)): return osc(f, h)
def gl(d, pts, h=(1, .2, .05), a=.01, r=.03, curve=1):  # (때, 음) 점들을 부드럽게 잇는 소리
    t = T(d); x = np.interp(t/d, [p[0] for p in pts], np.log([p[1] for p in pts])); k = max(3, int(.012*SR)); x = np.convolve(np.pad(x, k, 'edge'), np.ones(k)/k, 'same')[k:-k]; return fade(tone(np.exp(x), h), a, r)
def dec(x, k, hold=0): t = np.arange(len(x))/SR; return x*np.exp(-np.maximum(t-hold, 0)/k)
# 1 앗 뜨거워
add('hot-a', -19, mix(*[(s, bubble(f, .07, 1.7, a)) for s, f, a in zip(ball(0, .11, .8, 5), (620, 760, 900, 1040, 1200), (1, .95, .85, .75, .65))]))
add('hot-b', -19, mix((0, chew(86, .07, 1, .25, .05)), (.13, chew(83, .06, .9, .25)), (.23, chew(83, .06, .85, .25)), (.33, chew(81, .16, .8, .2, .1))))
add('hot-c', -19, mix((0, .8*pop(420, 1300)), *[(.07+.038*i, gum(m, .75-.04*i, .14, .03)) for i, m in enumerate((91, 88, 91, 88, 91, 88, 93))]))
# 2 고구마 펑 (바로 터짐)
crumbs = lambda s, ms, a=.5, gap=.13: [(t, gum(m, a*.9**i)) for i, (t, m) in enumerate(zip(ball(s, gap, .82, len(ms)), ms))]
def thump(f0, f1, d=.4, k=.1): t = T(d); return osc(f1+(f0-f1)*np.exp(-t/.03), (1, .55, .3, .12))*env(t, .003, k)
add('boom-a', -16, room(mix((0, 1.2*thump(520, 120)), (0, .8*pop(300, 980)), (.05, .55*spring(.5, 520, 190, (20, 9), .2, .18)), *crumbs(.22, (84, 79, 76, 72, 67))), .12, .2))
add('boom-b', -16, room(mix((0, 1.1*thump(380, 100, .5, .14)), (.0, chew(60, .34, 1, .3, .12)), (0, chew(67, .3, .6, .3, .12)), *[(.1+.035*i, bubble(rng.uniform(380, 900), .08, 1.6, .5*.9**i)) for i in range(9)]), .12, .2))
add('boom-c', -16, room(mix((0, 1.2*thump(600, 140, .35, .08)), (.02, .8*bubble(170, .22, 3.2)), *[(t, gum(m, .7*.92**i)) for i, (t, m) in enumerate(zip(ball(.12, .1, .86, 8), (79, 84, 77, 82, 74, 79, 72, 67)))]), .12, .2))
# 3 콰직 (0.45초마다 한 번)
for i, p in enumerate(V):
    j = lambda: rng.uniform(.9, 1.1)
    add(f'chew-a{i+1}', -18, mix(*[(s*j(), bar(f*p*j(), .12, .02, .4, a)) for s, f, a in ((0, 420, 1), (.028, 640, .7), (.052, 360, .9), (.083, 780, .5), (.11, 300, .8), (.14, 540, .4))]))
    add(f'chew-b{i+1}', -18, mix((0, dec(gl(.16, ((0, 620*p), (.4, 300*p), (1, 170*p)), (1, .5, .3, .15)), .06, .03)), (.03, bar(330*p, .14, .025, .45)), (.06, bar(560*p*j(), .1, .015, .4, .7)), (.1, bar(270*p, .14, .03, .4, .8))))
    add(f'chew-c{i+1}', -18, mix((0, chew(60+(0, 2, -2)[i], .12, 1, .35, .05)), (.09, bar(250*p, .16, .035, .45, .9)), (.09, block(700*p, .012, .4))))
for c in 'abc': P['chew-'+c] = seq(*[(.45*i, f'chew-{c}{(0,1,2,0)[i]+1}', 1) for i in range(4)])
# 4 큰 파도 (다가옴 1.2초 -> 넘어감)
def swell(d, f0, f1, f2, pk): t = T(d); u = t/d; return hump(u, pk)*np.exp(0), f0, t, u
def wave_a():
    d = 2.1; t = T(d); u = t/d; f = np.where(u < .6, 130+230*(u/.6)**1.6, 360-190*((u-.6)/.4)**.7); w = (osc(f, (1, .5, .25, .1))+.7*osc(f*1.5, (1, .3))+.4*osc(f*2.01, (1, .2)))*hump(u, .6)*.6
    return mix((0, w), *[(1.25+.05*i+rng.uniform(0, .03), bubble(rng.uniform(320, 900), .09, 1.6, .5*.94**i)) for i in range(16)])
def wave_b():
    d = 2.1; t = T(d); u = t/d; n = filt(noise(t), 'low', 520)*(.8+.2*np.sin(2*pi*3*t)); fc = 260+500*hump(u, .6); return mix((0, 3.2*svf(n, fc, 1.2)*hump(u, .6)), (0, .5*osc(120+130*hump(u, .6), (1, .5, .2))*hump(u, .58)), *[(1.3+.055*i+rng.uniform(0, .03), bubble(rng.uniform(300, 800), .1, 1.5, .35*.94**i)) for i in range(14)])
def wave_c():
    up = (48, 52, 55, 60, 64, 67, 72, 76, 79, 84); dn = (81, 79, 76, 72, 69, 67, 64, 60); return room(mix(*[(.115*i-.003*i*i, gum(m+12, .35+.06*i, .4, .12)) for i, m in enumerate(up)], *[(1.0+.075*i, gum(m+12, .85-.05*i, .35, .1)) for i, m in enumerate(dn)], (0, .35*osc(140+170*hump(T(1.9)/1.9, .55), (1, .4))*hump(T(1.9)/1.9, .55)), *[(1.3+.07*i, bubble(rng.uniform(350, 800), .09, 1.6, .3)) for i in range(8)]), .14, .25)
for c, f in zip('abc', (wave_a, wave_b, wave_c)): add('wave-'+c, -19, f())
# 5 귀신
def gh_a(): d = 1.4; t = T(d); u = t/d; f = np.exp(np.interp(u, (0, .3, .55, 1), np.log((420, 760, 640, 360)))); f = np.convolve(np.pad(f, 2000, 'edge'), np.ones(2000)/2000, 'same')[2000:-2000]*(1+.035*np.sin(2*pi*6*t)); return room((osc(f, (1, .12))+.4*osc(f*1.008, (1,)))*hump(u, .35), .3, .45)
def oo(d, m0, m1, m2): t = T(d); u = t/d; f = C(m0)*2**(np.interp(u, (0, .4, 1), (0, m1-m0, m2-m0))/12)*(1+.03*np.sin(2*pi*7*t)); return filt(osc(f, (1, .7, .35, .15, .08)), 'low', 900)*hump(u, .4)
def gh_b(): return room(mix((0, oo(.5, 62, 67, 65)), (.55, oo(.9, 62, 70, 60)), (.62, .5*oo(.85, 69, 74, 65))), .28, .4)
def gh_c(): return room(mix(*[(s, B(m, a, 1, .3)*(1+.25*np.sin(2*pi*7*np.arange(len(B(m, a, 1, .3)))/SR))) for s, m, a in ((0, 84, .8), (.24, 87, .7), (.48, 83, .75))], (.45, .55*gh_a()[:int(1.0*SR)]*np.linspace(1, 0, int(1.0*SR)))), .25, .4)
for c, f in zip('abc', (gh_a, gh_b, gh_c)): add('ghost-'+c, -20, f())
# 6 구멍에 쏙
add('hole-a', -19, mix((0, gl(.2, ((0, 300), (.6, 620), (1, 1100)), (1, .25, .06), .03, .02)*hump(T(.2)/.2, .8)), (.21, 1.1*bubble(230, .16, 2.2)), (.36, bubble(480, .08, 1.7, .4))))
add('hole-b', -19, room(mix(*[(.055*i, gum(m, .8, .15, .04)) for i, m in enumerate((88, 84, 79, 76, 72, 67))], (.35, 1.1*bubble(210, .16, 2.3))), .1, .18))
add('hole-c', -19, mix((0, dec(chew(74, .1, .9, .3), .2)), (.09, gl(.13, ((0, 700), (1, 260)), (1, .35, .12), .01, .03)), (.22, pop(260, 900)), (.33, .35*pop(420, 1200))))
# 7 불독 킁킁
def snort(d, f0, f1, k=1):
    t = T(d); u = t/d; f = f0*(f1/f0)**u; ph = 2*pi*np.cumsum(f)/SR; x = sum(np.sin(n*ph)/n**.7 for n in range(1, 16)); x = .8*filt(x, 'band', (260, 620))+.55*filt(x, 'band', (900, 1500))+.3*np.sin(ph); return k*x*(.62+.38*np.sin(2*pi*27*t))*hump(u, .3)
add('dog-a', -19, mix((0, snort(.17, 150, 118)), (.27, snort(.2, 158, 112, 1.1))))
add('dog-b', -19, mix((0, snort(.5, 105, 190)), (.5, dec(chew(57, .1, .5, .3), .1))))
add('dog-c', -19, mix((0, snort(.24, 190, 120, 1.1)), (.2, .5*gl(.22, ((0, 330), (.3, 250), (1, 190)), (1, .5, .25), .01, .06)), (.44, .35*bubble(300, .07, 1.5))))
# 8 노 젓기 (3가지)
for i, p in enumerate(V):
    add(f'row-a{i+1}', -23, mix((0, .9*dec(gl(.2, ((0, 260*p), (.5, 430*p), (1, 330*p)), (1, .3, .1), .02, .05), .09, .05)), *[(s, bubble(f*p*rng.uniform(.92, 1.08), .06, 1.6, a)) for s, f, a in ((.07, 620, .5), (.11, 820, .4), (.16, 700, .3))]))
    t = T(.26); w = filt(noise(t), 'low', 900); add(f'row-b{i+1}', -23, mix((0, 2.0*svf(w, p*(420+500*hump(t/.26, .4)), 1.6)*hump(t/.26, .35)), (.03, .7*bubble(300*p, .1, 1.7)), (.13, bubble(640*p, .06, 1.6, .35))))
    add(f'row-c{i+1}', -23, mix((0, bubble(230*p, .13, 1.9)), (.1, .8*dec(gl(.16, ((0, 480*p), (1, 250*p)), (1, .4, .15), .01, .04), .07))))
for c in 'abc': P['row-'+c] = seq(*[(.4*i, f'row-{c}{(0,1,2,1,0,2)[i]+1}', 1) for i in range(6)])
# 9 물대포
add('shot-a', -19, mix((0, 1.1*pop(190, 620)), (0, .6*chew(60, .1, 1, .35)), *[(.09+.045*i, bubble(1000*.88**i, .08, 1.35, .5*.88**i)) for i in range(7)]))
add('shot-b', -19, mix((0, dec(gl(.34, ((0, 380), (.12, 1050), (1, 330)), (1, .18, .05), .005, .06), .16, .04)), *[(.26+.05*i, bubble(rng.uniform(400, 800), .08, 1.6, .5*.85**i)) for i in range(5)]))
add('shot-c', -19, mix(*[(.07*i, mix((0, bubble(f, .08, 2.1, a)), (0, .4*a*gum(m, 1, .12, .03)))) for i, (f, m, a) in enumerate(((300, 72, 1), (380, 76, .85), (480, 79, .75)))], (.24, .6*dec(gl(.2, ((0, 900), (1, 300)), (1, .2), .01, .05), .08))))
# 10 나무에 쿵
add('bump-a', -18, mix((0, bar(228, .4, .08, .4, 1.1)), (0, bar(370, .25, .045, .3, .6)), (0, block(560, .014, .4))))
add('bump-b', -18, mix(*[(s, a*mix((0, bar(f, .3, .06, .4)), (0, .5*bar(f*1.62, .2, .03, .3)))) for s, f, a in ((0, 210, 1), (.17, 255, .5), (.28, 290, .3))]))
add('bump-c', -18, mix((0, bar(210, .3, .06, .4, 1)), (.01, .8*spring(.42, 330, 205, (19, 10), .22, .13)), (0, block(620, .012, .35))))
# 11 눈부심
add('flash-a', -18, room(mix((0, .6*gl(.1, ((0, 700), (1, 2000)), (1, .15), .01, .03)), (.07, B(96, .8, .9, .26)), (.07, B(103, .4, .8, .2))), .16, .28))
add('flash-b', -18, room(mix(*[(.024*i, gum(m, .6, .15, .04)) for i, m in enumerate((79, 84, 88, 91, 96))], *[(.13, B(m, .42, .9, .24)) for m in (96, 100, 103)]), .16, .28))
add('flash-c', -18, room(mix(*[(0, chew(m, .3, .5, .22, .05)) for m in (84, 88, 91)], (.05, B(96, .5, .8, .24)), (.12, B(103, .25, .7, .2))), .15, .26))
# 12 뿅망치
def squeak(d, pts, bend=0): t = T(d); u = t/d; f = np.exp(np.interp(u, [p[0] for p in pts], np.log([p[1] for p in pts])))*(1+bend*np.sin(2*pi*24*t)); return fade(filt(osc(f, (1, .55, .5, .3, .2, .1)), 'band', (500, 3600)), .006, .025)
add('ham-a', -17, mix((0, squeak(.07, ((0, 1050), (1, 620)))), (0, .6*pop(500, 240)), (.1, squeak(.16, ((0, 640), (.5, 1250), (1, 1150))))))
add('ham-b', -17, mix((0, dec(squeak(.24, ((0, 520), (.25, 1150), (1, 950)), .04), .1, .08)), (0, .7*pop(420, 200)), (.05, .45*spring(.35, 420, 700, (24, 13), .2, .1))))
add('ham-c', -17, mix((0, .9*pop(700, 260)), (.05, dec(squeak(.36, ((0, 720), (.2, 1300), (.55, 900), (1, 560)), .03), .16, .1))))
# 13 덤불 (3가지)
for i, p in enumerate(V):
    add(f'bush-a{i+1}', -25, mix(*[(s, bar(rng.uniform(900, 2100)*p, .05, .008, .3, rng.uniform(.4, 1)*np.sin(pi*(k+1)/13))) for k, s in enumerate(np.cumsum(rng.uniform(.012, .034, 12)))]))
    t = T(.32); add(f'bush-b{i+1}', -25, 1.0*svf(filt(noise(t), 'band', (500, 2600)), p*(1100+500*np.sin(2*pi*5*t)), .9)*hump(t/.32, .4)*(.55+.45*np.sin(2*pi*(17+3*i)*t)))
    add(f'bush-c{i+1}', -25, mix(*[(s, bubble(rng.uniform(700, 1500)*p, .035, 1.35, rng.uniform(.4, 1))) for s in np.cumsum(rng.uniform(.02, .045, 8))]))
for c in 'abc': P['bush-'+c] = seq(*[(.5*i, f'bush-{c}{i%3+1}', 1) for i in range(4)])
# 14 생쥐 (너무 뾰족하지 않게 2.8kHz 아래)
ch = lambda d, a, b, c, v=1: v*gl(d, ((0, a), (.45, b), (1, c)), (1, .12), .008, .025)*hump(T(d)/d, .35)
add('mouse-a', -20, mix((0, ch(.085, 1650, 2500, 1900)), (.13, ch(.1, 1750, 2700, 1950))))
add('mouse-b', -20, mix((0, ch(.06, 1700, 2300, 2000, .8)), (.1, dec(gl(.3, ((0, 1700), (.4, 2550), (1, 2250)), (1, .12), .01, .06)*(1+.35*np.sin(2*pi*21*T(.3))), .2, .1))))
add('mouse-c', -20, mix(*[(.075*i, ch(.055, 1700+90*i, 2350+70*i, 1950, 1-.08*i)) for i in range(5)], *[(.42+.05*i, bar(900+80*(i % 2), .05, .01, .3, .45-.05*i)) for i in range(6)]))
for k in ONE:
    if k[-2] == '-': P[k] = ONE[k]
meta = {}
for k, y in P.items():
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a','2',f'{R}make4/page/snd/{k}.mp3'], input=np.concatenate([y, np.zeros(int(.05*SR))]).astype(np.float32).tobytes(), check=True)
    v = np.array([np.sqrt((x**2).mean()) for x in np.array_split(y, 36)]); v /= v.max(); meta[k] = {'d': round(len(y)/SR, 1), 'e': [int(10+90*x**.6) for x in v]}
json.dump(meta, open(R+'make4/meta.json', 'w'))
for k, y in ONE.items():
    if k[-1] in '23' : continue
    S = np.abs(np.fft.rfft(y))**2; f = np.fft.rfftfreq(len(y), 1/SR); b = (f > 200) & (f < 8000); fl = np.exp(np.log(S[b]+1e-9).mean())/S[b].mean(); print(f'~{k:9}{len(y)/SR:5.2f}s {g.s1.loud(y):6.1f} 최대{np.abs(y).max():.2f} 중심{int((S*f).sum()/S.sum()):5}Hz 저음{100*S[f<200].sum()/S.sum():3.0f}% 잡음{fl:.3f}')
print('~미리듣기', len(P), '낱개', len(ONE))
