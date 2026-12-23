"""미니게임을 휴대폰 여러 대로(뜨거운 군고구마, 바다 뗏목): 빌드된 game/title.html(TV) + 가상 휴대폰 3대(빈자리는 컴퓨터 고양이).
시연 → 모두 준비하면 건너뜀 → 자기 휴대폰으로 자기 고양이만 움직임 → 버튼 → 끊기면 컴퓨터가 대신 → 다시 들어오면 이어서 → 사람끼리 등수와 체력을 확인한다.
실행(저장소 맨 위): python tests/mini_test.py   (먼저 pixel-quilt/tools/build-tv.sh. 하나만: … mini_test.py potato|raft)"""
import asyncio, sys
from playwright.async_api import async_playwright
from title_join_test import OUT, Q, serve
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-features=WebRtcHideLocalIpsWithMdns", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); errs = []; bad = []
        def check(name, got, want): print(("통과" if got == want else "실패"), name, got); bad.extend([] if got == want else [name])
        tv = await (await b.new_context(viewport={"width": 640, "height": 360})).new_page(); tv.on("pageerror", lambda e: errs.append(str(e)))
        await tv.goto(f"http://127.0.0.1:8080/game/title.html?{Q}&q=1&lay=0&seed=5&mini=potato"); await tv.wait_for_function("window.__ready && !document.getElementById('join').hidden", timeout=90000)
        url = f"http://127.0.0.1:8080/game/join.html?room={await tv.evaluate('window.__room.code')}&{Q}"; ph = []
        for _ in range(3):
            g = await (await b.new_context(viewport={"width": 390, "height": 760}, is_mobile=True, has_touch=True)).new_page(); g.on("pageerror", lambda e: errs.append(str(e))); await g.add_init_script("window.__way = []; const L = screen.orientation; L.lock = (w) => { window.__way.push(w); return Promise.resolve(); }"); await g.goto(url); await g.wait_for_function("window.__join.state === 'in'", timeout=30000); ph.append(g)
        for g in ph: await g.click("#ready")
        await tv.wait_for_function("document.getElementById('tv').classList.contains('len')", timeout=60000); await tv.wait_for_timeout(1500); await ph[0].click("#start")
        await tv.wait_for_function("window.__potato", timeout=180000); T = "window.__potato"; me = lambda i: tv.evaluate(f"(() => {{ const p = {T}.G.S.players[{i}]; return [p.x, p.y]; }})()")
        await ph[2].wait_for_function("document.querySelector('.mn .ok')?.offsetParent", timeout=30000)
        check("고양이 넷(빈자리는 컴퓨터)", await tv.evaluate(f"{T}.G.S.players.map((p) => p.kind).join()"), "p0,p1,p2,c0"); check("시연 중", await tv.evaluate(f"{T}.phase"), "demo")
        await ph[0].screenshot(path=str(OUT / "pad_mini_how.png"))
        await asyncio.gather(*[g.evaluate("document.querySelector('.mn .ok').click()") for g in ph])
        await tv.wait_for_function(f"{T}.phase !== 'demo'", timeout=20000); check("모두 준비하면 건너뜀", True, True)
        await ph[0].wait_for_function("document.querySelector('.mn.play')", timeout=20000); await tv.wait_for_function(f"{T}.phase === 'go'", timeout=60000)
        check("새 판은 처음부터", await tv.evaluate(f"{T}.G.S.t < 1 && {T}.G.S.players.every((p) => p.alive)"), True)
        await tv.evaluate(f"(() => {{ const S = {T}.G.S; {T}.G.S.__keep = setInterval(() => {{ if (S.pot) {{ S.pot.fuse = 999; }} }}, 50); }})()")   # 확인하는 동안 안 터지게
        # 1P 만 왼쪽으로: 2P·3P 는 가만히
        await tv.evaluate(f"(() => {{ const S = {T}.G.S; S.players[1].x = 1.2; S.players[1].y = -1.1; S.players[2].x = 1.9; S.players[2].y = -1.1; S.players[0].x = 0; S.players[0].y = -1.0; }})()")
        a = [await me(i) for i in range(3)]; box = await ph[0].locator(".mn .stick").bounding_box(); cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        await ph[0].mouse.move(cx, cy); await ph[0].mouse.down(); await ph[0].mouse.move(cx, cy - 70);   # 세로로 쥔 휴대폰에는 돌려 그리므로 화면의 위 = 조이스틱의 왼쪽
        await tv.wait_for_function(f"{T}.G.S.players[0].x < {a[0][0] - 0.25}", timeout=60000)
        z = [await me(i) for i in range(3)]; check("자기 고양이만 왼쪽으로", [z[0][0] < a[0][0] - 0.2, abs(z[1][0] - a[1][0]) < 0.12], [True, True]); await ph[0].screenshot(path=str(OUT / "pad_mini.png")); await tv.screenshot(path=str(OUT / "mini_play.png"))
        await ph[0].mouse.up(); check("전체 화면", await ph[0].evaluate("!!document.fullscreenElement"), True); check("조작 화면은 가로 고정", await ph[0].evaluate("window.__way.at(-1)"), "landscape")
        await ph[0].evaluate("(async () => { Element.prototype.requestFullscreen = null; await document.exitFullscreen(); })()"); await ph[0].wait_for_timeout(400); await ph[0].set_viewport_size({"width": 760, "height": 390}); await ph[0].wait_for_timeout(300); await ph[0].screenshot(path=str(OUT / "pad_mini_wide.png")); box = await ph[0].locator(".mn .stick").bounding_box(); cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2; a = await me(0)
        await ph[0].mouse.move(cx, cy); await ph[0].mouse.down(); await ph[0].mouse.move(cx + 70, cy); await tv.wait_for_function(f"{T}.G.S.players[0].x > {a[0] + 0.25}", timeout=60000); check("가로로 눕히면 그대로", True, True)
        await ph[0].mouse.up(); await tv.wait_for_timeout(1500); s0 = await me(0); await tv.wait_for_timeout(1500); s1 = await me(0); check("손을 떼면 멈춤", abs(s1[0] - s0[0]) < 0.05, True)
        # 버튼: 2P 가 고구마를 들고 던짐
        await tv.evaluate(f"(() => {{ const S = {T}.G.S; if (!S.pot) return; }})()"); await tv.wait_for_function(f"{T}.G.S.pot", timeout=60000)
        await tv.evaluate(f"(() => {{ const S = {T}.G.S, p = S.players[1]; S.pot.state = 'held'; S.pot.holder = 'p1'; p.holdT = S.t; }})()")
        await ph[1].wait_for_function("document.querySelector('.mn .one').textContent === '던지기'", timeout=60000); await ph[1].screenshot(path=str(OUT / "pad_mini_throw.png")); await ph[1].locator(".mn .one").dispatch_event("pointerdown")
        await tv.wait_for_function(f"!({T}.G.S.pot && {T}.G.S.pot.state === 'held' && {T}.G.S.pot.holder === 'p1')", timeout=30000); check("버튼으로 던짐", True, True)
        # 끊김: 컴퓨터가 대신 → 다시 들어오면 이어서
        await ph[2].goto("about:blank"); await tv.wait_for_function("!window.__room.linked(2)", timeout=60000); d = await me(2); await tv.wait_for_function(f"Math.hypot({T}.G.S.players[2].x - {d[0]}, {T}.G.S.players[2].y - {d[1]}) > 0.25", timeout=90000); check("끊기면 컴퓨터가 대신", True, True)
        await ph[2].goto(url); await ph[2].wait_for_function("document.querySelector('.mn.play')", timeout=40000); check("다시 들어오면 조작 화면", await tv.evaluate("window.__room.linked(2)"), True)
        # 끝: 사람끼리 등수, 체력 10·9·8, 말판으로
        await tv.evaluate(f"clearInterval({T}.G.S.__keep)"); await tv.evaluate(f"setInterval(() => {{ const S = {T}.G.S; if (S.pot) S.pot.fuse = Math.min(S.pot.fuse, 2); }}, 100)")
        await tv.wait_for_function(f"{T}.phase === 'end'", timeout=400000); rank = await tv.evaluate(f"{T}.G.ranking().filter((k) => k[0] === 'p').join()"); await tv.wait_for_timeout(800); await tv.screenshot(path=str(OUT / "mini_end.png"))
        await tv.wait_for_function("!document.getElementById('mini').firstChild && window.__board.g.S.players.every((p) => p.rank)", timeout=60000)
        check("사람끼리 등수", await tv.evaluate("[...window.__board.g.S.players].sort((a, b) => a.rank - b.rank).map((p) => p.kind).join()"), rank); check("체력", await tv.evaluate("[...window.__board.g.S.players].sort((a, b) => a.rank - b.rank).map((p) => p.stam)"), [10, 9, 8])
        await ph[0].wait_for_function("document.querySelector('#pad h2')?.offsetParent", timeout=30000); await ph[0].screenshot(path=str(OUT / "pad_mini_after.png")); check("휴대폰은 말판 화면으로", True, True)
        print("errors", errs); print("모두 통과" if not bad and not errs else f"실패 {bad}"); await b.close(); return not bad and not errs
