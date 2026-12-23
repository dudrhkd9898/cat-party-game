// 말판에서 이어지는 미니게임의 TV 글(2026-12-23, 구성만: 모양은 비주얼 단계에서): 머리 위 이름표, 남은 고양이, 시연 안내와 준비한 수, 결과(등수와 받는 체력).
// 미니게임마다 INFO 에 이름과 안내, 휴대폰 버튼 이름만 더하면 됨(btn = 버튼이 하는 일 → 글, pad = 시연 때 보여 줄 버튼, hot = 지금 눌러야 하는 일, up: 위로 휘두르기만 버튼으로 침). draw({phase: demo·count·go·end, t, left 남은 초(없어도 됨), count, players:[{kind, alive, hidden}], holder, ranking, at(고양이) → 화면 자리})
import { mix } from './pad-view.js';
import { STAM } from './game/island-rules.js';
export const INFO = {
  potato: { name: '뜨거운 군고구마', btn: { throw: '던지기', wait: '아직 못 던져요', stuck: '못 던져요', doom: '빗나갔어요', dash: '돌진', pallet: '판자 넘기기', ghost: '붙잡기' }, pad: ['던지기, 돌진'], hot: 'throw', how: ['고구마는 언제 터질지 몰라요', '들고 있으면 버튼을 누르거나 휴대폰을 휘둘러 던져요', '못 맞히면 나에게 돌아와 터져요', '끝까지 남으면 1등'], go: '고구마를 넘겨요' },
  raft: { name: '바다 뗏목', btn: { jump: '점프', push: '밀치기', ghost: '폴짝', sink: '풍덩' }, pad: ['점프', '밀치기'], up: true, how: ['뗏목에서 끝까지 버티면 1등', '빨간 칸은 상어가, 주황 칸은 물고기가 부숴요', '파도가 오면 점프하거나 휴대폰을 위로 휘둘러요', '빠지면 물귀신이 되어 물결로 밀어요'], go: '끝까지 버텨요' },
};
const CSS = `
.mh { position: absolute; inset: 0; pointer-events: none; color: var(--ink); font-family: 'Kedu', 'Jua', sans-serif; }
.mh .top { position: absolute; left: 50%; top: 3cqh; transform: translateX(-50%); display: flex; gap: .8cqw; }
.mh .top span { padding: .6cqw 1.2cqw .5cqw; border-radius: 9cqw; background: var(--c); color: #fff; font-size: 1.5cqw; line-height: 1.1; white-space: nowrap; }
.mh .top b { padding: .6cqw 1.2cqw .5cqw; border-radius: 9cqw; background: var(--ink); color: var(--cream); font-size: 1.5cqw; font-weight: 400; line-height: 1.1; white-space: nowrap; }
.mh .top b:empty { display: none; }
.mh .top span.out { opacity: .4; }
.mh .top span.has { outline: .35cqw solid #ffd44c; }
.mh .pin { position: absolute; left: 0; top: 0; padding: .35cqw .75cqw .3cqw; border: .18cqw solid #fff; border-radius: 9cqw; background: var(--c); color: #fff; font-size: 1.35cqw; line-height: 1; will-change: transform; }
.mh .big { position: absolute; left: 50%; top: 30%; transform: translate(-50%, -50%); padding: .8cqw 2.4cqw .7cqw; border-radius: 9cqw; background: var(--ink); color: var(--cream); font-size: 3cqw; line-height: 1.2; white-space: nowrap; }
.mh .big:empty { display: none; }
.mh .big.num { font-size: 7cqw; padding: 1cqw 3.4cqw .8cqw; }
.mh .card { position: absolute; left: 50%; bottom: 2.5cqh; transform: translateX(-50%); padding: 1cqw 2.6cqw .8cqw; border-radius: 2.4cqw; background: var(--cream); text-align: center; font: 1.9cqw/1.45 'Jua', sans-serif; white-space: nowrap; }
.mh .card b { display: block; font: 3.2cqw/1.25 'Kedu', 'Jua', sans-serif; }
.mh .card .how { display: grid; grid-template-columns: auto auto; gap: 0 2.4cqw; text-align: left; font-size: 1.7cqw; }
.mh .card em { display: block; margin-top: .5cqw; font: 1.9cqw/1.3 'Kedu', 'Jua', sans-serif; }
.mh .card.end { top: 50%; bottom: auto; transform: translate(-50%, -50%); }
.mh .row { display: grid; grid-template-columns: 5cqw 1fr auto; gap: 1.6cqw; align-items: center; margin-top: .6cqw; font: 2.4cqw/1.4 'Kedu', 'Jua', sans-serif; text-align: left; }
.mh [hidden] { display: none; }`;
/** 단독 시험용 글을 TV 말투로: 그림 문자와 느낌표를 뺌 */
const clean = (s) => s.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').replace(/[!…]+/g, '').replace(/\s+/g, ' ').trim();
export function createMiniHud(host, team, kinds) {
  if (!document.getElementById('mhcss')) document.head.append(Object.assign(document.createElement('style'), { id: 'mhcss', textContent: CSS }));
  const info = INFO[team.game], L = team.look, el = document.createElement('div'), who = (k) => (L[k].slot != null ? `${L[k].slot + 1}P ${L[k].name}` : '컴퓨터'); el.className = 'mh';
  el.innerHTML = `<div class="pins">${kinds.map((k) => `<div class="pin" style="--c:${L[k].color}">${L[k].slot != null ? mix(`${L[k].slot + 1}P`) : '컴퓨터'}</div>`).join('')}</div><div class="top">${kinds.map((k) => `<span style="--c:${L[k].color}">${mix(who(k))}</span>`).join('')}<b></b></div><div class="big" role="status"></div><div class="card" hidden></div>`; host.append(el);
  const pins = [...el.querySelector('.pins').children], tops = [...el.querySelector('.top').children], clock = el.querySelector('.top b'), big = el.querySelector('.big'), card = el.querySelector('.card'); let msg = '', at = 0, was = '';
  const set = (key, html, num) => { if (was === key) return; was = key; big.innerHTML = html; big.classList.toggle('num', !!num); };
  return {
    pop(text) { msg = clean(text); at = performance.now(); },
    start() { msg = ''; card.hidden = true; },
    draw({ phase, t, left, count, players, holder, ranking, at: pos }) {
      const now = performance.now(), W = el.clientWidth, H = el.clientHeight, sec = left == null || phase === 'demo' ? '' : Math.max(0, Math.ceil(left)); if (clock.dataset.s !== `${sec}`) { clock.dataset.s = sec; clock.innerHTML = sec === '' ? '' : `${mix(sec)}초`; }
      players.forEach((p, i) => { const v = pos(p); pins[i].style.transform = `translate(${((v.x * 0.5 + 0.5) * W).toFixed(1)}px, ${((0.5 - v.y * 0.5) * H).toFixed(1)}px) translate(-50%, -100%)`; pins[i].style.opacity = p.hidden ? 0 : p.alive ? 1 : 0.6; tops[i].className = `${p.alive ? '' : 'out'}${holder === p.kind ? ' has' : ''}`; });
      if (phase === 'demo') { set('demo', ''); const [n, all] = team.ready(), k = `${n}/${all}`; if (card.dataset.k !== k) { card.dataset.k = k; card.hidden = false; card.innerHTML = `<b>${info.name}</b><div class="how">${info.how.map((s) => `<div>${s}</div>`).join('')}</div><em>준비 ${mix(n)} / ${mix(all)}</em>`; } return; }
      if (phase === 'count') set(`n${count}`, mix(count), true);
      else if (phase === 'end') { set('end', ''); if (card.dataset.k !== 'end') { card.dataset.k = 'end'; card.className = 'card end'; card.hidden = false; const P = ranking.filter((k) => L[k].slot != null); card.innerHTML = `<b>결과</b>${P.map((k, i) => `<div class="row"><span>${mix(i + 1)}등</span><span>${mix(who(k))}</span><span>체력 ${mix(STAM[i])}</span></div>`).join('')}`; } }
      else if (msg && now - at < 1300) set(`m${msg}`, mix(msg)); else if (t < 1) set('go', info.go); else set('', '');
    },
  };
}
