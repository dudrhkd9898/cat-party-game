"""미니게임을 휴대폰 여러 대로(뜨거운 군고구마, 바다 뗏목, 방울 훔치기, 물고기 선별 기계, 종이배, 안개 미로, 덤불 숨바꼭질): 빌드된 game/title.html(TV) + 가상 휴대폰 3대(빈자리는 컴퓨터 고양이).
시연 → 모두 준비하면 건너뜀 → 자기 휴대폰으로 자기 고양이만 움직임 → 버튼 → 끊기면 컴퓨터가 대신 → 다시 들어오면 이어서 → 사람끼리 등수와 체력을 확인한다.
실행(저장소 맨 위): python tests/mini_test.py   (먼저 pixel-quilt/tools/build-tv.sh. 하나만: … mini_test.py potato|raft|bell|dog|fish|boat|fog|hide|pull|mugung|dye|catnip|grill|yarn)"""
import asyncio, sys
from playwright.async_api import async_playwright
from title_join_test import OUT, Q, drop_out, serve
RINGS = "window.__sfx.log.map((x) => x[1]).filter((n) => n.startsWith('ready')).slice(3).join(' ')"      # 타이틀에서 셋이 준비한 뒤로 난 준비 소리
async def start(tv, ph):
    """역할을 고른 뒤의 연습: 저마다 '준비'를 눌러 진짜 판으로"""
    await tv.wait_for_function("window.__board.mini?.team.trial", timeout=120000)
    for g in ph:
        await g.wait_for_function("(() => { const b = document.querySelector('.mn .rdyb'); return b && !b.hidden && b.textContent === '준비'; })()", timeout=120000); await g.evaluate("document.querySelector('.mn .rdyb').click()"); await g.wait_for_function("window.__join.state === 'in'", timeout=20000)
    await tv.wait_for_function("window.__board.mini && !window.__board.mini.team.trial && !document.getElementById('tv').classList.contains('load')", timeout=120000)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-features=WebRtcHideLocalIpsWithMdns", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); errs = []; bad = []
        def check(name, got, want): print(("통과" if got == want else "실패"), name, got); bad.extend([] if got == want else [name])
        tv = await (await b.new_context(viewport={"width": 640, "height": 360})).new_page(); tv.on("pageerror", lambda e: errs.append(str(e)))
        await tv.goto(f"http://127.0.0.1:8080/game/title.html?{Q}&q=1&lay=0&seed=5&mini=potato&intro=0"); await tv.wait_for_function("window.__ready && !document.getElementById('join').hidden", timeout=90000)
        url = f"http://127.0.0.1:8080/game/join.html?room={await tv.evaluate('window.__room.code')}&{Q}"; ph = []
        for _ in range(3):
            g = await (await b.new_context(viewport={"width": 390, "height": 760}, is_mobile=True, has_touch=True)).new_page(); await g.add_init_script("try { localStorage.setItem('catparty-face', 'pic') } catch { /* 저장 못 함 */ }"); g.on("pageerror", lambda e: errs.append(str(e))); await g.add_init_script("window.__way = []; const L = screen.orientation; L.lock = (w) => { window.__way.push(w); return Promise.resolve(); }"); await g.goto(url); await g.wait_for_function("window.__join.state === 'in'", timeout=30000); ph.append(g)
        for g in ph: await g.click("#ready")
        await tv.wait_for_function("document.getElementById('tv').classList.contains('len')", timeout=60000); await tv.wait_for_timeout(1500); await ph[0].click("#start")
        await tv.wait_for_function("window.__potato", timeout=180000); T = "window.__potato"; me = lambda i: tv.evaluate(f"(() => {{ const p = {T}.G.S.players[{i}]; return [p.x, p.y]; }})()")
        await ph[2].wait_for_function("document.querySelector('.mn .ok')?.offsetParent", timeout=30000)
        check("고양이 넷(빈자리는 컴퓨터)", await tv.evaluate(f"{T}.G.S.players.map((p) => p.kind).join()"), "p0,p1,p2,c0"); check("시연 중", await tv.evaluate(f"{T}.phase"), "demo")
        await ph[0].screenshot(path=str(OUT / "pad_mini_how.png"))
        await asyncio.gather(*[g.evaluate("document.querySelector('.mn .ok').click()") for g in ph])
        await tv.wait_for_function(f"{T}.phase !== 'demo'", timeout=20000); check("모두 준비하면 건너뜀", True, True); check("준비 소리가 차례로 올라감", await tv.evaluate(RINGS), "ready1 ready2 ready3")
        await ph[0].wait_for_function("document.querySelector('.mn.play')", timeout=20000); await tv.wait_for_function(f"{T}.phase === 'go'", timeout=60000); await tv.wait_for_timeout(500); check("장작 소리가 깔림", await tv.evaluate("window.__sfx.loops.join()"), "loop-fire")
        check("새 판은 처음부터", await tv.evaluate(f"{T}.G.S.t < 1 && {T}.G.S.players.every((p) => p.alive)"), True)
        await tv.evaluate(f"(() => {{ const S = {T}.G.S; {T}.G.S.__keep = setInterval(() => {{ if (S.pot) {{ S.pot.fuse = 999; }} Object.assign(S.players[3], {{ x: 3.3, y: 1.8, vx: 0, vy: 0 }}); }}, 50); }})()")   # 확인하는 동안 안 터지게, 컴퓨터 고양이가 와서 부딪치지 않게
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
        # 버튼 = 점프, 고구마를 든 2P 가 3P 에게 닿으면 넘어가고 둘 다 튕겨 나감
        await tv.wait_for_function(f"{T}.G.S.pot", timeout=60000)
        await ph[1].wait_for_function("document.querySelector('.mn .one').textContent === '점프'", timeout=60000); await ph[1].screenshot(path=str(OUT / "pad_mini_jump.png"))
        await tv.evaluate(f"(() => {{ const p = {T}.G.S.players[1]; window.__top = 0; setInterval(() => {{ window.__top = Math.max(window.__top, p.z); }}, 10); }})()"); await ph[1].locator(".mn .one").dispatch_event("pointerdown"); await tv.wait_for_function("window.__top > 0.4", timeout=30000); check("버튼으로 점프", True, True); await ph[1].locator(".mn .one").dispatch_event("pointerup"); await tv.wait_for_function(f"!{T}.G.S.players[1].air", timeout=30000)
        await tv.evaluate(f"(() => {{ const S = {T}.G.S, p = S.players[1], q = S.players[2]; S.pot.state = 'held'; S.pot.holder = 'p1'; S.pot.born = S.t; p.holdT = S.t - 2; p.x = -0.1; p.y = q.y = -1.8; q.x = 0.15; p.z = q.z = 0; }})()")
        await tv.wait_for_function(f"{T}.G.S.pot.holder === 'p2'", timeout=30000); await tv.wait_for_timeout(1500); check("닿아서 넘김", True, True); check("서로 튕겨 나감", await tv.evaluate(f"(() => {{ const [, p, q] = {T}.G.S.players; return p.alive && q.alive && Math.hypot(p.x - q.x, p.y - q.y) > 2; }})()"), True)
        # 끊김: 컴퓨터가 대신 → 다시 들어오면 이어서
        await ph[2].goto("about:blank"); await tv.wait_for_function("!window.__room.linked(2)", timeout=60000); await drop_out(tv, ph[0]); d = await me(2); await tv.wait_for_function(f"Math.hypot({T}.G.S.players[2].x - {d[0]}, {T}.G.S.players[2].y - {d[1]}) > 0.25", timeout=90000); check("끊기면 컴퓨터가 대신", True, True)
        await ph[2].goto(url); await ph[2].wait_for_function("document.querySelector('.mn.play')", timeout=40000); check("다시 들어오면 조작 화면", await tv.evaluate("window.__room.linked(2)"), True)
        # 끝: 사람끼리 등수, 체력 10·9·8, 말판으로
        await tv.evaluate(f"clearInterval({T}.G.S.__keep)"); await tv.evaluate(f"setInterval(() => {{ const S = {T}.G.S; if (S.pot) S.pot.fuse = Math.min(S.pot.fuse, 2); }}, 100)")
        await tv.wait_for_function(f"{T}.phase === 'end'", timeout=400000); rank = await tv.evaluate(f"{T}.G.ranking().filter((k) => k[0] === 'p').join()"); await tv.wait_for_timeout(800); check("끝나면 장작 소리도 꺼짐", await tv.evaluate("window.__sfx.loops.includes('loop-fire')"), False); await tv.screenshot(path=str(OUT / "mini_end.png"))
        await tv.wait_for_function("!document.getElementById('mini').firstChild && window.__board.g.S.players.every((p) => p.rank)", timeout=60000)
        check("사람끼리 등수", await tv.evaluate("[...window.__board.g.S.players].sort((a, b) => a.rank - b.rank).map((p) => p.kind).join()"), rank); check("체력", await tv.evaluate("[...window.__board.g.S.players].sort((a, b) => a.rank - b.rank).map((p) => p.stam)"), [10, 9, 8])
        # 꼴찌면 상자 화면(.th)이 먼저 나옴
        await ph[0].wait_for_function("[...document.querySelectorAll('#pad h2, #pad .th')].some((e) => e.offsetParent)", timeout=30000); await ph[0].screenshot(path=str(OUT / "pad_mini_after.png")); check("휴대폰은 말판 화면으로", True, True)
        print("errors", errs); print("모두 통과" if not bad and not errs else f"실패 {bad}"); await b.close(); return not bad and not errs
