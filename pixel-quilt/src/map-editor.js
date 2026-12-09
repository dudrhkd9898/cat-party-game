// 미니게임 맵 편집기 (2026-12-06 첫 판). 지금은 "뜨거운 군고구마" 마당에 연결(다른 미니게임은 같은 편집기에 차례로 붙일 예정).
// - 물건: 고르기·끌어 옮기기·돌리기·크기·복사·지우기, 목록에서 넣기
// - 벽: 끌어서 그리기(0.1m 칸에 맞춤), 재질·높이·두께, 지우기
// - 바닥: 붓으로 칠하기(흙·풀·모래·돌길·진흙·물, 물은 고양이가 못 들어감), 지우개 = 바탕
// - 환경: 마당 크기, 바탕 바닥, 울타리, 가장자리 풀, 바깥 색, 빛(낮·노을·밤)
// - 새 물건: 이름·모양(상자·원기둥·공·원뿔)·색·크기·부딪힘 → 목록에 생김
// - 저장: 브라우저에 자동 저장, 되돌리기, "이 맵으로 시험하기", 설정 복사/붙여 넣기(Claude에게 주면 게임 기본 맵으로 넣음)
import * as THREE from 'three';
import { GROUNDS, WALL_MATS, LIGHTS, BUILTIN, CELL, DEFAULT_MAPS, normalizeMap, allDefs, defOf, paintTiles, resizeMap, mapToText, mapFromText, collidersOf, isFree } from './game/map-data.js';
import { buildMap, applyLight, makeWall, W } from './map-view.js';

const GAMES = { potato: '뜨거운 군고구마' };
const SHAPES = { box: '상자', cyl: '원기둥', ball: '공', cone: '원뿔' };
const view = document.getElementById('view'), pad = document.getElementById('pad'), toolsEl = document.getElementById('tools'), labelsEl = document.getElementById('labels'), hintEl = document.getElementById('hint');
const KEY = (g) => `catparty-map-v2-${g}`;   // v2(2026-12-09): 기본 맵이 캠프로 바뀜. 예전 저장(v1)은 지우지 않고 남겨 둠
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };

let game = 'potato';
let M = load(game);
function load(g) { const t = store.get(KEY(g)); if (t) { try { return mapFromText(t); } catch {} } return DEFAULT_MAPS[g](); }
const undo = [];
function snapshot() { undo.push(mapToText(M)); if (undo.length > 40) undo.shift(); }
function save() { store.set(KEY(game), mapToText(M)); }

// ---------- 3D ----------
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.shadowMap.enabled = true;
view.appendChild(renderer.domElement);
const LOWH = 300;
const fit = () => { const w = view.clientWidth, h = view.clientHeight; renderer.setPixelRatio(Math.min(1, LOWH / Math.max(1, h))); renderer.setSize(w, h); };
fit(); addEventListener('resize', fit);
const scene = new THREE.Scene();
const hemi = new THREE.HemisphereLight('#fff3e0', '#4a5a30', 0.9); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffe2b8', 1.4); sun.position.set(-2, 6, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.002; scene.add(sun);
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
let topView = false, showNames = false;
function placeCam() {
  const w = view.clientWidth, h = Math.max(1, view.clientHeight), asp = w / h;
  const pitch = THREE.MathUtils.degToRad(topView ? 89.9 : 40);
  const depth = topView ? M.h : M.h * Math.sin(pitch) + 0.5;
  const Hh = Math.max(depth + 0.6, (M.w + 0.6) / asp);
  cam.left = -Hh * asp / 2; cam.right = Hh * asp / 2; cam.top = Hh / 2; cam.bottom = -Hh / 2; cam.updateProjectionMatrix();
  const dir = new THREE.Vector3(0, -Math.sin(pitch), -Math.cos(pitch)), up = new THREE.Vector3(0, Math.cos(pitch), -Math.sin(pitch));
  const tgt = new THREE.Vector3(0, topView ? 0 : 0.12, 0);
  cam.position.copy(tgt).addScaledVector(dir, -20); cam.up.copy(up); cam.lookAt(tgt);
  const SH = Math.max(M.w, M.h) / 2 + 1; Object.assign(sun.shadow.camera, { left: -SH, right: SH, top: SH, bottom: -SH, near: 0.5, far: 20 }); sun.shadow.camera.updateProjectionMatrix();
}
let mv = null;
const selRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 28), new THREE.MeshBasicMaterial({ color: '#ffe27a', depthTest: false, transparent: true })); selRing.rotation.x = -Math.PI / 2; selRing.renderOrder = 9; scene.add(selRing);
const preview = new THREE.Group(); scene.add(preview);
const brushRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false, transparent: true, opacity: 0.8 })); brushRing.rotation.x = -Math.PI / 2; brushRing.renderOrder = 9; brushRing.visible = false; scene.add(brushRing);
function rebuild() {
  if (mv) mv.dispose();
  mv = buildMap(M); scene.add(mv.group);
  applyLight(M.env.light, hemi, sun, scene, M.env.bg);
  view.style.background = M.env.bg;
  placeCam(); updateSel();
}

