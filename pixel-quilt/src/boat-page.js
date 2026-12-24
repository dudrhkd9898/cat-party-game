// 종이배 개울 경주 미니게임 단독 시험 페이지 (휴대폰 하나: 나 + 컴퓨터 동료 vs 컴퓨터 2마리, 또는 관전)
// 2판(2026-12-21): 회색 기본 도형 시험판. 운전(노)·사수(물대포)를 시작할 때 고름.
// 사진용 주소: ?cat=cheese&role=gun&t=초&seed=  (그 초까지 컴퓨터로 돌리고 멈춤)
import { startSfx } from './sfx.js';
startSfx('tv');
import { createFabrics } from './from-quilt/fabric.js';
import { loadDollRig } from './felt-doll.js';
import { CAVE_CSS } from './cave-game.js';
import { MAZE_CSS } from './maze-game.js';
import { soloTeam, watching } from './solo-team.js';
import { runBoatGame, BOAT_CSS, BOAT_TEAM, ROLE } from './boat-game.js';

const st = document.createElement('style'); st.textContent = CAVE_CSS + MAZE_CSS + BOAT_CSS; document.head.appendChild(st);
const NAMES = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
const KINDS = ['cheese', 'mack', 'berry', 'tux'];
const Q = new URLSearchParams(location.search), WATCH = Q.has('watch'); watching(WATCH);      // ?watch=1 바로 관전(화면 가득)
const view = document.getElementById('view'), pad = document.getElementById('pad');
const [fabrics, rig] = [createFabrics(), await loadDollRig(undefined, window.CAT_USER || './figure/cat-user.glb', { all: true })];
document.getElementById('loading').remove();
window.__ready = true;
const tag = (k) => `<i class="dot" style="background:${COLOR[k]}"></i>${NAMES[k]}`;
function ask(html) { pad.innerHTML = html; return new Promise((res) => pad.onclick = (e) => { const b = e.target.closest('button[data-act]'); if (b) { pad.onclick = null; res(b.dataset.act); } }); }
if (Q.has('t')) {
  const human = Q.get('cat') || null;
  const order = KINDS.slice(); if (human) { order.splice(order.indexOf(human), 1); order.unshift(human); }
  await runBoatGame({ host: view, pad, teams: [[order[0], order[1]], [order[2], order[3]]], human, role: Q.get('role') || 'gun', rig, fabrics, seed: +(Q.get('seed') || 7), still: +Q.get('t') });
  window.__still = true;
} else {
  let last = null;
  for (;;) {
    const a = WATCH ? 'watch' : await ask(`<h3>종이배 개울 경주 · 2대2</h3>
      <p>팀마다 종이배 한 척에 둘: <b>운전</b>(엄지로 아래로 쓸어 왼쪽·오른쪽 노, 같이 쓸면 더 빨라요)과 <b>사수</b>(뱃머리 물대포, 노란 물방울 = 쏠 수 있음). 출발 전 5초 연습 풍선. 물레방아 살 사이로, 쓰러지는 나무, 비버 댐 문, 갈림길(짧은 길 = 급류·동굴 종유석 / 긴 길 = 곰·물고기·오리), 큰 폭포, 소용돌이, 머리핀 커브, 간헐천을 지나 바다 결승선까지!</p>
      ${last ? `<div class="list"><span class="chip" style="color:${BOAT_TEAM[last.winnerTeam].color}">${BOAT_TEAM[last.winnerTeam].name} 승 (${last.score[0]}% : ${last.score[1]}%)</span>${[...last.win, ...last.lose].map((k) => `<span class="chip">${tag(k)} ${ROLE[last.role[k]]} · 활약 ${last.goals[k]}${k === last.mvp ? ' ⭐' : ''}</span>`).join('')}</div>` : ''}
      <p>누구로 할까요? (같은 팀 1마리 + 상대 2마리는 컴퓨터, 맡을 일은 다음에 골라요)</p>
      <div class="grid">${KINDS.map((k) => `<button class="cat" data-act="${k}">${tag(k)}</button>`).join('')}</div>
      <div class="grid"><button class="sub" data-act="watch">관전 (모두 컴퓨터)</button></div>`);
    const human = a === 'watch' ? null : a;
    const order = KINDS.slice().sort(() => Math.random() - 0.5);
    if (human) { order.splice(order.indexOf(human), 1); order.unshift(human); }
    const teams = [[order[0], order[1]], [order[2], order[3]]]; watching(!human);
    last = await runBoatGame({ host: view, pad, teams, human, rig, fabrics, team: soloTeam('boat', { kinds: KINDS, teams }) }); watching(WATCH);
  }
}
