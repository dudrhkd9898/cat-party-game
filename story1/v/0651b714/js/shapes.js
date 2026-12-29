// 2챕터의 수학 문제 넷(□, △, ○ 모양. 수학 1-2 의 3단원): ② 벽 그림 세기(혼자) ③ 뚫린 담 메우기(함께) ⑥ 도둑이 남긴 자국(혼자) ⑧ 도둑이 들어온 창문(함께)
// 지도서 유의점: 모양 이름은 □, △, ○ 로만 부름(사각형 같은 이름을 쓰지 않음). 크기, 색, 방향이 달라도 같은 모양임을 겪게 함
import * as THREE from 'three';
import './stage.js';
import { sfx, voice } from './sound.js';
import { el, goal } from './talk.js';
import { L } from './lines.js';
import { note } from './store.js';
import { desk, board, speaker, idle, bad, pic } from './desk.js';
import { TV, my, has, fact, put, share, until, each, hands, live, kids, duty, mark, solo, asPad, key, X } from './co.js';
import { slabs } from './count.js';
import { eased, easeAll, isEasy } from './ease.js';
const ms = (t) => new Promise((r) => setTimeout(r, t));
export const __s = { wall: null, mend: null, marks: null, win: null };      // 시험할 때 쓰는 손잡이
export const NAME = { s: '□', t: '△', o: '○' }, KS = ['s', 't', 'o'];
/** 모양 하나의 점들(가운데 0,0, 크기 1). v = 조금씩 다른 생김새 */
const TRI = [[[-.5, .32], [.5, .32], [0, -.55]], [[-.5, .36], [.5, .36], [-.42, -.48]], [[-.36, .46], [.36, .46], [.02, -.58]]], BOX = [[.5, .5], [.62, .38], [.42, .42]];
const points = (k, v = 0) => (k === 't' ? TRI[v] : (([a, b]) => [[-a, -b], [a, -b], [a, b], [-a, b]])(BOX[v]));
/** SVG 조각. s = 크기, a = 시계 방향으로 돈 각(도) */
export const shapeSvg = (k, s, a = 0, v = 0, cls = '', style = '') => (k === 'o' ? `<circle r="${s / 2}" class="${cls}" style="${style}"/>` : `<path d="M${points(k, v).map((p) => p.map((q) => (q * s).toFixed(1)).join(' ')).join('L')}Z" transform="rotate(${a})" class="${cls}" style="${style}"/>`);
/** 말 속의 모양 표시 */
export const sign = (k, cls = '') => `<svg class="sg ${cls}" viewBox="-60 -60 120 120" role="img" aria-label="${{ s: '네모 모양', t: '세모 모양', o: '동그라미 모양' }[k]}">${shapeSvg(k, k === 'o' ? 88 : k === 's' ? 80 : 94)}</svg>`;

