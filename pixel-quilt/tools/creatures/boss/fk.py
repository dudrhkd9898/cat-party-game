# 자세 계산: 뼈마다 "기본 자세의 축"(x 고양이 왼쪽, -y 앞, z 위)으로 돌림·옮김을 적으면 변환을 구함 + 팔 IK
import numpy as np, json
def rx(a): c,s=np.cos(a),np.sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(a): c,s=np.cos(a),np.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rz(a): c,s=np.cos(a),np.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def rv(a,t): a=np.asarray(a,float)/np.linalg.norm(a); K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]); return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def swing(a,b):
    a,b=a/np.linalg.norm(a),b/np.linalg.norm(b); c=np.cross(a,b); s=np.linalg.norm(c); return np.eye(3) if s<1e-9 else rv(c,np.arctan2(s,a@b))
D2R=np.pi/180
class Rig:
    def __init__(s,names,parents,heads,tails,rest): s.n=list(names); s.p=dict(zip(names,parents)); s.h={k:np.array(v,float) for k,v in zip(names,heads)}; s.t={k:np.array(v,float) for k,v in zip(names,tails)}; s.L={k:np.array(v,float) for k,v in zip(names,rest)}
    def solve(s,pose):
        """pose = {뼈: (R 3x3 또는 None, 옮김 또는 None, 크기 또는 None)} → {뼈: 4x4 기본→자세 변환}"""
        D={}
        for b in s.n:
            M=np.eye(4); q=pose.get(b)
            if q is not None:
                R,t,k=(list(q)+[None]*3)[:3]; A=np.eye(3) if R is None else R; A=A if k is None else A@np.diag(np.broadcast_to(k,3)); M[:3,:3]=A; M[:3,3]=s.h[b]-A@s.h[b]+(0 if t is None else np.asarray(t))
            D[b]=(D[s.p[b]]@M) if s.p[b] else M
        return D
    def basis(s,b,q):      # 블렌더 pose bone 의 matrix_basis
        R,t,k=(list(q)+[None]*3)[:3]; A=np.eye(3) if R is None else R; A=A if k is None else A@np.diag(np.broadcast_to(k,3)); M=np.eye(4); M[:3,:3]=A; M[:3,3]=s.h[b]-A@s.h[b]+(0 if t is None else np.asarray(t)); return np.linalg.inv(s.L[b])@M@s.L[b]
    def arm(s,pose,k,wrist,hand,pole,it=3):
        """손목을 wrist 에, 손끝은 hand 방향, 팔꿈치는 pole 쪽으로"""
        sg=1 if k=='l' else -1; ua,la,ha=f'upperarm_{k}',f'lowerarm_{k}',f'hand_{k}'; cl=f'clavicle_{k}'; D=s.solve({b:q for b,q in pose.items() if b not in(ua,la,ha)}); P=D[cl]; S=(P@np.r_[s.h[ua],1])[:3]; l1=np.linalg.norm(s.h[la]-s.h[ua]); l2=np.linalg.norm(s.h[ha]-s.h[la]); Pr=P[:3,:3]; Pi=np.linalg.inv(Pr); tg=np.array(wrist,float)
        for _ in range(it):
            v=tg-S; d=min(max(np.linalg.norm(v),abs(l1-l2)+.02),(l1+l2)*.999); u=v/np.linalg.norm(v); c=(l1*l1+d*d-l2*l2)/(2*l1*d); a=np.arccos(np.clip(c,-1,1)); po=np.asarray(pole,float); po=po-(po@u)*u; po/=np.linalg.norm(po); d1=u*np.cos(a)+po*np.sin(a); E=S+d1*l1; W=S+u*d; d2=W-E; d2/=np.linalg.norm(d2)
            r0=np.array([sg,0,0.]); R1=swing(r0,Pi@d1); pose[ua]=(R1,); N=Pr@R1; R2=swing(r0,np.linalg.inv(N)@d2); pose[la]=(R2,); N2=N@R2; hd=np.asarray(hand,float); pose[ha]=(swing(r0,np.linalg.inv(N2)@hd),)
            D=s.solve(pose); w=(D[ha]@np.r_[s.h[ha],1])[:3]; tg=tg+(np.array(wrist)-w)
            if np.linalg.norm(np.array(wrist)-w)<1e-4: break
        return pose
def load(A):
    """블렌더 뼈대 물체 → Rig + 눈꺼풀이 도는 축(뼈대의 사용자 속성 lid 에 적어 둠)"""
    W=np.array(A.matrix_world); o=[]
    def walk(b): o.append(b); [walk(c) for c in b.children]
    [walk(b) for b in A.data.bones if not b.parent]; w=lambda p:(W@np.r_[np.array(p),1])[:3]
    return Rig([b.name for b in o],[b.parent.name if b.parent else '' for b in o],[w(b.head_local) for b in o],[w(b.tail_local) for b in o],[W@np.array(b.matrix_local) for b in o]),dict(lid=json.loads(A['lid']))
def face(d,blink=(0,0),low=(0,0),look=(0,0),brow=(0,0),browt=(0,0),jaw=0,lip=(0,0),tilt=0,lowlip=None):
    """얼굴 뼈. blink 0 뜸~1 감음(왼,오른), low 아래 눈꺼풀, look(왼쪽+, 위+)도, brow 높이(+위)·browt 안쪽 기울기, jaw 벌림(도), lip 입꼬리(+위)"""
    P={}; b2=lambda a:(a,a) if np.ndim(a)==0 else a; blink,low,brow,browt,lip=map(b2,(blink,low,brow,browt,lip))
    for i,(k,sg) in enumerate((('l',1),('r',-1))):
        for nm,v in (('up',blink[i]),('dn',low[i])): L=d['lid'][nm+('R' if k=='l' else 'L')]; R=rv(L['axis'],L['sgn']*L['alpha']*v); P[f'lid_{nm}_{k}']=(R,)
        P[f'eye_{k}']=(rz(look[0]*D2R)@rx(-look[1]*D2R),); P[f'brow_{k}']=(ry(-browt[i]*D2R*sg),(-.25*browt[i]*.001*sg,-.10*abs(brow[i]),brow[i])); P[f'lip_{k}']=(None,(sg*.30*max(lip[i],0),.10*lip[i],lip[i]))
    P['jaw']=(rx(jaw*D2R),); ll=max(jaw,0)*.00062 if lowlip is None else lowlip; P['lip_low']=(None,(0,.25*ll,-ll)); return P
