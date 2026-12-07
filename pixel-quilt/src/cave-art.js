// 동굴 물웅덩이: 사용자가 그린 2D 그림 넣어 보기 (2026-12-07)
// 그림 PNG를 골라 넣으면 그 브라우저에 저장되고(localStorage), 게임 화면에 바로 나온다.
// 크기: 그림 1칸 = TV 화면(640×360) 1픽셀 = 1/147 m. 고양이 키 0.4m ≈ 59칸.
// 발광 그림(흑백): 같은 이름 뒤에 _glow 를 붙인 파일(예: 버섯1.png + 버섯1_glow.png). 흰 곳만 빛나고 번진다.
import * as THREE from 'three';

export const PX_PER_M = 147;
const KEY = 'catparty-cave-art-v1';

/** 그림 자리. at = 연잎 좌표(x 오른쪽, y 뒤쪽, h 높이) — Blender 초안의 Cave_2D_자리표시와 같은 자리 */
export const SLOTS = [
  { id: 'mushroom', name: '빛나는 버섯', kind: 'sprite', size: '24×32 안팎', note: '여러 장이면 자리마다 돌아가며',
    at: [[-2.05, -1.55, 0.15], [-1.75, -1.85, 0.15], [-2.35, -1.25, 0.15], [-1.9, -1.15, 0.15], [2.05, -1.55, 0.15], [1.75, -1.85, 0.15], [2.35, -1.25, 0.15], [1.9, -1.15, 0.15]] },
  { id: 'bud', name: '빛나는 꽃봉오리', kind: 'sprite', size: '16×24 안팎',
    at: [[-1.45, 1.25, 0], [1.75, 1.45, 0], [-2.25, 0, 0], [2.0, 0.25, 0], [-0.95, -1.5, 0], [1.15, -1.55, 0]] },
  { id: 'grass', name: '가는 풀 무리', kind: 'sprite', size: '16×24 안팎', note: '버섯마다 옆에 1개씩(살짝 겹쳐 옆 뒤·앞)',
    // 버섯 자리 바로 옆: 번갈아 오른쪽 뒤 / 왼쪽 앞 (2026-12-07 사용자 결정)
    at: [[-2.05, -1.55, 0.15], [-1.75, -1.85, 0.15], [-2.35, -1.25, 0.15], [-1.9, -1.15, 0.15], [2.05, -1.55, 0.15], [1.75, -1.85, 0.15], [2.35, -1.25, 0.15], [1.9, -1.15, 0.15]]
      .map(([x, y, h], i) => (i % 2 ? [x - 0.1, y - 0.05, h] : [x + 0.1, y + 0.05, h])) },
  { id: 'water', name: '물 위 장식', kind: 'sprite', size: '16×24 안팎', note: '물 위 곳곳에 여러 개(여러 장이면 돌아가며)',
    at: [[-1.75, 0.55, -0.02], [-2.05, 0.2, -0.02], [-1.6, -0.9, -0.02], [-1.25, 1.05, -0.02], [-0.55, 1.3, -0.02], [0.45, 1.3, -0.02], [1.25, 1.1, -0.02], [1.8, 0.7, -0.02],
         [2.1, -0.15, -0.02], [1.7, -0.95, -0.02], [0.95, -1.35, -0.02], [-0.35, -1.4, -0.02], [-1.15, -1.25, -0.02], [-2.2, -0.35, -0.02], [2.25, 0.45, -0.02], [0.1, 1.45, -0.02]] },
  { id: 'hole', name: '찢긴 구멍 자국', kind: 'decal', size: '64×64', note: '위에서 내려다본 모양으로. 가운데 지름 50칸이 물에 빠지는 구멍. 입체가 아니라 자동 외곽선이 안 들어가니 선은 직접 그려요' },
  { id: 'drop', name: '떨어지는 물방울', kind: 'fx', size: '6×10', note: '여러 장 = 움직임 장면(이름 순서)' },
  { id: 'splash', name: '물보라', kind: 'fx', size: '40×24', note: '물방울이 떨어지거나 고양이가 빠질 때' },
  { id: 'bits', name: '연잎 부스러기', kind: 'fx', size: '32×32', note: '종유석이 연잎에 꽂힐 때' },
  { id: 'rocks', name: '돌 조각', kind: 'fx', size: '32×32', note: '종유석이 부서질 때' },
];