async def raft():
    """바다 뗏목: 휴대폰 2대. 버튼 둘(점프, 밀치기)·위로 휘두르기 = 점프·빠지면 물귀신 버튼 하나·사람끼리 등수"""
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-features=WebRtcHideLocalIpsWithMdns", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); errs = []; bad = []
        def check(name, got, want): print(("통과" if got == want else "실패"), name, got, flush=True); bad.extend([] if got == want else [name])
        tv = await (await b.new_context(viewport={"width": 640, "height": 360})).new_page(); tv.on("pageerror", lambda e: errs.append(str(e)))
        await tv.goto(f"http://127.0.0.1:8080/game/title.html?{Q}&q=1&lay=0&seed=5&mini=raft&intro=0"); await tv.wait_for_function("window.__ready && !document.getElementById('join').hidden", timeout=90000)
        url = f"http://127.0.0.1:8080/game/join.html?room={await tv.evaluate('window.__room.code')}&{Q}"; ph = []
        for _ in range(2):
            g = await (await b.new_context(viewport={"width": 760, "height": 390}, is_mobile=True, has_touch=True)).new_page(); await g.add_init_script("try { localStorage.setItem('catparty-face', 'pic') } catch { /* 저장 못 함 */ }"); g.on("pageerror", lambda e: errs.append(str(e))); await g.goto(url); await g.wait_for_function("window.__join.state === 'in'", timeout=30000); ph.append(g)
        for g in ph: await g.click("#ready")
        await tv.wait_for_function("document.getElementById('tv').classList.contains('len')", timeout=60000); await tv.wait_for_timeout(1500); await ph[0].click("#start")
        await tv.wait_for_function("window.__raft", timeout=180000); T = "window.__raft"; P = f"{T}.G.S.players"
        await ph[1].wait_for_function("document.querySelector('.mn .ok')?.offsetParent", timeout=30000); check("고양이 넷(빈자리는 컴퓨터)", await tv.evaluate(f"{P}.map((p) => p.kind).join()"), "p0,p1,c0,c1")
        await asyncio.gather(*[g.evaluate("document.querySelector('.mn .ok').click()") for g in ph])
        await tv.wait_for_function(f"{T}.phase === 'go'", timeout=60000); await ph[0].wait_for_function("document.querySelector('.mn.play')", timeout=20000)
        check("새 판은 온전한 뗏목에서", await tv.evaluate(f"[{T}.G.S.cells.reduce((a, c) => a + c, 0), {P}.every((p) => !p.ghost)]"), [165, True]); check("버튼 둘", await ph[0].evaluate("[...document.querySelectorAll('.mn .act')].map((b) => !b.offsetParent ? '' : b.textContent).sort().join()"), "때리기,점프")
        # 확인하는 동안: 물고기·상어·파도 없음, 컴퓨터 고양이는 멀리
        await tv.evaluate(f"(() => {{ window.__ev = {{}}; const S = {T}.G.S; S.nextBite = S.nextBig = S.nextSmall = S.nextWave = 1e9; S.dur = 1e9; S.swell = {{ dx: 0, dy: 0, warn: 0, go: 1e9, end: 1e9 }}; window.__iv = setInterval(() => {{ const p = S.players; if (p[0].jumpT >= 0) window.__ev.j0 = 1; if (p[1].jumpT >= 0) window.__ev.j1 = 1; if (p[1].pushT > 0) window.__ev.p1 = 1; p[2].x = -1.2; p[3].x = 1.2; }}, 15); p0 = S.players[0]; p0.x = 0; p0.y = 0; S.players[1].x = 0.5; S.players[1].y = 0.5; }})()")
        x0 = await tv.evaluate(f"{P}[0].x"); box = await ph[0].locator(".mn .stick").bounding_box(); cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        await ph[0].mouse.move(cx, cy); await ph[0].mouse.down(); await ph[0].mouse.move(cx - 60, cy); await tv.wait_for_function(f"{P}[0].x < {x0 - 0.2}", timeout=60000); await ph[0].mouse.up(); check("조이스틱으로 자기 고양이", True, True)
        await ph[0].locator(".mn .one").dispatch_event("pointerdown"); await tv.wait_for_function("window.__ev.j0", timeout=30000); check("점프 버튼", await tv.evaluate("window.__ev.j1 || 0"), 0)
        await ph[1].evaluate("(async () => { const E = (y) => dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x: 0, y, z: 0 }, accelerationIncludingGravity: { x: 0, y: y + 9.8, z: 0 } })); for (const y of [0, 14, 20, 10, 0]) { E(y); await new Promise((r) => setTimeout(r, 30)); } })()"); await tv.wait_for_function("window.__ev.j1", timeout=30000); check("위로 휘두르면 점프", await tv.evaluate("window.__ev.p1 || 0"), 0)
        await ph[1].locator(".mn .two").dispatch_event("pointerdown"); await tv.wait_for_function("window.__ev.p1", timeout=30000); check("때리기 버튼", True, True); await ph[0].screenshot(path=str(OUT / "pad_raft.png")); await tv.screenshot(path=str(OUT / "raft_play.png"))
        await tv.evaluate(f"(() => {{ const p = {P}[1]; p.x = 2.2; p.y = 0; }})()"); await tv.wait_for_function(f"{P}[1].ghost", timeout=60000); await ph[1].wait_for_function("document.querySelector('.mn .one').textContent === '폴짝' && !document.querySelector('.mn .two').offsetParent", timeout=30000); check("빠지면 버튼 하나(폴짝)", True, True)
        await tv.evaluate(f"(() => {{ {P}[1].ghostCd = 0; }})()"); await ph[1].locator(".mn .one").dispatch_event("pointerdown"); await tv.wait_for_function(f"{T}.G.S.ripples.length > 0", timeout=30000); check("물귀신이 물결을 일으킴", True, True)
        await tv.evaluate(f"(() => {{ clearInterval(window.__iv); const S = {T}.G.S; S.dur = S.t + 0.2; }})()"); await tv.wait_for_function(f"{T}.phase === 'end'", timeout=60000); await tv.wait_for_timeout(600); await tv.screenshot(path=str(OUT / "raft_end.png"))
        await tv.wait_for_function("!document.getElementById('mini').firstChild && window.__board.g.S.players.every((p) => p.rank)", timeout=60000); check("사람끼리 등수와 체력", await tv.evaluate("[...window.__board.g.S.players].sort((a, b) => a.rank - b.rank).map((p) => p.kind + p.stam).join()"), "p010,p19")
        await ph[0].wait_for_function("[...document.querySelectorAll('#pad h2, #pad .th')].some((e) => e.offsetParent)", timeout=30000); check("휴대폰은 말판 화면으로", True, True)
        print("errors", errs); print("모두 통과" if not bad and not errs else f"실패 {bad}"); await b.close(); return not bad and not errs
