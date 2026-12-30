// 문 앞 화면: 아직 허락을 받지 않은 패드와 폰, 컴퓨터가 머무는 곳. 선생님이 허락하거나 문을 열면 저절로 들어감(gate.js). 놀이와 그림은 아직 부르지 않음
//  · 패드(porch): 누구인지 고르거나 씀 → 선생님께 물어봄 → 허락 / 돌려보냄 / 닫힘
//  · TV(tvDoor): 쓰던 TV 가 아니면 선생님 비밀번호를 물어봄. 방을 모르는 기기는 QR 코드를 찍으라고 함
import { me, ROOM, FRESH, status, beat, kept, tab, linked } from './net.js';
import { V, kidList } from './vault.js';
import { mode, may, pass, known, awake, keeper, makeKeeper, onDoor, prove, cooling } from './gate.js';
import { kid, nick, hint, clean } from './who.js';
import { KIND } from './actors.js';
import { el } from './talk.js';
const $ = (i) => document.getElementById(i), Q = new URLSearchParams(location.search), now = () => performance.now();
const pic = (cat) => { const i = new Image(); i.src = `img/cat-${KIND[cat] || cat || 'orange'}.webp`; i.alt = ''; return i; }, btn = (t, f, c = '') => { const b = el('button', c, t); b.onclick = () => f(b); return b; };
/** 말풍선을 단 고양이 */
const visitor = (say, cat, cl = '') => { const d = el('div', 'visitor ' + cl); d.append(el('p', '', say), pic(cat)); return d; };
const coarse = () => matchMedia('(pointer: coarse)').matches, kind = () => (me.role === 'tv' ? 'tv' : !coarse() ? 'pc' : Math.min(screen.width, screen.height) < 560 ? 'phone' : 'pad');
const link = (more) => { const q = new URLSearchParams(); q.set('r', ROOM); for (const k of ['c', 'b']) if (Q.has(k)) q.set(k, Q.get(k)); for (const k in more) q.set(k, more[k]); window.__go = 1; location.href = `${location.pathname}?${q}`; };
/** 보이는 동안 0.3초마다, 그리고 문이 바뀔 때마다 살핌. state() 가 'in' 이면 끝 */
const watch = (state, draw) => new Promise((ok) => { const sec = $('porch'); let was = null; const look = () => { const s = state(); if (s === was) return; was = s; if (s === 'in') { clearInterval(t); off(); sec.hidden = true; ok(); return; } draw(s, sec.firstElementChild); sec.hidden = false; sec.scrollTop = 0; }, t = setInterval(look, 300), off = onDoor(look); look(); });

