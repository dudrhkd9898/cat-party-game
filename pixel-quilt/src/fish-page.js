// 물고기 선별 기계 미니게임 단독 시험 페이지 (휴대폰 하나: 나 + 컴퓨터 동료 vs 컴퓨터 2마리, 또는 관전). ?watch=1 바로 관전
// 회색 기본 도형 시험판(2026-12-20): 재미·밸런스가 맞으면 비주얼을 입힘.
import { startSfx } from './sfx.js';
startSfx('tv');
import { CAVE_CSS } from './cave-game.js';
import { MAZE_CSS } from './maze-game.js';
import { soloTeam, watching } from './solo-team.js';
import { runFishGame, FISH_TEAM } from './fish-game.js';

const st = document.createElement('style'); st.textContent = CAVE_CSS + MAZE_CSS; document.head.appendChild(st);
const NAMES = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
const AXIS = { x: '←→ 좌우', y: '↑↓ 앞뒤' };
const KINDS = ['cheese', 'mack', 'berry', 'tux'];
const view = document.getElementById('view'), pad = document.getElementById('pad');
document.getElementById('loading').remove();
window.__ready = true;
const WATCH = new URLSearchParams(location.search).has('watch'); watching(WATCH);
const tag = (k) => `<i class="dot" style="background:${COLOR[k]}"></i>${NAMES[k]}`;
function ask(html) { pad.innerHTML = html; return new Promise((res) => pad.onclick = (e) => { const b = e.target.closest('button[data-act]'); if (b) { pad.onclick = null; res(b.dataset.act); } }); }
let last = null;
for (;;) {
  const a = WATCH ? 'watch' : await ask(`<h3>물고기 선별 기계 · 2대2 미니게임 시험</h3>
    <p>고장 난 어시장 기계! 한 명은 좌우, 한 명은 앞뒤 레버로 쟁반을 기울여 둥근 물고기를 <b>흰 테 구멍</b>(바구니)으로. 검은 구멍은 바다로 퐁당. 한 마리 넣을 때마다 칸막이가 덜컹 바뀌어요. 화살표 칸 = 비탈, 십자 = 톱니 회전문(밀면 돎). 30초에 기계가 3초 덜덜한 뒤 <b>두 사람의 레버가 서로 바뀜</b>. 2단계부터 얼음 칸(미끄러움)·해초 칸(느려짐), 3단계부터 자석 칸(4초마다 1초 끌어당김). <b>4단계부터 색깔 구멍</b>: 물고기와 같은 색 구멍에 넣어야 해요(다른 색이면 1마리 감점, 4단계 2가지·5단계 3가지). 20초 남으면 <b>폭풍</b>: 끝날 때까지 갑판이 2~5초마다 다른 방향으로 기울어요. 90초 동안 많이 넣은 팀 승리. 냥!을 둘이 같이 누르면 물고기가 톡 떠요.</p>
    ${last ? `<div class="list"><span class="chip" style="color:${FISH_TEAM[last.winnerTeam].color}">${FISH_TEAM[last.winnerTeam].name} 승 (🐟 ${last.score[0]} : ${last.score[1]})</span>${[...last.win, ...last.lose].map((k) => `<span class="chip">${tag(k)} ${AXIS[last.axis[k]]} · 정확도 ${last.goals[k]}%${k === last.mvp ? ' ⭐' : ''}</span>`).join('')}</div>` : ''}
    <p>누구로 할까요? (같은 팀 1마리 + 상대 2마리는 컴퓨터, 맡을 레버는 무작위)</p>
    <div class="grid">${KINDS.map((k) => `<button class="cat" data-act="${k}">${tag(k)}</button>`).join('')}</div>
    <div class="grid"><button class="sub" data-act="watch">관전 (모두 컴퓨터)</button></div>`);
  const human = a === 'watch' ? null : a;
  const order = KINDS.slice().sort(() => Math.random() - 0.5);
  if (human) { order.splice(order.indexOf(human), 1); order.unshift(human); }
  const teams = [[order[0], order[1]], [order[2], order[3]]];
  watching(!human); last = await runFishGame({ host: view, pad, teams, human, team: soloTeam('fish', { kinds: KINDS, teams }) }); watching(WATCH);
}
