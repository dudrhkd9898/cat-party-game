# python3 dump.py <joy|sad|flu2|pain|sur|gs:glare|gs:smug> → /tmp/dr_<이름>.npz : 프레임마다 모든 자세 값(공통 단위)과 고개 값
import sys, io, contextlib, numpy as np; a=sys.argv[1]; d,_,sub=a.partition(':')
sys.path.insert(0,'/home/claude/work/'+('drawn' if d=='gs' else d)); 
with contextlib.redirect_stdout(io.StringIO()):
    if d=='gs': import gs; anim=gs.clip(sub); S,Y0,Z0=.032913,304.6,25.395
    else: import anim, draw; S,Y0,Z0=getattr(draw,'S',None) or draw.S, draw.Y0, draw.Z0
SU,YU,ZU=.032913,304.6,25.395; u=lambda p:np.c_[np.asarray(p)[:,0]*S/SU,YU-((Z0-(np.asarray(p)[:,1]-Y0)*S)-ZU)/SU]; r=S/SU
pick=lambda p,n:np.stack([np.interp(np.linspace(0,len(p)-1,n),np.arange(len(p)),p[:,i]) for i in (0,1)],1); C=[(-72.2,304.6),(72.2,304.6)]; NZ=(0,345.9); Z6=np.zeros((6,2)); sc=lambda P,k:float(np.asarray(P[k]).ravel()[0]) if k in P else 0.
def rec(f):
    P=anim.face(f); o={}
    for e in (0,1):
        for k in 'tb': o[f'{k}{e}']=pick(u(P[f'{k}{e}']),24)-C[e]
        p=np.asarray(P[f'p{e}'],float); q=u(p[None,:2])[0]-C[e]; o[f'p{e}']=np.r_[q,p[2:]*r]
        for k in 'cwf': o[f'{k}{e}']=pick(u(P[f'{k}{e}']),6)-C[e] if f'{k}{e}' in P and np.abs(P[f'{k}{e}']).max()>0 else Z6
    n=u(P['n']); o['n']=np.stack([np.interp(np.arange(20)*len(n)/20,np.arange(len(n)+1),np.r_[n[:,i],n[0,i]]) for i in (0,1)],1)-NZ; o['m']=pick(u(P['m']),21)-NZ; o['mb']=pick(u(P['mb']),21)-NZ if 'mb' in P else o['m'].copy()
    o['j']=pick(u(P['j']),15)-NZ if 'j' in P else np.zeros((15,2)); o['tg']=pick(u(P['tg']),11)-NZ if 'tg' in P else np.zeros((11,2)); ju=np.asarray(P['ju'],float)*20/(len(P['m'])-1) if 'ju' in P else (0,0)
    o['s']=np.array([sc(P,'ps'),sc(P,'k'),sc(P,'ca'),sc(P,'wa'),sc(P,'fa'),sc(P,'ld'),sc(P,'br')*r,sc(P,'ph'),*ju]); c=anim.chan(f); o['h']=np.array([c.get(k,0.) for k in ('pitch','hz','sz','roll','yaw','hx','earL','earR','earb','br','brz','ck')]); return o
F=[rec(f) for f in np.arange(0,anim.NF+1)]; np.savez(f'/tmp/dr_{sub or d}.npz',**{k:np.array([x[k] for x in F]) for k in F[0]}); b=F[0]; print(a,len(F),'눈 폭 cm',round(float(np.ptp(b['t0'][:,0])*SU),2),'눈동자',np.round(b['p0'],1),'코',np.round(b['n'].mean(0),1),'입',np.round(b['m'][[0,10,-1]],1).tolist())
