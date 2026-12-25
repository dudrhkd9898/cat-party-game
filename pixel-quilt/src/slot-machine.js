// 미니게임을 고르는 룰렛 기계(2026-12-25 사용자 그림): 말판 위로 떨어져 앉음 → 레버가 저절로 내려감 → 작은 창(개인전·2대2)이 먼저, 큰 원통(게임 사진)이 아슬아슬하게 멈춤 → 전구가 다 켜지고 왕관이 폴짝.
// 모양 public/props/slot.glb ← tools/props/slot/export.py. 원통은 여기서 사진을 둘러 붙여 만듦. 화면은 말판과 따로 그림(말판 장면에 빛을 더하지 않으려고).
//   const m = await loadSlot(); await m.spin(칸, {list 돌아갈 게임들, game 뽑힌 것, form(게임) → '개인전'|'2대2', shot(게임) → 사진 주소, speed, onForm(), onStop()}); m.hide()
// 전체 길이는 T 표. 빠르게 떠는 움직임과 빠른 깜빡임은 넣지 않음(사용자)
import * as THREE from 'three';
import { performance, requestAnimationFrame, setTimeout } from './pause.js';
import { loadGLB } from './load-glb.js';
import { en } from './en-glyph.js';
import { sfx } from './sfx.js';

const T = { land: 0.42, pull: 0.72, go: 0.98, form: 2.25, crawl: 2.95, end: 3.7, done: 4.7 };      // 초: 앉음, 레버, 돌기 시작, 작은 창 멈춤, 마지막 칸에서 기어감, 멈춤, 끝
const TAU = Math.PI * 2, clamp01 = (v) => Math.min(1, Math.max(0, v)), smooth = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); }, lerp = (a, b, t) => a + (b - a) * t;
const spring = (v = 0) => ({ v, d: 0, to(t, dt, w = 12, z = 0.5) { const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { this.d += (w * w * (t - this.v) - 2 * z * w * this.d) * h; this.v += this.d * h; } return this.v; } });
const CSS = `
.slotm { position: absolute; inset: 0; z-index: 5; background: #3a254266; backdrop-filter: blur(1.1cqw) saturate(1.1); -webkit-backdrop-filter: blur(1.1cqw) saturate(1.1); opacity: 0; transition: opacity .22s; pointer-events: none; } .slotm.on { opacity: 1; } .slotm canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.slotm b { position: absolute; left: 50%; bottom: 4cqh; transform: translate(-50%, 0) scale(.3); opacity: 0; padding: 1.1cqw 3.2cqw .9cqw; border-radius: 9cqw; white-space: nowrap; font: 400 4.6cqw/1.1 'Kedu', 'Jua', sans-serif; color: #a5320f; background: linear-gradient(#fffdf2, #ffeec4); box-shadow: 0 0 0 .38cqw #fff, 0 0 0 .72cqw #e9a53a, 0 .95cqw 0 .3cqw #b8741c; } .slotm.named b { opacity: 1; transform: translate(-50%, 0); transition: transform .42s cubic-bezier(.3, 1.9, .5, 1), opacity .12s; }`;

/** 한글은 케듀체, 숫자는 우리 숫자 모양으로 캔버스 가운데에 */
function write(c, text, x, y, s, fill) {
  c.font = `${s}px Kedu, Jua, sans-serif`; c.fillStyle = fill; c.textBaseline = 'middle'; const k = s * 0.0125, L = [...text].map((ch) => { if (!/[0-9A-Za-z]/.test(ch)) return { w: c.measureText(ch).width, ch }; const g = en(ch); return { p: new Path2D(/ d="([^"]+)"/.exec(g)[1]), w: +/viewBox="0 0 ([\d.]+)/.exec(g)[1] * k }; }); let at = x - L.reduce((a, q) => a + q.w, 0) / 2;
  for (const q of L) { if (q.ch) c.fillText(q.ch, at, y); else { c.save(); c.translate(at, y - 48 * k); c.scale(k, k); c.fill(q.p); c.restore(); } at += q.w; }
}
let ready = null;
export const loadSlot = () => (ready ??= build().catch((e) => { ready = null; throw e; }));

