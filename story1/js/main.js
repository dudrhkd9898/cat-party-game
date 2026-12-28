// 시작: 불러오기 → 첫 화면 → 고양이 고르기 → 이야기. 메뉴와 선생님 기록도 여기
import { G, setup, run, get, screen, shot, frame, view, quality } from './stage.js';
import { loadHalf, KIND } from './actors.js';
import { loadSound, sfx, music, option, voice, hush } from './sound.js';
import { S, save, wipe, note } from './store.js';
import { opening, arrange, play, SCENES, fade } from './story.js';
import { combAt } from './count.js';
import { el, talkState } from './talk.js';
import { inkCanvas } from './write.js';
const $ = (i) => document.getElementById(i), Q = new URLSearchParams(location.search);
const CATS = ['삼색이', '까망이', '회색이', '크림이', '하양이', '모래', '턱시도'];

// ───────── 불러오기 ─────────
let had = 0; const NEED = 9, step = (p) => p.then((v) => { had++; $('loadBar').firstElementChild.style.width = Math.min(100, had / NEED * 100) + '%'; return v; });
function fail(e) { console.error(e); const q = $('loadErr'); $('load').classList.remove('off'); $('load').hidden = false; q.hidden = false; q.textContent = /webgl/i.test(String(e)) ? '이 기기에서는 3D 그림을 그릴 수 없어요. 다른 패드나 컴퓨터로 열어 주세요.' : '불러오다가 멈췄어요. 인터넷을 확인하고 화면을 새로 열어 주세요.'; }
async function boot() {
  if (Q.has('step')) { S.step = SCENES.findIndex((q) => q[0] === Q.get('step')); S.cat = Q.get('cat') || S.cat || '삼색이'; if (!S.sail) S.sail = '모자'; save(); } if (Q.has('quick')) talkState.quick = true;      // 시험용 주소
  const cats = ['orange', 'manul', ...(S.cat ? [KIND[S.cat]] : [])]; await Promise.all([step(document.fonts.load('40px Jua', '냥').catch(() => {})), step(setup()), step(loadSound(get)), ...cats.map((k) => step(loadHalf([k])))]); had = NEED - 1;
  const ch = opening(); G.late = late; shot({ x: .5, y: .15, h: .75, w: 8.4, pit: 19 }, { now: true }); $('loadBar').firstElementChild.style.width = '100%'; run(); await new Promise((r) => setTimeout(r, 60)); $('load').classList.add('off'); setTimeout(() => { $('load').hidden = true; }, 500); $('fade').classList.add('off'); music('title');
  const hot = window.claude?.hot; hot?.snapshot?.(() => ({ on: G.playing || false })); const back = await new Promise((r) => { if (hot?.ready) hot.ready((d) => r(d)); else r(hot?.data || {}); setTimeout(() => r({}), 800); }).catch(() => ({}));
  if (S.jump || Q.has('step') || (back?.on && S.cat)) { S.jump = false; save(); return start(); } title(ch);
}
let shown = null;
/** 화면 위에 띄우는 것들을 세계의 자리에 맞춤 */
function late() {
  if (G.on !== shown) document.body.classList.toggle('play', shown = G.on); const n = $('num'); if (!n.hidden) { const [x, y, h] = G.count ? [G.count.x, G.count.y, 1.45] : [...combAt(+n.dataset.i || 0), .70], [a, b] = screen(x, y, h); n.style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px) translate(-50%,-100%)`; } const t = $('nth'); if (!t.hidden && G.nth) { const [a, b] = screen(G.nth.x, G.nth.y, G.nth.h + .62); t.style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px) translate(-50%,-100%)`; }
}

