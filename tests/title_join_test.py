"""타이틀 화면 참가 시험: 빌드된 game/title.html(TV) + 가상 휴대폰 5대(game/join.html).
참가 순서, 고양이 고르기, 준비와 출발, 판 길이 고르기, 다섯째 거절, 휴대폰 새로고침·끊김·TV 새로고침 뒤 같은 자리, 30초 뒤 자리 비움을 확인한다.
실행(저장소 맨 위): python tests/title_join_test.py   (먼저 pixel-quilt/tools/build-tv.sh)"""
import asyncio, pathlib, subprocess, time
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = ROOT / "tests" / "out"; OUT.mkdir(exist_ok=True)
Q = "peerhost=127.0.0.1&peerport=9000"
async def drop_out(tv, boss):
    """끊긴 사람을 10초 기다린 뒤 1P 휴대폰에 묻는 화면에서 '빼고 시작하기'(tv-menu.js)"""
    await boss.wait_for_function("document.querySelector('.pmenu [data-v=start]')?.offsetParent", timeout=60000); await boss.evaluate("document.querySelector('.pmenu [data-v=start]').click()"); await tv.wait_for_function("!window.__menu.open", timeout=20000)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-features=WebRtcHideLocalIpsWithMdns", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        errs = []; bad = []
        tv = await (await b.new_context(viewport={"width": 640, "height": 360})).new_page(); tv.on("pageerror", lambda e: errs.append(str(e)))
        await tv.goto(f"http://127.0.0.1:8080/game/title.html?{Q}&speed=3&q=1&lay=0&seed=5&mini=0")
        await tv.wait_for_function("window.__ready && !document.getElementById('join').hidden", timeout=90000)
        code = await tv.evaluate("window.__room.code"); url = f"http://127.0.0.1:8080/game/join.html?room={code}&{Q}"
        here = lambda: tv.evaluate("window.__title.cats.map(c => c.t0 != null ? 1 : 0).join('')")
        def check(name, got, want):
            print(("통과" if got == want else "실패"), name, got); bad.extend([] if got == want else [name])
        async def phone():
            g = await (await b.new_context(viewport={"width": 390, "height": 760}, is_mobile=True, has_touch=True)).new_page(); g.on("pageerror", lambda e: errs.append(str(e)))
            await g.goto(url); await g.wait_for_function("['in','full','busy'].includes(window.__join.state)", timeout=30000); return g
        name = lambda g: g.evaluate("(document.querySelector('#p svg')?.getAttribute('aria-label') || '') + ' ' + document.getElementById('big').textContent")
        async def rings(): return await tv.evaluate("window.__sfx.log.map((x) => x[1]).filter((n) => n.startsWith('ready')).join(' ')")      # 지금까지 난 준비 소리
        ph = []
        for i in range(4): ph.append(await phone())
        check("네 대 참가", [await name(g) for g in ph], ["1P 치즈", "2P 까망이", "3P 회색이", "4P 마눌"]); await tv.wait_for_timeout(500); check("TV 고양이", await here(), "1111")
        # 고양이 고르기: 남이 고른 고양이는 건너뜀
        tvcat = lambda i: tv.evaluate(f"document.querySelectorAll('.tag')[{i}].textContent.trim()")
        async def tap(g, sel): await g.click(sel); await g.wait_for_timeout(3000)
        await tap(ph[0], "#next"); check("다음 고양이(겹치는 셋은 건너뜀)", [await name(ph[0]), await tvcat(0)], ["1P 삼색이", "삼색이"])
        await tap(ph[0], "#next"); check("한 번 더", await name(ph[0]), "1P 크림이"); await tap(ph[1], "#prev"); check("이전 고양이", await name(ph[1]), "2P 치즈")
        # 얼굴 고르기: 3D | 그림. 1P·2P 는 그림, 3P·4P 는 3D
        FACE = "window.__title.cats.map((c) => c.on === window.__title.pics[c.k] && c.pic ? 'P' : '3').join('')"
        for g in ph[:2]: await tap(g, "#f2")
        await tv.wait_for_function(f"{FACE} === 'PP33'", timeout=60000); check("그림 얼굴 고르기", [await g.evaluate("document.querySelector('#face .on').textContent") for g in ph], ["그림", "그림", "3D", "3D"])
        await tap(ph[1], "#f3"); check("3D로 되돌리기", await tv.evaluate(FACE), "P333"); await tap(ph[1], "#f2"); check("다시 그림", await tv.evaluate(FACE), "PP33")
        await tv.wait_for_timeout(1500); await tv.screenshot(path=str(OUT / "title_pick.png")); await ph[0].screenshot(path=str(OUT / "join_pick.png"))
        await tap(ph[0], "#ready"); check("준비하면 못 바꿈", await ph[0].evaluate("getComputedStyle(document.getElementById('next')).visibility"), "hidden")
        await tv.wait_for_timeout(500); await tv.screenshot(path=str(OUT / "title_ready.png")); await ph[0].screenshot(path=str(OUT / "join_ready.png"))
        await tap(ph[0], "#ready"); await tap(ph[0], "#next"); check("준비 취소 뒤 다시 고름", await name(ph[0]), "1P 하양이"); check("고양이를 바꿔도 그림 얼굴", await tv.evaluate(FACE), "PP33")
        for g in ph: await tap(g, "#ready")
        await tv.wait_for_function("document.getElementById('tv').classList.contains('go')", timeout=15000); await ph[0].wait_for_timeout(300); check("준비 소리: 준비한 사람 수만큼 올라감", await rings(), "ready1 ready-off ready1 ready2 ready3 ready4")
        check("모두 준비되면 출발", await ph[0].evaluate("document.body.classList.contains('go')"), True)
        # 판 길이 고르기: 1P 휴대폰에서만
        await tv.wait_for_function("document.getElementById('tv').classList.contains('len')", timeout=20000); await tv.wait_for_timeout(3000)
        lens = lambda g: g.evaluate("getComputedStyle(document.getElementById('lens')).display"); msg = lambda g: g.evaluate("document.getElementById('msg').textContent")
        dots = lambda: tv.evaluate("document.querySelectorAll('#route .dot').length - 1"); on = lambda: tv.evaluate("document.querySelector('.len.on').id")
        check("1P만 고름", [await lens(g) for g in ph], ["grid", "none", "none", "none"]); check("다른 휴대폰 안내", await msg(ph[1]), "1P가 고르는 중")
        check("처음은 짧은 판", [await on(), await dots()], ["len20", 20])
        await tap(ph[0], "#l30"); check("긴 판", [await on(), await dots()], ["len30", 30])
        await tv.screenshot(path=str(OUT / "title_len.png")); await ph[0].screenshot(path=str(OUT / "join_len.png")); await ph[1].screenshot(path=str(OUT / "join_len_wait.png"))
        late = await phone(); check("시작한 뒤 새 휴대폰", await late.evaluate("window.__join.state"), "busy"); await late.screenshot(path=str(OUT / "join_busy.png")); await late.context.close()
        await ph[0].reload(); await ph[0].wait_for_function("window.__join && window.__join.state === 'in'", timeout=20000); await ph[0].wait_for_timeout(1500)
        check("고르는 중 새로고침해도 이어짐", [await lens(ph[0]), await ph[0].evaluate("document.getElementById('l30').className")], ["grid", "on"])
        check("긴 판도 시작할 수 있음", await ph[0].evaluate("document.getElementById('start').disabled"), False); await tap(ph[0], "#l20")
        # 섬 말판: 차례인 휴대폰만 고르고, 새로고침해도 이어지고, 끊기면 대신 해 줌
        await tap(ph[0], "#start"); await tv.wait_for_function("window.__board && window.__board.pending", timeout=90000)
        check("고양이 네 마리가 말판에", await tv.evaluate("window.__board.X.C.length"), 4); check("말판에서도 고른 얼굴", await tv.evaluate("window.__board.X.C.map((c) => c.doll.kind.endsWith('-pic') ? 'P' : '3').join('')"), "PP33")
        # 말판 연습: 1P 가 고르면 네 휴대폰이 한꺼번에 주사위 화면 → 저마다 끝냄 → 세 줄 + 준비
        await ph[0].wait_for_function("document.querySelector('#pad button')", timeout=30000); await ph[0].screenshot(path=str(OUT / "pad_intro.png")); await ph[0].click("#pad button.go")
        for g in ph: await g.wait_for_function("!!window.__join.step", timeout=30000)
        check("연습: 네 대 모두 주사위 화면", len(ph), 4); await tv.evaluate("[0, 1, 2, 3].forEach((i) => { const v = window.__board.view(i); if (v.step) window.__board.act(i, { t: 'act', id: v.step.id, path: i % 2 ? ['a'] : ['a', 'b'] }); })")
        await tv.wait_for_function("document.getElementById('brule').className === 'on'", timeout=300000); await tv.screenshot(path=str(OUT / "board_intro.png"))
        await tv.evaluate("(() => { const id = window.__board.view(0).id; [0, 1, 2, 3].forEach((i) => window.__board.act(i, { t: 'act', id, v: 'ok' })); })()")
        # 처음 만난 것(꼴찌의 상자): 가운데 창에 영상과 글, 1P 휴대폰에만 넘기기 단추, 누를 때까지 기다림
        NOTE = "!!document.querySelector('.pmenu.note:not([hidden]) button:not(:disabled)')"; await tv.wait_for_function("document.querySelector('#btip.on video')?.currentTime > 0.5", timeout=120000); await ph[0].wait_for_function(NOTE, timeout=20000); await tv.wait_for_timeout(4000)
        check("설명 창: 영상이 나오고 1P만 단추", [await tv.evaluate("document.querySelector('#btip b').textContent"), await tv.evaluate("window.__board.pending"), [await g.evaluate(NOTE) for g in ph]], ["상자", None, [True, False, False, False]]); await tv.screenshot(path=str(OUT / "board_tip.png")); await ph[0].screenshot(path=str(OUT / "pad_tip.png"))
        await ph[0].reload(); await ph[0].wait_for_function(NOTE, timeout=30000); check("새로고침해도 단추가 그대로", True, True); await ph[0].evaluate("document.querySelector('.pmenu.note button').click()"); await tv.wait_for_function("!document.querySelector('#btip.on')", timeout=20000); check("1P가 누르면 사라짐", await ph[0].evaluate(NOTE), False)
        for g in ph: PRESS = "setInterval(() => document.querySelector('.pmenu.note:not([hidden]) button:not(:disabled)')?.click(), 400)"; await g.add_init_script(PRESS); await g.evaluate(PRESS + ', 0')      # 다음부터는 바로 넘김
        await tv.wait_for_function("window.__board.g.S.phase !== 'rank' && window.__board.pending", timeout=120000); check("연습 끝의 준비 소리", (await rings()).split()[-4:], ["ready1", "ready2", "ready3", "ready4"])
        check("연습 뒤 모두 출발 칸에서 시작", await tv.evaluate("window.__board.X.C.every((c) => c.node === window.__board.route.start) && window.__board.g.S.players.every((q) => q.crowns === 0)"), True)
        q = (await tv.evaluate("window.__board.pending.slot") + 1) % 4; await ph[q].wait_for_function("document.querySelector('#pad .re button')?.offsetParent", timeout=30000); await ph[q].locator('#pad .re button').nth(3).dispatch_event('pointerdown')      # 남의 차례에 리액션
        await tv.wait_for_function("document.querySelector('.bre')", timeout=20000); check('리액션 말풍선', True, True); await ph[q].screenshot(path=str(OUT / 'pad_react.png'))
        now = lambda: tv.evaluate("window.__board.pending ? window.__board.pending.slot : -1"); btns = lambda g: g.evaluate("[...document.querySelectorAll('#pad button')].filter((b) => b.offsetParent && !b.closest('.re')).length")
        SHAKE = "(async () => { for (let k = 0; k < 7; k++) { dispatchEvent(new DeviceMotionEvent('devicemotion', { accelerationIncludingGravity: { x: 30, y: 0, z: 0 } })); await new Promise((r) => setTimeout(r, 130)); } })()"
        async def roll(g):   # 주사위 화면: 던지고 발판이 나올 때까지
            await g.wait_for_function("window.__join.step && ['throw', 'pick'].includes(window.__join.step.state.mode)", timeout=20000)
            if await g.evaluate("window.__join.step.state.mode === 'throw'"): await g.evaluate("document.querySelector('#pad .die').click()")
            await g.wait_for_function("window.__join.step.state.mode === 'pick' && !window.__join.step.state.flip && document.querySelector('#pad .fh.end')", timeout=90000); await g.wait_for_timeout(700)
        async def go(g):   # 주사위를 두 번 눌러 출발
            await g.evaluate("document.querySelector('#pad .die').click()"); await g.wait_for_function("window.__join.step.state.armed && !window.__join.step.state.flip", timeout=20000); await g.evaluate("document.querySelector('#pad .die').click()")
        GRAB = "(async () => { const b = document.querySelector('#pad .thing'), q = b.parentNode.getBoundingClientRect(), f = (t, u) => b.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, ...(innerHeight > innerWidth ? { clientX: q.right - q.width * 0.45, clientY: q.y + q.height * (0.5 + u) } : { clientX: q.x + q.width * (0.5 + u), clientY: q.y + q.height * 0.45 }) })), nap = (n) => new Promise((r) => setTimeout(r, n)); "
        async def step(g):   # 지금 묻는 것에 아무거나 답함
            if await g.evaluate("window.__join.thing?.kind === 'box'"): await g.evaluate(SHAKE.replace("k < 7", "k < 12"))
            elif await g.evaluate("window.__join.thing?.kind === 'lever'"): await g.evaluate(GRAB + "f('pointerdown', 0); f('pointerup', 0); })()")   # 잡았다 놓기 = 그대로 둠
            elif await g.evaluate("!!document.querySelector('#pad .shake')"): await g.evaluate(SHAKE)
            elif await g.evaluate("!!window.__join.step"): await tv.evaluate("window.__board.pending?.walk && window.__board.pending.ok(window.__board.pending.auto())")   # 지나가는 차례는 TV 가 대신 고름(소프트웨어 그림이라 주사위가 느림)
            else:
                if await g.evaluate("!!document.querySelector('#pad .opts [aria-pressed]')"): await g.click("#pad .opts button")
                await g.click("#pad .go")
        async def turn_to(sel):   # 원하는 단추(sel)가 나올 때까지 진행
            for _ in range(80):
                await tv.wait_for_function("window.__board.pending", timeout=60000); i = await now(); await ph[i].wait_for_function("[...document.querySelectorAll('#pad button')].some((b) => b.offsetParent)", timeout=20000)
                if await ph[i].evaluate("(q) => q ? !!document.querySelector('#pad ' + q) : !!window.__join.step", sel): return i
                was = await tv.evaluate("window.__board.pending && window.__board.pending.id"); await step(ph[i])
                try: await tv.wait_for_function(f"!window.__board.pending || window.__board.pending.id !== {was}", timeout=20000)
                except Exception: print("멈춘 자리", i, was, await tv.evaluate("JSON.stringify([window.__board.pending, document.getElementById('bsay').textContent, window.__board.g.S.phase])"), await ph[i].evaluate("JSON.stringify([window.__join.state, window.__join.step?.state, document.getElementById('pad').innerText])")); raise
        i = await turn_to("[data-k=box]"); items = await tv.evaluate("window.__board.pending.id"); await ph[i].screenshot(path=str(OUT / "pad_box.png")); await ph[i].evaluate(SHAKE.replace("k < 7", "k < 4")); await tv.wait_for_timeout(2500); check("덜 흔들면 안 열림", [await tv.evaluate("window.__board.pending?.id"), await ph[i].evaluate("window.__join.thing.state.mode")], [items, "shake"]); await ph[i].evaluate("setInterval(() => { if (window.__join.thing?.state?.mode === 'open') window.__opened = 1; }, 30)"); await step(ph[i])
        await tv.wait_for_function(f"!window.__board.pending || window.__board.pending.id !== {items}", timeout=20000); await ph[i].wait_for_function("window.__opened", timeout=15000); check("흔들다 멈추면 상자가 열림", await ph[i].evaluate("window.__opened"), 1); await ph[i].screenshot(path=str(OUT / "pad_box_open.png"))
        i = await turn_to("[data-v=roll]"); await tv.wait_for_timeout(500); check("차례인 휴대폰만 단추", [bool(await btns(g)) for g in ph], [k == i for k in range(4)])
        # 잠깐 멈춤: 남의 차례인 휴대폰의 이름표 → 모두 멈춤 화면 → 음악 작게 → 다른 휴대폰에서 이어하기
        k = (i + 1) % 4; await ph[k].click("#pad .pad .who"); await tv.wait_for_function("document.getElementById('tv').classList.contains('paused')", timeout=20000); seen = "getComputedStyle(document.querySelector('#pad .pmenu')).display"
        for g in ph: await g.wait_for_function(f"{seen} === 'grid'", timeout=20000)
        await ph[k].click("#pad .pmenu [data-v=music][data-d='-1']"); await tv.wait_for_function("window.__sfx.vol.music === 7", timeout=20000); await ph[i].evaluate("document.querySelector('#pad [data-v=roll]').click()"); await tv.wait_for_timeout(500); check("멈춘 동안에는 진행 안 됨", await now(), i)
        await tv.screenshot(path=str(OUT / "board_pause.png")); await ph[k].screenshot(path=str(OUT / "pad_pause.png")); await ph[i].click("#pad .pmenu .go"); await tv.wait_for_function("!document.getElementById('tv').classList.contains('paused')", timeout=20000)
        for g in ph: await g.wait_for_function(f"{seen} === 'none'", timeout=20000)
        check("이어하면 하던 데서", await now(), i); await tv.evaluate("window.__hold = setInterval(() => { const q = window.__board.pending; if (q && q.off != null) { q.off = performance.now(); window.__late = (window.__late || 0) + 1; } }, 100)")   # 시험 기계가 느려 휴대폰 신호가 늦어도 대신 고르지 않게(늦은 적이 있으면 아래에 적힘)
        for _ in range(20):   # 발판이 둘 넘게 나오는 차례까지
            i = await turn_to(""); await roll(ph[i])
            if await ph[i].evaluate("document.querySelectorAll('#pad .fh').length >= 2"): break
            await go(ph[i]); await tv.wait_for_timeout(1500)
        await tv.wait_for_function("document.querySelector('.bmark.end')", timeout=20000); await ph[i].screenshot(path=str(OUT / "pad_step.png"))
        await ph[i].evaluate("[...document.querySelectorAll('#pad .fh')].find((b) => !b.classList.contains('end')).click()"); await tv.wait_for_timeout(2500)
        want = await ph[i].evaluate("window.__join.step.state.sel"); check("발판을 누르면 TV에 몇 칸인지", await tv.evaluate("document.querySelector('.bmark.end em').innerHTML.includes('칸') && [...document.querySelectorAll('.bmark.end em svg')].map((e) => e.getAttribute('aria-label')).join('')"), str(want))
        check("TV와 폰의 하트 수가 같음", await tv.evaluate("document.querySelectorAll('#bhp .hearts i').length"), await ph[i].evaluate("document.querySelectorAll('#pad .hearts i').length"))
        leak = await tv.evaluate("(() => { const B = window.__board, g = B.g, v = B.view(B.pending.slot), real = []; const walk = (l) => l.forEach((c) => { const e = B.route.edges[c.e]; if (c.cost != null && !g.S.known.has(c.e) && !e.vine && !e.bridge && !['shelf', 'front'].includes(B.route.nodes[c.id].kind)) real.push(c.e); walk(c.next); }); walk(v.step.path); return real; })()"); check("안 밟은 칸 체력은 안 보냄", leak, [])
        await tv.screenshot(path=str(OUT / "board.png")); await ph[i].screenshot(path=str(OUT / "pad_pick.png")); await ph[(i + 1) % 4].screenshot(path=str(OUT / "pad_wait.png"))
        was = await tv.evaluate("window.__board.pending && window.__board.pending.id"); await ph[i].reload()   # 시험 기계가 느려 5초가 넘어도 대신 고르지 않게
        try: await ph[i].wait_for_function("window.__join.step && window.__join.step.state.mode === 'pick'", timeout=20000)
        except Exception: print("멈춘 자리", i, was, await tv.evaluate("JSON.stringify([window.__board.pending, document.getElementById('bsay').textContent, window.__board.g.S.phase])"), await ph[i].evaluate("[window.__join.state, document.getElementById('pad').innerText]")); raise
        await tv.evaluate("clearInterval(window.__hold)"); print("늦은 신호", await tv.evaluate("window.__late || 0")); check("새로고침해도 고르던 화면(다시 안 굴림)", await now(), i)
        await ph[i].wait_for_timeout(1500); stam = await tv.evaluate(f"window.__board.g.S.players[{i}].stam"); ask = await tv.evaluate("window.__board.pending.id"); await go(ph[i])
        await tv.wait_for_function(f"!window.__board.pending || window.__board.pending.id !== {ask}", timeout=20000); await ph[i].wait_for_function(f"!window.__join.step || document.querySelectorAll('#pad .hearts i').length < {stam}", timeout=60000); check("출발하면 폰의 하트가 터짐", True, True); await ph[i].screenshot(path=str(OUT / "pad_run.png")); await tv.screenshot(path=str(OUT / "board_run.png"))
        await tv.wait_for_function("window.__board.pending", timeout=90000); i = await now()
        ask = await tv.evaluate("window.__board.pending.id"); await ph[i].evaluate("window.__join.drop()"); await ph[i].context.set_offline(True)
        await ph[i].goto("about:blank"); await drop_out(tv, ph[0 if i else 1]); await tv.wait_for_function(f"!window.__board.pending || window.__board.pending.id !== {ask}", timeout=60000); check("끊기면 대신 해 줌", True, True)
        await ph[i].context.set_offline(False); await ph[i].goto(url); await ph[i].wait_for_function("document.querySelector('#pad h2')", timeout=30000); check("다시 들어오면 말판 화면", await ph[i].evaluate("document.body.classList.contains('play')"), True)
        # 레버(다음에 멈추는 칸을 레버 칸으로 침): 조금 밀면 안 넘어가고, 끝까지 밀면 넘어가 TV 다리가 그대로 바뀜
        await tv.evaluate("(() => { const g = window.__board.g, a = g.arrive; g.arrive = () => { const o = a(); if (g.S.phase === 'arriveDone' && !g.S.pending) { g.S.pending = { type: 'lever' }; g.S.bridge = 0; o.lever = { now: 'cross' }; g.arrive = a; } return o; }; })()")
        i = await turn_to("[data-k=lever]"); ask = await tv.evaluate("window.__board.pending.id"); await ph[i].evaluate(GRAB + "f('pointerdown', -0.12); await nap(200); f('pointermove', -0.07); await nap(500); window.__small = window.__join.thing.state.at; f('pointermove', 0.08); for (let i = 0; i < 50 && !window.__join.thing.state.at; i++) await nap(100); window.__big = window.__join.thing.state.at; })()")
        await ph[i].screenshot(path=str(OUT / "pad_lever.png")); check("레버: 조금은 버티고 많이 밀면 철컥", await ph[i].evaluate("[window.__small, window.__big]"), [0, 1]); await tv.wait_for_timeout(500); check("TV도 고른 다리를 보여 줌", await tv.evaluate("document.querySelectorAll('.bmark').length > 0"), True)
        await ph[i].evaluate("document.querySelector('#pad .thing').dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7 }))"); await tv.wait_for_function(f"!window.__board.pending || window.__board.pending.id !== {ask}", timeout=60000); check("손을 떼면 돌다리가 정해짐", await tv.evaluate("window.__board.g.S.bridge"), 1)
        # 아이템 냥펀치 → 두 휴대폰 흔들기: 더 많이 흔든 쪽이 이기고 왕관을 빼앗음
        i = await turn_to("[data-v=roll]"); j = (i + 1) % 4
        await tv.evaluate(f"(() => {{ const B = window.__board, S = B.g.S, L = B.route.main.L; for (const p of S.players) {{ p.items = []; p.cushion = false; }} S.players[{i}].items = ['punch']; S.players[{i}].pos = L[1]; S.players[{j}].pos = L[3]; S.players[{j}].crowns = 1; S.players[{j}].trail = [L[0], L[1], L[2]]; }})()")
        await ph[i].reload(); await ph[i].wait_for_function("document.querySelector('#pad [data-v=roll]')", timeout=20000)
        ask = await tv.evaluate(f"(() => {{ const B = window.__board, q = B.pending; q.opts.unshift({{ v: 0, b: '냥펀치' }}); q.ok(0); return q.id; }})()")
        await ph[i].wait_for_function("document.querySelector('#pad [data-v=back]')", timeout=30000); await ph[i].click(f"#pad [data-v=p{j}]"); await ph[i].click("#pad .go")
        for k in (i, j): await ph[k].wait_for_function("document.querySelector('#pad .shake')", timeout=60000)
        await ph[i].evaluate(SHAKE)
        await tv.wait_for_function(f"window.__board.g.S.players[{j}].crowns === 0", timeout=60000)
        check("더 흔든 쪽이 왕관을 빼앗음", await tv.evaluate(f"(() => {{ const S = window.__board.g.S, L = window.__board.route.main.L; return [S.players[{i}].crowns >= 1, S.players[{j}].pos === L[1], S.players[{i}].pos === L[1]]; }})()"), [True, True, True])
        # 다음 라운드 사건을 낙석으로 정해 두고, 노린 휴대폰만 흔들기 화면이 나오고 흔들면 피함
        await tv.evaluate("(() => { const g = window.__board.g, r = g.rollEvent, a = g.applyEvent, s = g.setRanks; g.setRanks = (...x) => { g.S.round += g.S.round % 2; return s(...x); }; g.rollEvent = () => (window.__ev = r('rock')); g.applyEvent = (x) => (window.__res = a(x)); })()")
        hit = """setInterval(() => { const b = document.querySelector('#pad .shake'); if (b && document.querySelector('#pad h2')?.textContent === '피해요') { window.__dodge = 1; dispatchEvent(new DeviceMotionEvent('devicemotion', { accelerationIncludingGravity: { x: 30, y: 0, z: 0 } })); } }, 40)"""
        for g in ph: await g.evaluate(f"window.__iv = {hit}")
        for _ in range(60):
            if await tv.evaluate("!!window.__res"): break
            i = await now()
            if i >= 0 and await btns(ph[i]) and not await ph[i].evaluate("document.querySelector('#pad h2')?.textContent === '피해요'"): await step(ph[i])
            await tv.wait_for_timeout(700)
        t = await tv.evaluate("window.__ev.target ? +window.__ev.target.slice(1) : -1")
        check("낙석은 노린 휴대폰에만", [bool(await g.evaluate("window.__dodge")) for g in ph], [k == t for k in range(4)]); print("낙석", await tv.evaluate("JSON.stringify(window.__res)"))
        for g in ph: await g.evaluate("clearInterval(window.__iv)")
        # 왕관 3개로 제단 앞에 둔 고양이가 제 차례에 이김 → 고양이 고르기로
        await tv.evaluate("(() => { const S = window.__board.g.S; for (const p of S.players) { p.crowns = 3; p.pos = window.__board.route.front; } })()")
        for _ in range(12):
            if await tv.evaluate("window.__board.g.S.phase === 'over'"): break
            i = await now()
            if i >= 0 and await btns(ph[i]): await step(ph[i])
            await tv.wait_for_timeout(2500)
        check("왕관 3개로 제단", await tv.evaluate("window.__board.g.S.phase"), "over")
        # 엔딩: 넷이 순위대로 앉고, 1P 휴대폰에서 다음을 고름
        await tv.wait_for_function("window.__sfx.song === 'win'", timeout=120000); check("우승 음악은 팡파르 뒤에", await tv.evaluate("window.__sfx.log.some((x) => x[1] === 'win')"), True)
        W = "[...document.querySelectorAll('#pad button')].some((b) => b.textContent === '한 판 더')"; await ph[0].wait_for_function(W, timeout=120000); check("엔딩: 1P만 고름", [await g.evaluate(W) for g in ph], [True, False, False, False]); await tv.wait_for_timeout(1500)
        check("엔딩: 순위 넷", await tv.evaluate("document.querySelectorAll('.bpin.rank').length"), 4); await tv.screenshot(path=str(OUT / "board_end.png")); await ph[0].screenshot(path=str(OUT / "pad_end.png")); await ph[1].screenshot(path=str(OUT / "pad_end2.png"))
        await ph[0].locator("#pad .opts button").nth(1).click()
        await tv.wait_for_function("!document.getElementById('tv').classList.contains('board')", timeout=60000); await tv.wait_for_timeout(1500)
        check("길 그림이 지워짐", await tv.evaluate("document.querySelectorAll('#route .dot').length"), 0)
        check("돌아오면 준비 풀림", await tv.evaluate("document.querySelectorAll('.tag.ready').length"), 0); check("돌아오면 타이틀 곡, 취소 소리는 안 남", [await tv.evaluate("window.__sfx.song"), (await rings()).split()[-1] == "ready-off"], ["title", False])
        await tap(ph[0], "#prev"); await tap(ph[1], "#prev"); await tap(ph[1], "#prev")
        NOW = [await name(g) for g in ph]; print("지금 고양이", NOW)
        fifth = await phone(); check("다섯째", await fifth.evaluate("window.__join.state"), "full")
        await tv.wait_for_timeout(6000); await tv.screenshot(path=str(OUT / "title.png")); await ph[1].screenshot(path=str(OUT / "join.png")); await fifth.screenshot(path=str(OUT / "join_full.png"))
        IN = "window.__join && window.__join.state === 'in'"
        await ph[2].reload(); await ph[2].wait_for_function(IN, timeout=20000); check("휴대폰 새로고침 뒤 같은 자리", await name(ph[2]), NOW[2])
        await ph[1].evaluate("window.__join.drop()"); await ph[1].wait_for_timeout(200); await ph[1].wait_for_function(IN, timeout=20000); check("끊긴 뒤 같은 자리", await name(ph[1]), NOW[1])
        await tv.reload(); await tv.wait_for_function("window.__ready && !document.getElementById('join').hidden", timeout=90000)
        for g in ph: await g.wait_for_function(IN, timeout=40000)
        check("TV 새로고침 뒤 같은 방", await tv.evaluate("window.__room.code"), code); check("TV 새로고침 뒤 같은 자리·같은 고양이", [await name(g) for g in ph], NOW); await tv.wait_for_function(f"{FACE} === 'PP33'", timeout=60000); check("TV 새로고침 뒤 같은 얼굴", await tv.evaluate(FACE), "PP33")
        await ph[0].context.close(); await tv.wait_for_timeout(9000); check("나간 직후엔 자리 유지", await here(), "1111")
        await tv.wait_for_timeout(34000); check("30초 뒤 자리 비움", await here(), "0111")
        g = await phone(); check("새 휴대폰이 빈자리로", (await name(g))[:2], "1P")
        print("errors", errs, "실패", bad); await b.close(); return not errs and not bad
def serve(main):
    """로컬 PeerJS 서버 + 정적 서버를 띄우고 main 을 돌림(mini_test.py 도 씀)"""
    peer = subprocess.Popen(["npx", "-y", "-p", "peer", "peerjs", "--port", "9000", "--host", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    web = subprocess.Popen(["python3", "-m", "http.server", "8080", "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try: time.sleep(8); ok = asyncio.run(main())
    finally: peer.terminate(); web.terminate()
    raise SystemExit(0 if ok else 1)
if __name__ == "__main__": serve(main)
