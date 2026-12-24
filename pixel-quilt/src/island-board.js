// 냥봉섬 말판 · 규칙 시험 (2026-12-17): 새 규칙(game/island-rules.js)을 휴대폰 하나로 손으로 돌려 보는 화면.
// 위 = 말판 지도(종이 위 말판: 섬에 발판을 놓기 전), 아래 = 차례인 고양이의 휴대폰 화면. 미니게임 등수·대결 승패는 버튼으로 정함.
// 주소: ?len=20|30&lay=0~5&n=2|3|4&seed=
import { makeIslandRoute, createIslandGame, ITEMS, BRIDGE, BRIDGE_NAME, SECT_NAME, LAYOUTS, WIN_CROWNS, BAG_MAX } from './game/island-rules.js';

const Q = new URLSearchParams(location.search);
const ALL_CATS = [
  { k: '치즈', c: '#f2a541' }, { k: '턱시도', c: '#2b2b33' }, { k: '삼색', c: '#efe7d2' }, { k: '고등어', c: '#8a93a3' },
];
const opt = {
  len: Number(Q.get('len')) === 30 ? 30 : 20,
  lay: Math.min(LAYOUTS - 1, Math.max(0, Number(Q.get('lay')) || 0)),
  n: Math.min(4, Math.max(2, Number(Q.get('n')) || 4)),
  seed: Number(Q.get('seed')) || (Date.now() & 0xffffff),
};
const SP = { crown: '👑', box: '📦', hive: '🐝', lever: '🔧', bell: '🔔' };
const SP_NAME = { crown: '왕관 칸', box: '상자 칸', hive: '벌집', lever: '레버', bell: '종' };
const EV_NAME = { tide: '밀물', wind: '밤바람', crow: '까마귀', rock: '낙석' };
const color = (k) => ALL_CATS.find((c) => c.k === k).c;
const $ = (s) => document.querySelector(s);
const pad = $('#pad'), svg = $('#board'), view = $('#view'), hud = $('#hud');
const NS = 'http://www.w3.org/2000/svg';

let route, g, S, cats, logs = [], hi = new Set(), gen = 0;

