// 새 미니게임의 단독 페이지(2026-12-25): 휴대폰이나 컴퓨터 하나로 나 1마리 + 컴퓨터 3마리, 또는 구경하기. ?watch=1 바로 구경, ?still=1 한 장씩 찍기(__mini.skip(초)), ?seed=&dur=
// 고양이는 새 고양이(?cat=half: 주소에 없으면 페이지가 붙임)
import { startSfx } from './sfx.js';
startSfx('tv');
import { createFabrics } from './from-quilt/fabric.js';
import { loadDollRig } from './felt-doll.js';
import { soloTeam, watching } from './solo-team.js';
import { CATS } from './title-cats.js';
import { mix } from './pad-view.js';
import { createLand, LAND_CSS } from './land.js';
import { soloPad } from './solo-pad.js';
import { askMotion } from './senses.js';
import { shot } from './board-mini.js';
import { INFO } from './mini-hud.js';
const Q = new URLSearchParams(location.search), $ = (id) => document.getElementById(id);
const CSS = `
html, body { margin: 0; height: 100%; background: #2a2348; overflow: hidden; -webkit-user-select: none; user-select: none; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
#wrap { position: fixed; inset: 0; display: flex; flex-direction: column; } #view { position: relative; flex: 1 1 auto; min-height: 0; overflow: hidden; }
#pad { flex: 0 0 auto; height: min(40vh, 320px); box-sizing: border-box; overflow: hidden auto; background: #3c3264; padding: 14px 16px calc(14px + env(safe-area-inset-bottom)); }
@media (min-aspect-ratio: 4/3) { #wrap { flex-direction: row; } #pad { width: clamp(230px, 27vw, 320px); height: auto; } }
#pad .menu { display: grid; gap: 10px; align-content: center; min-height: 100%; font: 17px/1.45 'Jua', sans-serif; color: #fff4da; word-break: keep-all; } #pad .menu p { margin: 0; } #pad .menu .res { color: #ffd44c; font-size: 19px; }
#pad .menu button { font: 19px/1.2 'Kedu', 'Jua', sans-serif; border: 0; border-radius: 16px; min-height: 50px; color: #fff; cursor: pointer; box-shadow: inset 0 .16em .2em #fff6, 0 .22em 0 #0005; } #pad .menu button:active { transform: translateY(3px); box-shadow: inset 0 .1em .2em #fff4, 0 .06em 0 #0005; }
/* 휴대폰: 늘 가로(세로로 들고 있으면 돌려 그림, land.js). 게임을 화면 가득 그리고 조이스틱과 버튼은 두 엄지가 닿는 양쪽 아래에 겹침. 크기 단위는 #wrap */
body.phone { touch-action: none; } body.phone #wrap { position: absolute; flex-direction: row; container-type: size; --side: calc(2.4cqw + max(env(safe-area-inset-left), env(safe-area-inset-right), env(safe-area-inset-top), env(safe-area-inset-bottom))); --low: 6cqh; }
body.phone #pad { width: clamp(240px, 40cqw, 360px); height: auto; } body.phone.watch #view { position: absolute; inset: 0; width: auto; aspect-ratio: auto; }
body.phone #pad:has(.kpad) { position: absolute; inset: 0; width: auto; padding: 0; background: none; pointer-events: none; overflow: visible; }
body.phone #pad .kpad { display: block; height: 100%; min-height: 0; } body.phone #pad .kpad .bs, body.phone #pad .kpad .ud { display: contents; }
body.phone #pad .kpad .stick, body.phone #pad .kpad button { position: absolute; bottom: var(--low); margin: 0; pointer-events: auto; opacity: .8; max-height: none; } body.phone #pad .kpad button:active { opacity: 1; }
body.phone #pad .kpad .stick { left: var(--side); width: 47cqh; } body.phone #pad .kpad button { right: var(--side); width: 37cqh; }
/* 둘째 버튼: 엄지를 조금 굽히면 닿는 왼쪽 위 */
body.phone #pad .kpad .bs button:nth-child(2) { width: 28cqh; right: calc(var(--side) + 39cqh); bottom: calc(var(--low) + 9cqh); margin: 0; }
/* 줄 옮기는 게임: 왼손 = 왼쪽·오른쪽 줄, 오른손 = 큰 버튼 달리기 + 옆에 때리기 */
body.phone #pad .kpad .ud button { right: auto; left: calc(var(--side) + 33cqh); width: 31cqh; } body.phone #pad .kpad .ud button:first-child { left: var(--side); }
body.phone #pad .kpad.lanes .bs button:nth-child(1) { width: 30cqh; right: calc(var(--side) + 39cqh); bottom: calc(var(--low) + 9cqh); } body.phone #pad .kpad.lanes .bs button:nth-child(2) { width: 37cqh; right: var(--side); bottom: var(--low); }
#pad .menu h2 { margin: 0; font: 400 25px/1.2 'Kedu', 'Jua', sans-serif; text-wrap: balance; } #pad .menu .goal { color: #ffd44c; font-size: 18px; line-height: 1.35; }
/* 휴대폰: 이름과 구경하기를 한 줄에, 고양이도 한 줄에 놓아 안내 글까지 한 화면에 들어가게. 그래도 넘치면(작은 휴대폰) 아래가 흐려져서 더 있다는 것을 알림 */
body.phone #pad:has(.menu) { width: clamp(300px, 52cqw, 480px); padding: 12px 16px; } body.phone #pad .menu { gap: 7px; font-size: 15px; line-height: 1.38; } body.phone #pad .menu h2 { font-size: 22px; padding-right: 104px; } body.phone #pad .menu .goal { font-size: 16px; } body.phone #pad .menu .res { font-size: 16px; }
body.phone #pad .menu button { min-height: 42px; font-size: 17px; border-radius: 13px; padding: 0 4px; } body.phone #pad .menu .g { grid-template-columns: repeat(var(--n, 4), 1fr); gap: 7px; } body.phone #pad .menu .head { position: relative; } body.phone #pad .menu .head .sub { position: absolute; right: 0; top: 50%; margin-top: -19px; width: 96px; min-height: 36px; font-size: 16px; }
#pad .menu .head { display: grid; gap: 10px; } #pad:has(.menu).more { -webkit-mask: linear-gradient(#000 calc(100% - 46px), #0003); mask: linear-gradient(#000 calc(100% - 46px), #0003); }
#pad .menu .g { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; } #pad .menu .sub { background: #5d5390; }
body.classic #view .still { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
body.classic.playing #view { position: absolute; inset: 0; isolation: isolate; z-index: 0; }
#loading { position: fixed; inset: 0; display: grid; place-items: center; background: #2a2348; color: #fff4da; font: 20px 'Jua', sans-serif; z-index: 10; }`;
document.head.append(Object.assign(document.createElement('style'), { textContent: LAND_CSS + CSS }));
const phone = Q.has('phone') || matchMedia('(pointer: coarse)').matches; if (phone) { document.body.classList.add('phone'); createLand(document.body).append($('wrap')); }
/** 안드로이드: 누를 때 전체 화면 + 가로 고정. 아이폰은 막혀 있어 돌려 그린 화면을 옆으로 쥐면 됨 */
function full() { const E = document.documentElement, turn = () => window.screen.orientation?.lock?.('landscape').catch(() => {}); if (!phone) return; if (document.fullscreenElement) turn(); else E.requestFullscreen?.({ navigationUI: 'hide' }).then(turn).catch(() => {}); }
/** o = {game INFO 이름, run 게임 함수, how 짧은 안내 [글…], keys 컴퓨터 조작 글, roles 고양이 대신 맡을 역할을 고르는 게임 [{v, b, c}], king 왕 사냥, teams 2대2(짝은 무작위), classic 말판에 이어진 게임(휴대폰 여러 대로 하는 것과 같은 조작 화면 solo-pad.js 를 씀. roles 의 side = 그 역할이 있는 팀, me = 'king' | 'hunter')} */
export async function soloPage({ game, run, how, keys, roles = null, king = false, teams = false, classic = false }) {
  const K = CATS.slice(0, 4), kinds = K.map((c) => c[0]), pad = $('pad'), fabrics = createFabrics(), rig = await loadDollRig(undefined, window.CAT_USER || './figure/cat-user.glb', { all: true, kinds }); $('loading').remove(); window.__ready = true;
  const pairs = (me) => { if (!teams) return {}; const L = kinds.filter((k) => k !== me).sort(() => (Q.has('seed') ? 0 : Math.random() - 0.5)); if (me) L.unshift(me); const T = [[L[0], L[1]], [L[2], L[3]]]; if (me && Math.random() < 0.5) T.reverse(); return { teams: T, extra: { teams: T } }; }, team = (P = {}) => soloTeam(game, { kinds, king: king ? kinds[0] : null, ...(P.teams && { teams: P.teams }) }), old = (me, role) => {      // 말판에 이어진 게임에 넘길 것
    const R = roles?.find((r) => r.v === role), P = pairs(me); if (R?.side != null && P.teams && P.teams[R.side].indexOf(me) < 0) { P.teams.reverse(); } const T = team(P); return { ...base, pad: null, human: null, kinds, manual: Q.has('still') && game === 'bell', teams: P.teams, ...(R?.side !== undefined && P.teams && { roles: { [me]: role } }), ...(king && { king: kinds[0], hunters: kinds.slice(1) }), team: T };
  }, base = { host: $('view'), pad, kinds, rig, fabrics, seed: Q.has('seed') ? +Q.get('seed') : undefined, dur: Q.has('dur') ? +Q.get('dur') : undefined, manual: Q.has('still') };
  if (classic && (Q.has('watch') || Q.has('still'))) { watching(true); for (;;) await run(old(null, null)); }
  if (Q.has('watch') || Q.has('still')) { if (!Q.has('pad')) watching(true); for (;;) { const me = Q.get('me') ? kinds[+Q.get('me')] : null, P = pairs(me); await run({ ...base, ...P, human: me, team: team(P) }); } }
  /** 고르는 화면: 이름 · 이기는 방법 · 고양이(또는 역할) · 안내 */
  const watchB = '<button data-a="watch" class="sub">구경하기</button>', menu = (last) => { const L = roles || K.map(([k, b, c]) => ({ v: k, b, c })), N = INFO[game]; return `<div class="menu"><div class="head"><h2>${N.name}</h2>${phone ? watchB : ''}</div>${last ? `<p class="res">${last}</p>` : ''}${N.goal ? `<p class="goal">${mix(N.goal)}</p>` : ''}<div class="g" style="--n:${L.length}">${L.map((r) => `<button data-a="${r.v}" style="background:${r.c}">${r.b}</button>`).join('')}</div>${phone ? '' : watchB}${how.map((h) => `<p>${mix(h)}</p>`).join('')}${phone ? '' : `<p>${keys}</p>`}</div>`; };
  const more = () => pad.classList.toggle('more', !!pad.querySelector('.menu') && pad.scrollHeight - pad.clientHeight - pad.scrollTop > 6); pad.addEventListener('scroll', more); new ResizeObserver(more).observe(pad); new MutationObserver(more).observe(pad, { childList: true });
  const pressed = () => new Promise((ok) => { pad.onclick = (e) => { const b = e.target.closest('[data-a]'); if (b) { pad.onclick = null; full(); askMotion(); ok(b.dataset.a); } }; });
  let last = ''; const words = (r, me) => (Array.isArray(r) ? (me ? `${r.indexOf(me) + 1}등이에요` : '') : r?.win ? (me ? (r.win.includes(me) ? '우리 팀이 이겼어요' : '상대 팀이 이겼어요') : '') : r && 'kingWin' in r && !r.text ? (r.kingWin ? '왕이 이겼어요' : '사냥꾼이 이겼어요') : r?.text || '');
  if (classic) document.body.classList.add('classic');
  for (; classic;) {
    $('view').innerHTML = `<img class="still" src="${shot(game)}" alt="">`; pad.innerHTML = menu(last); const a = await pressed(); $('view').innerHTML = ''; const see = a === 'watch', r0 = roles?.find((r) => r.v === a), me = see ? null : roles ? kinds[r0.i ?? 0] : a, A = old(me, roles && a); watching(see); document.body.classList.add('playing');
    const shut = me && soloPad(pad, A.team, me), r = await run(A); shut?.(); document.body.classList.remove('playing'); watching(false); last = words(r, me);
  }
  for (;;) {
    const BP = pairs(null), back = team(BP); (async () => { for (;;) await run({ ...base, ...BP, human: null, pad: null, attract: true, team: back }); })();      // 고르는 동안 뒤에서 저절로 도는 판(소리 없음)
    pad.innerHTML = menu(last); const a = await pressed();
    back.stop = true; await new Promise((ok) => setTimeout(ok, 60)); watching(a === 'watch'); const me = a === 'watch' ? null : roles ? kinds[roles.find((r) => r.v === a).i] : a, P = pairs(me), r = await run({ ...base, ...P, human: me, team: team(P) }); watching(false);
    last = words(r, me);
  }
}
