// 휴대폰 참가 화면 (2026-12-22): TV 타이틀의 QR을 찍으면 바로 이어지고 내 고양이가 TV에 내려온다. 주소 join.html?room=방코드
import { peerOptions } from './net/remote-pad.js';
import { titleHostId } from './net/title-room.js';
import { en } from './en-glyph.js';
const $ = (id) => document.getElementById(id), room = (new URLSearchParams(location.search).get('room') || '').toUpperCase();
const CATS = [['치즈', '#ef8f35'], ['고등어', '#5f7fb5'], ['딸기', '#e5709a'], ['턱시도', '#4a4a5c']];
let id = null; try { id = localStorage.getItem('catparty-id'); } catch { /* 저장 못 함 */ }
if (!id) { id = Math.random().toString(36).slice(2) + Date.now().toString(36); try { localStorage.setItem('catparty-id', id); } catch { /* 저장 못 하면 이번만 */ } }

let peer = null, conn = null, retry = 0, pong = 0, since = performance.now(), state = '';
function show(kind, slot = 0) {
  state = kind; const c = CATS[slot]; document.body.className = kind; $('again').hidden = !['lost', 'full'].includes(kind);
  if (kind === 'in') { document.body.style.setProperty('--me', c[1]); $('big').innerHTML = `${en(`${slot + 1}P`)} ${c[0]}`; $('msg').textContent = 'TV에서 내 고양이를 찾아보세요'; }
  else {
    $('big').textContent = { wait: '연결하는 중', lost: 'TV를 못 찾았어요', full: '자리가 다 찼어요', noroom: '방 코드가 없어요' }[kind];
    $('msg').textContent = { wait: '잠깐만 기다려 주세요', lost: 'TV와 같은 와이파이인지 확인해 주세요', full: '한 번에 네 명까지 할 수 있어요', noroom: 'TV 화면의 QR을 다시 찍어 주세요' }[kind];
  }
}
function lost() {
  if (state === 'full') return;
  if (state === 'in') { since = performance.now(); show('wait'); }
  if (performance.now() - since > 12000) show('lost');
  clearTimeout(retry); retry = setTimeout(connect, 1200);
}
function connect() {
  clearTimeout(retry);
  if (!peer || peer.destroyed) {
    peer = new Peer(peerOptions());
    peer.on('open', dial); peer.on('disconnected', () => { if (!peer.destroyed) peer.reconnect(); });
    peer.on('error', () => { if (!(conn && conn.open)) lost(); });
  } else if (peer.open) dial(); else retry = setTimeout(connect, 1200);
}
function dial() {
  if (conn && conn.open && state === 'in') return;
  if (conn) try { conn.close(); } catch { /* 이미 닫힘 */ }
  const c = conn = peer.connect(titleHostId(room), { reliable: true });
  setTimeout(() => { if (c === conn && !c.open) lost(); }, 10000);
  c.on('open', () => { pong = performance.now(); c.send({ t: 'join', id }); });
  c.on('data', (m) => { if (c !== conn || !m) return; pong = performance.now(); if (m.t === 'welcome') show('in', m.slot); else if (m.t === 'full') show('full'); });
  c.on('close', () => { if (c === conn) lost(); });
}
setInterval(() => {
  if (!conn || !conn.open || state === 'full') return;
  if (performance.now() - pong > 5000) { try { conn.close(); } catch { /* 닫힘 */ } lost(); } else conn.send({ t: 'ping', ts: performance.now() });
}, 1000);
const awake = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').catch(() => {}); };   // 화면 안 꺼지게
document.addEventListener('visibilitychange', () => { awake(); if (document.visibilityState === 'visible' && state !== 'in' && room) connect(); });
$('again').onclick = () => { since = performance.now(); show('wait'); connect(); };
if (room) { show('wait'); awake(); connect(); } else show('noroom');
window.__join = { get state() { return state; }, drop: () => conn && conn.close() };
