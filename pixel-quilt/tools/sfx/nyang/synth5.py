# 말판 13자리 x 3 (2026-12-24). 취향: 둥글고 음이 또렷하게, 파열음·바람 잡음 없이
import importlib.util, json, subprocess, numpy as np
from scipy.io import wavfile
R = '/home/claude/sfx/'
sp = importlib.util.spec_from_file_location('s4', R+'scripts/synth4.py'); s4 = importlib.util.module_from_spec(sp); sp.loader.exec_module(s4); g = s4.g; s3 = s4.s3
SR, T, osc, env, filt, mix, bar, block, bell, bubble, boing, room, C, fade, brass, drumhit, seed, pi = (getattr(g, k) for k in 'SR T osc env filt mix bar block bell bubble boing room C fade brass drumhit seed pi'.split())
rng = g.rng; hump = s3.hump; SOFT = (1, .4, .2, .08)
ONE = {}; P = {}
def add(name, lv, x):
    g.s1.TARGET['_'] = lv; y = g.s1.finish(x, '_'); ONE[name] = y; wavfile.write(f'{R}make3/one/{name}.wav', SR, (y*32767).astype(np.int16))
def seq(*parts):
    n = max(int(s*SR)+len(ONE[k]) for s, k, v in parts); y = np.zeros(n)
    for s, k, v in parts: i = int(s*SR); y[i:i+len(ONE[k])] += v*ONE[k]
    return np.tanh(y/.95)*.95 if np.abs(y).max() > .95 else y
def sweep(f, harm=(1, .15), a=.01, r=.03): return fade(osc(f, harm), a, r)
def spring(d, a, b, rate, depth=.2, dec=.16): return boing(d, a, b, rate, depth, dec, SOFT)
seed(55)
# 1 뿅: 솟기 / 들어가기
def pop(a, b):
    t = T(.24); f = b+(a-b)*np.exp(-t/.032); return osc(f*(1+.05*np.sin(2*pi*18*t)*np.exp(-t/.07)), (1, .2, .05))*env(t, .006, .055)
add('appear-a-up', -20, pop(380, 1050)); add('appear-a-down', -21, pop(1000, 330))
add('appear-b-up', -20, spring(.34, 280, 640, (22, 12), .2, .11)); add('appear-b-down', -21, spring(.3, 600, 230, (20, 11), .18, .1))
add('appear-c-up', -20, mix((0, .8*bubble(420, .08, 1.9)), (.05, bar(C(79), .3, .07, .12, .8)), (.11, bar(C(84), .4, .1, .1, .7)))); add('appear-c-down', -21, mix((0, bar(C(84), .3, .06, .12, .7)), (.06, bar(C(77), .3, .07, .12, .8)), (.11, .7*pop(520, 230))))
for c in 'abc': P['appear-'+c] = seq((0, f'appear-{c}-up', 1), (.65, f'appear-{c}-down', 1), (1.3, f'appear-{c}-up', 1))
# 2 띵: 내 차례, 종 칸
def soften(x, a=.006): return fade(x, a, .05)
add('turn-a', -19, room(mix((0, soften(bell(C(84), 1.1, .34))), (0, .35*soften(bell(C(72), 1.1, .3)))), .1, .2))
add('turn-b', -19, room(mix((0, soften(bell(C(88), .8, .22))), (.17, soften(bell(C(84), 1.1, .34)))), .1, .2))
add('turn-c', -19, room(mix((0, bar(C(79), .4, .09, .1, .8)), (.08, bar(C(84), .4, .1, .1, .8)), (.16, .8*soften(bell(C(91), .9, .26)))), .1, .2))
# 3 쭈욱: 당기기, 매달리기 (0.8초)
def st_a():
    d = .8; t = T(d); u = t/d; r = 16+20*u; m = .5+.5*np.sin(2*pi*np.cumsum(r)/SR); return osc(190*(470/190)**(u**.8)*(1+.05*m), (1, .5, .3, .15))*(.45+.55*m)*hump(u, .7)
def st_b():
    d = .85; t = T(d); u = t/d; return osc(330*(900/330)**(u**1.3)*(1+(.01+.05*u)*np.sin(2*pi*(7+7*u)*t)), (1, .12, .05))*hump(u, .72)
def st_c():
    parts = []; s = 0
    for i in range(15): parts.append((s, bubble(300*1.075**i, .07, 1.5, .5+.5*i/14))); s += .066-.0018*i
    return mix(*parts)
