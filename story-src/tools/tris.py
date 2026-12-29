# 장면의 세모 수와 그리는 횟수: tris.py 챕터 장면
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
CH=int(sys.argv[1]); step=sys.argv[2]
with sync_playwright() as p:
    c=Class(p,'T'+str(int(time.time())%1000000),tv=(1200,720),pads=((800,1165),),step=step,ch=CH)
    for k in (0,1):
        for g in c.G: g.wait_for_function("window.__t && __t.ch===%d && document.querySelector('#load').hidden"%CH,timeout=170000)
        c.G[0].wait_for_timeout(2500)
    [q.evaluate('__t.G.blind=true') for q in c.G]; g=c.G[1]; g.wait_for_function('__t.my()>=0'); g.click('#pickList button[data-n="삼색이"]'); g.wait_for_timeout(200); g.click('#pickGo'); g.wait_for_timeout(900); t=c.G[0]; t.evaluate("document.querySelector('#hGo').click()"); t.wait_for_function('__t.G.playing',timeout=60000); t.wait_for_timeout(6000)
    print(CH,step,t.evaluate("()=>{ const G=__t.G, R=G.R||G.renderer||G.W.R; let n=0,m=0,A={}; G.scene.traverseVisible(o=>{ if(!o.isMesh) return; const g=o.geometry, k=(g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1); n+=k; m++; }); for(const a of G.actors){ let q=0; a.g&&a.g.traverseVisible(o=>{ if(o.isMesh){const g=o.geometry; q+=(g.index?g.index.count:g.attributes.position.count)/3;} }); A[a.constructor.name+(a.kind||a.pic||'')]=Math.round(q);} return JSON.stringify({n:Math.round(n),m,A}); }"))
    c.close()
