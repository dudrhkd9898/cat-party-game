# 프레임마다 몸·수염의 점 위치(cm)와 머리 행렬을 뽑음 (찍지 않음)
import sys, json, numpy as np; sys.path.insert(0,'/home/claude/work/pain'); import anim; sys.argv=['x','/tmp/p2j.json']; src=open('/home/claude/work/flu/plate2.py').read(); exec(src.split("if __name__=='__main__':")[0])
loop=src.split("    for j in job['frames']:\n")[1].split("        px=job['px']")[0]; import textwrap; exec('def step(j):\n'+textwrap.indent(textwrap.dedent(loop),'    ')+'\n    return M')
bd=bpy.data.objects['animals_cat']; dg=bpy.context.evaluated_depsgraph_get()
def verts(o):
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m=e.to_mesh(); v=np.empty(len(m.vertices)*3,np.float32); m.vertices.foreach_get('co',v); W=np.array(e.matrix_world); v=v.reshape(-1,3)@W[:3,:3].T+W[:3,3]; m.calc_loop_triangles(); t=np.empty(len(m.loop_triangles)*3,np.int32); m.loop_triangles.foreach_get('vertices',t); e.to_mesh_clear(); return (v/K).astype(np.float32),t.reshape(-1,3)
def snap(j):
    M=step(j); bpy.context.view_layer.update(); b=verts(bd); w=[verts(o) for o in wh]; S=Matrix.Diagonal((K,K,K,1)); return b,w,np.array(S.inverted()@M@S)
wh.sort(key=lambda o:('brow' not in o.name,o.name)); b0,w0,M0=snap({}); off=np.cumsum([0]+[len(v) for v,_ in w0]); nb=sum('brow' in o.name for o in wh)
FT=b0[1]; WT=np.vstack([t+o for (_,t),o in zip(w0,off)]); nbt=sum(len(t) for _,t in w0[:nb]); B=[];Wv=[];Ms=[]
for f in range(anim.NF*anim.SUB): b,w,M=snap(anim.chan(f/anim.SUB)); B.append(b[0]); Wv.append(np.vstack([v for v,_ in w])); Ms.append(M)
np.savez('/home/claude/work/pain/move.npz',b0=b0[0],w0=np.vstack([v for v,_ in w0]),FT=FT,WT=WT,nbt=nbt,B=np.array(B),W=np.array(Wv),M=np.array(Ms),M0=M0); print('점',len(b0[0]),'삼각형',len(FT),'수염',len(WT),nbt)