// ───────── ② 벽 그림 세기 ─────────
/** 아이마다 벽 하나: □ △ ○ 의 수(2026-12-28 사용자와 정함) */
export const COUNTS = [[6, 4, 3], [5, 3, 6], [4, 5, 5]], WW = 1410, WH = 920; const HUES = ['#ee6f5c', '#3fa7a6', '#f6b52c', '#9b7fd0', '#6fa948', '#e8839f'];
/** 겹치지 않게 흩어 놓음(어느 기기에서나 똑같이 나옴) */
function scatter(C, seed) {
  for (let q = seed; ; q += 97) { let s = q; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, K = C.flatMap((n, i) => Array(n).fill(KS[i])); for (let i = K.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [K[i], K[j]] = [K[j], K[i]]; } const n = {}, out = []; let ok = true;
    const D = K.map((k) => { const i = n[k] = (n[k] ?? -1) + 1; return { k, s: [240, 128, 186, 150, 214, 138][i % 6] * (k === 't' ? 1.10 : 1), a: k === 'o' ? 0 : [0, 28, 160, 52, 97, 200][(i + seed) % 6], v: [0, 1, 0, 2, 1, 0][(i + seed) % 6], c: HUES[Math.floor(r() * 6)] }; }).sort((a, b) => b.s - a.s);
    for (const d of D) { const R = d.s * .60; let t = 0; for (; t < 400; t++) { const x = R + 26 + r() * (WW - 2 * R - 52), y = R + 22 + r() * (WH - 2 * R - 44); if (out.every((o) => Math.hypot(o.x - x, o.y - y) > (o.s + d.s) * .60 + 12)) { out.push({ ...d, x, y }); break; } } if (t === 400) { ok = false; break; } } if (ok) return out.sort((a, b) => a.y - b.y || a.x - b.x); }
}
export const WALLS = COUNTS.map((c, i) => scatter(c, 41 + i * 13));
/** 벽 그림을 3D 벽에 붙일 그림판으로. nails = 못이 박힌 수(없으면 0) */
export function wallTexture(i) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 705; c.height = 460; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.userData = { paint(on) { g.clearRect(0, 0, 705, 460); g.save(); g.scale(.5, .5); for (const d of WALLS[i]) { g.save(); g.translate(d.x, d.y); g.rotate(d.a * Math.PI / 180); g.beginPath(); if (d.k === 'o') g.arc(0, 0, d.s / 2, 0, 7); else { points(d.k, d.v).forEach(([x, y], n) => g[n ? 'lineTo' : 'moveTo'](x * d.s, y * d.s)); g.closePath(); } g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = g.fillStyle = d.c; g.stroke(); g.fill(); g.restore(); if (on) { g.beginPath(); g.arc(d.x, d.y, 20, 0, 7); g.fillStyle = '#6d6478'; g.fill(); g.beginPath(); g.arc(d.x - 5, d.y - 6, 8, 0, 7); g.fillStyle = '#e8e3f0'; g.fill(); } } g.restore(); t.needsUpdate = true; } }; t.userData.paint(false); return t;
}
/** 저마다 자기 벽의 □, △, ○ 를 세어 못의 수를 적음 */
export async function countWalls(fill) {
  const close = slabs('저마다 벽의 모양을 세는 중', (s) => { const v = fact('solo.wall.' + s); if (v == null) return null; const d = el('div', 'sum3'); d.innerHTML = COUNTS[s].map((n, i) => `<span>${sign(KS[i])}<b>${n}</b></span>`).join(''); return d; });
  const v = await solo({ id: 'wall', fill, wait: '못을 다 박았어요! 친구들을 기다려요', run: (halt) => eased('② 벽 그림 세기', halt, (e, h) => wallPad(my(), h, e)) }); hands(false); close(); return v;
}
const PLAIN = { s: '#3fa7a6', t: '#f6b52c', o: '#ee6f5c' };
export function wallPad(w, halt, easy = false) {
  return new Promise((ok) => {
    const D = desk('wall'), want = COUNTS[w], S = WALLS[w], box = el('div', 'wallbox'), side = el('div', 'wside'), rows = el('div', 'rows3'), keys = el('div', 'nkeys'), go = el('button', 'go', '못 박기'), val = ['', '', '']; let at = 0, tries = 0, busy = false, shut = false; __s.wall = { want, get at() { return at; } };
    box.innerHTML = `<svg viewBox="0 0 ${WW} ${WH}">${S.map((d, i) => `<g data-i="${i}" transform="translate(${d.x.toFixed(0)} ${d.y.toFixed(0)})" style="--c:${easy ? PLAIN[d.k] : d.c}">${shapeSvg(d.k, d.s, d.a, d.v, 'fig')}<g class="ck"><circle r="36"/><path d="M-15 1-4 13 16-12"/></g><g class="nl"><circle r="30"/><circle r="11" cx="-8" cy="-9"/></g></g>`).join('')}</svg>`; const G_ = [...box.querySelectorAll('g[data-i]')];
    for (const g of G_) g.addEventListener('pointerup', () => { if (busy) return; nag.go(); g.classList.toggle('on'); sfx('tap', { v: .5, r: g.classList.contains('on') ? 1.15 : .95 }); });
    const R = KS.map((k, i) => { const b = el('button', 'row3'); b.innerHTML = `${sign(k)}<span>못</span><b></b><span>개</span>`; b.onclick = () => { if (busy) return; at = i; sfx('tap', { v: .5 }); show(); }; rows.append(b); return b; }), show = () => { R.forEach((b, i) => { b.classList.toggle('on', i === at && !busy); b.querySelector('b').textContent = val[i]; }); go.disabled = val.some((v) => v === ''); };
    const type = (n) => { if (busy) return; nag.go(); sfx('tap', { v: .5 }); if (n == null) val[at] = ''; else { val[at] = String(n); R[at].classList.remove('bad'); const j = [1, 2, 0].map((d) => (at + d) % 3).find((q) => val[q] === ''); if (j != null) at = j; } show(); }; for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9]) { const b = el('button', '', n); b.onclick = () => type(n); keys.append(b); } const z = el('button', 'del', '지우기'), o = el('button', '', '0'); z.onclick = () => type(null); o.onclick = () => type(0); keys.append(z, o);
    side.append(rows, keys, go); D.d.append(box, side); show(); const nag = idle(24, (k) => { if (!busy) D.msg(null, ['Ra6', 'Ra2', 'Ra3'][(k - 1) % 3]); });
    /** 여러 번 틀리면 그 모양을 함께 셈 */
    async function together(i) { D.msg(null, 'q28'); await ms(1300); const T = G_.filter((g, n) => S[n].k === KS[i]); for (const [n, g] of T.entries()) { if (shut) return; g.classList.add('now'); await Promise.race([voice('n' + (n + 1), true), ms(1100)]); await ms(160); g.classList.remove('now'); } if (!shut) D.msg(`${NAME[KS[i]]} 모양은 모두 몇 개였나요? 다시 적어 봐요.`); }
    go.onclick = async () => {
      if (busy || val.some((v) => v === '')) return; busy = true; show(); nag.go(); tries++; const V = val.map(Number), right = V.every((v, i) => v === want[i]); note({ kind: '벽 그림', target: want.map((n, i) => NAME[KS[i]] + n).join(' '), read: V.map((n, i) => NAME[KS[i]] + n).join(' '), ok: right, tries }); G_.forEach((g) => g.classList.remove('on')); D.msg('뚝딱뚝딱!', null, true);
      const left = [...V]; for (const [n, g] of G_.entries()) { const i = KS.indexOf(S[n].k); if (left[i] > 0) { left[i]--; g.classList.add('nail'); sfx('hammer-hit', { v: .45, r: 1 + (n % 5) * .05 }); await ms(105); if (shut) return; } }
      if (right) { sfx('fanfare', { v: .4 }); R.forEach((b) => b.classList.add('ok')); D.msg(`딱 맞아요! ${want.map((n, i) => `${NAME[KS[i]]} ${n}개`).join(', ')}예요.`.replace(/개예요/, '개예요')); await ms(2300); end(want); return; }
      const i = V.findIndex((v, n) => v !== want[n]), less = V[i] < want[i]; at = i; R[i].classList.add('bad'); bad(R[i]); sfx('cloud', { v: .5 }); if (less) G_.forEach((g, n) => { if (S[n].k === KS[i] && !g.classList.contains('nail') && tries > 1) g.classList.add('miss'); });
      await D.msg(less ? `${NAME[KS[i]]} 못이 모자라요. 못이 안 박힌 ${NAME[KS[i]]} 모양이 있어요!` : `${NAME[KS[i]]} 못이 ${left[i]}개 남았어요. ${tries > 2 ? '같이 세어 봐요.' : '두 번 센 것이 있나 봐요.'}`, less ? 'Ra4' : 'Ra5'); await ms(tries > 1 ? 400 : 900); if (shut) return; if (tries > 2) await together(i); G_.forEach((g) => g.classList.remove('nail', 'miss')); val[i] = ''; busy = false; show(); nag.go();
    };
    const end = (v) => { if (shut) return; shut = true; nag.off(); D.shut(); __s.wall = null; halt.removeEventListener('abort', stop); ok(v); }, stop = () => end(null); halt.addEventListener('abort', stop); if (halt.aborted) stop(); else if (easy) D.msg('같은 모양은 색이 같아요. 색깔마다 몇 개인지 세어 봐요.'); else D.msg(null, 'Ra1');
  });
}

