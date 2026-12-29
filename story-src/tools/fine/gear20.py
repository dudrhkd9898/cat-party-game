# 황금 왕좌(텐트 꾸미기 d9, 가장 비싼 것): 제단의 돌 왕좌(gear12 ThroneS)와 같은 꼴을 금과 붉은 방석으로. 앞 = +z, 바닥 y=0, 앉는 높이 .22m. python3 gear20.py → fine_test (게임에는 camp_all.py gear 가 fine_gear 에 함께 구움)
from gear12 import *
AU=tone('#f0bd55',.70,.6); AD=tone('#e5a945',.68,.5); AL=tone('#f8d782',.74,.7); RD='#d2504c'
gold=lambda c:.66+.09*np.clip(c.N[...,1],-1,1)+(plain(c)-.64)*.9
def plush(pts,w=.05): return lambda c:felt(.026)(c)-sum(.20*np.exp(-(np.linalg.norm(c.P-np.array(p),axis=-1)/(w*.42))**2)+.05*np.exp(-(np.linalg.norm(c.P-np.array(p),axis=-1)/w)**2) for p in pts)
def ring(o,r,M,col=AU): o=np.asarray(o,float); return Part(loft(np.stack([o[:,0],o[:,1],np.zeros(len(o))],-1),circ(r,8),(0,0,1),0,True),col,'metal',(1,1),paint=gold).at(M)
def d9():
    I=Item('d9'); R=[(0,.594),(.072,.590),(.108,.632),(.134,.656),(.151,.634),(.158,.552),(.158,.40),(.150,.03)]; bk=sg.Polygon([(-x,y) for x,y in R[::-1]]+R[1:]).buffer(-.010,quad_segs=4).buffer(.010,quad_segs=4); I.add(*board(bk,.046,.012,-.112,AU,'metal',c=0,h=.05,paint=gold,back=True,edge=gold))
    o=rrect(.218,.262,.050,6); B=[(sx*.050,.385+sy*.062,-.070) for sx in (-1,1) for sy in (-1,1)]+[(0,.385,-.066)]; I.add(slab(o,.030,(0,.385,-.086),RD,'cloth',.5,.012,cen=(0,0),rings=6,plane='xy',back=False,paint=plush(B)),ring(rrect(.232,.276,.055,6),.0068,T(0,.385,-.082))); I.add(*[ell(np.array(p)+np.array([0,0,.0095]),(.0088,.0088,.0060),AL,'metal',6,10,paint=gold) for p in B]); I.add(*[p.at(T(0,.551,-.086)) for p in paw(0,0,0,.56,AL)])
    for s in (-1,1):
        I.add(box((s*.177,.148,.022),(.058,.236,.262),.016,AU,'metal',ax=1,paint=gold),rod([(s*.180,.272,-.112),(s*.181,.277,.03),(s*.180,.272,.166)],[.037,.039,.038],AU,'metal',n=7,nr=16,cap=.25,paint=gold)); M=T(s*.180,.272,.174,rx=90); I.add(lathe([(.034,-.004),(.0345,.003),(.031,.0065),(.026,.0045),(.021,.0025),(.012,.004),(0,.0065)],nr=18,col=AL,kind='metal',paint=lambda c:.62+.05*c.N[...,1]).at(M))
        for z in (-.092,.142): I.add(ell((s*.168,.020,z),(.027,.022,.027),AD,'metal',8,14,paint=gold))
    I.add(box((0,.100,.020),(.300,.130,.262),.014,AD,'metal',paint=gold),box((0,.046,.022),(.398,.026,.300),.009,AL,'metal',paint=gold),box((0,.158,.020),(.302,.018,.272),.007,AL,'metal',paint=gold)); q=rrect(.284,.262,.046,6); C=[(sx*.066,.216,.030+sz*.058) for sx in (-1,1) for sz in (-1,1)]+[(0,.221,.030)]; I.add(slab(q,.046,(0,.190,.030),RD,'cloth',.5,.015,cen=(0,0),rings=7,back=False,paint=plush(C)),*[ell(np.array(p)+np.array([0,.0045,0]),(.0088,.0060,.0088),AL,'metal',6,10,paint=gold) for p in C]); I.add(*[p.at(T(0,.092,.1575)) for p in paw(0,0,0,.80,AL)]); return I
if __name__=='__main__': bake([d9()],'fine_test',1024,1024,den=900)
