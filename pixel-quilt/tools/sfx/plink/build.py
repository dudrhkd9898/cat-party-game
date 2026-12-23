import json,glob,subprocess,base64,numpy as np
from picks import G,K
used=dict.fromkeys(c for g in G for s in g[2] for c in s[3].split()); print('안 씀',set(K)-set(used)); C=[];M={}
for c in used:
    fs=sorted(glob.glob(f'wav/*/{c}-[1-4].wav')); assert len(fs)==4,(c,fs); a=[]
    if c.endswith('-loop'): fs=fs[:1]
    for f in fs: a.append(base64.b64encode(subprocess.run(['ffmpeg','-v','error','-i',f,'-c:a','libmp3lame','-b:a','96k','-f','mp3','-'],capture_output=True,check=True).stdout).decode())
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',fs[0],'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4'); h=np.array([abs(q).max() for q in np.array_split(x,28)]); h=(h/h.max())**.7
    C.append(dict(id=c,a=a)); M[c]=dict(ko=K[c],n=len(a),d=round(len(x)/48000,2),w=''.join(chr(97+int(v*25)) for v in h))
json.dump(C,open('page/clips.json','w')); H=open('../sfx/page.src.html').read()
def r(a,b,n=1):
    global H; assert H.count(a)>=1,a; H=H.replace(a,b)
import re,os
D=[dict(id=g,t=t,s=[dict(id=s[0],t=s[1],w=s[2],c=s[3].split()) for s in L]) for g,t,L in G]
r("소리를 누르면 들려요. 추천을 미리 골라 뒀으니 마음에 안 드는 자리만 바꿔 주세요. '3가지'라고 적힌 소리는 누를 때마다 조금씩 달라요.","plinkfx에서 우리 게임에 어울릴 만한 소리를 골랐어요. 누르면 들리고, 누를 때마다 조금씩 달라요. 마음에 안 드는 자리만 바꿔 주세요.")
r("'nyb-sfx-1'","'nyb-sfx-2'"); r("picks/main","picks/plink"); r("${i?'':', 추천'}</small>","${i?'':', 추천'}<br>${c}</small>"); r("4.2MB",f"{os.path.getsize('page/clips.json')/1048576:.1f}MB")
r('이 묶음에는 없는 소리','plinkfx에 없는 소리'); r('게임에 필요하지만 받으신 파일에는 맞는 것이 없어서 따로 구해야 해요.','비슷한 것도 없어서 따로 구하거나 만들어야 해요.')
H=re.sub(r'<ul><li><b>고양이 목소리.*?</ul>','<ul><li><b>북소리</b>등수 발표 직전</li><li><b>쭈욱</b>주사위 당기기, 매달려 버티기</li><li><b>불독 킁킁</b>생선가게 주인</li><li><b>흐르는 물</b>종이배 경주 내내</li><li><b>고양이 목소리</b>헉, 웃음, 실망</li><li><b>음악</b>타이틀, 말판, 미니게임, 우승</li></ul>',H,flags=re.S)
H=re.sub(r'<p class="rule">.*?</p>','<p class="rule">소리: plinkfx (Maximilian Feix), CC0. 상업용 게임에 출처 표시 없이 쓸 수 있어요.</p>',H,flags=re.S)
r('/*GROUPS*/',json.dumps(D,ensure_ascii=False)); r('/*META*/',json.dumps(M,ensure_ascii=False)); open('page/index.html','w').write(H)
print(sum(len(g[2]) for g in G),'자리',len(used),'소리',os.path.getsize('page/clips.json')//1024,'KB')