// ───────── ③ 뚫린 담 메우기 ─────────
/** 구멍: 모양, 크기(m), 벽 가운데에서 오른쪽으로, 바닥에서 위로, 돈 각(도, 반대 방향이 +). tools/fine/gear5.py 의 HOLES 와 같음 */
export const HOLES = [['s', .300, -.470, .655, 30], ['t', .215, .165, .700, 60], ['o', .320, .480, .655, 0], ['o', .190, -.155, .720, 0], ['t', .370, -.360, .235, 30], ['s', .180, .360, .240, 60]], /** 앞벽은 문을 가운데 두고 둘로 갈라져 있음: 창고에서의 가로 자리 */ onWall = ([, , x]) => x + Math.sign(x) * .54, PAIRS = [[0, 3], [5, 1], [2, 4]]; const SYM = { s: 90, t: 120, o: 1 }, PC = { s: '#c08552', t: '#efcf98', o: '#f0d6aa' };
const tri = (s) => `M${-s / 2} ${s * .2887}L${s / 2} ${s * .2887}L0 ${-s * .5774}Z`, solid = (k, s) => (k === 'o' ? `<circle r="${s / 2}"/>` : k === 's' ? `<rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="12"/>` : `<path d="${tri(s)}"/>`), PX = 1000, place = ([, , x, z]) => [(x + .705) * PX + (x > 0 ? 60 : 0), (.92 - z) * PX];
/** 벽 그림(구멍과 끼운 조각) */
const wallSvg = () => `<svg viewBox="-20 -20 1510 960">${[0, 765].map((x) => `<rect x="${x}" y="0" width="705" height="920" rx="22" class="pl"/>${[224, 456, 688].map((y) => `<path class="ln" d="M${x + 6} ${y}h693"/>`).join('')}`).join('')}${HOLES.map((h, i) => `<g class="ho" data-i="${i}" transform="translate(${place(h).join(' ')})"><g transform="rotate(${-h[4]})" class="hs">${solid(h[0], h[1] * PX + 12)}</g><g transform="rotate(${-h[4]})" class="hf" style="--c:${PC[h[0]]}">${solid(h[0], h[1] * PX - 6)}</g><g class="who"></g></g>`).join('')}</svg>`;
/** 셋이 두 조각씩 들고 구멍 여섯을 메움. onFill(조각 번호, 자리) 는 모든 기기에서 */
export async function mendWall(onFill) {
  if (has('mend')) { HOLES.forEach((h, i) => onFill(i, -1, true)); return until('mend'); } hands(true); const seen = {}, D = my() >= 0 ? mendPad() : null, ez = easeAll('③ 뚫린 담', () => D?.easy()), off = each(() => { HOLES.forEach((h, i) => { const s = fact('bit.' + i); if (s != null && !seen[i]) { seen[i] = 1; onFill(i, s); } }); });
  await until('mend', () => HOLES.every((h, i) => has('bit.' + i))); await ms(700); ez(); off(); HOLES.forEach((h, i) => { if (!seen[i]) onFill(i, -1, true); }); D?.off(); hands(false);
}
function mendPad() {
  const D = desk('mend'), me = my(), box = el('div', 'wallbox'), tray = el('div', 'bits'), ang = {}; box.innerHTML = wallSvg(); D.d.append(box, tray); const H = [...box.querySelectorAll('.ho')], svg = box.firstElementChild; let sig = '', sel = null, tries = 0, done_ = false, miss = {};
  const scale = () => svg.getBoundingClientRect().width / 1510, mine = () => PAIRS.flatMap((p, k) => (duty(0)[k] === me ? p : [])), left = () => mine().filter((i) => !has('bit.' + i));
  const sizeOf = (i) => { const q = Math.max(.2, scale()) * HOLES[i][1] * PX * 1.16; return Math.max(34, q); }, draw = (i) => { const [k, s] = HOLES[i], w = s * PX * 1.16; return `<svg viewBox="${-w / 2} ${-w / 2 - (k === 't' ? w * .10 : 0)} ${w} ${w}" style="--c:${PC[k]};transform:rotate(${ang[i] || 0}deg)">${solid(k, s * PX - 6)}</svg>`; };
  __s.mend = { mine, left, ang, hole: HOLES, sym: SYM, turn: (i) => turn(i), drop: (i, h) => tryIt(i, h) };
  const turn = (i) => { ang[i] = (ang[i] || 0) + 30; sfx('tap', { v: .6, r: .95 + (ang[i] / 30 % 4) * .06 }); const v = tray.querySelector(`[data-b="${i}"] svg`); if (v) v.style.transform = `rotate(${ang[i]}deg)`; nag.go(); };
  /** 조각 i 를 구멍 h 에 넣어 봄 */
  function tryIt(i, h) {
    if (has('bit.' + i) || h == null || has('bit.' + h)) return false; nag.go(); tries++; const [k, s] = HOLES[i], [k2, s2, , , a] = HOLES[h], why = k !== k2 ? 'Rb5' : s > s2 + .01 ? 'Rb3' : s < s2 - .01 ? 'Rb4' : ((ang[i] || 0) + a) % SYM[k] ? 'Rb2' : null; note({ kind: '담 조각', target: NAME[k2], read: why ? { Rb5: `다른 모양(${NAME[k]})`, Rb3: '큰 조각', Rb4: '작은 조각', Rb2: '방향이 다름' }[why] : '맞게 끼움', ok: !why, tries });
    if (!why) { put('bit.' + i, me); sfx('land'); navigator.vibrate?.(40); return true; } sfx(why === 'Rb4' ? 'swish' : 'cloud', { v: .6 }); bad(H[h]); miss[why] = (miss[why] || 0) + 1; D.msg(null, why); if (why === 'Rb2') tray.querySelector(`[data-b="${i}"] .turn`)?.classList.add('hey'); return false;
  }
  const nearest = (x, y) => { let b = null, d0 = 1e9; H.forEach((g, i) => { if (has('bit.' + i)) return; const r = g.querySelector('.hs').getBoundingClientRect(), d = Math.hypot(r.x + r.width / 2 - x, r.y + r.height / 2 - y); if (d < d0) { d0 = d; b = i; } }); return d0 < scale() * 200 ? b : null; };
  H.forEach((g, h) => g.addEventListener('pointerup', () => { if (sel != null) { tryIt(sel, h); } }));
  function hold(e, i, b) {      // 끌어서 옮기기. 짧게 누르면 고르기
    e.preventDefault(); const x0 = e.clientX, y0 = e.clientY, id = e.pointerId, v = b.querySelector('svg'), r = v.getBoundingClientRect(), z = sizeOf(i); let g = null; pickIt(i); try { b.setPointerCapture(id); } catch { /* 괜찮음 */ }
    const mv = (q) => { if (q.pointerId !== id) return; const dx = q.clientX - x0, dy = q.clientY - y0; if (!g) { if (Math.hypot(dx, dy) < 9) return; g = v.cloneNode(true); g.classList.add('fly'); Object.assign(g.style, { left: r.x + r.width / 2 - z / 2 + 'px', top: r.y + r.height / 2 - z / 2 + 'px', width: z + 'px', height: z + 'px' }); D.d.append(g); b.classList.add('gone'); } g.style.translate = `${dx}px ${dy}px`; }, up = (q) => { if (q.pointerId !== id) return; for (const [n, f] of [['pointermove', mv], ['pointerup', up], ['pointercancel', up]]) b.removeEventListener(n, f); b.classList.remove('gone'); if (!g) return; const c = g.getBoundingClientRect(); g.remove(); if (q.type === 'pointerup') tryIt(i, nearest(c.x + c.width / 2, c.y + c.height / 2)); }; b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  }
  const pickIt = (i) => { sel = i; for (const c of tray.children) c.classList.toggle('on', +c.dataset.b === i); };
  const nag = idle(20, (k) => { const l0 = left(); if (!l0.length) return; D.msg(null, k % 2 ? 'Rb1' : 'Rb2'); });
  const off = each(() => {
    const M = left(), k = M.join(); H.forEach((g, i) => { const s = fact('bit.' + i); if (s != null && !g.dataset.s) { g.dataset.s = s; g.classList.add('full'); g.querySelector('.who').innerHTML = `<foreignObject x="-34" y="-34" width="68" height="68">${mark(s)}</foreignObject>`; if (s !== me) sfx('land', { v: .4 }); } });
    if (k !== sig) { sig = k; sel = null; tray.classList.toggle('many', M.length > 3); tray.replaceChildren(...M.map((i) => { const d = el('div', 'bit'), b = el('button', 'pcb'), t = el('button', 'turn', '돌리기'), z = sizeOf(i) * (M.length > 3 ? .70 : 1); d.dataset.b = i; b.innerHTML = draw(i); b.setAttribute('aria-label', NAME[HOLES[i][0]] + ' 조각'); Object.assign(b.firstElementChild.style, { width: z + 'px', height: z + 'px' }); b.addEventListener('pointerdown', (e) => hold(e, i, b)); t.onclick = () => { t.classList.remove('hey'); turn(i); }; d.append(b, t); return d; })); if (M.length === 1) pickIt(M[0]); }
    if (!M.length && !done_ && mine().length) { done_ = true; if (HOLES.some((h, i) => !has('bit.' + i))) D.msg(null, 'Rb6'); } if (M.length) done_ = false;
  }); const fit = () => { sig = ''; }; addEventListener('resize', fit); requestAnimationFrame(fit); D.msg(null, 'Rb1'); return { easy() { HOLES.forEach((h, i) => { ang[i] = ((-h[4] % SYM[h[0]]) + SYM[h[0]]) % SYM[h[0]]; }); sig = ''; D.msg('조각을 알맞게 돌려 두었어요. 맞는 구멍만 찾아요.'); }, off() { off(); nag.off(); removeEventListener('resize', fit); __s.mend = null; D.shut(); } };
}

