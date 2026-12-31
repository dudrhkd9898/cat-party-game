// 시작: 불러오기 → (TV) 네모 그림을 보여 주고 패드를 기다림 / (패드) 고양이 고르기 → 다 같이 이야기. 메뉴와 선생님 기록도 여기
import { G, setup, run, get, shot, frame, view, quality, graphics } from './stage.js'; import { catLite } from './look.js';
import { henReady, kingReady, loadHalf, KIND } from './actors.js';
import { dogReady } from './dog.js';
import { bearReady } from './bear.js';
import { chickReady } from './chick.js';
import { loadSound, tongue, sfx, music, option, voice, hush, wake, soundOn, solo as onlyMe } from './sound.js';
import { S, save, note } from './store.js';
import { el, talkState } from './talk.js';
import { inkCanvas } from './write.js';
import { inkOut, onNote } from './store.js';
import { load as loadVault, local, mirrorNow, canon, add, V, progress, watch as onVault, coinsOf, setting } from './vault.js';
import { login, kid, nick, logout } from './who.js';
import { mode, doing } from './ease.js';
import { run as LV, levelOf, subject, env as lvEnv } from './level.js';
import { BOOK, problem, story as tome } from './book.js';
import { arrive, me, X, on, peers, others, linked, online, lead, relead, beat, status, cast, ROOM, tab, SOLO } from './net.js';
import { FREE, prepare, start as openDoor, enter as goIn, glance, may, inside, keeper, invite, mode as doorMode } from './gate.js'; import { porch, tvPin, lost as stranger, oldLink } from './porch.js'; import { callers, gateKeys, twice } from './calls.js';
import { dressTeam, trail } from './dress.js';
import { emoButton } from './emote.js';
import { album, coin } from './room.js';
import { golds, stamps, paw } from './stamp.js';
import { TV, tvOn, my, mark, SHAPE, kids, live, present, watchCard, call } from './co.js';
import { guide } from './guide.js';
import { endKey } from './bye.js'; import { shutCamp, shutSolo, doorCamp, campOut, campKey, soloKey } from './door.js'; import { shout } from './news.js';
import { gfxRows, gfxOf, GFX, KEY } from './gfx.js';
import { loadFine } from './fine.js';
import { millAt } from './mill.js';
import { onEnd, over, depart } from './over.js';
import { vacate, stand, kicked, obey, left } from './seat.js';
import { onLeave, askOut } from './quit.js'; import { news } from './news.js'; import { jo } from './ko.js';
/** 챕터: 표 X 의 'ch' 에 적힌 것(없으면 1). 불러온 뒤 다른 챕터로 바뀌면 화면을 새로 엶 */
const LOAD = [null, () => import('./story.js'), () => Promise.all([import('./story2.js'), import('./glade.js')]).then(([a, b]) => ({ ...a, place: b.GLADE })), ...Array.from({ length: 13 }, (_, i) => () => import(`./ch${i + 3}.js`).then((m) => m.default)), () => import('./play.js').then((m) => m.default)];
lvEnv.kid = kid; lvEnv.scene = () => SCENES?.[S.step]?.[0] || '';
let ready_ = null, CH = 1, opening, arrange, play, SCENES, fade, seatCat, setAgain; 
const $ = (i) => document.getElementById(i), Q = new URLSearchParams(location.search), now = () => performance.now();
/** 지금 챕터. 아직 표를 못 받은 패드는 네모 그림의 주소(&c=)에 적힌 것을 믿음 */
const chapterNow = () => (tome(X.get('ch')) ? X.get('ch') : !SOLO && tome(+Q.get('c')) ? +Q.get('c') : 1);
const CATS = ['삼색이', '까망이', '회색이', '크림이', '하양이', '모래', '턱시도'];
/** 이 기기가 TV 인지 패드인지: 네모 그림(?r=)으로 들어오면 패드, 그냥 열면 TV */
const ROLE = Q.has('tv') ? 'tv' : Q.has('r') || Q.has('pad') || Q.has('fps') ? 'pad' : 'tv';

