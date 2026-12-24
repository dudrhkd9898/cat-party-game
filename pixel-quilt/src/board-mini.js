// 섬 말판에서 하는 미니게임(2026-12-23): 무엇을 할지 고르기(룰렛) → 시연(팀 게임은 짝끼리 역할을 정함) → 각자 휴대폰으로 → 결과와 체력.
// 형식 셋: 개인전 / 2대2(team: 말판 순위 1+4위 대 2+3위) / 왕 사냥(king: 1위가 많이 앞서면 1대3). 늘 고양이 넷이고 빈자리는 컴퓨터 고양이가 채운다. 등수와 체력은 사람끼리만.
// 게임 하나를 더 이으려면: GAMES 에 run, mini-hud.js INFO 에 글, 게임 쪽 run…Game({ team }) 이 아래 team 을 쓰게 함.
import { sfx, loop } from './sfx.js';
import { STAM, TEAM_STAM, KING_STAM } from './game/island-rules.js';
import { CATS } from './title-cats.js';
import { INFO, closeDemo } from './mini-hud.js';

export const GAMES = [
  { v: 'potato', b: '뜨거운 군고구마', run: () => import('./potato-game.js').then((m) => m.runPotatoGame) },
  { v: 'raft', b: '바다 뗏목', run: () => import('./raft-game.js').then((m) => m.runRaftGame) },
  { v: 'bell', b: '방울 훔치기', run: () => import('./bell-game.js').then((m) => m.runBellGame) },
  { v: 'fish', b: '물고기 선별 기계', team: true, run: () => import('./fish-game.js').then((m) => m.runFishGame) },
  { v: 'boat', b: '종이배 개울 경주', team: true, run: () => import('./boat-game.js').then((m) => m.runBoatGame) },
  { v: 'fog', b: '안개 미로', team: true, run: () => import('./fog-game.js').then((m) => m.runFogGame) },
  { v: 'hide', b: '덤불 숨바꼭질', king: true, run: () => import('./hide-game.js').then((m) => m.runHideGame) },
];
export const FORM = (m) => (m.team ? '2대2' : m.king ? '왕 사냥' : '개인전');
const DEMO = 4, TALK = 90;      // 시연 시간(초). 처음 나온 게임은 장면별 시연이 끝날 때까지(mini-scenes.js), 이 판에서 이미 한 게임은 DEMO 초만. 역할을 정하는 게임은 모두 준비할 때까지, 길어도 TALK 초
const nap = (ms) => new Promise((r) => setTimeout(r, ms)), pick1 = (a) => a[Math.floor(Math.random() * a.length)];