async def raft():
    """바다 뗏목: 휴대폰 2대. 버튼 둘(점프, 밀치기)·위로 휘두르기 = 점프·빠지면 물귀신 버튼 하나·사람끼리 등수"""
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-features=WebRtcHideLocalIpsWithMdns", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); errs = []; bad = []
        def check(name, got, want): print(("통과" if got == want else "실패"), name, got, flush=True); bad.extend([] if got == want else [name])
        tv = await (await b.new_context(viewport={"width": 640, "height": 360})).new_page(); tv.on("pageerror", lambda e: errs.append(str(e)))
        await tv.goto(f"http://127.0.0.1:8080/game/title.html?{Q}&q=1&lay=0&seed=5&mini=raft"); await tv.wait_for_function("window.__ready && !document.getElementById('join').hidden", timeout=90000)
        url = f"http://127.0.0.1:8080/game/join.html?room={await tv.evaluate('window.__room.code')}&{Q}"; ph = []
        for _ in range(2):
            g = await (await b.new_context(viewport={"width": 760, "height": 390}, is_mobile=True, has_touch=True)).new_page(); g.on("pageerror", lambda e: errs.append(str(e))); await g.goto(url); await g.wait_for_function("window.__join.state === 'in'", timeout=30000); ph.append(g)
        for g in ph: await g.click("#ready")
        await tv.wait_for_function("document.getElementById('tv').classList.contains('len')", timeout=60000); await tv.wait_for_timeout(1500); await ph[0].click("#start")
        await tv.wait_for_function("window.__raft", timeout=180000); T = "window.__raft"; P = f"{T}.G.S.players"
        await ph[1].wait_for_function("document.querySelector('.mn .ok')?.offsetParent", timeout=30000); check("고양이 넷(빈자리는 컴퓨터)", await tv.evaluate(f"{P}.map((p) => p.kind).join()"), "p0,p1,c0,c1")
        await asyncio.gather(*[g.evaluate("document.querySelector('.mn .ok').click()") for g in ph])
        await tv.wait_for_function(f"{T}.phase === 'go'", timeout=60000); await ph[0].wait_for_function("document.querySelector('.mn.play')", timeout=20000)
        check("새 판은 온전한 뗏목에서", await tv.evaluate(f"[{T}.G.S.cells.reduce((a, c) => a + c, 0), {P}.every((p) => !p.ghost)]"), [165, True]); check("버튼 둘", await ph[0].evaluate("[...document.querySelectorAll('.mn .act')].map((b) => !b.offsetParent ? '' : b.textContent).sort().join()"), "밀치기,점프")
        # 확인하는 동안: 물고기·상어·파도 없음, 컴퓨터 고양이는 멀리
        await tv.evaluate(f"(() => {{ window.__ev = {{}}; const S = {T}.G.S; S.nextBite = S.nextBig = S.nextSmall = S.nextWave = 1e9; S.dur = 1e9; S.swell = {{ dx: 0, dy: 0, warn: 0, go: 1e9, end: 1e9 }}; window.__iv = setInterval(() => {{ const p = S.players; if (p[0].jumpT >= 0) window.__ev.j0 = 1; if (p[1].jumpT >= 0) window.__ev.j1 = 1; if (p[1].pushT > 0) window.__ev.p1 = 1; p[2].x = -1.2; p[3].x = 1.2; }}, 15); p0 = S.players[0]; p0.x = 0; p0.y = 0; S.players[1].x = 0.5; S.players[1].y = 0.5; }})()")
        x0 = await tv.evaluate(f"{P}[0].x"); box = await ph[0].locator(".mn .stick").bounding_box(); cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        await ph[0].mouse.move(cx, cy); await ph[0].mouse.down(); await ph[0].mouse.move(cx - 60, cy); await tv.wait_for_function(f"{P}[0].x < {x0 - 0.2}", timeout=60000); await ph[0].mouse.up(); check("조이스틱으로 자기 고양이", True, True)
        await ph[0].locator(".mn .one").dispatch_event("pointerdown"); await tv.wait_for_function("window.__ev.j0", timeout=30000); check("점프 버튼", await tv.evaluate("window.__ev.j1 || 0"), 0)
        await ph[1].evaluate("(async () => { const E = (y) => dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x: 0, y, z: 0 }, accelerationIncludingGravity: { x: 0, y: y + 9.8, z: 0 } })); for (const y of [0, 14, 20, 10, 0]) { E(y); await new Promise((r) => setTimeout(r, 30)); } })()"); await tv.wait_for_function("window.__ev.j1", timeout=30000); check("위로 휘두르면 점프", await tv.evaluate("window.__ev.p1 || 0"), 0)
        await ph[1].locator(".mn .two").dispatch_event("pointerdown"); await tv.wait_for_function("window.__ev.p1", timeout=30000); check("밀치기 버튼", True, True); await ph[0].screenshot(path=str(OUT / "pad_raft.png")); await tv.screenshot(path=str(OUT / "raft_play.png"))
        await tv.evaluate(f"(() => {{ const p = {P}[1]; p.x = 2.2; p.y = 0; }})()"); await tv.wait_for_function(f"{P}[1].ghost", timeout=60000); await ph[1].wait_for_function("document.querySelector('.mn .one').textContent === '폴짝' && !document.querySelector('.mn .two').offsetParent", timeout=30000); check("빠지면 버튼 하나(폴짝)", True, True)
        await tv.evaluate(f"(() => {{ {P}[1].ghostCd = 0; }})()"); await ph[1].locator(".mn .one").dispatch_event("pointerdown"); await tv.wait_for_function(f"{T}.G.S.ripples.length > 0", timeout=30000); check("물귀신이 물결을 일으킴", True, True)
        await tv.evaluate(f"(() => {{ clearInterval(window.__iv); const S = {T}.G.S; S.dur = S.t + 0.2; }})()"); await tv.wait_for_function(f"{T}.phase === 'end'", timeout=60000); await tv.wait_for_timeout(600); await tv.screenshot(path=str(OUT / "raft_end.png"))
        await tv.wait_for_function("!document.getElementById('mini').firstChild && window.__board.g.S.players.every((p) => p.rank)", timeout=60000); check("사람끼리 등수와 체력", await tv.evaluate("[...window.__board.g.S.players].sort((a, b) => a.rank - b.rank).map((p) => p.kind + p.stam).join()"), "p010,p19")
        await ph[0].wait_for_function("document.querySelector('#pad h2')?.offsetParent", timeout=30000); check("휴대폰은 말판 화면으로", True, True)
        print("errors", errs); print("모두 통과" if not bad and not errs else f"실패 {bad}"); await b.close(); return not bad and not errs
async def both(): return all([await f() for f in ([main] if "potato" in sys.argv else [raft] if "raft" in sys.argv else [main, raft])])
if __name__ == "__main__": serve(both)
