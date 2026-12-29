# 가구·텐트·상점을 모두 빚어 게임에 넣음: python3 camp_all.py [gear] [camp]
import sys; from tents import *; from gear4 import SEATS
A=sys.argv[1:] or ['gear','camp']
if 'gear' in A: bake([f() for f in LAMPS+RUGS+BEDS+DECO+SEATS],'fine_gear',2048,2048,den=600)
if 'camp' in A: bake([f() for f in CAMP],'fine_camp',2048,2048,den=320)
