import { AppStoreData, SavedSimulation } from '../types/electrolab';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function exportBackupJson(store: AppStoreData) {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'ELECTROLAB 12 AI 2.0',
    data: store,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const dateStr = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `ELECTROLAB12_SaoLuu_${dateStr}.json`);
}

export function exportCanvasToPng(canvas: HTMLCanvasElement, filename: string) {
  canvas.toBlob((blob) => {
    if (blob) {
      triggerDownload(blob, filename.endsWith('.png') ? filename : `${filename}.png`);
    }
  }, 'image/png');
}

export function exportSvgToPng(svgElement: SVGSVGElement, filename: string, backgroundColor = '#ffffff') {
  const clone = svgElement.cloneNode(true) as SVGSVGElement;
  const bbox = svgElement.getBoundingClientRect();
  const width = Math.max(600, Math.round(bbox.width || 800));
  const height = Math.max(400, Math.round(bbox.height || 500));

  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));

  const svgData = new XMLSerializer().serializeToString(clone);
  const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  const img = new Image();
  img.onload = () => {
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, width, height);
      exportCanvasToPng(canvas, filename);
    }
    URL.revokeObjectURL(url);
  };
  img.onerror = () => URL.revokeObjectURL(url);
  img.src = url;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Exports a 100% self-contained, offline-capable HTML5 interactive simulation
 * for all 5 supported templates: dc-circuit, ac-3phase, opamp, logic-gate, mcu-pwm.
 */
