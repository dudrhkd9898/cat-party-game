# 타이틀 글자를 글꼴에서 윤곽선으로 뽑는다(글꼴 파일은 게임에 안 들어감).
#   로고(임시 이름 "냥봉섬 왕좌쟁탈전") = 케리스 케듀체 Line(OFL, KERIS). 속이 빈 글꼴이라 B 를 밑에 깔아 색을 채움 → src/title-logo.js
#   영어·숫자 = OK Mallang B(오케이티콘: 게임에 넣기 허용, 글꼴 파일 나눠 주기 금지 → 쓰는 글자 모양만) → src/en-glyph.js
# 실행: python3 make_logo.py <KERISKEDU_B.ttf> <KERISKEDU_Line.ttf> <Ok Mallang B.ttf>
import sys, os, json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src')
num = lambda v: ('%.1f' % v).rstrip('0').rstrip('.')
def path(f, ch, ox, top):   # 1em = 100, ox = 가로 0 이 될 자리, top = 세로 0 이 될 높이
    gs = f.getGlyphSet(); g = gs[f.getBestCmap()[ord(ch)]]; k = 100 / f['head'].unitsPerEm; p = SVGPathPen(gs, num)
    g.draw(TransformPen(p, (k, 0, 0, -k, -ox * k, top * k))); return p.getCommands(), g.width * k
B, L, M = (TTFont(a) for a in sys.argv[1:4])
logo = {c: dict(b=path(B, c, 450, 800)[0], l=path(L, c, 450, 800)[0]) for c in '냥봉섬왕좌쟁탈전'}
en = {}
for c in 'scantoji ' + '0123456789' + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ':
    d, w = path(M, c, 0, M['hhea'].ascent); en[c] = dict(d=d, w=round(w, 1))
H = round((M['hhea'].ascent - M['hhea'].descent) * 100 / M['head'].unitsPerEm, 1)
def save(n, s): open(os.path.join(SRC, n), 'w').write('// tools/title/make_logo.py 가 만듦. 직접 고치지 않음\n' + s)
save('title-logo.js', '// 케리스 케듀체(KERIS, OFL). b = 꽉 찬 글자, l = 선과 그림자. 가운데 0, 폭 90, 높이 -2~94(선은 106)\nexport const GLYPH = ' + json.dumps(logo, ensure_ascii=False) + ';\n')
save('en-glyph.js', f'''// OK Mallang B(오케이티콘) 글자 모양. en('scan to join') = 글자처럼 줄 안에 놓이는 그림
const G = {json.dumps(en)};
export function en(text) {{
  let x = 0; const p = [...text].map((c) => {{ const g = G[c], s = `<path transform="translate(${{x.toFixed(1)}} 0)" d="${{g.d}}"/>`; x += g.w; return s; }}).join('');
  return `<svg class="en" viewBox="0 0 ${{x.toFixed(1)}} {H}" style="height:{H/100}em;width:${{(x / 100).toFixed(3)}}em" role="img" aria-label="${{text}}" fill="currentColor">${{p}}</svg>`;
}}
''')
print(H, {c: v['w'] for c, v in en.items()})