ARGS = ["--disable-features=WebRtcHideLocalIpsWithMdns", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
async def team(game):
    """2대2 와 왕 사냥: 휴대폰 3대(빈자리는 컴퓨터). 역할이 겹치면 준비가 안 됨 → 바꾸면 됨 → 고른 역할의 조작 화면 → 조작이 자기 것만 움직임 → 이긴 팀·진 팀 체력"""
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS); errs = []; bad = []; T = f"window.__{game}"; S = {"fish": f"{T}.M.S", "boat": f"{T}.B.S"}.get(game, f"{T}.G.S"); P = f"{S}.players"
        def check(name, got, want): print(("통과" if got == want else "실패"), f"[{game}] {name}", got, flush=True); bad.extend([] if got == want else [name])
        tv = await (await b.new_context(viewport={"width": 640, "height": 360})).new_page(); tv.on("pageerror", lambda e: errs.append(str(e)))
        await tv.goto(f"http://127.0.0.1:8080/game/title.html?{Q}&q=1&lay=0&seed=5&mini={game}&intro=0"); await tv.wait_for_function("window.__ready && !document.getElementById('join').hidden", timeout=90000)
        url = f"http://127.0.0.1:8080/game/join.html?room={await tv.evaluate('window.__room.code')}&{Q}"; ph = []
        for _ in range(3):
            g = await (await b.new_context(viewport={"width": 760, "height": 390}, is_mobile=True, has_touch=True)).new_page(); await g.add_init_script("try { localStorage.setItem('catparty-face', 'pic') } catch { /* 저장 못 함 */ }"); g.on("pageerror", lambda e: errs.append(str(e))); await g.goto(url); await g.wait_for_function("window.__join.state === 'in'", timeout=30000); ph.append(g)
        for g in ph: await g.click("#ready")
        await tv.wait_for_function("document.getElementById('tv').classList.contains('len')", timeout=60000); await tv.wait_for_timeout(1500); await ph[0].click("#start"); await tv.wait_for_function(T, timeout=240000)
        for g in ph: await g.wait_for_function("document.querySelector('.mn .talk')?.offsetParent", timeout=60000)
        ok = lambda g: g.evaluate("(() => { const b = document.querySelector('.mn .ok'); return [b.textContent, b.disabled]; })()")
        async def pick(g, i): await g.evaluate(f"document.querySelectorAll('.mn .rs button')[{i}].click()"); await g.wait_for_function(f"document.querySelectorAll('.mn .rs button')[{i}].classList.contains('on')", timeout=20000)
        go = lambda L: asyncio.gather(*[g.evaluate("document.querySelector('.mn .ok').click()") for g in L]); mates = "document.querySelectorAll('.mn .rs button')"
        if game != "hide":      # 말판 순위: 1P + 컴퓨터 대 2P + 3P. 시연을 모두 넘기면 역할 고르기 화면
            check("시연은 넘기기", await ok(ph[0]), ["넘기기", False]); await go(ph); await tv.wait_for_function("document.querySelector('.rp')", timeout=60000)
            for g in ph: await g.wait_for_function("document.querySelector('.mn .talk.sides')?.offsetParent", timeout=30000)
            check("고르기 전에는 준비 못 함", await ok(ph[0]), ["준비", True]); await pick(ph[0], 0); check("컴퓨터 짝은 남은 쪽으로", await tv.evaluate("document.querySelector('.rp .tk[data-k=c0]').classList.contains('r')"), True)
            await pick(ph[1], 0); await pick(ph[2], 0); await go([ph[1]]); await ph[2].wait_for_function(f"{mates}[0].disabled && {mates}[1].classList.contains('on')", timeout=20000); check("짝이 먼저 준비하면 반대쪽으로 밀려남", await ok(ph[2]), ["준비", False])
            await tv.wait_for_timeout(700); await ph[1].screenshot(path=str(OUT / f"pad_{game}_talk.png")); await ph[2].screenshot(path=str(OUT / f"pad_{game}_talk2.png")); await tv.screenshot(path=str(OUT / f"{game}_talk.png"))
            await go([ph[1]]); await ph[2].wait_for_function(f"!{mates}[0].disabled", timeout=20000); check("준비 취소", await ok(ph[1]), ["준비", False]); await go([ph[1]]); await ph[2].wait_for_function(f"{mates}[0].disabled", timeout=20000); await go([ph[0], ph[2]]); await tv.wait_for_timeout(500); check("준비 소리: 시연 넘기기, 역할 고르기", await tv.evaluate(RINGS), "ready1 ready2 ready3 ready1 ready-off ready1 ready2 ready3")
        else: await go(ph)
        if game == "boat":      # 사수(3P)는 휴대폰 화면이 위로 가게 쥐고 다섯 곳을 겨눠 맞춤
            await ph[2].evaluate("window.__E = (h, e) => { const q = (screen.orientation.angle || 0) === 90; for (let i = 0; i < 8; i++) dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: (720 - h) % 360, beta: q ? 0 : e, gamma: q ? -e : 0 })); }; window.__E(30, 0)")
            await tv.wait_for_function(f"{T}.phase === 'cal'", timeout=120000)
            for n, (u, v) in enumerate([(-.84, .76), (.84, .76), (-.84, -.76), (.84, -.76), (0, 0)]):
                await ph[2].wait_for_function(f"document.querySelector('.mn .aim').dataset.i === '{n}'", timeout=60000); await tv.wait_for_timeout(300)
                if n == 1: await tv.screenshot(path=str(OUT / "boat_cal.png")); await ph[2].screenshot(path=str(OUT / "pad_boat_cal.png"))
                await ph[2].evaluate(f"window.__E(30 + {u} * 14, 5 + {v} * 9)"); await ph[2].locator(".mn .one").dispatch_event("pointerdown")
            await start(tv, ph); await ph[2].wait_for_function("document.querySelector('.mn .aim').dataset.i === '4'", timeout=60000); await tv.wait_for_timeout(300); await ph[2].locator(".mn .one").dispatch_event("pointerdown")      # 진짜 판에서는 가운데 한 번만
        elif game != "hide": await start(tv, ph)
        await tv.wait_for_function(f"{T}.phase === 'go'", timeout=120000)
        for g in ph: await g.wait_for_function("document.querySelector('.mn.play')", timeout=30000)
        see = lambda g: g.evaluate("['stick', 'bar', 'oars', 'aim', 'canvas'].filter((c) => document.querySelector('.mn ' + (c === 'canvas' ? '> canvas' : '.' + c)).offsetParent).join()"); K = await tv.evaluate(f"{P}.map((p) => [p.kind, p.team, p.role || p.axis || (p.king ? 'king' : 'hunter')].join(':')).sort()")
        async def drag(g, sel, dx, dy, hold=600):
            x = await g.locator(sel).bounding_box(); cx, cy = x["x"] + x["width"] / 2, x["y"] + x["height"] / 2; await g.mouse.move(cx, cy); await g.mouse.down(); await g.mouse.move(cx + dx / 2, cy + dy / 2); await g.mouse.move(cx + dx, cy + dy); await g.wait_for_timeout(hold); return lambda: g.mouse.up()
        me = lambda i, f: f"{P}.find((p) => p.kind === 'p{i}').{f}"
        await tv.screenshot(path=str(OUT / f"{game}_play.png")); [await g.screenshot(path=str(OUT / f"pad_{game}_{i}.png")) for i, g in enumerate(ph)]
        if game == "fish":
            check("고른 레버", [k for k in K if k[0] == "p"], ["p0:0:x", "p1:1:x", "p2:1:y"]); check("조작 화면은 레버", [await see(g) for g in ph], ["bar"] * 3); up = await drag(ph[0], ".mn .bar", 120, 0, 100); await tv.wait_for_function(f"{me(0, 'inp')} > 0.6", timeout=30000); check("레버를 밀면 자기 축만", await tv.evaluate(f"Math.abs({me(1, 'inp')}) + Math.abs({me(2, 'inp')}) < 0.05"), True); await up(); await tv.wait_for_function(f"Math.abs({me(0, 'inp')}) < 0.05", timeout=30000)
            await tv.evaluate(f"(() => {{ {S}.t = 29.9; }})()"); await ph[0].wait_for_function("document.querySelector('.mn .bar').classList.contains('v')", timeout=60000); check("고장 뒤 레버가 바뀜", await see(ph[0]), "bar")
        if game == "boat":
            check("고른 역할", [k for k in K if k[0] == "p"], ["p0:0:drive", "p1:1:drive", "p2:1:gun"]); check("조작 화면", [await see(g) for g in ph], ["oars", "oars", "aim"]); await tv.evaluate(f"(() => {{ {S}.pre = Math.min({S}.pre, 0.05); }})()"); await tv.wait_for_function(f"{S}.pre <= 0", timeout=30000); n = await tv.evaluate(me(0, "strokes")); up = await drag(ph[0], ".mn .oars div:first-child", 0, 70, 50); await up(); await tv.wait_for_function(f"{me(0, 'strokes')} > {n}", timeout=30000); check("쓸면 자기 배만 저음", await tv.evaluate(me(1, "strokes")), 0)
            async def at(u, v): await ph[2].evaluate(f"(async () => {{ for (let i = 0; i < 12; i++) {{ window.__E(30 + {u} * 14, 5 + {v} * 9); await new Promise((r) => setTimeout(r, 40)); }} }})()"); await tv.wait_for_timeout(900); return await tv.evaluate(f"[{me(2, 'aim.yaw')}, {me(2, 'aim.dist')}]")
            lo, hi, lf, rt = await at(.5, -.7), await at(.5, .1), await at(.15, -.3), await at(.85, -.3); check("위를 겨누면 멀리", hi[1] > lo[1] + 0.5, True); check("오른쪽을 겨누면 오른쪽", rt[0] < lf[0] - 0.1, True); print("   ", lo, hi, lf, rt)
            await ph[2].locator(".mn .one").dispatch_event("pointerdown"); await tv.wait_for_function(f"{me(2, 'firing')}", timeout=30000); await ph[2].locator(".mn .one").dispatch_event("pointerup"); await tv.wait_for_function(f"!{me(2, 'firing')}", timeout=30000); check("누르는 동안만 쏨", True, True)
        if game == "fog":
            for g in ph: await g.wait_for_function("document.querySelector('.mn.scened .scene canvas')", timeout=60000)
            await tv.wait_for_timeout(1500); near = []
            for i, g in enumerate(ph): await g.screenshot(path=str(OUT / f"pad_fog_view_{i}.png"))
            check("휴대폰에도 우리 팀 화면", [await g.evaluate("!!document.querySelector('.mn .scene .bhalf.one')") for g in ph], [True] * 3)
            for g in ph: await g.wait_for_function("window.__join.state === 'in' && [...document.querySelectorAll('.mn .stick, .mn .aim')].some((e) => e.offsetParent)", timeout=60000)      # 시험 기계가 느려 잠깐 끊겼다 이어지는 때를 기다림
            a = await tv.evaluate(f"{me(0, 'team')}"); me_t = await tv.evaluate(f"{me(1, 'team')}"); check("조작 화면", [await see(g) for g in ph], ["stick", "stick", "aim"]); y = await tv.evaluate(f"{S}.yaw[{me_t}]")
            await ph[2].evaluate("(async () => { const E = (a) => dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: a, beta: 0, gamma: -89 })); for (let a = 90; a >= 50; a -= 4) { E(a); await new Promise((r) => setTimeout(r, 30)); } })()"); await tv.wait_for_function(f"Math.abs({S}.yaw[{me_t}] - {y}) > 0.45", timeout=30000); check("휴대폰을 돌리면 그 팀 화면이 돎", True, True)
            o = f"[{S}.cat, {S}.mon][{a}]"; q = await tv.evaluate(f"[{o}.x, {o}.y]"); up = await drag(ph[0], ".mn .stick", 0, -60, 100); await tv.wait_for_function(f"Math.hypot({o}.x - {q[0]}, {o}.y - {q[1]}) > 0.15", timeout=60000); await up(); check("조이스틱으로 움직임", True, True)
        if game == "hide":
            check("왕과 사냥꾼", K, ["c0::hunter", "p0::king", "p1::hunter", "p2::hunter"]); check("왕만 지도", [await see(g) for g in ph], ["stick,canvas", "stick", "stick"]); await tv.wait_for_function(f"{S}.t > 3.2", timeout=60000); q = await tv.evaluate(me(0, "x")); up = await drag(ph[0], ".mn .stick", 60, 0, 100); await tv.wait_for_function(f"{me(0, 'x')} > {q} + 0.15", timeout=60000); await up(); check("왕이 움직임", True, True)
            await ph[1].locator(".mn .one").dispatch_event("pointerdown"); await tv.wait_for_function(f"{me(1, 'hamT')} > 0", timeout=30000); check("뿅망치는 누른 사냥꾼만", await tv.evaluate(f"{me(2, 'hamT')} < 0"), True)
            for ph1, want in (("sunset", "loop-wind"), ("night", "loop-night")): await tv.evaluate(f"{S}.events.push({{ type: 'phase', phase: '{ph1}' }})"); await tv.wait_for_function(f"window.__sfx.loops.join() === '{want}'", timeout=30000); check("노을은 바람, 밤은 풀벌레" + f"({ph1})", True, True)
        await tv.evaluate(f"(() => {{ const S = {S}; S.dur = S.t + 0.2; if ('{game}' === 'fog') S.t = 89.9; }})()"); await tv.wait_for_function(f"{T}.phase === 'end'", timeout=90000); await tv.wait_for_timeout(700); check("끝나면 바람도 풀벌레도 꺼짐", await tv.evaluate("window.__sfx.loops.filter((n) => n !== 'loop-water').join()"), ""); await tv.screenshot(path=str(OUT / f"{game}_end.png"))
        await tv.wait_for_function("!document.getElementById('mini').firstChild && window.__board.g.S.players.every((p) => p.rank)", timeout=60000); st = await tv.evaluate("Object.fromEntries(window.__board.g.S.players.map((p) => [p.kind, p.stam]))")
        check("팀 체력" if game != "hide" else "왕 승리 체력", sorted(st.values()) in ([7, 9, 10], [7, 7, 10]) and (game != "hide" or st == {"p0": 10, "p1": 7, "p2": 7}), True); print("   ", st)
        print("errors", errs); print("모두 통과" if not bad and not errs else f"실패 {bad}", flush=True); await b.close(); return not bad and not errs
