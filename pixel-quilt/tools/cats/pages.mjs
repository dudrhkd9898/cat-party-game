// 새 고양이 시험 주소(2026-12-24): game/cats.html(TV) + game/cats-join.html(휴대폰). 지금 쓰는 game/title.html·join.html 과 그 파일들은 건드리지 않고 옆에 더함. tools/build-cats.sh 가 부름
// title.html·join.html 을 그대로 베끼고, 주소에 ?cat=half 가 없으면 붙이고, QR 이 새 휴대폰 화면을 가리키게 한 줄만 더한다. 새 고양이가 기본이 되면 이 파일과 vite.cats.config.mjs·build-cats.sh 는 지움
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const head = (js) => `<head>\n    <script>${js}</script>`, add = "if (new URLSearchParams(location.search).get('cat') !== 'half') { const u = new URL(location.href); u.searchParams.set('cat', 'half'); history.replaceState(null, '', u); }";
for (const [from, to, js] of [['title.html', 'cats.html', `${add} window.JOIN_PAGE = 'cats-join.html';`], ['join.html', 'cats-join.html', add]]) {
  const s = fs.readFileSync(path.join(root, from), 'utf8'); if (!s.includes('<head>')) throw new Error(`${from}: <head> 가 없음`); fs.writeFileSync(path.join(root, to), s.replace('<head>', head(js)));
}
