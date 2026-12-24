# 미니게임 2차 (사용자 메모): 파도 2번 차 소리 같지 않게 5, 뿅망치 1번 5, 덤불 2번 5, 앗뜨거워·나무에쿵·눈부심 새로 3
import importlib.util, json, subprocess, numpy as np
R = '/home/claude/sfx/'
sp = importlib.util.spec_from_file_location('s13', R+'scripts/synth13.py'); w = importlib.util.module_from_spec(sp); sp.loader.exec_module(w)
SR, T, osc, env, filt, mix, bar, block, bell, bubble, room, C, fade, noise, svf, pi = (getattr(w, k) for k in 'SR T osc env filt mix bar block bell bubble room C fade noise svf pi'.split())
chew, gum, ball, hump, spring, soften, pop, rng, add, seq, ONE, B, dec, gl, squeak, V = (getattr(w, k) for k in 'chew gum ball hump spring soften pop rng add seq ONE B dec gl squeak V'.split())
w.g.seed(1524); old = set(ONE); P = {}
def line(d, pts, log=False):
    t = T(d); y = np.interp(t, [p[0] for p in pts], [np.log(p[1]) if log else p[1] for p in pts]); k = int(.03*SR); y = np.convolve(np.pad(y, k, 'edge'), np.ones(k)/k, 'same')[k:-k]; return np.exp(y) if log else y
def grain(d, rate, lo=0.0):  # 물·잎의 고르지 않은 결
    n = int(d*rate)+3; k = rng.uniform(0, 1, n)**1.5; return lo+(1-lo)*np.interp(T(d), np.arange(n)/rate, k)
def wash(d, e, fc, q=1.0, rate=28, lo=.25): return svf(filt(noise(T(d)), 'low', 2600, 3), line(d, fc, True), 1.5)*line(d, e)**1.35*grain(d, rate, lo*.6)
def foam(t0, t1, n, f0, f1, a=.35, up=1.5, bias=1.6):  # 거품 방울 무더기: 앞쪽에 많고 뒤로 갈수록 성김
    out = []
    for u in np.sort(rng.uniform(0, 1, n)**bias): out.append((t0+(t1-t0)*u, bubble(rng.uniform(f0, f1)*(1+.3*u), rng.uniform(.03, .08), up, a*(1-.75*u)*rng.uniform(.5, 1))))
    return out
# 파도: 엔진 같은 낮은 음 없음. 천천히 밀려옴 → 넘어가며 밝아짐 → 거품이 길게 빠짐
add('wave2-a', -19, mix((0, wash(2.6, ((0, 0), (.7, .25), (.95, .5), (1.05, 1), (1.3, .7), (2.6, 0)), ((0, 380), (.9, 520), (1.05, 1250), (1.5, 900), (2.6, 1250)), .8, 26, .3)), *foam(1.05, 2.5, 46, 450, 1400, .3)))
add('wave2-b', -19, mix((0, wash(1.3, ((0, 0), (.45, .45), (.6, .5), (1.3, 0)), ((0, 420), (.5, 850), (1.3, 1100)), .8, 24, .3)), (.8, wash(1.9, ((0, 0), (.4, .7), (.5, 1), (.8, .6), (1.9, 0)), ((0, 420), (.45, 1250), (.9, 850), (1.9, 1250)), .8, 26, .3)), *foam(.5, 1.2, 16, 450, 1200, .2), *foam(1.3, 2.6, 40, 420, 1300, .3)))
def cloud():  # 잡음 없이 물방울만 수백 개로 만든 파도
    out = []
    for u in np.sort(rng.beta(3.0, 2.6, 260)): s = 2.3*u; k = np.interp(s, (0, 1.0, 1.15, 2.3), (.25, .7, 1, .15)); f = np.interp(s, (0, 1.05, 2.3), (260, 520, 1100)); out.append((s, bubble(f*rng.uniform(.6, 1.7), rng.uniform(.04, .1), rng.uniform(1.2, 1.8), .3*k*rng.uniform(.5, 1))))
    return mix(*out)
