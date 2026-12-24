# 말판 2차 (2026-12-24 사용자 메모 반영): 덜컹 2번 수정 3, 돌 2번 수정 3, 왕관 3번(나팔)은 짧게 끊어서 3, 왕좌 1번 2·2번 2, 퐁·철컥·상자 열림은 새로
import importlib.util, json, subprocess, numpy as np
R = '/home/claude/sfx/'
sp = importlib.util.spec_from_file_location('s5', R+'scripts/synth5.py'); q = importlib.util.module_from_spec(sp); sp.loader.exec_module(q)
SR, T, osc, env, filt, mix, bar, block, bell, bubble, room, C, fade, brass, drumhit, spring, pop, soften, hump, rocks, seq, add, ONE, pi, rng = (getattr(q, k) for k in 'SR T osc env filt mix bar block bell bubble room C fade brass drumhit spring pop soften hump rocks seq add ONE pi rng'.split())
q.seed(77); old = set(ONE); P = {}
def toot(m, d=.2, a=1, dec=.07, br=1.15):  # 나팔 음색인데 실로폰처럼 툭 치고 사라짐
    x = brass(C(m), d+.12, br, .07); t = np.arange(len(x))/SR; return a*fade(x*np.exp(-np.maximum(t-.045, 0)/dec), .002, .04)
def clank(f, dec=.05, a=1):  # 말랑한 쇠붙이
    t = T(dec*6); return a*np.minimum(t/.0015, 1)*(np.sin(2*pi*f*t)*np.exp(-t/dec)+.55*np.sin(2*pi*f*1.47*t)*np.exp(-t/(dec*.7))+.3*np.sin(2*pi*f*2.09*t)*np.exp(-t/(dec*.5)))
def creak(d, f0, f1, r0, r1):  # 만화 경첩: 음이 있는 끼이익
    t = T(d); u = t/d; r = r0+(r1-r0)*u; w = (.5+.5*np.sin(2*pi*np.cumsum(r)/SR))**2; return osc(f0*(f1/f0)**u*(1+.06*w), (1, .4, .3, .12))*(.25+.75*w)*hump(u, .5)
V = (1, 1.12, .9)
for i, p in enumerate(V):
    j = lambda: rng.uniform(.93, 1.07)
    # 1 묵직: 안에 나무 덩이   2 와글와글: 작은 것이 잔뜩   3 말랑: 출렁이는 상자에 방울
    add(f'shake2-a{i+1}', -20, mix((0, bar(228*p, .2, .045, .45, 1.1)), *[(s, bar(f*p*j(), .1, .02, .3, a)) for s, f, a in ((.035, 520, .55), (.075, 610, .45), (.11, 470, .3))]))
    add(f'shake2-b{i+1}', -20, mix((0, bar(260*p, .14, .03, .4)), *[(.02+.021*k*j(), (.34-.03*k)*soften(bell(rng.uniform(1500, 2700), .16, .035), .002)) for k in range(7)]))
    add(f'shake2-c{i+1}', -20, mix((0, spring(.2, 240*p, 310*p, (24, 16), .2, .07)), *[(s, .26*soften(bell(f*p, .3, .07), .002)) for s, f in ((.045, 1760), (.1, 2090))]))
for c in 'abc': P['shake2-'+c] = seq(*[(.19*i, f'shake2-{c}{(0,1,2,1,0,2,1,0)[i]+1}', .75+.25*i/7) for i in range(8)])
low = lambda f, a: bar(f, .28, .065, .3, a)+.4*bar(f*1.5, .28, .03, .2, a)
add('rock2-a', -18, rocks(10, .95, 270, 165, lambda f, a: mix((0, low(f, a)), (0, .35*bar(f*2.6, .12, .02, .3, a)))))
add('rock2-b', -18, mix((0, .8*rocks(13, .85, 360, 230, low)), (1.0, 1.3*bar(150, .45, .11, .35)), (1.0, .8*bar(262, .3, .06, .3)), (1.17, .45*bar(210, .25, .05, .3))))
add('rock2-c', -18, rocks(16, .98, 420, 230, lambda f, a: mix((0, .8*low(f, a)), (0, .45*a*pop(f*1.5, f*.85)))))
N3 = (72, 76, 79)
for i, m in enumerate(N3):
    lv = (-20, -19, -18)[i]; last = i == 2
    add(f'crown2-a{i+1}', lv, room(mix((0, toot(m, .16, 1, .06)), *([(0, toot(m-7, .16, .5, .06)), (0, toot(m+5, .16, .5, .06))] if last else [])), .1, .18))
    add(f'crown2-b{i+1}', lv, room(mix((0, toot(m, .16, .8, .05)), (0, bar(C(m+12), .4, .09, .15, .7)), *([(.07, bar(C(m+17), .5, .13, .12, .6))] if last else [])), .1, .18))
    add(f'crown2-c{i+1}', lv, room(mix(*([(0, toot(m, .08, .75, .035)), (.075, toot(m, .08, .75, .035)), (.15, toot(m+5, .2, 1, .08)), (.15, toot(m, .2, .5, .08))] if last else [(0, toot(m, .08, .7, .03)), (.08, toot(m, .16, 1, .06))])), .1, .18))
