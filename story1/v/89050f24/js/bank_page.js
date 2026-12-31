// 선생님 화면의 '연습 문제': 낚시·꽃밭·오늘의 부탁에 나오는 문제를 종류마다 보고, 아직 안 배운 종류를 끔(설정 'skip'). 문제는 bank.js 가 만드는 그대로
import { item, MATHS, KORS, HARD, sizeOf, offs } from './bank.js';
import { add } from './vault.js';
import { pairsOf, clockSvg, timeText } from './art.js';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, btn = (t, f, c = '') => { const b = el('button', c, t); b.onclick = () => f(b); return b; }, html = (c, h) => { const e = el('div', c); e.innerHTML = h; return e; }, safe = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
/** 종류의 이름. 차례는 화면에 나오는 차례 */
const NAME = { 국어: [['글자와 낱말', { swap: '낱자를 바꾸어 새 글자 쓰기', jamo: '낱자를 모아 글자 만들기', sound: '받침이 있는 낱말 쓰기', twin: '겹받침 쓰기', homo: '헷갈리는 낱말 쓰기', mimic: '흉내 내는 말', group: '무리가 다른 낱말' }], ['문장', { spell: '바르게 쓴 문장 고르기', sent: '카드로 문장 만들기', punct: '문장 부호와 따옴표', space: '띄어 읽기', when: '때를 나타내는 말', reason: '알맞은 까닭' }], ['글과 마음', { read: '글을 읽고 묻는 말에 답하기', about: '무엇을 설명하는 글', aim: '글쓴이가 하고 싶은 말', order: '일이 일어난 차례', think: '글을 읽고 떠올린 생각', heart: '인물의 마음', mood: '마음을 나타내는 말 쓰기', live: '겪은 일과 느낌', diary: '그림일기에 빠진 것', poem: '시를 읽고 떠오르는 모습' }]],
  수학: [['100까지의 수', { bundle: '10개씩 묶음과 낱개', name: '수 읽고 쓰기', near100: '수의 순서', step1: '이어 세기와 거꾸로 세기', chart: '수 배열표의 옆 칸과 아래 칸', compare: '두 수 사이의 수', between: '두 수 사이에 든 수의 개수', big3: '큰 수 고르기, 수 카드', riddle: '나는 어떤 수일까요', even: '짝수와 홀수', halve: '둘씩 짝짓기', hundred: '100 알기', about100: '100 만들기', queue: '줄 서기와 차례' }], ['더하기와 빼기', { miss10: '10이 되려면 몇 개 더', ten: '10을 만들어 세 수 더하기', sub3: '세 수의 뺄셈', split: '수 가르기', add10: '10을 채워 더하기', sub10: '10을 만들어 빼기', add2: '두 자리 수의 덧셈', sub2: '두 자리 수의 뺄셈', chain: '이어서 셈하기', same: '합이 같은 덧셈', samed: '차가 같은 뺄셈', fit: '셈한 값 견주기', make: '세 수로 식 만들기', hide: '어떤 수 구하기', three: '세 수의 이야기', story: '이야기를 식으로 (작은 수)', tale2: '이야기를 식으로 (작은 수, 여러 장면)', mix: '이야기를 식으로 (두 자리 수)', tale3: '이야기를 식으로 (두 자리 수, 여러 장면)' }], ['모양, 시계, 규칙, 견주기', { shape: '같은 모양 모두 고르기', count3: '모양의 수 세기', feat: '모양의 특징', clock: '시계 보기와 맞추기', clock2: '시각 이야기', pattern: '규칙 찾아 채우기', seq: '뛰어 세기 빈칸', rule: '규칙을 수로 나타내기', table: '수 배열표의 규칙', long: '길이, 키, 무게, 넓이, 들이 견주기', cells: '칸의 수로 넓이 견주기' }]] };
