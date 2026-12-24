# 왕관 6차: 5차의 3번(빠라밤)·4번(빰 또로롱)을 통통·말랑·쫀득하게. 각 3가지
import importlib.util, json, subprocess, numpy as np
R = '/home/claude/sfx/'
sp = importlib.util.spec_from_file_location('s9', R+'scripts/synth9.py'); a = importlib.util.module_from_spec(sp); sp.loader.exec_module(a)
SR, mix, bar, bell, room, C, soften, seq, add, ONE, T, pi, fade = (getattr(a, k) for k in 'SR mix bar bell room C soften seq add ONE T pi fade'.split()); osc = a.g.osc; bubble = a.g.bubble; B = a.B
def chew(m, d, v=1, bend=.2, wob=.07):
    # 쫀득한 나팔: 아래에서 늘어났다가 튕겨 올라와 살짝 출렁이고, 입을 벌렸다 오므리듯 밝아졌다 둥글어짐
    t = T(d+.06); s = np.maximum(t-.035, 0); f = C(m)*(1-bend*np.exp(-t/.022)+wob*np.sin(2*pi*12*s)*np.exp(-s/.07)); ph = 2*pi*np.cumsum(f)/SR
    w = .18+.95*np.exp(-((t-.045)/.05)**2); e = np.minimum(t/.01, 1)*np.exp(-np.maximum(t-d*.45, 0)/(d*.28))
    x = sum(np.sin(k*ph)*np.exp(-(k-1)/(3*w))*(1.2 if k in (2, 3) else 1) for k in range(1, 11))*.3
    return v*fade((x+.32*np.sin(ph)+.18*np.sin(ph/2)*np.exp(-t/.05))*e, .003, .03)
def gum(m, v=1, d=.2, k=.055):  # 말랑한 실로폰: 막대 + 튕기는 젤리
    t = T(d); f = C(m)*(1-.13*np.exp(-t/.012)); return mix((0, v*.7*bar(C(m), d, k, .1)), (0, v*.6*osc(f, (1, .15))*np.minimum(t/.004, 1)*np.exp(-t/(k*.8))*np.minimum((d-t)/.02, 1)))
chord = lambda s, d, v=.42: [(s, chew(79, d, v)), (s, chew(76, d, v*.9))]
ball = lambda s0, gap, r, n: [s0+sum(gap*r**j for j in range(i)) for i in range(n)]   # 공이 튀는 간격(점점 빨라짐)
def one(m, lv, name): add(name, lv, room(mix((0, chew(m, .19)), (0, .22*B(m+12, 1))), .09, .16))
one(72, -20, 'chewy1'); one(76, -19, 'chewy2')
E = {
 'a': [(0, chew(76, .085, .8)), (.105, chew(79, .085, .88)), (.21, chew(84, .24, 1, .2, .09))]+chord(.21, .22)+[(.21, B(96, .24))],
 'b': [(0, chew(76, .085, .8)), (.105, chew(79, .085, .88)), (.21, chew(84, .2))]+chord(.21, .18)+[(s, gum(m, v)) for s, m, v in zip(ball(.43, .12, .68, 4), (91, 88, 91, 96), (.75, .55, .42, .34))],
 'd': [(0, chew(79, .18))]+[(0, chew(76, .17, .42)), (0, chew(72, .17, .4))]+[(.13+.068*i, gum(m, .8)) for i, m in enumerate((84, 88, 91, 96))]+[(.335, B(96, .16))],
 'e': [(0, chew(79, .18))]+[(0, chew(76, .17, .42)), (0, chew(72, .17, .4))]+[(s, gum(m, v)) for s, m, v in zip(ball(.17, .15, .72, 6), (84, 88, 91, 96, 100, 103), (1, .9, .8, .7, .6, .5))]}
E['c'] = E['a'][:]; E['f'] = E['d'][:]
meta = json.load(open(R+'make3/meta.json'))
for c in 'abcdef':
    k = 'crown6-'+c; add(k+'3', -17.5, room(mix(*E[c]), .09, .18)); n1, n2 = ('chewy1', 'chewy2') if c in 'cf' else ('crown-c1', 'crown-c2'); y = seq((0, n1, 1), (.66, n2, 1), (1.32, k+'3', 1))
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a','2',f'{R}make3/page/snd/{k}.mp3'], input=np.concatenate([y, np.zeros(int(.05*SR))]).astype(np.float32).tobytes(), check=True)
    v = np.array([np.sqrt((x**2).mean()) for x in np.array_split(y, 36)]); v /= v.max(); meta[k] = {'d': round(len(y)/SR, 1), 'e': [int(10+90*x**.6) for x in v]}
    print('&&', k, f"{len(ONE[k+'3'])/SR:.2f}s 최대 {np.abs(y).max():.2f}")
json.dump(meta, open(R+'make3/meta.json', 'w'))
