# 주인 고양이 모션: 대기(8초 되풀이) · 넣음(만세) · 놓침(손질대 쾅). s=+1 고양이 왼쪽(화면 오른쪽 기계), -1 오른쪽
import numpy as np, sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from fk import *
FPS=30; TOP=.433      # 손질대 윗면 높이(기본 자세 단위)
eo=lambda t,p=3:1-(1-np.clip(t,0,1))**p; ei=lambda t,p=2.4:np.clip(t,0,1)**p; eio=lambda t:(lambda x:x*x*(3-2*x))(np.clip(t,0,1)); bk=lambda t,k=1.5:(lambda x:1+(k+1)*(x-1)**3+k*(x-1)**2)(np.clip(t,0,1)); lin=lambda t:np.clip(t,0,1)
def tr(t,K):
    """K = [(시각, 값, 거기까지 가는 곡선)…]"""
    t=np.asarray(t,float); v=np.full(t.shape+np.shape(K[0][1]),np.nan) if np.ndim(K[0][1]) else np.zeros(t.shape); v[...]=K[0][1]
    for (a,x,*_),(b,y,*e) in zip(K[:-1],K[1:]):
        f=e[0] if e else eio; m=t>=a; u=f((t[m]-a)/(b-a)); u=u[...,None] if np.ndim(x) else u; v[m]=np.asarray(x)+(np.asarray(y)-np.asarray(x))*u
    return v
def spring(x,w,z,dt,loop=False,x0=None):      # x 를 따라가는 용수철
    y=np.empty_like(x); a=x[0] if x0 is None else x0; v=0*a
    for rep in range(3 if loop else 1):
        for i in range(len(x)):
            for _ in range(6): h=dt/6; v=v+(w*w*(x[i]-a)-2*z*w*v)*h; a=a+v*h
            y[i]=a
    return y
bump=lambda t,c,w:np.exp(-.5*((t-c)/w)**2)
def blinks(t,L):      # (시각, 깊이): 감기 .08, 머묾 .05, 뜨기 .17
    b=np.zeros_like(t)
    for c,k in L: b=np.maximum(b,k*np.where(t<c,eio((t-c+.08)/.08),1-eio((t-c-.05)/.17)))
    return b
PAWX,PAWY,PAWZ=.250,-.292,TOP+.056
def base(n): 
    z=np.zeros(n); return dict(rx=z.copy(),ry=z.copy(),rz=z.copy(),sq=z.copy(),lean=z+7.5,tw=z.copy(),bend=z.copy(),br=z.copy(),hy=z.copy(),hp=z.copy(),hr=z.copy(),ex=z.copy(),ey=z.copy(),lid=z+.10,low=z.copy(),brow=z.copy(),brt=z.copy(),jaw=z.copy(),lip=z.copy(),earL=z.copy(),earR=z.copy(),fl=z.copy(),tail=z.copy(),tailp=z.copy(),shL=z.copy(),shR=z.copy(),
      wL=np.tile([PAWX,PAWY,PAWZ],(n,1)),wR=np.tile([-PAWX,PAWY,PAWZ],(n,1)),dL=np.tile([.10,-.97,-.22],(n,1)),dR=np.tile([-.10,-.97,-.22],(n,1)),pL=np.tile([.80,.10,-.60],(n,1)),pR=np.tile([-.80,.10,-.60],(n,1)))