// ───────── ⑥ 도둑이 남긴 자국 ─────────
export const THINGS6 = [['tri', '나무토막', 't'], ['barrel', '통', 'o'], ['crate', '상자', 's'], ['cheese', '치즈', 't'], ['block', '벽돌', 's'], ['cup', '컵', 'o']], MARK6 = ['o', 's', 't'];
const print6 = (k, cls = '') => `<svg class="print ${cls}" viewBox="-70 -70 140 140" role="img" aria-label="모래에 찍힌 자국"><circle r="68" class="sand"/>${shapeSvg(k, k === 'o' ? 84 : k === 's' ? 78 : 96, k === 's' ? 8 : 0, 0, 'dent')}</svg>`;
/** 저마다 자국 하나를 맡아, 그 자국이 나는 물건 둘을 고름 */
export async function findMarks(fill) {
  const close = slabs('저마다 자국을 살피는 중', (s) => { if (fact('solo.mark.' + s) == null) return null; const d = el('div', 'sum6'); d.innerHTML = print6(MARK6[s]); for (const [id, n, k] of THINGS6) if (k === MARK6[s]) d.append(pic('m-' + id, n)); return d; });
  const v = await solo({ id: 'mark', fill, wait: '찾았어요! 친구들을 기다려요', run: (halt) => eased('⑥ 도둑의 자국', halt, (e, h) => markPad(MARK6[my()], h, e)) }); hands(false); close(); return v;
}
export function markPad(want, halt, easy = false) {
  return new Promise((ok) => {
    const D = desk('marks'), top = el('div', 'clue6'), g = el('div', 'six'), go = el('button', 'go', '찍어 보기'); let tries = 0, busy = false, shut = false; top.innerHTML = print6(want); top.append(el('p', '', '이 자국을 낸 물건을 모두 골라요')); __s.marks = { want };
    const A6 = easy ? ['s', 't', 'o'].map((q) => THINGS6.find((x) => x[2] === q)) : THINGS6, need = A6.filter((x) => x[2] === want).length; g.classList.toggle('few', easy); const T = A6.map(([id, n, k]) => { const b = el('button', 'th6'); b.append(pic('m-' + id, n)); b.insertAdjacentHTML('beforeend', print6(k, 'res')); b.dataset.k = k; b.dataset.id = id; b.setAttribute('aria-label', n); b.onclick = () => { if (busy || b.classList.contains('ok')) return; nag.go(); b.classList.remove('show'); b.classList.toggle('on'); sfx('tap', { v: .6, r: b.classList.contains('on') ? 1.15 : .95 }); go.disabled = !g.querySelector('.on'); }; g.append(b); return b; }); go.disabled = true; D.d.append(top, g, go); const nag = idle(22, () => { if (!busy) D.msg(null, 'Rc2'); });
    go.onclick = async () => {
      const P = T.filter((b) => b.classList.contains('on') && !b.classList.contains('ok')); if (busy || !P.length) return; busy = true; go.disabled = true; nag.go(); tries++; const wrong = P.filter((b) => b.dataset.k !== want), good = T.filter((b) => b.dataset.k === want && b.classList.contains('on')); const right = !wrong.length && good.length === need; note({ kind: '자국', target: NAME[want], read: P.map((b) => b.getAttribute('aria-label')).join(', '), ok: right, tries });
      for (const b of P) { b.classList.add('stamp'); await ms(330); sfx('land', { v: .7 }); b.classList.add('show'); await ms(260); b.classList.remove('stamp'); if (shut) return; } await ms(350); for (const b of P) if (b.dataset.k === want) { b.classList.add('ok'); sfx('get', { v: .6 }); }
      if (right) { sfx('fanfare', { v: .4 }); D.msg(easy ? '찾았어요! 이 물건이 낸 자국이에요.' : '찾았어요! 이 두 물건이 낸 자국이에요.'); await ms(2300); end(good.map((b) => b.dataset.id)); return; }
      if (wrong.length) { sfx('cloud', { v: .5 }); await D.msg(`${wrong.map((b) => b.getAttribute('aria-label')).join(', ')}${wrong.length > 1 ? '에서는' : '에서는'} 다른 자국이 났어요. 바닥이 어떤 모양일까요?`, 'Rc4'); await ms(500); for (const b of wrong) b.classList.remove('on', 'show'); } else await D.msg(null, 'Rc3'); busy = false;
    };
    const end = (v) => { if (shut) return; shut = true; nag.off(); D.shut(); __s.marks = null; halt.removeEventListener('abort', stop); ok(v); }, stop = () => end(null); halt.addEventListener('abort', stop); if (halt.aborted) stop(); else if (easy) D.msg('이 자국을 낸 물건은 하나뿐이에요. 바닥 모양을 살펴봐요.'); else D.msg(null, 'Rc1');
  });
}

