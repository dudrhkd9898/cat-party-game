// 물고기 선별 기계 단독 페이지: 말판에서 할 때와 같은 화면과 조작으로 혼자 해 보기, ?watch=1 바로 구경 (solo-page.js)
import { soloPage } from './solo-page.js';
import { runFishGame } from './fish-game.js';
soloPage({ game: 'fish', run: runFishGame, classic: true, teams: true, roles: [{ v: 'x', b: '좌우 레버', c: '#3f7fc4', side: null }, { v: 'y', b: '앞뒤 레버', c: '#c9573f', side: null }], how: ['둘이 레버를 하나씩 잡고 쟁반을 기울여요.','물고기를 흰 테 구멍에 넣으면 한 마리예요.','같이 톡을 누르면 물고기가 튀어올라요.'], keys: '방향키로 레버를 밀고 스페이스로 톡' });
