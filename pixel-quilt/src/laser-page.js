// 레이저 포인터 쟁탈 미니게임 단독 시험 페이지 (휴대폰 하나: 나 1마리 + 컴퓨터 3마리, 또는 관전)
import { createFabrics } from './from-quilt/fabric.js';
import { loadDollRig } from './felt-doll.js';
import { CAVE_CSS } from './cave-game.js';
import { HOCKEY_CSS } from './hockey-game.js';
import { runLaserGame, LASER_CSS } from './laser-game.js';

const st = document.createElement('style'); st.textContent = CAVE_CSS + HOCKEY_CSS + LASER_CSS; document.head.appendChild(st);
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
  const a = await ask(`<h3>🔴 레이저 포인터 쟁탈 · 개인전 미니게임 시험</h3>
    <p>60초 동안 빨간 점 위에 서 있으면 1초에 10점. 점 위에서 가장 가운데에 있는 한 마리만 점수를 얻어요. 냥!으로 앞 고양이를 밀쳐 내요. 가끔 나오는 생쥐에 닿으면 냥! 연타(또는 흔들기)로 게이지를 채워 덮치기, 잡으면 +30점!</p>
    ${last ? `<div class="list">${last.map((k, i) => `<span class="chip">${i + 1}등 ${tag(k)}</span>`).join('')}</div>` : ''}
    <p>누구로 할까요? (나머지 3마리는 컴퓨터)</p>
    <div class="grid">${KINDS.map((k) => `<button class="cat" data-act="${k}">${tag(k)}</button>`).join('')}</div>
    <div class="grid"><button class="sub" data-act="watch">관전 (모두 컴퓨터)</button></div>`);
  last = await runLaserGame({ host: view, pad, kinds: KINDS, human: a === 'watch' ? null : a, rig, fabrics });
}
