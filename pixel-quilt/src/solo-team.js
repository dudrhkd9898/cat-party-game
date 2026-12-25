// 단독 페이지(boat-game.html 등, ?watch=1 바로 보기)도 말판에서 할 때와 같은 화면으로 보이게(2026-12-24 사용자: 게임 중에 UI 가 예전 그대로인 것 수정).
// 휴대폰이 없는 team: 모두 컴퓨터가 움직이고(내가 고른 고양이만 아래 조작판으로), 화면·큰 글자·결과는 board-mini.js 가 주는 team 과 같음
import { verdict } from './board-mini.js';
import { INFO } from './mini-hud.js';
import { music } from './sfx.js';
import { CATS } from './title-cats.js';
const NAME = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' }, COLOR = { cheese: '#ef9a3d', mack: '#6f86b5', berry: '#e8709a', tux: '#4b4a5e' }; for (const [k, n, c] of CATS) { NAME[k] ??= n; COLOR[k] ??= c; }      // ?cat=half 면 새 고양이 여덟
const CSS = `
@font-face { font-family: 'Jua'; src: url('./fonts/Jua.woff2') format('woff2'); font-display: block; }
@font-face { font-family: 'Kedu'; src: url('./fonts/KerisKeduB.woff2') format('woff2'); font-display: block; }
:root { --cream: #fff4da; --ink: #5a3427; }
#view { container-type: size; }
body.watch { background: #2a2348; } body.watch #pad { display: none; } body.watch #view { flex: none; margin: auto; width: min(100vw, 177.78vh); aspect-ratio: 16 / 9; }`;
document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
/** 바로 보기면 화면 가득(TV 와 같은 16:9), 내가 하면 아래에 조작판 */
export const watching = (on) => { document.body.classList.toggle('watch', on); dispatchEvent(new Event('resize')); };
/** game = INFO 의 이름, kinds = 고양이 넷(앞에서부터 1P~4P), teams = 2대2, king = 왕 사냥의 왕 */
export function soloTeam(game, { kinds, teams = null, king = null }) {
  const look = Object.fromEntries(kinds.map((k, i) => [k, { kind: k, name: NAME[k], color: COLOR[k], slot: i }])), who = (k) => `${look[k].slot + 1}P ${look[k].name}`, none = () => {}; let result = null; music(INFO[game].song || null);
  const DEMO = new URLSearchParams(location.search).has('demo');      // ?watch=1&demo=1 = 말판에서 처음 나올 때의 시연부터
  return { game, look, teams, king, who, speed: 1, demo: DEMO ? 90 : 0, scenes: DEMO, stop: false, ready: () => (DEMO ? [0, 1] : [0, 0]), open: none, begin: () => ({}), read: () => null, button: none, own: none, calibrate: none, live: () => false, map: none, sync: none, buzz: none, result: (r) => (result ||= verdict({ info: INFO[game], team: !!teams, teams, king, look, human: () => true, who }, r)) };
}
