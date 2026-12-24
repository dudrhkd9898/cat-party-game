# 냥봉섬 효과음 2단계: 21자리. one/ = 게임에 넣을 낱개 wav, page/snd/ = 게임 타이밍대로 이어 붙인 미리듣기
import importlib.util, json, shutil, subprocess, sys, numpy as np
from scipy.io import wavfile
R = '/home/claude/sfx/'
sp = importlib.util.spec_from_file_location('s1', R + 'scripts/synth.py'); s1 = importlib.util.module_from_spec(sp); sp.loader.exec_module(s1)
from types import SimpleNamespace
SR, T, osc, glide, env, filt, mix, room, bubble, bar, block, bell, boing, splash, C = (getattr(s1, k) for k in 'SR T osc glide env filt mix room bubble bar block bell boing splash C'.split())
rng = s1.rng; noise = s1.noise; pi = np.pi
def seed(n): rng.bit_generator.state = np.random.default_rng(n).bit_generator.state
def fade(x, a=.004, r=.02):
    x = x.copy(); i, j = int(a*SR), min(int(r*SR), len(x)//2); x[:i] *= np.linspace(0, 1, i); x[-j:] *= np.linspace(1, 0, j); return x
def svf(x, fc, q):  # 중심이 움직이는 띠 거르개
    lo = bd = 0.0; y = np.empty(len(x)); g = np.tan(pi*np.clip(fc, 40, 9000)/SR); k = 1/q
    for i in range(len(x)):
        a1 = 1/(1+g[i]*(g[i]+k)); hp = x[i]-lo; b = a1*(bd+g[i]*hp); l = lo+g[i]*b; bd = 2*b-bd; lo = 2*l-lo; y[i] = b
    return y*k
def whistle(f, breath=.12, vib=0, rate=9):  # 미끄럼 피리: f = 매 순간 음높이
    t = np.arange(len(f))/SR; f = f*(1+vib*np.sin(2*pi*rate*t)); n = svf(noise(t), f, 9)
    return osc(f, (1, .1, .07)) + breath*n/np.abs(n).max()*2
def brass(f, d, bright=1.0, scoop=.06, vib=.012, wah=0):  # 장난감 나팔
    t = T(d); fr = f*(1-scoop*np.exp(-t/.03))*(1+vib*np.sin(2*pi*5.8*t)*np.minimum(t/.25, 1)); ph = 2*pi*np.cumsum(fr)/SR
    b = bright*(np.minimum(t/.035, 1)*(.65+.35*np.exp(-t/.12))) * (1+wah*np.sin(2*pi*5.8*t))
    y = sum(np.sin(k*ph)*np.exp(-(k-1)/(3.2*np.maximum(b, .05)))*(1.25 if k in (2, 3) else 1) for k in range(1, 13))
    return fade(y*np.minimum(t/.018, 1)*(.8+.2*np.exp(-t/.1)), .002, min(.07, d*.35))*.3
def kazoo(fr):  # 콧소리 나팔
    ph = 2*pi*np.cumsum(fr)/SR; x = sum(np.sin(k*ph)/k**.6 for k in range(1, 14)); return .5*filt(x, 'band', (500, 1500)) + .35*filt(x, 'band', (1700, 2900)) + .18*np.sin(ph)
def drumhit(f, dec, snap=.3, a=1.0, d=.2):
    t = T(d); return a*(np.sin(2*pi*np.cumsum(f*(1+.5*np.exp(-t/.012)))/SR)*np.exp(-t/dec) + .35*np.sin(2*pi*f*1.6*t)*np.exp(-t/(dec*.5)) + snap*filt(noise(t), 'band', (1200, 5200))*np.exp(-t/(dec*.55)))*np.minimum(t/.001, 1)

# ── 정한 여섯 자리의 변형 ──
def land(p):
    t = T(.2); return osc(glide(t, 620*p, 170*p, .03)*(1+.1*np.sin(2*pi*30*t)), (1, .5, .33, .2))*env(t, .003, .04) + .4*filt(noise(t), 'low', 700)*env(t, .002, .02)
def soft(p):
    t = T(.2); return osc(p*glide(t, 1050, 260, .02)*(1+.12*np.sin(2*pi*22*t)), (1, .4, .15))*env(t, .001, .045) + .55*filt(noise(t), 'band', (500, 2600))*env(t, .001, .012)
def hard(p, r):
    t = T(.09); s = filt(noise(t), 'band', (700, 5000))*env(t, .001, .013) + 1.1*osc(p*glide(t, 420, 130, .015), (1, .4))*env(t, .001, .03)
    return mix((0, s), (.05, .8*boing(.36, 260*p, 620*p, r, .28, .1)))
# ── 새 열다섯 자리 (a, b) ──
def step_a(p): return bubble(330*p, .06, 1.7)
def step_b(p):
    t = T(.08); return .8*filt(noise(t), 'band', (260*p, 1000*p))*env(t, .006, .016) + .7*osc(glide(t, 420*p, 230*p, .018), (1, .25))*env(t, .004, .018)
def ok_a(): return mix((0, bubble(C(76), .1, 1.12, .8)), (.075, bubble(C(83), .2, 1.06) + .22*bell(C(83), .2, .07)))
def ok_b(): return room(mix((0, 1.0*bubble(360, .1, 2.0)), (.055, .5*bell(C(84), .4, .13))), .14, .2)
def heart_a(p):
    t = T(.11); return osc(p*glide(t, 1150, 420, .02), (1, .2))*env(t, .001, .028) + .35*filt(noise(t), 'high', 1800)*env(t, .001, .006)
def heart_b(p):
    t = T(.16); return osc(p*(620*np.exp(-t/.11)+120)*(1+.14*np.sin(2*pi*26*t)), (1, .35, .1))*env(t, .004, .05)
def fail_a():
    def n(f, d): t = T(d); return osc(f*(1-.1*t/d)*(1+.05*np.sin(2*pi*13*t)), (1, .45, .2, .08))*env(t, .008, d*.45)
    return mix((0, n(392, .16)), (.13, n(294, .34)))
def fail_b():
    t = T(.46); return osc((640*np.exp(-t/.2)+90)*(1+.13*np.sin(2*pi*(17-14*t)*t)), (1, .4, .15))*env(t, .008, .19)
def dice_a(p): return mix((0, block(860*p, .013, 1)), (.032, block(1130*p, .01, .5)))
def dice_b(p):
    out = [(0, block(640*p, .02, 1)), (0, bar(420*p, .12, .02, .3, .6))]
    for i, s in enumerate((.024, .047, .066)): out.append((s*rng.uniform(.9, 1.1), block(p*rng.uniform(900, 1500), .007, .42*.75**i)))
    return mix(*out)
def wheel_a(last=0): return block(1500 if not last else 1900, .006 if not last else .02, d=.05 if not last else .14)
def wheel_b(last=0): return mix((0, bar(980 if not last else 1310, .06 if not last else .25, .011 if not last else .06, .5)))
def tick_a(p): return block(1450*p, .012, d=.09)
def tick_b(p): return mix((0, block(640*p, .02, .9)), (0, bar(900*p, .16, .028, .25, .5)))
def fall_a():
    t = T(.85); f = 1750*(420/1750)**((t/.85)**1.25); return fade(whistle(f, .1, .018, 8)*(1-.35*t/.85), .02, .05)
def fall_b():
    t = T(.95); u = t/.95; f = np.where(u < .2, 900+650*np.sin(np.minimum(u/.2, 1)*pi/2), 1550*(260/1550)**((np.maximum(u-.2, 0)/.8)**1.1)); return fade(whistle(f, .06, .05, 13), .02, .05)
def flop_a():
    def sl(d, a, lo): t = T(d); return a*(filt(noise(t), 'band', (lo, 3800))*env(t, .001, .022) + .8*osc(glide(t, 380, 120, .02), (1, .5, .2))*env(t, .001, .035))
    sq = T(.16); w = svf(noise(sq), 500+900*np.abs(np.sin(2*pi*19*sq)), 3)*env(sq, .01, .06)*2.2
    return mix((0, sl(.12, 1, 450)), (.085, sl(.14, .7, 350)), (.11, .5*w))
def flop_b():
    t = T(.2); th = osc(glide(t, 300, 95, .03), (1, .6, .35, .2))*env(t, .001, .06) + .4*filt(noise(t), 'band', (200, 1500))*env(t, .001, .02)
    return mix((0, 1.2*th), (.06, .5*boing(.42, 330, 170, (15, 30), .22, .13)))
def swish_a(p, d):
    t = T(d); u = t/d; return fade(svf(noise(t), p*(600+2300*np.sin(pi*u**.75)**1.5), 2.6)*np.sin(pi*u**.6)**1.6, .005, .03)
def swish_b(p, d):
    t = T(d); u = t/d; f = p*(480+1250*u**1.6); return fade((.55*osc(f, (1, .15)) + 1.5*svf(noise(t), f*1.6, 3))*np.sin(pi*u**.7)**1.4, .005, .03)
def cnt_a():
    t = T(.17); return osc(C(72)*(1+.5*np.exp(-t/.02)), (1, .1, .4, .05, .16))*env(t, .003, .05)
def go_a():
    ch = sum(brass(C(m), .62, 1.1, .16) for m in (72, 76, 79)); t = T(.12); up = osc(420*(2.6**(t/.12)), (1, .1, .3))*np.minimum(t/.01, 1)*.5
    return mix((0, fade(up)), (.1, ch))
def cnt_b(): return mix((0, .9*bubble(500, .06, 1.8)), (0, .7*bell(C(79), .35, .09)))
def go_b():
    t = T(.26); f = 520*(1900/520)**(t/.26); return room(mix((0, .7*fade(whistle(f, .06, .02, 14), .01, .02)), *[(.25, .5*bell(C(m), .8, .24)) for m in (84, 88, 91, 96)], (.25, .8*boing(.4, 300, 560, (26, 13), .2, .13))), .12, .2)
def end_a():
    def w(d): t = T(d); trill = np.sin(2*pi*31*t); return fade((osc(2350*(1+.022*trill), (1, .12))*(.78+.22*trill) + .7*osc(2790*(1+.02*trill), (1,)) + .5*filt(noise(t), 'band', (2000, 4500)))*np.minimum(t/.012, 1), .004, .03)
    return mix((0, w(.13)), (.2, w(.62)*np.linspace(1, .8, int(SR*.62))))
def end_b(): return room(mix(*[(.17*i, (.8 if i < 2 else 1.1)*bell(C(86), .9, .1 if i < 2 else .3)) for i in range(3)], *[(.17*i, block(1250, .01, .5)) for i in range(3)]), .15, .25)
def roll(lo, step, n, snap, dec):
    parts = []; s = 0
    for i in range(n): a = .3+.7*(i/n)**1.3; parts.append((s, drumhit(lo*(1.06 if i % 2 else 1), dec, snap, a*rng.uniform(.88, 1.08), .16))); s += step*rng.uniform(.96, 1.04)
    return parts, s
def drum_a():
    p, s = roll(260, .05, 28, .75, .035); return mix(*p, (s+.1, drumhit(210, .09, .8, 1.5, .35)), (s+.1, block(980, .02, .6)))
def drum_b():
    p, s = roll(250, .083, 17, .15, .05); return mix(*[(q, x + 0) for q, x in p], *[(q, block(760 if i % 2 else 620, .012, .35)) for i, (q, _) in enumerate(p)], (s+.12, drumhit(175, .13, .3, 1.15, .45)), (s+.12, bar(C(60), .4, .09, .4, .8)))
def fan_a():
    seq = [(0, 67, .11), (.13, 67, .11), (.26, 67, .11), (.39, 72, .2), (.6, 67, .13), (.75, 76, .7)]
    lead = [(s, brass(C(m), d, 1.15)) for s, m, d in seq]; ch = [(.75, .55*brass(C(m), .7, .9)) for m in (67, 72, 79)] + [(.39, .5*brass(C(64), .2, .9))]
    return room(mix(*lead, *ch, (.75, .5*drumhit(200, .08, .9, 1, .4)), *[(.8+.045*i, .16*bell(C(m), .5, .14)) for i, m in enumerate((96, 100, 103, 108))]), .12, .25)
def fan_b():
    run = [(0.04*i, bar(C(m), .3, .08, .2, .55)) for i, m in enumerate((67, 71, 74, 79, 83, 86))]; hit = lambda s, ms, d: [(s, .5*brass(C(m), d, 1.1, .1)) for m in ms] + [(s, .3*bell(C(m+12), .8, .2)) for m in ms]
    return room(mix(*run, *hit(.3, (72, 76, 79), .14), *hit(.5, (72, 76, 79, 84), .75), (.5, .5*drumhit(200, .08, 1, 1, .4)), (.62, .22*boing(.4, 420, 700, (24, 12), .2, .15))), .14, .25)
def last_a():
    def n(m, d, dr=0): t = T(d); return brass(C(m), d, 1.05, .1, .02 if d < .5 else .035, .25)*1.0
    e = T(.95); f = C(55)*(1-.12*(e/.95)**1.5)*(1+.035*np.sin(2*pi*6*e)); ph = 2*pi*np.cumsum(f)/SR; w = .75+.45*np.sin(2*pi*6*e)
    tail = fade(sum(np.sin(k*ph)*np.exp(-(k-1)/(3*w)) for k in range(1, 11)), .02, .15)*.3
    return room(mix((0, n(58, .27)), (.31, n(57, .27)), (.62, n(56, .27)), (.93, tail)), .12, .2)
def last_b():
    t = T(.8); u = t/.8; f = 330*(1-.12*u)*np.where(u > .35, .8**((u-.35)/.65*2.6), 1)*(1+.04*np.sin(2*pi*7*t)); k = fade(kazoo(f)*(.9-.3*u), .015, .06)
    return mix((0, k), (.86, 1.1*heart_a(.8)), (.93, .5*boing(.38, 260, 130, (14, 26), .25, .12)))

LV = dict(jump=-19, land=-22, tap=-23, hit=-21, hitx=-18, splash=-17, get=-18, step=-26, ok=-20, heart=-21, fail=-19, dice=-20, wheel=-25, tick=-22, fall=-21, flop=-17, swish=-21, cnt=-20, go=-17, end=-18, drum=-18, fan=-17, last=-18)
ONE = {}
def add(name, lv, x):
    s1.TARGET['_'] = LV[lv]; y = s1.finish(x, '_'); ONE[name] = y; wavfile.write(f'{R}make2/one/{name}.wav', SR, (y*32767).astype(np.int16))
def keep(name, src): sr, x = wavfile.read(f'{R}make/wav/{src}.wav'); ONE[name] = x/32767; shutil.copy(f'{R}make/wav/{src}.wav', f'{R}make2/one/{name}.wav')
def seq(*parts):  # 미리듣기: (시작초, 이름, 세기)
    n = max(int(s*SR)+len(ONE[k]) for s, k, g in parts); y = np.zeros(n)
    for s, k, g in parts: i = int(s*SR); y[i:i+len(ONE[k])] += g*ONE[k]
    return np.tanh(y/.95)*.95 if np.abs(y).max() > .95 else y
def three(k, gap): return seq(*[(i*gap, f'{k}{i+1}', 1) for i in range(3)])
seed(21); keep('jump1', 'toon-jump'); add('jump2', 'jump', boing(.44, 240, 485, (26, 12))); add('jump3', 'jump', boing(.5, 195, 385, (22, 10)))
keep('land1', 'toon-land'); add('land2', 'land', land(1.13)); add('land3', 'land', land(.89))
keep('tap', 'jelly-tap'); keep('get', 'toon-get'); keep('splash1', 'jelly-splash'); keep('splash2', 'wood-splash')
keep('soft1', 'jelly-hit'); ONE['soft1'] = ONE['soft1']*10**(-4/20); wavfile.write(R+'make2/one/soft1.wav', SR, (ONE['soft1']*32767).astype(np.int16))
for i, p in ((1, 1.12), (2, .9)): add(f'soft{i+1}', 'hit', soft(p))
keep('hard1', 'toon-hit'); ONE['hard1'] = ONE['hard1']*10**(-1.8/20); wavfile.write(R+'make2/one/hard1.wav', SR, (ONE['hard1']*32767).astype(np.int16))
for i, (p, r) in enumerate(((1.12, (33, 17)), (.88, (27, 14)))): add(f'hard{i+2}', 'hitx', hard(p, r))
V = (1, 1.13, .89)
for i, p in enumerate(V):
    add(f'step-a{i+1}', 'step', step_a(p)); add(f'step-b{i+1}', 'step', step_b(p)); add(f'dice-a{i+1}', 'dice', dice_a(p)); add(f'dice-b{i+1}', 'dice', dice_b(p))
    add(f'swish-a{i+1}', 'swish', swish_a(p, .24/p**.5)); add(f'swish-b{i+1}', 'swish', swish_b(p, .26/p**.5))
for i, p in enumerate((1.12, 1, .89)): add(f'heart-a{i+1}', 'heart', heart_a(p)); add(f'heart-b{i+1}', 'heart', heart_b(p))
for ab, w, k, c, g in (('a', wheel_a, tick_a, cnt_a, go_a), ('b', wheel_b, tick_b, cnt_b, go_b)):
    add(f'wheel-{ab}', 'wheel', w()); add(f'wheel-{ab}-stop', 'dice', w(1)); add(f'tick-{ab}1', 'tick', k(1)); add(f'tick-{ab}2', 'tick', k(.78)); add(f'count-{ab}', 'cnt', c()); add(f'go-{ab}', 'go', g())
for n, lv, a, b in (('ok','ok',ok_a,ok_b),('fail','fail',fail_a,fail_b),('fall','fall',fall_a,fall_b),('flop','flop',flop_a,flop_b),('end','end',end_a,end_b),('drum','drum',drum_a,drum_b),('fanfare','fan',fan_a,fan_b),('last','last',last_a,last_b)):
    add(n+'-a', lv, a()); add(n+'-b', lv, b())
P = {'jump': three('jump', .6), 'land': three('land', .4), 'tap': ONE['tap'], 'soft': three('soft', .4), 'hard': three('hard', .6), 'splash': seq((0, 'splash1', 1), (1, 'splash2', 1)), 'get': ONE['get']}
tw = lambda i: .86*(1-(1-i/16)**(1/2.2))
for ab in 'ab':
    P['step-'+ab] = seq(*[(.19*i, f'step-{ab}{(0,1,2,0,2,1,0,1)[i]+1}', 1) for i in range(8)])
    P['dice-'+ab] = seq(*[(s, f'dice-{ab}{v}', g) for s, v, g in ((0,1,.8),(.17,2,.75),(.37,3,.7),(.6,1,.65),(.95,2,.55),(1.79,3,1.35))])
    P['swish-'+ab] = three('swish-'+ab, .45); P['heart-'+ab] = seq(*[(.085*i, f'heart-{ab}{i+1}', 1) for i in range(3)])
    P['wheel-'+ab] = seq(*[(tw(i), 'wheel-'+ab, .75+.25*i/16) for i in range(16)], (.86, f'wheel-{ab}-stop', 1))
    P['tick-'+ab] = seq(*[(float(i), f'tick-{ab}{i%2+1}', 1) for i in range(4)])
    P['go-'+ab] = seq((0, 'count-'+ab, 1), (.8, 'count-'+ab, 1), (1.6, 'count-'+ab, 1), (2.4, 'go-'+ab, 1))
    for n in ('ok','fail','fall','flop','end','drum','fanfare','last'): P[n+'-'+ab] = ONE[n+'-'+ab]
meta = {}
for k, y in P.items():
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a','2',f'{R}make2/page/snd/{k}.mp3'], input=np.concatenate([y, np.zeros(int(.05*SR))]).astype(np.float32).tobytes(), check=True)
    e = np.array([np.sqrt((q**2).mean()) for q in np.array_split(y, 40)]); e /= e.max(); meta[k] = {'d': round(len(y)/SR, 1), 'e': [int(10+90*v**.6) for v in e]}
json.dump(meta, open(R+'make2/meta.json', 'w'))
for k, y in ONE.items():
    S = np.abs(np.fft.rfft(y))**2; f = np.fft.rfftfreq(len(y), 1/SR); print(f'{k:14}{len(y)/SR:5.2f}s {s1.loud(y):6.1f} 최대{np.abs(y).max():.2f} 중심{int((S*f).sum()/S.sum()):5}Hz 저음{100*S[f<200].sum()/S.sum():3.0f}%')
print('낱개', len(ONE), '미리듣기', len(P))
