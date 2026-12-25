# gparts.pkl + guv.npz + gcolor.png → out/bulldog_rig.blend (부위별, 뼈대) + out/bulldog.glb (게임용 한 덩어리). 1칸 = 1m
import bpy, sys, os, pickle
from quad import *
from scipy.spatial import cKDTree
SC=.25; L.tilt(1.); L.earon(1); parts=pickle.load(open('gparts.pkl','rb')); T=np.load('guv.npz',allow_pickle=True)['uv'].item(); body=parts['몸']; S_=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# ── 뼈 자리(모델 칸) ──
NF=6; YS,YE=-4.42,-4.90; J=np.array([[4.03,YS+(YE-YS)*i/NF,1.0] for i in range(NF+1)])
eye={s:parts['눈알 '+k]['c'] for s,k in ((1,'왼쪽'),(-1,'오른쪽'))}
ES,er=ear_surface(90,140); EV,EU=[x.ravel() for x in np.meshgrid(np.linspace(0,1,140),np.linspace(0,1,90),indexing='ij')]; ET=cKDTree(ES); mid=lambda t:ES[(np.abs(EV-t)<.01)&(np.abs(EU-.5)<.35)].mean(0)
B=[('root',(0,1.5,0),(0,1.5,1),None),('chest',(0,1.0,2.6),(0,-1.6,3.6),'root'),('neck',(0,-1.6,4.2),(0,-2.86,5.4),'chest'),('head',(0,-2.86,5.4),(0,-4.2,9.5),'neck'),('tag',(0,-5.6,2.0),(0,-5.6,.6),'neck')]
for s,k in ((1,'l'),(-1,'r')):
    m=np.array([s,1,1]); e=[mid(t)*m for t in (.10,.45,.97)]; B+=[(f'ear_{k}_1',e[0],e[1],'head'),(f'ear_{k}_2',e[1],e[2],f'ear_{k}_1')]
    c=eye[s]; B+=[(f'eye_{k}',c,c+np.array([0,-1.,0]),'head')]; b=parts['눈썹 '+('왼쪽' if s>0 else '오른쪽')]['v'].mean(0); B+=[(f'brow_{k}',b,b+np.array([0,-.6,0]),'head')]
    B+=[(f'arm_{k}',np.array([3.6,-1.2,1.9])*m,np.array([4.03,YS+.05,1.0])*m,'chest'),(f'elbow_{k}',J[0]*m,J[0]*m+np.array([0,-.5,0]),f'arm_{k}')]+[(f'fore_{k}_{i}',J[i]*m,J[i+1]*m,f'elbow_{k}' if i==0 else f'fore_{k}_{i-1}') for i in range(NF)]+[(f'paw_{k}',J[NF]*m,np.array([4.03,-6.9,1.0])*m,f'fore_{k}_{NF-1}')]
