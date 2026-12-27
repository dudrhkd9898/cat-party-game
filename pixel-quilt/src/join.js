// 휴대폰 참가 화면 (2026-12-22): TV 타이틀의 QR을 찍으면 바로 이어지고 내 고양이가 TV에 내려온다. 고양이를 옆으로 넘겨 고르고 '준비'. 주소 join.html?room=방코드
import { startSfx, touch } from './sfx.js';
import { peerOptions, BACKUP, loadBackup } from './net/remote-pad.js';
import { titleHostId } from './net/title-room.js';
import { en } from './en-glyph.js';
import { CATS, NEW_CATS } from './title-cats.js';
import { LENGTHS, CHOICES, ONLY, lengthText } from './title-route.js';
import { createPadScreen } from './pad-screen.js';
import { addCss, JOIN_SKIN } from './ui-look.js';
addCss('uicss', JOIN_SKIN);
startSfx('pad'); addEventListener('pointerdown', (e) => { const b = e.target.closest?.('button'); if (b && !b.disabled && b.id !== 'ready' && !b.closest('#pad')) touch('tap'); });
const $ = (id) => document.getElementById(id), room = (new URLSearchParams(location.search).get('room') || '').toUpperCase();
let id = null; try { id = localStorage.getItem('catparty-id'); } catch { /* 저장 못 함 */ }
if (!id) { id = Math.random().toString(36).slice(2) + Date.now().toString(36); try { localStorage.setItem('catparty-id', id); } catch { /* 저장 못 하면 이번만 */ } }

