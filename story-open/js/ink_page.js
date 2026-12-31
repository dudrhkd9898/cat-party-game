// 선생님 화면의 '글씨 모음'. 저장(vault.js)의 푼 기록에 들어 있는 글씨(획의 점)를 아이마다 이야기 차례대로 모아 A4 쪽으로 그림
//  · 보기, 인쇄, PDF, 그림이 모두 같은 쪽 그림을 씀(draw 하나). 길이는 모두 mm
//  · 처음에는 바르게 쓴 글씨를 낱말마다 하나씩(가장 나중 것). 틀린 글씨와 여러 번 쓴 것은 켜야 나옴: 그냥 뽑아서 아이에게 나눠 줘도 되게
import { V, kidList, watch } from './vault.js';
import { story, spotOf } from './book.js';
import { inkIn } from './store.js';
import { leafCanvas } from './leaf.js';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, btn = (t, f, c = '') => { const b = el('button', c, t); b.onclick = () => f(b); return b; };
const CAT = { 치즈: 'orange', 삼색이: 'calico', 까망이: 'hood', 회색이: 'fold_gray', 크림이: 'fold_cream', 하양이: 'fold_white', 모래: 'sand', 턱시도: 'tux', 섬지기: 'manul' };
const SPAN = [['오늘', 0], ['일주일', 7], ['모든 날', 9999]], DAY = 864e5, from = () => (S.span === 9999 ? 0 : new Date().setHours(0, 0, 0, 0) - S.span * DAY);
const S = { who: null, span: 9999, bad: false, every: false, busy: false };
/** 이 아이의 글씨부터 보임 */
export const open = (id) => { S.who = id || S.who; };
let last = ''; export const sigOf = () => (S.busy ? last : (last = ['ink', S.who, S.span, S.bad, S.every].join('|')));      // 파일을 만드는 동안에는 화면을 새로 그리지 않게 앞의 것을 그대로
const inked = (id) => (V.notes[id] || []).filter((o) => (o.s || (o.kind === '글쓰기' && o.pg)) && o.t >= from()), date = (t) => { const d = new Date(t); return `${d.getMonth() + 1}월 ${d.getDate()}일`; }, year = (t) => new Date(t).getFullYear();

// ───────── 모으기 ─────────
/** 이야기마다 { ch, title, pic, t0, t1, words [{ W 글씨, name 아래에 적을 말, bad 읽힌 글자 }], leaves [{ pg, dr, name }] } */
export function collect(id) {
  const T = {}; for (const o of [...inked(id)].sort((a, b) => a.t - b.t)) {
    const b = story(o.ch); if (!b) continue; const q = T[o.ch] ??= { ch: o.ch, title: b.title, pic: b.pic, t0: o.t, t1: o.t, w: new Map(), leaves: [], n: 0 }; q.t1 = o.t; const at = b.P.findIndex((p) => p[0] === spotOf(o.ch, o.st)), key = (at < 0 ? 99 : at) * 1e5;
    if (o.pg) { q.leaves.push({ pg: o.pg, dr: o.dr, name: o.target || '직접 쓴 글' }); continue; }
    const W = inkIn(o.s).filter((x) => x.length); if (!W.length) continue; const name = (o.ok ? o.read || o.target : o.target || o.read) || ''; if (o.ok) { const k = S.every ? 'ok' + q.n : 'ok|' + name, was = q.w.get(k); q.w.set(k, { W, name, i: was?.i ?? key + q.n }); q.n++; }
    else if (S.bad && name) { const k = S.every ? 'no' + q.n : `no|${name}|${o.read}`; q.w.set(k, { W, name, bad: String(o.read || '?'), i: q.w.get(k)?.i ?? key + q.n }); q.n++; }
  }
  return Object.values(T).sort((a, b) => a.ch - b.ch).map((q) => ({ ...q, words: [...q.w.values()].sort((a, b) => a.i - b.i) })).filter((q) => q.words.length || q.leaves.length);
}