for c, f in zip('abc', (st_a, st_b, st_c)): add('stretch-'+c, -22, f())
# 4 촤르륵: 밧줄, 다리
pent = [96, 93, 91, 88, 86, 84, 81, 79, 76, 74, 72, 69, 67, 64]
add('unroll-a', -20, room(mix(*[(.045*i+.0012*i*i, bar(C(m), .3, .07, .1, .8)) for i, m in enumerate(pent)]), .1, .18))
def un_b():
    parts = []; s = 0
    for i in range(17): parts.append((s, bar(760*.955**i, .1, .022, .25, .7+.3*(i % 2)))); s += .03+.0022*i
    return mix(*parts, (s+.02, bar(C(60), .3, .06, .3, 1.2)))
add('unroll-b', -20, un_b())
add('unroll-c', -20, mix(*[(.05*i, bubble(1000*.9**i, .08, .75, .8)) for i in range(11)], (.58, .8*spring(.45, 260, 420, (20, 11), .2, .14))))
# 5 퐁: 구름 걷힘
def cl_a(): d = .42; t = T(d); u = t/d; return mix((0, osc(210+190*np.sin(pi/2*u), (1, .3, .08))*hump(u, .3)), (.16, .16*soften(bell(C(91), .5, .15), .02)))
def cl_b(): return room(mix(*[(s, bubble(f, .13, 1.35, a)) for s, f, a in ((0, 300, .9), (.08, 380, .8), (.15, 480, .75), (.21, 610, .55), (.27, 760, .35))]), .16, .22)
def cl_c():
    d = .7; t = T(d); u = t/d; return mix((0, sum(osc(np.full(len(t), C(m)), (1, .1)) for m in (60, 67, 72, 76))*hump(u, .45)*.4), *[(.22+.045*i, .22*soften(bell(C(m), .5, .12), .01)) for i, m in enumerate((84, 86, 88, 91, 96))])
for c, f in zip('abc', (cl_a, cl_b, cl_c)): add('cloud-'+c, -21, f())
# 6 철컥
add('lever-a', -20, mix((0, bar(430, .12, .025, .3, .8)), (.085, bar(690, .16, .03, .3))))
add('lever-b', -20, mix((0, bar(520, .12, .022, .3, .8)), (.09, bar(C(67), .25, .05, .25)), (.09, .35*soften(bell(C(91), .4, .09), .002))))
add('lever-c', -20, mix((0, .9*pop(760, 330)[:int(.12*SR)]), (.1, bar(C(62), .25, .045, .35)), (.1, .5*bubble(300, .06, 1.6))))
# 7 덜컹 (흔들 때마다 하나)
for i, p in enumerate((1, 1.12, .9)):
    add(f'shake-a{i+1}', -20, mix((0, bar(270*p, .16, .035, .45)), (.045, bar(400*p, .12, .025, .3, .6))))
    add(f'shake-b{i+1}', -20, mix((0, bar(250*p, .16, .035, .4)), *[(s, .3*soften(bell(f*p, .25, .05), .002)) for s, f in ((.03, 1900), (.062, 2300), (.09, 1700))]))
    add(f'shake-c{i+1}', -20, spring(.2, 230*p, 330*p, (26, 18), .24, .07))
for c in 'abc': P['shake-'+c] = seq(*[(.17*i, f'shake-{c}{(0,1,2,1,0,2,1,0)[i]+1}', .75+.25*i/7) for i in range(8)])
# 8 상자 열림
add('open-a', -17, room(mix((0, .9*spring(.36, 240, 560, (22, 12), .22, .13)), *[(.24+.055*i, .55*soften(bell(C(m), .8, .2), .003)) for i, m in enumerate((84, 88, 91, 96, 100))]), .14, .25))
add('open-b', -17, room(mix(*[(.045*i, bar(C(m), .3, .07, .12, .6)) for i, m in enumerate((67, 72, 76, 79, 84))], *[(.27, .4*brass(C(m), .5, .8, .08)) for m in (72, 76, 79)], *[(.27, .3*soften(bell(C(m), .9, .25), .003)) for m in (84, 88, 91)]), .14, .25))
add('open-c', -17, room(mix((0, pop(330, 1150)), *[(.13+.07*i, bubble(C(m), .13, 1.06, .7)+.22*bell(C(m), .3, .08)[:int(.13*SR)]) for i, m in enumerate((79, 84, 88))], (.36, .8*soften(bell(C(91), .9, .28), .004)), (.36, .4*soften(bell(C(96), .9, .22), .004))), .16, .25))
# 9 화들짝
def sc_a(): d = .55; t = T(d); return osc((420+980*(1-np.exp(-t/.035)))*(1+.09*np.sin(2*pi*27*t)*np.minimum(t/.08, 1)), (1, .2, .07))*np.minimum(t/.01, 1)*np.exp(-np.maximum(t-.08, 0)/.14)
add('scare-a', -17, fade(sc_a())); add('scare-b', -17, spring(.7, 230, 900, (30, 16), .3, .2))
add('scare-c', -17, room(mix(*[(.042*i, bar(C(m), .25, .05, .15, .9*.96**i)) for i, m in enumerate((88, 89)*6)], (.0, .6*pop(400, 1100)), (.52, .6*spring(.3, 520, 260, (22, 12), .22, .1))), .1, .15))
# 10 벌떼 (1.5초)
def bee(d, f0, wob, ph0, h, a=1):
    t = T(d); f = f0*(1+wob*np.sin(2*pi*1.7*t+ph0)+wob*.5*np.sin(2*pi*3.1*t+ph0*2)); w = .7+.3*np.sin(2*pi*23*t+ph0); return a*filt(osc(f, h), 'low', 1600)*w
