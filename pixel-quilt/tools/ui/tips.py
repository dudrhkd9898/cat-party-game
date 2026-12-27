"""말판에서 처음 만난 것을 알려 주는 창의 설명 영상(src/board-fx.js TIPS)을 진짜 말판 장면으로 찍음 → public/tips/<이름>.webm
고양이나 말판 그림이 바뀌면 다시 돌림. 먼저 npx vite --port 5413 --host 127.0.0.1
python3 tools/ui/tips.py [이름 …]        장면마다 무엇을 보여 줄지는 tips_stage.js. 시계를 한 장씩 보내며 찍으므로 느린 컴퓨터에서도 매끄러움
  STILL=1 이면 영상 없이 여섯 장만 /tmp/tips/<이름>.jpg 로 이어 붙임(구도 볼 때)"""
import io, os, pathlib, subprocess, sys, time
from PIL import Image
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent; OUT = HERE.parents[1] / 'public' / 'tips'; TMP = pathlib.Path('/tmp/tips'); TMP.mkdir(exist_ok=True); OUT.mkdir(exist_ok=True)
W, H, FPS, STILL = 768, 432, 24, os.environ.get('STILL')
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox']
# 가짜 시계: __v.on 이면 시간이 __v.step(ms) 을 부를 때만 흐름(다음 장면, 예약, 글상자의 움직임까지)
CLOCK = """(() => { const P = performance, now = P.now.bind(P), raf = window.requestAnimationFrame.bind(window), sT = window.setTimeout.bind(window), cT = window.clearTimeout.bind(window); let T = 0, id = 1e6; const F = new Map(), J = new Map(), seen = new WeakSet();
  const V = window.__v = { on: false, start() { T = now(); V.on = true; }, async step(ms) { T += ms; for (const a of document.getAnimations()) { if (!seen.has(a)) { seen.add(a); a.pause(); a.currentTime ??= 0; } else { const e = a.effect.getComputedTiming().endTime; a.currentTime += ms; if (a.currentTime >= e) a.finish(); } }
    for (const [k, j] of [...J]) if (j.at <= T && J.delete(k)) j.f(...j.a); for (const [k, f] of [...F]) { F.delete(k); f(T); } for (let i = 0; i < 6; i++) await 0; } };
  P.now = () => (V.on ? T : now()); window.requestAnimationFrame = (f) => { if (!V.on) return raf((t) => (V.on ? F.set(++id, f) : f(t))); F.set(++id, f); return id; }; const cR = window.cancelAnimationFrame.bind(window); window.cancelAnimationFrame = (n) => { if (!F.delete(n)) cR(n); };
  window.setTimeout = (f, ms = 0, ...a) => { if (!V.on || typeof f !== 'function') return sT(f, ms, ...a); J.set(++id, { f, a, at: T + ms }); return id; }; window.clearTimeout = (n) => { if (!J.delete(n)) cT(n); }; })()"""
names = sys.argv[1:]
with sync_playwright() as p:
    b = p.chromium.launch(args=ARGS); stage = (HERE / 'tips_stage.js').read_text()
    if not names: names = [l.split('(')[0].split()[-1] for l in stage.splitlines() if l.startswith('  async ') and '/* 영상 */' in l]
    for k in names:
        t0 = time.time(); g = b.new_page(viewport={'width': W, 'height': H}); g.on('pageerror', lambda e: print('✗', k, (e.stack or str(e))[:500], flush=True)); g.on('console', lambda m: print('console', m.text[:200], flush=True) if m.type == 'error' and 'Failed to load' not in m.text else None); g.add_init_script(CLOCK)
        g.goto('http://127.0.0.1:5413/title.html?mock=1&n=4&board=1&lay=0&luck=L&seed=5&intro=0&mini=0&q=1'); g.wait_for_function("window.__board && window.__board.pending && document.getElementById('tv').className.includes('board') && !document.getElementById('tv').className.includes('wipe')", timeout=180000, polling=500)
        g.wait_for_timeout(1500); g.evaluate('window.__v.start()'); g.evaluate(stage); g.evaluate("(k) => window.__tips.begin(k)", k); shots = []; n = 0
        for _ in range(30): g.evaluate(f'__v.step({1000 / FPS})')      # 카메라가 자리를 잡고 표가 나타나는 동안
        g.evaluate("(k) => { window.__tips.go(k); }", k)
        while not g.evaluate('window.__tips.done') and n < FPS * 12:
            g.evaluate(f'__v.step({1000 / FPS})'); n += 1
            if not STILL or n % 8 == 0: shots.append(g.screenshot(type='jpeg', quality=95, timeout=90000))
        g.close(); print(k, f'{n / FPS:.1f}초 찍는 데 {time.time() - t0:.0f}초', flush=True)
        if STILL:
            L = [Image.open(io.BytesIO(s)).resize((512, 288)) for s in shots]; R = (len(L) + 2) // 3; im = Image.new('RGB', (1536, 288 * R)); [im.paste(q, (i % 3 * 512, i // 3 * 288)) for i, q in enumerate(L)]; im.save(TMP / f'{k}.jpg', quality=85); continue
        f = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuv420p', '-crf', '37', '-b:v', '0', '-row-mt', '1', '-cpu-used', '2', '-an', str(OUT / f'{k}.webm')], stdin=subprocess.PIPE)
        for s in shots: f.stdin.write(s)
        f.stdin.close(); f.wait(); print('  ', (OUT / f'{k}.webm').stat().st_size // 1024, 'KB', flush=True)
    b.close()
