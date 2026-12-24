# 블렌더 파일 만들기: 원래 뼈대(CatRig 28개, 게임 이름 그대로) + 얼굴 뼈, 조각마다 무게 → boss_cat_rig.blend
import bpy, numpy as np, pickle, os, sys, math, json
from mathutils import Vector, Matrix
from scipy.spatial import cKDTree
OUT=sys.argv[1] if len(sys.argv)>1 else 'boss.blend'
S=pickle.load(open('pieces.pkl','rb')); P,R,N0,LID=S['P'],S['R'],S['N0'],S['L']; H=pickle.load(open('head.pkl','rb')); O=np.load('base.npz'); U=pickle.load(open('uv.pkl','rb'))['UV']; from sculpt import dline,gs,ss; from head_lines import M_TOP
_b=np.load('body.npz'); P['body']=(_b['T'],_b['F'].tolist(),['body']*len(_b['F']))
bpy.ops.wm.open_mainfile(filepath=os.environ['MANUL_RIG'])
for o in list(bpy.data.objects):
    if o.type!='ARMATURE': bpy.data.objects.remove(o)
for D in (bpy.data.meshes,bpy.data.materials,bpy.data.images,bpy.data.texts,bpy.data.actions): [D.remove(x) for x in list(D)]
sc=bpy.context.scene; A=bpy.data.objects['CatRig']; A.hide_viewport=False; A.hide_set(False); [setattr(b,'custom_shape',None) for b in A.pose.bones]
for c in list(bpy.data.collections):
    if c.name!='주인 고양이': pass
bpy.context.view_layer.objects.active=A; A.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); eb=A.data.edit_bones; Mi=A.matrix_world.inverted()
def bone(n,h,t,par='Head',roll=None):
    b=eb.new(n); b.head=Mi@Vector(h); b.tail=Mi@Vector(t); b.parent=eb[par]; b.use_connect=False; b.use_deform=True
    if roll is not None: b.align_roll(Vector(roll))
    return b
SD={'l':('R',1),'r':('L',-1)}; ia=np.array([.0444,0,.030]); ia[1]=-np.sqrt(.14**2-ia@ia); ia/=.14
for k,(sd,s) in SD.items():
    C=np.array([.0856*s,-.1254,.955]); d=ia*[s,1,1]; bone(f'eye_{k}',C,C+d*.14,roll=(0,0,1))
    for kind,nm in (('up','lid_up'),('dn','lid_dn')): a=LID[kind+sd]['axis']; bone(f'{nm}_{k}',C,C+a*.06*(1 if a[0]*s>0 else -1),roll=(0,0,1))
    bone(f'brow_{k}',(.105*s,-.235,1.016),(.105*s,-.295,1.016),roll=(0,0,1)); bone(f'lip_{k}',(.0535*s,-.285,.8145),(.0535*s,-.335,.8145),roll=(0,0,1))
bone('jaw',(0,-.095,.868),(0,-.300,.800),roll=(0,0,1)); bone('lip_low',(0,-.292,.872),(0,-.342,.872),par='jaw',roll=(0,0,1))
bpy.ops.object.mode_set(mode='OBJECT')
# ── 재질 ──
def mat(n,ro,sp):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=ro; b.inputs['Specular IOR Level'].default_value=sp; t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.location=(-340,250); im=bpy.data.images.get('boss') or bpy.data.images.load(os.path.abspath('boss.png')); im.name='boss'; t.image=im; m.node_tree.links.new(t.outputs[0],b.inputs['Base Color']); m.use_backface_culling=False; return m
FUR,EYE=mat('Boss_Fur',.84,.18),mat('Boss_Eye',.42,.30); bpy.data.images['boss'].pack()
col=bpy.data.collections.new('주인 고양이'); sc.collection.children.link(col)
if A.name not in col.objects: col.objects.link(A)
for c in list(A.users_collection):
    if c!=col: c.objects.unlink(A)
