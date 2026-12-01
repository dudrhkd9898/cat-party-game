// glb 불러오기. 보통은 주소로 바로 받고,
// claude.ai 미리보기(artifact)처럼 glb 파일을 둘 수 없는 곳에서는 {"glb": "base64…"} 모양의 .json으로 받아 풀어서 읽는다.
// (그곳은 보안 규칙 때문에 data: 주소를 내려받을 수 없어서, glb 안에 data:로 넣는 방식은 멈춘다)
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export async function loadGLB(url, onProgress) {
  const loader = new GLTFLoader();
  if (!url.endsWith('.json')) return loader.loadAsync(url, (e) => e.total && onProgress?.(e.loaded / e.total));
  const { glb } = await (await fetch(url)).json();
  const bin = Uint8Array.from(atob(glb), (c) => c.charCodeAt(0));
  return loader.parseAsync(bin.buffer, '');
}
