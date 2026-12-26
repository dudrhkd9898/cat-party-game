// 말판 규칙 (화면과 따로 떼어 둠: 나중에 진짜 TV + 휴대폰 연결에서도 그대로 씀)
// 기획서 3·4·5·6·7·8장 (2026-12-06 2단계):
// - 라운드마다 미니게임 등수 → 체력 10/9/8/7 (체력은 그 라운드에만 씀), 꼴찌는 골판지 상자 1개
// - 1등부터 차례: 아이템 사용 → 주사위(1~6) → 그 수 안에서 몇 칸 갈지 고름 → 칸마다 체력 소모
// - 안개: 누군가 지나간 칸만 보임. 갈림길에서는 갈래마다 첫 2칸 높이만 보임
// - 체력보다 높은 칸으로 뛰면 추락, 깜짝 칸(판마다 약 5%)을 처음 밟으면 놀라서 추락 → 바로 아래 단(들판)
// - 멈춘 칸: 상자 칸 = 상자 1개(최대 2개), 왕관 조각 칸 = 조각 줍기(한 번), 다른 고양이가 있으면 같은 칸 대결
// - 같은 칸 대결·아이템 냥펀치: 5초 힘겨루기, 진 쪽은 2칸 아래(단보다 아래로는 안 감) + 조각 1개 빼앗김
// - 승리: 왕관 조각 3개를 가지고 꼭대기에 도착하면 즉시. 10라운드가 끝나면 가장 높은 고양이(같으면 조각 많은 쪽)
// 아직 뺀 것: 밧줄(3단계), 팀전·왕 사냥. 추락 예측은 없앰(2026-12-06 사용자 결정)
export const STAM = [10, 9, 8, 7];
export const TEAM_STAM = { win: 9, lose: 7, mvp: 1 };   // 2대2 팀전 체력 (임시)
export const KING_STAM = { kingWin: { king: 10, hunter: 7 }, huntWin: { king: 7, hunter: 10 } };   // 1대3 왕 사냥 체력 (기획서 9장 2026-12-18: 사냥꾼이 이기면 가장 많이 해낸 사냥꾼에게 상자)
export const KING_GAP = 7;   // 1위와 2위가 이만큼(칸) 넘게 벌어지면 왕 사냥 (루트 30~38칸 기준)
export const DICE_MAX = 6;
export const BAG_MAX = 2;
export const WIN_CROWNS = 3;

/** 아이템 (기획서 7장). target: 다른 고양이를 지목하는지 */
export const ITEMS = {
  churu: { name: '츄르', cat: 'climb', desc: '체력 +3' },
  claw: { name: '발톱 갈기', cat: 'climb', desc: '이번 차례 칸마다 체력 소모 -1' },
  cushion: { name: '푹신 쿠션', cat: 'climb', desc: '한 번, 떨어져도 바로 전 칸까지만' },
  catnip: { name: '캣닢', cat: 'climb', desc: '주사위를 두 번 굴려 고르기' },
  scope: { name: '망원경', cat: 'fog', desc: '이번 차례 5칸 앞까지 높이가 보임' },
  cloud: { name: '안개 구름', cat: 'fog', desc: '지목한 고양이 위쪽 걷힌 칸을 다시 안개로', target: true },
  erase: { name: '발자국 지우기', cat: 'fog', desc: '이번 차례 지나간 칸이 걷히지 않음' },
  punch: { name: '냥펀치', cat: 'attack', desc: '지목한 고양이와 5초 힘겨루기', target: true },
  water: { name: '물총', cat: 'attack', desc: '지목한 고양이의 다음 주사위를 최대 3으로', target: true },
  furball: { name: '털뭉치', cat: 'attack', desc: '지목한 고양이의 다음 이동 때 체력 -2', target: true },
  cucumber: { name: '오이', cat: 'dud', desc: '지목한 고양이 앞 칸에 오이(밟으면 추락)', target: true, now: true },
  empty: { name: '빈 상자', cat: 'dud', desc: '다음 차례를 쉬는 대신 그동안 냥펀치를 안 맞음', now: true },
  crown: { name: '왕관 조각', cat: 'rare', desc: '왕관 조각 1개', now: true },
  golden: { name: '황금 츄르', cat: 'rare', desc: '체력 최대로(10)' },
  swap: { name: '상자 바꿔치기', cat: 'rare', desc: '무작위 고양이와 자리 맞바꾸기' },
};
/** 분류별 확률: 미니게임 1등 → 꼴찌 사이를 등수로 나눔 (기본값 2026-12-06, 해 보며 고침) */
const ODDS_FIRST = { climb: 35, fog: 20, attack: 25, dud: 17, rare: 3 };
const ODDS_LAST = { climb: 30, fog: 20, attack: 25, dud: 10, rare: 15 };

