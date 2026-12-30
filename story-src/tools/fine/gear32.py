# 도감을 다 채우면 받는 선물 넷(그림 없이, 2026-12-30): 꼬마 고래 배낭(whale, 물고기), 꽃비 우산(brolly, 꽃), 황금 고양이 동상(d18, 보물), 별밤 램프(l13, 별자리)
#  whale 은 등에 메는 자리 그대로, brolly 는 손이 (0,0,0). python3 gear32.py [이름,이름] → fine_test, all → fine_gift
from gear27 import *
from gear28 import disc, outl as outl_, clay as clay_, wd, glow
from gear14 import eye
from gear26 import tube, path, puffy, heart
gold=lambda k=.10:(lambda c:.665+top(c,k)+spk(c,.006,7)); GOLD='#efb83c'
def drop_(P,r,col='#9fd8f4'): return tube(P,r,col,m=14,kind='clay',paint=lambda c:.70+top(c,.05)+(plain(c)-.64))
def whale():
    I=Item('whale'); M=T(0,.2060,-.1040,-12,180); C=A3(0,0,.0170); R=A3(.0720,.0610,.0440); bl='#5f98d8'; cr='#f7f0e2'
    zf=lambda x,y:C[2]+R[2]*math.sqrt(max(.02,1-(x/R[0])**2-(y/R[1])**2)); be=lambda c:soft((-.0125+.050*(np.abs(c.P[...,0])/.07)**2.2)-c.P[...,1],.0016)
    pt=lambda c:cat(.64+top(c,.07)+spk(c,.012,7)-.17*be(c)*np.exp(-(((c.P[...,0]+.0070)%.0140-.0070)/.0013)**2)*sm(-.018,-.026,c.P[...,1]),be(c),tone(bl),tone(cr)); I.add(ell(tuple(C),tuple(R),bl,'clay',34,52,f=lambda D:1+.05*np.clip(-D[...,1],0,1)**2,paint=pt).at(M))
    for s in (-1,1):
        p_=M@np.array([s*.0330,.0085,zf(s*.033,.0085)-.0008,1.]); d_=M[:3,:3]@A3(s*.30,.06,.95); I.add(eye(tuple(p_[:3]),.0078,tuple(d_)))
        I.add(ell((0,0,0),(.0085,.0056,.0014),'#f4a9b4','clay',5,12,ao=0).at(M@orient_((s*.0470,-.0040,zf(s*.047,-.004)-.0004),(s*.62,-.05,.78))))
        o=outl_([(-.010,.012),(.012,.018),(.040,.006),(.052,-.018),(.036,-.016),(.012,-.012),(-.010,-.010)],45,.003); I.add(puffy(o if s>0 else (o*[-1,1])[::-1],.0125,bl,clay_(.06),cen=(s*.016,0)).at(M@T(s*.0600,-.0140,.0200,0,s*16,-s*14)))
    I.add(rod([(x,-.0040-.0075*(1-(x/.0125)**2),zf(x,-.0040-.0075*(1-(x/.0125)**2))+.0004) for x in np.linspace(-.0125,.0125,11)],.0015,'#3a4c78','clay',nr=7).at(M))
    p=path([(0,.040,.004),(0,.066,-.004),(0,.084,-.001)],20); I.add(tube(p,np.interp(np.linspace(0,1,20),[0,1],[.0230,.0085]),bl,m=20,paint=clay_(.06)).at(M))
    fl=outl_([(0,-.004),(.012,.006),(.030,.026),(.050,.030),(.042,.012),(.020,-.006),(0,-.014),(-.020,-.006),(-.042,.012),(-.050,.030),(-.030,.026),(-.012,.006)],81,.0025); I.add(puffy(fl,.0125,bl,clay_(.06),cen=(0,-.002)).at(M@T(0,.0900,.0010,-14)))
    I.add(straps('#f0b64a')); return I
