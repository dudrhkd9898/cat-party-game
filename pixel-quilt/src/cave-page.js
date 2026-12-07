// 동굴 물웅덩이 미니게임 단독 시험 페이지 (휴대폰 하나: 나 1마리 + 컴퓨터 3마리, 또는 관전)
import { createFabrics } from './from-quilt/fabric.js';
import { loadDollRig } from './felt-doll.js';
import { runCaveGame, CAVE_CSS } from './cave-game.js';

const st = document.createElement('style'); st.textContent = CAVE_CSS; document.head.appendChild(st);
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
  const a = await ask(`<h3>동굴 물웅덩이 · 미니게임 시험</h3>
    <p>빛나는 연잎 위에서 60초 버티기! 종유석 그림자를 피하고, 물결이 오면 점프, 냥!으로 밀치기. 물에 빠지면 탈락.</p>
    ${last ? `<div class="list">${last.map((k, i) => `<span class="chip">${i + 1}등 ${tag(k)}</span>`).join('')}</div>` : ''}
    <p>누구로 할까요? (나머지는 컴퓨터)</p><p class="note">게임 화면 오른쪽 위: 빛 번짐 고르기 · ⏸ 멈춤 · 🎨 내 그림 넣어 보기</p>
    <div class="grid">${KINDS.map((k) => `<button class="cat" data-act="${k}">${tag(k)}</button>`).join('')}</div>
    <div class="grid"><button class="sub" data-act="watch">관전 (모두 컴퓨터)</button></div>`);
  last = await runCaveGame({ host: view, pad, kinds: KINDS, human: a === 'watch' ? null : a, rig, fabrics, tools: true });
}
