# 노려봄·능청의 시간표(24fps). 자세는 poses0.py, 순서와 숫자는 디즈니 가이드대로: 시선 먼저 → 짧은 깜빡임 사이에 눈 모양이 바뀜 → 코·입 → 귀
import sys, types, math, io, contextlib, numpy as np; sys.path.append('/home/claude/work/tl')
with contextlib.redirect_stdout(io.StringIO()): from poses0 import OUT,U,A
from tl import line,tr as TR,tie,wide,spring as SP,mix
def shut(p): q=dict(p); q.update({k:A[3][k] for k in ('t0','b0','t1','b1')}); return q
W=wide(U,1.03,1.01); EN=('t0','t1','b0','b1','p0','p1','ps'); RN=('n','m','mb')
def clip(name):
    G=OUT[name]; o=types.SimpleNamespace()
    if name=='glare':
        NF=68; tr=lambda k:TR(k,NF); T=dict(G)
        for e in (0,1): T[f't{e}']=G[f't{e}']+np.array([0,2.6]); T[f'b{e}']=G[f'b{e}']-np.array([0,1.6])
        EYE=[(0,U),(9.6,U),(11,shut(U),'in'),(12.1,shut(G)),(14.8,mix(T,G,.35),'out'),(17.5,G),(28,mix(G,T,.55)),(38,G),(52,mix(G,T,.2)),(53.6,shut(G),'in'),(54.8,shut(U)),(58,W,'out'),(60.4,U),(NF,U)]; REST=[(0,U),(10.4,U),(14.5,G),(52,G),(58.5,U),(NF,U)]; lx=tr([(0,0),(NF,0)]); ly=tr([(0,0),(8,0),(9.6,-3.),(11.5,0),(NF,0)])
        pitch=tr([(0,0),(8.4,0),(10.2,-1.4),(15.4,7.8),(19,6.4),(28,7.2),(38,6.4),(52,6.4),(59.5,-.4),(64,0),(NF,0)]); hz=tr([(0,0),(8.4,0),(10.2,.05),(15.4,-.34),(19,-.27),(52,-.27),(59.5,.02),(64,0),(NF,0)]); sz=tr([(0,1),(8.4,1),(10.2,1.008),(15.4,.955),(19,.972),(52,.972),(59.5,1.004),(64,1),(NF,1)]); roll=tr([(0,0),(NF,0)]); EAR=SP([(0,0),(11.5,0),(17,17),(52,16),(59.5,-1),(64,0),(NF,0)],1.1,.5,NF); BR=SP([(0,0),(9,3),(13.5,-25),(18,-21),(28,-24),(38,-21),(52,-21),(58,2),(62,0),(NF,0)],1.3,.55,NF); yaw=lambda f:0.
    else:
        NF=76; tr=lambda k:TR(k,NF); H=dict(G); H['t1']=G['t1']-np.array([0,2.4])
        EYE=[(0,U),(11.4,U),(12.9,shut(U),'in'),(14.2,shut(G)),(17.4,mix(G,H,.8),'out'),(20,G),(31,G),(34,H),(40,G),(58,G),(59.8,shut(G),'in'),(61.2,shut(U)),(64.6,W,'out'),(67,U),(NF,U)]; REST=[(0,U),(12.4,U),(18.5,G),(59.5,G),(66,U),(NF,U)]; lx=tr([(0,0),(8,0),(10.4,8.5),(12.4,8.),(14.5,0),(NF,0)]); ly=tr([(0,0),(NF,0)])
        pitch=tr([(0,0),(9.4,0),(12.6,2.),(18.6,-3.6),(23,-2.6),(58,-2.4),(65,.3),(70,0),(NF,0)]); hz=tr([(0,0),(9.4,0),(12.6,-.10),(18.6,.10),(23,.06),(58,.05),(65,-.02),(70,0),(NF,0)]); sz=tr([(0,1),(9.4,1),(12.6,.984),(18.6,1.014),(23,1.006),(58,1.005),(65,.998),(70,1),(NF,1)]); roll=tr([(0,0),(9.4,0),(19.5,5.4),(24,4.8),(34,5.6),(46,4.6),(58,4.9),(66.5,-.2),(71,0),(NF,0)]); EAR=SP([(0,0),(13.5,0),(20,-3),(34,-5),(40,-2),(58,-2),(66,0),(NF,0)],1.,.5,NF); BR=SP([(0,0),(10,0),(17,9),(31,8),(34,15),(40,8),(58,8),(64,0),(NF,0)],1.2,.55,NF); yaw=lambda f:-1.1*roll(f)
    E_=line(EYE,EN,NF,dict(b0=.8,b1=.8)); R_=line(REST,RN,NF,dict(n=.6,m=1.8,mb=1.8))
    def face(f):
        P={n:E_(n,f) for n in EN}|{n:R_(n,f) for n in RN}
        for k in (0,1): P[f'p{k}'][:2]=P[f'p{k}'][:2]+[lx(f),ly(f)]
        P['ps']=np.clip(P['ps'],0,1); return tie(P)
    o.NF=NF; o.face=face; o.chan=lambda f:dict(pitch=pitch(f),hz=hz(f),sz=sz(f),roll=roll(f),yaw=yaw(f),hx=-.05*roll(f),earL=EAR(f),earR=EAR(f)*.94,br=BR(f),ck=0.); return o
