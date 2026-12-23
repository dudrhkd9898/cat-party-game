// 휴대폰: 주사위 굴리기 + 몇 칸 갈지 고르기 (2026-12-22 사용자 설계). 글 없이 화면만으로 알게 한다.
// 당겨서 놓기 → 벽에 다섯 번 튕김 → 느리게 다가옴 → 벽에 철썩 → 반짝 → 아래로 → 발판을 눌러 고름 → 주사위를 누르면 '출발' 면 → 한 번 더 누르면 출발
// 위 상자 = 하트(내 체력), 바로 밑 줄 = 쓸 체력(빗금 = 아는 만큼, ? = 1~4칸으로 늘었다 줄었다). 상자 밖으로 나가면 떨어진다. 빨강은 상자 밖으로 나간 부분에만 쓴다.
// 휴대폰은 ? 의 진짜 값을 모른다: jump() 로 받은 뒤에만 보여 준다.
//   가로 배치 시안(2026-12-23, 만져 보는 페이지에서만): on.wide = 'up'(왼쪽 = 위로 오르는 길, 오른쪽 = 하트와 주사위) | 'side'(위 = 하트, 왼쪽 = 주사위, 길이 오른쪽으로 뻗음). 없으면 세로
//   const s = createStep(el, {onThrow, onSel(칸 수, 길), onGo(칸 수, 길)})
//   s.turn({slot, name, color, stam, crowns, dice, path, rolled(이미 굴렸으면 바로 고르기)})   path = [{id(발판), e(그 발판으로 가는 길), x(말판에서 좌우 자리 m), cost(모르면 null), lo, hi, steps, crown, fog(구름 속: 어디인지 몰라 모두 같은 구름), next: [...]}]
//   같은 발판에 길이 여럿이면 발판은 하나만 그리고, 누르면 지금 고른 길과 가장 많이 겹치는 길로 고른다.
//   await s.jump(e, cost)  한 칸 뛰기 직전(? 는 룰렛) → 모자라면 false     s.crown(n)
import { createDice, qAxis, qMul } from './dice-gl.js';
import { mix } from './pad-view.js';
import { createHp, spin, HP_CSS, svg, CROWN, clamp, lerp, still, wait } from './hp-bar.js';
export const STEP_CSS = HP_CSS + `
.st { --me: #2f6f86; position: fixed; inset: 0; overflow: hidden; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; color: #5a3427; font: 20px/1 'Kedu', 'Jua', sans-serif;
  background: radial-gradient(120% 80% at 50% 62%, color-mix(in srgb, var(--me) 82%, #fff), var(--me) 70%); }
.st .in { position: absolute; inset: 0; }
.st canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.st .who { position: absolute; left: 16px; top: calc(14px + env(safe-area-inset-top)); color: #fff; font-size: 24px; }
.st .crowns { position: absolute; right: 14px; top: calc(9px + env(safe-area-inset-top)); display: flex; gap: 4px; }
.st .crowns svg { width: 32px; height: 32px; fill: #0002; stroke: #fff8; stroke-width: 1.4; }
.st .crowns svg.on { fill: #ffd44c; stroke: #fff; }
.st .hp { position: absolute; left: 14px; top: calc(56px + env(safe-area-inset-top)); }
.st .path, .st .path svg.ln { position: absolute; inset: 0; width: 100%; height: 100%; }
.st .path { pointer-events: none; }
.st .ln path { fill: none; stroke: #fff; stroke-width: 5; stroke-linecap: round; stroke-dasharray: 0.1 12; opacity: .45; } .st .ln path.fl { stroke-width: 10; opacity: 1; stroke-dasharray: 1 1; stroke-dashoffset: 1; visibility: hidden; transition: stroke-dashoffset .1s linear, visibility 0s .1s; } .st .ln path.fl.on { stroke-dashoffset: 0; visibility: visible; transition: stroke-dashoffset .09s linear var(--d), visibility 0s var(--d); }
.st .fh { position: absolute; width: var(--w); height: var(--h); margin: calc(var(--h) / -2) 0 0 calc(var(--w) / -2); padding: 0; border: 0; background: none; color: inherit; font: inherit; pointer-events: auto; touch-action: none; -webkit-tap-highlight-color: transparent; cursor: pointer; }
.st .fh u { position: absolute; inset: 0; display: grid; place-items: center; text-decoration: none; border-radius: 22px 18px 24px 19px; background: #fff4da; box-shadow: 0 7px 0 #b99b78; font-size: calc(var(--h) * .7); transition: transform .16s cubic-bezier(.3, 1.8, .5, 1), background .15s, box-shadow .16s; overflow: hidden; }
.st .fh.q u { color: #a07a55; }
.st .fh.fog u { background: none; box-shadow: none; overflow: visible; color: #7f93a8; border-radius: 0; } .st .fh.fog:not(.on) u { background: none; box-shadow: none; color: #7f93a8; } .st .fh.fog.end u, .st .fh.fog.here u { background: none; box-shadow: none; } .st .fh.fog::before { display: none; }
.st .fh.fog svg.cl { position: absolute; left: -9%; top: -30%; width: 118%; height: 160%; fill: #fff; } .st .fh.fog:not(.on) svg.cl { fill: color-mix(in srgb, var(--me) 34%, #fff); } .st .fh.fog u b { position: relative; font-weight: 400; }
.st .fh::before { content: ''; position: absolute; left: 6%; right: 6%; bottom: -12px; height: 16px; border-radius: 50%; background: #3a201055; opacity: 0; transition: opacity .15s, transform .2s; }
.st .fh:not(.on) u { background: color-mix(in srgb, var(--me) 66%, #fff4da); box-shadow: 0 3px 0 color-mix(in srgb, var(--me) 84%, #3a2010); color: #fff4da; transform: translateY(4px) scale(.8); }
.st .fh.end { z-index: 2; } .st .fh.end u { background: #fff; transform: translateY(-13px) scale(1.24); animation: st-bob 1.9s ease-in-out infinite; } .st .fh.end::before { opacity: 1; transform: translateY(5px) scale(1.12); }
.st .fh.end svg.cr { transform: translate(8px, -20px) scale(1.15); }
.st .tight .fh::before { display: none; } .st .tight .fh.end u { transform: translateY(-6px) scale(1.2); }
@keyframes st-bob { 50% { translate: 0 -3px; } }
@media (prefers-reduced-motion: reduce) { .st .fh.end u { animation: none; } }
.st .fh:active u { transform: translateY(3px) scale(1.02); box-shadow: 0 4px 0 #b99b78; }
.st .fh svg.cr { position: absolute; right: -9px; top: -17px; width: 32px; height: 32px; fill: #ffd44c; stroke: #fff; stroke-width: 1.6; z-index: 2; }
.st .fh.here u { background: #fff; box-shadow: 0 2px 0 #b99b78; transform: translateY(5px) scale(1.12); }
.st .fh:focus-visible u, .st .die:focus-visible { outline: 4px solid #fff; outline-offset: 4px; }
.st .die { position: absolute; padding: 0; border: 0; background: none; border-radius: 26px; touch-action: none; -webkit-tap-highlight-color: transparent; cursor: grab; outline-offset: 2px; }
.st canvas.fx { z-index: 5; } .st canvas.gl { z-index: 4; } .st .die { z-index: 6; }`;
const CLOUD = '<svg class="cl" viewBox="0 0 120 72" preserveAspectRatio="none"><path d="M24 64a20 20 0 0 1-4-39 23 23 0 0 1 40-13 21 21 0 0 1 36 11 21 21 0 0 1 0 41z"/></svg>';
const out3 = (t) => 1 - (1 - t) ** 3, ring = (t, f, d) => Math.exp(-t * d) * Math.cos(t * f);
const buzz = (p) => { try { navigator.vibrate?.(p); } catch { /* 못 울림 */ } };
const TILT = qMul(qAxis(1, 0, 0, 0.5), qAxis(0, 1, 0, -0.62));   // 굴리기 전에는 세 면이 보이게 기울여 둠(나온 숫자로 보이지 않게)
const HITS = 5, SLOW = 0.72, SLAM = 0.12, WOB = 0.55, GLINT = 0.5, PAD = 48;
/** 당긴 방향(반대로 날아감)과 세기로 다섯 번 튕기는 길 */
function bounce(x, y, dx, dy, w, h, r) {
  const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; for (const k of [0, 1]) { const a = k ? dy : dx; if (Math.abs(a) < 0.34) { const s = a < 0 ? -0.34 : 0.34; if (k) dy = s; else dx = s; } } const n = Math.hypot(dx, dy); dx /= n; dy /= n;
  const P = [{ x, y, d: 0 }]; let sum = 0;
  for (let i = 0; i < HITS; i++) { const tx = dx > 0 ? (w - r - x) / dx : (r - x) / dx, ty = dy > 0 ? (h - r - y) / dy : (r - y) / dy, t = Math.max(1, Math.min(tx, ty)), wall = tx < ty; x += dx * t; y += dy * t; sum += t; P.push({ x, y, d: sum, nx: wall ? -Math.sign(dx) : 0, ny: wall ? 0 : -Math.sign(dy), dx, dy }); if (wall) dx = -dx; else dy = -dy; }
  return P;
}
export function createStep(el, on = {}) {
  const wide = on.wide || null, REST = wide ? 112 : 96, short = () => Math.min(W, H), colW = () => Math.min(W * 0.46, 380), colX = () => W - PAD - colW();   // 가로: 오른쪽 칸(하트와 주사위)의 폭과 왼쪽 끝
  el.classList.add('st'); el.innerHTML = `<div class="in"><div class="who"></div><div class="crowns" role="img"></div><div class="path"></div><div class="hp"></div></div><canvas class="gl"></canvas><canvas class="fx"></canvas><button class="die" aria-label="주사위"></button>`;
  const $ = (s) => el.querySelector(s), inn = $('.in'), pathEl = $('.path'), btn = $('.die'), dice = createDice($('.gl')), fx = $('.fx'), X = fx.getContext('2d');
  let W = 0, H = 0, dpr = 1, v = null, mode = 'off', nodes = [], sel = null, fhH = 46, dead = false, armed = false, asleep = false;
  const D = { x: 0, y: 0, size: 0, q: [0, 0, 0, 1], m: [1, 0, 0, 1], mz: 1, pull: [0, 0], labels: [3, 4, 5, 2, 1, 6], shadow: 1, lift: 0 };
  const parts = [], shake = { a: 0, x: 0, y: 0 }; let anim = null, sq = { a: 0, t: 9, x: 0, y: 1 }, last = 0, now = 0;
  const home = () => (wide === 'up' ? { x: W - PAD - REST * 0.62, y: H - REST * 0.5 - 34 } : wide ? { x: PAD + REST * 0.56, y: (laneTop() + H) / 2 - 6 } : { x: W / 2, y: H - REST * 0.5 - 30 }), first = () => (wide === 'up' ? { x: colX() + colW() * 0.5, y: H * 0.68 } : wide ? { x: W / 2, y: H * 0.68 } : { x: W / 2, y: H * 0.56 });
  const laneTop = () => 50 + hp.cell + Math.max(hp.cell, 28) + 24 + 10;   // 가로(옆으로): 하트 상자 아래
  const bigSize = () => Math.min(short() * 0.36, 158);
  const hp = createHp($('.hp'), { room: () => (wide === 'up' ? colW() + PAD - 22 : wide ? W - PAD - 22 : W - 29), pop: (h) => pop(h), over: () => { if (mode === 'pick') buzz(12); } });
  function resize() {
    W = el.clientWidth; H = el.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2); dice.resize(W, H, dpr); fx.width = W * dpr; fx.height = H * dpr; if (!v) return; layout();
    if (mode === 'pick') Object.assign(D, home()); if (mode === 'throw' && !drag) Object.assign(D, first(), { size: bigSize() }); place();
  }
  const place = () => { const s = D.size * 1.25; btn.style.cssText = `left:${D.x - s / 2}px;top:${D.y - s / 2}px;width:${s}px;height:${s}px;${['throw', 'pick'].includes(mode) ? '' : 'display:none'}`; };
  function layout() { if (wide) { const x = wide === 'up' ? colX() : PAD; $('.who').style.cssText = `left:${x + 4}px;top:16px`; $('.crowns').style.cssText = `right:${PAD}px;top:10px`; $('.hp').style.cssText += `;left:${x}px;top:50px`; } const c = wide ? Math.min(34, ((wide === 'up' ? colW() - 16 : W - PAD * 2) * (v.stam > 10 ? 0.86 : 0.78)) / Math.max(v.stam, 1)) : Math.min(38, ((W - 44) * (v.stam > 10 ? 0.82 : 0.74)) / Math.max(v.stam, 1)); hp.size(c, Math.max(c, 28)); drawPath(); }
  const line = () => { const a = []; for (let n = sel; n; n = n.up) a.unshift(n); return a; };
  // ── 발판 ──
  function flat(list, up, depth, a) { for (const c of list) { const n = { ...c, up, depth: depth + (c.steps || 1), jumps: (up?.jumps || 0) + 1, kids: [] }; if (up) up.kids.push(n); a.push(n); flat(c.next || [], n, n.depth, a); } return a; }
  let feet = [], lines = [];   // 발판(같은 발판은 하나) · 발판 사이 길
  function spots() {
    if (wide) return spotsWide();
    const c = hp.cell, top = 74 + c + Math.max(c, 28) + 24 + 44, bot = H - REST - 30 - 58, rows = Math.max(...feet.map((f) => f.row)), dy = Math.min(66, (bot - top) / Math.max(1, rows - 1)), many = Math.max(...feet.map((f) => feet.filter((g) => g.row === f.row).length)), w = Math.min(many > 1 ? 92 : 98, (W - 16) / (many + 0.24) - 10);
    fhH = Math.round(Math.min(46, dy * 0.72)); pathEl.classList.toggle('tight', dy < 50 && many > 1); el.style.setProperty('--h', `${fhH}px`); el.style.setProperty('--w', `${w}px`);
    const base = rows === 1 ? (top + bot) / 2 : bot - Math.max(0, (bot - top - dy * (rows - 1)) / 2), xs = feet.map((f) => f.bx), mid = (Math.min(...xs) + Math.max(...xs)) / 2, half = W / 2 - w * 0.62 - 6, k = Math.min(90, half / Math.max(0.01, (Math.max(...xs) - Math.min(...xs)) / 2));
    for (const f of feet) { f.y = base - (f.row - 1) * dy; f.x = W / 2 + (f.bx - mid) * k; }
    for (let r = 1; r <= rows; r++) { const R = feet.filter((f) => f.row === r).sort((a, b) => a.bx - b.bx); for (let n = 0; n < 30; n++) for (let i = 1; i < R.length; i++) { const d = w + 10 - (R[i].x - R[i - 1].x); if (d > 0) { R[i].x += d / 2; R[i - 1].x -= d / 2; } } const lo = w * 0.62 + 5 - (R[0]?.x ?? W), hi = (R.at(-1)?.x ?? 0) - (W - w * 0.62 - 5); if (lo > 0) R.forEach((f) => { f.x += lo; }); else if (hi > 0) R.forEach((f) => { f.x -= hi; }); }
  }
  function spotsWide() {
    const up = wide === 'up', rows = Math.max(...feet.map((f) => f.row)), many = Math.max(...feet.map((f) => feet.filter((g) => g.row === f.row).length)), h0 = home();
    const l = up ? PAD : h0.x + REST * 0.5 + 34, r = up ? colX() - 26 : W - PAD, top = up ? 56 : laneTop() + 30, bot = H - 40;
    const w = up ? Math.min(98, (r - l) / (many + 0.24) - 10) : Math.min(86, (r - l) / Math.max(rows, 5) - 18), xs = feet.map((f) => f.bx), mid = (Math.min(...xs) + Math.max(...xs)) / 2, span = Math.max(0.01, (Math.max(...xs) - Math.min(...xs)) / 2);
    if (up) {
      const dy = Math.min(66, (bot - top) / Math.max(1, rows - 1)), base = (top + bot) / 2 + dy * (rows - 1) / 2, k = Math.min(90, ((r - l) / 2 - w * 0.62) / span); fhH = Math.round(Math.min(46, dy * 0.72));
      for (const f of feet) { f.y = base - (f.row - 1) * dy; f.x = (l + r) / 2 + (f.bx - mid) * k; }
    } else {
      const dx = Math.min(124, (r - l - w) / Math.max(1, rows - 1)), k = many > 1 ? Math.min(40, ((bot - top) / 2 - 20) / span) : 14; fhH = 46;
      for (const f of feet) { f.x = l + w / 2 + (f.row - 1) * dx; f.y = h0.y + (f.bx - mid) * k; }
    }
    pathEl.classList.toggle('tight', up && fhH < 36 && many > 1); el.style.setProperty('--h', `${fhH}px`); el.style.setProperty('--w', `${w}px`);
    const ax = up ? 'x' : 'y', gap = up ? w + 10 : fhH + 32, lo = up ? l + w * 0.6 : top + 12, hi = up ? r - w * 0.6 : bot - 8;   // 같은 줄끼리 안 겹치게, 칸 밖으로 안 나가게
    for (let q = 1; q <= rows; q++) { const R = feet.filter((f) => f.row === q).sort((a, b) => a.bx - b.bx); if (!R.length) continue; for (let n = 0; n < 30; n++) for (let i = 1; i < R.length; i++) { const d = gap - (R[i][ax] - R[i - 1][ax]); if (d > 0) { R[i][ax] += d / 2; R[i - 1][ax] -= d / 2; } } const a = lo - R[0][ax], b = R.at(-1)[ax] - hi; if (a > 0) R.forEach((f) => { f[ax] += a; }); else if (b > 0) R.forEach((f) => { f[ax] -= b; }); }
  }
  function drawPath() {
    if (!nodes.length) { pathEl.innerHTML = ''; return; } const start = { x: home().x, y: home().y };
    if (!pathEl.querySelector('.fh')) {
      pathEl.innerHTML = '<svg class="ln"></svg>'; feet = []; lines = [];
      for (const n of nodes) {
        let f = feet.find((q) => q.id === n.id); if (!f) { f = { id: n.id, bx: n.x ?? 0, row: 0, ways: [] }; feet.push(f); const b = f.b = document.createElement('button'); b.className = 'fh'; b.classList.toggle('fog', !!n.fog); b.innerHTML = `<u></u>${n.crown ? svg(CROWN, 'cr') : ''}`; b.onclick = (e) => { e.stopPropagation(); pick(best(f)); }; pathEl.append(b); }
        f.row = Math.max(f.row, n.depth); f.ways.push(n); n.f = f; const a = n.up?.f || null; let l = lines.find((q) => q.a === a && q.b === f); if (!l) lines.push(l = { a, b: f, row: n.depth }); n.l = l;
      }
    }
    spots(); $('.ln').innerHTML = lines.map((l) => { const a = l.a || start, d = `M${a.x} ${a.y}L${l.b.x} ${l.b.y}`; return `<path d="${d}"/><path class="fl" pathLength="1" d="${d}"/>`; }).join(''); lines.forEach((l, i) => { l.e = $('.ln').children[i * 2]; l.f = $('.ln').children[i * 2 + 1]; }); for (const f of feet) { f.b.style.left = `${f.x}px`; f.b.style.top = `${f.y}px`; } mark();
  }
  /** 그 발판으로 가는 길 가운데 지금 고른 길과 앞에서부터 가장 많이 겹치는 것 */
  function best(f) { const L = line(), same = (n) => { const a = []; for (let q = n; q; q = q.up) a.unshift(q); let i = 0; while (i < a.length && a[i] === L[i]) i++; return i; }; return f.ways.reduce((a, b) => (same(b) > same(a) ? b : a)); }
  function mark() {
    const L = line(), at = new Map(L.map((n) => [n.f, n])), ways = new Map(L.map((n, i) => [n.l, i]));
    for (const f of feet) { const n = at.get(f) || f.ways[0], t = n.cost ?? '?'; f.b.classList.toggle('on', at.has(f)); f.b.classList.toggle('end', n === sel && mode !== 'run'); f.b.classList.toggle('q', n.cost == null); f.b.setAttribute('aria-pressed', n === sel); f.b.setAttribute('aria-label', `${n.depth}칸, 체력 ${n.cost ?? '모름'}${n.crown ? ', 왕관' : ''}${n.fog ? ', 구름 속' : ''}`); if (f.t !== t) { f.t = t; f.b.firstChild.innerHTML = n.fog && t === '?' ? `${CLOUD}<b>?</b>` : t === '?' ? '?' : mix(t); } }
    for (const l of lines) { l.f.style.setProperty('--d', `${(ways.get(l) || 0) * 0.055}s`); l.f.classList.toggle('on', ways.has(l)); }
  }
  /** 고른 순간: 아래 발판부터 착착착 솟고, 고른 발판은 꾹 눌렸다 튀어 오름 */
  function rise() { if (still) return; const L = line(); L.forEach((n, i) => { const u = n.f.b.firstChild, w = i * 55; if (n === sel) u.animate([{ transform: 'translateY(7px) scale(1.2,.68)' }, { transform: 'translateY(-32px) scale(1.12,1.42)', offset: 0.34 }, { transform: 'translateY(-6px) scale(1.36,1.08)', offset: 0.6 }, { transform: 'translateY(-16px) scale(1.2,1.28)', offset: 0.8 }, { transform: 'translateY(-13px) scale(1.24)' }], { duration: 430, delay: w, fill: 'backwards', easing: 'ease-out' }); else u.animate([{ transform: 'translateY(4px) scale(.9)' }, { transform: 'translateY(-9px) scale(1.06)', offset: 0.45 }, { transform: 'none' }], { duration: 210, delay: w }); }); }
  function pick(n, quiet) {
    if (mode !== 'pick') return; const was = sel; if (n === sel && !armed) { squash(0, 1, 0.16); rise(); nudge = -0.4; picked = true; return; } sel = n; mark(); rise(); picked = true; nudge = -0.55; grow.v += 2.6; hp.use(line()); if (armed || !was || was.depth !== n.depth) turnTo(n.depth, was && n.depth < was.depth ? -1 : 1); armed = false; if (!quiet) { buzz(9); on.onSel?.(n.depth, line().map((q) => q.e)); }
  }
  // ── 주사위 ──
  const squash = (x, y, a) => { sq = { a, t: 0, x, y }; };
  let flip = null, picked = false, nudge = 0; const grow = { k: 1, v: 0 };
  /** 앞면을 l 로 휙. dir: 1 = 위쪽 면이 내려옴, -1 = 아래쪽 면이 올라옴, 0 = 옆으로 한 바퀴 넘게(출발) */
  function turnTo(l, dir) { if (flip) { D.labels[4] = flip.l; } const f = dir === 0 ? 0 : dir > 0 ? 2 : 3; D.labels[f] = l; flip = { l, dir, t: 0, d: dir === 0 ? 0.42 : 0.24 }; btn.setAttribute('aria-label', l ? `주사위 ${l}. 누르면 출발 준비` : '출발'); }
  function tapDie() { if (mode !== 'pick') return; if (!armed) { armed = true; nudge = -0.6; grow.v += 3; turnTo(0, 0); buzz(14); squash(0, 1, 0.2); return; } go(); }
  function go() { mode = 'go'; place(); on.onGo?.(sel.depth, line().map((q) => q.e)); buzz([10, 40, 30]); const y0 = D.y; anim = { t: 0, d: 0.46, f: (t) => { const s = t * 0.46; if (s < 0.17) { const k = out3(s / 0.17); D.m = [1 + 0.26 * k, 0, 0, 1 - 0.32 * k]; D.y = y0 + D.size * 0.14 * k; } else { const k = (s - 0.17) / 0.29; D.m = [lerp(0.78, 0.9, k), 0, 0, lerp(1.45, 1.15, k)]; D.y = lerp(y0, -D.size, k * k * 0.5 + k * 0.5); D.lift = k; if (k < 0.12 && !anim.p) { anim.p = 1; dust(D.x, y0 + REST * 0.4, 9, 1); } } }, end: () => { mode = 'run'; D.size = 0; hp.use(line(), true); mark(); on.onGone?.(); } }; }
  let drag = null;
  /** 화면 자리 → 이 화면 안의 자리. 세로로 쥔 휴대폰에 90도 돌려 그렸을 때도 맞게 */
  const at = (x, y) => { const r = el.getBoundingClientRect(); return el.clientWidth > el.clientHeight && r.width < r.height ? [y - r.top, r.right - x] : [x - r.left, y - r.top]; };
  const pt = (e) => at(e.clientX, e.clientY), mid = (e) => { const r = e.getBoundingClientRect(); return at(r.left + r.width / 2, r.top + r.height / 2); };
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
    mode = 'fly'; place(); on.onThrow?.(power); buzz(22); const n = v.dice, r = D.size * 0.5, P = bounce(D.x, D.y, dx, dy, W, H, r), L = P[HITS].d, T = lerp(1.35, 0.85, power), s0 = D.size, big = Math.min(short() * 0.74, 320), c = { x: W / 2, y: H * 0.5 }, land = Math.min(short() * 0.42, 184);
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
    D.lift = 0; D.mz = 1; shake.a = 15; buzz([35, 60, 18, 50, 9]); dust(D.x, D.y, 18, 1.5); rings.push({ x: D.x, y: D.y, t: 0, r: D.size * 0.6 }); const x0 = D.x, y0 = D.y, s0 = D.size;
    anim = { t: 0, d: WOB, f: (t) => { const s = t * WOB, k = 0.34 * ring(s, 31, 6.2), j = 0.13 * ring(s + 0.03, 23, 6); D.m = [1 + k, j * 0.5, j * 0.5, 1 + k * 0.45 - j]; D.mz = clamp(1 - k * 1.3, 0.35, 1.5); }, end: () => { D.m = [1, 0, 0, 1]; D.mz = 1; glint = { t: 0, x: D.x, y: D.y, s: D.size };
      anim = { t: 0, d: GLINT * 0.86, f() {}, end: () => { const h = home(); anim = { t: 0, d: 0.32, f: (t) => { const k = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; D.x = lerp(x0, h.x, k); D.y = lerp(y0, h.y, k); D.size = lerp(s0, REST, k); D.lift = 0.4 * Math.sin(t * Math.PI); const z = Math.sin(t * Math.PI) * 0.16; D.m = [1 - z, 0, 0, 1 + z]; }, end: () => { D.m = [1, 0, 0, 1]; D.lift = 0; squash(0, 1, 0.3); buzz(10); open(); } }; } }; } };
  }
  const guess = (n) => (n ? guess(n.up) + (n.cost ?? 2) : 0);   // 처음에 골라 둘 길: 가장 멀리, 그 가운데 덜 힘들어 보이는 길
  function open() {   // 발판이 하나씩 톡톡
    nodes = flat(v.path, null, 0, []); pathEl.innerHTML = ''; mode = 'pick'; picked = false; nudge = -2.4; place(); drawPath();
    feet.forEach((f) => { const w = (f.row - 1) * 65; f.b.animate([{ transform: 'translateY(30px) scale(0)', opacity: 0 }, { transform: 'translateY(-7px) scale(1.14)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 270, delay: w, fill: 'backwards', easing: 'ease-out' }); setTimeout(() => buzz(5), w); });
    for (const l of lines) for (const e of [l.e, l.f]) e.animate([{ opacity: 0 }, {}], { duration: 200, delay: (l.row - 1) * 65, fill: 'backwards' });
    const m = Math.max(...nodes.map((n) => n.depth)); sel = nodes.filter((n) => n.depth === m).sort((a, b) => guess(a) - guess(b))[0]; mark(); D.labels[4] = v.dice; if (m !== v.dice) turnTo(m, -1); setTimeout(() => { if (mode === 'pick' && sel) { hp.use(line()); on.onSel?.(sel.depth, line().map((q) => q.e)); } }, still ? 0 : m * 65 + 60);
  }
  // ── 먼지·고리·반짝 ──
  const rings = []; let glint = null;
  const dust = (x, y, n, k, nx = 0, ny = 0) => { if (!still) for (let i = 0; i < n; i++) { const a = nx || ny ? Math.atan2(ny, nx) + (Math.random() - 0.5) * 2.2 : i / n * 6.283 + Math.random() * 0.3, s = (120 + Math.random() * 170) * k, o = nx || ny ? 0 : D.size * 0.5; parts.push({ x: x + Math.cos(a) * o, y: y + Math.sin(a) * o, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: (4 + Math.random() * 6) * Math.sqrt(k), t: 0, d: 0.32 + Math.random() * 0.2, c: '#fff4da' }); } };
  function pop(h) {   // 하트 하나 터짐
    const [x, y] = mid(h); h.remove(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.3, s = 110 + Math.random() * 90; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 3.5 + Math.random() * 3, t: 0, d: 0.3 + Math.random() * 0.15, c: i % 3 ? '#ff8b9b' : '#fff' }); } rings.push({ x, y, t: 0, r: hp.cell * 0.4, w: 3 }); }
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
    const want = mode !== 'pick' ? 1 : armed ? 1.2 : picked ? 1.1 : 1; for (let i = 0, n = Math.ceil(dt / 0.017), h = dt / n; i < n; i++) { grow.v += ((want - grow.k) * 300 - grow.v * 17) * h; grow.k += grow.v * h; } if (mode !== 'pick' || still || flip) return [1, 1, 0];
    const T = armed ? 0.82 : 1.25, A = armed ? 0.27 : picked ? 0.2 : 0.1, was = nudge; nudge += dt; if (nudge >= T) nudge -= T; if (nudge < 0) return [1, 1, 0];
    if (was < 0.15 && nudge >= 0.15) { rings.push({ x: D.x, y: D.y, t: 0, r: D.size * grow.k * 0.66, w: armed ? 9 : 6, s: 0.55, k: 0.75 }); if (picked) buzz(6); }
    const t = nudge, k = t < 0.15 ? A * Math.sin(t / 0.15 * Math.PI / 2) : A * ring(t - 0.15, 21, 8); return [1 + k * 0.55, 1 - k, k * D.size * 0.42];
  }
  function tick(ms) {
    if (dead) return; requestAnimationFrame(tick); if (asleep) { last = 0; return; } step(Math.min(0.12, (ms - (last || ms)) / 1000)); last = ms;
  }
  function step(dt) {
    if (!v) return; now += dt; if (anim) { const a = anim; a.t += dt / a.d; a.f(Math.min(1, a.t), dt); if (a.t >= 1 && anim === a) { anim = null; a.end(); } }
    if (mode === 'throw') { if (!drag) Object.assign(D, first()); pulled(dt); place(); }
    if (flip) { flip.t += dt / flip.d; const t = Math.min(1, flip.t), k = 1 + 2.3 * (t - 1) ** 3 + 1.3 * (t - 1) ** 2, a = Math.PI / 2; D.q = flip.dir ? qAxis(1, 0, 0, flip.dir * a * k) : qAxis(0, 1, 0, -a * 5 * k); if (t >= 1) { D.labels[4] = flip.l; D.q = [0, 0, 0, 1]; flip = null; if (mode === 'pick') squash(0, 1, 0.1); } }
    sq.t += dt; const k = sq.a * ring(sq.t, 38, 13), nx = Math.abs(sq.x), ny = Math.abs(sq.y), A = 1 - k * nx + k * 0.6 * ny, B = 1 - k * ny + k * 0.6 * nx, o = D.m, [px, py, pd] = press(dt);
    shake.a *= Math.exp(-dt * 13); if (shake.a < 0.2 || still) shake.a = 0; const sx = shake.a * Math.sin(now * 91), sy = shake.a * Math.sin(now * 77 + 1); inn.style.transform = shake.a ? `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)` : '';
    dice.draw({ ...D, x: D.x + sx, y: D.y + sy + pd, size: mode === 'off' || mode === 'run' ? 0 : D.size * grow.k, glint: glint ? clamp(glint.t / 0.72) : -1, m: [o[0] * A * px, o[1] * B * py, o[2] * A * px, o[3] * B * py] }); hp.beat = mode !== 'throw'; hp.tick(dt); effects(dt);
  }
  /** 물음표 칸이 촤라라락 돌다 진짜 숫자에 멈춤. 1 은 가볍게 통, 4 는 한 박자 늦춰 쿵 */
  async function reel(n, cost) {
    const b = n.f.b; b.classList.remove('q', 'fog'); b.firstChild.textContent = ''; await spin(b.firstChild, n.lo, n.hi, cost, (k) => { hp.reel(n, k); buzz(4); }); hp.fix(n, cost); n.f.t = cost;
    const [x, y] = mid(b); rings.push({ x, y, t: 0, r: 26 + cost * 7, w: 2 + cost * 2 }); if (cost >= 4) { shake.a = 13; buzz([45, 30, 20]); dust(x, y + 16, 12, 1.1); } else buzz(8 + cost * 6);
  }
  addEventListener('resize', resize);
  resize(); requestAnimationFrame(tick); document.addEventListener('visibilitychange', () => { last = 0; });
  return {
    turn(view) {
      v = view; mode = 'throw'; sel = null; armed = false; asleep = false; nodes = []; pathEl.innerHTML = ''; flip = anim = snap = drag = null; el.style.setProperty('--me', v.color);
      $('.who').innerHTML = `${mix(`${v.slot + 1}P`)} ${mix(v.name)}`; this.crown(v.crowns); hp.set(v.stam); resize(); Object.assign(D, first(), { size: bigSize(), q: TILT, m: [1, 0, 0, 1], mz: 1, pull: [0, 0], lift: 0, shadow: 1, labels: [3, 4, 2, 5, 6, 1] });
      if (v.rolled) { Object.assign(D, home(), { size: REST, q: [0, 0, 0, 1], labels: [3, 4, 2, 5, v.dice, 1] }); open(); } squash(0, 1, 0.3); place();
    },
    crown(n) { $('.crowns').innerHTML = [0, 1, 2].map((i) => svg(CROWN, i < n ? 'on' : '')).join(''); $('.crowns').setAttribute('aria-label', `왕관 3개 중 ${n}개`); },
    async jump(e, cost) {
      const n = line().find((q) => q.e === e); if (!n) return true; if (mode !== 'run') { for (let i = 0; i < 40 && mode === 'go'; i++) await wait(0.03); } if (n.cost == null) { await reel(n, cost); await wait(0.22); }
      if (cost > hp.stam) { hp.bump(1); shake.a = 14; buzz([60, 40, 120]); await wait(0.35); await hp.spend(null, hp.stam); n.f.b.animate([{ transform: 'rotate(0)' }, { transform: 'translate(-3px,2px) rotate(-7deg)', offset: 0.25 }, { transform: 'translate(3px,4px) rotate(8deg)', offset: 0.45 }, { transform: `translate(12px,${H}px) rotate(70deg)` }], { duration: 760, easing: 'ease-in', fill: 'forwards' }); hp.use([], true); await wait(0.7); return false; }
      feet.forEach((f) => f.b.classList.toggle('here', f === n.f)); await hp.spend(n, cost, (left) => buzz(left === 1 ? [30, 90, 45] : 14)); return true;
    },
    sleep(on) { asleep = on; }, resize,
    get state() { return { mode, sel: sel?.depth, armed, stam: hp.stam, over: hp.over, flip: !!flip, anim: !!anim }; }, step, close() { dead = true; removeEventListener('resize', resize); },
  };
}
