// 시작: 불러오기 → (TV) 네모 그림을 보여 주고 패드를 기다림 / (패드) 고양이 고르기 → 다 같이 이야기. 메뉴와 선생님 기록도 여기
import { G, setup, run, get, shot, frame, view, quality } from './stage.js';
import { loadHalf, KIND } from './actors.js';
import { loadSound, sfx, music, option, voice, hush, wake, soundOn, solo as onlyMe } from './sound.js';
import { S, save, note } from './store.js';
import { el, talkState } from './talk.js';
import { inkCanvas } from './write.js';
import { join, me, X, on, peers, others, online, lead, relead, beat, status, cast, ROOM, tab } from './net.js';
import { TV, tvOn, my, mark, SHAPE, kids, live, present, watchCard, call } from './co.js';
import { guide } from './guide.js';
/** 챕터: 표 X 의 'ch' 에 적힌 것(없으면 1). 불러온 뒤 다른 챕터로 바뀌면 화면을 새로 엶 */
const BOOK = [null, { n: 1, title: '떠내려온 뗏목', load: () => import('./story.js') }, { n: 2, title: '곰이 나왔다', load: () => Promise.all([import('./story2.js'), import('./glade.js')]).then(([a, b]) => ({ ...a, place: b.GLADE })) }];
let CH = 1, opening, arrange, play, SCENES, fade, seatCat, setAgain; 
const $ = (i) => document.getElementById(i), Q = new URLSearchParams(location.search), now = () => performance.now();
/** 지금 챕터. 아직 표를 못 받은 패드는 네모 그림의 주소(&c=)에 적힌 것을 믿음 */
const chapterNow = () => (BOOK[X.get('ch')] ? X.get('ch') : BOOK[Q.get('c')] ? +Q.get('c') : 1);
const CATS = ['삼색이', '까망이', '회색이', '크림이', '하양이', '모래', '턱시도'];
/** 이 기기가 TV 인지 패드인지: 네모 그림(?r=)으로 들어오면 패드, 그냥 열면 TV */
const ROLE = Q.has('tv') ? 'tv' : Q.has('r') || Q.has('pad') || Q.has('fps') ? 'pad' : 'tv';

