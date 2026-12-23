// 주사위와 칸 고르기 화면만 휴대폰에서 만져 보는 페이지(TV 없음, 차례마다 체력·주사위·길이 무작위). ?stam=&dice=&fork=1&seed= 로 고정, ?wide=up|side = 가로 배치 시안
import { createStep, STEP_CSS } from './pad-step.js';
import { CATS } from './title-cats.js';
document.head.append(Object.assign(document.createElement('style'), { textContent: STEP_CSS }));
const Q = new URLSearchParams(location.search), num = (k) => (Q.has(k) ? +Q.get(k) : null); let seed = num('seed') ?? Math.floor(Math.random() * 1e9);
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const real = () => { const r = rnd(); return r < 0.23 ? 1 : r < 0.42 ? 2 : r < 0.84 ? 3 : 4; }, wait = (s) => new Promise((r) => setTimeout(r, s * 1000));   // 섬 말판의 안 밟은 칸과 같은 비율
let id = 0, truth, crowns = 0, turn = 0, gone, left = [];
const path = (n, fork) => { if (!n) return []; const mk = () => { const i = ++id, c = real(), known = rnd() < 0.4; truth.set(i, c); return { id: i, e: i, x: 0, cost: known ? c : null, lo: 1, hi: 4, steps: 1, crown: rnd() < 0.13 }; }; const a = mk(); if (fork > 0 && n > 1) { a.next = fork === 1 ? [...path(n - 1, 0), ...path(n - 1, 0)] : path(n - 1, fork - 1); } else a.next = path(n - 1, 0); return [a]; };
const wide = { up: 'up', side: 'side' }[Q.get('wide')] || null, P = document.getElementById('p'); if (wide) document.body.classList.add('wide');   // 가로 배치 시안 두 가지
for (const b of document.querySelectorAll('#pick a')) if ((b.dataset.v || null) === wide) b.setAttribute('aria-current', 'page');
if (Q.get('ui') === '0') document.getElementById('pick').remove();
addEventListener('pointerup', () => { const E = document.documentElement; if (wide && !document.fullscreenElement && E.requestFullscreen && matchMedia('(pointer: coarse)').matches) E.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); });
const s = createStep(P, { wide, onGo: (n, ids) => { left = ids; }, onGone: () => gone() });
async function play() {
  for (;;) {
    truth = new Map(); const dice = num('dice') ?? 1 + Math.floor(rnd() * 6), stam = num('stam') ?? 7 + Math.floor(rnd() * 4) + (rnd() < 0.15 ? 3 : 0), c = CATS[turn % 4], fork = num('fork') ?? (rnd() < 0.3 ? 1 + Math.floor(rnd() * 2) : 0), p = path(dice, fork), at = new Map(), walk = (l, base, d) => l.forEach((n, i) => { at.set(n.id, n); n.x = base + (l.length > 1 ? (i ? 1.6 : -1.6) : 0) + (d % 2 ? 0.6 : -0.6); walk(n.next, n.x - (d % 2 ? 0.6 : -0.6), d + 1); }); walk(p, 0, 0);
    const done = new Promise((r) => { gone = r; }); s.turn({ slot: turn % 4, name: c[1], color: c[2], stam, crowns, dice, path: p }); await done; await wait(0.7);
    for (const i of left) { if (!(await s.jump(i, truth.get(i)))) break; if (i === left.at(-1) && at.get(i).crown) { crowns = (crowns + 1) % 4; s.crown(crowns); } await wait(0.45); }
    await wait(1.3); turn++;
  }
}
if (wide && document.getElementById('pick')) P.append(document.getElementById('pick'));   // 화면과 함께 돌아가게
play(); window.__step = s;
