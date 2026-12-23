// 추상 말판을 JSON 으로: node tools/board/dump_route.mjs <길이 20|30> <배치 0~5> <L|R 운과 안전 길이 있는 쪽> > 파일
import { makeIslandRoute } from '../../src/game/island-rules.js';
const [len = 20, lay = 0, luck = 'L'] = process.argv.slice(2);
process.stdout.write(JSON.stringify(makeIslandRoute({ length: +len, layout: +lay, luck })));
