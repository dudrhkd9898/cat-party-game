// 바위 옆면의 넓고 부드러운 지층 띠 (기준 그림 art/reference/nyangbong-island-gemini-2026-12-22.png).
// 높이마다 칠하므로 떨어진 바위끼리도 띠가 이어진다. unit = 섬의 1m 가 이 장면에서 몇인지
export function rockStrata(m, unit = 1, band = [0.323, 0.212, 0.491]) {
  const old = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    old(sh, r); sh.uniforms.uStU = { value: unit };
    sh.fragmentShader = sh.fragmentShader.replace('float clayAO = 1.0;', `float clayAO = 1.0; uniform float uStU;
float stN(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(fract(sin(i * 91.7) * 4375.5), fract(sin((i + 1.0) * 91.7) * 4375.5), f); }`)
      .replace('clayAO = vColor.a; diffuseColor.a = 1.0; diffuseColor.rgb = max(diffuseColor.rgb, vec3(0.0));', `clayAO = vColor.a; diffuseColor.a = 1.0; diffuseColor.rgb = max(diffuseColor.rgb, vec3(0.0));
  { vec3 q = vClayWp / uStU;
    float z = q.y + 0.22 * sin(q.x * 0.55 + q.z * 0.3) + 0.12 * sin(q.x * 1.3 - q.z * 0.8 + 1.7);
    float k = z / 2.1, i = floor(k), f = fract(k);                                  // 2.1m 마다 밝은 띠 하나
    float c0 = 0.35 + 0.3 * stN(i * 3.1), w = 0.16 + 0.12 * stN(i * 5.3 + 9.0);      // 띠의 자리와 두께는 층마다 다름
    float s = 0.045; float band = smoothstep(c0 - w - s, c0 - w + s, f) * (1.0 - smoothstep(c0 + w - s, c0 + w + s, f));
    float side = 1.0 - smoothstep(0.75, 0.95, vClayWn.y);
    float tone = stN(i * 1.7 + 20.0) * 0.10 - 0.05;
    diffuseColor.rgb *= 1.0 + side * tone;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${band.map((v) => v.toFixed(3)).join(', ')}), band * side * 0.34); }`);
  };
  m.customProgramCacheKey = () => 'clay-strata';
  return m;
}
