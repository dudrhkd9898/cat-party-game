// 뜨거운 군고구마 단독 페이지: 말판에서 할 때와 같은 화면과 조작으로 혼자 해 보기, ?watch=1 바로 구경 (solo-page.js)
import { soloPage } from './solo-page.js';
import { runPotatoGame } from './potato-game.js';
soloPage({ game: 'potato', run: runPotatoGame, classic: true, how: ['고구마는 언제 터질지 몰라요. 들고 있으면 버튼을 누르거나 휴대폰을 휘둘러 던져요.','못 맞히면 나에게 돌아와 터져요. 옆에 있으면 같이 터져요.','안 들고 있을 때는 버튼으로 돌진해요.'], keys: '방향키로 움직이고 스페이스로 던지거나 돌진해요' });
