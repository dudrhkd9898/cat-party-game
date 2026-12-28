# 화면에서 나는 것과 똑같이 이어 붙여 봄(js/babble.js 의 beats 를 그대로 씀): python3 babble_try.py w6 g2 …
import sys, json, subprocess, numpy as np, soundfile as sf
ids=sys.argv[1:]; x,SR=sf.read('/home/claude/tts/b/babble.wav'); J=json.loads(subprocess.run(['node','--input-type=module','-e',"import {beats} from '/home/claude/ch1/co/js/babble.js'; import {L} from '/home/claude/ch1/co/js/lines.js'; console.log(JSON.stringify(%s.map(k=>[k,L[k][0],L[k][1],beats(L[k][1],L[k][0])])))"%json.dumps(ids)],capture_output=True,text=True).stdout)
for k,w,t,B in J:
    y=np.zeros(int((B['end']+.4)*SR))
    for q in B['notes']:
        r=2**(q['p']/12); a=int((q['n']*.22+.026)*SR); s=x[a:a+int(.165*SR)]; n=int(len(s)/r); z=np.interp(np.arange(n)*r,np.arange(len(s)),s); T=np.arange(n)/SR; g=np.where(T<q['d']*1.05,1,np.exp(-(T-q['d']*1.05)/.020))*q['v']; p=int((q['t']+.03)*SR); z=(z*g)[:len(y)-p]; y[p:p+len(z)]+=z
    sf.write(f'/home/claude/tts/b/try_{k}.wav',y*.9,SR); print(k,w,t,round(len(y)/SR,2),'초 최대',round(float(np.abs(y).max()),2),'실효',round(float(np.sqrt((y**2).mean())),3))
