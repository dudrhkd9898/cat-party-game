// 바다 뗏목 단독 페이지: 말판에서 할 때와 같은 화면과 조작으로 혼자 해 보기, ?watch=1 바로 구경 (solo-page.js)
import { soloPage } from './solo-page.js';
import { runRaftGame } from './raft-game.js';
soloPage({ game: 'raft', run: runRaftGame, classic: true, how: ['뗏목에서 끝까지 버티면 1등이에요.','빨간 칸은 상어가, 주황 칸은 물고기가 부숴요.','파도가 오면 점프하거나 휴대폰을 위로 휘둘러요.'], keys: '방향키로 움직이고 스페이스로 점프, L 로 밀쳐요' });
