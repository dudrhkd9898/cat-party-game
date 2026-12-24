# 방울 훔치기 10자리 x 3 (2026-12-24)
import importlib.util, json, subprocess, numpy as np
from scipy.io import wavfile
R = '/home/claude/sfx/'
sp = importlib.util.spec_from_file_location('s14', R+'scripts/synth14.py'); h = importlib.util.module_from_spec(sp); sp.loader.exec_module(h); w = h.w; g = w.g
SR, T, osc, env, filt, mix, bar, block, bell, bubble, room, C, fade, pi = (getattr(w, k) for k in 'SR T osc env filt mix bar block bell bubble room C fade pi'.split())
chew, gum, ball, hump, spring, soften, pop, rng, B, dec, gl, thump, oo = (getattr(w, k) for k in 'chew gum ball hump spring soften pop rng B dec gl thump oo'.split()); toot = w.q5 and h.w.z.q.q.a.a.z.w.toot
g.seed(1600); ONE = {}; P = {}; V = (1, 1.1, .92)
def add(name, lv, x):
    g.s1.TARGET['_'] = lv; y = g.s1.finish(x, '_'); ONE[name] = y; wavfile.write(f'{R}make5/one/{name}.wav', SR, (y*32767).astype(np.int16))
def seq(*parts):
    n = max(int(s*SR)+len(ONE[k]) for s, k, v in parts); y = np.zeros(n)
    for s, k, v in parts: i = int(s*SR); y[i:i+len(ONE[k])] += v*ONE[k]
    return np.tanh(y/.95)*.95 if np.abs(y).max() > .95 else y
def ting(f, k=.05, a=1, parts=((1, 1), (1.52, .5), (2.1, .3))):  # 작은 방울: 둥글게 시작
    t = T(k*6); return a*np.minimum(t/.003, 1)*sum(v*np.sin(2*pi*f*m*t)*np.exp(-t/(k/m**.7)) for m, v in parts)*np.minimum((k*6-t)/.01, 1)
def jing(p, kind, a=1):
    j = lambda x, y: rng.uniform(x, y)
    if kind == 'a': return a*mix((0, ting(1750*p, .05)), (j(.05, .07), ting(2050*p, .045, .7)))                                   # 장난감 방울 짤랑
    if kind == 'b': return a*mix(*[(s, ting(f*p*j(.97, 1.03), .028, v)) for s, f, v in ((0, 2250, 1), (.022, 2600, .7), (.05, 2400, .8), (.078, 2750, .45))])  # 목걸이 방울 딸랑
    return a*mix((0, ting(1180*p, .06, 1, ((1, 1), (2.76, .25)))), (j(.055, .075), ting(1480*p, .055, .7, ((1, 1), (2.76, .2)))))    # 둥근 종 달랑
for c in 'abc':
    for i, p in enumerate(V): add(f'jingle-{c}{i+1}', -25, jing(p, c))
    st = []   # 방울 하나로 다섯 걸음, 여섯 개로 다섯 걸음
    for n in range(5): st.append((.27*n, f'jingle-{c}{n%3+1}', 1))
    for n in range(5): st += [(1.6+.29*n+o, f'jingle-{c}{(n+q)%3+1}', v) for q, (o, v) in enumerate(((0, 1), (.035, .8), (.08, .7)))]
    P['jingle-'+c] = seq(*st)
def scatter(t0, n, kind, gap=.1, r=.88): return [(s, jing(rng.uniform(.85, 1.2), kind, .75*.9**i)) for i, s in enumerate(ball(t0, gap, r, n))]
add('pick-a', -21, mix((0, bubble(560, .07, 1.8)), (.05, .55*jing(1, 'a'))))
add('pick-b', -21, mix((0, gum(84, .9, .15, .045)), (.055, gum(91, .8, .2, .06)), (.06, .35*jing(1, 'b'))))
add('pick-c', -21, mix((0, pop(380, 1000)), (.06, .6*jing(1.1, 'c'))))
N8 = (72, 74, 76, 79, 81, 84, 86, 88)
for i, m in enumerate(N8):
    add(f'score-a{i+1}', -21, gum(m, 1, .2, .055)); add(f'score-b{i+1}', -21, mix((0, bubble(C(m-5), .09, 1.35)), (.02, .35*B(m+12, 1, .35, .09)))); add(f'score-c{i+1}', -21, chew(m, .08, 1, .16, .05))
for c in 'abc': P['score-'+c] = seq(*[(.17*i, f'score-{c}{i+1}', 1) for i in range(6)])
# 마루: 삐걱 대신 말랑하게 눌림
add('floor-a', -20, dec(gl(.24, ((0, 150), (.35, 210), (1, 330)), (1, .6, .4, .2, .1), .02, .04)*(1+.0*T(.24)), .2, .15))
add('floor-b', -20, mix((0, gl(.16, ((0, 520), (.6, 300), (1, 280)), (1, .35, .12), .012, .04)), (.17, .8*pop(300, 560))))
add('floor-c', -20, mix((0, bar(210, .3, .06, .4)), (.0, .7*gl(.26, ((0, 230), (.3, 300), (1, 215)), (1, .4, .15), .02, .06)), (.2, .5*bar(330, .16, .03, .3))))
# 그물: 덮치고 출렁
def sag(d, f0, f1): return spring(d, f0, f1, (15, 7), .2, d*.45)
add('net-a', -18, mix((0, 1.1*thump(330, 130, .25, .06)), (.05, .8*sag(.55, 300, 190))))
add('net-b', -18, mix(*[(.022*i, .55*bar(1200*.9**i, .1, .02, .25)) for i in range(9)], (.2, 1.1*thump(300, 135, .25, .06)), (.23, .5*sag(.4, 260, 180))))
add('net-c', -18, mix((0, .8*gl(.12, ((0, 700), (1, 300)), (1, .3, .1), .01, .02)), (.11, 1.0*sag(.65, 210, 300)), (.11, .7*bubble(200, .15, 1.8))))
# 버둥버둥
for i, p in enumerate(V):
    add(f'wiggle-a{i+1}', -22, bubble(330*p, .08, 1.75)); add(f'wiggle-b{i+1}', -22, spring(.17, 330*p, 520*p, (30, 20), .2, .06)); add(f'wiggle-c{i+1}', -22, mix((0, pop(260*p, 480*p)[:int(.1*SR)]), (.07, .7*pop(330*p, 640*p)[:int(.12*SR)])))
