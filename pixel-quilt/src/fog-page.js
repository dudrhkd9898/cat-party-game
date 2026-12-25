// 안개 미로 단독 페이지: 말판에서 할 때와 같은 화면과 조작으로 혼자 해 보기, ?watch=1 바로 구경 (solo-page.js)
import { soloPage } from './solo-page.js';
import { runFogGame } from './fog-game.js';
const Q = new URLSearchParams(location.search);
/** ?door=1 문 앞에서 시작: 셋을 세는 동안 문을 보고 서 있다가, 시작하면 바로 문이 열림 */
if (Q.has('door')) { let G = null; const id = setInterval(() => { const X = window.__fog; if (!X || X.G === G) return; const { S, F, exitPt } = X.G, c = S.cat;
  if (X.phase !== 'go') { [c.x, c.y] = exitPt(F.R - 3.6); S.yaw[0] = c.face = Math.atan2(-Math.cos(S.exitA), Math.sin(S.exitA)); [S.mon.x, S.mon.y] = [-c.x, -c.y]; c.have = F.NEED; S.items.slice(0, F.NEED).forEach((q) => { q.taken = true; }); return; }
  S.open = true; G = X.G; clearInterval(id); }, 30); }
soloPage({ game: 'fog', run: runFogGame, classic: true, teams: true, roles: [{ v: 'run', b: '탈출 고양이', c: '#4a8f5c', side: 0 }, { v: 'look', b: '손전등', c: '#5f9f6d', side: 0 }, { v: 'mon', b: '유령', c: '#7a5a8c', side: 1 }, { v: 'mlook', b: '유령 눈', c: '#8f6fa2', side: 1 }], how: ['탈출 팀은 물건 3개를 비춰 찾고 출구로 나가요.','유령 팀은 고양이를 두 번 잡으면 이겨요.','유령 눈을 1초 비추면 눈이 부셔 멈춰요.'], keys: '방향키로 움직이거나 돌아보고 스페이스로 버튼' });
