# 브라우저에서 실제로 나는 옹알옹알 소리를 받아 봄(OfflineAudioContext)
import sys, base64, json, numpy as np, soundfile as sf; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); g=b.new_page(); g.goto('http://127.0.0.1:5500/co/style.css')
    for k in sys.argv[1:]:
        r=g.evaluate("""async (k)=>{ const m=await import('/co/js/babble.js'), {L}=await import('/co/js/lines.js'); const A=await (await fetch('/co/audio/babble.mp3')).arrayBuffer(); const B=m.beats(L[k][1],L[k][0]); const C=new OfflineAudioContext(1,Math.ceil((B.end+.5)*44100),44100); const buf=await C.decodeAudioData(A); const off=m.tune(buf); m.chirp(C,C.destination,buf,B); const o=await C.startRendering(), d=o.getChannelData(0), u=new Uint8Array(d.buffer); let s=''; for(let i=0;i<u.length;i+=8192) s+=String.fromCharCode(...u.subarray(i,i+8192)); return {off,len:buf.duration,s:btoa(s)}; }""",k)
        x=np.frombuffer(base64.b64decode(r['s']),'f4'); sf.write(f'/home/claude/tts/b/web_{k}.wav',x,44100); print(k,'앞에 덧붙은 빈 소리',round(r['off'],4),'길이',round(r['len'],2),'최대',round(float(np.abs(x).max()),2),'실효',round(float(np.sqrt((x**2).mean())),3))
    b.close()
