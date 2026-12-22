// 휴대폰: 주사위 굴리기 + 몇 칸 갈지 고르기 (2026-12-22 사용자 설계). 글 없이 화면만으로 알게 한다.
// 당겨서 놓기 → 벽에 다섯 번 튕김 → 느리게 다가옴 → 벽에 철썩 → 반짝 → 아래로 → 발판을 눌러 고름 → 주사위를 누르면 '출발' 면 → 한 번 더 누르면 출발
// 위 상자 = 하트(내 체력), 바로 밑 줄 = 쓸 체력(빗금 = 아는 만큼, ? = 1~4칸으로 늘었다 줄었다). 상자 밖으로 나가면 떨어진다. 빨강은 상자 밖으로 나간 부분에만 쓴다.
// 휴대폰은 ? 의 진짜 값을 모른다: jump() 로 받은 뒤에만 보여 준다.
//   const s = createStep(el, {onThrow, onSel(칸 수, 길), onGo(칸 수, 길)})
//   s.turn({slot, name, color, stam, crowns, dice, path})   path = [{id, cost(모르면 null), lo, hi, steps, crown, next: [...]}]
//   await s.jump(id, cost)  한 칸 뛰기 직전(? 는 룰렛) → 모자라면 false     s.crown(n)
import { createDice, qAxis, qMul } from './dice-gl.js';
import { en } from './en-glyph.js';
import { mix } from './pad-view.js';
const HEART = 'M12 21.4C5.2 16.4 1.6 12.6 1.6 8.2 1.6 4.9 4.1 2.6 7 2.6c2 0 3.9 1.1 5 3 1.1-1.9 3-3 5-3 2.9 0 5.4 2.3 5.4 5.6 0 4.4-3.6 8.2-10.4 13.2Z', CROWN = 'M3 19.5 1.6 7.2c-.1-.9.9-1.5 1.6-.9L8 10.2l3.1-6.4c.4-.8 1.4-.8 1.8 0L16 10.2l4.8-3.9c.7-.6 1.7 0 1.6.9L21 19.5c-.1.7-.6 1.1-1.3 1.1H4.3c-.7 0-1.2-.4-1.3-1.1Z';
const svg = (d, c = '') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const STEP_CSS = `
.st { --me: #2f6f86; position: fixed; inset: 0; overflow: hidden; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; color: #5a3427; font: 20px/1 'Kedu', 'Jua', sans-serif;
  background: radial-gradient(120% 80% at 50% 62%, color-mix(in srgb, var(--me) 82%, #fff), var(--me) 70%); }
.st .in { position: absolute; inset: 0; }
.st canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.st .who { position: absolute; left: 16px; top: calc(14px + env(safe-area-inset-top)); color: #fff; font-size: 24px; }
.st .crowns { position: absolute; right: 14px; top: calc(9px + env(safe-area-inset-top)); display: flex; gap: 4px; }
.st .crowns svg { width: 32px; height: 32px; fill: #0002; stroke: #fff8; stroke-width: 1.4; }
.st .crowns svg.on { fill: #ffd44c; stroke: #fff; }
.st .hp { position: absolute; left: 14px; top: calc(56px + env(safe-area-inset-top)); height: calc(var(--c) + var(--r) + 24px); }
.st .box { position: absolute; left: 0; top: 0; bottom: 0; background: #fff4da; border-radius: 18px; box-shadow: 0 5px 0 #0003; transform-origin: 0 50%; }
.st .box svg { position: absolute; left: 8px; top: 8px; width: var(--c); height: var(--c); fill: none; stroke: #d9c39a; stroke-width: 2; opacity: 0; transform: scale(.86); } .st .hp.zero .box svg { opacity: 1; }
.st .hearts { position: absolute; left: 8px; top: 8px; height: var(--c); }
.st .hearts i { position: absolute; top: 0; width: var(--c); height: var(--c); transform-origin: 50% 100%; }
.st .hearts svg { width: 100%; height: 100%; fill: #ff8b9b; }
.st .use { position: absolute; left: 8px; bottom: 8px; height: var(--r); }
.st .use b { position: absolute; bottom: 0; height: calc(var(--r) - 3px); border-radius: 9px; box-sizing: border-box; overflow: hidden; display: grid; place-items: center; font-weight: 400; transform-origin: 50% 100%; font-size: calc(var(--r) * .6); line-height: 1; }
.st .use b::before { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, #b98a5e var(--cut), #e0281f var(--cut)); }
.st .use b::after { content: ''; position: absolute; inset: 0; background: repeating-linear-gradient(135deg, #fff6 0 4px, #fff0 4px 10px); }
.st .use b.q::before { background: linear-gradient(90deg, #fff var(--cut), #e0281f var(--cut)); }
.st .use b.q::after { background: none; border: 3px dashed #a07a55; border-radius: 9px; }
.st .use b span { position: relative; top: .06em; z-index: 1; color: #8a6a4a; } .st .use b.out span { color: #fff; } .st .use b.q.out::after { border-color: #fff9; }
.st .thin .use b.q::after { border-width: 2px; border-radius: 6px; } .st .thin .use b { border-radius: 6px; }
.st .use b.slim span { visibility: hidden; } .st .use b.slim { border-radius: 5px; } .st .use b.q.slim::after { border-width: 2px; border-radius: 5px; }
.st .path, .st .path svg.ln { position: absolute; inset: 0; width: 100%; height: 100%; }
.st .path { pointer-events: none; }
.st .ln path { fill: none; stroke: #fff; stroke-width: 5; stroke-linecap: round; stroke-dasharray: 0.1 12; opacity: .45; } .st .ln path.fl { stroke-width: 10; opacity: 1; stroke-dasharray: 1 1; stroke-dashoffset: 1; visibility: hidden; transition: stroke-dashoffset .1s linear, visibility 0s .1s; } .st .ln path.fl.on { stroke-dashoffset: 0; visibility: visible; transition: stroke-dashoffset .09s linear var(--d), visibility 0s var(--d); }
.st .fh { position: absolute; width: var(--w); height: var(--h); margin: calc(var(--h) / -2) 0 0 calc(var(--w) / -2); padding: 0; border: 0; background: none; color: inherit; font: inherit; pointer-events: auto; touch-action: none; -webkit-tap-highlight-color: transparent; cursor: pointer; }
.st .fh u { position: absolute; inset: 0; display: grid; place-items: center; text-decoration: none; border-radius: 22px 18px 24px 19px; background: #fff4da; box-shadow: 0 7px 0 #b99b78; font-size: calc(var(--h) * .7); transition: transform .16s cubic-bezier(.3, 1.8, .5, 1), background .15s, box-shadow .16s; overflow: hidden; }
.st .fh.q u { color: #a07a55; }
.st .fh::before { content: ''; position: absolute; left: 6%; right: 6%; bottom: -12px; height: 16px; border-radius: 50%; background: #3a201055; opacity: 0; transition: opacity .15s, transform .2s; }
.st .fh:not(.on) u { background: color-mix(in srgb, var(--me) 66%, #fff4da); box-shadow: 0 3px 0 color-mix(in srgb, var(--me) 84%, #3a2010); color: #fff4da; transform: translateY(4px) scale(.8); }
.st .fh.end { z-index: 2; } .st .fh.end u { background: #fff; transform: translateY(-13px) scale(1.24); animation: st-bob 1.9s ease-in-out infinite; } .st .fh.end::before { opacity: 1; transform: translateY(5px) scale(1.12); }
.st .fh.end svg.cr { transform: translate(8px, -20px) scale(1.15); }
.st .tight .fh::before { display: none; } .st .tight .fh.end u { transform: translateY(-6px) scale(1.2); }
@keyframes st-bob { 50% { translate: 0 -3px; } }
@media (prefers-reduced-motion: reduce) { .st .fh.end u { animation: none; } }
.st .fh:active u { transform: translateY(3px) scale(1.02); box-shadow: 0 4px 0 #b99b78; }
.st .fh svg.cr { position: absolute; right: -9px; top: -17px; width: 32px; height: 32px; fill: #ffd44c; stroke: #fff; stroke-width: 1.6; z-index: 2; }
.st .fh .reel { position: absolute; left: 0; right: 0; top: 0; } .st .fh .reel s { display: grid; place-items: center; height: var(--h); text-decoration: none; }
.st .fh.here u { background: #fff; box-shadow: 0 2px 0 #b99b78; transform: translateY(5px) scale(1.12); }
.st .fh:focus-visible u, .st .die:focus-visible { outline: 4px solid #fff; outline-offset: 4px; }
.st .die { position: absolute; padding: 0; border: 0; background: none; border-radius: 26px; touch-action: none; -webkit-tap-highlight-color: transparent; cursor: grab; outline-offset: 2px; }
.st canvas.fx { z-index: 5; } .st canvas.gl { z-index: 4; } .st .die { z-index: 6; }`;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const out3 = (t) => 1 - (1 - t) ** 3, ring = (t, f, d) => Math.exp(-t * d) * Math.cos(t * f);
const buzz = (p) => { try { navigator.vibrate?.(p); } catch { /* 못 울림 */ } };
const TILT = qMul(qAxis(1, 0, 0, 0.5), qAxis(0, 1, 0, -0.62));   // 굴리기 전에는 세 면이 보이게 기울여 둠(나온 숫자로 보이지 않게)
const HITS = 5, SLOW = 0.72, SLAM = 0.12, WOB = 0.55, GLINT = 0.5, REST = 96;
/** 당긴 방향(반대로 날아감)과 세기로 다섯 번 튕기는 길 */
function bounce(x, y, dx, dy, w, h, r) {
  const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; for (const k of [0, 1]) { const a = k ? dy : dx; if (Math.abs(a) < 0.34) { const s = a < 0 ? -0.34 : 0.34; if (k) dy = s; else dx = s; } } const n = Math.hypot(dx, dy); dx /= n; dy /= n;
  const P = [{ x, y, d: 0 }]; let sum = 0;
  for (let i = 0; i < HITS; i++) { const tx = dx > 0 ? (w - r - x) / dx : (r - x) / dx, ty = dy > 0 ? (h - r - y) / dy : (r - y) / dy, t = Math.max(1, Math.min(tx, ty)), wall = tx < ty; x += dx * t; y += dy * t; sum += t; P.push({ x, y, d: sum, nx: wall ? -Math.sign(dx) : 0, ny: wall ? 0 : -Math.sign(dy), dx, dy }); if (wall) dx = -dx; else dy = -dy; }
  return P;
}
export function createStep(el, on = {}) {
  el.classList.add('st'); el.innerHTML = `<div class="in"><div class="who"></div><div class="crowns" role="img"></div><div class="path"></div><div class="hp" role="img"><div class="box">${svg(HEART)}</div><div class="hearts"></div><div class="use"></div></div></div><canvas class="gl"></canvas><canvas class="fx"></canvas><button class="die" aria-label="주사위"></button>`;
  const $ = (s) => el.querySelector(s), inn = $('.in'), box = $('.box'), hearts = $('.hearts'), use = $('.use'), hp = $('.hp'), pathEl = $('.path'), btn = $('.die'), dice = createDice($('.gl')), fx = $('.fx'), X = fx.getContext('2d');
  let W = 0, H = 0, dpr = 1, v = null, mode = 'off', nodes = [], sel = null, cell = 30, rowH = 30, fhH = 46, stam = 0, segs = [], hs = [], boxW = 0, boxV = 0, tip = 0, dead = false, armed = false;
  const D = { x: 0, y: 0, size: 0, q: [0, 0, 0, 1], m: [1, 0, 0, 1], mz: 1, pull: [0, 0], labels: [3, 4, 5, 2, 1, 6], shadow: 1, lift: 0 };
  const parts = [], shake = { a: 0, x: 0, y: 0 }, knock = { x: 0, v: 0 }; let anim = null, sq = { a: 0, t: 9, x: 0, y: 1 }, qT = 0, wasOut = false, last = 0, now = 0;
  const home = () => ({ x: W / 2, y: H - REST * 0.5 - 30 }), first = () => ({ x: W / 2, y: H * 0.56 });
  const bigSize = () => Math.min(W * 0.36, 158);
  function resize() {
    W = el.clientWidth; H = el.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2); dice.resize(W, H, dpr); fx.width = W * dpr; fx.height = H * dpr; if (!v) return; layout();
    if (mode === 'pick') Object.assign(D, home()); if (mode === 'throw' && !drag) Object.assign(D, first(), { size: bigSize() }); place();
  }
  const place = () => { const s = D.size * 1.25; btn.style.cssText = `left:${D.x - s / 2}px;top:${D.y - s / 2}px;width:${s}px;height:${s}px;${['throw', 'pick'].includes(mode) ? '' : 'display:none'}`; };
  // ── 하트와 쓸 체력 ──
  function setHearts() { hearts.innerHTML = ''; hs = Array.from({ length: stam }, () => { const e = document.createElement('i'); e.innerHTML = svg(HEART); hearts.append(e); return { e, x: 0, p: 0, pv: 0 }; }); hs.forEach((h, i) => { h.x = i * cell; }); }
  function layout() { cell = Math.min(38, ((W - 44) * (v.stam > 10 ? 0.82 : 0.74)) / Math.max(v.stam, 1)); rowH = Math.max(cell, 28); el.style.setProperty('--c', `${cell}px`); el.style.setProperty('--r', `${rowH}px`); hp.classList.toggle('thin', cell < 25); hs.forEach((h, i) => { h.x = i * cell; }); boxW = stam * cell + 16; drawPath(); }
  const line = () => { const a = []; for (let n = sel; n; n = n.up) a.unshift(n); return a; };
  function setUse(list, { path = false } = {}) {
    const old = new Map(segs.map((s) => [s.n, s])), L = path ? list : [...list].sort((a, b) => (a.cost == null) - (b.cost == null));
    segs = L.map((n) => { const s = old.get(n); if (s) { old.delete(n); return s; } const e = document.createElement('b'); e.innerHTML = n.cost == null ? '<span>?</span>' : ''; e.className = n.cost == null ? 'q' : ''; if (n.cost === 0) e.style.visibility = 'hidden'; use.append(e); return { n, e, w: 0, x: null, v: 0, pop: 0, reel: null }; });
    for (const s of old.values()) { s.e.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(26px) rotate(9deg) scale(.7)', opacity: 0 }], { duration: 170, easing: 'ease-in' }).onfinish = () => s.e.remove(); }
    wasOut = false; use.setAttribute('aria-hidden', 'true'); const lo = L.reduce((a, n) => a + (n.cost ?? n.lo), 0), hi = L.reduce((a, n) => a + (n.cost ?? n.hi), 0); hp.setAttribute('aria-label', `내 체력 ${stam}, 쓸 체력 ${lo === hi ? lo : `${lo}에서 ${hi}`}`);
  }
  /** ? 가 늘어난 정도 0~1: 쭉 늘어남 → 잠깐 버팀 → 줄어듦 → 쉼 */
  const breathe = (t) => { if (still) return 1; t = (t % 1.75) / 1.75; if (t < 0.40) { const u = t / 0.40; return u * u * (3 - 2 * u); } if (t < 0.55) return 1 + 0.05 * Math.sin((t - 0.40) / 0.15 * Math.PI); if (t < 0.80) { const u = (t - 0.55) / 0.25; return 1 - u * u * (3 - 2 * u); } return -0.05 * Math.sin((t - 0.80) / 0.20 * Math.PI); };
  function bars(dt) {
    qT += dt; const u = breathe(qT), edge = stam * cell; let x = 0; const room = Math.max(24, W - 14 - 8 - edge - 7), far = Math.max(0, tip - edge), sq = Math.max(1, far / room), fit = (p) => (p <= edge ? p : edge + (p - edge) / sq), fat = 1 - 1 / sq;   // 상자 안은 하트와 1:1 그대로, 밖은 화면 끝에 닿으면 눌려서 납작·통통
    for (const s of segs) {
      const want = (s.reel != null ? s.reel : s.n.cost ?? lerp(s.n.lo, s.n.hi, u)) * cell; s.v += ((want - s.w) * 620 - s.v * 32) * dt; s.w = Math.max(0, s.w + s.v * dt);
      if (s.x == null) s.x = x; s.x += (x - s.x) * Math.min(1, dt * 26); s.pop = Math.min(1, s.pop + dt * 7);
      const x0 = fit(s.x), w = Math.max(0, fit(s.x + s.w) - x0 - (sq > 1 && s.x > edge ? 2 : 3)), cut = clamp((edge - x0) / Math.max(1, w), 0, 1), thin = s.n.cost == null && s.reel == null ? 1.06 - 0.16 * u : 1, k = (s.pop < 1 ? 1 + 0.55 * Math.sin(s.pop * Math.PI) : 1) * (1 + fat * 0.75 * (cut < 0.5 ? 1 : 0)), jit = sq > 1.02 && cut < 0.5 && !still ? Math.sin(now * 74 + s.x) * Math.min(2.2, fat * 3) : 0;
      s.e.style.cssText = `left:${(x0 + jit).toFixed(1)}px;width:${w.toFixed(1)}px;--cut:${(cut * 100).toFixed(1)}%;transform:scale(1,${(thin * k).toFixed(3)});${s.n.cost === 0 ? 'visibility:hidden' : ''}`; s.e.classList.toggle('out', cut < 0.5); s.e.classList.toggle('slim', w < cell * 0.45); x += s.w;
    }
    tip = segs.reduce((a, s) => Math.max(a, s.x + s.w), 0);
    // 상자 끝을 넘는 순간 퉁
    const over = (x - edge) / cell, outNow = segs.length > 0 && over > 0.06; if (outNow && !wasOut) { const hi = segs.reduce((a, s) => a + (s.reel ?? s.n.cost ?? s.n.hi), 0) - stam; bump(Math.min(1, 0.28 + hi * 0.1)); if (mode === 'pick') buzz(12); } wasOut = outNow;
    boxV += ((Math.max(1, stam) * cell + 16 - boxW) * 420 - boxV * 30) * dt; boxW += boxV * dt; knock.v += (-knock.x * 900 - knock.v * 20) * dt; knock.x += knock.v * dt;
    hp.classList.toggle('zero', !stam); box.style.width = `${Math.max(16, boxW)}px`; box.style.transform = `scale(${(1 + knock.x * 0.012).toFixed(4)},${(1 - knock.x * 0.006).toFixed(4)})`; hearts.style.transform = `translateX(${(knock.x * 1.5).toFixed(2)}px)`;
    // 눌린 하트
    hs.forEach((h, i) => { h.x += (i * cell - h.x) * Math.min(1, dt * 22); const t = x > (i + 0.5) * cell ? 1 : 0; h.pv += ((t - h.p) * 700 - h.pv * 26) * dt; h.p += h.pv * dt; const beat = stam === 1 && mode !== 'throw' ? 0.16 * Math.max(0, Math.sin(now * 7.4)) ** 6 + 0.1 * Math.max(0, Math.sin(now * 7.4 - 1.1)) ** 6 : 0; h.e.style.transform = `translate(${h.x.toFixed(1)}px,${(-Math.abs(knock.x) * (i % 2 ? 1 : 0.5)).toFixed(1)}px) scale(${(1 + h.p * 0.04 + beat).toFixed(3)},${(1 - h.p * 0.3 + beat).toFixed(3)})`; });
  }
  const bump = (k) => { knock.v += 210 * k; };
  // ── 발판 ──
  function flat(list, up, depth, a) { for (const c of list) { const n = { ...c, up, depth: depth + (c.steps || 1), jumps: (up?.jumps || 0) + 1, kids: [] }; if (up) up.kids.push(n); a.push(n); flat(c.next || [], n, n.depth, a); } return a; }
  function spots() {
    const top = 74 + cell + rowH + 24 + 44, bot = H - REST - 30 - 58, rows = Math.max(1, ...nodes.map((n) => n.depth)), dy = Math.min(66, (bot - top) / Math.max(1, rows - 1 || 1)), leaves = nodes.filter((n) => !n.kids.length).length, w = leaves > 1 ? Math.min(92, (W - 20) / leaves - 12) : 98; let col = 0; fhH = Math.round(Math.min(46, dy * 0.72)); pathEl.classList.toggle('tight', dy < 50 && leaves > 1); el.style.setProperty('--h', `${fhH}px`);
    const base = rows === 1 ? (top + bot) / 2 : bot - Math.max(0, (bot - top - dy * (rows - 1)) / 2); el.style.setProperty('--w', `${w}px`);
    const walk = (n) => { if (!n.kids.length) n.x = leaves > 1 ? (W / leaves) * (col++ + 0.5) : W / 2; else { n.kids.forEach(walk); n.x = n.kids.reduce((s, k) => s + k.x, 0) / n.kids.length; } n.y = base - (n.depth - 1) * dy; };
    nodes.filter((n) => !n.up).forEach(walk); if (leaves === 1) for (const n of nodes) n.x = W / 2 + (n.depth % 2 ? -1 : 1) * W * 0.17;
  }
  function drawPath() {
    if (!nodes.length) { pathEl.innerHTML = ''; return; } spots(); const start = { x: W / 2, y: home().y };
    const had = pathEl.querySelector('.fh'); if (!had) { pathEl.innerHTML = '<svg class="ln"></svg>'; for (const n of nodes) { const b = n.b = document.createElement('button'); b.className = 'fh' + (n.cost == null ? ' q' : ''); b.innerHTML = `<u>${n.cost == null ? '?' : mix(n.cost)}</u>${n.crown ? svg(CROWN, 'cr') : ''}`; b.setAttribute('aria-label', `${n.depth}칸, 체력 ${n.cost ?? '모름'}${n.crown ? ', 왕관' : ''}`); b.onclick = (e) => { e.stopPropagation(); pick(n); }; pathEl.append(b); } }
    $('.ln').innerHTML = nodes.map((n) => { const a = n.up || start; const d = `M${a.x} ${a.y}L${n.x} ${n.y}`; return `<path d="${d}"/><path class="fl" pathLength="1" d="${d}"/>`; }).join(''); nodes.forEach((n, i) => { n.l = $('.ln').children[i * 2]; n.f = $('.ln').children[i * 2 + 1]; n.b.style.left = `${n.x}px`; n.b.style.top = `${n.y}px`; }); mark();
  }
  function mark() { const L = new Set(line()); for (const n of nodes) { n.b.classList.toggle('on', L.has(n)); n.b.classList.toggle('end', n === sel && mode !== 'run'); n.b.setAttribute('aria-pressed', n === sel); n.f.style.setProperty('--d', `${(n.jumps - 1) * 0.055}s`); n.f.classList.toggle('on', L.has(n)); } }
  /** 고른 순간: 아래 발판부터 착착착 솟고, 고른 발판은 꾹 눌렸다 튀어 오름 */
  function rise() { if (still) return; const L = line(); L.forEach((n, i) => { const u = n.b.querySelector('u'), w = i * 55; if (n === sel) u.animate([{ transform: 'translateY(7px) scale(1.2,.68)' }, { transform: 'translateY(-32px) scale(1.12,1.42)', offset: 0.34 }, { transform: 'translateY(-6px) scale(1.36,1.08)', offset: 0.6 }, { transform: 'translateY(-16px) scale(1.2,1.28)', offset: 0.8 }, { transform: 'translateY(-13px) scale(1.24)' }], { duration: 430, delay: w, fill: 'backwards', easing: 'ease-out' }); else u.animate([{ transform: 'translateY(4px) scale(.9)' }, { transform: 'translateY(-9px) scale(1.06)', offset: 0.45 }, { transform: 'none' }], { duration: 210, delay: w }); }); }
  function pick(n, quiet) {
    if (mode !== 'pick') return; const was = sel; if (n === sel && !armed) { squash(0, 1, 0.16); rise(); nudge = -0.4; picked = true; return; } sel = n; mark(); rise(); picked = true; nudge = -0.55; grow.v += 2.6; setUse(line()); if (armed || !was || was.depth !== n.depth) turnTo(n.depth, was && n.depth < was.depth ? -1 : 1); armed = false; if (!quiet) { buzz(9); on.onSel?.(n.depth, line().map((q) => q.id)); }
  }
  // ── 주사위 ──
  const squash = (x, y, a) => { sq = { a, t: 0, x, y }; };
  let flip = null, picked = false, nudge = 0; const grow = { k: 1, v: 0 };
  /** 앞면을 l 로 휙. dir: 1 = 위쪽 면이 내려옴, -1 = 아래쪽 면이 올라옴, 0 = 옆으로 한 바퀴 넘게(출발) */
  function turnTo(l, dir) { if (flip) { D.labels[4] = flip.l; } const f = dir === 0 ? 0 : dir > 0 ? 2 : 3; D.labels[f] = l; flip = { l, dir, t: 0, d: dir === 0 ? 0.42 : 0.24 }; btn.setAttribute('aria-label', l ? `주사위 ${l}. 누르면 출발 준비` : '출발'); }
  function tapDie() { if (mode !== 'pick') return; if (!armed) { armed = true; nudge = -0.6; grow.v += 3; turnTo(0, 0); buzz(14); squash(0, 1, 0.2); return; } go(); }
  function go() { mode = 'go'; place(); on.onGo?.(sel.depth, line().map((q) => q.id)); buzz([10, 40, 30]); const y0 = D.y; anim = { t: 0, d: 0.46, f: (t) => { const s = t * 0.46; if (s < 0.17) { const k = out3(s / 0.17); D.m = [1 + 0.26 * k, 0, 0, 1 - 0.32 * k]; D.y = y0 + D.size * 0.14 * k; } else { const k = (s - 0.17) / 0.29; D.m = [lerp(0.78, 0.9, k), 0, 0, lerp(1.45, 1.15, k)]; D.y = lerp(y0, -D.size, k * k * 0.5 + k * 0.5); D.lift = k; if (k < 0.12 && !anim.p) { anim.p = 1; dust(W / 2, y0 + REST * 0.4, 9, 1); } } }, end: () => { mode = 'run'; D.size = 0; const L = line(); for (const s of segs) s.w = Math.min(s.w, (s.n.cost ?? s.n.hi) * cell); setUse(L, { path: true }); mark(); on.onGone?.(); } }; }
  let drag = null;
  const pt = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  btn.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); btn.setPointerCapture?.(e.pointerId); if (mode !== 'throw') return; drag = { p: pt(e), x: 0, y: 0 }; squash(0, 1, 0.12); buzz(8); };
  btn.onpointermove = (e) => { if (!drag) return; const p = pt(e); drag.x = p[0] - drag.p[0]; drag.y = p[1] - drag.p[1]; };
  btn.onpointerup = () => { if (drag) { const d = drag; drag = null; const l = Math.hypot(d.x, d.y); if (l > 24) fling(-d.x, -d.y, clamp((l - 24) / 150)); else snap = { t: 0, x: D.pull[0], y: D.pull[1] }; } };
  btn.onpointercancel = () => { if (drag) { drag = null; snap = { t: 0, x: D.pull[0], y: D.pull[1] }; } };
  btn.onclick = (e) => { e.stopPropagation(); if (mode === 'pick') tapDie(); else if (mode === 'throw' && e.detail === 0) fling(0.4, -1, 0.5); };
  el.addEventListener('pointerup', (e) => { if (mode === 'pick' && armed && !e.target.closest('.fh, .die')) { armed = false; turnTo(sel.depth, -1); buzz(8); } });
  let snap = null;
  function pulled(dt) {   // 당기는 동안: 찹쌀떡처럼 늘어남. 많이 당기면 부르르
    let x = 0, y = 0; const r = D.size * 0.5;
    if (drag) { const l = Math.hypot(drag.x, drag.y), s = l / r, k = s < 0.001 ? 0 : (2.9 * s / (s + 1.9)) / s; x = drag.x / r * k; y = drag.y / r * k; const pw = clamp((l - 90) / 90); if (pw > 0) { D.x = first().x + Math.sin(now * 71) * 2.6 * pw; D.y = first().y + Math.sin(now * 83) * 2.6 * pw; if (now - (drag.b || 0) > 0.09) { drag.b = now; buzz(6 + pw * 8); } } }
    else if (snap) { snap.t += dt; const k = ring(snap.t, 34, 11); x = snap.x * k; y = snap.y * k; if (snap.t > 0.5) snap = null; }
    else if (!still) { const t = (now % 2.6) / 2.6; if (t > 0.55) { const u = (t - 0.55) / 0.45, k = u < 0.55 ? Math.sin(u / 0.55 * Math.PI / 2) * 0.62 : 0.62 * ring((u - 0.55) * 1.17, 30, 9); y = k; } }   // 가만히 두면 스스로 아래로 살짝 늘어났다 돌아와 '당기는 것'임을 알림
    D.pull = [x, -y];
  }
  function fling(dx, dy, power) {
    mode = 'fly'; place(); on.onThrow?.(power); buzz(22); const n = v.dice, r = D.size * 0.5, P = bounce(D.x, D.y, dx, dy, W, H, r), L = P[HITS].d, T = lerp(1.35, 0.85, power), s0 = D.size, big = Math.min(W * 0.74, 320), c = { x: W / 2, y: H * 0.5 }, land = Math.min(W * 0.42, 184);
    const o = [1, 2, 3, 4, 5, 6].filter((k) => k !== n && k !== 7 - n), a = o[0], b = o.find((k) => k !== a && k !== 7 - a); D.labels = [a, 7 - a, b, 7 - b, n, 7 - n];
    let hit = 0, ax = [dy, dx, 0.3], q0 = D.q, spin = lerp(15, 24, power), tq = 0, pull0 = [...D.pull], end = null;
    const kick = (p) => { const k = 0.6 + power * 0.4; squash(p.nx, p.ny, 0.42 * k); shake.a = Math.max(shake.a, 5 * k); buzz(12); dust(p.x - p.nx * r, p.y - p.ny * r, 5, 0.7, p.nx, p.ny); q0 = D.q; tq = 0; ax = [Math.random() - 0.5 + p.ny, Math.random() - 0.5 + p.nx, Math.random() - 0.5]; };
    if (still) { anim = { t: 0, d: 0.01, f() {}, end: () => { Object.assign(D, c, { size: land, q: [0, 0, 0, 1], m: [1, 0, 0, 1], pull: [0, 0] }); settle(); } }; return; }
    anim = { t: 0, d: T, f: (t, dt) => {
      const e = 1 - (1 - t) ** 1.25, d = e * L; while (hit < HITS && d >= P[hit + 1].d - 0.01) { hit++; D.x = P[hit].x; D.y = P[hit].y; kick(P[hit]); }
      const i = Math.min(hit, HITS - 1), A = P[i], B = P[i + 1], k = clamp((d - A.d) / (B.d - A.d)); D.x = lerp(A.x, B.x, k); D.y = lerp(A.y, B.y, k); tq += dt; D.q = qMul(qAxis(...ax, spin * tq), q0); D.lift = 0.5;
      const pk = ring(t * T, 30, 16); D.pull = [pull0[0] * pk, pull0[1] * pk]; const st = 0.16 * (1 - e * 0.5), ux = B.dx, uy = -B.dy; D.m = [1 + st * (ux * ux - uy * uy * 0.5), st * 1.5 * ux * uy, st * 1.5 * ux * uy, 1 + st * (uy * uy - ux * ux * 0.5)];
    }, end: () => {
      const f = { x: D.x, y: D.y }; let q = D.q; if (q[3] < 0) q = q.map((z) => -z); const an = 2 * Math.acos(clamp(q[3], -1, 1)), sa = Math.sin(an / 2) || 1, axis = an < 0.05 ? [0.6, 0.7, 0.2] : q.slice(0, 3).map((z) => z / sa), all = an + Math.PI * 2; D.pull = [0, 0];
      anim = { t: 0, d: SLOW, f: (t) => { const m = 1 - (1 - t) ** 2.4; D.x = lerp(f.x, c.x, m); D.y = lerp(f.y, c.y, m) - Math.sin(t * Math.PI) * 26; D.size = lerp(s0, big, 1 - (1 - t) ** 2.8); D.lift = 0.5 + m * 1.1; D.m = [1, 0, 0, 1]; D.q = qAxis(...axis, all * (1 - t) ** 2.1); }, end: () => { D.q = [0, 0, 0, 1]; const y0 = D.y;
        anim = { t: 0, d: SLAM, f: (t) => { const k = t ** 2.6; D.size = lerp(big, land, k); D.lift = 1.6 * (1 - k); D.y = lerp(y0, c.y, k); D.mz = 1 + 0.3 * (1 - k); }, end: settle }; } };
    } };
  }
  function settle() {   // 벽에 철썩 → 또잉또잉 → 반짝 → 아래로
    D.lift = 0; D.mz = 1; shake.a = 15; buzz([35, 60, 18, 50, 9]); dust(D.x, D.y, 18, 1.5); rings.push({ x: D.x, y: D.y, t: 0, r: D.size * 0.6 }); const y0 = D.y, s0 = D.size;
    anim = { t: 0, d: WOB, f: (t) => { const s = t * WOB, k = 0.34 * ring(s, 31, 6.2), j = 0.13 * ring(s + 0.03, 23, 6); D.m = [1 + k, j * 0.5, j * 0.5, 1 + k * 0.45 - j]; D.mz = clamp(1 - k * 1.3, 0.35, 1.5); }, end: () => { D.m = [1, 0, 0, 1]; D.mz = 1; glint = { t: 0, x: D.x, y: D.y, s: D.size };
      anim = { t: 0, d: GLINT * 0.86, f() {}, end: () => { const h = home(); anim = { t: 0, d: 0.32, f: (t) => { const k = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; D.x = lerp(W / 2, h.x, k); D.y = lerp(y0, h.y, k); D.size = lerp(s0, REST, k); D.lift = 0.4 * Math.sin(t * Math.PI); const z = Math.sin(t * Math.PI) * 0.16; D.m = [1 - z, 0, 0, 1 + z]; }, end: () => { D.m = [1, 0, 0, 1]; D.lift = 0; squash(0, 1, 0.3); buzz(10); open(); } }; } }; } };
  }
  function open() {   // 발판이 하나씩 톡톡
    nodes = flat(v.path, null, 0, []); pathEl.innerHTML = ''; mode = 'pick'; picked = false; nudge = -2.4; place(); drawPath();
    nodes.forEach((n) => { const w = (n.depth - 1) * 65; n.b.animate([{ transform: 'translateY(30px) scale(0)', opacity: 0 }, { transform: 'translateY(-7px) scale(1.14)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 270, delay: w, fill: 'backwards', easing: 'ease-out' }); for (const l of [n.l, n.f]) l.animate([{ opacity: 0 }, {}], { duration: 200, delay: w, fill: 'backwards' }); setTimeout(() => buzz(5), w); });
    const m = Math.max(...nodes.map((n) => n.depth)); sel = nodes.find((n) => n.depth === m); mark(); qT = 0; D.labels[4] = v.dice; if (m !== v.dice) turnTo(m, -1); setTimeout(() => { if (mode === 'pick' && sel) { setUse(line()); on.onSel?.(sel.depth, line().map((q) => q.id)); } }, still ? 0 : m * 65 + 60);
  }
  // ── 먼지·고리·반짝 ──
  const rings = []; let glint = null;
  const dust = (x, y, n, k, nx = 0, ny = 0) => { if (!still) for (let i = 0; i < n; i++) { const a = nx || ny ? Math.atan2(ny, nx) + (Math.random() - 0.5) * 2.2 : i / n * 6.283 + Math.random() * 0.3, s = (120 + Math.random() * 170) * k, o = nx || ny ? 0 : D.size * 0.5; parts.push({ x: x + Math.cos(a) * o, y: y + Math.sin(a) * o, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: (4 + Math.random() * 6) * Math.sqrt(k), t: 0, d: 0.32 + Math.random() * 0.2, c: '#fff4da' }); } };
  function pop(h) {   // 하트 하나 터짐
    const r = h.e.getBoundingClientRect(), b = el.getBoundingClientRect(), x = r.left - b.left + r.width / 2, y = r.top - b.top + r.height / 2; h.e.remove(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.3, s = 110 + Math.random() * 90; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 3.5 + Math.random() * 3, t: 0, d: 0.3 + Math.random() * 0.15, c: i % 3 ? '#ff8b9b' : '#fff' }); } rings.push({ x, y, t: 0, r: cell * 0.4, w: 3 }); }
  function blade(cx, cy, a, L, w) { X.save(); X.translate(cx, cy); X.rotate(a); const g = X.createLinearGradient(-L, 0, L, 0); g.addColorStop(0, '#fff0'); g.addColorStop(0.5, '#fff'); g.addColorStop(1, '#fff0'); X.fillStyle = g; X.beginPath(); X.moveTo(-L, 0); X.quadraticCurveTo(0, -w * 0.3, 0, -w); X.quadraticCurveTo(0, -w * 0.3, L, 0); X.quadraticCurveTo(0, w * 0.3, 0, w); X.quadraticCurveTo(0, w * 0.3, -L, 0); X.fill(); X.restore(); }
  function effects(dt) {
    X.setTransform(dpr, 0, 0, dpr, 0, 0); X.clearRect(0, 0, W, H);
    for (let i = rings.length; i--;) { const r = rings[i]; r.t += dt / (r.s || (r.w ? 0.22 : 0.34)); if (r.t >= 1) { rings.splice(i, 1); continue; } const k = out3(r.t); X.strokeStyle = '#fff'; X.globalAlpha = 1 - r.t; X.lineWidth = (r.w || 9) * (1 - r.t); X.beginPath(); X.arc(r.x, r.y, r.r * (1 + k * (r.k || 1.25)), 0, 7); X.stroke(); }
    for (let i = parts.length; i--;) { const p = parts[i]; p.t += dt; if (p.t >= p.d) { parts.splice(i, 1); continue; } const k = p.t / p.d, z = Math.exp(-dt * 5); p.vx *= z; p.vy = p.vy * z + 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; X.globalAlpha = 1 - k * k; X.fillStyle = p.c; X.beginPath(); X.arc(p.x, p.y, p.r * (1 - k * 0.6), 0, 7); X.fill(); }
    X.globalAlpha = 1;
    if (glint) {   // 빛줄기는 주사위 겉면에(dice-gl), 여기서는 끝에 모서리 한 번 반짝
      glint.t += dt / GLINT; const { t } = glint, { x, y, size: s } = D, f = clamp((t - 0.42) / 0.58), k = Math.sin(f * Math.PI); if (t >= 1) glint = null; else if (k > 0) { const px = x + s * 0.40, py = y - s * 0.40, R = s * 0.30 * k; X.globalCompositeOperation = 'lighter'; blade(px, py, f * 0.5, R, R * 0.17); blade(px, py, f * 0.5 + Math.PI / 2, R, R * 0.17); X.globalCompositeOperation = 'source-over'; }
    }
  }
  /** 고르고 나면 주사위가 손가락에 눌린 것처럼 꾹 납작해졌다 튀어 오름(누르는 곳임을 알림). 출발 면에서는 더 크고 빠르게 */
  function press(dt) {
    const want = mode !== 'pick' ? 1 : armed ? 1.2 : picked ? 1.1 : 1; grow.v += ((want - grow.k) * 300 - grow.v * 17) * dt; grow.k += grow.v * dt; if (mode !== 'pick' || still || flip) return [1, 1, 0];
    const T = armed ? 0.82 : 1.25, A = armed ? 0.27 : picked ? 0.2 : 0.1, was = nudge; nudge += dt; if (nudge >= T) nudge -= T; if (nudge < 0) return [1, 1, 0];
    if (was < 0.15 && nudge >= 0.15) { rings.push({ x: D.x, y: D.y, t: 0, r: D.size * grow.k * 0.66, w: armed ? 9 : 6, s: 0.55, k: 0.75 }); if (picked) buzz(6); }
    const t = nudge, k = t < 0.15 ? A * Math.sin(t / 0.15 * Math.PI / 2) : A * ring(t - 0.15, 21, 8); return [1 + k * 0.55, 1 - k, k * D.size * 0.42];
  }
  function tick(ms) {
    if (dead) return; requestAnimationFrame(tick); step(Math.min(0.05, (ms - (last || ms)) / 1000)); last = ms;
  }
  function step(dt) {
    if (!v) return; now += dt; if (anim) { const a = anim; a.t += dt / a.d; a.f(Math.min(1, a.t), dt); if (a.t >= 1 && anim === a) { anim = null; a.end(); } }
    if (mode === 'throw') { if (!drag) Object.assign(D, first()); pulled(dt); place(); }
    if (flip) { flip.t += dt / flip.d; const t = Math.min(1, flip.t), k = 1 + 2.3 * (t - 1) ** 3 + 1.3 * (t - 1) ** 2, a = Math.PI / 2; D.q = flip.dir ? qAxis(1, 0, 0, flip.dir * a * k) : qAxis(0, 1, 0, -a * 5 * k); if (t >= 1) { D.labels[4] = flip.l; D.q = [0, 0, 0, 1]; flip = null; if (mode === 'pick') squash(0, 1, 0.1); } }
    sq.t += dt; const k = sq.a * ring(sq.t, 38, 13), nx = Math.abs(sq.x), ny = Math.abs(sq.y), A = 1 - k * nx + k * 0.6 * ny, B = 1 - k * ny + k * 0.6 * nx, o = D.m, [px, py, pd] = press(dt);
    shake.a *= Math.exp(-dt * 13); if (shake.a < 0.2 || still) shake.a = 0; const sx = shake.a * Math.sin(now * 91), sy = shake.a * Math.sin(now * 77 + 1); inn.style.transform = shake.a ? `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)` : '';
    dice.draw({ ...D, x: D.x + sx, y: D.y + sy + pd, size: mode === 'off' || mode === 'run' ? 0 : D.size * grow.k, glint: glint ? clamp(glint.t / 0.72) : -1, m: [o[0] * A * px, o[1] * B * py, o[2] * A * px, o[3] * B * py] }); bars(dt); effects(dt);
  }
  const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
  /** 물음표 칸이 촤라라락 돌다 진짜 숫자에 멈춤. 1 은 가볍게 통, 4 는 한 박자 늦춰 쿵 */
  async function reel(n, cost) {
    const u = n.b.querySelector('u'), s = segs.find((q) => q.n === n), lo = n.lo, hi = n.hi, seq = []; const N = 15; for (let i = 0; i < N; i++) seq.push(lo + (i * 2 + 1) % (hi - lo + 1)); seq.push(cost >= 4 ? 3 : cost === lo ? lo + 1 : cost - 1, cost); n.b.classList.remove('q');
    u.innerHTML = `<span class="reel">${seq.map((x) => `<s>${en(String(x))}</s>`).join('')}</span>`; const strip = u.firstChild, big = cost >= 4, T = big ? 0.98 : 0.62 + cost * 0.06, end = seq.length - 1, t0 = performance.now(); if (still) { strip.style.transform = `translateY(${-end * fhH}px)`; s.reel = cost; } else await new Promise((done) => { let li = -1; const f = () => {
      const t = Math.min(1, (performance.now() - t0) / 1000 / T); let p; if (big) p = t < 0.62 ? out3(t / 0.62) * (end - 1) : t < 0.86 ? end - 1 + 0.14 * (t - 0.62) / 0.24 : end - 1 + lerp(0.14, 1, ((t - 0.86) / 0.14) ** 2); else p = (1 - (1 - t) ** 2.2) * end;
      strip.style.transform = `translateY(${(-p * fhH).toFixed(1)}px)`; const i = Math.min(end, Math.round(p)); if (i !== li) { li = i; if (s) s.reel = seq[i]; buzz(4); } if (t < 1) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
    const b = n.b.getBoundingClientRect(), r = el.getBoundingClientRect(), x = b.left - r.left + b.width / 2, y = b.top - r.top + b.height / 2; rings.push({ x, y, t: 0, r: 26 + cost * 7, w: 2 + cost * 2 }); if (big) { shake.a = 13; buzz([45, 30, 20]); dust(x, y + 16, 12, 1.1); } else buzz(8 + cost * 6);
    u.animate([{ scale: `${1 + 0.07 * cost} ${1 - 0.09 * cost}` }, { scale: `${1 - 0.03 * cost} ${1 + 0.05 * cost}`, offset: 0.4 }, { scale: '1 1' }], { duration: 200 + cost * 45, easing: 'ease-out' }); n.cost = cost; if (s) { s.e.className = ''; s.e.innerHTML = ''; s.reel = null; }
  }
  addEventListener('resize', resize);
  resize(); requestAnimationFrame(tick); document.addEventListener('visibilitychange', () => { last = 0; });
  return {
    turn(view) {
      v = view; mode = 'throw'; sel = null; armed = false; nodes = []; segs = []; use.innerHTML = ''; pathEl.innerHTML = ''; flip = anim = snap = drag = null; stam = v.stam; el.style.setProperty('--me', v.color); inn.style.opacity = 1;
      $('.who').innerHTML = `${mix(`${v.slot + 1}P`)} ${mix(v.name)}`; this.crown(v.crowns); layout(); setHearts(); boxV = 0; hp.setAttribute('aria-label', `내 체력 ${stam}`); Object.assign(D, first(), { size: bigSize(), q: TILT, m: [1, 0, 0, 1], mz: 1, pull: [0, 0], lift: 0, shadow: 1, labels: [3, 4, 2, 5, 6, 1] }); squash(0, 1, 0.3); place();
    },
    crown(n) { $('.crowns').innerHTML = [0, 1, 2].map((i) => svg(CROWN, i < n ? 'on' : '')).join(''); $('.crowns').setAttribute('aria-label', `왕관 3개 중 ${n}개`); },
    async jump(id, cost) {
      const n = line().find((q) => q.id === id); if (!n) return true; if (n.cost == null) { await reel(n, cost); await wait(0.22); } const s = segs.find((q) => q.n === n), short = cost > stam;
      if (short) { bump(1); shake.a = 14; buzz([60, 40, 120]); await wait(0.35); while (stam) { stam--; pop(hs.shift()); await wait(0.05); } n.b.animate([{ transform: 'rotate(0)' }, { transform: 'translate(-3px,2px) rotate(-7deg)', offset: 0.25 }, { transform: 'translate(3px,4px) rotate(8deg)', offset: 0.45 }, { transform: `translate(12px,${H}px) rotate(70deg)` }], { duration: 760, easing: 'ease-in', fill: 'forwards' }); setUse([]); await wait(0.7); return false; }
      nodes.forEach((q) => q.b.classList.toggle('here', q === n)); for (let i = 0; i < cost; i++) { stam--; pop(hs.shift()); if (s) { s.reel = cost - i - 1; } buzz(stam === 1 ? [30, 90, 45] : 14); await wait(0.085); } setUse(segs.filter((q) => q !== s).map((q) => q.n), { path: true }); return true;
    },
    get state() { return { mode, sel: sel?.depth, armed, stam, over: wasOut, flip: !!flip, anim: !!anim }; }, step, close() { dead = true; removeEventListener('resize', resize); },
  };
}