// ───────── 불러오기 ─────────
let had = 0; const NEED = 8, step = (p) => p.then((v) => { had++; $('loadBar').firstElementChild.style.width = Math.min(100, had / NEED * 100) + '%'; return v; });
function fail(e) { console.error(e); const q = $('loadErr'); $('load').classList.remove('off'); $('load').hidden = false; q.hidden = false; q.textContent = /webgl/i.test(String(e)) ? '이 기기에서는 3D 그림을 그릴 수 없어요. 다른 패드나 컴퓨터로 열어 주세요.' : '불러오다가 멈췄어요. 인터넷을 확인하고 화면을 새로 열어 주세요.'; }
async function boot() {
  document.body.classList.add(ROLE); if (Q.has('quick')) talkState.quick = true; await arrive(ROLE); await local();
  /* 들어오는 문(gate.js): 어느 반의 어떤 기기인지 정하고, 선생님이 허락하거나 문을 열어 두어야 그다음으로 */
  const how = await prepare(); if (how === 'lost') { stranger(); return; } if (how === 'old') { oldLink(); return; } if (how === 'pad') { window.__go = 1; location.replace(`${location.pathname}?r=${ROOM}${Q.has('b') ? '&b=' + encodeURIComponent(Q.get('b')) : ''}`); return; } if (how === 'pin') await tvPin(); await openDoor(); if (!FREE) { await glance(); if (!may()) await porch(); } await goIn(); callers($('calls'), () => { try { sfx('bell-pick', { own: true }); } catch { /* 아직 소리를 못 불러옴 */ } }, () => TV() || !others().some((p) => p.role === 'tv' || p.role === 'sir')); /* TV 없이 할 때는 선생님 패드에 뜸 */ setInterval(guard, 700); await loadVault(); if (SOLO && canon(SOLO) !== SOLO) { tab.set('nb-kid', canon(SOLO)); (window.__go = 1, location.reload()); return; } if (Q.has('ch') && !tab.get('nb-ch')) { tab.set('nb-ch', '1'); if (chapterNow() !== +Q.get('ch')) X.fresh([...X.dump().filter(([k]) => /^slot\d$/.test(k)), ['at', 0], ['ch', +Q.get('ch')]]); } if (SOLO && shutSolo()) { tab.set('nb-solo', ''); tab.set('nb-back', '0'); (window.__go = 1, location.reload()); return; } if (ROLE === 'tv' && shutCamp()) campOut(); { const [n, t] = (tab.get('nb-to') || '').split('|').map(Number); tab.set('nb-to', ''); if (!SOLO && ROLE !== 'tv' && tome(n) && Date.now() - t < 15000 && n !== chapterNow()) X.set('ch', n); } CH = chapterNow(); { const m = CH === 16 ? [-3.1, -2.1] : CH === 11 ? [2.72, -.72] : CH === 13 ? [-2.62, .42] : CH > 3 && CH < 7 ? [.62, .66] : null; if (m) millAt(...m); } const M = await LOAD[CH](); ({ opening, arrange, play, SCENES, fade, seatCat, setAgain } = M); ready_ = M.ready; mend(); setAgain(() => jump(SCENES.length - 1), (n) => { if (n === 16 && shutCamp()) { if (!TV()) return; doorCamp(true); } mark_(n); toChapter(n); }); if (tab.get('nb-step')) { const i = SCENES.findIndex((q) => q[0] === tab.get('nb-step')); tab.set('nb-step', ''); if (i >= 0) X.fresh(keep(i)); } if (Q.has('step') && !tab.get('nb-jumped')) { tab.set('nb-jumped', '1'); X.fresh(keep(SCENES.findIndex((q) => q[0] === Q.get('step')))); }      // 시험용: 그 장면부터
  get('data/cat-lite.json').then(catLite).catch(() => {});      // 고양이 그림자용 가벼운 모양(없어도 됨)
  await Promise.all([loadFine('fine_guard'), henReady(), chickReady(), CH >= 11 && CH <= 15 && kingReady(), [5, 6, 14, 15].includes(CH) && dogReady(), [2, 3, 14, 15].includes(CH) && bearReady(), CH === 16 && import('./tent.js').then((m) => m.fineReady()), CH === 16 && import('./isles.js').then((m) => m.ready()), step(document.fonts.load('40px Jua', '냥').catch(() => {})), step(setup(M.place)), step(loadSound(get, BOOK[CH] ? CH : 1, setting('tongue'))), ...['orange', 'manul', ...kids().map((s) => KIND[X.get('slot' + s).cat])].map((k) => step(loadHalf([k])))]); had = NEED - 1; await M.before?.();
  const ch = opening(); G.late = late; shot(M.place ? { x: .4, y: .7, h: .75, w: 9.4, pit: 20 } : { x: .5, y: .15, h: .75, w: 8.4, pit: 19 }, { now: true }); $('loadBar').firstElementChild.style.width = '100%'; run(); awake(); await new Promise((r) => setTimeout(r, 60)); $('load').classList.add('off'); setTimeout(() => { $('load').hidden = true; }, 500); $('fade').classList.add('off'); music('title');
  onEnd(() => (TV() ? null : kid()), () => kids().map((s) => X.get('slot' + s)?.kid).filter(Boolean)); graphics(gfxOf(TV() ? 'tv' : 'pad')); onVault((type) => { graphics(gfxOf(TV() ? 'tv' : 'pad')); $('hGfx').firstChild?.draw(); tongue(setting('tongue')); if (type === 'set' || type === 'file') doors(); if (type !== 'join' || TV()) return; /* 선생님이 별명을 합쳤으면 바로 그 아이가 됨 */ if (SOLO) { if (canon(SOLO) !== SOLO) { tab.set('nb-kid', canon(SOLO)); (window.__go = 1, location.reload()); } return; } const s = my(), o = s >= 0 ? X.get('slot' + s) : null; if (o?.kid && o.kid !== canon(o.kid)) { tab.set('nb-kid', canon(o.kid)); X.set('slot' + s, { ...o, kid: canon(o.kid) }); setTimeout(dressTeam, 200); } }); G.onStep = stepped; if ((X.get('at') ?? 0) > 0 && !progress(CH) && TV()) stepped(X.get('at')); X.watch((k) => { if (/^slot\d$/.test(k)) seatCat(+k[4]).catch(() => {}); if (k === 'ch') turnPage(); }); turnPage(); on('epoch', () => { if (over() || X.get('bye')) return; if (X.get('lob')) { tab.set('nb-back', '0'); if (G.playing) { setTimeout(() => (window.__go = 1, location.reload()), 160); return; } } if (turnPage() || !G.playing) return; tab.set('nb-back', '1'); setTimeout(() => (window.__go = 1, location.reload()), 160); }); on('pause', (o) => { pause(o.v); }); setInterval(() => { if (!TV() && G.playing && others().some((p) => p.role === 'sir')) cast({ k: 'do', s: my(), d: doing() || {} }); }, 3000); setInterval(pulse, 500); lobby(ch);
}
/** 다른 챕터가 골라졌으면 새로 엶 */
/** 새로 열린 뒤: 캠핑장과 혼자 하기는 바로 시작('1'), 이야기는 모이는 화면에서 선생님이 누를 때까지 기다림('2') */
const mark_ = (n) => tab.set('nb-back', SOLO || n === 16 ? '1' : '2');
/** 화면이 곧 새로 열리는지. 새로 열리기까지의 짧은 사이에 옛 화면이 이야기를 시작하면 'nb-back'을 지워 버려서, 새로 열린 뒤에 첫 화면에 멈춰 있던 일이 있었음(느린 기기일수록 잘 생김. 2026-12-31 에 고침) */
const going = () => turning || !!window.__go;
let turning = false; function turnPage() {
  if (turning || chapterNow() === CH) return turning; turning = true; if (G.playing && !X.get('lob')) mark_(chapterNow()); $('fade').classList.remove('off');
  /* 새 표가 막 비워진 사이에 챕터가 1로 보였던 것이면 그만둠. 갈 챕터는 이 창에도 적어 두어(nb-to), 저장을 못 쓰는 기기도 그 챕터로 열림. 25초 안에 네 번 넘게 새로 열렸으면 천천히 */
  const T = (tab.get('nb-turns') || '').split(',').map(Number).filter((t) => Date.now() - t < 25000); setTimeout(() => { if (chapterNow() === CH && !G.playing) { turning = false; $('fade').classList.add('off'); return; } tab.set('nb-turns', [...T, Date.now()].join()); tab.set('nb-to', chapterNow() + '|' + Date.now()); X.keep(); window.__go = 1; location.reload(); }, T.length > 3 ? 7000 : 320); return true;
}
/** 선생님이 닫은 문을 지킴: 캠핑장에 있으면 잠깐 알리고 나오고(다 함께일 때는 TV 가, TV 가 없으면 앞장이 모두를 옮김), 혼자 하기가 닫히면 다 함께 하는 곳으로 */
let leaving = false; function doors() {
  if (leaving || over()) return; const go = (big, small, f) => { leaving = true; G.hold = true; hush(); sfx('turn', { own: true }); shout(big, small, 3.4).then(() => { if (!over()) f(); }); };
  if (SOLO && shutSolo()) return go('혼자 하기 문을 닫았어요', '하던 곳까지 저장했어요', () => goSolo(false)); if (CH !== 16 || !shutCamp() || (!G.playing && !TV())) return;
  go('캠핑장 문을 닫아요!', SOLO ? '하던 곳까지 저장했어요' : '다음에 또 만나요', () => { if (!shutCamp()) { leaving = false; G.hold = false; return; } if (SOLO) { tab.set('nb-back', '0'); toLobby(); } else if (TV() || (!tvOn() && lead())) campOut(); else setTimeout(campOut, 5000); /* 옮겨 줄 기기가 잠들었으면 내가 */ });
}
/** 놀던 사이에 문이 닫혔거나 이 기기의 허락이 없어졌으면, 알리고 문 앞으로 나감. 하던 곳은 저장됨 */
let bad = 0; function guard() {
  if (!over() && !SOLO && kicked()) { obey(); X.keep(); depart(kid()); return; }
  if (leaving || over() || inside()) { bad = 0; return; } if (++bad < (doorMode() === 'shut' ? 3 : 6)) return; /* 문의 모습이 잠깐 엇갈린 것이면 그사이 바로잡힘 */ const out = () => { X.keep(); mirrorNow(); window.__go = 1; location.reload(); }; if (!$('load').hidden) { out(); return; }
  leaving = true; G.hold = true; hush(); try { sfx('turn', { own: true }); } catch { /* 소리 없음 */ } shout(doorMode() === 'shut' ? '문을 닫았어요!' : '이제 나갈 시간이에요', '하던 곳까지 저장했어요', 3.4).then(() => { if (over()) return; if (inside()) { leaving = false; G.hold = false; return; } out(); });
}
let shown = null;
/** 화면 위에 띄우는 것들을 세계의 자리에 맞춤 */
function late() {
  watchCard(); if (G.on !== shown) document.body.classList.toggle('play', shown = G.on || !!G.carry);
}
/** 1초에 두 번: 음악은 한 기기에서만, 이야기에서 너무 뒤처졌으면 다시 들어옴, 끊긴 것을 알림 */
let lost = 0, metAt = -1e9; function pulse() {
  const alone = !tvOn(); onlyMe(TV() || (alone && (G.playing ? lead() : my() === 0))); if (!G.playing) return; if ((X.get('at') ?? 0) > S.step + 1) { (window.__go = 1, location.reload()); return; } S.secs += .5; if (Math.round(S.secs * 2) % 40 === 0) save();
  const met = others().some((p) => p.role !== 'sir'); if (met) metAt = now(); /* 아무도 안 보이면 알림. 인터넷은 되는데 1분이 넘도록 안 보이면 친구들이 정말 나간 것으로 봄 */ const cut = !SOLO && doorMode() !== 'shut' && !met && kids().length > (TV() ? 0 : 1) && (!status().up || now() - metAt < 60000); lost = cut ? lost + 1 : 0; const L_ = $('lost'); L_.hidden = lost < 8; if (lost === 8) { const b = el('button', '', '새로 열기'); b.onclick = () => { tab.set('nb-back', '1'); window.__go = 1; location.reload(); }; L_.replaceChildren(el('span', '', TV() ? '패드와 끊겼어요. 다시 잇는 중이에요.' : '친구들과 끊겼어요. 다시 잇는 중이에요.'), b); }
  if (TV()) { $('sndOn').hidden = soundOn(); const L = kids().map((s) => mark(s, present(s) ? 'on' : 'offline')).join(''), b = $('here'); if (b.dataset.v !== L) { b.dataset.v = L; b.innerHTML = L; } b.hidden = false; }
}

