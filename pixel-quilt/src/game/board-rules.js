// 말판 규칙 (화면과 따로 떼어 둠: 나중에 진짜 TV + 휴대폰 연결에서도 그대로 씀)
// 기획서 4·5·8장 (2026-12-05 규칙):
// - 라운드마다 미니게임 등수 → 체력 10/9/8/7 (체력은 그 라운드에만 씀)
// - 1등부터 차례: 주사위(1~6) → 그 수 안에서 몇 칸 갈지 고름 → 칸마다 체력 소모
// - 안개: 누군가 지나간 칸만 보임. 갈림길에서는 갈래마다 첫 2칸 높이만 보임
// - 체력보다 높은 칸으로 뛰면 추락, 깜짝 칸(판마다 약 5%)을 처음 밟으면 놀라서 추락 → 바로 아래 단(들판)
// - 꼭대기에 먼저 오르면 승리, 10라운드가 끝나면 가장 높이 오른 고양이가 승리
// 아직 뺀 것(뼈대 1단계): 상자·아이템, 같은 칸 대결, 왕관 조각, 추락 예측, 팀전·왕 사냥
export const STAM = [10, 9, 8, 7];
export const DICE_MAX = 6;

/** 시드로 같은 결과가 나오는 난수 */
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

export function createGame(route, kinds, { rounds = 10, surprise = 0.05, seed = Date.now() } = {}) {
  const rng = makeRng(seed);
  const N = route.nodes, OUT = {};
  for (const e of route.edges) (OUT[e.from] ||= []).push(e);
  const start = N.find((n) => n.kind === 'start').id;
  const isStep = (id) => N[id].kind === 'step';
  // 단(휴식 자리)·출발·꼭대기는 처음부터 보임. 발판만 안개
  const seen = new Set(N.filter((n) => !isStep(n.id)).map((n) => n.id));
  const boo = new Set(N.filter((n) => n.kind === 'step' && rng() < surprise).map((n) => n.id));
  const S = {
    route, N, OUT, seen, boo, rounds,
    round: 1, phase: 'rank',            // rank → roll → choose → move(→ fork) → (다음 차례) … → over
    players: kinds.map((k) => ({ kind: k, pos: start, stam: 0, rank: 0, falls: 0 })),
    order: [], turn: 0, dice: 0, go: 0, moved: 0, forkPick: null,
    winner: null, endReason: null,
  };
  const P = (k) => S.players.find((p) => p.kind === k);
  const cur = () => P(S.order[S.turn]);
  const atTop = (p) => N[p.pos].kind === 'top';

  /** 라운드 시작: 미니게임 등수(1등부터 고양이 이름 순서) → 체력 */
  function setRanks(ranked) {
    if (S.phase !== 'rank') throw new Error('지금은 등수를 정할 때가 아님');
    ranked.forEach((k, i) => { const p = P(k); p.rank = i + 1; p.stam = STAM[i]; });
    S.order = ranked.filter((k) => !atTop(P(k)));
    S.turn = 0; S.phase = 'roll';
  }
  function roll(value) {
    if (S.phase !== 'roll') throw new Error('지금은 주사위를 굴릴 때가 아님');
    S.dice = value ?? 1 + Math.floor(rng() * DICE_MAX);
    S.phase = 'choose';
    return S.dice;
  }
  /** 지금 자리에서 앞으로 보이는 길: 갈림길이 나오면 거기서 멈춤. cost = null 이면 안개 */
  function preview(max = S.dice || DICE_MAX) {
    const out = []; let id = cur().pos;
    for (let i = 0; i < max; i++) {
      const es = OUT[id] || [];
      if (!es.length) break;
      if (es.length > 1) { out.push({ fork: true, at: id }); break; }
      const e = es[0];
      out.push({ to: e.to, cost: seen.has(e.to) ? e.cost : null, top: N[e.to].kind === 'top' });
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
      const peek = [e.cost]; const nx = (OUT[e.to] || [])[0];
      if (nx && isStep(e.to)) peek.push(nx.cost);
      return { i, to: e.to, peek, y: N[e.to].y };
    }).sort((a, b) => a.y - b.y);   // 화면 왼쪽부터
  }
  function pickFork(i) {
    if (S.phase !== 'fork') throw new Error('갈림길이 아님');
    S.forkPick = i; S.phase = 'move';
  }
  /** 한 칸 진행. 반환: {type: 'hop' | 'fall' | 'boo' | 'fork' | 'stop' | 'top', …} */
  function next() {
    if (S.phase !== 'move') throw new Error('이동 중이 아님');
    const p = cur();
    if (atTop(p)) return finishTop(p);
    if (S.moved >= S.go) return endTurn({ type: 'stop' });
    const es = OUT[p.pos] || [];
    if (!es.length) return endTurn({ type: 'stop' });
    let e = es[0];
    if (es.length > 1) {
      if (S.forkPick === null) { S.phase = 'fork'; return { type: 'fork', at: p.pos, options: forkOptions(p.pos) }; }
      e = es[S.forkPick]; S.forkPick = null;
    }
    const from = p.pos;
    if (e.cost > p.stam) {   // 체력이 모자람: 매달렸다가 추락
      seen.add(e.to);
      p.pos = N[from].fall_to; p.falls++;
      return endTurn({ type: 'fall', reason: 'stam', edge: e, from, to: p.pos, cost: e.cost, stam: p.stam });
    }
    p.stam -= e.cost; S.moved++;
    const wasSeen = seen.has(e.to); seen.add(e.to);
    if (boo.has(e.to) && !wasSeen) {   // 깜짝 칸: 놀라서 물건을 걷어차고 추락 → 그 뒤엔 평범한 칸
      boo.delete(e.to);
      p.pos = N[e.to].fall_to; p.falls++;
      return endTurn({ type: 'boo', edge: e, from, at: e.to, to: p.pos, cost: e.cost, stam: p.stam });
    }
    p.pos = e.to;
    if (atTop(p)) return finishTop(p, { type: 'hop', edge: e, from, to: e.to, cost: e.cost, stam: p.stam, revealed: !wasSeen });
    return { type: 'hop', edge: e, from, to: e.to, cost: e.cost, stam: p.stam, revealed: !wasSeen, last: S.moved >= S.go };
  }
  function finishTop(p, hop) {
    S.winner = p.kind; S.endReason = 'top'; S.phase = 'over';
    return hop ? { ...hop, type: 'hop', win: true } : { type: 'top' };
  }
  function endTurn(res) {
    S.phase = 'turnEnd';
    return { ...res, last: true };
  }
  /** 다음 차례로. 라운드가 끝나면 rank, 10라운드가 끝나면 over */
  function nextTurn() {
    if (S.phase === 'over') return S.phase;
    S.turn++; S.dice = 0; S.go = 0;
    if (S.turn < S.order.length) { S.phase = 'roll'; return S.phase; }
    if (S.round >= S.rounds) {
      const best = [...S.players].sort((a, b) => N[b.pos].z - N[a.pos].z)[0];
      S.winner = best.kind; S.endReason = 'rounds'; S.phase = 'over'; return S.phase;
    }
    S.round++; S.phase = 'rank'; S.order = []; S.turn = 0;
    return S.phase;
  }
  /** 말판 등수(높이 순) */
  const boardRank = () => [...S.players].sort((a, b) => N[b.pos].z - N[a.pos].z).map((p) => p.kind);
  const visible = (id) => seen.has(id);
  return { S, P, cur, setRanks, roll, preview, choose, forkOptions, pickFork, next, nextTurn, boardRank, visible, rng };
}
