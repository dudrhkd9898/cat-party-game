// 털실 한 줄 등반 단독 시험 페이지(2대2: 나 + 컴퓨터 짝 대 컴퓨터 둘, 짝은 무작위)
import { soloPage } from './solo-page.js';
import { runYarnGame } from './yarn-game.js';
soloPage({ game: 'yarn', run: runYarnGame, teams: true, how: ['머리 위에 화살표가 있을 때만 뛸 수 있어요. 뛰면 화살표가 짝에게 가요.', '톡 누르면 짧게, 꾹 누르면 멀리 뛰어요. 누르는 동안 떨어질 자리가 보여요.', '한 마리가 빠져도 짝이 한 번 뛰면 털실에 끌려 나와요. 둘 다 빠지면 지난 깃발로 돌아가요.', '거북이는 오래 타면 화내고 잠수해요. 돌판은 밟으면 곧 부서져요.'], keys: '점프: 스페이스 (누르고 있으면 멀리)' });
