import json,os,subprocess,numpy as np,base64,sys
from picks import S,G
R=json.load(open('seg.json')); SR=44100
def src(key):
    f=[k for k in R if key.lower() in k.lower()]; assert len(f)==1,(key,f); return f[0]
def res(x,st):
    if not st: return x
    k=2**(st/12); n=int(len(x)/k); return np.interp(np.arange(n)*k,np.arange(len(x)),x)
def clip(key,ti,o):
    f=src(key); T=R[f]['takes'][ti]; a=np.load(R[f]['npy'],mmap_mode='r'); s=T[0]+o.get('at',0); e=T[1]; L=o.get('len'); e=min(e+.02,s+L*2**(o.get('st',0)/12)) if L else e+.02
    x=np.asarray(a[int(s*SR):int(e*SR)]).astype('f4').mean(1)/32768; x=res(x,o.get('st',0)); n=len(x); at='at' in o or 'bed' in o; fi=int(SR*(.25 if o.get('bed') else .04 if at else .002)); fo=int(min(n*.45,SR*(.6 if o.get('bed') else .5 if n>SR*1.5 else .06 if n<SR*.5 else .18))); x[:fi]*=np.linspace(0,1,fi); x[-fo:]*=np.linspace(1,0,fo)**1.5
    w=int(SR*.06); r=np.sqrt(np.convolve(x**2,np.ones(w)/w,'same').max()+1e-12); g=(.10 if o.get('bed') else .20)/r; x=np.tanh(x*g*1.0)*.97 if np.abs(x).max()*g>.9 else x*g; return x,f
if __name__=='__main__':
    used=set(c for _,_,L in G for s in L for c in s[3].split()); miss=set(S)-used; print('안 쓴 것',miss); C={}; meta={}; tot=0
    for c in sorted(used):
        key,ko,tk=S[c][:3]; o=S[c][3] if len(S[c])>3 else {}; C[c]=[]; 
        for t in tk:
            x,f=clip(key,t,o); p=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar','44100','-ac','1','-i','-','-c:a','libmp3lame','-b:a','96k','-f','mp3','-'],input=x.astype('<f4').tobytes(),capture_output=True); assert p.returncode==0,p.stderr; C[c].append(base64.b64encode(p.stdout).decode()); tot+=len(p.stdout)
            if t==tk[0]:
                n=28; h=np.array([np.abs(q).max() for q in np.array_split(x,n)]); h=(h/h.max())**.7; meta[c]=dict(ko=ko,n=len(tk),d=round(len(x)/SR,2),w=''.join(chr(97+int(v*25)) for v in h),f=f[:-4].replace('_B00M',''))
    json.dump([dict(id=k,a=v) for k,v in C.items()],open('page/clips.json','w')); json.dump(meta,open('meta.json','w'),ensure_ascii=False)
    ns=sum(len(L) for _,_,L in G); print('자리',ns,'후보',sum(len(s[3].split()) for _,_,L in G for s in L),'서로 다른 소리',len(used),'mp3',tot//1024,'KB', 'json',os.path.getsize('page/clips.json')//1024,'KB'); print('추천 이어 듣기',round(sum(meta[s[3].split()[0]]['d'] for _,_,L in G for s in L)),'초')
    from collections import Counter; print(Counter(R[meta[c]['f'].split('/')[0]+'.wav']['src'].split('/')[4] if meta[c]['f']+'.wav' in R else '?' for c in used))
    big=[(c,meta[c]['d']) for c in used if meta[c]['d']>3]; print(big)
