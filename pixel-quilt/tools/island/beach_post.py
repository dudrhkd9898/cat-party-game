# 해변 렌더(beach_v1_raw.png)를 56색으로 줄이고 3배 확대 + 칸 번호 표시 → beach_v1.png (art/island/에서 실행)
import json, sys
from PIL import Image, ImageDraw, ImageFont
v = sys.argv[1] if len(sys.argv) > 1 else 'v1'
im = Image.open(f'beach_{v}_raw.png').convert('RGB'); W, H = im.size
im = im.quantize(56, dither=Image.NONE).convert('RGB').resize((W * 3, H * 3), Image.NEAREST)
d = ImageDraw.Draw(im)
f = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', 30)
for c in json.load(open(f'beach_{v}_cells.json')):
    x, y = c['u'] * W * 3, (1 - c['v']) * H * 3
    t = f"{c['name']} · 높이 {c['z']}"
    bb = d.textbbox((0, 0), t, font=f); w = bb[2] - bb[0]
    x0 = min(max(8, x - w / 2), W * 3 - w - 8)
    d.rectangle((x0 - 8, y - 52, x0 + w + 8, y - 10), fill=(255, 253, 246), outline=(17, 19, 26), width=3)
    d.text((x0, y - 52), t, fill=(17, 19, 26), font=f)
    d.line((x, y - 10, x, y + 8), fill=(17, 19, 26), width=3)
im.save(f'beach_{v}.png')