// ───────── 새 판 ─────────
/** 모이는 화면에서 기다리는 동안 사이트에 새 판이 올라왔으면 저절로 새로 엶(1분에 한 번 살핌). 20초 안에 만졌거나 별명을 쓰는 중이면 미룸. 놀이 중에는 챕터가 바뀔 때 새 판이 됨 */
const MARK = import.meta.url.match(/\/v\/(\w+)\//)?.[1] || Q.get('mark'); let looked = now(), touched = now(); for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { touched = now(); }, true);
async function renew() {
  const idle = () => !G.playing && !turning && !document.hidden && now() - touched > 20000 && (TV() || (kid() && $('who').hidden)); if (!MARK || !idle() || now() - looked < 60000) return; looked = now();
  try { const v = (await (await fetch(location.pathname, { cache: 'no-store' })).text()).match(/src="v\/(\w+)\/js\/main\.js"/)?.[1]; if (!v || v === MARK || tab.get('nb-new') === v || !idle()) return; tab.set('nb-new', v); if (TV() && $('hOpen').hidden) tab.set('nb-back', '2'); turning = true; $('fade').classList.remove('off'); setTimeout(() => (window.__go = 1, location.reload()), 320); } catch { /* 인터넷이 끊긴 동안 */ }
}

// ───────── 모이는 곳 ─────────
async function lobby(ch) {
  if (SOLO) { soloHome(ch); return; }
  let t = 0; const wave = (dt) => { t += dt; if (t > 5) { t = 0; ch.clip = ch.clip ? null : ['Dance_Loop']; if (ch.clip) t = 3; } }; G.every.push(wave); const leave = () => { const i = G.every.indexOf(wave); if (i >= 0) G.every.splice(i, 1); ch.clip = null; };
  guide(null); const t0 = now(), b = setInterval(() => { if (G.playing) { clearInterval(b); return; } if (going()) return; seeTv(); renew(); if (back() && !playing() && now() - t0 > 700 && (TV() || (!shutCamp() && !tvHere() && now() - t0 > 2500))) X.set('~on', Date.now()); }, 300);
  if (TV()) tvLobby(leave); else { await login(); padLobby(leave); }
}
/** 다시 시작할 때 이어 쓸 것: 자리와 아이들의 글씨 */
function keep(at, words = true) { return [...X.dump().filter(([k]) => /^(slot\d|ch|was\d+)$/.test(k) || (words && k.startsWith('ink'))), ['at', at]]; }
/** 챕터를 바꿈. 하던 챕터가 어디까지였는지 적어 두었다가, 돌아오면 거기서 이어짐 */
function toChapter(n, from = null) { const o = Object.fromEntries(X.dump().filter(([k]) => /^(slot|was)\d+$/.test(k))); if (BOOK[CH]) o['was' + CH] = X.get('at') ?? 0; const at = from ?? (G.playing ? 0 : Math.min(o['was' + n] ?? 0, 99)); delete o['was' + n]; X.fresh([...Object.entries(o), ['ch', n], ['at', at]]); }
/** 챕터를 고쳐서 장면의 차례가 바뀌었으면, 하던 장면의 이름으로 자리를 다시 찾음 */
const sign = () => SCENES.map((q) => q[0]).join(); function mend() { const [h, n] = (X.get('atn') || '').split('|'); if (!n || h === sign()) return; const i = SCENES.findIndex((q) => q[0] === n); if (i >= 0 && i !== (X.get('at') ?? 0)) X.set('at', i); }
/** 장면이 바뀔 때마다 지워지지 않는 저장에 적음(앞장만). 끝 장면에 닿으면 다 한 것 */
const soloKid = () => SOLO || null;
/** 하던 것을 그만두고 고르는 화면으로(하던 곳은 남음) */
const toLobby = () => X.fresh([...keep(X.get('at') ?? 0), ['lob', Date.now()]]);
/** 혼자 하기로 들어가기, 나오기 */
/** 패드는 늘 전체 화면으로: 화면을 누를 때마다 풀려 있으면 다시 함(새로 열리면 풀리므로). 끝내기 화면에서는 하지 않음 */
const full = () => { if (TV() || Q.has('quick') || document.fullscreenElement || over() || !matchMedia('(pointer: coarse)').matches) return; document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); }; for (const e of ['click', 'touchend']) addEventListener(e, full, true);
/** 실수로 나가지 않게: 뒤로 가기(옆을 밀기)는 이 화면에 머물게 하고, 그래도 닫히려 하면 한 번 더 물음. 우리가 새로 여는 것(window.__go)은 막지 않음 */
let held_ = 0; 
const trap = () => { if (TV() || Q.has('quick') || held_ > 12) return; held_++; try { history.pushState({ nb: held_ }, ''); } catch { /* 괜찮음 */ } };
addEventListener('popstate', () => { if (TV() || over()) return; held_ = Math.max(0, held_ - 1); trap(); full(); }); for (const e of ['click', 'touchend']) addEventListener(e, () => { if (held_ < 3) trap(); }, true);
addEventListener('beforeunload', (e) => { if (window.__go || TV() || !G.playing || over() || Q.has('quick')) return; e.preventDefault(); e.returnValue = ''; });
/** 화면이 저절로 꺼지지 않게. 다른 앱에 다녀오면 풀리므로, 돌아올 때마다 다시 함 */
const awake = () => { if (!document.hidden) navigator.wakeLock?.request('screen').catch(() => {}); }; document.addEventListener('visibilitychange', awake);
const goSolo = (v) => { if (!v) tab.set('nb-rest', ''); tab.set('nb-solo', v ? '1' : ''); tab.set('nb-back', '0'); $('fade').classList.remove('off'); setTimeout(() => (window.__go = 1, location.reload()), 250); };
/** 나가기. 혼자 할 때는 하던 곳을 저장하고 첫 화면으로. 함께 할 때는 이 패드만 새로 열려서 쉼: 놀이 중이 아니게 되므로(me.up) 그 아이 몫은 치즈가 대신하고, 첫 화면의 '다시 들어가기'로 돌아옴
 *  쉬는 중은 그 이야기가 돌아가는 동안만(nb-rest = 이야기 번호). 모두 끝나거나 다른 곳으로 가면 풀려서 친구들과 함께 감 */
