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
  return rampTex(d, 3);
}
/** 바위(손그림 선 물체)용 촘촘한 명암 (2026-12-02 사용자 요청: 픽셀에서도 면 방향에 따른 밝기 차이가 남게).
 *  그늘(빛 반대쪽)은 한 단계, 빛 받는 쪽은 8단계로 끊는다. 여전히 계단이라 픽셀 느낌은 유지 */
function makeFineRamp() {
  const v = [96, 96, 96, 96, 96, 96, 96, 96, 132, 150, 168, 186, 204, 222, 240, 255];
  const d = new Uint8Array(v.flatMap((x) => [x, x, x, 255]));
  return rampTex(d, v.length);
}
function rampTex(d, n) {
  const t = new THREE.DataTexture(d, n, 1, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
}

const WHITE = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); WHITE.needsUpdate = true;

/** 물체 번호·깊이·면 방향을 그리는 재질 (선 긋기용). 뼈로 움직이는 몸, 여러 개 찍은 바늘땀도 따라감 */
function makeIdMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uId: { value: 0 }, uCut: { value: WHITE }, uCutOn: { value: 0 } },
    vertexShader: /* glsl */`
      #include <common>
      #include <batching_pars_vertex>
      #include <skinning_pars_vertex>
      varying vec3 vN;
      varying float vZ;
      varying vec2 vCutUv;
      void main() {
        vCutUv = uv;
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
      uniform sampler2D uCut;
      uniform float uCutOn;
      varying vec3 vN;
      varying float vZ;
      varying vec2 vCutUv;
      void main() {
        // 오려 낸 그림(풀·잎 카드): 투명한 곳은 번호·깊이에도 안 그림 → 네모 테두리에 선이 안 생김
        if (uCutOn > 0.5 && texture2D(uCut, vCutUv).a < 0.5) discard;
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
    uniforms: { tColor: { value: null }, tId: { value: null }, texel: { value: new THREE.Vector2() }, lineDark: { value: 0.6 }, depthK: { value: 0.06 },
      innerMode: { value: 1 }, creaseCos: { value: 0.9 }, innerDark: { value: 0.58 }, innerLight: { value: 1.3 }, uPaintOn: { value: 1 }, uPaintDark: { value: 1 }, hiLit: { value: 0.55 }, hiGain: { value: 1.3 }, edgeCos: { value: 0.94 }, pix: { value: 0.01 }, hazeOn: { value: 0 }, hazeColor: { value: new THREE.Color('#a9cdef') }, hazeNear: { value: 30 }, hazeFar: { value: 70 }, hazeMax: { value: 0.75 }, lightView: { value: new THREE.Vector3(0.4, 0.6, 0.7).normalize() } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */`
      uniform sampler2D tColor, tId;
      uniform vec2 texel;
      uniform float depthK, lineDark, innerDark, innerLight, creaseCos, innerMode, uPaintOn, uPaintDark, edgeCos, hiLit, hiGain, pix, hazeOn, hazeNear, hazeFar, hazeMax;
      uniform vec3 hazeColor;
      uniform vec3 lightView;   // 해 방향 (카메라 기준)
      varying vec2 vUv;
      vec3 nrm(vec4 d) { return vec3(d.z, d.w, sqrt(max(0.0, 1.0 - d.z * d.z - d.w * d.w))); }
      void main() {
        // 큰 화면의 이 픽셀이 속한 작은 픽셀의 한가운데를 읽음 (네모 픽셀 그대로)
        vec2 uv = (floor(vUv / texel) + 0.5) * texel;
        vec4 c = texture2D(tColor, uv);
        vec4 d = texture2D(tId, uv);
        float edge = 0.0, inner = 0.0, hi = 0.0, lo = 0.0;
        bool noLine = false;   // userData.noLine 을 단 물체: 외곽선·내부선 없음(손그림 선은 그대로)
        if (d.x > 0.5) {
          vec3 n = nrm(d);
          vec2 offs[4] = vec2[4](vec2(1.0, 0.0), vec2(-1.0, 0.0), vec2(0.0, 1.0), vec2(0.0, -1.0));
          // 번호 = 물체 × 32 + 손그림 여부 × 16 + 외곽선 없음 × 8 + 재질 칸
          float obj = floor(d.x / 32.0 + 0.01);
          bool painted = mod(floor(d.x / 16.0 + 0.01), 2.0) > 0.5 && uPaintOn > 0.5;
          noLine = mod(floor(d.x / 8.0 + 0.01), 2.0) > 0.5;
          for (int i = 0; i < 4; i++) {
            vec4 e = texture2D(tId, uv + offs[i] * texel);
            float eobj = floor(e.x / 32.0 + 0.01);
            bool other = abs(eobj - obj) > 0.5;
            // 0) 내부선: 같은 물체 안에서 재질이 바뀌는 곳 (이끼↔바위, 잎↔줄기). 한쪽에만
            if (!other && innerMode > 0.5 && e.x > 0.5 && d.x > e.x + 0.5) inner = 1.0;
            // 1) 물체 경계: 가까운 쪽에 선 (배경 쪽은 항상 멀다)
            if (other && (e.x < 0.5 || d.y < e.y - 0.02)) edge = 1.0;   // (e.x < 0.5 = 배경)
            // 2) 같은 물체 안의 깊이 차이: 가파른 면일수록 기준을 넉넉하게
            float slope = 1.0 / max(0.15, n.z);
            if (!other && e.y - d.y > depthK * slope * max(1.0, d.y * 0.25)) edge = 1.0;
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
          // 4) 손그림 선 (userData.paint 를 단 물체, 2026-12-02 사용자 결정):
          //    오목한 틈 = 어두운 선, 해를 바로 받는 볼록 모서리 = 밝은 선, 중간 밝기의 모서리 = 선 없음.
          //    볼록/오목: 꺾인 곳 너머 면이 바깥(그 방향)으로 더 기울면 볼록. 선은 한쪽에만 1픽셀.
          if (painted) {
            for (int i = 0; i < 4; i++) {
              vec2 o = offs[i];
              vec4 e = texture2D(tId, uv + o * texel);
              if (abs(floor(e.x / 32.0 + 0.01) - obj) > 0.5) continue;   // 다른 물체·배경
              if (abs(e.y - d.y) > pix * 5.0) continue;                  // 뒤쪽 다른 면
              vec3 ne = nrm(e);
              if (dot(n, ne) >= edgeCos) continue;                       // 꺾이지 않음
              float me = dot(n, lightView), you = dot(ne, lightView);
              if (dot(ne.xy - n.xy, o) > 0.0) {
                // 볼록 모서리: 모서리 자체가 해를 정면으로 받을 때만, 해 쪽 면에 밝은 선
                if (dot(normalize(n + ne), lightView) > hiLit && me >= you) hi = 1.0;
              } else if (me < you || (me == you && o.x + o.y > 0.0)) {
                lo = 1.0;                                                // 오목한 틈: 그늘 쪽 면에 어두운 선
              }
            }
          }
        }
        if (noLine) { edge = 0.0; inner = 0.0; }
        vec3 col = c.rgb;
        // 선 색 = 그 자리 색을 진하고 살짝 진하게(채도 올림)
        vec3 dark = pow(col, vec3(1.6)) * lineDark;
        if (edge > 0.5) col = dark;
        else if (inner > 0.5) col = innerMode < 1.5 ? col * innerDark : min(col * innerLight + 0.04, vec3(1.0));
        else if (lo > 0.5 && uPaintDark > 0.5) col = pow(col, vec3(1.3)) * 0.68;                          // 틈: 어둡고 진한 선
        else if (hi > 0.5) col = min(col * hiGain, vec3(1.0)) * vec3(1.03, 1.0, 0.95);  // 밝은 모서리: 그 면보다 한 단계만 밝게(하얗게 튀지 않게), 살짝 따뜻하게
        // 5) 공기(먼 곳은 하늘색으로): 발표처럼 0/25/50/75% 계단으로 섞음 (선까지 함께)
        if (hazeOn > 0.5 && d.x > 0.5) {
          float h = clamp((d.y - hazeNear) / (hazeFar - hazeNear), 0.0, 1.0) * hazeMax;
          // 계단 경계는 바둑판으로 섞어 띠가 딱 끊겨 보이지 않게 (픽셀 아트의 디더)
          float chk = mod(floor(uv.x / texel.x) + floor(uv.y / texel.y), 2.0);
          h = floor(h * 4.0 + (chk - 0.5) * 0.35 + 0.0001) / 4.0;
          h = max(h, 0.0);
          col = mix(col, hazeColor, h);
        }
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  });
}

