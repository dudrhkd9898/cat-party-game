# 옹알옹알 낱소리 다듬기: babble.py 가 만든 음절(b/*.npz)을 풀어서 높이를 한결같게 다시 만들고(WORLD), 몸집(포먼트)도 목소리마다 똑같이 맞춤. 숨소리와 터지는 소리는 여리게
# 결과: co/audio/babble.mp3 (칸마다 .22초, 앞쪽 .03초는 빈 소리). 차례는 목소리 → 첫소리 → 모음(js/babble.js 와 같음)
import os, sys, subprocess, numpy as np, soundfile as sf, pyworld as pw
from scipy.signal import butter, sosfiltfilt
os.chdir('/home/claude/tts'); SR=44100; FP=2.0; CHO='ㅇㄱㄴㄷㄹㅁㅂㅅㅈㅎ'; JUNG='ㅏㅓㅗㅜㅡㅣㅔ'; C19='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'; J21='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'
syl=lambda c,j: chr(0xAC00+C19.index(c)*588+J21.index(j)*28)
CAST={'치':dict(f=365.0,a=1.30,lp=9000,n=.135),'섬':dict(f=150.0,a=.97,lp=6500,n=.150)}      # 높이(Hz), 몸집(클수록 작은 몸), 이보다 높은 소리는 줄임, 길이(초)
def remake(x,o,c):
    x=np.r_[np.zeros(int(.03*SR)),x,np.zeros(int(.03*SR))].astype('f8'); f0,t=pw.harvest(x,SR,f0_floor=75,f0_ceil=620,frame_period=FP); f0=pw.stonemask(x,f0,t,SR); sp=pw.cheaptrick(x,f0,t,SR); ap=pw.d4c(x,f0,t,SR)
    q=np.fft.rfftfreq((sp.shape[1]-1)*2,1/SR); lo=sp[:,(q>90)&(q<1800)].sum(1); hi=sp[:,q>3600].sum(1); lo=lo/lo.max(); hr=hi/(sp[:,(q>90)&(q<3600)].sum(1)+1e-12); on=(f0>0)&(lo>.10)&(hr<.10); k=0      # 모음이 울리는 곳: 낮은 소리가 크고 쇳소리가 적음
    while k<len(on)-8 and not on[k:k+8].all(): k+=1
    if k>=len(on)-8: k=int(np.argmax(lo*(hr<.2)))
    v0=k; v1=v0
    while v1<len(on)-1 and (on[v1+1] or (lo[v1+1]>.06 and hr[v1+1]<.2)): v1+=1
    pre=min(v0,int((.024 if c in 'ㅅㅈㅎ' else .016 if c in 'ㄱㄷㅂ' else 0)*1000/FP)); N=int(o['n']*1000/FP); L=v1-v0; idx=np.r_[np.arange(v0-pre,v0),v0+np.minimum(np.arange(N-pre) if L>N else np.linspace(0,max(1,L-3),N-pre),max(1,L-2))]; i0=np.clip(idx.astype(int),0,len(f0)-1)
    F=np.arange(sp.shape[1]); w=lambda M: np.array([np.interp(F/o['a'],F,r) for r in M]); S=w(sp[i0]); A=w(ap[i0]); body_=np.median(S[pre+4:pre+30].sum(1)); S[:pre]*=np.minimum(1,(.20**2)*body_/(S[:pre].sum(1)+1e-12))[:,None]; hb=F*SR/2/(len(F)-1)>5200; S[:pre][:,hb]*=.15; S=S*np.minimum(1.6,np.sqrt(body_/(S.sum(1)+1e-12)))[:,None] if False else S; A[pre:]=np.clip(A[pre:]*.7,0,1); u=np.linspace(0,1,len(i0)); fo=o['f']*2**((.35-.9*u)/12); fo[:pre]=0
    y=pw.synthesize(fo,S.copy(order='C'),A.copy(order='C'),SR,FP); y=sosfiltfilt(butter(4,o['lp'],'low',fs=SR,output='sos'),y); y=sosfiltfilt(butter(2,100,'high',fs=SR,output='sos'),y); y=y[:int(o['n']*SR)]
    p=int(pre*FP/1000*SR); body=np.sqrt((y[p+int(.012*SR):p+int(.075*SR)]**2).mean()); y=y*(.17/max(body,1e-6)); a=int(.005*SR); b=int(.045*SR); y[:a]*=np.linspace(0,1,a); y[-b:]*=np.cos(np.linspace(0,np.pi/2,b))**2; return np.tanh(y*1.05)/1.05
CELL=int(.22*SR); out=np.zeros(CELL*140); i=0
for w,o in CAST.items():
    for c in CHO:
        for j in JUNG: z=remake(np.load(f'b/{w}{syl(c,j)}.npz')['x'],o,c); p=i*CELL+int(.03*SR); out[p:p+len(z)]=z; i+=1
sf.write('b/babble.wav',out,SR); subprocess.run(['ffmpeg','-y','-i','b/babble.wav','-af','alimiter=limit=0.95','-ar','32000','-ac','1','-b:a','64k','/home/claude/ch1/co/audio/babble.mp3'],capture_output=True); print(i,'개',os.path.getsize('/home/claude/ch1/co/audio/babble.mp3')//1024,'KB')
