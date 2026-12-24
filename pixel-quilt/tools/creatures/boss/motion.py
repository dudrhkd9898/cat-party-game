# 동작 다섯 가지를 뼈에 새김: python3 motion.py 들어갈.blend 나올.blend   (동작 값은 anim.py. 같은 이름의 예전 동작은 지우고 다시 만듦)
import bpy, numpy as np, sys, os
from mathutils import Matrix
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from anim import *
KO=dict(idle='대기',good_l='넣음 (화면 오른쪽 기계)',good_r='넣음 (화면 왼쪽 기계)',bad_l='놓침 (화면 오른쪽 기계)',bad_r='놓침 (화면 왼쪽 기계)')
def fcurves(act):
    from bpy_extras import anim_utils
    s=act.slots[0] if act.slots else act.slots.new('OBJECT','CatRig'); return anim_utils.action_ensure_channelbag_for_slot(act,s).fcurves
def bake(A,R,d):
    A.animation_data_clear(); A.animation_data_create(); ACT={}
    for pb in A.pose.bones: pb.rotation_mode='QUATERNION'; pb.matrix_basis.identity()
    for k,f in CLIPS.items():
        if KO[k] in bpy.data.actions: bpy.data.actions.remove(bpy.data.actions[KO[k]])
        c,lp=f(); Q=poses(c,lp,R,d); act=bpy.data.actions.new(KO[k]); act.use_fake_user=True; fc=fcurves(act); fr=np.arange(len(Q)+(1 if lp else 0))
        for b in sorted(set().union(*[set(p) for p in Q]),key=R.n.index):
            M=[Matrix(R.basis(b,p[b]).tolist()) for p in Q]; M=M+[M[0]] if lp else M; L=np.array([m.to_translation()[:] for m in M]); q=np.array([m.to_quaternion()[:] for m in M]); S=np.array([m.to_scale()[:] for m in M])
            for i in range(1,len(q)):
                if q[i]@q[i-1]<0: q[i]=-q[i]
            ch=[('rotation_quaternion',q)]+([('location',L)] if np.abs(L).max()>1e-6 else [])+([('scale',S)] if np.abs(S-1).max()>1e-5 else [])
            for path,Y in ch:
                for j in range(Y.shape[1]): cu=fc.new(f'pose.bones["{b}"].{path}',index=j); cu.keyframe_points.add(len(fr)); cu.keyframe_points.foreach_set('co',np.c_[fr,Y[:,j]].astype(np.float32).ravel()); cu.keyframe_points.foreach_set('interpolation',[1]*len(fr)); cu.update()
        act.use_frame_range=True; act.frame_start,act.frame_end=0,float(fr[-1]); act.use_cyclic=lp; ACT[k]=act; print(KO[k],len(Q),'장',len(fc),'곡선')
    return ACT
if __name__=='__main__':
    a,b=sys.argv[1:3]; bpy.ops.wm.open_mainfile(filepath=os.path.abspath(a)); A=bpy.data.objects['CatRig']; R,d=load(A); sc=bpy.context.scene; sc.render.fps=FPS; act=bake(A,R,d)['idle']
    A.animation_data.action=act; A.animation_data.action_slot=act.slots[0]; sc.frame_start,sc.frame_end=0,239; sc.frame_set(0)
    if '손질대 (참고)' not in bpy.data.objects:      # 앞발이 닿는 높이를 보라고 넣은 선 상자(렌더·내보내기에는 안 나옴)
        col=bpy.data.collections.new('참고 (손질대)'); sc.collection.children.link(col); me=bpy.data.meshes.new('손질대'); me.from_pydata([(x,y,z) for x in (-.5,.5) for y in (-.670,-.254) for z in (0,TOP)],[],[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[1,5,7,3],[0,2,6,4]]); o=bpy.data.objects.new('손질대 (참고)',me); col.objects.link(o); o.hide_render=True; o.display_type='WIRE'
    for s in bpy.data.screens:
        for ar in s.areas:
            for sp in ar.spaces:
                if sp.type=='VIEW_3D': sp.shading.type='MATERIAL'
    A.data.display_type='STICK'; A.show_in_front=False; [o.select_set(False) for o in bpy.context.view_layer.objects]; bpy.context.view_layer.objects.active=A
    bpy.context.preferences.filepaths.save_version=0; bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(b),compress=True); print(b,os.path.getsize(b)//1024,'KB')
