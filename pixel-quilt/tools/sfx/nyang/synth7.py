# 말판 3차: 왕관(나팔 음색 + 1·2번처럼 굴러가는 느낌), 왕좌(마지막 팡파르는 한 번만)
import importlib.util, json, subprocess, numpy as np
R = '/home/claude/sfx/'
sp = importlib.util.spec_from_file_location('s6', R+'scripts/synth6.py'); w = importlib.util.module_from_spec(sp); sp.loader.exec_module(w)
SR, T, osc, mix, bar, bell, bubble, room, C, fade, brass, drumhit, spring, soften, hump, seq, add, ONE, toot = (getattr(w, k) for k in 'SR T osc mix bar bell bubble room C fade brass drumhit spring soften hump seq add ONE toot'.split())
w.q.seed(91); old = set(ONE); P = {}
B = lambda m, a, d=.8, k=.2: a*soften(bell(C(m), d, k), .003)
X = lambda m, a, k=.1: a*bar(C(m), .5, k, .12)
LV = (-20, -19, -17.5)
# 1: 둥근 나팔 뒤로 종이 또로롱   2: 하나씩 음이 늘어남(빰, 빠밤, 빠라라밤)   3: 거품에 가까운 나팔 + 실로폰
A = [[(0, 72)], [(0, 76)], [(0, 79), (.075, 84), (.15, 88), (.225, 91)]]
for i, ns in enumerate(A): add(f'crown3-a{i+1}', LV[i], room(mix(*[(s, toot(m, .14, .8, .07, .75)) for s, m in ns], *[(s+.03, B(m+12, .35)) for s, m in ns], (ns[-1][0]+.1, B(ns[-1][1]+19, .16))), .14, .25))
A = [[(0, 72)], [(0, 72), (.09, 76)], [(0, 72), (.08, 76), (.16, 79), (.25, 84)]]
for i, ns in enumerate(A): add(f'crown3-b{i+1}', LV[i], room(mix(*[(s, toot(m, .1 if j < len(ns)-1 else .2, .8, .05 if j < len(ns)-1 else .1, .95)) for j, (s, m) in enumerate(ns)], (ns[-1][0], X(ns[-1][1]+12, .4)), *([(.31+.05*k, B(m, .22)) for k, m in enumerate((91, 96, 100))] if i == 2 else [])), .13, .22))
A = [[(0, 72), (.06, 79)], [(0, 76), (.06, 84)], [(0, 79), (.06, 84), (.12, 88), (.18, 91), (.24, 96)]]
for i, ns in enumerate(A): add(f'crown3-c{i+1}', LV[i], room(mix(*[(s, toot(m, .09, .6, .05, .65)) for s, m in ns], *[(s, X(m, .5)) for s, m in ns], (0, .5*bubble(C(ns[0][1]-12), .07, 1.8))), .13, .22))
for c in 'abc': P['crown3-'+c] = seq(*[(.66*i, f'crown3-{c}{i+1}', 1) for i in range(3)])
u = .15
def body1(f): 
    mel = [(0, 67, 1), (1, 67, 1), (2, 67, 1), (3, 72, 3), (6, 77, 3), (9, 79, 2), (11, 77, 1)]; ch = [(3, (64, 67), 3), (6, (65, 69), 3), (9, (67, 71), 3)]
    return [(s*u, f(m, n*u, 1)) for s, m, n in mel]+[(s*u, f(m, n*u, .5)) for s, ms, n in ch for m in ms]+[(s*u, .4*drumhit(210, .07, .2, 1, .3)) for s in (3, 6, 9)]
def body2(g, var):
    run = [(72, 76, 79, 84), (77, 81, 84, 89), (79, 83, 86, 91)]+([(81, 84, 88, 93), (83, 86, 91, 95)] if var else []); low = (60, 65, 67, 69, 67); out = []
    for i, r in enumerate(run):
        r = (r[0], r[2], r[1], r[3]) if var else r
        out += [(g*(4*i+j), bar(C(m), .35, .09, .13, .85)) for j, m in enumerate(r)]+[(g*4*i, toot(low[i], .16, .5, .07)), (g*4*i, .28*drumhit(210, .06, .2, 1, .2))]
    return out, g*4*len(run)
def finale(e, hold, a=.55, br=1.05):  # 마지막은 딱 한 번
    n = int((hold+.2)*SR); sh = np.exp(-np.arange(n)/SR/(hold*.55)); out = []
    for m in (60, 67, 72, 76, 84): x = brass(C(m), hold, br, .08); out.append((e, a*x*sh[:len(x)]))
    return out+[(e, .6*drumhit(190, .1, .25, 1, .35))]+[(e+.05+.06*i, B(m, .24)) for i, m in enumerate((84, 88, 91, 96, 100, 103, 108))]
add('win3-a', -16.5, room(mix(*body1(lambda m, d, a: a*toot(m, d*.9, 1, .11)), *finale(12*u, 1.3)), .13, .3))
e = 12*u+.42; add('win3-b', -16.5, room(mix(*body1(lambda m, d, a: a*brass(C(m), d*.92, 1.1)), *[(12*u+.035*i, bar(C(m), .3, .08, .12, .6)) for i, m in enumerate((67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84, 86))], *finale(e, 1.5)), .13, .3))
b, e = body2(.1, 0); add('win3-c', -16.5, room(mix(*b, *[(e+.05*i, bar(C(m), .3, .08, .12, .7)) for i, m in enumerate((79, 83, 86, 91, 95))], *finale(e+.27, 1.4)), .13, .3))
b, e = body2(.085, 1); add('win3-d', -16.5, room(mix(*b, (e, .55*spring(.42, 260, 700, (24, 12), .2, .16)), *finale(e+.42, 1.3)), .13, .3))
for k in ONE:
    if k not in old and k[-2] == '-': P[k] = ONE[k]
meta = json.load(open(R+'make3/meta.json'))
for k, y in P.items():
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a','2',f'{R}make3/page/snd/{k}.mp3'], input=np.concatenate([y, np.zeros(int(.05*SR))]).astype(np.float32).tobytes(), check=True)
    v = np.array([np.sqrt((z**2).mean()) for z in np.array_split(y, 36)]); v /= v.max(); meta[k] = {'d': round(len(y)/SR, 1), 'e': [int(10+90*x**.6) for x in v]}
json.dump(meta, open(R+'make3/meta.json', 'w'))
for k in ONE:
    if k in old: continue
    y = ONE[k]; S = np.abs(np.fft.rfft(y))**2; f = np.fft.rfftfreq(len(y), 1/SR); print(f'%{k:11}{len(y)/SR:5.2f}s {w.q.g.s1.loud(y):6.1f} 최대{np.abs(y).max():.2f} 중심{int((S*f).sum()/S.sum()):5}Hz')
