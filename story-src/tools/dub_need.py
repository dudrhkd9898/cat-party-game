# 꼭 필요한 말만 목소리마다 담은 파일(대사만, 2000자 안). dub.json 과 dub_voice.json 으로 만듦 → out/꼭 필요한 대사/ 와 이름표 dub_need.json
import json,os,re,zipfile
need={(c,k) for f,i,n,L in json.load(open('dub.json')) if f==1 for c,k,t in L}; D='../out/꼭 필요한 대사'; os.makedirs(D,exist_ok=True); out=[]; n=0
for f,T in json.load(open('dub_voice.json')):
    L=[[ids,t] for ids,t in T if any((c,k) in need for c,k in ids)]
    if not L: continue
    n+=1; name=re.sub(r'^냥봉섬 대사 [\d-]+ |\.txt$','',f); g=f'냥봉섬 꼭 필요한 대사 A{n} {name}.txt'; x='\n\n'.join(t for _,t in L)+'\n'; open(f'{D}/{g}','w').write(x); out.append([g,L]); print(g,len(L),'줄',len(x),'자')
json.dump(out,open('dub_need.json','w'),ensure_ascii=False)
got={(c,k) for g,L in out for ids,t in L for c,k in ids if (c,k) in need}; print('빠진 줄(느리게·끊어서 읽는 것만이어야 함)',sorted({re.sub(r'\d+$','',k) for c,k in need-got}),len(need-got),'모두',sum(len(L) for g,L in out))
with zipfile.ZipFile('../out/냥봉섬 꼭 필요한 대사.zip','w',zipfile.ZIP_DEFLATED) as z:
    for g,_ in out: z.write(f'{D}/{g}',g)
