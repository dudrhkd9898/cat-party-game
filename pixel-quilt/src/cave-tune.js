// 동굴 물웅덩이: 빛 조절 패널 (2026-12-08)
// 눈으로 정할 값(빛 색·크기, 빛 면, 번짐)을 슬라이더로 바로 맞춰 보고, "설정 복사"로 Claude에게 넘긴다.
// 값은 이 브라우저에 저장된다(localStorage). 단독 시험 화면(tools)에서만 쓰고, 말판에서 부르는 게임은 기본값 그대로.
const KEY = 'catparty-cave-tune-v1';

/** 기본값 = 2026-12-07 4차 손질까지 정한 값 + 2026-12-08 사용자가 패널로 맞춘 값(어두운 곳 2.1, 반딧불이 2.25, 번짐 0.8 / 3) */
export const TUNE_DEFAULT = {
  ambCol: '#4a4486', amb: 2.1,
  underCol: '#5ff0d6', underSize: 2.6,
  flyCol: '#7ff0d8', flySize: 2.25,
  mushCol: '#7ff0d8', mushSize: 0.8,
  budCol: '#c79bff', budSize: 0.45,
  steps: 2, core: 0.42, ring: 0.14, gain: 1.6, wob: 0.12,
  bloomPixel: 0.8, bloomSoft: 3,
};

// [값 이름, 화면 글, 최소, 최대, 간격] (색은 숫자 없이)
const ROWS = [
  ['어두운 곳(빛이 안 닿는 면)'],
  ['ambCol', '색'], ['amb', '밝기', 0, 4, 0.1],
  ['물 아래 빛'],
  ['underCol', '색'], ['underSize', '크기', 0.5, 5, 0.05],
  ['반딧불이 빛'],
  ['flyCol', '색'], ['flySize', '크기', 0.5, 4, 0.05],
  ['버섯 빛'],
  ['mushCol', '색'], ['mushSize', '크기', 0.2, 2, 0.05],
  ['꽃봉오리 빛'],
  ['budCol', '색'], ['budSize', '크기', 0.1, 1.5, 0.05],
  ['빛 면(계단 명암)'],
  ['steps', '단계 수', 1, 3, 1], ['core', '진한 면 좁게 ↔', 0.1, 0.9, 0.01], ['ring', '옅은 테두리 좁게 ↔', 0.02, 0.5, 0.01],
  ['gain', '밝기', 0.5, 3, 0.05], ['wob', '가장자리 일렁임', 0, 0.4, 0.01],
  ['빛 번짐 세기'],
  ['bloomPixel', '픽셀 번짐', 0, 2.5, 0.05], ['bloomSoft', '부드럽게', 0, 3, 0.05],
];

export function loadTune() {
  try { return { ...TUNE_DEFAULT, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...TUNE_DEFAULT }; }
}
function saveTune(T) { try { localStorage.setItem(KEY, JSON.stringify(T)); } catch { /* 저장 안 돼도 이번엔 적용 */ } }

export const TUNE_CSS = `
.cave-tune{position:absolute;left:6px;top:40px;bottom:6px;width:min(250px,62%);overflow-y:auto;z-index:3;background:rgba(43,42,51,.88);border:3px solid #fff;padding:6px 8px;font:12px/1.3 'Galmuri11',system-ui,sans-serif;color:#fff}
.cave-tune h4{margin:0 0 2px;font-size:14px}
.cave-tune h5{margin:8px 0 2px;font-size:12px;color:#9ff7e0;border-top:2px solid #3a3c48;padding-top:5px}
.cave-tune label{display:grid;grid-template-columns:1fr 44px;align-items:center;gap:2px 6px;margin:3px 0}
.cave-tune label span{grid-column:1}.cave-tune label output{text-align:right;color:#ffe9a8}
.cave-tune input[type=range]{grid-column:1 / span 2;width:100%;margin:0;height:22px}
.cave-tune input[type=color]{width:44px;height:24px;padding:0;border:2px solid #11131a;background:none}
.cave-tune .btns{display:flex;gap:4px;margin:8px 0 4px}
.cave-tune button{font:inherit;padding:5px 7px;border:2px solid #11131a;background:#fffdf6;color:#2b2a33;cursor:pointer}
.cave-tune textarea{width:100%;box-sizing:border-box;height:70px;font:10px/1.2 monospace;background:#1d1c24;color:#d8d3c4;border:2px solid #3a3c48}
.cave-tune p{margin:2px 0;color:#d8d3c4;font-size:11px}
/* 휴대폰(세로): 그림을 가리지 않게 화면 아래쪽(조작 칸 자리)에 깔림 */
@media (max-width:700px){.cave-tune{position:fixed;left:0;right:0;top:auto;bottom:0;width:auto;height:46vh;background:#2b2a33;z-index:50}}`;

/**
 * 조절 패널. onChange(T)는 값이 바뀔 때마다 불린다.
 * @returns {{toggle():boolean, remove():void}}
 */
export function tunePanel(wrap, T, onChange) {
  const el = document.createElement('div'); el.className = 'cave-tune'; el.style.display = 'none'; wrap.appendChild(el);
  for (const t of ['pointerdown', 'keydown']) el.addEventListener(t, (e) => e.stopPropagation());   // 게임 조작으로 새지 않게
  let msg = '';
  const changed = () => Object.fromEntries(Object.entries(T).filter(([k, v]) => v !== TUNE_DEFAULT[k]));
  const text = () => '동굴 설정 ' + JSON.stringify(changed());
  function draw() {
    el.innerHTML = `<h4>🎛 빛 조절</h4><p>움직이면 바로 바뀌고 이 브라우저에 저장돼요. 마음에 들면 "설정 복사"를 눌러 Claude에게 붙여 넣어 주세요.</p>`
      + ROWS.map((r) => r.length === 1 ? `<h5>${r[0]}</h5>`
        : r.length === 2 ? `<label><span>${r[1]}</span><input type="color" data-k="${r[0]}" value="${T[r[0]]}"></label>`
          : `<label><span>${r[1]}</span><output>${T[r[0]]}</output><input type="range" data-k="${r[0]}" min="${r[2]}" max="${r[3]}" step="${r[4]}" value="${T[r[0]]}"></label>`).join('')
      + `<div class="btns"><button data-copy>설정 복사</button><button data-reset>기본으로</button></div>${msg ? `<p>${msg}</p>` : ''}<textarea readonly>${text()}</textarea>`;
  }
  el.addEventListener('input', (e) => {
    const k = e.target.dataset.k; if (!k) return;
    T[k] = e.target.type === 'range' ? +e.target.value : e.target.value;
    const out = e.target.parentElement.querySelector('output'); if (out) out.textContent = T[k];
    el.querySelector('textarea').value = text();
    saveTune(T); onChange(T);
  });
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.reset !== undefined) { Object.assign(T, TUNE_DEFAULT); saveTune(T); onChange(T); msg = '기본값으로 돌렸어요.'; draw(); }
    if (b.dataset.copy !== undefined) {
      const ta = el.querySelector('textarea');
      try { await navigator.clipboard.writeText(ta.value); msg = '복사했어요. 대화에 붙여 넣어 주세요.'; }
      catch { msg = '자동 복사가 안 돼요. 아래 글을 길게 눌러 복사해 주세요.'; }
      draw(); el.querySelector('textarea').select();
    }
  });
  draw();
  return {
    toggle() { el.style.display = el.style.display === 'none' ? 'block' : 'none'; return el.style.display !== 'none'; },
    remove() { el.remove(); },
  };
}