// ───────── 첫 화면과 고양이 고르기 ─────────
function title(ch) {
  const more = S.step > 0 && S.cat; $('title').hidden = false; $('tGo').textContent = more ? '이어하기' : '시작하기'; $('tNew').hidden = !more; ch.clip = null; let t = 0; const wave = (dt) => { t += dt; if (t > 5) { t = 0; ch.clip = ch.clip ? null : ['Dance_Loop']; if (ch.clip) t = 3; } }; G.every.push(wave); const off = () => { G.every.splice(G.every.indexOf(wave), 1); ch.clip = null; $('title').hidden = true; sfx('go', { v: .6 }); };
  $('tGo').onclick = async () => { off(); if (S.cat) { if (more) await voice('s3'); start(); } else pick(); }; $('tNew').onclick = () => { off(); wipe(); pick(); };
}
function pick() {
  const box = $('pick'), list = $('pickList'); let who = null; box.hidden = false; $('pickGo').disabled = true; list.replaceChildren(...CATS.map((n) => { const b = el('button'), i = new Image(); i.src = `img/cat-${KIND[n]}.webp`; i.alt = ''; b.append(i, el('span', '', n)); b.onclick = () => { who = n; sfx('bell-pick'); for (const q of list.children) q.classList.toggle('on', q === b); $('pickGo').disabled = false; loadHalf([KIND[n]]).catch(() => {}); }; return b; })); voice('s1');
  $('pickGo').onclick = async () => { if (!who) return; $('pickGo').disabled = true; sfx('go'); S.cat = who; S.step = 0; save(); note({ kind: '시작', what: who }); voice('s2'); try { await loadHalf([KIND[who]]); } catch (e) { return fail(e); } await new Promise((r) => setTimeout(r, 900)); $('fade').classList.remove('off', 'dark'); await new Promise((r) => setTimeout(r, 480)); box.hidden = true; start(true); };
}
async function start(covered) { try { if (!covered) { $('title').hidden = true; await fade(true); } arrange(); G.playing = true; $('gear').hidden = false; if (S.step === 0) $('fade').classList.remove('off'); else { shot('follow', { now: true }); fade(false); } setInterval(() => { if (!document.hidden && G.playing) { S.secs++; if (S.secs % 20 === 0) save(); } }, 1000); await play(); } catch (e) { fail(e); } }

