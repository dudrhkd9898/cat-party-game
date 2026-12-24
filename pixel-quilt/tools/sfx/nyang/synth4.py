# 휙 2번(슈웅)을 더 강약 있게, 때리는 느낌으로. 잡음(파열음)은 여전히 없음: 음높이·세기의 '채찍질'로만
import importlib.util, json, subprocess, numpy as np
R = '/home/claude/sfx/'
sp = importlib.util.spec_from_file_location('s3', R+'scripts/synth3.py'); s3 = importlib.util.module_from_spec(sp); sp.loader.exec_module(s3); g = s3.g
SR, T, osc, seq, add, ONE, pi = (getattr(g, k) for k in 'SR T osc seq add ONE pi'.split())
def whip(p, d, peak, lo, hi, drop, rich, pw):
    # 느리고 작게 당겼다가(peak 까지) 확 치솟으며 가장 커지고, 뚝 떨어지며 묵직하게 끝남
    t = T(d); u = t/d; k = np.clip(u/peak, 0, 1); r = np.clip((u-peak)/(1-peak), 0, 1)
    f = p*np.where(u < peak, lo*(hi/lo)**(k**2.2), hi*(drop/hi)**(r**.55))
    a = np.where(u < peak, .06+.94*k**pw, np.exp(-r*4.2)); a *= np.minimum(t/.012, 1)*np.minimum((d-t)/.02, 1)
    b = rich*a  # 셀 때만 소리가 두꺼워짐
    ph = 2*pi*np.cumsum(f)/SR
    return a*(np.sin(ph) + .6*b*np.sin(2*ph) + .35*b*b*np.sin(3*ph) + .3*np.sin(ph*1.006))
SET = {'a': dict(d=.27, peak=.60, lo=330, hi=1050, drop=520, rich=.7, pw=2.2),   # 휘익: 채찍처럼
       'b': dict(d=.25, peak=.50, lo=300, hi=880, drop=230, rich=1.0, pw=2.6),   # 휘익 훅: 끝이 묵직하게 꽂힘
       'c': dict(d=.20, peak=.42, lo=420, hi=1150, drop=330, rich=1.0, pw=1.8)}  # 짧고 날카롭게
for ab, kw in SET.items():
    for i, p in enumerate((1, 1.12, .9)): add(f'swish3-{ab}{i+1}', 'fail', whip(p, **kw))
def demo(ab):  # 휙만 세 번, 그다음 약한 퍽·센 퍽을 붙여서
    lag = SET[ab]['d']*SET[ab]['peak']+.05
    return seq(*[(.45*i, f'swish3-{ab}{i+1}', 1) for i in range(3)], (1.75, f'swish3-{ab}1', 1), (1.75+lag, 'soft1', 1), (2.45, f'swish3-{ab}2', 1), (2.45+lag, 'hard1', 1))
P = {f'swish3-{ab}': demo(ab) for ab in 'abc'}
meta = json.load(open(R+'make2/meta.json'))
for k, y in P.items():
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a','2',f'{R}make2/page/snd/{k}.mp3'], input=np.concatenate([y, np.zeros(int(.05*SR))]).astype(np.float32).tobytes(), check=True)
    e = np.array([np.sqrt((q**2).mean()) for q in np.array_split(y, 40)]); e /= e.max(); meta[k] = {'d': round(len(y)/SR, 1), 'e': [int(10+90*v**.6) for v in e]}
json.dump(meta, open(R+'make2/meta.json', 'w'))
def curve(y): e = np.array([np.sqrt((q**2).mean()) for q in np.array_split(y, 10)]); return ' '.join(f'{int(100*v/e.max()):3}' for v in e)
for k in ('swish2-b1','swish3-a1','swish3-b1','swish3-c1'): y = ONE[k]; print(f'{k} {len(y)/SR:.2f}s 크기{g.s1.loud(y):6.1f} 최대{np.abs(y).max():.2f} 세기흐름 {curve(y)}')
