import fs from 'fs'; import { L } from '/home/claude/ch1/co/js/lines.js';
const src = fs.readdirSync('/home/claude/ch1/co/js').filter((f) => f !== 'lines.js').map((f) => [f, fs.readFileSync('/home/claude/ch1/co/js/' + f, 'utf8')]); const used = {}, no = [];
for (const k in L) { const re = new RegExp(`L\\.${k}\\[|['"\`]${k}['"\`]|[{,\\s]${k}:\\s*O\\(`), hit = src.filter(([, s]) => re.test(s)).map((q) => q[0]); const dyn = /^n\d+$|^t\d$|^y[1-5]$|^z\d+$|^a[1-4]$|^k|^i|^m17$/.test(k); if (hit.length || dyn) used[k] = hit.join(',') || '(붙여 만든 이름)'; else no.push(k); }
console.log('쓰는 줄', Object.keys(used).length, '안 쓰는 줄', no.length); for (const k of no) console.log(k, L[k][0], L[k][1]);
console.log('--- 붙여 만든 이름만'); console.log(Object.entries(used).filter(([, v]) => v[0] === '(').map((q) => q[0]).join(' '));
