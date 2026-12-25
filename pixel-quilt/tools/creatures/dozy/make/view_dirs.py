import numpy as np
R=np.radians
def cam(view,e):
    e=R(e)
    if view=='front': r,d=(1,0,0),(0,np.cos(e),-np.sin(e))
    if view=='back': r,d=(-1,0,0),(0,-np.cos(e),-np.sin(e))
    if view=='side': r,d=(0,1,0),(-np.cos(e),0,-np.sin(e))
    if view=="belly": r,d=(1,0,0),(0,0,1)
    if view=='top': r,d=(1,0,0),(0,0,-1)
    if view in('q','q2','q3'): a=R({'q':35,'q2':145,'q3':-40}[view]); r,d=(np.cos(a),np.sin(a),0),(-np.sin(a)*np.cos(e),np.cos(a)*np.cos(e),-np.sin(e))
    r,d=np.array(r,float),np.array(d,float); return r,np.cross(r,d),d