BN=[b[0] for b in B]; ix={n:i for i,n in enumerate(BN)}
# ── 무게 ──
def weights(nm,v):
    W=np.zeros((len(v),len(B))); x,y,z=v.T; k=np.where(x>=0,'l','r')
    one=lambda n:W.__setitem__((slice(None),ix[n]),1.)
    if nm.startswith('눈알'): one('eye_'+('l' if '왼쪽' in nm else 'r')); return W
    if nm.startswith('눈썹'): one('brow_'+('l' if '왼쪽' in nm else 'r')); return W
    if nm=='목줄': one('neck'); return W
    if nm=='메달': one('tag'); return W
    if nm=='발바닥 젤리':
        for q in 'lr': W[k==q,ix['paw_'+q]]=1
        return W
    if nm!='몸': one('head'); return W
    s=(-.74*y+.673*z-(-.74*-2.86+.673*5.05-.05))+.32*(x/4.4)**2; h=S_(-.05,.75,s); n=S_(-1.3,-.1,s)*(1-h)
    # 앞다리
    a=np.array([4.15,-1.9,1.15]); b=np.array([3.95,-5.6,.95]); p=np.abs(v*[1,0,0])+v*[0,1,1]; t=np.clip(((p-a)@(b-a))/((b-a)@(b-a)),0,1); d=np.linalg.norm(p-a-t[:,None]*(b-a),axis=1)-(1.18-.16*t)
    A=np.maximum(S_(.95,.05,d)*S_(3.3,2.3,z),((y<YS+.1)&(np.abs(x)>2.2)&(z<2.6)).astype(float)); u=np.clip((YS-y)/(YS-YE),0,1)*NF; f0=A*S_(-3.1,-4.35,y); ar=(A-f0)*S_(-.6,-2.8,y)
    for q in 'lr':
        m=k==q; W[m,ix['arm_'+q]]+=ar[m]
        W[m,ix['elbow_'+q]]+=(f0*(u<=0))[m]
        for i in range(NF+1): W[m,ix[f'fore_{q}_{i}'] if i<NF else ix['paw_'+q]]+=(f0*(u>0)*np.clip(1-np.abs(u-i),0,1))[m]
    r=1-ar-f0; W[:,ix['head']]+=r*h; W[:,ix['neck']]+=r*n; W[:,ix['chest']]+=r*(1-h-n)
    # 귀
    L.earon(0); dh=FUR(v); L.earon(1); _,i=ET.query(p); on=S_(.0,.18,dh)*(ev(L.earv,v)<.15)*(z>6.5); g=EV[i]; e1=on*S_(.05,.30,g); e2=S_(.32,.72,g)
    for q in 'lr': m=k==q; W[m]*=(1-e1[m])[:,None]; W[m,ix[f'ear_{q}_1']]+=(e1*(1-e2))[m]; W[m,ix[f'ear_{q}_2']]+=(e1*e2)[m]
    # 겉이 매끈하게: 이웃과 조금 섞음(팔 고리는 그대로)
    E=edges(body['P']); fr=(u<=0)&(z>-1); 
    for _ in range(6):
        N=np.zeros_like(W); c=np.zeros(len(v)); np.add.at(N,E[:,0],W[E[:,1]]); np.add.at(N,E[:,1],W[E[:,0]]); np.add.at(c,E[:,0],1); np.add.at(c,E[:,1],1); W[fr]=.5*W[fr]+.5*(N/c[:,None])[fr]
    o=np.argsort(-W,1)[:,4:]; np.put_along_axis(W,o,0,1); return W/W.sum(1,keepdims=True)
# ── 구석 그늘: 겉면에서 바깥으로 나가며 다른 겉면이 가까우면 어둡게 ──
SH=lambda p:np.min([ev(L.evalpart,p,i) for i in (0,1,3)],0)
def shade(v,n): o=0; k=1.; 
def shade(v,n):
    o=np.zeros(len(v)); w=0
    for h,k in ((.15,1.),(.35,.8),(.7,.6),(1.3,.45)): o+=k*np.clip((h-SH(v+n*h))/h,0,1); w+=k
    return np.clip(1-1.25*o/w,.25,1)
bpy.ops.wm.read_factory_settings(use_empty=False)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for d in (bpy.data.meshes,bpy.data.materials,bpy.data.lights,bpy.data.cameras,bpy.data.collections): [d.remove(x) for x in list(d)]
S=bpy.context.scene; S.name='불독'; S.view_settings.view_transform='Standard'; S.render.fps=24; col=bpy.data.collections.new('불독'); S.collection.children.link(col)
img=bpy.data.images.load('/home/claude/work/dog/gcolor.png'); img.name='bulldog_color'; img.pack()
KIND=dict(eye='눈알',nose='코',gold='메달',tongue='혀'); RG={'불독 무광':(.86,.18),'눈알':(.25,.5),'코':(.45,.18),'메달':(.4,.18),'혀':(.5,.18)}
def mat(n):
    if n in bpy.data.materials: return bpy.data.materials[n]
    m=bpy.data.materials.new(n); m.use_nodes=True; b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value,b.inputs['Specular IOR Level'].default_value=RG[n]; i=m.node_tree.nodes.new('ShaderNodeTexImage'); i.image=img; i.location=(-340,250); m.node_tree.links.new(i.outputs[0],b.inputs['Base Color']); return m
ad=bpy.data.armatures.new('불독 뼈대'); ao=bpy.data.objects.new('불독 뼈대',ad); col.objects.link(ao); ao.show_in_front=True; ad.display_type='OCTAHEDRAL'; bpy.context.view_layer.objects.active=ao; bpy.ops.object.mode_set(mode='EDIT')
for n,h,t,p in B:
    b=ad.edit_bones.new(n); b.head=np.array(h,float)*SC; b.tail=np.array(t,float)*SC
    if p: b.parent=ad.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT'); obs=[]
