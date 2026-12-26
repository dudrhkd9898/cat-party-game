// 미니게임을 하는 동안의 휴대폰 화면(2026-12-23, 구성만: 모양은 비주얼 단계에서). TV 가 보내는 view.mini 를 그대로 그린다.
// {id, s: 'how'(시연, 준비 단추) | 'play', btn: {t 글, cd 다시 쓸 때까지 초, of 전체 초, hot 지금 눌러야 함, hold 누르는 동안}, btn2 둘째 버튼, up: 위로 휘두르기만 버튼으로 침, bz: [번호, 진동]
//  ctl 'own' 이면 게임만의 조작판(own-pads.js 의 PADS[own], 상태 st 는 처음에 view 로, 그 뒤에는 sync {own} 으로 옴) → {t:'own', id, q}
//  ctl 조작: stick 조이스틱(기본) | barh·barv 레버 | oars 노 둘 | aim 휴대폰 돌리기·끌기 | gun 화면이 위로 가게 쥐고 TV 겨누기(pointing.js), role 맡은 일, scene 휴대폰에도 우리 팀 화면을 그림(안개 미로: 상태는 sync 로 옴), drag 끄는 빠르기, map 숨은 왕의 지도}
// s: 'cal' = 겨누기 맞추기: i 번째 자리(0~4)를 겨눠 버튼 → {t:'cal', id, i} / 이미 맞춰 봤으면 has / 센서가 없으면 none / 잘못 맞췄으면 bad
// how: lines 안내, go 버튼 글(없으면 준비) / s: 'pick' 역할 고르기(TV role-pick.js): team·tint, roles [왼쪽, 오른쪽] {v, b, s, i}, pick 내가 고른 것, lock 짝이 먼저 가져간 역할, mate {b, pick}
// 보내는 것: {t:'in', id, x, y}(조이스틱·레버, 1초에 30번까지) · {t:'in', id, ax, ay, el}(돌린 만큼: 오른쪽·위 +, 고개) · {t:'hit', id, sw 휘두름, n: 2 둘째, hold: 1|0, p 노 세기} · {t:'sel', id, v 역할} · {t:'act', id, v:'ready'}
import { mix } from './pad-view.js';
import { inside } from './land.js';
import { createMotion } from './game/motion.js';
import { createMic } from './mic.js';
import { sense } from './senses.js';
import { icon } from './mini-icons.js';
import { createPole } from './pole-button.js';
import { pointDir, fitPoints, guess, toScreen, recenter } from './pointing.js';
export const MINI_CSS = `
/* 찰흙 모양(2026-12-24 사용자: 주사위·레버처럼 통통하게, 누르면 말랑하게). 빛은 주사위와 같이 왼쪽 위에서: 위는 밝게, 아래 안쪽은 어둡게, 맨 위에 흐린 반짝임. --k 덩어리 색, --d 그 그늘 */
.clay { --k: #fff0cf; --d: #c98f5a; background: radial-gradient(58% 42% at 34% 20%, #fff 0, #fff0 100%), radial-gradient(120% 105% at 40% 18%, var(--k) 46%, color-mix(in srgb, var(--k) 62%, var(--d)) 100%) !important; box-shadow: inset 0 -.32em .5em color-mix(in srgb, var(--d) 62%, #0000), inset 0 .2em .3em #fffc, 0 .28em 0 color-mix(in srgb, var(--d) 88%, #3a1a10), 0 .5em .7em #0003 !important; transition: transform .34s cubic-bezier(.25, 2.4, .45, 1), box-shadow .12s; }
.clay:active, .clay.dn { transform: translateY(.16em) scale(1.07, .87) !important; box-shadow: inset 0 -.2em .4em color-mix(in srgb, var(--d) 62%, #0000), inset 0 .14em .24em #fffa, 0 .1em 0 color-mix(in srgb, var(--d) 88%, #3a1a10), 0 .2em .4em #0003 !important; transition: transform .06s ease-out, box-shadow .06s; }
.clay.hot { --k: #ff9d43; --d: #b2470f; color: #fff !important; }
.clay:disabled { filter: saturate(.55) brightness(.9); }
/* 손가락이 눌러 판 자리: 화면보다 들어간 말랑한 홈 */
.dent { background: radial-gradient(95% 95% at 50% 60%, color-mix(in srgb, var(--me) 74%, #fff) 0, color-mix(in srgb, var(--me) 82%, #000) 100%) !important; box-shadow: inset 0 .5em .8em color-mix(in srgb, var(--me) 45%, #000a), inset 0 -.18em .3em #fff5, 0 .12em 0 #fff3 !important; }
.mn { --me: #2f6f86; --side: calc(5cqmax + max(env(safe-area-inset-left), env(safe-area-inset-right), env(safe-area-inset-top), env(safe-area-inset-bottom))); position: absolute; inset: 0; overflow: hidden; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; background: var(--me); color: #fff; font: 20px/1.35 'Kedu', 'Jua', sans-serif; text-align: center; word-break: keep-all; }
.mn .who { position: absolute; left: var(--side); top: 6cqmin; font-size: 24px; line-height: 1; }
.mn .stick, .mn .act { position: absolute; bottom: 9cqmin; touch-action: none; }
.mn .stick { left: var(--side); width: min(58cqmin, 30cqmax); aspect-ratio: 1; border-radius: 50%; background: #0003; }
.mn .knob { position: absolute; left: 27%; top: 27%; width: 46%; height: 46%; border-radius: 50%; font-size: 26px; transition: transform .32s cubic-bezier(.25, 2.2, .45, 1); } .mn .knob.dn { transition: none; }
.mn .act { right: var(--side); width: min(50cqmin, 27cqmax); aspect-ratio: 1; padding: 0 8px; border: 0; border-radius: 50%; background: #fff4da; color: #5a3427; font: 27px/1.15 'Kedu', 'Jua', sans-serif; overflow: hidden; -webkit-tap-highlight-color: transparent; }
.mn .act.two { right: calc(var(--side) + min(50cqmin, 27cqmax) + 2cqmax); width: min(32cqmin, 17cqmax); font-size: 20px; }
.mn .act i { position: absolute; inset: auto 0 0; height: 0; background: #5a342733; }
.mn .act > span { position: relative; }
.mn .ok { position: absolute; left: 50%; top: 30cqmin; transform: translateX(-50%); min-width: 25cqmax; min-height: 64px; border: 0; border-radius: 34px; background: #fff4da; color: #5a3427; font: 27px/1.15 'Kedu', 'Jua', sans-serif; touch-action: manipulation; }
.mn .ok:disabled { opacity: .55; }
.mn .cap { position: absolute; left: 0; right: 0; top: -26px; font: 18px/1.2 'Jua', sans-serif; }
.mn.play .cap, .mn.play .ok { display: none; }
/* 연습하는 동안의 준비 버튼(2026-12-26): 조작을 안 가리게 위쪽 가운데에 작게 */
.mn .rdyb { position: absolute; z-index: 3; left: 41%; top: 3.5cqmin; translate: -50% 0; min-height: 46px; padding: 6px 24px 3px; border: 0; border-radius: 99px; color: #5a3427; font: 22px/1 'Kedu', 'Jua', sans-serif; touch-action: manipulation; -webkit-tap-highlight-color: transparent; } .mn .rdyb[aria-pressed=true] { --k: #a6eda2; --d: #3f9a52; } .mn.scened .rdyb { left: var(--side); top: 17cqmin; translate: none; }
.mn .bar, .mn .oars, .mn .aim, .mn .talk, .mn canvas { position: absolute; }
.mn .bar { left: var(--side); touch-action: none; border-radius: 99px; background: #0003; }
.mn .bar.h { bottom: 20cqmin; width: 46cqmax; height: 30cqmin; } .mn .bar.v { bottom: 7cqmin; margin-left: 12cqmax; width: 30cqmin; height: 72cqmin; }
.mn .bar b { position: absolute; left: 50%; top: 50%; width: 27cqmin; height: 27cqmin; margin: -13.5cqmin; border-radius: 50%; font-size: 26px; transition: transform .32s cubic-bezier(.25, 2.2, .45, 1); } .mn .bar b.dn { transition: none; }
.mn .oars { inset: 17cqmin var(--side) 7cqmin; display: grid; grid-template-columns: 1fr 1fr; gap: 4cqmax; }
.mn .oars div { position: relative; display: grid; place-content: center; border-radius: 28px; background: #0003; font-size: 26px; touch-action: none; } .mn .oars small { font: 17px/1.3 'Jua', sans-serif; } .mn .oars div::after { content: ''; position: absolute; left: 50%; top: 12%; width: 128px; height: 48px; margin-left: -64px; border-radius: 26px; background: #fff4da; box-shadow: inset 0 -7px 9px #c98f5a88, 0 5px 0 #a8703f; } .mn .oars div::before { content: ''; position: absolute; left: 50%; top: 20%; bottom: 14%; width: 26px; margin-left: -13px; border-radius: 13px; background: #0002; box-shadow: inset 0 3px 5px #0004; } .mn .oars.try div::after { animation: row 1.5s cubic-bezier(.3, 0, .3, 1) infinite; }
.mn .oars .hit::after, .mn .oars.try .hit::after { animation: row .42s cubic-bezier(.3, 0, .3, 1); } @keyframes row { 0% { transform: none; } 45% { transform: translateY(26cqmin) scale(1.2, .8); } 100% { transform: none; } }
.mn .aim { left: var(--side); top: 17cqmin; bottom: 7cqmin; right: calc(var(--side) + min(50cqmin, 27cqmax) + 3cqmax); display: grid; place-content: center; border-radius: 28px; background: #0003; font: 19px/1.4 'Jua', sans-serif; touch-action: none; } .mn .aim b { font: 34px/1.3 'Kedu', 'Jua', sans-serif; }
.mn.aiming .act.two { right: var(--side); bottom: auto; top: 6cqmin; width: min(50cqmin, 27cqmax); aspect-ratio: auto; height: 50px; border-radius: 25px; }
.mn canvas { right: var(--side); bottom: 8cqmin; width: 48cqmax; border-radius: 16px; background: #0003; }
.mn .talk { inset: 17cqmin var(--side) 6cqmin; display: flex; flex-direction: column; align-items: center; justify-content: space-between; gap: 5.5cqmin; }
.mn .talk .rs { display: grid; grid-template-columns: 1fr 1fr; gap: 2.5cqmax; width: 100%; flex: 1; min-height: 0; }
.mn .talk .rs button { position: relative; border: 0; border-radius: 26px; background: #0003; color: #fff; font: 26px/1.25 'Kedu', 'Jua', sans-serif; padding: 6px 10px 26px; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
.mn .talk .rs small { display: block; font: 17px/1.3 'Jua', sans-serif; } .mn .talk .rs em { position: absolute; left: 0; right: 0; bottom: 6px; font: 17px/1.2 'Jua', sans-serif; }
.mn .talk .rs .on { color: #5a3427; }
.mn .talk .ok { position: static; transform: none; min-height: 54px; flex: none; } .mn .talk ul { margin: auto; padding: 0; list-style: none; font: 21px/1.7 'Jua', sans-serif; }
.mn .scene { position: absolute; inset: 0; z-index: 0; isolation: isolate; container-type: size; --ink: #5a3427; --cream: #fff4da; } .mn.scened { background: #080b10; } .mn.scened > :not(.scene) { z-index: 1; } .mn.scened > .aim { z-index: 0; }
.mn.scened .stick { background: #fff3 !important; box-shadow: none !important; } .mn.scened .aim { inset: 0; background: none !important; box-shadow: none !important; border-radius: 0; font-size: 0; } .mn.scened .who { text-shadow: 0 1px 4px #000, 0 0 10px #000; font-size: 20px; }
.mn .scene .bhalf.one { width: 100%; } .mn .scene .finfo { left: 50%; bottom: auto; top: 4cqh; transform: translateX(-50%); } .mn .scene .finfo span { font-size: 2.2cqw; } .mn .scene .mtoast { font-size: 3cqw; } .mn .scene .fgauge { left: 50%; right: auto; bottom: 5cqh; margin-left: -12cqw; width: 24cqw; height: 3cqw; } .mn .scene .fgauge span { font-size: 2cqw; line-height: 3.2cqw; } .mn .scene .fgauge small { display: none; } .mn .scene .fgrabmark { width: 11cqw; height: 11cqw; font-size: 3.2cqw; }
.mn .stick.sneak::before { content: ''; position: absolute; inset: 12%; border-radius: 50%; border: 3px dashed #fff9; pointer-events: none; }
.mn .mic { position: absolute; right: var(--side); top: 5cqmin; display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 4px 16px 3px; border: 0; border-radius: 99px; color: #5a3427; font: 20px/1 'Kedu', 'Jua', sans-serif; touch-action: manipulation; -webkit-tap-highlight-color: transparent; } .mn .mic .ic { width: 24px; height: 24px; fill: currentColor; }
.mn .mic s { display: block; width: 74px; height: 12px; border-radius: 9px; background: #0003; overflow: hidden; } .mn .mic s u { display: block; height: 100%; width: 100%; border-radius: 9px; background: linear-gradient(90deg, #7edb7c, #ffc93a 60%, #ff6f6a); transform-origin: 0 50%; transform: scaleX(0); }
.mn .micwhy { position: absolute; right: var(--side); top: calc(5cqmin + 54px); font: 16px/1.3 'Jua', sans-serif; }
.mn .act.poled > i { z-index: 2; } .mn .act.poled > span { position: static; }
/* 게임만의 조작판(own-pads.js): 휴대폰 전체를 씀. 왼쪽 위 이름표 자리는 비움 */
.mn .own { position: absolute; inset: 0; container-type: size; --s: calc(5cqw + max(env(safe-area-inset-left), env(safe-area-inset-right), env(safe-area-inset-top), env(safe-area-inset-bottom))); } .mn .own > div { position: absolute; inset: 0; display: block; }
#pad .mn .own .dpad .pt, #pad .mn .own .dpad .rt, #pad .mn .own .dpad .fl { position: absolute; bottom: 6cqh; max-width: none; } #pad .mn .own .dpad .pt { left: var(--s); width: min(78cqh, 42cqw); gap: 3cqh; }
#pad .mn .own .dpad .rt { right: var(--s); width: min(84cqh, 45cqw); height: 78cqh; display: block; } #pad .mn .own .dpad .rt button { position: absolute; } #pad .mn .own .dpad .stir { right: 0; bottom: 0; width: 62%; } .can-shake #pad .mn .own .dpad .stir { width: 50%; } #pad .mn .own .dpad .dip { left: 0; top: 0; width: 46%; }
#pad .mn .own .dpad .fl { right: var(--s); bottom: 20cqh; width: min(96cqh, 46cqw); gap: 3cqh; }
#pad .mn .own .gpad button, #pad .mn .own .gpad .rl { position: absolute; max-width: none; max-height: none; } #pad .mn .own .gpad .bl, #pad .mn .own .gpad .tk, #pad .mn .own .gpad .shk { right: var(--s); bottom: 9cqh; width: min(70cqh, 36cqw); } #pad .mn .own .gpad .wt { left: var(--s); bottom: 9cqh; width: min(46cqh, 24cqw); } #pad .mn .own .gpad .mc { left: auto; right: calc(var(--s) + min(74cqh, 38cqw)); top: 6cqh; width: min(20cqh, 11cqw); }
#pad .mn .own .gpad .rl { left: var(--s); bottom: 7cqh; width: 36cqw; height: 74cqh; } #pad .mn .own .gpad .rl .ic { width: 12cqh; height: 12cqh; margin-left: -6cqh; }
.mn .own .ic { fill: currentColor; } #pad .mn .own .ypad button.on { --k: #ffc63f; --d: #c9761c; color: #5a3427; }
#pad .mn .own .ypad button { position: absolute; left: 50%; top: 54%; width: min(74cqh, 40cqw); translate: -50% -50%; }
#pad .mn .own .kpad .ud, #pad .mn .own .kpad .bs { display: contents; } #pad .mn .own .kpad button { position: absolute; bottom: 9cqh; margin: 0 !important; max-width: none; width: min(42cqh, 21cqw); } #pad .mn .own .kpad .ud button:first-child { left: var(--s); } #pad .mn .own .kpad .ud button:last-child { left: calc(var(--s) + min(45cqh, 22.5cqw)); }
#pad .mn .own .kpad .bs button:last-child { right: var(--s); width: min(56cqh, 27cqw); } #pad .mn .own .kpad .bs button:first-child { right: calc(var(--s) + min(58cqh, 28.5cqw)); bottom: 24cqh; width: min(36cqh, 17cqw); }
.mn [hidden] { display: none; }`;
/** 휴대폰 뒷면이 향하는 쪽 → [방위(시계 방향 +), 고개(위 +)] 라디안. 어떻게 쥐어도 맞음 */
function backDir(a, b, g) { const r = Math.PI / 180, cA = Math.cos(a * r), sA = Math.sin(a * r), cB = Math.cos(b * r), sB = Math.sin(b * r), cG = Math.cos(g * r), sG = Math.sin(g * r); return [Math.atan2(-(cA * sG + sA * sB * cG), -(sA * sG - cA * sB * cG)), Math.asin(Math.max(-1, Math.min(1, -cB * cG)))]; }
let fit = null;      // 겨누기 맞춤 값: 이 휴대폰을 쓰는 동안 기억
export function createMini(el, send) {
  el.classList.add('mn'); el.innerHTML = `<div class="scene" hidden></div><div class="who"></div><div class="stick dent" aria-label="조이스틱"><div class="cap">움직이기</div><div class="knob clay"></div></div><div class="bar dent" aria-label="레버" hidden><b class="clay"></b></div>
    <div class="oars try" hidden><div class="dent" aria-label="왼쪽 노"></div><div class="dent" aria-label="오른쪽 노"></div></div><div class="aim dent" hidden>휴대폰을 돌리거나<br>여기를 끌어요</div><canvas hidden></canvas><div class="own" hidden></div>
    <button class="mic clay" hidden></button><div class="micwhy" hidden></div><button class="act two clay" hidden><i></i><span></span></button><button class="act one clay"><i></i><span></span></button><div class="talk" hidden><div class="rs"></div></div><button class="ok clay">준비</button>`;
  const $ = (s) => el.querySelector(s), stick = $('.stick'), knob = $('.knob'), bar = $('.bar'), oars = $('.oars'), pad = $('.aim'), map = $('canvas'), talk = $('.talk'), rs = $('.rs'), B = [$('.one'), $('.two')], ok = $('.ok'), mo = createMotion({ onJump: () => { if (on && v?.up) hit(true); } });
  let v = null, pid = null, x = 0, y = 0, sent = [0, 0], sentT = 0, timer = 0, bz = 0, swing = 0, on = false, ctl = 'stick';
  // 휴대폰에도 우리 팀 화면(안개 미로): 게임 그림 코드를 그대로 불러와 받은 상태로 그림
  let view3 = null, sceneKey = '', take = null; const box3 = el.querySelector('.scene');
  function openScene(sc) {
    const key = sc ? `${sc.seed}|${sc.team}|${sc.role}` : ''; if (key === sceneKey) return; sceneKey = key; view3?.stop(); view3 = null; take = null; box3.hidden = !sc; el.classList.toggle('scened', !!sc); if (!sc) return;
    Promise.all([import('./fog-game.js'), import('./mini-hud.js')]).then(async ([m, h]) => { if (sceneKey !== key) return; h.useHudCss(); const g = await m.runFogGame({ host: box3, teams: sc.teams, seed: sc.seed, roles: sc.roles, look: sc.look, remote: { team: sc.team, role: sc.role, on: (f) => { take = f; } } }); if (sceneKey !== key) g.stop(); else view3 = g; }).catch(() => { if (sceneKey === key) { box3.hidden = true; el.classList.remove('scened'); } });      // 못 그리면 전처럼 TV 만 보고
  }
  const playing = () => on && v?.s === 'play';
  // 게임만의 조작판: 혼자 하기 화면과 같은 것(own-pads.js)을 이 휴대폰에 띄우고, 조작을 모아 1초에 30번까지 보냄
  const ownB = $('.own'), pads = () => import('./own-pads.js'), REST = { pour: -1, blow: 0, run: 0, hold: false, hold2: false }; let own = null, ownKey = '', ownT = 0, ownSt = null, ownSet = {};
  function openOwn(m) {
    const key = m ? `${m.id}|${m.own}` : ''; ownSt = m?.st ?? null; if (key === ownKey) { if (m) own?.show(ownSt); return; } ownKey = key; clearInterval(ownT); own?.close(); own = null; ownB.innerHTML = ''; ownB.hidden = !m; ownSet = {}; if (!m) return;
    pads().then(({ PADS, OWN }) => { if (ownKey !== key) return; own = PADS[m.own](ownB, m.tint || getComputedStyle(el).getPropertyValue('--me').trim(), { touch: true }); own.show(ownSt); ownT = setInterval(() => ownSend(OWN), 33); });
  }
  function ownSend(OWN) {
    if (!playing() || !own) return; const q = own.take(), out = {}; if (document.hidden) Object.assign(q, REST); own.show(ownSt);
    for (const k in OWN) { let n = q[k]; if (n === undefined) continue; if (typeof n === 'number') n = Math.round(n * (k === 'run' ? 10 : 1000)) / (k === 'run' ? 10 : 1000); if (OWN[k] === 'set') { if (n !== (ownSet[k] ?? REST[k])) out[k] = ownSet[k] = n; } else if (n) out[k] = n; }
    if (Object.keys(out).length) { send({ t: 'own', id: v.id, q: out }); if (OWN && Object.keys(out).some((k) => OWN[k] === 'or')) navigator.vibrate?.(12); }
  }
  // 마이크(방울 훔치기): 소리 크기만 재서 TV 에 보냄. 녹음하거나 소리를 보내지 않음. 한 번 켜면 다음 판에도 저절로 켜짐
  const micB = $('.mic'), why = $('.micwhy'); let mic = null, micT = 0, micOn = false, vo = 0;
  const micShow = () => { const M = on && !!v?.mic; micB.hidden = !M; why.hidden = !M || !mic?.why || mic.on; why.textContent = mic?.why ? `${mic.why}. 버튼으로도 할 수 있어요` : ''; micB.innerHTML = mic?.on ? `${icon('mic')}<s><u></u></s>` : `${icon('mic')}마이크 켜기`; micB.setAttribute('aria-label', mic?.on ? '마이크 켜짐' : '마이크 켜기'); stick.classList.toggle('sneak', !!v?.sneak); };
  const micTick = () => { if (!mic?.on) return; const l = Math.round(mic.level * 20) / 20, u = micB.querySelector('u'); if (u) u.style.transform = `scaleX(${l})`; if (playing() && v.mic && l !== vo) { vo = l; send({ t: 'in', id: v.id, vo: l }); } };
  const micStart = async () => { mic ??= createMic(); if (await mic.start()) { micOn = true; if (!on || !v?.mic) { mic.stop(); return; } clearInterval(micT); micT = setInterval(micTick, 50); } micShow(); }, micStop = () => { clearInterval(micT); if (mic?.on) mic.stop(); vo = 0; };
  micB.onclick = () => { if (!mic?.on) micStart(); };
  // 겨누기: 휴대폰 화면의 위쪽 변이 향하는 쪽
  let aimP = null, smooth = null, pts = [], calT = 0, uvT = 0, uvS = [9, 9], step = -1;
  const turnOf = () => { const l = el.closest('.lands'); return (window.screen.orientation?.angle ?? window.orientation ?? 0) + (l && l.clientWidth < l.clientHeight ? 90 : 0); };
  const mark = () => {      // 보정: 지금 겨눈 곳을 적고 다음 자리로
    if (!aimP) { send({ t: 'cal', id: v.id, none: true }); return; } const i = v.i; pts[i] = [...aimP]; navigator.vibrate?.(20);
    if (i === 4) { if (fit && !pts[0]) fit = recenter(fit, aimP); else { fit = pts.filter(Boolean).length === 5 ? fitPoints(pts) : null; if (!fit) { if (v.again) fit = guess(aimP); else { pts = []; send({ t: 'cal', id: v.id, bad: true }); return; } } } pts = []; }
    send({ t: 'cal', id: v.id, i });
  };
  const pointed = () => { if (!playing() || ctl !== 'gun' || !fit || !aimP) return; const [u, w] = toScreen(fit, aimP), t = performance.now(); smooth = smooth ? smooth.map((q, i) => { const d = [u, w][i] - q; return q + d * Math.min(1, 0.25 + Math.abs(d) * 4); }) : [u, w]; const q = smooth.map((a) => Math.round(Math.max(-1.6, Math.min(1.6, a)) * 400) / 400); if (t - uvT < 30 || (q[0] === uvS[0] && q[1] === uvS[1])) return; uvT = t; uvS = q; send({ t: 'in', id: v.id, u: q[0], v: q[1] }); };
  const flush = () => { timer = 0; if (v?.s !== 'play' || (x === sent[0] && y === sent[1])) return; sent = [x, y]; sentT = performance.now(); send({ t: 'in', id: v.id, x, y }); };
  const aim = (nx, ny) => { x = Math.round(nx * 50) / 50; y = Math.round(ny * 50) / 50; if (!timer) timer = setTimeout(flush, Math.max(0, 33 - (performance.now() - sentT))); };
  /** 손가락 하나를 잡고 놓을 때까지 따라감 */
  const grab = (e, el2) => { e.preventDefault(); try { el2.setPointerCapture(e.pointerId); } catch { /* 없음 */ } };
  const move = (e) => { const [px, py, w] = inside(stick, e.clientX, e.clientY), R = w / 2; let dx = (px - R) / R, dy = (py - R) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } const q = Math.min(1, m), a = Math.atan2(dy, dx); knob.classList.add('dn'); knob.style.setProperty('transform', `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px) rotate(${a}rad) scale(${1 + 0.1 * q}, ${1 - 0.12 * q}) rotate(${-a}rad)`, 'important'); aim(dx, -dy); };
  const slide = (e) => { const [px, py, w, h] = inside(bar, e.clientX, e.clientY), up = ctl === 'barv', L = up ? h : w, t = Math.min(w, h), q = Math.max(-1, Math.min(1, ((up ? py : px) - L / 2) / ((L - t) / 2))); bar.firstChild.classList.add('dn'); bar.firstChild.style.transform = up ? `translateY(${q * (L - t) / 2}px)` : `translateX(${q * (L - t) / 2}px)`; up ? aim(0, -q) : aim(q, 0); };
  const drop = () => { pid = null; knob.classList.remove('dn'); bar.firstChild.classList.remove('dn'); knob.style.transform = bar.firstChild.style.transform = ''; aim(0, 0); };
  for (const [e0, f] of [[stick, move], [bar, slide]]) {
    e0.onpointerdown = (e) => { pid = e.pointerId; grab(e, e0); f(e); }; e0.onpointermove = (e) => { if (e.pointerId === pid) f(e); }; e0.onpointerup = e0.onpointercancel = (e) => { if (e.pointerId === pid) drop(); };
  }
  const hit = (sw, n) => { if (v?.s === 'play') { send({ t: 'hit', id: v.id, sw, n }); navigator.vibrate?.(12); } };
  // 버튼: 한 번 누르기, 또는 누르는 동안(hold)
  let held = false; const let0 = () => { if (held) { held = false; if (v) send({ t: 'hit', id: v.id, hold: 0 }); } };
  B.forEach((b, i) => {
    const down = () => { if (v?.s === 'cal') { mark(); return; } if (i && ctl === 'gun') { if (fit && aimP) fit = recenter(fit, aimP); navigator.vibrate?.(12); return; } if (!i && v?.btn?.hold) { if (playing() && !held) { held = true; send({ t: 'hit', id: v.id, hold: 1 }); navigator.vibrate?.(12); } } else hit(false, i + 1); };
    b.onpointerdown = (e) => { grab(e, b); down(); }; b.onpointerup = b.onpointercancel = let0; b.onkeydown = (e) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) down(); }; b.onkeyup = let0;
  });
  // 노: 아래로 쓸면 한 번 저음(빠를수록 세게). 두 엄지를 같이 쓸면 TV 가 영차로 침
  [...oars.children].forEach((o, i) => { const st = {}; o.onpointerdown = (e) => { grab(e, o); st[e.pointerId] = { y: inside(o, e.clientX, e.clientY)[1], t: performance.now() }; }; o.onpointerup = o.onpointercancel = (e) => { delete st[e.pointerId]; };
    o.onpointermove = (e) => { const s = st[e.pointerId]; if (!s || s.done) return; const d = inside(o, e.clientX, e.clientY)[1] - s.y; if (d < 26) return; s.done = true; oars.classList.remove('try'); if (playing()) send({ t: 'hit', id: v.id, n: i + 1, p: Math.min(1, 0.6 + (d / Math.max(30, performance.now() - s.t)) * 0.35) }); navigator.vibrate?.(12); o.classList.add('hit'); setTimeout(() => o.classList.remove('hit'), 160); }; });
  // 조준: 끈 만큼 + 휴대폰을 돌린 만큼 모아서 보냄
  let A = [0, 0], el0 = null, prev = null, aid = null, at = [0, 0], aT = 0;
  const flushA = () => { aT = 0; if (!playing() || ctl !== 'aim') return; send({ t: 'in', id: v.id, ax: +A[0].toFixed(4), ay: +A[1].toFixed(4), ...(el0 == null ? {} : { el: +el0.toFixed(3) }) }); A = [0, 0]; };
  const turn = (dx, dy) => { view3?.turn(dx); A[0] += dx; A[1] += dy; if (!aT) aT = setTimeout(flushA, 33); };
  pad.onpointerdown = (e) => { aid = e.pointerId; grab(e, pad); at = inside(pad, e.clientX, e.clientY); }; pad.onpointerup = pad.onpointercancel = (e) => { if (e.pointerId === aid) aid = null; };
  pad.onpointermove = (e) => { if (e.pointerId !== aid) return; const p = inside(pad, e.clientX, e.clientY), [gx, gy] = v?.drag || [0.006, 0.006]; turn((p[0] - at[0]) * gx, -(p[1] - at[1]) * gy); at = p; };
  addEventListener('deviceorientation', (e) => { if (!on || e.alpha == null || e.beta == null || e.gamma == null) return; aimP = pointDir(e.alpha, e.beta, e.gamma, turnOf()); pointed(); });
  addEventListener('deviceorientation', (e) => { if (!playing() || ctl !== 'aim' || e.alpha == null || e.beta == null || e.gamma == null) { prev = null; return; } const d = backDir(e.alpha, e.beta, e.gamma); el0 = d[1]; view3?.pitch(el0); if (prev) { const w = d[0] - prev[0], dx = Math.cos(d[1]) > 0.15 ? Math.atan2(Math.sin(w), Math.cos(w)) : 0, dy = d[1] - prev[1]; if (Math.abs(dx) + Math.abs(dy) > 0.0008) turn(dx, dy); else return; } prev = d; });
  ok.onclick = () => { if (v?.blow) { const c = createMic(); c.start().then(() => c.stop()); }      // 마이크로 부는 게임: 준비를 누를 때 허락을 미리 물음(게임이 시작된 뒤에 가리지 않게)
    if (v?.s !== 'pick') ok.disabled = true; send({ t: 'act', id: v.id, v: 'ready' }); };
  const rdyb = document.createElement('button'); rdyb.type = 'button'; rdyb.className = 'rdyb clay'; rdyb.hidden = true; el.append(rdyb); rdyb.onclick = () => { send({ t: 'act', id: v.id, v: 'ready' }); navigator.vibrate?.(12); };
  rs.onclick = (e) => { const b = e.target.closest('button'); if (b) side([...rs.children].indexOf(b)); };
  addEventListener('devicemotion', (e) => { const r = mo.read(e); if (!on || !r || v?.up || ctl === 'aim' || ctl === 'gun' || ctl === 'oars' || ctl === 'own' || r.mag <= (v?.shake ? 9 : 16)) return; const n = performance.now(); if (n - swing > (v?.shake ? 90 : 600)) { swing = n; hit(true); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (pid != null) drop(); let0(); } });
  /** 숨은 왕의 지도: 덤불 칸(1 덤불 · 0 빈 땅 · 2 막힌 칸)과 내 자리 */
  function drawMap(m) {
    const s = 24, g = map.getContext('2d'); if (map.width !== m.nx * s) { map.width = m.nx * s; map.height = m.ny * s; } g.clearRect(0, 0, map.width, map.height);
    for (let i = 0; i < m.c.length; i++) { const c = m.c[i]; if (c === '0') continue; g.fillStyle = c === '2' ? '#0004' : '#7fae6a'; g.beginPath(); g.roundRect((i % m.nx) * s + 1.5, (m.ny - 1 - Math.floor(i / m.nx)) * s + 1.5, s - 3, s - 3, 7); g.fill(); }
    for (const [px, py] of m.foe) { g.fillStyle = '#5a3427'; g.beginPath(); g.arc(px * map.width, (1 - py) * map.height, 7, 0, 7); g.fill(); }
    g.fillStyle = '#fff4da'; g.strokeStyle = '#5a3427'; g.lineWidth = 3; g.beginPath(); g.arc(m.me[0] * map.width, (1 - m.me[1]) * map.height, 9, 0, 7); g.fill(); g.stroke();
  }
  /** 시연 때의 안내 글, 또는 역할 고르기: 왼쪽 역할 · 준비 · 오른쪽 역할 */
  function drawTalk(m) {
    const P = m.s === 'pick', T = P || (m.s === 'how' && m.lines); talk.hidden = !T; talk.classList.toggle('sides', P); (T ? talk : el).append(ok); if (!T) return;
    rs.style.display = P ? '' : 'block'; if (!P) { rs.innerHTML = `<ul>${m.lines.map((s) => `<li>${mix(s)}</li>`).join('')}</ul>`; return; }
    rs.innerHTML = m.roles.map((r) => { const mine = m.pick === r.v, his = m.mate?.pick === r.v; return `<button data-v="${r.v}" class="${mine ? 'on clay' : 'dent'}" aria-pressed="${mine}"${m.lock === r.v ? ' disabled' : ''}>${icon(r.i)}${r.b}<small>${his ? mix(m.mate.b) : r.s}</small></button>`; }).join('');
  }
  const side = (i) => { if (v?.s !== 'pick' || v.ready || v.roles[i].v === v.lock || v.roles[i].v === v.pick) return; send({ t: 'sel', id: v.id, v: v.roles[i].v }); navigator.vibrate?.(12); };
  let sx = null; talk.addEventListener('pointerdown', (e) => { sx = inside(talk, e.clientX, e.clientY)[0]; }); talk.addEventListener('pointerup', (e) => { const d = sx == null ? 0 : inside(talk, e.clientX, e.clientY)[0] - sx; sx = null; if (Math.abs(d) > 45) side(d < 0 ? 0 : 1); });      // 옆으로 밀어도 됨
  return {
    show(view) {
      const m = view.mini, fresh = !v || v.id !== m.id || v.s !== m.s; v = m; on = true; el.style.setProperty('--me', m.tint || view.color);
      if (m.s === 'cal' && step !== m.i) { step = m.i; if (m.i === 0 && !m.again) { pts = []; clearTimeout(calT); if (fit) { send({ t: 'cal', id: m.id, has: true }); } else calT = setTimeout(() => { if (on && v?.s === 'cal' && !aimP) send({ t: 'cal', id: m.id, none: true }); }, 1500); } } else if (m.s !== 'cal') step = -1;
      if (fresh) { el.classList.toggle('play', m.s !== 'how' && m.s !== 'pick'); smooth = null; sent = [0, 0]; prev = null; held = false; if (m.s === 'play' && (x || y)) aim(x, y); }
      $('.who').innerHTML = `${mix(`${view.slot + 1}P`)} ${mix(view.name)}${m.role || m.team ? ` · ${m.role || m.team}` : ''}`;
      rdyb.hidden = m.rdy == null; rdyb.textContent = m.rdy ? '준비 취소' : '준비'; rdyb.setAttribute('aria-pressed', !!m.rdy);
      const c = m.ctl || 'stick', T = m.s === 'pick' || (m.s === 'how' && m.lines); if (c !== ctl) { ctl = c; if (x || y || pid != null) drop(); prev = null; el0 = null; }
      stick.hidden = T || c !== 'stick'; bar.hidden = !c.startsWith('bar'); bar.className = `bar dent ${c === 'barv' ? 'v' : 'h'}`; oars.hidden = c !== 'oars'; pad.hidden = c !== 'aim' && c !== 'gun'; pad.innerHTML = m.s === 'cal' ? `<b>${mix(m.i + 1)} / ${mix(5)}</b>휴대폰 화면이 위로 가게 들고<br>TV의 동그라미를 겨눈 다음<br>버튼을 눌러요` : c === 'gun' ? '휴대폰 화면이 위로 가게 들고<br>TV를 겨눠요' : '휴대폰을 돌리거나<br>여기를 끌어요'; pad.dataset.i = m.s === 'cal' ? m.i : ''; el.classList.toggle('aiming', c === 'aim' || c === 'gun'); map.hidden = !m.map; if (m.map) drawMap(m.map);
      if (fresh) { micShow(); if (m.mic && micOn && !mic?.on) micStart(); if (!m.mic) micStop(); vo = 0; }
      if (m.s === 'how' && m.fog) import('./fog-game.js').catch(() => {}); openScene(m.s === 'play' ? m.scene : null); if (m.own && m.s !== 'play') pads(); openOwn(m.s === 'play' && c === 'own' ? m : null);      // 시연을 보는 동안 미리 받아 둠
      if (fresh || m.s === 'how' || m.s === 'pick') drawTalk(m);
      if (m.s === 'pick') { ok.disabled = !m.pick; ok.textContent = m.ready ? '준비 취소' : '준비'; } else { ok.disabled = !!m.ready; ok.textContent = m.ready ? '기다리는 중' : m.go || '준비'; }
      [m.btn, m.btn2].forEach((b, i) => { const act = B[i], bar1 = act.children[0]; act.hidden = !b; if (!b) return; const face = act.children[1]; act.classList.toggle('poled', !!b.pole); if (b.pole) { act.setAttribute('aria-label', b.t); if (!act.pole) act.pole = createPole(face, act); act.pole.set(b.pole); } else { act.pole = null; if (!i && m.shake) { if (face.dataset.s !== b.t) { face.innerHTML = sense(b.t); face.dataset.s = b.t; } } else if (face.textContent !== b.t || face.firstElementChild) { face.textContent = b.t; delete face.dataset.s; } } act.classList.toggle('hot', !!b.hot); act.classList.toggle('by-shake', !i && !!m.shake); if (m.map && !fresh) return; bar1.getAnimations().forEach((a) => a.cancel()); if (b.cd > 0) bar1.animate([{ height: `${(b.cd / b.of) * 100}%` }, { height: '0%' }], { duration: b.cd * 1000 }); });      // 다시 쓸 때까지 남은 만큼 가려져 있다가 걷힘
      if (m.bz && m.bz[0] !== bz) { bz = m.bz[0]; navigator.vibrate?.(m.bz[1]); }
    },
    sync(d) { if (d.own) { ownSt = d.own; if (v?.ctl === 'own') own?.show(ownSt); } else take?.(d); },
    get scene() { return view3; },
    sleep() { if (!on) return; micStop(); openScene(null); openOwn(null); let0(); on = false; pid = aid = null; x = y = 0; knob.style.transform = bar.firstChild.style.transform = ''; v = null; },
  };
}
