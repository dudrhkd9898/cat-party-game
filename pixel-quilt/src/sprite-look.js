// 픽셀 스프라이트로 그리기 (GDC 2026 "How We Draw a 3D Sprite World: The Stylized Art of Never's End" 기법을 따라 함)
// 같은 3D 장면을
//  1) 화면 높이 약 360픽셀로 작게, 직교 카메라로 그리고(원근 없음),
//  2) 명암을 3단계로 딱 끊고(툰), 그늘은 어둡게가 아니라 차가운 색으로,
//  3) 물체 경계·깊이 차이·주름에 1픽셀 선을 긋고(선 색은 그 자리 색을 진하게),
//  4) 카메라와 고양이 위치를 픽셀 칸에 맞춘 뒤(픽셀 스내핑),
//  5) 큰 화면에 네모 픽셀 그대로 키운다.
// 원래 재질(펠트·퀼트)은 그대로 두고, 이 모드일 때만 툰 재질로 바꿔 끼운다.
import * as THREE from 'three';

const LOW_H = 360;

/** 툰 명암 3단계 (그늘, 중간, 밝음) */
function makeRamp() {
  const d = new Uint8Array([88, 88, 88, 255, 170, 170, 170, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
}

/** 물체 번호·깊이·면 방향을 그리는 재질 (선 긋기용). 뼈로 움직이는 몸, 여러 개 찍은 바늘땀도 따라감 */
function makeIdMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uId: { value: 0 } },
    vertexShader: /* glsl */`
      #include <common>
      #include <batching_pars_vertex>
      #include <skinning_pars_vertex>
      varying vec3 vN;
      varying float vZ;
      void main() {
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <defaultnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        #include <project_vertex>
        vN = normalize(transformedNormal);
        vZ = -mvPosition.z;
      }`,
    fragmentShader: /* glsl */`
      uniform float uId;
      varying vec3 vN;
      varying float vZ;
      void main() {
        vec3 n = normalize(vN);
        if (!gl_FrontFacing) n = -n;
        gl_FragColor = vec4(uId, vZ, n.x, n.y);
      }`,
    side: THREE.DoubleSide,
  });
}

