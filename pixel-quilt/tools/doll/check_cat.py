# 쓰는 법: python3 tools/doll/check_cat.py fold sand (felt-doll.js CAT_FILES 의 이름). 그림은 /tmp/cat_<이름>.jpg
# 고양이마다 동작 12가지를 게임 코드로 그려 보고, 34개 동작에서 늘어난 배율·바닥 아래로 내려간 깊이를 잰다
import subprocess,time,sys,json,base64
from playwright.sync_api import sync_playwright
cats=sys.argv[1:] or ['manul']
v=subprocess.Popen(['npx','vite','--port','5413','--strictPort'],cwd='/home/claude/cat-party-game/pixel-quilt',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True)
time.sleep(4)
HTML='''<!doctype html><body><script type="module">
import * as THREE from 'three';
import {createFabrics} from '/src/from-quilt/fabric.js';
import {loadDollRig,makeFeltDoll,CAT_FILES} from '/src/felt-doll.js';
window.go=async(cat)=>{
 const rig=await loadDollRig(undefined,CAT_FILES[cat],{all:true}); const c=makeFeltDoll(createFabrics(),rig,'cheese');
 const R=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}); const W=260,H=260;
 const names=['Idle_Loop','Jog_Fwd_Loop','Sprint_Loop','Jump_Start','Jump_Loop','ClimbUp_1m_RM','Punch_Jab','Punch_Cross','Melee_Hook','Push_Loop','Hit_Knockback','Sitting_Idle_Loop','Crouch_Idle_Loop'].filter(n=>c.clips[n]);
 const S=new THREE.Scene(); S.background=new THREE.Color('#8fb0b8'); S.add(new THREE.HemisphereLight('#ffffff','#8a8070',2.2)); const L=new THREE.DirectionalLight('#fff',2.4); L.position.set(2,4,3); S.add(L);
 const fl=new THREE.Mesh(new THREE.BoxGeometry(3,0.02,3),new THREE.MeshLambertMaterial({color:'#6d8a5f'})); fl.position.y=-0.011; S.add(fl); S.add(c.object);
 const cv=document.createElement('canvas'); cv.width=W*names.length; cv.height=(H+18)*3; const g=cv.getContext('2d'); R.setSize(W,H); const cam=new THREE.PerspectiveCamera(30,1,0.1,20);
 names.forEach((n,i)=>{const d=c.clips[n].duration;[0.15,0.45,0.8].forEach((f,j)=>{c.pose(n,d*f);c.swish(1,1);c.earFlick(j===1?1:0);c.object.updateMatrixWorld(true);const p=c.B.pelvis.getWorldPosition(new THREE.Vector3());cam.position.set(p.x+2.2,p.y+0.7,p.z+3.2);cam.lookAt(p.x,p.y+0.12,p.z);R.render(S,cam);g.drawImage(R.domElement,i*W,j*(H+18)+18);g.fillStyle='#fff';g.font='13px sans-serif';if(!j)g.fillText(n,i*W+4,14);});});
 // 늘어난 배율
 const sk=[];c.object.traverse(o=>{if(o.isSkinnedMesh)sk.push(o)}); const m=sk[0],P=m.geometry.attributes.position,I=m.geometry.index; const E=new Set();for(let i=0;i<I.count;i+=3)for(const[a,b]of[[0,1],[1,2],[2,0]]){let x=I.getX(i+a),y=I.getX(i+b);E.add(x<y?x*1e5+y:y*1e5+x)}
 const ed=[...E].map(k=>[Math.floor(k/1e5),k%1e5]); const v=new THREE.Vector3(),rest=[...Array(P.count)].map((_,i)=>new THREE.Vector3().fromBufferAttribute(P,i)); const rl=ed.map(([a,b])=>rest[a].distanceTo(rest[b]));
 const dom=(i)=>{let b=0,k0=0;for(let k=0;k<4;k++){const w=m.geometry.attributes.skinWeight.getComponent(i,k);if(w>b){b=w;k0=m.geometry.attributes.skinIndex.getComponent(i,k)}}return m.skeleton.bones[k0].name};
 const out={cat,meshes:sk.length,tris:I.count/3,mats:m.material.type,clips:{},part:{},nan:0,floor:{}};
 for(const n of Object.keys(c.clips)){const d=c.clips[n].duration;let mx=0,lo=9;for(let q=0;q<8;q++){c.pose(n,d*(q+0.5)/8);c.object.updateMatrixWorld(true);m.skeleton.update();const T=rest.map((r,i)=>{const t=r.clone();m.applyBoneTransform(i,t);if(!isFinite(t.x))out.nan++;lo=Math.min(lo,t.y);return t});ed.forEach(([a,b],i)=>{if(rl[i]<0.004)return;const s=T[a].distanceTo(T[b])/rl[i];const bn=dom(a);if(s>(out.part[bn]||0))out.part[bn]=+s.toFixed(1);if(s>mx)mx=s})}out.clips[n]=+mx.toFixed(1);out.floor[n]=+lo.toFixed(3)}
 const bx=new THREE.Box3();rest.forEach(r=>bx.expandByPoint(r));out.size=bx.getSize(v).toArray().map(x=>+x.toFixed(2));
 out.img=cv.toDataURL('image/jpeg',0.9);return out};
window.ok=1;</script></body>'''
open('/home/claude/cat-party-game/pixel-quilt/_catcheck.html','w').write(HTML)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for c in cats:
      pg=b.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)))
      pg.goto('http://localhost:5413/_catcheck.html'); pg.wait_for_function('window.ok',timeout=60000); time.sleep(6); pg.wait_for_function('window.ok',timeout=60000)   # 처음 켠 vite 는 한 번 새로 고침
      o=pg.evaluate('c=>window.go(c)',c); open(f'/tmp/cat_{c}.jpg','wb').write(base64.b64decode(o.pop('img').split(',')[1])); print(json.dumps(o,ensure_ascii=False),er); pg.close()
    pg=b.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)))
    pg.goto(f'http://localhost:5413/title.html?mock=1&n=4&cat={cats[0]}'); time.sleep(25); pg.screenshot(path='/tmp/cat_title.png',timeout=90000); print('title',er)
    b.close()
finally:
  import os,signal; os.killpg(v.pid,signal.SIGTERM); os.remove('/home/claude/cat-party-game/pixel-quilt/_catcheck.html')
