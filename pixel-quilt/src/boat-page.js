// 종이배 개울 경주 미니게임 단독 시험 페이지 (휴대폰 하나: 나 + 컴퓨터 동료 vs 컴퓨터 2마리, 또는 관전)
import { createFabrics } from './from-quilt/fabric.js';
import { loadDollRig } from './felt-doll.js';
import { CAVE_CSS } from './cave-game.js';
import { MAZE_CSS } from './maze-game.js';
import { runBoatGame, BOAT_CSS, BOAT_TEAM } from './boat-game.js';

const st = document.createElement('style'); st.textContent = CAVE_CSS + MAZE_CSS + BOAT_CSS; document.head.appendChild(st);
const NAMES = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
const SIDE = { L: '왼쪽 노', R: '오른쪽 노' };
const KINDS = ['cheese', 'mack', 'berry', 'tux'];
const view = document.getElementById('view'), pad = document.getElementById('pad');
const [fabrics, rig] = [createFabrics(), await loadDollRig(undefined, window.CAT_USER || './figure/cat-user.glb', { all: true })];
document.getElementById('loading').remove();
window.__ready = true;
const tag = (k) => `<i class="dot" style="background:${COLOR[k]}"></i>${NAMES[k]}`;
function ask(html) { pad.innerHTML = html; return new Promise((res) => pad.onclick = (e) => { const b = e.target.closest('button[data-act]'); if (b) { pad.onclick = null; res(b.dataset.act); } }); }
let last = null;
for (;;) {
  const a = await ask(`<h3>종이배 개울 경주 · 2대2 미니게임 시험</h3>
    <p>팀마다 종이배 한 척. 한 명은 왼쪽 노, 한 명은 오른쪽 노! 젓기 버튼(또는 휴대폰을 앞으로 넘겼다 뒤로 당기기)으로 노를 저어요. 한쪽만 저으면 배가 돌고, 둘이 같이 저으면 "영차!" 쭉 나가요. 냥! = 앞 배에 물 튀기기.</p>
    ${last ? `<div class="list"><span class="chip" style="color:${BOAT_TEAM[last.winnerTeam].color}">${BOAT_TEAM[last.winnerTeam].name} 승 (${last.score[0]}% : ${last.score[1]}%)</span>${[...last.win, ...last.lose].map((k) => `<span class="chip">${tag(k)} ${SIDE[last.side[k]]} · 젓기 ${last.goals[k]}번${k === last.mvp ? ' ⭐' : ''}</span>`).join('')}</div>` : ''}
    <p>누구로 할까요? (같은 팀 1마리 + 상대 2마리는 컴퓨터, 노는 무작위)</p>
    <div class="grid">${KINDS.map((k) => `<button class="cat" data-act="${k}">${tag(k)}</button>`).join('')}</div>
    <div class="grid"><button class="sub" data-act="watch">관전 (모두 컴퓨터)</button></div>`);
  const human = a === 'watch' ? null : a;
  const order = KINDS.slice().sort(() => Math.random() - 0.5);
  if (human) { order.splice(order.indexOf(human), 1); order.unshift(human); }
  const teams = [[order[0], order[1]], [order[2], order[3]]];
  last = await runBoatGame({ host: view, pad, teams, human, rig, fabrics });
}
