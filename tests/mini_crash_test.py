"""미니게임을 못 불러오거나 하다가 멎을 때(2026-12-26 사용자: 제비뽑기로 넘어가지 말고 계속 시도, 5번 안 되면 1P 에게 묻기). 실행(저장소 맨 위): python3 tests/mini_crash_test.py   (먼저 pixel-quilt/tools/build-tv.sh)"""
import asyncio
from playwright.async_api import async_playwright
from title_join_test import OUT, Q, serve
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-features=WebRtcHideLocalIpsWithMdns", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); errs = []; bad = []; net = {"cut": True, "n": 0}
        def check(name, got, want): print(("통과" if got == want else "실패"), name, got, flush=True); bad.extend([] if got == want else [name])
        tv = await (await b.new_context(viewport={"width": 640, "height": 360})).new_page(); tv.on("pageerror", lambda e: errs.append("TV " + str(e)) if "시험" not in str(e) else None)
        async def gate(r):
            if net["cut"]: net["n"] += 1; await r.abort()
            else: await r.continue_()
        await tv.route("**/dog-game*.js", gate)
        await tv.goto(f"http://127.0.0.1:8080/game/title.html?{Q}&q=1&seed=5&speed=4&lay=0&mini=dog&intro=0"); await tv.wait_for_function("window.__ready && !document.getElementById('join').hidden", timeout=90000)
        url = f"http://127.0.0.1:8080/game/join.html?room={await tv.evaluate('window.__room.code')}&{Q}"; ph = []
        for _ in range(2):
            g = await (await b.new_context(viewport={"width": 844, "height": 390}, is_mobile=True, has_touch=True)).new_page(); g.on("pageerror", lambda e: errs.append("폰 " + str(e))); await g.goto(url); await g.wait_for_function("window.__join.state === 'in'", timeout=60000); ph.append(g)
        for g in ph: await g.click("#ready")
        await tv.wait_for_function("document.getElementById('tv').classList.contains('len')", timeout=60000); await tv.wait_for_timeout(2500); await ph[0].click("#start"); await tv.wait_for_function("window.__board", timeout=120000); net["n"] = 0
        btn = "[...document.querySelectorAll('#pad button')].filter((b) => b.offsetParent && !b.closest('.re')).map((b) => b.textContent)"
        async def asked(): await ph[0].wait_for_function(f"{btn}.some((t) => t.startsWith('다른 게임'))", timeout=120000)
        async def press(t): await ph[0].wait_for_timeout(500); await ph[0].evaluate(f"[...document.querySelectorAll('#pad button')].find((b) => b.offsetParent && b.textContent.startsWith('{t}')).click()"); await ph[0].wait_for_timeout(300); await ph[0].evaluate(f"(() => {{ const o = [...document.querySelectorAll('#pad button')].find((b) => b.offsetParent && b.textContent === '이걸로'); o?.click(); }})()")
        await asked(); check("다섯 번 해 보고 1P 에게 물음", net["n"], 5); await tv.screenshot(path=str(OUT / "crash_tv.png")); await ph[0].screenshot(path=str(OUT / "crash_pad.png")); check("고를 것", await ph[0].evaluate(btn), ["다시 불러오기", "다른 게임 하기"]); check("등수는 아직 없음", await tv.evaluate("window.__board.g.S.players.some((p) => p.rank)"), False)
        await press("다시 불러오기"); await tv.wait_for_timeout(1500); check("다시 시도함", net["n"] > 5, True); net["cut"] = False
        await tv.wait_for_function("window.__mini", timeout=120000); check("인터넷이 돌아오면 같은 게임", await tv.evaluate("window.__board.mini.team.game"), "dog")
        await tv.wait_for_function("window.__mini.G?.step && !document.getElementById('tv').classList.contains('wipe')", timeout=60000); await tv.evaluate("void (window.__mini.G.step = () => { throw new Error('시험'); })")
        await asked(); check("하다가 멎으면 바로 물음", await ph[0].evaluate(btn), ["이 게임 다시 하기", "다른 게임 하기"]); await press("다른 게임")
        await tv.wait_for_function("window.__board.mini && window.__board.mini.team.game !== 'dog'", timeout=120000); check("다른 게임이 열림", True, True)
        check("오류 없음", errs, []); await b.close(); print("실패: " + ", ".join(bad) if bad else "모두 통과", flush=True); return not bad
if __name__ == "__main__": raise SystemExit(0 if serve(main) else 1)