add('wave2-c', -19, cloud())
add('wave2-d', -19, mix((0, .8*wash(2.4, ((0, 0), (.75, .3), (1.0, .9), (1.2, .7), (2.4, 0)), ((0, 360), (1.0, 1050), (2.4, 1200)), .8, 22, .3)), (.78, .55*gl(.24, ((0, 240), (.7, 520), (1, 480)), (1, .3, .1), .05, .06)), (1.02, .9*bubble(200, .2, 2.4)), (1.12, .6*bubble(280, .14, 1.9)), *foam(1.1, 2.2, 26, 420, 1200, .34)))
add('wave2-e', -19, mix((0, wash(1.7, ((0, 0), (.38, .35), (.48, 1), (.7, .65), (1.7, 0)), ((0, 400), (.45, 1300), (.8, 900), (1.7, 1250)), .8, 28, .28)), (.46, .5*bubble(230, .16, 2.1)), *foam(.5, 1.6, 38, 450, 1400, .34)))
# 뿅망치 5
sq = lambda k, g, d1, d2, end=(1, 1): mix((0, squeak(d1, ((0, 1050*k), (1, 620*k)))), (0, .55*pop(500*k**.5, 240*k**.5)), (d1+g, squeak(d2, ((0, 640*k), (.5, 1250*k), (1, 1150*k)))))
add('ham2-a', -17, sq(1.0, .012, .05, .11))
add('ham2-b', -17, sq(.68, .04, .09, .2))
add('ham2-c', -17, sq(1.28, .025, .055, .13))
add('ham2-d', -17, mix((0, squeak(.07, ((0, 1050), (1, 600)))), (0, .55*pop(500, 240)), (.095, dec(squeak(.4, ((0, 620), (.18, 1300), (.36, 1000), (.54, 1190), (.72, 1060), (1, 1120))), .17, .1))))
add('ham2-e', -17, mix((0, .9*bar(330, .16, .035, .35)), (0, .5*block(760, .012)), (.035, squeak(.06, ((0, 1000), (1, 620)))), (.12, squeak(.15, ((0, 640), (.5, 1230), (1, 1130)))), (.14, .3*gum(91, 1, .2, .05))))
# 덤불 5 (각 3가지)
def leaf(d, f0, f1, q, rate, p, e=((0, 0), (.35, 1), (1, 0)), lo=.1): return svf(filt(noise(T(d)), 'band', (450, 2700)), line(d, ((0, f0*p), (d*.5, f1*p), (d, f0*p)), True), q)*line(d, [(a*d, b) for a, b in e])*grain(d, rate, lo)
for i, p in enumerate(V):
    add(f'bush2-a{i+1}', -25, leaf(.42, 1000, 1500, .8, 22, p))
    add(f'bush2-b{i+1}', -25, mix((0, leaf(.13, 1300, 1900, .9, 45, p)), (.15, leaf(.13, 1400, 1700, .9, 45, p))))
    add(f'bush2-c{i+1}', -25, mix((0, leaf(.34, 620, 950, .8, 20, p)), (.05, .25*bubble(300*p, .08, 1.5))))
    add(f'bush2-d{i+1}', -25, mix((0, leaf(.32, 1100, 1600, .8, 26, p)), *[(s, .16*bar(rng.uniform(900, 1700)*p, .05, .01, .3)) for s in np.cumsum(rng.uniform(.025, .06, 6))]))
    add(f'bush2-e{i+1}', -25, mix((0, leaf(.26, 1000, 1700, .8, 30, p, ((0, 0), (.7, 1), (1, 0)))), (.3, .8*leaf(.12, 1500, 1300, .9, 40, p)), (.27, .3*pop(330*p, 620*p)[:int(.14*SR)])))
