// 잠든 강아지의 간식 단독 시험 페이지
import { soloPage } from './solo-page.js';
import { runDogGame } from './dog-game.js';
soloPage({ game: 'dog', run: runDogGame, how: ['소시지에 닿으면 꼬리 뒤에 붙어요. 끝날 때 가장 많이 단 고양이가 이겨요.', '때리면 하나, 꾹 눌렀다 떼면 두세 개를 떨어뜨려요. 떨어진 것은 먼저 줍는 고양이 것이에요.', '아래 막대는 소리예요. 다 차면 강아지가 깨서 가장 시끄러운 고양이를 밟아요.'], keys: '방향키로 움직이고 스페이스로 때려요. 꾹 눌렀다 떼면 세게 때려요.' });
