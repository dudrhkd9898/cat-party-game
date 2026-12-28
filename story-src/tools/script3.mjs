// 녹음 대본 만들기(셋이 하는 판). 진짜 말로 읽는 줄(lines.js 의 REAL)만. 나머지 대사는 옹알옹알 말소리라 녹음하지 않음
import { L, spoken, REAL } from '../co/js/lines.js'; import fs from 'fs';
const ids = Object.keys(L).filter(REAL), pick = (re) => ids.filter((k) => re.test(k)), by = (L_) => L_;
export const PART = [
  ['받아쓰기', '따뜻한 남성. 받아쓰기를 불러 주는 할아버지 선생님처럼 아주 또렷하게', by(['d0', 'd0s', 'd0p', 'd1', 'd2', 'd3', 'd4'])],
  ['갈매기 주문', '대본 1과 같은 목소리. 심부름을 시키는 할아버지처럼, 수를 또렷하게', pick(/^o/)],
  ['수 세는 말', '활기찬 여성. 아기 고양이처럼 밝게, 한 낱말씩 또박또박, 끝을 늘이지 말고', pick(/^n\d/)],
  ['단서와 도움말', '대본 3과 같은 목소리. 친구를 도와주는 아기 고양이처럼 밝고 다정하게', [...pick(/^h/).sort((a, b) => +a.slice(1) - +b.slice(1))]],
  ['문제와 글자 안내', '차분한 여성. 다정한 선생님처럼 또박또박', [...pick(/^q[23]\d/), ...pick(/^k/), ...pick(/^i/), 'd5', 'd6', 'd7', 'd8', ...pick(/^q\d$|^q1\d$/), ...pick(/^[az]\d/)]],
];
const HOW = { d0: '보통 빠르기로', d0s: '아주 천천히', d0p: '네 번에 끊어서, 사이마다 1초 쉬기', d1: '여기부터는 한 낱말씩' };
let t = `냥봉섬 1챕터 목소리 대본 (문제 아홉 개를 바꾼 판, 모두 ${PART.reduce((a, p) => a + p[2].length, 0)}줄)

[부탁]
- 대본 1부터 ${PART.length}까지, 대본마다 MP3 파일을 하나씩 만들어 주세요. 모두 1인 낭독이에요.
- 적힌 글만, 적힌 차례대로, 한 번씩 읽어 주세요. 글을 바꾸거나 빼거나 더하지 마세요.
- 한 줄을 읽고 나면 2초쯤 조용히 쉬어 주세요. 나중에 줄마다 잘라서 써요.
- 배경 음악, 효과음, 인사말, 제목 읽기는 넣지 마세요.
- 대괄호 [ ] 안의 글은 읽는 방법이에요. 소리 내어 읽지 마세요.
- 듣는 사람은 초등학교 1학년이에요. 너무 빠르지 않게, 또렷하게 읽어 주세요.
`;
PART.forEach(([n, v, l], i) => { t += `\n\n========== 대본 ${i + 1}. ${n} (${l.length}줄) ==========\n[목소리: ${v}]\n\n` + l.map((k) => (HOW[k] ? `[${HOW[k]}]\n` : '') + spoken(k)).join('\n\n') + '\n'; });
fs.writeFileSync('/home/claude/ch1/out/냥봉섬 1챕터 대본.txt', t); fs.writeFileSync('/home/claude/ch1/tools/script.json', JSON.stringify(PART.map(([n, , l]) => [n, l.map((k) => [k, spoken(k)])])));
const all = new Set(PART.flatMap((p) => p[2])); console.log('빠진 줄', ids.filter((k) => !all.has(k)), '겹친 줄', PART.flatMap((p) => p[2]).length - all.size, '모두', all.size, '줄, 글자', t.length); PART.forEach(([n, , l], i) => console.log(i + 1, n, l.length + '줄', l.reduce((a, k) => a + spoken(k).length, 0) + '자'));
