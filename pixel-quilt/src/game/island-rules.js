// 냥봉섬 말판 규칙 (2026-12-17, 기획서 5장 「냥봉섬 말판 규칙」 2026-12-14~16 결정)
// 화면과 따로 떼어 둠: TV + 휴대폰 연결에서도 그대로 씀. 이전 냥봉산 규칙은 board-rules.js(그대로 둠, 지금 board-game.html 이 씀).
//
// 이전 규칙과 달라진 것
// - 판 길이: 짧은 판 20칸(기본)·긴 판 30칸, 라운드 제한 없음. 해변 큰 갈림길 → 운과 안전 길(칸 많고 쌈)·실력과 위험 길(칸 적고 비쌈). 어느 쪽이 어느 길인지(luck)는 판마다 다름(2026-12-23)
// - 발판의 모양(cost 1·2·3 = 낮고 가까움 ~ 높고 멂)과 드는 체력(real)은 대체로 같지만 섞임: 낮은데 비쌈(trap 3~4) · 높거나 먼데 쌈(gift 1). 아무도 안 밟은 칸은 모름
// - 갈림길(forks)마다 이정표(누가 지나가면 signs 에 들어감)와 구름(fog: 앞 두 칸 뒤 ~ 쉼터 앞, 누가 뛰어든 칸만 걷힘)
// - 쉼터 선반 5칸마다, 추락하면 바로 아래 쉼터 선반. 대결·냥펀치에서 지면 '지나온 길로' 2칸 아래
// - 덩굴: 체력 3으로 3칸 위로 한 번에(길마다 하나), 겉보기와 다르지 않음
// - 왕관 칸 길마다 3개, 상자 칸 길마다 2개(긴 판 3개), 장치 칸 3개(숲 벌집·절벽 레버·두 귀 종)
// - 돌아가는 돌다리(절벽): 라운드마다 건너기 → 지름길 → 막힘
// - 2라운드마다 미니게임 뒤 사건 하나(밀물·밤바람·까마귀·낙석)
// - 제단: 왕관 3개 없이 오면 제단 앞에서 기다림. 누가 제단 앞에 있으면 그다음 미니게임 1등이 왕관 1개
// - 아이템 10 + 희귀 2 (밧줄은 아직 상자에서 안 나옴)
import { makeRng } from './board-rules.js';
export { makeRng };

export const STAM = [10, 9, 8, 7];
export const STAM_MAX = 10;
export const TEAM_STAM = { win: 9, lose: 7, mvp: 1 };
export const KING_STAM = { kingWin: { king: 10, hunter: 7 }, huntWin: { king: 7, hunter: 10 } };   // 2026-12-18 사용자 결정
export const DICE_MAX = 6;
export const BAG_MAX = 2;
export const WIN_CROWNS = 3;
// 두 길의 성격(20칸 판 기준, 긴 판은 칸 수에 맞춰 늘림). sects = 구간별 칸 수, looks = 모양 1·2·3 의 수, trap·gift = 모양과 다른 칸의 수 (밸런스는 나중에)
export const ROAD = {
  luck: { sects: [3, 6, 7, 4, 3, 1], looks: [9, 8, 8], trap: 2, gift: 3 },
  risk: { sects: [3, 4, 5, 2, 2, 1], looks: [3, 3, 12], trap: 3, gift: 3 },
};
export const TRAP4 = 0.3;       // 낮은데 비싼 칸이 3이 아니라 4일 확률
const SMALL = { trap: 0.35, gift: 0.15 };   // 작은 갈림길의 위험한 갈래에서 모양과 다를 확률
export const SEEN = 2;          // 갈림길에서 구름 없이 보이는 칸 수
export const BOO_P = 0.05;      // 깜짝 칸
export const SHELF_EVERY = 5;   // 쉼터 선반 간격(칸)
export const LENS_CELLS = 5;    // 돋보기로 진짜 값이 보이는 칸 수
export const CHURU_MAX_P = 0.15;   // 츄르가 드물게 체력 최대가 될 확률 (임시)
export const EVENT_EVERY = 2;   // 사건은 2라운드마다
export const BRIDGE = ['cross', 'short', 'closed'];   // 건너기 → 지름길 → 막힘
export const BRIDGE_NAME = { cross: '건너기', short: '지름길', closed: '막힘' };
export const BRIDGE_SAY = { cross: '왼쪽 길과 오른쪽 길을 이어요', short: '3칸 위로 바로 가요', closed: '다리 위에서 못 움직여요' };

/** 아이템 (기획서 7장 2026-12-16 정리). target: 다른 고양이를 지목하는지, now: 열자마자 발동 */
export const ITEMS = {
  churu: { name: '츄르', cat: 'climb', desc: '체력 +3 (드물게 체력 최대)' },
  claw: { name: '발톱 갈기', cat: 'climb', desc: '이번 차례 칸마다 체력 소모 -1' },
  cushion: { name: '푹신 쿠션', cat: 'climb', desc: '한 번, 떨어지거나 밀려도 1칸만' },
  catnip: { name: '캣닢', cat: 'climb', desc: '주사위를 두 번 굴려 고르기' },
  lens: { name: '돋보기', cat: 'climb', desc: `이번 차례 앞 ${LENS_CELLS}칸의 진짜 체력이 보임` },
  punch: { name: '냥펀치', cat: 'attack', desc: '지목한 고양이와 5초 힘겨루기', target: true },
  furball: { name: '털뭉치', cat: 'attack', desc: '던지기: 맞은 고양이는 다음 차례 체력 -2', target: true },
  rope: { name: '밧줄', cat: 'help', desc: '(다음 단계) 다른 고양이와 1라운드 묶임', target: true, off: true },
  cucumber: { name: '오이', cat: 'dud', desc: '고른 고양이 앞 칸에 오이. 나만 빼고 누구든 밟으면 추락', target: true, now: true },
  empty: { name: '빈 상자', cat: 'dud', desc: '다음 차례를 쉬는 대신 그동안 냥펀치를 안 맞음', now: true },
  crown: { name: '왕관 조각', cat: 'rare', desc: '왕관 1개', now: true },
  swap: { name: '상자 바꿔치기', cat: 'rare', desc: '무작위 고양이와 자리 맞바꾸기' },
};
/** 분류별 확률: 미니게임 1등 → 꼴찌 사이를 등수로 나눔. 희귀는 왕관·바꿔치기 반반 → 왕관 1등 약 1%·꼴찌 약 5% (임시) */
const ODDS_FIRST = { climb: 45, attack: 36, dud: 17, rare: 2 };
const ODDS_LAST = { climb: 40, attack: 35, dud: 15, rare: 10 };

