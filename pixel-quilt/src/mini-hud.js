// 말판에서 이어지는 미니게임의 TV 글(2026-12-23, 구성만: 모양은 비주얼 단계에서): 머리 위 이름표, 남은 고양이, 시연 창과 옆의 설명, 시작·끝의 큰 글자, 결과(등수와 받는 체력). 게임 도중에는 글 대신 그림(mini-icons.js).
// 미니게임마다 INFO 에 이름과 안내, 휴대폰 버튼 이름만 더하면 됨(btn = 버튼이 하는 일 → 글, pad = 시연 때 보여 줄 버튼, hot = 지금 눌러야 하는 일, up: 위로 휘두르기만 버튼으로 침). draw({phase: demo·count·go·end, t, left 남은 초(없어도 됨), count, players:[{kind, alive, hidden}], holder, ranking, at(고양이) → 화면 자리})
import { setTimeout } from './pause.js';
import { sfx, duck } from './sfx.js';
import { HUD_SKIN, paints } from './ui-look.js';
import { mix } from './pad-view.js';
import { icon, row } from './mini-icons.js';
import { bigText } from './big-text.js';
import { face } from './faces.js';
// song = 음악(sfx.js music). 방울 훔치기는 휴대폰 마이크로 소리를 재는 게임이라 없음
// goal = 이기는 방법 한 줄(TV 설명과 혼자 하기 메뉴의 첫 줄, 2026-12-25 사용자)
// 팀 게임: teams·tints 팀 이름과 색, roles[팀] = 맡을 일 [왼쪽, 오른쪽] {v, b 이름, s 하는 일, i 그림}. 왕 사냥: asKing·asHunter = 휴대폰 안내. drag = 조준판을 끄는 빠르기
const BLUE = ['#3f7fc4', '#c9573f'], LEVER = [{ v: 'x', b: '좌우', s: '쟁반을 왼쪽과 오른쪽으로', i: 'lr' }, { v: 'y', b: '앞뒤', s: '쟁반을 앞과 뒤로', i: 'ud' }], ROAST = [{ v: 'blow', b: '불기', s: '후 불어 불 키우기', i: 'wind' }, { v: 'turn', b: '돌리기', s: '문질러 생선 돌리기', i: 'fish' }], CREW = [{ v: 'drive', b: '운전', s: '두 엄지로 쓸어 노 젓기', i: 'oar' }, { v: 'gun', b: '사수', s: '겨눠서 워터볼 쏘기', i: 'drop' }];
export const INFO = {
  potato: { song: 'potato', name: '뜨거운 군고구마', btn: { jump: '점프', pallet: '판자 넘기기', ghost: '붙잡기' }, pad: ['점프'], how: ['고구마가 크고 빨갛게 두근거리면 곧 터져요', '들고 있으면 다른 고양이에게 닿아서 넘겨요', '점프하거나 버섯을 밟아 언덕 위로 올라가요', '언덕 위의 털실을 밀면 굴러 내려가 튕겨 내요', '끝까지 남으면 1등'] },
  raft: { song: 'fun', name: '바다 뗏목', btn: { jump: '점프', push: '때리기', ghost: '폴짝', sink: '풍덩' }, pad: ['점프', '때리기'], up: true, how: ['뗏목에서 끝까지 버티면 1등', '빨간 칸은 상어가, 주황 칸은 물고기가 부숴요', '파도가 오면 점프하거나 휴대폰을 위로 휘둘러요', '빠지면 물귀신이 되어 물결로 밀어요'] },
  bell: { name: '방울 훔치기', btn: { wave: '냥', rope: '대포 쏘기', shake: '흔들기' }, pad: ['냥'], mic: true, sneak: true, how: ['소리를 내야 앞이 보여요', '방울을 주워 내 색 바구니에 넣어요', '유령은 소리를 듣고 와요. 잡히면 방울을 다 쏟아요', '조이스틱을 살짝 밀면 살금살금 걸어요'] },
  fish: { song: 'fun', name: '물고기 선별 기계', teams: ['파랑 팀', '빨강 팀'], tints: BLUE, roles: [LEVER, LEVER], btn: { hop: '톡', hopnow: '같이 톡' }, how: ['둘이 레버를 하나씩 잡고 쟁반을 기울여요', '물고기를 흰 테 구멍에 넣으면 한 마리', '검은 구멍에 빠지면 바다로 가요', '둘이 같이 톡을 누르면 물고기가 튀어올라요'] },
  boat: { song: 'fun', name: '종이배 개울 경주', teams: ['파랑 팀', '빨강 팀'], tints: BLUE, roles: [CREW, CREW], drag: [0.0054, 0.005], btn: { fire: '발사', dry: '물이 없어요', center: '가운데로' }, how: ['한 명은 노를 젓고 한 명은 워터볼을 쏴요', '두 엄지를 같이 아래로 쓸면 더 빨라요', '노란 물방울이 뜬 것은 쏴서 부숴요', '결승선에 먼저 닿는 팀이 이겨요'] },
  fog: { song: 'sneak', name: '안개 미로', teams: ['탈출 팀', '유령 팀'], tints: ['#4a8f5c', '#7a5a8c'], roles: [[{ v: 'run', b: '움직이기', s: '고양이를 움직여 물건 찾기', i: 'paw' }, { v: 'look', b: '손전등', s: '휴대폰을 돌려 비추기', i: 'torch' }], [{ v: 'mon', b: '움직이기', s: '유령을 움직여 쫓기', i: 'paw' }, { v: 'mlook', b: '유령 눈', s: '휴대폰을 돌려 찾고 잡기', i: 'eye' }]], drag: [0.012, 0.006],
    btn: { on: '불 켜기', off: '불 끄기', charge: '충전 중', grab: '잡기', center: '짝 쪽 보기' }, how: ['탈출 팀은 물건 3개를 비춰 찾고 출구로 나가요', '유령 팀은 고양이를 두 번 잡으면 이겨요', '멈추면 화면이 어두워지는 대신 잘 안 들켜요', '유령 눈을 1초 비추면 눈이 부셔 멈춰요'] },
  catnip: { song: 'fun', unit: 'leaf', name: '캣닙 밭 물풍선', btn: { throw: '던지기', big: '대왕 물풍선', dig: '캐기', hit: '때리기' }, asKing: ['조이스틱으로 과녁을 옮겨 던져요', '세 개를 다 던지면 폭포에서 다시 채워요', '대왕 물풍선은 다 차면 한 번 던져요'], asHunter: ['캣닙 앞에서 캐기를 세 번 눌러요', '캔 캣닙은 바구니에 넣어요. 맞으면 쏟아요', '떨어지는 물풍선은 때리면 왕에게 날아가요'], goal: '사냥꾼은 캣닙을 목표만큼 모으면, 왕은 60초를 버티면 이겨요', how: ['왕은 과녁을 옮겨 물풍선을 던져요', '사냥꾼은 캣닙 앞에서 캐기를 세 번 눌러요', '캔 캣닙은 바구니에 넣어야 해요. 맞으면 쏟아요'] },
  dog: { song: 'sneak', unit: 'sausage', name: '잠든 강아지의 간식', btn: { hit: '때리기' }, pad: ['때리기'], sneak: true, goal: '소시지를 가장 많이 모으면 이겨요', how: ['때리면 소시지를 떨어뜨려요', '꾹 눌렀다 떼면 세게 때려요', '시끄러우면 강아지가 깨서 밟아요'] },
  mugung: { song: 'sneak', name: '생선가게 무궁화꽃', btn: { hit: '때리기', run: '달리기' }, own: true, hand: ['휴대폰을 흔들면 달리고 멈추면 서요', '화살표로 줄을 옮겨요', '때리면 옆 고양이가 휘청여요'], goal: '생선가게에 먼저 도착하면 이겨요', how: ['휴대폰을 흔들면 달리고 멈추면 서요', '칼질이 멈추고 주인이 돌아볼 때 움직이면 걸려요', '빈 상자를 쓰면 한 번은 안 걸려요'] },
  course: { song: 'fun', name: '냥봉섬 장애물 코스', btn: { jump: '점프', push: '때리기' }, pad: ['점프', '때리기'], up: true, goal: '꼭대기 깃발에 먼저 닿으면 이겨요', how: ['발판을 건너뛰며 위로 올라가요', '빠지면 투석기로 날아서 돌아와요', '캣닙을 먹으면 빠르지만 조이스틱이 반대예요'] },
  dye: { song: 'fun', unit: 'star', name: '어부 옷 염색하기', btn: { stir: '젓기', dip: '옷 담그기', fling: '물감 던지기' }, own: true, hand: ['물감 버튼을 누르는 동안 쏟아져요', '휴대폰을 흔들면 섞여요', '다 됐으면 옷을 담가요'], goal: '옷 세 벌의 색을 가장 비슷하게 맞추면 이겨요', how: ['물감 버튼을 누르는 동안 쏟아져요', '저어야 진짜 색이 보여요', '다 됐으면 옷을 담가요'] },
  grill: { song: 'potato', name: '생선 꼬치 굽기', teams: ['파랑 팀', '빨강 팀'], tints: BLUE, roles: [ROAST, ROAST], unit: 'star', btn: { blow: '불기', water: '물 붓기', take: '올리기', shake: '흔들기' }, own: true, goal: '생선을 잘 구워 점수가 높은 팀이 이겨요', how: ['한 명은 불고 한 명은 문질러 돌려요', '골고루 노릇하면 3점, 한쪽이 타면 1점', '반이 지나면 서로 자리를 바꿔요', '갈매기는 흔들어서 옆 팀으로 쫓아요'] },
  yarn: { song: 'fun', name: '털실 한 줄 등반', teams: ['파랑 팀', '빨강 팀'], tints: BLUE, btn: { jump: '점프' }, own: true, hand: ['내 차례면 버튼이 켜져요', '톡 누르면 짧게, 꾹 누르면 멀리 뛰어요'], goal: '먼저 깃발에 닿는 팀이 이겨요', how: ['화살표가 있는 고양이만 뛸 수 있어요', '꾹 누를수록 멀리 뛰어요', '짝이 떨어지면 뛰어서 끌어올려요', '가장자리에 있으면 같이 끌려 떨어져요'] },
  pull: { song: 'fun', unit: 'fish', name: '밀당 낚시터', btn: { flip: '극 바꾸기' }, pad: ['극 바꾸기'], goal: '물고기를 가장 많이 모으면 이겨요', how: ['그 자리에 있으면 1초마다 낚여요', '같은 극은 밀어내고 다른 극은 당겨요', '바다에 빠지면 물고기 절반을 쏟아요'] },
  hide: { song: 'sneak', name: '덤불 숨바꼭질', btn: { ham: '뿅망치', tired: '지쳤어요' }, how: ['왕은 생쥐가 되어 덤불에 숨어요', '왕이 움직이면 그 덤불이 꿈틀대요', '사냥꾼이 뿅망치로 3번 맞히면 이겨요', '60초를 버티면 왕이 이겨요'], asKing: ['덤불에 숨어서 60초를 버텨요', '내 자리는 이 휴대폰에만 보여요', '움직이면 덤불이 꿈틀대요'], asHunter: ['꿈틀대는 덤불을 뿅망치로 내려쳐요', '가까울수록 휴대폰이 자주 떨려요', '셋이 모두 3번 맞히면 이겨요'] },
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
.mh .top span.cat { padding: .5cqw 1.1cqw .4cqw; } .mh .top span.cat:empty { width: 1.2cqw; height: 1.6cqw; box-sizing: border-box; }
.mh .top em { display: inline-flex; align-items: center; gap: .2cqw; margin-left: .5cqw; font-style: normal; font-size: 1.9cqw; } .mh .top em:first-child { margin-left: 0; } .mh .top em u { text-decoration: none; } .mh .top em .ic { width: 1.9cqw; height: 1.9cqw; color: #ffd23f; stroke-width: 0; }
.mh .top b { min-width: 2cqw; text-align: center; font-size: 2.2cqw; } .mh .top b.hot { background: #e0584f; }
.mh .note { display: flex; gap: .3cqw; align-items: center; padding: .4cqw 1.1cqw; border-radius: 9cqw; background: #fff4dae8; } .mh .note:empty { display: none; }
.ic { width: 1.35em; height: 1.35em; vertical-align: -.32em; fill: currentColor; stroke: currentColor; stroke-width: 1.4; stroke-linejoin: round; } .ic.no { opacity: .28; }
.mh .note .ic { width: 1.9cqw; height: 1.9cqw; color: #d9852e; }
.mh .flash { position: absolute; left: 50%; top: 27%; width: 9cqw; height: 9cqw; margin: -4.5cqw; display: grid; place-items: center; border-radius: 50%; background: var(--cream); box-shadow: 0 .5cqw 0 #d9a765; color: #d9852e; animation: flash 1.5s both; } .mh .flash .ic { width: 5.6cqw; height: 5.6cqw; }
@keyframes flash { 0% { transform: scale(0) rotate(-40deg); } 14% { transform: scale(1.2) rotate(8deg); } 22% { transform: scale(.94) rotate(-5deg); } 30%, 82% { transform: none; opacity: 1; } 100% { transform: scale(.3); opacity: 0; } }
/* 처음 나오는 것을 알리는 그림과 짧은 글(2026-12-25 사용자). 게임마다 한 가지에 한 번만 */
.mh .tip { position: absolute; left: 50%; top: 13.5cqh; display: flex; align-items: center; gap: .9cqw; padding: .7cqw 1.9cqw .7cqw .9cqw; border-radius: 9cqw; background: var(--cream); color: #5a3427; font-size: max(15px, 2.2cqw); line-height: 1.15; white-space: nowrap; transform: translateX(-50%); animation: tip 3.2s both; } .mh .tip span { display: grid; place-items: center; flex: none; width: max(28px, 4cqw); height: max(28px, 4cqw); border-radius: 50%; background: var(--t, #ffb23e); color: #fff; } .mh .tip .ic { width: 66%; height: 66%; stroke-width: 0; }
@keyframes tip { 0% { transform: translateX(-50%) translateY(-1.5cqw) scale(.7); opacity: 0; } 9% { transform: translateX(-50%) scale(1.05); opacity: 1; } 15%, 90% { transform: translateX(-50%); opacity: 1; } 100% { transform: translateX(-50%) translateY(-.8cqw); opacity: 0; } }
.mh .row .got { display: inline-flex; align-items: center; justify-content: flex-end; gap: .4cqw; } .mh .row .got .ic { width: 2.8cqw; height: 2.8cqw; color: #ffd23f; stroke-width: 0; }
.mh .card.end { position: absolute; left: 50%; top: 60%; transform: translate(-50%, -50%); display: grid; gap: 1.5cqw; white-space: nowrap; }
.mh .row .hp { display: inline-flex; align-items: center; gap: .4cqw; } .mh .row .hp svg.h { width: 2.4cqw; height: 2.4cqw; fill: #ee5d78; }
.mh .row { display: grid; align-items: center; }
.mh [hidden] { display: none; }
/* 시연은 따로 뜬 창에서(2026-12-24 사용자): 뒤의 말판은 흐리게, 왼쪽 창에 장면, 오른쪽에 짧은 설명 */
.demo { background: #3a254266; backdrop-filter: blur(1.1cqw) saturate(1.1); -webkit-backdrop-filter: blur(1.1cqw) saturate(1.1); }
.demo > .win { inset: auto !important; left: 3.5cqw !important; top: 50% !important; width: 60cqw !important; height: 33.75cqw !important; transform: translateY(-50%); border: .7cqw solid var(--cream); border-radius: 3cqw; box-shadow: 0 .8cqw 0 #d9a765, 0 1.6cqw 4cqw #2a102844; box-sizing: content-box; animation: winin .45s cubic-bezier(.3, 1.5, .5, 1); }
@keyframes winin { from { opacity: 0; transform: translateY(-50%) scale(.8); } }
.demo > .win canvas { transition: transform .45s cubic-bezier(.4, 0, .2, 1); }
.demo:not(.trial) .mh .top, .demo:not(.trial) .mh .pins, .demo:not(.trial) .tg { display: none; }
/* 연습(2026-12-26 사용자: 여러 번 해 보고 초상화로 준비): 왼쪽 창에서 진짜로 해 보고, 아래에 초상화. 창 안의 글자는 창 크기에 맞춤 */
.demo > .win { top: 35.5% !important; } .demo > .mpanel { top: 35.5%; }
.demo.trial > div:not(.mpanel, .mready, .win) { inset: auto !important; left: 3.8cqw !important; top: 35.5% !important; width: 60cqw !important; height: 33.75cqw !important; transform: translateY(-50%); border-radius: 2.4cqw; overflow: hidden; }
.demo.trial > .win { container-type: size; animation: none; } .demo.trial > .mpanel { top: 2.3cqw; translate: none; gap: 1.2cqw; } .demo.trial > .mpanel .dots { display: none; } .demo.trial > .mpanel .beat { min-height: 0; } .demo.trial > .mpanel .rdy { display: block; margin: .4cqw 0 0; font-size: 2cqw; line-height: 1.35; }
.demo.trial.wait::before { content: '다시 준비하는 중'; position: absolute; z-index: 3; left: 3.8cqw; top: calc(35.5% - 16.875cqw); width: 60cqw; height: 33.75cqw; display: grid; place-items: center; border-radius: 2.4cqw; background: #4a2f8a; color: #fff; font: 3cqw/1 'Kedu', 'Jua', sans-serif; }
.mready { position: absolute; z-index: 2; left: 0; right: 0; bottom: 1.6cqw; display: flex; justify-content: center; gap: 2.4cqw; } .mready > div { position: relative; width: 15.5cqw; height: 14cqw; color: #fff; text-align: center; font: 1.75cqw/1.2 'Kedu', 'Jua', sans-serif; }
.mready img, .mready .mug { position: absolute; left: 50%; bottom: 3.6cqw; width: 10.6cqw; height: 10.6cqw; margin-left: -5.3cqw; object-fit: contain; } .mready u { position: absolute; left: 0; right: 0; bottom: 0; display: grid; place-content: center; min-height: 3.6cqw; padding: .3cqw .4cqw .2cqw; box-sizing: border-box; border-radius: 1.6cqw; text-decoration: none; background: var(--c); white-space: nowrap; } .mready small { display: block; font: 1.35cqw/1.15 'Jua', sans-serif; }
.mready .off { opacity: .45; } .mready b { position: absolute; z-index: 1; right: -.6cqw; top: 1cqw; padding: .5cqw 1.1cqw .4cqw; border-radius: 9cqw; background: #7edb7c; color: #1f5a35; font: 2.1cqw/1.1 'Kedu', 'Jua', sans-serif; font-weight: 400; scale: 0; transition: scale .25s cubic-bezier(.3, 1.9, .5, 1); } .mready .on b { scale: 1; rotate: 6deg; }
.mready .on img, .mready .on .mug { animation: hopin .55s cubic-bezier(.3, 0, .4, 1); } @keyframes hopin { 0% { transform: scale(1.12, .86); } 40% { transform: translateY(-2.6cqw) scale(.94, 1.08); } 78% { transform: scale(1.1, .9); } 100% { transform: none; } } .demo .mh .look { position: absolute; width: 9cqw; height: 9cqw; margin: -4.5cqw 0 0 -4.5cqw; border: .5cqw solid #ffd44c; border-radius: 50%; box-sizing: border-box; box-shadow: 0 0 0 .22cqw #5a3427, inset 0 0 0 .22cqw #5a3427; animation: look .4s cubic-bezier(.3, 1.6, .5, 1); } @keyframes look { from { transform: scale(2.2); opacity: 0; } }
.mpanel { position: absolute; right: 3cqw; top: 50%; width: 29cqw; transform: translateY(-50%); display: grid; gap: 1.5cqw; color: #fff; font: 2.4cqw/1.4 'Kedu', 'Jua', sans-serif; word-break: keep-all; text-shadow: 0 .2cqw 0 #5a342799; }
.mpanel h3 { margin: 0; font-size: 3.9cqw; line-height: 1.15; font-weight: 400; color: #ffd44c; text-wrap: balance; }
.mpanel .beat { min-height: 10.2cqw; display: grid; align-content: center; } .mpanel .beat span { animation: beat .35s cubic-bezier(.3, 1.5, .5, 1); } @keyframes beat { from { opacity: 0; transform: translateX(2cqw); } }
.mpanel ul { margin: 0; padding: 0; list-style: none; display: grid; gap: .7cqw; font: 1.8cqw/1.35 'Jua', sans-serif; } .mpanel li { padding-left: 1.5cqw; position: relative; } .mpanel li::before { content: ''; position: absolute; left: 0; top: .75cqw; width: .8cqw; height: .8cqw; border-radius: 50%; background: #ffd44c; }
.mpanel .dots { display: flex; gap: .8cqw; } .mpanel .dots i { width: 1.2cqw; height: 1.2cqw; border-radius: 50%; background: #fff6; } .mpanel .dots i.on { background: #ffd44c; width: 3cqw; border-radius: 9cqw; }
.mpanel .rdy { display: flex; gap: .6cqw; } .mpanel .rdy i { width: 2.6cqw; height: 2.6cqw; border-radius: 50%; border: .35cqw solid #fff; box-sizing: border-box; } .mpanel .rdy i.on { background: #8fe0a0; }
/* 화면을 둘로 나누는 팀 게임(종이배, 안개 미로)과 물고기 기계의 진행 표시. 이름표 모양은 위와 같음 */
.tg { position: absolute; inset: 0; pointer-events: none; color: #fff; font: 1.5cqw/1.25 'Kedu', 'Jua', sans-serif; }
.tg .bhalf { position: absolute; top: 0; bottom: 0; width: 50%; overflow: hidden; }
.tg .bhalf + .bhalf { box-shadow: -.25cqw 0 0 var(--cream); }
.tg .bteam, .tg .tteam { position: absolute; left: 1.2cqw; top: 2cqh; padding: .6cqw 1.2cqw .5cqw; border-radius: 1.6cqw; background: var(--c); font-size: 1.7cqw; line-height: 1.25; white-space: nowrap; }
.tg .bteam small, .tg .tteam small { display: block; font-size: 1.4cqw; } .tg .bteam small .ic, .tg .tteam .ic { width: 1.5em; height: 1.5em; } .tg .ks { display: inline-flex; gap: .2cqw; align-items: center; }
.tg .warn { position: absolute; left: 50%; top: 24%; width: 5.4cqw; height: 5.4cqw; margin-left: -2.7cqw; display: grid; place-items: center; border-radius: 50%; background: #e0584f; color: #fff; box-shadow: 0 .35cqw 0 #8f2f2a; animation: warn .4s infinite alternate; } .tg .warn .ic { width: 3.4cqw; height: 3.4cqw; } @keyframes warn { to { transform: translateY(-.7cqw) scale(1.08); } }
.tg .plus { position: absolute; transform: translate(-50%, -100%); display: grid; place-items: center; width: 4cqw; height: 4cqw; border-radius: 50%; background: var(--cream); color: var(--c); animation: plus 1s both; } .tg .plus .ic { width: 2.6cqw; height: 2.6cqw; } .tg .plus.bad { color: #e0584f; } @keyframes plus { 0% { opacity: 0; margin-top: 2cqw; scale: .4; } 25% { opacity: 1; scale: 1.15; } 70% { opacity: 1; margin-top: -1cqw; scale: 1; } 100% { opacity: 0; margin-top: -2.4cqw; } }
.tg .tteam { transform: translateX(-50%); text-align: center; }
.tg .mtoast { position: absolute; transform: translate(-50%, -100%); padding: .3cqw 1cqw .2cqw; border-radius: 9cqw; background: var(--ink); color: var(--cream); font-size: 1.7cqw; white-space: nowrap; }
.tg .bdone { position: absolute; left: 50%; top: 20%; transform: translateX(-50%); padding: .5cqw 1.6cqw .4cqw; border-radius: 9cqw; background: var(--cream); color: var(--ink); font-size: 2.1cqw; white-space: nowrap; }
.tg .btank, .tg .fgauge { position: absolute; left: 1.2cqw; bottom: 3cqh; width: 15cqw; height: 1.8cqw; border-radius: 9cqw; overflow: hidden; background: #0006; }
.tg .btank i, .tg .fgauge i { position: absolute; left: 0; top: 0; bottom: 0; background: #8fd8ef; } .tg .btank.dry i { background: #e0705a; } .tg .btank.dry { animation: warn .15s infinite alternate; }
.tg .bhalf + .bhalf .btank { left: auto; right: 1.2cqw; } .tg .bhalf + .bhalf .bteam { left: 4.6cqw; }
.tg .btank span, .tg .fgauge span { display: grid; place-items: center; height: 100%; position: absolute; z-index: 1; left: 1cqw; top: 0; color: #fff; text-shadow: 0 0 .3cqw #123c, 0 0 .3cqw #123c; line-height: 1.9cqw; font-size: 1.2cqw; }
.tg .xh { position: absolute; width: 2.2cqw; height: 2.2cqw; margin: -1.1cqw 0 0 -1.1cqw; border: .3cqw solid #fff; border-radius: 50%; box-shadow: 0 0 0 .15cqw #0006; box-sizing: border-box; }
.tg .xh.lock { width: 3.6cqw; height: 3.6cqw; margin: -1.8cqw 0 0 -1.8cqw; border-color: #ffd44c; }
.tg .bees { position: absolute; inset: 0; background: #ffd23f2e; } .tg .bees b { position: absolute; width: 1.2cqw; height: .9cqw; background: #2b2a1e; border: .2cqw solid #ffd23f; border-radius: 50%; }
.tg .btop { position: absolute; left: 50%; bottom: 2cqh; transform: translateX(-50%); display: grid; justify-items: center; gap: .4cqw; } .tg .btop .ctime { padding: .4cqw 1.2cqw .3cqw; border-radius: 9cqw; background: var(--ink); color: var(--cream); font-size: 1.6cqw; } .tg .btop .ctime:empty { display: none; }
.tg .bmap { width: 7.6cqw; height: auto; padding: .4cqw; border-radius: 1cqw; background: #2b3a40a0; }
.tg .cal { position: absolute; inset: 0; background: #1c3a4299; } .tg .calm { position: absolute; left: 50%; top: 26%; transform: translate(-50%, -50%); padding: 1cqw 2.6cqw .8cqw; border-radius: 2.4cqw; background: var(--cream); color: var(--ink); text-align: center; font-size: 2.8cqw; line-height: 1.3; white-space: nowrap; } .tg .calm small { display: block; font: 1.9cqw/1.4 'Jua', sans-serif; }
.tg .calp { position: absolute; width: 0; height: 0; transition: left .25s, top .25s; } .tg .calp i { position: absolute; left: -2.6cqw; top: -2.6cqw; width: 5.2cqw; height: 5.2cqw; box-sizing: border-box; border: .7cqw solid var(--c); border-radius: 50%; background: radial-gradient(circle, var(--c) 0 .55cqw, #fff 0 100%); } .tg .calp span { position: absolute; left: 0; top: 3cqw; transform: translateX(-50%); padding: .35cqw 1cqw .3cqw; border-radius: 9cqw; background: var(--c); font-size: 1.5cqw; white-space: nowrap; }
.tg .calp.b i { left: -3.7cqw; top: -3.7cqw; width: 7.4cqw; height: 7.4cqw; background: none; } .tg .calp.b span { top: -5.6cqw; }
.tg .cbig { position: absolute; left: 50%; top: 24%; transform: translateX(-50%); padding: .6cqw 2cqw .5cqw; border-radius: 9cqw; background: var(--ink); color: var(--cream); font-size: 2.2cqw; white-space: nowrap; }
.tg .finfo { position: absolute; left: 1.2cqw; bottom: 3cqh; display: flex; gap: .6cqw; } .tg .finfo span { padding: .4cqw 1cqw .3cqw; border-radius: 9cqw; background: #0a0c14b0; font-size: 1.4cqw; } .tg .finfo span:empty { display: none; } .tg .finfo .ic { width: 1.9cqw; height: 1.9cqw; } .tg .finfo .ic.on { color: #ffd44c; } .tg .finfo .hs { color: #ff8b9b; } .tg .finfo .hs .ic.on { color: #ff8b9b; }
.tg .fgauge { left: auto; right: 1.2cqw; } .tg .fvig, .tg .fdark, .tg .fflash { position: absolute; inset: 0; } .tg .fvig { box-shadow: inset 0 0 6cqw 2cqw #b8433a; } .tg .fflash { background: #5fe07a; mix-blend-mode: screen; } .tg .farc { position: absolute; left: 0; top: 0; overflow: visible; }
.tg .fdz { position: absolute; transform: translate(-50%, -100%); } .tg .fdz b { display: block; position: relative; width: 6cqw; height: 1cqw; border-radius: 9cqw; overflow: hidden; background: #0a0c14; } .tg .fdz i { position: absolute; left: 0; top: 0; bottom: 0; background: #9af08a; }
.tg .fgrabmark { position: absolute; transform: translate(-50%, -50%); width: 5cqw; height: 5cqw; border-radius: 50%; display: grid; place-items: center; background: #ffd44c; color: var(--ink); font-size: 2.6cqw; box-shadow: 0 0 0 .5cqw #ffd44c55; }`;
/** 진행 표시(HTML)에서 그림 문자와 느낌표를 뺌 */
/** 셋·둘·하나에 이어 '시작' 글자까지 사라진 뒤에 게임이 시작됨(ms). countOf = 시작한 지 ms 일 때의 숫자, 0 이면 '시작' (2026-12-27 사용자: 글자가 게임을 가림) */
export const START = 3300, countOf = (ms) => Math.max(0, 3 - Math.floor(ms / 800));
export const tidy = (h) => h.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').replace(/!+|…/g, '');
/** 휴대폰에서 게임 장면을 그릴 때도 같은 모양 */
export function useHudCss() { if (!document.getElementById('mhcss')) document.head.append(Object.assign(document.createElement('style'), { id: 'mhcss', textContent: CSS + HUD_SKIN })); paints(); }      // paints = 하트 색(없으면 하트 속이 비어 보임)
/** 시연 창을 걷음(진짜 판이 시작되거나 그만둘 때) */
export function closeDemo(box) { box.classList.remove('demo', 'trial', 'wait'); box.querySelectorAll(':scope > .mpanel, :scope > .mready').forEach((e) => e.remove()); }
const HEARTS = '<svg class="h" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.4C5.2 16.4 1.6 12.6 1.6 8.2 1.6 4.9 4.1 2.6 7 2.6c2 0 3.900 1.100 5 3 1.100-1.900 3-3 5-3 2.900 0 5.400 2.300 5.400 5.600 0 4.400-3.600 8.200-10.400 13.200Z"/></svg>';
/** o.pins = 머리 위 이름표, o.names = 위쪽 이름 줄(팀 게임은 화면마다 따로 있음), o.demo = 시연 창으로 띄움, o.zoom = 짚을 때 당기는 배율 */
export function createMiniHud(host, team, kinds, { pins: PIN = true, names = true, demo = !!team.demo, zoom = 2 } = {}) {
  useHudCss(); const info = INFO[team.game], L = team.look, el = document.createElement('div'), box = host.parentElement; el.className = 'mh'; const trial = !demo && !!team.trial; if (!demo && !trial) closeDemo(box);
  el.innerHTML = `<div class="pins">${kinds.filter(() => PIN).map((k) => `<div class="pin" style="--c:${L[k].color}">${L[k].slot != null ? mix(`${L[k].slot + 1}P`) : ''}</div>`).join('')}</div><div class="top">${kinds.filter(() => names).map((k) => `<span class="cat" style="--c:${L[k].color}">${L[k].slot != null ? mix(`${L[k].slot + 1}P`) : ''}</span>`).join('')}<b></b><div class="note"></div></div><div class="look" hidden></div>`; host.append(el);
  let panel = null; if (demo || trial) { box.classList.add('demo'); host.classList.add('win'); box.querySelector(':scope > .mpanel')?.remove(); panel = document.createElement('div'); panel.className = 'mpanel'; if (trial) panel.style.animation = 'none'; panel.innerHTML = `<h3>${info.name}</h3><div class="beat"></div><div class="dots"></div><div class="rdy"></div>`; box.append(panel); }
  const pins = [...el.querySelector('.pins').children], tops = [...el.querySelectorAll('.top .cat')], clock = el.querySelector('.top b'), noteEl = el.querySelector('.note'), ring = el.querySelector('.look'); const label = tops.map((e) => e.innerHTML), nums = []; let was = '', beat = '', readyK = '', tips = [], tipOn = null;
  const once = (key, f) => { if (was !== key) { was = key; f(); } }, canvas = () => host.querySelector('canvas');
  /** 아래에 나란히 선 초상화와 준비 표시. 있던 것을 이어 씀(연습이 다시 시작돼도 안 깜빡이게) */
  function crewView() {
    const C = team.crew?.(); if (!C) return false; let e = box.querySelector(':scope > .mready'); if (!e) { e = document.createElement('div'); e.className = 'mready'; e.innerHTML = C.map((c) => `<div style="--c:${c.color}">${c.mug ? `<img alt="" src="${c.mug}">` : face(0, c.color)}<b>준비</b><u></u></div>`).join(''); box.append(e); }
    C.forEach((c, i) => { const d = e.children[i], k = `${c.ready}|${c.off}|${c.sub}`; if (d.dataset.k === k) return; d.dataset.k = k; d.className = `${c.ready ? 'on' : ''}${c.off ? ' off' : ''}`; d.querySelector('u').innerHTML = `<span>${mix(c.who)}</span>${c.sub ? `<small>${mix(c.sub)}</small>` : ''}`; d.setAttribute('aria-label', `${c.who}${c.ready ? ' 준비함' : ''}`); }); return true;
  }
  function demoView(scene) {
    const at = scene?.at, [n, all] = (team.dots || team.ready)(), b = scene ? scene.s : 'all', k = `${n}/${all}`;
    ring.hidden = !at; const cv = canvas(); if (at) { ring.style.left = `${(at[0] * 100).toFixed(1)}%`; ring.style.top = `${(at[1] * 100).toFixed(1)}%`; if (cv && zoom !== 1 && !cv.dataset.z) { cv.dataset.z = 1; cv.style.transformOrigin = `${(at[0] * 100).toFixed(1)}% ${(at[1] * 100).toFixed(1)}%`; cv.style.transform = `scale(${zoom})`; } } else if (cv?.dataset.z) { delete cv.dataset.z; cv.style.transform = ''; }
    if (b !== beat) { beat = b; panel.querySelector('.beat').innerHTML = scene ? `<span>${mix(scene.s)}</span>` : `<ul>${[info.goal, ...info.how].filter(Boolean).map((s) => `<li>${mix(s)}</li>`).join('')}</ul>`; panel.querySelector('.dots').innerHTML = scene ? Array.from({ length: scene.n }, (_, i) => `<i class="${i === scene.i ? 'on' : ''}"></i>`).join('') : ''; }
    if (crewView()) return; if (k !== readyK) { readyK = k; panel.querySelector('.rdy').innerHTML = Array.from({ length: all }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join(''); panel.querySelector('.rdy').setAttribute('aria-label', `준비 ${n} / ${all}`); }
  }
  const nextTip = () => { tipOn?.remove(); tipOn = null; const q = tips.shift(); if (!q || !el.isConnected) return; tipOn = document.createElement('div'); tipOn.className = 'tip'; if (q[2]) tipOn.style.setProperty('--t', q[2]); tipOn.style.animationDuration = `${3.2 / team.speed}s`; tipOn.innerHTML = `<span>${icon(q[0])}</span><div>${mix(q[1])}</div>`; el.append(tipOn); setTimeout(nextTip, 3200 / team.speed); };
  return {
    /** 처음 나오는 것을 그림과 짧은 글로(겹치면 차례로). color = 그림 바탕색 */
    tip(name, text, color) { if (demo) return; tips.push([name, text, color]); if (!tipOn) nextTip(); },
    /** 단독 시험 때만 나오던 글. 여러 명이 할 때는 글을 띄우지 않음 */
    pop() {},
    /** 꼭 알아야 하는 일은 그림으로 잠깐 */
    flash(name) { if (demo) return; el.querySelector('.flash')?.remove(); const f = document.createElement('div'); f.className = 'flash'; f.innerHTML = icon(name); el.append(f); setTimeout(() => f.remove(), 1500); },
    /** 같은 화면에서 시연 → 진짜 판으로 넘어갈 때 */
    start() { demo = false; ring.hidden = true; closeDemo(box); host.classList.remove('win'); const cv = canvas(); if (cv) { delete cv.dataset.z; cv.style.transform = ''; } was = ''; dispatchEvent(new Event('resize')); },
    draw({ phase, scene, t, left, note = '', count, players, holder, ranking, at: pos }) {
      if (phase === 'demo') { demoView(scene); return; } if (trial) { if (beat !== 'try') { beat = 'try'; panel.querySelector('.beat').innerHTML = `<ul>${[info.goal, ...info.how].filter(Boolean).map((s) => `<li>${mix(s)}</li>`).join('')}</ul>`; panel.querySelector('.dots').innerHTML = ''; panel.querySelector('.rdy').outerHTML = '<p class="rdy">연습이에요. 휴대폰에서 준비를 누르면 시작해요</p>'; } crewView(); }
      const W = el.clientWidth, H = el.clientHeight, sec = left == null ? '' : Math.max(0, Math.ceil(left)); if (clock.dataset.s !== `${sec}`) { clock.dataset.s = `${sec}`; clock.innerHTML = sec === '' ? '' : mix(sec); clock.classList.toggle('hot', sec !== '' && sec <= 10); } if (noteEl.dataset.n !== note) { noteEl.dataset.n = note; noteEl.innerHTML = note; }
      players?.forEach((p, i) => { if (names) tops[i].className = `cat${p.alive ? '' : ' out'}${holder === p.kind ? ' has' : ''}`; if (names && p.num != null && nums[i] !== p.num) { const q = tops[i]; q.innerHTML = `${label[i]}<em>${icon(info.unit || 'bell')}<u>${mix(p.num)}</u></em>`; if (nums[i] != null) q.animate([{ scale: 1 }, { scale: 1.3, offset: 0.3 }, { scale: 0.95, offset: 0.65 }, { scale: 1 }], 480); nums[i] = p.num; } if (!PIN) return; const v = pos(p); pins[i].style.transform = `translate(${((v.x * 0.5 + 0.5) * W).toFixed(1)}px, ${((0.5 - v.y * 0.5) * H).toFixed(1)}px) translate(-50%, -100%)`; pins[i].style.opacity = p.hidden || L[p.kind].slot == null ? 0 : p.alive ? 1 : 0.6; });
      if (phase === 'count') once(`n${count}`, () => (count ? bigText(el, String(count), { size: 17, ms: 620 / team.speed }) : bigText(el, '시작', { size: 15, ms: 600 / team.speed })));
      else if (phase === 'end' && trial) once('end', () => { team.result(ranking); bigText(el, '한 번 더', { size: 18, ms: 1500 / team.speed }); });
      else if (phase === 'end') once('end', () => {
        tips = []; tipOn?.remove(); const R = team.result(ranking), got = info.teams ? {} : Object.fromEntries((players || []).filter((p) => p.num != null).map((p) => [p.kind, p.num])), scored = Object.keys(got).length > 0;      // got = 모은 개수나 점수: 등수 옆에 bigText(el, '끝', { size: 24, ms: 1000 / team.speed }); sfx('drum', { d: 0.75 / team.speed }); duck(6 / team.speed);
        setTimeout(() => { if (!el.isConnected) return; sfx('fanfare'); bigText(el, R.big, { size: Math.min(11, 74 / R.big.length), ms: 0, low: true }); const c = document.createElement('div'); c.className = `card end${scored ? ' scored' : ''}`; el.classList.add('fin'); c.innerHTML = R.rows.map((r, i) => `<div class="row${i ? '' : ' first'}" style="--c:${r.color};--n:${R.rows.length - 1 - i}"><b>${mix(r.label)}</b><i>${r.mug ? `<img alt="" src="${r.mug}">` : face(0, r.color)}</i><span>${mix(r.who)}</span>${scored ? `<span class="got">${got[r.k] == null ? '' : `${icon(info.unit || 'bell')}${mix(got[r.k])}`}</span>` : ''}<span class="hp">${HEARTS}${mix(r.stam)}</span></div>`).join(''); el.append(c); }, 2600 / team.speed);      // 끝 → 북소리 → 등수
      });
    },
  };
}
export { icon, row };
