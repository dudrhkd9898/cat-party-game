# 진짜 말로 읽는 줄(lines.js 의 REAL)만 만듦. 목소리 다시 만들기: 줄마다 여러 번 만들어 가장 잘 알아듣는 것을 고르고(SenseVoice 로 받아써 확인), 낮은 울림을 줄이고 자음을 또렷하게 한 뒤 한 파일로 이음
import sys, os, json, subprocess, re, numpy as np, soundfile as sf, hashlib, difflib
os.chdir('/home/claude/tts'); sys.path.insert(0,'.'); out=os.dup(1); os.dup2(os.open('/dev/null',os.O_WRONLY),2)
from gen import say, hear
J=json.loads(subprocess.run(['node','--input-type=module','-e',"import {L,spoken,REAL} from '/home/claude/ch1/co/js/lines.js'; const o={}; for(const k in L) if(REAL(k)) o[k]=[L[k][0],spoken(k)]; console.log(JSON.stringify(o))"],capture_output=True,text=True).stdout)
OLD=json.load(open('v/cache.json')); QUICK='-q' in sys.argv      # -q = 예전에 만든 줄(v/)은 그대로 씀(녹음 파일이 오기 전까지의 임시 목소리)
CAST={'치':(1,.86,1.17),'섬':(8,.92,.97),'길':(3,.95,1.06)}; SR=44100; os.makedirs('w',exist_ok=True)
SLOW={'d0':.84,'d0s':.66,'d0p':.74,'d1':.72,'d2':.72,'d3':.72}; EQ='equalizer=f=220:t=q:w=1:g=-3,equalizer=f=3200:t=q:w=0.9:g=3,alimiter=limit=0.95'
norm=lambda s:re.sub(r'[^가-힣0-9]','',s); DIG=dict(zip('하나 둘 셋 넷 다섯 여섯 일곱 여덟 아홉 열'.split(),'1 2 3 4 5 6 7 8 9 10'.split()))
def clean(x,short):
    a=np.abs(x); on=np.where(a>(.004 if short else .010))[0]; x=x[max(0,on[0]-int((.06 if short else .03)*SR)):on[-1]+int(.11*SR)].copy(); f=int(.013*SR); x[:f]*=np.linspace(0,1,f); x[-f:]*=np.linspace(1,0,f); r=np.sqrt((x[np.abs(x)>.02]**2).mean()); return np.clip(x*(.125/max(r,1e-4)),-.98,.98)
def pitch(x,k): n=int(len(x)/k); return np.interp(np.arange(n)*k,np.arange(len(x)),x)
def score(t,x):
    y=norm(hear(np.r_[np.zeros(int(.4*SR)),x,np.zeros(int(.4*SR))].astype('f4'),SR)); b=norm(t); return (1.0 if y==b or y==DIG.get(b) else difflib.SequenceMatcher(None,b,y).ratio()), y
def one(t,w,k):
    sid,sp,up=CAST[w]; b=norm(t); short=len(b)<=3; best=None
    tries=[(q,st,1) for q in ((t.rstrip('.!?,')+e) for e in ('.','!',',')) for st in (10,16,24)] if short else [(t,st,1-.04*i) for i,st in enumerate((10,12,14,16,20))]
    for q,st,v in tries:
        x,_=say(q,sid,sp*SLOW.get(k,.95 if short else 1)*v,steps=st); x=clean(pitch(np.array(x,'f8'),up),short); r,y=score(t,x); s=r-(abs(len(x)/SR-.28*len(b)-.25)*.10 if short else 0)
        if best is None or s>best[0]: best=(s,x,y,r)
        if r>=(1 if short else .97): 
            if not short or s>.93: break
    return best[1],best[2],best[3]
def make(k,w,t):
    if k!='d0p': return one(t,w,k)
    L=[];Y=[];R=[]
    for q in ('바다에','배가','가요'): x,y,r=one(q,w,k); L+=[x,np.zeros(int(.85*SR))]; Y.append(y); R.append(r)
    return np.concatenate(L[:-1]),' '.join(Y),min(R)
C=json.load(open('w/cache.json')) if os.path.exists('w/cache.json') else {}; tab,blob,bad={},b'',[]; n=0
for k,(w,t) in J.items():
    h=hashlib.md5(f'{w}|{t}|{CAST[w]}|{SLOW.get(k)}|{k=="d0p"}'.encode()).hexdigest()[:10]; f=f'w/{h}'
    if QUICK and h not in C:
        g=hashlib.md5(f'{w}|{t}|{CAST[w]}|{k in ("d0","d1","d2","d3")}'.encode()).hexdigest()[:10]
        if g in OLD and os.path.exists(f'v/{g}.mp3'): b=open(f'v/{g}.mp3','rb').read(); tab[k]=[len(blob),len(b),OLD[g][2]]; blob+=b; continue
    if h not in C or not os.path.exists(f+'.wav'): x,y,r=make(k,w,t); sf.write(f+'.wav',x,SR); C[h]=[round(float(r),2),y,round(len(x)/SR,2)]; n+=1; (n%20==0) and json.dump(C,open('w/cache.json','w'),ensure_ascii=False)
    if not os.path.exists(f+'.mp3'): subprocess.run(['ffmpeg','-y','-i',f+'.wav','-af',EQ,'-ar','32000','-ac','1','-b:a','56k',f+'.mp3'],capture_output=True)
    r,y,d=C[h]; b=open(f+'.mp3','rb').read(); tab[k]=[len(blob),len(b),d]; blob+=b
    if r<.85: bad.append((k,r,t,y))
json.dump(C,open('w/cache.json','w'),ensure_ascii=False); open('/home/claude/ch1/co/audio/voice.mp3','wb').write(blob); json.dump(tab,open('/home/claude/ch1/co/audio/voice.json','w'),separators=(',',':'),ensure_ascii=False)
print(len(tab),'줄',round(sum(v[2] for v in tab.values())),'초',len(blob)//1024,'KB · 새로 만든 줄',n); [print(*q) for q in bad]