async def bell():
    """방울 훔치기: 휴대폰 2대. 마이크 켜기(가짜 소리), 거의 동시에 난 소리는 크게 들린 쪽만·살금살금·냥 버튼·그물은 흔들기·대포·점수와 등수"""
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS + ["--autoplay-policy=no-user-gesture-required"]); errs = []; bad = []; T = "window.__bell"; S = f"{T}.G.S"; P = f"{S}.players"
        def check(name, got, want): print(("통과" if got == want else "실패"), "[bell]", name, got, flush=True); bad.extend([] if got == want else [name])
        tv = await (await b.new_context(viewport={"width": 640, "height": 360})).new_page(); tv.on("pageerror", lambda e: errs.append(str(e)))
        await tv.goto(f"http://127.0.0.1:8080/game/title.html?{Q}&q=1&lay=0&seed=5&mini=bell&intro=0"); await tv.wait_for_function("window.__ready && !document.getElementById('join').hidden", timeout=90000)
        url = f"http://127.0.0.1:8080/game/join.html?room={await tv.evaluate('window.__room.code')}&{Q}"; ph = []
        for _ in range(2):
            g = await (await b.new_context(viewport={"width": 760, "height": 390}, is_mobile=True, has_touch=True)).new_page(); await g.add_init_script("try { localStorage.setItem('catparty-face', 'pic') } catch { /* 저장 못 함 */ }"); g.on("pageerror", lambda e: errs.append(str(e)))
            await g.add_init_script("navigator.mediaDevices.getUserMedia = async () => { window.__asked = (window.__asked || 0) + 1; const c = new AudioContext(), o = c.createOscillator(), v = window.__vol = c.createGain(), d = c.createMediaStreamDestination(); v.gain.value = 0; o.connect(v).connect(d); o.start(); return d.stream; }")
            await g.goto(url); await g.wait_for_function("window.__join.state === 'in'", timeout=30000); ph.append(g)
        for g in ph: await g.click("#ready")
        await tv.wait_for_function("document.getElementById('tv').classList.contains('len')", timeout=60000); await tv.wait_for_timeout(1500); await ph[0].click("#start"); await tv.wait_for_function(T, timeout=240000)
        for g in ph: await g.wait_for_function("document.querySelector('.mn .ok')?.offsetParent", timeout=60000)
        check("고양이 넷(빈자리는 컴퓨터)", await tv.evaluate(f"{P}.map((p) => p.kind).join()"), "p0,p1,c0,c1"); check("먼저 묻지 않음", await ph[0].evaluate("window.__asked || 0"), 0)
        for g in ph: await g.click(".mn .mic"); await g.wait_for_function("document.querySelector('.mn .mic s')", timeout=20000)
        await ph[0].screenshot(path=str(OUT / "pad_bell_how.png")); await asyncio.gather(*[g.evaluate("document.querySelector('.mn .ok').click()") for g in ph]); await tv.wait_for_function(f"{T}.phase === 'go'", timeout=120000)
        for g in ph: await g.wait_for_function("document.querySelector('.mn.play .stick')?.offsetParent", timeout=30000)
        check("새 판은 처음부터", await tv.evaluate(f"{S}.t < 5 && {P}.every((p) => !p.score)"), True)
        # 확인하는 동안: 유령은 자고, 컴퓨터 고양이는 구석에, 함정은 멀리 있는 것만. 가운데 방에서
        await tv.evaluate(f"(() => {{ const S = {S}; S.dur = 1e9; S.ghost.mode = 'sleep'; S.ghost.until = 1e9; window.__m = {{}}; window.__at = [[-0.9, 0.75], [0.9, 0.75]]; window.__fix = true; window.__iv = setInterval(() => {{ const q = S.players; for (const z of S.traps) if (!z.keep) z.gone = 1e9; if (window.__fix) window.__at.forEach(([x, y], i) => Object.assign(q[i], {{ x, y }})); for (const p of q) if (p.meowT > 0 && p.meowT !== window.__m[p.kind + 't']) {{ window.__m[p.kind + 't'] = p.meowT; window.__m[p.kind] = (window.__m[p.kind] || 0) + 1; }} }}, 15); }})()"); await tv.wait_for_timeout(2500)
        n = lambda k: tv.evaluate(f"window.__m['{k}'] || 0"); vol = lambda g, v: g.evaluate(f"window.__vol.gain.value = {v}")
        a = [await n("p0"), await n("p1")]; await asyncio.gather(vol(ph[0], 0.5), vol(ph[1], 0.012)); await tv.wait_for_function(f"(window.__m.p0 || 0) > {a[0]}", timeout=30000); await tv.wait_for_timeout(1200); await vol(ph[1], 0); await tv.wait_for_timeout(1000); await vol(ph[0], 0); await tv.wait_for_timeout(1500)      # 작은 쪽을 먼저 끔: 시험 기계가 느려 두 소리가 다른 때 꺼짐
        check("같이 들린 소리는 크게 들린 쪽만", await n("p1"), a[1]); await ph[0].screenshot(path=str(OUT / "pad_bell.png"))
        a = [await n("p0"), await n("p1")]; await vol(ph[1], 0.03); await tv.wait_for_function(f"(window.__m.p1 || 0) > {a[1]}", timeout=30000); await vol(ph[1], 0); check("작은 소리도 혼자 내면 됨", await n("p0"), a[0]); await tv.wait_for_timeout(1500)
        a = await n("p0"); await ph[0].locator(".mn .one").dispatch_event("pointerdown"); await tv.wait_for_function(f"(window.__m.p0 || 0) > {a}", timeout=30000); check("냥 버튼", True, True); await tv.screenshot(path=str(OUT / "bell_play.png"))
        await tv.evaluate("window.__fix = false"); box = await ph[0].locator(".mn .stick").bounding_box(); cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2; x0 = await tv.evaluate(f"{P}[0].x")
        await ph[0].mouse.move(cx, cy); await ph[0].mouse.down(); await ph[0].mouse.move(cx + 22, cy); await tv.wait_for_function(f"{P}[0].x > {x0} + 0.12", timeout=60000); check("살짝 밀면 살금살금", await tv.evaluate(f"!!{P}[0].sneak"), True); await ph[0].mouse.move(cx + 90, cy); await tv.wait_for_function(f"!{P}[0].sneak && {P}[0].x > {x0} + 0.25", timeout=60000); check("끝까지 밀면 뜀", True, True); await ph[0].mouse.up()
        # 그물: 흔들어서 빠져나옴
        await tv.evaluate(f"(() => {{ const S = {S}, z = S.traps.find((q) => q.kind === 'net'); z.keep = true; z.gone = 0; z.readyT = 0; const p = S.players[1]; p.safe = 0; p.x = z.x; p.y = z.y; }})()"); await tv.wait_for_function(f"!!{P}[1].net", timeout=30000); await ph[1].wait_for_function("document.querySelector('.mn .one').textContent === '흔들기'", timeout=30000); await ph[1].screenshot(path=str(OUT / "pad_bell_net.png"))
        await ph[1].evaluate("(async () => { for (let i = 0; i < 90; i++) { const x = i % 2 ? 11 : -11; dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x, y: 0, z: 0 }, accelerationIncludingGravity: { x, y: 9.8, z: 0 } })); await new Promise((r) => setTimeout(r, 50)); } })()"); await tv.wait_for_function(f"!{P}[1].net", timeout=30000); check("흔들면 그물에서 빠져나옴", True, True)
        await tv.evaluate(f"(() => {{ const p = {P}[0]; p.x = 0.1; p.y = 2.0; p.vx = p.vy = 0; }})()"); await ph[0].wait_for_function("document.querySelector('.mn .one').textContent === '대포 쏘기'", timeout=30000); await ph[0].locator(".mn .one").dispatch_event("pointerdown"); await tv.wait_for_function(f"{S}.cannon[0].t > 0", timeout=30000); check("대포", True, True)
        await tv.evaluate(f"(() => {{ const p = {P}[1], B = {S}.L.BASKETS[p.home]; p.safe = 9; p.bells = 3; p.x = B.x; p.y = B.y; }})()"); await tv.wait_for_function(f"{P}[1].score >= 3", timeout=30000); check("바구니에 넣으면 점수", True, True)
        await tv.evaluate(f"(() => {{ clearInterval(window.__iv); const S = {S}; S.dur = S.t + 0.2; }})()"); await tv.wait_for_function(f"{T}.phase === 'end'", timeout=60000); await tv.wait_for_timeout(700); await tv.screenshot(path=str(OUT / "bell_end.png"))
        await tv.wait_for_function("!document.getElementById('mini').firstChild && window.__board.g.S.players.every((p) => p.rank)", timeout=60000); check("사람끼리 등수와 체력", await tv.evaluate("[...window.__board.g.S.players].sort((a, b) => a.rank - b.rank).map((p) => p.kind + p.stam).join()"), "p110,p09")
        await ph[0].wait_for_function("!document.querySelector('.mn .mic')?.offsetParent", timeout=30000); check("끝나면 마이크 버튼도 없음", True, True)
        print("errors", errs); print("모두 통과" if not bad and not errs else f"실패 {bad}", flush=True); await b.close(); return not bad and not errs
