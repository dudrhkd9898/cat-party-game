# 새 문제에 쓰는 소품(2026-12-28 저녁): 닭, 찰흙 덩이, 빗 묶음, 등불, 달, 구름, 깃발. 앞 = -Y, 위 = Z, m. 결과 = co/data/more.json
import sys, json, time, os; sys.path.insert(0,'/home/claude/ch1/tools'); sys.argv=sys.argv
from make_new import *
CORAL=tone('#ee6f5c','#ff9c88','#b9483a'); SUN=tone('#ffc440','#ffe08a','#d8921a'); DARK='#33241f'
def hen():
    w=tone('#fff3df','#ffffff','#e0c3a4'); t=tone('#d99a5e','#f0bd87','#a56f3c'); B=Blob().add(ell((0,.02,.128),(.090,.108,.086)),w).add(cap((0,-.040,.150),(0,-.062,.240),.062,.047),w,.045).add(ell((0,-.066,.258),(.050,.049,.049)),w,.02)
    for x,y,z,a,r in ((0,.132,.222,.55,.070),(-.030,.128,.200,.80,.060),(.030,.128,.200,.80,.060)): B.add(ell((x,y,z),(.020,.026,r),rotx(-a)),t,.012)
    for s in (-1,1):
        B.add(ell((s*.086,.026,.134),(.018,.064,.046),rotx(.25)@rotz(-s*.12)),tone('#f3d2a2','#ffe7c4','#cfa06c'),.006); B.add(ell((s*.0405,-.0925,.246),(.0115,.0065,.0075)),'#f7b0a4',.001)
        B.add(cap((s*.034,.006,.060),(s*.036,-.002,.014),.0095),SUN,.006); [B.add(cap((s*.036,-.002,.010),(s*.036+dx,-.002+dy,.007),.0085,.0065),SUN,.004) for dx,dy in ((-.024,-.034),(0,-.044),(.024,-.034))]
    for y,z,r in ((-.092,.306,.0165),(-.068,.316,.0215),(-.042,.306,.0175)): B.add(ell((0,y,z),(r*.72,r,r*1.1)),CORAL,.006)
    return B.add(cap((0,-.108,.254),(0,-.146,.246),.0165,.0035),SUN,.002).add(ell((0,-.112,.222),(.0110,.0105,.0180)),CORAL,.003)
def heneye():
    B=Blob()
    for s in (-1,1): B.add(ell((s*.0355,-.0985,.2690),(.0085,.0075,.0115),rotz(s*.45)),DARK,.0).add(ell((s*.0355,-.1052,.2735),.0034),'#ffffff',.0)
    return B
def soil():
    c=tone('#bd8459','#dcaa7f','#8d5c40'); f=join([ell((0,0,.150),(.200,.170,.150)),ell((.135,.02,.105),(.115,.110,.100)),ell((-.130,-.03,.115),(.125,.115,.110)),ell((.02,-.095,.095),(.135,.090,.090)),ell((-.04,.03,.255),(.110,.095,.070)),ell((.07,.05,.22),(.080,.080,.070))],.045)
    for q in (ell((-.075,-.150,.150),(.030,.022,.030)),ell((-.020,-.166,.172),(.026,.020,.028)),ell((.036,-.166,.158),(.028,.020,.028)),ell((.185,-.050,.150),(.020,.032,.026)),ell((-.215,-.060,.170),(.018,.030,.026))): f=cut(f,q,.018)
    B=Blob().add(f,c)
    for x,y,z,r in ((.150,-.085,.055,.026),(-.175,-.115,.060,.022),(.075,-.165,.045,.020),(.120,.0,.225,.018)): B.add(ell((x,y,z),(r,r*.8,r*.7)),tone('#cdb7a6','#e6d6c8','#a08c80'),.003)
    return B.add(cap((-.04,.03,.315),(-.038,.03,.355),.0065),tone('#7fae5c'),.003).add(ell((-.068,.026,.372),(.034,.016,.010),roty(.45)),tone('#8fc065','#bfe391','#5f8f45'),.004).add(ell((-.008,.026,.374),(.034,.016,.010),roty(-.45)),tone('#8fc065','#bfe391','#5f8f45'),.004)
PITCH=.0205
def bundle():      # 빗 열 개를 나란히 세워 리본으로 묶음. 위에서 보면 줄이 열 개
    cols=[tone('#e6b356','#f6d28c','#b98435'),tone('#ee9fb4','#fac6d2','#c9748c'),tone('#8ed3b1','#b9e9d1','#5fa98a')]; idx=lambda p:np.clip(np.round(p[...,0]/PITCH+4.5),0,9)
    def f(p):
        x=p[...,0]-(idx(p)-4.5)*PITCH; q=np.stack([p[...,1],p[...,2]-.072,np.zeros(p.shape[:-1])],-1); o=np.maximum.reduce([box((0,0,0),(.150,.062,1),.032)(q)]+[-seg(q,(u,-.2),(u,-.004),.0074) for u in np.linspace(-.116,.116,8)]); a=np.abs(x)-.0060; b=o+.004; return np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0)-.0030
    def col(p,n,ao): i=idx(p).astype(int)%3; C=[c(p,n,ao) for c in cols]; return np.where((i==0)[...,None],C[0],np.where((i==1)[...,None],C[1],C[2]))
    W=5*PITCH+.006; B=Blob().add(f,col).add(box((0,0,.075),(W,.024,.069),.012),CORAL,.0)
    for s in (-1,1): B.add(ell((s*.036,-.002,.158),(.034,.018,.020),roty(-s*.35)),CORAL,.004).add(cap((s*.012,-.012,.146),(s*.044,-.030,.150),.0085,.0060),CORAL,.003)
    return B.add(ell((0,-.004,.152),(.014,.016,.014)),tone('#d9584a'),.003)
