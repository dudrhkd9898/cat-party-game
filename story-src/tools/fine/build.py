import sys; from cape import *
def parts(k=1):
    nu=int(112*k); a=np.linspace(-1,1,nu); U=np.sign(a)*(1-(1-np.abs(a))**1.18)      # 배지 쪽을 조금 더 촘촘히
    W=np.array([0,.06,.13,.21,.30,.40,.50,.60,.70,.79,.87,.93,.97,1.0,1.08,1.17,1.25,1.33,1.42,1.5,1.6,1.8,2.1]); P=grid(shell,U,W); n=normals(P); flip=((n[:,3]*out_(P[:,3])).sum()<0); n=-n if flip else n
    S=dict(P=P,N=n,U=U,W=W,F=faces(len(U),len(W),flip))
    Uh=np.linspace(-1,1,int(96*k)); q=np.array([0,.045,.09,.14,.19,.24,.285,.33,.38,.43,.49,.55,.61,.66,.70,.74,.785,.83,.90,.955]); Pq=np.r_[q,1.]; H=grid(hood,Uh,Pq); n=normals(np.concatenate([H[:,-2:-1],H,H[:,1:2]],1))[:,1:-1]; flip=((n[:,8]*out_(H[:,8])).sum()<0); n=-n if flip else n; n[:,-1]=n[:,0]=nrm(n[:,0]+n[:,-1])
    Hd=dict(P=H,N=n,U=Uh,W=Pq,F=faces(len(Uh),len(Pq),flip))
    A=np.linspace(0,2*pi,97); R=np.array([0,.16,.30,.42,.52,.565,.59,.603,.615,.63,.66,.72,.80,.88,.95,1.,1.10,1.22,1.35,1.5]); Bd=grid(badge,A,R); n=normals(np.concatenate([Bd[-2:-1],Bd,Bd[1:2]],0))[1:-1]; flip=((n[:,3]@BR[:,2]).sum()<0); n=-n if flip else n; n[:,0]=BR[:,2]
    return S,Hd,dict(P=Bd,N=n,U=A,W=R,F=faces(len(A),len(R),flip))
# 텍스처 한 장(1024)에서의 자리: x0,y0,x1,y1 (0~1, 위가 0)
AT=dict(shell=(.004,.004,.996,.462),hood=(.004,.472,.996,.764),wood=(.004,.774,.996,.902),badge=(.004,.912,.50,.996),gold=(.51,.912,.74,.996),cap=(.75,.912,.87,.996),lamp=(.88,.912,.996,.996)); WS=np.array([0,1.,1.5,2.1]); WT=np.array([0,.78,.93,1.])
wv=lambda w:np.interp(w,WS,WT); vw=lambda t:np.interp(t,WT,WS); rv=lambda r:np.interp(r,[0,.6,.63,1,1.5],[0,.50,.58,.86,1]); vr=lambda t:np.interp(t,[0,.50,.58,.86,1],[0,.6,.63,1,1.5])
def uvs(k,G):
    x0,y0,x1,y1=AT[k]; u={'shell':(G['U']+1)/2,'hood':(G['U']+1)/2,'badge':G['U']/(2*pi)}[k]; w={'shell':wv(G['W']),'hood':G['W'],'badge':rv(G['W'])}[k]; return np.stack([(x0+(x1-x0)*u)[:,None]*np.ones(len(w)),1-(y0+(y1-y0)*w)[None]*np.ones(len(u))[:,None]],-1)
def flat(k,A,B):      # 0~1 값 둘 → 그 칸 안의 자리
    x0,y0,x1,y1=AT[k]; return np.stack([x0+(x1-x0)*np.clip(A,0,1),1-(y0+(y1-y0)*np.clip(B,0,1))],-1)
def armweight(P):      # 망토의 점마다 두 팔을 따라 움직일 정도(0~1). 팔 가까이에 있고 몸통에서 먼 곳일수록 큼
    D=json.load(open('/home/claude/ch1/ref2/cat_dump.json')); o=[o for o in D['out'] if o['sk']][0]; V=np.array(o['p']).reshape(-1,3); bn=np.array(o['bn']); sh=P.shape[:2]; Q=P.reshape(-1,3); W=[]
    db=cKDTree(V[np.isin(bn,['spine_01','spine_02','spine_03','neck_01','pelvis'])]).query(Q,k=4)[0].mean(1)
    for a in 'lr': da=cKDTree(V[np.isin(bn,['upperarm_'+a,'lowerarm_'+a])]).query(Q,k=4)[0].mean(1); W.append(gaussian_filter((.92*sm(.38,.72,db/(db+da+1e-6))).reshape(sh),(2.2,1.6),mode='nearest'))
    return np.stack(W,-1).reshape(-1,2)
if __name__=='__main__':
    import wear; from wear import *
    S,H,D=parts(); fl=lambda k,G:(G['P'].reshape(-1,3),G['N'].reshape(-1,3),uvs(k,G).reshape(-1,2),G['F']); J={'GuardCape':enc(*join([fl('shell',S),fl('hood',H)])),'GuardBadge':enc(*fl('badge',D))}
    wa=np.concatenate([armweight(S['P'])*sm(0,.30,np.minimum(S['W'],1)*np.ones((len(S['U']),1))).reshape(-1,1),armweight(H['P'])*.30]); J['GuardCape']['a']=base64.b64encode(np.round(wa*255).astype('u1').tobytes()).decode()
    L=[]
    for P,d,name in glasses():
        for sd in ((1,) if name=='bridge' else (1,-1)):
            Q=P*[sd,1,1]; n,f=solid(Q,d*[sd,1,1]); a=np.linspace(0,1,Q.shape[0])[:,None]*np.ones(Q.shape[1]); b=np.linspace(0,1,Q.shape[1])[None]*np.ones(Q.shape[0])[:,None]; L.append((Q.reshape(-1,3),n.reshape(-1,3),flat('gold',a,b).reshape(-1,2),f))
    J['GuardGlasses']=enc(*join(L)); Q,n,f,V=staffmesh(); b=np.linspace(0,1,Q.shape[1])[None]*np.ones(len(V))[:,None]; cap,g=lamp(); a=(V[:,None]*np.ones(Q.shape[1])+.03)/1.06
    cu=lambda P:(np.linspace(0,1,P.shape[1])[None]*np.ones(P.shape[0])[:,None],np.linspace(0,1,P.shape[0])[:,None]*np.ones(P.shape[1]))
    J['GuardStaff']=enc(*join([(Q.reshape(-1,3),n.reshape(-1,3),flat('wood',a,b).reshape(-1,2),f),(cap[0].reshape(-1,3),cap[1].reshape(-1,3),flat('cap',*cu(cap[0])).reshape(-1,2),cap[2])])); J['GuardLamp']=enc(g[0].reshape(-1,3),g[1].reshape(-1,3),flat('lamp',*cu(g[0])).reshape(-1,2),g[2])
    J['fit']={k:json.load(open('/home/claude/ch1/ref2/cat_dump.json'))['bones'][k] for k in ('spine_03','Head','upperarm_l','upperarm_r')}      # 맞춘 자세의 뼈 자리
    json.dump(J,open(OUT,'w')); print({k:(v['n'],len(base64.b64decode(v['i']))//6) for k,v in J.items() if k!='fit'},len(json.dumps(J)))
