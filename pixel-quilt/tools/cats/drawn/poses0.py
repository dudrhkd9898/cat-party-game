# 평소·노려봄·능청 자세 → json. 단위 = 고통·놀람 그림의 픽셀(1 = .032913cm), 눈 가운데 (±72.2, 304.6), 코 가운데 y 345.9
import sys, json, numpy as np, io, contextlib; sys.path.insert(0,'/home/claude/work/sur')
with contextlib.redirect_stdout(io.StringIO()): from pose import A,SH,N,rs,sm
from scipy.interpolate import PchipInterpolator as PC, CubicSpline as CS
EX,EY=72.2,304.6; U=A[1]
def curve(pts,n=N):                       # 점을 지나는 매끈한 곡선
    p=np.array(pts,float); s=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; c=CS(s,p); return rs(c(np.linspace(0,s[-1],200)),n)
def eye(e,top,bot):                       # 화면 왼쪽 눈 기준(바깥 = -x). e=1 이면 뒤집음. 두 선 모두 왼쪽 → 오른쪽
    t,b=curve(top),curve(bot)
    if e: t,b=[(q*[-1,1])[::-1] for q in (t,b)]
    return t+[(-EX,EX)[e],EY],b+[(-EX,EX)[e],EY]
def glare():
    P={k:v.copy() for k,v in U.items()}
    for e in (0,1):
        P[f't{e}'],P[f'b{e}']=eye(e,[(-39,-3),(-32,-13),(-14,-12.5),(10,-3),(30,8),(37.5,14)],[(-39,-3),(-36.5,12),(-25,25.5),(-6,31),(14,29),(30,22.5),(37.5,14)])
        P[f'p{e}']=np.array([(-EX,EX)[e]+(5,-5)[e],EY+7,21.5,21.5])
    m=U['m']; c=m.mean(0); P['m']=(m-c)*[1.02,1.12]+c+[0,1.5]; P['mb']=P['m'].copy(); P['n']=P['n']+[0,-.6]; return P
def smug():
    P={k:v.copy() for k,v in U.items()}
    P['t0'],P['b0']=eye(0,[(-39.5,5),(-34,-7),(-16,-11),(8,-11.5),(29,-8),(39.5,3)],[(-39.5,5),(-34,18),(-17,24.5),(4,24),(25,19),(39.5,3)])
    P['t1'],P['b1']=eye(1,[(-39.5,2),(-33,-14),(-14,-19.5),(8,-19),(29,-12),(39.5,2)],[(-39.5,2),(-35,17),(-18,25),(4,25),(26,19),(39.5,2)])
    P['p0']=np.array([-EX+11.5,EY+1.5,22.,22.]); P['p1']=np.array([EX+11.5,EY+.5,22.,22.])
    x=curve([(-14.5,365.2),(-7,368.6),(2,369.2),(11,366),(18,358.8),(20.2,354.6)],43); P['m']=x; P['mb']=x.copy(); return P
OUT=dict(base=U,glare=glare(),smug=smug()); 
if __name__=='__main__':
    f=lambda P:{k:np.round(np.asarray(v),2).tolist() for k,v in P.items() if k in('t0','b0','t1','b1','p0','p1','n','m','mb','ps','k')}
    json.dump(dict(SH=[np.round(s,4).tolist() for s in SH],P={k:f(v) for k,v in OUT.items()}),open('m/poses.json','w')); print({k:len(v['t0']) for k,v in OUT.items()})