async def dog():
    """잠든 강아지의 간식(mini-kit.js 로 만든 게임이 말판에 이어지는지): 휴대폰 2대. 장면별 시연 → 준비 → 자기 고양이만 → 톡·꾹 때리기 → 끊기면 컴퓨터 → 등수와 체력"""
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS); errs = []; bad = []; T = "window.__mini"; S = f"{T}.S"; P = f"{S}.players"
        def check(name, got, want): print(("통과" if got == want else "실패"), "[dog]", name, got, flush=True); bad.extend([] if got == want else [name])
        tv = await (await b.new_context(viewport={"width": 640, "height": 360})).new_page(); tv.on("pageerror", lambda e: errs.append(str(e)))
        await tv.goto(f"http://127.0.0.1:8080/game/title.html?{Q}&q=1&lay=0&seed=5&mini=dog&intro=0"); await tv.wait_for_function("window.__ready && !document.getElementById('join').hidden", timeout=90000)
        url = f"http://127.0.0.1:8080/game/join.html?room={await tv.evaluate('window.__room.code')}&{Q}"; ph = []
        for _ in range(2):
            g = await (await b.new_context(viewport={"width": 760, "height": 390}, is_mobile=True, has_touch=True)).new_page(); await g.add_init_script("try { localStorage.setItem('catparty-face', 'pic') } catch { /* 저장 못 함 */ }"); g.on("pageerror", lambda e: errs.append(str(e))); await g.goto(url); await g.wait_for_function("window.__join.state === 'in'", timeout=30000); ph.append(g)
        for g in ph: await g.click("#ready")
        await tv.wait_for_function("document.getElementById('tv').classList.contains('len')", timeout=60000); await tv.wait_for_timeout(1500); await ph[0].click("#start"); await tv.wait_for_function(T, timeout=240000)
        for g in ph: await g.wait_for_function("document.querySelector('.mn .ok')?.offsetParent", timeout=60000)
        check("고양이 넷(빈자리는 컴퓨터)", await tv.evaluate(f"{P}.map((p) => p.kind).join()"), "p0,p1,c0,c1"); check("시연 중", await tv.evaluate(f"{T}.phase"), "demo"); await ph[0].screenshot(path=str(OUT / "pad_dog_how.png")); seen = []
        for i in range(5):      # 장면마다 짚는 순간에 멈추는지
            await tv.wait_for_function(f"document.querySelector('.dots i:nth-child({i + 1})')?.classList.contains('on') && !document.querySelector('.mh .look').hidden", timeout=120000); await tv.screenshot(path=str(OUT / f"dog_demo_{i}.png")); seen.append(await tv.evaluate("document.querySelector('.beat').textContent"))
        check("시연 다섯 장면", len(set(seen)), 5); print("   ", seen)
        await asyncio.gather(*[g.evaluate("document.querySelector('.mn .ok').click()") for g in ph]); await tv.wait_for_function(f"{T}.phase === 'go'", timeout=120000)
        for g in ph: await g.wait_for_function("document.querySelector('.mn.play .stick')?.offsetParent", timeout=30000)
        check("새 판은 처음부터", await tv.evaluate(f"{S}.t < 5 && {S}.dur === 75"), True)
        # 확인하는 동안: 강아지는 자고, 둘은 가운데, 컴퓨터는 구석
        await tv.evaluate(f"(() => {{ const S = {S}, q = S.players; S.dur = 1e9; S.snacks.length = 0; Object.assign(q[0], {{ x: -0.4, y: -0.3, face: 0, links: 5 }}); Object.assign(q[1], {{ x: 0.0, y: -0.3, links: 6 }}); window.__hits = []; window.__iv = setInterval(() => {{ S.noise = 0; S.snacks.length = 0; Object.assign(q[2], {{ x: -2.8, y: -1.6, st: 'run', ch: null }}); Object.assign(q[3], {{ x: 2.8, y: -1.6, st: 'run', ch: null }}); }}, 20); const s = {T}.G.step; }})()")
        one = ph[0].locator(".mn .one"); await one.dispatch_event("pointerdown"); await one.dispatch_event("pointerup"); await tv.wait_for_function(f"{P}[1].links === 5", timeout=30000); check("톡 = 한 개", True, True); await tv.screenshot(path=str(OUT / "dog_play.png")); await ph[0].screenshot(path=str(OUT / "pad_dog.png"))
        await tv.wait_for_function(f"{P}[1].st === 'run' && {P}[1].safe < {S}.t", timeout=60000); await tv.evaluate(f"(() => {{ const q = {P}; Object.assign(q[0], {{ x: -0.4, y: -0.3, face: 0 }}); Object.assign(q[1], {{ x: 0.0, y: -0.3, vx: 0, vy: 0 }}); }})()")
        await one.dispatch_event("pointerdown"); await tv.wait_for_function(f"{P}[0].lv === 3", timeout=60000); await one.dispatch_event("pointerup"); await tv.wait_for_function(f"{P}[1].links === 2", timeout=30000); check("꾹 = 세 개", True, True)
        box = await ph[1].locator(".mn .stick").bounding_box(); cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2; await tv.wait_for_function(f"{P}[1].st === 'run'", timeout=60000); a = await tv.evaluate(f"[{P}[0].x, {P}[1].x]")
        await ph[1].mouse.move(cx, cy); await ph[1].mouse.down(); await ph[1].mouse.move(cx + 80, cy); await tv.wait_for_function(f"{P}[1].x > {a[1]} + 0.3", timeout=60000); check("자기 고양이만 오른쪽으로", abs(await tv.evaluate(f"{P}[0].x") - a[0]) < 0.12, True); await ph[1].mouse.up()
        await ph[1].goto("about:blank"); await tv.wait_for_function("!window.__room.linked(1)", timeout=60000); await tv.evaluate("clearInterval(window.__iv)"); await drop_out(tv, ph[0]); a = await tv.evaluate(f"[{P}[1].x, {P}[1].y]"); await tv.wait_for_function(f"Math.hypot({P}[1].x - {a[0]}, {P}[1].y - {a[1]}) > 0.3", timeout=90000); check("끊기면 컴퓨터가 대신", True, True)
        await ph[1].goto(url); await ph[1].wait_for_function("document.querySelector('.mn.play')", timeout=40000)
        await tv.evaluate("window.__n0 = window.__sfx.log.length"); await tv.wait_for_function("window.__sfx.log.slice(window.__n0).some((x) => x[1] === 'dog-snore')", timeout=90000); await tv.wait_for_function(f"!{S}.snore", timeout=60000); await tv.evaluate(f"{S}.noise = 1")
        await tv.wait_for_function("window.__sfx.log.slice(window.__n0).some((x) => x[1] === 'dog-stomp')", timeout=90000); check("강아지 소리의 순서", await tv.evaluate("[...new Set(window.__sfx.log.slice(window.__n0).map((x) => x[1]).filter((n) => n.startsWith('dog-')))].join(' ')"), "dog-snore dog-wake dog-growl dog-stomp")
        await tv.evaluate(f"(() => {{ const S = {S}; S.players[1].links = 50; S.dur = S.t + 0.3; }})()"); await tv.wait_for_function(f"{T}.phase === 'end'", timeout=60000); await tv.wait_for_timeout(900); await tv.screenshot(path=str(OUT / "dog_end.png"))
        await tv.wait_for_function("!document.getElementById('mini').firstChild && window.__board.g.S.players.every((p) => p.rank)", timeout=60000); check("사람끼리 등수와 체력", await tv.evaluate("[...window.__board.g.S.players].sort((a, b) => a.rank - b.rank).map((p) => p.kind + p.stam).join()"), "p110,p09")
        print("errors", errs); print("모두 통과" if not bad and not errs else f"실패 {bad}", flush=True); await b.close(); return not bad and not errs