// ───────── 쪽 나누기 ─────────
const PW = 210, PH = 297, MX = 15, TOP = 15, END = 280, IN = PW - MX * 2, C = 15.4, GAP = 5.4, LAB = 5.6, BIG = 114, MIN = 76;
/** 한 아이의 쪽들. 쪽 = 그릴 것들의 목록 */
export function pagesOf(id) {
  const k = V.kids[id], L = collect(id), P = []; if (!k || !L.length) return P; let g = null, y = 0; const page = () => { g = []; P.push({ ops: g, nick: k.nick }); y = TOP; };
  page(); const nw = L.reduce((a, q) => a + q.words.filter((w) => !w.bad).length, 0), nl = L.reduce((a, q) => a + q.leaves.length, 0), a = Math.min(...L.map((q) => q.t0)), b = Math.max(...L.map((q) => q.t1));
  g.push({ k: 'head', x: MX, y, w: IN, h: 34, cat: CAT[k.cat], title: `${k.nick}의 글씨 모음`, sub: `${year(a)}년 ${date(a)}${date(a) === date(b) && year(a) === year(b) ? '' : ` ~ ${year(a) === year(b) ? '' : year(b) + '년 '}${date(b)}`}`, sub2: [nw && `낱말 ${nw}개`, nl && `글과 그림 ${nl}장`].filter(Boolean).join(' · ') }); y += 34 + 9;
  for (const q of L) {
    // 낱말들을 줄로, 글과 그림은 둘씩
    const rows = []; let r = null, x = 0; for (const w of q.words) { const c = Math.min(C, IN / w.W.length), n = c * w.W.length; if (!r || x + n > IN + .01) { r = { k: 'words', h: C + LAB + 3, L: [] }; rows.push(r); x = 0; } r.L.push({ ...w, x, c }); x += n + GAP; }
    for (let i = 0; i < q.leaves.length; i += 2) { const D = q.leaves.slice(i, i + 2), one = D.length < 2, w = one ? BIG : (IN - 8) / 2, r = Math.max(...D.map((d) => (d.dr ? 900 : 620) / 800)); rows.push({ k: 'leaves', w, r, one, h: w * r + 10, L: D }); }
    if (y + 21 + (rows[0].one ? MIN * rows[0].r + 10 : rows[0].h) > END) page(); g.push({ k: 'story', x: MX, y, q, n: q.ch === 16 ? '' : q.ch + '. ' }); y += 21; for (const o of rows) { if (o.one && y + o.h > END && END - y - 10 >= MIN * o.r) { o.w = (END - y - 10) / o.r; o.h = END - y; } if (y + o.h > END) { page(); g.push({ k: 'more', x: MX, y, t: `${q.ch === 16 ? '' : q.ch + '. '}${q.title} (이어서)` }); y += 9; } g.push({ ...o, x: o.one ? MX + (IN - o.w) / 2 : MX, y }); y += o.h; } y += 5;
  }
  P.forEach((p, i) => { p.i = i + 1; p.of = P.length; }); return P;
}

