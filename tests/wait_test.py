"""끊긴 휴대폰 기다리기(2026-12-26, src/tv-menu.js watch). 실행(저장소 맨 위): python3 tests/wait_test.py   (먼저 pixel-quilt/tools/build-tv.sh. 화면은 tests/out/wait_*.png)
미니게임 설명 단계에서 끊김 → 10초 → 1P 에게 묻기 → 10초 더 → 빼고 시작하기 → 1P 만 준비해도 시작 → 돌아오면 다시 조작 · 바로 돌아오면 그대로 이어 감 · 모두 끊긴 채 70초가 지나도 판이 그대로"""
import asyncio
from playwright.async_api import async_playwright
from title_join_test import OUT, Q, drop_out, serve
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-features=WebRtcHideLocalIpsWithMdns", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); errs = []; bad = []
        def check(name, got, want): print(("통과" if got == want else "실패"), name, got, flush=True); bad.extend([] if got == want else [name])
        tv = await (await b.new_context(viewport={"width": 960, "height": 540})).new_page(); tv.on("pageerror", lambda e: errs.append("TV " + str(e)))
        await tv.goto(f"http://127.0.0.1:8080/game/title.html?{Q}&q=1&seed=5&speed=2&lay=0&mini=dog&intro=0"); await tv.wait_for_function("window.__ready && !document.getElementById('join').hidden", timeout=90000)
        url = f"http://127.0.0.1:8080/game/join.html?room={await tv.evaluate('window.__room.code')}&{Q}"; ph = []
        for _ in range(3):
            g = await (await b.new_context(viewport={"width": 844, "height": 390}, is_mobile=True, has_touch=True)).new_page(); g.on("pageerror", lambda e: errs.append("폰 " + str(e))); await g.goto(url); await g.wait_for_function("window.__join.state === 'in'", timeout=60000); ph.append(g)
        for g in ph: await g.click("#ready")
        await tv.wait_for_function("document.getElementById('tv').classList.contains('len')", timeout=60000); await tv.wait_for_timeout(2500); await ph[0].click("#start")
        W = "document.querySelector('#tmenu .lost')?.offsetParent"; text = lambda: tv.evaluate("['h3', '.n'].map((q) => { const e = document.querySelector('#tmenu .lost ' + q).cloneNode(true); e.querySelectorAll('[aria-label]').forEach((s) => s.replaceWith(s.getAttribute('aria-label'))); return e.textContent; })"); ask = lambda g: g.evaluate("[...document.querySelectorAll('.pmenu button')].filter((b) => b.offsetParent).map((b) => b.textContent)")
        # 설명 단계에서 3P 가 끊김
        await tv.wait_for_function("window.__board?.mini && window.__mini && !document.getElementById('tv').classList.contains('wipe')", timeout=120000)
        await ph[2].goto("about:blank"); await tv.wait_for_function(W, timeout=30000); check("기다리는 화면", (await text())[0], "3P 휴대폰을 기다리는 중"); check("게임이 멈춤", await tv.evaluate("document.getElementById('tv').classList.contains('paused')"), True); await tv.wait_for_timeout(1500); await tv.screenshot(path=str(OUT / "wait_tv.png")); check("10초 동안은 묻지 않음", await ask(ph[0]), []); await ph[0].screenshot(path=str(OUT / "wait_pad_0.png"))
        await tv.keyboard.press("Escape"); check("Esc 로 닫히지 않음", await tv.evaluate("window.__menu.open"), True)
        await ph[0].wait_for_function("document.querySelector('.pmenu [data-v=start]')?.offsetParent", timeout=20000); check("1P 에게 물음", await ask(ph[0]), ["빼고 시작하기", "10초 더 기다리기"]); check("2P 에게는 안 물음", await ask(ph[1]), []); await tv.wait_for_timeout(300); await tv.screenshot(path=str(OUT / "wait_tv_ask.png")); await ph[0].screenshot(path=str(OUT / "wait_pad_ask.png")); await ph[1].screenshot(path=str(OUT / "wait_pad_other.png"))
        await ph[0].click(".pmenu [data-v=more]"); await tv.wait_for_function("document.querySelector('#tmenu .n b')", timeout=5000); await ph[0].wait_for_function("!document.querySelector('.pmenu [data-v=start]')", timeout=5000); await tv.wait_for_timeout(6000); check("10초 더 기다림", await ask(ph[0]), [])
        await drop_out(tv, ph[0]); check("빼고 시작", await tv.evaluate("[...window.__menu.out]"), [2])
        for _ in range(300):
            if await tv.evaluate("window.__mini?.phase === 'go' && window.__board.mini && window.__board.mini.team.trial === false"): break
            for g in ph[:2]: await g.evaluate("(() => { const o = document.querySelector('.mn .ok'), r = document.querySelector('.mn .rdyb'); if (o?.offsetParent && !o.disabled) o.click(); else if (r && !r.hidden && r.textContent === '준비') r.click(); })()")
            await tv.wait_for_timeout(400)
        check("3P 없이도 모두 준비로 침", await tv.evaluate("[window.__mini?.phase, window.__board.mini.team.trial]"), ["go", False])
        await ph[2].goto(url); await ph[2].wait_for_function("document.querySelector('.mn.play')", timeout=40000); check("돌아오면 다시 조작", await tv.evaluate("[window.__menu.out.size, window.__menu.open]"), [0, False])
        # 하는 중에 끊겼다 돌아옴: 시계가 그대로
        await ph[1].goto("about:blank"); await tv.wait_for_function(W, timeout=30000); t = await tv.evaluate("window.__mini.S?.t ?? window.__mini.G.S.t"); await tv.wait_for_timeout(3000); check("멈춘 동안 게임 시계가 안 감", await tv.evaluate("window.__mini.S?.t ?? window.__mini.G.S.t"), t); await ph[1].goto(url); await tv.wait_for_function("!window.__menu.open", timeout=30000); check("돌아오면 바로 이어 감", await ask(ph[0]), [])
        # 말판: 모두 끊김
        await tv.evaluate("window.__mini.end()"); await tv.wait_for_function("window.__board.pending", timeout=180000); slot = await tv.evaluate("window.__board.pending.slot"); dump = "JSON.stringify([window.__board.pending?.id, window.__board.g.dump()])"
        for g in ph: await g.goto("about:blank")
        await tv.wait_for_function(W, timeout=30000); was = await tv.evaluate(dump); await tv.wait_for_timeout(1500); check("모두 끊김", (await text())[:2], ["1P, 2P, 3P 휴대폰을 기다리는 중", "다시 들어오면 이어서 해요"]); await tv.screenshot(path=str(OUT / "wait_tv_all.png")); await tv.wait_for_timeout(70000); check("70초 뒤에도 판이 그대로", await tv.evaluate(dump), was)
        for g in ph: await g.goto(url)
        await tv.wait_for_function("!window.__menu.open", timeout=60000); check("돌아오면 그 차례 그대로", await tv.evaluate(dump), was); await ph[slot].wait_for_function("window.__join.step || document.querySelector('#pad button')", timeout=30000)
        # 빼고 하면 컴퓨터가 그 차례를 함
        a = await tv.evaluate("window.__board.pending.id"); boss = 1 if slot == 0 else 0; await ph[slot].goto("about:blank"); await drop_out(tv, ph[boss]); await tv.wait_for_function(f"window.__board.pending?.id !== {a}", timeout=30000); check("빼면 컴퓨터가 그 차례를 함", True, True)
        # 뺀 채로 TV 를 새로고침: 뺀 사람은 다시 기다리지 않음. 처음 화면으로
        await tv.reload(); await tv.wait_for_function("window.__board && !document.getElementById('tv').classList.contains('wipe')", timeout=120000); await tv.wait_for_timeout(5000); await tv.wait_for_function("!window.__menu.open", timeout=30000); check("새로고침 뒤에도 뺀 그대로", await tv.evaluate("[...window.__menu.out]"), [slot])
        await ph[boss].goto("about:blank"); await tv.wait_for_function(W, timeout=30000); await tv.click("#tmenu [data-go=quit]"); await tv.wait_for_timeout(1200); await tv.click("#tmenu [data-go=quit]"); await tv.wait_for_function("!document.getElementById('tv').classList.contains('board')", timeout=30000); check("처음 화면으로", await tv.evaluate("window.__menu.open"), False)
        check("오류 없음", errs, []); await b.close(); print("실패: " + ", ".join(bad) if bad else "모두 통과", flush=True); return not bad
if __name__ == "__main__": raise SystemExit(0 if serve(main) else 1)
