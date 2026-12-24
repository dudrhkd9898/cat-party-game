// 뜨거운 군고구마 미니게임 단독 시험 페이지 (휴대폰 하나: 나 1마리 + 컴퓨터 3마리, 또는 관전)
import { startSfx } from './sfx.js';
startSfx('tv');
import { createFabrics } from './from-quilt/fabric.js';
import { loadDollRig } from './felt-doll.js';
import { CAVE_CSS } from './cave-game.js';
import { HOCKEY_CSS } from './hockey-game.js';
import { runPotatoGame, POTATO_CSS } from './potato-game.js';

const st = document.createElement('style'); st.textContent = CAVE_CSS + HOCKEY_CSS + POTATO_CSS; document.head.appendChild(st);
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
  const a = await ask(`<h3>🍠 뜨거운 군고구마 · 개인전 미니게임 시험</h3>
    <p>군고구마가 언제 펑! 터질지 몰라요. 터질 때 들고 있으면 탈락! 들고 있으면 냥!(또는 휴대폰 휘두르기)으로 다른 고양이에게 던져요. 받은 뒤 1.5초는 못 던져요. 안 들고 있을 땐 냥! = 앞으로 돌진(다른 고양이에게 부딪히면 밀쳐 내요, 돌진 중에도 고구마는 받아요). 던지는 거리는 짧고, 빗나가 떨어진 고구마는 던진 고양이에게 빠르게 데굴데굴 굴러가요(그사이 터지면 던진 고양이가 펑!). 마지막까지 남으면 1등!</p>
    ${last ? `<div class="list">${last.map((k, i) => `<span class="chip">${i + 1}등 ${tag(k)}</span>`).join('')}</div>` : ''}
    <p>누구로 할까요? (나머지 3마리는 컴퓨터)</p>
    <div class="grid">${KINDS.map((k) => `<button class="cat" data-act="${k}">${tag(k)}</button>`).join('')}</div>
    <div class="grid"><button class="sub" data-act="watch">관전 (모두 컴퓨터)</button></div>`);
  last = await runPotatoGame({ host: view, pad, kinds: KINDS, human: a === 'watch' ? null : a, rig, fabrics });
}
