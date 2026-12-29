# 진짜 말이 브라우저에서 모두 풀리는지, 적힌 길이와 맞는지
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
with sync_playwright() as p:
    c=Class(p,'V'+str(int(time.time())%1000000),tv=None,pads=((800,1165),),quick=True); g=c.G[0]; g.wait_for_timeout(1500)
    print(g.evaluate("""async()=>{ const A=new OfflineAudioContext(1,32000,32000), bad=[]; let n=0,mb=0; for(let c=1;c<16;c++){ const k='audio/voice'+(c>1?c:''), T=await (await fetch(k+'.json')).json(), B=await (await fetch(k+'.mp3')).arrayBuffer(); mb+=B.byteLength; let end=0; for(const [i,[o,l,d]] of Object.entries(T)){ n++; if(o!==end) bad.push([c,i,'자리']); end=o+l; try{ const b=await A.decodeAudioData(B.slice(o,o+l)), x=b.getChannelData(0); let m=0; for(const v of x) if(Math.abs(v)>m) m=Math.abs(v); if(Math.abs(b.duration-d)>.16||m<.05) bad.push([c,i,b.duration,d,m]); }catch(e){ bad.push([c,i,String(e)]); } } if(end!==B.byteLength) bad.push([c,'끝']); } return [n,(mb/1e6).toFixed(1)+'MB',bad]; }"""))
