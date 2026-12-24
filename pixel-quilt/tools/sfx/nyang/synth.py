# 냥봉섬 효과음 1단계: 느낌 3가지 x 6자리. 전부 코드로 만든 소리(외부 녹음 없음).
import os, sys, numpy as np
from scipy.signal import butter, sosfilt, lfilter
from scipy.io import wavfile
SR = 44100
rng = np.random.default_rng(7)
def T(d): return np.arange(int(SR * d)) / SR
def osc(f, harm=(1,)):
    ph = 2 * np.pi * np.cumsum(f) / SR
    return sum(a * np.sin((i + 1) * ph) for i, a in enumerate(harm))
def glide(t, a, b, tau): return b + (a - b) * np.exp(-t / tau)
def env(t, att, dec): return np.minimum(t / att, 1) * np.exp(-np.maximum(t - att, 0) / dec)
def filt(x, kind, f, o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x)
def noise(t): return rng.standard_normal(len(t))
def mix(*parts):  # (시작초, 소리)
    n = max(int(s * SR) + len(x) for s, x in parts); y = np.zeros(n)
    for s, x in parts:
        x = x.copy(); k = min(int(.012*SR), len(x)//4); x[-k:] *= np.linspace(1, 0, k)  # 끝 '틱' 방지
        i = int(s * SR); y[i:i + len(x)] += x
    return y
def room(x, amt=.12, d=.12):  # 작은 방 울림
    n = int(SR * d); h = rng.standard_normal(n) * np.exp(-np.arange(n) / (n / 4)); h = filt(h, 'low', 3500); h /= np.sqrt((h ** 2).sum())
    return np.concatenate([x, np.zeros(n)]) + amt * np.convolve(np.concatenate([x, np.zeros(1)]), h)
def bubble(f, d=.09, up=1.9, a=1.0):  # 물방울 하나: 음이 휙 올라가며 사라짐
    t = T(d); fr = f * (1 + (up - 1) * (t / d) ** 1.4)
    return a * osc(fr, (1, .12)) * env(t, .003, d / 3.2) * np.minimum((d - t) / .008, 1)
def bar(f, d=.35, dec=.09, hard=.3, a=1.0):  # 마림바, 나무 막대
    t = T(d)
    y = np.sin(2*np.pi*f*t) * np.exp(-t/dec) + hard*np.sin(2*np.pi*f*3.93*t)*np.exp(-t/(dec*.28)) + hard*.35*np.sin(2*np.pi*f*9.2*t)*np.exp(-t/(dec*.1))
    return a * y * np.minimum(t/.0012, 1)
def block(f, dec=.022, a=1.0, d=.14):  # 나무토막
    t = T(d)
    y = np.sin(2*np.pi*f*t)*np.exp(-t/dec) + .5*np.sin(2*np.pi*f*1.52*t)*np.exp(-t/(dec*.6)) + .25*np.sin(2*np.pi*f*2.71*t)*np.exp(-t/(dec*.4))
    k = filt(noise(t), 'band', (900, 4200)) * np.exp(-t/.003) * .35
    return a * (y + k) * np.minimum(t/.0008, 1)
def bell(f, d=.8, dec=.22, a=1.0):  # 장난감 종
    t = T(d)
    return a * np.minimum(t/.0015, 1) * (np.sin(2*np.pi*f*t)*np.exp(-t/dec) + .28*np.sin(2*np.pi*f*2.76*t)*np.exp(-t/(dec*.4)) + .1*np.sin(2*np.pi*f*5.4*t)*np.exp(-t/(dec*.15)))
def boing(d, f0, f1, rate=(24, 11), depth=.32, dec=.16, harm=(1,.55,.4,.25,.16,.1)):  # 용수철
    t = T(d); r = np.linspace(*rate, len(t)); vib = np.sin(2*np.pi*np.cumsum(r)/SR)
    f = (f0 + (f1-f0)*(1-np.exp(-t/(d*.35)))) * (1 + depth*vib*np.exp(-t/(d*.55)))
    x = osc(f, harm); w = .5 + .5*vib
    return (filt(x, 'low', 900)*(1-w*.6) + filt(x, 'band', (700, 2600))*w*1.3) * env(t, .004, dec)
def splash(d, lo, hi, dec, a=1.0):
    t = T(d); n = noise(t)
    return a * (filt(n, 'band', (lo, hi)) * env(t, .008, dec) + .5*filt(n, 'low', lo*1.2) * env(t, .004, dec*.4))
C = lambda m: 440 * 2 ** ((m - 69) / 12)

def jelly():
    t = T(.34); wob = 1 + .16*np.sin(2*np.pi*15*(t-.09))*np.exp(-(t-.09)/.075)*(t > .09)
    jump = osc((250 + 420*(1-np.exp(-t/.05)))*wob, (1, .22, .05)) * env(t, .006, .095)
    t = T(.16)
    land = osc(glide(t, 340, 150, .022), (1, .45, .15)) * env(t, .003, .034) + .5*filt(noise(t), 'band', (250, 1300))*env(t, .004, .022)
    tap = bubble(560, .07, 1.8)
    t = T(.2)
    hit = osc(glide(t, 1050, 260, .02)*(1+.12*np.sin(2*np.pi*22*t)), (1, .4, .15))*env(t, .001, .045) + .55*filt(noise(t), 'band', (500, 2600))*env(t, .001, .012)
    parts = [(0, 1.1*bubble(210, .15, 2.6)), (.02, splash(.35, 500, 2200, .07, .35))]
    for i in range(9): parts.append((.13 + .045*i + rng.uniform(0, .02), bubble(rng.uniform(420, 1050), rng.uniform(.05, .09), 1.7, .55*.86**i)))
    spl = mix(*parts)
    get = mix(*[(.065*i, bubble(C(m)*.96, .2, 1.05, .8) + .35*bell(C(m), .35, .09)[:int(.2*SR)]) for i, m in enumerate((79, 84, 88, 91))])
    return dict(jump=jump, land=land, tap=tap, hit=hit, splash=room(spl, .1), get=room(get, .18, .25))

def wood():
    jump = mix((0, bar(C(74), .3, .06, .3, .75)), (.06, bar(C(81), .35, .085, .28)))
    land = mix((0, bar(C(64), .16, .03, .35)), (0, block(520, .012, .5)))
    tap = block(1150, .012, d=.07)
    hit = mix((0, block(980, .016, 1.0)), (.075, bar(C(62), .25, .05, .5, .9)), (.075, block(620, .02, .5)))
    spl = mix(*[(.038*i, bar(C(m), .2, .045, .3, .6)) for i, m in enumerate((88, 86, 83, 81, 79, 76, 74))], (.29, 1.2*bubble(190, .16, 2.5)), (.29, bar(C(50), .3, .07, .3, .9)), (.42, bubble(620, .07, 1.7, .5)), (.5, bubble(840, .06, 1.7, .35)))
    get = mix(*[(.07*i, bell(C(m), .7, .16 if i < 3 else .28, .8)) for i, m in enumerate((84, 88, 91, 96))])
    return dict(jump=jump, land=land, tap=tap, hit=hit, splash=room(spl, .1), get=room(get, .12, .2))

def toon():
    jump = boing(.48, 215, 430)
    t = T(.2)
    land = osc(glide(t, 620, 170, .03)*(1+.1*np.sin(2*np.pi*30*t)), (1, .5, .33, .2))*env(t, .003, .04) + .4*filt(noise(t), 'low', 700)*env(t, .002, .02)
    t = T(.09); tap = filt(osc(700*(1+1.3*(t/.09)**.8), (1, .1, .33, .05, .15)), 'low', 5000)*env(t, .003, .028)
    t = T(.09); smack = filt(noise(t), 'band', (700, 5000))*env(t, .001, .013) + 1.1*osc(glide(t, 420, 130, .015), (1, .4))*env(t, .001, .03)
    hit = mix((0, smack), (.05, .8*boing(.36, 260, 620, (30, 16), .28, .1)))
    t = T(.2); wh = osc(1500*np.exp(-t/.17)*(1+.02*np.sin(2*np.pi*28*t)), (1, .12, .06))*np.minimum(t/.015, 1)*np.minimum((.2-t)/.012, 1)*.45
    parts = [(0, wh), (.2, splash(.6, 450, 4200, .13, .8)), (.2, 1.2*bubble(130, .16, 2.4)), (.27, splash(.4, 900, 6000, .09, .35))]
    for i in range(7): parts.append((.36 + .055*i + rng.uniform(0, .025), bubble(rng.uniform(350, 900), .075, 1.9, .5*.85**i)))
    spl = mix(*parts)
    run = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96]
    get = mix(*[(.028*i, bar(C(m), .4, .11, .15, .5)) for i, m in enumerate(run)], *[(.31 + .05*i, bell(C(m), .6, .16, .55*.85**i)) for i, m in enumerate((96, 103, 100, 108))])
    return dict(jump=jump, land=land, tap=tap, hit=hit, splash=room(spl, .1), get=room(get, .15, .25))

