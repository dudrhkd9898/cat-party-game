# 블렌더가 렌더한 raw10.png를 56색으로 줄이고 3배 확대(art/island/에서 실행)
from PIL import Image, ImageDraw, ImageFont
import json
im=Image.open('raw10.png').convert('RGB'); W,H=im.size
im=im.quantize(56,dither=Image.NONE).convert('RGB')
big=im.resize((W*3,H*3),Image.NEAREST); big.save('island_blockout_v10.png')

big.crop((560,0,1360,460)).resize((1600,920),Image.NEAREST).save('island_head_closeup_v10.png')
