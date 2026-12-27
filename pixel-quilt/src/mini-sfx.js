// 미니게임의 소리(2026-12-24): 규칙이 낸 사건(S.events) → 소리. 게임마다 miniSfx('이름', 사건, S) 한 줄로 부름. 소리를 바꾸거나 크기를 고칠 때는 이 표만 고침.
// 한쪽 값 = 소리 이름, [이름, {v 크기, r 높이, d 몇 초 뒤}], 또는 함수(사건, S)
import { sfx, loop } from './sfx.js';
const v = (n, k, o) => [n, { v: k, ...o }], hits = (n, count, gap, k = 1) => { for (let i = 0; i < count; i++) sfx(n, { v: k, d: i * gap }); };
const BUMP = v('boat-bump', 0.9), near = (S, e, r) => S.boats.some((b) => Math.hypot(b.x - e.x, b.y - e.y) < r), ahead = (S, e) => S.boats.some((b) => b.path === 1 && Math.abs(e.s - b.s) < 30);
const T = {
  potato: {
    spawn: 'appear-up', give: 'hot', boom: 'boom', jump: v('jump', 0.7), land: v('land', 0.4), bump: v('hit-soft', 0.8), tag: () => { sfx('hit-soft', { v: 0.7 }); sfx('stretch', { v: 0.8, r: 1.15 }); sfx('hot', { d: 0.1 }); sfx('flop', { v: 0.5, r: 1.3, d: 0.42 }); }, beat: (e) => sfx('land', { v: 0.35 + 0.6 * e.hot, r: 0.75 + 0.5 * e.hot }), burn: v('hit-soft', 0.8), collapse: 'rock', sparkUp: v('cloud', 0.6),
    tentIn: 'appear-down', tentOut: 'appear-up', palletDown: v('hit-hard', 0.8), palletHit: 'hit-hard', haunt: 'ghost',
    mush: () => { sfx('stretch', { v: 0.6, r: 1.3 }); sfx('appear-up', { v: 0.8, d: 0.04 }); }, yarnPush: v('swish', 0.6), yarnLand: v('flop', 0.7), yarnWall: v('hit-soft', 0.45), yarnHit: 'hit-hard', yarnGone: v('cloud', 0.6), yarnBack: v('appear-up', 0.4), yarnSea: v('splash', 0.8),
  },
  raft: {
    jump: v('jump', 0.8), land: v('land', 0.6), push: v('swish', 0.6), pushHit: 'hit-soft', bump: v('hit-soft', 0.4), bigHit: 'hit-hard', smallHit: v('hit-soft', 0.5), ripHit: v('hit-soft', 0.6), big: (e) => sfx(e.onRaft ? 'land' : 'splash', { v: 0.7 }), fishBreak: v('chew', 0.7), small: (e) => { if (!e.onRaft) sfx('splash', { v: 0.3 }); },
    chew: 'chew', drift: v('splash', 0.6), waveWarn: v('wave', 0.8, { d: 0.6 }), swellWarn: v('wave', 1, { d: 0.5 }), floatSpawn: 'appear-up', floatGone: v('splash', 0.5), splash: 'splash', ghost: v('ghost', 1, { d: 0.4 }), hop: v('splash', 0.7),      // 파도 소리는 1초쯤에 철썩: 뗏목에 닿을 때(예고 1.6초)에 맞춤
  },
  fish: {
    drop: v('jump', 0.6), bump: (e) => { if (e.v > 0.7) sfx('hit-soft', { v: Math.min(0.5, e.v * 0.2) }); }, gear: v('wheel-tick', 0.5), steam: () => hits('shake', 9, 0.32, 0.8), swap: 'lever', hop: 'jump', land: v('land', 0.7), catch: () => { sfx('hole'); sfx('get', { d: 0.25 }); }, wrong: 'fail', fall: v('splash', 0.9, { d: 0.15 }), shuffle: v('lever', 0.7),
    storm: () => { loop('wind', 1); sfx('swish'); }, gust: v('swish', 0.8),
  },
  boat: {
    stroke: v('row', 0.7), throw: v('water-shot', 0.7), soaked: () => { sfx('splash'); sfx('hit-soft', { v: 0.7 }); }, plop: v('splash', 0.2), ballhit: v('hit-soft', 0.5), break: (e) => sfx(e.kind === 'balloon' ? 'cloud' : 'hit-hard', { v: 0.9 }), dry: v('fail', 0.3),
    splashdown: 'splash', land: v('splash', 0.8), wheel: 'splash', wave: v('splash', 0.5), fall: v('fall', 0.8), lift: 'appear-up', hop: v('jump', 0.8), whirl: v('swish', 0.8), whirlend: v('swish', 0.5), bees: 'bee', finish: 'get', stalfall: (e, S) => { if (ahead(S, e)) sfx('rock', { v: 0.8 }); }, treedown: (e, S) => { if (near(S, e, 10)) { sfx('hit-hard'); sfx('splash', { v: 0.8, d: 0.05 }); } },
    thud: (e) => { if ((e.k ?? 0.5) > 0.35) sfx('hit-soft', { v: 0.3 + 0.5 * e.k }); }, bank: v('boat-bump', 0.5), bump: BUMP, rock: BUMP, trunk: BUMP, dam: BUMP, stal: BUMP, crown: BUMP, log: BUMP,
  },
  fog: {
    light: (e) => sfx(e.empty ? 'fail' : 'tap', { v: 0.6 }), pick: 'get', open: () => { sfx('lever'); sfx('appear-up', { d: 0.25 }); }, catch: 'ghost-caught', miss: 'swish', flash: 'flash',
  },
  hide: {
    lift: v('swish', 0.5), bonk: (e) => sfx(e.hit ? 'hammer-hit' : 'hammer-miss', { v: e.hit ? 1 : 0.8 }), rustle: v('bush', 0.8), meow: 'mouse', tired: v('fail', 0.4), gust: v('swish', 0.8), flash: v('bush', 0.6), phase: (e) => { loop('wind', e.phase === 'sunset' ? 1 : 0); loop('night', e.phase === 'night' ? 1 : 0); },
  },
  catnip: {
    throw: v('swish', 0.6), throwBig: () => { sfx('stretch', { v: 0.8 }); sfx('swish', { d: 0.15 }); }, filled: v('water-shot', 0.4), burst: 'balloon', burstBig: () => { sfx('balloon', { r: 0.7 }); sfx('splash', { d: 0.04 }); }, soak: v('flop', 0.9, { d: 0.25 }), slip: v('swish', 0.35), dig: v('stretch', 0.18), tug: v('tap', 0.6), harvest: (e) => { sfx('hole', { v: 0.6 }); sfx('get', { v: e.gold ? 0.9 : 0.45, d: 0.08 }); if (e.gold) sfx('crown2', { v: 0.6, d: 0.1 }); },
    punch: v('swish', 0.4), slap: 'hit-soft', spill: (e) => { for (let i = 0; i < Math.min(5, e.n); i++) sfx('land', { v: 0.5, d: 0.08 + i * 0.07 }); }, pick: v('get', 0.4), bank: (e) => { sfx('hole', { v: 0.6 }); sfx('get', { v: 0.5 + e.v * 0.08, d: 0.1, r: 0.95 + e.v * 0.04 }); }, bigReady: v('appear-up', 0.6), full: v('fail', 0.25), reflect: () => { sfx('hit-hard', { v: 0.8 }); sfx('swish', { d: 0.05 }); }, kingWet: () => { sfx('splash'); sfx('fail', { v: 0.6, d: 0.1 }); }, dodge: v('splash', 0.35), gold: v('turn', 0.7), block: v('boat-bump', 0.6), break: () => { sfx('boat-bump'); sfx('splash', { v: 0.5 }); }, flood: 'wave',
  },
  dog: {
    pick: (e) => sfx('get', { v: 0.25 + e.v * 0.08, r: 0.92 + e.v * 0.06 }), punch: v('swish', 0.5), miss: v('stretch', 0.25), charge: (e) => sfx('stretch', { v: 0.3 + 0.1 * e.k, r: 0.8 + 0.2 * e.k }), slap: (e) => sfx(e.pw > 1 ? 'hit-hard' : 'hit-soft', { v: 0.5 + 0.15 * e.pw }), land: (e) => sfx('flop', { v: e.k > 0.09 ? 1 : 0.45 }), kick: v('tap', 0.8), clang: () => { sfx('bell-score1', { v: 0.8, r: 0.62 }); sfx('hit-soft', { v: 0.6 }); }, bump: v('hit-soft', 0.3),
    snore: 'dog-snore', hush: v('cloud', 0.3), wake: 'dog-wake', hunt: 'dog-growl', aim: v('stretch', 0.7), stomp: 'dog-stomp', flat: v('flop', 0.9), pop: 'appear-up', pour: () => { for (let i = 0; i < 5; i++) sfx('land', { v: 0.5, d: 0.1 + i * 0.07 }); },
  },
  mugung: {
    chop: 'mugung-chop', twitch: v('swish', 0.5), turn: 'mugung-turn', look: v('drum', 0.0), back: v('swish', 0.4), punch: v('swish', 0.5), miss: v('stretch', 0.35), slap: 'hit-soft', lane: v('jump', 0.3),
    caught: v('fail', 0.7), hit: () => { sfx('hit-hard'); sfx('flop', { d: 0.42 }); }, box: v('hole', 0.6), boxOff: () => { sfx('hit-soft', { v: 0.7 }); sfx('appear-up', { v: 0.6, d: 0.05 }); }, squeak: 'floor', laser: v('flash', 0.35), chase: v('mouse', 0.5), boat: () => { sfx('turn', { v: 0.8 }); sfx('splash', { v: 0.5, d: 0.3 }); }, goal: (e) => { sfx('get'); sfx(`crown${Math.min(3, e.n)}`, { v: 0.6, d: 0.1 }); },
  },
  course: {
    jump: v('jump', 0.6), land: (e) => sfx('land', { v: Math.min(0.6, 0.2 + e.v * 0.08) }), boing: () => { sfx('stretch', { v: 0.6, r: 1.3 }); sfx('appear-up', { v: 0.8, d: 0.04 }); }, punch: v('swish', 0.45), slap: 'hit-soft', splash: 'splash', swept: v('fall', 0.6), launch: () => { sfx('lever', { v: 0.8 }); sfx('swish', { d: 0.06 }); }, drop: v('flop', 0.45),
    nip: () => { sfx('get', { v: 0.7 }); sfx('appear-up', { v: 0.5, d: 0.08 }); }, warn: v('wave', 0.22), drench: () => { sfx('splash', { v: 0.7 }); sfx('hit-soft', { v: 0.6 }); }, rain: () => { sfx('wave', { v: 0.7 }); loop('water', 0.8); }, goal: (e) => { sfx('get'); sfx(`crown${Math.max(1, 4 - e.n)}`, { v: 0.7, d: 0.1 }); }, end: () => loop('water', 0),
  },
  dye: {
    want: v('turn', 0.7), pour: v('water-shot', 0.3), drip: v('land', 0.22), stir: 'stir', full: v('fail', 0.25), dip: () => { sfx('stretch', { v: 0.4 }); sfx('splash', { v: 0.6, d: 0.35 }); sfx('appear-up', { v: 0.5, d: 1.05 }); }, fling: v('swish', 0.6), plop: (e) => sfx(e.hit ? 'splash' : 'land', { v: e.hit ? 0.6 : 0.4 }), score: () => { for (let i = 0; i < 4; i++) sfx('get', { v: 0.45, d: 0.15 + i * 0.25, r: 0.9 + i * 0.08 }); sfx('crown2', { v: 0.6, d: 1.25 }); },
  },
  grill: {
    puff: v('cloud', 0.55), gasp: v('fail', 0.3), water: () => { sfx('splash', { v: 0.5 }); sfx('swish', { v: 0.5, d: 0.08, r: 0.7 }); }, spark: v('hit-soft', 0.4, { r: 1.3 }), burn: v('fail', 0.22), raw: v('flop', 0.45), next: (e) => { sfx('land', { v: 0.6 }); if (e.king) sfx('turn', { v: 0.8, d: 0.1 }); },
    take: (e) => { sfx('swish', { v: 0.5 }); if (e.q) { sfx('get', { v: e.q === 3 ? 0.8 : 0.45, d: 0.4, r: e.q === 3 ? 1.05 : 0.9 }); if (e.king) sfx('crown2', { v: 0.7, d: 0.5 }); } else sfx('fail', { v: 0.5, d: 0.4 }); }, swap: () => { sfx('lever'); sfx('swish', { d: 0.3 }); }, swapped: v('go', 0.5), gull: 'gull', sit: v('land', 0.7), shoo: v('shake', 0.6), flee: v('appear-up', 0.6), steal: () => { sfx('gull-steal'); sfx('swish', { v: 0.9, d: 0.1 }); },
  },
  yarn: {
    charge: v('stretch', 0.22), jump: (e) => sfx('jump', { v: 0.5 + 0.35 * e.k, r: 1.12 - 0.22 * e.k }), land: (e) => sfx('land', { v: e.step === 'land' ? 0.45 : 0.65 }), fall: v('fall', 0.5), splash: (e) => sfx('splash', { v: Math.min(1, 0.35 + e.v * 0.14) }), out: () => sfx('splash', { v: 0.5, r: 1.2 }), saved: v('appear-up', 0.8), taut: (e) => sfx('stretch', { v: Math.min(0.9, 0.35 + e.over * 0.8), r: 1.15 - Math.min(0.4, e.over * 0.5) }), drop: (e) => { if (e.pulled) sfx('fail', { v: 0.5 }); }, thud: v('hit-soft', 0.5), ouch: 'hit-hard',
    crack: v('rock', 0.3), break: v('rock', 0.6), grow: v('appear-up', 0.25), mad: v('cloud', 0.6), dive: v('splash', 0.6), rest: (e) => { if (!e.goal) sfx('get', { v: 0.7 }); }, wash: v('fail', 0.6), back: v('appear-up', 0.7), finish: () => { sfx('get'); sfx('crown3', { d: 0.12 }); },
  },
  pull: {
    flip: 'pole', burst: (e) => sfx('repel', { v: 0.5 + 0.5 * e.k }), catch: (e) => { sfx('get', { v: 0.3 + e.v * 0.07, r: 0.9 + e.v * 0.05 }); }, fall: () => { sfx('fall', { v: 0.8 }); sfx('splash', { d: 0.45 }); }, back: v('appear-up', 0.6), pick: v('get', 0.6), crab: 'appear-up', crabFlip: v('pole', 0.4, { r: 0.8 }),
    tideWarn: v('wave', 0.7), tide: 'wave', king: () => { sfx('splash'); sfx('turn', { d: 0.3, v: 0.8 }); }, kingGot: () => { sfx('splash'); sfx('crown3', { d: 0.15 }); }, shoalGo: v('splash', 0.25),
  },
  bell: {
    pick: 'bell-pick', net: 'net', wiggle: 'net-wiggle', fall: 'hole', pop: 'appear-up', creak: 'floor', crack: v('floor', 0.8), boom: 'cannon', tilt: () => hits('rock', 2, 1.6), bump: 'hit-hard', free: 'appear-up', alert: 'ghost-alert', catch: 'ghost-caught',
    score: (e, S) => { const c = pour[e.who], n = c && S.t - c.t < 0.6 ? Math.min(8, c.n + 1) : 1; pour[e.who] = { t: S.t, n }; sfx(`bell-score${n}`); },
  },
}, pour = {}, walk = {};
export function miniSfx(game, e, S) { const f = T[game][e.type]; if (!f) return; if (typeof f === 'function') f(e, S); else if (Array.isArray(f)) sfx(...f); else sfx(f); }
/** 방울 훔치기: 규칙이 퍼뜨리는 소리 물결에서 발소리·방울 소리·유령 흥얼거림을(보이는 물결과 같은 순간). 방울은 두 걸음에 한 번, 많이 들었으면 겹쳐서 */
export function bellWave(w, S) {
  if (w.kind === 'hum') { sfx('ghost-hum', { v: 0.7 }); return; } if (w.by === 'ghost' || (w.kind !== 'step' && w.kind !== 'jingle')) return; const p = S.players.find((q) => q.kind === w.by); if (!p || p.hole > 0 || p.net || w.x !== p.x || w.y !== p.y) return;
  const k = p.sneak ? 0.45 : 1; sfx('step', { v: k }); if (!p.bells || (walk[w.by] = !walk[w.by])) return; sfx('bell-jingle', { v: 0.8 * k }); if (p.bells > 2) sfx('bell-jingle', { v: 0.45 * k, d: 0.07 }); if (p.bells > 5) sfx('bell-jingle', { v: 0.35 * k, d: 0.15 });
}
/** 게임이 도는 동안 깔리는 소리: 종이배 물, 군고구마 장작, 꼬치 장작과 생선 굽는 소리(자글). 바람(폭풍, 노을)과 밤 풀벌레는 그때의 사건이 켬. off = 게임이 끝났거나 닫힘 */
export const miniLoop = (game, on) => { const n = { boat: 'water', potato: 'fire', grill: 'fire' }[game]; if (game === 'grill') loop('sizzle', on ? 0.9 : 0); if (n) loop(n, on ? 1 : 0); else if (!on) { loop('wind', 0); loop('night', 0); } };
/** 셋·둘·하나, 시작, 남은 10초 째깍, 끝. 화면을 그릴 때마다 불러도 바뀐 순간에만 남. solo = 단독 시험 페이지(여러 명이면 등수는 mini-hud.js 가 북소리 뒤에) */
export function createFlow(game, solo) {
  let was = ''; const once = (k, f) => { if (was !== k) { was = k; f(); } };
  return (phase, { count, left } = {}) => { if (!was && (game === 'potato' || game === 'grill') && phase !== 'end') miniLoop(game, true);      // 장작은 시연부터 끝까지
    if (phase === 'count') once(`n${count}`, () => sfx(count ? 'count' : 'go')); else if (phase === 'end') once('end', () => { sfx('end'); if (game !== 'boat') miniLoop(game, false); if (solo) sfx('fanfare', { d: 0.9 }); }); else if (phase === 'go') { const s = left == null ? 99 : Math.ceil(left); if (!was.startsWith('g')) { was = 'g99'; miniLoop(game, true); } else if (s <= 10 && s > 0) once(`g${s}`, () => sfx(s % 2 ? 'tick1' : 'tick2')); } };
}