H = tuple(1/k**1.5 for k in range(1, 9)); D = 1.5; tt = T(D); sw = hump(tt/D, .45)
add('bee-a', -21, (bee(D, 235, .12, 0, H)+bee(D, 262, .15, 2, H, .8)+bee(D, 296, .13, 4, H, .6))*sw)
add('bee-b', -21, (bee(D, 470, .2, 1, H)+bee(D, 540, .24, 3.3, H, .8))*sw)
add('bee-c', -21, mix(*[(s, fade(bee(d, f, .05, i, H)*hump(T(d)/d, .3), .02, .04)) for i, (s, d, f) in enumerate(((0, .28, 262), (.26, .28, 330), (.52, .28, 294), (.78, .62, 392)))]))
# 11 돌 구르기 (1초)
def rocks(n, end, f0, f1, fn):
    out = []
    for i in range(n): u = i/(n-1); s = end*(1-(1-u)**1.25); out.append((s+rng.uniform(0, .012), fn(f0*(f1/f0)**u*rng.uniform(.88, 1.14), (.55+.45*np.sin(pi*min(1, .25+u*.75)))*rng.uniform(.75, 1))))
    return mix(*out)
add('rock-a', -18, rocks(19, 1.0, 760, 380, lambda f, a: bar(f, .12, .026, .3, a)))
add('rock-b', -18, rocks(11, .95, 330, 200, lambda f, a: bar(f, .25, .06, .3, a)+.4*bar(f*1.5, .25, .03, .2, a)))
add('rock-c', -18, mix(*[(s, a*mix((0, bar(f, .2, .04, .3)), (0, .7*pop(f*1.9, f*.9)))) for s, f, a in ((0, 420, 1), (.24, 370, .95), (.44, 330, .9), (.6, 300, .85), (.73, 280, .75), (.83, 265, .65), (.91, 250, .55), (.98, 240, .45))]))
# 12 왕관 끼우기 1·2·3
for i, (m, lv) in enumerate(((84, -20), (88, -19), (91, -17.5))):
    last = [(.07*(k+1), .4*soften(bell(C(q), .8, .2), .003)) for k, q in enumerate((96, 100, 103))] if i == 2 else []
    add(f'crown-a{i+1}', lv, room(mix((0, soften(bell(C(m), .9, .24), .003)), (0, .5*bar(C(m-24), .15, .03, .3)), *last), .12, .22))
    add(f'crown-b{i+1}', lv, room(mix((0, .7*bubble(C(m-12), .07, 1.8)), (.045, bar(C(m-5), .4, .1, .12)), *([(.12, bar(C(m), .5, .14, .1, .9)), (.19, bar(C(m+5), .6, .16, .1, .8))] if i == 2 else [])), .12, .2))
    add(f'crown-c{i+1}', lv, room(mix((0, brass(C(m-12), .2 if i < 2 else .5, .9, .08)), (0, .3*soften(bell(C(m), .7, .2), .003)), *([(0, .6*brass(C(q), .5, .8, .08)) for q in (72, 76)] if i == 2 else [])), .1, .2))