def lampbody():
    w=tone('#8a5f49','#b58869','#5f4032'); B=Blob().add(cyl((0,0,.018),.082,.018,.010),w).add(cyl((0,0,.040),.058,.010,.006),GOLD,.003).add(cyl((0,0,.222),.080,.012,.008),w,.0).add(ell((0,0,.238),(.062,.062,.034)),w,.010).add(tor((0,0,.292),.027,.0075,X90),GOLD,.003)
    for a in np.arange(4)*pi/2+pi/4: B.add(cap((np.cos(a)*.066,np.sin(a)*.066,.030),(np.cos(a)*.066,np.sin(a)*.066,.215),.0085),w,.003)
    return B
def lampglow(): return Blob().add(ell((0,0,.112),(.044,.044,.052)),tone('#ffd27a','#fff0c0','#f2a94a')).add(cap((0,0,.130),(0,0,.188),.030,.006),tone('#ffd27a','#fff0c0','#f2a94a'),.02)
def moon(): return Blob().add(cut(ell((0,0,.17),(.160,.050,.160)),ell((.085,-.004,.215),(.135,.090,.135)),.022),tone('#ffdf82','#fff4c4','#efb950'))
def moonface():      # 자는 얼굴: 감은 눈 둘, 작은 입, 볼
    B=Blob(); q=lambda x,z:(x,-.0495*np.sqrt(max(.05,1-((x)/.16)**2-((z-.17)/.16)**2))-.001,z)
    for cx,cz in ((-.108,.148),(-.050,.098)): B.add(tube([q(cx+.017*np.cos(a)*np.cos(.7)-.012*np.sin(a)*-np.sin(.7),cz-.017*np.cos(a)*np.sin(.7)+.012*np.sin(a)*np.cos(.7)) for a in np.linspace(pi,2*pi,7)],.0034),'#8a5a2a',.0)
    return B.add(ell(q(-.118,.112),(.0135,.004,.0095)),'#f79f8a',.0).add(ell(q(-.078,.066),(.0135,.004,.0095)),'#f79f8a',.0)
def cloud(): return Blob().add(join([ell((0,0,.16),(.24,.15,.15)),ell((-.22,.0,.12),(.17,.12,.11)),ell((.23,.01,.12),(.18,.12,.12)),ell((-.39,.0,.09),(.11,.085,.08)),ell((.40,.0,.09),(.12,.085,.08)),ell((.07,-.06,.10),(.20,.11,.09))],.022),tone('#fffaf2','#ffffff','#cfc3e2'))
def flag():
    w=lambda p:np.stack([p[...,0],p[...,1]+.016*np.sin(p[...,0]*26)*sm(.0,.08,p[...,0]),p[...,2]],-1); B=Blob().add(cap((0,0,0),(0,0,.60),.0135),tone('#b98d5c','#d8b286','#8b643c')).add(ell((0,0,.612),.022),GOLD,.004)
    return B.add(lambda p:box((.118,0,.485),(.112,.0085,.078),.007)(w(p))*.85,CORAL,.004).add(lambda p:box((.118,0,.485),(.1135,.0098,.018),.006)(w(p))*.85,tone('#fff1da','#ffffff','#e2c9a8'),.0008)
M2={'Hen':(hen,(-.12,-.17,-.01),(.12,.20,.35),.0046,4200),'HenEye':(heneye,(-.055,-.115,.250),(.055,-.085,.290),.0014,900,False),'MoonFace':(moonface,(-.15,-.060,.04),(.0,.0,.18),.0018,1200,False),'Soil':(soil,(-.28,-.22,-.03),(.28,.20,.41),.0080,3000),'Bundle':(bundle,(-.13,-.17,-.01),(.13,.17,.20),.0036,3800),'LampBody':(lampbody,(-.10,-.10,-.01),(.10,.10,.34),.0042,2200),'LampGlow':(lampglow,(-.06,-.06,.04),(.06,.06,.21),.0042,400,False),'Moon':(moon,(-.18,-.07,-.01),(.18,.07,.35),.0046,1500),'Cloud':(cloud,(-.54,-.20,-.01),(.56,.18,.34),.0110,1800),'Flag':(flag,(-.03,-.05,-.02),(.25,.05,.65),.0044,1500)}
if __name__=='__main__':
    only=sys.argv[1].split(',') if len(sys.argv)>1 else None; out='/home/claude/ch1/co/data/more.json'; start(); J=json.load(open(out)) if only and os.path.exists(out) else {}
    for k,a in M2.items():
        if only and k not in only: continue
        t=time.time(); v,T,n,c,ao=surface(a[0](),*a[1:5],k not in ('LampGlow','Moon','Cloud','HenEye','MoonFace'),False); Y=lambda q:np.c_[q[:,0],q[:,2],-q[:,1]]; J[k]=enc(Y(v),Y(n),np.c_[c,ao],T.ravel()); print(f'{k:10s} 점 {len(v):5d} 면 {len(T):5d} {np.round(v.max(0)-v.min(0),3)} {time.time()-t:.1f}s',flush=True)
    json.dump(J,open(out,'w'),separators=(',',':')); print(os.path.getsize(out)//1024,'KB')
