// 안개 미로 미니게임 단독 시험 페이지 (휴대폰 하나: 나 + 컴퓨터 3마리, 또는 관전)
// 첫 판(2026-12-21): 회색 기본 도형 시험판. 맡을 일(탈출 고양이·시점·괴물·괴물 시점)을 고름.
// 사진용 주소: ?role=run|look|mon|mlook&t=초&seed=  (그 초까지 컴퓨터로 돌리고 멈춤)
import { CAVE_CSS } from './cave-game.js';
import { MAZE_CSS } from './maze-game.js';
import { BOAT_CSS } from './boat-game.js';
import { runFogGame, FOG_CSS, FOG_TEAM } from './fog-game.js';
import { FOG_ROLE } from './game/fog-rules.js';

const st = document.createElement('style'); st.textContent = CAVE_CSS + MAZE_CSS + BOAT_CSS + FOG_CSS; document.head.appendChild(st);
const NAMES = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
const KINDS = ['cheese', 'mack', 'berry', 'tux'];
const SLOT = { run: 0, look: 1, mon: 2, mlook: 3 };
const Q = new URLSearchParams(location.search);
const view = document.getElementById('view'), pad = document.getElementById('pad');
document.getElementById('loading').remove();
window.__ready = true;
const tag = (k) => `<i class="dot" style="background:${COLOR[k]}"></i>${NAMES[k]}`;
function ask(html) { pad.innerHTML = html; return new Promise((res) => pad.onclick = (e) => { const b = e.target.closest('button[data-act]'); if (b) { pad.onclick = null; res(b.dataset.act); } }); }
/** 나를 그 역할 자리에 두고 나머지는 섞음 */
function lineup(role) {
  const order = KINDS.slice().sort(() => Math.random() - 0.5);
  const human = role ? order[SLOT[role]] : null;
  return { teams: [[order[0], order[1]], [order[2], order[3]]], human };
}
if (Q.has('t')) {
  const role = Q.get('role') || null, order = KINDS.slice(), human = role ? order[SLOT[role]] : null;
  await runFogGame({ host: view, pad, teams: [[order[0], order[1]], [order[2], order[3]]], human, role, seed: +(Q.get('seed') || 7), still: +Q.get('t'), top: Q.has('top') });
  window.__still = true;
} else {
  let last = null;
  for (;;) {
    const a = await ask(`<h3>🌫 안개 미로 · 2대2 <small>첫 판 회색 기본 도형</small></h3>
      <p>밤안개 낀 나무 미로. <b>탈출 팀</b> = 탈출 고양이(조이스틱: 살짝 = 살금살금, 끝까지 = 달리기 → 발소리) + 시점(휴대폰을 돌려 화면·손전등 방향, 손전등 켜고 끄기). 물건 3개(병뚜껑·상자·고무줄)를 모으면 위·아래 출구가 열려요.</p>
      <p><b>괴물 팀</b> = 괴물(조금 빠름, 둘레 3m만 보임) + 괴물 시점. 켜진 손전등 빛과 발소리 파문을 쫓아 0.5m 안에 닿으면 잡아요. 두 번 잡거나 ${90}초가 지나면 괴물 팀 승리.</p>
      <p class="note">조이스틱은 짝이 돌린 화면 방향 기준이에요. TV 왼쪽 = 탈출 팀 화면, 오른쪽 = 괴물 팀 화면.</p>
      ${last ? `<div class="list"><span class="chip" style="color:${FOG_TEAM[last.winnerTeam].color}">${FOG_TEAM[last.winnerTeam].name} 승</span>${[...last.win, ...last.lose].map((k) => `<span class="chip">${tag(k)} ${FOG_ROLE[last.role[k]]}${k === last.mvp ? ' ⭐' : ''}</span>`).join('')}</div>` : ''}
      <p>무엇을 맡을까요? (나머지 셋은 컴퓨터)</p>
      <div class="grid"><button class="big" data-act="run">🐾 탈출 고양이</button><button class="big" data-act="look">🔦 시점·손전등</button></div>
      <div class="grid"><button class="big" data-act="mon">👹 괴물</button><button class="big" data-act="mlook">👁 괴물 시점</button></div>
      <div class="grid"><button class="sub" data-act="watch">관전 (모두 컴퓨터)</button></div>`);
    const role = a === 'watch' ? null : a;
    const { teams, human } = lineup(role);
    last = await runFogGame({ host: view, pad, teams, human, role });
  }
}
