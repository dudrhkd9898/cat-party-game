// 캣닙 밭 물풍선 단독 시험 페이지
import { soloPage } from './solo-page.js';
import { runCatnipGame } from './catnip-game.js';
soloPage({ game: 'catnip', run: runCatnipGame, king: true, roles: [{ v: 'king', b: '왕', c: '#e0a02c', i: 0 }, { v: 'hunter', b: '사냥꾼', c: '#5f86bd', i: 1 }], how: ['왕은 과녁을 옮겨 물풍선을 던져요. 세 개를 다 던지면 폭포에서 다시 채워요. 대왕 물풍선은 서서히 차올라요.', '사냥꾼은 캣닙 앞에서 캐기를 세 번 눌러요. 캔 캣닙은 바구니에 넣어야 하고, 다섯 개까지 들 수 있어요.', '물풍선에 맞으면 들고 있던 캣닙을 쏟아요. 셋이 모아 목표만큼 넣으면 사냥꾼이 이겨요.', '떨어지는 물풍선은 때맞춰 때리면 왕에게 날아가요.'], keys: '방향키로 움직여요. 스페이스는 던지기와 캐기, L 은 대왕 물풍선과 때리기예요.' });
