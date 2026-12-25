// 종이배 개울 경주 단독 페이지: 말판에서 할 때와 같은 화면과 조작으로 혼자 해 보기, ?watch=1 바로 구경 (solo-page.js)
import { soloPage } from './solo-page.js';
import { runBoatGame } from './boat-game.js';
soloPage({ game: 'boat', run: runBoatGame, classic: true, teams: true, roles: [{ v: 'drive', b: '운전', c: '#3f7fc4', side: null }, { v: 'gun', b: '사수', c: '#c9573f', side: null }], how: ['운전은 두 엄지로 아래로 쓸어 노를 저어요. 같이 쓸면 더 빨라요.','사수는 화면을 끌거나 휴대폰을 돌려 겨누고 워터볼을 쏴요.','결승선에 먼저 닿는 팀이 이겨요.'], keys: '운전은 왼쪽·오른쪽 방향키, 사수는 방향키로 겨누고 스페이스로 쏴요' });