def brolly():      # 손에서 꽃줄기가 얼굴 옆을 비켜 올라가다 머리 위로 휘어 꽃이 핌
    I=Item('brolly'); pk='#f59ab8'; n=8; H=.3300; R=.1960; hub=A3(-.0800,.5320,-.0300); Mc=T(*hub,-5,0,-4)@T(0,-H,0); a=np.linspace(pi,3*pi,193); lobe=.845+.155*np.abs(np.cos(a*n/2))**.55; cup=np.abs(np.cos(a*n/2)); Y=lambda s:H-.0900*s**1.85-.0130*(1-cup)*s**2; th=.0050; L=[]; O=[]
    ring_=lambda s,dy:np.stack([R*s*lobe**(s**1.5)*np.sin(a),Y(s)+dy,R*s*lobe**(s**1.5)*np.cos(a)],-1); up=np.array([0,1.,0]); ro=np.stack([np.sin(a),0*a,np.cos(a)],-1)
    for s in (.03,.22,.42,.62,.80,.93,.985): L.append(ring_(s,-th)); O.append(np.broadcast_to(-up,ro.shape))
    L.append(ring_(1.0,-th*.5)); O.append(ro)
    for s in (.985,.93,.86,.76,.66,.56,.46,.36,.27,.19,.12,.06,.015): L.append(ring_(s,0)); O.append(np.broadcast_to(up,ro.shape))
    def pt(c):
        r=np.hypot(c.P[...,0],c.P[...,2]); q=np.arctan2(c.P[...,0],c.P[...,2]); m=np.abs(np.cos(q*n/2)); t=.64+top(c,.05)+spk(c,.010,7)-.17*np.exp(-(m/.10)**2)*sm(.030,.060,r)-.05*np.exp(-((1-m)/.02)**2)*sm(.05,.09,r); e=sm(.095,.165,r)[...,None]; v=ramp(t,tone(pk))*(1-e*.55)+ramp(t,tone('#fbd3e0'))*e*.55; k=soft(.0400-r,.0014)[...,None]; return v*(1-k)+ramp(t+.03*np.sin(r*900),tone('#f8d25c'))*k
    I.add(Part(np.array(L),pk,'cloth',(0,1),out=np.array(O),paint=pt).at(Mc)); I.add(ell((0,H+.0060,0),(.0100,.0110,.0100),'#f8d25c','clay',10,18,paint=clay_(.05)).at(Mc))
    up_=Mc[:3,:3]@A3(0,1,0); st=[(0,-.0500,0),(0,0,0),(.0260,.1150,.0005),(.0520,.2450,-.0040),(.0500,.3500,-.0120),(.0060,.4380,-.0220),tuple(hub-up_*.0560),tuple(hub-up_*.0040)]; P_=path(st,64); I.add(tube(P_,np.interp(np.linspace(0,1,64),[0,1],[.0060,.0046]),'#7fb96f',m=14,up=(0,0,1),paint=clay_(.05)),tube(path([(0,-.0400,0),(0,-.0640,0),(.0050,-.0800,0),(.0180,-.0860,0),(.0290,-.0770,0),(.0310,-.0650,0)],30),np.full(30,.0080),'#5f9f54',m=14,paint=clay_(.06)),lathe([(0,-.0430),(.0088,-.0425),(.0096,-.0390),(.0088,-.0355),(0,-.0350)],nr=16,col='#f8d25c',kind='metal'))
    I.add(lathe([(.0045,.2520),(.0090,.2530),(.0096,.2580),(.0090,.2630),(.0045,.2640)],nr=16,col='#f8d25c',kind='metal').at(Mc))
    for i in range(n): q=(i+.5)*2*pi/n; s=.62; r=R*s*.93; I.add(rod([(.0080*math.sin(q),.2590,.0080*math.cos(q)),(r*math.sin(q),H-.0900*s**1.85-.0130*s**2-.0040,r*math.cos(q))],.0016,'#e9d9b8','metal',nr=6,cap=0).at(Mc))
    for s,k,q in ((1,.34,.4),(-1,.27,-.3)): o=outl_([(0,-.005),(.014,-.012),(.032,-.008),(.044,.004),(.030,.011),(.013,.010),(0,.005)],37,.002); I.add(puffy(o if s>0 else (o*[-1,1])[::-1],.0075,'#8cc56e',clay_(.05),cen=(s*.02,0)).at(T(*(P_[int(k*63)]+A3(s*.0036,0,0)),0,math.degrees(q),s*24)))
    return I
