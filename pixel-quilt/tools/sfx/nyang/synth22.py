# 새 미니게임 소리 8자리 x 3 (2026-12-25 저녁). 물방울·고무·나무·장난감 나팔. 잡음(파열음, 바람)은 쓰지 않음. 고른 것: chop-a, turn-a, pole-a, repel-a, pop-c, stir-a, gull-b, siz-c
import numpy as np
src=open('/home/claude/sfx/scripts/dog1.py').read(); exec(src[:src.index("\nS={")].replace('make9/','make10/'))
G=np.random.default_rng(1225)
def wood(f,k=1,d=.16): t=T(d); return osc(f*(1+.25*np.exp(-t/.006)),(1,.45,.12))*np.minimum(t/.0015,1)*np.exp(-t/(.03*k))+.7*osc(f*.42,(1,.5,.2))*np.minimum(t/.003,1)*np.exp(-t/(.045*k))
def drop(f,d=.07,up=.7): t=T(d); return osc(f*(1+up*(t/d)**1.5),(1,.18))*np.minimum(t/.003,1)*np.exp(-t/(d*.33))
def rain(n,span,lo,hi,a=.5,d=(.04,.09)): return mix(*[(float(s),a*G.uniform(.4,1)*(1-.6*s/span)*drop(G.uniform(lo,hi),G.uniform(*d))) for s in np.sort(G.uniform(0,span,n))])
def glug(f0,f1,d=.24,w=.05): t=T(d); return osc(f0*(f1/f0)**(t/d)*(1+w*np.sin(2*pi*14*t)),(1,.5,.22,.08))*np.sin(pi*np.clip(t/d,0,1)**.7)**1.2
def call(p,d,h=(1,.75,.55,.35,.2,.1),lo=3600): t=T(d); return filt(osc(smooth(cur(t,p),8)*(1+.02*np.sin(2*pi*28*t)),h),'low',lo)*E(t,[(0,0),(.02,1),(d*.7,.8),(d,0)])
def sizzle(rate,lo,hi,a,D=8.0,d=(.02,.05),slow=.5):
    N=int(D*SR); y=np.zeros(N)
    for _ in range(int(rate*D)):
        s=G.uniform(0,D); k=1+slow*np.sin(2*pi*3*s/D+1.3)*np.cos(2*pi*5*s/D); x=a*k*G.uniform(.2,1)**1.5*drop(G.uniform(lo,hi),G.uniform(*d),.35); i=int(s*SR); np.add.at(y,(i+np.arange(len(x)))%N,x)
    return y
S={}
for i,r in ((1,1),(2,1.1)):
    S|={f'chop-a{i}':lambda r=r:wood(430*r),f'chop-b{i}':lambda r=r:mix((0,.8*ppok(300*r,.13)),(0,.5*thud(200*r,120*r,.16,.4))),f'chop-c{i}':lambda i=i:mix((0,bar(C(60 if i==1 else 64),.28,.07,.3)),(0,.4*wood(520,.7)))}
S|={'turn-a':lambda:mix((0,bar(C(76),.35,.1,.3)),(.13,bar(C(83),.5,.16,.3))),
'turn-b':lambda:mix((0,ppok(420)),(.09,.95*boing(290,.55,.75))),
'turn-c':lambda:horn(.42,[(0,262),(.14,262),(.42,440)],[(0,0),(.03,1),(.13,.5),(.18,1),(.34,.8),(.42,0)],lo=2200),
'pole-a':lambda:mix((0,.6*wood(980,.5,.08)),(.055,wood(560,.8,.14))),
'pole-b':lambda:mix((0,.9*squish(300,680,.13)),(.11,.8*ppok(640,.09))),
'pole-c':lambda:mix((0,.7*wood(700,.5,.08)),(.05,.9*bar(C(74),.32,.09,.3))),
'repel-a':lambda:horn(.5,[(0,120),(.12,230),(.5,150)],[(0,0),(.03,1),(.2,.8),(.5,0)],17,.35,lo=1300),
'repel-b':lambda:mix((0,.7*thud(210,110,.2,.6)),(.02,boing(200,.55,.7))),
'repel-c':lambda:mix((0,balloon(.4,[(0,190),(.1,420),(.4,270)],[(0,0),(.03,1),(.2,.7),(.4,0)],19,.07)),(0,.6*thud(180,90,.2,.6)))}
for i in (1,2,3):
    r=(1,1.12,.9)[i-1]
    S|={f'pop-a{i}':lambda r=r:mix((0,ppok(400*r,.13)),(.05,.8*rain(9,.22,420*r,1100*r))),f'pop-b{i}':lambda r=r:mix((0,.9*squish(240*r,560*r,.09)),(.08,ppok(620*r,.1)),(.13,.55*rain(5,.2,600*r,1300*r))),f'pop-c{i}':lambda r=r:mix((0,squish(520*r,170*r,.17)),(.02,.6*thud(230*r,120*r,.18,.5)),(.08,.6*rain(8,.24,350*r,800*r)))}
    S|={f'stir-a{i}':lambda r=r:mix((0,glug(170*r,330*r)),(.12,.45*glug(260*r,430*r,.14))),f'stir-b{i}':lambda r=r:mix((0,.7*glug(300*r,220*r,.16)),(.04,.8*rain(4,.13,480*r,900*r))),f'stir-c{i}':lambda r=r:mix((0,.85*balloon(.24,[(0,260*r),(.12,370*r),(.24,250*r)],[(0,0),(.08,1),(.24,0)],13,.05)),(.17,.55*drop(620*r,.08)))}
cry={'a':lambda q:call([(0,620*q),(.05,980*q),(.15,600*q)],.16),'b':lambda q:call([(0,760*q),(.04,1250*q),(.11,900*q)],.12,(1,.3,.12),4200),'c':lambda q:call([(0,430*q),(.08,700*q),(.2,470*q)],.21,(1,.9,.8,.6,.4,.25),2600)}
for k,f in cry.items():
    s={'a':.21,'b':.17,'c':.27}[k]
    S|={f'gull-{k}1':lambda f=f,s=s:mix((0,f(1)),(s,.85*f(.94))),f'gull-{k}2':lambda f=f,s=s:mix((0,f(1.05)),(s*.85,f(1.12)),(s*1.7,f(1.2)))}
S|={'siz-a':lambda:sizzle(46,1100,2300,.5),'siz-b':lambda:sizzle(26,520,1100,.6,d=(.035,.08)),'siz-c':lambda:sizzle(14,900,1900,.5)+sizzle(3,420,640,.9,d=(.05,.08))}
LV=dict(chop=-24,turn=-17,pole=-23,repel=-20,pop=-20,stir=-24,gull=-21)
for k,f in S.items():
    s=k.split('-')[0]; x=f()
    if s=='siz': y=x*10**((-33-aw(x))/20)            # 깔리는 소리: 끝과 처음이 이어지게 다듬지 않음
    else: x=room(x,.06,.1); g.s1.TARGET['_']=LV[s]; y=g.s1.finish(x,'_')
    wavfile.write(f'{O}one/{k}.wav',SR,(np.clip(y,-1,1)*32767).astype(np.int16)); X=np.abs(np.fft.rfft(y))**2; fr=np.fft.rfftfreq(len(y),1/SR); print(f'{k:9}{len(y)/SR:5.2f}s 최대{np.abs(y).max():.2f} A{aw(y):6.1f} 200Hz위 {100*X[fr>200].sum()/X.sum():3.0f}%')