// ───────── 그리기 ─────────
const IMG = {}, load = (n) => (IMG[n] ??= new Promise((r) => { const i = new Image(); i.onload = () => r((IMG[n] = i)); i.onerror = () => r((IMG[n] = null)); i.src = `img/${n}.webp`; }));
/** 쪽에 쓰는 그림과 글꼴을 모두 받아 둠 */
const ready = (P) => Promise.all([document.fonts?.load('20px Jua', '가').catch(() => {}), ...P.flatMap((p) => p.ops).map((o) => (o.k === 'head' && o.cat ? load('cat-' + o.cat) : o.k === 'story' ? load(o.q.pic) : null))]);
const FONT = '"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
/** 획 하나를 부드러운 선으로(점과 점의 가운데를 지나는 곡선) */
function stroke(g, s, X, Y) { if (!s.length) return; g.beginPath(); g.moveTo(X(s[0][0]), Y(s[0][1])); if (s.length < 3) { const e = s.at(-1); g.lineTo(X(e[0]) + .01, Y(e[1])); } else { for (let i = 1; i < s.length - 1; i++) g.quadraticCurveTo(X(s[i][0]), Y(s[i][1]), (X(s[i][0]) + X(s[i + 1][0])) / 2, (Y(s[i][1]) + Y(s[i + 1][1])) / 2); const e = s.at(-1); g.lineTo(X(e[0]), Y(e[1])); } g.stroke(); }
const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
/** 쪽 하나를 캔버스에. k = 1mm 가 몇 점인지 */
function draw(c, p, k) {
  c.width = Math.round(PW * k); c.height = Math.round(PH * k); const g = c.getContext('2d'); g.scale(k, k); g.fillStyle = '#fff'; g.fillRect(0, 0, PW, PH); g.lineCap = g.lineJoin = 'round'; g.textBaseline = 'alphabetic'; g.imageSmoothingQuality = 'high'; const text = (t, x, y, s, col, f = 'Jua,sans-serif', al = 'left') => { g.font = `${s}px ${f}`; g.fillStyle = col; g.textAlign = al; g.fillText(t, x, y); };
  const pic = (im, x, y, w, h, r) => { if (!(im instanceof Image)) return; g.save(); box(g, x, y, w, h, r); g.clip(); const s = Math.max(w / im.width, h / im.height); g.drawImage(im, x + (w - im.width * s) / 2, y + (h - im.height * s) / 2, im.width * s, im.height * s); g.restore(); };
  for (const o of p.ops) {
    if (o.k === 'head') { g.fillStyle = '#fff2d2'; box(g, o.x, o.y, o.w, o.h, 7); g.fill(); const im = IMG['cat-' + o.cat]; let x = o.x + 9; if (im instanceof Image) { const h = 31, w = im.width / im.height * h; g.drawImage(im, o.x + 6, o.y + o.h - h, w, h); x = o.x + 6 + w + 6; } let s = 11; g.font = `${s}px Jua,sans-serif`; while (g.measureText(o.title).width > o.x + o.w - 6 - x && s > 5) g.font = `${s -= .5}px Jua,sans-serif`; text(o.title, x, o.y + 16.5, s, '#4a3340'); text(`${o.sub}   ${o.sub2}`, x, o.y + 25.5, 4.4, '#8a6b52', FONT); }
    else if (o.k === 'story') { pic(IMG[o.q.pic], o.x, o.y, 16, 16, 3.5); text(o.n + o.q.title, o.x + 20, o.y + 9.2, 6.6, '#4a3340'); text(date(o.q.t0) === date(o.q.t1) ? date(o.q.t0) : `${date(o.q.t0)} ~ ${date(o.q.t1)}`, o.x + 20, o.y + 14.6, 3.7, '#8a7585', FONT); }
    else if (o.k === 'more') text(o.t, o.x, o.y + 4.4, 4.4, '#8a7585');
    else if (o.k === 'words') for (const w of o.L) {
      const x = o.x + w.x, y = o.y + (C - w.c) / 2, c = w.c, n = w.W.length; g.strokeStyle = w.bad ? '#f0d3cd' : '#eadfce'; g.lineWidth = .22; g.setLineDash([.9, .9]); g.beginPath(); for (let i = 0; i < n; i++) { g.moveTo(x + (i + .5) * c, y + .6); g.lineTo(x + (i + .5) * c, y + c - .6); } g.moveTo(x + .6, y + c / 2); g.lineTo(x + n * c - .6, y + c / 2); g.stroke(); g.setLineDash([]); g.strokeStyle = w.bad ? '#dda39a' : '#cdb99b'; g.lineWidth = .35; box(g, x, y, n * c, c, 1.6); g.stroke(); g.beginPath(); for (let i = 1; i < n; i++) { g.moveTo(x + i * c, y); g.lineTo(x + i * c, y + c); } g.stroke();
      g.strokeStyle = '#2e2229'; g.lineWidth = c * .066; w.W.forEach((B, i) => B.forEach((s) => stroke(g, s, (v) => x + (i + v / 200) * c, (v) => y + v / 200 * c))); if (w.bad) { const m = `${w.name} → ${w.bad.includes('?') ? '못 읽음' : w.bad}`; let z = 3.6; g.font = `${z}px ${FONT}`; while (g.measureText(m).width > n * c + GAP - 1 && z > 2.2) g.font = `${z -= .2}px ${FONT}`; text(m, x + n * c / 2, y + c + 4.4, z, '#b4493e', FONT, 'center'); } else text(w.name, x + n * c / 2, y + c + 4.4, 3.6, '#8a7585', FONT, 'center');
    } else if (o.k === 'leaves') o.L.forEach((d, i) => { const x = o.x + i * (o.w + 8), h = o.w * (d.dr ? 900 : 620) / 800, m = leafCanvas(d.pg, d.dr, Math.min(1400, Math.round(o.w * k * 1.2))); g.save(); box(g, x, o.y, o.w, h, 3); g.clip(); g.drawImage(m, x, o.y, o.w, h); g.restore(); g.strokeStyle = '#cdb99b'; g.lineWidth = .35; box(g, x, o.y, o.w, h, 3); g.stroke(); let z = 3.8; g.font = `${z}px ${FONT}`; while (g.measureText(d.name).width > o.w && z > 2.4) g.font = `${z -= .2}px ${FONT}`; text(d.name, x + o.w / 2, o.y + h + 5, z, '#8a7585', FONT, 'center'); });
  }
  text(`${p.nick}   ${p.i} / ${p.of}`, PW / 2, 289.5, 3.6, '#a08f9b', FONT, 'center'); return c;
}