const rest_ = () => { cast({ k: 'out', s: my() }); G.hold = true; hush(); tab.set('nb-rest', String(CH)); tab.set('nb-back', '0'); X.keep(); mirrorNow(); $('fade').classList.remove('off'); setTimeout(() => (window.__go = 1, location.reload()), 320); };
const outCard = () => ({ ok: () => G.playing && !TV() && CH !== 16 && !over(), h: CH === 16 ? '캠핑장에서 나갈까요?' : '이야기에서 나갈까요?', p: SOLO ? '하던 곳까지 저장해 둬요. 다음에 이어서 할 수 있어요.' : CH === 16 ? '언제든 다시 들어올 수 있어요.' : '친구들은 계속 하고, 내 일은 치즈가 대신해요. 언제든 다시 들어올 수 있어요.', f: () => { if (SOLO) { tab.set('nb-back', '0'); toLobby(); } else rest_(); } });
const resting = () => tab.get('nb-rest') === String(CH);
on('out', (o) => { if (!G.playing || (!TV() && tvOn())) return; const n = V.kids[X.get('slot' + o.s)?.kid]?.nick; if (n) news([mark(o.s), `${jo(n, '이', '가')} 잠깐 나갔어요. ${CH === 16 ? '' : '치즈가 대신해요!'}`]); });
/** 도장을 눌러 그 문제부터 다시(혼자 하기) */
const again = (n, st) => { tab.set('nb-back', '1'); tab.set('nb-step', st); if (n === CH) { X.fresh(keep(0)); setTimeout(() => (window.__go = 1, location.reload()), 200); } else toChapter(n, 0); };
function stepped(i) { if (!lead() && G.playing) return; const who = [0, 1, 2].map((s) => X.get('slot' + s)?.kid).filter(Boolean), s = SCENES[i]?.[0]; if (s) X.set('atn', sign() + '|' + s); if (s) add('at', { ch: CH, s, i, all: SCENES.length, who, ...(s === 'end' || s === 'free' ? { done: 1 } : {}), ...(soloKid() ? { solo: 1 } : {}) }); }
/** 문제를 풀 때마다: 누가 무엇을 어떻게 했는지 남기고, 맞히면 코인 */
onNote((o) => { const k = kid(); if (!k || TV() || o.kind === '시작') return; const { S: ink, t, ...e } = o, st = SCENES?.[S.step]?.[0] || ''; if (ink?.length && o.kind !== '획순') e.s = inkOut(ink); add('note', { k, ch: CH, st, ...(mode.easy ? { e: 1 } : {}), ...(LV.on && !mode.easy ? { l: LV.force ?? levelOf(k, subject(e.sk || LV.sk)), ...(LV.force === 0 && levelOf(k, subject(e.sk || LV.sk)) > 0 ? { f: 1 } : {}) } : {}), ...e }); if (o.ok === true && G.playing && problem(CH, st) && !/획순|도움|열 개 묶기|자유/.test(o.kind)) { if (BOOK[CH]) add('coin', { k, u: `${CH}.${st}.${o.q || ''}${o.kind}.${o.target ?? o.read ?? ''}`, v: 1 }); else { const d = new Date(), p = `p.${d.getMonth() + 1}-${d.getDate()}.`, n = Object.keys(V.coins[k] || {}).filter((u) => u.startsWith(p)).length, most = perDay(); if (n < most) add('coin', { k, u: p + n, v: 1 }); /* 다 모았으면 코인 옆에 알려 줌(문제를 맞힐 때마다) */ if (n + 1 >= most) setTimeout(() => fullUp(most), n < most ? 2200 : 300); } } if (o.kind === '쓰기' && o.ok && /^[가-힣]+$/.test(o.read || '')) add('word', { k, w: o.read, ...(e.s ? { ink: e.s } : {}) }); void t; });
/** 하던 도중에 장면을 고르거나 다시 시작해서 새로 열린 것인지 */
const playing = () => X.has('~on'), back = () => tab.get('nb-back') === '1';
/** 이 방에 TV 가 있는지. 한 번 보았으면 잠깐 안 보여도(새로 열리는 중) 있는 것으로 봄: 패드가 TV 보다 먼저 떠서 아이들이 시작해 버리지 않게 */
let tvAt = -1e9; const seeTv = () => { if (!TV() && others().some((p) => p.role === 'tv')) { tvAt = now(); tab.set('nb-tv', '1'); } }, tvHere = () => { seeTv(); return now() - tvAt < 45000 || (tab.get('nb-tv') === '1' && now() < 45000) || (!SOLO && now() < 9000); };
function tvLobby(leave) {
  for (const l of document.querySelectorAll('#hOpen svg, #hLogo')) { l.querySelector('.s').textContent = `냥봉섬 이야기 ${CH}`; l.querySelector('.b').textContent = tome(CH).title; l.setAttribute('aria-label', `냥봉섬 이야기 ${CH}, ${tome(CH).title}`); if (!BOOK[CH]) l.querySelector('.s').textContent = '냥봉섬'; }
  if (!X.has('ch')) X.set('ch', CH); bookButton($('hBook'));
  const box = $('host'), go = $('hGo'), fresh = $('hNew'), seats = $('hSeats'), url = `${location.origin}${location.pathname}?r=${ROOM}&c=${CH}${Q.has('b') ? '&b=' + encodeURIComponent(Q.get('b')) : ''}`; import('../lib/qrcode.mjs').then((m) => { const q = m.default(0, 'M'); q.addData(url); q.make(); $('hQr').innerHTML = q.createSvgTag({ cellSize: 8, margin: 2, scalable: true }); }); $('hUrl').textContent = url.replace(/^https?:\/\//, '').replace(/&b=.*/, ''); let open = !!navigator.userActivation?.hasBeenActive || back() || tab.get('nb-back') === '2' || Q.has('quick');
  /* TV를 새로 켰을 때는 전에 하던 이야기가 남아 있어도 저절로 시작하지 않고 첫 화면에 머무름. 하는 아이가 아무도 없으면 자리를 비우고 처음 모이는 곳으로 되돌림(하던 곳은 남음) */
  const born = Date.now(); let join_ = back() || Q.has('quick'), gone = 0; const held = () => !join_ && playing() && X.get('~on') < born, tidy = () => { if (!held() || !status().up || others().some((p) => p.role !== 'sir' && p.up)) { gone = 0; return; } gone ||= now(); if (now() - gone > 3500) { gone = 0; X.fresh([...keep(X.get('at') ?? 0).filter(([k]) => !/^slot/.test(k) || online(X.get(k)?.id)), ['lob', Date.now()]]); } };
  const start = async () => { clearInterval(tick); leave(); box.hidden = true; $('hOpen').hidden = true; await begin(); }, more = () => (X.get('at') ?? 0) > 0, ready = () => kids().filter((s) => online(X.get('slot' + s).id));
  $('hOpen').hidden = open; box.hidden = !open; $('hGfx').replaceChildren(gfxRows()); $('hGate').replaceChildren(el('b', '', '들어오는 문'), gateKeys()); $('hOpen').onclick = () => { wake(); open = true; $('hOpen').hidden = true; box.hidden = false; sfx('go'); setTimeout(() => { if (!G.playing) voice(more() ? 's3' : 's1'); }, 900); }; go.onclick = () => { sfx('go'); if (held()) { join_ = true; return; } X.set('~on', Date.now()); }; fresh.onclick = () => { if (fresh.dataset.s) X.fresh([...X.dump().filter(([k]) => /^(slot\d|ch|was\d+)$/.test(k)), ['at', 0]]); else { fresh.dataset.s = 1; fresh.textContent = '정말 처음부터 할까요?'; setTimeout(() => { delete fresh.dataset.s; }, 4000); } }; $('hPad').onclick = () => { window.__go = 1; location.href = url; }; $('hCamp').onclick = () => { sfx('go'); doorCamp(true); if (CH === 16) { join_ = true; X.set('~on', Date.now()); } else enterPlay(); }; $('hSir').onclick = () => { sfx('tap', { own: true }); sirLink(); }; $('hEnd').replaceChildren(endKey((t, f) => { const b = el('button', 'quiet', t); b.onclick = f; return b; })); $('hClear').onclick = () => { for (const s of [0, 1, 2]) { const o = X.get('slot' + s); if (o && !online(o.id)) X.set('slot' + s, null); } }; /* 지금 와 있는 아이의 자리는 그대로 */
  let arm = -1, armT = 0; seats.onclick = (e) => { const b = e.target.closest('.outb'); if (!b) return; const s = +b.dataset.s; sfx('tap', { own: true }); clearTimeout(armT); if (arm === s) { arm = -1; vacate(s); return; } arm = s; armT = setTimeout(() => { arm = -1; }, 5000); };
  let sig = ''; const tick = setInterval(() => {
    if (going()) return; tidy(); if (playing() && open && !held()) { start(); return; } const R = ready(), q = [0, 1, 2].map((s) => { const o = X.get('slot' + s), v = o?.cat ? (online(o.id) ? 'in' : 'off') : o ? 'come' : 'no'; return `<div class="seat ${v}">${o?.kid ? `<em class="nm">${V.kids[o.kid]?.nick || ''}</em>` : ''}${o?.cat ? `<img src="img/cat-${KIND[o.cat]}.webp" alt="${o.cat}">` : '<div class="blank"></div>'}${mark(s)}<b>${{ in: '준비 끝!', off: '기다리는 중', come: '고르는 중', no: '빈자리' }[v]}</b>${o ? `<button class="quiet outb" data-s="${s}">${arm === s ? '한 번 더 누르면 비워요' : '자리 비우기'}</button>` : ''}</div>`; }).join('') + `|${R.length}|${more()}|${alone_()}|${shutCamp()}`; if (q === sig) return; sig = q; seats.innerHTML = q.split('|')[0]; $('hCamp').hidden = CH === 16; $('hCamp').textContent = shutCamp() ? '캠핑장 열고 가기' : '캠핑장으로'; $('hCamp').disabled = go.disabled = !R.length; go.textContent = !R.length ? '패드를 기다려요' : more() ? '이어서 하기' : '출발!'; go.classList.toggle('hey', R.length === 3); $('hWhere').textContent = more() ? `지난번에 이어서: ${SCENES[X.get('at')]?.[1] || ''}` : ''; fresh.hidden = !more() || CH === 16; if (!fresh.dataset.s) fresh.textContent = '처음부터 하기'; $('hNote').textContent = alone_() || (R.length && R.length < 3 && BOOK[CH] ? `${R.length === 1 ? '한 명' : '두 명'}만 왔어요. 이대로 시작하면 빈자리는 치즈가 도와줘요.` : ''); $('hClear').hidden = !kids().some((s) => !online(X.get('slot' + s).id));
  }, 250);
}
/** 지금 이야기를 보여 주는 단추. 누르면 이야기 지도가 열림 */
/** 따로 혼자 하는 친구들 */
const alone_ = () => { const L = linked().filter((p) => p.role === 'solo' && p.kd).map((p) => V.kids[p.kd]?.nick).filter(Boolean); return L.length ? `${L.join(', ')} 친구는 지금 혼자 하고 있어요.` : ''; };
function bookButton(box) { const b = tome(CH), q = el('button'), i = new Image(); i.src = `img/${b.pic}.webp`; i.alt = ''; const t = el('span', '', ''); t.append(el('b', '', BOOK[CH] ? `${b.n}. ${b.title}` : b.title), el('small', '', '눌러서 다른 이야기 고르기')); q.append(i, t); q.onclick = () => { sfx('turn'); wake(); atlas(); }; box.replaceChildren(q); }
const day = (t) => { const d = new Date(t); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };
/** 이야기 지도: 열다섯 이야기와 어디까지 했는지. 고르면 이어서 하거나 처음부터 함 */
export function atlas() {
  const m = $('atlas'), box = m.firstElementChild, L = el('div', 'maps'), head = el('h2', '', soloKid() ? '혼자 하기: 이야기 고르기' : '이야기 고르기'), x = el('button', 'quiet', '닫기'), close = () => { m.hidden = true; }; x.onclick = close; m.onclick = (e) => { if (e.target === m) close(); };
  const ST = TV() ? {} : stamps(kid()); { const q = el('button', 'mp' + (CH === 16 ? ' on' : '')), i = new Image(); i.src = 'img/book17.webp'; i.alt = ''; q.append(i, el('b', '', '노을 캠핑장'), el('small', '', !shutCamp() ? '텐트, 낚시, 꽃밭, 맷돌, 상점' : TV() ? '닫혀 있어요. 누르면 열고 들어가요' : '지금은 문이 닫혀 있어요')); if (shutCamp() && !TV()) { q.disabled = true; q.classList.add('shut'); } q.onclick = () => { sfx('go'); close(); if (CH !== 16 || !G.playing) enterPlay(); }; L.append(q); }
  for (const b of BOOK.slice(1)) { const P = progress(b.n, soloKid()), q = el('button', 'mp' + (b.n === CH ? ' on' : '')), i = new Image(), bar = el('i', 'bar'); i.src = `img/${b.pic}.webp`; i.alt = ''; bar.style.setProperty('--u', P?.done ? 1 : P ? (P.far + 1) / P.all : 0); q.append(i, el('b', '', `${b.n}. ${b.title}`), bar, el('small', '', P?.done ? '끝까지 했어요' : P ? `${Math.round((P.far + 1) / P.all * 100)}%까지 했어요` : '아직 안 했어요')); if (!TV()) { const g = b.P.filter((p) => ST[`${b.n}|${p[0]}`] === 3).length; if (g) { const w = el('small', 'gold'); w.innerHTML = paw(3) + g; q.append(w); } } if (P?.done) q.classList.add('done'); q.onclick = () => { sfx('tap'); pickOne(b, P); }; L.append(q); }
  const pickOne = (b, P) => { const go = (at) => { sfx('go'); mark_(b.n); if (b.n === CH) { X.fresh(keep(at)); setTimeout(() => (window.__go = 1, location.reload()), 200); } else toChapter(b.n, at); }, K = el('div', 'keys'), i = new Image(); i.src = `img/${b.pic}.webp`; i.alt = ''; const now_ = b.n === CH ? X.get('at') ?? 0 : null, at = now_ || P?.i || 0; if (at > 0) K.append(btn(P?.done && at >= P.all - 2 ? '끝 장면부터' : '이어서 하기', () => go(at), 'go')); if (P && P.far > at) K.append(btn('가장 멀리 간 곳부터', () => go(P.far))); K.append(btn('처음부터 하기', () => go(0), at > 0 ? '' : 'go'), btn('뒤로', () => atlas())); box.className = 'card one'; box.replaceChildren(i, el('h2', '', `${b.n}. ${b.title}`), el('p', '', P ? `마지막으로 한 날: ${day(P.t)}. 처음부터 해도 전에 한 것은 지워지지 않아요.` : '처음 하는 이야기예요.'), K); };
  box.className = 'card'; box.replaceChildren(head, L, x); m.hidden = false; L.querySelector('.on')?.scrollIntoView({ block: 'center' });
}
/** 캠핑장으로(다 같이) */
function enterPlay() { if (shutCamp()) { if (!TV()) return; doorCamp(true); } if (SOLO || G.playing || TV()) tab.set('nb-back', '1'); if (CH === 16) { X.fresh(keep(0)); setTimeout(() => (window.__go = 1, location.reload()), 200); } else toChapter(16, 0); }
/** 혼자 하기의 첫 화면: 이어서 하기, 이야기 고르기, 캠핑장, 도감, 친구들과 함께 하기 */
async function soloHome(ch) {
  const K = SOLO, box = $('home'), c = box.firstElementChild, k = V.kids[K]; if (!k) { goSolo(false); return; } golds(K); const seat = (cat) => { X.set('slot0', { id: me.id, cat, kid: K }); if (V.kids[K].cat !== cat) add('kid', { id: K, cat }); };
  const start = async () => { ch.clip = null; await begin(() => { box.hidden = true; }); }, pic = (n) => { const i = new Image(); i.src = `img/${n}.webp`; i.alt = ''; return i; }, big = (i, t, sub, f, cl = '') => { const b = el('button', cl); b.append(i, el('span', '', t)); if (sub) b.append(el('small', '', sub)); b.onclick = () => { wake(); sfx('go'); f(); }; return b; };
  const choose = () => { const h = el('h2', '', '어떤 고양이로 할까요?'), L = el('div', 'list'); for (const n of CATS) { const b = el('button'); b.append(pic('cat-' + KIND[n]), el('span', '', n)); b.dataset.n = n; b.onclick = async () => { wake(); sfx('bell-pick'); seat(n); await loadHalf([KIND[n]]).catch(() => {}); paint(); }; L.append(b); } c.replaceChildren(h, L); };
  const paint = () => { const at = X.get('at') ?? 0, h = el('h2'), B = el('div', 'big_'), W = el('div', 'list'); h.append(el('span', '', `${k.nick}, 무엇을 할까요?`), coin(coinsOf(K)));
    const D = Object.entries(V.prog['solo:' + K] || {}).filter(([n]) => BOOK[n]).sort((x, y) => y[1].t - x[1].t)[0]; let n = BOOK[CH] && at > 0 ? CH : D ? +D[0] : BOOK[CH] ? CH : 1, i0 = n === CH ? at : D && +D[0] === n ? D[1].i : 0; const Q_ = progress(n, K); if (Q_?.done && i0 >= Q_.all - 2 && BOOK[n + 1]) { n++; i0 = progress(n, K)?.i || 0; } const T = BOOK[n], R_ = progress(n, K), go = () => { if (n === CH && i0 === at) X.set('~on', Date.now()); else { tab.set('nb-back', '1'); if (n === CH) { X.fresh(keep(i0)); setTimeout(() => (window.__go = 1, location.reload()), 200); } else toChapter(n, i0); } };
    B.append(big(pic(T.pic), i0 > 0 ? '이어서 하기' : '이야기 시작하기', `${n}. ${T.title}${R_ ? ` · ${Math.round((R_.far + 1) / R_.all * 100)}%` : ''}`, go, 'go'), (() => { const c_ = big(pic('book17'), '노을 캠핑장', shutCamp() ? '지금은 문이 닫혀 있어요' : '내 텐트, 낚시, 꽃밭, 맷돌, 상점', () => { if (shutCamp()) return; if (CH === 16) X.set('~on', Date.now()); else enterPlay(); }); c_.disabled = shutCamp(); return c_; })(), big(pic('book6'), '이야기 고르기', '열다섯 이야기', () => atlas()), big(pic('g-f17'), '내 도감', '물고기, 꽃, 낱말, 도장', () => album({ jump: again }))); for (const i of B.querySelectorAll('img[src*="g-f17"]')) i.style.objectFit = 'contain';
    const q = (t, f, x) => { const e = el('button', x || 'quiet', t); e.onclick = () => { wake(); sfx('tap'); f(); }; return e; }; W.append(q('고양이 바꾸기', choose), q('친구들과 함께 하기', () => goSolo(false)), q('다른 별명으로 들어가기', () => { tab.set('nb-solo', ''); logout(); })); W.style.setProperty('--w', 'auto'); for (const e of W.children) e.style.width = 'auto'; c.replaceChildren(h, B, W); };
  if (X.get('slot0')?.id !== me.id || X.get('slot0')?.cat !== k.cat) { if (k.cat) seat(k.cat); } box.hidden = false; k.cat ? paint() : choose(); { let was = shutCamp(); setInterval(() => { if (was === shutCamp() || box.hidden) return; was = shutCamp(); if (c.querySelector('.big_')) paint(); }, 700); } music('title'); G.again = again; $('joinB').onclick = () => goSolo(false); setInterval(() => { $('joinB').hidden = !linked().some((p) => p.role === 'tv'); }, 1200);
  const t = setInterval(() => { if (going()) return; if ((X.has('~on') || back()) && X.get('slot0')?.cat && !(CH === 16 && shutCamp())) { clearInterval(t); start(); } }, 150);
}
function padLobby(leave) {
  golds(kid()); { const q = (t, f) => { const b = el('button', 'quiet', t); b.onclick = () => { wake(); sfx('tap'); f(); }; return b; }; $('pickSolo').replaceChildren(q('혼자 하기', () => goSolo(true)), q('내 도감', () => album())); }
  const box = $('pick'), list = $('pickList'), go = $('pickGo'), head = $('pickHead'), sub = $('pickSub'); let who = V.kids[kid()]?.cat || null, sig = '', ready = false, t0 = now(), talked = false, asked = false; const start = async () => { clearInterval(tick); leave(); await begin(() => { box.hidden = true; }); };
  /** 내 자리: 전에 앉던 곳 → 빈 곳 → (다 찼으면) 자리를 비운 친구의 곳 */
  const sit = () => { if (left()) return -1; let s = my(); const K = kid(), o0 = s >= 0 ? X.get('slot' + s) : null; if (s >= 0 && o0.kid === K) return s; const mineAt = [0, 1, 2].find((q) => q !== s && X.get('slot' + q)?.kid === K); if (s >= 0 && mineAt == null) { X.set('slot' + s, { id: me.id, cat: o0.kid ? null : o0.cat, kid: K }); return s; } if (mineAt != null) { /* 다른 패드에서 하던 내 자리를 이어받음 */ if (s >= 0) X.set('slot' + s, { ...o0, id: '-' }); X.set('slot' + mineAt, { ...X.get('slot' + mineAt), id: me.id }); return mineAt; } if (!others().length && now() - t0 < 2600) return -1; if (now() - t0 < 900) return -1; s = [0, 1, 2].find((q) => { const o = X.get('slot' + q); return !o || (!o.cat && !online(o.id)); }); if (s == null) return -1; X.set('slot' + s, { id: me.id, cat: null, kid: K }); return s; };
  $('pickOut').onclick = () => { tab.set('nb-rest', ''); stand(); setTimeout(logout, 300); }; let calm = now(); /* 아무도 놀이 중이 아닌 채로 8초가 지나면 쉬는 중을 풂 */ list.replaceChildren(...CATS.map((n) => { const b = el('button'), i = new Image(); i.src = `img/cat-${KIND[n]}.webp`; i.alt = ''; b.append(i, el('span', '', n), el('em')); b.dataset.n = n; b.onclick = () => { if (ready) return; wake(); who = n; sfx('bell-pick'); loadHalf([KIND[n]]).catch(() => {}); sig = ''; go.disabled = false; if (!talked) { talked = true; } }; return b; })); box.hidden = false; music('title');
  go.onclick = () => { if (ready) { if (resting() && playing()) { tab.set('nb-rest', ''); wake(); sfx('go'); return; } if (!shutCamp() && kids().filter((s) => online(X.get('slot' + s).id)).length) { sfx('go'); X.set('~on', Date.now()); } return; } const s = my(); if (!who || s < 0) return; wake(); sfx('go'); X.set('slot' + s, { id: me.id, cat: who, kid: kid() }); if (V.kids[kid()]?.cat !== who) add('kid', { id: kid(), cat: who }); note({ kind: '시작', what: who }); voice('s2'); ready = true; sig = ''; }; $('pickBack').onclick = () => { const s = my(); if (s < 0) return; X.set('slot' + s, { id: me.id, cat: null, kid: kid() }); ready = false; sig = ''; };
  const tick = setInterval(() => {
    if (over() || going()) return; const s = sit(), mine = s >= 0 ? X.get('slot' + s) : null; if (mine?.cat && !ready) { ready = true; who = mine.cat; } else if (ready && mine && !mine.cat) ready = false; /* TV 가 자리를 비웠으면 다시 고름 */ if (tab.get('nb-rest')) { if (!resting()) tab.set('nb-rest', ''); else if (playing() || !status().up) calm = now(); else if (now() - calm > 8000) tab.set('nb-rest', ''); } const rest = resting() && playing(); if (playing() && ready && !rest) { start(); return; } const taken = Object.fromEntries([0, 1, 2].filter((q) => q !== s && X.get('slot' + q)?.cat).map((q) => [X.get('slot' + q).cat, q])); if (who && taken[who] != null && !ready) who = null; const free = s < 0 && now() - t0 > 3000 ? [0, 1, 2].filter((q) => X.get('slot' + q) && !online(X.get('slot' + q).id)) : [];
    const R = kids().filter((q) => online(X.get('slot' + q).id)), q = JSON.stringify([s, who, ready, taken, tvOn2(), R, free, now() - t0 > 6000, status().up, shutCamp(), shutSolo(), rest]); if (q === sig) return; sig = q; box.classList.toggle('ready', ready); box.dataset.s = s;
    if (s < 0) { head.textContent = free.length ? '자리가 다 찼어요. 누구 자리를 이어서 할까요?' : now() - t0 > 6000 && !status().up ? '인터넷을 확인해 주세요. 친구들을 찾지 못했어요.' : now() - t0 > 6000 ? '세 자리가 다 찼어요.' : '친구들을 찾는 중이에요'; sub.innerHTML = ''; list.hidden = true; go.hidden = true; const L = $('pickFree'); L.replaceChildren(...free.map((f) => { const b = el('button'); b.innerHTML = mark(f) + `<span>${V.kids[X.get('slot' + f).kid]?.nick || X.get('slot' + f).cat || '빈자리'}</span>`; b.onclick = () => { wake(); X.set('slot' + f, { id: me.id, cat: null, kid: kid() }); sig = ''; }; return b; })); L.hidden = !free.length; $('pickBack').hidden = true; $('pickOut').hidden = false; return; }
    $('pickFree').hidden = true; head.innerHTML = `${nick()}, 나는 ${mark(s)} ${SHAPE[s].n}!`; $('pickOut').hidden = $('pickSolo').hidden = playing() && !rest; $('pickSolo').firstChild.hidden = shutSolo(); const noTv = !tvOn2(), closed = shutCamp(); $('pickBook').hidden = !noTv || playing() || closed; if (noTv && !$('pickBook').firstChild) bookButton($('pickBook')); list.hidden = ready; go.hidden = false; $('pickBack').hidden = !ready || playing(); if (!ready) { sub.textContent = '함께 떠날 고양이를 골라요'; go.textContent = '준비 끝!'; go.disabled = !who; for (const b of list.children) { const w = taken[b.dataset.n]; b.disabled = w != null; b.classList.toggle('on', b.dataset.n === who); b.lastChild.innerHTML = w != null ? mark(w) : ''; } } else { const tv = tvOn2(); sub.innerHTML = `<span class="mates">${[0, 1, 2].map((q) => { const o = X.get('slot' + q); return `<span class="${o?.cat && online(o.id) ? 'in' : ''}">${o?.cat ? `<img src="img/cat-${KIND[o.cat]}.webp" alt="${o.cat}">` : '<i></i>'}${mark(q)}</span>`; }).join('')}</span>${tv ? '<p>TV를 봐요. 선생님이 시작하면 출발해요!</p>' : closed ? '<p>지금은 문이 닫혀 있어요. 선생님이 열어 줄 때까지 기다려요.</p>' : R.length < 3 ? '<p>친구들을 기다려요. 모두 오면 출발을 눌러요.</p>' : '<p>모두 모였어요!</p>'}`; go.hidden = tv || closed; go.textContent = (X.get('at') ?? 0) > 0 ? '이어서 하기' : '출발!'; go.disabled = false; if (rest) { sub.lastElementChild.textContent = CH === 16 ? '캠핑장에서 나왔어요. 친구들은 아직 캠핑장에 있어요.' : '이야기에서 잠깐 나왔어요. 내 일은 치즈가 대신하고 있어요.'; go.hidden = false; go.textContent = '다시 들어가기'; } }
  }, 220); const tvOn2 = tvHere;
}
/** 내 코인: 왼쪽 위에 늘 보이고, 새로 받으면 톡 커짐 */
function purse() { const b = $('purse'); if (TV() || !kid()) return; let n = coinsOf(kid()), t = 0; const set = () => b.replaceChildren(coin(n)); set(); b.hidden = false; onVault((type, d) => { if (!['coin', 'file', 'join'].includes(type)) return; const v = coinsOf(kid()), up = v - n; if (!up) return; n = v; set(); if (up > 0) b.append(el('i', '', `+${up}`)); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); clearTimeout(t); t = setTimeout(() => b.classList.remove('pop'), 1700); void d; }); }
/** 캠핑장에서 문제를 맞혀 하루에 받을 수 있는 코인(선생님 화면에서 고름) */
const perDay = () => setting('perday') || 20;
/** 오늘 받을 코인을 다 모았다고 코인 옆에 알려 줌 */
let fullT = 0; function fullUp(n) { const b = $('purse'); if (b.hidden) return; clearTimeout(fullT); b.querySelector('em')?.remove(); b.append(el('em', '', `오늘 캠핑장에서 받을 코인 ${n}개를 다 모았어요! 이야기를 하면 더 받아요`)); fullT = setTimeout(() => b.querySelector('em')?.remove(), 5200); }
/** 다 같이 이야기로 들어감 */
async function begin(after) {
  try { $('fade').classList.remove('off', 'dark'); await new Promise((r) => setTimeout(r, 480)); after?.(); await Promise.all([0, 1, 2].map(seatCat)); await ready_?.(); while (turning && !window.__go) await new Promise((r) => setTimeout(r, 100)); if (window.__go) return; S.step = Math.min(X.get('at') ?? 0, SCENES.length - 1); G.join = X.keys(S.step + '/').length > 0; /* 친구들이 이미 시작한 이야기에 도중에 들어옴 */ arrange(); G.playing = true; dressTeam(); G.every.push(trail); emoButton(); purse(); campBar(); tab.set('nb-back', '0'); wake(); me.up = true; relead(); beat(); $('gear').hidden = false; onLeave(outCard()); if (!TV() && !SOLO) $('call').hidden = false; if (S.step > 0) { shot('follow', { now: true }); fade(false); } if (G.join) G.rush = true; const s = my(); if (s >= 0) { $('mineMk').innerHTML = mark(s); $('mineMk').hidden = false; $('tvcard').style.setProperty('--tint', ['#cfe6fb', '#fff0c2', '#d3efd6'][s]); } if (Q.has('lab')) { const m = await import('./lab.js'), f = m.LAB[Q.get('lab')]; $('fade').classList.add('off'); G.scene_ = 'lab'; window.__labDone = 0; await f(); window.__labDone = 1; return; } await play(); } catch (e) { fail(e); }
}
$('call').onclick = () => call(); $('sndOn').onclick = () => wake(); $('paused').onclick = () => { if (TV()) pauseAll(false); };

