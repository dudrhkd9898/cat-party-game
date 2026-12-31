// 난이도 세 단계: 0 쉬움(지금까지의 '쉬운 문제') · 1 보통(귀띔과 첫 자음자를 보여 주고, 보기를 셋으로 줄임) · 2 도전(지금까지의 문제). 아이마다, 국어와 수학 따로. 모두 1에서 시작
//  · 저절로 바뀜: 한 번에, 빠르게 두 번 이어서 맞히면 올라가고, 한 문제에서 두 번 틀리거나 오래 걸리거나 '쉬운 문제로 바꾸기'를 누르면 내려감
//  · 함께 푸는 문제는 지금 있는 아이 가운데 가장 낮은 아이에게 맞춤(모두 '도전'일 때만 원래 문제)
//  · 아이에게는 보이지 않음. 선생님 화면의 아이 화면에서 보고 바꾸거나, 저절로 바뀌는 것을 끌 수 있음
import { V, add, setting } from './vault.js';
import { X } from './net.js';
import { onNote } from './store.js';
import { problem, SKILL } from './book.js';
/** 지금 장면과 아이(놀이 화면의 main.js 가 채움. 선생님 화면도 이 파일을 쓰므로 3D 는 부르지 않음) */
export const env = { scene: () => '', kid: () => '' }; const kid = () => env.kid();
export const NAME = ['쉬움', '보통', '도전'], START = 1, now = () => performance.now();
export const levelOf = (k, sj) => V.lv[k]?.[sj]?.v ?? START;
/** 지금 푸는 문제의 과목 */
export const subject = (sk) => { const s = (sk && SKILL[sk]?.s) || problem(X.get('ch') || 1, env.scene())?.[2]; return s === '국' ? '국' : '수'; };
/** 이 패드의 아이가 지금 푸는 단계(혼자 푸는 문제가 아니면 도전으로 봄) */
export const lvl = (sk) => (run.force ?? (run.on ? levelOf(kid(), subject(sk || run.sk)) : 2));
/** 함께 푸는 문제를 쉬운 판으로 낼지 */
export const softAll = (seats) => { const sj = subject(), L = seats.map((s) => X.get('slot' + s)?.kid).filter(Boolean); return L.length > 0 && L.some((k) => levelOf(k, sj) < 2); };
/** force: 아이의 단계와 상관없이 정해진 단계로 냄(낚시의 얕은 곳 0, 깊은 곳 2). null 이면 아이의 단계 */
export const run = { on: 0, sk: null, force: null, up: { 국: 0, 수: 0 }, miss: 0, t: 0, done: false };
/** 스스로 고른 어려운 문제인지(틀리거나 바꿔도 아이의 단계를 내리지 않음) */
export const above = (sj) => run.force != null && run.force > levelOf(kid(), sj);
/** 새 문제가 화면에 나옴 */
export const begin = () => { run.t = now(); run.miss = 0; run.done = run.hint = false; };
/** '도전'에서 힌트를 눌러 봄 */
export const peeked = () => { run.hint = true; };
export const move = (sj, d) => { const k = kid(); if (!k || setting('lvfix')) return; const a = levelOf(k, sj), b = Math.max(0, Math.min(2, a + d)); run.up[sj] = 0; if (a !== b) add('lv', { k, sj, v: b }); };
/** 한 번에 맞혔을 때 '빠르다'고 볼 시간(초)과, 넘으면 '오래 걸렸다'고 볼 시간 */
export const quick = (o) => (o.kind === '쓰기' ? 12 + 10 * [...(o.target || '가')].length : ['read', 'poem', 'sent', 'order', 'jamo'].includes(o.sk) ? 50 : 30), slow = (o) => quick(o) * 3;
onNote((o) => {
  if (!run.on || run.done || !/^(쓰기|문제|빗|지도 조각|갈매기 주문)$/.test(o.kind) || typeof o.ok !== 'boolean') return; const sj = subject(o.sk || run.sk), s = (now() - run.t) / 1000;
  const hard = above(sj), low = run.force != null && run.force < levelOf(kid(), sj);
  if (!o.ok) { if (++run.miss === 2) { run.done = true; if (!hard) move(sj, -1); } return; } run.done = true; if (low) return; if (s > slow(o)) { if (!hard) move(sj, -1); return; } if (run.miss || run.hint || (o.tries || 1) > 1 || o.first === false || s > quick(o)) { run.up[sj] = 0; return; } if (++run.up[sj] >= 2) move(sj, 1);
});
