# 냥봉섬: 그림 여러 장을 휴대폰에서 보기 좋게 세로로 이어 붙인다(그림마다 제목 띠, 가로 1080).
# 실행: python3 sheet.py <결과.png|jpg> "제목|설명|그림 파일" ["제목|설명|그림 파일" ...]
#   설명은 비워도 된다("제목||그림"). 그림 파일은 art/island/ 기준 또는 전체 경로.
#   PIX=1 → 그림을 56색으로 줄이고 3배로 키운 뒤 맞춘다(640×360으로 찍은 그림을 게임 화면 느낌으로)
import os, sys
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(HERE, '..', '..', '..', 'art', 'island')
FB = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'; FR = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
def font(sz, bold=True): return ImageFont.truetype(FB if bold else FR, sz, index=1)
W = 1080

def panel(title, sub, path):
    im = Image.open(path if os.path.isabs(path) else os.path.join(ART, path)).convert('RGB')
    if os.environ.get('PIX'):
        im = im.quantize(56, dither=Image.Dither.NONE).convert('RGB').resize((im.width * 3, im.height * 3), Image.NEAREST)
    im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
    bar = Image.new('RGB', (W, 78 if sub else 56), (34, 30, 38)); d = ImageDraw.Draw(bar)
    d.text((22, 8), title, font=font(30), fill=(255, 244, 214))
    if sub: d.text((22, 47), sub, font=font(21, False), fill=(205, 196, 210))
    out = Image.new('RGB', (W, bar.height + im.height)); out.paste(bar, (0, 0)); out.paste(im, (0, bar.height))
    return out

if __name__ == '__main__':
    out = sys.argv[1] if os.path.isabs(sys.argv[1]) else os.path.join(ART, sys.argv[1])
    parts = [panel(*a.split('|')) for a in sys.argv[2:]]
    sheet = Image.new('RGB', (W, sum(p.height for p in parts) + 10 * (len(parts) - 1)), (34, 30, 38)); y = 0
    for p in parts: sheet.paste(p, (0, y)); y += p.height + 10
    if out.lower().endswith(('.jpg', '.jpeg')): sheet.save(out, quality=88, optimize=True)
    else: sheet.save(out, optimize=True)
    print('그림', os.path.basename(out), sheet.size)
