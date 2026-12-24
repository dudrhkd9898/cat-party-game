// 밀당 낚시터 단독 시험 페이지
import { soloPage } from './solo-page.js';
import { runPullGame } from './pull-game.js';
soloPage({ game: 'pull', run: runPullGame, how: ['멈춰 서 있으면 물고기가 낚여요. 노란 자리일수록 많이 낚여요.', '버튼을 누르면 내 자석의 극이 바뀌어요. 같은 극은 밀어내고 다른 극은 당겨요.', '바다에 빠지면 물고기 절반을 쏟아요.'], keys: '방향키로 움직이고 스페이스로 극을 바꿔요.' });