def idle():
    T=8.; n=int(T*FPS); t=np.arange(n)/FPS; c=base(n); b=np.sin(2*np.pi*t/ (T/3)); c['br']=.5+.5*b; c['rz']=.0035*b
    look=tr(t,[(0,1.,),(3.35,1.),(3.95,-1.,lambda u:bk(u,.9)),(7.35,-1.),(7.95,1.,lambda u:bk(u,.9)),(8.,1.)]); eye=tr(t,[(0,1.),(3.20,1.),(3.32,-1.,eo),(7.20,-1.),(7.32,1.,eo),(8.,1.)])
    glare=tr(t,[(0,0.),(4.5,0.),(4.9,1.),(5.9,1.),(6.4,0.),(8.,0.)])      # 한쪽을 유난히 째려봄
    c['hy']=21*look+1.2*np.sin(2*np.pi*t/4.)*1.; c['ex']=np.clip(26*eye-21*look,-13,13)*.75+3*eye; c['hp']=4.5-1.3*b+2.8*glare; c['hr']=-2.6*look+1.0*np.sin(2*np.pi*t/8.); c['tw']=4.5*look; c['lean']=7.5+.5*b*-1+2.2*glare; c['ey']=-2+0*t
    c['lid']=np.maximum(.10+.20*glare,blinks(t,[(.95,1.),(3.42,1.),(5.35,.0),(6.75,1.),(6.98,.8),(7.42,1.)])); c['low']=.10*glare+.25*blinks(t,[(3.42,1.),(6.75,1.),(7.42,1.)]); c['brow']=-.0035*glare; c['brt']=2.0*glare
    # 앞발 까딱까딱(초조함)
    tap=np.zeros(n); 
    for k in (1.45,1.70,1.95,2.20,5.05,5.30,5.55): u=(t-k)/.20; tap=np.maximum(tap,np.where((u>0)&(u<1),np.sin(np.clip(u,0,1)**.7*np.pi),0))
    c['dR'][:,2]=-.22+.62*tap; c['wR'][:,2]+=.012*tap; c['shR']=1.5*tap
    ear=lambda c0:np.where((t>c0)&(t<c0+.36),np.sin((t-c0)/.36*np.pi*3)*(1-(t-c0)/.36),0); c['earL']=9*ear(2.65)+2.*np.sin(2*np.pi*t/8+.5); c['earR']=9*ear(6.15)+2.*np.sin(2*np.pi*t/8+2.1); c['tail']=16*np.sin(2*np.pi*t/4.); c['tailp']=3*np.sin(2*np.pi*t/2.+1.); return c,True
