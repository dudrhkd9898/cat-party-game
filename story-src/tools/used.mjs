// node used.mjs [2]: 안 쓰는 대사 찾기
import fs from 'fs'; import { L as L1 } from '/home/claude/ch1/co/js/lines.js'; import { L2 } from '/home/claude/ch1/co/js/lines2.js'; const two = process.argv[2] === '2', L = two ? L2 : L1;
const src = fs.readdirSync('/home/claude/ch1/co/js').filter((f) => !/^lines/.test(f)).map((f) => [f, fs.readFileSync('/home/claude/ch1/co/js/' + f, 'utf8')]); const used = {}, no = [];
for (const k in L) { const re = new RegExp(`L\\.${k}\\[|['"\`]${k}['"\`]|[{,\\s]${k}:\\s*O\\(`), hit = src.filter(([, s]) => re.test(s)).map((q) => q[0]); const dyn = !two && /^n\d+$|^t\d$|^y[1-5]$|^z\d+$|^a[1-4]$|^k|^i|^m17$/.test(k); if (hit.length || dyn) used[k] = hit.join(',') || '(붙여 만든 이름)'; else no.push(k); }
console.log('쓰는 줄', Object.keys(used).length, '안 쓰는 줄', no.length); for (const k of no) console.log(k, L[k][0], L[k][1]);
console.log('--- 붙여 만든 이름만'); console.log(Object.entries(used).filter(([, v]) => v[0] === '(').map((q) => q[0]).join(' '));