// ───────── 메뉴 ─────────
const MIN = (s) => `${Math.floor(s / 60)}분 ${s % 60}초`;
$('gear').onclick = () => { sfx('tap'); menu(); };
function card(...kids) { const m = $('menu'), c = el('div', 'card'); c.append(...kids); m.replaceChildren(c); m.hidden = false; G.hold = true; m.onclick = (e) => { if (e.target === m) shut(); }; return c; }
const shut = () => { $('menu').hidden = true; G.hold = false; }, btn = (t, f, c = '') => { const b = el('button', c, t); b.onclick = () => { sfx('tap'); f(b); }; return b; }, row = (...k) => { const d = el('div', 'keys'); d.append(...k); return d; };
function menu() {
  const sw = (k, t) => { const b = btn('', () => { option(k, !S.set[k]); set(); }), set = () => { b.textContent = `${t} ${S.set[k] ? '켜짐' : '꺼짐'}`; b.className = S.set[k] ? 'on' : ''; }; set(); return b; }, h = el('button', 'hold'); h.append(el('span', '', '선생님 메뉴 (길게 누르기)')); let t = 0; const up = () => { clearTimeout(t); h.classList.remove('dn'); }; h.onpointerdown = () => { h.classList.add('dn'); t = setTimeout(teacher, 1400); }; h.onpointerup = h.onpointerleave = h.onpointercancel = up; h.onkeydown = (e) => { if (e.key === 'Enter') teacher(); };
  card(el('h2', '', '잠깐 쉬기'), row(btn('계속하기', shut, 'go'), sw('voice', '목소리'), sw('music', '음악')), h);
}
const jump = (i) => { S.step = i; S.jump = true; if (SCENES[i][0] === 'combs') S.got = null; if (SCENES[i][0] === 'gulls') S.gull = 0; if (i > 9 && !S.sail) S.sail = '모자'; if (!S.cat) S.cat = '삼색이'; save(); location.reload(); };
function teacher() {
  const g = el('div', 'grid'); g.append(...SCENES.map(([, t], i) => btn(t, () => jump(i), i === S.step ? 'on' : ''))); const again = btn('처음부터 다시', (b) => { if (b.dataset.s) { wipe(); location.reload(); } else { b.dataset.s = 1; b.textContent = '정말 처음부터 할까요?'; } });
  card(el('h2', '', '선생님 메뉴'), el('p', '', `${S.cat || ''} · 한 시간 ${MIN(S.secs)}`), el('p', '', '장면 고르기'), g, row(btn('기록 보기', log), again, btn('닫기', shut, 'go')));
}
const said = (o) => { switch (o.kind) { case '쓰기': return `‘${o.target}’ 쓰기: ${o.ok ? (o.first ? '한 번에 맞게 씀' : '맞게 씀') : `‘${o.read}’로 읽힘${o.odd ? '(그 물건이 나옴)' : ''}`}${o.ok && o.order?.length ? `, 획순 다시 볼 낱자 ${[...new Set(o.order)].join(' ')}` : ''}${o.mis ? ' (아이가 잘못 읽었다고 함)' : ''}`; case '획순': return `${o.target} 획순: ${o.ok ? (o.first ? '한 번에 맞음' : '연습해서 맞음') : `${o.at}번째 획 ${{ dir: '방향이 반대', order: '차례가 다름', merge: '두 획을 이어 씀', shape: '모양이 다름', more: '획이 더 많음' }[o.why] || ''}`}`; case '세기': return `치즈가 센 것 듣기: ${o.what ? `${o.what} ${o.ok ? '찾음' : '못 찾음'}` : o.why}`; case '모두 몇': return `빗은 모두 몇 개: ${o.read}${o.ok ? '' : ' (맞는 수 9)'}`; case '다음 수': return `다음 수 ${o.target}: ${o.read}`; case '갈매기': return `${o.target} → ${o.ok ? '맞게 줌' : `준 수 ${[...String(o.gave)].join(' ')}`}`; case '도움': return `‘${o.target}’ 도움 ${o.lv}단계`; case '막힘': return `${o.where}에서 30초 넘게 멈춤`; case '듣기': return `받아쓰기 ${o.what} 듣기`; case '글자 돌': return `‘${o.target}’ 글자 돌로 고름${o.ok ? '' : `: ${o.read}`}`; case '자유': return `자유 맷돌: ${o.read}`; case '시작': return `${o.what}와 시작`; default: return o.kind; } };
function log() {
  const L = S.log.filter((o) => o.kind !== '듣기' || 1), box = el('div'), okN = (f) => L.filter(f).length; box.id = 'log'; for (const o of [...L].reverse().slice(0, 160)) { const d = el('div'), t = new Date(o.t); d.append(el('span', '', `${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}`), el('span', o.ok === false ? 'no' : o.ok ? 'ok' : '', said(o))); if (o.S?.length) d.append(inkCanvas(o.S, 60)); box.append(d); } if (!L.length) box.append(el('p', '', '아직 기록이 없어요.'));
  const text = () => [`냥봉섬 이야기 1 '떠내려온 뗏목' 기록 · ${S.cat || ''} · ${MIN(S.secs)} · 장면 ${SCENES[Math.min(S.step, SCENES.length - 1)][1]}`, ...L.map((o) => { const t = new Date(o.t); return `${t.getMonth() + 1}/${t.getDate()} ${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')} ${said(o)}`; })].join('\n'), c = btn('기록 복사', async (b) => { try { await navigator.clipboard.writeText(text()); b.textContent = '복사했어요'; } catch { const a = el('textarea'); a.value = text(); a.readOnly = true; b.replaceWith(a); a.select(); } });
  card(el('h2', '', '기록'), el('p', '', `한 번에 맞게 쓴 낱말 ${okN((o) => o.kind === '쓰기' && o.ok && o.first)}개 · 맞게 준 갈매기 주문 ${okN((o) => o.kind === '갈매기' && o.ok)}개 · 30초 넘게 멈춘 곳 ${okN((o) => o.kind === '막힘')}번`), box, row(c, btn('뒤로', teacher), btn('닫기', shut, 'go')));
}
// 주소에 ?fps=1 을 붙이면 아래에 부드러움을 보여 줌(학교 패드에서 재 보는 용도)
if (Q.has('fps')) { const d = el('div', 'fps', '재는 중'); document.body.append(d); let n = 0, t0 = performance.now(), last = t0, gap = 0; const H = []; const f = (t) => { requestAnimationFrame(f); if (document.hidden) { t0 = last = t; n = gap = 0; return; } n++; gap = Math.max(gap, t - last); last = t; if (t - t0 < 1000) return; const v = Math.round(n * 1000 / (t - t0)); if (G.playing) { H.push(v); if (H.length > 20) H.shift(); } const low = H.length ? Math.min(...H) : v, k = quality(), avg = H.length ? Math.round(H.reduce((a, b) => a + b, 0) / H.length) : v; d.textContent = `${avg >= 45 ? '부드러워요' : avg >= 27 ? '괜찮아요' : '느려요'} · 1초에 ${v}장 (20초 평균 ${avg}, 가장 느릴 때 ${low}) · 화질 ${Math.round(k.q * 100)}% · ${k.w}×${k.h} · 그림자 ${k.shadow}`; n = gap = 0; t0 = t; }; requestAnimationFrame(f); }
window.__t = { G, S, frame, view, fade, SCENES, talkState };      // 시험할 때 쓰는 손잡이
boot().catch(fail);
