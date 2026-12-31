#!/usr/bin/env python3
"""누구나 하는 체험판(story-open/)을 지금 올라가 있는 story1/ 에서 만든다: python3 story-src/tools/make_open.py

- 우리 반과 이어지지 않는다: 연결(중계 서버, WebRTC)을 아예 열지 않고, 저장 이름도 nb- 대신 np- 를 써서 같은 기기에서도 섞이지 않는다.
- 늘 혼자 하기. 별명, 비밀번호, 허락을 묻지 않고, 기록은 그 기기에만 남는다. 상점은 늘 열려 있다.
- 모델, 소리, 그림은 복사하지 않고 story1/ 것을 함께 쓴다(<base>). story1/ 의 data, audio, img, fonts, lib 를 지우면 체험판도 멈춘다.
- story1/ 을 고친 뒤 체험판에도 넣으려면 이 파일을 다시 돌린다. 지울 때는 story-open/ 폴더만 지우면 된다.
"""
import re, shutil
from pathlib import Path
R = Path(__file__).resolve().parents[2]; A = R / 'story1'; B = R / 'story-open'
html = (A / 'index.html').read_text(); mark = re.search(r'src="v/(\w+)/js/main\.js"', html)[1]; V = A / 'v' / mark
if B.exists(): shutil.rmtree(B)
B.mkdir(); [shutil.copytree(V / d, B / d) for d in ('js', 'nb', 'lib')]; shutil.copy(V / 'style.css', B / 'style.css')

def sub(f, *pairs):
    p = B / f; s = p.read_text()
    for a, b in pairs:
        assert s.count(a) == 1, (f, a[:70], s.count(a)); s = s.replace(a, b)
    p.write_text(s)

sub('style.css', ('../../fonts/', '../story1/fonts/'))
# 연결하지 않음, 늘 혼자
s = (B / 'js/net.js').read_text(); i = s.index("  GATE = await wire_('nyangbong porch ' + ROOM);\n"); j = s.index("\n}\n", i)
s = s[:i] + "  /* 체험판: 어느 서버와도 잇지 않음 */ addEventListener('pagehide', () => X.keep());" + s[j:]; (B / 'js/net.js').write_text(s)
sub('js/net.js', ("export const SOLO = (tab.get('nb-solo') && tab.get('nb-kid')) || '';",
    "export const SOLO = kept.get('nb-kid-last') || rid(); kept.set('nb-kid-last', SOLO); tab.set('nb-kid', SOLO); tab.set('nb-solo', '1');"),
    ("(Q.get('r') || '').replace(/[^\\w-]/g, '').slice(0, 24) || kept.get('nb-co-room') || ''", "'open'"))
sub('js/gate.js', ("export const FREE = HOME && (Q.has('quick') || Q.has('free'));", "export const FREE = true;"))
sub('js/vault.js', ("setting = (s, d = null) => V.sets[s]?.v ?? d;", "setting = (s, d = null) => V.sets[s]?.v ?? (s === 'shop' ? 1 : d);"))
s = (B / 'js/main.js').read_text(); s = re.sub(r"const ROLE = [^;]*;", "const ROLE = 'pad';", s, count=1); (B / 'js/main.js').write_text(s)
sub('js/main.js', ("await loadVault(); ", "await loadVault(); if (!V.kids[SOLO]) add('kid', { id: SOLO, nick: '손님' }); "),
    (", q('친구들과 함께 하기', () => goSolo(false)), q('다른 별명으로 들어가기', () => { tab.set('nb-solo', ''); logout(); })", ""),
    ("btn('내 도감', () => { shut(); album({ jump: again }); }))] : TV() ? [] : [row(btn('나가기', () => { shut(); askOut(outCard()); }))]), h);",
     "btn('내 도감', () => { shut(); album({ jump: again }); }))] : []));"))
# 저장 이름 가르기
for p in (B / 'js').glob('*.js'): t = p.read_text(); p.write_text(re.sub(r"(['\"`])nb-", r"\1np-", t))
for p in B.rglob('*.js'):
    t = p.read_text(); assert not re.search(r"wss://|['\"`]nb-", t), p
html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="../story1/">', 1).replace(f'v/{mark}/', '../story-open/').replace('<title>냥봉섬 이야기</title>', '<title>냥봉섬 이야기 체험판</title>')
html = re.sub(r'<!-- 냥봉섬 학년말.*?-->', '<!-- 누구나 하는 체험판. story-src/tools/make_open.py 가 만듦(직접 고치지 않음). 우리 반 게임(story1/)과 이어지지 않음 -->', html, count=1, flags=re.S)
(B / 'index.html').write_text(html); print('story-open/', mark, sum(f.stat().st_size for f in B.rglob('*') if f.is_file()) // 1024, 'KB')
