// 덤불 숨바꼭질 미니게임 단독 시험 페이지 (휴대폰 하나: 왕 또는 사냥꾼 1마리 + 나머지 컴퓨터, 또는 관전). ?watch=1 바로 관전
import { startSfx } from './sfx.js';
startSfx('tv');
import { CAVE_CSS } from './cave-game.js';
import { HOCKEY_CSS } from './hockey-game.js';
import { soloTeam, watching } from './solo-team.js';
import { runHideGame } from './hide-game.js';

const st = document.createElement('style'); st.textContent = CAVE_CSS + HOCKEY_CSS; document.head.appendChild(st);
const NAMES = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
const KINDS = ['cheese', 'mack', 'berry', 'tux'];
const view = document.getElementById('view'), pad = document.getElementById('pad');
document.getElementById('loading').remove();
window.__ready = true;
const WATCH = new URLSearchParams(location.search).has('watch'); watching(WATCH);
const tag = (k) => `<i class="dot" style="background:${COLOR[k]}"></i>${NAMES[k]}`;
function ask(html) { pad.innerHTML = html; return new Promise((res) => pad.onclick = (e) => { const b = e.target.closest('button[data-act]'); if (b) { pad.onclick = null; res(b.dataset.act); } }); }
let last = null;
for (;;) {
  const a = WATCH ? 'watch-grid' : await ask(`<h3>🌿 덤불 숨바꼭질 · 1대3 왕 사냥 미니게임 시험</h3>
    <p>작은 생쥐 왕(덤불 안에서는 사냥꾼과 같은 빠르기, 덤불 밖에서는 느림)이 두꺼운 덤불숲에 숨어요(덤불 안 = 화면에서 사라짐). 사냥꾼 셋은 뿅망치로 바로 앞 한 곳을 내려쳐서(연달아 5번이면 2초 탈진) 60초 안에 3번 찾으면 승리. 10초마다 "찍~" 소리: 대략 위치에 원 + 숨은 덤불이 흔들려요.</p>
    <p>☀️ 낮 → 1번 찾으면 🌇 노을: 바람에 낙엽이 덤불 위에 쌓이고, 낙엽 덮인 덤불 안에서 왕이 움직이면 바스락 → 2번 찾으면 큰 바람이 낙엽을 날리고 🌙 밤: 사냥꾼 랜턴 둘레만 보여요. 반딧불이 무리 3곳이 덤불을 옮겨 다니며 둘레를 밝히고, 왕이 그 덤불 안에서 움직이면 반짝 흩어져요.</p>
    <p class="note">진짜 TV + 휴대폰에서는 왕 휴대폰에만 왕 위치가 보이고, 사냥꾼 휴대폰은 가까울수록 진동해요. 이 한 화면 시험에서는 내가 왕이면 숨은 자리가 반투명하게, 내가 사냥꾼이면 가까움 막대와 진동으로 보여요.</p>
    ${last ? `<div class="list"><span class="chip">${last.kingWin ? '👑 왕 승리' : '사냥꾼 승리'} · ${last.total}번 찾음</span>${last.hunters.map((k) => `<span class="chip">${tag(k)} 찾기 ${last.tags[k]}</span>`).join('')}</div>` : ''}
    <p><b>판 고르기</b>: <b>덤불숲</b> = 덤불숲 8곳 + 이어진 길 / <b>덤불 칸</b>(2026-12-19 시험) = 마당 전체가 네모 덤불 칸 12×8(돌 칸 3·화분 칸 3은 못 지나감). 생쥐가 움직이면 그 칸이 흔들리고(가만히 있어도 10초마다), 노을과 밤에는 바람이 불 때마다 단풍 든 덤불이 몇 칸씩 사라져요. 찍 소리와 원은 없어요(밤에 빛이 안 닿는 칸은 꿈틀대도 안 보여요). 반딧불이는 6무리.</p>
    <div class="grid"><button class="big" data-act="king">🐭 왕 · 덤불숲</button><button class="big" data-act="hunter">사냥꾼 · 덤불숲</button></div>
    <div class="grid"><button class="big" data-act="king-grid">🐭 왕 · 덤불 칸</button><button class="big" data-act="hunter-grid">사냥꾼 · 덤불 칸</button></div>
    <div class="grid"><button class="sub" data-act="watch">관전 · 덤불숲</button><button class="sub" data-act="watch-grid">관전 · 덤불 칸</button></div>`);
  const order = KINDS.slice().sort(() => Math.random() - 0.5);
  const grid = a.endsWith('-grid'), act = a.replace('-grid', '');
  const human = act === 'watch' ? null : act === 'king' ? order[0] : order[1];
  watching(!human); last = await runHideGame({ host: view, pad, king: order[0], hunters: order.slice(1), human, grid, team: human ? null : soloTeam('hide', { kinds: KINDS, king: order[0] }) }); watching(WATCH);      // 내가 하면 숨은 왕의 자리를 이 화면에 보여야 해서 시험용 화면 그대로
}