// ---------------------------------------------------------------------------
// 말판 모양 (발판을 섬에 놓기 전의 추상 말판: 칸·연결·체력·특별한 칸)
const SECTS = ['beach', 'forest', 'cliff', 'face', 'ears', 'altar'];
export const SECT_NAME = { beach: '해변', forest: '숲', cliff: '절벽', face: '얼굴 벽', ears: '두 귀', altar: '제단' };
export const LAYOUTS = 6;   // 판 길이마다 미리 만든 배치 6개

/**
 * 냥봉섬 말판 하나. length 20|30, layout 0~5, luck 'L'|'R'(운과 안전 길이 있는 쪽). 같은 값 = 같은 말판.
 * nodes: {id, kind: start|step|shelf|bridge|front|top, side L|R|null, sect, idx(출발에서 몇 칸), z, y, fall_to, special, alt?, way?(갈림길에서 안내선 옆 -1|1)}
 * edges: {i, from, to, cost(모양 1~3), vine?, bridge?: 'in'|'cross'|'short'}
 * forks: {i, at, rejoin, ways: [{edge, type: 'luck'|'risk', cells: [칸 id]}]}  forks[0] = 해변 큰 갈림길
 */
export function makeIslandRoute({ length = 20, layout = 0, luck = layout % 2 ? 'R' : 'L' } = {}) {
  const rng = makeRng(0x5eed + length * 101 + layout * 7919 + (luck === 'R' ? 40961 : 0));
  const pick = (a) => a[Math.floor(rng() * a.length)], shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const nodes = [], edges = [], forks = [];
  const node = (o) => { const n = { id: nodes.length, special: null, fall_to: null, ...o }; nodes.push(n); return n; };
  const edge = (from, to, cost, extra = {}) => { const e = { i: edges.length, from, to, cost, ...extra }; edges.push(e); return e; };
  const scale = length / 20, S5 = SHELF_EVERY;
  const start = node({ kind: 'start', side: null, sect: 'beach', idx: 0, z: 0, y: 0 });
  const front = node({ kind: 'front', side: null, sect: 'altar', idx: 0, z: 0, y: 0 });
  const top = node({ kind: 'top', side: null, sect: 'altar', idx: 0, z: 0, y: 0 });
  const main = {}, type = { L: luck === 'L' ? 'luck' : 'risk', R: luck === 'L' ? 'risk' : 'luck' };   // side → [칸 id, …] (main[side][k] = 출발에서 k+1칸)
  const opening = pick([[1, 2, 1], [2, 1, 2], [1, 2, 2], [2, 1, 1]]), up = {};   // 두 길의 첫 세 칸은 모양이 같음 · up = 칸까지 쌓인 모양 높이

  for (const side of ['L', 'R']) {
    const R = ROAD[type[side]], sectOf = R.sects.flatMap((n, si) => Array(Math.max(1, Math.round(n * scale))).fill(SECTS[si]));
    const L = sectOf.length, y0 = side === 'L' ? -1 : 1, sum = R.looks.reduce((a, b) => a + b, 0), deck = [];
    R.looks.forEach((n, i) => { for (let j = 0; j < Math.round(n / sum * (L + 1)); j++) deck.push(i + 1); });
    while (deck.length < L + 1) deck.push(2);
    for (const c of opening) { const j = deck.indexOf(c); deck.splice(j < 0 ? 0 : j, 1); }
    const looks = [...opening, ...shuffle(deck)], chain = []; let prev = start, z = 0;
    for (let k = 1; k <= L; k++) {
      const c = looks[k - 1]; z += c * 0.45;
      const n = node({ kind: k % S5 === 0 ? 'shelf' : 'step', side, sect: sectOf[k - 1], idx: k, z, y: y0 * (1 + 0.15 * Math.sin(k)) });
      edge(prev.id, n.id, c); chain.push(n.id); prev = n; up[n.id] = z / 0.45;
    }
    edge(prev.id, front.id, looks[L] || 2);
    main[side] = chain;
    // 떨어질 자리: 바로 아래 쉼터 선반(없으면 출발)
    let rest = start.id;
    for (const id of chain) { nodes[id].fall_to = rest; if (nodes[id].kind === 'shelf') rest = id; }
  }
  const outs = (id) => edges.filter((e) => e.from === id), into = (id) => edges.find((e) => e.to === id && !e.vine && !e.bridge);
  forks.push({ i: 0, at: start.id, rejoin: null, ways: ['L', 'R'].map((s) => ({ edge: into(main[s][0]).i, type: type[s], side: s, cells: main[s].slice(0, S5 - 1) })) });

  // 쉼터에서 쉼터까지 한 토막씩: 가운데 토막 = 돌다리, 나머지 = 작은 갈림길(네 칸짜리 안전한 갈래와 세 칸짜리 위험한 갈래가 다음 쉼터에서 만남)
  const mid = {};
  for (const side of ['L', 'R']) {
    const chain = main[side], n = Math.floor((chain.length - 1) / S5) - 1; mid[side] = Math.max(1, Math.floor((n + 1) / 2));
    for (let s = 1; s <= n; s++) {
      if (s === mid[side]) continue;
      const at = chain[s * S5 - 1], cells = chain.slice(s * S5, s * S5 + S5 - 1), rejoin = chain[s * S5 + S5 - 1], w = rng() < 0.5 ? 1 : -1, y0 = side === 'L' ? -1 : 1;
      cells.forEach((id) => { nodes[id].way = w; }); const alt = []; let prev = at;
      for (let j = 0; j < 3; j++) { const m = nodes[cells[j]], a = node({ kind: 'step', side, sect: m.sect, idx: m.idx, z: m.z, y: m.y - y0 * 0.45, alt: true, way: -w, fall_to: at }); edge(prev, a.id, j < 2 ? into(cells[j]).cost : 3); alt.push(a.id); prev = a.id; }
      edge(prev, rejoin, into(rejoin).cost);
      forks.push({ i: forks.length, at, rejoin, ways: [{ edge: into(cells[0]).i, type: 'luck', cells }, { edge: into(alt[0]).i, type: 'risk', cells: alt }] });
    }
  }
  // 제단 앞·제단 높이
  front.idx = Math.max(main.L.length, main.R.length) + 1;
  front.z = Math.max(...nodes.filter((n) => n.side).map((n) => n.z)) + 0.5; top.z = front.z + 0.5; top.idx = front.idx + 1;
  edge(front.id, top.id, 0, { altar: true });

  // 돌다리: 두 길의 가운데 토막 사이. 들어가는 칸 La·Rb → 다리 → (건너기) 양쪽 다음 칸 / (지름길) 양쪽 3칸 위. 높이가 비슷한 칸끼리
  const from = {};
  {
    let best = null; for (const a of [1, 2]) for (const b of [1, 2]) { const ia = mid.L * S5 + a, ib = mid.R * S5 + b, d = Math.abs(up[main.L[ia - 1]] - up[main.R[ib - 1]]); if (!best || d < best.d) best = { d, a: ia, b: ib }; }
    const { a, b } = best, La = nodes[main.L[a - 1]], Rb = nodes[main.R[b - 1]]; from.L = a; from.R = b;
    const B = node({ kind: 'bridge', side: null, sect: 'cliff', idx: Math.round((a + b) / 2) + 1, z: (La.z + Rb.z) / 2 + 0.2, y: 0, fall_to: La.fall_to });
    edge(La.id, B.id, 1, { bridge: 'in' }); edge(Rb.id, B.id, 1, { bridge: 'in' });
    edge(B.id, main.L[a], 1, { bridge: 'cross' }); edge(B.id, main.R[b], 1, { bridge: 'cross' });
    edge(B.id, main.L[a + 2], 2, { bridge: 'short' }); edge(B.id, main.R[b + 2], 2, { bridge: 'short' });
  }
  // 덩굴: 길마다 하나, 체력 3으로 3칸 위로. 마지막 쉼터 위에 자리가 있으면 거기, 없으면 돌다리 토막
  for (const side of ['L', 'R']) {
    const L = main[side].length, last = Math.floor((L - 1) / S5) * S5, k = L - last >= 4 ? last + 1 : mid[side] * S5 + (from[side] === mid[side] * S5 + 1 ? 2 : 1);
    edge(main[side][k - 1], main[side][k + 2], 3, { vine: true });
  }
  // 특별한 칸 (발판 칸에만, 처음 2칸·마지막 칸 빼고)
  const own = (side) => nodes.filter((n) => n.side === side);   // 갈림길 두 갈래 모두
  const spot = (side, sect, avoid = new Set()) => {
    const c = own(side).filter((n) => n.kind === 'step' && !n.special && n.idx >= 3 && n.idx < main[side].length && (!sect || n.sect === sect) && !avoid.has(n.id));
    return c.length ? pick(c) : null;
  };
  const near = new Set(nodes.filter((n) => n.kind === 'bridge').flatMap((B) => edges.filter((e) => e.to === B.id).map((e) => e.from)));
  const put = (n, sp) => { if (n) n.special = sp; };
  // 숲 벌집: 숲 구간 첫 2칸은 빼고(실제 지형에서는 해변 끝과 겹칠 수 있어서)
  const deep = (side, sect) => new Set(main[side].map((id) => nodes[id]).filter((n) => n.sect === sect).slice(0, 2).map((n) => n.id));
  put(spot('R', 'forest', deep('R', 'forest')) || spot('L', 'forest', deep('L', 'forest')), 'hive');
  put(nodes[[...near].find((id) => nodes[id].side === 'L' && !nodes[id].special)] || spot('L', 'cliff'), 'lever');   // 절벽 레버(돌다리 옆)
  put(spot('R', 'ears') || spot('L', 'ears'), 'bell');   // 두 귀 종
  const boxes = length >= 30 ? 3 : 2;
  for (const side of ['L', 'R']) {
    const Lr = main[side].length, thirds = [[3, Lr / 3], [Lr / 3, (2 * Lr) / 3], [(2 * Lr) / 3, Lr - 1]];
    for (const [a, b] of thirds) {   // 왕관 칸 길마다 3개: 세 토막에 하나씩
      const c = own(side).filter((n) => n.kind === 'step' && !n.special && n.idx >= a && n.idx <= b && n.idx >= 3);
      if (c.length) pick(c).special = 'crown';
    }
    for (let i = 0; i < boxes; i++) put(spot(side), 'box');
  }
  return { length, layout, luck, type, front_idx: front.idx, nodes, edges, forks, start: start.id, front: front.id, top: top.id, main };
}