def obj(name,parts,W,m):
    """parts = 조각 이름들, W = {조각: {뼈: 무게(점마다)}}"""
    v=np.vstack([P[k][0] for k in parts]); off=np.cumsum([0]+[len(P[k][0]) for k in parts]); f=[[int(i)+int(o) for i in q] for k,o in zip(parts,off) for q in P[k][1]]; uv=np.vstack([w for k in parts for w in U[k]]); me=bpy.data.meshes.new(name); me.from_pydata(v.tolist(),[],f); me.uv_layers.new(name='UVMap').data.foreach_set('uv',np.c_[uv[:,0]/2048,1-uv[:,1]/2048].astype(np.float32).ravel()); me.materials.append(m); me.polygons.foreach_set('use_smooth',[True]*len(f)); me.update(); assert not me.validate(verbose=False),name
    o=bpy.data.objects.new(name,me); col.objects.link(o); o.parent=A; o.matrix_parent_inverse=A.matrix_world.inverted(); o.modifiers.new('Armature','ARMATURE').object=A; B=sorted({b for k in parts for b in W[k]}); G=np.zeros((len(v),len(B)))
    for k,a in zip(parts,off):
        for b,w in W[k].items(): G[a:a+len(P[k][0]),B.index(b)]=w
    t=np.argsort(-G,1)[:,4:]; np.put_along_axis(G,t,0,1); G[G<.004]=0; G/=G.sum(1)[:,None]
    for j,b in enumerate(B):
        g=o.vertex_groups.new(name=b); w=G[:,j]
        for i in np.nonzero(w)[0]: g.add([int(i)],float(w[i]),'REPLACE')
    return o
# ── 머리 무게 ──
v=P['head'][0]; v0=np.vstack([H['V'],v[N0:]]); n=len(v); ax=np.abs(v0[:,0]); q=np.stack([ax,v0[:,2]],1); fr=ss(-v0[:,1],.03,.12); Wh={}
hw=O['hw']; hg=list(O['hg']); d,i=cKDTree(O['hv']).query(v0,k=4); w=1/(d+1e-4)**2; w/=w.sum(1)[:,None]; T={g:(hw[i,hg.index(g)]*w).sum(1) for g in ('ear_l','ear_r')}
tags=[set() for _ in range(n)]; [tags[j].add(c) for f_,c in zip(P['head'][1],P['head'][2]) for j in f_]; cup=np.array([bool({'earin'}&t) or ('earlip' in t) for t in tags]); 
for g,s in (('ear_l',1),('ear_r',-1)):   # 귀 컵은 귀 뼈가 거의 다, 둘레 머리는 .14에 걸쳐 서서히(귀가 움직일 때 밑동이 벌어지거나 뒤집히지 않게)
    m=cup&(v0[:,0]*s>0); de=cKDTree(v0[m]).query(v0)[0]; T[g]=np.where(m,np.maximum(T[g],.92),np.maximum(T[g]*(v0[:,0]*s>0),.92*(1-ss(de,.0,.14))*(v0[:,0]*s>0))); Wh[g]=T[g]
r,u=dline(q,[(.034,1.036),(.047,1.014),(.075,1.008),(.115,1.014),(.160,1.018),(.205,1.012)]); inside=np.array([bool({'lidline','socket'}&t) for t in tags]); 
rim={j:0 for j in range(n)}; low=np.zeros(n,bool)
E_=np.array([.133,.968]); lowmask=ss(q[:,1]-(.9735+(q[:,0]-.0655)*.10),-.010,.006); br=.95*np.exp(-.5*np.maximum(r-.006,0)**2/.020**2)*lowmask*fr
for g,s in (('brow_l',1),('brow_r',-1)): Wh[g]=br*ss(v0[:,0]*s,-.004,.016)
mt=np.array(M_TOP); zl=np.where(ax<.0535,np.interp(ax,mt[4:,0],mt[4:,1]),.8145-(ax-.0535)*.85); t=zl-v0[:,2]; jw=ss(t,-.001,.016)*(1-ss(ax,.046,.140))*(1-ss(t,.050,.140))*fr
rs=R['mouth']; k=len(rs[-1]); MK=H['MK']; TIP=set(np.nonzero(MK=='T')[0]); UPP=lambda a:MK[a]=='U'
for j,ws in ((4,1.),(3,.97),(2,.93)):
    for a,b in enumerate(rs[j]): jw[b]=.40 if a in TIP else 0. if UPP(a) else ws
