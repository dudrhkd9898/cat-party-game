"""한 판을 처음부터 끝까지 저절로: 진짜 미니게임·룰렛·사건·엔딩까지. 시계를 빨리 돌리고 그림은 그리지 않으므로(논리와 오류만 봄) 한 판이 몇 분이면 끝난다.
실행(저장소 맨 위): python3 tests/full_run_test.py [고양이 수=4] [씨앗=1] [길이=20] [미니게임 하나만] [주소 뒤에 더할 것]   (먼저 pixel-quilt/tools/build-tv.sh, 8080 에 정적 서버)"""
import asyncio, os, sys, time
from playwright.async_api import async_playwright
n, seed, length, only, more = (sys.argv[1:] + ["4", "1", "20", "", ""][len(sys.argv) - 1:])[:5]
FAST = """(() => { let T = 1000, id = 0; const jobs = new Map(), frames = new Map(), raw = window.setTimeout.bind(window), W = window; performance.now = () => T;
 W.setTimeout = (f, ms = 0, ...a) => { jobs.set(++id, { t: T + (+ms || 0), f, a }); return id; }; W.clearTimeout = (i) => jobs.delete(i);
 W.setInterval = (f, ms = 0, ...a) => { jobs.set(++id, { t: T + ms, f, a, every: Math.max(1, ms) }); return id; }; W.clearInterval = W.clearTimeout;
 W.requestAnimationFrame = (f) => { frames.set(++id, f); return id; }; W.cancelAnimationFrame = (i) => frames.delete(i);
 const run = (f, a) => { try { f(...a); } catch (e) { W.__errs.push(String(e && e.stack || e)); } }; W.__errs = []; W.__games = [];
 const ch = new MessageChannel(); const tick = () => { T += 33; for (const [i, j] of [...jobs]) if (j.t <= T && jobs.has(i)) { if (j.every) j.t = T + j.every; else jobs.delete(i); run(j.f, j.a); }
   const F = [...frames.values()]; frames.clear(); for (const f of F) run(f, [T]); ch.port2.postMessage(0); }; ch.port1.onmessage = tick; raw(() => ch.port2.postMessage(0), 50); W.__T = () => T;
 for (const C of [W.WebGL2RenderingContext, W.WebGLRenderingContext]) for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'clear', 'generateMipmap']) if (C) C.prototype[k] = () => {}; })()"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); errs = []
        g = await (await b.new_context(viewport={"width": 320, "height": 180})).new_page(); g.on("pageerror", lambda e: errs.append(str(e))); g.on("console", lambda m: errs.append(m.text) if m.type in ("error", "warning") and "GL Driver" not in m.text and "GPU stall" not in m.text and "AudioContext" not in m.text and "PCFSoft" not in m.text else None); g.on("requestfailed", lambda r: errs.append("못 받음 " + r.url) if r.failure != "net::ERR_ABORTED" else None); g.on("response", lambda r: errs.append(f"{r.status} {r.url}") if r.status >= 400 else None)
        await g.add_init_script(FAST); await g.goto(f"http://127.0.0.1:{os.environ.get('PORT', 8080)}/game/title.html?mock=1&n={n}&board=1&bots=1&seed={seed}&len={length}&q=1{'&mini=' + only if only else ''}{more}")
        t0 = time.time(); was = None; same = 0; ok = False
        LOOK = """(() => { const B = window.__board; if (!B) return { at: 'title' }; const S = B.g.S, m = B.mini; return { at: S.phase + (document.getElementById('tv').classList.contains('ending') ? ' 엔딩' : ''), r: S.round, turn: S.turn ?? '', mini: m ? m.team.game : '', T: Math.round(window.__T() / 1000), pos: S.players.map((q) => `${q.pos}/${q.crowns}/${q.stam}`).join(' '), say: document.getElementById('bsay')?.textContent, errs: window.__errs.splice(0) }; })()"""
        while time.time() - t0 < 2400:
            await asyncio.sleep(3); s = await g.evaluate(LOOK); new = s.pop("errs", []); errs += new; [print("  !!", e[:300], flush=True) for e in new]; key = (s["at"], s.get("r"), s.get("mini")); T = s.get("T", 0)
            if key != was: print(f"{time.time() - t0:5.0f}s", s, flush=True); was = key; t1 = T; r1 = time.time()
            if "엔딩" in s["at"]: ok = True; await asyncio.sleep(4); errs += await g.evaluate("window.__errs"); break
            if T - t1 > 900 and time.time() - r1 > 150: print("멈춤", s); break
        print("오류", len(errs)); [print("  ", e[:400]) for e in dict.fromkeys(errs)]; print("끝까지" if ok and not errs else "실패"); await b.close(); raise SystemExit(0 if ok and not errs else 1)
asyncio.run(main())
