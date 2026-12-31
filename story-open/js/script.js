// 3챕터부터의 대사를 짧게 적는 법. 화면 없이도 읽을 수 있음(tools/voice3.py 가 씀)
//  @ea            묶음을 엶. 아래 줄마다 ea1, ea2 …가 됨
//  치+ 글         누가 + 표정(+ 기쁨, ! 놀람, ~ 당황, - 시무룩, # 뾰로통, ^ 으쓱, . 그대로) + 글
//  =Rk1 치 글 | 소리로 읽을 글     이름이 정해진 줄. R 로 시작하면 진짜 말로 읽음
import { L, WHO } from './lines.js';
const FACE = { '+': 'joy', '!': 'wow', '~': 'fluster', '-': 'sad', '#': 'glare', '^': 'smug', '.': 'base' };
Object.assign(WHO, { 끼: ['끼룩이', '#4a93c8'], 불: ['불독', '#8a6248'], 주: ['가게 주인', '#c2703d'], 왕: ['대왕 갈매기', '#5b6fb0'], 책: ['책방 주인', '#9a6bb0'], 솔: ['솔이', '#4f9a6a'], 도: ['도토', '#b9793a'], 방: ['방울이', '#d0609a'], 모: ['모두', '#e08a2a'] });
/** 받아쓰기에 쓰는 줄 여섯 남짓: 문장 전체(보통·느리게·끊어서)와 어절마다 */
export const dictLines = (text, parts) => ({ Rs0: ['섬', text], Rs0s: ['섬', text], Rs0p: ['섬', parts.join(', ')], ...Object.fromEntries(parts.map((p, i) => [`Rs${i + 1}`, ['섬', p]])) });
export function script(text, more = {}) {
  const O = {}, E = {}, N = {}; let b = '';
  for (const raw of text.split('\n')) { const s = raw.trim(); if (!s || s.startsWith('#')) continue; if (s[0] === '@') { b = s.slice(1); N[b] = 0; continue; } if (s[0] === '=') { const [, id, w, t] = s.match(/^=(\S+) (.) (.+)$/), [a, c] = t.split('|').map((q) => q.trim()); O[id] = c ? [w, a, c] : [w, a]; continue; } const [, w, f, t] = s.match(/^(.)([+!~\-#^.]?) (.+)$/), id = b + ++N[b]; O[id] = [w, t]; if (f) E[id] = FACE[f]; }
  Object.assign(O, more); Object.assign(L, O); return { L: O, E, N };
}