// ───────── 메뉴 ─────────
const MIN = (s) => `${Math.floor(s / 60)}분 ${Math.floor(s % 60)}초`, btn = (t, f, c = '') => { const b = el('button', c, t); b.onclick = () => { sfx('tap', { own: true }); f(b); }; return b; }, row = (...k) => { const d = el('div', 'keys'); d.append(...k); return d; };
$('gear').onclick = () => { sfx('tap', { own: true }); menu(); };
function card(...kids_) { const m = $('menu'), c = el('div', 'card'); c.append(...kids_); m.replaceChildren(c); m.hidden = false; m.onclick = (e) => { if (e.target === m) shut(); }; return c; }
const shut = () => { $('menu').hidden = true; };
/** 다 같이 쉬기(선생님) */
function pause(v) { G.hold = v; $('paused').hidden = !v; if (v) hush(); } const pauseAll = (v) => { pause(v); cast({ k: 'pause', v }); };
function menu() {
  const sw = (k, t) => { const b = btn('', () => { option(k, !S.set[k]); set(); }), set = () => { b.textContent = `${t} ${S.set[k] ? '켜짐' : '꺼짐'}`; b.className = S.set[k] ? 'on' : ''; }; set(); return b; }, h = el('button', 'hold'); h.append(el('span', '', '선생님 메뉴 (길게 누르기)')); let t = 0; const up = () => { clearTimeout(t); h.classList.remove('dn'); }; h.onpointerdown = () => { h.classList.add('dn'); t = setTimeout(teacher, 1400); }; h.onpointerup = h.onpointerleave = h.onpointercancel = up; h.onkeydown = (e) => { if (e.key === 'Enter') teacher(); };
  card(el('h2', '', TV() ? 'TV 메뉴' : '메뉴'), row(btn('계속하기', shut, 'go'), ...(SOLO ? [] : [btn('패드 네모 그림 (QR)', qrCard), ...(TV() && CH !== 16 ? [btn(shutCamp() ? '캠핑장 열고 가기' : '캠핑장으로', () => { shut(); enterPlay(); })] : [])]), sw('voice', '목소리'), sw('music', '음악')), ...(SOLO ? [row(btn('그만하고 나가기', () => { tab.set('nb-back', '0'); toLobby(); }), btn('내 도감', () => { shut(); album({ jump: again }); }))] : TV() ? [] : [row(btn('나가기', () => { shut(); askOut(outCard()); }))]), h);
}
const jump = (i) => { tab.set('nb-back', '1'); X.fresh(keep(i)); };
function teacher() {
  const g = el('div', 'grid'), at = X.get('at') ?? 0; g.append(...SCENES.map(([, t], i) => btn(t, () => jump(i), i === at ? 'on' : ''))); const again = btn('처음부터 다시', (b) => { if (b.dataset.s) jump(0); else { b.dataset.s = 1; b.textContent = '정말 처음부터 할까요?'; } });
  const who = el('div', 'folk'); who.append(...kids().map((s) => { const o = X.get('slot' + s), d = el('div'); d.innerHTML = `${mark(s)} <span>${V.kids[o.kid]?.nick || o.cat}</span> <small>${online(o.id) ? '이어짐' : '끊김'}</small>`; const b = btn('', () => { X.set('~away' + s, X.get('~away' + s) ? 0 : 1); set(); }), set = () => { b.textContent = X.get('~away' + s) ? '치즈가 대신하는 중' : '치즈가 대신하기'; b.className = X.get('~away' + s) ? 'on' : ''; }; set(); d.append(b); if (online(o.id) && !SOLO) d.append(twice(o.id === me.id ? '이 패드 나가기' : '내보내기', '한 번 더', () => { vacate(s); shut(); })); return d; }));
  card(el('h2', '', '선생님 메뉴'), el('p', '', `한 시간 ${MIN(S.secs)} · 방 ${ROOM}`), who, row(btn(G.hold ? '다시 시작하기' : '모두 잠깐 멈추기', () => { pauseAll(!G.hold); shut(); }), btn('다음 장면으로', () => jump(Math.min(SCENES.length - 1, at + 1))), again, ...(SOLO ? [] : [...(CH === 16 || (shutCamp() && !TV()) ? [] : [btn(shutCamp() ? '캠핑장 열고 가기' : '캠핑장으로', () => { shut(); enterPlay(); })]), btn('다른 이야기 고르기', () => { shut(); atlas(); }), btn('처음 화면으로', () => { shut(); toLobby(); })])), ...(TV() ? [el('p', '', '들어오는 문'), gateKeys()] : []), ...(BOOK[CH] ? [el('p', '', '장면 고르기'), g] : []), row(shopKey(), ...(TV() ? [campKey(btn, shut), soloKey(btn)] : []), voiceKey(), gfxKey(), btn('보고서와 저장 (선생님 화면)', () => sirLink()), TV() ? btn('모두의 기록 저장', collect) : btn('이 패드의 기록 보기', log), ...(SOLO ? [] : [endKey(btn, shut)]), btn('닫기', shut, 'go')));
}
/** 상점 문 열고 닫기 */
function shopKey() { const t = () => (setting('shop') ? '상점 닫기 (지금 열림)' : '상점 열어 주기'), b = btn(t(), () => { add('set', { s: 'shop', v: setting('shop') ? 0 : 1 }); b.textContent = t(); }); return b; }
/** 목소리 고르기: 임시 목소리와 녹음 */
function voiceKey() { const t = () => (setting('tongue') === 'rec' ? '목소리: 녹음' : '목소리: 임시'), b = btn(t(), () => { add('set', { s: 'tongue', v: setting('tongue') === 'rec' ? '' : 'rec' }); b.textContent = t(); }); return b; }
/** 이 기기 종류(TV 또는 패드)의 그래픽을 차례로 바꿈 */
function gfxKey() { const r = TV() ? 'tv' : 'pad', t = () => `그래픽: ${GFX[gfxOf(r)]}`, b = btn(t(), () => { add('set', { s: KEY[r], v: (gfxOf(r) + 3) % 4 }); b.textContent = t(); }); return b; }
/** 패드로 들어오는 네모 그림을 놀이 중에도 보여 줌 */
function qrCard() { const u = `${location.origin}${location.pathname}?r=${ROOM}&c=${CH}${Q.has('b') ? '&b=' + encodeURIComponent(Q.get('b')) : ''}`, d = el('div', 'qr'); import('../lib/qrcode.mjs').then((m) => { const q = m.default(0, 'M'); q.addData(u); q.make(); d.innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); }); card(el('h2', '', '패드로 이 그림을 찍어요'), el('p', '', '전에 쓰던 별명을 누르면 코인과 옷이 그대로 나와요. 하던 이야기에도 바로 이어져요.'), d, ...(TV() ? [el('p', '', '들어오는 문'), gateKeys()] : []), row(btn('닫기', shut, 'go'))); }
/** 선생님 화면(teacher.html)의 네모 그림. 아이들에게 보이지 않게 폰으로 찍어 엶. 그림에 10분짜리 코드가 들어 있어서, 비밀번호까지 맞으면 그 폰도 선생님 기기가 됨 */
function sirLink() {
  if (!FREE && !keeper()) { card(el('h2', '', '선생님 화면'), el('p', '', '선생님 화면은 교실 TV에서 열어요. TV 첫 화면의 ‘선생님 화면’을 눌러 주세요.'), row(btn('닫기', shut, 'go'))); return; }
  const u = `${location.origin}${location.pathname.replace(/[^/]*$/, '')}teacher.html?r=${ROOM}${Q.has('b') ? '&b=' + encodeURIComponent(Q.get('b')) : ''}${FREE ? '&free=1' : ''}`, d = el('div', 'qr'), code = FREE ? '' : '#k=' + invite(); import('../lib/qrcode.mjs').then((m) => { const q = m.default(0, 'M'); q.addData(u + code); q.make(); d.innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); d.dataset.u = u + code; });
  card(el('h2', '', '선생님 화면'), el('p', '', '선생님 폰으로 찍고 비밀번호를 눌러요. 한 번 열면 다음부터는 그 폰에서 바로 열려요. 아이마다 보충할 것, 들어오는 문, 상점 열기, 저장 파일이 있어요.'), d, row(btn('이 기기에서 열기', () => window.open(u, '_blank')), ...(G.playing ? [btn('뒤로', teacher)] : []), btn('닫기', shut, 'go')));
}
/** 캠핑장의 TV: 언제든 들어올 수 있게 네모 그림을 늘 보여 주고, 이야기 고르기와 상점 단추를 둠 */
function campBar() {
  G.atlas = () => atlas(); if (!TV() || CH !== 16) return; const b = $('campBar'), d = el('div', 'qr'), k = el('div', 'ks'), u = `${location.origin}${location.pathname}?r=${ROOM}&c=16${Q.has('b') ? '&b=' + encodeURIComponent(Q.get('b')) : ''}`, s = btn('이야기 고르기', () => { s.classList.remove('hey'); atlas(); }, 'go'); import('../lib/qrcode.mjs').then((m) => { const q = m.default(0, 'M'); q.addData(u); q.make(); d.innerHTML = q.createSvgTag({ cellSize: 6, margin: 1, scalable: true }); });
  k.append(shopKey(), campKey(btn), s); b.replaceChildren(d, k); b.hidden = false; G.onStory = (q) => { s.classList.add('hey'); sfx('bell-pick'); s.textContent = `${V.kids[X.get('slot' + q)?.kid]?.nick || '친구'}: 이야기 하고 싶어요!`; setTimeout(() => { s.classList.remove('hey'); s.textContent = '이야기 고르기'; }, 12000); };
}
const WHY = { dir: '방향이 반대', order: '차례가 다름', merge: '두 획을 이어 씀', shape: '모양이 다름', more: '획이 더 많음' };
const TRY = (o) => (o.ok ? (o.tries > 1 ? ` (${o.tries}번째에 맞음)` : ' (한 번에 맞음)') : ' (틀림)');
const said = (o) => { switch (o.kind) {
  case '쓰기': return `‘${o.target}’ 쓰기: ${o.ok ? (o.first ? '한 번에 맞게 씀' : '맞게 씀') : `‘${o.read}’로 읽힘${o.odd ? '(그 낱말의 장난이 나옴)' : ''}`}${o.ok && o.order?.length ? `, 획순 다시 볼 낱자 ${[...new Set(o.order)].join(' ')}` : ''}${o.mis ? ' (아이가 잘못 읽었다고 함)' : ''}`;
  case '획순': return `${o.target} 획순: ${o.ok ? (o.first ? '한 번에 맞음' : '연습해서 맞음') : `${o.at}번째 획 ${WHY[o.why] || ''}`}`;
  case '빗': return `① 빗 ${o.target}개 세기: ${o.read}${TRY(o)}${o.ok && o.tied ? ', 낱개 10개를 묶어서 셈' : ''}`; case '열 개 묶기': return `① 낱개 10개 묶기: ${o.ok ? '바르게 묶음' : `${o.read}개를 고름`}`; case '단서 카드': return `② 단서 ${o.target}로 카드 ${o.read}: ${o.ok ? '뒤집음' : '단서에 맞는 카드를 뒤집으려 함'}`; case '가장 많은 수': return `② 가장 많은 빗 ${o.target}개: ${o.read}개를 고름${o.ok ? '' : ' (틀림)'}`;
  case '글자 조각': return `③ 함께 ‘${o.target}’ 만들기: ${o.ok ? (o.tries > 1 ? `${o.tries}번째에 만듦` : '한 번에 만듦') : `‘${o.read}’`}`; case '지도 조각': return `⑤ ${o.target}: ${o.read}${TRY(o)}`; case '노 젓기': return `⑥ ${o.target}까지: ${o.read}${o.ok ? '' : ' (틀림)'}`; case '갈매기 주문': return `⑧ ${o.target} → ${o.read}마리${TRY(o)}`; case '갈매기 떼': return `⑨ 함께 ${o.target}마리: ${o.read}${o.ok ? '' : ' (틀림)'}`;
  case '도움': return `‘${o.target}’ 도움 ${o.lv}단계`; case '막힘': return `${o.where}에서 30초 넘게 멈춤`; case '듣기': return `받아쓰기 ${o.what} 듣기`; case '글자 돌': return `‘${o.target}’ 글자 돌로 고름${o.ok ? '' : `: ${o.read}`}`; case '자유': return `자유 맷돌: ${o.read}`; case '시작': return `${o.what}와 시작`; default: return o.kind; } };
