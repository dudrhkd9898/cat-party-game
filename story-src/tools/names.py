# 꺼내 쓰는 것이 모두 보이는지: names.py [챕터 장면 …] → 물고기·꽃·가구·옷과 맷돌 낱말의 물건을 하나씩 만들어 보고, 모양이 빈 것(아직 못 찾은 것)을 알려 줌
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
A=sys.argv[1:] or ['16','play','2','fill','13','come']
with sync_playwright() as p:
    for CH,step in zip(map(int,A[::2]),A[1::2]):
        c=Class(p,'N'+str(int(time.time())%1000000),tv=(1200,720),pads=((800,1165),),step=step,ch=CH)
        for g in c.G: g.wait_for_function("window.__t && __t.ch===%d && document.querySelector('#load').hidden"%CH,timeout=170000)
        [q.evaluate('__t.G.blind=true') for q in c.G]; g=c.G[1]; g.wait_for_function('__t.my()>=0'); g.click('#pickList button[data-n="삼색이"]'); g.wait_for_timeout(200); g.click('#pickGo'); g.wait_for_timeout(900); t=c.G[0]; t.evaluate("document.querySelector('#hGo').click()"); t.wait_for_function('__t.G.playing',timeout=60000); t.wait_for_timeout(9000)
        R=t.evaluate("""async()=>{ const G=__t.G, W=G.W, out=[], n0=W.late.length, test=(who,f)=>{ let o; try{ o=f(); }catch(e){ out.push([who,'오류 '+String(e).slice(0,90)]); return; } if(!o||!o.traverse) return; let v=0; const bad=[]; o.traverse(m=>{ if(m.isMesh||m.isPoints||m.isSprite){ const k=m.isSprite?4:(m.geometry?.attributes?.position?.count||0); v+=k; if(!k) bad.push(m.name||'?'); } }); if(!v||bad.length) out.push([who,bad.join(' ')||'빈 것']); return 1; }; let n=0;
          const g=await import('./js/goods.js'); if(__t.ch===16){ for(const f of g.FISH) n+=test('물고기 '+f.n,()=>g.fishMesh(W,f))||0; for(const f of g.FLOWER) n+=test('꽃 '+f.n,()=>g.flowerMesh(W,f))||0; const r=await import('./js/gear.js'), T=await import('./js/tent.js'); for(const q of (r.GEAR||[]).flat?.()||[]) if(q&&q.mesh!==undefined) n+=test('가구 '+(q.n||q.id),()=>T.gearMesh(q))||0; }
          const m=await import('./js/mill.js'); for(const w in m.THING){ const t=m.THING[w]; if(t&&typeof t[0]==='function') n+=test('낱말 '+w,()=>t[0]())||0; }
          return {n,out,late:W.late.map(q=>q.n)}; }""")
        print(CH,step,'만들어 본 것',R['n'],'· 빈 것',R['out'],'· 못 찾은 이름',sorted(set(R['late'])),flush=True); c.close()