// ───────── 불러오기 ─────────
let had = 0; const NEED = 8, step = (p) => p.then((v) => { had++; $('loadBar').firstElementChild.style.width = Math.min(100, had / NEED * 100) + '%'; return v; });
function fail(e) { console.error(e); const q = $('loadErr'); $('load').classList.remove('off'); $('load').hidden = false; q.hidden = false; q.textContent = /webgl/i.test(String(e)) ? '이 기기에서는 3D 그림을 그릴 수 없어요. 다른 패드나 컴퓨터로 열어 주세요.' : '불러오다가 멈췄어요. 인터넷을 확인하고 화면을 새로 열어 주세요.'; }
async function boot() {
  document.body.classList.add(ROLE); if (Q.has('quick')) talkState.quick = true; await join(ROLE); if (Q.has('ch') && !tab.get('nb-ch')) { tab.set('nb-ch', '1'); if (chapterNow() !== +Q.get('ch')) X.fresh([...X.dump().filter(([k]) => /^slot\d$/.test(k)), ['at', 0], ['ch', +Q.get('ch')]]); } CH = chapterNow(); const M = await BOOK[CH].load(); ({ opening, arrange, play, SCENES, fade, seatCat, setAgain } = M); setAgain(() => jump(SCENES.length - 1), (n) => { tab.set('nb-back', '1'); toChapter(n); }); if (Q.has('step') && !tab.get('nb-jumped')) { tab.set('nb-jumped', '1'); X.fresh(keep(SCENES.findIndex((q) => q[0] === Q.get('step')))); }      // 시험용: 그 장면부터
  await Promise.all([step(document.fonts.load('40px Jua', '냥').catch(() => {})), step(setup(M.place)), step(loadSound(get, CH)), ...['orange', 'manul', ...kids().map((s) => KIND[X.get('slot' + s).cat])].map((k) => step(loadHalf([k])))]); had = NEED - 1;
  const ch = opening(); G.late = late; shot(M.place ? { x: .4, y: .7, h: .75, w: 9.4, pit: 20 } : { x: .5, y: .15, h: .75, w: 8.4, pit: 19 }, { now: true }); $('loadBar').firstElementChild.style.width = '100%'; run(); navigator.wakeLock?.request('screen').catch(() => {}); await new Promise((r) => setTimeout(r, 60)); $('load').classList.add('off'); setTimeout(() => { $('load').hidden = true; }, 500); $('fade').classList.add('off'); music('title');
  X.watch((k) => { if (/^slot\d$/.test(k)) seatCat(+k[4]).catch(() => {}); if (k === 'ch') turnPage(); }); turnPage(); on('epoch', () => { if (turnPage() || !G.playing) return; tab.set('nb-back', '1'); setTimeout(() => location.reload(), 160); }); on('pause', (o) => { pause(o.v); }); setInterval(pulse, 500); lobby(ch);
}
/** 다른 챕터가 골라졌으면 새로 엶 */
let turning = false; function turnPage() { if (turning || chapterNow() === CH) return turning; turning = true; $('fade').classList.remove('off'); setTimeout(() => location.reload(), 320); return true; }
let shown = null;
/** 화면 위에 띄우는 것들을 세계의 자리에 맞춤 */
function late() {
  watchCard(); if (G.on !== shown) document.body.classList.toggle('play', shown = G.on || !!G.carry);
}
/** 1초에 두 번: 음악은 한 기기에서만, 이야기에서 너무 뒤처졌으면 다시 들어옴, 끊긴 것을 알림 */
let lost = 0; function pulse() {
  const alone = !tvOn(); onlyMe(TV() || (alone && (G.playing ? lead() : my() === 0))); if (!G.playing) return; if ((X.get('at') ?? 0) > S.step + 1) { location.reload(); return; } S.secs += .5; if (Math.round(S.secs * 2) % 40 === 0) save();
  const cut = !TV() && !others().length && kids().length > 1 && !status().up; lost = cut ? lost + 1 : 0; $('lost').hidden = lost < 8;
  if (TV()) { $('sndOn').hidden = soundOn(); const L = kids().map((s) => mark(s, present(s) ? 'on' : 'offline')).join(''), b = $('here'); if (b.dataset.v !== L) { b.dataset.v = L; b.innerHTML = L; } b.hidden = false; }
}