// ---------- 고르기·편집 상태 ----------
let tab = 'obj', sel = null;   // sel = {t:'obj', id} | {t:'wall', i}
const brush = { ch: 'g', r: 0.2 };
const wallOpt = { mat: 'wood', h: 0.25, t: 0.06 };
const newDef = { name: '', shape: 'box', color: '#c96b55', w: 0.3, d: 0.3, h: 0.3, solid: true };
const objOf = (id) => M.objects.find((o) => o.id === id);
function updateSel() {
  selRing.visible = false;
  if (sel?.t === 'obj') { const o = objOf(sel.id); if (!o) { sel = null; return; } const d = defOf(M, o.def); const r = (Math.max(d.w, d.d) * (o.s || 1)) / 2 + 0.06; selRing.visible = true; selRing.position.copy(W(o.x, o.y, 0.02)); selRing.scale.setScalar(r); }
  if (sel?.t === 'wall') { const w = M.walls[sel.i]; if (!w) { sel = null; return; } selRing.visible = true; selRing.position.copy(W((w.x1 + w.x2) / 2, (w.y1 + w.y2) / 2, 0.02)); selRing.scale.setScalar(Math.hypot(w.x2 - w.x1, w.y2 - w.y1) / 2 + 0.05); }
}
const snap = (v, s = CELL) => +(Math.round(v / s) * s).toFixed(3);
const clampIn = (x, y, pad = 0.05) => [Math.max(-M.w / 2 + pad, Math.min(M.w / 2 - pad, x)), Math.max(-M.h / 2 + pad, Math.min(M.h / 2 - pad, y))];