for nm,p in parts.items():
    v=p['v']; me=bpy.data.meshes.new(nm); me.from_pydata((v*SC).tolist(),[],p['P']); ks=[KIND.get(k,'불독 무광') for k in p['mat']]; ms=list(dict.fromkeys(ks)); [me.materials.append(mat(k)) for k in ms]; me.polygons.foreach_set('material_index',[ms.index(k) for k in ks]); me.polygons.foreach_set('use_smooth',[True]*len(p['P'])); u=me.uv_layers.new(name='UV'); u.data.foreach_set('uv',T[nm].astype('f4').ravel()); me.update()
    n=np.empty(len(v)*3,'f4'); me.vertices.foreach_get('normal',n); n=n.reshape(-1,3); a=np.ones(len(v))
    if nm in('몸','코','목줄','눈썹 왼쪽','눈썹 오른쪽'): a=shade(v+n*.03,n)
    if nm=='몸':
        E=edges(p['P']); inn=np.zeros(len(v),bool); [inn.__setitem__(f,True) for f,m in zip(p['P'],p['mat']) if m in('mouth',)]
        for _ in range(4): N=np.zeros(len(v)); c=N.copy(); np.add.at(N,E[:,0],a[E[:,1]]); np.add.at(N,E[:,1],a[E[:,0]]); np.add.at(c,E[:,0],1); np.add.at(c,E[:,1],1); a=.5*a+.5*N/c
        a[inn]=1
    ca=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); ca.data.foreach_set('color',np.c_[np.ones((len(v),3)),a].astype('f4').ravel())
    o=bpy.data.objects.new(nm,me); col.objects.link(o); o.parent=ao; obs.append(o)
    # 입 벌리기: 혀와 이어지지 않는 부위도 게임용으로 합칠 때 같은 이름을 씀
    o.shape_key_add(name='기본',from_mix=False)
    for k in ('눈 뜨기','입 벌리기'):
        kb=o.shape_key_add(name=k,from_mix=False); kb.data.foreach_set('co',(p['keys'].get(k,v)*SC).astype('f4').ravel()); kb.slider_min,kb.slider_max=0,1; kb.value=0
    W=weights(nm,v)
    for i,n_ in enumerate(BN):
        for j in np.nonzero(W[:,i]>.004)[0]: (o.vertex_groups.get(n_) or o.vertex_groups.new(name=n_)).add([int(j)],float(W[j,i]),'REPLACE')
    md=o.modifiers.new('뼈대','ARMATURE'); md.object=ao
main=next(o for o in obs if o.name=='몸')
for o in obs:
    if o is not main:
        for k in ('눈 뜨기','입 벌리기'): d=o.data.shape_keys.key_blocks[k].driver_add('value').driver; d.type='AVERAGE'; q=d.variables.new(); q.targets[0].id_type='KEY'; q.targets[0].id=main.data.shape_keys; q.targets[0].data_path=f'key_blocks["{k}"].value'
for sc in bpy.data.screens:
    for ar in sc.areas:
        if ar.type=='VIEW_3D': ar.spaces[0].shading.type='MATERIAL'
os.makedirs('out',exist_ok=True); bpy.ops.wm.save_as_mainfile(filepath='/home/claude/work/dog/out/bulldog_rig.blend',compress=True)
# ── 게임용: 한 덩어리로 ──
for o in obs:
    if o.data.shape_keys and o.data.shape_keys.animation_data: o.data.shape_keys.animation_data_clear()
    o.data.materials.clear(); o.data.materials.append(mat('불독 무광')); o.data.polygons.foreach_set('material_index',[0]*len(o.data.polygons)); o.select_set(True)
ao.select_set(False); bpy.context.view_layer.objects.active=main; bpy.ops.object.join(); main.name=main.data.name='Bulldog'; ks=main.data.shape_keys.key_blocks; ks[1].name='eyes'; ks[2].name='mouth'; ao.name='BulldogRig'
bpy.ops.export_scene.gltf(filepath='/home/claude/work/dog/out/bulldog_raw.glb',export_format='GLB',export_animations=False,export_morph=True,export_morph_normal=True,export_skins=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_active_vertex_color_when_no_material=True,export_image_format='AUTO',export_yup=True)
main.data.calc_loop_triangles(); print('게임용 삼각형',len(main.data.loop_triangles),'점',len(main.data.vertices),'뼈',len(B),os.path.getsize('out/bulldog_raw.glb')//1024,'KB')