// ───────── 모이는 곳 ─────────
async function lobby(ch) {
  let t = 0; const wave = (dt) => { t += dt; if (t > 5) { t = 0; ch.clip = ch.clip ? null : ['Dance_Loop']; if (ch.clip) t = 3; } }; G.every.push(wave); const leave = () => { const i = G.every.indexOf(wave); if (i >= 0) G.every.splice(i, 1); ch.clip = null; };
  guide(null); const t0 = now(), b = setInterval(() => { if (G.playing) { clearInterval(b); return; } if (back() && !playing() && now() - t0 > 700 && (TV() || (!others().some((p) => p.role === 'tv') && now() - t0 > 2500))) X.set('~on', Date.now()); }, 300);
  if (TV()) tvLobby(leave); else padLobby(leave);
}
/** 다시 시작할 때 이어 쓸 것: 자리와 아이들의 글씨 */
function keep(at, words = true) { return [...X.dump().filter(([k]) => /^(slot\d|ch|was\d)$/.test(k) || (words && k.startsWith('ink'))), ['at', at]]; }
/** 챕터를 바꿈. 하던 챕터가 어디까지였는지 적어 두었다가, 돌아오면 거기서 이어짐 */
function toChapter(n) { const o = Object.fromEntries(X.dump().filter(([k]) => /^(slot|was)\d$/.test(k))); o['was' + CH] = X.get('at') ?? 0; const at = Math.min(o['was' + n] ?? 0, 99); delete o['was' + n]; X.fresh([...Object.entries(o), ['ch', n], ['at', G.playing ? 0 : at]]); }
/** 하던 도중에 장면을 고르거나 다시 시작해서 새로 열린 것인지 */
const playing = () => X.has('~on'), back = () => tab.get('nb-back') === '1';
function tvLobby(leave) {
  for (const l of document.querySelectorAll('#hOpen svg, #hLogo')) { l.querySelector('.s').textContent = `냥봉섬 이야기 ${CH}`; l.querySelector('.b').textContent = BOOK[CH].title; l.setAttribute('aria-label', `냥봉섬 이야기 ${CH}, ${BOOK[CH].title}`); }
  if (!X.has('ch')) X.set('ch', CH); $('hBook').replaceChildren(...BOOK.slice(1).map((b) => { const q = el('button', b.n === CH ? 'on' : ''), i = new Image(); i.src = `img/book${b.n}.webp`; i.alt = ''; q.append(i, el('span', '', `${b.n}. ${b.title}`)); q.setAttribute('aria-pressed', b.n === CH); q.onclick = () => { if (b.n === CH) return; sfx('turn'); toChapter(b.n); }; return q; }));
  const box = $('host'), go = $('hGo'), fresh = $('hNew'), seats = $('hSeats'), url = `${location.origin}${location.pathname}?r=${ROOM}&c=${CH}${Q.has('b') ? '&b=' + encodeURIComponent(Q.get('b')) : ''}`; import('../lib/qrcode.mjs').then((m) => { const q = m.default(0, 'M'); q.addData(url); q.make(); $('hQr').innerHTML = q.createSvgTag({ cellSize: 8, margin: 2, scalable: true }); }); $('hUrl').textContent = url.replace(/^https?:\/\//, '').replace(/&b=.*/, ''); let open = !!navigator.userActivation?.hasBeenActive || back() || Q.has('quick');
  const start = async () => { clearInterval(tick); leave(); box.hidden = true; $('hOpen').hidden = true; await begin(); }, more = () => (X.get('at') ?? 0) > 0, ready = () => kids().filter((s) => online(X.get('slot' + s).id));
  $('hOpen').hidden = open; box.hidden = !open; $('hOpen').onclick = () => { wake(); open = true; $('hOpen').hidden = true; box.hidden = false; sfx('go'); setTimeout(() => { if (!G.playing) voice(more() ? 's3' : 's1'); }, 900); }; go.onclick = () => { sfx('go'); X.set('~on', Date.now()); }; fresh.onclick = () => { if (fresh.dataset.s) X.fresh([...X.dump().filter(([k]) => /^(slot\d|ch|was\d)$/.test(k)), ['at', 0]]); else { fresh.dataset.s = 1; fresh.textContent = '정말 처음부터 할까요?'; setTimeout(() => { delete fresh.dataset.s; }, 4000); } }; $('hPad').onclick = () => { location.href = url; }; $('hClear').onclick = () => { for (const s of [0, 1, 2]) if (X.get('slot' + s)) X.set('slot' + s, null); };
  let sig = ''; const tick = setInterval(() => {
    if (playing() && open) { start(); return; } const R = ready(), q = [0, 1, 2].map((s) => { const o = X.get('slot' + s), v = o?.cat ? (online(o.id) ? 'in' : 'off') : o ? 'come' : 'no'; return `<div class="seat ${v}">${o?.cat ? `<img src="img/cat-${KIND[o.cat]}.webp" alt="${o.cat}">` : '<div class="blank"></div>'}${mark(s)}<b>${{ in: '준비 끝!', off: '기다리는 중', come: '고르는 중', no: '빈자리' }[v]}</b></div>`; }).join('') + `|${R.length}|${more()}`; if (q === sig) return; sig = q; seats.innerHTML = q.split('|')[0]; go.disabled = !R.length; go.textContent = !R.length ? '패드를 기다려요' : more() ? '이어서 하기' : '출발!'; go.classList.toggle('hey', R.length === 3); $('hWhere').textContent = more() ? `지난번에 이어서: ${SCENES[X.get('at')]?.[1] || ''}` : ''; fresh.hidden = !more(); if (!fresh.dataset.s) fresh.textContent = '처음부터 하기'; $('hNote').textContent = R.length && R.length < 3 ? `${R.length === 1 ? '한 명' : '두 명'}만 왔어요. 이대로 시작하면 빈자리는 치즈가 도와줘요.` : ''; $('hClear').hidden = !kids().some((s) => !online(X.get('slot' + s).id));
  }, 250);
}
function padLobby(leave) {
  const box = $('pick'), list = $('pickList'), go = $('pickGo'), head = $('pickHead'), sub = $('pickSub'); let who = null, sig = '', ready = false, t0 = now(), talked = false, asked = false; const start = async () => { clearInterval(tick); leave(); await begin(() => { box.hidden = true; }); };
  /** 내 자리: 전에 앉던 곳 → 빈 곳 → (다 찼으면) 자리를 비운 친구의 곳 */
  const sit = () => { let s = my(); if (s >= 0) return s; if (!others().length && now() - t0 < 2600) return -1; if (now() - t0 < 900) return -1; s = [0, 1, 2].find((q) => { const o = X.get('slot' + q); return !o || (!o.cat && !online(o.id)); }); if (s == null) return -1; X.set('slot' + s, { id: me.id, cat: null }); return s; };
  list.replaceChildren(...CATS.map((n) => { const b = el('button'), i = new Image(); i.src = `img/cat-${KIND[n]}.webp`; i.alt = ''; b.append(i, el('span', '', n), el('em')); b.dataset.n = n; b.onclick = () => { if (ready) return; wake(); who = n; sfx('bell-pick'); loadHalf([KIND[n]]).catch(() => {}); sig = ''; go.disabled = false; if (!talked) { talked = true; } }; return b; })); box.hidden = false; music('title');
  go.onclick = () => { if (ready) { if (kids().filter((s) => online(X.get('slot' + s).id)).length) { sfx('go'); X.set('~on', Date.now()); } return; } const s = my(); if (!who || s < 0) return; wake(); sfx('go'); X.set('slot' + s, { id: me.id, cat: who }); note({ kind: '시작', what: who }); voice('s2'); ready = true; sig = ''; }; $('pickBack').onclick = () => { const s = my(); if (s < 0) return; X.set('slot' + s, { id: me.id, cat: null }); ready = false; sig = ''; };
  const tick = setInterval(() => {
    const s = sit(), mine = s >= 0 ? X.get('slot' + s) : null; if (mine?.cat && !ready) { ready = true; who = mine.cat; } if (playing() && ready) { start(); return; } const taken = Object.fromEntries([0, 1, 2].filter((q) => q !== s && X.get('slot' + q)?.cat).map((q) => [X.get('slot' + q).cat, q])); if (who && taken[who] != null && !ready) who = null; const free = s < 0 && now() - t0 > 3000 ? [0, 1, 2].filter((q) => X.get('slot' + q) && !online(X.get('slot' + q).id)) : [];
    const R = kids().filter((q) => online(X.get('slot' + q).id)), q = JSON.stringify([s, who, ready, taken, tvOn2(), R, free, now() - t0 > 6000, status().up]); if (q === sig) return; sig = q; box.classList.toggle('ready', ready); box.dataset.s = s;
    if (s < 0) { head.textContent = free.length ? '자리가 다 찼어요. 누구 자리를 이어서 할까요?' : now() - t0 > 6000 && !status().up ? '인터넷을 확인해 주세요. 친구들을 찾지 못했어요.' : now() - t0 > 6000 ? '세 자리가 다 찼어요.' : '친구들을 찾는 중이에요'; sub.innerHTML = ''; list.hidden = true; go.hidden = true; const L = $('pickFree'); L.replaceChildren(...free.map((f) => { const b = el('button'); b.innerHTML = mark(f) + `<span>${X.get('slot' + f).cat || '빈자리'}</span>`; b.onclick = () => { wake(); X.set('slot' + f, { id: me.id, cat: X.get('slot' + f).cat }); sig = ''; }; return b; })); L.hidden = !free.length; $('pickBack').hidden = true; return; }
    $('pickFree').hidden = true; head.innerHTML = `나는 ${mark(s)} ${SHAPE[s].n}!`; list.hidden = ready; go.hidden = false; $('pickBack').hidden = !ready || playing(); if (!ready) { sub.textContent = '함께 떠날 고양이를 골라요'; go.textContent = '준비 끝!'; go.disabled = !who; for (const b of list.children) { const w = taken[b.dataset.n]; b.disabled = w != null; b.classList.toggle('on', b.dataset.n === who); b.lastChild.innerHTML = w != null ? mark(w) : ''; } } else { const tv = tvOn2(); sub.innerHTML = `<span class="mates">${[0, 1, 2].map((q) => { const o = X.get('slot' + q); return `<span class="${o?.cat && online(o.id) ? 'in' : ''}">${o?.cat ? `<img src="img/cat-${KIND[o.cat]}.webp" alt="${o.cat}">` : '<i></i>'}${mark(q)}</span>`; }).join('')}</span>${tv ? '<p>TV를 봐요. 선생님이 시작하면 출발해요!</p>' : R.length < 3 ? '<p>친구들을 기다려요. 모두 오면 출발을 눌러요.</p>' : '<p>모두 모였어요!</p>'}`; go.hidden = tv; go.textContent = (X.get('at') ?? 0) > 0 ? '이어서 하기' : '출발!'; go.disabled = false; }
  }, 220); const tvOn2 = () => others().some((p) => p.role === 'tv');
}
/** 다 같이 이야기로 들어감 */
async function begin(after) {
  try { $('fade').classList.remove('off', 'dark'); await new Promise((r) => setTimeout(r, 480)); after?.(); await Promise.all([0, 1, 2].map(seatCat)); S.step = Math.min(X.get('at') ?? 0, SCENES.length - 1); G.join = X.keys(S.step + '/').length > 0; /* 친구들이 이미 시작한 이야기에 도중에 들어옴 */ arrange(); G.playing = true; tab.set('nb-back', '0'); wake(); me.up = true; relead(); beat(); $('gear').hidden = false; if (!TV()) $('call').hidden = false; if (S.step > 0) { shot('follow', { now: true }); fade(false); } if (G.join) G.rush = true; const s = my(); if (s >= 0) { $('mineMk').innerHTML = mark(s); $('mineMk').hidden = false; $('tvcard').style.setProperty('--tint', ['#cfe6fb', '#fff0c2', '#d3efd6'][s]); } await play(); } catch (e) { fail(e); }
}
$('call').onclick = () => call(); $('sndOn').onclick = () => wake(); $('paused').onclick = () => { if (TV()) pauseAll(false); };

// ───────── 메뉴 ─────────
const MIN = (s) => `${Math.floor(s / 60)}분 ${Math.floor(s % 60)}초`, btn = (t, f, c = '') => { const b = el('button', c, t); b.onclick = () => { sfx('tap', { own: true }); f(b); }; return b; }, row = (...k) => { const d = el('div', 'keys'); d.append(...k); return d; };
$('gear').onclick = () => { sfx('tap', { own: true }); menu(); };
function card(...kids_) { const m = $('menu'), c = el('div', 'card'); c.append(...kids_); m.replaceChildren(c); m.hidden = false; m.onclick = (e) => { if (e.target === m) shut(); }; return c; }
const shut = () => { $('menu').hidden = true; };
/** 다 같이 쉬기(선생님) */
function pause(v) { G.hold = v; $('paused').hidden = !v; if (v) hush(); } const pauseAll = (v) => { pause(v); cast({ k: 'pause', v }); };
function menu() {
  const sw = (k, t) => { const b = btn('', () => { option(k, !S.set[k]); set(); }), set = () => { b.textContent = `${t} ${S.set[k] ? '켜짐' : '꺼짐'}`; b.className = S.set[k] ? 'on' : ''; }; set(); return b; }, h = el('button', 'hold'); h.append(el('span', '', '선생님 메뉴 (길게 누르기)')); let t = 0; const up = () => { clearTimeout(t); h.classList.remove('dn'); }; h.onpointerdown = () => { h.classList.add('dn'); t = setTimeout(teacher, 1400); }; h.onpointerup = h.onpointerleave = h.onpointercancel = up; h.onkeydown = (e) => { if (e.key === 'Enter') teacher(); };
  card(el('h2', '', TV() ? 'TV 메뉴' : '메뉴'), row(btn('계속하기', shut, 'go'), sw('voice', '목소리'), sw('music', '음악')), h);
}
const jump = (i) => { tab.set('nb-back', '1'); X.fresh(keep(i)); };
function teacher() {
  const g = el('div', 'grid'), at = X.get('at') ?? 0; g.append(...SCENES.map(([, t], i) => btn(t, () => jump(i), i === at ? 'on' : ''))); const again = btn('처음부터 다시', (b) => { if (b.dataset.s) jump(0); else { b.dataset.s = 1; b.textContent = '정말 처음부터 할까요?'; } });
  const who = el('div', 'folk'); who.append(...kids().map((s) => { const o = X.get('slot' + s), d = el('div'); d.innerHTML = `${mark(s)} <span>${o.cat}</span> <small>${online(o.id) ? '이어짐' : '끊김'}</small>`; const b = btn('', () => { X.set('~away' + s, X.get('~away' + s) ? 0 : 1); set(); }), set = () => { b.textContent = X.get('~away' + s) ? '치즈가 대신하는 중' : '치즈가 대신하기'; b.className = X.get('~away' + s) ? 'on' : ''; }; set(); d.append(b); return d; }));
  card(el('h2', '', '선생님 메뉴'), el('p', '', `한 시간 ${MIN(S.secs)} · 방 ${ROOM}`), who, row(btn(G.hold ? '다시 시작하기' : '모두 잠깐 멈추기', () => { pauseAll(!G.hold); shut(); }), btn('다음 장면으로', () => jump(Math.min(SCENES.length - 1, at + 1))), again), el('p', '', '장면 고르기'), g, row(TV() ? btn('모두의 기록 저장', collect) : btn('이 패드의 기록 보기', log), btn('닫기', shut, 'go')));
}
const WHY = { dir: '방향이 반대', order: '차례가 다름', merge: '두 획을 이어 씀', shape: '모양이 다름', more: '획이 더 많음' };
const TRY = (o) => (o.ok ? (o.tries > 1 ? ` (${o.tries}번째에 맞음)` : ' (한 번에 맞음)') : ' (틀림)');
const said = (o) => { switch (o.kind) {
  case '쓰기': return `‘${o.target}’ 쓰기: ${o.ok ? (o.first ? '한 번에 맞게 씀' : '맞게 씀') : `‘${o.read}’로 읽힘${o.odd ? '(그 낱말의 장난이 나옴)' : ''}`}${o.ok && o.order?.length ? `, 획순 다시 볼 낱자 ${[...new Set(o.order)].join(' ')}` : ''}${o.mis ? ' (아이가 잘못 읽었다고 함)' : ''}`;
  case '획순': return `${o.target} 획순: ${o.ok ? (o.first ? '한 번에 맞음' : '연습해서 맞음') : `${o.at}번째 획 ${WHY[o.why] || ''}`}`;
  case '빗': return `① 빗 ${o.target}개 세기: ${o.read}${TRY(o)}${o.ok && o.tied ? ', 낱개 10개를 묶어서 셈' : ''}`; case '열 개 묶기': return `① 낱개 10개 묶기: ${o.ok ? '바르게 묶음' : `${o.read}개를 고름`}`; case '단서 카드': return `② 단서 ${o.target}로 카드 ${o.read}: ${o.ok ? '뒤집음' : '단서에 맞는 카드를 뒤집으려 함'}`; case '가장 많은 수': return `② 가장 많은 빗 ${o.target}개: ${o.read}개를 고름${o.ok ? '' : ' (틀림)'}`;
  case '글자 조각': return `③ 함께 ‘${o.target}’ 만들기: ${o.ok ? (o.tries > 1 ? `${o.tries}번째에 만듦` : '한 번에 만듦') : `‘${o.read}’`}`; case '지도 조각': return `⑤ ${o.target}: ${o.read}${TRY(o)}`; case '노 젓기': return `⑥ ${o.target}까지: ${o.read}${o.ok ? '' : ' (틀림)'}`; case '갈매기 주문': return `⑧ ${o.target} → ${o.read}마리${TRY(o)}`; case '갈매기 떼': return `⑨ 함께 ${o.target}마리: ${o.read}${o.ok ? '' : ' (틀림)'}`;
  case '도움': return `‘${o.target}’ 도움 ${o.lv}단계`; case '막힘': return `${o.where}에서 30초 넘게 멈춤`; case '듣기': return `받아쓰기 ${o.what} 듣기`; case '글자 돌': return `‘${o.target}’ 글자 돌로 고름${o.ok ? '' : `: ${o.read}`}`; case '자유': return `자유 맷돌: ${o.read}`; case '시작': return `${o.what}와 시작`; default: return o.kind; } };
const lines = () => { const c = X.get('slot' + my())?.cat || ''; return [`냥봉섬 이야기 ${CH} '${BOOK[CH].title}' 기록 · ${my() >= 0 ? SHAPE[my()].n : ''} ${c} · ${MIN(S.secs)}`, ...S.log.map((o) => { const t = new Date(o.t); return `${t.getMonth() + 1}/${t.getDate()} ${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')} ${o.ok === false ? '✕' : o.ok ? '○' : '·'} ${said(o)}`; })].join('\n'); };
function log() {
  const L = S.log, box = el('div'), okN = (f) => L.filter(f).length; box.id = 'log'; for (const o of [...L].reverse().slice(0, 160)) { const d = el('div'), t = new Date(o.t); d.append(el('span', '', `${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}`), el('span', o.ok === false ? 'no' : o.ok ? 'ok' : '', said(o))); if (o.S?.length) d.append(inkCanvas(o.S, 60)); box.append(d); } if (!L.length) box.append(el('p', '', '아직 기록이 없어요.'));
  const c = btn('기록 복사', async (b) => { try { await navigator.clipboard.writeText(lines()); b.textContent = '복사했어요'; } catch { const a = el('textarea'); a.value = lines(); a.readOnly = true; b.replaceWith(a); a.select(); } });
  card(el('h2', '', '이 패드의 기록'), el('p', '', `한 번에 맞게 쓴 낱말 ${okN((o) => o.kind === '쓰기' && o.ok && o.first)}개 · 혼자 한 번에 맞힌 수학 문제 ${okN((o) => /^(빗|지도 조각|갈매기 주문)$/.test(o.kind) && o.ok && o.tries === 1)}개 · 30초 넘게 멈춘 곳 ${okN((o) => o.kind === '막힘')}번`), box, row(c, btn('뒤로', teacher), btn('닫기', shut, 'go')));
}
/** TV: 세 패드의 기록을 모아 글 파일로 저장(화면에는 보이지 않음) */
const got = {}; on('logs?', () => { if (TV()) return; const t = lines(), n = Math.ceil(t.length / 3000); for (let i = 0; i < n; i++) cast({ k: 'logs', a: i, all: n, t: t.slice(i * 3000, (i + 1) * 3000) }); }); /* n 은 net.js 가 보낸 차례로 쓰는 이름이라 쓰지 않음 */ on('logs', (o) => { (got[o.i] ??= [])[o.a] = o.t; got[o.i].all = o.all; });
async function collect(b) { for (const k in got) delete got[k]; cast({ k: 'logs?' }); b.textContent = '모으는 중'; await new Promise((r) => setTimeout(r, 2600)); const T = Object.values(got).filter((a) => a.filter(Boolean).length === a.all).map((a) => a.join('')); if (!T.length) { b.textContent = '이어진 패드가 없어요'; return; } const a = el('a'), d = new Date(); a.href = URL.createObjectURL(new Blob(['\ufeff' + T.join('\n\n')], { type: 'text/plain;charset=utf-8' })); a.download = `냥봉섬 ${CH}챕터 기록 ${d.getMonth() + 1}월 ${d.getDate()}일.txt`; a.click(); b.textContent = `${T.length}명의 기록을 저장했어요`; }
// 주소에 ?fps=1 을 붙이면 아래에 부드러움을 보여 줌(학교 패드에서 재 보는 용도)
if (Q.has('fps')) { const d = el('div', 'fps', '재는 중'); document.body.append(d); let n = 0, t0 = now(), last = t0, gap = 0; const H = []; const f = (t) => { requestAnimationFrame(f); if (document.hidden) { t0 = last = t; n = gap = 0; return; } n++; gap = Math.max(gap, t - last); last = t; if (t - t0 < 1000) return; const v = Math.round(n * 1000 / (t - t0)); if (G.playing && !G.dark) { H.push(v); if (H.length > 20) H.shift(); } const low = H.length ? Math.min(...H) : v, k = quality(), avg = H.length ? Math.round(H.reduce((a, b) => a + b, 0) / H.length) : v; d.textContent = `${avg >= 45 ? '부드러워요' : avg >= 27 ? '괜찮아요' : '느려요'} · 1초에 ${v}장 (20초 평균 ${avg}, 가장 느릴 때 ${low}) · 화질 ${Math.round(k.q * 100)}% · ${k.w}×${k.h} · 그림자 ${k.shadow} · 친구 ${status().peers.filter((p) => p.on).map((p) => (p.direct ? '바로' : '돌아') + (p.ms ?? '')).join(' ')}`; n = gap = 0; t0 = t; }; requestAnimationFrame(f); }
window.__t = { G, S, X, me, frame, view, fade: (...a) => fade(...a), get SCENES() { return SCENES; }, get ch() { return CH; }, toChapter, talkState, status, my, live, kids, lead, jump, peers };      // 시험할 때 쓰는 손잡이
boot().catch(fail);