// ---------- 화면 터치: 바닥 좌표 구하기 ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
function toNdc(e) { const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam); }
function groundAt(e) { toNdc(e); const p = new THREE.Vector3(); return ray.ray.intersectPlane(plane, p) ? [p.x, -p.z] : null; }
function pick(e) {
  toNdc(e);
  const meshes = []; for (const g of mv.objs.values()) g.traverse((m) => m.isMesh && meshes.push(m)); mv.walls.traverse((m) => m.isMesh && meshes.push(m));
  const hit = ray.intersectObjects(meshes, false)[0];
  if (!hit) return null;
  let o = hit.object; while (o && o.userData.id === undefined && o.userData.wall === undefined) o = o.parent;
  if (!o) return null;
  return o.userData.id !== undefined ? { t: 'obj', id: o.userData.id } : { t: 'wall', i: o.userData.wall };
}
let drag = null;
const cv = renderer.domElement;
cv.style.touchAction = 'none';
cv.addEventListener('pointerdown', (e) => {
  try { cv.setPointerCapture(e.pointerId); } catch {}
  const g = groundAt(e); if (!g) return;
  if (tab === 'floor') { snapshot(); paintTiles(M, g[0], g[1], brush.r, brush.ch); drag = { t: 'paint' }; redrawGround(); return; }
  if (tab === 'wall') {
    const p = pick(e);
    if (p?.t === 'wall') { sel = p; updateSel(); renderPad(); return; }
    const [x, y] = clampIn(snap(g[0]), snap(g[1]), 0);
    drag = { t: 'wall', x1: x, y1: y, x2: x, y2: y }; sel = null; updateSel(); return;
  }
  // 물건 / 그 밖의 탭: 물건 고르기·끌기
  const p = pick(e);
  if (p?.t === 'obj') { const o = objOf(p.id); sel = p; snapshot(); drag = { t: 'move', id: p.id, ox: o.x - g[0], oy: o.y - g[1], moved: false }; if (tab !== 'obj') tab = 'obj'; updateSel(); renderPad(); return; }
  if (p?.t === 'wall') { sel = p; tab = 'wall'; updateSel(); renderPad(); return; }
  sel = null; updateSel(); renderPad();
});
cv.addEventListener('pointermove', (e) => {
  const g = groundAt(e); if (!g) return;
  brushRing.visible = tab === 'floor'; if (tab === 'floor') { brushRing.position.copy(W(g[0], g[1], 0.02)); brushRing.scale.setScalar(brush.r); }
  if (!drag) return;
  if (drag.t === 'paint') { paintTiles(M, g[0], g[1], brush.r, brush.ch); redrawGround(); }
  if (drag.t === 'move') {
    const o = objOf(drag.id); [o.x, o.y] = clampIn(snap(g[0] + drag.ox, 0.05), snap(g[1] + drag.oy, 0.05));
    drag.moved = true; const m = mv.objs.get(o.id); m.position.copy(W(o.x, o.y, 0)); updateSel();
  }
  if (drag.t === 'wall') {
    [drag.x2, drag.y2] = clampIn(snap(g[0]), snap(g[1]), 0);
    preview.clear(); if (Math.hypot(drag.x2 - drag.x1, drag.y2 - drag.y1) > 0.05) preview.add(makeWall({ ...wallOpt, x1: drag.x1, y1: drag.y1, x2: drag.x2, y2: drag.y2 }));
  }
});
const endDrag = () => {
  if (!drag) return;
  if (drag.t === 'paint') { save(); }
  if (drag.t === 'move') { if (drag.moved) { save(); if (objOf(drag.id)?.def === 'fire') rebuild(); } else undo.pop(); }
  if (drag.t === 'wall') {
    preview.clear();
    if (Math.hypot(drag.x2 - drag.x1, drag.y2 - drag.y1) >= 0.15) { snapshot(); M.walls.push({ x1: drag.x1, y1: drag.y1, x2: drag.x2, y2: drag.y2, ...wallOpt }); save(); rebuild(); sel = { t: 'wall', i: M.walls.length - 1 }; updateSel(); renderPad(); }
  }
  drag = null;
};
cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
cv.addEventListener('pointerleave', () => { brushRing.visible = false; });
function redrawGround() {
  // 바닥 그림만 다시 (칠할 때마다 장면 전체를 다시 만들지 않음)
  mv.dispose(); mv = buildMap(M); scene.add(mv.group); updateSel();
}

// ---------- 위 버튼 ----------
function renderTools() {
  toolsEl.innerHTML = `<button data-t="undo">↶ 되돌리기</button><button data-t="top" class="${topView ? 'on' : ''}">위에서 보기</button><button data-t="names" class="${showNames ? 'on' : ''}">이름</button>`;
}
toolsEl.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.t === 'undo') { const t = undo.pop(); if (t) { M = mapFromText(t); save(); sel = null; rebuild(); renderPad(); } }
  if (b.dataset.t === 'top') { topView = !topView; placeCam(); }
  if (b.dataset.t === 'names') showNames = !showNames;
  renderTools();
});