// ───────── 파일로 ─────────
const blobOf = (c, type, q) => new Promise((r) => c.toBlob(r, type, q)), wait = (t) => new Promise((r) => setTimeout(r, t));
/** 쪽마다 그림 파일을 만듦(한 번에 하나씩: 폰에서도 자리가 모자라지 않게). DPI 170 */
async function shots(P, type, q, tell) { await ready(P); const c = document.createElement('canvas'), out = []; for (const p of P) { draw(c, p, 170 / 25.4); out.push(await blobOf(c, type, q)); tell(out.length); await wait(0); } c.width = c.height = 1; return out; }
/** 쪽 그림(JPEG)들을 PDF 하나로 */
export async function pdfOf(L, w, h) {
  const E = new TextEncoder(), B = [], at = []; let n = 0; const put = (x) => { const u = typeof x === 'string' ? E.encode(x) : x; B.push(u); n += u.length; }, obj = (i, ...x) => { at[i] = n; put(`${i} 0 obj\n`); x.forEach(put); put('\nendobj\n'); }, pg = L.map((_, i) => 3 + i * 3);
  put('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${L.length}/Kids[${pg.map((i) => i + ' 0 R').join(' ')}]>>`);
  for (let i = 0; i < L.length; i++) { const a = pg[i], d = new Uint8Array(await L[i].arrayBuffer()), s = 'q 595.28 0 0 841.89 0 0 cm /I Do Q'; obj(a, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ${a + 2} 0 R>>>>/Contents ${a + 1} 0 R>>`); obj(a + 1, `<</Length ${s.length}>>\nstream\n${s}\nendstream`); obj(a + 2, `<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${d.length}>>\nstream\n`, d, '\nendstream'); }
  const x = n, m = at.length; put(`xref\n0 ${m}\n0000000000 65535 f \n${at.slice(1).map((v) => String(v).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${m}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF\n`); return new Blob(B, { type: 'application/pdf' });
}
const save = (b, name) => { const a = el('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
const clean = (t) => t.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || '글씨';

// ───────── 화면 ─────────
let off = null, eye = null;
/** 인쇄하려고 만든 쪽 그림을 치움. 폰에서는 인쇄 창이 뜬 뒤에도 쪽을 다시 그려서, 인쇄가 끝났다는 알림이 아니라 이 화면이 바뀔 때 치움 */
let tidy = () => {};
export function inkPage(back, paint) {
  off?.(); eye?.disconnect(); tidy(); const K = kidList(), M = el('div', 'one inkp'); if (S.who !== '*' && !K.some((k) => k.id === S.who)) S.who = K[0]?.id || null; const ids = S.who === '*' ? K.map((k) => k.id) : S.who ? [S.who] : [], P = ids.flatMap(pagesOf), label = S.who === '*' ? '우리 반' : V.kids[S.who]?.nick || '';
  const bar = (...x) => { const b = el('div', 'bar no-print'); b.append(...x.filter(Boolean)); return b; }, chip = (t, on, f) => btn(t, () => { if (S.busy) return; f(); paint(); }, on ? 'on' : ''), say = el('p', 'note no-print');
  M.append(bar(btn('뒤로', () => { if (!S.busy) { tidy(); off?.(); eye?.disconnect(); back(); } }), ...K.map((k) => chip(k.nick, S.who === k.id, () => { S.who = k.id; })), K.length > 1 && chip('아이 모두', S.who === '*', () => { S.who = '*'; })));
  M.append(bar(...SPAN.map(([t, d]) => chip(t, S.span === d, () => { S.span = d; })), chip('틀린 글씨도', S.bad, () => { S.bad = !S.bad; }), chip('여러 번 쓴 것도', S.every, () => { S.every = !S.every; })));
  if (!P.length) { const c = el('section', 'card'); c.append(el('h2', '', '글씨 모음'), el('p', '', !K.length ? '아직 별명을 만든 아이가 없어요.' : S.span === 9999 ? '아직 모인 글씨가 없어요. 아이가 별명으로 들어와 낱말을 쓰면 여기에 모여요.' : '이때 쓴 글씨가 없어요. 위에서 ‘모든 날’을 눌러 보세요.')); M.append(c); return M; }
  const n0 = ids.reduce((a, i) => a + inked(i).length, 0), idle = `모두 ${P.length}쪽이에요. 보이는 그대로 인쇄되고 파일로 받아져요.${S.bad ? ' 빨간 칸은 틀린 글씨예요.' : ''}`; say.textContent = idle;
  /** 만드는 동안에는 다른 것을 못 누르게 하고, 몇 쪽째인지 알려 줌 */
  const work = (t, f) => async () => { if (S.busy) return; S.busy = true; M.classList.add('busy'); const tell = (i) => { say.textContent = `${t} ${i} / ${P.length}쪽`; }; tell(0); try { say.textContent = (await f(tell)) || idle; } catch (e) { say.textContent = '만들지 못했어요. 한 번 더 눌러 주세요.'; console.warn('ink', e); } S.busy = false; M.classList.remove('busy'); };
  M.append(bar(btn('인쇄하기', work('인쇄할 쪽을 만드는 중이에요.', async (tell) => { tidy(); const L = await shots(P, 'image/jpeg', .92, tell), box_ = el('div', 'pgs'), U = L.map((b) => URL.createObjectURL(b)); box_.append(...U.map((u) => { const i = new Image(); i.src = u; i.alt = ''; return i; })); document.body.append(box_); document.body.classList.add('inkprint'); tidy = () => { tidy = () => {}; document.body.classList.remove('inkprint'); box_.remove(); U.forEach((u) => URL.revokeObjectURL(u)); }; await Promise.all([...box_.children].map((i) => i.decode().catch(() => {}))); print(); }), 'go'),
    btn('PDF로 받기', work('PDF를 만드는 중이에요.', async (tell) => { const L = await shots(P, 'image/jpeg', .92, tell); const n = `${clean(label)} 글씨 모음.pdf`; save(await pdfOf(L, Math.round(PW * 170 / 25.4), Math.round(PH * 170 / 25.4)), n); return `‘${n}’ 파일로 받았어요.`; })),
    btn('그림으로 받기', work('그림을 만드는 중이에요.', async (tell) => { const L = await shots(P, 'image/png', undefined, tell); for (let i = 0; i < L.length; i++) { save(L[i], `${clean(P[i].nick)} 글씨 모음 ${P[i].i}.png`); await wait(450); } return `그림 ${L.length}장을 받았어요.${L.length > 1 ? ' 여러 파일을 받아도 되는지 물으면 ‘허용’을 눌러 주세요.' : ''}`; }))), say);
  M.append(el('p', 'askprint', '글씨 모음은 화면 위의 ‘인쇄하기’ 단추로 인쇄해 주세요.')); const fresh = el('p', 'note no-print'); fresh.hidden = true; M.append(fresh); off = watch((t) => { if (t !== 'note' && t !== 'file' && t !== 've') return; const n = ids.reduce((a, i) => a + inked(i).length, 0) - n0; if (n > 0 && !S.busy) { fresh.hidden = false; fresh.replaceChildren(btn(`새 글씨 ${n}개가 왔어요. 눌러서 다시 보기`, () => paint(), 'quiet')); } });
  // 쪽은 보일 때만 그리고, 멀어지면 비움
  const list = el('div', 'sheets no-print'); eye = new IntersectionObserver((E) => { for (const e of E) { const c = e.target, i = +c.dataset.i; if (e.isIntersecting && !c.on) { c.on = true; const k = Math.min(1100, Math.max(500, c.clientWidth * Math.min(2.5, devicePixelRatio || 1))) / PW; ready([P[i]]).then(() => { if (c.on) draw(c, P[i], k); }); } else if (!e.isIntersecting && c.on) { c.on = false; c.width = c.height = 1; } } }, { rootMargin: '900px 0px' });
  P.forEach((p, i) => { const c = el('canvas'); c.width = c.height = 1; c.dataset.i = i; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${p.nick}의 글씨 모음 ${p.i}쪽`); list.append(c); eye.observe(c); }); M.append(list); return M;
}
