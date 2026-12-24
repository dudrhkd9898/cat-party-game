// 안개 미로 미니게임 단독 시험 페이지 (휴대폰 하나: 나 + 컴퓨터 3마리, 또는 관전)
// 첫 판(2026-12-21, 그림은 2026-12-24). ?watch=1 = 바로 관전. 맡을 일(탈출 고양이·시점·유령·유령 시점)을 고름.
// 출구 열리는 모습 바로 보기: ?watch=1&door=1 (탈출 고양이가 다 모으고 문 앞에 선 때부터)
// 사진용 주소: ?role=run|look|mon|mlook&t=초&seed=  (그 초까지 컴퓨터로 돌리고 멈춤)
import { startSfx } from './sfx.js';
startSfx('tv');
import { CAVE_CSS } from './cave-game.js';
import { MAZE_CSS } from './maze-game.js';
import { BOAT_CSS } from './boat-game.js';
import { soloTeam, watching } from './solo-team.js';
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
window.__ready = true; const WATCH = Q.has('watch'); watching(WATCH);
const tag = (k) => `<i class="dot" style="background:${COLOR[k]}"></i>${NAMES[k]}`;
function ask(html) { pad.innerHTML = html; return new Promise((res) => pad.onclick = (e) => { const b = e.target.closest('button[data-act]'); if (b) { pad.onclick = null; res(b.dataset.act); } }); }
/** 나를 그 역할 자리에 두고 나머지는 섞음 */
function lineup(role) {
  const order = KINDS.slice().sort(() => Math.random() - 0.5);
  const human = role ? order[SLOT[role]] : null;
  return { teams: [[order[0], order[1]], [order[2], order[3]]], human };
}
const DOOR = Q.has('door');
/** 문 앞에서 시작: 셋을 세는 동안 문을 보고 서 있다가, 시작하면 바로 문이 열림 */
function atDoor() {
  let G = null; const id = setInterval(() => { const X = window.__fog; if (!X || X.G === G) return; const { S, F, exitPt } = X.G, c = S.cat;
    if (X.phase !== 'go') { [c.x, c.y] = exitPt(F.R - 3.6); S.yaw[0] = c.face = Math.atan2(-Math.cos(S.exitA), Math.sin(S.exitA)); [S.mon.x, S.mon.y] = [-c.x, -c.y]; c.have = F.NEED; S.items.slice(0, F.NEED).forEach((q) => { q.taken = true; }); return; }
    S.open = true; G = X.G; clearInterval(id); }, 30);
}
if (Q.has('t')) {
  const role = Q.get('role') || null, order = KINDS.slice(), human = role ? order[SLOT[role]] : null;
  await runFogGame({ host: view, pad, teams: [[order[0], order[1]], [order[2], order[3]]], human, role, seed: +(Q.get('seed') || 7), still: +Q.get('t'), top: Q.has('top') });
  window.__still = true;
} else {
  let last = null;
  for (;;) {
    const a = WATCH ? 'watch' : await ask(`<h3>🌫 안개 미로 · 2대2 <small>3판 격자 미로</small></h3>
      <p>밤 격자 미로(막다른 길 없는 바둑판, 벽은 키보다 높은 생울타리), 길 위에 덤불 10개. <b>탈출 팀</b> = 탈출 고양이(조이스틱) + 시점(휴대폰을 돌려 화면·초록 손전등 방향, 켜고 끄기). 노랑·파랑 물건은 손전등으로 비춰야만 보여요. 3개를 다 모으면 바깥 테두리 한 곳에 출구가 열려요. 손전등은 연달아 5초까지, 다 쓰면 2.5초 만에 다시 차요(화면 오른쪽 위 게이지).</p>
      <p>고양이가 멈추면 유령 눈에 안 보이지만(아주 가까우면 보임) 내 화면도 바깥부터 어두워져요. 덤불에 들어가면 유령 눈에 안 보여요. 유령은 손전등을 켰을 때만 내 화면에 보이고, 가까우면 휴대폰이 떨려요. 유령이 이쪽을 볼 때 손전등으로 눈을 1초 비추면 유령이 2초 동안 눈부셔 멈춰요.</p>
      <p><b>유령 팀</b> = 유령(조금 빠름) + 유령 시점·잡기. 초록 빛줄기와 빛이 닿은 곳, 가까이에서 움직이는 고양이를 쫓아요. 시점을 고양이 쪽으로 돌리면 ✋ 표시가 켜지고, 누르면 잡아요. 두 번 잡거나 90초가 지나면 유령 팀 승리.</p>
      <p class="note">조이스틱은 짝이 돌린 화면 방향 기준이에요. TV 왼쪽 = 탈출 팀 화면, 오른쪽 = 유령 팀 화면(색 빠진 밤눈).</p>
      ${last ? `<div class="list"><span class="chip" style="color:${FOG_TEAM[last.winnerTeam].color}">${FOG_TEAM[last.winnerTeam].name} 승</span>${[...last.win, ...last.lose].map((k) => `<span class="chip">${tag(k)} ${FOG_ROLE[last.role[k]]}${k === last.mvp ? ' ⭐' : ''}</span>`).join('')}</div>` : ''}
      <p>무엇을 맡을까요? (나머지 셋은 컴퓨터)</p>
      <div class="grid"><button class="big" data-act="run">🐾 탈출 고양이</button><button class="big" data-act="look">🔦 시점·손전등</button></div>
      <div class="grid"><button class="big" data-act="mon">👹 유령</button><button class="big" data-act="mlook">👁 유령 시점·잡기</button></div>
      <div class="grid"><button class="sub" data-act="watch">관전 (모두 컴퓨터)</button></div>`);
    const role = a === 'watch' ? null : a;
    const { teams, human } = lineup(role);
    watching(!human); if (DOOR) atDoor(); last = await runFogGame({ host: view, pad, teams, human, role, ...(DOOR ? { seed: 31 } : {}), team: soloTeam('fog', { kinds: KINDS, teams }) }); watching(WATCH);
  }
}