/** 저해상도 그림 + 물체 정보 → 1픽셀 선을 긋고 큰 화면으로 */
function makeLineMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { tColor: { value: null }, tId: { value: null }, texel: { value: new THREE.Vector2() }, lineDark: { value: 0.6 },
      innerMode: { value: 1 }, creaseCos: { value: 0.9 }, innerDark: { value: 0.58 }, innerLight: { value: 1.3 }, uPaintOn: { value: 1 }, uPaintMode: { value: 2 }, camPix: { value: new THREE.Vector2() }, edgeCos: { value: 0.94 }, pix: { value: 0.01 }, lightView: { value: new THREE.Vector3(0.4, 0.6, 0.7).normalize() } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */`
      uniform sampler2D tColor, tId;
      uniform vec2 texel;
      uniform float lineDark, innerDark, innerLight, creaseCos, innerMode, uPaintOn, uPaintMode, edgeCos, pix;
      uniform vec2 camPix;   // 카메라 위치(작은 픽셀 단위). 무늬가 바위에 붙어 있게(카메라가 움직여도 안 미끄러지게) 더함
      float lum(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      // 금: 큰 무늬의 0.5 등고선 중 일부만 (넓은 면의 어두운 덩어리 안에서만 쓴다)
      bool crackAt(vec2 pc) { return abs(vn(pc / 7.0 + 31.0) - 0.5) < 0.035 && vn(pc / 18.0 + 77.0) > 0.66; }
      uniform vec3 lightView;   // 해 방향 (카메라 기준)
      varying vec2 vUv;
      vec3 nrm(vec4 d) { return vec3(d.z, d.w, sqrt(max(0.0, 1.0 - d.z * d.z - d.w * d.w))); }
      void main() {
        // 큰 화면의 이 픽셀이 속한 작은 픽셀의 한가운데를 읽음 (네모 픽셀 그대로)
        vec2 uv = (floor(vUv / texel) + 0.5) * texel;
        vec4 c = texture2D(tColor, uv);
        vec4 d = texture2D(tId, uv);
        float edge = 0.0, inner = 0.0, hi = 0.0, lo = 0.0;
        if (d.x > 0.5) {
          vec3 n = nrm(d);
          vec2 offs[4] = vec2[4](vec2(1.0, 0.0), vec2(-1.0, 0.0), vec2(0.0, 1.0), vec2(0.0, -1.0));
          // 번호 = 물체 × 16 + 손그림 여부 × 8 + 재질 칸
          float obj = floor(d.x / 16.0 + 0.01);
          bool painted = mod(floor(d.x / 8.0 + 0.01), 2.0) > 0.5 && uPaintOn > 0.5;
          for (int i = 0; i < 4; i++) {
            vec4 e = texture2D(tId, uv + offs[i] * texel);
            float eobj = floor(e.x / 16.0 + 0.01);
            bool other = abs(eobj - obj) > 0.5;
            // 0) 내부선: 같은 물체 안에서 재질이 바뀌는 곳 (이끼↔바위, 잎↔줄기). 한쪽에만
            if (!other && innerMode > 0.5 && e.x > 0.5 && d.x > e.x + 0.5) inner = 1.0;
            // 1) 물체 경계: 가까운 쪽에 선 (배경 쪽은 항상 멀다)
            if (other && (e.x < 0.5 || d.y < e.y - 0.02)) edge = 1.0;   // (e.x < 0.5 = 배경)
            // 2) 같은 물체 안의 깊이 차이: 가파른 면일수록 기준을 넉넉하게
            float slope = 1.0 / max(0.15, n.z);
            if (!other && e.y - d.y > 0.06 * slope * max(1.0, d.y * 0.25)) edge = 1.0;
            // 3) 인라인(능선): 같은 물체 안에서 면 방향이 꺾이는 곳 (발표의 "노멀로 능선 찾기 + 각도 기준")
            //    선이 2픽셀로 두꺼워지지 않게 한쪽에만 긋는다:
            //    어두운 선(손그림 느낌) = 그늘 쪽 면에, 밝은 선(발표 방식) = 해를 받는 쪽 면에
            if (!other && innerMode > 0.5 && !painted) {
              vec3 ne = nrm(e);
              if (dot(n, ne) < creaseCos) {
                float me = dot(n, lightView), you = dot(ne, lightView);
                if (innerMode < 1.5 ? me < you : me >= you) inner = 1.0;
              }
            }
          }
          // 4) 손그림 칠 (Low Poly Stones·Stylized Free Rocks처럼 형태를 따라):
          //    가까이에서 면이 꺾이는 곳을 찾아, 볼록한 모서리(능선)면 밝은 띠, 오목한 곳(쪼개진 틈)이면 어두운 칠.
          //    볼록/오목 판단: 꺾인 곳 너머 면이 바깥(그 방향)으로 더 기울어 있으면 볼록.
          if (painted && uPaintMode < 1.5) {
            vec2 dirs[8] = vec2[8](vec2(1,0), vec2(-1,0), vec2(0,1), vec2(0,-1), vec2(1,1), vec2(-1,1), vec2(1,-1), vec2(-1,-1));
            for (int i = 0; i < 8; i++) {
              for (int st = 1; st <= 3; st++) {
                vec4 e = texture2D(tId, uv + dirs[i] * float(st) * texel);
                if (abs(floor(e.x / 16.0 + 0.01) - obj) > 0.5) break;          // 다른 물체·배경
                if (abs(e.y - d.y) > pix * 5.0 * float(st)) break;             // 뒤쪽 다른 면 (깊이가 튐)
                vec3 ne = nrm(e);
                if (dot(n, ne) < edgeCos) {
                  float w = st == 1 ? 1.0 : st == 2 ? 0.55 : 0.25;              // 모서리에서 멀수록 옅게
                  float conv = dot(ne.xy - n.xy, normalize(dirs[i]));
                  if (conv > 0.0) hi = max(hi, w); else lo = max(lo, w);
                  break;
                }
              }
            }
          }
        }
        vec3 col = c.rgb;
        // 5) 손그림 칠 새 방식 (계단식): 모서리에서 얼마나 먼지로 칠 단계를 정한다
        //    밝은 띠(+1) / 보통(0) / 어두운 덩어리(-1) / 금(-2) 네 가지뿐, 사이 색 없음.
        //    밝은 띠는 주변에서 가장 밝은 면 색을 넘지 않게. 마지막에 밝기를 정해진 사다리에 맞춰 색 수를 줄인다.
        if (d.x > 0.5 && edge < 0.5 && inner < 0.5 && mod(floor(d.x / 8.0 + 0.01), 2.0) > 0.5 && uPaintOn > 0.5 && uPaintMode > 1.5) {   // 2 = 계단식, 3 = 계획대로(계단 없음)
          vec3 n = nrm(d);
          float obj = floor(d.x / 16.0 + 0.01);
          vec2 pc = floor(vUv / texel) + camPix;
          float dE = 99.0, dC = 99.0;          // 가장 가까운 모서리(볼록·바깥 둘레), 틈(오목)까지 거리
          vec3 maxC = col;
          vec2 dirs[8] = vec2[8](vec2(1,0), vec2(-1,0), vec2(0,1), vec2(0,-1), vec2(1,1), vec2(-1,1), vec2(1,-1), vec2(-1,-1));
          for (int i = 0; i < 8; i++) {
            for (int st = 1; st <= 6; st++) {
              vec2 o = dirs[i] * float(st);
              vec4 e = texture2D(tId, uv + o * texel);
              float dist = length(o);
              if (abs(floor(e.x / 16.0 + 0.01) - obj) > 0.5 || abs(e.y - d.y) > pix * 5.0 * float(st)) { dE = min(dE, dist); break; }
              vec3 ec = texture2D(tColor, uv + o * texel).rgb;
              if (lum(ec) > lum(maxC)) maxC = ec;
              vec3 ne = nrm(e);
              if (dot(n, ne) < edgeCos) {
                if (dot(ne.xy - n.xy, normalize(dirs[i])) > 0.0) dE = min(dE, dist); else dC = min(dC, dist);
                break;
              }
            }
          }
          // 띠 너비와 어두운 덩어리 시작점을 붓 자국처럼 들쭉날쭉하게
          float W = 1.5 + 2.5 * vn(pc / 3.0);
          float D = W + 1.5 + 2.0 * vn(pc / 5.0 + 9.0);
          float p = 0.0;
          if (dE <= W) p = 1.0;
          else if (dE > D) p = -1.0;
          if (dC <= 1.5) p = -1.0;                                   // 틈: 어두운 덩어리와 같은 정도 (검지 않게)
          if (p < -0.5) {
            if (crackAt(pc)) p = -2.0;                               // 금
            else if (crackAt(pc + vec2(0.0, -1.0))) p = 0.0;         // 금 바로 위는 밝은 테두리 (파인 자국)
          }
          if (uPaintMode > 2.5) {
            // 계획대로 방식 (계단으로 끊지 않음): 띠 = 옆의 가장 밝은 면 색, 가운데·틈 = 15% 어둡게, 금 = 40% 어둡게
            if (p > 0.5) col = mix(col, maxC, 0.9);
            else if (p < -1.5) col *= 0.6;
            else if (p < -0.5) col *= 0.85;
          } else {
          float L = max(lum(col), 1e-3);
          float tL = L * pow(1.16, p);
          if (p > 0.5) tL = min(tL, lum(maxC) * 1.04);               // 밝은 띠는 가장 밝은 면 색 정도까지만
          // 밝기 사다리: 16%씩 띄운 단계에만 맞춰 색 수를 줄인다 (제한된 팔레트)
          float s = log(1.16);
          tL = exp(floor(log(tL) / s + 0.5) * s);
          col *= tL / L;
          if (p > 0.5) col = mix(col, col * vec3(1.04, 1.0, 0.94), 0.6);   // 밝은 쪽은 살짝 따뜻하게
          }
        }
        // 선 색 = 그 자리 색을 진하고 살짝 진하게(채도 올림)
        vec3 dark = pow(col, vec3(1.6)) * lineDark;
        if (edge > 0.5) col = dark;
        else if (inner > 0.5) col = innerMode < 1.5 ? col * innerDark : min(col * innerLight + 0.04, vec3(1.0));
        else if (lo > hi) col = mix(col, pow(col, vec3(1.5)) * 0.62, lo);           // 틈: 어둡고 진하게
        else if (hi > 0.0) col = min(col * (1.0 + 0.34 * hi) + 0.03 * hi, vec3(1.0));   // 모서리: 밝게
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  });
}

export function createSpriteLook(renderer, scene, { orthoHeight = 3.0 } = {}) {
  const ramp = makeRamp();
  const idMat = makeIdMaterial();
  const lineMat = makeLineMaterial();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lineMat);
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene(); quadScene.add(quad);
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  let colorRT = null, idRT = null, lowW = 0, lowH = LOW_H;

  function resize() {
    const size = renderer.getSize(new THREE.Vector2());
    // 큰 화면이 작은 그림의 정수 배가 되도록 높이를 고름 (1080 → 360, 800 → 400)
    const k = Math.max(1, Math.round(size.y / LOW_H));
    lowH = Math.round(size.y / k); lowW = Math.round(lowH * size.x / size.y);
    colorRT?.dispose(); idRT?.dispose();
    colorRT = new THREE.WebGLRenderTarget(lowW, lowH, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, samples: 0 });
    colorRT.texture.colorSpace = THREE.SRGBColorSpace;
    idRT = new THREE.WebGLRenderTarget(lowW, lowH, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    lineMat.uniforms.tColor.value = colorRT.texture;
    lineMat.uniforms.tId.value = idRT.texture;
    lineMat.uniforms.texel.value.set(1 / lowW, 1 / lowH);
    const aspect = lowW / lowH;
    camera.top = orthoHeight / 2; camera.bottom = -orthoHeight / 2;
    camera.left = -orthoHeight * aspect / 2; camera.right = orthoHeight * aspect / 2;
    camera.updateProjectionMatrix();
  }

  // ---------- 재질 바꿔 끼우기 ----------
  const pairs = [];   // [원래 재질, 툰 재질]
  const cache = new Map();
  // ---------- 손그림 채색 (Low Poly Stones·Stylized Free Rocks처럼) ----------
  // 형태를 따라 칠한다: 볼록한 모서리는 밝은 띠, 쪼개진 틈(오목)은 어둡게(선 그리는 단계에서), 면마다 밝기를 살짝 다르게(재질 단계).
  // 무늬는 월드 위치로 정해서 같은 바위는 늘 같은 무늬. 물체(또는 부모)에 userData.paint = 'rock'(얼룩+금) 또는 'plain'(얼룩만)을 달면 켜진다.
  const paintU = { uPaint: { value: 1 }, uPaintScale: { value: 2.6 }, uFacetSmooth: { value: 0 } };
  const PAINT_VERT_PARS = 'varying vec3 vPaintPos;\n';
  const PAINT_FRAG_PARS = /* glsl */`
    varying vec3 vPaintPos;
    uniform float uPaint, uPaintScale, uFacetSmooth;
    float ph(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float pn(vec3 x) {   // 값 잡음
      vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(ph(i), ph(i + vec3(1,0,0)), f.x), mix(ph(i + vec3(0,1,0)), ph(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(ph(i + vec3(0,0,1)), ph(i + vec3(1,0,1)), f.x), mix(ph(i + vec3(0,1,1)), ph(i + vec3(1,1,1)), f.x), f.y), f.z);
    }
    vec3 paintColor(vec3 c) {
      if (uPaint < 0.5) return c;
      // 면(삼각형)마다 밝기를 조금씩 다르게: 손으로 면을 하나씩 칠한 느낌. 무작위 얼룩은 쓰지 않는다
      vec3 fn = normalize(cross(dFdx(vPaintPos), dFdy(vPaintPos)));
      float h = ph(floor(fn * 4.0 + 0.5) * 1.7 + 0.5);   // 같은 방향의 면은 같은 밝기 (한 면 안에서는 얼룩지지 않음)
      float tone = uFacetSmooth > 0.5 ? 1.0 + 0.08 * (2.0 * h - 1.0) : (h < 0.33 ? 0.95 : h > 0.66 ? 1.04 : 1.0);
      return c * tone;
    }`;
  function addPaint(t, kind) {
    t.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, paintU);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + PAINT_VERT_PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\n  vPaintPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PAINT_FRAG_PARS + '\n').replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = paintColor(diffuseColor.rgb);');
    };
    t.customProgramCacheKey = () => 'paint-' + kind;
    return t;
  }
  /** 손그림 칠: on 켜기/끄기, mode 1 = 지난 방식(모서리 선), 2 = 계단식(모서리 거리로 띠/보통/덩어리), 3 = 계획대로(계단 없이 옆 밝은 면 색·15% 어둡게) */
  function setPaint({ on, mode, scale, edge } = {}) {
    if (on !== undefined) { paintU.uPaint.value = on ? 1 : 0; lineMat.uniforms.uPaintOn.value = on ? 1 : 0; }
    if (mode !== undefined) { lineMat.uniforms.uPaintMode.value = mode; paintU.uFacetSmooth.value = mode === 3 ? 1 : 0; }
    if (edge !== undefined) lineMat.uniforms.edgeCos.value = Math.cos(edge * Math.PI / 180);
    if (scale !== undefined) paintU.uPaintScale.value = scale;
  }

  function toonOf(m, noMap = false, paint = false) {
    if (paint) {   // 손그림 채색판은 따로 만들어 둔다
      const pk = m.uuid + ':paint:' + paint;
      if (cache.has(pk)) return cache.get(pk);
      const base = toonOf(m, noMap);
      const t = base === m ? m : addPaint(base.clone(), paint);
      if (t !== m) pairs.push([m, t]);
      cache.set(pk, t);
      return t;
    }
    const key = noMap ? m.uuid + ':nomap' : m;
    if (cache.has(key)) return cache.get(key);
    let t;
    if (m.isMeshBasicMaterial || m.isShaderMaterial || m.isMeshNormalMaterial) t = m;   // 빛 안 받는 것(눈 반짝이 등)은 그대로
    else {
      t = new THREE.MeshToonMaterial({
        color: m.color ? m.color.clone() : new THREE.Color(1, 1, 1),
        map: noMap ? null : (m.map || null),   // 고양이 펠트 결(얼룩 무늬)은 픽셀에선 지글거려서 뺌
        vertexColors: !!m.vertexColors,
        gradientMap: ramp,
        transparent: m.transparent, opacity: m.opacity, side: m.side, flatShading: !!m.flatShading, alphaTest: m.alphaTest || 0,
        emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0, 0, 0),
      });
      // 반질반질한 단추 눈은 아주 어둡게 + 반짝이는 따로 붙어 있음
      if (m.clearcoat > 0.5) t.color.multiplyScalar(0.8);
      pairs.push([m, t]);
    }
    cache.set(key, t);
    return t;
  }
  let nextId = 1;
  function prepare(root) {
    root.traverse((o) => {
      if (!o.isMesh || o.userData.spriteReady) return;
      o.userData.spriteReady = true;
      o.userData.feltMat = o.material;
      // 고양이(뼈로 움직이는 몸)는 펠트 결 무늬 없이 색만
      let cat = false; for (let p = o; p; p = p.parent) if (p.userData.spriteId > 9000) cat = true;
      let paint = false; for (let p = o; p && !paint; p = p.parent) if (p.userData.paint) paint = p.userData.paint === true ? 'rock' : p.userData.paint;
      o.userData.paintKind = paint;
      o.userData.toonMat = Array.isArray(o.material) ? o.material.map((m) => toonOf(m, cat, paint)) : toonOf(o.material, cat, paint);
      // 한 물체(고양이 한 마리, 퀼트 조각 하나)는 같은 번호: 부모가 번호를 정해 두면 그걸 씀
      let p = o, id = 0;
      while (p && !id) { id = p.userData.spriteId || 0; p = p.parent; }
      o.userData.oid = id || nextId++;
      const prev = o.onBeforeRender;
      o.onBeforeRender = function (r, s, c, g, mat, grp) {
        // 번호 = 물체 번호 × 8 + 재질 칸 번호 (같은 물체 안 재질 경계에도 선을 긋기 위해)
        if (mat === idMat) { idMat.uniforms.uId.value = this.userData.oid * 16 + (this.userData.paintKind ? 8 : 0) + ((grp && grp.materialIndex) || 0) % 8; idMat.uniformsNeedUpdate = true; }
        prev?.call(this, r, s, c, g, mat, grp);
      };
    });
  }
  function useToon(on) {
    scene.traverse((o) => { if (o.isMesh && o.userData.spriteReady) o.material = on ? o.userData.toonMat : o.userData.feltMat; });
  }
  /** 원래 재질의 번쩍임(맞았을 때)을 툰 재질에도 */
  function syncFlash() { for (const [m, t] of pairs) if (m.emissive) { t.emissive.copy(m.emissive); t.emissiveIntensity = m.emissiveIntensity; } }

  // ---------- 픽셀 스내핑 ----------
  const right = new THREE.Vector3(), up = new THREE.Vector3(), fwd = new THREE.Vector3();
  const pixel = () => orthoHeight / lowH;
  /** 카메라를 자리 잡고(바라볼 점, 앞쪽 방향), 화면 픽셀 칸에 맞춘다. 어떤 화면 크기에서도 같은 그림이 나오게 */
  function placeCamera(target, dir) {
    camera.position.copy(target).addScaledVector(dir, -20);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    camera.matrixWorld.extractBasis(right, up, fwd);
    const ps = pixel();
    const p = camera.position;
    let x = p.dot(right) / ps, y = p.dot(up) / ps;
    const z = p.dot(fwd);
    x = Math.round(x); y = Math.round(y);
    lineMat.uniforms.camPix.value.set(x, y);
    if (lowW & 1) x -= 0.5;
    if (lowH & 1) y -= 0.5;
    p.copy(right).multiplyScalar(x * ps).addScaledVector(up, y * ps).addScaledVector(fwd, z);
    camera.updateMatrixWorld();
  }
  /** 물체 뿌리 위치를 픽셀 칸에 맞춰서 같은 자세면 항상 같은 모양이 나오게 */
  function snap(obj) {
    const ps = pixel(), p = obj.position;
    const x = p.dot(right), y = p.dot(up);
    p.addScaledVector(right, Math.round(x / ps) * ps - x).addScaledVector(up, Math.round(y / ps) * ps - y);
  }

  /** 인라인(안쪽 능선 선): mode 0 끔, 1 어두운 선(손그림), 2 밝은 선(발표 방식). angle = 이보다 많이 꺾인 곳에 선(도) */
  function setInner({ mode, angle } = {}) {
    if (mode !== undefined) lineMat.uniforms.innerMode.value = mode;
    if (angle !== undefined) lineMat.uniforms.creaseCos.value = Math.cos(angle * Math.PI / 180);
  }
  /** 해(주광) 방향: 빛이 오는 쪽을 가리키는 월드 방향 */
  const sunWorld = new THREE.Vector3(6, 9, 9).normalize();   // 말판의 해와 같은 방향
  function setSun(dir) { sunWorld.copy(dir).normalize(); }

  const clear = new THREE.Color();
  function render() {
    lineMat.uniforms.pix.value = pixel();
    lineMat.uniforms.lightView.value.copy(sunWorld).transformDirection(camera.matrixWorldInverse);
    syncFlash();
    const bg = scene.background;
    // 1) 색 (툰)
    renderer.setRenderTarget(colorRT);
    renderer.clear();
    renderer.render(scene, camera);
    // 2) 물체 번호·깊이·면 방향 (배경은 0)
    scene.background = null;
    scene.overrideMaterial = idMat;
    renderer.getClearColor(clear); const a = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(idRT);
    renderer.clear();
    idMat.uniforms.uId.value = 0;
    renderer.render(scene, camera);
    scene.overrideMaterial = null;
    scene.background = bg;
    renderer.setClearColor(clear, a);
    // 3) 선 긋고 큰 화면으로
    renderer.setRenderTarget(null);
    renderer.render(quadScene, quadCam);
  }

  /** 확대·축소: 보이는 세로 길이(월드 단위)를 바꾼다. 픽셀 크기도 같이 바뀜 */
  function setOrthoHeight(h) {
    if (h === orthoHeight) return;
    orthoHeight = h;
    const aspect = lowW / lowH;
    camera.top = h / 2; camera.bottom = -h / 2; camera.left = -h * aspect / 2; camera.right = h * aspect / 2;
    camera.updateProjectionMatrix();
  }
  /** 월드 위치 → 화면 위치(CSS 픽셀) */
  const tmpV = new THREE.Vector3();
  function toScreen(p) {
    tmpV.copy(p).project(camera);
    const s = renderer.getSize(new THREE.Vector2());
    return [(tmpV.x * 0.5 + 0.5) * s.x, (-tmpV.y * 0.5 + 0.5) * s.y];
  }
  resize();
  return { camera, prepare, setInner, setSun, setPaint, setOrthoHeight, toScreen, get orthoHeight() { return orthoHeight; }, useToon, placeCamera, snap, render, resize, get pixel() { return pixel(); }, get size() { return [lowW, lowH]; } };
}
