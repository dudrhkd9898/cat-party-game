import sys,json; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *; import numpy as np
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/wear.html?k=orange,calico,tux,fold_white,sand',600,600); g.wait_for_function('window.__ready',timeout=170000)
    for k in ('orange','calico','tux','fold_white','sand'):
        best=None
        for i in range(24):
            g.evaluate("(k)=>run(k,null,.13)",k); m=g.evaluate("(k)=>{const o=C[k].d.object;G.scene.updateMatrixWorld(true);return C[k].d.B.Head.matrixWorld.clone().premultiply(o.matrixWorld.clone().invert()).elements}",k); t=abs(m[8])+abs(m[9])+abs(m[4])
            if best is None or t<best[0]: best=(t,g.evaluate("(k)=>dump(k)",k),m)
        J=best[1]; json.dump(J,open(f'/home/claude/ch1/ref2/body_{k}.json','w')); print(k,round(best[0],3),[(o['n'],len(o['p'])//3) for o in J['out']],{n:[round(v,3) for v in J['B'][n][12:15]] for n in ('Head','spine_03','neck_01')})
    b.close()