def good(s):
    n=int(2.1*FPS)+1; t=np.arange(n)/FPS; c=base(n); N,F=('L','R') if s>0 else ('R','L')
    c['ex']=tr(t,[(0,6.*s),(.07,13.*s,eo),(.30,8.*s),(1.7,4.*s),(2.1,3.*s)]); c['ey']=tr(t,[(0,-2.),(.08,3.,eo),(.6,4.),(1.0,-2.),(2.1,-2.)]); c['hy']=tr(t,[(0,8.*s),(.06,8.*s),(.24,27.*s,lambda u:bk(u,1.2)),(1.55,24.*s),(2.1,10.*s)])
    # 웅크림 → 뜀 → 떨어짐 → 되튐
    c['rz']=tr(t,[(0,0.),(.26,0.),(.42,.062,lambda u:1-(1-u)**2),(.60,0.,lambda u:u*u),(2.1,0.)]); c['sq']=tr(t,[(0,0.),(.08,0.),(.22,-.105),(.30,.040,eo),(.42,.008),(.585,.025,ei),(.655,-.115,eo),(.80,.035),(.92,-.012),(1.04,0.),(2.1,0.)])
    c['lean']=tr(t,[(0,7.5),(.08,7.5),(.22,13.),(.36,3.,eo),(.60,3.),(.68,9.),(.86,4.),(1.10,5.),(1.28,9.5,eo),(1.5,7.5),(2.1,7.5)]); c['hp']=tr(t,[(0,4.),(.08,2.),(.22,9.),(.36,-7.,eo),(.60,-4.),(.68,8.),(.84,-2.),(1.06,2.),(1.22,12.),(1.40,1.),(1.56,10.),(1.76,3.),(2.1,4.5)])
    c['hr']=tr(t,[(0,0.),(.24,-4.*s),(.45,5.*s),(.70,-4.*s),(.95,3.*s),(1.3,0.),(2.1,-1.*s)]); c['tw']=tr(t,[(0,2.*s),(.26,7.*s),(1.5,6.*s),(2.1,3.*s)])
    # 두 팔 번쩍: 손질대 → 위 → (한 번 더 들썩) → 손질대 탁
    for k,sg in (('L',1),('R',-1)):
        lag=.0 if (sg==s) else .025; up=np.array([.405*sg,-.150,.930]); mid=np.array([.46*sg,-.27,.66]); pt=np.array([PAWX*sg,PAWY,PAWZ])
        c['w'+k]=tr(t,[(0,pt),(.24+lag,pt+[0,.004,-.004]),(.33+lag,mid,ei),(.43+lag,up+[.015*sg,0,.025],eo),(.60+lag,up+[0,0,-.005]),(.70+lag,up+[.012*sg,-.01,-.050],eo),(.84+lag,up+[0,0,.018]),(1.02+lag,up+[0,0,-.004]),(1.10+lag,mid+[-.03*sg,0,.03],ei),(1.17+lag,pt,lin),(2.1,pt)])
        c['d'+k]=tr(t,[(0,[.10*sg,-.97,-.22]),(.24,[.10*sg,-.95,-.30]),(.36+lag,[.45*sg,-.60,.55]),(.45+lag,[.36*sg,-.10,.95]),(1.00,[.36*sg,-.14,.95]),(1.12+lag,[.30*sg,-.85,.35]),(1.18+lag,[.10*sg,-.97,-.22]),(2.1,[.10*sg,-.97,-.22])]); c['sh'+k]=tr(t,[(0,0.),(.24,-3.),(.42,16.,eo),(1.02,14.),(1.18,0.),(2.1,0.)])
        c['p'+k]=tr(t,[(0,[.80*sg,.10,-.60]),(.25,[.80*sg,.10,-.60]),(.42,[.75*sg,-.35,-.45]),(1.02,[.75*sg,-.35,-.45]),(1.18,[.80*sg,.10,-.60]),(2.1,[.80*sg,.10,-.60])])
    # 얼굴은 끝까지 무표정, 내려와서 만족스럽게 실눈
    c['lid']=np.maximum(tr(t,[(0,.10),(.06,-.10,eo),(.24,.0),(.62,.05),(.78,.46),(1.62,.44),(1.95,.10),(2.1,.10)]),blinks(t,[(.62,1.),(1.70,1.)])); c['low']=tr(t,[(0,0.),(.62,0.),(.80,.34),(1.60,.34),(1.9,0.),(2.1,0.)]); c['brow']=tr(t,[(0,0.),(.07,.014,eo),(.24,.006),(.45,.012),(.75,.004),(1.6,.004),(2.1,0.)]); c['lip']=tr(t,[(0,0.),(.70,0.),(.90,.013),(1.60,.013),(1.95,0.),(2.1,0.)])
    c['fl']=tr(t,[(0,0.),(.07,-.8,eo),(1.2,-.35),(2.1,0.)]); c['tail']=18*np.sin(t*9.)*tr(t,[(0,0.),(.4,1.),(1.5,.8),(2.1,0.)]); c['tailp']=tr(t,[(0,0.),(.25,-10.),(.45,22.),(.70,-8.),(1.0,6.),(2.1,0.)]); c['br']=.5+0*t; return c,False
