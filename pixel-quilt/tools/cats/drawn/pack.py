# /tmp/dr_*.npz → 게임 파일 drawn.bin: [머리말 길이 u32][머리말 json][Int16 …]. 직선으로 이어도 되는 프레임과 안 변하는 값은 뺌
import numpy as np, json, struct, sys
K=['t0','b0','t1','b1','p0','p1','c0','c1','w0','w1','f0','f1','n','m','mb','j','tg','s','h']
# [게임 이름, 파일, 시작, 머무는 구간 처음·끝, 돌아가기 시작, 끝, 빠르기]
CL=[('joy','joy',8.4,41,69,84,100,1.15),('sad','sad',8.,84,108,110,136,1.),('fluster','flu2',9.,44,80,83,112,1.15),('hurt','pain',8.,25,62,66,124,1.),('wow','sur',8.,26,39,40,88,1.),('glare','glare',8.,18,51,52,64,1.),('smug','smug',8.,22,57,58,71,1.)]
def load(n): z=np.load(f'/tmp/dr_{n}.npz'); return np.concatenate([z[k].reshape(len(z[k]),-1) for k in K],1),{k:z[k].shape[1:] for k in K}
Y0,SHP=load('pain'); off={}; o=0
for k in K: off[k]=o; o+=int(np.prod(SHP[k]))
N=o; SC=np.full(N,20.); SC[off['s']:off['h']]=1000; SC[off['h']:]=100; SC[off['h']+2]=10000; TOL=np.full(N,.16); TOL[off['s']:off['h']]=.02; TOL[off['h']:]=.08; TOL[off['h']+2]=.0008; TOL[off['h']+1]=TOL[off['h']+5]=TOL[off['h']+10]=.006
SC[off['h']+1]=SC[off['h']+5]=SC[off['h']+10]=1000
def thin(Y):
    n=len(Y); keep=np.zeros(n,bool); keep[[0,-1]]=True; st=[(0,n-1)]; x=np.arange(n)
    while st:
        a,b=st.pop()
        if b-a<2: continue
        u=((x[a+1:b]-a)/(b-a))[:,None]; e=(np.abs(Y[a+1:b]-(Y[a]*(1-u)+Y[b]*u))/TOL).max(1); i=int(np.argmax(e))
        if e[i]>1: keep[a+1+i]=True; st+=[(a,a+1+i),(a+1+i,b)]
    return np.nonzero(keep)[0]
sur=np.load('/tmp/dr_sur.npz'); base=Y0[0].copy(); shut=np.concatenate([sur[k][15].ravel() for k in ('t0','b0','t1','b1')]); D=[]; H=dict(off=off,n=N,scale=[[int(i),float(SC[i])] for i in range(N) if i==0 or SC[i]!=SC[i-1]],clips={}); pos=0
def put(a): global pos; a=np.round(a).astype(np.int64); assert np.abs(a).max()<32767; D.append(a.astype('<i2').ravel()); p=pos; pos+=a.size; return p
H['base']=put(base*SC); H['shut']=put(shut*20); JS=json.load(open('m/poses.json')); H['SH']=[np.round(s,3).tolist() for s in JS['SH']]
for g,f,s0,h0,h1,e0,e1,r in CL:
    Y,sh=load(f); assert sh==SHP,(f,sh); Y=Y[:int(np.ceil(e1))+1]; ix=thin(Y); v=np.nonzero(np.ptp(Y,axis=0)>TOL*.4)[0]; H['clips'][g]=dict(s0=s0,h0=h0,h1=h1,e0=e0,e1=e1,rate=r,t=put(ix),nt=len(ix),col=put(v),nc=len(v),c=put(Y[0]*SC),d=put(Y[ix][:,v]*SC[v])); print(g,'프레임',len(Y),'→',len(ix),'값',len(v))
j=json.dumps(H,separators=(',',':')).encode(); j+=b' '*(-(len(j)+4)%4); b=struct.pack('<I',len(j))+j+np.concatenate(D).tobytes(); open('m/drawn.bin','wb').write(b); print(len(b)//1024,'KB','값 개수',N,off)