for c in 'abc': P['crown2-'+c] = seq(*[(.66*i, f'crown2-{c}{i+1}', 1) for i in range(3)])
def win_a(short):
    u = .14; mel = [(0, 67, 1), (1, 67, 1), (2, 67, 1), (3, 72, 3), (6, 77, 3), (9, 79, 2), (11, 77, 1), (12, 76, 1), (13, 79, 1)]; ch = [(3, (64, 67), 3), (6, (65, 69), 3), (9, (67, 71), 3), (12, (67, 72), 2)]
    f = (lambda m, d, a: a*toot(m, d*.9, 1, .11)) if short else (lambda m, d, a: a*brass(C(m), d*.92, 1.15))
    out = [(s*u, f(m, n*u, 1)) for s, m, n in mel]+[(s*u, f(m, n*u, .5)) for s, ms, n in ch for m in ms]+[(s*u, .45*drumhit(210, .07, .25, 1, .3)) for s in (3, 6, 9, 12, 13)]
    end = ((14, 1), (15.5, 1), (17, 3.2)) if short else ((14, 1), (15, 1), (16, 6.5))
    for s, n in end:
        out += [(s*u, (toot(m, n*u, .6, .13 if n > 2 else .06) if short else .55*brass(C(m), n*u*.92, 1.1, .08))) for m in (67, 72, 76, 84)]+[(s*u, .5*drumhit(200, .08, .25, 1, .3))]
    s = end[-1][0]*u; out += [(s+.055*(i+1), (.3 if short else .18)*soften(bell(C(m), .8, .2), .003)) for i, m in enumerate((84, 88, 91, 96, 100, 103))]
    if short: out += [((k+.5)*3*u+.42, .5*bar(C(m), .3, .08, .12)) for k, m in enumerate((84, 89, 91))]
    return room(mix(*out), .13, .28)
def win_b(var):
    run = [(72, 76, 79, 84), (77, 81, 84, 89), (79, 83, 86, 91), (84, 88, 91, 96)]; g = .1 if var == 0 else .085; out = []
    for i, r in enumerate(run):
        r = r if var == 0 else (r[0], r[2], r[1], r[3]); out += [(g*(4*i+j), bar(C(m), .35, .09, .13, .85)) for j, m in enumerate(r)]+[(g*4*i, toot((60, 65, 67, 72)[i], .16, .5, .07)), (g*4*i, .3*drumhit(210, .06, .2, 1, .2))]
    e = g*16+.06
    if var == 0:
        for s, d in ((0, .1), (.2, .1), (.4, .34)): out += [(e+s, toot(m, d, .55, .06 if d < .2 else .15)) for m in (72, 76, 79, 84)]+[(e+s, .45*drumhit(200, .07, .25, 1, .3)), (e+s, .4*bar(C(96), .4, .1, .12))]
        out += [(e+.46+.05*i, .3*soften(bell(C(m), .8, .2), .003)) for i, m in enumerate((88, 91, 96, 100, 103, 108))]
    else:
        for i, r in enumerate(((86, 89, 93, 98), (88, 91, 96, 100))): out += [(e+g*(4*i+j), bar(C(m), .35, .09, .13, .8)) for j, m in enumerate(r)]
        e2 = e+g*8+.05; out += [(e2-.02, .5*spring(.42, 260, 620, (24, 12), .2, .15))]
        for s, d in ((.3, .1), (.46, .1), (.62, .9)): out += [(e2+s, (.5*brass(C(m), d, 1.05, .08) if d > .5 else toot(m, d, .55, .06))) for m in (72, 76, 79, 84)]+[(e2+s, .45*drumhit(200, .07, .25, 1, .3))]
        out += [(e2+.68+.055*i, .5*bar(C(m), .5, .13, .1, .5)) for i, m in enumerate((84, 88, 91, 96, 100, 103, 108))]
    return room(mix(*out), .13, .28)
