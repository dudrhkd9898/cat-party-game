import sys,os,json,subprocess,re,unicodedata,difflib,numpy as np,soundfile as sf; os.chdir('/home/claude/tts'); sys.path.insert(0,'.')
from gen import hear
A='/home/claude/ch1/co/audio/'; J=lambda s:unicodedata.normalize('NFD',re.sub(r'[^가-힣]','',s)); TX={}
for fn in ('dub.json',):
    for f,i,n,L in json.load(open('/home/claude/ch1/tools/'+fn)):
        if f==1:
            for c,k,t in L: TX[c,k]=t
new=[]; lv={'new':[],'old':[]}; bad=[]
for c in range(1,16):
    n=os.environ.get('SET','rec')+(str(c) if c>1 else ''); B=open(A+n+'.mp3','rb').read()
    for k,(o,l,d) in json.load(open(A+n+'.json')).items():
        open('/tmp/q.mp3','wb').write(B[o:o+l]); subprocess.run(['ffmpeg','-v','error','-y','-i','/tmp/q.mp3','-ar','16000','/tmp/q.wav']); x,sr=sf.read('/tmp/q.wav'); isnew=os.path.exists(f'/home/claude/ch1/rec/c/{c}_{k}.wav'); lv['new' if isnew else 'old'].append(np.sqrt((x[np.abs(x)>.012]**2).mean()))
        if not isnew: continue
        assert abs(len(x)/sr-d)<.15,(c,k,len(x)/sr,d)
        t=TX[c,k]; z=np.zeros(int(.35*sr)); short=len(J(t))<14; y=hear((np.concatenate([z,x,z,x,z,x,z]) if short else np.r_[z,x,z]).astype('f4'),sr); r=difflib.SequenceMatcher(None,J(t)*(3 if short else 1),J(y),autojunk=False).ratio()
        if r<.82: bad.append((c,k,t,round(r,2),y,round(d,2)))
print('소리 크기(새것, 임시)',round(float(np.median(lv['new'])),3),round(float(np.median(lv['old'])),3)); print(len(bad)); [print(*b) for b in bad]