def d18():
    I=Item('d18'); wh='#f4ecdf'; I.add(lathe([(0,0),(.1180,0),(.1230,.0040),(.1230,.0170),(.1170,.0215),(.1030,.0240),(.1000,.0300),(.1000,.0520),(.1040,.0560),(.1100,.0590),(.1120,.0640),(.1090,.0690),(.0980,.0705),(0,.0710)],nr=56,col=wh,kind='clay',round_=56,paint=lambda c:.665+(plain(c)-.64)+.03*np.sin(np.arctan2(c.P[...,0],c.P[...,2])*3+c.P[...,1]*60)),lathe([(.1000,.0265),(.1025,.0285),(.1000,.0305)],nr=56,col=GOLD,kind='metal'),lathe([(.1000,.0495),(.1025,.0515),(.1000,.0535)],nr=56,col=GOLD,kind='metal'))
    G_=gold(); I.add(ell((0,.1420,-.004),(.0730,.0850,.0640),GOLD,'metal',26,40,f=lambda D:1+.10*np.clip(-D[...,1],0,1)**1.5,paint=G_)); H=A3(0,.2660,.006); R=A3(.0740,.0610,.0590); zf=lambda x,y:H[2]+R[2]*math.sqrt(max(.02,1-((x-H[0])/R[0])**2-((y-H[1])/R[1])**2)); I.add(ell(tuple(H),tuple(R),GOLD,'metal',28,44,f=lambda D:1+.045*np.clip(-D[...,1],0,1)*np.abs(D[...,0]),paint=G_))
    for s in (-1,1):
        o=outl_([(-.026,-.012),(-.019,.020),(-.003,.044),(.006,.044),(.020,.016),(.024,-.012)],45,.005); e=o if s>0 else (o*[-1,1])[::-1]; Me=T(s*.0420,.3120,.0040,-6,s*10,-s*14); I.add(puffy(e,.0220,GOLD,G_,'metal',cen=(0,.006)).at(Me),puffy(e*[.56,.56]+[0,.001],.0100,'#f7d98a',G_,'metal',cen=(0,.004)).at(Me@T(0,0,.0072)))
        L=np.linspace(-1,1,13); I.add(rod([(s*.0300+u*.0125,.2720+.0068*(1-u*u),zf(s*.030+u*.0125,.2720+.0068*(1-u*u))+.0006) for u in L],.0020,'#8a5a1e','clay',nr=7))
        I.add(ell((s*.0105,.2475,zf(s*.0105,.2475)-.0035),(.0145,.0105,.0100),GOLD,'metal',12,18,paint=G_)); 
        for y,d in ((.2540,3),(.2460,-7)): I.add(rod([(s*.0400,y,zf(s*.040,y)+.0004),(s*.0560,y+.0012*d*.6,zf(s*.056,y)+.0010),(s*.0690,y+.0016*d*.7,zf(s*.0690,y)+.0040)],.0011,'#c98f28','metal',n=9,nr=6))
        I.add(ell((s*.0300,.0830,.0470),(.0235,.0150,.0290),GOLD,'metal',12,20,paint=G_),*[rod([(s*.030+dx,.0890,.0705),(s*.030+dx,.0800,.0755)],.0010,'#c98f28','clay',nr=5) for dx in (-.008,.008)])
        I.add(ell((s*.0520,.1080,.0100),(.0330,.0420,.0440),GOLD,'metal',14,22,paint=G_))
    I.add(ell((0,.2545,zf(0,.2545)+.0040),(.0062,.0046,.0040),'#d9773f','clay',8,12)); 
    I.add(tube(path([(.0580,.1880,.018),(.0880,.2100,.030),(.0980,.2500,.036),(.0950,.2820,.038)],24),np.interp(np.linspace(0,1,24),[0,.5,1],[.0230,.0195,.0190]),GOLD,m=18,kind='metal',paint=G_),ell((.0945,.2920,.0390),(.0225,.0235,.0205),GOLD,'metal',14,20,paint=G_),*[ell((.0945+dx,.3080+dy,.0520),(.0056,.0060,.0050),'#f7d98a','metal',7,10) for dx,dy in ((-.0110,-.004),(0,.001),(.0110,-.004))],ell((.0945,.2900,.0575),(.0095,.0080,.0040),'#f7d98a','metal',7,12))
    I.add(tube(path([(-.0560,.1880,.018),(-.0720,.1650,.044),(-.0440,.1500,.066)],18),np.interp(np.linspace(0,1,18),[0,1],[.0220,.0175]),GOLD,m=16,kind='metal',paint=G_),ell((-.0360,.1490,.0700),(.0190,.0165,.0165),GOLD,'metal',12,18,paint=G_))
    I.add(puffy(heart(.0560),.0200,'#e4596a',lambda c:.66+top(c,.10)+.22*soft(.0060-np.hypot(c.P[...,0]+.0130,(c.P[...,1]-.0080)*1.2),.002),'clay',cen=(0,.002)).at(T(-.0030,.1560,.0830,-6)))
    q=np.linspace(0,2*pi,65); I.add(Part(loft(np.stack([.0560*np.sin(q),.2130+.0040*np.cos(q),.0060+.0480*np.cos(q)],-1),circ(.0066,10),(0,1,0),0,closed=True),'#d9504f','cloth',(1,1),out=None) if False else tube(np.stack([.0575*np.sin(q),.2115-.0050*np.cos(q),.0060+.0510*np.cos(q)],-1),np.full(65,.0068),'#d9504f',m=10,kind='cloth',cap=False),ell((0,.2010,.0610),(.0130,.0130,.0125),'#f9dc78','metal',12,18,paint=gold(.12)),ell((0,.1975,.0730),(.0030,.0026,.0018),'#8a5a1e','clay',5,8))
    I.add(tube(path([(-.040,.0900,-.040),(-.0880,.0920,-.020),(-.1080,.1240,.006),(-.0980,.1620,.014),(-.0820,.1760,.012)],34),np.interp(np.linspace(0,1,34),[0,.6,1],[.0190,.0170,.0150]),GOLD,m=16,kind='metal',up=(0,1,0),paint=G_)); I.add(puffy(outl_([(-.030,-.009),(.030,-.009),(.030,.009),(-.030,.009)],37,.004),.0050,'#f9dc78',gold(.05),'metal').at(T(0,.0405,.1000))); return I
