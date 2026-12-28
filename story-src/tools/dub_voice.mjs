// 더빙 대본을 목소리마다 한 파일씩, 대사만. dub.mjs 의 줄 이름표(dub.json)로 만듦. 같은 목소리의 똑같은 글은 한 번만 적음
// 받아쓰기의 '아주 천천히'(d0s, Rs0s)와 '끊어서'(d0p, Rs0p)는 적지 않음: 받은 소리를 늘리고, 낱말을 이어 붙여 만듦
// → out/대사만/냥봉섬 대사 01 치즈.txt … 와 dub_voice.json [[파일, [[[챕터, 이름]…], 글]…]…]
import { L } from '../co/js/lines.js'; import fs from 'fs'; import { execSync } from 'child_process';
const W = { 1: { ...L } }; W[2] = (await import('../co/js/lines2.js')).L2; for (let i = 3; i <= 16; i++) W[i] = (await import(`../co/js/lines${i}.js`))['D' + i].L;
const NAME = { 치: '치즈', 섬: '섬지기', 길: '맷돌 안내', 끼: '끼룩이', 곰: '곰', 왕: '대왕 갈매기', 불: '불독', 주: '생선 가게 주인', 닭: '닭', 책: '책방 주인', 모: '모두', 도: '도토', 솔: '솔이', 방: '방울이' }, V = Object.fromEntries(Object.keys(NAME).map((k) => [k, new Map()])); let skip = 0, same = 0, all = 0;
for (const [, , , lines] of JSON.parse(fs.readFileSync('dub.json', 'utf8'))) for (const [c, k, t] of lines) { all++; if (k === 'q1' || /^(d0|Rs0)[sp]$/.test(k)) {      // q1 은 글로만 나오는 줄
     skip++; continue; } const m = V[W[c][k][0]]; if (m.has(t)) { same++; m.get(t).push([c, k]); } else m.set(t, [[c, k]]); }
/** 한 파일이 띄어쓰기와 줄바꿈까지 넣어 MAX 자를 넘지 않게, 비슷한 길이로 나눔. 줄 가운데에서는 끊지 않음 */
const MAX = 1980, len = (T) => T.reduce((a, [t]) => a + t.length + 2, 0), cut = (T) => { for (let k = Math.ceil(len(T) / MAX); ; k++) { const goal = len(T) / k, P = [[]]; for (const q of T) { const p = P[P.length - 1]; if (p.length && P.length < k && len(p) + (q[0].length + 2) / 2 > goal) P.push([q]); else p.push(q); } if (P.every((p) => len(p) <= MAX)) return P; } };
const D = '../out/대사만 2000자'; fs.mkdirSync(D, { recursive: true }); const out = []; let n = 0; for (const w in NAME) { const no = String(++n).padStart(2, '0'), P = cut([...V[w].entries()]); P.forEach((T, i) => { const f = `냥봉섬 대사 ${no}${P.length > 1 ? '-' + (i + 1) : ''} ${NAME[w]}.txt`, x = T.map(([t]) => t).join('\n\n') + '\n'; fs.writeFileSync(`${D}/${f}`, x); out.push([f, T.map(([t, ids]) => [ids, t])]); console.log(f, T.length + '줄', x.length + '자(띄어쓰기와 줄바꿈까지)'); }); }
fs.writeFileSync('dub_voice.json', JSON.stringify(out)); const got = out.reduce((a, [, T]) => a + T.reduce((b, [ids]) => b + ids.length, 0), 0); console.log('모두', all, '= 적은 이름', got, '+ 만들어 쓸 것', skip, '(같은 글 합침', same + ')', got + skip === all);
