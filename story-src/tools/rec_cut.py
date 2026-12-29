# 조용한 곳에서 잘라 토막마다 받아씀
import sys,os,json,numpy as np,soundfile as sf; os.chdir('/home/claude/tts'); sys.path.insert(0,'.')
from gen import hear
f=sys.argv[1]; gap=float(sys.argv[2]) if len(sys.argv)>2 else .55; x,sr=sf.read(f'/home/claude/ch1/rec/{f}.wav'); h=int(.01*sr); e=np.array([np.sqrt((x[i:i+h]**2).mean()) for i in range(0,len(x)-h,h)]); on=e>max(.006,np.percentile(e,10)*3)
S=[]; i=0
while i<len(on):
    if on[i]:
        j=i
        while True:
            k=j
            while k<len(on) and on[k]: k+=1
            q=k
            while q<len(on) and not on[q]: q+=1
            if q<len(on) and (q-k)*.01<gap: j=q
            else: break
        if (k-i)*.01>.08: S.append([i*.01,k*.01])
        i=q
    else: i+=1
out=[]
for a,b in S:
    y=x[max(0,int((a-.05)*sr)):int((b+.12)*sr)]; out.append([round(a,2),round(b,2),hear(np.r_[np.zeros(int(.3*sr)),y,np.zeros(int(.3*sr))].astype('f4'),sr)])
json.dump(out,open(f'/home/claude/ch1/rec/{f}.json','w'),ensure_ascii=False); print(f,len(x)/sr,'초',len(out),'토막 · 바닥 소리',round(float(np.percentile(e,10)),5))
