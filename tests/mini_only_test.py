"""미니게임만 하는 모드: 1P가 '미니게임만' → 1P 휴대폰에서 게임 고르기 → 그 게임이 열림 → 점수가 쌓이고 다음 고르기. 실행(저장소 맨 위): python3 tests/mini_only_test.py   (먼저 pixel-quilt/tools/build-tv.sh. 다섯 판 끝까지는 full_run_test.py 4 1 5)"""
import asyncio
from playwright.async_api import async_playwright
from title_join_test import OUT, Q, serve
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-features=WebRtcHideLocalIpsWithMdns", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); errs = []; bad = []
        def check(name, got, want): print(("통과" if got == want else "실패"), name, got, flush=True); bad.extend([] if got == want else [name])
        tv = await (await b.new_context(viewport={"width": 640, "height": 360})).new_page(); tv.on("pageerror", lambda e: errs.append(str(e)))
        await tv.goto(f"http://127.0.0.1:8080/game/title.html?{Q}&q=1&seed=5"); await tv.wait_for_function("window.__ready && !document.getElementById('join').hidden", timeout=90000)
        url = f"http://127.0.0.1:8080/game/join.html?room={await tv.evaluate('window.__room.code')}&{Q}"; ph = []
        for _ in range(2):
            g = await (await b.new_context(viewport={"width": 390, "height": 760}, is_mobile=True, has_touch=True)).new_page(); g.on("pageerror", lambda e: errs.append(str(e))); await g.goto(url); await g.wait_for_function("window.__join.state === 'in'", timeout=60000); ph.append(g)
        for g in ph: await g.click("#ready")
        await tv.wait_for_function("document.getElementById('tv').classList.contains('len')", timeout=60000); await tv.wait_for_timeout(2500)
        await ph[0].click("#l5"); await ph[0].wait_for_timeout(500); check("시작 단추", await ph[0].inner_text("#start"), "시작하기"); check("TV에도 고른 것", await tv.evaluate("document.querySelector('.len.on').id"), "len5")
        await tv.screenshot(path=str(OUT / "only_len.png")); await ph[0].screenshot(path=str(OUT / "only_join.png")); await ph[0].click("#start")
        for turn, v in ((1, "potato"), (2, "dog")):
            await ph[0].wait_for_function("document.querySelectorAll('#pad .opts button').length > 5", timeout=300000); check(f"{turn}번째: 고를 게임 수", await ph[0].evaluate("document.querySelectorAll('#pad .opts button').length"), 14)
            check("2P는 고르지 않음", await ph[1].evaluate("document.querySelectorAll('#pad .opts button').length"), 0)
            await ph[0].evaluate(f"document.querySelector('#pad .opts [data-v={v}]').click()"); await tv.wait_for_timeout(900); await tv.screenshot(path=str(OUT / f"only_pick{turn}.png")); await ph[0].screenshot(path=str(OUT / f"only_pad{turn}.png"))
            await ph[0].evaluate("document.querySelector('#pad button.go').click()"); await tv.wait_for_function("window.__board.mini", timeout=60000); check("고른 게임이 열림", await tv.evaluate("window.__board.mini.team.game"), v)
            if turn == 2: break
            await tv.wait_for_function("window.__potato", timeout=180000); await ph[1].wait_for_function("document.querySelector('.mn .ok')?.offsetParent", timeout=60000)
            for g in ph: await g.evaluate("document.querySelector('.mn .ok').click()")
            await tv.wait_for_function("window.__potato.phase === 'go'", timeout=120000); await tv.evaluate("(() => { const S = window.__potato.G.S; setInterval(() => { if (S.pot && S.pot.fuse > 0.3) S.pot.fuse = 0.3; }, 50); })()")
            await tv.wait_for_function("window.__board.g.S.players.some((q) => q.stam)", timeout=400000); await tv.wait_for_timeout(1500); await tv.screenshot(path=str(OUT / "only_points.png")); await ph[0].screenshot(path=str(OUT / "only_got.png")); check("1등 4점, 2등 3점", sorted(await tv.evaluate("window.__board.g.S.players.map((q) => q.stam)")), [3, 4])
        check("오류 없음", errs, []); await b.close(); print("실패: " + ", ".join(bad) if bad else "모두 통과", flush=True); return not bad
if __name__ == "__main__":
    serve(main)
