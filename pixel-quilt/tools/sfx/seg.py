import glob,os,subprocess,numpy as np,json
from concurrent.futures import ThreadPoolExecutor
F=sorted(glob.glob('/mnt/user-data/uploads/toots*/*.wav')+glob.glob('/mnt/user-data/uploads/free_sounds*/*/*.wav')+glob.glob('/mnt/user-data/uploads/processed*/*.wav')+glob.glob('/mnt/user-data/uploads/fsfl*/*.wav'))
def dec(f):
    o='w/'+os.path.basename(f)[:-4].replace(' ','_')+'.npy'
    if not os.path.exists(o):
        r=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar','44100','-f','s16le','-'],capture_output=True); np.save(o,np.frombuffer(r.stdout,'<i2').reshape(-1,2))
    return f,o
def takes(a,sr=44100):
    m=np.abs(a.astype('f4')).max(1)/32768; h=441; n=len(m)//h; e=m[:n*h].reshape(n,h).max(1); pk=e.max()+1e-9; on=e>max(pk*.018,.0012); T=[]; i=0
    while i<n:
        if on[i]:
            j=i; q=0
            while j<n and q<28: q=0 if on[j] else q+1; j+=1
            j-=q; T.append((max(0,i-1),j)) if (j-i)>3 and e[i:j].max()>pk*.12 else None; i=j+q
        else: i+=1
    return [(x*h/sr,y*h/sr,float(e[x:y].max())) for x,y in T]
def feat(a,t,sr=44100):
    x=a[int(t[0]*sr):int(t[1]*sr)].astype('f4').mean(1)/32768; n=2048; w=np.hanning(n); S=[]
    for i in range(0,max(1,len(x)-n),n//2): S.append(np.abs(np.fft.rfft(np.pad(x[i:i+n],(0,max(0,n-len(x[i:i+n]))))*w)))
    S=np.array(S); f=np.fft.rfftfreq(n,1/sr); p=S.sum(0)+1e-9; c=(p*f).sum()/p.sum(); d=f[1:][p[1:].argmax()]; e=np.abs(x); at=e.argmax()/sr; fl=np.exp(np.log(p[4:400]).mean())/p[4:400].mean(); return round(float(c)),round(float(d)),round(float(at),2),round(float(fl),2)
if __name__=='__main__':
    with ThreadPoolExecutor(2) as ex: L=list(ex.map(dec,F))
    R={}
    for f,o in L:
        a=np.load(o,mmap_mode='r'); T=takes(np.asarray(a)); R[os.path.basename(f)]=dict(npy=o,src=f,dur=len(a)/44100,takes=[list(t)+list(feat(a,t)) for t in T])
    json.dump(R,open('seg.json','w'),ensure_ascii=False)
    for k,v in R.items(): print(k[:58].replace('_B00M',''),round(v['dur'],1),'|',' '.join(f"{t[0]:.1f}-{t[1]:.1f}({t[1]-t[0]:.2f}s c{t[3]} f{t[4]} a{t[5]} n{t[6]})" for t in v['takes'][:7]),('+%d'%(len(v['takes'])-7) if len(v['takes'])>7 else ''))