// ---------- 저장 ----------
let memArt = null;   // 저장 공간이 모자랄 때 이번 화면에서만 쓰는 그림
export function loadArt() { if (memArt) return memArt; try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } }
/** 게임 기본 그림 (사용자가 보내 준 그림은 public/cave/art/, 아직 없는 것은 코드로 그린 임시 그림). 내 그림을 넣으면 그게 먼저 */
const base = () => (window.CAVE_ART_BASE || './cave/art/');
function placeholderMushroom() {
  const cv = document.createElement('canvas'); cv.width = 24; cv.height = 32; const g = cv.getContext('2d');
  g.fillStyle = '#b9b3c9'; g.fillRect(10, 14, 4, 18); g.fillStyle = '#3d8a7c'; g.fillRect(4, 6, 16, 9); g.fillRect(6, 4, 12, 2); g.fillRect(2, 9, 20, 5);
  g.fillStyle = '#7ff0d8'; g.fillRect(6, 7, 12, 5); g.fillStyle = '#d9fff6'; g.fillRect(8, 8, 3, 2);
  const gl = document.createElement('canvas'); gl.width = 24; gl.height = 32; const h = gl.getContext('2d');
  h.fillStyle = '#000'; h.fillRect(0, 0, 24, 32); h.fillStyle = '#fff'; h.fillRect(2, 4, 20, 11);
  return [{ name: '임시 버섯', url: cv.toDataURL(), glow: gl.toDataURL(), base: true }];
}
export function defaultArt() {
  return {
    mushroom: placeholderMushroom(),
    bud: [{ name: '꽃봉오리 1', url: base() + 'bud_1.png', glow: base() + 'bud_1_glow.png', base: true }],
    hole: [{ name: '구멍 자국 1', url: base() + 'hole_1.png', base: true }],
    grass: [{ name: '가는 풀 2', url: base() + 'grass_2.png', glow: base() + 'grass_2_glow.png', base: true }],
    water: [{ name: '꽃봉오리 1', url: base() + 'bud_1.png', glow: base() + 'bud_1_glow.png', base: true }],   // 노란 그림·물속 풀은 뺌(2026-12-07)
  };
}
/** 칸마다 내 그림이 있으면 내 그림, 없으면 기본 그림 */
export function artFor(id) { const a = loadArt(); return a[id]?.length ? a[id] : (defaultArt()[id] || []); }
function saveArt(a) {
  try { localStorage.setItem(KEY, JSON.stringify(a)); memArt = null; return true; } catch { memArt = a; return false; }
}
const readFile = (f) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); });
const loadImg = (url) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = url; });

/** 고른 파일들 → [{name, url, glow?}] (이름 순, _glow 짝 맞추기) */
async function filesToItems(files) {
  const all = [...files].filter((f) => f.type.startsWith('image/')).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  const base = (n) => n.replace(/\.[^.]+$/, '');
  const isGlow = (n) => /(_glow|_발광)$/i.test(base(n));
  const items = [];
  for (const f of all.filter((x) => !isGlow(x.name))) items.push({ name: base(f.name), url: await readFile(f) });
  for (const f of all.filter((x) => isGlow(x.name))) {
    const it = items.find((i) => i.name === base(f.name).replace(/(_glow|_발광)$/i, ''));
    if (it) it.glow = await readFile(f);
  }
  return items;
}

