# GLB 에서 고른 물건만 모아 한 묶음(JSON)으로. 자리 int16 · 면 방향 int8 · 색 uint8(제곱근으로 저장) · 면 uint16/32
import json, struct, base64, sys, os, numpy as np
CT={5120:('i1',127.),5121:('u1',255.),5122:('i2',32767.),5123:('u2',65535.),5125:('u4',1.),5126:('f4',1.)}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def glb(p):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); o=20+n; m=struct.unpack('<I',b[o:o+4])[0]; return j,b[o+8:o+8+m]
def acc(j,B,i,norm=True):
    a=j['accessors'][i]; t,k=CT[a['componentType']]; c=NC[a['type']]; v=j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',0); s=np.dtype(t).itemsize*c
    if st and st!=s: x=np.stack([np.frombuffer(B,t,c,o+st*q) for q in range(a['count'])])
    else: x=np.frombuffer(B,'<'+t if t[0]!='i' or t!='i1' else t,a['count']*c,o).reshape(-1,c)
    x=x.astype('f8'); return np.maximum(x/k,-1) if (norm and a.get('normalized')) else x
def mat(n):
    if 'matrix' in n: return np.array(n['matrix'],float).reshape(4,4).T
    M=np.eye(4); x,y,z,w=n.get('rotation',[0,0,0,1]); R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]); M[:3,:3]=R*np.array(n.get('scale',[1,1,1]))[None,:]; M[:3,3]=n.get('translation',[0,0,0]); return M
def meshes(p):
    j,B=glb(p); out={}
    def walk(i,M):
        n=j['nodes'][i]; M=M@mat(n)
        if 'mesh' in n:
            for q,pr in enumerate(j['meshes'][n['mesh']]['primitives']):
                A=pr['attributes']; P=acc(j,B,A['POSITION']); N=acc(j,B,A['NORMAL']) if 'NORMAL' in A else None; C=acc(j,B,A['COLOR_0']) if 'COLOR_0' in A else np.ones((len(P),4)); C=C if C.shape[1]==4 else np.c_[C,np.ones(len(C))]
                I=acc(j,B,pr['indices'],False).astype('i8').ravel() if 'indices' in pr else np.arange(len(P)); P=P@M[:3,:3].T+M[:3,3]
                if N is not None: N=N@np.linalg.inv(M[:3,:3]); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
                out[n['name'].split('.')[0]+('' if q==0 else f'_{q}')]=(P,N,C,I)
        for c in n.get('children',[]): walk(c,M)
    for r in j['scenes'][j.get('scene',0)]['nodes']: walk(r,np.eye(4))
    return out
def enc(P,N,C,I):
    lo,hi=P.min(0),P.max(0); c=(lo+hi)/2; h=np.maximum((hi-lo)/2,1e-6); e=lambda a,t:base64.b64encode(a.astype(t).tobytes()).decode()
    return {'n':len(P),'c':[round(float(x),5) for x in c],'h':[round(float(x),5) for x in h],'p':e(np.round((P-c)/h*32767),'<i2'),'m':e(np.round(N*127),'i1'),'k':e(np.round(np.sqrt(np.clip(C,0,1))*255),'u1'),'i':e(I,'<u2' if len(P)<65536 else '<u4'),'w':0 if len(P)<65536 else 1}
def pack(items,out):      # items = {새 이름: (파일, 원래 이름)}
    cache={}; J={}
    for k,(f,n) in items.items():
        m=cache.get(f) or cache.setdefault(f,meshes(f)); J[k]=enc(*m[n]); print(f'{k:14s} 면 {len(m[n][3])//3:6d} 크기 {np.round(np.array(J[k]["h"])*2,2)}')
    json.dump(J,open(out,'w'),separators=(',',':')); print(out,os.path.getsize(out)//1024,'KB')
