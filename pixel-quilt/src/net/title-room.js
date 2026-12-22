// 타이틀 화면의 방(TV 쪽): 휴대폰이 QR로 들어오면 빈자리 1P~4P를 하나씩 준다. (2026-12-22)
// 휴대폰 → TV: join {id}, pick {d: ±1}(고양이 넘기기), ready {on}, ping {ts}
// TV → 휴대폰: state {slot, cat, ready, n, readyN, go}(바뀔 때마다 모두에게), full, pong {ts}
// 고양이는 겹치지 않는다(남이 고른 고양이는 건너뜀). 준비하면 못 바꾼다. 모두 준비되고 2명 이상이면 GO_WAIT 뒤 출발.
// 같은 휴대폰(id)은 다시 들어와도 원래 자리. 끊긴 자리는 30초 동안 비워 두고 기다린다.
import { peerOptions, randomCode } from './remote-pad.js';
import { CATS } from '../title-cats.js';
export const titleHostId = (code) => 'catparty-tv2-' + code.toUpperCase();
const GO_WAIT = 1500, HOLD = 30000, SILENT = 5000, SEATS = 'catparty-title-seats', ROOM = 'catparty-title-room';

/** on.room(코드) · on.join(자리, 고양이) · on.cat(자리, 고양이, 방향) · on.ready(자리, 준비) · on.link(자리, 이어짐) · on.leave(자리) · on.go() */
export function openTitleRoom(on, { min = 2 } = {}) {
  let code = sessionStorage.getItem(ROOM) || randomCode(), peer = null, tries = 0;
  const seats = [null, null, null, null];   // {id, cat, ready, conn, seen, lost}
  // TV를 새로고침해도 자리가 그대로이게, 방금 있던 휴대폰의 자리를 기억해 둔다
  const old = (() => { try { return JSON.parse(sessionStorage.getItem(SEATS)) || []; } catch { return []; } })();
  const save = () => sessionStorage.setItem(SEATS, JSON.stringify(seats.map((s) => s && [s.id, s.cat])));
  const seatFor = (id) => {
    let i = seats.findIndex((s) => s && s.id === id); if (i >= 0) return i;
    i = old.findIndex((o) => o && o[0] === id); if (i >= 0 && !seats[i]) return i;
    i = seats.findIndex((s, k) => !s && !old[k]); return i >= 0 ? i : seats.indexOf(null);
  };
  const free = (k) => !seats.some((s) => s && s.cat === k);
  const firstCat = (i, id) => { const was = old[i] && old[i][0] === id ? old[i][1] : i; if (free(was)) return was; return CATS.findIndex((_, k) => free(k)); };
  let going = false, goT = 0;
  /** 바뀐 것을 모두에게 알리고, 다 준비됐는지 본다 */
  function sync() {
    save(); const all = seats.filter(Boolean), readyN = all.filter((s) => s.ready).length;
    seats.forEach((s, slot) => { if (s && s.conn && s.conn.open) s.conn.send({ t: 'state', slot, cat: s.cat, ready: s.ready, n: all.length, readyN, go: going }); });
    if (going) return;
    clearTimeout(goT); if (all.length >= min && all.every((s) => s.ready && s.conn)) goT = setTimeout(() => { going = true; sync(); on.go(); }, GO_WAIT);
  }
  const unlink = (i) => { const s = seats[i]; if (!s || !s.conn) return; const c = s.conn; s.conn = null; s.lost = Date.now(); try { c.close(); } catch { /* 이미 닫힘 */ } on.link(i, false); sync(); };
  setTimeout(() => { old.length = 0; }, HOLD);

  function open() {
    sessionStorage.setItem(ROOM, code);
    const p = peer = new Peer(titleHostId(code), peerOptions());
    p.on('open', () => { tries = 0; on.room(code); });
    p.on('disconnected', () => { if (!p.destroyed) setTimeout(() => { if (!p.destroyed && p.disconnected) p.reconnect(); }, 1000); });
    p.on('error', (e) => {
      if (e.type === 'unavailable-id') { p.destroy(); if (++tries > 4) { code = randomCode(); tries = 0; } setTimeout(open, 1500); }   // 방금 닫은 방이 서버에 잠깐 남음
      else if (p.destroyed) setTimeout(open, 3000);
    });
    p.on('connection', (conn) => {
      let i = -1;
      conn.on('data', (m) => {
        if (!m || typeof m !== 'object') return;
        if (m.t === 'join' && typeof m.id === 'string') {
          i = seatFor(m.id); if (i < 0) { conn.send({ t: 'full' }); return; }
          const s = seats[i], isNew = !s, before = s && s.conn, cat = s ? s.cat : firstCat(i, m.id);
          seats[i] = { id: m.id, cat, ready: !!s && s.ready, conn, seen: Date.now(), lost: 0 };
          if (before && before !== conn) try { before.close(); } catch { /* 이미 닫힘 */ }
          if (isNew) on.join(i, cat); else on.link(i, true);
          sync(); return;
        }
        const me = seats[i] && seats[i].conn === conn ? seats[i] : null;
        if (m.t === 'pick' && me && !me.ready && !going) {
          const d = m.d < 0 ? -1 : 1, N = CATS.length; let k = me.cat; do k = (k + d + N) % N; while (k !== me.cat && !free(k));
          if (k !== me.cat) { me.cat = k; on.cat(i, k, d); sync(); }
        } else if (m.t === 'ready' && me && !going && me.ready !== !!m.on) { me.ready = !!m.on; on.ready(i, me.ready); sync(); } else if (m.t === 'ping') { if (seats[i] && seats[i].conn === conn) seats[i].seen = Date.now(); conn.send({ t: 'pong', ts: m.ts }); }
      });
      conn.on('close', () => { if (seats[i] && seats[i].conn === conn) unlink(i); });
    });
  }
  setInterval(() => seats.forEach((s, i) => {
    if (!s) return;
    if (s.conn && Date.now() - s.seen > SILENT) unlink(i);
    else if (!s.conn && Date.now() - s.lost > HOLD) { seats[i] = null; on.leave(i); sync(); }
  }), 1000);
  open();
  /** 다시 고르기로(다음 화면이 생기면 게임이 끝난 뒤 돌아올 때 씀) */
  const back = () => { going = false; seats.forEach((s, i) => { if (s && s.ready) { s.ready = false; on.ready(i, false); } }); sync(); };
  return { get code() { return code; }, seats, back };
}
