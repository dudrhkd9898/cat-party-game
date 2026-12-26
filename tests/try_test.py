"""모두 해 보기(2026-12-26 사용자: 설명과 연습을 나 혼자 휴대폰으로, 셋은 컴퓨터): title.html?try=1 → 휴대폰 1대로 출발 → 게임 고르기 → 설명 → 연습 → 멈춤 화면의 '다른 게임 고르기' → 다음. 실행(저장소 맨 위): python3 tests/try_test.py [게임 …]   (먼저 pixel-quilt/tools/build-tv.sh)"""
import asyncio, sys
from playwright.async_api import async_playwright
from title_join_test import OUT, Q, serve
ALL = ["potato", "raft", "bell", "dog", "pull", "mugung", "dye", "fish", "boat", "fog", "grill", "yarn", "hide", "catnip"]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-features=WebRtcHideLocalIpsWithMdns", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); errs = []; bad = []
        def check(name, got, want): print(("통과" if got == want else "실패"), name, got, flush=True); bad.extend([] if got == want else [name])
        tv = await (await b.new_context(viewport={"width": 640, "height": 360})).new_page(); tv.on("pageerror", lambda e: errs.append("TV " + str(e))); tv.on("console", lambda m: errs.append("TV " + m.text) if m.type == "error" and "미니게임" in m.text else None)
        await tv.goto(f"http://127.0.0.1:8080/game/title.html?{Q}&q=1&seed=5&try=1"); await tv.wait_for_function("window.__ready && !document.getElementById('join').hidden", timeout=90000)
        g = await (await b.new_context(viewport={"width": 844, "height": 390}, is_mobile=True, has_touch=True)).new_page(); g.on("pageerror", lambda e: errs.append("폰 " + str(e)))
        await g.goto(f"http://127.0.0.1:8080/game/join.html?room={await tv.evaluate('window.__room.code')}&{Q}"); await g.wait_for_function("window.__join.state === 'in'", timeout=60000); await g.click("#ready")
        picking = "document.querySelectorAll('#pad .opts [data-v=potato]').length === 1 && !document.querySelector('#pad').hidden"
        await g.wait_for_function(picking, timeout=240000); check("혼자 출발해 바로 고르기", await g.evaluate("document.querySelectorAll('#pad .opts button').length"), 14)
        for n, v in enumerate(sys.argv[1:] or ALL):
            await g.evaluate(f"document.querySelector('#pad .opts [data-v={v}]').click()"); await g.wait_for_timeout(600); await g.evaluate("document.querySelector('#pad button.go').click()"); hunter = n % 2
            if v in ("hide", "catnip", "fog"):
                await g.wait_for_function("document.querySelectorAll('#pad .opts button').length === 2", timeout=20000)
                if v == "fog": await g.screenshot(path=str(OUT / "try_side.png"))
                await g.evaluate(f"document.querySelectorAll('#pad .opts button')[{hunter}].click()")
            await tv.wait_for_function("window.__board.mini && !document.getElementById('tv').classList.contains('wipe')", timeout=120000)
            check(f"{v}: 고양이 넷, 장면 설명부터", await tv.evaluate("[window.__board.mini.team.game, Object.keys(window.__board.mini.team.look).length, window.__board.mini.team.scenes]"), [v, 4, True])
            if v in ("hide", "catnip"): check(f"{v}: 고른 쪽", await tv.evaluate("window.__board.mini.team.king === 'p0'"), not hunter)
            if v == "fog": check("fog: 고른 팀", await tv.evaluate("window.__board.mini.team.teams.findIndex((t) => t.includes('p0'))"), hunter)
            for _ in range(200):
                if await tv.evaluate("window.__board.mini?.team.trial === true && !document.getElementById('mini').classList.contains('wait')"): break
                await g.evaluate("(() => { const r = document.querySelector('.mn .sides button[data-v]:not([disabled])'), o = document.querySelector('.mn .ok'); if (o?.offsetParent && !o.disabled) o.click(); else r?.click(); })()"); await tv.wait_for_timeout(500)
            check(f"{v}: 연습", await tv.evaluate("window.__board.mini?.team.trial"), True); await tv.wait_for_timeout(2500); await tv.screenshot(path=str(OUT / f"try_{v}.png")); await g.screenshot(path=str(OUT / f"try_{v}_pad.png"))
            await tv.evaluate("void (window.__was = window.__mini)")
            if v == "dog":      # 준비를 누르면 진짜 판까지 하고 다시 고르기로
                await g.evaluate("document.querySelector('.mn .rdyb').click()"); await tv.wait_for_function("window.__board.mini?.team.trial === false && window.__mini !== window.__was && window.__mini.phase === 'go'", timeout=60000); await tv.evaluate("window.__mini.end()")
            elif v == "hide" and hunter == 0 or v == "catnip":
                await g.evaluate("document.querySelector('.mn .rdyb').click()"); await tv.wait_for_function("window.__board.mini?.team.trial === false", timeout=60000); await tv.wait_for_timeout(3000)
            if v != "dog":
                await tv.evaluate("window.__menu.act(0, { v: 'open' })"); await g.wait_for_function("document.querySelector('.pmenu [data-v=skip]')?.offsetParent", timeout=10000)
                if n < 2: await g.screenshot(path=str(OUT / "try_menu.png"))
                await g.click(".pmenu [data-v=skip]")
            await g.wait_for_function(picking, timeout=180000); check(f"{v}: 다시 고르기", await g.evaluate(f"document.querySelector('#pad .opts [data-v={v}]').classList.contains('done')"), True)
        await g.screenshot(path=str(OUT / "try_pick.png")); await tv.screenshot(path=str(OUT / "try_tv.png"))
        await tv.reload(); await g.wait_for_function("document.querySelectorAll('#pad .opts .done').length > 0", timeout=120000); check("새로고침해도 해 본 게임 표시", await g.evaluate("document.querySelectorAll('#pad .opts .done').length"), len(set(sys.argv[1:] or ALL)))
        check("오류 없음", errs, []); await b.close(); print("실패: " + ", ".join(bad) if bad else "모두 통과", flush=True); return not bad
if __name__ == "__main__": serve(main)
