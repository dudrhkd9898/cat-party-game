# 한 장면을 그리는 데 드는 세모(화면 + 그림자)와 그리는 횟수, 걸린 시간: tris3.py 챕터 장면 [단계] [pad] → TV(또는 패드)에서 참으로 그린 수. 단계 0 낮음 1 중간 2 높음 3 아주 높음
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
CH=int(sys.argv[1]); step=sys.argv[2]; gr=int(sys.argv[3]) if len(sys.argv)>3 and sys.argv[3].isdigit() else 1; pad='pad' in sys.argv
with sync_playwright() as p:
    c=Class(p,'T'+str(int(time.time())%1000000),tv=(1200,720),pads=((800,1165),),step=step,ch=CH)
    for k in (0,1):
        for g in c.G: g.wait_for_function("window.__t && __t.ch===%d && document.querySelector('#load').hidden"%CH,timeout=170000)
        c.G[0].wait_for_timeout(2500)
    [q.evaluate('__t.G.blind=true') for q in c.G]; g=c.G[1]; g.wait_for_function('__t.my()>=0'); g.click('#pickList button[data-n="삼색이"]'); g.wait_for_timeout(200); g.click('#pickGo'); g.wait_for_timeout(900); t=c.G[0]; t.evaluate("document.querySelector('#hGo').click()"); t.wait_for_function('__t.G.playing',timeout=60000); t.wait_for_timeout(6000)
    q=g if pad else t
    R=q.evaluate("""async (gr)=>{ const G=__t.G, R=G.R, I=R.info, S=R.shadowMap; if(__t.graphics) __t.graphics(gr); G.W.detail?.(gr); const out={}; for(const [k,sh] of [['화면+그림자',1],['화면만',0],...(gr===3?[['가벼운 모양 없이',2]]:[])]){ if(sh===2) G.scene.traverse(o=>{ if(o.isMesh&&o.geometry.drawRange.count===Infinity) o.geometry.setDrawRange(0,1e9); }); I.autoReset=false; const was=S.enabled; if(!sh) S.autoUpdate=false, S.needsUpdate=false; else S.needsUpdate=true; I.reset(); G.cam.layers.enable(1); const a=performance.now(); R.render(G.scene,G.cam); R.getContext().finish(); out[k]={세모:I.render.triangles,횟수:I.render.calls,ms:Math.round(performance.now()-a)}; S.autoUpdate=true; } I.autoReset=true; return out; }""",gr)
    print(CH,step,'패드' if pad else 'TV','단계',gr,R); c.close()