/** 시드로 같은 결과가 나오는 난수 */
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  f.state = (v) => (v === undefined ? s : (s = v >>> 0)); return f;      // 새로고침 뒤 이어 할 때: 다음에 나올 수까지 같게
}

export function createGame(route, kinds, { rounds = 10, surprise = 0.05, seed = Date.now() } = {}) {
  const rng = makeRng(seed);
  const N = route.nodes, OUT = {}, IN = {};
  for (const e of route.edges) { (OUT[e.from] ||= []).push(e); (IN[e.to] ||= []).push(e); }
  const start = N.find((n) => n.kind === 'start').id;
  const isStep = (id) => N[id].kind === 'step';
  // 단(휴식 자리)·출발·꼭대기는 처음부터 보임. 발판만 안개
  const seen = new Set(N.filter((n) => !isStep(n.id)).map((n) => n.id));
  const boo = new Set(N.filter((n) => n.kind === 'step' && rng() < surprise).map((n) => n.id));
  const traps = new Set();   // 아이템 오이: 보여도 밟으면 추락
  const crownsLeft = new Set(N.filter((n) => n.special === 'crown').map((n) => n.id));
  const S = {
    route, N, OUT, IN, seen, boo, traps, crownsLeft, rounds,
    round: 1, phase: 'rank',   // rank → (차례마다) items → roll → choose → move(→ fork) → arrive → turnEnd … → over
    players: kinds.map((k) => ({ kind: k, pos: start, stam: 0, rank: 0, falls: 0, items: [], crowns: 0, cushion: false, water: false, furball: 0, rest: false, guard: false })),
    order: [], turn: 0, dice: 0, dice2: null, go: 0, moved: 0, forkPick: null,
    fx: {},                    // 이번 차례 효과: claw, scope, erase, catnip
    winner: null, endReason: null,
  };
  const P = (k) => S.players.find((p) => p.kind === k);
  const cur = () => P(S.order[S.turn]);
  const atTop = (p) => N[p.pos].kind === 'top';
  const zOf = (p) => N[p.pos].z;

  // ---------- 상자 ----------
  function drawItem(rank) {
    const n = S.players.length, t = n > 1 ? (rank - 1) / (n - 1) : 0;
    const w = Object.keys(ODDS_FIRST).map((c) => [c, ODDS_FIRST[c] + (ODDS_LAST[c] - ODDS_FIRST[c]) * t]);
    let r = rng() * w.reduce((a, [, x]) => a + x, 0), cat = w[0][0];
    for (const [c, x] of w) { if ((r -= x) < 0) { cat = c; break; } }
    const pool = Object.keys(ITEMS).filter((k) => ITEMS[k].cat === cat);
    return pool[Math.floor(rng() * pool.length)];
  }
  /** 상자 받기 → 열기. 반환 {item, full, now(바로 발동), needTarget} */
  function giveBox(kind) {
    const p = P(kind);
    const item = drawItem(p.rank || S.players.length);
    const def = ITEMS[item];
    if (def.now) {
      if (item === 'crown') { p.crowns++; checkCrownWin(p); return { item, now: true }; }
      if (item === 'empty') { p.rest = true; p.guard = true; return { item, now: true }; }
      if (item === 'cucumber') return { item, now: true, needTarget: true };
    }
    if (p.items.length >= BAG_MAX) return { item, full: true };
    p.items.push(item);
    return { item };
  }
  /** 고를 수 있는 대상 (꼭대기·빈 상자로 쉬는 고양이는 냥펀치 대상이 아님) */
  function targets(kind, item) {
    return S.players.filter((q) => q.kind !== kind && !atTop(q) && !(item === 'punch' && (q.guard || !isStep(q.pos)))).map((q) => q.kind);
  }
  function placeCucumber(target) {
    const q = P(target), placed = [];
    for (const e of OUT[q.pos] || []) if (isStep(e.to)) { traps.add(e.to); placed.push(e.to); }
    return placed;
  }

  // ---------- 라운드 시작 ----------
  /** 미니게임 등수(1등부터 고양이 이름 순서) → 체력. 꼴찌 상자는 반환값으로 알려 줌 */
  /** 미니게임 결과 반영. ranked = 굴리는 순서(1등부터). 팀전처럼 체력이 등수와 다르면 stam {고양이: 체력} */
  function setRanks(ranked, { stam = null } = {}) {
    if (S.phase !== 'rank') throw new Error('지금은 등수를 정할 때가 아님');
    ranked.forEach((k, i) => { const p = P(k); p.rank = i + 1; p.stam = stam ? stam[k] : STAM[i]; });
    S.order = ranked.slice();
    S.turn = 0; S.phase = 'turnStart';
    return { lastBox: ranked.at(-1) };
  }
  /** 차례 시작: 빈 상자로 쉬는지, 털뭉치. 반환 {skip, furball} */
  function startTurn() {
    if (S.phase !== 'turnStart') throw new Error('차례 시작이 아님');
    const p = cur();
    S.fx = {}; S.dice = 0; S.dice2 = null; S.go = 0;
    if (p.rest) { p.rest = false; p.guard = false; S.phase = 'turnEnd'; return { skip: true }; }
    let fur = 0;
    if (p.furball) { fur = Math.min(p.stam, p.furball); p.stam -= fur; p.furball = 0; }
    S.phase = 'items';
    return { skip: false, furball: fur, atTop: atTop(p) };
  }
  /** 아이템 쓰기. 반환 결과 (냥펀치는 duel 정보) */
  function useItem(idx, target) {
    if (S.phase !== 'items') throw new Error('지금은 아이템을 쓸 때가 아님');
    const p = cur(), item = p.items[idx];
    if (!item) throw new Error('없는 아이템');
    const def = ITEMS[item];
    if (def.target && !targets(p.kind, item).includes(target)) throw new Error('고를 수 없는 대상');
    p.items.splice(idx, 1);
    const res = { item, target };
    switch (item) {
      case 'churu': p.stam += 3; break;
      case 'golden': p.stam = Math.max(p.stam, STAM[0]); break;
      case 'claw': S.fx.claw = true; break;
      case 'cushion': p.cushion = true; break;
      case 'catnip': S.fx.catnip = true; break;
      case 'scope': S.fx.scope = true; break;
      case 'erase': S.fx.erase = true; break;
      case 'water': P(target).water = true; break;
      case 'furball': P(target).furball += 2; break;
      case 'cloud': {   // 지목한 고양이 위쪽(2.5m 안)의 걷힌 발판을 다시 안개로 (고양이가 서 있는 칸은 빼고)
        const tz = zOf(P(target)), occ = new Set(S.players.map((q) => q.pos));
        res.fogged = [];
        for (const id of seen) if (isStep(id) && N[id].z > tz + 0.01 && N[id].z < tz + 2.5 && !occ.has(id)) res.fogged.push(id);
        for (const id of res.fogged) seen.delete(id);
        break;
      }
      case 'swap': {
        const others = S.players.filter((q) => q !== p && !atTop(q));
        if (others.length) { const q = others[Math.floor(rng() * others.length)]; [p.pos, q.pos] = [q.pos, p.pos]; res.target = q.kind; res.swapped = true; }
        break;
      }
      case 'punch': res.duel = { a: p.kind, b: target, why: 'punch' }; break;
    }
    if (atTop(p)) checkCrownWin(p);
    return res;
  }
  function endItems() {
    if (S.phase !== 'items') return;
    const p = cur();
    if (atTop(p)) { S.phase = 'turnEnd'; return 'top'; }
    S.phase = 'roll'; return 'roll';
  }
  function roll(value) {
    if (S.phase !== 'roll') throw new Error('지금은 주사위를 굴릴 때가 아님');
    const p = cur(), max = p.water ? 3 : DICE_MAX;
    p.water = false;
    const one = () => 1 + Math.floor(rng() * max);
    S.dice = value ?? one();
    if (S.fx.catnip) { S.dice2 = one(); S.phase = 'pickDice'; return [S.dice, S.dice2]; }
    S.phase = 'choose';
    return [S.dice];
  }
  function pickDice(v) {
    if (S.phase !== 'pickDice') throw new Error('주사위 고르기가 아님');
    S.dice = v; S.phase = 'choose';
  }
  const costOf = (e) => Math.max(0, e.cost - (S.fx.claw ? 1 : 0));
  /** 지금 자리에서 앞으로 보이는 길: 갈림길이 나오면 거기서 멈춤. cost = null 이면 안개 (망원경이면 5칸까지 보임) */
  function preview(max = S.dice || DICE_MAX) {
    const out = []; let id = cur().pos;
    for (let i = 0; i < max; i++) {
      const es = OUT[id] || [];
      if (!es.length) break;
      if (es.length > 1) { out.push({ fork: true, at: id }); break; }
      const e = es[0], show = seen.has(e.to) || (S.fx.scope && i < 5);
      out.push({ to: e.to, cost: show ? costOf(e) : null, top: N[e.to].kind === 'top', trap: traps.has(e.to), special: show ? N[e.to].special || null : null, crown: show && crownsLeft.has(e.to) });
      id = e.to;
      if (N[id].kind === 'top') break;
    }
    return out;
  }
  function choose(k) {
    if (S.phase !== 'choose') throw new Error('지금은 칸 수를 고를 때가 아님');
    if (!(k >= 1 && k <= S.dice)) throw new Error('1부터 주사위 수까지만');
    S.go = k; S.moved = 0; S.forkPick = null; S.phase = 'move';
  }
  /** 갈림길 갈래 정보: 갈래마다 첫 2칸 높이만 보임 */
  function forkOptions(id = cur().pos) {
    return (OUT[id] || []).map((e, i) => {
      const peek = [costOf(e)]; const nx = (OUT[e.to] || [])[0];
      if (nx && isStep(e.to)) peek.push(costOf(nx));
      return { i, to: e.to, peek, y: N[e.to].y };
    }).sort((a, b) => a.y - b.y);   // 화면 왼쪽부터
  }
  function pickFork(i) {
    if (S.phase !== 'fork') throw new Error('갈림길이 아님');
    S.forkPick = i; S.phase = 'move';
  }
  /** 바로 전 칸 (단보다 아래로는 안 감) */
  function back(id, n) {
    for (let i = 0; i < n; i++) {
      if (!isStep(id)) break;
      const e = (IN[id] || [])[0]; if (!e) break;
      id = e.from;
    }
    return id;
  }
  function reveal(id) { if (!S.fx.erase) seen.add(id); }
  /** 떨어짐: 쿠션이 있으면 바로 전 칸까지만 */
  function dropTo(p, below, cushionTo) {
    if (p.cushion) { p.cushion = false; p.pos = cushionTo; return true; }
    p.pos = below; p.falls++; return false;
  }
  /** 한 칸 진행. 반환: {type: 'hop' | 'fall' | 'boo' | 'fork' | 'stop', …} */
  function next() {
    if (S.phase !== 'move') throw new Error('이동 중이 아님');
    const p = cur();
    if (atTop(p) || S.moved >= S.go) { S.phase = 'arrive'; return { type: 'stop' }; }
    const es = OUT[p.pos] || [];
    if (!es.length) { S.phase = 'arrive'; return { type: 'stop' }; }
    let e = es[0];
    if (es.length > 1) {
      if (S.forkPick === null) { S.phase = 'fork'; return { type: 'fork', at: p.pos, options: forkOptions(p.pos) }; }
      e = es[S.forkPick]; S.forkPick = null;
    }
    const from = p.pos, cost = costOf(e);
    if (cost > p.stam) {   // 체력이 모자람: 매달렸다가 추락
      const wasSeen = seen.has(e.to); reveal(e.to);
      const soft = dropTo(p, N[from].fall_to, back(from, 1));
      S.phase = 'turnEnd';
      return { type: 'fall', reason: 'stam', edge: e, from, to: p.pos, cost, stam: p.stam, cushion: soft, revealed: !wasSeen && seen.has(e.to) };
    }
    p.stam -= cost; S.moved++;
    const wasSeen = seen.has(e.to); reveal(e.to);
    const trap = traps.has(e.to), surprise = boo.has(e.to) && !wasSeen;
    if (trap || surprise) {   // 깜짝 칸·오이: 놀라서 물건을 걷어차고 추락 → 그 뒤엔 평범한 칸
      traps.delete(e.to); boo.delete(e.to);
      const soft = dropTo(p, N[e.to].fall_to, from);
      S.phase = 'turnEnd';
      return { type: 'boo', edge: e, from, at: e.to, to: p.pos, cost, stam: p.stam, cushion: soft, revealed: !wasSeen && seen.has(e.to) };
    }
    p.pos = e.to;
    const res = { type: 'hop', edge: e, from, to: e.to, cost, stam: p.stam, revealed: !wasSeen && seen.has(e.to) };
    if (atTop(p)) { res.top = true; if (checkCrownWin(p)) res.win = true; }
    return res;
  }
  /** 멈춘 칸에서: 상자·왕관 조각·같은 칸 대결. 반환 {box, crown, duel} */
  function arrive() {
    if (S.phase !== 'arrive') throw new Error('도착이 아님');
    const p = cur(), n = N[p.pos], out = {};
    if (S.phase === 'over') return out;
    if (n.special === 'crown' && crownsLeft.has(p.pos)) { crownsLeft.delete(p.pos); p.crowns++; out.crown = true; checkCrownWin(p); }
    if (n.special === 'box') out.box = true;
    if (isStep(p.pos)) {
      const o = S.players.find((q) => q !== p && q.pos === p.pos && !q.guard);
      if (o) out.duel = { a: p.kind, b: o.kind, why: 'same' };
    }
    if (S.phase !== 'over') S.phase = 'arriveDone';
    return out;
  }
  /** 힘겨루기 결과: 진 쪽은 2칸 아래(단보다 아래로는 안 감, 쿠션이면 1칸), 조각 1개 빼앗김 */
  function duelResult(winner, loser) {
    const w = P(winner), l = P(loser);
    const two = back(l.pos, 2), one = back(l.pos, 1);
    const from = l.pos;
    const soft = dropTo(l, two, one); if (!soft) l.falls--;   // 대결로 밀린 건 추락 횟수에 안 셈
    let stole = false;
    if (l.crowns > 0) { l.crowns--; w.crowns++; stole = true; if (atTop(w)) checkCrownWin(w); }
    return { winner, loser, from, to: l.pos, stole, cushion: soft };
  }
  function checkCrownWin(p) {
    if (atTop(p) && p.crowns >= WIN_CROWNS && !S.winner) { S.winner = p.kind; S.endReason = 'top'; S.phase = 'over'; return true; }
    return false;
  }
  /** 다음 차례로. 라운드가 끝나면 rank, 10라운드가 끝나면 over */
  function nextTurn() {
    if (S.phase === 'over') return S.phase;
    S.turn++; S.dice = 0; S.go = 0; S.fx = {};
    if (S.turn < S.order.length) { S.phase = 'turnStart'; return S.phase; }
    if (S.round >= S.rounds) {
      const best = [...S.players].sort((a, b) => zOf(b) - zOf(a) || b.crowns - a.crowns)[0];
      S.winner = best.kind; S.endReason = 'rounds'; S.phase = 'over'; return S.phase;
    }
    S.round++; S.phase = 'rank'; S.order = []; S.turn = 0;
    return S.phase;
  }
  /** 말판 등수(높이 순, 같으면 조각 많은 쪽) */
  /** 2대2 팀전 결과 → 굴리는 순서와 체력 (기획서 5장: 이긴 팀 각 9, 진 팀 각 7, 팀 MVP +1). r = 하키 result() */
  function teamStams(r) {
    const stam = {};
    r.win.forEach((k) => (stam[k] = TEAM_STAM.win)); r.lose.forEach((k) => (stam[k] = TEAM_STAM.lose));
    stam[r.mvp] += TEAM_STAM.mvp;
    // 체력 많은 쪽 먼저, 같으면 골 많은 쪽 (win·lose는 이미 골 순)
    const ranked = [r.mvp, ...r.win.filter((k) => k !== r.mvp), ...r.lose];
    return { ranked, stam };
  }
  /** 출발에서 몇 칸 올라왔는지(가장 짧은 길 기준) */
  const cellsFrom = (() => { const d = { [start]: 0 }, q = [start]; while (q.length) { const a = q.shift(); for (const e of OUT[a] || []) if (d[e.to] === undefined) { d[e.to] = d[a] + 1; q.push(e.to); } } return d; })();
  S.kingCool = 0;
  /** 왕 사냥 조건: 4마리, 1위와 2위가 KING_GAP칸 이상 차이, 지난 왕 사냥 뒤 2라운드 지남. 맞으면 {king, hunters, gap} */
  function kingCheck() {
    if (S.players.length !== 4 || S.round < S.kingCool) return null;
    const b = boardRank(), gap = (cellsFrom[P(b[0]).pos] ?? 0) - (cellsFrom[P(b[1]).pos] ?? 0);
    return gap >= KING_GAP ? { king: b[0], hunters: b.slice(1), gap } : null;
  }
  /** 왕 사냥을 했으면 2라운드 동안 다시 안 나옴 */
  const kingUsed = () => { S.kingCool = S.round + 3; };
  /** 왕 사냥 결과 → 굴리는 순서와 체력. r = 왕을 잡아라 result() */
  function kingStams(r) {
    const t = r.kingWin ? KING_STAM.kingWin : KING_STAM.huntWin, stam = { [r.king]: t.king };
    r.hunters.forEach((k) => (stam[k] = t.hunter));
    const ranked = r.kingWin ? [r.king, ...r.hunters] : [...r.hunters, r.king];   // 사냥꾼끼리는 터치 많은 순
    return { ranked, stam };
  }
  /** 2대2 팀 나누기: 지금 높이 1위+4위 대 2위+3위 */
  const teamSplit = () => { const b = boardRank(); return [[b[0], b[3]], [b[1], b[2]]]; };
  const boardRank = () => [...S.players].sort((a, b) => zOf(b) - zOf(a) || b.crowns - a.crowns).map((p) => p.kind);
  const visible = (id) => seen.has(id);
  return { S, P, cur, setRanks, teamStams, teamSplit, kingCheck, kingUsed, kingStams, cellsFrom, startTurn, giveBox, targets, placeCucumber, useItem, endItems, roll, pickDice, preview, choose, forkOptions, pickFork, next, arrive, duelResult, nextTurn, boardRank, visible, rng, back };
}