/** 패드: 들어가도 되는지 물어보고 기다림 */
export function porch() {
  const t0 = now(); let sent = false, last = null, page = 0; const knock = (n, cat, id = '') => { hint.id = id; hint.name = id ? '' : n; last = me.kn = { n, c: KIND[cat] || '', d: kind() }; beat(); }, face = () => V.kids[hint.id || kid()]?.cat;
  if (nick()) knock(nick(), V.kids[kid()].cat, kid());
  const state = () => { if (may()) return 'in'; if (!known() && now() - t0 < 3600) return 'look'; if (mode() === 'shut') return 'shut'; if (pass() === 'no') { sent = true; me.kn = null; return 'no'; } if (sent) return 'again'; return me.kn ? `wait${awake()}${status().up || now() - t0 < 7000 ? '' : 'x'}` : 'who' + page; };
  const list = (box) => { const w = kept.get('nb-kid-last'), A = kidList().sort((a, b) => (b.id === w) - (a.id === w)), L = el('div', 'names'); if (!A.length) return write(box); for (const k of A) { const b = btn('', () => knock(k.nick, k.cat, k.id)); b.append(k.cat ? pic(k.cat) : el('div', 'blank', [...k.nick][0]), el('span', '', k.nick)); b.dataset.id = k.id; L.append(b); } box.replaceChildren(el('h2', '', '누구예요?'), el('p', 'sub', '내 별명을 누르면 선생님께 물어봐요.'), L, btn('처음 왔어요', () => write(box, true), 'new')); };
  const write = (box, back) => { const i = el('input'), msg = el('p', 'err'), f = () => { const t = clean(i.value); if (!t) { msg.textContent = '별명을 써 주세요.'; return; } const k = kidList().find((q) => q.nick === t); knock(t, k?.cat, k?.id); }; i.maxLength = 6; i.placeholder = '별명'; i.autocomplete = 'off'; i.setAttribute('aria-label', '별명'); i.onkeydown = (e) => { if (e.key === 'Enter') f(); }; box.replaceChildren(el('h2', '', '별명을 써요'), el('p', 'sub', '누가 왔는지 선생님께 알려 드려요. 진짜 이름 말고 별명으로, 여섯 글자까지 써요.'), i, msg, btn('선생님께 물어보기', f, 'go'), ...(back ? [btn('뒤로', () => list(box), 'quiet')] : [])); setTimeout(() => i.focus(), 60); };
  return watch(state, (s, box) => {
    if (s === 'look') box.replaceChildren(visitor('똑똑!', face()), el('h2', '', '잠깐만 기다려요'));
    else if (s === 'shut') box.replaceChildren(visitor('문이 닫혔네!', face(), 'down'), el('h2', '', '지금은 문이 닫혀 있어요'), el('p', 'sub', '선생님이 문을 열면 저절로 들어가요.'));
    else if (s === 'no') box.replaceChildren(visitor('다음에 올게요!', face(), 'down'), el('h2', '', '지금은 들어올 수 없어요'), el('p', 'sub', '선생님께 먼저 여쭤봐요.'));
    else if (s === 'again') box.replaceChildren(visitor('들어가도 돼요?', face()), el('h2', '', '다시 물어볼까요?'), el('p', 'sub', '선생님께 여쭤보고 누르면 더 좋아요.'), btn('다시 물어보기', () => { sent = false; me.kn = last; beat(); }, 'go'));
    else if (s.startsWith('who')) list(box);
    else { const x = s.endsWith('x'), a = +s[4]; box.replaceChildren(visitor('들어가도 돼요?', face()), el('h2', '', x ? '인터넷을 확인해 주세요' : a === 2 ? '선생님께 물어보고 있어요' : a ? 'TV를 새로 고쳐 주세요' : '선생님을 기다리고 있어요'), el('p', 'sub', x ? '인터넷이 이어지면 저절로 물어봐요.' : a === 2 ? '선생님이 허락하면 저절로 들어가요.' : a ? 'TV 화면이 예전 판이에요. TV에서 새로 고침을 한 번 누르면 물어볼 수 있어요.' : '지금은 선생님 화면이 꺼져 있어요. 켜지면 저절로 물어봐요.'), el('p', 'tagme', me.kn.n), ...(nick() ? [] : [btn('별명 바꾸기', () => { me.kn = null; page++; }, 'quiet')])); }
  });
}