export function createSpriteLook(renderer, scene, { orthoHeight = 3.0, lowH: targetH = LOW_H } = {}) {   // lowH: 화면 높이 픽셀 수(기본 360)
  const ramp = makeRamp();
  const fineRamp = makeFineRamp();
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
    const k = Math.max(1, Math.round(size.y / targetH));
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
  // ---------- 손그림 선 ----------
  // 물체(또는 부모)에 userData.paint 를 달면 선 그리는 단계에서 손그림 선을 긋는다(위 셰이더 4번). 재질 색은 그대로(같은 면은 같은 색).
  /** on 켜기/끄기, edge = 이보다 많이 꺾인 곳만 모서리로 봄(도), lit = 밝은 선을 그을 만큼 해를 받는 정도(0~1), gain = 밝은 선 밝기(면 색 × gain) */
  /** dark = false 이면 오목한 틈의 어두운 선은 긋지 않고 밝은 모서리 선만 (그림 절벽: 모서리엔 밝은 선만) */
  function setPaint({ on, edge, lit, gain, dark } = {}) {
    if (dark !== undefined) lineMat.uniforms.uPaintDark.value = dark ? 1 : 0;
    if (gain !== undefined) lineMat.uniforms.hiGain.value = gain;
    if (on !== undefined) lineMat.uniforms.uPaintOn.value = on ? 1 : 0;
    if (edge !== undefined) lineMat.uniforms.edgeCos.value = Math.cos(edge * Math.PI / 180);
    if (lit !== undefined) lineMat.uniforms.hiLit.value = lit;
  }

  /** 같은 물체 안 깊이 차이 선의 기준(클수록 가파른 면에 선이 덜 생김, 기본 0.06) */
  function setDepthLine(k) { lineMat.uniforms.depthK.value = k; }
  /** 공기(거리 안개): on, color(색 이름), near·far(카메라에서 거리), max(가장 먼 곳 섞는 정도). 계단 4단계 */
  function setHaze({ on, color, near, far, max } = {}) {
    const u = lineMat.uniforms;
    if (on !== undefined) u.hazeOn.value = on ? 1 : 0;
    if (color !== undefined) u.hazeColor.value.set(color);   // 계산용(선형) 색으로 들어감
    if (near !== undefined) u.hazeNear.value = near;
    if (far !== undefined) u.hazeFar.value = far;
    if (max !== undefined) u.hazeMax.value = max;
  }

  function toonOf(m, noMap = false, fine = false) {
    const key = (noMap || fine) ? m.uuid + (noMap ? ':nomap' : '') + (fine ? ':fine' : '') : m;
    if (cache.has(key)) return cache.get(key);
    let t;
    if (m.isMeshBasicMaterial || m.isShaderMaterial || m.isMeshNormalMaterial) t = m;   // 빛 안 받는 것(눈 반짝이 등)은 그대로
    else {
      t = new THREE.MeshToonMaterial({
        color: m.color ? m.color.clone() : new THREE.Color(1, 1, 1),
        map: noMap ? null : (m.map || null),   // 고양이 펠트 결(얼룩 무늬)은 픽셀에선 지글거려서 뺌
        vertexColors: !!m.vertexColors,
        gradientMap: fine ? fineRamp : ramp,
        transparent: m.transparent, opacity: m.opacity, side: m.side, flatShading: !!m.flatShading, alphaTest: m.alphaTest || 0, alphaMap: m.alphaMap || null,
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
  const glass = [];
  function prepare(root) {
    root.traverse((o) => {
      if (!o.isMesh || o.userData.spriteReady) return;
      o.userData.spriteReady = true;
      if (o.userData.glass) glass.push(o);   // 투명한 것(해먹 반구): 색만 비치고 선·번호는 안 그림
      o.userData.feltMat = o.material;
      // 고양이(뼈로 움직이는 몸)는 펠트 결 무늬 없이 색만
      let cat = false; for (let p = o; p; p = p.parent) if (p.userData.spriteId > 9000) cat = true;
      let paint = false; for (let p = o; p && !paint; p = p.parent) if (p.userData.paint) paint = p.userData.paint === true ? 'rock' : p.userData.paint;
      o.userData.paintKind = paint;
      let noLine = false; for (let p = o; p && !noLine; p = p.parent) if (p.userData.noLine) noLine = true;
      o.userData.noLineKind = noLine;
      o.userData.toonMat = Array.isArray(o.material) ? o.material.map((m) => toonOf(m, cat, !!paint)) : toonOf(o.material, cat, !!paint);
      // 한 물체(고양이 한 마리, 퀼트 조각 하나)는 같은 번호: 부모가 번호를 정해 두면 그걸 씀
      let p = o, id = 0;
      while (p && !id) { id = p.userData.spriteId || 0; p = p.parent; }
      o.userData.oid = id || nextId++;
      const prev = o.onBeforeRender;
      o.onBeforeRender = function (r, s, c, g, mat, grp) {
        // 번호 = 물체 번호 × 32 + 손그림 × 16 + 외곽선 없음 × 8 + 재질 칸 번호 (같은 물체 안 재질 경계에도 선을 긋기 위해)
        if (mat === idMat) {
          idMat.uniforms.uId.value = this.userData.oid * 32 + (this.userData.paintKind ? 16 : 0) + (this.userData.noLineKind ? 8 : 0) + ((grp && grp.materialIndex) || 0) % 8;
          const cut = this.userData.cutMap || null;          // 투명 부분이 있는 그림 카드
          idMat.uniforms.uCut.value = cut || WHITE; idMat.uniforms.uCutOn.value = cut ? 1 : 0;
          idMat.uniformsNeedUpdate = true;
        }
        prev?.call(this, r, s, c, g, mat, grp);
      };
    });
  }
  /** 준비된 물체의 재질을 바꿀 때 (툰 재질도 함께 바꿈) */
  function setMaterial(o, m) {
    o.material = m;
    if (o.userData.spriteReady) { const f = !!o.userData.paintKind; o.userData.feltMat = m; o.userData.toonMat = Array.isArray(m) ? m.map((x) => toonOf(x, false, f)) : toonOf(m, false, f); }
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
  /** target: 선까지 그린 결과를 넣을 곳(기본 = 화면) */
  function render(target = null) {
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
    for (const g of glass) g.visible = false;
    renderer.getClearColor(clear); const a = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(idRT);
    renderer.clear();
    idMat.uniforms.uId.value = 0;
    renderer.render(scene, camera);
    scene.overrideMaterial = null;
    for (const g of glass) g.visible = true;
    scene.background = bg;
    renderer.setClearColor(clear, a);
    // 3) 선 긋고 큰 화면으로
    renderer.setRenderTarget(target);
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
  return { camera, setDepthLine, prepare, setMaterial, setInner, setSun, setPaint, setHaze, setOrthoHeight, toScreen, get orthoHeight() { return orthoHeight; }, useToon, placeCamera, snap, render, resize, get pixel() { return pixel(); }, get size() { return [lowW, lowH]; } };
}