i0=max(max(x) for r_ in R.values() for x in r_)+1
mth=np.array([bool({'mouth','lip'}&t) for t in tags])&(np.arange(n)>=N0); idx=np.nonzero(mth)[0]
for c_,b in enumerate(idx):
    a=c_%k; jw[b]=.5 if c_>=(len(idx)//k)*k else (.40 if a in TIP else 0. if UPP(a) else 1.)
lw=np.zeros(n); lw=gs(ax,.026)*(1-ss(t,.015,.100))*(t>.0005)*fr
for j in (4,):
    for a,b in enumerate(rs[j]): lw[b]=0. if (a in TIP or UPP(a)) else gs(ax[b],.026)
for c_,b in enumerate(idx):
    a=c_%k; lw[b]=0. if (a in TIP or UPP(a) or c_>=2*k) else gs(ax[b],.026)*(1. if c_<k else .7)
Wh['lip_low']=jw*lw*.9; Wh['jaw']=jw*(1-lw*.9)
for g,s in (('lip_l',1),('lip_r',-1)): Wh[g]=.80*gs(np.hypot((v0[:,0]*s-.0535)/.026,(v0[:,2]-.8165)/.024),1.)*np.where(mth,1.,fr)
tot=sum(Wh.values()); k_=np.where(tot>1,1/np.maximum(tot,1e-9),1.); Wh={g:x*k_ for g,x in Wh.items()}; Wh['Head']=np.clip(1-sum(Wh.values()),0,1)
W={'head':Wh,'nose':{'Head':np.ones(len(P['nose'][0]))},'tongue':{'jaw':np.full(len(P['tongue'][0]),.92),'Head':np.full(len(P['tongue'][0]),.08)}}
for k,(sd,s) in SD.items():
    one=lambda nm:np.ones(len(P[nm][0])); W['tuft'+sd]={f'ear_{k}':one('tuft'+sd)*.9,'Head':one('tuft'+sd)*.1}; W['fang'+sd]={'Head':one('fang'+sd)}; W['eye'+sd]={f'eye_{k}':one('eye'+sd)}; W['glint'+sd]={'Head':one('glint'+sd)*.6,f'eye_{k}':one('glint'+sd)*.4}
    for kind,nm in (('up','lid_up'),('dn','lid_dn')): x=LID[kind+sd]['w']; W[f'lid_{kind}{sd}']={f'{nm}_{k}':x,'Head':1-x}
W['body']={g:np.load('body.npz')['W'][:,i] for i,g in enumerate(O['bg'])}
obj('Boss_Body',['body'],W,FUR); obj('Boss_Head',['head','nose','tuftR','tuftL','tongue','fangR','fangL'],W,FUR); obj('Boss_Lids',['lid_upR','lid_dnR','lid_upL','lid_dnL'],W,FUR); e=obj('Boss_Eyes',['eyeR','eyeL'],W,EYE); obj('Boss_Glint',['glintR','glintL'],W,FUR)
for o in col.objects: print(o.name,len(o.data.vertices) if o.type=='MESH' else [b.name for b in o.data.bones][-14:],sum(len(p.vertices)-2 for p in o.data.polygons) if o.type=='MESH' else '')
for c in list(bpy.data.collections):
    if c!=col and not c.objects and not c.children: bpy.data.collections.remove(c)
A['lid']=json.dumps({k:dict(alpha=float(x['alpha']),axis=np.array(x['axis'],float).tolist(),sgn=float(x['sgn'])) for k,x in LID.items()})      # 눈꺼풀이 감기는 축(fk.py 가 읽음)
bpy.context.preferences.filepaths.save_version=0; bpy.ops.wm.save_as_mainfile(filepath=OUT,compress=True)
