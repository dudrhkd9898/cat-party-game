import json
from picks import G
m=json.load(open('meta.json')); D=[dict(id=g,t=t,s=[dict(id=s[0],t=s[1],w=s[2],c=s[3].split()) for s in L]) for g,t,L in G]
H=open('page.src.html').read().replace('/*GROUPS*/',json.dumps(D,ensure_ascii=False,separators=(',',':'))).replace('/*META*/',json.dumps(m,ensure_ascii=False,separators=(',',':'))); open('page/index.html','w').write(H); print(len(H))
