// 말판 TV 의 덧그림(2026-12-24): 연습 걸음 표시(1/5), 처음 만난 것 카드(안내를 켰을 때 한 번씩), 리액션 말풍선, 엔딩의 색종이. 큰 글자는 big-text.js
import { performance, setTimeout } from './pause.js';
import { mix } from './pad-view.js';
import { icon } from './mini-icons.js';
import { face } from './faces.js';
import { FX_SKIN } from './ui-look.js';
/** 처음 만났을 때 한 번: [그림, 이름, 한 줄] */
export const TIPS = {
  dice: ['paw', '주사위 차례', '주사위를 당겼다 놓고, 갈 칸을 눌러요. 주사위를 두 번 누르면 출발해요'],
  box: ['box', '상자', '휴대폰을 흔들어 열면 아이템이 나와요'], item: ['churu', '아이템', '두 개까지 들고, 주사위를 굴리기 전에 써요'], event: ['star', '라운드 사건', '두 라운드마다 하나씩 일어나요'],
  duel: ['shake', '힘겨루기', '5초 동안 더 많이 흔들면 이겨요. 지면 2칸 아래로'], hive: ['bee', '벌집', '가까이 있던 고양이가 1칸씩 떨어져요'], lever: ['lever', '레버', '돌다리의 방향을 바꿔요'], bell: ['bell', '종', '다음 미니게임을 직접 골라요'],
  fork: ['cloud', '갈림길', '구름 속은 가 봐야 알아요. 한 번 지나가면 걷혀요'], vine: ['vine', '덩굴', '체력 3으로 3칸을 한 번에 올라가요'], shelf: ['home', '쉼터', '떨어져도 여기보다 아래로는 안 가요'],
  gift: ['rope', '쉬운 칸', '높거나 멀어 보여도 밧줄이나 다리가 도와줘요'], trap: ['slip', '달아나는 발판', '가까워 보여도 하트를 많이 써요'], boo: ['cucumber', '숨은 오이', '밟으면 놀라서 떨어져요'], front: ['crown', '왕좌 앞', '왕관 3개가 모이면 왕좌에 올라요'],
};
/** 설명 영상(tools/ui/tips.py 가 게임 장면을 찍어 만듦) */
const clips = {}, CLIP = (k) => `./tips/${k}.webm`;
const CSS = `
#board .ic { fill: currentColor; stroke: currentColor; stroke-width: .6; stroke-linejoin: round; }
#bstep { position: absolute; left: 50%; top: 3.4cqh; display: flex; align-items: center; gap: 1.2cqw; padding: .7cqw 2.2cqw .6cqw .8cqw; border-radius: 9cqw; background: var(--cream); box-shadow: 0 .45cqw 0 #d9a765; color: var(--ink); font-size: 2.6cqw; line-height: 1.1; white-space: nowrap; transform: translate(-50%, -14cqh); transition: transform .35s cubic-bezier(.3, 1.6, .5, 1); }
#bstep.on { transform: translate(-50%, 0); } #bstep b { display: grid; place-items: center; width: 4cqw; height: 4cqw; border-radius: 50%; background: #ef8f35; color: #fff; font-weight: 400; } #bstep i { width: 1cqw; height: 1cqw; border-radius: 50%; background: #5a342733; } #bstep i.on { background: #ef8f35; } #bstep div { display: flex; gap: .5cqw; }
/* 처음 만난 것: 화면 가운데 작은 창에 설명 영상과 글(2026-12-27 사용자: 아래쪽 글은 처음 하는 사람이 못 봄) */
#btip { position: absolute; inset: 0; z-index: 8; display: grid; place-items: center; background: #1c104070; opacity: 0; visibility: hidden; transition: opacity .15s, visibility .15s; } #btip.on { opacity: 1; visibility: visible; }
#btip .w { padding: 1.2cqw 1.2cqw 1.1cqw; border-radius: 2.6cqw; background: var(--cream); color: var(--ink); text-align: center; transform: scale(.8); transition: transform .32s cubic-bezier(.3, 1.7, .5, 1); } #btip.on .w { transform: none; } #btip .w { opacity: .999; /* 1 이면 영상이 있을 때 크롬이 창 뒤의 말판을 안 그려 네모 얼룩이 생김 */ }
#btip .v { position: relative; display: grid; place-items: center; width: 46cqw; aspect-ratio: 16 / 9; box-sizing: border-box; margin-bottom: .9cqw; border-radius: 1.5cqw; overflow: hidden; background: #ffdca8; color: #ef8f35; } #btip .v .ic { width: 9cqw; height: 9cqw; } #btip video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
#btip b { display: block; font-weight: 400; font-size: 3.6cqw; line-height: 1.2; } #btip span { display: block; max-width: 46cqw; margin: 0 auto; word-break: keep-all; text-wrap: balance; font: 2.4cqw/1.3 'Jua', sans-serif; } #btip em { display: block; margin-top: .7cqw; font: normal 1.8cqw/1.2 'Jua', sans-serif; opacity: .75; }
.bre { position: absolute; left: 50%; bottom: calc(100% + 1.2cqw); width: 7.4cqw; height: 7.4cqw; margin-left: -3.7cqw; padding: .7cqw; box-sizing: border-box; border-radius: 50%; background: #fff; box-shadow: 0 .3cqw 0 #5a342740; transform-origin: 50% 112%; animation: bre 1.9s both; } .bre svg { display: block; width: 100%; height: 100%; }
.bre::after { content: ''; position: absolute; left: 50%; top: 94%; width: 1.7cqw; height: 1.5cqw; margin-left: -.85cqw; background: #fff; clip-path: polygon(0 0, 100% 0, 50% 100%); }
.bcard > .bre { left: 1.4cqw; bottom: calc(100% + 2.4cqw); z-index: 2; }
@keyframes bre { 0% { transform: scale(0) rotate(-20deg); } 9% { transform: scale(1.2) rotate(8deg); } 15% { transform: scale(.92) rotate(-4deg); } 21% { transform: none; } 40% { transform: rotate(-7deg); } 55% { transform: rotate(6deg); } 70%, 86% { transform: none; } 100% { transform: scale(0); } }
.bturn { position: absolute; left: 0; right: 0; top: 27cqh; height: 15.5cqw; z-index: 6; transform: rotate(-4deg); } .bturn > .bd { position: absolute; inset: 0 -8cqw; animation: bband .4s cubic-bezier(.2, .8, .3, 1); } .bturn > .mg { position: absolute; left: 11cqw; bottom: .6cqw; width: 25cqw; height: 25cqw; overflow: hidden; animation: bmug .6s .08s cubic-bezier(.3, 1.6, .5, 1) backwards; } .bturn img { display: block; width: 100%; height: 100%; transform: rotate(4deg) translateY(4%); } .bturn > b { position: absolute; left: 39cqw; top: 0; bottom: 0; display: flex; align-items: center; font: 400 8.2cqw/1 'Kedu', 'Jua', sans-serif; white-space: nowrap; animation: bname .5s .12s cubic-bezier(.2, .8, .3, 1) backwards; } .bturn.out > * { animation: bbandout .42s cubic-bezier(.6, 0, .9, .4) forwards; }
@keyframes bband { from { transform: translateX(-104%); } } @keyframes bname { 0% { transform: translateX(70cqw); } 70% { transform: translateX(-1.6cqw); } } @keyframes bbandout { to { transform: translateX(118cqw); } } @keyframes bmug { 0% { transform: translateY(60%) scale(.4); opacity: 0; } 60% { opacity: 1; } }
.bconf { position: absolute; inset: 0; overflow: hidden; } .bconf i { position: absolute; top: -6%; left: var(--x); width: 1.3cqw; height: 2cqw; border-radius: .5cqw; background: var(--c); animation: bconf var(--t) var(--d) linear infinite; } @keyframes bconf { to { transform: translate(var(--dx), 116cqh) rotate(var(--r)); } }
@media (prefers-reduced-motion: reduce) { .bre { animation: none; } .bconf { display: none; } }`;
export function createFx(host, X, cards, clock) {
  if (!document.getElementById('bfxcss')) document.head.append(Object.assign(document.createElement('style'), { id: 'bfxcss', textContent: CSS + FX_SKIN }));
  const mk = (id) => { const e = document.createElement('div'); e.id = id; host.append(e); return e; }, step = mk('bstep'), tip = mk('btip'), last = {}; let conf = null;
  let band = null;
  return {
    /** 누구 차례인지: 그 고양이 색 띠가 화면을 가로지르고 얼굴과 이름이 크게(1.5초) */
    turn(name, color, mug) {
      band?.remove(); const e = band = document.createElement('div'); e.className = 'bturn'; e.style.setProperty('--c', color); e.setAttribute('role', 'status'); e.innerHTML = `<div class="bd"></div><div class="mg"><img alt="" src="${mug}"></div><b>${mix(name)}</b>`; host.append(e); setTimeout(() => e.classList.add('out'), 1250); setTimeout(() => e.remove(), 1700);
    },
    /** 연습 걸음. n 이 없으면 끔 */
    step(n, all, name) { step.classList.toggle('on', !!n); if (n) step.innerHTML = `<b>${mix(n)}</b><span>${name}</span><div>${Array.from({ length: all }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`; },
    /** 처음 만난 것(TIPS)의 창. who = 휴대폰을 눌러 넘길 사람. key 가 없으면 닫음 */
    tip(key, who) { tip.classList.toggle('on', !!key); if (!key) { tip.querySelector('video')?.pause(); return; } const [i, b, s] = TIPS[key]; tip.innerHTML = `<div class="w"><div class="v">${icon(i)}<video src="${clips[key] || CLIP(key)}" autoplay muted loop playsinline></video></div><b>${b}</b><span>${mix(s)}</span><em>${mix(`${who}가 휴대폰을 누르면 넘어가요`)}</em></div>`; },
    /** 설명 영상을 미리 받아 둠(안내를 켰을 때). 하나씩 받고, 못 받은 것은 그때 바로 틂 */
    async load() { for (const k in TIPS) clips[k] ??= await fetch(CLIP(k)).then((r) => (r.ok ? r.blob() : null)).then((b) => b && URL.createObjectURL(b)).catch(() => null); },
    /** 고양이 위 말풍선. 화면 밖에 있으면 아래 이름표 위에 */
    react(i, n, color) {
      const t = performance.now(); if (t - (last[i] || 0) < 350) return false; last[i] = t; const c = X.C[i], a = host.getBoundingClientRect(), r = c.pin.getBoundingClientRect(), w = a.width * 0.05, ok = c.pin.classList.contains('on') && r.left > a.left + w && r.right < a.right - w && r.top > a.top + w * 1.8 && r.bottom < a.bottom;
      const at = ok ? c.pin : cards[i], e = document.createElement('div'); c.bub?.remove(); c.bub = e; e.className = 'bre'; e.innerHTML = face(n, color); at.append(e); setTimeout(() => e.remove(), 1900); if (!c.busy) { c.qT = clock(); c.amp = 0.26; } return true;
    },
    confetti(on) { conf?.remove(); conf = null; if (!on) return; conf = document.createElement('div'); conf.className = 'bconf'; const H = ['#ffd44c', '#ff9f5a', '#ff8fae', '#b79bff', '#7ec8f2', '#8fe0a0'], R = Math.random; conf.innerHTML = Array.from({ length: 54 }, (_, i) => `<i style="--x:${(R() * 104 - 4).toFixed(1)}%;--c:${H[i % 6]};--t:${(2.6 + R() * 2.4).toFixed(2)}s;--d:${(-R() * 5).toFixed(2)}s;--dx:${(R() * 16 - 8).toFixed(1)}cqw;--r:${Math.round(R() * 1400 - 700)}deg"></i>`).join(''); host.prepend(conf); },
    close() { band?.remove(); step.remove(); tip.remove(); conf?.remove(); },
  };
}
