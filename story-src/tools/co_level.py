# 난이도가 저절로 오르내리는지: 캠핑장에서 낚시(수학)와 꽃밭(국어)을 봇이 맞히거나 틀리게 하고 단계를 봄. 단계마다 화면도 찍음 → shots/level/
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
src=open('/home/claude/ch1/tools/co_solo.py').read(); sys.argv=sys.argv[:1]; exec(src[src.index('W,H='):src.index('with sync_playwright')]); D='/home/claude/ch1/shots/level/'; os.makedirs(D,exist_ok=True)
with sync_playwright() as p:
    c=Class(p,'L'+str(int(time.time())%1000000),tv=None,pads=((800,1165),),quick=True); g=c.G[0]; ready(g); g.wait_for_timeout(1500); press(g,'#pickSolo button','혼자 하기'); g.wait_for_timeout(1500); ready(g); g.wait_for_timeout(1000); press(g,'#home button','삼색이'); g.wait_for_timeout(2000); press(g,'#home button','캠핑장'); g.wait_for_timeout(1500); ready(g); g.wait_for_function('window.__play',timeout=60000); g.wait_for_timeout(1500)
    lv=lambda: g.evaluate("(async()=>{const L=await import('./js/level.js'),k=sessionStorage.getItem('nb-kid');return [L.levelOf(k,'국'),L.levelOf(k,'수'),L.run.on]})()"); print('처음 [국, 수, 푸는 중]',lv())
    B=g.evaluate_handle("import('./js/bank.js')")
    def one(sk,seed,easy,name,l):
        g.evaluate("async([sk,seed,easy,l])=>{ const L=await import('./js/level.js'),B=await import('./js/bank.js'),k=sessionStorage.getItem('nb-kid'); __v0.add('set',{s:'lvfix',v:1}); for(const sj of ['국','수']) __v0.add('lv',{k,sj,v:l}); L.run.on=1; L.run.sk=sk; window.__h=new AbortController(); B.solve(B.item(sk,seed),easy,__h.signal,'시험'); }",[sk,seed,easy,l]); g.wait_for_timeout(1300); g.screenshot(path=f'{D}{name}{l}.png'); g.evaluate("async()=>{__h.abort(); const L=await import('./js/level.js'); L.run.on=0; }"); g.wait_for_timeout(300)
    for sk,seed in (('ten',5),('twin',3),('mimic',4),('sub10',7),('order',2),('even',3)):
        for l in (2,1,0): one(sk,seed,l==0,sk,l)
    g.evaluate("()=>{const k=sessionStorage.getItem('nb-kid');__v0.add('set',{s:'lvfix',v:0});for(const sj of ['국','수'])__v0.add('lv',{k,sj,v:1});}"); print('다시 보통',lv())
    g.evaluate("(()=>{const m=__t.G.me;m.x=-3.0;m.y=-.35;})()"); bot(g)
    for i in range(3): 
        g.evaluate('(n)=>{__play.go(n)}',0); g.wait_for_timeout(500); press(g,'#asks button','큰 그림자'); wait_free(g,120); print('낚시(맞힘) 뒤',lv(),flush=True)
        if lv()[1]==2: break
    g.evaluate("()=>{bot.kbad=2}"); g.evaluate('(n)=>{__play.go(n)}',0); g.wait_for_timeout(500); press(g,'#asks button','작은 그림자'); wait_free(g,120); print('낚시(두 번 틀림) 뒤',lv(),flush=True)
    print('기록',g.evaluate("(()=>{const k=sessionStorage.getItem('nb-kid');return __v0.V.notes[k].map(o=>[o.kind,o.sk,o.ok,o.l])})()"),c.err[:3]); c.close()
