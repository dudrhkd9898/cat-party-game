// 섬 말판에서 하는 미니게임(2026-12-23): 무엇을 할지 고르기(룰렛) → 시연(팀 게임은 짝끼리 역할을 정함) → 각자 휴대폰으로 → 결과와 체력.
// 형식 셋: 개인전 / 2대2(team: 말판 순위 1+4위 대 2+3위) / 왕 사냥(king: 1위가 많이 앞서면 1대3). 늘 고양이 넷이고 빈자리는 컴퓨터 고양이가 채운다. 등수와 체력은 사람끼리만.
// 게임 하나를 더 이으려면: GAMES 에 run, mini-hud.js INFO 에 글, 게임 쪽 run…Game({ team }) 이 아래 team 을 쓰게 함.
import { performance, setTimeout, watchCrash } from './pause.js';
import { sfx, loop, music, readySfx } from './sfx.js';
import { STAM, TEAM_STAM, KING_STAM } from './game/island-rules.js';
import { CATS } from './title-cats.js';
import { plain } from './half/cats.js';
import { createRolePick } from './role-pick.js';
import { INFO, closeDemo } from './mini-hud.js';
import { loadSlot } from './slot-machine.js';
import { OWN } from './own-pads.js';

export const GAMES = [
  { v: 'potato', b: '뜨거운 군고구마', run: () => import('./potato-game.js').then((m) => m.runPotatoGame) },
  { v: 'raft', b: '바다 뗏목', run: () => import('./raft-game.js').then((m) => m.runRaftGame) },
  { v: 'bell', b: '방울 훔치기', run: () => import('./bell-game.js').then((m) => m.runBellGame) },
  { v: 'dog', b: '잠든 강아지의 간식', run: () => import('./dog-game.js').then((m) => m.runDogGame) },
  { v: 'pull', b: '밀당 낚시터', run: () => import('./pull-game.js').then((m) => m.runPullGame) },
  { v: 'mugung', b: '생선가게 무궁화꽃', run: () => import('./mugung-game.js').then((m) => m.runMugungGame) },
  { v: 'dye', b: '어부 옷 염색하기', run: () => import('./dye-game.js').then((m) => m.runDyeGame) },
  { v: 'fish', b: '물고기 선별 기계', team: true, run: () => import('./fish-game.js').then((m) => m.runFishGame) },
  { v: 'boat', b: '종이배 개울 경주', team: true, run: () => import('./boat-game.js').then((m) => m.runBoatGame) },
  { v: 'fog', b: '안개 미로', team: true, run: () => import('./fog-game.js').then((m) => m.runFogGame) },
  { v: 'grill', b: '생선 꼬치 굽기', team: true, run: () => import('./grill-game.js').then((m) => m.runGrillGame) },
  { v: 'yarn', b: '털실 한 줄 등반', team: true, run: () => import('./yarn-game.js').then((m) => m.runYarnGame) },
  { v: 'hide', b: '덤불 숨바꼭질', king: true, run: () => import('./hide-game.js').then((m) => m.runHideGame) },
  { v: 'catnip', b: '캣닙 밭 물풍선', king: true, run: () => import('./catnip-game.js').then((m) => m.runCatnipGame) },
];
/** 게임을 고를 때 보이는 장면 사진(tools/ui/shots.py 가 바로 보기 화면을 찍어 만듦) */
export const shot = (v) => `./mini/${v}.webp`;
export const FORM = (m) => (m.team ? '2대2' : m.king ? '왕 사냥' : '개인전');
const DEMO = 4, TALK = 90;      // 시연 시간(초). 처음 나온 게임은 장면별 시연이 끝날 때까지(mini-scenes.js), 이 판에서 이미 한 게임은 DEMO 초만. 역할을 정하는 게임은 모두 준비할 때까지, 길어도 TALK 초
const nap = (ms) => new Promise((r) => setTimeout(r, ms)), pick1 = (a) => a[Math.floor(Math.random() * a.length)];

