// 털뭉치 미로 쟁반 미니게임 단독 시험 페이지 (휴대폰 하나: 나 + 컴퓨터 동료 vs 컴퓨터 2마리, 또는 관전)
import { createFabrics } from './from-quilt/fabric.js';
import { loadDollRig } from './felt-doll.js';
import { CAVE_CSS } from './cave-game.js';
import { runMazeGame, MAZE_CSS, MAZE_TEAM } from './maze-game.js';

const st = document.createElement('style'); st.textContent = CAVE_CSS + MAZE_CSS; document.head.appendChild(st);
const NAMES = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
const AXIS = { x: '←→ 좌우', y: '↑↓ 앞뒤' };
const KINDS = ['cheese', 'mack', 'berry', 'tux'];
const view = document.getElementById('view'), pad = document.getElementById('pad');
const [fabrics, rig] = [createFabrics(), await loadDollRig(undefined, window.CAT_USER || './figure/cat-user.glb', { all: true })];
document.getElementById('loading').remove();
window.__ready = true;
const tag = (k) => `<i class="dot" style="background:${COLOR[k]}"></i>${NAMES[k]}`;
function ask(html) { pad.innerHTML = html; return new Promise((res) => pad.onclick = (e) => { const b = e.target.closest('button[data-act]'); if (b) { pad.onclick = null; res(b.dataset.act); } }); }
let last = null;
for (;;) {
  const a = await ask(`<h3>털뭉치 미로 쟁반 · 2대2 미니게임 시험</h3>
    <p>팀마다 쟁반 하나. 한 명은 좌우, 한 명은 앞뒤만 기울여서 털뭉치를 구멍에 안 빠뜨리고 생선 접시까지! 둘이 냥!을 같이 누르면 털뭉치가 톡 떠서 구멍을 건너요.</p>
    ${last ? `<div class="list"><span class="chip" style="color:${MAZE_TEAM[last.winnerTeam].color}">${MAZE_TEAM[last.winnerTeam].name} 승 (${last.score[0]}% : ${last.score[1]}%)</span>${[...last.win, ...last.lose].map((k) => `<span class="chip">${tag(k)} ${AXIS[last.axis[k]]} · 정확도 ${last.goals[k]}%${k === last.mvp ? ' ⭐' : ''}</span>`).join('')}</div>` : ''}
    <p>누구로 할까요? (같은 팀 1마리 + 상대 2마리는 컴퓨터, 맡을 쪽은 무작위)</p>
    <div class="grid">${KINDS.map((k) => `<button class="cat" data-act="${k}">${tag(k)}</button>`).join('')}</div>
    <div class="grid"><button class="sub" data-act="watch">관전 (모두 컴퓨터)</button></div>`);
  const human = a === 'watch' ? null : a;
  const order = KINDS.slice().sort(() => Math.random() - 0.5);
  if (human) { order.splice(order.indexOf(human), 1); order.unshift(human); }
  const teams = [[order[0], order[1]], [order[2], order[3]]];
  last = await runMazeGame({ host: view, pad, teams, human, rig, fabrics });
}
