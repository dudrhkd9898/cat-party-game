"""미니게임을 '매끄러운 기기'처럼 돌려 봄: 시계를 한 장에 1/60초씩만 보냄(여기 컴퓨터는 느려서 한 장에 여러 걸음을 가므로, 한 장에 한 걸음일 때만 나는 오류를 놓침).
구경하기로 끝까지. 계산은 매 장 하고 화면은 열 장에 한 번만 그려 빠르게. 끝 화면은 tests/out/smooth_<게임>.png. 먼저 pixel-quilt/tools/build-tv.sh.
실행: python3 tests/smooth_test.py [게임 …=potato] [초=70] [demo = 장면 설명으로]"""
import asyncio, functools, http.server, pathlib, sys, threading
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
CLOCK = "(()=>{ const P=performance,o=P.now.bind(P); let f=null; P.now=()=>f===null?o():f; const r=requestAnimationFrame.bind(window); window.__n=0; window.requestAnimationFrame=(g)=>r(()=>{ if(window.__smooth){ f=(f===null?o():f)+1000/60; __n++; } g(P.now()); }); const G=WebGL2RenderingContext.prototype; for (const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']) { const d=G[k]; G[k]=function(...a){ if(!window.__smooth||__n%10===0) d.apply(this,a); }; } })()"
async def main(names, sec):
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start(); bad = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for k in names:
            g = await b.new_page(viewport={'width': 256, 'height': 144}); err = []; g.on('pageerror', lambda e: err.append((e.stack or str(e))[:400])); g.on('console', lambda m: err.append('console: ' + m.text[:300]) if m.type == 'error' and 'Failed to load resource' not in m.text else None); await g.add_init_script(CLOCK)
            await g.goto(f'http://127.0.0.1:{srv.server_port}/game/{k}-game.html?watch=1&seed=5{DEMO}'); await g.wait_for_selector('canvas', timeout=60000); await g.wait_for_timeout(4000); await g.evaluate('window.__smooth = true'); was = -1
            while (n := await g.evaluate('__n')) < sec * 60 and n != was and not err: was = n; await g.wait_for_timeout(2000)
            await g.evaluate('window.__smooth = false'); await g.wait_for_timeout(1500); await g.screenshot(path=str(ROOT / f'tests/out/smooth_{k}{DEMO[1:5]}.png')); ok = not err and n >= sec * 60; bad += not ok; print('통과' if ok else '✗', k, f'{n / 60:.0f}초', err[:2], flush=True); await g.close()
        await b.close()
    sys.exit(bad)
A = sys.argv[1:]; DEMO = '&demo=1' if 'demo' in A else ''; A = [a for a in A if a != 'demo']; asyncio.run(main([a for a in A if not a.isdigit()] or ['potato'], int(next((a for a in A if a.isdigit()), 70))))