const HOW = { hear: '주관식 (받아쓰기처럼 읽어 줌)', pen: '주관식 (글자 쓰기)', nums: '주관식 (수 쓰기)', story: '주관식 (식과 답 쓰기)', picks: '객관식', order: '카드를 차례대로 놓기', space: '띄어 읽을 곳 누르기', clock: '시계', pattern: '빈 곳 채우기' };
let au = null; const st = { sj: '국어', easy: false, seed: {} }, rnd = () => 1 + Math.floor(Math.random() * 90000), seedOf = (k) => st.seed[k] ??= rnd();
/** 식의 빈칸에 답을 넣어 보여 줌 */
const eqOf = (eq, ans) => { let i = 0; const h = [...eq].map((c) => (c === '□' || c === '◇' ? `<b class="a">${safe(ans[i++])}</b>` : c === '\n' ? '<br>' : safe(c))).join(''); return html('eq', h); };
/** 문제 하나를 답과 함께 */
function show(it0, easy) {
  const it = { ...it0, ...(easy && it0.e ? it0.e : {}) }, d = el('div', 'q'), text = (t) => t && d.append(el('p', 'tx', t)); if (it.title) d.append(el('b', 'ti', it.title));
  if (it.t === 'story') { const s = easy ? { ...it0.it, ...it0.it.e } : it0.it; text(s.text); d.append(eqOf(s.eq, s.ans)); }
  else if (it.t === 'nums') { text(it.text); if (it.vis) d.append(html('vis', it.vis)); d.append(eqOf(it.eq, it.ans)); if (it.accept && !easy) d.append(el('small', '', '다른 답도 맞으면 받아 줘요.')); }
  else if (it.t === 'picks') { text(it.text); if (it.vis) d.append(html('vis', it.vis)); const g = el('div', 'pk'); for (const c of it.cards) { const q = el('div', c.ok ? 'ok' : ''); if (c.svg || (c.dot && it.dot)) q.innerHTML = c.svg || pairsOf(c.dot); else q.textContent = c.t ?? c.n; g.append(q); } d.append(g); }
  else if (it.t === 'pen') { const W = [...it.w]; let i = 0; if (it.id) { const hear = (t, s) => btn(t, () => { au?.pause(); au = new Audio(`audio/say/${it.id.slice(1)}${s}.mp3`); au.play().catch(() => {}); }); const h = el('div', 'keys'); h.append(hear('듣기', ''), hear('느리게', 's')); d.append(h); } d.append(html('eq kr', [...it.line].map((c) => (c === '□' ? `<b class="a">${safe(W[i++] ?? '')}</b>` : safe(c))).join(''))); if (easy && it.x?.length) d.append(el('small', '', `먼저 고르기: ${[it.w, ...it.x].join(', ')}`)); }
  else if (it.t === 'order') { const g = el('ol', 'od'); for (const i of it.answers[0]) g.append(el('li', '', it.items[i])); d.append(g); if (it.extra?.length) d.append(el('small', '', `섞여 나오는, 쓰지 않는 카드: ${it.extra.join(', ')}`)); if (it.answers.length > 1) d.append(el('small', '', '말이 되면 다른 차례도 맞아요.')); }
  else if (it.t === 'space') { text(it.text); d.append(html('eq kr', it.ok.map((A) => [...it.text].map((c, i) => safe(c) + (A.includes(i) ? ' <b class="v">∨</b> ' : '')).join('')).join('<br>'))); }
  else if (it.t === 'clock') { d.append(html('vis', clockSvg(it.h + it.m / 60, it.m, 'big')), el('p', 'eq', timeText(it.h, it.m))); }
  else if (it.t === 'pattern') d.append(html('pt', it.seq.map((k, i) => `<i class="${it.blanks.includes(i) ? 'a' : ''}">${it.pal[k].svg}</i>`).join('')));
  const tip = it.tip || it.hint || it.hintT; if (tip && !easy) d.append(el('small', '', `귀띔(보통): ${tip}`)); return d;
}
/** 화면 하나. back = 뒤로, again = 다시 그림 */
export function bankPage(back, again) {
  const M = el('div', 'one bank'), bar = el('div', 'bar no-print'), no = offs(), all = st.sj === '국어' ? KORS : MATHS, save = (L) => { add('set', { s: 'skip', v: L }); again(); }; bar.append(btn('뒤로', back)); for (const s of ['국어', '수학']) bar.append(btn(`${s} ${(s === '국어' ? KORS : MATHS).length}가지`, () => { st.sj = s; again(); scrollTo(0, 0); }, st.sj === s ? 'on' : '')); for (const [t, v] of [['원래 문제', false], ['쉬운 문제', true]]) bar.append(btn(t, () => { st.easy = v; again(); }, st.easy === v ? 'on' : ''));
  const c = el('section', 'card'), off_ = all.filter((k) => no.includes(k)); c.append(el('h2', '', `${st.sj} 연습 문제`), el('p', '', st.sj === '국어' ? '꽃밭과 오늘의 부탁에 나와요. 모두 혼자 푸는 문제예요. 아직 배우지 않은 종류는 꺼 두세요. 끄면 바로 안 나와요.' : '낚시와 오늘의 부탁에 나와요. 모두 혼자 푸는 문제예요. 수는 풀 때마다 바뀌어요. 아직 배우지 않은 종류는 꺼 두세요. 끄면 바로 안 나와요.')); if (off_.length) c.append(el('p', '', off_.length === all.length ? '모두 꺼져 있으면 문제를 낼 수 없어서, 모두 켠 것으로 보고 내요.' : `${off_.length}가지를 꺼 두었어요.`), btn('모두 켜기', () => save(no.filter((k) => !all.includes(k))), 'go')); M.append(bar, c);
  for (const [part, K] of NAME[st.sj]) {
    const g = el('div', 'grid'); M.append(el('h3', 'part', part), g);
    for (const k in K) { if (!all.includes(k)) continue; const q = el('section', 'card kind' + (no.includes(k) ? ' off' : '')), h = el('div', 'kh'), n = sizeOf(k), paint = () => { const it = item(k, seedOf(k)); how.textContent = [HOW[it.id ? 'hear' : it.t] + (it.multi ? ' (모두 고르기)' : ''), n ? `문제 ${n}개` : '', HARD.includes(k) ? '깊은 곳에도 나옴' : ''].filter(Boolean).join(' · '); q.querySelector('.q')?.remove(); how.after(show(it, st.easy)); }, how = el('p', 'how_'); h.append(el('h3', '', K[k]), btn(no.includes(k) ? '꺼짐' : '나와요', () => save(no.includes(k) ? no.filter((x) => x !== k) : [...no, k]), no.includes(k) ? '' : 'on')); q.append(h, how, btn('다른 문제 보기', () => { st.seed[k] = rnd(); paint(); }, 'quiet')); paint(); g.append(q); }
  }
  return M;
}
export const sigOf = () => ['bank', st.sj, st.easy, offs()].join('|');