/** ctx = {g, cats, keys, net, bot, clock, speed, seed, rig, fabrics, tv, host, load, push(자리, view), tell, say, card, wait, pn(고양이), newId()} */
export function createMinis(ctx) {
  const { g, cats, keys, net, bot, clock, speed, seed, rig, fabrics, tv, host, load, push, tell, say, card, wait, pn, newId, memo } = ctx;
  let now = null, last = memo?.last ?? null, hunted = memo?.hunted ?? null, opened = false; const seen = new Set(memo?.seen); setTimeout(() => loadSlot().catch(() => {}), 6000);      // 룰렛 기계는 말판이 뜬 뒤 미리 읽어 둠
  /** 이번 라운드 게임. only = 시험용으로 한 게임만, not = 못 불러와서 뺄 게임(남는 것이 없으면 안 뺌). 반환 {game, king(왕 사냥일 때 왕)} */
  async function choose(only, not) {
    if (only) { const game = GAMES.find((m) => m.v === only); return { game, king: game.king && g.boardRank()[0] }; }
    const { noTeam } = g.minigameInfo(), K = g.kingCheck(noTeam), hunt = K && (!noTeam || Math.random() < 0.5);      // 제단 앞에 고양이가 있는 라운드는 개인전과 왕 사냥이 반반, 2대2 없음
    if (hunt) { const L = GAMES.filter((m) => m.king && m.v !== hunted), game = pick1(L); hunted = game.v; say(`${pn(K.king)} 혼자 앞서가요`); await wait(1.6); say(''); card(game.b, '왕 사냥', '', { mid: true, img: shot(game.v) }); await wait(2.4); card(null); return { game, king: K.king }; }
    const team = !noTeam && Math.random() < 0.5, fresh = (A) => { const B = A.filter((m) => !not?.has(m.v)), L = B.length ? B : A, N = L.filter((m) => !seen.has(m.v)); return N.length ? N : L.filter((m) => m.v !== last); }, game = pick1(fresh(GAMES.filter((m) => !m.king && !!m.team === team)));
    try {      // 룰렛 기계(slot-machine.js). 못 읽으면 아래의 카드 룰렛
      const slot = await loadSlot(); await slot.spin(tv.querySelector('#board'), { list: GAMES.filter((m) => !m.king && !(m.team && noTeam)), game, form: FORM, shot: (m) => shot(m.v), speed, before: tv.querySelector('#bsay') }); slot.hide(); return { game };
    } catch (e) { console.warn('룰렛 기계', e); }
    const all = GAMES.filter((m) => !m.king && !(m.team && noTeam)); all.forEach((m) => { new Image().src = shot(m.v); }); const stop = all.indexOf(game) + all.length * 2;
    for (let i = 0; i <= stop; i++) { const m = all[i % all.length]; sfx(i === stop ? 'wheel-stop' : 'wheel-tick'); card(m.b, FORM(m), '', { mid: true, img: shot(m.v) }); await wait(0.06 + 0.2 * (i / stop) ** 3); }
    await wait(1.1); card(null); return { game };
  }
  /** 한 판. 반환 {title, order(사람 고양이, 1등부터), stam(없으면 등수대로), bonus(상자를 더 받는 사냥꾼), rows} */
  async function play({ game, king, flip = Math.random() < 0.5, show: tryOut = false }) {      // flip = 안개 미로에서 앞 팀이 유령, show = 이미 한 게임도 장면 설명부터, 설명을 넘겨도 연습은 꼭(모두 해 보기)
    opened = false; last = game.v; const scenes = tryOut || !seen.has(game.v); seen.add(game.v); const run = await game.run(), info = INFO[game.v], id = newId(), look = {}, inp = {}, ready = new Set(), sent = {}, rung = {}, pick = {}, maps = {}; let begun = false, result = null, picker = null, fullAt = 0, cur = null, trialEnd = 0, fail = null;
    for (const c of cats) { look['p' + c.slot] = { kind: c.kind, name: c.name, color: c.color, slot: c.slot, mug: c.mug }; inp[c.slot] = zero(); }
    CATS.filter(([kind]) => !cats.some((c) => plain(c.kind) === kind)).slice(0, 4 - cats.length).forEach(([kind, name], i) => { look['c' + i] = { kind, name, color: '#8a8f99' }; });
    const kinds = Object.keys(look), slotOf = (k) => look[k].slot, human = (k) => slotOf(k) != null, live = (k) => human(k) && net.linked(slotOf(k)) && !bot(slotOf(k));
    const rank = [...g.boardRank(), ...kinds.filter((k) => !human(k))], teams = game.team ? [[rank[0], rank[3]], [rank[1], rank[2]]] : null; if (game.v === 'fog' && flip) teams.reverse();      // 안개 미로: 어느 팀이 유령인지는 무작위
    const side = (k) => teams?.findIndex((t) => t.includes(k)), mate = (k) => teams[side(k)].find((q) => q !== k), rolesOf = (k) => info.roles?.[side(k)], other = (k, v) => rolesOf(k).find((r) => r.v !== v).v, taken = (k) => (ready.has(mate(k)) && live(mate(k)) ? pick[mate(k)] : null);      // taken = 짝이 먼저 준비해서 못 고르는 역할
    const roles = {}, rdy = (k) => (team.trial ? ready.has(k) : undefined);      // 정해진 역할 · 연습하는 동안 휴대폰의 준비 버튼
    const who = (k) => (human(k) ? `${slotOf(k) + 1}P ${look[k].name}` : '컴퓨터');
    const show = (k, m) => push(slotOf(k), { mini: { id, ...m } });
    const t00 = performance.now(), left = (k) => !live(k) && (net.out?.(slotOf(k)) || (bot(slotOf(k)) && performance.now() - t00 > 5000 / speed));      // 준비를 안 기다려도 되는 자리: 빼고 하기로 한 사람(tv-menu.js), 저절로 도는 시험은 5초 뒤
    function how(k) {
      if (!human(k) || begun) return; const R = rolesOf(k), q = R && mate(k), m = { s: 'how', fog: game.v === 'fog', blow: game.v === 'grill', own: !!info.own, ready: ready.has(k), ...(tryOut && { go: '넘기기' }) }; if (!R && game.team) Object.assign(m, { team: info.teams[side(k)], tint: info.tints[side(k)] });
      if (picker) Object.assign(m, { s: 'pick', team: info.teams[side(k)], tint: info.tints[side(k)], roles: R, pick: pick[k], lock: taken(k), mate: human(q) ? { b: who(q), pick: pick[q] } : null });
      else if (R) Object.assign(m, { lines: ['TV에서 두 가지 역할을 살펴봐요'], go: '넘기기' });
      else if (king) Object.assign(m, { lines: k === king ? info.asKing : info.asHunter }); else if (info.hand) Object.assign(m, { lines: info.hand }); else Object.assign(m, { btn: { t: info.pad[0] }, btn2: info.pad[1] && { t: info.pad[1] }, mic: info.mic, sneak: info.sneak });
      show(k, m);
    }
    /** 역할 고르기 화면(role-pick.js): 시연을 다 봤거나 모두 넘기면 엶. 컴퓨터 고양이는 짝이 고르고 남은 쪽으로 */
    const roleAt = (k) => { const q = mate(k); return human(k) ? { pick: pick[k], ready: ready.has(k) } : human(q) ? { pick: pick[q] && other(k, pick[q]), ready: ready.has(q) } : { pick: rolesOf(k)[teams[side(k)].indexOf(k)].v, ready: true }; };
    const redraw = () => { picker.draw(roleAt); for (const k of keys) how(k); };
    function openPick() { ready.clear(); sfx('swish'); picker = createRolePick(host, teams.map((t, i) => ({ name: info.teams[i], color: info.tints[i], roles: info.roles[i], list: [...t].sort((a, b) => (slotOf(a) ?? 9) - (slotOf(b) ?? 9)).map((k) => ({ k, who: who(k), color: look[k].color, mug: look[k].mug })) }))); redraw(); }
    const team = {
      game: game.v, scenes, look, teams, king, demo: info.roles || king ? TALK : DEMO, speed, stop: false, who,
      dots: () => [keys.filter((k) => left(k) || ready.has(k)).length, keys.length],
      /** 시연을 끝내도 되는지 [준비한 수, 모두]. 역할이 있는 게임은 역할을 다 고르고 준비해야 참(다 되면 0.8초 보여 주고 넘어감) */
      ready() {
        const [n, all] = team.dots(); if (!info.roles || begun) return [n, all]; if (!picker) { if (n >= all || !scenes || team.seen) openPick(); return [0, 1]; }
        if (n < all) fullAt = 0; else fullAt ||= performance.now(); return fullAt && performance.now() - fullAt > 800 / speed ? [n, all] : [0, 1];
      },
      open() { opened = true; tv.classList.remove('wipe', 'load'); host.classList.remove('wait'); if (begun) { picker?.close(); picker = null; } else for (const k of keys) how(k); },
      /** 시연이 끝날 때 한 번: 정한 역할. 못 정한 자리는 남은 역할로 */
      begin() {
        if (begun) return roles; begun = true; if (!info.roles) return roles; const out = roles;
        teams.forEach((t, i) => { const V = info.roles[i].map((r) => r.v), [a, b] = t; let x = human(a) ? pick[a] : null, y = human(b) ? pick[b] : null; if (x && x === y) y = null; if (!x && !y) x = human(a) || human(b) ? pick1(V) : V[0]; x ??= V.find((v) => v !== y); y = V.find((v) => v !== x); out[a] = x; out[b] = y; }); return out;
      },
      /** 준비 화면의 초상화: 사람만, 1P 부터. sub = 맡은 역할 */
      crew: () => [...keys].sort((a, b) => slotOf(a) - slotOf(b)).map((k) => ({ k, who: who(k), color: look[k].color, mug: look[k].mug, ready: ready.has(k), off: !live(k), sub: roles[k] ? rolesOf(k).find((r) => r.v === roles[k]).b : game.team ? info.teams[side(k)] : king ? (k === king ? '왕' : '사냥꾼') : '' })),
      /** 시연이 끝난 뒤(2026-12-26 사용자: 마리오 파티처럼 여러 번 해 보고 초상화로 준비): 모두 준비할 때까지 같은 게임을 연습으로 되풀이하고 진짜 판을 한 번. 게임은 시연 뒤에 자기를 다시 부르는 대신 이것을 부름 */
      async more(x = {}) {
        try {
          team.begin(); if (info.roles || tryOut) ready.clear(); const all = () => { const [n, m] = team.dots(); return n >= m; }, never = new Promise(() => {}), gone = () => now?.team !== team, go = (o) => { for (const k in sent) delete sent[k]; for (const s in inp) Object.assign(inp[s], zero()); cur = part(); return run({ ...base, ...x, roles, ...o, again: true, team: cur }); };
          for (let i = 1; !all(); i++) {
            team.trial = true; trialEnd = 0; host.classList.add('demo', 'trial', 'wait'); const g2 = go({ seed: base.seed + 13 * i }); let t1 = 0;
            for (;;) { await Promise.race([g2, nap(80)]); if (gone()) return never; const t = performance.now(); t1 = all() ? t1 || t : 0; if ((t1 && t - t1 > 900 / speed) || (trialEnd && t - trialEnd > 1900 / speed)) break; }
            cur.halt = true; host.classList.add('wait'); for (let j = 0; j < 300 && host.querySelector('canvas'); j++) await nap(30); if (gone()) return never;
            if (all()) { tv.classList.add('wipe', 'load'); sfx('swish'); await nap(500 / speed); }
          }
          team.trial = false; host.classList.remove('trial', 'wait'); closeDemo(host); return await go({ seed: base.seed + 1 });
        } catch (e) { fail(e); return new Promise(() => {}); }
      },
      read(k) { const q = human(k) ? inp[slotOf(k)] : null; if (!q) return null; const r = take(q); if (live(k)) return r; for (const n in OWN) delete q[n]; Object.assign(q, zero()); return null; },
      /** 휴대폰 조작 화면. 버튼이 하는 일이 바뀔 때만 알림(다시 쓸 때까지는 휴대폰이 스스로 셈). o = {ctl 조작 종류, role 맡은 일} */
      button(k, list, o = {}) {
        const at = list.map((b) => (b.left > 0.05 ? Math.round((clock() + b.left) * 5) : 0)), key = `${rdy(k)}|${list.map((b) => b.mode + (b.hot ? '!' : '') + (b.pole || '')).join()}|${o.ctl || ''}|${o.role || ''}`, was = sent[k], bz = rung[k]; if (was && was.key === key && at.every((t, i) => Math.abs(was.at[i] - t) < 2) && was.bz === bz) return;
        const [btn, btn2] = list.map((b) => ({ t: info.btn[b.mode], cd: +(b.left || 0).toFixed(2), of: b.of || 1, hot: b.hot ?? b.mode === info.hot, hold: b.hold, pole: b.pole })), m = { s: 'play', rdy: rdy(k), btn, btn2, up: info.up, bz, drag: info.drag, ...o }; sent[k] = { key, at, bz, m }; show(k, { ...m, map: maps[k] });
      },
      /** 게임만의 조작판(own-pads.js): 화면은 처음과 역할·진동이 바뀔 때만, 상태 st 는 바뀔 때(1초에 14번까지)와 1초마다 sync 로 */
      own(k, name, st, { role } = {}) {
        if (!human(k)) return; const bz = rung[k], key = `${rdy(k)}|${name}|${role || ''}`, t = performance.now(), j = JSON.stringify(st); let w = sent[k];
        if (!w || w.key !== key || w.bz !== bz) { w = sent[k] = { key, bz, at: [], j, t, m: { s: 'play', rdy: rdy(k), ctl: 'own', own: name, st, bz, role, ...(game.team && { team: info.teams[side(k)], tint: info.tints[side(k)] }) } }; show(k, w.m); return; }
        if (j !== w.j ? t - w.t > 70 : t - w.t > 1000) { w.j = j; w.t = t; net.sync?.(slotOf(k), { own: st }); }
      },
      /** 겨누기 맞추기 화면(boat-game.js). 휴대폰의 대답은 team.onCal(고양이, 메시지) */
      calibrate(k, i, again) { show(k, { s: 'cal', i, again, ctl: 'gun', role: '사수', btn: { t: '여기' } }); },
      live,
      /** 그 휴대폰에만 보이는 작은 지도(숨은 왕의 자리) */
      map(k, data) { const t = performance.now(); if (!human(k) || !sent[k] || t - (maps[k + 't'] || 0) < 120) return; maps[k + 't'] = t; maps[k] = data; show(k, { ...sent[k].m, map: data }); },
      /** 그 휴대폰에만 지금 장면의 상태를(안개 미로: 휴대폰에도 우리 팀 화면) */
      sync(k, d) { if (live(k)) net.sync?.(slotOf(k), d); },
      buzz(k, z) { if (human(k)) rung[k] = [(rung[k]?.[0] || 0) + 1, z]; },
      /** 게임이 준 결과 → 사람끼리의 순서와 체력. 처음 부를 때 정해 두고 TV 결과 화면과 말판이 같이 씀 */
      result(r) {
        if (team.trial) { trialEnd ||= performance.now(); return null; }
        if (!result) { result = verdict({ info, team: game.team, teams, king, look, human, who }, r); const win = game.team ? r.win : king ? (r.kingWin ? [king] : r.hunters) : r.slice(0, 1); kinds.forEach((k) => { if (win.includes(k) || game.team || king || r.indexOf(k) > 1) rig.half?.feel(look[k].kind, win.includes(k) ? 'joy' : 'sad', 7, true); }); }      // 이긴 고양이는 기쁨, 진 고양이는 시무룩(새 고양이만)
        return result;
      },
    };
    now = { id, team, quit: () => fail?.(Object.assign(new Error('그만'), { quit: true })), on(slot, m) {
      const q = inp[slot], k = 'p' + slot;
      if (m.t === 'cal') cur?.onCal?.(k, m); else if (feed(q, m)) return;
      else if (team.trial) { if (m.t !== 'act' || m.v !== 'ready' || !sent[k]) return; if (ready.delete(k)) readySfx(0); else { ready.add(k); readySfx(ready.size); } delete sent[k]; }      // 연습하면서 준비 · 다시 누르면 취소. 휴대폰에 연습 화면이 뜨기 전에 온 늦은 누름은 버림(연습을 건너뛰지 않게)
      else if (begun || sent[k]) return;
      else if (picker) {      // 왼쪽이나 오른쪽 → 준비(다시 누르면 취소). 먼저 준비한 쪽이 그 역할을 갖고, 같은 역할에 서 있던 짝은 반대쪽으로 밀려남
        if (m.t === 'sel' && !ready.has(k) && m.v !== taken(k) && rolesOf(k).some((r) => r.v === m.v)) pick[k] = m.v;
        else if (m.t === 'act' && pick[k]) { if (ready.has(k)) { ready.delete(k); readySfx(0); } else { ready.add(k); readySfx(ready.size); const q = mate(k); if (pick[q] === pick[k]) pick[q] = other(q, pick[k]); } } else return; redraw();
      } else if (m.t === 'act' && !ready.has(k)) { ready.add(k); readySfx(ready.size); how(k); }
    } };
    tell(game.b, 'TV를 봐 주세요'); say(game.b); await nap(1300 / speed); load.textContent = `${game.b} 준비하는 중`; tv.classList.add('wipe', 'load'); sfx('swish'); loop('island', 0); music(info.song || null); await nap(650); say('');
    const base = { host, kinds, teams, king, hunters: king && kinds.filter((k) => k !== king), rig, fabrics, seed: (seed + g.S.round * 7919) & 0xffffff }, part = () => Object.create(team, { halt: { value: false, writable: true }, stop: { get() { return this.halt || team.stop; } } }); cur = part();      // part = 한 번 돌릴 때마다의 team: 연습만 따로 멈출 수 있게
    const crash = watchCrash(), r = await Promise.race([crash.dead, new Promise((_, no) => { fail = no; }), scenes || info.roles ? run({ ...base, team: cur }) : team.more()]).finally(crash.off); now = null; closeDemo(host); loop('island', 1); music('board'); return team.result(r);
  }
  /** 게임을 못 불러왔거나 하다가 멎었을 때: 치우고 말판으로(다음은 board-play.js runMini) */
  function drop() { if (!opened) seen.delete(last); if (now) now.team.stop = true; now = null; closeDemo(host); for (const c of host.querySelectorAll('canvas')) c.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); host.innerHTML = ''; host.className = ''; tv.classList.remove('wipe', 'load'); loop('island', 1); music('board'); }
  return { choose, play, drop, get memo() { return { last, hunted, seen: [...seen] }; }, get begun() { return !!opened; }, get now() { return now; } };
}
/** 게임이 준 결과 → 결과 화면의 줄과 사람끼리의 순서·체력. 단독 페이지(solo-team.js)도 같이 씀 */
export function verdict({ info, team, teams, king, look, human, who }, r) {
  const row = (k, label, s) => ({ k, label, who: who(k), stam: s, color: look[k].color, mug: look[k].mug });
  if (team) { const win = [r.mvp, ...r.win.filter((k) => k !== r.mvp)].filter(human), lose = r.lose.filter(human), stam = {}; win.forEach((k, i) => (stam[k] = TEAM_STAM.win + (i ? 0 : TEAM_STAM.mvp))); lose.forEach((k) => (stam[k] = TEAM_STAM.lose)); return { title: `${info.teams[r.winnerTeam]} 승리`, big: `${info.teams[r.winnerTeam]} 승리`, order: [...win, ...lose], won: win, stam, rows: [...win.map((k) => row(k, '승', stam[k])), ...lose.map((k) => row(k, '패', stam[k]))] }; }
  if (king) { const T = r.kingWin ? KING_STAM.kingWin : KING_STAM.huntWin, H = r.hunters.filter(human), stam = { [king]: T.king }; H.forEach((k) => (stam[k] = T.hunter)); const order = (r.kingWin ? [king, ...H] : [...H, king]).filter(human); return { title: r.kingWin ? '왕 승리' : '사냥꾼 승리', big: r.kingWin ? '왕 승리' : '사냥꾼 승리', order, won: r.kingWin ? [king] : H, stam, bonus: r.kingWin ? null : H[0], rows: order.map((k) => row(k, k === king ? '왕' : '사냥꾼', stam[k])) }; }
  const order = r.filter(human); return { title: '결과', big: `${look[order[0]].slot + 1}P 1등`, order, rows: order.map((k, i) => row(k, `${i + 1}등`, STAM[i])) };
}
/** 휴대폰 하나에서 지금까지 들어온 입력. 단독 페이지(solo-pad.js)도 같이 씀 */
export const zero = () => ({ x: 0, y: 0, act: false, act2: false, swing: false, hold: false, ax: 0, ay: 0, el: null, sL: 0, sR: 0, u: null, v: null, vo: 0 });
const num = (v, lim) => (Number.isFinite(v) ? Math.max(-lim, Math.min(lim, v)) : 0);
/** 휴대폰이 보낸 것(pad-mini.js 의 in · hit)을 입력에 더함. 조작이 아니면 false */
export function feed(q, m) {
  if (m.t === 'in') { if ('vo' in m) q.vo = Math.max(0, num(m.vo, 1)); else if ('u' in m) { q.u = num(m.u, 1.6); q.v = num(m.v, 1.6); } else if ('ax' in m) { q.ax += num(m.ax, 3); q.ay += num(m.ay, 3); if ('el' in m) q.el = num(m.el, 1.2); } else { const x = num(m.x, 1), y = num(m.y, 1), l = Math.max(1, Math.hypot(x, y)); q.x = x / l; q.y = y / l; } return true; }
  if (m.t === 'own') { for (const [k, v] of Object.entries(m.q || {})) { const w = OWN[k]; if (!w) continue; if (w === 'set') q[k] = typeof v === 'boolean' ? v : num(v, 4); else if (w === 'add') q[k] = (q[k] || 0) + num(v, 20); else q[k] = k === 'fling' ? String(v).slice(0, 24) : !!v; } return true; }
  if (m.t === 'hit') { if ('hold' in m) { q.hold = !!m.hold; if (m.hold) q.tap = true; } else if ('p' in m) q[m.n === 2 ? 'sR' : 'sL'] = num(m.p, 1); else q[m.sw ? 'swing' : m.n === 2 ? 'act2' : 'act'] = true; return true; }
  return false;
}
/** 꺼내 쓰기: 누름과 돌린 만큼은 한 번만 */
export function take(q) { const r = { ...q }; Object.assign(q, { act: false, act2: false, swing: false, tap: false, ax: 0, ay: 0, sL: 0, sR: 0 }); for (const n in OWN) if (OWN[n] !== 'set' && n in q && n !== 'act' && n !== 'act2') delete q[n]; return r; }
