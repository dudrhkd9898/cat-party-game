// 방울 훔치기 단독 페이지: 말판에서 할 때와 같은 화면과 조작으로 혼자 해 보기, ?watch=1 바로 구경 (solo-page.js)
import { soloPage } from './solo-page.js';
import { runBellGame } from './bell-game.js';
soloPage({ game: 'bell', run: runBellGame, classic: true, how: ['소리를 내야 앞이 보여요. 방울을 주워 내 색 바구니에 넣어요.','유령은 소리를 듣고 와요. 잡히면 방울을 다 쏟아요.','조이스틱을 살짝 밀면 살금살금 걸어요.'], keys: '방향키로 움직이고 스페이스로 소리를 내요' });
