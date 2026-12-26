// 멈춤 화면(2026-12-24): 음악과 효과음 크기, 전체 화면, 만든 사람들, 그만하기. 게임 중에는 시계를 세움(pause.js).
// 여는 법: TV 에서 Esc 또는 마우스를 움직이면 나오는 톱니, 휴대폰에서 왼쪽 위 이름표. 누가 열었든 누구나 닫을 수 있음.
// 끊긴 휴대폰 기다리기(2026-12-26 사용자): 판을 하는 중에 누가 끊기면 게임을 세우고 10초를 셈 → 1P(이어진 가장 앞 자리)에게 묻기: 빼고 시작하기(그 자리는 돌아올 때까지 컴퓨터가 함) 또는 10초 더. 모두 끊기면 누가 돌아올 때까지 계속 기다림. 돌아오면 바로 이어 감
// 휴대폰 → TV {t:'menu', v:'open' | 'close' | 'quit' | 'music' | 'sfx' | 'more' | 'start', d: ±1} · TV → 휴대폰 {t:'menu', m: null | {by: 연 자리(TV 면 null), music, sfx, wait: {who: 끊긴 자리들, ask: 고를 자리(아직이면 null)}}}(휴대폰 화면은 pad-screen.js)
import { pause, resume } from './pause.js';
import { duck, sfx, volume } from './sfx.js';
import { icon } from './mini-icons.js';
import { mix } from './pad-view.js';
import { waitFor } from './pad-screen.js';
import { addCss, MENU_SKIN } from './ui-look.js';
/** 만든 사람들: 표시가 꼭 필요한 것부터(바다는 CC BY 4.0) */
const CREDITS = [
  ['바다', 'BuldiDev "Water for Godot"을 옮겨 고침', 'CC BY 4.0, creativecommons.org/licenses/by/4.0'],
  ['개울과 폭포', 'jangafx 폭포 분해 영상의 층 순서, bling.dev 폭포 무늬'],
  ['움직임', 'Animations by Quaternius'], ['효과음', 'plinkfx'], ['음악', 'Suno로 만듦'],
  ['글꼴', '케리스 케듀체, 주아, OK 말랑'], ['프로그램', 'Three.js, PeerJS, qrcode-generator, Rapier'],
];
const BAR = 10, WAIT = 10000, BLINK = 1500;      // BLINK = 잠깐 끊겼다 바로 붙는 것은 세우지 않음
/** tv = 화면 틀, playing() = 말판이 돌아가는 중인지, send(m) = 휴대폰 모두에게, quit() = 처음 화면으로, room() = 자리들(title-room.js. 없으면 기다리지 않음), waits() = 지금 끊긴 사람을 기다릴 때인지, kept() = 뺀 자리가 바뀜, skip() = 다른 게임 고르기를 할 함수(모두 해 보기에서 게임 중일 때만) */
export function createTvMenu({ tv, playing, send, quit, joinCard, room, waits, kept, skip }) {
  addCss('menucss', MENU_SKIN); let open = false, by = null, page = 'main', gearT = 0, lack = [], due = 0, asked = null, was = '', sure = false; const out = new Set();
  const gear = document.createElement('button'), el = document.createElement('div'); gear.id = 'gear'; gear.setAttribute('aria-label', '설정'); gear.innerHTML = icon('gear'); el.id = 'tmenu'; el.hidden = true; tv.append(gear, el);
  const tell = () => send(open && playing() ? { by, music: volume('music'), sfx: volume('sfx'), skip: !!skip?.(), ...(page === 'wait' && { wait: { who: lack, ask: asked } }) } : null);
  const row = (k, name, pic) => `<div class="vol" data-k="${k}">${icon(pic)}<span>${name}</span><button data-d="-1" aria-label="${name} 작게">${icon('minus')}</button><div class="bars" role="img" aria-label="${volume(k)}">${Array.from({ length: BAR }, (_, i) => `<i class="${i < volume(k) ? 'on' : ''}" data-n="${i + 1}"></i>`).join('')}</div><button data-d="1" aria-label="${name} 크게">${icon('plus')}</button></div>`;
  function draw() {
    const game = playing(), full = !!document.fullscreenElement;
    if (page === 'credits') el.innerHTML = `<div class="box cred"><h3>만든 사람들</h3><dl>${CREDITS.map(([a, b, c]) => `<dt>${a}</dt><dd>${mix(b)}${c ? `<small>${mix(c)}</small>` : ''}</dd>`).join('')}</dl><button class="b go" data-go="main">돌아가기</button></div>`;
    else if (page === 'wait') el.innerHTML = `<div class="box duo"><div class="lost"><h3>${mix(waitFor(lack))}</h3><p class="n"></p><div class="bs"><button class="b${sure ? ' red' : ''}" data-go="quit">${sure ? '정말 그만하기' : '처음 화면으로'}</button></div></div><div class="again"><div class="qr">${joinCard()}</div><p>휴대폰이 꺼졌으면 다시 찍어요</p></div></div>`;
    else el.innerHTML = `<div class="box${game ? ' duo' : ''}"><div><h3>${game ? '잠깐 멈춤' : '설정'}</h3>${row('music', '음악', 'note')}${row('sfx', '효과음', 'speaker')}<div class="bs"><button class="b go" data-go="close">${game ? '이어하기' : '닫기'}</button><button class="b" data-go="full">${full ? '창으로 보기' : '전체 화면'}</button>${game ? `<button class="b${page === 'sure' ? ' red' : ''}" data-go="quit">${page === 'sure' ? '정말 그만하기' : '처음 화면으로'}</button>` : ''}<button class="b" data-go="credits">만든 사람들</button></div></div>${game ? `<div class="again"><div class="qr">${joinCard()}</div><p>휴대폰이 꺼졌으면 다시 찍어요</p></div>` : ''}</div>`;
  }
  function show(from = null, what = 'main') { if (open) return; open = true; by = from; page = what; sure = false; if (playing()) { pause(tv, el); tv.classList.add('paused'); } duck(0, 0.4); draw(); el.hidden = false; tell(); el.querySelector('[data-go=close]')?.focus({ preventScroll: true }); }
  function hide() { if (!open) return; open = false; el.hidden = true; tv.classList.remove('paused'); duck(0, 1); resume(); tell(); }
  function watch() {
    const R = waits() && room(), now = Date.now(); if (!R) { if (open && page === 'wait') hide(); return; }
    if (R.seats.every((s, i) => !s || out.has(i))) out.clear();      // 뺀 사람만 남았으면 다시 기다림
    lack = R.seats.flatMap((s, i) => (s && !s.conn && !out.has(i) && now - s.lost > BLINK ? [i] : []));
    if (!lack.length) { if (open && page === 'wait') hide(); return; } if (open && page !== 'wait') return;
    const none = R.boss < 0; if (!open || none) due = now + WAIT; const n = Math.ceil((due - now) / 1000); asked = n > 0 ? null : R.boss;
    if (!open) { was = ''; show(null, 'wait'); } const key = [lack, none, asked].join('|'); if (key !== was) { was = key; draw(); tell(); }
    el.querySelector('.n').innerHTML = none ? '다시 들어오면 이어서 해요' : asked == null ? `<b>${mix(n)}</b>` : mix(`${asked + 1}P가 휴대폰에서 고르는 중`);
  }
  if (room) setInterval(watch, 250);
  function set(k, v) { volume(k, v); if (k === 'sfx') sfx('tap'); if (page !== 'credits') { const r = el.querySelector(`.vol[data-k=${k}]`), n = volume(k); r?.querySelectorAll('i').forEach((e, i) => e.classList.toggle('on', i < n)); r?.querySelector('.bars').setAttribute('aria-label', n); } tell(); }
  const leave = () => { hide(); quit(); };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]'), v = e.target.closest('.vol'); if (v) { const k = v.dataset.k, d = e.target.closest('[data-d]'), n = e.target.closest('[data-n]'); if (d) set(k, volume(k) + +d.dataset.d); else if (n) set(k, +n.dataset.n); return; }
    if (!b) { if (e.target === el && page !== 'wait') hide(); return; } sfx('tap'); const go = b.dataset.go; if (page === 'wait') { if (sure) leave(); else { sure = true; was = ''; watch(); } return; }
    if (go === 'close') hide(); else if (go === 'full') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); } else if (go === 'quit' && page === 'sure') leave(); else { page = go === 'quit' ? 'sure' : go; draw(); el.querySelector(go === 'quit' ? '.red' : '.go').focus({ preventScroll: true }); }
  });
  document.addEventListener('fullscreenchange', () => { if (open && page !== 'credits') draw(); });
  gear.onclick = () => { sfx('tap'); show(); };
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.repeat) { if (open) { if (page !== 'wait') hide(); } else show(); } });
  addEventListener('mousemove', () => { tv.classList.add('mouse'); clearTimeout(gearT); gearT = setTimeout(() => tv.classList.remove('mouse'), 2600); });
  return {
    get open() { return open; }, show, hide, tell,
    /** 빼고 하기로 한 자리(컴퓨터가 함). 다시 이어지면 지울 것 */
    out,
    /** 휴대폰이 보낸 것 */
    act(slot, m) { if (!playing()) return; if (m.v === 'open') show(slot); else if (!open) return; else if (page === 'wait') { if (slot !== asked) return; if (m.v === 'more') due = Date.now() + WAIT; else if (m.v === 'start') { lack.forEach((i) => out.add(i)); kept(); } watch(); } else if (m.v === 'close') hide(); else if (m.v === 'skip') { const f = skip?.(); hide(); f?.(); } else if (m.v === 'quit') leave(); else if (m.v === 'music' || m.v === 'sfx') set(m.v, volume(m.v) + (m.d < 0 ? -1 : 1)); },
  };
}
