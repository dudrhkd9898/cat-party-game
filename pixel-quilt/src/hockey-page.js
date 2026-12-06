// 털뭉치 하키 미니게임 단독 시험 페이지 (휴대폰 하나: 나 + 컴퓨터 동료 vs 컴퓨터 2마리, 또는 관전)
import { createFabrics } from './from-quilt/fabric.js';
import { loadDollRig } from './felt-doll.js';
import { CAVE_CSS } from './cave-game.js';
import { runHockeyGame, HOCKEY_CSS, TEAM } from './hockey-game.js';

const st = document.createElement('style'); st.textContent = CAVE_CSS + HOCKEY_CSS; document.head.appendChild(st);
const NAMES = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
const KINDS = ['cheese', 'mack', 'berry', 'tux'];
const view = document.getElementById('view'), pad = document.getElementById('pad');
const [fabrics, rig] = [createFabrics(), await loadDollRig(undefined, window.CAT_USER || './figure/cat-user.glb', { all: true })];
document.getElementById('loading').remove();
window.__ready = true;
const tag = (k) => `<i class="dot" style="background:${COLOR[k]}"></i>${NAMES[k]}`;
function ask(html) { pad.innerHTML = html; return new Promise((res) => pad.onclick = (e) => { const b = e.target.closest('button[data-act]'); if (b) { pad.onclick = null; res(b.dataset.act); } }); }
let last = null;
for (;;) {
  const a = await ask(`<h3>털뭉치 하키 · 2대2 미니게임 시험</h3>
    <p>60초 동안 털실 뭉치를 상대 상자에 더 많이 넣는 팀이 이겨요. 몸으로 몰고 가고, 냥!을 꾹 눌렀다 떼면 슛(오래 누를수록 세게). 공이 멀면 냥!은 밀치기.</p>
    ${last ? `<div class="list"><span class="chip" style="color:${TEAM[last.winnerTeam].color}">${TEAM[last.winnerTeam].name} 승 ${last.score[0]}:${last.score[1]}</span>${[...last.win, ...last.lose].map((k) => `<span class="chip">${tag(k)} 골 ${last.goals[k]}${k === last.mvp ? ' ⭐' : ''}</span>`).join('')}</div>` : ''}
    <p>누구로 할까요? (같은 팀 1마리 + 상대 2마리는 컴퓨터)</p>
    <div class="grid">${KINDS.map((k) => `<button class="cat" data-act="${k}">${tag(k)}</button>`).join('')}</div>
    <div class="grid"><button class="sub" data-act="watch">관전 (모두 컴퓨터)</button></div>`);
  const human = a === 'watch' ? null : a;
  const order = KINDS.slice().sort(() => Math.random() - 0.5);
  if (human) { order.splice(order.indexOf(human), 1); order.unshift(human); }
  const teams = [[order[0], order[1]], [order[2], order[3]]];
  last = await runHockeyGame({ host: view, pad, teams, human, rig, fabrics });
}