// ---------------------------------------------------------------------------
// 휴대폰 화면: ask(제목, 설명, 버튼들) → 누른 버튼의 값
function ask(title, body, buttons, { timeout = 0, timeoutValue = null } = {}) {
  const my = gen;
  return new Promise((resolve) => {
    const opts = `<div class="opts">판 <select id="oLen"><option value="20">짧은 판 20칸</option><option value="30">긴 판 30칸</option></select>
      배치 <select id="oLay">${Array.from({ length: LAYOUTS }, (_, i) => `<option value="${i}">${i + 1}</option>`).join('')}</select>
      <select id="oN">${[2, 3, 4].map((v) => `<option value="${v}">${v}마리</option>`).join('')}</select>
      <button class="sub" id="oNew" style="min-height:30px;padding:3px 8px">새 판</button></div>`;
    pad.innerHTML = `${opts}<h3>${title}</h3>${body ? `<p>${body}</p>` : ''}<div class="grid${buttons.length === 2 ? ' two' : ''}" id="btns"></div><div class="log">${logs.slice(0, 7).map((l) => `<div>${l}</div>`).join('')}</div>`;
    $('#oLen').value = opt.len; $('#oLay').value = opt.lay; $('#oN').value = opt.n;
    $('#oNew').onclick = () => { opt.len = Number($('#oLen').value); opt.lay = Number($('#oLay').value); opt.n = Number($('#oN').value); opt.seed = Date.now() & 0xffffff; start(); };
    const box = $('#btns');
    let timer = 0;
    for (const b of buttons) {
      const el = document.createElement('button');
      el.className = b.cls || '';
      el.innerHTML = `<b>${b.label}</b>${b.sub ? `<small>${b.sub}</small>` : ''}`;
      if (b.disabled) el.disabled = true;
      el.onclick = () => { if (my !== gen) return; clearTimeout(timer); resolve(b.value); };
      box.appendChild(el);
    }
    if (timeout) timer = setTimeout(() => { if (my === gen) resolve(timeoutValue); }, timeout);
  });
}
const say = (msg) => { logs.unshift(msg); if (logs.length > 40) logs.pop(); };
const cat = (k) => `<span class="dot" style="background:${color(k)}"></span>${k}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------
// 말판 지도 (SVG)
const ROW = 46, XS = 95;
let W = 380, H = 0;
const X = (n) => W / 2 + n.y * XS;
const Y = (n) => H - 34 - n.idx * ROW;
function el(tag, attrs, parent = svg, text) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  parent.appendChild(e);
  return e;
}
function draw() {
  const N = route.nodes;
  H = (N[route.top].idx + 1) * ROW + 60;
  svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = '';
  // 구간 이름
  let last = null;
  for (const id of route.main.L) { const n = N[id]; if (n.sect !== last) { last = n.sect; el('text', { x: 4, y: Y(n) + 4, fill: '#ffffffaa', 'font-size': 11 }, svg, SECT_NAME[n.sect]); } }
  last = null;
  for (const id of route.main.R) { const n = N[id]; if (n.sect !== last) { last = n.sect; el('text', { x: W - 4, y: Y(n) + 4, fill: '#ffffffaa', 'font-size': 11, 'text-anchor': 'end' }, svg, SECT_NAME[n.sect]); } }
  // 길
  const bnow = g.bridge();
  for (const e of route.edges) {
    if (e.altar) continue;
    const a = N[e.from], b = N[e.to];
    const on = !e.bridge || e.bridge === 'in' || e.bridge === bnow;
    const stroke = e.vine ? '#3f8f3a' : e.bridge && e.bridge !== 'in' ? (on ? '#e8832a' : '#ffffff55') : '#fffdf6';
    // 덩굴은 길 바깥쪽으로 휘게 (길과 겹치지 않게)
    const out = e.vine ? (a.y < 0 ? -38 : 38) : 0;
    const cx = (X(a) + X(b)) / 2 + out, cy = (Y(a) + Y(b)) / 2;
    el('path', { d: `M${X(a)} ${Y(a)} Q${cx + out} ${cy} ${X(b)} ${Y(b)}`, fill: 'none', stroke, 'stroke-width': e.vine ? 4 : on ? 3 : 2, 'stroke-dasharray': e.vine ? '6 4' : on ? '' : '3 4', 'stroke-linecap': 'round' });
    if (!on) continue;
    // 칸 체력(뛰어오를 때 드는 체력): 길 가운데. 밟혀서 드러난 값이 겉보기와 다르면 빨강
    const known = S.known.has(e.i), real = S.real[e.i], hidden = known && real !== e.cost;
    const mx = cx, my = cy;
    el('circle', { cx: mx, cy: my, r: 7.5, fill: hidden ? '#b8433a' : e.vine ? '#3f8f3a' : '#2b2a33', stroke: known ? '#f6c84b' : '#fffdf6', 'stroke-width': known ? 2 : 1 });
    el('text', { x: mx, y: my + 3.5, fill: '#fff', 'font-size': 10, 'text-anchor': 'middle', 'font-weight': 700 }, svg, known ? real : e.cost);
  }
  // 칸
  for (const n of N) {
    const x = X(n), y = Y(n);
    if (n.kind === 'step') {
      el('circle', { cx: x, cy: y, r: 10, fill: hi.has(n.id) ? '#f6c84b' : '#fffdf6', stroke: '#11131a', 'stroke-width': 2 });
    } else {
      const label = { start: '출발(뗏목)', shelf: '쉼터', front: '제단 앞', top: '제단', bridge: `돌다리 · ${BRIDGE_NAME[bnow]}` }[n.kind];
      const w = n.kind === 'bridge' ? 92 : n.kind === 'shelf' ? 44 : 70;
      el('rect', { x: x - w / 2, y: y - 9, width: w, height: 18, rx: 3, fill: hi.has(n.id) ? '#f6c84b' : n.kind === 'shelf' ? '#9b7a55' : n.kind === 'bridge' ? '#7d7a86' : n.kind === 'top' ? '#e8c34a' : '#5c6b4a', stroke: '#11131a', 'stroke-width': 2 });
      el('text', { x, y: y + 4, fill: n.kind === 'top' || hi.has(n.id) ? '#2b2a33' : '#fff', 'font-size': 10, 'text-anchor': 'middle', 'font-weight': 700 }, svg, label);
    }
    let mark = '';
    if (S.crownsLeft.has(n.id)) mark += SP.crown;
    if (n.special && n.special !== 'crown') mark += SP[n.special];
    if (S.traps.has(n.id)) mark += '🥒';
    if (mark) el('text', { x: x + (n.y < 0 ? -14 : 14), y: y + 5, 'font-size': 13, 'text-anchor': n.y < 0 ? 'end' : 'start' }, svg, mark);
  }
  // 고양이
  const at = {};
  for (const p of S.players) (at[p.pos] ||= []).push(p);
  const me = S.order.length && S.phase !== 'rank' ? g.cur() : null;
  for (const id in at) {
    const n = N[id], list = at[id];
    list.forEach((p, i) => {
      const x = X(n) - (list.length - 1) * 7 + i * 14, y = Y(n) - 15;
      el('rect', { x: x - 6, y: y - 6, width: 12, height: 12, fill: color(p.kind), stroke: p === me ? '#ff4d3d' : '#fff', 'stroke-width': p === me ? 3 : 2 });
    });
  }
  // 위쪽 글자
  const nextB = BRIDGE_NAME[BRIDGE[(S.bridge + 1) % BRIDGE.length]];
  hud.innerHTML = `<div class="row"><b>${S.round}R</b>&nbsp;<em>다리 ${BRIDGE_NAME[bnow]}→${nextB}</em></div>` +
    S.players.map((p) => `<div class="row${p === me ? ' on' : ''}"><i style="background:${color(p.kind)}"></i><em>💪${p.stam} 👑${p.crowns}${p.items.length ? ` 🎒${p.items.length}` : ''}</em></div>`).join('');
}
/** 차례인 고양이가 보이게 지도를 움직임 */
function follow(id) {
  const n = route.nodes[id];
  const top = Y(n) - view.clientHeight / 2;
  view.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
}

// ---------------------------------------------------------------------------
// 진행
async function start() {
  gen++;
  cats = ALL_CATS.slice(0, opt.n).map((c) => c.k);
  route = makeIslandRoute({ length: opt.len, layout: opt.lay });
  g = createIslandGame(route, cats, { seed: opt.seed });
  S = g.S; logs = []; hi = new Set();
  window.__ib = { g, S, route, opt };
  history.replaceState(null, '', `?len=${opt.len}&lay=${opt.lay}&n=${opt.n}&seed=${opt.seed}`);
  say(`새 판: ${opt.len === 20 ? '짧은 판' : '긴 판'} · 배치 ${opt.lay + 1} · 왼쪽 길 ${route.main.L.length}칸 · 오른쪽 길 ${route.main.R.length}칸`);
  draw();
  follow(route.start);
  const my = gen;
  try {
    while (my === gen) {
      if (S.phase === 'over') { await overPhase(); return; }
      if (S.phase === 'rank') await rankPhase();
      else if (S.phase === 'event') await eventPhase();
      else if (S.phase === 'turnStart') await turnPhase();
      else g.nextTurn();
      draw();
    }
  } catch (err) {
    console.error(err);
    if (my === gen) await ask('오류가 났어요', String(err && err.message), [{ label: '새 판', value: 1, cls: 'big' }]).then(() => start());
  }
}

async function rankPhase() {
  const info = g.minigameInfo();
  const notes = [];
  if (info.chooser) notes.push(`이번 미니게임은 ${cat(info.chooser)}가 고름(종)`);
  if (info.noTeam) notes.push('제단 앞에 고양이가 있어 2대2 없음, 1등이 왕관 1개');
  const picked = [];
  while (picked.length < cats.length) {
    const left = cats.filter((k) => !picked.includes(k));
    if (left.length === 1) { picked.push(left[0]); break; }
    const v = await ask(`${S.round}라운드 미니게임 결과`, `${notes.join('<br>')}${notes.length ? '<br>' : ''}${picked.length + 1}등을 누르세요${picked.length ? ` (지금: ${picked.join(' → ')})` : ''}`,
      [...left.map((k) => ({ label: cat(k), value: k })), { label: '무작위', value: '*', cls: 'sub' }]);
    if (v === '*') { picked.push(...left.sort(() => Math.random() - 0.5)); break; }
    picked.push(v);
  }
  const r = g.setRanks(picked);
  say(`${S.round}라운드 등수: ${picked.join(' → ')} (체력 ${picked.map((k) => g.P(k).stam).join('/')})`);
  if (r.frontCrown) say(`👑 제단 앞에 고양이가 있어 1등 ${r.frontCrown}가 왕관 1개`);
  draw();
  if (S.phase === 'over') return;
  await openBox(r.lastBox, '꼴찌 위로 상자');
}

async function openBox(kind, why) {
  const res = g.giveBox(kind), def = ITEMS[res.item];
  let msg = `${cat(kind)} ${why}: <b>${def.name}</b> — ${def.desc}`;
  if (res.full) msg += `<br>가방이 꽉 차서(${BAG_MAX}개) 버림`;
  say(`📦 ${kind}: ${def.name}${res.full ? ' (가방 꽉 참, 버림)' : ''}`);
  draw();
  if (S.phase === 'over') return;
  if (res.needTarget) {
    const ts = g.targets(kind, 'cucumber');
    if (!ts.length) { await ask('오이', '놓을 대상이 없어요', [{ label: '확인', value: 1, cls: 'big' }]); return; }
    const t = await ask('오이를 누구 앞에?', msg, ts.map((k) => ({ label: cat(k), value: k })));
    const placed = g.placeCucumber(t, kind);
    say(`🥒 ${t} 앞 칸 ${placed.length}곳에 오이`);
    draw();
    return;
  }
  await ask('상자 열기', msg, [{ label: '확인', value: 1, cls: 'big' }]);
}

async function eventPhase() {
  await ask(`${S.round}라운드 판 사건`, '2라운드마다 TV 룰렛으로 사건 하나', [{ label: '룰렛 돌리기', value: 1, cls: 'big' }]);
  const ev = g.rollEvent();
  const name = EV_NAME[ev.type];
  if (!ev.target) {
    g.applyEvent();
    say(`🎡 ${name}: 대상 없음`);
    await ask(name, '해당하는 고양이가 없어 아무 일도 없음', [{ label: '확인', value: 1, cls: 'big' }]);
    return;
  }
  let res;
  if (ev.type === 'rock') {
    follow(g.P(ev.target).pos);
    const v = await ask(`낙석! ${cat(ev.target)}의 휴대폰`, '피해! 1초 안에 누르세요 (진짜 게임에서는 흔들기)', [{ label: '피하기!', value: 'dodge', cls: 'big' }], { timeout: 1000, timeoutValue: 'miss' });
    res = g.applyEvent({ dodged: v === 'dodge' });
    say(`🪨 낙석 → ${ev.target}: ${res.dodged ? '피함' : res.cushion ? '맞았지만 쿠션으로 1칸만' : '맞고 쉼터로 추락'}`);
  } else {
    const desc = { tide: '맨 아래 고양이를 2칸 위로', wind: '맨 위 고양이 1칸 아래로', crow: '왕관이 가장 많은 고양이에게서 1개를 물어 가 빈 발판에 떨어뜨림' }[ev.type];
    await ask(`${name} → ${cat(ev.target)}`, desc, [{ label: '확인', value: 1, cls: 'big' }]);
    res = g.applyEvent();
    say(`🎡 ${name} → ${ev.target}${ev.type === 'crow' ? ' (왕관이 다른 칸에 떨어짐)' : ''}`);
  }
  draw();
  follow(res.dropAt ?? g.P(ev.target).pos);
}

async function turnPhase() {
  const p = g.cur();
  draw(); follow(p.pos);
  const t = g.startTurn();
  if (t.win) { say(`🏆 ${p.kind} 제단에 올라 승리!`); return; }
  if (t.skip) { say(`${p.kind}: 빈 상자 속에서 한 차례 쉼`); await ask(`${cat(p.kind)} 차례`, '빈 상자 속에서 쉬는 중', [{ label: '다음 차례', value: 1, cls: 'big' }]); g.nextTurn(); return; }
  if (t.furball) say(`🧶 ${p.kind}: 털뭉치를 맞아 체력 -${t.furball}`);
  draw();
  // 아이템
  for (;;) {
    if (S.phase === 'over') return;
    const items = p.items.map((it, i) => ({ label: ITEMS[it].name, sub: ITEMS[it].desc, value: i, disabled: !!ITEMS[it].off || (ITEMS[it].target && !g.targets(p.kind, it).length) }));
    const state = t.waiting ? `제단 앞에서 기다리는 중 (왕관 ${p.crowns}/${WIN_CROWNS})` : t.stuck ? '돌다리가 막혀 갇힘' : `체력 ${p.stam} · 왕관 ${p.crowns}`;
    const v = await ask(`${cat(p.kind)} 차례`, `${state}${t.furball ? ` · 털뭉치 -${t.furball}` : ''}`,
      [...items, t.waiting || t.stuck ? { label: '차례 끝', value: 'end', cls: 'big' } : { label: '🎲 주사위', value: 'roll', cls: 'big' }]);
    if (v === 'roll' || v === 'end') break;
    await useItem(p, v);
    draw();
  }
  if (S.phase === 'over') return;
  const r = g.endItems();
  if (r !== 'roll') { g.nextTurn(); return; }
  const d = g.roll();
  if (S.phase === 'pickDice') {
    const v = await ask('캣닢: 주사위 고르기', `${d[0]}과 ${d[1]}`, d.map((x) => ({ label: `${x}`, value: x })));
    g.pickDice(v);
  }
  say(`🎲 ${p.kind}: ${S.dice}`);
  // 칸 수 고르기
  const tree = g.lookahead();
  hi = new Set();
  const mark = (ts) => ts.forEach((c) => { hi.add(c.to); mark(c.next); });
  mark(tree);
  draw();
  const line = g.preview();
  let sum = 0;
  const btns = [];
  for (let k = 1; k <= S.dice; k++) {
    const c = line[k - 1];
    let sub = '';
    if (c && !c.fork) { sum += c.cost; sub = `체력 ${sum}${sum > p.stam ? ' · 모자람' : ''}${c.crown ? ' · 👑' : ''}${c.special && c.special !== 'crown' ? ` · ${SP_NAME[c.special]}` : ''}`; }
    else if (line.some((x, i) => x.fork && i < k)) sub = '갈림길 너머';
    btns.push({ label: `${k}칸`, sub, value: k });
  }
  const k = await ask(`🎲 ${S.dice}! 몇 칸 갈까요?`, `체력 ${p.stam}. 노란 칸 = 이번에 갈 수 있는 칸. 숫자 = 그 칸에 뛰어오를 때 드는 체력(노란 테 = 밟혀서 진짜 값)`, btns);
  hi = new Set();
  g.choose(k);
  // 이동
  for (;;) {
    const m = g.next();
    if (m.type === 'fork') {
      const v = await ask('갈림길', '어느 쪽으로?', m.options.map((o) => ({ label: o.vine ? '🌿 덩굴(3칸 한 번에)' : o.bridge === 'in' ? '돌다리로' : o.bridge ? `다리에서 ${o.side === 'L' ? '왼쪽' : '오른쪽'}${o.bridge === 'short' ? ' 지름길' : ''}` : o.side === 'L' ? '왼쪽' : o.side === 'R' ? '오른쪽' : '앞으로', sub: `체력 ${o.peek.join(' → ')}`, value: o.i })));
      g.pickFork(v);
      continue;
    }
    if (m.type === 'hop') {
      if (m.revealed) say(`😼 ${p.kind}: 겉보기 ${m.shown}칸이었는데 진짜 ${m.cost}칸!`);
      if (m.vine) say(`🌿 ${p.kind}: 덩굴로 3칸`);
      if (m.front) say(`⛩ ${p.kind}: 제단 앞 도착${p.crowns >= WIN_CROWNS ? '' : ` (왕관 ${p.crowns}/${WIN_CROWNS}, 기다림)`}`);
      draw(); follow(p.pos);
      await wait(320);
      if (S.phase === 'move') continue;
      break;
    }
    if (m.type === 'fall') say(`💥 ${p.kind}: 체력 ${m.stam}로 ${m.cost}칸에 못 미쳐 추락${m.cushion ? ' (쿠션: 1칸만)' : ''}${m.revealed && m.cost !== m.shown ? ` — 겉보기 ${m.shown}칸이었음` : ''}`);
    if (m.type === 'boo') say(`😱 ${p.kind}: ${m.why === 'cucumber' ? '오이' : '깜짝 칸'}에 놀라 추락${m.cushion ? ' (쿠션: 1칸만)' : ''}`);
    if (m.type === 'vineShort' || m.vineShort) say(`🌿 덩굴은 3칸이 남아야 탈 수 있어 멈춤`);
    break;
  }
  draw(); follow(p.pos);
  if (S.phase === 'over') return;
  if (S.phase === 'arrive') await arrivePhase(p);
  if (S.phase === 'over') return;
  await ask(`${cat(p.kind)} 차례 끝`, '', [{ label: '다음 차례', value: 1, cls: 'big' }]);
  g.nextTurn();
}

async function useItem(p, idx) {
  const item = p.items[idx], def = ITEMS[item];
  let target = null;
  if (def.target) {
    const ts = g.targets(p.kind, item);
    target = await ask(`${def.name}: 누구에게?`, def.desc, [...ts.map((k) => ({ label: cat(k), value: k })), { label: '안 씀', value: null, cls: 'sub' }]);
    if (target === null) return;
  }
  const res = g.useItem(idx, target);
  say(`✨ ${p.kind}: ${def.name}${res.target ? ` → ${res.target}` : ''}${res.max ? ' (체력 최대!)' : ''}${res.swapped ? ' (자리 바꿈)' : ''}`);
  draw();
  if (res.duel) await duel(res.duel);
}

async function duel(d) {
  draw(); follow(g.P(d.b).pos);
  const w = await ask(`힘겨루기! ${d.why === 'punch' ? '냥펀치' : '같은 칸'}`, '진짜 게임에서는 5초 동안 양쪽 버튼 연타. 누가 이겼나요?', [d.a, d.b].map((k) => ({ label: cat(k), value: k })));
  const r = g.duelResult(w, w === d.a ? d.b : d.a);
  say(`🥊 ${r.winner} 승! ${r.loser}는 지나온 길로 ${r.cushion ? '1칸(쿠션)' : '2칸'} 아래${r.stole ? ', 왕관 1개 빼앗김' : ''}`);
  draw();
}

async function arrivePhase(p) {
  const a = g.arrive();
  draw();
  if (a.crown) say(`👑 ${p.kind}: 왕관 줍기 (${p.crowns}개)`);
  if (S.phase === 'over') return;
  if (a.box) await openBox(p.kind, '상자 칸');
  if (S.phase === 'over') return;
  if (a.hive) {
    say(`🐝 ${p.kind}: 벌집을 건드림${a.hive.length ? ` → ${a.hive.map((h) => h.kind).join(', ')} 1칸씩 떨어짐` : ' (가까이 아무도 없음)'}`);
    await ask('🐝 벌집!', a.hive.length ? `같은 길 위아래 2칸 안: ${a.hive.map((h) => cat(h.kind)).join(' ')} 1칸씩 아래로` : '위아래 2칸 안에 다른 고양이가 없음', [{ label: '확인', value: 1, cls: 'big' }]);
  }
  if (a.lever) {
    const v = await ask('🔧 레버', `돌다리를 어떻게 돌릴까요? (지금 ${BRIDGE_NAME[a.lever.now]})`, a.lever.choices.map((s) => ({ label: BRIDGE_NAME[s], sub: { cross: '왼쪽↔오른쪽 길', short: '3칸 위로 (체력 2)', closed: '다리 위 고양이 갇힘' }[s], value: s })));
    g.setLever(v);
    say(`🔧 ${p.kind}: 돌다리를 '${BRIDGE_NAME[v]}'로`);
    draw();
  }
  if (a.bell) say(`🔔 ${p.kind}: 종을 쳐서 ${a.bell.round}라운드 미니게임을 고름`);
  if (a.duel) await duel(a.duel);
}

async function overPhase() {
  draw();
  follow(route.top);
  const w = S.winner;
  await ask(`🏆 ${cat(w)} 승리!`, `${S.round}라운드 · 왕관 ${g.P(w).crowns}개를 들고 제단에 오름`, [{ label: '새 판', value: 1, cls: 'big' }]);
  opt.seed = Date.now() & 0xffffff;
  start();
}

addEventListener('resize', () => { W = Math.min(420, Math.max(340, view.clientWidth)); draw(); });
W = Math.min(420, Math.max(340, view.clientWidth));
start();