def aweight(x):
    f = np.fft.rfftfreq(len(x), 1/SR); f2 = f**2
    w = 12194**2*f2**2/((f2+20.6**2)*np.sqrt((f2+107.7**2)*(f2+737.9**2))*(f2+12194**2)+1e-9)*1.2589
    return np.fft.irfft(np.fft.rfft(x)*w, len(x))
def loud(x):  # 귀에 들리는 크기: A보정, 40ms 최대
    p = np.concatenate([x, np.zeros(SR//10)]); e = np.convolve(aweight(p)**2, np.ones(int(.04*SR))/int(.04*SR), 'same')
    return 10*np.log10(e.max()+1e-12)
TARGET = dict(jump=-19, land=-22, tap=-23, hit=-17, splash=-17, get=-18)
def finish(x, slot):
    x = filt(x, 'high', 70)
    th = np.abs(x).max()*10**(-50/20); idx = np.where(np.abs(x) > th)[0]; x = x[max(0, idx[0]-20):idx[-1]+1].copy()
    k = min(int(.015*SR), len(x)//4); x[-k:] *= np.linspace(1, 0, k)
    x *= 10**((TARGET[slot]-loud(x))/20)
    pk = np.abs(x).max()
    if pk > .89: x = np.tanh(x/pk*1.2)/np.tanh(1.2)*.89
    return x
if __name__ == '__main__':
    out = sys.argv[1]
    for st, fn in (('jelly', jelly), ('wood', wood), ('toon', toon)):
        for slot, x in fn().items():
            y = finish(x, slot); wavfile.write(f'{out}/{st}-{slot}.wav', SR, (y*32767).astype(np.int16))
            S = np.abs(np.fft.rfft(y)); f = np.fft.rfftfreq(len(y), 1/SR)
            print(f'{st:6}{slot:7} {len(y)/SR:.2f}s 크기 {loud(y):6.1f} 최대 {np.abs(y).max():.2f} 중심 {int((S**2*f).sum()/(S**2).sum())}Hz 200Hz아래 {100*(S[f<200]**2).sum()/(S**2).sum():.0f}%')
