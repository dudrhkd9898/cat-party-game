# 옹알옹알 말소리(글자마다 짧게 나는 소리)의 낱소리 모음. 목소리마다 첫소리 10 × 모음 7 = 70개를 만들어, 높이를 똑같이 맞추고 짧게 잘라 한 파일로 이음
# 결과: co/audio/babble.mp3 (칸마다 .22초, 앞쪽 .03초는 빈 소리) — 차례는 목소리 → 첫소리 → 모음. js/babble.js 의 CHO·JUNG 과 같아야 함
import sys, os, json, subprocess, re, numpy as np, soundfile as sf, difflib
os.chdir('/home/claude/tts'); sys.path.insert(0,'.'); out=os.dup(1); os.dup2(os.open('/dev/null',os.O_WRONLY),2)
from gen import say, hear
from scipy.signal import butter, sosfiltfilt
SR=44100; CHO='ㅇㄱㄴㄷㄹㅁㅂㅅㅈㅎ'; JUNG='ㅏㅓㅗㅜㅡㅣㅔ'; C19='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'; J21='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'
syl=lambda c,j: chr(0xAC00+C19.index(c)*588+J21.index(j)*28)
CAST=[('치',1,400.0,8200),('섬',8,176.0,5200)]      # 이름, 목소리 번호, 맞출 높이(Hz), 이보다 높은 소리는 줄임
def f0(x):
    """가운데쯤의 높이와 또렷함"""
    n=int(.045*SR); best=(0,0)
    for a in range(0,max(1,len(x)-n),int(.010*SR)):
        w=x[a:a+n]*np.hanning(min(n,len(x)-a)) if len(x)-a>=n else None
        if w is None: break
        r=np.correlate(w,w,'full')[n-1:]; r=r/(r[0]+1e-9); lo,hi=int(SR/480),int(SR/75); k=lo+int(np.argmax(r[lo:hi])); q=float(r[k])*float(np.sqrt((w**2).mean()))
        if q>best[0]: best=(q,SR/k,a,float(r[k]))
    return best
def trim(x,th=.05):
    a=np.abs(x); p=a.max()+1e-9; e=np.convolve(a,np.ones(220)/220,'same'); on=np.where(e>th*e.max())[0]; return x[max(0,on[0]-60):on[-1]]
def voiced(x):
    """목소리가 울리기 시작하는 곳(그 앞은 숨소리·터지는 소리)"""
    n=int(.022*SR)
    for a in range(0,max(1,len(x)-n),int(.004*SR)):
        w=x[a:a+n]-x[a:a+n].mean(); r=np.correlate(w,w,'full')[n-1:]; r=r/(r[0]+1e-9); lo,hi=int(SR/520),min(int(SR/90),n-1)
        if r[lo:hi].max()>.55 and np.sqrt((w**2).mean())>.25*np.sqrt((x**2).mean()): return a
    return 0
def one(sid,s):
    best=None
    for q,sp,st in ((s+'.',.85,12),(s+'!',.85,16),(s+', '+s+'.',.9,14),(s,.8,20),(s+'?',.85,16)):
        x,_=say(q,sid,sp,steps=st); x=np.array(x,'f8'); y=re.sub(r'[^가-힣]','',hear(np.r_[np.zeros(8000),x,np.zeros(8000)].astype('f4'),SR)); r=1.0 if y[:1]==s else .6 if y and (ord(y[0])-0xAC00)%588//28==(ord(s)-0xAC00)%588//28 else .2
        x=trim(x); q_,h,a,c=f0(x) if len(x)>.06*SR else (0,0,0,0)
        if not h: continue
        k=r+min(.3,c*.3)
        if best is None or k>best[0]: best=(k,x,h,y)
        if r==1.0 and c>.75: break
    return best
def shape(x,h,target,lp):
    v=voiced(x); pre=min(v,int(.030*SR)); x=x[v-pre:].copy(); x[:pre]*=.45      # 숨소리·터지는 소리는 짧고 여리게
    k=target/h; n=int(len(x)/k); y=np.interp(np.arange(n)*k,np.arange(len(x)),x); L=int(.150*SR); y=y[:L]; y=sosfiltfilt(butter(4,lp,'low',fs=SR,output='sos'),y); y=sosfiltfilt(butter(2,90,'high',fs=SR,output='sos'),y)
    a=int(.006*SR); b=int(.055*SR); y[:a]*=np.linspace(0,1,a); y[-b:]*=np.cos(np.linspace(0,np.pi/2,min(b,len(y))))**2; return y*(.16/np.sqrt((y**2).mean()+1e-9))
CELL=int(.22*SR); out_=np.zeros(CELL*len(CAST)*len(CHO)*len(JUNG)); i=0; info=[]
for w,sid,target,lp in CAST:
    for c in CHO:
        for j in JUNG:
            s=syl(c,j); f=f'b/{w}{s}.npz'
            if os.path.exists(f): d=np.load(f); x,h,y=d['x'],float(d['h']),str(d['y'])
            else:
                k,x,h,y=one(sid,s); np.savez(f,x=x,h=h,y=y)
            z=np.clip(shape(x,h,target,lp),-.95,.95); p=i*CELL+int(.03*SR); out_[p:p+len(z)]=z; info.append((w+s,round(h),y,round(len(z)/SR,3))); i+=1
sf.write('b/babble.wav',out_,SR); subprocess.run(['ffmpeg','-y','-i','b/babble.wav','-af','alimiter=limit=0.95','-ar','32000','-ac','1','-b:a','64k','/home/claude/ch1/co/audio/babble.mp3'],capture_output=True)
print(len(info),'개',os.path.getsize('/home/claude/ch1/co/audio/babble.mp3')//1024,'KB'); print(' '.join(f'{a}:{h}:{y}:{d}' for a,h,y,d in info))