let peer = null, conn = null, retry = 0, pong = 0, since = performance.now(), state = '';
const TEXT = {
  wait: ['연결하는 중', '잠깐만 기다려 주세요'], lost: ['TV를 못 찾았어요', 'TV와 같은 와이파이인지 확인해 주세요'],
  nokey: ['예비 서버가 안 돼요', 'TV에서 평소 주소를 열고 QR을 다시 찍어 주세요'],
  busy: ['이미 시작했어요', '이번 판이 끝나면 다시 들어와 주세요'],
  full: ['자리가 다 찼어요', '한 번에 네 명까지 할 수 있어요'], noroom: ['방 코드가 없어요', 'TV 화면의 QR을 다시 찍어 주세요'],
};
function show(kind) { state = kind; document.body.className = kind; $('again').hidden = !['lost', 'nokey', 'full', 'busy'].includes(kind); [$('big').textContent, $('msg').textContent] = TEXT[kind]; }
/** TV가 알려 준 상태 그대로 그림 */
let me = null;
function pick(m) {
  const c = CATS[m.cat], changed = !me || me.cat !== m.cat; me = m; state = 'in'; $('again').hidden = true; $('net').hidden = !BACKUP; const w = m.stage === 'play' ? 'landscape' : 'portrait'; if (w !== way) hold(way = w);   // 고양이 고르기까지는 세로, 말판부터 끝까지 가로
 
  document.body.className = 'in' + (m.ready ? ' ready' : '') + (m.stage !== 'pick' ? ' go' : '') + (m.stage === 'play' ? ' play' : '') + (m.stage === 'len' && m.boss === m.slot ? ' boss' : ''); document.body.style.setProperty('--me', c[2]);
  $('p').innerHTML = en(`${m.slot + 1}P`); $('big').textContent = c[1]; $('ready').textContent = m.ready ? '준비 취소' : '준비';
  if (changed) { $('big').style.animation = 'none'; void $('big').offsetWidth; $('big').style.animation = ''; }
  $('face').hidden = !NEW_CATS; for (const [q, on] of [['f3', !m.pic], ['f2', m.pic]]) { $(q).classList.toggle('on', on); $(q).setAttribute('aria-pressed', on); }
  for (const k of CHOICES) { $('l' + k).classList.toggle('on', m.len === k); $('l' + k).setAttribute('aria-pressed', m.len === k); }
  $('start').textContent = m.len === ONLY ? '시작하기' : '이 길로 가기';
  $('msg').textContent = m.stage === 'len' ? (m.boss === m.slot ? '무엇을 할지 골라 주세요' : `${m.boss + 1}P가 고르는 중`) : m.stage !== 'pick' ? 'TV를 봐 주세요' : !m.ready ? 'TV를 보면서 골라 보세요' : m.n < 2 ? '친구가 들어오길 기다리는 중' : m.readyN < m.n ? `친구를 기다리는 중 (${m.readyN}/${m.n})` : '곧 출발해요';
}
for (const k of CHOICES) { $('l' + k).innerHTML = `<b>${LENGTHS[k][0]}</b><span>${lengthText(k)}</span>`; $('l' + k).onclick = () => send({ t: 'len', v: k }); }
/** 말판을 하는 동안: TV가 보낸 화면 그대로 */
let padId = 0, screen = null;
function pad(v) { if (v.bz) navigator.vibrate?.(v.bz); const id = v.step?.id || v.guide || v.id; if ((v.opts || v.shake || v.step || v.guide) && id !== padId) { padId = id; navigator.vibrate?.(60); } (screen ??= createPadScreen($('pad'), send)).show(v); }
/** 전체 화면과 화면 방향 고정: 안드로이드만 됨. 전체 화면은 누를 때만 켤 수 있고, 방향 고정은 전체 화면에서만 됨. 아이폰은 둘 다 막혀 있어 화면을 돌려 그림(land.js) */
let way = 'portrait';
function hold(w = way) { if (document.fullscreenElement) window.screen.orientation?.lock?.(way).catch(() => {}); }
function full() { const E = document.documentElement; if (!document.fullscreenElement && E.requestFullscreen && matchMedia('(pointer: coarse)').matches) E.requestFullscreen({ navigationUI: 'hide' }).then(() => hold()).catch(() => {}); }
$('start').onclick = () => send({ t: 'start' });
addEventListener('pointerup', () => { if (document.body.classList.contains('play')) full(); });   // 새로고침하거나 실수로 빠져나와도 다음에 누를 때 다시
const send = (m) => { if (conn && conn.open) conn.send(m); };
const turn = (d) => { if (state === 'in' && me && !me.ready) send({ t: 'pick', d }); };
$('prev').onclick = () => turn(-1); $('next').onclick = () => turn(1);
/** 얼굴 고르기: 3D | 그림. 고른 것을 이 휴대폰에 적어 두어 다음에 들어올 때도 그 얼굴로 */
let pic = false; try { pic = localStorage.getItem('catparty-face') === 'pic'; } catch { /* 저장 못 함 */ }
const setFace = (v) => { if (state !== 'in' || !me || me.ready || me.pic === v) return; pic = v; try { localStorage.setItem('catparty-face', v ? 'pic' : '3d'); } catch { /* 저장 못 함 */ } send({ t: 'face', pic: v }); };
$('f3').onclick = () => setFace(false); $('f2').onclick = () => setFace(true);
let x0 = null, y0 = 0;   // 옆으로 밀기
addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; });
addEventListener('pointerup', (e) => { if (x0 == null) return; const dx = e.clientX - x0; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.clientY - y0) * 1.5) turn(dx < 0 ? 1 : -1); x0 = null; });
addEventListener('pointercancel', () => { x0 = null; });
$('ready').onclick = () => {
  if (!me) return; if (!me.ready) full();
  if (!me.ready) for (const E of [window.DeviceMotionEvent, window.DeviceOrientationEvent]) E?.requestPermission?.().catch(() => {});   // 아이폰: 동작 센서 허락은 누를 때만 물을 수 있음
  send({ t: 'ready', on: !me.ready });
};
function lost() {
  if (state === 'full' || state === 'busy') return;
  if (state === 'in') { since = performance.now(); show('wait'); }
  if (performance.now() - since > 12000) show(noKey ? 'nokey' : 'lost');
  clearTimeout(retry); retry = setTimeout(connect, 1200);
}
let noKey = false, keyed = false, asking = false;
function connect() {
  clearTimeout(retry);
  if (BACKUP && !keyed) {   // 예비 서버: 서버 목록부터 받음
    if (asking) return; asking = true;
    loadBackup().then(() => { asking = noKey = false; keyed = true; connect(); }, () => { asking = false; noKey = true; lost(); }); return;
  }
  if (!peer || peer.destroyed) {
    peer = new Peer(peerOptions({ relay: true }));   // relay 는 예비 서버일 때만 쓰임
    peer.on('open', dial); peer.on('disconnected', () => { if (!peer.destroyed) peer.reconnect(); });
    peer.on('error', () => { if (!(conn && conn.open)) lost(); });
  } else if (peer.open) dial(); else retry = setTimeout(connect, 1200);
}
function dial() {
  if (conn && conn.open && state === 'in') return;
  if (conn) try { conn.close(); } catch { /* 이미 닫힘 */ }
  const c = conn = peer.connect(titleHostId(room), { reliable: true });
  setTimeout(() => { if (c === conn && !c.open) lost(); }, 10000);
  c.on('open', () => { pong = performance.now(); c.send({ t: 'join', id, pic }); });
  c.on('data', (m) => { if (c !== conn || !m) return; pong = performance.now(); if (m.t === 'state') pick(m); else if (m.t === 'view') pad(m.v); else if (m.t === 'sync') screen?.sync(m.d); else if (m.t === 'menu') screen?.menu(m.m); else if (m.t === 'full' || m.t === 'busy') show(m.t); });
  c.on('close', () => { if (c === conn) lost(); });
}
setInterval(() => {
  if (!conn || !conn.open || state === 'full' || state === 'busy') return;
  if (performance.now() - pong > 12000) {      // TV가 새 장면을 불러오는 동안(느린 노트북은 몇 초)에는 끊지 않음
    try { conn.close(); } catch { /* 닫힘 */ } lost(); } else conn.send({ t: 'ping', ts: performance.now() });
}, 1000);
const awake = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').catch(() => {}); };   // 화면 안 꺼지게
document.addEventListener('visibilitychange', () => { awake(); if (document.visibilityState === 'visible' && state !== 'in' && room) connect(); });
$('again').onclick = () => { since = performance.now(); show('wait'); connect(); };
if (room) { show('wait'); awake(); connect(); } else show('noroom');
window.__join = { get state() { return state; }, get step() { return screen?.step; }, get thing() { return screen?.thing; }, drop: () => conn && conn.close() };
setTimeout(() => { for (const f of [() => import('./own-pads.js'), () => import('./mini-hud.js'), () => import('./fog-game.js')]) f().catch(() => {}); }, 4000);      // 켜 둔 동안 새 판이 올라가도 되게 미리 받아 둠
