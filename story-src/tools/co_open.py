# TV 한 대와 패드 세 대를 한꺼번에 열어 봄(로컬 서버와 로컬 브로커). 화면은 필요할 때만 그림
import sys, json, time, os, glob
from playwright.sync_api import sync_playwright
B='b=ws://127.0.0.1:9101,ws://127.0.0.1:9102'; ROOT=os.environ.get('ROOT','co')
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required']
class Class:
    """TV 와 패드들. gate=True 면 들어오는 문(gate.js)까지 그대로 시험함(아니면 free=1 로 지나감)"""
    def __init__(s, p, room, tv=(1280,720), pads=((800,1165),(1165,800),(800,1165)), step=None, extra='', quick=True, gate=False, ch=int(os.environ.get("CH","1"))):
        s.b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); s.G=[]; s.err=[]; s.p=p
        L=([('tv',tv)] if tv else [])+[('p%d'%i,q) for i,q in enumerate(pads)]; s.names=[n for n,_ in L]
        for i,(n,wh) in enumerate(L):
            u=f'http://127.0.0.1:5500/{ROOT}/index.html?{B}&r={room}'+('&quick=1' if quick else '' if gate else '&free=1')+('&tv=1' if n=='tv' else '')+extra+(f'&ch={ch}' if ch>1 and i==0 else '')+(f'&step={step}' if step and i==0 else ''); s.G.append(s.page(n,wh,u))
    def page(s,n,wh,u):
        c=s.b.new_context(viewport={'width':wh[0],'height':wh[1]},device_scale_factor=1); g=c.new_page(); g.on('pageerror',lambda e,n=n:s.say(n,'ERR '+str(e)[:700]+' '+(getattr(e,'stack',None) or '')[:500])); g.on('console',lambda m,n=n:s.say(n,m.type+' '+m.text[:500]) if m.type=='error' and 'favicon' not in m.text and '404' not in m.text else None); g.goto(u); g.url0=u; return g
    def say(s,n,t): s.err.append((n,t)); print('!!',n,t)
    def __getitem__(s,k): return s.G[s.names.index(k)] if isinstance(k,str) else s.G[k]
    def snap(s,g,path): g.evaluate("(()=>{const b=__t.G.blind,d=__t.G.dark,r=__t.G.rush; __t.G.blind=false; if(!d) __t.G.dark=false; __t.frame(1e-6); __t.G.blind=b; })()"); g.screenshot(path=path)
    def close(s): s.b.close()