async function build() {
  const glb = await loadGLB(window.SLOT_GLB || `${window.PROPS_BASE || './props/'}slot.glb`), P = {}; glb.scene.traverse((o) => { P[o.name] ??= o; }); await document.fonts?.load?.("40px Kedu").catch(() => {});
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 16 / 9, 1, 60); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const sun = new THREE.DirectionalLight('#fff4e2', 2.0), sky = new THREE.HemisphereLight('#ffffff', '#f0dccb', 2.35); sun.position.set(-6, 11, 10); sun.target.position.set(0, 3, 0); sun.castShadow = true; sun.shadow.mapSize.setScalar(1024); sun.shadow.radius = 5; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 }); scene.add(sun, sun.target, sky);
  const M = { matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), gold: new THREE.MeshPhongMaterial({ vertexColors: true, color: '#fff6d8', specular: '#fff0b8', shininess: 38, emissive: '#7a5410', emissiveIntensity: 0.55 }), red: new THREE.MeshPhongMaterial({ vertexColors: true, specular: '#ffd9cf', shininess: 40 }) };
  const root = new THREE.Group(), box = new THREE.Group(); root.add(box); scene.add(root); for (const n of ['Body', 'Lever', 'Crown', 'EarL', 'EarR']) { box.add(P[n]); P[n].traverse((o) => { if (o.isMesh) { o.material = M[o.material.name] || M.matte; o.castShadow = o.receiveShadow = true; } }); }
  // 전구: 모양 하나를 26자리에. 둘레의 은은한 빛은 둥근 그림
  const at = JSON.parse(glb.scene.userData.bulbs || '[]').map(([x, y, z]) => new THREE.Vector3(x, z, -y)), N = at.length, o3 = new THREE.Object3D(), col = new THREE.Color(), bg = P.Bulb_; P.Bulb.position.set(0, 0, 0); P.Bulb.updateMatrixWorld(true); const bulbG = bg.geometry.clone().applyMatrix4(bg.matrixWorld);
  const bulbs = new THREE.InstancedMesh(bulbG, new THREE.MeshBasicMaterial(), N), cv = document.createElement('canvas'); cv.width = cv.height = 64; { const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.3, '#fff8'); g.addColorStop(1, '#fff0'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }
  const glow = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.78, 0.78), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), N); at.forEach((p, i) => { o3.position.copy(p); o3.updateMatrix(); bulbs.setMatrixAt(i, o3.matrix); o3.position.z += 0.13; o3.updateMatrix(); glow.setMatrixAt(i, o3.matrix); bulbs.setColorAt(i, col); glow.setColorAt(i, col); }); box.add(bulbs, glow);
  // 원통: 휜 판 여러 장. 뒤로 돌아간 판의 그림을 다음 것으로 갈아 끼움
  const reel = (r, w, n, x, y, z) => { const g = new THREE.Group(), a = TAU / n, G = new THREE.CylinderGeometry(r, r, w, 20, 1, true, -a / 2, a).rotateZ(Math.PI / 2); { const u = G.attributes.uv, q = G.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, q.getX(i) / w + 0.5, Math.atan2(q.getY(i), q.getZ(i)) / a + 0.5); } g.position.set(x, y, z); box.add(g); const L = Array.from({ length: n }, () => { const m = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ roughness: 0.75 })); m.receiveShadow = true; g.add(m); return m; });
    return { n, L, /** p = 지금 가운데에 온 판의 차례(소수), tex(차례) → 그림 */ set(p, tex) { const c = Math.round(p), h = Math.floor(n / 2); for (let s = c - h; s < c - h + n; s++) { const m = L[((s % n) + n) % n], t = tex(s); if (m.material.map !== t) { m.material.map = t; m.material.needsUpdate = true; } m.rotation.x = -(s - p) * a; } } }; };
  const big = reel(1.297, 2.97, 5, 0, 3.35, -1.47), small = reel(0.497, 2.1, 6, 0, 1.38, -0.575);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.TorusGeometry(1.297, 0.035, 10, 64).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#a8713f', roughness: 0.8 })); m.position.set(s * 1.51, 3.35, -1.47); box.add(m); }
  const paper = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#fff7e2'; g.fillRect(0, 0, w, h); draw(g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, cache = {};
  const photo = (src) => (cache[src] ??= new Promise((ok) => { const im = new Image(); im.onload = im.onerror = () => ok(paper(768, 422, (g) => { g.save(); g.beginPath(); g.roundRect(16, 12, 736, 398, 34); g.fillStyle = '#d9cdb6'; g.fill(); g.clip(); if (im.naturalWidth) { const k = Math.max(736 / im.naturalWidth, 398 / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; g.drawImage(im, 384 - w / 2, 211 - h / 2, w, h); } g.restore(); })); im.src = src; }));
  const word = (text) => (cache['#' + text] ??= paper(512, 128, (g) => write(g, text, 256, 71, 98, text === '2대2' ? '#7a4fc0' : '#d9601f')));
  // 바닥 그림자와 별 조각
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(9, 5.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), color: '#1c0d28', transparent: true, opacity: 0.5, depthWrite: false })); ground.position.set(0.1, -0.02, -1.1); scene.add(ground);
  const starS = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 0.5 : 1; starS[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } const SN = 22, stars = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(starS, { depth: 0.3, bevelSize: 0.18, bevelThickness: 0.14, bevelSegments: 2, curveSegments: 1 }).center(), new THREE.MeshPhongMaterial({ specular: '#fff', shininess: 30 }), SN), fly = Array.from({ length: SN }, (_, i) => { const a = (i / SN) * TAU + 0.2, v = 3.6 + (i * 7 % 5) * 0.5; return { x: Math.cos(a) * 2.6, y: 3.1 + Math.sin(a) * 2.2, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 + 3.2, s: 0.13 + (i * 3 % 4) * 0.025, r: i }; }); fly.forEach((f, i) => { o3.scale.setScalar(0); o3.updateMatrix(); stars.setMatrixAt(i, o3.matrix); stars.setColorAt(i, col.set(['#ffd23f', '#ffc2d4', '#cdb4f0', '#fff3b0'][i % 4])); }); o3.scale.setScalar(1); stars.frustumCulled = false; scene.add(stars);
  if (!document.getElementById('slotcss')) document.head.append(Object.assign(document.createElement('style'), { id: 'slotcss', textContent: CSS })); const el = document.createElement('div'), title = document.createElement('b'); el.className = 'slotm'; el.append(renderer.domElement, title);
  const fit = () => { const w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight); renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.position.set(0, 4.3, 19.5); cam.fov = 2 * Math.atan(Math.tan(0.222) * Math.max(1, 1.25 / cam.aspect)) * 180 / Math.PI; cam.updateProjectionMatrix(); cam.lookAt(0.15, 2.72, 0); };

  let run = 0;
  async function spin(host, { list, game, form, shot, speed = 1, onForm, onStop, before = null } = {}) {
    const me = ++run; await Promise.all(list.map((g) => photo(shot(g)))).then((L) => list.forEach((g, i) => { cache['@' + g.v] = L[i]; })); host.insertBefore(el, before); el.classList.remove('named'); title.textContent = ''; title.innerHTML = [...game.b].map((ch) => (/[0-9A-Za-z]/.test(ch) ? en(ch) : ch)).join(''); fit(); for (const k in cache) if (cache[k].isTexture) renderer.initTexture(cache[k]);
    // 돌아갈 차례: 작은 창이 멈춘 뒤에는 그 형식의 게임만 지나가고, 마지막이 뽑힌 게임
    const STEP = 15, same = list.filter((g) => form(g) === form(game)), seq = []; seq[STEP] = game;
    const put = (i, d) => { const near = [seq[i - d], seq[i - 2 * d], seq[i - 3 * d]], pool = i >= STEP - 5 && same.length > 1 ? same : list; let L = pool; for (const g of near) { const R = L.filter((x) => x !== g); if (R.length) L = R; } seq[i] = L[Math.floor(Math.random() * L.length)]; }; for (let i = STEP - 1; i >= 0; i--) put(i, -1); for (let i = STEP + 1; i < STEP + 5; i++) put(i, 1);
    const FORMS = [...new Set(list.map(form))], FS = 11 + Math.floor(Math.random() * 2), fseq = (i) => { const w = form(game), o = FORMS.find((f) => f !== w) ?? w; return (FS - i) % 2 ? o : w; }, big1 = (s) => cache['@' + seq[Math.max(0, s + (s < 0 ? seq.length : 0)) % seq.length].v], small1 = (s) => word(fseq(s));
    const roll = (t, t0, t1, n, creep) => { if (t <= t0) return -0.16 * smooth((t - T.pull - 0.04) / 0.2); if (t >= t1) return n - creep; const a = 0.16, k = 1 - a / 2, u = (t - t0) / (t1 - t0), w = (u < a ? u * u / (2 * a) : u - a / 2) / k; return lerp(-0.16, n - creep, 1 - (1 - w) ** 2.3); };
    const y = spring(9), sq = spring(1), lev = spring(), pB = spring(0), pS = spring(0), hop = spring(), earA = spring(), sway = spring(); let t = 0, last = performance.now(), was = [0, 0], done = 0; el.classList.add('on'); sfx('swish');
    return new Promise((ok) => {
      const step = (dt) => {
        const p0 = t; t += dt; const hit = (s) => p0 < s && t >= s;
        // 떨어져 앉기: 아래로 빨라지며 → 눌렸다 → 펴짐
        const fall = clamp01(t / T.land); root.position.y = t < T.land ? 8.5 * (1 - fall * fall) : 0; if (hit(T.land)) { sq.v = 0.80; sq.d = 0; earA.d = -7; sway.d = 0.9; sfx('land'); } if (t < T.land) sq.v = 1 + 0.12 * fall; else sq.to(t > T.pull + 0.16 && t < T.pull + 0.34 ? 0.93 : 1, dt, 17, 0.36);
        // 레버: 살짝 들었다가 아래로, 잠시 뒤 천천히 돌아옴
        const L = t < T.pull ? 0 : t < T.pull + 0.13 ? -0.14 : t < T.pull + 0.62 ? 1 : 0; lev.to(L, dt, L === 1 ? 26 : L < 0 ? 20 : 9, L === 1 ? 0.75 : 0.62); if (hit(T.pull + 0.15)) { sfx('lever'); sway.d -= 0.7; }
        // 원통
        const a = roll(t, T.go + 0.05, T.form, FS, 0), b0 = t < T.crawl ? roll(t, T.go, T.crawl, STEP, 0.64) : lerp(STEP - 0.64, STEP - 0.47, clamp01((t - T.crawl) / (T.end - T.crawl - 0.16))), falling = t > T.end - 0.16;
        if (t < T.form) { pS.v = a; pS.d = 0; } else { if (hit(T.form)) { pS.d = 1.5; sfx('wheel-stop', { v: 0.55 }); onForm?.(); earA.d += 2.5; } pS.to(FS, dt, 22, 0.42); }
        if (!falling) { pB.v = b0; pB.d = 0; } else pB.to(STEP, dt, 15, 0.52); small.set(pS.v, small1); big.set(pB.v, big1); const n = [Math.floor(pB.v + 0.5), Math.floor(pS.v + 0.5)]; if (n[0] !== was[0] && t < T.end + 0.3) sfx('wheel-tick'); was = n;
        // 멈춤: 전구가 다 켜지고, 왕관이 폴짝, 귀가 쫑긋, 별
        if (hit(T.end)) { done = t; sfx('wheel-stop'); sfx('get', { d: 0.06, v: 0.7 }); sq.d = 1.5; earA.d += 6; el.classList.add('named'); onStop?.(); } const u = done ? t - done : 0;
        const cu = clamp01((u - 0.05) / 0.62), cy = done ? 0.62 * 4 * cu * (1 - cu) : 0; hop.to(done && cu >= 1 ? 1 : 0, dt); P.Crown.position.y = P.Crown.userData.y + cy + 0.03 * Math.abs(sq.v - 1) * 4; P.Crown.rotation.y = TAU * smooth(cu); { const k = cu > 0 && cu < 1 ? 1 + 0.10 * Math.cos(cu * TAU) * -1 : 1; P.Crown.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k)); }
        earA.to(0, dt, 13, 0.24); sway.to(0, dt, 9, 0.28); for (const [n2, s] of [['EarL', 1], ['EarR', -1]]) { P[n2].rotation.set(earA.v * 0.10, 0, s * earA.v * 0.16); } P.Lever.rotation.x = lev.v * 2.37; box.scale.set(1 / Math.sqrt(sq.v), sq.v, 1 / Math.sqrt(sq.v)); box.rotation.set(0, -0.10 + 0.05 * Math.sin(t * 0.9) + sway.v * 0.05, sway.v * 0.035);
        const head = (t - T.go) * 0.62; for (let i = 0; i < N; i++) { const q = i / N, w = t < T.go ? 0.32 : done ? 0.86 + 0.14 * Math.cos(u * 5) : Math.max(...[0, 1, 2].map((k) => { const d = ((head + k / 3 - q) % 1 + 1) % 1; return Math.max(0, 1 - d * 7); })) * 0.85 + 0.15; bulbs.setColorAt(i, col.setRGB(lerp(0.62, 1, w), lerp(0.43, 0.93, w), lerp(0.20, 0.56, w))); glow.setColorAt(i, col.setRGB(0.72 * w * w, 0.44 * w * w, 0.11 * w * w)); } bulbs.instanceColor.needsUpdate = glow.instanceColor.needsUpdate = true;
        for (let i = 0; i < SN; i++) { const f = fly[i], v = u, k = done ? Math.min(1, v * 7) * clamp01((0.95 - v) * 3) : 0; o3.position.set(f.x + f.vx * v * (1 - 0.35 * v), f.y + f.vy * v - 5.2 * v * v, 0.9); o3.rotation.set(f.r + v * 3, f.r * 2 + v * 4, 0); o3.scale.setScalar(f.s * k); o3.updateMatrix(); stars.setMatrixAt(i, o3.matrix); } stars.instanceMatrix.needsUpdate = true; o3.rotation.set(0, 0, 0); o3.scale.setScalar(1);
        const h = root.position.y; ground.material.opacity = 0.5 * clamp01(1 - h / 9); ground.scale.setScalar(1 + h * 0.06); renderer.render(scene, cam);
      };
      window.__slot = { step, renderer, get t() { return t; }, el, root, box, P };
      const frame = () => { if (me !== run) return ok(); const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000) * speed; last = now; if (window.__slotStill == null) step(dt); if (t >= T.done) return ok(); requestAnimationFrame(frame); }; requestAnimationFrame(frame);
    });
  }
  P.Crown.userData.y = P.Crown.position.y; for (const g of ['개인전', '2대2']) word(g); renderer.setSize(16, 9, false); renderer.render(scene, cam);      // 처음 그릴 때 멈칫하지 않게 미리 한 번 addEventListener('resize', () => { if (el.isConnected) fit(); });
  return { spin, hide() { run++; el.classList.remove('on'); setTimeout(() => { if (!el.classList.contains('on')) el.remove(); }, 260); } };
}
