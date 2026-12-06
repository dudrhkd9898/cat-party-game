// 왕을 잡아라 미니게임 단독 시험 페이지 (휴대폰 하나: 왕 또는 사냥꾼 1마리 + 나머지 컴퓨터, 또는 관전)
import { createFabrics } from './from-quilt/fabric.js';
import { loadDollRig } from './felt-doll.js';
import { CAVE_CSS } from './cave-game.js';
import { HOCKEY_CSS } from './hockey-game.js';
import { runKingGame } from './king-game.js';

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
  const a = await ask(`<h3>👑 왕을 잡아라 · 1대3 미니게임 시험</h3>
    <p>크고 빠른 왕을 사냥꾼 셋이 60초 안에 3번 터치하면 사냥꾼 승리, 버티면 왕 승리. 사냥꾼은 냥!을 누르면 웅크렸다가 덮쳐요. 왕은 냥!을 꾹 눌렀다 떼면 돌진해요.</p>
    ${last ? `<div class="list"><span class="chip">${last.kingWin ? '👑 왕 승리' : '사냥꾼 승리'} · 터치 ${last.total}</span>${last.hunters.map((k) => `<span class="chip">${tag(k)} 터치 ${last.tags[k]}</span>`).join('')}</div>` : ''}
    <div class="grid"><button class="big" data-act="king">👑 왕 하기</button><button class="big" data-act="hunter">사냥꾼 하기</button></div>
    <div class="grid"><button class="sub" data-act="watch">관전 (모두 컴퓨터)</button></div>`);
  const order = KINDS.slice().sort(() => Math.random() - 0.5);
  const human = a === 'watch' ? null : a === 'king' ? order[0] : order[1];
  last = await runKingGame({ host: view, pad, king: order[0], hunters: order.slice(1), human, rig, fabrics });
}