def bad(s):
    n=int(2.4*FPS)+1; t=np.arange(n)/FPS; c=base(n); N,F=('L','R') if s>0 else ('R','L'); H=.60      # 내려치는 순간
    c['ex']=tr(t,[(0,6.*s),(.06,13.*s,eo),(.30,7.*s),(1.75,5.*s),(1.9,-8.*s),(2.15,-4.*s),(2.4,3.*s)]); c['ey']=tr(t,[(0,-2.),(.3,0.),(H,3.),(1.2,-2.),(2.4,-2.)])
    sh=np.where((t>1.18)&(t<1.86),np.sin((t-1.18)*2*np.pi*2.9)*8.5*eio((t-1.18)/.08)*(1-eio((t-1.62)/.24)),0)
    c['hy']=tr(t,[(0,8.*s),(.05,8.*s),(.20,30.*s,lambda u:bk(u,1.6)),(.50,22.*s),(H,30.*s,eo),(1.18,28.*s),(1.80,22.*s),(2.02,-7.*s),(2.18,-6.*s),(2.4,8.*s)])+sh; c['hp']=tr(t,[(0,4.),(.20,2.),(.50,-9.,eo),(H-.02,4.,ei),(H+.05,9.,eo),(H+.19,-5.,eo),(1.02,-3.5),(1.20,5.),(1.8,3.),(2.02,-7.),(2.18,-6.),(2.4,4.5)])
    c['hr']=tr(t,[(0,0.),(.22,-3.*s),(.50,5.*s),(H+.03,-6.*s,eo),(.85,-3.*s),(1.8,-1.*s),(2.02,4.*s),(2.4,0.)])
    c['lean']=tr(t,[(0,7.5),(.18,8.),(.50,-4.5,eo),(H,17.,ei),(H+.06,19.,eo),(.80,15.),(1.15,13.),(1.8,9.),(2.02,5.),(2.4,7.5)]); c['tw']=tr(t,[(0,2.*s),(.20,5.*s),(.50,-8.*s,eo),(H,12.*s,ei),(.85,9.*s),(1.8,5.*s),(2.4,2.*s)]); c['bend']=tr(t,[(0,0.),(.50,-5.*s,eo),(H,5.*s,ei),(.9,2.*s),(1.8,0.),(2.4,0.)])
    c['sq']=tr(t,[(0,0.),(.30,.0),(.50,.035),(H,.02),(H+.05,-.075,eo),(H+.17,.025),(H+.30,-.008),(1.0,0.),(2.4,0.)]); tre=np.where((t>H+.05)&(t<1.15),np.sin(t*2*np.pi*11)*(1-(t-H)/.55).clip(0,1),0); c['rx']=.0035*tre; hold=np.where((t>.34)&(t<.53),np.sin(t*2*np.pi*14),0); c['br']=tr(t,[(0,.5),(.50,2.4),(H+.03,.0,eo),(1.1,.5),(2.4,.5)])
    for k,sg in (('L',1),('R',-1)):
        pt=np.array([PAWX*sg,PAWY,PAWZ]); d0=[.10*sg,-.97,-.22]
        if sg==s:
            hi=np.array([.330*sg,-.085,1.010]); hit=np.array([.215*sg,-.315,PAWZ-.006])
            c['w'+k]=tr(t,[(0,pt),(.16,pt),(.27,[.43*sg,-.25,.72],ei),(.44,hi,eo),(.53,hi+[.010*sg,.030,.018]),(H,hit,lambda u:u**2.2),(H+.06,hit+[0,0,.012],eo),(H+.13,hit),(1.7,hit),(1.95,pt),(2.4,pt)])+np.c_[0*t,0*t,.004*hold]; c['d'+k]=tr(t,[(0,d0),(.16,d0),(.30,[.40*sg,-.70,.60]),(.46,[.10*sg,-.05,1.]),(.53,[.05*sg,.22,.97]),(H,[.04*sg,-.985,-.17],lambda u:u**2.2),(1.7,[.04*sg,-.985,-.17]),(1.95,d0),(2.4,d0)]); c['sh'+k]=tr(t,[(0,0.),(.16,0.),(.46,22.,eo),(.53,23.),(H,-7.,ei),(.85,-3.),(1.9,0.),(2.4,0.)]); c['p'+k]=tr(t,[(0,[.80*sg,.10,-.60]),(.18,[.80*sg,.10,-.60]),(.42,[.85*sg,-.10,-.35]),(.53,[.85*sg,-.10,-.35]),(H,[.80*sg,.10,-.60]),(2.4,[.80*sg,.10,-.60])])
        else:      # 다른 앞발은 충격에 들썩
            c['w'+k]=tr(t,[(0,pt),(H,pt),(H+.07,pt+[.004*sg,.0,.060],eo),(H+.17,pt,ei),(H+.23,pt+[0,0,.014],eo),(H+.30,pt,ei),(2.4,pt)]); c['d'+k]=tr(t,[(0,d0),(H,d0),(H+.07,[.12*sg,-.93,.12],eo),(H+.18,d0,ei),(2.4,d0)])
    c['jaw']=tr(t,[(0,0.),(H-.07,0.),(H-.01,14.),(H+.04,21.,eo),(.82,19.),(.98,15.),(1.14,1.),(1.25,0.),(2.4,0.)])+np.where((t>H+.06)&(t<1.0),1.6*np.sin(t*2*np.pi*9),0); c['lid']=np.maximum(tr(t,[(0,.10),(.06,-.08,eo),(.30,.02),(H,.12),(1.1,.10),(1.25,.48),(1.75,.48),(1.92,.62),(2.12,.62),(2.4,.10)]),blinks(t,[(1.22,1.),(2.22,1.)])*1.); c['low']=tr(t,[(0,0.),(H,.05),(1.2,.05),(1.35,.16),(1.8,.16),(2.4,0.)])
    c['brow']=tr(t,[(0,0.),(.08,.010,eo),(.24,.002),(.50,-.002),(H,-.0065,eo),(1.1,-.0060),(1.9,.002),(2.4,0.)]); c['brt']=tr(t,[(0,0.),(.24,3.),(H,7.),(1.1,6.),(2.0,0.),(2.4,0.)]); c['lip']=tr(t,[(0,0.),(H,-.004),(1.1,-.006),(1.9,-.004),(2.4,0.)])
    c['fl']=tr(t,[(0,0.),(.06,-.5,eo),(.24,.55),(H,1.15,eo),(1.1,1.),(1.85,.7),(2.4,0.)]); c['tail']=26*np.sin(t*7.)*tr(t,[(0,0.),(.3,1.),(1.7,.9),(2.4,0.)]); c['tailp']=tr(t,[(0,0.),(.5,14.),(H+.05,-8.,eo),(1.2,4.),(2.4,0.)]); return c,False
