// 글자 쓰는 돌판. 보기 없이 쓰기 → 맷돌이 읽음 → 획의 차례가 틀린 낱자만 다시 쓰기. 도움은 소리 → 첫 자음자 → 회색 글자 → 글자 돌 고르기
import { Hangul as H } from './hangul.js';
import { L, HOW, PIC, howTo } from './lines.js';
import { voice, sfx, hush, wake } from './sound.js';
import { note, pack, S } from './store.js';
export { shape, alone };
import { el } from './talk.js';
const $ = (i) => document.getElementById(i), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const I = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], V = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'], F = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'], VERT = new Set('ㅏㅑㅓㅕㅐㅔㅣ');
export const split = (ch) => { const c = ch.charCodeAt(0) - 0xAC00; return c < 0 || c > 11171 ? null : [I[Math.floor(c / 588)], V[Math.floor(c % 588 / 28)], F[c % 28]]; };
export const hasTail = (t) => [...t].some((c) => split(c)?.[2]);
// 글자마다 낱자가 놓이는 자리 [낱자, x, y, 가로, 세로, 본]
const VW = { ㅏ: [.66, .20], ㅑ: [.66, .20], ㅓ: [.58, .24, 1], ㅕ: [.58, .22], ㅐ: [.58, .27], ㅔ: [.55, .31], ㅣ: [.74, 0] }, VH = { ㅗ: [.48, .30], ㅛ: [.48, .30], ㅜ: [.56, .32], ㅠ: [.56, .32], ㅡ: [.68, 0] };
export function layout(ch) { const [i, v] = split(ch), o = []; if (VERT.has(v)) { const wide = 'ㅐㅔ'.includes(v); o.push([i, .10, .22, wide ? .34 : .40, i === 'ㅇ' ? .40 : .48, i === 'ㄱ' || i === 'ㅋ' ? 1 : 0]); const [x, w, k = 0] = VW[v]; o.push([v, x, .08, w, .84, k]); } else { o.push([i, .29, .10, .42, .32, 0]); const [y, h] = VH[v]; o.push([v, .12, y, .76, h, 0]); } return o; }
const alone = (j) => (VERT.has(j) ? [j, .40, .14, j === 'ㅣ' ? 0 : .28, .72, 0] : V.includes(j) ? [j, .16, .34, .68, j === 'ㅡ' ? 0 : .32, 0] : [j, .26, .26, .48, .46, 0]);
const shape = ([j, x, y, w, h, v = 0]) => { const T = H.ALL[j][H.ALL[j][v] ? v : 0], b = H.box(T); return T.map((s) => s.map(([a, c]) => [x + (b.w > .01 ? (a - b.x) / b.w * w : w / 2), y + (b.h > .01 ? (c - b.y) / b.h * h : h / 2)])); };

