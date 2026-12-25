// 휴대폰에서 손으로 만지는 물건 둘(2026-12-23 사용자 설계): 레버와 상자. 글 없이 손맛으로 알게 한다. 모양·색은 말판 발판 위의 물건(tools/foothold/make_foothold.py)과 같음
//   레버: 잡고 옮기면 처음엔 뻑뻑하게 버티다가(막대가 휘고 부르르) 어느 정도 넘으면 철컥하고 다음 자리로 넘어감. 손을 떼고 잠깐 두면 고리가 차면서 정해짐. 다시 잡으면 취소
//   상자: 흔들면 같이 흔들리며 뚜껑이 들썩들썩 열리려고 함 → 충분히 흔든 뒤 멈추면 숨을 들이마시듯 움츠렸다가 활짝. 누르는 것도 한 번 흔든 것으로 셈
// view.lever = {now, opts: [{v, b}]} → {t:'sel', v}(철컥할 때마다) · {t:'act', v}(정해짐)      view.box = {need} → {t:'shk', n} · {t:'act', v:'open'}(활짝 열리는 순간)
import { senses } from './senses.js';
import { touch } from './sfx.js';
import { createClay, rotX, rotZ } from './clay-gl.js';
import { headHTML, mix, shakes } from './pad-view.js';
import { inside } from './land.js';
import { clamp, lerp, still } from './hp-bar.js';
export const THING_CSS = `
.pad.th { display: block; padding: 0; touch-action: none; overflow: hidden; }
.pad.th[hidden] { display: none; }
.th canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; } .th .shade { position: absolute; left: 0; top: 0; background: radial-gradient(closest-side, #4a1c10 38%, #4a1c1099 66%, #4a1c1000); pointer-events: none; } .th .stage { position: absolute; inset: 0; }
.pad.th .thing { position: absolute; left: 18%; right: 18%; top: 20%; bottom: 0; min-height: 0; padding: 0; background: none; border-radius: 30px; box-shadow: none; touch-action: none; cursor: grab; } .pad.th .thing:active { transform: none; }
.th .way { position: absolute; width: 132px; margin: -39px 0 0 -66px; }
.pad.th .way { min-height: 78px; padding: 9px 6px 7px; border-radius: 22px 18px 24px 19px; background: color-mix(in srgb, var(--me) 38%, #fff4da); box-shadow: 0 3px 0 color-mix(in srgb, var(--me) 70%, #5a3427); color: #5a3427; font-size: 20px; line-height: 1; transform: scale(.84); transition: transform .2s cubic-bezier(.3, 1.9, .5, 1), opacity .2s; }
.pad.th .ways.off .way { opacity: 0; pointer-events: none; }
.pad.th .way[aria-pressed=true] { background: #fff; box-shadow: 0 7px 0 #b99b78; transform: translateY(-5px) scale(1.08); }
.th .way svg { display: block; width: 92px; height: 40px; margin: 0 auto 5px; } .th .way .g { fill: currentColor; opacity: .45; } .th .way .b { stroke: currentColor; stroke-width: 6; stroke-linecap: round; fill: none; } .pad.th .way[aria-pressed=true] .b { stroke: #ef8f35; }
.th .say { position: absolute; left: 0; right: 0; top: 60px; font: 30px/1.2 'Kedu', 'Jua', sans-serif; transition: opacity .2s; pointer-events: none; } .th .say.off { opacity: 0; }
.th .got { position: absolute; left: 0; right: 0; top: 54px; pointer-events: none; } .th .got h2 { font-size: 42px; line-height: 1.1; } .th .got p { margin-top: 4px; }`;
const PIC = {   // 돌다리의 세 상태 그림: 두 절벽을 이음 / 위로 건너뜀 / 끊김
  cross: '<rect class="g" x="0" y="20" width="24" height="24" rx="6"/><rect class="g" x="68" y="20" width="24" height="24" rx="6"/><path class="b" d="M16 15H76"/>',
  short: '<rect class="g" x="0" y="30" width="24" height="16" rx="6"/><rect class="g" x="68" y="12" width="24" height="32" rx="6"/><path class="b" d="M16 25 74 6"/>',
  closed: '<rect class="g" x="0" y="20" width="24" height="24" rx="6"/><rect class="g" x="68" y="20" width="24" height="24" rx="6"/><path class="b" d="M18 15 30 -1M74 15 62 -1"/>',
};
/** TV 오른쪽 위의 돌다리 그림(지금·다음) */
export const BRIDGE_PIC = (s, c = '') => `<svg class="brg ${c}" viewBox="-3 -6 98 56" aria-hidden="true">${PIC[s]}</svg>`;
const ring = (t, f, d) => Math.exp(-t * d) * Math.cos(t * f), buzz = (p) => { try { navigator.vibrate?.(p); } catch { /* 못 울림 */ } };
/** 스프링 하나. to(목표, 세기, 멈춤) */
const spring = (x = 0) => ({ x, v: 0, to(q, dt, k = 420, c = 22) { for (let i = 0, n = Math.ceil(dt / 0.008), h = dt / n; i < n; i++) { this.v += ((q - this.x) * k - this.v * c) * h; this.x += this.v * h; } return this.x; } });
export function createThings(el, send) {
  el.className = 'pad th'; el.innerHTML = '<div class="head"></div><div class="stage"><i class="shade"></i><canvas class="gl"></canvas><canvas class="fx"></canvas><button class="thing"></button><div class="say off"></div><div class="ways"></div><div class="got"></div></div>';
  const $ = (s) => el.querySelector(s), stage = $('.stage'), gl = createClay($('.gl')), fxc = $('.fx'), X = fxc.getContext('2d'), btn = $('.thing'), ways = $('.ways'), got = $('.got'), say = $('.say');
  let W = 0, H = 0, dpr = 1, v = null, T = null, on = false, last = 0, now = 0, shakeA = 0; const bits = [], rings = [];
  function resize() { W = el.clientWidth; H = el.clientHeight; if (!W) return; dpr = Math.min(devicePixelRatio || 1, 2); gl.resize(W, H, dpr); fxc.width = W * dpr; fxc.height = H * dpr; T?.place?.(); }
  /** 바닥 그림자: 가운데(화면 점), 절반 폭·깊이, 진하기 */
  const shade = (x, y, w, h, a) => { const s = $('.shade').style; w *= 1.16; h *= 1.4; s.width = `${w * 2}px`; s.height = `${h * 2}px`; s.opacity = a; s.transform = `translate(${x - w}px, ${y - h}px)`; };
  const later = (s, f) => { const me = T; setTimeout(() => { if (T === me) f(); }, s * 1000); };
  /** 다음 글(무엇이 나왔는지, 어떻게 됐는지)을 물건 위에. y0 = 어디서 튀어나오는지 */
  function talk(g, y0) {
    got.innerHTML = `<h2>${mix(g.head || '')}</h2>${g.sub ? `<p>${mix(g.sub)}</p>` : ''}`; y0 -= got.offsetTop + 30; buzz(18);
    got.firstChild.animate([{ transform: `translateY(${y0}px) scale(.1)`, opacity: 0 }, { transform: `translateY(${y0 * 0.4}px) scale(.8,1.35)`, opacity: 1, offset: 0.3 }, { transform: 'translateY(-12px) scale(1.18,.92)', offset: 0.6 }, { transform: 'translateY(3px) scale(.97,1.04)', offset: 0.8 }, { transform: 'none' }], { duration: still ? 1 : 520, easing: 'ease-out' });
    got.children[1]?.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], { duration: 620 });
  }
  const burst = (x, y, n, k, c, up = 0) => { if (!still) for (let i = 0; i < n; i++) { const a = up ? -Math.PI / 2 + (Math.random() - 0.5) * up : i / n * 6.283 + Math.random() * 0.4, s = (150 + Math.random() * 230) * k; bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: (3 + Math.random() * 5) * Math.sqrt(k), t: 0, d: 0.35 + Math.random() * 0.35 * k, c: c[i % c.length], g: up ? 620 : 260 }); } };
  const wave = (x, y, r, w = 8, d = 0.34, k = 1.3) => rings.push({ x, y, r, w, d, k, t: 0 });
  function effects(dt) {
    for (let i = rings.length; i--;) { const r = rings[i]; r.t += dt / r.d; if (r.t >= 1) { rings.splice(i, 1); continue; } X.globalAlpha = 1 - r.t; X.strokeStyle = '#fff'; X.lineWidth = r.w * (1 - r.t); X.beginPath(); X.arc(r.x, r.y, r.r * (1 + (1 - (1 - r.t) ** 3) * r.k), 0, 7); X.stroke(); }
    for (let i = bits.length; i--;) { const p = bits[i]; p.t += dt; if (p.t >= p.d) { bits.splice(i, 1); continue; } const k = p.t / p.d, z = Math.exp(-dt * 3); p.vx *= z; p.vy = p.vy * z + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; X.globalAlpha = 1 - k * k; X.fillStyle = p.c; X.beginPath(); X.arc(p.x, p.y, p.r * (1 - k * 0.6), 0, 7); X.fill(); } X.globalAlpha = 1;
  }
  // ───────── 레버 ─────────
  const STEP = 0.66, PASS = 0.42, KEEP = 1.15;   // 자리 사이 각도 · 손가락이 이만큼 넘으면 철컥 · 손을 떼고 이만큼 두면 정해짐(초)
  function lever(q) {
    const opts = q.opts, n = opts.length, mid = (n - 1) / 2; let at = Math.max(0, opts.findIndex((o) => o.v === q.now)), hold = null, rest = -1, touched = false, done = false, tick = 0, nod = 0, gotV = null, over = 0;
    const ang = (i) => (i - mid) * STEP, tip = spring(ang(at)), root = spring(ang(at)), sink = spring(0), fat = spring(0), jolt = spring(0), side = spring(0), auto = [];
    btn.setAttribute('aria-label', '레버'); ways.innerHTML = opts.map((o) => `<button class="way" data-v="${o.v}"><svg viewBox="0 -4 92 50" aria-hidden="true">${PIC[o.v] || ''}</svg>${mix(o.b)}</button>`).join('');
    const o = { x: 0, y: 0, s: 1, pitch: 0.42, k: [1, 1, 1], lean: 0, parts: [] }, mark = () => [...ways.children].forEach((b, i) => b.setAttribute('aria-pressed', i === at));
    const pick = () => send({ t: 'sel', id: v.id, v: opts[at].v });
    function clunk(d) {   // 철컥: 버티던 것이 한 번에 넘어감
      at += d; tip.v += d * 9; root.v += d * 16; jolt.v -= 8.5; side.v += d * 7; shakeA = 9; mark(); pick(); touch('lever'); buzz([14, 16, 46]);
      const [x, y] = gl.at(o, Math.tan(ang(at)) * 0.62, 0.5, 0.2); wave(x, y, 16, 8, 0.28, 1.6); burst(x, y, 8, 0.62, ['#fff4da', '#dfe6ea']);
    }
    const angle = (e) => { const [x, y] = inside(stage, e.clientX, e.clientY); return Math.atan2(x - o.x, Math.max(30, o.y - 0.3 * o.s - y)); };
    [...ways.children].forEach((b, i) => { b.onclick = () => { if (done) return; touched = true; rest = -1; auto.length = 0; for (let k = at; k !== i; k += Math.sign(i - at)) auto.push(Math.sign(i - at)); if (!auto.length) rest = 0; tick = 0; }; });
    mark();
    return {
      down(e) { if (done) return; touched = true; rest = -1; auto.length = 0; hold = { a0: angle(e), base: ang(at), a: 0 }; fat.v += 3; buzz(8); },
      move(e) { if (hold) hold.a = angle(e) - hold.a0; },
      up() { if (!hold) return; hold = null; rest = 0; buzz(6); },
      place() { o.x = W / 2; o.y = H * 0.9; o.s = Math.min(H * 0.17, W * 0.12); [...ways.children].forEach((b, i) => { const a = i - mid; b.style.left = `${W / 2 + a * Math.min(208, W * 0.25)}px`; b.style.top = `${H * 0.262 + Math.abs(a) * H * 0.2}px`; }); },
      again() { if (done) send({ t: 'act', id: v.id, v: opts[at].v }); else if (touched) pick(); },
      got(view) { gotV = view; later(0.45, () => { ways.classList.add('off'); talk(gotV, H * 0.5); }); }, get wants() { return done && !gotV; },
      get rest() { return over; }, get state() { return { at, v: opts[at].v, done, rest, tip: tip.x }; },
      draw(dt) {
        let push = 0; if (done) over += dt;
        if (hold) {
          const want = hold.base + hold.a; let d = want - ang(at); if (Math.abs(d) > PASS && at + Math.sign(d) >= 0 && at + Math.sign(d) < n) { clunk(Math.sign(d)); d = want - ang(at); }
          const wall = at + Math.sign(d) < 0 || at + Math.sign(d) >= n, m = Math.abs(d); push = Math.sign(d) * (wall ? 0.10 : 0.20) * (1 - Math.exp(-m / 0.24));   // 자리 안에서는 뻑뻑하게 조금만 따라옴
          const near = wall ? 0 : clamp((m - 0.20) / (PASS - 0.20)); if (near > 0 && !still) { push += Math.sin(now * 88) * 0.016 * near; if (now - tick > 0.075) { tick = now; buzz(3 + near * 7); } }
        } else if (auto.length) { tick += dt; push = auto[0] * 0.20 * clamp(tick / 0.13); if (tick > 0.16) { clunk(auto.shift()); tick = 0; if (!auto.length) rest = 0; } }
        else if (!touched && !still) { nod += dt; const t = nod % 2.6 - 1.5; if (t > 0) push = (at === n - 1 ? -1 : 1) * 0.13 * (t < 0.3 ? Math.sin(t / 0.3 * Math.PI / 2) : ring(t - 0.3, 26, 7)); }   // 가만히 두면 스스로 까딱해서 '움직이는 것'임을 알림
        if (rest >= 0 && !done) { rest += dt; if (rest >= KEEP) { done = true; sink.v += 13; jolt.v -= 11; shakeA = 6; buzz([10, 30, 34]); const [x, y] = gl.at(o, Math.sin(tip.x) * 2, 0.3 + Math.cos(tip.x) * 2); wave(x, y, o.s * 0.5, 10, 0.42, 1.1); burst(x, y, 14, 0.9, ['#fff4da', '#ffd44c', '#fff']); send({ t: 'act', id: v.id, v: opts[at].v }); } }
        const a1 = tip.to(ang(at) + push * 1.25, dt, hold ? 900 : 620, hold ? 34 : 17), a0 = root.to(ang(at) + push * 0.28, dt, 900, 24), dn = sink.to(done ? 0.42 : 0, dt, 520, 19), f = fat.to(hold ? 0.09 : 0, dt, 500, 18), j = jolt.to(0, dt, 700, 17), sd = side.to(0, dt, 700, 18);
        o.k = [1 - j * 0.35, 1 + j, 1 - j * 0.35]; o.lean = sd * 0.25;
        shade(o.x + o.s * 0.10, o.y + o.s * 0.10, o.s * 1.32 * o.k[0], o.s * 0.42, 0.42); const P = o.parts = [{ h: [1.25, 0.27, 0.66], r: 0.25, p: [0, 0.27, 0], c: '#6f8ea6' }, { h: [0.86, 0.06, 0.20], r: 0.055, p: [0, 0.52, 0], c: '#3e5566' }], L = 1.98 - dn;
        for (let i = 0; i < n; i++) P.push({ h: [0.055, 0.05, 0.055], r: 0.05, p: [Math.tan(ang(i)) * 0.62, 0.55, 0.40], c: i === at ? '#ffd44c' : '#a9bfce', e: i === at ? 0.5 : 0 });
        const tx = Math.sin(a1) * L, ty = 0.30 + Math.cos(a1) * L, cx = Math.sin(a0) * L * 0.55, cy = 0.30 + Math.cos(a0) * L * 0.55, B = (t) => [2 * t * (1 - t) * cx + t * t * tx, 0.30 * (1 - t) ** 2 + 2 * t * (1 - t) * cy + t * t * ty], S = 10; let p = B(0);
        for (let i = 1; i <= S; i++) { const q = B(i / S), dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); P.push({ h: [0.125, l / 2 + 0.125, 0.125], r: 0.125, p: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0], m: rotZ(-Math.atan2(dx, dy)), c: '#dfe6ea' }); p = q; }
        const R = 0.40 * (1 + f), mv = clamp(tip.v * 0.02, -0.16, 0.16); P.push({ h: [R * (1 + Math.abs(mv) + dn * 0.25), R * (1 - Math.abs(mv) * 0.7 - dn * 0.3), R], r: R, p: [tx, ty + 0.12, 0], m: rotZ(-a1), c: '#ee5f58' });
        gl.draw({ ...o, x: o.x + this.jx, y: o.y + this.jy });
        if (rest > 0.2 && !done) { const [x, y] = gl.at(o, tx, ty + 0.12), k = clamp((rest - 0.2) / (KEEP - 0.2)); X.lineCap = 'round'; X.strokeStyle = '#ffffff55'; X.lineWidth = 9; X.beginPath(); X.arc(x, y, o.s * 0.56, 0, 7); X.stroke(); X.strokeStyle = '#fff'; X.beginPath(); X.arc(x, y, o.s * 0.56, -Math.PI / 2, -Math.PI / 2 + k * 6.283); X.stroke(); }
      }, jx: 0, jy: 0,
    };
  }
  // ───────── 상자 ─────────
  function box(q) {
    let n = 0, sent = 0, flush = 0, hot = 0, quiet = 9, mode = 'shake', t = 0, idle = 0, gotV = null, out = 0, top = 0, dead = false; const need = q.need || 10;
    const x = spring(0), y = spring(0), roll = spring(0), sq = spring(0), big = spring(0), drop = spring(0), flap = [0, 1, 2, 3].map(() => spring(0)), o = { x: 0, y: 0, s: 1, pitch: 0.46, k: [1, 1, 1], lean: 0, parts: [] };
    btn.setAttribute('aria-label', '상자. 흔들거나 여러 번 누르면 열림'); ways.innerHTML = ''; say.innerHTML = '흔들어요'; say.classList.remove('off');
    const tell = () => { flush = 0; if (sent !== n) { sent = n; send({ t: 'shk', id: v.id, n }); } };
    /** 한 번 흔듦. d = 흔든 방향과 세기(-1~1) */
    function hit(d = (n % 2 ? -1 : 1) * (0.7 + Math.random() * 0.3)) {
      if (dead || mode !== 'shake') return !dead; n++; hot = Math.min(1, hot + 0.34); quiet = 0; const p = clamp(n / need); say.classList.add('off');
      x.v += d * W * 1.5; roll.v += d * 7; y.v -= H * (0.7 + Math.random() * 0.5); sq.v += 3.4 * (Math.random() < 0.5 ? -1 : 1); flap.forEach((f, i) => { f.v += (3 + Math.random() * 5) * (0.45 + p) * (i ? 1.5 : 0.5); }); touch('shake'); buzz(p >= 1 ? [16, 20, 10] : 12);
      if (p > 0.55) { const [mx, my] = gl.at(o, d * 0.6, 1.3); burst(mx, my, 2, 0.5, ['#ffe08a', '#fff4da'], 1.6); } if (!flush) flush = setTimeout(tell, 80); return true;
    }
    shakes(hit);
    function open() { mode = 'open'; t = 0; shakeA = 15; big.v += 4; sq.v += 11; flap.forEach((f, i) => { f.v = 13 + i * 1.5; }); buzz([60, 30, 24, 24, 12]); clearTimeout(flush); tell(); send({ t: 'act', id: v.id, v: 'open' }); const [mx, my] = gl.at(o, 0, 1.25); wave(mx, my, 40, 14, 0.42, 2.1); wave(mx, my, 24, 7, 0.55, 3.4); burst(mx, my, 30, 1.35, ['#ffd44c', '#fff4da', '#fff', '#ff8b9b', '#ffe9a8'], 2.3); }
    return {
      down() { if (senses.shake) { sq.v += 2; roll.v += Math.random() < 0.5 ? -2 : 2; return; } btn.style.cursor = 'grabbing'; hit(); }, move() {}, up() {}, close() { dead = true; clearTimeout(flush); },
      place() { o.x = W / 2; o.y = H * 0.82; o.s = Math.min(H * 0.26, W * 0.15); },
      feel(a) { if (mode === 'shake' && !still) { x.v += clamp(a, -14, 14) * W * 0.012; roll.v += clamp(a, -14, 14) * 0.07; } },   // 휴대폰을 움직이는 대로 상자가 뒤처져 따라옴
      got(view) { gotV = view; later(0.2, () => talk(gotV, top)); }, get wants() { return mode === 'open' && !gotV; }, again() { if (mode === 'open') send({ t: 'act', id: v.id, v: 'open' }); else { sent = -1; tell(); } },
      get rest() { return out; }, get state() { return { mode, n, hot, t }; },
      draw(dt) {
        t += dt; quiet += dt; hot *= Math.exp(-dt * 2.6); const p = clamp(n / need);
        if (mode === 'shake' && n >= need && quiet > 0.40) { mode = 'gulp'; t = 0; buzz(8); }   // 멈추면: 움츠림
        if (mode === 'gulp' && t > (still ? 0 : 0.40)) open();
        if (mode === 'shake' && n < need && quiet > 1.6 && !still) { idle += dt; if (idle > 1.9) { idle = 0; x.v += (Math.random() < 0.5 ? -1 : 1) * W * 0.32; y.v -= H * 0.42; roll.v += 1.7; flap.forEach((f) => { f.v += 2 + Math.random() * 2; }); } }   // 안에 뭔가 있는 듯 혼자 덜컹
        const gulp = mode === 'gulp' ? clamp(t / 0.30) : 0, px = x.to(0, dt, 520, 15), py = Math.min(0, y.to(0, dt, 460, 17)), rl = roll.to(0, dt, 420, 11), s1 = sq.to(gulp ? -0.30 * gulp ** 2 : 0, dt, gulp ? 900 : 430, gulp ? 40 : 11);
        const bg = big.to(mode === 'open' ? (gotV ? -0.16 : 0.04) : gulp ? -0.05 : 0.10 * p * (0.35 + hot * 0.65), dt, 300, 17), dp = drop.to(gotV ? 0.07 : 0, dt, 200, 19);
        const lid = flap.map((f, i) => { if (i > 1 && (mode !== 'open' || out < 0.06)) return 0; if (mode === 'open') return Math.max(f.to([2.18, 2.10, 2.02, 2.06][i], dt, 190, 7.5 + i * 0.6), 0); const trem = still ? 0 : Math.abs(Math.sin(now * (31 + i * 7) + i)) * hot; const a = f.to(gulp ? 0 : 0.03 + p * (0.12 + 0.75 * trem) * (i ? 1.25 : 0.4), dt, 620, 19); if (a < 0) { f.x = 0; f.v *= -0.35; } return f.x; });
        const trm = gulp && !still ? Math.sin(now * 96) * 0.02 * gulp : 0, sy = (1 + s1) * (1 + bg), sx = (1 - s1 * 0.55) * (1 + bg); o.k = [sx, Math.max(0.4, sy), sx]; o.lean = clamp(-px / W * 1.7, -0.32, 0.32) + trm;
        const w = 1.0, d = 0.83, h = 1.25, C = '#d09a68', I = '#8f6138', L = '#d6a675', g = 0.055, m = rotZ(-rl * 0.06), glow = mode === 'open' ? 1 : p * 0.8; const P = [];
        const put = (hh, r, pos, c, mm, e) => P.push({ h: hh, r, p: pos, m: mm, c, e }), F = (i) => lid[i];
        put([w - 0.04, 0.05, d - 0.04], 0.04, [0, 0.07, 0], I); put([w, h / 2, 0.06], g, [0, h / 2, d - 0.06], C); put([w, h / 2, 0.06], g, [0, h / 2, -d + 0.06], '#ab7a4d'); put([0.06, h / 2, d], g, [w - 0.06, h / 2, 0], C); put([0.06, h / 2, d], g, [-w + 0.06, h / 2, 0], C);
        if (glow > 0.05) put([w - 0.10, 0.03, d - 0.10], 0.03, [0, mode === 'open' ? 0.62 : h - 0.10, 0], mode === 'open' ? '#fff0b8' : '#ffd97a', null, 1);
        for (const [i, s] of [[2, 1], [3, -1]]) { const a = F(i) * 0.96, l = 0.37; put([l, 0.05, d - 0.05], g - 0.008, [s * (w - 0.04) - s * Math.cos(a) * l, h - 0.02 + Math.sin(a) * l, 0], L, rotZ(-s * a)); }
        for (const [i, s] of [[0, 1], [1, -1]]) { const a = F(i), l = d / 2 - 0.01, dz = -s * Math.cos(a), hz = s * (d - 0.02), M = rotX(s * a); put([w - 0.03, 0.055, l], g - 0.004, [0, h + 0.05 + Math.sin(a) * l, hz + dz * l], '#e0b485', M); put([0.21, 0.02, 0.17], 0.018, [0, h + 0.05 + Math.sin(a) * (l * 2 - 0.17) + Math.cos(a) * 0.052, hz + dz * (l * 2 - 0.17) + s * Math.sin(a) * 0.052], '#f3e2bd', M); }
        put([0.21, 0.36, 0.02], 0.018, [0, h * 0.70, d + 0.005], '#f3e2bd');
        const oy = o.y + H * dp; const lift = py; const roll3 = (q3) => { const [a, b] = [Math.cos(-rl * 0.05), Math.sin(-rl * 0.05)]; return { ...q3, p: [q3.p[0] * a - q3.p[1] * b, q3.p[0] * b + q3.p[1] * a, q3.p[2]], m: q3.m ? mul(rotZ(-rl * 0.05), q3.m) : rotZ(-rl * 0.05) }; };
        const up = clamp(-py / H * 1.6, 0, 0.6); shade(o.x + px + o.s * 0.12, oy + o.s * 0.05, o.s * 1.13 * sx * (1 - up * 0.4), o.s * 0.52 * (1 - up * 0.4), 0.46 * (1 - up)); o.parts = P.map(roll3); const O = { ...o, x: o.x + px + this.jx, y: oy + lift + this.jy }; gl.draw(O);
        const [mx, my] = gl.at(O, 0, h), [lx] = gl.at(O, -w, h), [rx] = gl.at(O, w, h);
        if (mode === 'open') { out += dt; const k = clamp(out / 0.16) * lerp(1, 0.42, clamp((out - 0.3) / 0.9)); beam(mx, my, (rx - lx) * 0.42, H * 0.86, k); }
        else if (p > 0.2) beam(mx, my, (rx - lx) * 0.36, H * 0.16 * p * (0.4 + hot), 0.65 * p * (gulp ? 1 - gulp : 0.3 + hot * 0.7));
        top = my;
      }, jx: 0, jy: 0,
    };
  }
  const mul = (a, b) => { const r = []; for (let c = 0; c < 3; c++) for (let i = 0; i < 3; i++) r.push(a[i] * b[c * 3] + a[3 + i] * b[c * 3 + 1] + a[6 + i] * b[c * 3 + 2]); return r; };
  /** 상자 입구에서 위로 퍼지는 빛 */
  function beam(x, y, w, h, a) {
    if (a <= 0.01) return; const g = X.createLinearGradient(0, y + 8, 0, y - h); g.addColorStop(0, `rgba(255,240,170,${0.26 * a})`); g.addColorStop(1, 'rgba(255,240,170,0)'); X.fillStyle = g;
    for (let i = 0; i < 5; i++) { const k = 1 - i * 0.11, W2 = w * k * (2.2 - i * 0.12); X.beginPath(); X.moveTo(x - w * k, y + 6); X.lineTo(x - W2, y - h); X.lineTo(x + W2, y - h); X.lineTo(x + w * k, y + 6); X.quadraticCurveTo(x, y + 16, x - w * k, y + 6); X.fill(); }   // 겹쳐서 가장자리를 부드럽게
  }
  // ───────── 공통 ─────────
  function step(dt) { if (!T) return; now += dt; shakeA *= Math.exp(-dt * 13); if (shakeA < 0.2 || still) shakeA = 0; T.jx = shakeA * Math.sin(now * 91); T.jy = shakeA * Math.sin(now * 77 + 1); X.setTransform(dpr, 0, 0, dpr, 0, 0); X.clearRect(0, 0, W, H); T.draw(dt); effects(dt); }
  function tick(ms) { if (!on) return; requestAnimationFrame(tick); if (T.rest > 2.5) return;   // 다 끝나 멈춘 물건은 다시 안 그림(전기 아끼기)
    step(Math.min(0.08, (ms - (last || ms)) / 1000)); last = ms; }
  let pid = null; btn.onpointerdown = (e) => { e.preventDefault(); pid = e.pointerId; try { btn.setPointerCapture(pid); } catch { /* 없음 */ } T?.down(e); }; btn.onpointermove = (e) => { if (e.pointerId === pid) T?.move(e); }; btn.onpointerup = btn.onpointercancel = (e) => { if (e.pointerId === pid) { pid = null; T?.up(); } };
  btn.onkeydown = (e) => { if (e.repeat) return; if (v?.box && (e.key === ' ' || e.key === 'Enter')) T.down(e); };
  let gy = null; addEventListener('devicemotion', (e) => { const a = e.accelerationIncludingGravity; if (!on || !a || a.y == null || !T?.feel) return; gy = gy == null ? a.y : gy * 0.9 + a.y * 0.1; T.feel((a.y - gy) * ((screen.orientation?.angle ?? window.orientation ?? 90) === 270 || window.orientation === -90 ? -1 : 1)); });
  addEventListener('resize', () => { if (on) resize(); });
  return {
    show(view) {
      const same = on && v && v.id === view.id; v = view; if (same) { T.again(); return; }   // 끊겼다 이어짐: 하던 그대로 두고 지금까지 한 것을 다시 알림
      T?.close?.(); el.style.setProperty('--me', v.color); $('.head').innerHTML = headHTML(v); got.innerHTML = ''; ways.classList.remove('off'); say.classList.add('off'); bits.length = rings.length = 0; T = v.lever ? lever(v.lever) : box(v.box); btn.dataset.k = v.lever ? 'lever' : 'box'; resize(); if (!on) { on = true; last = 0; requestAnimationFrame(tick); }
    },
    /** 상자가 막 열렸거나 레버가 막 정해졌으면 다음 글을 그 물건 위에 띄우고 true */
    take(view) { if (!on || !T?.wants) return false; T.got(view); $('.head').innerHTML = headHTML(view); return true; },
    sleep() { on = false; btn.dataset.k = ''; T?.close?.(); T = null; v = null; }, step, get state() { return T?.state; }, get kind() { return on ? btn.dataset.k : null; },
  };
}
