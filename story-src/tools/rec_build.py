# 받은 녹음을 줄마다 잘라 챕터마다의 녹음 파일(audio/rec*)에 넣음. 녹음이 없는 줄은 임시 목소리(audio/voice*)를 씀. 모두 다시 만들므로 받은 것을 다 적을 것: python3 build.py A1 A2 A3 A4 A6
# 느리게 읽는 줄(d0s Rs0s)은 문장을 늘려서, 끊어 읽는 줄(d0p Rs0p)은 낱말을 이어서 만듦
import sys,os,json,subprocess,numpy as np,soundfile as sf
R='/home/claude/ch1/rec/'; A='/home/claude/ch1/co/audio/'; W={f:sf.read(R+f+'.wav') for f in sys.argv[1:]}; os.makedirs(R+'c',exist_ok=True); sr=24000
def edge(x,a,b):      # 말끝이 잘리지 않게 완전히 조용해지는 곳까지 넓힘
    h=int(.01*sr); i,j=int(a*sr),int(b*sr); lo,hi=max(0,i-int(.18*sr)),min(len(x),j+int(.28*sr))
    while i>lo and np.abs(x[max(0,i-h):i]).max(initial=0)>.0012: i-=h
    while j<hi and np.abs(x[j:j+h]).max(initial=0)>.0012: j+=h
    return x[max(0,i):j]
def clear(x):      # 웅얼거리지 않게: 낮은 울림을 줄이고 자음이 있는 높은 소리를 키움. 목소리마다 모자란 만큼만
    F=np.abs(np.fft.rfft(x))**2; f=np.fft.rfftfreq(len(x),1/sr); d=10*np.log10(F[(f>=1800)&(f<5000)].sum()/F[(f>=80)&(f<1200)].sum()+1e-9); up=float(np.clip(-9-d,0,11)); low=float(np.clip(up*.55,0,6))
    sf.write('/tmp/k.wav',x,sr); subprocess.run(['ffmpeg','-v','error','-y','-i','/tmp/k.wav','-af',f'highpass=f=110,equalizer=f=260:t=q:w=.8:g={-low:.1f},equalizer=f=3000:t=q:w=.7:g={up:.1f},highshelf=f=5200:g={up*.4:.1f},acompressor=threshold=-24dB:ratio=2.5:attack=6:release=90','-ar',str(sr),'/tmp/m.wav'],check=True); return sf.read('/tmp/m.wav')[0]
def level(x): 
    r=np.sqrt((x[np.abs(x)>.012]**2).mean()); x=x*(.115/r); p=np.abs(x).max(); return x*(.95/p) if p>.95 else x
def fade(x): 
    x=x.copy(); n=int(.008*sr); x[:n]*=np.linspace(0,1,n); x[-n:]*=np.linspace(1,0,n); return np.r_[np.zeros(int(.03*sr)),x,np.zeros(int(.08*sr))]
def slow(x,k):
    sf.write('/tmp/s.wav',x,sr); subprocess.run(['ffmpeg','-v','error','-y','-i','/tmp/s.wav','-af',f'rubberband=tempo={k}:formant=preserved:pitchq=quality','-ar',str(sr),'/tmp/t.wav'],check=True); return sf.read('/tmp/t.wav')[0]
C={}
for f in W:
    L=json.load(open(R+f+'.al.json'))
    for ids,t,a,b,r,h in L:
        x=fade(level(clear(edge(W[f][0],a,b))))
        for c,k in ids:
            word=(k[0]=='d' and k[1:] in '1234') or (k[:2]=='Rs' and k[2:].isdigit() and not (c==2 and k in('Rs4','Rs5','Rs6')))
            C[c,k]=(slow(x,.84) if word else slow(x,.94) if k in('d0','Rs0') else x),t
for (c,k) in list(C):
    if k in('d0','Rs0'):
        C[c,k+'s']=slow(C[c,k][0],.74),C[c,k][1]; P=[C[c,q][0] for q in ([f'd{i}' for i in range(1,5)] if k=='d0' else [f'Rs{i}' for i in range(1,5)]) if (c,q) in C and not (c==2 and q=='Rs4')]; g=np.zeros(int(.8*sr)); C[c,k+'p']=np.concatenate([y for p in P for y in (p,g)][:-1]),' '.join('')
def enc(x):
    sf.write('/tmp/e.wav',x,sr); subprocess.run(['ffmpeg','-v','error','-y','-i','/tmp/e.wav','-ar','32000','-ac','1','-b:a','56k','/tmp/e.mp3'],check=True); return open('/tmp/e.mp3','rb').read(),len(x)/sr
tot=0; left={}
for c in range(1,16):
    n='voice'+(str(c) if c>1 else ''); T=json.load(open(A+n+'.json')); B=open(A+n+'.mp3','rb').read(); blob=b''; O={}
    for k,(o,l,d) in T.items():
        if (c,k) in C: b,d=enc(C[c,k][0]); tot+=1; sf.write(f'{R}c/{c}_{k}.wav',C[c,k][0],sr)
        else: b=B[o:o+l]; left.setdefault(c,[]).append(k)
        O[k]=[len(blob),len(b),round(d,2)]; blob+=b
    m=n.replace('voice','rec'); open(A+m+'.mp3','wb').write(blob); json.dump(O,open(A+m+'.json','w'),separators=(',',':'),ensure_ascii=False)
miss=[q for q in C if q[1] not in json.load(open(A+'voice'+(str(q[0]) if q[0]>1 else '')+'.json'))]; print('바꾼 줄',tot,'· 게임에 없는 이름',miss); print('임시 목소리로 남은 줄',sum(map(len,left.values())),left)
