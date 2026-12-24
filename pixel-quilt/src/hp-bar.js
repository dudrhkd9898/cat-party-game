// 하트 상자 + 바로 밑의 '쓸 체력' 줄, 그리고 ? 룰렛 (2026-12-23): 휴대폰(pad-step.js)과 TV 이름표(board-play.js)가 함께 씀
// 빗금 = 아는 만큼(고정), ? = lo~hi 칸으로 늘었다 줄었다. 상자 안은 하트와 1:1, 밖으로 나간 부분만 빨강이고 room 을 넘으면 눌려서 납작·통통해짐
//   const h = createHp(el, {room: () => 상자 밖으로 나가도 되는 폭(px, 상자 왼쪽 안쪽부터 잰 끝), pop(하트 요소), over()})
//   h.size(하트 폭, 줄 높이) · h.set(체력) · h.use([{cost(모르면 null), lo, hi}], 순서대로인지) · h.reel(칸, 숫자) · await h.spend(칸, 체력) · h.tick(초)
import { performance, requestAnimationFrame, setTimeout } from './pause.js';
import { sfx } from './sfx.js';
import { en } from './en-glyph.js';
import { paints } from './ui-look.js';
export const HEART = 'M12 21.4C5.2 16.4 1.6 12.6 1.6 8.2 1.6 4.9 4.1 2.6 7 2.6c2 0 3.9 1.1 5 3 1.1-1.9 3-3 5-3 2.9 0 5.4 2.3 5.4 5.6 0 4.4-3.6 8.2-10.4 13.2Z', CROWN = 'M3 19.5 1.6 7.2c-.1-.9.9-1.5 1.6-.9L8 10.2l3.1-6.4c.4-.8 1.4-.8 1.8 0L16 10.2l4.8-3.9c.7-.6 1.7 0 1.6.9L21 19.5c-.1.7-.6 1.1-1.3 1.1H4.3c-.7 0-1.2-.4-1.3-1.1Z';
export const svg = (d, c = '') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const HP_CSS = `
.hp { position: relative; height: calc(var(--c) + var(--r) + 24px); font-family: 'Kedu', 'Jua', sans-serif; }
.hp .box { position: absolute; left: 0; top: 0; bottom: 0; background: linear-gradient(180deg, #fffffa, #fff0c8 60%, #ffdb9a); border-radius: 18px; box-shadow: 0 0 0 3px #fff, 0 0 0 5px #a5320f, 0 6px 0 5px #a5320f; transform-origin: 0 50%; }
.hp .box svg { position: absolute; left: 8px; top: 8px; width: var(--c); height: var(--c); fill: none; stroke: #d9c39a; stroke-width: 2; opacity: 0; transform: scale(.86); } .hp.zero .box svg { opacity: 1; }
.hp .hearts { position: absolute; left: 8px; top: 8px; height: var(--c); }
.hp .hearts i { position: absolute; top: 0; width: var(--c); height: var(--c); transform-origin: 50% 100%; }
.hp .hearts svg { width: 100%; height: 100%; fill: url(#uiheart); stroke: #b3204f; stroke-width: 1.3; }
.hp .use { position: absolute; left: 8px; bottom: 8px; height: var(--r); }
.hp .use b { position: absolute; bottom: 0; height: calc(var(--r) - 3px); border-radius: 9px; box-sizing: border-box; overflow: hidden; display: grid; place-items: center; font-weight: 400; transform-origin: 50% 100%; font-size: calc(var(--r) * .6); line-height: 1; }
.hp .use b::before { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, #b98a5e var(--cut), #e0281f var(--cut)); }
.hp .use b::after { content: ''; position: absolute; inset: 0; background: repeating-linear-gradient(135deg, #fff6 0 4px, #fff0 4px 10px); }
.hp .use b.q::before { background: linear-gradient(90deg, #fff var(--cut), #e0281f var(--cut)); }
.hp .use b.q::after { background: none; border: 3px dashed #a07a55; border-radius: 9px; }
.hp .use b span { position: relative; top: .06em; z-index: 1; color: #8a6a4a; } .hp .use b.out span { color: #fff; } .hp .use b.q.out::after { border-color: #fff9; }
.hp.thin .use b.q::after { border-width: 2px; border-radius: 6px; } .hp.thin .use b { border-radius: 6px; }
.hp .use b.slim span { visibility: hidden; } .hp .use b.slim { border-radius: 5px; } .hp .use b.q.slim::after { border-width: 2px; border-radius: 5px; }
.reel { position: absolute; left: 0; right: 0; top: 0; } .reel s { display: grid; place-items: center; text-decoration: none; }`;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const out3 = (t) => 1 - (1 - t) ** 3;
export const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
/** ? 가 늘어난 정도 0~1: 쭉 늘어남 → 잠깐 버팀 → 줄어듦 → 쉼 */
const breathe = (t) => { if (still) return 1; t = (t % 1.75) / 1.75; if (t < 0.40) { const u = t / 0.40; return u * u * (3 - 2 * u); } if (t < 0.55) return 1 + 0.05 * Math.sin((t - 0.40) / 0.15 * Math.PI); if (t < 0.80) { const u = (t - 0.55) / 0.25; return 1 - u * u * (3 - 2 * u); } return -0.05 * Math.sin((t - 0.80) / 0.20 * Math.PI); };
export function createHp(el, { room, pop = (h) => h.remove(), over = () => {} }) {
  paints(); el.classList.add('hp'); el.setAttribute('role', 'img'); el.innerHTML = `<div class="box">${svg(HEART)}</div><div class="hearts"></div><div class="use" aria-hidden="true"></div>`;
  const box = el.querySelector('.box'), hearts = el.querySelector('.hearts'), use = el.querySelector('.use'), knock = { x: 0, v: 0 };
  let cell = 30, stam = 0, segs = [], hs = [], boxW = 0, boxV = 0, tip = 0, qT = 0, now = 0, out = false;
  const bump = (k) => { knock.v += 210 * k; };
  function step(dt) {
    now += dt; qT += dt; const u = breathe(qT), edge = stam * cell; let x = 0; const free = Math.max(24, room() - edge), far = Math.max(0, tip - edge), sq = Math.max(1, far / free), fit = (p) => (p <= edge ? p : edge + (p - edge) / sq), fat = 1 - 1 / sq;
    for (const s of segs) {
      const want = (s.reel != null ? s.reel : s.n.cost ?? lerp(s.n.lo, s.n.hi, u)) * cell; s.v += ((want - s.w) * 620 - s.v * 32) * dt; s.w = Math.max(0, s.w + s.v * dt);
      if (s.x == null) s.x = x; s.x += (x - s.x) * Math.min(1, dt * 26); s.pop = Math.min(1, s.pop + dt * 7);
      const x0 = fit(s.x), w = Math.max(0, fit(s.x + s.w) - x0 - (sq > 1 && s.x > edge ? 2 : 3)), cut = clamp((edge - x0) / Math.max(1, w), 0, 1), thin = s.n.cost == null && s.reel == null ? 1.06 - 0.16 * u : 1, k = (s.pop < 1 ? 1 + 0.55 * Math.sin(s.pop * Math.PI) : 1) * (1 + fat * 0.75 * (cut < 0.5 ? 1 : 0)), jit = sq > 1.02 && cut < 0.5 && !still ? Math.sin(now * 74 + s.x) * Math.min(2.2, fat * 3) : 0;
      s.css = `left:${(x0 + jit).toFixed(1)}px;width:${w.toFixed(1)}px;--cut:${(cut * 100).toFixed(1)}%;transform:scale(1,${(thin * k).toFixed(3)});${s.n.cost === 0 ? 'visibility:hidden' : ''}`; s.out = cut < 0.5; s.slim = w < cell * 0.45; x += s.w;
    }
    tip = segs.reduce((a, s) => Math.max(a, s.x + s.w), 0);
    const o = segs.length > 0 && (x - edge) / cell > 0.06; if (o && !out) { bump(Math.min(1, 0.28 + (segs.reduce((a, s) => a + (s.reel ?? s.n.cost ?? s.n.hi), 0) - stam) * 0.1)); over(); } out = o;   // 상자 끝을 넘는 순간 퉁
    boxV += ((Math.max(1, stam) * cell + 16 - boxW) * 420 - boxV * 30) * dt; boxW += boxV * dt; knock.v += (-knock.x * 900 - knock.v * 20) * dt; knock.x += knock.v * dt;
    hs.forEach((h, i) => { h.x += (i * cell - h.x) * Math.min(1, dt * 22); h.pv += (((x > (i + 0.5) * cell ? 1 : 0) - h.p) * 700 - h.pv * 26) * dt; h.p += h.pv * dt; });
  }
  function show() {
    for (const s of segs) if (s.css) { s.e.style.cssText = s.css; s.e.classList.toggle('out', s.out); s.e.classList.toggle('slim', s.slim); }
    el.classList.toggle('zero', !stam); box.style.width = `${Math.max(16, boxW)}px`; box.style.transform = `scale(${(1 + knock.x * 0.012).toFixed(4)},${(1 - knock.x * 0.006).toFixed(4)})`; hearts.style.transform = `translateX(${(knock.x * 1.5).toFixed(2)}px)`;
    const beat = stam === 1 && api.beat ? 0.16 * Math.max(0, Math.sin(now * 7.4)) ** 6 + 0.1 * Math.max(0, Math.sin(now * 7.4 - 1.1)) ** 6 : 0;
    hs.forEach((h, i) => { h.e.style.transform = `translate(${h.x.toFixed(1)}px,${(-Math.abs(knock.x) * (i % 2 ? 1 : 0.5)).toFixed(1)}px) scale(${(1 + h.p * 0.04 + beat).toFixed(3)},${(1 - h.p * 0.3 + beat).toFixed(3)})`; });
  }
  const find = (n) => segs.find((s) => s.n === n);
  const api = {
    beat: false, bump, get stam() { return stam; }, get over() { return out; }, get cell() { return cell; },
    size(c, r) { cell = c; el.style.setProperty('--c', `${c}px`); el.style.setProperty('--r', `${r}px`); el.classList.toggle('thin', c < 25); hs.forEach((h, i) => { h.x = i * cell; }); boxW = Math.max(1, stam) * cell + 16; boxV = 0; },
    set(n) { stam = n; segs = []; use.innerHTML = ''; hearts.innerHTML = ''; out = false; hs = Array.from({ length: n }, (_, i) => { const e = document.createElement('i'); e.innerHTML = svg(HEART); hearts.append(e); return { e, x: i * cell, p: 0, pv: 0 }; }); boxW = Math.max(1, n) * cell + 16; boxV = 0; el.setAttribute('aria-label', `내 체력 ${n}`); },
    /** 쓸 체력 줄. path = 가는 순서대로(출발한 뒤), 아니면 아는 것부터 */
    use(list, path = false) {
      const old = new Map(segs.map((s) => [s.n, s])), L = path ? list : [...list].sort((a, b) => (a.cost == null) - (b.cost == null)); if (path) for (const s of segs) s.w = Math.min(s.w, (s.n.cost ?? s.n.hi) * cell); else qT = 0;
      segs = L.map((n) => { const s = old.get(n); if (s) { old.delete(n); return s; } const e = document.createElement('b'); e.innerHTML = n.cost == null ? '<span>?</span>' : ''; e.className = n.cost == null ? 'q' : ''; e.style.visibility = 'hidden'; use.append(e); return { n, e, w: 0, x: null, v: 0, pop: 0, reel: null }; });
      for (const s of old.values()) s.e.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(26px) rotate(9deg) scale(.7)', opacity: 0 }], { duration: 170, easing: 'ease-in' }).onfinish = () => s.e.remove();
      out = false; const lo = L.reduce((a, n) => a + (n.cost ?? n.lo), 0), hi = L.reduce((a, n) => a + (n.cost ?? n.hi), 0); el.setAttribute('aria-label', `내 체력 ${stam}, 쓸 체력 ${lo === hi ? lo : `${lo}에서 ${hi}`}`);
    },
    reel(n, k) { const s = find(n); if (s) s.reel = k; },
    /** 룰렛이 멈춤: ? 가 빗금이 됨 */
    fix(n, cost) { n.cost = cost; const s = find(n); if (s) { s.e.className = ''; s.e.innerHTML = ''; s.reel = null; } },
    /** 하트가 cost 만큼 하나씩 터지고 그 칸의 줄도 줄어듦 */
    async spend(n, cost, each = () => {}) { const s = find(n); for (let i = 0; i < cost && stam; i++) { stam--; sfx(`heart${i % 3 + 1}`); pop(hs.shift().e); if (s) s.reel = cost - i - 1; each(stam); await wait(0.085); } api.use(segs.filter((q) => q !== s).map((q) => q.n), true); },
    tick(dt) { for (let n = Math.ceil(dt / 0.017), i = 0; i < n; i++) step(dt / n); show(); },
  };
  return api;
}
/** host 안의 숫자가 촤라라락 돌다 cost 에 멈춤. 1 은 가볍게, 4 는 한 박자 늦춰 쿵. each(지금 보이는 숫자) */
export async function spin(host, lo, hi, cost, each = () => {}) {
  const h = host.clientHeight, seq = []; for (let i = 0; i < 15; i++) seq.push(lo + (i * 2 + 1) % (hi - lo + 1)); seq.push(cost >= 4 ? 3 : cost === lo ? lo + 1 : cost - 1, cost);
  host.innerHTML = `<span class="reel">${seq.map((x) => `<s style="height:${h}px">${en(String(x))}</s>`).join('')}</span>`; const strip = host.firstChild, big = cost >= 4, T = big ? 0.98 : 0.62 + cost * 0.06, end = seq.length - 1;
  if (still) { strip.style.transform = `translateY(${-end * h}px)`; each(cost); return; }
  const t0 = performance.now(); await new Promise((done) => { let li = -1; const f = () => {
    const t = Math.min(1, (performance.now() - t0) / 1000 / T), p = !big ? (1 - (1 - t) ** 2.2) * end : t < 0.62 ? out3(t / 0.62) * (end - 1) : t < 0.86 ? end - 1 + 0.14 * (t - 0.62) / 0.24 : end - 1 + lerp(0.14, 1, ((t - 0.86) / 0.14) ** 2);
    strip.style.transform = `translateY(${(-p * h).toFixed(1)}px)`; const i = Math.min(end, Math.round(p)); if (i !== li) { li = i; sfx(i === end ? 'wheel-stop' : 'wheel-tick'); each(seq[i]); } if (t < 1) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
  host.animate([{ scale: `${1 + 0.07 * cost} ${1 - 0.09 * cost}` }, { scale: `${1 - 0.03 * cost} ${1 + 0.05 * cost}`, offset: 0.4 }, { scale: '1 1' }], { duration: 200 + cost * 45, easing: 'ease-out' });
}
