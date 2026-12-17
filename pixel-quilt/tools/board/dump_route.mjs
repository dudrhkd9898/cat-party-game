// 추상 말판을 JSON 으로: node tools/board/dump_route.mjs <길이 20|30> <배치 0~5> > 파일
import { makeIslandRoute } from '../../src/game/island-rules.js';
const [len = 20, lay = 0] = process.argv.slice(2).map(Number);
process.stdout.write(JSON.stringify(makeIslandRoute({ length: len, layout: lay })));