for c in 'abcde': P['bush2-'+c] = seq(*[(.6*i, f'bush2-{c}{i%3+1}', 1) for i in range(4)])
# 앗 뜨거워: 치익 폴짝 / 휘익 후후 / 띠용띠용 저글링
add('hot2-a', -19, mix((0, .9*svf(filt(noise(T(.3)), 'band', (900, 3000)), line(.3, ((0, 2100), (.3, 1500)), True), 1)*line(.3, ((0, 0), (.03, 1), (.3, 0)))*grain(.3, 45, .25)), (.05, .9*pop(420, 1250)), (.24, .6*pop(420, 1100)), (.4, .4*pop(420, 1000))))
def blow(d): return .9*svf(filt(noise(T(d)), 'low', 2200), line(d, ((0, 620), (d, 900)), True), 1.1)*hump(T(d)/d, .4)
add('hot2-b', -19, mix((0, gl(.16, ((0, 620), (.7, 1500), (1, 1350)), (1, .2, .05), .012, .04)), (.24, blow(.16)), (.43, blow(.2))))
add('hot2-c', -19, mix(*[(s, a*spring(.2, f, f*1.7, (30, 18), .2, .07)) for s, f, a in ((0, 380, 1), (.15, 470, .9), (.29, 400, .85), (.42, 500, .75))]))
# 나무에 쿵: 쿵 찰방 / 딱콩 / 뽀잉 튕겨 나감
add('bump2-a', -18, mix((0, bar(240, .3, .06, .45, 1.1)), (0, bar(410, .16, .03, .35, .6)), (.09, .55*bubble(320, .12, 1.8)), (.17, .4*bubble(520, .08, 1.7)), (.23, .3*bubble(700, .06, 1.6))))
add('bump2-b', -18, mix((0, bar(620, .1, .018, .5, .8)), (0, block(1050, .01, .6)), (.075, bar(262, .35, .075, .4, 1.1)), (.075, bar(440, .2, .035, .3, .4))))
add('bump2-c', -18, mix((0, .8*bar(290, .2, .04, .4)), (.015, dec(gl(.34, ((0, 210), (.2, 480), (.45, 400), (.7, 450), (1, 430)), (1, .45, .2, .08), .008, .06), .14, .08))))
# 눈부심: 삐융 반짝 / 빠밤 반짝반짝 / 띠로롱띠로롱
add('flash2-a', -18, room(mix((0, .9*gl(.13, ((0, 420), (1, 2100)), (1, .25, .08), .008, .03)), *[(.12+.05*i, .5*bubble(f, .06, 1.35)) for i, f in enumerate((1500, 1800, 1600, 2000, 1750))]), .14, .22))
add('flash2-b', -18, room(mix((0, chew(79, .07, .8, .15, .04)), *[(.095, chew(m, .26, v, .15, .06)) for m, v in ((84, .9), (88, .5), (79, .45))], *[(.16+.06*i, .3*gum(m, 1, .16, .04)) for i, m in enumerate((96, 91, 96, 91, 96))]), .14, .22))
add('flash2-c', -18, room(mix(*[(.045*i, (.85-.05*i)*gum(m, 1, .22, .06)) for i, m in enumerate((96, 91, 98, 93, 100, 95, 103, 98))]), .18, .28))
for k in ONE:
    if k not in old and k[-2] == '-': P[k] = ONE[k]
meta = json.load(open(R+'make4/meta.json'))
for k, y in P.items():
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a','2',f'{R}make4/page/snd/{k}.mp3'], input=np.concatenate([y, np.zeros(int(.05*SR))]).astype(np.float32).tobytes(), check=True)
    v = np.array([np.sqrt((x**2).mean()) for x in np.array_split(y, 36)]); v /= v.max(); meta[k] = {'d': round(len(y)/SR, 1), 'e': [int(10+90*x**.6) for x in v]}
json.dump(meta, open(R+'make4/meta.json', 'w'))
for k in ONE:
    if k in old or k[-1] in '23': continue
    y = ONE[k]; S = np.abs(np.fft.rfft(y))**2; f = np.fft.rfftfreq(len(y), 1/SR); r = np.sqrt(np.convolve(y**2, np.ones(882)/882, 'same')); print(f'^{k:9}{len(y)/SR:5.2f}s {w.g.s1.loud(y):6.1f} 최대{np.abs(y).max():.2f} 중심{int((S*f).sum()/S.sum()):5}Hz 저음{100*S[f<200].sum()/S.sum():3.0f}% 가장 큰 때 {np.argmax(r)/SR:.2f}s')
print('^미리듣기', len(P))
