# 고양이마다 몸을 잼(가만히 선 자세): 목 둘레, 얼굴 앞면, 머리 꼭대기, 등 → rec/body.json
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
src=open('/home/claude/ch1/tools/co_solo.py').read(); sys.argv=sys.argv[:1]+['800','1165']; exec(src[src.index('W,H='):src.index('with sync_playwright')])
JS="""async()=>{ const AC=await import('./js/actors.js'), T=await import('three'), G=__t.G, out={}; const inv=new T.Matrix4(), v=new T.Vector3();
 for(const cat of Object.keys(AC.KIND)){ const K=AC.KIND[cat]; await AC.loadHalf([K]); const m=new AC.Cat(G.W,G.scene,K,{x:0,y:-2.2}); m.clip=['Idle_Loop',1.0]; G.actors.push(m); await new Promise(r=>setTimeout(r,900)); m.g.updateMatrixWorld(true); inv.copy(m.g.matrixWorld).invert(); const P=[]; const names=new Set();
  m.d.object.traverse(o=>{ if(!o.isSkinnedMesh) return; const J=o.geometry.attributes.skinIndex, W=o.geometry.attributes.skinWeight, n=o.geometry.attributes.position.count, B=o.skeleton.bones; for(let i=0;i<n;i++){ let b=0,w=-1; for(let k=0;k<4;k++){ const q=W.getComponent(i,k); if(q>w){w=q;b=J.getComponent(i,k);} } const nm=B[b].name; names.add(nm); o.getVertexPosition(i,v); v.applyMatrix4(o.matrixWorld).applyMatrix4(inv); P.push([+v.x.toFixed(4),+v.y.toFixed(4),+v.z.toFixed(4),nm,o.material.name]); } });
  const bp={}; for(const n in m.d.B){ v.setFromMatrixPosition(m.d.B[n].matrixWorld).applyMatrix4(inv); bp[n]=[v.x,v.y,v.z].map(q=>+q.toFixed(3)); } out[cat]={P,bp,names:[...names]}; G.scene.remove(m.g); G.actors.splice(G.actors.indexOf(m),1); }
 return out; }"""
with sync_playwright() as p:
    c=Class(p,'B'+str(int(time.time())%1000000),tv=None,pads=((640,640),),quick=True); g=c.G[0]; ready(g); g.wait_for_timeout(1500); press(g,'#pickSolo button','혼자 하기'); g.wait_for_timeout(1500); ready(g); g.wait_for_timeout(1000); press(g,'#home button','모래'); g.wait_for_timeout(2000); press(g,'#home button','놀이터'); g.wait_for_timeout(1500); ready(g); g.wait_for_function('window.__play',timeout=60000)
    r=g.evaluate(JS); json.dump(r,open('/home/claude/ch1/rec/body.json','w')); print({k:(len(v['P']),len(v['names'])) for k,v in r.items()}); c.close()
