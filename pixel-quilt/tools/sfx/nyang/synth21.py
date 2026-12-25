# 강아지 소리 4자리 x 3 (2026-12-25). 말소리 아님: 튜바·콧방울·용수철·고무. 노트북 스피커에서도 들리게 200~900Hz 배음을 넣음. 고른 것: snore-a, wake-a, growl-a, stomp-b
import importlib.util, json, os, sys, numpy as np, subprocess
from scipy.io import wavfile
R='/home/claude/sfx/'; O=R+'make9/'
sp=importlib.util.spec_from_file_location('s18',R+'scripts/synth18.py'); L=importlib.util.module_from_spec(sp); _o=sys.stdout; sys.stdout=open(os.devnull,'w'); sp.loader.exec_module(L); sys.stdout=_o
SR,T,osc,C,pi,mix,bar,g,aw=(getattr(L,k) for k in 'SR T osc C pi mix bar g aw'.split()); filt=g.filt; room=g.room
cur=lambda t,ks:np.exp(np.interp(t,[k[0] for k in ks],np.log([k[1] for k in ks])))
def smooth(x,ms=18): n=int(ms/1000*SR); w=np.hanning(n); return np.convolve(np.pad(x,(n//2,n-n//2-1),'edge'),w/w.sum(),'valid')[:len(x)]
E=lambda t,ks:smooth(np.interp(t,[k[0] for k in ks],[k[1] for k in ks]),14)
def horn(d,f,a,rr=0,dep=0,h=(1,.8,.62,.42,.28,.18,.1,.06),lo=1500):  # 둥근 저음 나팔. rr·dep = 드르르 떨리는 빠르기와 깊이
    t=T(d); r=1-dep*(.5+.5*np.cos(2*pi*np.cumsum(np.full(len(t),rr) if np.isscalar(rr) else np.interp(t,*zip(*rr)))/SR)); return filt(osc(smooth(cur(t,f)),h),'low',lo)*E(t,a)*r
def balloon(d,f,a,w=6,dep=.03): t=T(d); return osc(smooth(cur(t,f))*(1+dep*np.sin(2*pi*w*t)),(1,.4,.16,.05))*E(t,a)
def ppok(f=520,d=.11): t=T(d); return osc(f*(1-.55*np.exp(-t/.012)),(1,.35,.1))*np.minimum(t/.003,1)*np.exp(-t/.028)
def boing(f,d=.4,up=.3): t=T(d); return osc(f*(1+up*t/d)*(1+.12*np.sin(2*pi*(17-9*t/d)*t)*np.exp(-t/.16)),(1,.34,.2,.08))*np.minimum(t/.006,1)*np.exp(-t/(d*.35))
def thud(f0=170,f1=62,d=.5,k=1): t=T(d); f=f1+(f0-f1)*np.exp(-t/.05); return osc(f,(1,.75,.5,.3,.16))*np.minimum(t/.004,1)*np.exp(-t/(.13*k))
def squish(f0,f1,d): t=T(d); return osc(f0*(f1/f0)**(t/d)*(1+.05*np.sin(2*pi*30*t)),(1,.5,.25,.1))*np.sin(pi*np.clip(t/d,0,1))**.8
S={
'snore-a':lambda:mix((0,horn(.85,[(0,98),(.6,132),(.85,120)],[(0,0),(.12,.5),(.6,1),(.8,.5),(.85,0)],23,.85)),(.98,.6*balloon(.74,[(0,300),(.15,350),(.74,185)],[(0,0),(.1,1),(.45,.6),(.74,0)],5,.02))),
'snore-b':lambda:mix((0,.95*balloon(.9,[(0,150),(.85,400),(.9,405)],[(0,0),(.15,.6),(.8,1),(.9,.7)],9,.045)),(.9,.85*balloon(.82,[(0,405),(.2,330),(.82,125)],[(0,.7),(.1,1),(.5,.6),(.82,0)],7,.06))),
'snore-c':lambda:mix((0,horn(.42,[(0,110),(.42,104)],[(0,0),(.05,1),(.3,.7),(.42,0)],15,.6)),(.44,.9*horn(.42,[(0,131),(.42,124)],[(0,0),(.05,1),(.3,.7),(.42,0)],15,.6)),(1.0,.42*balloon(.72,[(0,660),(.25,790),(.72,520)],[(0,0),(.12,1),(.5,.6),(.72,0)],6,.02))),
'wake-a':lambda:mix((0,ppok(560)),(.2,.9*horn(.5,[(0,165),(.2,150),(.5,262)],[(0,0),(.06,.8),(.36,1),(.5,0)]))),
'wake-b':lambda:mix((0,ppok(560)),(.16,.8*bar(C(64),.3,.09,.3)),(.27,.85*bar(C(69),.3,.1,.3)),(.38,.75*boing(C(57),.45,.5))),
'wake-c':lambda:mix((0,boing(180,.34,.2)),(.24,.95*boing(270,.5,.55))),
'growl-a':lambda:horn(.85,[(0,118),(.3,138),(.6,120),(.85,98)],[(0,0),(.1,.8),(.35,1),(.65,.8),(.85,0)],27,.8),
'growl-b':lambda:mix((0,horn(.24,[(0,131),(.24,123)],[(0,0),(.03,1),(.15,.7),(.24,0)],24,.4)),(.25,.95*horn(.24,[(0,117),(.24,110)],[(0,0),(.03,1),(.15,.7),(.24,0)],24,.4)),(.5,horn(.4,[(0,104),(.4,87)],[(0,0),(.04,1),(.25,.7),(.4,0)],24,.6))),
'growl-c':lambda:mix(*[(.075*i,(.6+.4*np.sin(pi*(i+1)/11))*ppok(210+45*np.sin(i*.9),.12)) for i in range(10)]),
'stomp-a':lambda:mix((0,thud()),(.09,.35*squish(260,120,.2))),
'stomp-b':lambda:mix((0,thud(185,70,.45)),(.13,.5*boing(150,.5,-.25))),
'stomp-c':lambda:mix((0,thud(160,58,.55,1.2)),(.05,.3*squish(520,840,.09)),(.15,.22*squish(780,430,.13)))}
LV={'snore':-25,'wake':-19,'growl':-21,'stomp':-15.5}
for k,f in S.items():
    x=room(f(),.07,.12); g.s1.TARGET['_']=LV[k.split('-')[0]]; y=g.s1.finish(x,'_'); wavfile.write(f'{O}one/dog-{k}.wav',SR,(y*32767).astype(np.int16)); X=np.abs(np.fft.rfft(y))**2; f=np.fft.rfftfreq(len(y),1/SR); print(f'{k:9}{len(y)/SR:5.2f}s 최대{np.abs(y).max():.2f} A{aw(y):6.1f} 200Hz위 {100*X[f>200].sum()/X.sum():3.0f}% 끝 {np.abs(y[-60:]).max():.3f}')