add('win2-a', -16.5, win_a(True)); add('win2-b', -16.5, win_a(False)); add('win2-c', -16.5, win_b(0)); add('win2-d', -16.5, win_b(1))
# 퐁: 하프가 걷어 올림 / 메아리치는 한 방울 / 들려 올라가 톡
harp = lambda m, a: a*mix((0, soften(osc(np.full(int(.7*SR), C(m)), (1, .35, .12, .05))*np.exp(-T(.7)/.17), .003)))
add('cloud2-a', -21, room(mix(*[(.042*i, harp(m, .5+.03*i)) for i, m in enumerate((60, 64, 67, 69, 72, 76, 79, 81, 84, 88, 91))]), .18, .3))
add('cloud2-b', -21, room(mix(*[(s, bubble(f, .16, 1.55, a)) for s, f, a in ((0, 340, 1), (.2, 340, .42), (.38, 340, .18))]), .2, .3))
def lift(): d = .38; t = T(d); u = t/d; return osc(240*(760/240)**(u**1.6), (1, .25, .06))*hump(u, .75)*.8
add('cloud2-c', -21, mix((0, lift()), (.36, bubble(620, .1, 1.7))))
# 철컥: 더 기계답게
add('lever2-a', -19, mix(*[(.05*i, bar(620*(1+.04*i), .06, .012, .35, .55)) for i in range(4)], (.25, bar(260, .2, .045, .4, 1.1)), (.25, clank(520, .035, .5))))
add('lever2-b', -19, mix((0, .75*creak(.3, 330, 520, 26, 44)), (.32, bar(240, .2, .05, .4, 1.1)), (.36, clank(610, .03, .45))))
add('lever2-c', -19, mix((0, clank(780, .022, .8)), (.11, clank(560, .055, 1)), (.11, bar(280, .16, .035, .3, .7))))
# 상자 열림: 뜸 → 터짐 → 보상
spark = lambda s, ms, a=.4, g=.05: [(s+g*i, a*soften(bell(C(m), .8, .2), .003)) for i, m in enumerate(ms)]
add('open2-a', -17, room(mix((0, .55*creak(.34, 260, 480, 20, 38)), (.38, .8*pop(420, 1150)), *[(.42, toot(m, .3, .5, .13)) for m in (72, 76, 79)], *spark(.46, (88, 91, 96, 100))), .14, .25))
add('open2-b', -17, room(mix(*[(.065*i, drumhit(240+10*i, .05, .12, .35+.07*i, .16)) for i in range(7)], (.5, .9*spring(.36, 260, 640, (24, 13), .22, .13)), *spark(.62, (84, 88, 91, 96, 103), .5)), .14, .25))
add('open2-c', -17, room(mix(*[(s, toot(m, d, a, .06 if d < .2 else .14)) for s, m, d, a in ((0, 72, .09, .9), (.12, 76, .09, .9), (.24, 79, .09, .9), (.38, 84, .4, 1), (.38, 79, .4, .55), (.38, 76, .4, .55))], (.38, .4*drumhit(210, .07, .2, 1, .3)), *spark(.44, (91, 96, 100), .35)), .14, .25))
for k in ONE:
    if k not in old and k[-2] == '-': P[k] = ONE[k]
P['swish-all'] = seq(*[(.5*i, k, 1) for i, k in enumerate(('swish3-a1', 'swish3-b1', 'swish3-c1'))]) if 'swish3-a1' in ONE else np.concatenate([np.pad(q.g.ONE[k], (0, int(.5*SR)-len(q.g.ONE[k]))) for k in ('swish3-a1', 'swish3-b1', 'swish3-c1')])
meta = json.load(open(R+'make3/meta.json'))
for k, y in P.items():
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a','2',f'{R}make3/page/snd/{k}.mp3'], input=np.concatenate([y, np.zeros(int(.05*SR))]).astype(np.float32).tobytes(), check=True)
    e = np.array([np.sqrt((z**2).mean()) for z in np.array_split(y, 36)]); e /= e.max(); meta[k] = {'d': round(len(y)/SR, 1), 'e': [int(10+90*v**.6) for v in e]}
json.dump(meta, open(R+'make3/meta.json', 'w'))
for k in ONE:
    if k in old: continue
    y = ONE[k]; S = np.abs(np.fft.rfft(y))**2; f = np.fft.rfftfreq(len(y), 1/SR); b = (f > 200) & (f < 8000); fl = np.exp(np.log(S[b]+1e-9).mean())/S[b].mean()
    print(f'#{k:11}{len(y)/SR:5.2f}s {q.g.s1.loud(y):6.1f} 최대{np.abs(y).max():.2f} 중심{int((S*f).sum()/S.sum()):5}Hz 저음{100*S[f<200].sum()/S.sum():3.0f}% 잡음{fl:.3f}')
print('#미리듣기', len(P))
