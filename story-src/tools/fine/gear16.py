# 맷돌에서 나오는 것 묶음: 먹을 것·물건·동물(gear13, 14)과 덤(종이 등, 소라, 조개, 꽃, 나무, 돌, 상자, 바구니). python3 gear16.py → fine_thing (놀이가 시작된 뒤에 천천히 받아 옴), fine_sign (흙덩이·디딤돌·팻말, 처음부터 씀)
from gear15 import *
from nature import TreeN, Pine, Stone
from gear7 import crate, Bask
def named(I,n): I.name=n; return I
def fitw(I,w):      # 너비를 맞춤(가장 긴 쪽)
    b=np.concatenate([xf(m,p.P.reshape(-1,3)) for p in I.parts for m in p.M]); return scaleI(I,w/max(np.ptp(b[:,0]),np.ptp(b[:,2])))
EXTRA=[LampB,lambda:named(F7(),'Conch'),lambda:named(F8(),'Scal'),lambda:named(F10(),'Clam'),lambda:named(B2(),'Blm1'),lambda:named(B4(),'Blm2'),lambda:named(B10(),'Blm3'),lambda:TreeN('TreeX','#a3bd62',3),lambda:Pine('PineX','#6f9f74',2,1.40,.42,3,8),lambda:Stone('RockX',(.170,.120,.150),5),lambda:crate('CrateX',.32,.32,.32),lambda:named(Bask(),'BaskX')]
if __name__=='__main__':
    bake([f() for f in TOOL2],'fine_sign',512,512,den=300); bake([f() for f in FOOD+GOODS+ANI+EXTRA],'fine_thing',2048,2048,den=560)
