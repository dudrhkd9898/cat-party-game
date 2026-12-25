// 덤불 숨바꼭질 단독 페이지: 말판에서 할 때와 같은 화면과 조작으로 혼자 해 보기, ?watch=1 바로 구경 (solo-page.js)
import { soloPage } from './solo-page.js';
import { runHideGame } from './hide-game.js';
soloPage({ game: 'hide', run: runHideGame, classic: true, king: true, roles: [{ v: 'king', b: '생쥐 왕', c: '#d99a2b', i: 0 }, { v: 'hunter', b: '사냥꾼', c: '#5f83b8', i: 1 }], how: ['왕은 덤불에 숨어 60초를 버텨요. 움직이면 덤불이 꿈틀대요.','왕의 자리는 아래 작은 지도에만 보여요.','사냥꾼이 뿅망치로 3번 맞히면 이겨요.'], keys: '방향키로 움직이고 스페이스로 내려쳐요' });
