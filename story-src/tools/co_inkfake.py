# 글씨 모음 시험용 저장을 만듦: 봇이 푼 기록(/tmp/vault_ink*.json)의 반듯한 획을 아이 글씨처럼 흔들어 세 아이의 기록으로. → /tmp/vault_kids.json
import json, math, random, glob, time
AB=[chr(33+i) for i in range(94) if chr(33+i) not in '"/\\']; AT={c:i for i,c in enumerate(AB)}; B=len(AB)
LB=[chr(33+i) for i in range(94) if chr(33+i) not in '"\\ ']; LN=len(LB)
def dec(t):
    W=[]
    for L in t.split('/'):
        S=[]
        for s in L.split(' '):
            if s: S.append([((n:=(AT[s[i]]*B+AT[s[i+1]])*B+AT[s[i+2]])//801/4, n%801/4) for i in range(0,len(s)-2,3)])
        W.append(S)
    return W
def enc(W):
    q=lambda v:min(800,max(0,round(v*4)))
    return '/'.join(' '.join(''.join(AB[(n:=q(x)*801+q(y))//B//B]+AB[n//B%B]+AB[n%B] for x,y in s) for s in L) for L in W)
def pack(S): return ' '.join(str(c)+''.join(LB[(n:=max(0,min(800,round(x)))*901+max(0,min(900,round(y))))//LN//LN]+LB[n//LN%LN]+LB[n%LN] for x,y in p) for c,p in S)
def human(W,r,k):
    out=[]
    for L in W:
        sx,sy,ox,oy=1-r.random()*.16*k,1-r.random()*.16*k,r.uniform(-10,10)*k,r.uniform(-10,12)*k; T=[]; sl=r.uniform(-.10,.05)*k
        for s in L:
            d=[0]
            for a,b in zip(s,s[1:]): d.append(d[-1]+math.dist(a,b))
            n=max(4,int(d[-1]/11)); P=[]; ph=[r.uniform(0,6.28) for _ in range(4)]; jx,jy=r.uniform(-5,5)*k,r.uniform(-5,5)*k
            for i in range(n+1):
                t=d[-1]*i/n; j=0
                while j<len(d)-2 and d[j+1]<t: j+=1
                u=(t-d[j])/((d[j+1]-d[j]) or 1); x=s[j][0]+(s[j+1][0]-s[j][0])*u; y=s[j][1]+(s[j+1][1]-s[j][1])*u; e=i/n
                x+=jx+3.6*k*math.sin(5*e+ph[0])+1.6*k*math.sin(13*e+ph[1]); y+=jy+3.6*k*math.sin(4.4*e+ph[2])+1.6*k*math.sin(12*e+ph[3]); x=100+(x-100)*sx+ox+(100-y)*sl; y=100+(y-100)*sy+oy; P.append((x,y))
            T.append(P)
        out.append(T)
    return out
log=[]
for f in sorted(glob.glob('/tmp/vault_ink[AB].json')): log+=[e for d,l in json.load(open(f))['log'] for e in l]
N=[e[3] for e in log if e[2]=='note']; bank={}
for q in N:
    if q.get('s') and q.get('ok'):
        for c,L in zip(q.get('read') or '',dec(q['s'])): bank.setdefault(c,L)
print('기록',len(N),'글씨',sum(1 for q in N if q.get('s')),'글과 그림',sum(1 for q in N if q.get('pg')),'글자',len(bank)); r=random.Random(5)
def page(lines,dr,r,k):
    S=[]; y=(440 if dr else 40)
    if dr:
        cx=[180,400,610]
        for i,x in enumerate(cx): S.append((1+i,[(x+70*math.cos(a/9*6.28)+r.uniform(-4,4),200+80*math.sin(a/9*6.28)+r.uniform(-4,4)) for a in range(10)])); S.append((0,[(x-24,185),(x-22,192)])); S.append((0,[(x+24,185),(x+25,193)])); S.append((0,[(x-26,225),(x,240),(x+27,224)]))
        S.append((4,[(30+i*50,340+14*math.sin(i)) for i in range(16)]))
    for t in lines:
        x=30
        for c in t:
            if c==' ': x+=26; continue
            L=bank.get(c) or r.choice(list(bank.values())); H=human([L],r,k)[0]
            for s in H: S.append((0,[(x+a/200*62,y+b/200*84) for a,b in s]))
            x+=64
        y+=112
    return pack(S)
now=int(time.time()*1000); kids=[('kidaaaaaaaaa','하늘','치즈',1.0),('kidbbbbbbbbb','도토리','삼색이',1.5),('kidcccccccccc','별','섬지기',.6)]; out=[]
for i,(id_,nick,cat,k) in enumerate(kids):
    L=[]; n=0
    def add(t,ty,d):
        global n
    seq=0; t0=now-3*86400000+i*1000; L.append([1,t0,'kid',{'id':id_,'nick':nick,'cat':cat,'pin':'x'}]); seq=1
    for j,q in enumerate(N):
        o=dict(q); o['k']=id_; t=t0+int(j/len(N)*2.6*86400000)+seq
        if o.get('s'):
            W=dec(o['s']); o['s']=enc(human(W,r,k)); rd=o.get('read') or ''
            if o.get('ok') and o['kind']=='쓰기' and r.random()<.22 and len(rd)>1:      # 가끔 틀리게도 씀
                b=dict(o); b['ok']=False; g=r.randrange(len(rd)); w=r.choice([c for c in bank if c!=rd[g]]); b['read']=rd[:g]+w+rd[g+1:]; W2=[*W]; W2[g]=bank[w]; b['s']=enc(human(W2,r,k)); seq+=1; L.append([seq,t-20000,'note',b])
        if o.get('pg'): o['pg']=page(['나는 바다가','맑고 넓다'] if not o.get('dr') else ['치즈 별 나무','고맙다 바다'],o.get('dr'),r,k)
        seq+=1; L.append([seq,t,'note',o])
    out.append(['dev%d'%i,L])
json.dump({'nyangbong':1,'t':now,'log':out},open('/tmp/vault_kids.json','w'),ensure_ascii=False); print('저장',round(len(open('/tmp/vault_kids.json').read())/1e6,2),'MB')
