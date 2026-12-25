// 냥봉섬 장애물 코스 단독 시험 페이지
import { soloPage } from './solo-page.js';
import { runCourseGame } from './course-game.js';
soloPage({ game: 'course', run: runCourseGame, how: ['뗏목은 고양이가 몰린 쪽으로 기울어요. 바위판은 돌면서 바깥으로 밀어내요.', '떠내려가는 통나무를 건너뛰고, 폭포의 발판을 밟고 올라가요.', '물에 빠지거나 화면 밖으로 밀려나면 투석기로 돌아와요. 날아갈 자리는 조이스틱으로 골라요.', '캣닙을 먹으면 5초 동안 빠르고 높이 뛰지만 조이스틱이 반대예요.'], keys: '방향키로 움직이고 스페이스로 점프, L 이나 쉬프트로 때려요.' });