for c in 'abc': P['crown-'+c] = seq(*[(.66*i, f'crown-{c}{i+1}', 1) for i in range(3)])
# 13 왕좌 도착 (3~4초)
def win_a():
    u = .145; mel = [(0, 67, 1), (1, 67, 1), (2, 67, 1), (3, 72, 3), (6, 77, 3), (9, 79, 2), (11, 77, 1), (12, 76, 1), (13, 79, 1), (14, 84, 9)]; ch = [(3, (64, 67), 3), (6, (65, 69), 3), (9, (67, 71), 3), (12, (67, 72), 2), (14, (67, 72, 76), 9)]
    out = [(s*u, brass(C(m), n*u*.95, 1.15)) for s, m, n in mel]+[(s*u, .5*brass(C(m), n*u*.95, .85)) for s, ms, n in ch for m in ms]+[(s*u, .45*drumhit(210, .07, .3, 1, .3)) for s in (3, 6, 9, 12, 13, 14)]
    return room(mix(*out, *[(14*u+.06*(i+1), .17*soften(bell(C(m), .9, .24), .003)) for i, m in enumerate((84, 88, 91, 96, 100, 103, 108))]), .13, .3)
def win_b():
    run = [(72, 76, 79, 84), (77, 81, 84, 89), (79, 83, 86, 91), (84, 88, 91, 96)]; out = [(.1*(4*i+j), bar(C(m), .35, .09, .13, .8)) for i, r in enumerate(run) for j, m in enumerate(r)]+[(.4*i, .55*bar(C(m), .5, .13, .2)) for i, m in enumerate((60, 65, 67, 72))]
    for s, d in ((1.68, .16), (1.9, .16), (2.12, 1.3)): out += [(s, .45*brass(C(m), d, .95, .08)) for m in (72, 76, 79, 84)]+[(s, .4*drumhit(210, .07, .25, 1, .3)), (s, .3*soften(bell(C(96), .9, .22), .003))]
    return room(mix(*out, *[(2.2+.05*i, .5*bar(C(m), .4, .1, .1, .5)) for i, m in enumerate((84, 86, 88, 91, 93, 96, 98, 100, 103))], (2.75, .35*spring(.6, 420, 720, (22, 10), .18, .22))), .13, .3)
def win_c():
    n = 14; dr = [(.07*i, drumhit(250*(1.06 if i % 2 else 1), .045, .12, .25+.5*i/n, .16)) for i in range(n)]; d = .98; t = T(d); u = t/d; wh = osc(420*(1500/420)**(u**1.3)*(1+.015*np.sin(2*pi*8*t)), (1, .1))*hump(u, .8)*.45
    out = dr+[(0, wh)]
    for s, d2, ms in ((1.06, .18, (67, 72, 76)), (1.3, .36, (69, 72, 77)), (1.72, .16, (71, 74, 79)), (1.94, 1.5, (72, 76, 79, 84))): out += [(s, .5*brass(C(m), d2, 1.05, .08)) for m in ms]+[(s, .5*drumhit(190, .08, .25, 1, .35))]
    return room(mix(*out, *[(2.05+.075*i, .2*soften(bell(C(m), .9, .22), .003)) for i, m in enumerate((96, 91, 88, 91, 96, 100, 103, 100, 103, 108))]), .13, .3)
for c, f in zip('abc', (win_a, win_b, win_c)): add('win-'+c, -16.5, f())
for k in ONE:
    if k[-2] == '-' and k not in P: P[k] = ONE[k]
meta = {}
for k, y in P.items():
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a','2',f'{R}make3/page/snd/{k}.mp3'], input=np.concatenate([y, np.zeros(int(.05*SR))]).astype(np.float32).tobytes(), check=True)
    e = np.array([np.sqrt((q**2).mean()) for q in np.array_split(y, 36)]); e /= e.max(); meta[k] = {'d': round(len(y)/SR, 1), 'e': [int(10+90*v**.6) for v in e]}
json.dump(meta, open(R+'make3/meta.json', 'w'))
for k, y in ONE.items():
    S = np.abs(np.fft.rfft(y))**2; f = np.fft.rfftfreq(len(y), 1/SR); b = (f > 200) & (f < 8000); fl = np.exp(np.log(S[b]+1e-9).mean())/S[b].mean()
    print(f'@{k:15}{len(y)/SR:5.2f}s {g.s1.loud(y):6.1f} 최대{np.abs(y).max():.2f} 중심{int((S*f).sum()/S.sum()):5}Hz 저음{100*S[f<200].sum()/S.sum():3.0f}% 잡음{fl:.3f}')
print('@미리듣기', len(P), '낱개', len(ONE))
