# 새 발자국 넷의 상점 그림용 모양(게임에는 안 올림): python3 steps.py → fine_test, 그다음 iconf.py fine_test '[["g-st-heart","StH",0,.1],…]'
from gear27 import *
def ht(I,x,y,w,rz,c): I.add(puffy(heart(w,60)[::-1],w*.24,c,lambda q:.68+top(q,.09)+.16*np.exp(-((q.N@nrm(A3(-.45,.60,.66))-1)/.05)**2),cen=(0,w*.05)).at(T(x,y,0,0,0,rz)))
def StH(): I=Item('StH'); ht(I,0,.055,.100,0,'#ef6f8f'); ht(I,.078,.122,.062,-16,'#f7a3b8'); ht(I,-.074,.135,.050,16,'#f28aa3'); return I
def nt(I,x,y,s,c,rz=0):
    M=T(x,y,0,0,0,rz,s); f=clay(.08); I.add(ell((-.022,0,0),(.0200,.0150,.0110),c,'clay',10,18,paint=f).at(M@T(0,0,0,0,0,18)),ell((.034,.008,0),(.0200,.0150,.0110),c,'clay',10,18,paint=f).at(M@T(0,0,0,0,0,18)),rod([(-.006,.004,0),(-.006,.082,0)],.0052,c,'clay',n=5,nr=10,paint=f,up=(0,0,1)).at(M),rod([(.050,.014,0),(.050,.094,0)],.0052,c,'clay',n=5,nr=10,paint=f,up=(0,0,1)).at(M),slab(outl([(-.011,.076),(.055,.088),(.055,.108),(-.011,.096)],33,.004),.0120,(0,0,0),c,'clay',.8,cen=(.022,.092),rings=3,plane='xy',paint=f).at(M))
def StN(): I=Item('StN'); nt(I,-.010,.030,1.05,'#5a8fd8',-6); nt(I,.082,.105,.66,'#e98a4a',10); nt(I,-.086,.120,.58,'#6bb26a',-12); return I
def sn(I,x,y,s,c):
    M=T(x,y,0,0,0,12,s); f=lambda q:.74+top(q,.05)
    for i in range(6):
        a=i*pi/3; u=A3(math.cos(a),math.sin(a),0); w=A3(-u[1],u[0],0); I.add(rod([tuple(u*0),tuple(u*.030),tuple(u*.058)],.0072,c,'clay',nr=11,paint=f).at(M),ell(tuple(u*.058),(.0074,.0074,.0074),c,'clay',8,12,paint=f).at(M))
        for q in (-1,1): e=u*.030+(u*.62+w*q*.78)*.022; I.add(rod([tuple(u*.030),tuple(e)],.0058,c,'clay',nr=9,paint=f).at(M),ell(tuple(e),(.0060,.0060,.0060),c,'clay',7,10,paint=f).at(M))
def StS(): I=Item('StS'); sn(I,0,.065,1.,'#a9d3f3'); sn(I,.086,.140,.58,'#cfe6f8'); sn(I,-.084,.146,.50,'#bcdcf6'); return I
def StR():
    I=Item('StR'); C=['#f08a8a','#f6b26b','#f7dc78','#93cf8a','#83b6ec','#b496e0']
    for i,c in enumerate(C): t=math.radians(168-i*31); r=.026-.0012*i; I.add(ell((.098*math.cos(t),.010+.098*math.sin(t),0),(r,r,r*.75),c,'clay',14,20,paint=clay(.09)))
    return I
if __name__=='__main__': bake([f() for f in (StH,StN,StS,StR)],'fine_test',2048,2048,den=900,ground=False)
