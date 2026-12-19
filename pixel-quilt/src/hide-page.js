// 덤불 숨바꼭질 미니게임 단독 시험 페이지 (휴대폰 하나: 왕 또는 사냥꾼 1마리 + 나머지 컴퓨터, 또는 관전)
import { CAVE_CSS } from './cave-game.js';
import { HOCKEY_CSS } from './hockey-game.js';
import { runHideGame } from './hide-game.js';

const st = document.createElement('style'); st.textContent = CAVE_CSS + HOCKEY_CSS; document.head.appendChild(st);
const NAMES = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
const KINDS = ['cheese', 'mack', 'berry', 'tux'];
const view = document.getElementById('view'), pad = document.getElementById('pad');
document.getElementById('loading').remove();
window.__ready = true;
const tag = (k) => `<i class="dot" style="background:${COLOR[k]}"></i>${NAMES[k]}`;
function ask(html) { pad.innerHTML = html; return new Promise((res) => pad.onclick = (e) => { const b = e.target.closest('button[data-act]'); if (b) { pad.onclick = null; res(b.dataset.act); } }); }
let last = null;
for (;;) {
  const a = await ask(`<h3>🌿 덤불 숨바꼭질 · 1대3 왕 사냥 미니게임 시험</h3>
    <p>작은 생쥐 왕(덤불 안에서는 사냥꾼보다 빠르고, 덤불 밖에서는 느림)이 두꺼운 덤불숲에 숨어요(덤불 안 = 화면에서 사라짐). 사냥꾼 셋은 뿅망치로 바로 앞 한 곳을 내려쳐서(휘두르는 동안 멈춤, 연달아 3번이면 2초 탈진) 60초 안에 3번 찾으면 승리. 10초마다 "찍~" 소리: 대략 위치에 원 + 숨은 덤불이 흔들려요.</p>
    <p>☀️ 낮 → 1번 찾으면 🌇 노을: 바람에 낙엽이 덤불 위에 쌓이고, 낙엽 덮인 덤불 안에서 왕이 움직이면 바스락 → 2번 찾으면 큰 바람이 낙엽을 날리고 🌙 밤: 사냥꾼 랜턴 둘레만 보여요. 반딧불이 무리 3곳이 덤불을 옮겨 다니며 둘레를 밝히고, 왕이 그 덤불 안에서 움직이면 반짝 흩어져요.</p>
    <p class="note">회색 기본 도형 시험판(재미·밸런스 확인용, 그림은 나중에).</p>
    <p class="note">진짜 TV + 휴대폰에서는 왕 휴대폰에만 왕 위치가 보이고, 사냥꾼 휴대폰은 가까울수록 진동해요. 이 한 화면 시험에서는 내가 왕이면 숨은 자리가 반투명하게, 내가 사냥꾼이면 가까움 막대와 진동으로 보여요.</p>
    ${last ? `<div class="list"><span class="chip">${last.kingWin ? '👑 왕 승리' : '사냥꾼 승리'} · ${last.total}번 찾음</span>${last.hunters.map((k) => `<span class="chip">${tag(k)} 찾기 ${last.tags[k]}</span>`).join('')}</div>` : ''}
    <div class="grid"><button class="big" data-act="king">🐭 왕 하기</button><button class="big" data-act="hunter">사냥꾼 하기</button></div>
    <div class="grid"><button class="sub" data-act="watch">관전 (모두 컴퓨터)</button></div>`);
  const order = KINDS.slice().sort(() => Math.random() - 0.5);
  const human = a === 'watch' ? null : a === 'king' ? order[0] : order[1];
  last = await runHideGame({ host: view, pad, king: order[0], hunters: order.slice(1), human });
}
