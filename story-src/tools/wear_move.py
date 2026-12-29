# 옷 입고 움직여 보기: 몸짓마다 앞뒤로 찍음 → shots/wear_move_<옷>.jpg. python3 wear_move.py back:cape [orange] 몸짓,몸짓
import sys,io,base64; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *; from PIL import Image
s,i=sys.argv[1].split(':'); k=sys.argv[2] if len(sys.argv)>2 else 'orange'; C=(sys.argv[3] if len(sys.argv)>3 else 'Jog_Fwd_Loop,Walk_Loop,Dance_Loop,Sitting_Idle_Loop').split(','); Z=260
with sync_playwright() as p:
    b,g=open_page(p,f'http://127.0.0.1:5500/tools/wear.html?k={k}',Z,Z); g.on('pageerror',lambda e:print('!!',str(e)[:500])); g.wait_for_function('window.__ready',timeout=170000); g.evaluate("([k,s,i])=>put(k,{[s]:i})",[k,s,i]); R=[]
    for c in C:
        row=[]; g.evaluate("([k,c])=>{ const q=C[k]; q.sp0=c.startsWith('Jog')?1.9:c.startsWith('Walk')?.7:0; const o=q.tick; if(!q._w){ q._w=1; q.tick=(dt,t)=>{ q.px=q.x-(q.sp0||0)*dt; q.py=q.y; o(dt,t); }; } run(k,c.startsWith('Jog')||c.startsWith('Walk')?null:c,.7); }",[k,c])
        for y in (.5,.5,1.57,2.4,2.4,3.14): row.append(Image.open(io.BytesIO(base64.b64decode(g.evaluate("([k,o])=>view(k,o)",[k,dict(face=y,w=.78,h=.27,pit=8,dt=.045)]).split(',')[1]))).convert('RGB'))
        R.append(row)
    b.close()
W=Image.new('RGB',(len(R[0])*Z,len(R)*Z)); [W.paste(i_,(c*Z,r*Z)) for r,row in enumerate(R) for c,i_ in enumerate(row)]; W.save(f'/home/claude/ch1/shots/wear_move_{i}.jpg',quality=90); print(W.size)