/** ctx = {g, cats, keys, net, bot, clock, speed, seed, rig, fabrics, tv, host, load, push(자리, view), tell, say, card, wait, pn(고양이), newId()} */
export function createMinis(ctx) {
  const { g, cats, keys, net, bot, clock, speed, seed, rig, fabrics, tv, host, load, push, tell, say, card, wait, pn, newId } = ctx;
  let now = null, last = null; const seen = new Set();
  /** 이번 라운드 게임. only = 시험용으로 한 게임만. 반환 {game, king(왕 사냥일 때 왕)} */
  async function choose(only) {
    if (only) { const game = GAMES.find((m) => m.v === only); return { game, king: game.king && g.boardRank()[0] }; }
    const { noTeam } = g.minigameInfo(), K = g.kingCheck(noTeam), hunt = K && (!noTeam || Math.random() < 0.5);      // 제단 앞에 고양이가 있는 라운드는 개인전과 왕 사냥이 반반, 2대2 없음
    if (hunt) { say(`${pn(K.king)} 혼자 앞서가요`); await wait(1.6); say(''); card('왕 사냥', '셋이 힘을 모아 왕을 잡아요'); await wait(2.4); card(null); return { game: GAMES.find((m) => m.king), king: K.king }; }
    const team = !noTeam && Math.random() < 0.5, fresh = (L) => (L.length > 1 ? L.filter((m) => m.v !== last) : L), game = pick1(fresh(GAMES.filter((m) => !m.king && !!m.team === team)));
    const all = GAMES.filter((m) => !m.king && !(m.team && noTeam)), stop = all.indexOf(game) + all.length * 2;
    for (let i = 0; i <= stop; i++) { const m = all[i % all.length]; sfx(i === stop ? 'wheel-stop' : 'wheel-tick'); card(m.b, FORM(m)); await wait(0.06 + 0.2 * (i / stop) ** 3); }
    await wait(1.1); card(null); return { game };
  }
  /** 한 판. 반환 {title, order(사람 고양이, 1등부터), stam(없으면 등수대로), bonus(상자를 더 받는 사냥꾼), rows} */
  async function play({ game, king }) {
    last = game.v; const scenes = !seen.has(game.v); seen.add(game.v); const run = await game.run(), info = INFO[game.v], id = newId(), look = {}, inp = {}, ready = new Set(), sent = {}, rung = {}, pick = {}, maps = {}; let begun = false, result = null;
    for (const c of cats) { look['p' + c.slot] = { kind: c.kind, name: c.name, color: c.color, slot: c.slot }; inp[c.slot] = zero(); }
    CATS.filter(([kind]) => !cats.some((c) => c.kind === kind)).slice(0, 4 - cats.length).forEach(([kind, name], i) => { look['c' + i] = { kind, name, color: '#8a8f99' }; });
    const kinds = Object.keys(look), slotOf = (k) => look[k].slot, human = (k) => slotOf(k) != null, live = (k) => human(k) && net.linked(slotOf(k)) && !bot(slotOf(k));
    const rank = [...g.boardRank(), ...kinds.filter((k) => !human(k))], teams = game.team ? [[rank[0], rank[3]], [rank[1], rank[2]]] : null; if (game.v === 'fog' && Math.random() < 0.5) teams.reverse();      // 안개 미로: 어느 팀이 유령인지는 무작위
    const side = (k) => teams?.findIndex((t) => t.includes(k)), mate = (k) => teams[side(k)].find((q) => q !== k), rolesOf = (k) => info.roles?.[side(k)], clash = (k) => !!pick[k] && human(mate(k)) && pick[k] === pick[mate(k)];
    const can = (k) => !info.roles || (!!pick[k] && !clash(k)), who = (k) => (human(k) ? `${slotOf(k) + 1}P ${look[k].name}` : '컴퓨터');
    const show = (k, m) => push(slotOf(k), { mini: { id, ...m } });
    function how(k) {
      if (!human(k) || begun) return; const R = rolesOf(k), q = R && mate(k), m = { s: 'how', fog: game.v === 'fog', ready: ready.has(k), can: can(k) };
      if (R) Object.assign(m, { team: info.teams[side(k)], tint: info.tints[side(k)], roles: R.map(({ v, b, s }) => ({ v, b, s })), pick: pick[k], mate: { b: who(q), pick: human(q) ? pick[q] : pick[k] && R.find((r) => r.v !== pick[k]).v }, clash: clash(k) });
      else if (king) Object.assign(m, { lines: k === king ? info.asKing : info.asHunter }); else Object.assign(m, { btn: { t: info.pad[0] }, btn2: info.pad[1] && { t: info.pad[1] }, mic: info.mic, sneak: info.sneak });
      show(k, m);
    }
    const team = {
      game: game.v, scenes, look, teams, king, demo: info.roles || king ? TALK : DEMO, speed, stop: false, who,
      ready: () => [keys.filter((k) => !live(k) || (ready.has(k) && can(k))).length, keys.length],
      open() { tv.classList.remove('wipe', 'load'); if (!begun) for (const k of keys) how(k); },
      /** TV 시연 카드에 보여 줄 팀과 고른 역할 */
      crew: () => teams?.map((t, i) => ({ name: info.teams[i], color: info.tints[i], list: t.map((k) => { const R = rolesOf(k), v = human(k) ? pick[k] : pick[mate(k)] && R.find((r) => r.v !== pick[mate(k)]).v; return { who: who(k), color: look[k].color, role: R.find((r) => r.v === v)?.b || '', clash: clash(k), ready: !live(k) || (ready.has(k) && can(k)) }; }) })),
      /** 시연이 끝날 때 한 번: 정한 역할. 못 정한 자리는 남은 역할로 */
      begin() {
        begun = true; if (!info.roles) return {}; const out = {};
        teams.forEach((t, i) => { const V = info.roles[i].map((r) => r.v), [a, b] = t; let x = human(a) ? pick[a] : null, y = human(b) ? pick[b] : null; if (x && x === y) y = null; if (!x && !y) x = pick1(V); x ??= V.find((v) => v !== y); y = V.find((v) => v !== x); out[a] = x; out[b] = y; }); return out;
      },
      read(k) { const q = human(k) ? inp[slotOf(k)] : null; if (!q) return null; const r = { ...q }; Object.assign(q, { act: false, act2: false, swing: false, ax: 0, ay: 0, sL: 0, sR: 0 }); if (live(k)) return r; Object.assign(q, zero()); return null; },
      /** 휴대폰 조작 화면. 버튼이 하는 일이 바뀔 때만 알림(다시 쓸 때까지는 휴대폰이 스스로 셈). o = {ctl 조작 종류, role 맡은 일} */
      button(k, list, o = {}) {
        const at = list.map((b) => (b.left > 0.05 ? Math.round((clock() + b.left) * 5) : 0)), key = `${list.map((b) => b.mode + (b.hot ? '!' : '')).join()}|${o.ctl || ''}|${o.role || ''}`, was = sent[k], bz = rung[k]; if (was && was.key === key && at.every((t, i) => Math.abs(was.at[i] - t) < 2) && was.bz === bz) return;
        const [btn, btn2] = list.map((b) => ({ t: info.btn[b.mode], cd: +(b.left || 0).toFixed(2), of: b.of || 1, hot: b.hot ?? b.mode === info.hot, hold: b.hold })), m = { s: 'play', btn, btn2, up: info.up, bz, drag: info.drag, ...o }; sent[k] = { key, at, bz, m }; show(k, { ...m, map: maps[k] });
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
        return (result ||= verdict({ info, team: game.team, teams, king, look, human, who }, r));
      },
    };
    now = { id, team, on(slot, m) {
      const q = inp[slot], k = 'p' + slot, num = (v, lim) => (Number.isFinite(v) ? Math.max(-lim, Math.min(lim, v)) : 0);
      if (m.t === 'cal') team.onCal?.(k, m); else if (m.t === 'in') { if ('vo' in m) q.vo = Math.max(0, num(m.vo, 1)); else if ('u' in m) { q.u = num(m.u, 1.6); q.v = num(m.v, 1.6); } else if ('ax' in m) { q.ax += num(m.ax, 3); q.ay += num(m.ay, 3); if ('el' in m) q.el = num(m.el, 1.2); } else { const x = num(m.x, 1), y = num(m.y, 1), l = Math.max(1, Math.hypot(x, y)); q.x = x / l; q.y = y / l; } }
      else if (m.t === 'hit') { if ('hold' in m) q.hold = !!m.hold; else if ('p' in m) q[m.n === 2 ? 'sR' : 'sL'] = num(m.p, 1); else q[m.sw ? 'swing' : m.n === 2 ? 'act2' : 'act'] = true; }
      else if (begun || sent[k]) return;
      else if (m.t === 'sel' && rolesOf(k)?.some((r) => r.v === m.v)) { pick[k] = m.v; ready.delete(k); how(k); how(mate(k)); }
      else if (m.t === 'act' && can(k) && !ready.has(k)) { ready.add(k); how(k); }
    } };
    tell(game.b, 'TV를 봐 주세요'); say(game.b); await nap(1300 / speed); load.textContent = `${game.b} 준비하는 중`; tv.classList.add('wipe', 'load'); sfx('swish'); loop('island', 0); await nap(650); say('');
    const r = await run({ host, kinds, teams, king, hunters: king && kinds.filter((k) => k !== king), rig, fabrics, seed: (seed + g.S.round * 7919) & 0xffffff, team }); now = null; closeDemo(host); loop('island', 1); return team.result(r);
  }
  return { choose, play, get now() { return now; } };
}
/** 게임이 준 결과 → 결과 화면의 줄과 사람끼리의 순서·체력. 단독 페이지(solo-team.js)도 같이 씀 */
export function verdict({ info, team, teams, king, look, human, who }, r) {
  const row = (k, label, s) => ({ k, label, who: who(k), stam: s });
  if (team) { const win = [r.mvp, ...r.win.filter((k) => k !== r.mvp)].filter(human), lose = r.lose.filter(human), stam = {}; win.forEach((k, i) => (stam[k] = TEAM_STAM.win + (i ? 0 : TEAM_STAM.mvp))); lose.forEach((k) => (stam[k] = TEAM_STAM.lose)); return { title: `${info.teams[r.winnerTeam]} 승리`, big: `${info.teams[r.winnerTeam]} 승리`, order: [...win, ...lose], won: win, stam, rows: [...win.map((k) => row(k, '승', stam[k])), ...lose.map((k) => row(k, '패', stam[k]))] }; }
  if (king) { const T = r.kingWin ? KING_STAM.kingWin : KING_STAM.huntWin, H = r.hunters.filter(human), stam = { [king]: T.king }; H.forEach((k) => (stam[k] = T.hunter)); const order = r.kingWin ? [king, ...H] : [...H, king]; return { title: r.kingWin ? '왕 승리' : '사냥꾼 승리', big: r.kingWin ? '왕 승리' : '사냥꾼 승리', order, won: r.kingWin ? [king] : H, stam, bonus: r.kingWin ? null : H[0], rows: order.map((k) => row(k, k === king ? '왕' : '사냥꾼', stam[k])) }; }
  const order = r.filter(human); return { title: '결과', big: `${look[order[0]].slot + 1}P 1등`, order, rows: order.map((k, i) => row(k, `${i + 1}등`, STAM[i])) };
}
const zero = () => ({ x: 0, y: 0, act: false, act2: false, swing: false, hold: false, ax: 0, ay: 0, el: null, sL: 0, sR: 0, u: null, v: null, vo: 0 });