for c in 'abc': P['wiggle-'+c] = seq(*[(.2*i, f'wiggle-{c}{(0,1,2,1,0,2)[i]+1}', 1) for i in range(6)])
# 대포: 고구마 펑보다 크고 낮고 길게
add('cannon-a', -17, room(mix((0, 1.3*thump(480, 128, .7, .17)), (0, .9*chew(58, .4, 1, .35, .08)), (0, .5*chew(65, .36, 1, .35, .08)), (.0, .6*pop(240, 520))), .16, .35))
wl = gl(.75, ((0, 1300), (.15, 1500), (1, 420)), (1, .12, .05), .05, .15)
add('cannon-b', -17, room(mix((0, 1.3*thump(520, 105, .6, .15)), (0, .7*bubble(150, .25, 2.6)), (.12, .32*wl)), .14, .3))
add('cannon-c', -17, room(mix((0, 1.2*thump(420, 110, .6, .16)), (0, .8*spring(.6, 420, 150, (14, 7), .22, .2)), *[(.2+.09*i, .5*.85**i*bubble(300*1.12**i, .13, 1.5)) for i in range(5)]), .14, .3))
# 귀신
def hm(d, a, b, v=1): t = T(d); u = t/d; f = C(a)*2**((b-a)*u/12)*(1+.018*np.sin(2*pi*6*t)); return v*filt(osc(f, (1, .5, .2, .08)), 'low', 700)*hump(u, .35)
add('hum-a', -25, room(mix((0, hm(.24, 67, 67)), (.27, hm(.24, 70, 70)), (.54, hm(.5, 67, 63))), .22, .35))
add('hum-b', -25, room(mix((0, hm(.95, 62, 68)), (.1, .4*hm(.85, 74, 80))), .25, .4))
add('hum-c', -25, room(mix((0, B(84, .5, .6, .16)), (.2, B(83, .45, .6, .16)), (.3, .5*w.gh_a()[:int(.8*SR)]*np.linspace(1, 0, int(.8*SR)))), .22, .35))
add('alert-a', -19, mix((0, spring(.32, 260, 720, (26, 14), .24, .12)), (.2, .4*gum(88, 1, .2, .06))))
add('alert-b', -19, room(mix((0, hm(.12, 60, 60, .8)), (.15, 1.2*hm(.34, 62, 74))), .12, .2))
add('alert-c', -19, room(mix((0, pop(400, 1050)), (.1, gum(79, .8, .18, .05)), (.19, gum(86, .9, .26, .08))), .12, .2))
fr = gl(.26, ((0, 620), (.4, 1450), (1, 1100)), (1, .22, .07), .01, .05); t = T(.26); fr = fr*(1+.25*np.sin(2*pi*24*t))
add('caught-a', -17, room(mix((0, fr), (.22, .8*thump(300, 140, .25, .06)), *scatter(.27, 9, 'a')), .1, .2))
add('caught-b', -17, room(mix((0, spring(.36, 240, 700, (28, 16), .28, .14)), *[(.2+.05*i, .5*gum(m, 1, .15, .04)) for i, m in enumerate((84, 81, 77, 74, 70))], *scatter(.32, 9, 'c')), .1, .2))
add('caught-c', -17, room(mix((0, chew(77, .1, .9, .3, .08)), (.12, chew(70, .26, 1, .3, .12)), *scatter(.22, 10, 'b', .09)), .1, .2))
for k in ONE:
    if k[-2] == '-': P[k] = ONE[k]
meta = {}
for k, y in P.items():
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a','2',f'{R}make5/page/snd/{k}.mp3'], input=np.concatenate([y, np.zeros(int(.05*SR))]).astype(np.float32).tobytes(), check=True)
    v = np.array([np.sqrt((x**2).mean()) for x in np.array_split(y, 36)]); v /= v.max(); meta[k] = {'d': round(len(y)/SR, 1), 'e': [int(10+90*x**.6) for x in v]}
json.dump(meta, open(R+'make5/meta.json', 'w'))
for k, y in ONE.items():
    if k[-1] in '2345678': continue
    S = np.abs(np.fft.rfft(y))**2; f = np.fft.rfftfreq(len(y), 1/SR); print(f'*{k:10}{len(y)/SR:5.2f}s {g.s1.loud(y):6.1f} 최대{np.abs(y).max():.2f} 중심{int((S*f).sum()/S.sum()):5}Hz 저음{100*S[f<200].sum()/S.sum():3.0f}%')
print('*미리듣기', len(P), '낱개', len(ONE))
