// 멈춤 화면(2026-12-24): 음악과 효과음 크기, 전체 화면, 만든 사람들, 그만하기. 게임 중에는 시계를 세움(pause.js).
// 여는 법: TV 에서 Esc 또는 마우스를 움직이면 나오는 톱니, 휴대폰에서 왼쪽 위 이름표. 누가 열었든 누구나 닫을 수 있음.
// 휴대폰 → TV {t:'menu', v:'open' | 'close' | 'quit' | 'music' | 'sfx', d: ±1} · TV → 휴대폰 {t:'menu', m: null | {by: 연 자리(TV 면 null), music, sfx}}(휴대폰 화면은 pad-screen.js)
import { pause, resume } from './pause.js';
import { duck, sfx, volume } from './sfx.js';
import { icon } from './mini-icons.js';
import { mix } from './pad-view.js';
import { addCss, MENU_SKIN } from './ui-look.js';
/** 만든 사람들: 표시가 꼭 필요한 것부터(바다는 CC BY 4.0) */
const CREDITS = [
  ['바다', 'BuldiDev "Water for Godot"을 옮겨 고침', 'CC BY 4.0, creativecommons.org/licenses/by/4.0'],
  ['개울과 폭포', 'jangafx 폭포 분해 영상의 층 순서, bling.dev 폭포 무늬'],
  ['움직임', 'Animations by Quaternius'], ['효과음', 'plinkfx'], ['음악', 'Suno로 만듦'],
  ['글꼴', '케리스 케듀체, 주아, OK 말랑'], ['프로그램', 'Three.js, PeerJS, qrcode-generator, Rapier'],
];
const BAR = 10;
/** tv = 화면 틀, playing() = 말판이 돌아가는 중인지, send(m) = 휴대폰 모두에게, quit() = 처음 화면으로 */
export function createTvMenu({ tv, playing, send, quit, joinCard }) {
  addCss('menucss', MENU_SKIN); let open = false, by = null, page = 'main', gearT = 0;
  const gear = document.createElement('button'), el = document.createElement('div'); gear.id = 'gear'; gear.setAttribute('aria-label', '설정'); gear.innerHTML = icon('gear'); el.id = 'tmenu'; el.hidden = true; tv.append(gear, el);
  const tell = () => send(open && playing() ? { by, music: volume('music'), sfx: volume('sfx') } : null);
  const row = (k, name, pic) => `<div class="vol" data-k="${k}">${icon(pic)}<span>${name}</span><button data-d="-1" aria-label="${name} 작게">${icon('minus')}</button><div class="bars" role="img" aria-label="${volume(k)}">${Array.from({ length: BAR }, (_, i) => `<i class="${i < volume(k) ? 'on' : ''}" data-n="${i + 1}"></i>`).join('')}</div><button data-d="1" aria-label="${name} 크게">${icon('plus')}</button></div>`;
  function draw() {
    const game = playing(), full = !!document.fullscreenElement;
    if (page === 'credits') el.innerHTML = `<div class="box cred"><h3>만든 사람들</h3><dl>${CREDITS.map(([a, b, c]) => `<dt>${a}</dt><dd>${mix(b)}${c ? `<small>${mix(c)}</small>` : ''}</dd>`).join('')}</dl><button class="b go" data-go="main">돌아가기</button></div>`;
    else el.innerHTML = `<div class="box${game ? ' duo' : ''}"><div><h3>${game ? '잠깐 멈춤' : '설정'}</h3>${row('music', '음악', 'note')}${row('sfx', '효과음', 'speaker')}<div class="bs"><button class="b go" data-go="close">${game ? '이어하기' : '닫기'}</button><button class="b" data-go="full">${full ? '창으로 보기' : '전체 화면'}</button>${game ? `<button class="b${page === 'sure' ? ' red' : ''}" data-go="quit">${page === 'sure' ? '정말 그만하기' : '처음 화면으로'}</button>` : ''}<button class="b" data-go="credits">만든 사람들</button></div></div>${game ? `<div class="again"><div class="qr">${joinCard()}</div><p>휴대폰이 꺼졌으면 다시 찍어요</p></div>` : ''}</div>`;
  }
  function show(from = null) { if (open) return; open = true; by = from; page = 'main'; if (playing()) { pause(tv, el); tv.classList.add('paused'); } duck(0, 0.4); draw(); el.hidden = false; tell(); el.querySelector('[data-go=close]').focus({ preventScroll: true }); }
  function hide() { if (!open) return; open = false; el.hidden = true; tv.classList.remove('paused'); duck(0, 1); resume(); tell(); }
  function set(k, v) { volume(k, v); if (k === 'sfx') sfx('tap'); if (page !== 'credits') { const r = el.querySelector(`.vol[data-k=${k}]`), n = volume(k); r?.querySelectorAll('i').forEach((e, i) => e.classList.toggle('on', i < n)); r?.querySelector('.bars').setAttribute('aria-label', n); } tell(); }
  const leave = () => { hide(); quit(); };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]'), v = e.target.closest('.vol'); if (v) { const k = v.dataset.k, d = e.target.closest('[data-d]'), n = e.target.closest('[data-n]'); if (d) set(k, volume(k) + +d.dataset.d); else if (n) set(k, +n.dataset.n); return; }
    if (!b) { if (e.target === el) hide(); return; } sfx('tap'); const go = b.dataset.go;
    if (go === 'close') hide(); else if (go === 'full') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); } else if (go === 'quit' && page === 'sure') leave(); else { page = go === 'quit' ? 'sure' : go; draw(); el.querySelector(go === 'quit' ? '.red' : '.go').focus({ preventScroll: true }); }
  });
  document.addEventListener('fullscreenchange', () => { if (open && page !== 'credits') draw(); });
  gear.onclick = () => { sfx('tap'); show(); };
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.repeat) { if (open) hide(); else show(); } });
  addEventListener('mousemove', () => { tv.classList.add('mouse'); clearTimeout(gearT); gearT = setTimeout(() => tv.classList.remove('mouse'), 2600); });
  return {
    get open() { return open; }, show, hide, tell,
    /** 휴대폰이 보낸 것 */
    act(slot, m) { if (!playing()) return; if (m.v === 'open') show(slot); else if (!open) return; else if (m.v === 'close') hide(); else if (m.v === 'quit') leave(); else if (m.v === 'music' || m.v === 'sfx') set(m.v, volume(m.v) + (m.d < 0 ? -1 : 1)); },
  };
}
