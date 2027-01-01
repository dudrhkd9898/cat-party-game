// 마이크 소리를 조금씩 모아 화면 쪽으로 넘기는 부분
registerProcessor('rec', class extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(2048); this.n = 0; }
  process([c]) { const x = c[0]; if (x) for (let i = 0; i < x.length; i++) { this.b[this.n++] = x[i]; if (this.n === this.b.length) { this.port.postMessage(this.b.slice()); this.n = 0; } } return true; }
});
