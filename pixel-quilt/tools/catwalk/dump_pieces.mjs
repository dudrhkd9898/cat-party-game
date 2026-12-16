// 캣워커 부품을 JSON 으로 꺼냄(점 자리·점마다 색). 실행: node tools/catwalk/dump_pieces.mjs <결과.json>
import { writeFileSync } from 'node:fs';
import { kitPieces } from '../../src/island-catwalk.js';
const out = kitPieces().map(({ name, parts, glass }) => ({
  name,
  pos: Array.from(parts.attributes.position.array, (v) => Math.round(v * 1e5) / 1e5),
  col: Array.from(parts.attributes.color.array, (v) => Math.round(v * 1e3) / 1e3),
  glass: glass ? Array.from(glass.attributes.position.array, (v) => Math.round(v * 1e5) / 1e5) : null,
}));
writeFileSync(process.argv[2], JSON.stringify(out));
console.log(out.map((o) => `${o.name} ${o.pos.length / 9}`).join('\n'));