/** TV: 선생님 비밀번호를 맞히거나, 다른 선생님 기기가 허락해야 열림 */
export function tvDoor() {
  const pc = matchMedia('(any-pointer: fine)').matches && matchMedia('(any-hover: hover)').matches; let page = FRESH ? 'lost' : 'pin'; if (FRESH && (Q.has('new') || tab.get('nb-newroom'))) { tab.set('nb-newroom', ''); makeKeeper(); return Promise.resolve(); }
  const go = (p) => { page = p; }, field = (label, f, o = {}) => { const i = el('input'); i.autocomplete = 'off'; i.setAttribute('aria-label', label); Object.assign(i, o); i.onkeydown = (e) => { if (e.key === 'Enter') f(); }; return i; };
  const V_ = {
    lost: (box) => box.replaceChildren(visitor('들어가도 돼요?', 'orange'), el('h2', '', '선생님 허락이 있어야 들어올 수 있어요'), el('p', 'sub', '교실 TV에 나온 QR 코드를 찍어 주세요.'), btn('선생님이에요', () => go('room'), 'quiet')),
    pin: (box) => { const err = el('p', 'err'), f = async () => { const v = i.value.trim(); if (!/^\d{4,8}$/.test(v)) { err.textContent = '숫자 네 개에서 여덟 개로 눌러 주세요.'; return; } b.disabled = true; err.textContent = '확인하는 중이에요.'; const r = await prove(v); b.disabled = false; if (r === 'ok') { makeKeeper(); return; } i.value = ''; err.textContent = r === 'no' ? '비밀번호가 달라요.' : r === 'wait' ? `여러 번 틀렸어요. ${cooling()}초 뒤에 다시 눌러 주세요.` : r === 'none' ? '아직 선생님 비밀번호가 없어요. 쓰던 TV나 선생님 화면에서 이 화면을 허락해 주세요.' : '확인해 줄 기기가 없어요. 선생님 폰에서 선생님 화면을 열거나, 하던 패드를 하나 켜 주세요.'; if (r === 'away' && pc && !box.querySelector('.fresh')) box.append(btn('새 반으로 시작하기', () => go('new'), 'quiet fresh')); }, i = field('선생님 비밀번호', f, { type: 'password', inputMode: 'numeric', maxLength: 8, placeholder: '비밀번호' }), b = btn('TV로 열기', f, coarse() ? '' : 'go'); me.kn = { n: '', d: 'tv' }; beat();
      box.replaceChildren(el('h2', '', 'TV 화면은 선생님이 열어요'), ...(coarse() ? [btn('패드로 들어가기', () => link({}), 'go'), el('p', 'sub', '이 화면을 TV로 쓰려면 선생님 비밀번호를 눌러요.')] : [el('p', 'sub', '선생님 비밀번호를 누르면 이 화면이 TV가 돼요.')]), i, err, b, ...(coarse() ? [] : [btn('패드처럼 들어가기', () => link({}), 'quiet')]), btn('다른 방이에요', () => go('room'), 'quiet')); if (!coarse()) setTimeout(() => i.focus(), 60); },
    room: (box) => { const err = el('p', 'err'), f = () => { const v = i.value.trim().toLowerCase(); if (!/^[\w-]{4,24}$/.test(v)) { err.textContent = '방 이름은 영어 글자와 숫자예요.'; return; } const q = new URLSearchParams(); q.set('r', v); q.set('tv', 1); if (Q.has('b')) q.set('b', Q.get('b')); window.__go = 1; location.href = `${location.pathname}?${q}`; }, i = field('방 이름', f, { maxLength: 24, autocapitalize: 'none', placeholder: '방 이름' }); box.replaceChildren(el('h2', '', '어느 방이에요?'), el('p', 'sub', '방 이름은 선생님 화면의 맨 위에 적혀 있어요. 다음 화면에서 선생님 비밀번호를 물어봐요.'), i, err, btn('다음', f, 'go'), ...(pc ? [btn('방 이름을 모르겠어요', () => go('new'), 'quiet')] : []), btn('뒤로', () => go(FRESH ? 'lost' : 'pin'), 'quiet')); setTimeout(() => i.focus(), 60); },
    new: (box) => { const err = el('p', 'err'), f = () => { if (i.value.replace(/\s/g, '') !== '새반') { err.textContent = '‘새 반’이라고 써 주세요.'; return; } if (FRESH) { makeKeeper(); return; } kept.set('nb-co-room', ''); tab.set('nb-newroom', '1'); window.__go = 1; location.href = location.pathname + (Q.has('b') ? '?b=' + encodeURIComponent(Q.get('b')) : ''); }, i = field('새 반', f, { maxLength: 6 }); box.replaceChildren(el('h2', '', '새 반으로 시작하기'), el('p', 'sub', '새 QR 코드가 나와요. 하던 패드가 그 QR 코드로 들어오면 별명과 코인, 이야기가 모두 옮겨 와요. 시작하려면 아래에 ‘새\u00a0반’이라고 써 주세요.'), i, err, btn('시작하기', f, 'go'), btn('뒤로', () => go('room'), 'quiet')); setTimeout(() => i.focus(), 60); },
  };
  return watch(() => (keeper() ? 'in' : page), (s, box) => { if (s !== 'pin') me.kn = null; V_[s](box); });
}
void linked;
