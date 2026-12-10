// claude.ai artifact 용 빌드: three 라이브러리는 묶지 않고 그대로 둔다(페이지가 CDN 에서 불러옴).
// 올리는 파일을 우리가 만든 것만으로 하기 위해서다. 묶음은 tools/artifact_site.py 에 cdn:three@<버전> 을 주어 만든다.
// 실행: npx vite build --config tools/vite.artifact.mjs --outDir /tmp/dist-artifact --emptyOutDir
import base from '../vite.config.mjs';

export default { ...base, build: { ...base.build, rollupOptions: { ...base.build.rollupOptions, external: [/^three($|\/)/] } } };