// ---------------------------------------------------------------------------
/** 게임 하나. kinds = 고양이 이름들(굴리는 순서 아님). 모양과 다른 칸·깜짝 칸은 판마다 새로 정함 */
export function createIslandGame(route, kinds, { seed = Date.now(), surprise = BOO_P, kingGap = null } = {}) {
  const rng = makeRng(seed);
  const N = route.nodes, E = route.edges, OUTALL = {}, IN = {};
  for (const e of E) { (OUTALL[e.from] ||= []).push(e); (IN[e.to] ||= []).push(e); }
  const isStep = (id) => N[id].kind === 'step' || N[id].kind === 'bridge';
  const real = {};   // 엣지 번호 → 진짜 체력
  const how = {};    // 엣지 번호 → 'trap'(낮은데 비쌈: 발판이 들어가거나 솟음) | 'gift'(높거나 먼데 쌈: 밧줄·접이식 다리)
  {
    const plain = (e) => !e.vine && !e.altar && !e.bridge, trap = (e) => { how[e.i] = 'trap'; real[e.i] = e.cost > 1 || rng() < TRAP4 ? 4 : 3; }, gift = (e) => { how[e.i] = 'gift'; real[e.i] = 1; };
    const roads = ['L', 'R'].map((s) => { const on = new Set([route.start, ...route.main[s]]), es = E.filter((e) => plain(e) && on.has(e.from) && (on.has(e.to) || e.to === route.front)); return { es, step: es.filter((e) => N[e.to].kind === 'step'), R: ROAD[route.type[s]], k: route.main[s].length }; });
    const draw = (a, n) => { a = a.slice(); const o = []; while (n-- > 0 && a.length) o.push(a.splice(Math.floor(rng() * a.length), 1)[0]); return o; };
    for (let t = 0; t < 60; t++) {   // 두 길의 체력 합이 10% 안으로 비슷해질 때까지 다시 뽑음
      for (const e of E) { real[e.i] = e.cost; delete how[e.i]; }
      const sums = roads.map(({ es, step, R, k }) => { const f = k / R.sects.reduce((a, b) => a + b, 0), low = step.filter((e) => e.cost === 1), n = Math.round(R.trap * f); draw([...low, ...low, ...step.filter((e) => e.cost === 2)], n).forEach(trap); draw(step.filter((e) => e.cost === 3), Math.round(R.gift * f)).forEach(gift); return es.reduce((a, e) => a + real[e.i], 0); });
      if (Math.abs(sums[0] - sums[1]) <= 0.05 * (sums[0] + sums[1])) break;
    }
    for (const f of route.forks.slice(1)) for (const w of f.ways) if (N[w.cells[0]].alt) for (const e of E) if (plain(e) && w.cells.includes(e.to)) { if (e.cost < 3 ? rng() < SMALL.trap : false) trap(e); else if (e.cost === 3 && rng() < SMALL.gift) gift(e); }
  }
  const fog = new Set(route.forks.flatMap((f) => f.ways.flatMap((w) => w.cells.slice(SEEN))));   // 구름에 가려진 칸
  const signs = new Map();   // 갈림길 번호 → 운과 안전 갈래의 엣지 번호(누가 지나가서 드러남)
  /** 고양이가 길 e 로 뛰어듦: 이정표가 멈추고 그 칸의 구름이 걷힘 */
  const enter = (e) => { fog.delete(e.to); for (const f of route.forks) if (f.at === e.from && !signs.has(f.i) && f.ways.some((w) => w.edge === e.i)) { signs.set(f.i, f.ways.find((w) => w.type === 'luck').edge); return f.i; } return null; };
  const known = new Set();   // 진짜 값이 드러난 엣지
  const boo = new Set(N.filter((n) => n.kind === 'step' && !n.special && rng() < surprise).map((n) => n.id));
  const traps = new Map();   // 오이: 칸 → 놓은 고양이들(놓은 고양이만 안 밟힘, 2026-12-24 사용자). 밟기 전에는 어디에도 안 보임
  const crownsLeft = new Set(N.filter((n) => n.special === 'crown').map((n) => n.id));
  const S = {
    route, N, E, real, how, known, boo, traps, crownsLeft, fog, signs,
    round: 1, phase: 'rank',   // rank → (짝수 라운드) event → (차례마다) turnStart → items → roll(→ pickDice) → choose → move(→ fork) → arrive(→ device) → turnEnd … → over
    bridge: 0,                  // BRIDGE[S.bridge]
    bellBy: null, bellFor: 0,  // 종을 친 고양이와 그 고양이가 고르는 라운드
    players: kinds.map((k) => ({ kind: k, pos: route.start, trail: [], stam: 0, rank: 0, falls: 0, items: [], crowns: 0, cushion: false, furball: 0, rest: false, guard: false })),
    order: [], turn: 0, dice: 0, dice2: null, go: 0, moved: 0, forkPick: null,
    fx: {}, pending: null,      // pending: 멈춘 칸 장치 {type:'lever'}
    winner: null, endReason: null, log: [],
  };
  const P = (k) => S.players.find((p) => p.kind === k);
  const cur = () => P(S.order[S.turn]);
  const at = (p, kind) => N[p.pos].kind === kind;
  const waiting = (p) => at(p, 'front') || at(p, 'top');
  const progress = (p) => { const n = N[p.pos]; return n.side ? n.idx / (route.main[n.side].length + 1) * route.length : at(p, 'front') || at(p, 'top') ? route.length + 0.5 : n.idx / route.front_idx * route.length; };   // 두 길의 칸 수가 달라서 꼭대기까지의 비율로 견줌
  const bstate = () => BRIDGE[S.bridge];
  /** 지금 갈 수 있는 길 (다리는 상태에 따라, 제단으로 오르는 길은 빼고) */
  const OUT = (id) => (OUTALL[id] || []).filter((e) => !e.altar && (!e.bridge || e.bridge === 'in' || e.bridge === bstate()));
  const kingGapN = kingGap ?? Math.round(route.length * 0.2);

  // ---------- 상자 ----------
  function drawItem(rank) {
    const n = S.players.length, t = n > 1 ? (rank - 1) / (n - 1) : 0;
    const w = Object.keys(ODDS_FIRST).map((c) => [c, ODDS_FIRST[c] + (ODDS_LAST[c] - ODDS_FIRST[c]) * t]);
    let r = rng() * w.reduce((a, [, x]) => a + x, 0), cat = w[0][0];
    for (const [c, x] of w) { if ((r -= x) < 0) { cat = c; break; } }
    const pool = Object.keys(ITEMS).filter((k) => ITEMS[k].cat === cat && !ITEMS[k].off);
    return pool[Math.floor(rng() * pool.length)];
  }
  /** 상자 받기 → 열기. 반환 {item, full, now, needTarget} */
  function giveBox(kind) {
    const p = P(kind), item = drawItem(p.rank || S.players.length), def = ITEMS[item];
    if (def.now) {
      if (item === 'crown') { p.crowns++; checkWin(p); return { item, now: true }; }
      if (item === 'empty') { p.rest = true; p.guard = true; return { item, now: true }; }
      if (item === 'cucumber') return { item, now: true, needTarget: true };
    }
    if (p.items.length >= BAG_MAX) return { item, full: true };
    p.items.push(item);
    return { item };
  }
  /** 고를 수 있는 대상: 제단 앞·제단은 빼고, 냥펀치는 발판·다리 위에서 빈 상자로 쉬지 않는 고양이만 */
  function targets(kind, item) {
    return S.players.filter((q) => q.kind !== kind && !waiting(q) && !(item === 'punch' && (q.guard || !isStep(q.pos)))).map((q) => q.kind);
  }
  /** owner(놓은 고양이)가 target 앞 칸에 오이를 숨김 */
  function placeCucumber(target, owner) {
    const q = P(target), placed = [];
    for (const e of OUT(q.pos)) if (N[e.to].kind === 'step') { if (!traps.has(e.to)) traps.set(e.to, new Set()); traps.get(e.to).add(owner); placed.push(e.to); }
    return placed;
  }

  // ---------- 움직임 도우미 ----------
  /** 지나온 길로 n칸 아래(쉼터 선반·출발보다 아래로는 안 감) */
  function back(p, n) {
    for (let i = 0; i < n; i++) {
      if (!isStep(p.pos)) break;
      let prev = p.trail.pop();
      if (prev === undefined) { const e = (IN[p.pos] || []).find((x) => !x.vine && !x.bridge) || (IN[p.pos] || [])[0]; if (!e) break; prev = e.from; }
      p.pos = prev;
    }
    return p.pos;
  }
  /** 바로 아래 쉼터 선반으로 추락 (쿠션이면 1칸만) */
  function fall(p, fromId) {
    if (!isStep(p.pos)) { p.trail = []; p.falls++; return false; }   // 선반·출발에서 뛰다 떨어지면 그 선반 그대로
    if (p.cushion) { p.cushion = false; if (fromId !== undefined && fromId !== p.pos) p.pos = fromId; else back(p, 1); return true; }
    const to = N[p.pos].fall_to ?? (fromId !== undefined ? N[fromId].fall_to : route.start);
    p.pos = to ?? route.start; p.trail = []; p.falls++; return false;
  }
  /** 앞으로 n칸 (밀물). 갈림길이면 무작위, 덩굴·다리는 안 탐. 제단 앞까지 */
  function forward(p, n) {
    for (let i = 0; i < n; i++) {
      if (waiting(p)) break;
      const es = OUT(p.pos).filter((e) => !e.vine && !e.bridge);
      if (!es.length) break;
      const e = es[Math.floor(rng() * es.length)];
      p.trail.push(p.pos); p.pos = e.to; known.add(e.i); enter(e);
    }
    return p.pos;
  }
  const costOf = (e) => Math.max(0, real[e.i] - (S.fx.claw ? 1 : 0));
  const shownOf = (e, lensOn) => Math.max(0, (known.has(e.i) || lensOn ? real[e.i] : e.cost) - (S.fx.claw ? 1 : 0));

  // ---------- 라운드 시작 ----------
  /**
   * 미니게임 결과. ranked = 굴리는 순서(1등부터). stam {고양이: 체력}은 팀전·왕 사냥처럼 등수와 다를 때.
   * 반환 {lastBox, frontCrown(제단 앞 고양이가 있어 1등이 받은 왕관), event(이번에 사건이 있는지), bridge}
   */
  function setRanks(ranked, { stam = null } = {}) {
    if (S.phase !== 'rank') throw new Error('지금은 등수를 정할 때가 아님');
    ranked.forEach((k, i) => { const p = P(k); p.rank = i + 1; p.stam = stam ? stam[k] : STAM[i]; });
    S.order = ranked.slice(); S.turn = 0;
    const res = { lastBox: ranked.at(-1), bridge: bstate() };
    if (S.players.some((p) => at(p, 'front'))) { const w = P(ranked[0]); w.crowns++; res.frontCrown = w.kind; checkWin(w); }
    if (S.bellFor === S.round) { S.bellBy = null; S.bellFor = 0; }
    if (S.phase === 'over') return res;
    res.event = S.round % EVENT_EVERY === 0;
    S.phase = res.event ? 'event' : 'turnStart';
    return res;
  }
  /** 이번 라운드 미니게임을 고르는 고양이(종) 또는 null. 누가 제단 앞에 있으면 2대2 없음 */
  const minigameInfo = () => ({ chooser: S.bellFor === S.round ? S.bellBy : null, noTeam: S.players.some((p) => at(p, 'front')) });

  // ---------- 판 사건 (2라운드마다, 미니게임 뒤 룰렛) ----------
  const EVENTS = ['tide', 'wind', 'crow', 'rock'];
  /** 룰렛: {type, target}. 낙석은 target 의 휴대폰에 '피해!' → rockResult(dodged) */
  function rollEvent(type) {
    if (S.phase !== 'event') throw new Error('사건 차례가 아님');
    type ||= EVENTS[Math.floor(rng() * EVENTS.length)];
    const live = S.players.filter((p) => !waiting(p));
    const lo = () => [...live].sort((a, b) => progress(a) - progress(b) || rng() - 0.5)[0];
    const hi = () => [...live].sort((a, b) => progress(b) - progress(a) || rng() - 0.5)[0];
    let target = null;
    if (type === 'tide') target = lo()?.kind;
    if (type === 'wind') target = hi()?.kind;
    if (type === 'crow') { const rich = [...S.players].sort((a, b) => b.crowns - a.crowns || rng() - 0.5)[0]; target = rich.crowns > 0 ? rich.kind : null; }
    if (type === 'rock') { const c = live.filter((p) => isStep(p.pos)); target = c.length ? c[Math.floor(rng() * c.length)].kind : null; }
    S.event = { type, target };
    return S.event;
  }
  /** 사건 결과 적용. rock 은 {dodged}. 반환 {type, target, from, to, dropAt(까마귀가 떨어뜨린 칸), cushion} */
  function applyEvent({ dodged = false } = {}) {
    if (S.phase !== 'event' || !S.event) throw new Error('사건을 먼저 굴려야 함');
    const { type, target } = S.event, res = { type, target };
    const p = target && P(target);
    if (p) {
      res.from = p.pos;
      if (type === 'tide') forward(p, 2);
      if (type === 'wind') back(p, 1);
      if (type === 'crow') {
        p.crowns--;
        const occ = new Set(S.players.map((q) => q.pos));
        const c = N.filter((n) => n.kind === 'step' && !crownsLeft.has(n.id) && !occ.has(n.id) && !n.special && !fog.has(n.id));   // 구름 속에는 안 떨어뜨림
        const n = c[Math.floor(rng() * c.length)]; crownsLeft.add(n.id); res.dropAt = n.id;
      }
      if (type === 'rock') { res.dodged = dodged; if (!dodged) res.cushion = fall(p, p.trail.at(-1)); }
      res.to = p.pos;
    }
    S.event = null; S.phase = 'turnStart'; S.log.push(res);
    return res;
  }

  // ---------- 차례 ----------
  /** 차례 시작. 반환 {skip, furball, waiting, win} */
  function startTurn() {
    if (S.phase !== 'turnStart') throw new Error('차례 시작이 아님');
    const p = cur();
    S.fx = {}; S.dice = 0; S.dice2 = null; S.go = 0; S.pending = null;
    if (at(p, 'front') && checkWin(p)) return { win: true };
    if (p.rest) { p.rest = false; p.guard = false; S.phase = 'turnEnd'; return { skip: true }; }
    let fur = 0;
    if (p.furball) { fur = Math.min(p.stam, p.furball); p.stam -= fur; p.furball = 0; }
    S.phase = 'items';
    return { skip: false, furball: fur, waiting: waiting(p), stuck: at(p, 'bridge') && bstate() === 'closed' };
  }
  function useItem(idx, target) {
    if (S.phase !== 'items') throw new Error('지금은 아이템을 쓸 때가 아님');
    const p = cur(), item = p.items[idx];
    if (!item) throw new Error('없는 아이템');
    const def = ITEMS[item];
    if (def.off) throw new Error('아직 못 쓰는 아이템');
    if (def.target && !targets(p.kind, item).includes(target)) throw new Error('고를 수 없는 대상');
    p.items.splice(idx, 1);
    const res = { item, target };
    switch (item) {
      case 'churu': if (rng() < CHURU_MAX_P) { p.stam = Math.max(p.stam, STAM_MAX); res.max = true; } else p.stam += 3; break;
      case 'claw': S.fx.claw = true; break;
      case 'cushion': p.cushion = true; break;
      case 'catnip': S.fx.catnip = true; break;
      case 'lens': S.fx.lens = true; res.lens = lensView(); break;
      case 'furball': P(target).furball += 2; break;
      case 'swap': {
        const others = S.players.filter((q) => q !== p && !waiting(q));
        if (others.length) { const q = others[Math.floor(rng() * others.length)]; [p.pos, q.pos] = [q.pos, p.pos]; p.trail = []; q.trail = []; res.target = q.kind; res.swapped = true; }
        break;
      }
      case 'punch': res.duel = { a: p.kind, b: target, why: 'punch' }; break;
    }
    if (at(p, 'front')) checkWin(p);
    return res;
  }
  /** 돋보기: 앞 5칸(갈림길이면 갈래마다)의 진짜 체력을 드러냄 */
  function lensView() {
    const shown = [];
    const walk = (id, d) => { if (d >= LENS_CELLS) return; for (const e of OUT(id)) { known.add(e.i); fog.delete(e.to); shown.push(e.i); if (isStep(e.to) || N[e.to].kind === 'shelf') walk(e.to, d + 1); } };
    walk(cur().pos, 0);
    return shown;
  }
  function endItems() {
    if (S.phase !== 'items') return S.phase;
    const p = cur();
    if (waiting(p) || !OUT(p.pos).length) { S.phase = 'turnEnd'; return waiting(p) ? 'waiting' : 'stuck'; }
    S.phase = 'roll'; return 'roll';
  }
  function roll(value) {
    if (S.phase !== 'roll') throw new Error('지금은 주사위를 굴릴 때가 아님');
    const one = () => 1 + Math.floor(rng() * DICE_MAX);
    S.dice = value ?? one();
    if (S.fx.catnip) { S.dice2 = one(); S.phase = 'pickDice'; return [S.dice, S.dice2]; }
    S.phase = 'choose';
    return [S.dice];
  }
  function pickDice(v) {
    if (S.phase !== 'pickDice') throw new Error('주사위 고르기가 아님');
    S.dice = v; S.phase = 'choose';
  }
  /** 앞으로 보이는 길: 갈림길이 나오면 멈춤. cost = 보이는 체력(밟힌 칸·돋보기면 진짜 값), known = 진짜 값인지 */
  function preview(max = S.dice || DICE_MAX) {
    const out = []; let id = cur().pos;
    for (let i = 0; i < max; i++) {
      const es = OUT(id);
      if (!es.length) break;
      if (es.length > 1) { out.push({ fork: true, at: id }); break; }
      const e = es[0];
      out.push({ to: e.to, cost: shownOf(e), known: known.has(e.i), front: N[e.to].kind === 'front', shelf: N[e.to].kind === 'shelf', fog: fog.has(e.to), special: N[e.to].special, crown: crownsLeft.has(e.to) });
      id = e.to;
      if (N[id].kind === 'front') break;
    }
    return out;
  }
  /** 모든 칸이 보이므로 갈림길 너머까지: 지금 자리에서 max칸 안의 갈래 나무. [{i(갈래 번호), to, cost, known, vine, bridge, special, crown, front, shelf, steps, next:[…]}] */
  function lookahead(max = S.dice || DICE_MAX, id = cur().pos) {
    if (max <= 0 || N[id].kind === 'front') return [];
    return OUT(id).map((e, i) => {
      const steps = e.vine ? 3 : 1;
      if (steps > max) return null;
      return { i, edge: e.i, to: e.to, cost: shownOf(e), known: known.has(e.i), vine: !!e.vine, bridge: e.bridge || null, special: N[e.to].special, crown: crownsLeft.has(e.to), fog: fog.has(e.to), front: N[e.to].kind === 'front', shelf: N[e.to].kind === 'shelf', steps, next: lookahead(max - steps, e.to) };
    }).filter(Boolean);
  }
  function choose(k) {
    if (S.phase !== 'choose') throw new Error('지금은 칸 수를 고를 때가 아님');
    if (!(k >= 1 && k <= S.dice)) throw new Error('1부터 주사위 수까지만');
    S.go = k; S.moved = 0; S.forkPick = null; S.phase = 'move';
  }
  /** 갈림길 갈래 정보: 갈래마다 앞 2칸의 보이는 체력, 덩굴·다리 표시 */
  function forkOptions(id = cur().pos) {
    return OUT(id).map((e, i) => {
      const peek = [shownOf(e)]; const nx = OUT(e.to)[0];
      if (nx && !e.vine && isStep(e.to)) peek.push(shownOf(nx));
      return { i, to: e.to, peek, vine: !!e.vine, bridge: e.bridge || null, side: N[e.to].side, y: N[e.to].y };
    });
  }
  function pickFork(i) {
    if (S.phase !== 'fork') throw new Error('갈림길이 아님');
    S.forkPick = i; S.phase = 'move';
  }
  /** 한 칸 진행. 반환 {type: 'hop' | 'fall' | 'boo' | 'fork' | 'stop', …}. 덩굴은 한 번에 3칸(이동 칸 수도 3) */
  function next() {
    if (S.phase !== 'move') throw new Error('이동 중이 아님');
    const p = cur();
    if (waiting(p) || S.moved >= S.go) { S.phase = 'arrive'; return { type: 'stop' }; }
    const es = OUT(p.pos);
    if (!es.length) { S.phase = 'arrive'; return { type: 'stop' }; }
    let e = es[0];
    if (es.length > 1) {
      if (S.forkPick === null) { S.phase = 'fork'; return { type: 'fork', at: p.pos, options: forkOptions(p.pos) }; }
      e = es[S.forkPick]; S.forkPick = null;
    }
    const steps = e.vine ? 3 : 1;
    if (e.vine && S.moved + 3 > S.go) { S.phase = 'arrive'; return { type: 'stop', vineShort: true }; }   // 덩굴은 3칸을 남겨야 탐
    const from = p.pos, cost = costOf(e);
    const wasKnown = known.has(e.i), sign = enter(e); known.add(e.i);
    if (cost > p.stam) {   // 체력이 모자람: 매달렸다가 아래 쉼터 선반으로
      const soft = fall(p, from);
      S.phase = 'turnEnd';
      return { type: 'fall', reason: 'stam', edge: e, from, to: p.pos, cost, shown: e.cost, stam: p.stam, cushion: soft, revealed: !wasKnown, how: how[e.i], sign };
    }
    p.stam -= cost; S.moved += steps;
    p.trail.push(from); p.pos = e.to;
    const slip = [...(traps.get(e.to) || [])].some((o) => o !== p.kind);
    if (slip || boo.has(e.to)) {   // 오이·깜짝 칸: 놀라서 추락 → 그 뒤엔 평범한 칸
      const why = slip ? 'cucumber' : 'boo';
      traps.delete(e.to); boo.delete(e.to);
      const soft = fall(p, from);
      S.phase = 'turnEnd';
      return { type: 'boo', why, edge: e, from, at: e.to, to: p.pos, cost, stam: p.stam, cushion: soft, revealed: !wasKnown, how: how[e.i], sign };
    }
    const res = { type: 'hop', edge: e, from, to: e.to, cost, shown: e.cost, stam: p.stam, vine: !!e.vine, revealed: !wasKnown, how: how[e.i], sign };
    if (N[e.to].kind === 'front') { res.front = true; S.phase = 'arrive'; if (checkWin(p)) res.win = true; }
    return res;
  }
  /** 멈춘 칸: 왕관·상자·장치·같은 칸 대결. 반환 {crown, box, hive, lever, bell, duel} */
  function arrive() {
    if (S.phase === 'over') return {};
    if (S.phase !== 'arrive') throw new Error('도착이 아님');
    const p = cur(), n = N[p.pos], out = {};
    if (crownsLeft.has(p.pos)) { crownsLeft.delete(p.pos); p.crowns++; out.crown = true; checkWin(p); }
    if (n.special === 'box') out.box = true;
    if (n.special === 'hive') out.hive = hive(p);
    if (n.special === 'lever') { out.lever = { now: bstate(), choices: BRIDGE.slice() }; S.pending = { type: 'lever' }; }
    if (n.special === 'bell') { S.bellBy = p.kind; S.bellFor = S.round + 1; out.bell = { round: S.bellFor }; }
    if (isStep(p.pos)) {
      const o = S.players.find((q) => q !== p && q.pos === p.pos);   // 빈 상자로 쉬는 고양이도 같은 칸 대결은 함(막아 주는 것은 냥펀치만)
      if (o) out.duel = { a: p.kind, b: o.kind, why: 'same' };
    }
    if (S.phase !== 'over') S.phase = 'arriveDone';
    return out;
  }
  /** 벌집: 같은 길 위아래 2칸 안 다른 고양이가 1칸씩 떨어짐 */
  function hive(p) {
    const me = N[p.pos], hit = [];
    for (const q of S.players) {
      if (q === p || waiting(q) || !isStep(q.pos)) continue;
      const n = N[q.pos];
      if ((n.side === me.side || n.kind === 'bridge') && Math.abs(n.idx - me.idx) <= 2) { const from = q.pos; back(q, 1); hit.push({ kind: q.kind, from, to: q.pos }); }
    }
    return hit;
  }
  /** 레버: 돌다리를 원하는 상태로 (멈춘 고양이가 고름) */
  function setLever(state) {
    if (!S.pending || S.pending.type !== 'lever') throw new Error('레버 칸이 아님');
    const k = BRIDGE.indexOf(state); if (k < 0) throw new Error('없는 다리 상태');
    S.bridge = k; S.pending = null;
    return bstate();
  }
  /** 힘겨루기 결과: 진 쪽은 지나온 길로 2칸 아래(쿠션이면 1칸), 왕관 1개 빼앗김 */
  function duelResult(winner, loser) {
    const w = P(winner), l = P(loser), from = l.pos;
    let soft = false;
    if (l.cushion) { l.cushion = false; soft = true; back(l, 1); } else back(l, 2);
    let stole = false;
    if (l.crowns > 0) { l.crowns--; w.crowns++; stole = true; if (at(w, 'front')) checkWin(w); }
    return { winner, loser, from, to: l.pos, stole, cushion: soft };
  }
  /** 왕관 3개 + 제단 앞 → 제단에 올라 승리 */
  function checkWin(p) {
    if (at(p, 'front') && p.crowns >= WIN_CROWNS && !S.winner) { p.pos = route.top; S.winner = p.kind; S.endReason = 'altar'; S.phase = 'over'; return true; }
    return false;
  }
  /** 다음 차례로. 라운드가 끝나면 rank (다리가 한 칸 돌아감) */
  function nextTurn() {
    if (S.phase === 'over') return S.phase;
    S.pending = null;
    S.turn++; S.dice = 0; S.go = 0; S.fx = {};
    if (S.turn < S.order.length) { S.phase = 'turnStart'; return S.phase; }
    S.round++; S.bridge = (S.bridge + 1) % BRIDGE.length;
    S.phase = 'rank'; S.order = []; S.turn = 0;
    return S.phase;
  }

  // ---------- 미니게임 형식 ----------
  /** 말판 등수(제단 앞 > 출발에서 칸 수, 같으면 왕관 많은 쪽) */
  const boardRank = () => [...S.players].sort((a, b) => progress(b) - progress(a) || b.crowns - a.crowns).map((p) => p.kind);
  function teamStams(r) {
    const stam = {};
    r.win.forEach((k) => (stam[k] = TEAM_STAM.win)); r.lose.forEach((k) => (stam[k] = TEAM_STAM.lose));
    stam[r.mvp] += TEAM_STAM.mvp;
    return { ranked: [r.mvp, ...r.win.filter((k) => k !== r.mvp), ...r.lose], stam };
  }
  S.kingCool = 0;
  /** 왕 사냥 조건: 3마리 이상, 1위와 2위가 판 길이의 20%칸 이상 차이(any = 차이를 안 봄: 제단 앞 라운드), 지난 왕 사냥 뒤 2라운드 지남 */
  function kingCheck(any = false) {
    if (S.players.length < 3 || S.round < S.kingCool) return null;
    const b = boardRank(), gap = progress(P(b[0])) - progress(P(b[1]));
    return any || gap >= kingGapN ? { king: b[0], hunters: b.slice(1), gap } : null;
  }
  const kingUsed = () => { S.kingCool = S.round + 3; };
  function kingStams(r) {
    const t = r.kingWin ? KING_STAM.kingWin : KING_STAM.huntWin, stam = { [r.king]: t.king };
    r.hunters.forEach((k) => (stam[k] = t.hunter));
    return { ranked: r.kingWin ? [r.king, ...r.hunters] : [...r.hunters, r.king], stam };
  }
  /** 새로고침해도 이어 가게 판의 상태를 글로(라운드·사건·차례가 시작될 때만: 그 사이의 것은 담지 않음) ↔ 되살리기. 말판이나 체력이 다른 판의 것이면 오류 */
  const PLAIN = ['round', 'phase', 'bridge', 'bellBy', 'bellFor', 'order', 'turn', 'kingCool', 'winner', 'players'], SETS = { known, boo, crownsLeft, fog }, sig = `${N.length}/${E.length}/${E.map((e) => real[e.i]).join('')}`;
  const dump = () => JSON.parse(JSON.stringify({ sig, rng: rng.state(), ...Object.fromEntries(PLAIN.map((k) => [k, S[k]])), ...Object.fromEntries(Object.entries(SETS).map(([k, s]) => [k, [...s]])), signs: [...signs], traps: [...traps].map(([id, who]) => [id, [...who]]) }));
  function load(d) {
    if (d.sig !== sig) throw new Error('다른 말판의 기록'); d = JSON.parse(JSON.stringify(d)); rng.state(d.rng); for (const k of PLAIN) S[k] = d[k];
    for (const [k, s] of Object.entries(SETS)) { s.clear(); for (const v of d[k]) s.add(v); } signs.clear(); for (const [k, v] of d.signs) signs.set(k, v); traps.clear(); for (const [id, who] of d.traps) traps.set(id, new Set(who));
  }
  const teamSplit = () => { const b = boardRank(); return [[b[0], b[3]], [b[1], b[2]]]; };

  return {
    S, P, cur, OUT, setRanks, minigameInfo, rollEvent, applyEvent, startTurn, giveBox, targets, placeCucumber, useItem, endItems,
    roll, pickDice, preview, lookahead, choose, forkOptions, pickFork, next, arrive, setLever, duelResult, nextTurn,
    dump, load, boardRank, teamStams, teamSplit, kingCheck, kingUsed, kingStams, bridge: bstate, rng, back: (k, n) => back(P(k), n),
  };
}