// ---------- 아래 판 ----------
const TABS = { obj: '물건', wall: '벽', floor: '바닥', env: '환경', make: '새 물건', save: '저장' };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const range = (key, label, min, max, step, val, fmt = (v) => v) => `<div class="row2"><label>${label}</label><input type="range" data-k="${key}" min="${min}" max="${max}" step="${step}" value="${val}"><b data-v="${key}">${fmt(val)}</b></div>`;
function renderPad() {
  let h = `<div class="tabs">${Object.entries(TABS).map(([k, v]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${v}</button>`).join('')}</div>`;
  if (tab === 'obj') {
    const o = sel?.t === 'obj' && objOf(sel.id);
    if (o) {
      const d = defOf(M, o.def);
      h += `<div class="sel"><h4>${esc(d.name)} <small>(${o.x.toFixed(2)}, ${o.y.toFixed(2)})</small></h4>
        ${range('rot', '돌리기', 0, 360, 15, Math.round(((o.rot || 0) * 180) / Math.PI + 360) % 360, (v) => v + '°')}
        ${range('s', '크기', 0.5, 2.5, 0.1, o.s || 1, (v) => '×' + (+v).toFixed(1))}
        <div class="grid">${d.unique ? '' : '<button class="sub" data-a="dup">복사</button><button class="danger" data-a="del">지우기</button>'}<button class="sub" data-a="unsel">고르기 끝</button></div>
        ${d.unique ? '<p class="note">모닥불은 하나만 있어야 해요(군고구마가 여기서 튀어나와요). 옮기기만 돼요.</p>' : ''}</div>`;
    } else h += `<p>물건을 눌러 고르고, 끌어서 옮겨요. 아래 목록을 누르면 가운데 근처에 하나 생겨요.</p>`;
    h += `<div class="pal">${allDefs(M).filter((d) => !d.unique).map((d) => `<button data-add="${esc(d.id)}"><i style="background:${d.color}"></i>${esc(d.name)}<small>${d.solid ? '부딪힘' : '지나감'}</small></button>`).join('')}</div>`;
  }
  if (tab === 'wall') {
    const w = sel?.t === 'wall' && M.walls[sel.i];
    h += `<p>마당 위를 끌면 벽이 생겨요(0.1m 칸에 맞춤). 벽을 누르면 골라져요.</p>`;
    const cur = w || wallOpt;
    h += `<div class="${w ? 'sel' : ''}">${w ? '<h4>고른 벽</h4>' : '<p class="note">새 벽 설정</p>'}
      <div class="grid">${Object.entries(WALL_MATS).map(([k, v]) => `<button data-mat="${k}" class="${cur.mat === k ? 'cur' : ''}"><i style="width:16px;height:10px;display:block;border:2px solid #11131a;background:${v.color}"></i>${v.name}</button>`).join('')}</div>
      ${range('wh', '높이', 0.1, 0.6, 0.05, cur.h, (v) => (+v).toFixed(2) + 'm')}
      ${range('wt', '두께', 0.03, 0.2, 0.01, cur.t, (v) => (+v).toFixed(2) + 'm')}
      ${w ? '<div class="grid"><button class="danger" data-a="wdel">벽 지우기</button><button class="sub" data-a="unsel">고르기 끝</button></div>' : ''}</div>`;
  }
  if (tab === 'floor') {
    h += `<p>마당 위를 문질러 칠해요. 물은 고양이가 못 들어가요(군고구마는 위로 날아감).</p>
      <div class="pal">${Object.entries(GROUNDS).map(([k, v]) => `<button data-brush="${k}" class="${brush.ch === k ? 'cur' : ''}"><i style="background:${v.color}"></i>${v.name}${v.block ? '<small>못 들어감</small>' : ''}</button>`).join('')}
      <button data-brush="erase" class="${brush.ch === 'erase' ? 'cur' : ''}"><i style="background:${GROUNDS[M.env.ground].color}"></i>지우개<small>바탕으로</small></button></div>
      ${range('br', '붓 크기', 0.05, 0.6, 0.05, brush.r, (v) => (+v).toFixed(2) + 'm')}
      <div class="grid"><button class="sub" data-a="fillclear">칠한 것 모두 지우기</button></div>`;
  }
  if (tab === 'env') {
    h += `${range('mw', '가로', 3, 7, 0.2, M.w, (v) => (+v).toFixed(1) + 'm')}${range('mh', '세로', 1.8, 4.2, 0.2, M.h, (v) => (+v).toFixed(1) + 'm')}
      <p class="note">바탕 바닥</p><div class="pal">${Object.entries(GROUNDS).filter(([, v]) => !v.block).map(([k, v]) => `<button data-ground="${k}" class="${M.env.ground === k ? 'cur' : ''}"><i style="background:${v.color}"></i>${v.name}</button>`).join('')}</div>
      <p class="note">빛</p><div class="grid">${Object.entries(LIGHTS).map(([k, v]) => `<button data-light="${k}" class="${M.env.light === k ? 'cur' : ''}">${v}</button>`).join('')}</div>
      <div class="grid"><button data-a="fence" class="${M.env.fence ? 'cur' : ''}">울타리 ${M.env.fence ? '보임' : '숨김'}</button><button data-a="edge" class="${M.env.grassEdge ? 'cur' : ''}">가장자리 풀 ${M.env.grassEdge ? '있음' : '없음'}</button></div>
      <div class="row2"><label>바깥 색</label><input type="color" data-k="bg" value="${M.env.bg}"></div>
      <p class="note">울타리를 숨겨도 마당 끝에서는 막혀요.</p>`;
  }
  if (tab === 'make') {
    h += `<p>새 물건을 만들면 '물건' 목록에 생겨요.</p>
      <div class="row2"><label>이름</label><input type="text" data-k="nname" maxlength="12" placeholder="예: 물그릇" value="${esc(newDef.name)}"></div>
      <div class="grid">${Object.entries(SHAPES).map(([k, v]) => `<button data-shape="${k}" class="${newDef.shape === k ? 'cur' : ''}">${v}</button>`).join('')}</div>
      <div class="row2"><label>색</label><input type="color" data-k="ncolor" value="${newDef.color}"><button data-a="nsolid" class="${newDef.solid ? 'cur' : ''}" style="flex:1">${newDef.solid ? '부딪힘 (고양이가 막힘)' : '지나감 (꾸밈만)'}</button></div>
      ${range('nw', '가로', 0.05, 1.2, 0.05, newDef.w, (v) => (+v).toFixed(2) + 'm')}${range('nd', '세로', 0.05, 1.2, 0.05, newDef.d, (v) => (+v).toFixed(2) + 'm')}${range('nh', '높이', 0.02, 1.2, 0.02, newDef.h, (v) => (+v).toFixed(2) + 'm')}
      <div class="grid"><button class="big" data-a="make">만들고 마당에 놓기</button></div>
      ${M.defs.length ? `<p class="note">내가 만든 물건</p><div class="list">${M.defs.map((d) => `<span class="chip"><i class="dot" style="background:${d.color}"></i>${esc(d.name)} · ${SHAPES[d.shape]}<button class="danger" data-deldef="${esc(d.id)}" style="min-height:28px;padding:2px 6px;margin-left:4px">지우기</button></span>`).join('')}</div>` : ''}`;
  }
  if (tab === 'save') {
    h += `<div class="row2"><label>맵 이름</label><input type="text" data-k="mname" maxlength="20" value="${esc(M.name)}"></div>
      <p class="note">게임: ${GAMES[game]} (다른 미니게임은 차례로 이 편집기에 붙일 예정)</p>
      <div class="grid"><button class="big" data-a="play">▶ 이 맵으로 시험하기</button></div>
      <p class="note">고친 것은 이 브라우저에 자동으로 저장돼요. 게임 기본 맵으로 넣으려면 아래 글자를 복사해서 Claude에게 보내 주세요.</p>
      <div class="grid"><button data-a="copy">설정 복사</button><button class="sub" data-a="paste">붙여 넣어 불러오기</button><button class="danger" data-a="reset">처음 맵으로</button></div>
      <textarea readonly data-k="out">${esc(mapToText(M))}</textarea>
      <textarea data-k="in" placeholder="복사해 둔 맵 글자를 여기에 붙여 넣고 '붙여 넣어 불러오기'"></textarea>`;
  }
  pad.innerHTML = h;
  hintEl.textContent = { obj: '물건을 눌러 고르고 끌어서 옮겨요', wall: '마당 위를 끌어 벽 그리기 · 벽을 누르면 골라져요', floor: '마당 위를 문질러 칠하기', env: '마당 크기·바닥·빛 바꾸기', make: '새 물건 만들기', save: '시험하기·저장' }[tab];
}
pad.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const D = b.dataset, o = sel?.t === 'obj' && objOf(sel.id), w = sel?.t === 'wall' && M.walls[sel.i];
  if (D.tab) { tab = D.tab; if (tab !== 'obj' && sel?.t === 'obj') sel = null; if (tab !== 'wall' && sel?.t === 'wall') sel = null; updateSel(); }
  if (D.add) {
    snapshot();
    const d = defOf(M, D.add), col = collidersOf(M);
    let at = [0, -0.4];
    for (let k = 0; k < 60; k++) { const x = snap((Math.random() - 0.5) * Math.min(2, M.w - 0.6), 0.05), y = snap((Math.random() - 0.5) * Math.min(1.4, M.h - 0.6), 0.05); if (isFree(M, col, x, y, Math.max(d.w, d.d) / 2 + 0.05)) { at = [x, y]; break; } }
    const id = 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    M.objects.push({ id, def: d.id, x: at[0], y: at[1], rot: 0, s: 1 }); save(); rebuild(); sel = { t: 'obj', id }; updateSel();
  }
  if (D.a === 'dup' && o) { snapshot(); const id = 'o' + Date.now().toString(36); const [x, y] = clampIn(o.x + 0.25, o.y - 0.15); M.objects.push({ ...o, id, x, y }); save(); rebuild(); sel = { t: 'obj', id }; updateSel(); }
  if (D.a === 'del' && o) { snapshot(); M.objects = M.objects.filter((q) => q !== o); sel = null; save(); rebuild(); }
  if (D.a === 'unsel') { sel = null; updateSel(); }
  if (D.mat) { if (w) { snapshot(); w.mat = D.mat; save(); rebuild(); } else wallOpt.mat = D.mat; }
  if (D.a === 'wdel' && w) { snapshot(); M.walls.splice(sel.i, 1); sel = null; save(); rebuild(); }
  if (D.brush) brush.ch = D.brush === 'erase' ? M.env.ground : D.brush;
  if (D.a === 'fillclear') { snapshot(); M.tiles = M.tiles.replace(/[^.]/g, '.'); save(); rebuild(); }
  if (D.ground) { snapshot(); M.env.ground = D.ground; save(); rebuild(); }
  if (D.light) { snapshot(); M.env.light = D.light; save(); rebuild(); }
  if (D.a === 'fence') { snapshot(); M.env.fence = !M.env.fence; save(); rebuild(); }
  if (D.a === 'edge') { snapshot(); M.env.grassEdge = !M.env.grassEdge; save(); rebuild(); }
  if (D.shape) newDef.shape = D.shape;
  if (D.a === 'nsolid') newDef.solid = !newDef.solid;
  if (D.a === 'make') {
    const name = newDef.name.trim() || '새 물건';
    snapshot();
    const id = 'u' + Date.now().toString(36);
    M.defs.push({ id, name, shape: newDef.shape, color: newDef.color, w: newDef.w, d: newDef.d, h: newDef.h, solid: newDef.solid });
    const oid = 'o' + Date.now().toString(36) + 'n';
    M.objects.push({ id: oid, def: id, x: 0, y: -M.h / 2 + 0.4, rot: 0, s: 1 });
    newDef.name = ''; save(); rebuild(); tab = 'obj'; sel = { t: 'obj', id: oid }; updateSel();
  }
  if (D.deldef) { snapshot(); M.defs = M.defs.filter((d) => d.id !== D.deldef); M.objects = M.objects.filter((q) => q.def !== D.deldef); sel = null; save(); rebuild(); }
  if (D.a === 'copy') { const t = pad.querySelector('[data-k=out]'); t.select(); try { navigator.clipboard.writeText(t.value).then(() => { b.textContent = '복사했어요!'; }, () => { document.execCommand('copy'); b.textContent = '복사했어요!'; }); } catch { document.execCommand('copy'); } return; }
  if (D.a === 'paste') { const t = pad.querySelector('[data-k=in]').value.trim(); try { snapshot(); M = mapFromText(t); game = M.game in GAMES ? M.game : 'potato'; save(); sel = null; rebuild(); } catch (err) { undo.pop(); alert('맵 글자를 읽지 못했어요: ' + err.message); return; } }
  if (D.a === 'reset') { if (!confirm('처음 맵으로 되돌릴까요? (되돌리기로 다시 돌아올 수 있어요)')) return; snapshot(); M = DEFAULT_MAPS[game](); save(); sel = null; rebuild(); }
  if (D.a === 'play') { playTest(); return; }
  renderPad();
});
pad.addEventListener('input', (e) => {
  const k = e.target.dataset.k; if (!k) return;
  const v = e.target.value, o = sel?.t === 'obj' && objOf(sel.id), w = sel?.t === 'wall' && M.walls[sel.i];
  const show = (txt) => { const el = pad.querySelector(`[data-v="${k}"]`); if (el) el.textContent = txt; };
  if (k === 'rot' && o) { o.rot = (+v * Math.PI) / 180; mv.objs.get(o.id).rotation.y = o.rot; show(v + '°'); }
  if (k === 's' && o) { o.s = +v; mv.objs.get(o.id).scale.setScalar(o.s); updateSel(); show('×' + (+v).toFixed(1)); }
  if (k === 'wh') { if (w) w.h = +v; else wallOpt.h = +v; show((+v).toFixed(2) + 'm'); }
  if (k === 'wt') { if (w) w.t = +v; else wallOpt.t = +v; show((+v).toFixed(2) + 'm'); }
  if (k === 'br') { brush.r = +v; show((+v).toFixed(2) + 'm'); }
  if (k === 'mw' || k === 'mh') { show((+v).toFixed(1) + 'm'); }
  if (k === 'bg') { M.env.bg = v; }
  if (k === 'nname') newDef.name = v;
  if (k === 'ncolor') newDef.color = v;
  if (k === 'nw' || k === 'nd' || k === 'nh') { newDef[k.slice(1)] = +v; show((+v).toFixed(2) + 'm'); }
  if (k === 'mname') { M.name = v; save(); }
});
// 슬라이더를 놓았을 때 저장(끄는 동안은 화면만 바꿈)
pad.addEventListener('change', (e) => {
  const k = e.target.dataset.k; if (!k) return;
  const v = e.target.value, w = sel?.t === 'wall' && M.walls[sel.i];
  if (k === 'rot' || k === 's') { snapshot(); save(); }
  if ((k === 'wh' || k === 'wt') && w) { snapshot(); save(); rebuild(); }
  if (k === 'mw' || k === 'mh') {
    snapshot();
    resizeMap(M, k === 'mw' ? +v : M.w, k === 'mh' ? +v : M.h);
    for (const o of M.objects) [o.x, o.y] = clampIn(o.x, o.y);
    for (const ww of M.walls) { [ww.x1, ww.y1] = clampIn(ww.x1, ww.y1, 0); [ww.x2, ww.y2] = clampIn(ww.x2, ww.y2, 0); }
    save(); rebuild(); renderPad();
  }
  if (k === 'bg') { snapshot(); save(); rebuild(); }
});

// ---------- 이름표 ----------
function drawLabels() {
  const r = renderer.domElement.getBoundingClientRect();
  let h = '';
  for (const o of M.objects) {
    const isSel = sel?.t === 'obj' && sel.id === o.id;
    if (!showNames && !isSel) continue;
    const d = defOf(M, o.def), v = W(o.x, o.y, d.h * (o.s || 1) + 0.08).project(cam);
    h += `<div class="${isSel ? 'on' : ''}" style="left:${((v.x + 1) / 2) * r.width}px;top:${((1 - v.y) / 2) * r.height}px">${esc(d.name)}</div>`;
  }
  labelsEl.innerHTML = h;
}

// ---------- 이 맵으로 시험하기 ----------
let playing = false, gameMods = null;
async function playTest() {
  playing = true;
  pad.innerHTML = '<p>고양이 불러오는 중…</p>';
  toolsEl.style.display = labelsEl.style.display = hintEl.style.display = 'none';
  if (!gameMods) {
    const [{ createFabrics }, { loadDollRig }, { CAVE_CSS }, { HOCKEY_CSS }, pg] = await Promise.all([import('./from-quilt/fabric.js'), import('./felt-doll.js'), import('./cave-game.js'), import('./hockey-game.js'), import('./potato-game.js')]);
    const st = document.createElement('style'); st.textContent = CAVE_CSS + HOCKEY_CSS + pg.POTATO_CSS; document.head.appendChild(st);
    gameMods = { fabrics: createFabrics(), rig: await loadDollRig(undefined, window.CAT_USER || './figure/cat-user.glb', { all: true }), run: pg.runPotatoGame };
  }
  const NAMES = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' }, COLOR = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
  pad.innerHTML = `<h3>▶ ${esc(M.name)} 시험</h3><p>누구로 할까요? (나머지 3마리는 컴퓨터)</p>
    <div class="grid">${Object.keys(NAMES).map((k) => `<button class="cat" data-c="${k}"><i class="dot" style="background:${COLOR[k]}"></i>${NAMES[k]}</button>`).join('')}</div>
    <div class="grid"><button class="sub" data-c="watch">관전</button><button class="sub" data-c="back">편집으로 돌아가기</button></div>`;
  const who = await new Promise((res) => { const f = (e) => { const b = e.target.closest('button[data-c]'); if (b) { pad.removeEventListener('click', f, true); e.stopPropagation(); res(b.dataset.c); } }; pad.addEventListener('click', f, true); });
  if (who !== 'back') {
    renderer.domElement.style.visibility = 'hidden';
    const rank = await gameMods.run({ host: view, pad, kinds: Object.keys(NAMES), human: who === 'watch' ? null : who, rig: gameMods.rig, fabrics: gameMods.fabrics, map: normalizeMap(JSON.parse(mapToText(M))) });
    renderer.domElement.style.visibility = '';
    window.__lastRank = rank;
  }
  toolsEl.style.display = labelsEl.style.display = hintEl.style.display = '';
  playing = false; fit(); placeCam(); renderPad();
}

// ---------- 시작 ----------
rebuild(); renderTools(); renderPad();
document.getElementById('loading').remove();
window.__ready = true;
window.__editor = { screenOf(x, y) { const v = W(x, y, 0).project(cam); return [(v.x + 1) / 2, (1 - v.y) / 2]; }, get M() { return M; }, set M(v) { M = v; rebuild(); renderPad(); }, rebuild, BUILTIN };
function frame() {
  requestAnimationFrame(frame);
  if (playing) return;
  mv.update(performance.now());
  renderer.render(scene, cam);
  drawLabels();
}
frame();
