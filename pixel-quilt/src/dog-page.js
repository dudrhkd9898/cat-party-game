// 잠든 강아지의 간식 단독 시험 페이지
import { soloPage } from './solo-page.js';
import { runDogGame } from './dog-game.js';
soloPage({ game: 'dog', run: runDogGame, how: ['간식을 주우면 꼬리 뒤에 소시지 줄이 길어져요. 강아지 얼굴에 가까울수록 많아요.', '시끄러우면 강아지가 깨서 가장 시끄러운 고양이를 밟아요. 콧방울이 부풀 때는 안 들켜요.', '잡기로 남의 줄을 물어 끊어 가고, 때려서 쓰러진 고양이는 잡아 던져요. 잡히면 흔들어요.'], keys: '방향키로 움직이고 스페이스로 때리기, L 로 잡기. 쉬프트도 잡기예요.' });