const lines = () => { const c = X.get('slot' + my())?.cat || ''; return [`냥봉섬 이야기 ${CH} '${tome(CH).title}' 기록 · ${my() >= 0 ? SHAPE[my()].n : ''} ${c} · ${MIN(S.secs)}`, ...S.log.map((o) => { const t = new Date(o.t); return `${t.getMonth() + 1}/${t.getDate()} ${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')} ${o.ok === false ? '✕' : o.ok ? '○' : '·'} ${said(o)}`; })].join('\n'); };
function log() {
  const L = S.log, box = el('div'), okN = (f) => L.filter(f).length; box.id = 'log'; for (const o of [...L].reverse().slice(0, 160)) { const d = el('div'), t = new Date(o.t); d.append(el('span', '', `${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}`), el('span', o.ok === false ? 'no' : o.ok ? 'ok' : '', said(o))); if (o.S?.length) d.append(inkCanvas(o.S, 60)); box.append(d); } if (!L.length) box.append(el('p', '', '아직 기록이 없어요.'));
  const c = btn('기록 복사', async (b) => { try { await navigator.clipboard.writeText(lines()); b.textContent = '복사했어요'; } catch { const a = el('textarea'); a.value = lines(); a.readOnly = true; b.replaceWith(a); a.select(); } });
  card(el('h2', '', '이 패드의 기록'), el('p', '', `한 번에 맞게 쓴 낱말 ${okN((o) => o.kind === '쓰기' && o.ok && o.first)}개 · 혼자 한 번에 맞힌 수학 문제 ${okN((o) => /^(빗|지도 조각|갈매기 주문)$/.test(o.kind) && o.ok && o.tries === 1)}개 · 30초 넘게 멈춘 곳 ${okN((o) => o.kind === '막힘')}번`), box, row(c, btn('뒤로', teacher), btn('닫기', shut, 'go')));
}
/** TV: 세 패드의 기록을 모아 글 파일로 저장(화면에는 보이지 않음) */
const got = {}; on('logs?', () => { if (TV()) return; const t = lines(), n = Math.ceil(t.length / 3000); for (let i = 0; i < n; i++) cast({ k: 'logs', a: i, all: n, t: t.slice(i * 3000, (i + 1) * 3000) }); }); /* n 은 net.js 가 보낸 차례로 쓰는 이름이라 쓰지 않음 */ on('logs', (o) => { (got[o.i] ??= [])[o.a] = o.t; got[o.i].all = o.all; });
async function collect(b) { for (const k in got) delete got[k]; cast({ k: 'logs?' }); b.textContent = '모으는 중'; await new Promise((r) => setTimeout(r, 2600)); const T = Object.values(got).filter((a) => a.filter(Boolean).length === a.all).map((a) => a.join('')); if (!T.length) { b.textContent = '이어진 패드가 없어요'; return; } const a = el('a'), d = new Date(); a.href = URL.createObjectURL(new Blob(['\ufeff' + T.join('\n\n')], { type: 'text/plain;charset=utf-8' })); a.download = `냥봉섬 ${CH}챕터 기록 ${d.getMonth() + 1}월 ${d.getDate()}일.txt`; a.click(); b.textContent = `${T.length}명의 기록을 저장했어요`; }
// 주소에 ?fps=1 을 붙이면 아래에 부드러움을 보여 줌(학교 패드에서 재 보는 용도)
if (Q.has('fps')) { const d = el('div', 'fps', '재는 중'); document.body.append(d); let n = 0, t0 = now(), last = t0, gap = 0; const H = []; const f = (t) => { requestAnimationFrame(f); if (document.hidden) { t0 = last = t; n = gap = 0; return; } n++; gap = Math.max(gap, t - last); last = t; if (t - t0 < 1000) return; const v = Math.round(n * 1000 / (t - t0)); if (G.playing && !G.dark) { H.push(v); if (H.length > 20) H.shift(); } const low = H.length ? Math.min(...H) : v, k = quality(), avg = H.length ? Math.round(H.reduce((a, b) => a + b, 0) / H.length) : v; d.textContent = `${avg >= 45 ? '부드러워요' : avg >= 27 ? '괜찮아요' : '느려요'} · 1초에 ${v}장 (20초 평균 ${avg}, 가장 느릴 때 ${low}) · 화질 ${Math.round(k.q * 100)}% · ${k.w}×${k.h} · 그림자 ${k.shadow} · 친구 ${status().peers.filter((p) => p.on).map((p) => (p.direct ? '바로' : '돌아') + (p.ms ?? '')).join(' ')}`; n = gap = 0; t0 = t; }; requestAnimationFrame(f); }
window.__t = { G, S, X, me, frame, view, fade: (...a) => fade(...a), get SCENES() { return SCENES; }, get ch() { return CH; }, toChapter, talkState, status, my, live, kids, lead, jump, peers };      // 시험할 때 쓰는 손잡이
boot().catch(fail);
