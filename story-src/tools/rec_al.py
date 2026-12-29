# 토막들을 대본의 줄에 차례대로 맞춤(줄 하나에 토막 0~5개)
import sys,json,re,unicodedata,difflib,glob
f=sys.argv[1]; T=[q for q in json.load(open('../tools/dub_need.json')) if f' {f} ' in q[0]][0][1]; S=json.load(open(f'{f}.json')); J=lambda s:unicodedata.normalize('NFD',re.sub(r'[^가-힣]','',s)); L=[J(t) for _,t in T]; n,m=len(S),len(L); INF=1e9
sim=lambda a,b: difflib.SequenceMatcher(None,a,b,autojunk=False).ratio() if a else 0
D=[[INF]*(n+1) for _ in range(m+1)]; B={}; D[0][0]=0; H=[J(s[2]) for s in S]
for i in range(m+1):
    for j in range(n+1):
        d=D[i][j]
        if d>=INF: continue
        if i<m and d+1.2<D[i+1][j]: D[i+1][j]=d+1.2; B[i+1,j]=(i,j)
        if j<n and d+.8<D[i][j+1]: D[i][j+1]=d+.8; B[i,j+1]=(i,j)
        if i<m:
            for k in range(1,6):
                if j+k>n: break
                c=d+(1-sim(''.join(H[j:j+k]),L[i]))*(1+len(L[i])/40)
                if c<D[i+1][j+k]: D[i+1][j+k]=c; B[i+1,j+k]=(i,j)
i,j=m,n; R=[]; extra=[]
while (i,j)!=(0,0):
    a,b=B[i,j]
    if a==i: extra.append(b)
    else: R.append([a,b,j])
    i,j=a,b
R.reverse(); out=[]
for a,b,c in R:
    ids,t=T[a]; r=sim(''.join(H[b:c]),L[a]); out.append([ids,t,S[b][0] if c>b else None,S[c-1][1] if c>b else None,round(r,2),' '.join(s[2] for s in S[b:c])])
json.dump(out,open(f'{f}.al.json','w'),ensure_ascii=False); print(f,'줄',m,'토막',n,'빠진 줄',[o[1] for o in out if o[2] is None],'남는 토막',[S[e] for e in extra])
for o in out:
    if o[2] is not None and o[4]<.8: print('  ',o[4],o[2],o[3],o[1],'→',o[5])
