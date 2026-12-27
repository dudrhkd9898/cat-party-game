// 타이틀 화면의 방(TV 쪽): 휴대폰이 QR로 들어오면 빈자리 1P~4P를 하나씩 준다. (2026-12-22)
// 휴대폰 → TV: join {id, pic}, pick {d: ±1}(고양이 넘기기), face {pic}(3D 얼굴 | 그림 얼굴), ready {on}, len {v: 20|30|5}(판 길이, 5 = 미니게임만), start, act·sel {id, v}·shk {id, n}(말판에서 고르기·흔들기: pad-view.js), in {id, x, y}·hit {id, sw}·cal {id, i}(미니게임 조이스틱·버튼·겨누기 맞추기: pad-mini.js), menu {v, d}(멈춤 화면: tv-menu.js), ping {ts}
// TV → 휴대폰: menu {m}, state {slot, cat, pic, ready, n, readyN, stage, len, boss}(바뀔 때마다 모두에게), view {v}(말판 하는 동안의 휴대폰 화면), sync {d}(휴대폰에 그리는 게임 장면의 상태, 1초에 30번: 안개 미로), full, busy(이미 시작함), pong {ts}
// 고양이는 겹치지 않는다(남이 고른 고양이는 건너뜀). 준비하면 못 바꾼다. 모두 준비되고 2명 이상이면 GO_WAIT 뒤 출발.
// 단계 stage: pick(고양이 고르기) → go(섬으로 가는 중) → len(판 길이 고르기: 이어진 휴대폰 가운데 가장 앞 자리 = boss 가 고름) → play(말판: 끊긴 자리를 비우지 않음. 끊긴 사람 기다리기는 tv-menu.js)
// 같은 휴대폰(id)은 다시 들어와도 원래 자리. 끊긴 자리는 30초 동안 비워 두고 기다린다.
import { peerOptions, randomCode, BACKUP, loadBackup } from './remote-pad.js';
import { CATS } from '../title-cats.js';
import { CHOICES } from '../title-route.js';
export const titleHostId = (code) => 'catparty-tv2-' + code.toUpperCase();
const GO_WAIT = 1500, HOLD = 30000, SILENT = 5000, SEATS = 'catparty-title-seats', ROOM = 'catparty-title-room';

