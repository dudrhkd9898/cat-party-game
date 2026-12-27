// 뜨거운 군고구마 단독 페이지: 말판에서 할 때와 같은 화면과 조작으로 혼자 해 보기, ?watch=1 바로 구경 (solo-page.js)
import { soloPage } from './solo-page.js';
import { runPotatoGame } from './potato-game.js';
soloPage({ game: 'potato', run: runPotatoGame, classic: true, how: ['고구마는 언제 터질지 몰라요. 들고 있으면 다른 고양이에게 닿아서 넘겨요.', '고구마가 커지고 빨갛게 두근거리면 곧 터져요.', '바다에 빠지면 바로 탈락해요. 부딪히면 멀리 튕기니 섬 끝을 조심하세요.', '점프하거나 버섯을 밟아 언덕 위로 올라가요. 언덕 위의 털실을 밀면 굴러 내려가 튕겨 내요.'], keys: '방향키로 움직이고 스페이스로 점프해요' });
