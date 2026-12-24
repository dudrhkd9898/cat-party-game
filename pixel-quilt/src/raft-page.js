// 바다 뗏목 미니게임 단독 시험 페이지 (휴대폰 하나: 나 1마리 + 컴퓨터 3마리, 또는 관전). ?watch=1 바로 관전(화면 가득)
import { startSfx } from './sfx.js';
startSfx('tv');
import { createFabrics } from './from-quilt/fabric.js';
import { loadDollRig } from './felt-doll.js';
import { CAVE_CSS } from './cave-game.js';
import { HOCKEY_CSS } from './hockey-game.js';
import { soloTeam, watching } from './solo-team.js';
import { runRaftGame, RAFT_CSS } from './raft-game.js';

const st = document.createElement('style'); st.textContent = CAVE_CSS + HOCKEY_CSS + RAFT_CSS; document.head.appendChild(st);
const WATCH = new URLSearchParams(location.search).has('watch'); watching(WATCH);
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
  const a = WATCH ? 'watch' : await ask(`<h3>🛶 바다 뗏목 · 개인전 미니게임 시험</h3>
    <p>바다 위 작은 뗏목에서 끝까지 버티면 1등! 상어가 뗏목 둘레를 돌며 바깥 줄을 하나씩 갉아먹어요(빨간 띠가 깜빡이면 그 줄에서 비켜요). 바다에서 튀어 오른 큰 물고기에 맞으면 튕겨 나가고, 멸치는 화들짝 펄쩍. 파도가 오면 점프(버튼, 스페이스, 또는 휴대폰 위로 휘두르기)로 넘어요. 30초에는 큰 너울이 와서 뗏목이 기울어요. 냥!(K)으로 앞 고양이를 밀 수 있어요. 빠지면 물귀신이 되어 냥!으로 폴짝 뛰어 파문을 보내요.</p>
    ${last ? `<div class="list">${last.map((k, i) => `<span class="chip">${i + 1}등 ${tag(k)}</span>`).join('')}</div>` : ''}
    <p>누구로 할까요? (나머지 3마리는 컴퓨터)</p>
    <div class="grid">${KINDS.map((k) => `<button class="cat" data-act="${k}">${tag(k)}</button>`).join('')}</div>
    <div class="grid"><button class="sub" data-act="watch">관전 (모두 컴퓨터)</button></div>`);
  watching(a === 'watch'); last = await runRaftGame({ host: view, pad, kinds: KINDS, human: a === 'watch' ? null : a, rig, fabrics, team: soloTeam('raft', { kinds: KINDS }) }); watching(WATCH);
}