export function exportStandaloneSimulationHtml(sim: SavedSimulation): void {
  const safeJson = JSON.stringify(sim).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
  const html = `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(sim.title)} — ELECTROLAB 12 HTML5</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; background: #f8fafc; color: #0f172a; line-height: 1.5; }
  header { background: linear-gradient(125deg, #0b1f3a 0%, #143766 55%, #1d4ed8 100%); color: #fff; padding: 20px 24px; }
  header h1 { margin: 0; font-size: 20px; }
  header p { margin: 4px 0 0; font-size: 13px; color: #dbeafe; }
  main { max-width: 1120px; margin: 24px auto; padding: 0 16px 40px; display: grid; grid-template-columns: 1.35fr 1fr; gap: 20px; }
  @media (max-width: 860px) { main { grid-template-columns: 1fr; } }
  .panel { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px; }
  .panel h2 { margin: 0 0 12px; font-size: 16px; color: #0f172a; }
  canvas { width: 100%; height: 320px; background: #0b1120; border-radius: 8px; display: block; }
  .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px; margin-top: 14px; }
  .metric { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; }
  .metric .k { font-size: 12px; color: #475569; }
  .metric .v { font-size: 18px; font-weight: 700; font-family: ui-monospace, monospace; margin-top: 2px; }
  .ctrl { margin-bottom: 14px; }
  .ctrl label { display: flex; justify-content: space-between; font-size: 13px; font-weight: 600; margin-bottom: 4px; }
  .ctrl input[type="range"] { width: 100%; accent-color: #1d4ed8; }
  ul, ol { margin: 8px 0 0; padding-left: 20px; font-size: 14px; }
  .formula { font-family: ui-monospace, monospace; background: #eff6ff; color: #1e3a8a; padding: 6px 10px; border-radius: 6px; margin: 6px 0; font-size: 13px; }
  .quiz-opt { display: block; width: 100%; text-align: left; padding: 10px 12px; margin: 6px 0; border: 1px solid #cbd5e1; background: #fff; border-radius: 8px; cursor: pointer; font-size: 14px; }
  .quiz-opt:hover { background: #f1f5f9; }
  .alert { margin-top: 10px; padding: 10px 12px; border-radius: 8px; font-size: 13px; background: #eff6ff; color: #1e3a8a; border: 1px solid #bfdbfe; }
</style>
</head>
<body>
<header>
  <h1>${escapeHtml(sim.title)}</h1>
  <p>${escapeHtml(sim.lessonRef)} · Cô Phạm Thị Tuyết Sương · THPT Hoàng Diệu – Thành phố Đà Nẵng · ELECTROLAB 12 AI</p>
</header>
<main>
  <section class="panel">
    <h2>Màn hình mô phỏng &amp; Dao động kí thời gian thực</h2>
    <canvas id="stage" width="760" height="340"></canvas>
    <div id="metrics" class="metrics"></div>
    <div id="statusBox" class="alert" style="display:none;"></div>
  </section>
  <aside class="panel">
    <h2>Bảng điều khiển thông số</h2>
    <div id="controls"></div>
    <h2 style="margin-top:18px;">Công thức kĩ thuật</h2>
    <div id="formulas"></div>
    <h2 style="margin-top:18px;">Hướng dẫn thực hành</h2>
    <ol id="steps"></ol>
  </aside>
  <section class="panel" style="grid-column: 1 / -1;">
    <h2>Mục tiêu &amp; Nguyên lí</h2>
    <p style="margin:0 0 8px;"><strong>Mục tiêu:</strong> ${escapeHtml(sim.objective)}</p>
    <p style="margin:0;">${escapeHtml(sim.description)}</p>
    <div id="quizWrap" style="margin-top:16px;"></div>
  </section>
</main>
<script>
const SIM = ${safeJson};
const state = {};
SIM.parameters.forEach(p => { state[p.key] = p.defaultValue; });

const controlsEl = document.getElementById('controls');
SIM.parameters.forEach(p => {
  const div = document.createElement('div');
  div.className = 'ctrl';
  const lbl = document.createElement('label');
  const sName = document.createElement('span');
  sName.textContent = p.label;
  const sVal = document.createElement('span');
  sVal.style.fontFamily = 'ui-monospace, monospace';
  sVal.textContent = p.defaultValue + (p.unit ? ' ' + p.unit : '');
  lbl.appendChild(sName); lbl.appendChild(sVal);
  const inp = document.createElement('input');
  inp.type = 'range'; inp.min = p.min; inp.max = p.max; inp.step = p.step; inp.value = p.defaultValue;
  inp.addEventListener('input', () => {
    state[p.key] = Number(inp.value);
    sVal.textContent = inp.value + (p.unit ? ' ' + p.unit : '');
    render();
  });
  div.appendChild(lbl); div.appendChild(inp);
  controlsEl.appendChild(div);
});

const fEl = document.getElementById('formulas');
(SIM.formulas || []).forEach(f => {
  const d = document.createElement('div'); d.className = 'formula'; d.textContent = f; fEl.appendChild(d);
});
const stEl = document.getElementById('steps');
(SIM.guidedSteps || []).forEach(s => {
  const li = document.createElement('li'); li.textContent = s; stEl.appendChild(li);
});

if (SIM.quizQuestion) {
  const qw = document.getElementById('quizWrap');
  const h = document.createElement('h2'); h.textContent = 'Câu hỏi tự kiểm tra'; qw.appendChild(h);
  const p = document.createElement('p'); p.textContent = SIM.quizQuestion.question; p.style.fontWeight = '600'; qw.appendChild(p);
  const fb = document.createElement('div'); fb.className = 'alert'; fb.style.display = 'none';
  SIM.quizQuestion.options.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.className = 'quiz-opt';
    btn.textContent = String.fromCharCode(65 + idx) + '. ' + opt;
    btn.onclick = () => {
      fb.style.display = 'block';
      const ok = idx === SIM.quizQuestion.correctIndex;
      fb.style.background = ok ? '#ecfdf5' : '#fef2f2';
      fb.style.color = ok ? '#065f46' : '#991b1b';
      fb.style.borderColor = ok ? '#a7f3d0' : '#fecaca';
      fb.textContent = (ok ? 'Chính xác! ' : 'Chưa đúng. ') + SIM.quizQuestion.explanation;
    };
    qw.appendChild(btn);
  });
  qw.appendChild(fb);
}

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const metricsEl = document.getElementById('metrics');
const statusBox = document.getElementById('statusBox');

function setMetrics(items, statusMsg) {
  metricsEl.innerHTML = '';
  items.forEach(([k, v]) => {
    const d = document.createElement('div'); d.className = 'metric';
    const dk = document.createElement('div'); dk.className = 'k'; dk.textContent = k;
    const dv = document.createElement('div'); dv.className = 'v'; dv.textContent = v;
    d.appendChild(dk); d.appendChild(dv); metricsEl.appendChild(d);
  });
  if (statusMsg) { statusBox.style.display = 'block'; statusBox.textContent = statusMsg; }
  else { statusBox.style.display = 'none'; }
}

function drawGrid() {
  ctx.fillStyle = '#0b1120';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = 'rgba(148,163,184,0.18)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= canvas.width; x += 38) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke(); }
  for (let y = 0; y <= canvas.height; y += 34) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(148,163,184,0.45)';
  ctx.beginPath(); ctx.moveTo(0, canvas.height / 2); ctx.lineTo(canvas.width, canvas.height / 2); ctx.stroke();
}

function render() {
  drawGrid();
  const t = SIM.templateType;
  const W = canvas.width, H = canvas.height, mid = H / 2;

  if (t === 'opamp') {
    const r1 = state.r1 || 10, rf = state.rf || 30, vin = state.vin || 1.5, vcc = state.vcc || 12;
    const gain = -(rf / r1), sat = Math.max(1, vcc - 1.2);
    const scaleY = (H * 0.42) / Math.max(sat, 5);
    const drawWave = (color, fn) => {
      ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.beginPath();
      for (let x = 0; x <= W; x++) {
        const y = mid - fn((x / W) * 4 * Math.PI) * scaleY;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };
    drawWave('#38bdf8', a => vin * Math.sin(a));
    drawWave('#f59e0b', a => Math.max(-sat, Math.min(sat, gain * vin * Math.sin(a))));
    const rawOut = Math.abs(gain * vin);
    setMetrics([
      ['Hệ số Au', gain.toFixed(2)],
      ['Biên độ Uvào', vin.toFixed(2) + ' V'],
      ['Biên độ Ura', Math.min(sat, rawOut).toFixed(2) + ' V'],
      ['Trạng thái', rawOut > sat ? 'Bão hòa (xén đỉnh)' : 'Tuyến tính']
    ], rawOut > sat ? 'Cảnh báo: |Ura| vượt quá giới hạn nguồn nuôi ±Vcc, sóng ra bị xén đỉnh.' : 'Sóng xanh: Uvào · Sóng cam: Ura (ngược pha 180°).');
  } else if (t === 'ac-3phase') {
    const up = state.up || 220, r = Math.max(1, state.rLoad || 44), cosP = state.cosPhi || 0.85, isDelta = (state.modeDelta || 0) >= 0.5;
    const ud = up * Math.sqrt(3), uLoad = isDelta ? ud : up;
    const ip = uLoad / r, id = isDelta ? ip * Math.sqrt(3) : ip;
    const P = 3 * uLoad * ip * cosP;
    const colors = ['#f59e0b', '#10b981', '#ef4444'];
    const shifts = [0, -2 * Math.PI / 3, 2 * Math.PI / 3];
    colors.forEach((col, i) => {
      ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.beginPath();
      for (let x = 0; x <= W; x++) {
        const a = (x / W) * 3 * Math.PI + shifts[i];
        const y = mid - Math.sin(a) * (H * 0.36);
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });
    setMetrics([
      ['Kiểu nối', isDelta ? 'Tam giác (Δ)' : 'Hình sao (Y)'],
      ['Ud / Up tải', ud.toFixed(0) + 'V / ' + uLoad.toFixed(0) + 'V'],
      ['Id / Ip', id.toFixed(2) + 'A / ' + ip.toFixed(2) + 'A'],
      ['Công suất P', (P / 1000).toFixed(2) + ' kW']
    ], 'Ba sóng pha uA (vàng), uB (lục), uC (đỏ) lệch nhau 120°.');
  } else if (t === 'logic-gate') {
    const a = state.inA ? 1 : 0, b = state.inB ? 1 : 0, c = state.inC ? 1 : 0;
    const orVal = (a || b) ? 1 : 0;
    const yOut = (orVal && c) ? 1 : 0;
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 18px ui-monospace, monospace';
    ctx.fillText('A=' + a + '  B=' + b + '  --->  [ OR ] = ' + orVal, 40, 120);
    ctx.fillText('C=' + c + '  ---------------->  [ AND ] ---> Y = ' + yOut, 40, 190);
    ctx.beginPath(); ctx.arc(620, 175, 42, 0, Math.PI * 2);
    ctx.fillStyle = yOut ? '#ef4444' : '#334155'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(yOut ? 'ON (1)' : 'OFF (0)', 584, 182);
    setMetrics([
      ['Ngõ vào A / B', a + ' / ' + b],
      ['Ngõ vào C', String(c)],
      ['Tầng OR (A+B)', String(orVal)],
      ['Ngõ ra Y=(A+B)·C', String(yOut)]
    ], yOut ? 'Cảnh báo: Ngõ ra mức CAO (1) đang kích hoạt.' : 'Ngõ ra ở mức THẤP (0).');
  } else if (t === 'mcu-pwm') {
    const lux = state.lux || 180, rFixed = (state.rFixed || 10) * 1000, th = state.threshold || 550;
    const rLdr = 120000 / Math.pow(Math.max(5, lux), 0.85);
    const vA0 = 5 * rFixed / (rLdr + rFixed);
    const adc = Math.round((vA0 / 5) * 1023);
    const pwm = adc >= th ? 0 : Math.round((1 - adc / Math.max(1, th)) * 255);
    const duty = (pwm / 255) * 100;
    ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 3; ctx.beginPath();
    const periodPx = W / 4;
    for (let x = 0; x <= W; x++) {
      const high = ((x % periodPx) / periodPx) < (duty / 100);
      const y = high ? H * 0.25 : H * 0.78;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    setMetrics([
      ['R_LDR', (rLdr / 1000).toFixed(2) + ' kΩ'],
      ['V_A0 / ADC', vA0.toFixed(2) + 'V / ' + adc],
      ['PWM (0–255)', String(pwm)],
      ['Duty Cycle', duty.toFixed(1) + ' %']
    ], 'Trời càng tối → R_LDR tăng → ADC giảm → Vi điều khiển tăng độ rộng xung PWM làm sáng LED.');
  } else {
    const v = state.vSource || 9, r1 = Math.max(1, state.rSeries || 330), r2 = Math.max(1, state.rLoad || 470);
    const iA = v / (r1 + r2);
    const vLoad = iA * r2, pTot = v * iA;
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, H * 0.25); ctx.lineTo(W, H * 0.25); ctx.stroke();
    ctx.strokeStyle = '#10b981'; ctx.lineWidth = 3;
    const yLoad = H * 0.85 - (vLoad / Math.max(1, v)) * (H * 0.6);
    ctx.beginPath(); ctx.moveTo(0, yLoad); ctx.lineTo(W, yLoad); ctx.stroke();
    setMetrics([
      ['Điện áp nguồn U', v.toFixed(2) + ' V'],
      ['Dòng điện I', (iA * 1000).toFixed(2) + ' mA'],
      ['Điện áp trên tải', vLoad.toFixed(2) + ' V'],
      ['Tổng công suất P', (pTot * 1000).toFixed(1) + ' mW']
    ], 'Áp dụng định luật Ohm: I = U / (R1 + R2), U_tải = I · R2.');
  }
}

render();
</script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const slug = sim.title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'mo-phong';
  triggerDownload(blob, `ELECTROLAB12_${slug}.html`);
}