def l13():
    I=Item('l13'); nv='#34467f'; C=A3(0,.1660,0); R=.0800; I.add(disc(.0830,.0200,'#a8754e'),lathe([(.0540,.0190),(.0500,.0280),(.0300,.0420),(.0215,.0600),(.0225,.0760),(.0400,.0900),(.0520,.0980)],nr=32,col='#8f6242',kind='wood',paint=wd(.6,4)))
    def pt(c): n=nrm(c.P-C); r=np.random.default_rng(3); S=nrm(r.normal(size=(60,3))); d=(n@S.T); k=np.max(soft(d-np.cos(r.uniform(.016,.034,60)),.00012),-1)[...,None]; mw=np.exp(-((n@nrm(A3(.5,.7,.4)))/.20)**2)[...,None]; v=ramp(.64+top(c,.10)+spk(c,.008,7),tone(nv)); v=v*(1-.30*mw)+np.array([142,132,214.])*.30*mw; return v*(1-k)+np.array([255,236,160.])*k
    I.add(ell(tuple(C),(R,R,R),nv,'clay',34,52,paint=pt)); st=star_o(.0420,.52,61)*.43
    for x,y,z,s in ((0,.10,1,1.15),(-.62,.45,.70,.85),(.66,.40,.68,.95),(.25,.80,.45,.8),(-.30,.86,.10,.75),(-.88,-.02,.42,.8),(.90,-.10,.35,.75),(-.35,-.38,.86,.7),(.42,-.42,.80,.8),(.1,.6,-.8,1.),(-.7,.2,-.7,.9),(.75,.1,-.65,.9)): d=nrm(A3(x,y,z)); I.add(slab(st*s,.0062,(0,0,0),'#ffe99a','lamp',.6,cen=(0,0),rings=2,plane='xy',dome=.0014,back=False,paint=glow('#fff8d8','#ffd76a',1.2,(0,0,0),(.016,.016,.01))).at(orient_(tuple(C+d*(R+.0010)),d)))
    q=np.linspace(0,2*pi,97); Mr=T(C[0],C[1],C[2],16,0,-20); I.add(tube(np.stack([.1090*np.sin(q),0*q,.1090*np.cos(q)],-1),np.full(97,.0052),GOLD,m=10,kind='metal',up=(0,1,0),cap=False,paint=gold(.08)).at(Mr),ell((.1090*math.sin(.7),0,.1090*math.cos(.7)),(.0135,.0135,.0135),'#f3a3b6','clay',12,18,paint=clay_(.08)).at(Mr)); I.add(ell((0,C[1]+R+.0060,0),(.0110,.0090,.0110),GOLD,'metal',9,16,paint=gold())); return I
A32=[whale,brolly,d18,l13]
if __name__=='__main__':
    q=sys.argv[1] if len(sys.argv)>1 else ''
    if q=='all': bake([f() for f in A32],'fine_gift',2048,2048,den=900,ground=False)
    else: bake([f() for f in A32 if q=='' or f.__name__ in q.split(',')],'fine_test',2048,2048,den=800,ground=False)