let boxes = [], stack = [], pen = null, live = null, sawPen = false, busy = false, idle = 0;
class Box {
  constructor(size) {
    this.size = size; this.S = []; this.fix = []; this.ghost = []; this.fade = null; this.dot = null; this.ink = '#3b2a22'; const c = this.c = el('canvas'); this.sheet(); c.setAttribute('aria-label', '글자 쓰는 칸');
    c.addEventListener('pointerdown', (e) => { if (busy || (pen && pen.id !== e.pointerId)) return; if (e.pointerType === 'pen') sawPen = true; else if (sawPen && e.pointerType === 'touch') return; e.preventDefault(); wake(); try { c.setPointerCapture(e.pointerId); } catch { /* 못 잡아도 됨 */ } pen = { id: e.pointerId, box: this, type: e.pointerType, s: [this.at(e)] }; this.dot = null; idle = 0; this.draw(); });
    c.addEventListener('pointermove', (e) => { if (!pen || pen.id !== e.pointerId || pen.box !== this) return; const E = e.getCoalescedEvents?.(); for (const q of E?.length ? E : [e]) { const p = this.at(q), l = pen.s[pen.s.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 2) pen.s.push(p); } this.draw(); });
    const up = (e) => { if (!pen || pen.id !== e.pointerId || pen.box !== this) return; const s = pen.s, type = pen.type; pen = null; if (s.length > 1 && H.len(s) > size * .035) { this.S.push(s); stack.push(this); this.type = type; this.draw(); idle = performance.now(); live?.(this, type); } else this.draw(); };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', () => { pen = null; this.draw(); }); this.draw();
  }
  sheet() { const c = this.c, size = this.size, r = Math.min(devicePixelRatio || 1, 2); c.width = c.height = Math.round(size * r); c.style.width = c.style.height = size + 'px'; this.g = c.getContext('2d'); this.g.scale(r, r); }
  /** 화면 크기가 바뀌면 쓴 글씨도 같이 키우거나 줄임 */
  fit(size) { const k = size / this.size; this.size = size; this.S = this.S.map((s) => s.map(([x, y]) => [x * k, y * k])); if (this.dot) this.dot = this.dot.map((v) => v * k); this.sheet(); this.draw(); }
  at(e) { const b = this.c.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * this.size, (e.clientY - b.top) / b.height * this.size]; }
  path(s, col, a = 1, soft = true) { const g = this.g; g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = this.size * .064; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(...s[0]); if (soft) { for (let i = 1; i < s.length - 1; i++) g.quadraticCurveTo(...s[i], (s[i][0] + s[i + 1][0]) / 2, (s[i][1] + s[i + 1][1]) / 2); g.lineTo(...s[s.length - 1]); } else for (const p of s.slice(1)) g.lineTo(...p); g.stroke(); g.globalAlpha = 1; }
  draw() {
    const g = this.g, n = this.size, up = (s) => s.map(([x, y]) => [x * n, y * n]); g.clearRect(0, 0, n, n); g.fillStyle = this.lit ? '#fff3bf' : '#fffaf0'; g.fillRect(0, 0, n, n); g.strokeStyle = '#cfc0d6'; g.lineWidth = 2; g.setLineDash([9, 9]); g.beginPath(); g.moveTo(n / 2, 4); g.lineTo(n / 2, n - 4); g.moveTo(4, n / 2); g.lineTo(n - 4, n / 2); g.stroke(); g.setLineDash([]);
    if (this.tile) { g.fillStyle = this.ink; g.font = `${n * .72}px Jua, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(this.tile, n / 2, n * .54); return; }
    for (const s of this.ghost) this.path(up(s), '#ddd0c4', 1, false); for (const s of this.fix) this.path(up(s), '#9a7d68', 1, false); if (this.demo) this.path(this.demo, '#e8604c', .85, false); if (this.fade) this.path(this.fade.s, '#e8604c', this.fade.a);
    for (const s of this.S) this.path(s, this.ink); if (pen?.box === this && pen.s.length > 1) this.path(pen.s, '#3b2a22');
    if (this.dot) { const [x, y] = this.dot; g.fillStyle = '#e8604c'; g.globalAlpha = .35 + .3 * Math.sin(performance.now() / 260); g.beginPath(); g.arc(x, y, n * .062, 0, 7); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(x, y, n * .026, 0, 7); g.fill(); }
  }
  async melt(s) { for (let a = 1; a > 0; a -= .08) { this.fade = { s, a }; this.draw(); await wait(24); } this.fade = null; this.draw(); }
  async show(s, T = 700) { const P = []; for (let i = 0; i < s.length - 1; i++) for (let u = 0; u < 1; u += .06) P.push([(s[i][0] + (s[i + 1][0] - s[i][0]) * u) * this.size, (s[i][1] + (s[i + 1][1] - s[i][1]) * u) * this.size]); P.push(s[s.length - 1].map((v) => v * this.size)); const t0 = performance.now(); for (let u = 0; u < 1;) { u = Math.min(1, (performance.now() - t0) / T); this.demo = P.slice(0, Math.max(2, Math.ceil(P.length * u))); this.draw(); await wait(16); } await wait(150); this.demo = null; this.draw(); }
}
setInterval(() => { for (const b of boxes) if (b.dot && !document.hidden) b.draw(); }, 60);
const clear = (b) => { b.S = []; b.tile = null; stack = stack.filter((x) => x !== b); b.draw(); }, undo = () => { const b = stack.pop(); if (b) { b.S.pop(); b.draw(); idle = 0; } };
const msg = (id, more = '') => { const t = $('wMsg'); t.textContent = more || L[id]?.[1] || ''; t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop'); refit(); return id ? voice(id) : null; };
const keys = (...list) => { $('wKeys').replaceChildren(...list.filter(Boolean).map(([t, f, c]) => { const b = el('button', c || '', t); b.onclick = () => { if (busy) return; sfx('tap', { v: .5 }); f(); }; return b; })); refit(); };
/** 칸의 크기: 지우개 단추를 옆에 둘지 아래에 둘지 견줘 더 크게 쓸 수 있는 쪽으로 */
function boxSize(n) { const d = $('wDesk'), p = d.getBoundingClientRect(), side = Math.min((p.width - 180) / n, p.height - 34), below = Math.min((p.width - 40) / n, p.height - 96); d.classList.toggle('side', side > below); return Math.floor(Math.max(110, Math.min(Math.max(side, below), 460))); }
function setBoxes(n) { const s = boxSize(n); $('wBoxes').replaceChildren(); boxes = Array.from({ length: n }, () => new Box(s)); boxes.forEach((b) => $('wBoxes').append(b.c)); stack = []; pen = null; }
/** 단추나 글이 늘어 자리가 바뀌면 칸도 맞춤 */
const refit = () => { if (!panel.on || !boxes.length || pen) return; const s = boxSize(boxes.length); if (Math.abs(s - boxes[0].size) > 3) for (const b of boxes) b.fit(s); }; addEventListener('resize', refit);
$('wUndo').onclick = () => { if (!busy) { sfx('tap', { v: .5 }); undo(); } }; $('wClear').onclick = () => { if (!busy) { sfx('tap', { v: .5 }); boxes.forEach(clear); } };
/** 돌판을 열고 닫음 */
export const panel = { on: false, gen: 0, open() { this.gen++; $('write').hidden = false; this.on = true; document.body.classList.add('writing'); }, close() { this.gen++; $('write').hidden = true; this.on = false; live = null; busy = false; boxes = []; document.body.classList.remove('writing'); hush(); } };
const startOf = (b, j, k) => { const M = H.ALL[j][0], B = H.box(b.S), T = H.box(M.slice(0, k)), sx = T.w > .2 ? B.w / T.w : B.h / T.h, sy = T.h > .2 ? B.h / T.h : B.w / T.w, [x, y] = M[k][0]; return [Math.min(b.size * .95, B.cx + (x - T.cx) * sx), Math.min(b.size * .95, B.cy + (y - T.cy) * sy)]; };
/** 낱자 하나를 획순대로 */
function trace(b, j) {
  __w.letter = j;
  return new Promise((done) => {
    let miss = 0, first = true; const M = shape(alone(j));
    const tip = async (k, why) => { const lead = { dir: 'q4', order: 'q5', merge: 'q6' }[why]; const [ids, text] = howTo(j, k); $('wMsg').textContent = (lead ? L[lead][1] + ' ' : '') + text; voice(lead ? [lead, ...ids] : ids); if (miss >= 2) { busy = true; await b.show(M[k]); busy = false; } if (miss >= 3) b.ghost = M; b.dot = !b.S.length || miss >= 3 ? M[k][0].map((v) => v * b.size) : startOf(b, j, k); b.draw(); };
    tip(0); live = async (x, type) => { if (x !== b) return; const k = b.S.length - 1, s = b.S[k], r = H.step(j, b.S);
      if (r.ok) { sfx('bell-score' + Math.min(8, k + 1), { v: .7 }); if (b.S.length === M.length) { live = null; b.dot = null; note({ kind: '획순', target: j, ok: true, first, by: type, S: [pack(b.S, b.size)] }); done({ miss, first }); } else { miss = 0; tip(k + 1); } }
      else { first = false; miss++; note({ kind: '획순', target: j, ok: false, why: r.why, at: k + 1, by: type, S: [pack(b.S, b.size)] }); b.S.pop(); stack.pop(); busy = true; sfx('cloud', { v: .5 }); await b.melt(s); busy = false; tip(k, r.why); } };
  });
}
const DRILLED = {};
/** 획의 차례가 틀린 낱자 하나를 골라 연습. 같은 낱자는 한 챕터에 두 번까지만 */
async function drill(parts, focus) {
  const bad = parts.filter((p) => H.ALL[p.j] && HOW[p.j] && !H.order(p.j, p.S).ok).map((p) => p.j); if (!bad.length) return null; const j = bad.sort((a, b) => focus.indexOf(b) - focus.indexOf(a)).find((x) => (DRILLED[x] || 0) < 2); if (!j) return null; DRILLED[j] = (DRILLED[j] || 0) + 1; const g = panel.gen, dead = () => panel.gen !== g;      // 모두 끝나서 돌판이 닫혔으면 그만둠
  busy = true; keys(); await msg('q9'); await wait(250); if (dead()) return null; $('wLine').hidden = true; setBoxes(1); const b = boxes[0]; for (const s of shape(alone(j))) { await b.show(s, 520); b.fix.push(s); } await wait(400); if (dead()) return null; b.fix = []; b.draw(); busy = false; await trace(b, j); if (dead()) return null; busy = true; sfx('get'); await msg('q11'); await wait(250); return j;
}
const readAll = (word) => boxes.map((b, i) => H.read(b.S, b.size, word?.[i]));
/** 자음자 글씨와 모음자 글씨를 한 글자 자리에 맞춰 모음(200칸) */
export const merge = (ch, ...inks) => layout(ch).flatMap(([j, x, y, w, h], n) => { const K = inks[n]; if (!K?.length) return []; const b = H.box(K), W = w * 200, T = h * 200, kx = b.w > 14 && W > 8 ? W / b.w : null, ky = b.h > 14 && T > 8 ? T / b.h : null, sx = kx ?? ky ?? 1, sy = ky ?? kx ?? 1, cx = (x + w / 2) * 200, cy = (y + h / 2) * 200; return K.map((s) => s.map(([p, q]) => [cx + (p - b.cx) * sx, cy + (q - b.cy) * sy])); });
/** 치즈가 대신 쓴 낱자(200칸) */
export const cheeseInk = (j) => shape(alone(j)).map((s) => { const o = []; for (let i = 0; i < s.length - 1; i++) for (let u = 0; u < 1; u += .2) o.push([(s[i][0] + (s[i + 1][0] - s[i][0]) * u) * 200 + Math.sin(i * 9 + u * 7) * 2, (s[i][1] + (s[i + 1][1] - s[i][1]) * u) * 200 + Math.cos(i * 5 + u * 6) * 2]); o.push(s[s.length - 1].map((v) => v * 200)); return o; });
const HARD = { 바: '비버파', 다: '더디라', 배: '베바매', 가: '거개카', 요: '여오유', 나: '너니마', 무: '모누부', 노: '누도모', 모: '무노보', 자: '저차사', 지: '자치시', 치: '지키차', 마: '머미바' };
/**
 * 낱말 쓰기. o = {n 칸 수, targets 맞는 낱말들(없으면 자유롭게), help {낱말: 소리 이름}, title 위에 보일 글, pic 그림들, line 받아쓰기 문장(□ 가 빈칸, · 는 아직 안 나온 말),
 *   halt 모두 끝나서 그만두라는 신호, small 덤으로 쓰는 것(획순 연습 없음),
 *   lead 처음 들려줄 소리, hear [[글, 소리]…] 받아쓰기 듣는 빠르기, focus 획순을 볼 낱자, wrong(읽은 글, 몇 번째) → 소리 이름, odd(읽은 글) → 그 물건이 맷돌에 있으면 참, stop 그만두기 단추 글}
 * → {word, S 글씨, tries} 또는 {odd: 쓴 낱말} 또는 {stop: true}
 */
export async function writeWord(o) {
  panel.open(); const T = o.targets, free = !T, n = o.n || T[0].length; let tries = 0, lv = 0, over = null, rest = performance.now(), nudged = 0; const end = new Promise((r) => { over = r; });
  $('wTitle').textContent = o.title || ''; $('wPic').replaceChildren(...(o.pic || []).map((p) => { const i = new Image(); i.src = `img/w-${PIC[p]}.webp`; i.alt = ''; i.dataset.w = p; return i; })); const ln = $('wLine'); ln.hidden = !o.line; if (o.line) { ln.replaceChildren(...[...o.line].map((c) => (c === '□' ? el('i') : c === '·' ? el('u', '', '·') : el('span', '', c)))); }
  let hearId = o.lead; const hear = (id) => { hearId = id; $('wSay').hidden = !id; $('wSay').onclick = () => { if (!busy) { rest = performance.now(); voice(hearId, true); } }; }; hear(o.lead);
  $('wHear').hidden = !o.hear; $('wHear').replaceChildren(...(o.hear ? [el('span', '', '문장 듣기'), ...o.hear.map(([t, id]) => { const b = el('button', '', t); b.onclick = () => { if (busy) return; rest = performance.now(); note({ kind: '듣기', what: t }); voice(id, true); }; return b; })] : [])); $('wTools').hidden = false; setBoxes(n); busy = false; if (o.lead) voice(o.lead, true); $('wMsg').textContent = o.lead ? '다시 듣고 싶으면 단추를 눌러요.' : L.q1[1];
  const main = (x = []) => keys(!free && (tries + lv + nudged > 0 || o.easy) ? ['도와줘', help, nudged && !lv ? 'hey' : ''] : null, ...x, ['다 썼어요', check, 'go'], o.stop ? [o.stop, () => over({ stop: true }), 'quiet'] : null); main();
  // 막혔을 때: 15초는 그냥 둠 → '도와줘'가 반짝 → 30초가 넘으면 낱말을 한 번 더 들려줌(획을 쓰거나 단추를 누르면 처음부터)
  const HELP = setInterval(() => { if (free || busy || live || !panel.on || document.hidden) return; if (pen) { rest = performance.now(); return; } if (idle > rest) rest = idle; const t = performance.now() - rest; if (t > 15000 && !nudged) { nudged = 1; main(); } if (t > 31000) { rest = performance.now() - 6000; note({ kind: '막힘', where: '쓰기 ' + T[0] }); const id = o.lead || o.help?.[T[0]]; if (id && T.length === 1) { hear(hearId || id); voice(id, true); } } }, 400);
  function help() { lv++; rest = performance.now(); note({ kind: '도움', target: T[0], lv }); const w = T[0]; if (o.help?.[w]) { hear(hearId || o.help[w]); voice(o.help[w]); } else if (hearId) voice(hearId); if (lv === 2) boxes.forEach((b, i) => { b.ghost = shape(layout(w[i])[0]); b.draw(); }); if (lv >= 3) { boxes.forEach((b, i) => { b.ghost = layout(w[i]).flatMap(shape); b.draw(); }); msg('q8'); } main(tries > 3 ? [['글자 돌 고르기', tiles]] : []); }
  /** 글씨를 계속 못 읽을 때: 글자 돌을 골라 넣기 */
  function tiles() { const w = T[0], pool = [...new Set([...w, ...[...w].flatMap((c) => [...(HARD[c] || '')])])].sort(() => Math.random() - .5); boxes.forEach((b) => { clear(b); b.ghost = []; b.draw(); }); let at = 0; keys(...pool.map((c) => [c, () => { if (c === w[at]) { boxes[at].tile = c; boxes[at].draw(); sfx('bell-score' + (at + 1)); if (++at === w.length) { note({ kind: '글자 돌', target: w, ok: true }); done(w, []); } } else { sfx('cloud', { v: .5 }); note({ kind: '글자 돌', target: w, read: c, ok: false }); } }, 'tile'])); }
  /** 다 맞게 썼으면 잠깐 멈췄을 때 저절로 알아봄 */
  const auto = setInterval(() => { if (free || busy || pen || live || !idle || performance.now() - idle < 950 || !panel.on || boxes.some((b) => !b.S.length)) return; idle = 0; for (const w of T) { const R = readAll(w); if (R.every((r, i) => r.ch === w[i] && r.d < .15)) { accept(w, R); return; } } }, 160);
  async function check() {
    if (boxes.every((b) => !b.S.length) || (!free && boxes.some((b) => !b.S.length))) { msg('q7'); return; } busy = true; await wait(30); for (const w of T || []) { const R = readAll(w); if (R.every((r, i) => r.ch === w[i])) { busy = false; return accept(w, R); } }
    const used = boxes.filter((b) => b.S.length), R = used.map((b) => H.read(b.S, b.size)), txt = R.map((r) => r.ch || '?').join(''); busy = false; rest = performance.now(); if (!free && !txt.includes('?') && o.odd?.(txt)) { note({ kind: '쓰기', target: T[0], read: txt, ok: false, odd: true, by: used[0].type, S: used.map((b) => pack(b.S, b.size)) }); over({ odd: txt }); return; } const last = note({ kind: free ? '자유' : '쓰기', target: T?.[0] || '', read: txt, ok: false, d: R.map((r) => +r.d.toFixed(3)), by: used[0].type, S: used.map((b) => pack(b.S, b.size)) }); tries++;
    if (txt.includes('?')) { sfx('cloud', { v: .5 }); msg('q2'); used.forEach((b, i) => { if (!R[i].ch) clear(b); }); return main(tries > 3 && !free ? [['글자 돌 고르기', tiles]] : []); }
    if (free) { last.ok = true; return accept(txt, R, true); }
    const w = T.reduce((a, c) => ([...c].filter((x, i) => x === txt[i]).length > [...a].filter((x, i) => x === txt[i]).length ? c : a), T[0]); sfx('cloud', { v: .5 }); const v = o.wrong?.(txt, tries); $('wMsg').textContent = `맷돌이 ‘${txt}’로 읽었어요.` + (v ? ` ${L[v][1]}` : ''); if (!hearId && o.help?.[w]) hear(o.help[w]); voice(v || 'd8'); if (!v) $('wMsg').textContent += ' ' + L.d8[1]; refit(); boxes.forEach((b, i) => { if (txt[i] !== w[i]) { clear(b); if (tries >= 3) { b.ghost = layout(w[i]).flatMap(shape); b.draw(); } } });
    main([['나는 그렇게 안 썼어요', () => { last.mis = true; tries--; $('wMsg').textContent = '미안해요! 잘못 읽었나 봐요. 다시 써 줄래요?'; main(); }], tries > 3 ? ['글자 돌 고르기', tiles] : null].filter(Boolean));
  }
  async function accept(w, R, isFree) { live = null; busy = true; idle = 0; clearInterval(auto); const Sx = boxes.filter((b) => b.S.length).map((b) => pack(b.S, b.size)), parts = R.flatMap((r) => r.parts || []), bad = parts.filter((p) => H.ALL[p.j] && !H.order(p.j, p.S).ok).map((p) => p.j); if (!isFree) note({ kind: '쓰기', target: w, read: w, ok: true, first: !tries && !lv, order: bad, by: boxes[0].type, S: Sx }); keys(); boxes.forEach((b, i) => { b.ghost = []; b.lit = true; b.draw(); setTimeout(() => sfx('bell-score' + (i + 1), { v: .7 }), i * 130); }); await wait(520 + boxes.length * 120); if (!isFree && parts.length && !o.halt?.aborted) await drill(parts, o.focus || 'ㅂㅁㄴ'); done(w, Sx); }
  function done(w, Sx) { over({ word: w, S: Sx, tries, help: lv }); }
  o.halt?.addEventListener('abort', () => over({ stop: true, halt: true })); if (o.halt?.aborted) over({ stop: true, halt: true });
  const r = await end; clearInterval(auto); clearInterval(HELP); panel.close(); if (!free && r.word && r.S.length && !S.words[r.word]) S.words[r.word] = r.S; return r;
}
/**
 * 낱자 하나만 쓰기(글자를 셋이 나누어 만들 때). o = {j 써야 하는 낱자, kind 'c'|'v', title, ask 처음 글, pic 도움으로 보여 줄 그림, say 도움으로 들려줄 낱말, open 그림을 처음부터 보일지, icon 물어볼 친구 표시(svg), halt}
 * → {S 글씨 [획들], tries} 또는 {stop}
 */
export async function writePiece(o) {
  panel.open(); let over = null, tries = 0, lv = 0, nudged = 0, rest = performance.now(); const end = new Promise((r) => { over = r; }), pic = () => { const i = new Image(); i.src = `img/w-${PIC[o.pic]}.webp`; i.alt = ''; i.dataset.w = o.pic; $('wPic').replaceChildren(i); }; $('wTitle').textContent = o.title; $('wLine').hidden = $('wHear').hidden = true; $('wTools').hidden = false; __w.piece = o.j;
  const hear = (v) => { $('wSay').hidden = !v; $('wSay').onclick = () => { if (!busy) { rest = performance.now(); voice(o.say, true); } }; }; hear(o.open); if (o.open) { pic(); if (!o.quiet) voice(o.say, true); } else { $('wPic').innerHTML = o.icon || ''; } setBoxes(1); busy = false; const b = boxes[0]; $('wMsg').textContent = o.ask;
  const main = (x = []) => keys(tries + lv + nudged > 0 ? ['도와줘', help, nudged && !lv ? 'hey' : ''] : null, ...x, ['다 썼어요', check, 'go']); main();
  function help() { lv++; rest = performance.now(); note({ kind: '도움', target: o.j, lv }); if (lv === 1) { pic(); hear(true); voice(o.say, true); $('wMsg').textContent = '이 그림의 낱말에서 필요한 낱자를 써요.'; } else { b.ghost = shape(alone(o.j)); if (lv === 2) b.ghost = b.ghost.slice(0, 1); else msg('q18'); b.draw(); } main(); }
  const HELP = setInterval(() => { if (busy || live || !panel.on || document.hidden) return; if (pen) { rest = performance.now(); return; } if (idle > rest) rest = idle; const t = performance.now() - rest; if (t > 15000 && !nudged) { nudged = 1; main(); } if (t > 31000) { rest = performance.now() - 6000; note({ kind: '막힘', where: '쓰기 ' + o.j }); voice(o.open ? o.say : 'h15'); } }, 400);
  const good = (d) => { const r = H.one(b.S, b.size, o.kind, o.j); return r.j === o.j && r.d < d ? r : null; }, auto = setInterval(() => { if (busy || pen || live || !idle || performance.now() - idle < 1000 || !panel.on || !b.S.length) return; idle = 0; if (b.S.length >= H.ALL[o.j][0].length && good(.13)) accept(); }, 160);
  async function check() { if (!b.S.length) { msg('q7'); return; } busy = true; await wait(30); const r = H.one(b.S, b.size, o.kind, o.j); busy = false; rest = performance.now(); if (r.j === o.j) return accept(); tries++; const last = note({ kind: '낱자', target: o.j, read: r.j || '?', ok: false, by: b.type, S: [pack(b.S, b.size)] }); sfx('cloud', { v: .5 }); if (!r.j) msg('q2'); else { voice(o.open ? 'q19' : 'h15'); $('wMsg').textContent = `맷돌이 ‘${r.j}’로 읽었어요. ` + (o.open ? L.q19[1] : L.h15[1]); refit(); } clear(b); if (tries >= 3) { b.ghost = shape(alone(o.j)); b.draw(); } main(r.j ? [['나는 그렇게 안 썼어요', () => { last.mis = true; tries--; $('wMsg').textContent = '미안해요! 잘못 읽었나 봐요. 다시 써 줄래요?'; main(); }]] : []); }
  async function accept() { live = null; busy = true; idle = 0; clearInterval(auto); const ink = pack(b.S, b.size), bad = !H.order(o.j, b.S).ok; note({ kind: '낱자', target: o.j, read: o.j, ok: true, first: !tries && !lv, order: bad ? [o.j] : [], by: b.type, S: [ink] }); keys(); b.ghost = []; b.lit = true; b.draw(); sfx('bell-score3', { v: .7 }); await wait(520); const parts = [{ j: o.j, S: b.S }]; if (!o.halt?.aborted) await drill(parts, o.j); over({ S: ink, tries }); }
  const stop = () => over({ stop: true, halt: true }); o.halt?.addEventListener('abort', stop); if (o.halt?.aborted) stop(); const r = await end; clearInterval(auto); clearInterval(HELP); o.halt?.removeEventListener('abort', stop); __w.piece = null; panel.close(); return r;
}
/** 저장해 둔 아이 글씨를 그림으로 */
export function inkCanvas(words, size = 96, col = '#3b2a22', bg = null) { const c = el('canvas'), g = c.getContext('2d'); c.width = size * words.length; c.height = size; if (bg) { g.fillStyle = bg; g.fillRect(0, 0, c.width, size); } g.strokeStyle = col; g.lineWidth = size * .07; g.lineCap = g.lineJoin = 'round'; words.forEach((W, k) => W.forEach((s) => { g.beginPath(); s.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](k * size + x / 200 * size, y / 200 * size)); g.stroke(); })); return c; }
export const __w = { letter: null, piece: null, get boxes() { return boxes; }, get busy() { return busy; }, shape, layout, alone, get live() { return !!live; } };
