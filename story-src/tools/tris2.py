# 장면에서 세모를 많이 쓰는 것부터: tris2.py 챕터 장면 [몇 줄]
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
CH=int(sys.argv[1]); step=sys.argv[2]; N=int(sys.argv[3]) if len(sys.argv)>3 else 30
with sync_playwright() as p:
    c=Class(p,'T'+str(int(time.time())%1000000),tv=(1200,720),pads=((800,1165),),step=step,ch=CH)
    for k in (0,1):
        for g in c.G: g.wait_for_function("window.__t && __t.ch===%d && document.querySelector('#load').hidden"%CH,timeout=170000)
        c.G[0].wait_for_timeout(2500)
    [q.evaluate('__t.G.blind=true') for q in c.G]; g=c.G[1]; g.wait_for_function('__t.my()>=0'); g.click('#pickList button[data-n="삼색이"]'); g.wait_for_timeout(200); g.click('#pickGo'); g.wait_for_timeout(900); t=c.G[0]; t.evaluate("document.querySelector('#hGo').click()"); t.wait_for_function('__t.G.playing',timeout=60000); t.wait_for_timeout(6000)
    R=t.evaluate("()=>{ const G=__t.G, A={}, own=new Map(); for(const a of G.actors) a.g&&a.g.traverse(o=>own.set(o,a.constructor.name+(a.kind||a.pic||''))); G.scene.traverseVisible(o=>{ if(!o.isMesh) return; const g=o.geometry; let nm=own.get(o)||o.name||''; if(!nm&&o.isInstancedMesh){ nm='심은 것 '+(g.index?g.index.count/3:0); } if(!nm) nm='? '+(g.index?g.index.count/3:g.attributes.position.count/3)+' '+(g.type||''); const k=(g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1); (A[nm]??=[0,0]); A[nm][0]+=k; A[nm][1]+=o.isInstancedMesh?o.count:1; }); return Object.entries(A).sort((a,b)=>b[1][0]-a[1][0]); }")
    print(CH,step,'모두',round(sum(v[0] for _,v in R))); [print(f'  {round(v[0]):8d} ×{v[1]:<4d} {k}') for k,v in R[:N]]; c.close()
