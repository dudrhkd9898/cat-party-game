# 타이틀 글자(임시 이름 "냥봉섬 왕좌쟁탈전")를 Bagel Fat One(OFL) 글꼴에서 윤곽선으로 뽑아 src/title-logo.js 로 저장한다.
# 실행: python3 make_logo.py <BagelFatOne-Regular.ttf>
import sys, os, json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
f = TTFont(sys.argv[1]); gs = f.getGlyphSet(); cm = f.getBestCmap(); u = f['head'].unitsPerEm; out = {}
for ch in '냥봉섬왕좌쟁탈전':
    g = gs[cm[ord(ch)]]; b = BoundsPen(gs); g.draw(b); x0, y0, x1, y1 = b.bounds; k = 100 / u
    p = SVGPathPen(gs, lambda v: ('%.1f' % v).rstrip('0').rstrip('.')); g.draw(TransformPen(p, (k, 0, 0, -k, -(x0 + x1) / 2 * k, y1 * k)))   # 가로 가운데 0, 위 0
    out[ch] = dict(d=p.getCommands(), w=round((x1 - x0) * k, 1), h=round((y1 - y0) * k, 1))
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'title-logo.js'), 'w').write('// tools/title/make_logo.py 가 만듦(Bagel Fat One, OFL). 직접 고치지 않음\nexport const GLYPH = ' + json.dumps(out, ensure_ascii=False) + ';\n')
print({c: (v['w'], v['h']) for c, v in out.items()})
