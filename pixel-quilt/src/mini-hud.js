// 말판에서 이어지는 미니게임의 TV 글(2026-12-23, 구성만: 모양은 비주얼 단계에서): 머리 위 이름표, 남은 고양이, 시연 안내와 준비한 수, 결과(등수와 받는 체력).
// 미니게임마다 INFO 에 이름과 안내, 휴대폰 버튼 이름만 더하면 됨(btn = 버튼이 하는 일 → 글, pad = 시연 때 보여 줄 버튼, hot = 지금 눌러야 하는 일, up: 위로 휘두르기만 버튼으로 침). draw({phase: demo·count·go·end, t, left 남은 초(없어도 됨), count, players:[{kind, alive, hidden}], holder, ranking, at(고양이) → 화면 자리})
import { mix } from './pad-view.js';
// 팀 게임: teams·tints 팀 이름과 색, roles[팀] = 맡을 일 {v, b 이름, s 하는 일}. 왕 사냥: asKing·asHunter = 휴대폰 안내. drag = 조준판을 끄는 빠르기
const BLUE = ['#3f7fc4', '#c9573f'], LEVER = [{ v: 'x', b: '좌우', s: '쟁반을 왼쪽과 오른쪽으로' }, { v: 'y', b: '앞뒤', s: '쟁반을 앞과 뒤로' }], CREW = [{ v: 'drive', b: '운전', s: '두 엄지로 쓸어 노 젓기' }, { v: 'gun', b: '사수', s: '겨눠서 워터볼 쏘기' }];
export const INFO = {
  potato: { name: '뜨거운 군고구마', btn: { throw: '던지기', wait: '아직 못 던져요', stuck: '못 던져요', doom: '빗나갔어요', dash: '돌진', pallet: '판자 넘기기', ghost: '붙잡기' }, pad: ['던지기, 돌진'], hot: 'throw', how: ['고구마는 언제 터질지 몰라요', '들고 있으면 버튼을 누르거나 휴대폰을 휘둘러 던져요', '못 맞히면 나에게 돌아와 터져요', '끝까지 남으면 1등'], go: '고구마를 넘겨요' },
  raft: { name: '바다 뗏목', btn: { jump: '점프', push: '밀치기', ghost: '폴짝', sink: '풍덩' }, pad: ['점프', '밀치기'], up: true, how: ['뗏목에서 끝까지 버티면 1등', '빨간 칸은 상어가, 주황 칸은 물고기가 부숴요', '파도가 오면 점프하거나 휴대폰을 위로 휘둘러요', '빠지면 물귀신이 되어 물결로 밀어요'], go: '끝까지 버텨요' },
  fish: { name: '물고기 선별 기계', teams: ['파랑 팀', '빨강 팀'], tints: BLUE, roles: [LEVER, LEVER], btn: { hop: '톡', hopnow: '같이 톡' }, how: ['둘이 레버를 하나씩 잡고 쟁반을 기울여요', '물고기를 흰 테 구멍에 넣으면 한 마리', '검은 구멍에 빠지면 바다로 가요', '둘이 같이 톡을 누르면 물고기가 튀어올라요'], go: '레버를 잡아요' },
  boat: { name: '종이배 개울 경주', teams: ['파랑 팀', '빨강 팀'], tints: BLUE, roles: [CREW, CREW], drag: [0.0054, 0.005], btn: { fire: '발사', dry: '물이 없어요', center: '가운데로' }, how: ['한 명은 노를 젓고 한 명은 워터볼을 쏴요', '두 엄지를 같이 아래로 쓸면 더 빨라요', '노란 물방울이 뜬 것은 쏴서 부숴요', '결승선에 먼저 닿는 팀이 이겨요'], go: '' },
  fog: { name: '안개 미로', teams: ['탈출 팀', '괴물 팀'], tints: ['#4a8f5c', '#7a5a8c'], roles: [[{ v: 'run', b: '움직이기', s: '고양이를 움직여 물건 찾기' }, { v: 'look', b: '손전등', s: '휴대폰을 돌려 비추기' }], [{ v: 'mon', b: '움직이기', s: '괴물을 움직여 쫓기' }, { v: 'mlook', b: '괴물 눈', s: '휴대폰을 돌려 찾고 잡기' }]], drag: [0.012, 0.006],
    btn: { on: '불 켜기', off: '불 끄기', charge: '충전 중', grab: '잡기', center: '짝 쪽 보기' }, how: ['탈출 팀은 물건 3개를 비춰 찾고 출구로 나가요', '괴물 팀은 고양이를 두 번 잡으면 이겨요', '멈추면 화면이 어두워지는 대신 잘 안 들켜요', '괴물 눈을 1초 비추면 눈이 부셔 멈춰요'], go: '' },
  hide: { name: '덤불 숨바꼭질', btn: { ham: '뿅망치', tired: '지쳤어요' }, how: ['왕은 생쥐가 되어 덤불에 숨어요', '왕이 움직이면 그 덤불이 꿈틀대요', '사냥꾼이 뿅망치로 3번 맞히면 이겨요', '60초를 버티면 왕이 이겨요'], asKing: ['덤불에 숨어서 60초를 버텨요', '내 자리는 이 휴대폰에만 보여요', '움직이면 덤불이 꿈틀대요'], asHunter: ['꿈틀대는 덤불을 뿅망치로 내려쳐요', '가까울수록 휴대폰이 자주 떨려요', '셋이 모두 3번 맞히면 이겨요'], go: '왕이 숨는 중' },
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
.mh .row { display: grid; grid-template-columns: 7.6cqw 1fr auto; gap: 1.6cqw; align-items: center; margin-top: .6cqw; font: 2.4cqw/1.4 'Kedu', 'Jua', sans-serif; text-align: left; }
.mh .crew { display: grid; grid-template-columns: 1fr 1fr; gap: 1.2cqw; margin: .7cqw 0 .2cqw; }
.mh .crew > div { padding: .5cqw 1.2cqw .5cqw; border-radius: 1.4cqw; background: var(--c); color: #fff; text-align: left; font: 1.8cqw/1.45 'Kedu', 'Jua', sans-serif; }
.mh .crew p { display: flex; justify-content: space-between; gap: 2cqw; margin: 0; }
.mh .crew p span:last-child { opacity: .65; } .mh .crew p.ok span:last-child { opacity: 1; }
.mh [hidden] { display: none; }
/* 화면을 둘로 나누는 팀 게임(종이배, 안개 미로)과 물고기 기계의 진행 표시. 이름표 모양은 위와 같음 */
.tg { position: absolute; inset: 0; pointer-events: none; color: #fff; font: 1.5cqw/1.25 'Kedu', 'Jua', sans-serif; }
.tg .bhalf { position: absolute; top: 0; bottom: 0; width: 50%; overflow: hidden; }
.tg .bhalf + .bhalf { box-shadow: -.25cqw 0 0 var(--cream); }
.tg .bteam, .tg .tteam { position: absolute; left: 1.2cqw; top: 2cqh; padding: .6cqw 1.2cqw .5cqw; border-radius: 1.6cqw; background: var(--c); font-size: 1.7cqw; line-height: 1.25; white-space: nowrap; }
.tg .bteam small, .tg .tteam small { display: block; font-size: 1.2cqw; }
.tg .tteam { transform: translateX(-50%); text-align: center; }
.tg .mtoast { position: absolute; transform: translate(-50%, -100%); padding: .3cqw 1cqw .2cqw; border-radius: 9cqw; background: var(--ink); color: var(--cream); font-size: 1.7cqw; white-space: nowrap; }
.tg .bdone { position: absolute; left: 50%; top: 20%; transform: translateX(-50%); padding: .5cqw 1.6cqw .4cqw; border-radius: 9cqw; background: var(--cream); color: var(--ink); font-size: 2.1cqw; white-space: nowrap; }
.tg .bdone.bstun { top: 62%; font-size: 1.7cqw; }
.tg .btank, .tg .fgauge { position: absolute; left: 1.2cqw; bottom: 3cqh; width: 15cqw; height: 1.8cqw; border-radius: 9cqw; overflow: hidden; background: #0006; }
.tg .btank i, .tg .fgauge i { position: absolute; left: 0; top: 0; bottom: 0; background: #8fd8ef; } .tg .btank.dry i { background: #e0705a; }
.tg .bhalf + .bhalf .btank { left: auto; right: 1.2cqw; } .tg .bhalf + .bhalf .bteam { left: 4.6cqw; }
.tg .btank span, .tg .fgauge span { position: absolute; z-index: 1; left: 1cqw; top: 0; color: #fff; text-shadow: 0 0 .3cqw #123c, 0 0 .3cqw #123c; line-height: 1.9cqw; font-size: 1.2cqw; }
.tg .xh { position: absolute; width: 2.2cqw; height: 2.2cqw; margin: -1.1cqw 0 0 -1.1cqw; border: .3cqw solid #fff; border-radius: 50%; box-shadow: 0 0 0 .15cqw #0006; box-sizing: border-box; }
.tg .xh.lock { width: 3.6cqw; height: 3.6cqw; margin: -1.8cqw 0 0 -1.8cqw; border-color: #ffd44c; }
.tg .bees { position: absolute; inset: 0; background: #ffd23f2e; } .tg .bees b { position: absolute; width: 1.2cqw; height: .9cqw; background: #2b2a1e; border: .2cqw solid #ffd23f; border-radius: 50%; }
.tg .btop { position: absolute; left: 50%; bottom: 2cqh; transform: translateX(-50%); display: grid; justify-items: center; gap: .4cqw; } .tg .btop .ctime { padding: .4cqw 1.2cqw .3cqw; border-radius: 9cqw; background: var(--ink); color: var(--cream); font-size: 1.6cqw; } .tg .btop .ctime:empty { display: none; }
.tg .bmap { width: 11cqw; height: auto; padding: .4cqw; border-radius: 1cqw; background: #2b3a40a0; }
.tg .cal { position: absolute; inset: 0; background: #1c3a4299; } .tg .calm { position: absolute; left: 50%; top: 26%; transform: translate(-50%, -50%); padding: 1cqw 2.6cqw .8cqw; border-radius: 2.4cqw; background: var(--cream); color: var(--ink); text-align: center; font-size: 2.8cqw; line-height: 1.3; white-space: nowrap; } .tg .calm small { display: block; font: 1.9cqw/1.4 'Jua', sans-serif; }
.tg .calp { position: absolute; width: 0; height: 0; transition: left .25s, top .25s; } .tg .calp i { position: absolute; left: -2.6cqw; top: -2.6cqw; width: 5.2cqw; height: 5.2cqw; box-sizing: border-box; border: .7cqw solid var(--c); border-radius: 50%; background: radial-gradient(circle, var(--c) 0 .55cqw, #fff 0 100%); } .tg .calp span { position: absolute; left: 0; top: 3cqw; transform: translateX(-50%); padding: .35cqw 1cqw .3cqw; border-radius: 9cqw; background: var(--c); font-size: 1.5cqw; white-space: nowrap; }
.tg .calp.b i { left: -3.7cqw; top: -3.7cqw; width: 7.4cqw; height: 7.4cqw; background: none; } .tg .calp.b span { top: -5.6cqw; }
.tg .cbig { position: absolute; left: 50%; top: 24%; transform: translateX(-50%); padding: .6cqw 2cqw .5cqw; border-radius: 9cqw; background: var(--ink); color: var(--cream); font-size: 2.2cqw; white-space: nowrap; }
.tg .finfo { position: absolute; left: 1.2cqw; bottom: 3cqh; display: flex; gap: .6cqw; } .tg .finfo span { padding: .4cqw 1cqw .3cqw; border-radius: 9cqw; background: #0a0c14b0; font-size: 1.4cqw; } .tg .finfo span:empty { display: none; }
.tg .fgauge { left: auto; right: 1.2cqw; } .tg .fvig, .tg .fdark, .tg .fflash { position: absolute; inset: 0; } .tg .fvig { box-shadow: inset 0 0 6cqw 2cqw #b8433a; } .tg .fflash { background: #5fe07a; mix-blend-mode: screen; } .tg .farc { position: absolute; left: 0; top: 0; overflow: visible; }
.tg .fdz { position: absolute; transform: translate(-50%, -100%); } .tg .fdz b { display: block; position: relative; width: 6cqw; height: 1cqw; border-radius: 9cqw; overflow: hidden; background: #0a0c14; } .tg .fdz i { position: absolute; left: 0; top: 0; bottom: 0; background: #9af08a; }
.tg .fgrabmark { position: absolute; transform: translate(-50%, -50%); width: 5cqw; height: 5cqw; border-radius: 50%; display: grid; place-items: center; background: #ffd44c; color: var(--ink); font-size: 1.7cqw; box-shadow: 0 0 0 .5cqw #ffd44c55; }`;
/** 진행 표시(HTML)에서 그림 문자와 느낌표를 뺌 */
export const tidy = (h) => h.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').replace(/!+|…/g, '');
/** 단독 시험용 글을 TV 말투로: 그림 문자와 느낌표를 뺌 */
const clean = (s) => s.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').replace(/[!…]+/g, '').replace(/\s+/g, ' ').trim();
/** 휴대폰에서 게임 장면을 그릴 때도 같은 모양 */
export function useHudCss() { if (!document.getElementById('mhcss')) document.head.append(Object.assign(document.createElement('style'), { id: 'mhcss', textContent: CSS })); }
/** o.pins = 머리 위 이름표, o.names = 위쪽 이름 줄(팀 게임은 화면마다 따로 있음) */
export function createMiniHud(host, team, kinds, { pins: PIN = true, names = true } = {}) {
  useHudCss(); const info = INFO[team.game], L = team.look, el = document.createElement('div'), who = (k) => (L[k].slot != null ? `${L[k].slot + 1}P ${L[k].name}` : '컴퓨터'); el.className = 'mh';
  el.innerHTML = `<div class="pins">${kinds.filter(() => PIN).map((k) => `<div class="pin" style="--c:${L[k].color}">${L[k].slot != null ? mix(`${L[k].slot + 1}P`) : '컴퓨터'}</div>`).join('')}</div><div class="top">${kinds.filter(() => names).map((k) => `<span style="--c:${L[k].color}">${mix(who(k))}</span>`).join('')}<b></b></div><div class="big" role="status"></div><div class="card" hidden></div>`; host.append(el);
  const pins = [...el.querySelector('.pins').children], tops = [...el.querySelector('.top').children], clock = el.querySelector('.top b'), big = el.querySelector('.big'), card = el.querySelector('.card'); let msg = '', at = 0, was = '';
  const set = (key, html, num) => { if (was === key) return; was = key; big.innerHTML = html; big.classList.toggle('num', !!num); };
  return {
    pop(text) { msg = clean(text); at = performance.now(); },
    start() { msg = ''; card.hidden = true; },
    draw({ phase, t, left, note = '', count, players, holder, ranking, at: pos }) {
      const now = performance.now(), W = el.clientWidth, H = el.clientHeight, sec = left == null || phase === 'demo' ? '' : Math.max(0, Math.ceil(left)); if (clock.dataset.s !== `${sec}${note}`) { clock.dataset.s = `${sec}${note}`; clock.innerHTML = sec === '' ? '' : `${mix(sec)}초${note && ` · ${mix(note)}`}`; }
      players?.forEach((p, i) => { if (names) tops[i].className = `${p.alive ? '' : 'out'}${holder === p.kind ? ' has' : ''}`; if (!PIN) return; const v = pos(p); pins[i].style.transform = `translate(${((v.x * 0.5 + 0.5) * W).toFixed(1)}px, ${((0.5 - v.y * 0.5) * H).toFixed(1)}px) translate(-50%, -100%)`; pins[i].style.opacity = p.hidden ? 0 : p.alive ? 1 : 0.6; });
      if (phase === 'demo') {
        set('demo', ''); const [n, all] = team.ready(), T = team.crew?.(), k = JSON.stringify([n, all, T]); if (card.dataset.k === k) return; card.dataset.k = k; card.hidden = false;
        card.innerHTML = `<b>${info.name}</b><div class="how">${info.how.map((s) => `<div>${mix(s)}</div>`).join('')}</div>${T ? `<div class="crew">${T.map((t) => `<div style="--c:${t.color}">${t.name}${t.list.map((q) => `<p class="${q.ready ? 'ok' : ''}"><span>${mix(q.who)}</span><span>${q.clash ? '겹쳤어요' : q.role || '고르는 중'}</span></p>`).join('')}</div>`).join('')}</div>` : ''}<em>${T && n < all ? '짝과 역할을 정해요 · ' : ''}준비 ${mix(n)} / ${mix(all)}</em>`; return;
      }
      if (phase === 'count') set(`n${count}`, mix(count), true);
      else if (phase === 'end') { set('end', ''); if (card.dataset.k !== 'end') { card.dataset.k = 'end'; card.className = 'card end'; card.hidden = false; const R = team.result(ranking); card.innerHTML = `<b>${R.title}</b>${R.rows.map((r) => `<div class="row"><span>${mix(r.label)}</span><span>${mix(r.who)}</span><span>체력 ${mix(r.stam)}</span></div>`).join('')}`; } }
      else if (msg && now - at < 1300) set(`m${msg}`, mix(msg)); else if (t < 1 && info.go) set('go', info.go); else set('', '');
    },
  };
}
