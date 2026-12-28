# 찍은 줄(s00…)을 둘씩 나란히: sheet.py 폴더 [비율]
import sys,glob; from PIL import Image
D='/home/claude/ch1/shots/'+sys.argv[1]; k=float(sys.argv[2]) if len(sys.argv)>2 else .72; L=sorted(glob.glob(D+'/s*.jpg'))
for i in range(0,len(L),2):
    V=[Image.open(f) for f in L[i:i+2]]; im=Image.new('RGB',(sum(v.width+10 for v in V),max(v.height for v in V))); x=0
    for v in V: im.paste(v,(x,0)); x+=v.width+10
    im.resize((int(im.width*k),int(im.height*k))).save(f'{D}/x{i//2}.jpg',quality=85)
print(len(L)//2+len(L)%2)