// ───────── ⑧ 도둑이 들어온 창문 ─────────
/** 창문 아홉(바깥, 안쪽, 안쪽의 수). 첫 번째가 답. 단서 셋을 모두 모아야 하나만 남음 */
const WIN = ['so2', 'so1', 'st2', 'to2', 'ss1', 'to1', 'ts2', 'ot1', 'os2'], ORDER = [4, 6, 1, 8, 3, 7, 0, 5, 2]; export const WINDOWS = ORDER.map((i) => WIN[i]), ANSWER = WINDOWS.indexOf('so2');
export const CLUES = [{ id: 'Rd1', who: 'w-bear', ok: ([a]) => a === 's' }, { id: 'Rd2', who: 'w-hen', ok: ([, b]) => b === 'o' }, { id: 'Rd3', who: 'cat-manul', ok: ([, , n]) => n === '2' }];
export const windowSvg = (w) => { const [a, b, n] = w, y0 = a === 't' ? 14 : 0, z = n === '2' ? (a === 't' ? 25 : 32) : a === 't' ? 34 : 44, P = n === '2' ? [-1, 1].map((q) => [q * (a === 't' ? 16 : 21), y0]) : [[0, y0]]; return `<svg viewBox="-60 -60 120 120"><g class="fr">${shapeSvg(a, a === 'o' ? 104 : a === 's' ? 94 : 112)}</g>${P.map(([x, y]) => `<g class="in" transform="translate(${x} ${y})">${shapeSvg(b, b === 't' ? z * 1.12 : z)}</g>`).join('')}</svg>`; };
/** 창고 뒷벽에 붙일 창문 아홉(3D 그림판) */
export function windowTexture() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 9 * 100 + 20; c.height = 380; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const path = (k, s) => { g.beginPath(); if (k === 'o') g.arc(0, 0, s / 2, 0, 7); else { points(k).forEach(([x, y], n) => g[n ? 'lineTo' : 'moveTo'](x * s, y * s)); g.closePath(); } }; g.lineJoin = 'round';
  WINDOWS.forEach((w, i) => { const [a, b, n] = w; g.save(); g.translate(100 + (i % 5) * 180 + (i > 4 ? 90 : 0), i > 4 ? 285 : 98); g.scale(1.40, 1.40); path(a, a === 't' ? 112 : 98); g.fillStyle = '#5b6f96'; g.strokeStyle = '#8d5d3a'; g.lineWidth = 11; g.fill(); g.stroke(); const y0 = a === 't' ? 14 : 0, z = n === '2' ? (a === 't' ? 25 : 32) : a === 't' ? 34 : 44; for (const x of n === '2' ? [-1, 1].map((q) => q * (a === 't' ? 16 : 21)) : [0]) { g.save(); g.translate(x, y0); path(b, b === 't' ? z * 1.12 : z); g.fillStyle = '#ffe9a8'; g.lineWidth = 5; g.strokeStyle = '#f6d28c'; g.fill(); g.stroke(); g.restore(); } g.restore(); }); return t;
}
/** 셋이 단서를 하나씩 받아 같은 창문을 고름 */
export async function findWindow() {
  for (let t = 0; ; t++) {
    const K = 'win.' + t; if (has(K)) { if ((await until(K)) === 'ok') return; continue; } hands(true); const B = TV() ? winBoard(t) : null, D = my() >= 0 ? winPad(t) : null, ez = easeAll('⑧ 창문'); let same = null, t0 = 0;
    const r = await until(K, () => { const A = live(), V = A.map((s) => fact(`vt.${t}.${s}`)); if (!A.length || V.some((v) => v == null) || new Set(V).size > 1) { same = null; return null; } if (same !== V[0]) { same = V[0]; t0 = performance.now(); return null; } return performance.now() - t0 > 1100 ? (V[0] === ANSWER ? 'ok' : 'no' + V[0]) : null; });
    ez(); const v = r === 'ok' ? ANSWER : +String(r).slice(2); if (my() >= 0) note({ kind: '창문', target: 'so2', read: WINDOWS[v], ok: r === 'ok', tries: t + 1 }); B?.end(v, r === 'ok'); D?.end(v, r === 'ok'); sfx(r === 'ok' ? 'fanfare' : 'cloud', { v: .5 }); await ms(r === 'ok' ? 1900 : 3000); B?.off(); D?.off(); hands(false); if (r === 'ok') return;
  }
}
const votes = (t, i) => kids().filter((s) => fact(`vt.${t}.${s}`) === i).map((s) => mark(s)).join('');
function winBoard(t) { const g = el('div', 'nine'), who = el('p', 'ask'), C = WINDOWS.map((w) => { const d = el('div', 'wn'); d.innerHTML = windowSvg(w) + '<span></span>'; g.append(d); return d; }), B = board('wins', el('h2', '', '도둑은 어느 창문으로 들어왔을까요?'), g, who); let sig = ''; who.innerHTML = '단서는 저마다 패드에 있어요'; const off = each(() => { const v = WINDOWS.map((w, i) => votes(t, i)), k = v.join('|'); if (k === sig) return; sig = k; C.forEach((d, i) => { d.lastChild.innerHTML = v[i]; }); }); return { off() { off(); B.shut(); }, end(v, ok) { C[v].classList.add(ok ? 'win' : 'no'); } }; }
function winPad(t) {
  const D = desk('wins'), me = my(), T = el('div', 'clues'), g = el('div', 'nine'); D.d.prepend(T); D.d.insertBefore(g, D.m); let sig = '', s1 = '', mine = [], over = false, clash = false; __s.win = { t, get mine() { return mine; } };
  const C = WINDOWS.map((w, i) => { const b = el('button', 'wn'); b.innerHTML = windowSvg(w) + '<span></span>'; b.setAttribute('aria-label', `창문 ${i + 1}`); b.onclick = () => { if (over) return; nag.go(); share('vt.' + t, i); sfx('bell-pick'); navigator.vibrate?.(25); const no = mine.find((c) => !CLUES[c].ok(w)); if (no != null) { bad(b); D.msg(`내 단서와 안 맞아요. ${L[CLUES[no].id][1]}`, CLUES[no].id); } else if (live().length > 1) D.msg('내 단서와는 맞아요! 친구의 단서와도 맞는지 물어봐요.'); }; g.append(b); return b; });
  const nag = idle(20, (k) => { if (!mine.length) return; if (k % 2) voice(CLUES[mine[(k >> 1) % mine.length]].id, true); else D.msg(null, 'Rd0'); });
  const off = each(() => {
    const E = isEasy('⑧ 창문'), w = E ? [0, 1, 2] : duty(t).map((s, c) => (s === me ? c : -1)).filter((c) => c >= 0); if (w.join() + E !== sig) { sig = w.join() + E; mine = w; T.classList.toggle('all', E); T.replaceChildren(...w.map((c) => { const d = el('div', 'clue'); d.append(pic(CLUES[c].who), el('p', '', E ? ['바깥 모양은 □ 모양이야.', '안쪽 모양은 ○ 모양이야.', '안쪽 모양은 두 개야.'][c] : L[CLUES[c].id][1]), speaker(CLUES[c].id)); return d; })); D.msg(null, live().length > 1 ? 'Rd0' : 'Rd5', true); if (w.length) voice(CLUES[w[0]].id, true); }
    const v = WINDOWS.map((q, i) => votes(t, i)), k = v.join('|'); if (k !== s1) { s1 = k; C.forEach((d, i) => { d.lastChild.innerHTML = v[i]; d.classList.toggle('mine', fact(`vt.${t}.${me}`) === i); }); const A = live().map((s) => fact(`vt.${t}.${s}`)); const c = A.length > 1 && A.every((q) => q != null) && new Set(A).size > 1; if (c && !clash) D.msg('친구와 다른 창문을 골랐어요. 단서를 서로 말해 봐요.'); clash = c; }
  });
  return { off() { off(); nag.off(); __s.win = null; D.shut(); }, end(v, ok) { over = true; C[v].classList.add(ok ? 'win' : 'no'); if (ok) D.msg('찾았어요! 단서 셋과 모두 맞아요.'); else { const c = CLUES.findIndex((q) => !q.ok(WINDOWS[v])); D.msg(`이 창문은 아니에요. ${L[CLUES[c].id][1]}`, 'Rd4'); } } };
}
void asPad; void key; void X; void goal;