/** on.room(코드) · on.join(자리, 고양이, 그림 얼굴) · on.cat(자리, 고양이, 방향) · on.face(자리, 그림 얼굴) · on.ready(자리, 준비, 휴대폰에서 눌렀는지) · on.link(자리, 이어짐) · on.leave(자리) · on.go() · on.len(칸 수) · on.start(칸 수) · on.empty()(출발한 뒤 말판이 열리기 전에 모두 나감) · on.act(자리, 메시지) · on.menu(자리, 메시지)(멈춤 화면). 긴 판(30칸)은 섬 위 칸 배치가 아직 없어 시작할 수 없음 */
export function openTitleRoom(on, { min = 2, playing = false, only = 0 } = {}) {      // playing = 하던 판을 이어 함: 방금 있던 자리를 그대로 두고 말판 단계부터 · only = 판 길이를 묻지 않고 이것으로 바로 시작
  let code = sessionStorage.getItem(ROOM) || randomCode(), peer = null, tries = 0;
  const seats = [null, null, null, null];   // {id, cat, ready, conn, seen, lost}
  // TV를 새로고침해도 자리가 그대로이게, 방금 있던 휴대폰의 자리를 기억해 둔다
  const old = (() => { try { return JSON.parse(sessionStorage.getItem(SEATS)) || []; } catch { return []; } })();
  const save = () => sessionStorage.setItem(SEATS, JSON.stringify(seats.map((s) => s && [s.id, s.cat, s.pic ? 1 : 0])));
  const seatFor = (id) => {
    let i = seats.findIndex((s) => s && s.id === id); if (i >= 0) return i;
    i = old.findIndex((o) => o && o[0] === id); if (i >= 0 && !seats[i]) return i;
    i = seats.findIndex((s, k) => !s && !old[k]); return i >= 0 ? i : seats.indexOf(null);
  };
  const free = (k) => !seats.some((s) => s && s.cat === k);
  const firstCat = (i, id) => { const was = old[i] && old[i][0] === id ? old[i][1] : i; if (free(was)) return was; return CATS.findIndex((_, k) => free(k)); };
  let stage = 'pick', len = 20, goT = 0, views = {}, held = null;
  const card = (i) => ({ t: 'menu', m: held && { ...held, me: i } });
  const boss = () => seats.findIndex((s) => s && s.conn);
  if (playing) { stage = 'play'; old.forEach((o, i) => { if (o) seats[i] = { id: o[0], cat: o[1], pic: !!o[2], ready: true, conn: null, seen: 0, lost: Date.now() }; }); }
  /** 바뀐 것을 모두에게 알리고, 다 준비됐는지 본다 */
  function sync() {
    save(); const all = seats.filter(Boolean), readyN = all.filter((s) => s.ready).length;
    seats.forEach((s, slot) => { if (s && s.conn && s.conn.open) s.conn.send({ t: 'state', slot, cat: s.cat, pic: !!s.pic, ready: s.ready, n: all.length, readyN, stage, len, boss: boss() }); });
    if (stage !== 'pick') { if (!all.length) on.empty(); return; }
    clearTimeout(goT); if (all.length >= min && all.every((s) => s.ready && s.conn)) goT = setTimeout(() => { stage = 'go'; len = 20; sync(); on.go(); }, GO_WAIT);
  }
  const unlink = (i) => { const s = seats[i]; if (!s || !s.conn) return; const c = s.conn; s.conn = null; s.lost = Date.now(); try { c.close(); } catch { /* 이미 닫힘 */ } on.link(i, false); sync(); };
  setTimeout(() => { old.length = 0; }, HOLD);

  function open() {
    sessionStorage.setItem(ROOM, code);
    const p = peer = new Peer(titleHostId(code), peerOptions());
    p.on('open', () => { tries = 0; on.room(code); });
    p.on('disconnected', () => { if (!p.destroyed) setTimeout(() => { if (!p.destroyed && p.disconnected) p.reconnect(); }, 1000); });
    p.on('error', (e) => {
      if (e.type === 'unavailable-id') { p.destroy(); if (++tries > (stage === 'play' ? 60 : 4)) { code = randomCode(); tries = 0; } setTimeout(open, 1500); }   // 방금 닫은 방이 서버에 잠깐 남음
      else if (p.destroyed) setTimeout(open, 3000);
    });
    p.on('connection', (conn) => {
      let i = -1;
      conn.on('data', (m) => {
        if (!m || typeof m !== 'object') return;
        if (m.t === 'join' && typeof m.id === 'string') {
          if (stage !== 'pick' && !seats.some((s) => s && s.id === m.id)) { conn.send({ t: 'busy' }); return; }
          i = seatFor(m.id); if (i < 0) { conn.send({ t: 'full' }); return; }
          const s = seats[i], isNew = !s, before = s && s.conn, cat = s ? s.cat : firstCat(i, m.id);
          const pic = s ? s.pic : old[i] && old[i][0] === m.id ? !!old[i][2] : m.pic === true; seats[i] = { id: m.id, cat, pic, ready: !!s && s.ready, conn, seen: Date.now(), lost: 0 };
          if (before && before !== conn) try { before.close(); } catch { /* 이미 닫힘 */ }
          if (isNew) on.join(i, cat, pic); else on.link(i, true);
          sync(); if (stage === 'play') for (const v of [views[i], views[`g${i}`]]) if (v) conn.send({ t: 'view', v }); if (held || stage === 'play') conn.send(card(i)); return;
        }
        const me = seats[i] && seats[i].conn === conn ? seats[i] : null;
        if (m.t === 'pick' && me && !me.ready && stage === 'pick') {
          const d = m.d < 0 ? -1 : 1, N = CATS.length; let k = me.cat; do k = (k + d + N) % N; while (k !== me.cat && !free(k));
          if (k !== me.cat) { me.cat = k; on.cat(i, k, d); sync(); }
        } else if (m.t === 'face' && me && !me.ready && stage === 'pick') { if (me.pic !== !!m.pic) { me.pic = !!m.pic; on.face?.(i, me.pic); sync(); } }
        else if (m.t === 'ready' && me && stage === 'pick' && me.ready !== !!m.on) { me.ready = !!m.on; on.ready(i, me.ready, true); sync(); }
        else if (m.t === 'len' && me && stage === 'len' && i === boss() && CHOICES.includes(m.v)) { if (len !== m.v) { len = m.v; on.len(len); sync(); } }
        else if (m.t === 'start' && me && stage === 'len' && i === boss()) { stage = 'play'; views = {}; sync(); on.start(len); }
        else if (m.t === 'menu' && me && stage === 'play') on.menu?.(i, m);
        else if (['act', 'sel', 'shk', 'in', 'hit', 'own', 'cal', 're'].includes(m.t) && me && stage === 'play') on.act(i, m);
        else if (m.t === 'ping') { if (seats[i] && seats[i].conn === conn) seats[i].seen = Date.now(); conn.send({ t: 'pong', ts: m.ts }); }
      });
      conn.on('close', () => { if (seats[i] && seats[i].conn === conn) unlink(i); });
    });
  }
  let beat = Date.now();
  setInterval(() => { const late = Date.now() - beat - 1000; beat = Date.now(); seats.forEach((s, i) => {
    if (!s) return; if (late > 1000) s.seen += late;      // TV가 게임을 불러오느라 멎어 있던 시간은 휴대폰 탓이 아님
    if (s.conn && Date.now() - s.seen > SILENT) unlink(i);
    else if (!s.conn && stage !== 'play' && Date.now() - s.lost > HOLD) { seats[i] = null; on.leave(i); sync(); }
  }); }, 1000);
  if (BACKUP) loadBackup().catch(() => {}).then(open); else open();   // 예비 서버: 목록을 못 받아도 방은 엶(휴대폰이 안내함)
  /** 다시 고르기로(다음 화면이 생기면 게임이 끝난 뒤 돌아올 때 씀) */
  const arrive = () => { if (stage === 'go' && only) { stage = 'play'; len = only; views = {}; sync(); on.start(len); } else if (stage === 'go') { stage = 'len'; on.len(len); sync(); } };   // 섬에 다 왔음
  const back = () => { stage = 'pick'; seats.forEach((s, i) => { if (s && s.ready) { s.ready = false; on.ready(i, false); } }); sync(); };
  const view = (i, v) => { views[v.guide == null ? i : `g${i}`] = v; const c = seats[i] && seats[i].conn; if (c && c.open) c.send({ t: 'view', v }); };
  /** 멈춤 화면(tv-menu.js)을 모든 휴대폰에. null = 닫음 */
  const menu = (m) => { held = m; seats.forEach((s, i) => { if (s?.conn?.open) s.conn.send(card(i)); }); };
  const scene = (i, d) => { const c = seats[i] && seats[i].conn; if (c && c.open && !(c.dataChannel?.bufferedAmount > 60000)) c.send({ t: 'sync', d }); };      // 밀려 있으면 건너뜀
  return { view, menu, sync: scene, linked: (i) => !!(seats[i] && seats[i].conn), get code() { return code; }, seats, arrive, back, get boss() { return boss(); } };
}
