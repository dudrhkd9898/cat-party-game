# 고양이 체형 셋의 겉면(미터, 똑바로 선 자세). body(k) → 점 V, 면 F, 뼈 이름 B. 머리·목·가슴 뼈의 기울기를 없앤 자리
import json, numpy as np
K=.4032258; REST=dict(Head=(0,.7376,.0075),neck_01=(0,.6421,.0067),spine_03=(0,.5229,.0035)); _B={}
def body(k='orange'):
    if k in _B: return _B[k]
    D=json.load(open(f'/home/claude/ch1/ref2/body_{k}.json')); V=[];F=[];B=[];o=0
    for m in D['out']: P=np.array(m['p']).reshape(-1,3); I=np.array(m['i']).reshape(-1,3); V.append(P); F.append(I+o); B+=m['bn']; o+=len(P)
    V=np.concatenate(V); F=np.concatenate(F); B=np.array(B); hd=np.array([b=='Head' or b.lower().startswith(('ear','eye','jaw','brow','cheek','lip')) for b in B]); 
    for n,s in (('Head',hd),('neck_01',B=='neck_01'),('spine_03',np.isin(B,['spine_03','clavicle_l','clavicle_r']))):
        M=np.array(D['B'][n]).reshape(4,4).T; Q=V[s]-M[:3,3]; V[s]=Q@M[:3,:3]+np.array(REST[n])      # 뼈의 기울기를 되돌림
    _B[k]=(V*K,F,B,hd); return _B[k]
