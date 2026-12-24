# 휙·꼴찌·준비확인 다시(2026-12-24 사용자: 파열음이 싫다, 말랑하게). 휙에는 잡음을 전혀 쓰지 않음
import importlib.util, json, subprocess, numpy as np
R = '/home/claude/sfx/'
sp = importlib.util.spec_from_file_location('s2', R+'scripts/synth2.py'); g = importlib.util.module_from_spec(sp); sp.loader.exec_module(g)
SR, T, osc, env, mix, bar, bell, bubble, room, C, fade, seq, add, ONE, pi = (getattr(g, k) for k in 'SR T osc env mix bar bell bubble room C fade seq add ONE pi'.split())
hump = lambda u, a=.35: np.where(u < a, np.sin(pi/2*u/a)**2, np.cos(pi/2*(u-a)/(1-a))**2)  # 천천히 부풀었다 스러짐
def sw_a(p, d=.3):  # 뾰용: 고무가 늘었다 놓임
    t = T(d); u = t/d; f = p*(300+430*(1-np.exp(-t/.05)))*(1+.13*np.sin(2*pi*13*np.maximum(t-.08, 0))*np.exp(-np.maximum(t-.08, 0)/.09))
    return osc(f, (1, .16, .04))*hump(u, .22)
def sw_b(p, d=.26):  # 슝: 매끈하게 올라감
    t = T(d); u = t/d; f = p*(360*(980/360)**(u**1.15)); return (osc(f, (1, .12)) + .35*osc(f*1.006, (1,)))*hump(u, .5)
def sw_c(p, d=.32):  # 후웅: 낮게 부풀었다 내려옴
    t = T(d); u = t/d; f = p*(250+230*np.sin(pi*u**.8)); return (osc(f, (1, .34, .1)) + .6*osc(f*1.009, (1, .3)) )*hump(u, .42)
def plop(f, d, w=0):  # 고른 '실패'와 같은 처지는 소리
    t = T(d); return osc((f*np.exp(-t/(d*.55))+f*.16)*(1+w*np.sin(2*pi*(14-9*t)*t)), (1, .32, .09))*np.minimum(t/.014, 1)*np.exp(-t/(d*.42))
def last_a():
    ns = (84, 81, 77, 74, 72, 69); parts = [(.085*i+.006*i*i, bar(C(m), .4, .1, .1, .75)) for i, m in enumerate(ns)]
    return room(mix(*parts, (.72, .62*g.boing(.62, 300, 150, (13, 7), .2, .24, (1, .4, .2, .08)))), .12, .2)
def last_b():
    d = .62; t = T(d); u = t/d; f = 1150*(300/1150)**(u**1.2)*(1+.02*np.sin(2*pi*8*t)); wh = osc(f, (1, .1))*np.minimum(t/.04, 1)*np.minimum((d-t)/.05, 1)*.6
    t2 = T(.2); th = osc(g.glide(t2, 250, 120, .04), (1, .45, .15))*env(t2, .006, .07)
    return mix((0, wh), (.66, 1.3*th), (.74, .6*g.boing(.6, 290, 165, (12, 20), .2, .2, (1, .4, .2, .08))))
def last_c(): return room(mix((0, plop(520, .2)), (.24, plop(460, .2)), (.5, plop(430, .75, .12))), .1, .18)
def ok_c(): return room(mix((0, bar(C(79), .4, .1, .14, .8)), (.09, bar(C(84), .5, .15, .12)), (.09, .12*bell(C(96), .4, .1))), .12, .2)
for ab, fn in (('a', sw_a), ('b', sw_b), ('c', sw_c)):
    for i, p in enumerate((1, 1.13, .89)): add(f'swish2-{ab}{i+1}', 'swish', fn(p))
for n, x in (('last2-a', last_a()), ('last2-b', last_b()), ('last2-c', last_c()), ('ok-c', ok_c())): add(n, n.split('-')[0].rstrip('2'), x)
P = {f'swish2-{ab}': seq(*[(.5*i, f'swish2-{ab}{i+1}', 1) for i in range(3)]) for ab in 'abc'} | {k: ONE[k] for k in ('last2-a', 'last2-b', 'last2-c', 'ok-c')}
meta = json.load(open(R+'make2/meta.json'))
for k, y in P.items():
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a','2',f'{R}make2/page/snd/{k}.mp3'], input=np.concatenate([y, np.zeros(int(.05*SR))]).astype(np.float32).tobytes(), check=True)
    e = np.array([np.sqrt((q**2).mean()) for q in np.array_split(y, 40)]); e /= e.max(); meta[k] = {'d': round(len(y)/SR, 1), 'e': [int(10+90*v**.6) for v in e]}
json.dump(meta, open(R+'make2/meta.json', 'w'))
for k in [k for k in ONE if k.startswith(('swish-', 'swish2', 'last2', 'ok-c'))]:
    y = ONE[k]; S = np.abs(np.fft.rfft(y))**2; f = np.fft.rfftfreq(len(y), 1/SR); a = np.abs(y); rise = np.argmax(np.convolve(a, np.ones(220)/220, 'same') > .5*np.convolve(a, np.ones(220)/220, 'same').max())/SR*1000
    fl = np.exp(np.log(S[(f>200)&(f<8000)]+1e-9).mean())/S[(f>200)&(f<8000)].mean()
    print(f'{k:11}{len(y)/SR:5.2f}s 크기{g.s1.loud(y):6.1f} 최대{a.max():.2f} 중심{int((S*f).sum()/S.sum()):5}Hz 200아래{100*S[f<200].sum()/S.sum():3.0f}% 올라오는시간{rise:4.0f}ms 잡음정도{fl:.4f}')