KIT = ["pull", "mugung", "dye", "catnip", "grill", "yarn"]
async def kit(game):
    """mini-kit.js 로 만든 게임이 말판에 이어지는지: 휴대폰 2대(왕 사냥은 3대). 시연 → 준비(역할이 있으면 고르기) → 맞는 조작판 → 자기 고양이만 → 끊기면 컴퓨터 → 체력"""
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS); errs = []; bad = []; T = "window.__mini"; S = f"{T}.S"; P = f"{S}.players"; N = 3 if game == "catnip" else 2; me = lambda i: f"{P}.find((p) => p.kind === 'p{i}')"
        def check(name, got, want): print(("통과" if got == want else "실패"), f"[{game}]", name, got, flush=True); bad.extend([] if got == want else [name])
        tv = await (await b.new_context(viewport={"width": 640, "height": 360})).new_page(); tv.on("pageerror", lambda e: errs.append(str(e)))
        await tv.goto(f"http://127.0.0.1:8080/game/title.html?{Q}&q=1&lay=0&seed=5&mini={game}&intro=0"); await tv.wait_for_function("window.__ready && !document.getElementById('join').hidden", timeout=90000)
        url = f"http://127.0.0.1:8080/game/join.html?room={await tv.evaluate('window.__room.code')}&{Q}"; ph = []
        for _ in range(N):
            g = await (await b.new_context(viewport={"width": 760, "height": 390}, is_mobile=True, has_touch=True)).new_page(); await g.add_init_script("try { localStorage.setItem('catparty-face', 'pic') } catch { /* 저장 못 함 */ }"); g.on("pageerror", lambda e: errs.append(str(e))); await g.goto(url); await g.wait_for_function("window.__join.state === 'in'", timeout=30000); ph.append(g)
        for g in ph: await g.click("#ready")
        await tv.wait_for_function("document.getElementById('tv').classList.contains('len')", timeout=60000); await tv.wait_for_timeout(1500); await ph[0].click("#start"); await tv.wait_for_function(T, timeout=240000)
        for g in ph: await g.wait_for_function("document.querySelector('.mn .ok')?.offsetParent", timeout=60000)
        await ph[0].screenshot(path=str(OUT / f"pad_{game}_how.png")); go = lambda: asyncio.gather(*[g.evaluate("document.querySelector('.mn .ok').click()") for g in ph])
        if game == "dye": check("처음에는 컷신", await tv.evaluate(f"{T}.phase"), "intro")
        await go()
        if game == "grill":      # 1P + 컴퓨터 대 2P + 컴퓨터: 1P 는 불기, 2P 는 돌리기
            for g in ph: await g.wait_for_function("document.querySelector('.mn .talk.sides')?.offsetParent", timeout=60000)
            for g, i in ((ph[0], 0), (ph[1], 1)): await g.evaluate(f"document.querySelectorAll('.mn .rs button')[{i}].click()"); await g.wait_for_function("!document.querySelector('.mn .ok').disabled", timeout=20000)
            await go()
            await start(tv, ph)
        await tv.wait_for_function(f"{T}.phase === 'go'", timeout=180000); sel = {"pull": ".mn .stick", "catnip": ".mn .stick", "mugung": ".own .kpad.lanes", "dye": ".own .dpad", "grill": ".own .gpad", "yarn": ".own .ypad"}[game]
        for g in ph: await g.wait_for_function(f"document.querySelector('{sel}')?.offsetParent", timeout=30000)
        await tv.evaluate(f"(() => {{ {S}.dur = 1e9; }})()"); await tv.wait_for_timeout(700); [await g.screenshot(path=str(OUT / f"pad_{game}_{i}.png")) for i, g in enumerate(ph)]; await tv.screenshot(path=str(OUT / f"{game}_play.png"))
        dn = lambda g, q: g.locator(q).dispatch_event("pointerdown", {"pointerId": 1}); up = lambda g, q: g.locator(q).dispatch_event("pointerup", {"pointerId": 1})
        async def stick(g, dx, dy): x = await g.locator(".mn .stick").bounding_box(); cx, cy = x["x"] + x["width"] / 2, x["y"] + x["height"] / 2; await g.mouse.move(cx, cy); await g.mouse.down(); await g.mouse.move(cx + dx, cy + dy)
        if game == "pull":
            q = await tv.evaluate(f"[{me(0)}.pole, {me(1)}.pole]"); check("버튼에 내 극", await ph[0].evaluate("!!document.querySelector('.mn .one .pole') && document.querySelector('.mn .one .pole').classList.contains('south')"), q[0] < 0)
            await dn(ph[0], ".mn .one"); await tv.wait_for_function(f"{me(0)}.pole === {-q[0]}", timeout=30000); check("누른 고양이만 극이 바뀜", await tv.evaluate(f"{me(1)}.pole"), q[1]); await ph[0].wait_for_function(f"document.querySelector('.mn .one .pole').classList.contains('south') === {str(q[0] > 0).lower()}", timeout=20000)
            await tv.evaluate(f"(() => {{ const q = {me(1)}; Object.assign(q, {{ x: 0, y: 0, ex: 0, ey: 0, safe: 9, off: 0 }}); }})()"); await stick(ph[1], 80, 0); await tv.wait_for_function(f"{me(1)}.x > 0.3", timeout=60000); await ph[1].mouse.up(); check("조이스틱으로 움직임", True, True)
        if game == "mugung":
            await tv.evaluate(f"(() => {{ window.__iv = setInterval(() => {{ Object.assign({S}.owner, {{ mode: 'chop', end: 1e9, twitch: 0 }}); {S}.laser = null; for (const p of {P}) if (p.kind[0] === 'c') p.x = 0; }}, 15); for (const i of [0, 1]) {{ const p = {P}[i]; Object.assign(p, {{ x: 1 + i, lane: 1, ly: 1, st: 'run', box: false }}); }} }})()")
            await ph[0].locator(".own [data-b=up]").dispatch_event("pointerdown"); await tv.wait_for_function(f"{me(0)}.lane === 2", timeout=30000); check("화살표로 자기 줄만 옮김", await tv.evaluate(f"{me(1)}.lane"), 1)
            a = await tv.evaluate(f"[{me(0)}.x, {me(1)}.x]"); await ph[1].evaluate("(async () => { const E = (y) => dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x: 0, y, z: 0 }, accelerationIncludingGravity: { x: 0, y: y + 9.8, z: 0 } })); let i = 0; window.__sh = setInterval(() => E(i++ % 4 < 2 ? 18 : -18), 30); })()"); await tv.wait_for_function(f"{me(1)}.x > {a[1]} + 0.15", timeout=90000); await ph[1].evaluate("clearInterval(window.__sh)"); check("흔든 고양이만 달림", abs(await tv.evaluate(f"{me(0)}.x") - a[0]) < 0.05, True)
            await ph[1].screenshot(path=str(OUT / "pad_mugung_shake.png")); check("흔들기가 되는 폰에서는 달리기가 누르는 버튼이 아님", await ph[1].evaluate("getComputedStyle(document.querySelector('.own .by-shake')).pointerEvents"), "none"); late = lambda d: tv.wait_for_function(f"(window.__t0 ??= {S}.t) + {d} < {S}.t && (window.__t0 = null, true)", timeout=60000); await late(1); a = await tv.evaluate(f"{me(1)}.x"); await late(0.4); check("멈추면 섬", abs(await tv.evaluate(f"{me(1)}.x") - a) < 0.02, True)
            await ph[0].locator(".own [data-b=act]").dispatch_event("pointerdown"); await tv.wait_for_function(f"['punch', 'miss'].includes({me(0)}.st)", timeout=30000); check("때리기", True, True)
        if game == "dye":
            await tv.wait_for_function(f"{S}.phase === 'mix'", timeout=60000); await tv.evaluate(f"(() => {{ const S = {S}; window.__iv = setInterval(() => {{ S.t0 = S.t - 3; }}, 15); }})()")
            await dn(ph[0], ".own [data-i='0']"); await tv.wait_for_function(f"{me(0)}.a[0] > 1", timeout=60000); await up(ph[0], ".own [data-i='0']"); await tv.wait_for_timeout(500); a = await tv.evaluate(f"{me(0)}.a[0]"); await tv.wait_for_timeout(500); check("누르는 동안만 쏟아짐", [await tv.evaluate(f"{me(0)}.a[0]") == a, await tv.evaluate(f"{me(1)}.a[0]")], [True, 0])
            await dn(ph[0], ".own [data-i='1']"); await tv.wait_for_function(f"{me(0)}.a[1] > 0.4", timeout=60000); await up(ph[0], ".own [data-i='1']"); m = await tv.evaluate(f"{me(0)}.m"); await dn(ph[0], ".own .stir"); await tv.wait_for_function(f"{me(0)}.m > {m}", timeout=30000); check("저으면 섞임", True, True)
            await ph[1].evaluate("document.documentElement.classList.add('can-shake')"); await ph[1].screenshot(path=str(OUT / "pad_dye_sensor.png")); await ph[1].evaluate("document.documentElement.classList.remove('can-shake')"); check("아직 못 담금", await ph[1].evaluate("document.querySelector('.own .dip').disabled"), True); await ph[0].wait_for_function("!document.querySelector('.own .dip').disabled", timeout=20000); await dn(ph[0], ".own .dip"); await tv.wait_for_function(f"{me(0)}.done", timeout=30000); await ph[0].wait_for_function("document.querySelectorAll('.own .fl button').length === 3 && document.querySelector('.own .fl').offsetParent", timeout=30000); await ph[0].screenshot(path=str(OUT / "pad_dye_fling.png"))
            await tv.wait_for_timeout(1500); await ph[0].locator(".own [data-k=p1]").dispatch_event("pointerdown"); await tv.wait_for_function(f"{me(1)}.a.some((v) => v > 0.4)", timeout=60000); check("끝낸 뒤 2P 통에 던짐", True, True)
        if game == "catnip":
            await ph[0].wait_for_function("document.querySelector('.mn .one').textContent === '던지기'", timeout=30000); await ph[1].wait_for_function("document.querySelector('.mn .one').textContent === '캐기' && document.querySelector('.mn .two').textContent === '때리기'", timeout=30000); check("왕과 사냥꾼의 버튼", True, True)
            await tv.evaluate(f"(() => {{ const S = {S}, g = S.plants[0]; S.goal = 1e9; window.__iv = setInterval(() => {{ for (const p of S.players) p.safe = S.t + 9; }}, 15); Object.assign({me(1)}, {{ x: g.x - 0.2, y: g.y, st: 'run', bag: 0 }}); }})()"); q = await tv.evaluate(f"{S}.king.aim.x"); await stick(ph[0], 80, 0); await tv.wait_for_function(f"{S}.king.aim.x > {q} + 0.4", timeout=30000); await ph[0].mouse.up(); check("왕은 과녁을 옮김", True, True)
            await dn(ph[0], ".mn .one"); await tv.wait_for_function(f"{S}.king.ammo < 3", timeout=30000); check("던지기", True, True); await dn(ph[1], ".mn .one"); await tv.wait_for_function(f"{me(1)}.st === 'dig'", timeout=30000); check("캐기는 누른 사냥꾼만", await tv.evaluate(f"{me(2)}.st !== 'dig'"), True); await dn(ph[2], ".mn .two"); await tv.wait_for_function(f"{me(2)}.st === 'punch'", timeout=30000); check("때리기", True, True)
        if game == "grill":
            g = lambda i: f"{S}.teams[{me(i)}.team]"; check("고른 역할", await tv.evaluate(f"[{me(0)}.role, {me(1)}.role]"), ["blow", "turn"]); await tv.evaluate(f"(() => {{ window.__iv = setInterval(() => {{ {S}.gull.next = 1e9; }}, 15); }})()")
            await ph[0].evaluate("document.documentElement.classList.add('can-blow')"); await ph[0].screenshot(path=str(OUT / "pad_grill_blow_sensor.png")); await ph[0].evaluate("document.documentElement.classList.remove('can-blow')"); await tv.wait_for_function(f"{g(0)}.air > 0.9", timeout=30000); await dn(ph[0], ".own .bl"); await tv.wait_for_function(f"{g(0)}.blow > 0.5", timeout=30000); await up(ph[0], ".own .bl"); await tv.wait_for_function(f"!{g(0)}.blow", timeout=30000); check("누르는 동안 불기", True, True)
            await tv.evaluate(f"{g(1)}.fish.v = 0"); x = await ph[1].locator(".own .rl").bounding_box(); cx, cy = x["x"] + x["width"] / 2, x["y"] + 40; await ph[1].mouse.move(cx, cy); await ph[1].mouse.down(); await ph[1].mouse.move(cx, cy + 200, steps=12); await tv.wait_for_function(f"Math.abs({g(1)}.fish.a) > 0.8", timeout=30000); await ph[1].mouse.up(); check("문지르면 돌아감", True, True)
            await tv.evaluate(f"{g(1)}.fish.c.fill(1)"); n = await tv.evaluate(f"{g(1)}.score"); await dn(ph[1], ".own .tk"); await tv.wait_for_function(f"{g(1)}.score >= {n} + 1", timeout=30000); check("올리기", True, True)
            await tv.evaluate(f"(() => {{ const S = {S}; Object.assign(S.gull, {{ at: 'sit', t0: S.t, to: {me(0)}.team, wait: 1e9, shake: 0 }}); {g(0)}.hung.push({{ id: 'x', q: 3, pts: 3, king: false, c: Array(8).fill(1), a: 0, spots: [], t: S.t - 3 }}); }})()"); await ph[0].wait_for_function("document.querySelector('.own .shk').offsetParent", timeout=30000); await ph[0].screenshot(path=str(OUT / "pad_grill_shake.png")); await ph[0].evaluate("document.documentElement.classList.add('can-shake')"); await ph[0].screenshot(path=str(OUT / "pad_grill_shake_sensor.png")); await ph[0].evaluate("document.documentElement.classList.remove('can-shake')")
            await dn(ph[0], ".own .shk"); await tv.wait_for_function(f"{S}.gull.shake > 0 || {S}.gull.at !== 'sit'", timeout=30000); check("갈매기 쫓기", True, True); await tv.evaluate(f"(() => {{ clearInterval(window.__iv); const S = {S}; S.gull.at = 'away'; S.gull.next = 1e9; S.dur = 60; S.t = 29.95; }})()"); await ph[0].wait_for_function("document.querySelector('.own .rl').offsetParent && document.querySelector('.mn .who').textContent.includes('돌리기')", timeout=60000); check("반이 지나면 조작판이 바뀜", True, True)
        if game == "yarn":
            await tv.evaluate(f"(() => {{ const g = {S}.teams[{me(0)}.team]; g.turn = {me(0)}.n; }})()"); await ph[0].wait_for_function("document.querySelector('.own button').classList.contains('on')", timeout=60000); await ph[0].screenshot(path=str(OUT / "pad_yarn_on.png")); n = await tv.evaluate(f"{me(0)}.jumps"); await dn(ph[0], ".own button"); await tv.wait_for_function(f"{me(0)}.charge > 0.3", timeout=30000); await up(ph[0], ".own button"); await tv.wait_for_function(f"{me(0)}.jumps > {n}", timeout=30000); check("꾹 눌렀다 떼면 뜀", True, True); await ph[0].wait_for_function("!document.querySelector('.own button').classList.contains('on')", timeout=30000); check("차례가 짝에게", True, True)
        # 끊겼다 다시 들어와도 같은 조작판
        await ph[1].goto("about:blank"); await tv.wait_for_function("!window.__room.linked(1)", timeout=60000); await ph[1].goto(url); await ph[1].wait_for_function(f"document.querySelector('{sel}')?.offsetParent", timeout=60000); check("다시 들어오면 같은 조작판", True, True)
        await tv.evaluate(f"(() => {{ clearInterval(window.__iv); const S = {S}; if ('{game}' === 'dye') {{ S.round = 2; S.phase = 'score'; S.t0 = S.t - 9; for (const p of S.players) while (p.got.length < 3) p.got.push(0); }} S.dur = S.t + 0.2; if ('{game}' === 'grill') {{ S.swap = 0; S.t = 59.8; }} }})()"); await tv.wait_for_function(f"{T}.phase === 'end'", timeout=90000); await tv.wait_for_timeout(1500); await tv.screenshot(path=str(OUT / f"{game}_end.png"))
        check("끝나면 게임의 깔리는 소리가 꺼짐", await tv.evaluate("window.__sfx.loops.filter((n) => n !== 'loop-island').join()"), "")
        await tv.wait_for_function("!document.getElementById('mini').firstChild && window.__board.g.S.players.every((p) => p.rank)", timeout=60000); st = await tv.evaluate("window.__board.g.S.players.map((p) => p.stam)")
        check("체력", sorted(st) in {"catnip": [[7, 7, 10]], "grill": [[7, 10], [7, 9]], "yarn": [[7, 10], [7, 9]]}.get(game, [[9, 10]]), True); print("   ", st); await ph[0].wait_for_function("!document.querySelector('.mn')?.offsetParent", timeout=30000)
        print("errors", errs); print("모두 통과" if not bad and not errs else f"실패 {bad}", flush=True); await b.close(); return not bad and not errs
TEAMS = ["fish", "boat", "fog", "hide"]
async def both(): return all([await f() for f in ([main] if "potato" in sys.argv else []) + ([raft] if "raft" in sys.argv else []) + ([bell] if "bell" in sys.argv else []) + ([dog] if "dog" in sys.argv else []) + [lambda g=g: team(g) for g in TEAMS if g in sys.argv] + [lambda g=g: kit(g) for g in KIT if g in sys.argv] or [main, raft, bell, dog] + [lambda g=g: team(g) for g in TEAMS] + [lambda g=g: kit(g) for g in KIT]])
if __name__ == "__main__": serve(both)
