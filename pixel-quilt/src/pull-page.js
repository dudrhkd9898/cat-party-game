// 밀당 낚시터 단독 시험 페이지
import { soloPage } from './solo-page.js';
import { runPullGame } from './pull-game.js';
soloPage({ game: 'pull', run: runPullGame, how: ['서 있는 자리에 적힌 만큼 1초마다 물고기가 들어와요. 움직여도 들어와요.', '버튼을 누르면 내 자석의 극이 바뀌어요. 같은 극은 밀어내고 다른 극은 당겨요.', '바다에 빠지면 물고기 절반을 쏟아요. 조금 지나면 자석 게와 밀물도 와요.', '마지막에 나오는 대왕 물고기는 그 앞에 혼자 3초 서면 10점이에요.'], keys: '방향키로 움직이고 스페이스로 극을 바꿔요.' });