def poses(c,loop,R,d):
    n=len(c['rx']); dt=1/FPS; vz=np.gradient(c['rz'])/dt; hv=np.gradient(c['hp'])/dt; yv=np.gradient(c['hy'])/dt
    # 귀·꼬리는 늦게 따라오며 출렁
    e_t=-.9*np.clip(vz,-1.2,1.2)*9+.030*hv; el=spring(e_t+c['earL'],26,.26,dt,loop); er=spring(e_t+c['earR'],26,.26,dt,loop); ey=spring(-.020*yv,22,.30,dt,loop); fl=spring(c['fl'],24,.42,dt,loop); ty=[spring(c['tail']-.10*yv*.5,w,.55,dt,loop) for w in (20,13,9)]; tp=[spring(c['tailp']-6*np.clip(vz,-1.5,1.5),w,.45,dt,loop) for w in (20,14,10)]; out=[]
    for i in range(n):
        g=lambda k:c[k][i]; P={}; q=g('sq'); P['root']=(None,(g('rx'),g('ry'),g('rz')),(1-q*.55,1-q*.55,1+q)); L=g('lean')*D2R; W=g('tw')*D2R; B=g('bend')*D2R; br=g('br')*.0115
        for b,a in (('pelvis',.10),('spine_01',.30),('spine_02',.32),('spine_03',.28)): P[b]=(rz(W*a)@ry(B*a)@rx(L*a),)
        P['spine_03']=(P['spine_03'][0],None,(1+br*.9,1+br*1.2,1+br*.5)); k=np.array([1/(1+br*.9),1/(1+br*1.2),1/(1+br*.5)]); hy,hp,hr=g('hy')*D2R,(g('hp')-7.)*D2R,g('hr')*D2R; cmp=-.80*L; P['neck_01']=(rz((hy-W)*.35)@ry(hr*.3)@rx(hp*.3+cmp*.4),None,k); P['Head']=(rz((hy-W)*.65)@ry(hr*.7)@rx(hp*.7+cmp*.6),)
        P['clavicle_l']=(ry(-(g('shL')+br*60)*D2R),); P['clavicle_r']=(ry((g('shR')+br*60)*D2R),)
        f=fl[i]; P['ear_l']=(ry((13*f+el[i])*D2R)@rz((15*max(f,0)+6*min(f,0)+ey[i])*D2R),); P['ear_r']=(ry(-(13*f+er[i])*D2R)@rz((-(15*max(f,0)+6*min(f,0))+ey[i])*D2R),)
        for j,b in enumerate(('tail_01','tail_02','tail_03')): P[b]=(rz(ty[j][i]*(.55,.75,.9)[j]*D2R)@rx(-tp[j][i]*(.5,.7,.9)[j]*D2R),)
        P.update(face(d,blink=g('lid'),low=g('low'),look=(g('ex'),g('ey')),brow=g('brow'),browt=g('brt'),jaw=g('jaw'),lip=g('lip')))
        for k_,sd in (('l','L'),('r','R')): h=c['d'+sd][i]; R.arm(P,k_,c['w'+sd][i],h/np.linalg.norm(h),c['p'+sd][i])
        out.append(P)
    return out
CLIPS={'idle':idle,'good_l':lambda:good(1),'good_r':lambda:good(-1),'bad_l':lambda:bad(1),'bad_r':lambda:bad(-1)}
