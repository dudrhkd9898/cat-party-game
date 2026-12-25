// 생선가게 무궁화꽃 단독 시험 페이지
import { soloPage } from './solo-page.js';
import { runMugungGame } from './mugung-game.js';
soloPage({ game: 'mugung', run: runMugungGame, how: ['휴대폰을 흔들면 달리고 멈추면 서요. 세게 흔들수록 빨라요.', '칼질이 멈추면 주인이 돌아봐요. 그때 움직이면 걸려요. 때리는 것도 움직임이에요.', '빈 상자를 쓰면 한 번은 안 걸려요.', '젖은 판자는 빠르지만 잘 안 멈춰요. 삐걱 판자를 밟으면 주인이 빨리 돌아봐요. 빨간 점에 닿으면 저절로 쫓아가요.'], keys: '위쪽 방향키로 달리고 왼쪽과 오른쪽으로 줄을 옮겨요. 스페이스로 때려요.' });
