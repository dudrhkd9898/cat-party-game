// 어부 옷 염색하기 단독 시험 페이지
import { soloPage } from './solo-page.js';
import { runDyeGame } from './dye-game.js';
soloPage({ game: 'dye', run: runDyeGame, how: ['물감 버튼을 누르는 동안 쏟아져요. 넣은 물감은 못 빼요. 물을 넣으면 연해져요.', '휴대폰을 흔들거나 젓기 버튼을 누르면 섞여서 진짜 색이 보여요.', '다 됐으면 옷을 담가요. 먼저 끝내면 남의 통에 물감 한 방울을 던질 수 있어요.'], keys: '1 2 3 4 를 누르고 있으면 물감과 물이 나와요. 스페이스로 젓고 엔터로 옷을 담가요. 끝낸 뒤에는 1 2 3 으로 던져요.' });