// ---------- 그림 → 3D ----------
function texOf(img) {
  const t = new THREE.Texture(img); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
/** 발광 = 색 그림 × 흑백 발광 그림 (빛나는 곳이 자기 색으로 빛나게) */
function glowTexOf(img, glowImg) {
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  g.drawImage(img, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(glowImg, 0, 0, img.width, img.height);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(img, 0, 0);
  return texOf(cv);
}
async function prep(item) {
  const img = await loadImg(item.url); if (!img) return null;
  const glowImg = item.glow ? await loadImg(item.glow) : null;
  return { w: img.width / PX_PER_M, h: img.height / PX_PER_M, map: texOf(img), glow: glowImg ? glowTexOf(img, glowImg) : null };
}
function spriteMat(p) {
  return new THREE.MeshStandardMaterial({ map: p.map, alphaTest: 0.5, roughness: 1, emissiveMap: p.glow, emissive: new THREE.Color(p.glow ? '#ffffff' : '#000000'), emissiveIntensity: 2.2, side: THREE.DoubleSide });
}

/**
 * 그림을 장면에 놓기. W(x, y, h) = 연잎 좌표 → 3D, pitch = 카메라 내려다보는 각.
 * @returns {Promise<{group, hole(x,y)→mesh, fx{splash,bits,rocks}(x,y,h)→{mesh,set(q)}, drop()→{mesh,set(t)}, dispose}>}
 */
export async function buildArt(W, pitch) {
  const group = new THREE.Group();
  const made = [];
  const P = {};
  for (const s of SLOTS) P[s.id] = (await Promise.all(artFor(s.id).map(prep))).filter(Boolean);
  // 세워 둔 그림: 아래 가운데가 바닥, 카메라를 똑바로 봄
  const billboard = (p, mat = spriteMat(p)) => {
    const g = new THREE.PlaneGeometry(p.w, p.h); g.translate(0, p.h / 2, 0);
    const m = new THREE.Mesh(g, mat); m.rotation.x = -pitch; m.userData.cutMap = p.map; made.push(g, mat);
    if (p.glow) { const gm = new THREE.MeshBasicMaterial({ map: p.glow, alphaTest: 0.5, side: THREE.DoubleSide }); m.userData.glowMat = gm; made.push(gm); }   // 번짐용 광원 그림
    return m;
  };
  for (const s of SLOTS.filter((x) => x.kind === 'sprite')) {
    const list = P[s.id]; if (!list.length) continue;
    s.at.forEach(([x, y, h], i) => { const m = billboard(list[i % list.length]); m.position.copy(W(x, y, h)); m.position.z += 0.001 * i; group.add(m); });
  }
  // 구멍 자국: 연잎 위에 눕힘
  const hole = P.hole[0] ? (x, y) => {
    const p = P.hole[0], g = new THREE.PlaneGeometry(p.w, p.h), mat = spriteMat(p);
    const m = new THREE.Mesh(g, mat); m.rotation.x = -Math.PI / 2; m.position.copy(W(x, y, 0.007)); m.userData.glass = true; made.push(g, mat); return m;   // 구멍 자국 선은 그림에 직접(자동 외곽선 없음)
  } : null;
  // 효과: 여러 장이면 장면을 넘기며 재생
  const fxOf = (id) => (P[id].length ? P[id] : null);
  const fx = {};
  for (const id of ['splash', 'bits', 'rocks']) {
    const frames = fxOf(id); if (!frames) continue;
    const mats = frames.map(spriteMat); made.push(...mats);
    fx[id] = (x, y, h = 0) => {   // → {mesh, set(q)}
      const m = billboard(frames[0], mats[0]); m.position.copy(W(x, y, h));
      return { mesh: m, set: (q) => { const i = Math.min(frames.length - 1, Math.floor(q * frames.length)); m.material = mats[i]; } };
    };
  }
  const dropFrames = fxOf('drop');
  const dropMats = dropFrames ? dropFrames.map(spriteMat) : null; if (dropMats) made.push(...dropMats);
  const drop = dropFrames ? () => { const m = billboard(dropFrames[0], dropMats[0]); return { mesh: m, set: (t) => { m.material = dropMats[Math.floor(t * 10) % dropMats.length]; } }; } : null;
  const dispose = () => { for (const o of made) o.dispose(); for (const id in P) for (const p of P[id]) { p.map.dispose(); p.glow?.dispose(); } };
  return { group, hole, fx, drop, dispose };
}

// ---------- 고르는 칸 ----------
export const ART_CSS = `
.cave-tools{position:absolute;right:6px;top:6px;z-index:3;display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;max-width:70%;font-family:'Galmuri11',system-ui,sans-serif}
.cave-tools button{font:inherit;font-size:12px;padding:4px 7px;border:2px solid #11131a;background:#fffdf6;color:#2b2a33;cursor:pointer}
.cave-tools button.on{background:#7ff0d8}
.cave-tools .lbl{color:#fff;font-size:11px;align-self:center;text-shadow:1px 1px #000}
.cave-art{position:absolute;right:6px;top:40px;bottom:6px;width:min(330px,92%);overflow-y:auto;z-index:3;background:#2b2a33;border:3px solid #fff;padding:8px 10px;font:12px/1.35 'Galmuri11',system-ui,sans-serif;color:#fff}
.cave-art h4{margin:0 0 4px;font-size:14px}
.cave-art p{margin:2px 0 6px;color:#d8d3c4}
.cave-art .slot{border-top:2px solid #3a3c48;padding:6px 0}
.cave-art .slot b{font-size:13px}
.cave-art .slot small{color:#8f8a9c}
.cave-art .thumbs{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0}
.cave-art .thumbs span{display:inline-flex;flex-direction:column;align-items:center;background:#1d1c24;padding:2px;font-size:10px;color:#9ff7e0}
.cave-art .thumbs img{image-rendering:pixelated;height:40px;min-width:20px;object-fit:contain}
.cave-art button{font:inherit;font-size:12px;padding:3px 8px;border:2px solid #11131a;background:#fffdf6;color:#2b2a33;cursor:pointer;margin-right:4px}
.cave-art button.del{background:#4a4b55;color:#fff}
.cave-art .warn{color:#ffb38a}
`;

/** 오른쪽 위 도구(번짐 고르기·멈춤·내 그림) + 그림 고르는 칸. onArt = 그림이 바뀌면, onBloom(mode) */
export function artTools(wrap, { modes, getMode, onBloom, onPause, onArt, canvas }) {
  const bar = document.createElement('div'); bar.className = 'cave-tools'; wrap.appendChild(bar);
  const panel = document.createElement('div'); panel.className = 'cave-art'; panel.style.display = 'none'; wrap.appendChild(panel);
  let paused = false, gray = false;
  const drawBar = () => {
    bar.innerHTML = `<span class="lbl">빛 번짐</span>${Object.entries(modes).map(([k, n]) => `<button data-b="${k}" class="${getMode() === k ? 'on' : ''}">${n}</button>`).join('')}
      <button data-p class="${paused ? 'on' : ''}">${paused ? '▶ 계속' : '⏸ 멈춤'}</button><button data-g class="${gray ? 'on' : ''}">흑백 보기</button><button data-a class="${panel.style.display === 'none' ? '' : 'on'}">🎨 내 그림</button>`;
  };
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.b) onBloom(b.dataset.b);
    if (b.dataset.p !== undefined) { paused = !paused; onPause(paused); }
    if (b.dataset.g !== undefined) { gray = !gray; if (canvas) canvas.style.filter = gray ? 'grayscale(1)' : ''; }   // 명도 점검: 밝음·중간·그늘·선이 구분되는지
    if (b.dataset.a !== undefined) { panel.style.display = panel.style.display === 'none' ? 'block' : 'none'; drawPanel(); }
    drawBar();
  });
  // 칸 안 누름이 게임 조작으로 새지 않게
  for (const el of [bar, panel]) for (const t of ['pointerdown', 'keydown']) el.addEventListener(t, (e) => e.stopPropagation());
  let warn = '';
  function drawPanel() {
    const art = loadArt();
    panel.innerHTML = `<h4>🎨 내 그림 넣어 보기</h4>
      <p>PNG(투명 배경)를 고르면 바로 게임에 나와요. 그림 1칸 = 화면 1픽셀, 고양이 키 ≈ ${Math.round(0.4 * PX_PER_M)}칸. 발광 그림(흑백)은 같은 이름 뒤에 <b>_glow</b>를 붙여 함께 골라요. 이 브라우저에 저장돼요.</p>
      ${warn ? `<p class="warn">${warn}</p>` : ''}
      ${SLOTS.map((s) => `<div class="slot"><b>${s.name}</b> <small>권장 ${s.size}칸${s.note ? ' · ' + s.note : ''}</small>
        <div class="thumbs">${artFor(s.id).map((it) => `<span><img src="${it.url}">${it.glow ? '✦발광' : ''}${it.base ? ' 기본' : ''}</span>`).join('')}</div>
        <button data-pick="${s.id}">그림 고르기</button>${(art[s.id] || []).length ? `<button class="del" data-del="${s.id}">내 그림 지우기(기본으로)</button>` : ''}</div>`).join('')}
      <input type="file" accept="image/png,image/*" multiple style="display:none">`;
  }
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.pick) {
      const inp = panel.querySelector('input[type=file]');
      inp.onchange = async () => {
        const items = await filesToItems(inp.files);
        if (!items.length) return;
        const art = loadArt(); art[b.dataset.pick] = items;
        warn = saveArt(art) ? '' : '저장 공간이 모자라 이 브라우저에 저장하지 못했어요(지금 화면에는 보여요).';
        drawPanel(); onArt();
      };
      inp.value = ''; inp.click();
    }
    if (b.dataset.del) { const art = loadArt(); delete art[b.dataset.del]; saveArt(art); warn = ''; drawPanel(); onArt(); }
  });
  drawBar();
  return { remove() { bar.remove(); panel.remove(); } };
}
