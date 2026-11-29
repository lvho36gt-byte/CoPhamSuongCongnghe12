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

function renderVietnameseTextPageToCanvas(title: string, subtitle: string, sections: { heading: string; lines: string[] }[]): HTMLCanvasElement {
  const width = 1240;
  const lineH = 30;
  const padX = 72;
  const maxTextW = width - padX * 2;

  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d')!;
  const wrapText = (text: string, font: string): string[] => {
    mctx.font = font;
    const words = text.split(/\s+/);
    const out: string[] = [];
    let current = '';
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (mctx.measureText(test).width > maxTextW && current) {
        out.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) out.push(current);
    return out.length ? out : [''];
  };

  let totalHeight = 230;
  const prepared = sections.map((sec) => {
    const wrapped = sec.lines.flatMap((l) => wrapText(l, '19px "Plus Jakarta Sans", system-ui, sans-serif'));
    totalHeight += 48 + wrapped.length * lineH + 22;
    return { heading: sec.heading, wrapped };
  });
  totalHeight = Math.max(1754, totalHeight + 80);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, totalHeight);

  // Header band
  ctx.fillStyle = '#0b1f3a';
  ctx.fillRect(0, 0, width, 152);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(title, padX, 66);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(subtitle, padX, 106);
  ctx.fillStyle = '#fcd34d';
  ctx.font = '16px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Cô Phạm Thị Tuyết Sương · Trường THPT Hoàng Diệu – Thành phố Đà Nẵng · ELECTROLAB 12 AI', padX, 134);

  let y = 204;
  for (const sec of prepared) {
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(sec.heading, padX, y);
    y += 10;
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padX, y);
    ctx.lineTo(width - padX, y);
    ctx.stroke();
    y += 30;

    ctx.fillStyle = '#334155';
    ctx.font = '19px "Plus Jakarta Sans", system-ui, sans-serif';
    for (const line of sec.wrapped) {
      ctx.fillText(line, padX, y);
      y += lineH;
    }
    y += 20;
  }

  return canvas;
}

export async function exportLabReportWord(report: import('../types/electrolab').LabReportRecord): Promise<void> {
  const { Document, Packer, Paragraph, HeadingLevel, TextRun } = await import('docx');
  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            text: 'BÁO CÁO THỰC HÀNH MÔ PHỎNG CÔNG NGHỆ 12',
            heading: HeadingLevel.HEADING_1,
          }),
          new Paragraph({
            children: [
              new TextRun({
                text: 'ELECTROLAB 12 AI · Cô Phạm Thị Tuyết Sương · Trường THPT Hoàng Diệu – Thành phố Đà Nẵng',
                italics: true,
              }),
            ],
          }),
          new Paragraph({ text: '' }),
          new Paragraph({ text: `Bài thực hành: #${report.simId} — ${report.simTitle}`, heading: HeadingLevel.HEADING_2 }),
          new Paragraph({ text: `Họ tên học sinh: ${report.studentName || 'Chưa nhập'} (Mã HS: ${report.studentCode || '---'}) · Lớp: ${report.className || '12'}` }),
          new Paragraph({ text: `Thời gian lập báo cáo: ${new Date(report.createdAt).toLocaleString('vi-VN')}` }),
          new Paragraph({ text: '' }),
          new Paragraph({ text: '1. Mục tiêu thực hành', heading: HeadingLevel.HEADING_3 }),
          new Paragraph({ text: report.objective || '---' }),
          new Paragraph({ text: '2. Thông số đã sử dụng trong mô phỏng', heading: HeadingLevel.HEADING_3 }),
          new Paragraph({ text: report.parametersSummary || '---' }),
          new Paragraph({ text: '3. Kết quả đo ảo từ bộ giải vật lí', heading: HeadingLevel.HEADING_3 }),
          new Paragraph({ text: report.measurementsSummary || '---' }),
          new Paragraph({ text: '4. Nhận xét của học sinh', heading: HeadingLevel.HEADING_3 }),
          new Paragraph({ text: report.studentObservation || 'Chưa có nhận xét.' }),
          new Paragraph({ text: '5. Kết luận', heading: HeadingLevel.HEADING_3 }),
          new Paragraph({ text: report.conclusion || 'Chưa có kết luận.' }),
          new Paragraph({ text: '6. Kết quả đánh giá', heading: HeadingLevel.HEADING_3 }),
          new Paragraph({
            text: `Điểm kiểm tra nhanh: ${report.quizScore !== null ? `${report.quizScore.toFixed(1)} / 10` : 'Chưa làm bài kiểm tra'}${report.teacherEvaluation ? ` · Đánh giá GV: ${report.teacherEvaluation}` : ''}`,
          }),
        ],
      },
    ],
  });
  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, `BaoCaoThucHanh_Bai${report.simId}_${Date.now()}.docx`);
}

export async function exportLabReportPdf(report: import('../types/electrolab').LabReportRecord): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const canvas = renderVietnameseTextPageToCanvas(
    `BÁO CÁO THỰC HÀNH: BÀI #${report.simId}`,
    report.simTitle,
    [
      {
        heading: 'Thông tin học sinh',
        lines: [
          `Họ tên: ${report.studentName || 'Chưa nhập'}   |   Mã HS: ${report.studentCode || '---'}   |   Lớp: ${report.className || '---'}`,
          `Ngày thực hành: ${new Date(report.createdAt).toLocaleString('vi-VN')}`,
        ],
      },
      { heading: '1. Mục tiêu', lines: [report.objective || '---'] },
      { heading: '2. Thông số đã sử dụng', lines: [report.parametersSummary || '---'] },
      { heading: '3. Kết quả đo ảo', lines: [report.measurementsSummary || '---'] },
      { heading: '4. Nhận xét của học sinh', lines: [report.studentObservation || 'Chưa có nhận xét.'] },
      { heading: '5. Kết luận & Đánh giá', lines: [report.conclusion || 'Chưa có kết luận.', `Điểm kiểm tra: ${report.quizScore !== null ? `${report.quizScore.toFixed(1)} / 10` : 'Chưa chấm'}`] },
    ]
  );

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pdfW = pdf.internal.pageSize.getWidth();
  const pdfH = (canvas.height * pdfW) / canvas.width;
  pdf.addImage(imgData, 'PNG', 0, 0, pdfW, Math.min(297, pdfH));
  pdf.save(`BaoCaoThucHanh_Bai${report.simId}_${Date.now()}.pdf`);
}

export function exportLabReportPng(report: import('../types/electrolab').LabReportRecord): void {
  const canvas = renderVietnameseTextPageToCanvas(
    `BÁO CÁO THỰC HÀNH: BÀI #${report.simId}`,
    report.simTitle,
    [
      {
        heading: 'Thông tin học sinh',
        lines: [
          `Họ tên: ${report.studentName || 'Chưa nhập'} | Mã HS: ${report.studentCode || '---'} | Lớp: ${report.className || '---'}`,
          `Thời gian: ${new Date(report.createdAt).toLocaleString('vi-VN')}`,
        ],
      },
      { heading: '1. Mục tiêu', lines: [report.objective || '---'] },
      { heading: '2. Thông số mô phỏng', lines: [report.parametersSummary || '---'] },
      { heading: '3. Kết quả đo ảo', lines: [report.measurementsSummary || '---'] },
      { heading: '4. Nhận xét & Kết luận', lines: [report.studentObservation || '---', report.conclusion || '---'] },
    ]
  );
  exportCanvasToPng(canvas, `BaoCaoThucHanh_Bai${report.simId}_${Date.now()}.png`);
}

export async function exportEvidenceReportWord(store: AppStoreData): Promise<void> {
  const { Document, Packer, Paragraph, HeadingLevel } = await import('docx');
  const progressList = Object.values(store.simProgress ?? {});
  const completedCount = progressList.filter((p) => p.completed).length;
  const rubrics = store.rubricEvaluations ?? [];
  const reports = store.labReports ?? [];

  const children = [
    new Paragraph({ text: 'HỒ SƠ MINH CHỨNG SÁNG KIẾN KINH NGHIỆM', heading: HeadingLevel.HEADING_1 }),
    new Paragraph({ text: store.skknMeta.title }),
    new Paragraph({ text: `Tác giả: ${store.skknMeta.author || 'Cô Phạm Thị Tuyết Sương'} · Đơn vị: ${store.skknMeta.unit || 'Trường THPT Hoàng Diệu – Thành phố Đà Nẵng'}` }),
    new Paragraph({ text: `Năm học: ${store.skknMeta.schoolYear} · Ngày xuất: ${new Date().toLocaleString('vi-VN')}` }),
    new Paragraph({ text: '' }),
    new Paragraph({ text: '1. Thống kê thực hành thực tế ghi nhận trong hệ thống', heading: HeadingLevel.HEADING_2 }),
    new Paragraph({ text: `- Số bài mô phỏng đã có tương tác: ${progressList.length} / 60 bài` }),
    new Paragraph({ text: `- Số bài mô phỏng đã hoàn thành: ${completedCount} / 60 bài` }),
    new Paragraph({ text: `- Tổng số báo cáo thực hành đã lưu: ${reports.length}` }),
    new Paragraph({ text: `- Tổng số phiếu đánh giá Rubric 5 năng lực: ${rubrics.length}` }),
    new Paragraph({ text: '' }),
    new Paragraph({ text: '2. Kết quả đánh giá Rubric năng lực công nghệ (Thang 100 điểm)', heading: HeadingLevel.HEADING_2 }),
    ...(rubrics.length === 0
      ? [new Paragraph({ text: 'Chưa có dữ liệu thực nghiệm.' })]
      : rubrics.map((r) => {
          const total = r.scores.NTCN + r.scores.GTCN + r.scores.SDCN + r.scores.DGCN + r.scores.TKKT;
          return new Paragraph({
            text: `• ${r.studentName} (${r.className}): Tổng ${total}/100 [NTCN:${r.scores.NTCN}, GTCN:${r.scores.GTCN}, SDCN:${r.scores.SDCN}, DGCN:${r.scores.DGCN}, TKKT:${r.scores.TKKT}] — ${r.approved ? 'GV đã duyệt' : 'Chưa duyệt'}`,
          });
        })),
  ];

  const doc = new Document({ sections: [{ children }] });
  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, `ELECTROLAB12_MinhChungSKKN_${new Date().toISOString().slice(0, 10)}.docx`);
}

export async function exportEvidenceExcel(store: AppStoreData): Promise<void> {
  const ExcelJS = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  const wsProg = wb.addWorksheet('TienDoMoPhong');
  wsProg.columns = [
    { header: 'Mã bài', key: 'simId', width: 10 },
    { header: 'Hoàn thành', key: 'completed', width: 14 },
    { header: 'Điểm kiểm tra', key: 'quizScore', width: 16 },
    { header: 'Số lần thử nghiệm', key: 'trialsCount', width: 18 },
    { header: 'Lỗi phát hiện', key: 'faultsDetected', width: 16 },
    { header: 'Lỗi đã sửa', key: 'faultsFixed', width: 14 },
    { header: 'Thời gian (giây)', key: 'timeSpentSec', width: 18 },
  ];
  for (const p of Object.values(store.simProgress ?? {})) {
    wsProg.addRow({
      simId: p.simId,
      completed: p.completed ? 'Có' : 'Chưa',
      quizScore: p.quizScore ?? 'Chưa làm',
      trialsCount: p.trialsCount,
      faultsDetected: p.faultsDetected,
      faultsFixed: p.faultsFixed,
      timeSpentSec: p.timeSpentSec,
    });
  }

  const wsRubric = wb.addWorksheet('RubricNangLuc');
  wsRubric.columns = [
    { header: 'Học sinh', key: 'studentName', width: 24 },
    { header: 'Lớp', key: 'className', width: 12 },
    { header: 'NTCN (20)', key: 'NTCN', width: 12 },
    { header: 'GTCN (20)', key: 'GTCN', width: 12 },
    { header: 'SDCN (20)', key: 'SDCN', width: 12 },
    { header: 'DGCN (20)', key: 'DGCN', width: 12 },
    { header: 'TKKT (20)', key: 'TKKT', width: 12 },
    { header: 'Tổng (100)', key: 'total', width: 14 },
    { header: 'Trạng thái duyệt', key: 'approved', width: 16 },
  ];
  for (const r of store.rubricEvaluations ?? []) {
    wsRubric.addRow({
      studentName: r.studentName,
      className: r.className,
      NTCN: r.scores.NTCN,
      GTCN: r.scores.GTCN,
      SDCN: r.scores.SDCN,
      DGCN: r.scores.DGCN,
      TKKT: r.scores.TKKT,
      total: r.scores.NTCN + r.scores.GTCN + r.scores.SDCN + r.scores.DGCN + r.scores.TKKT,
      approved: r.approved ? 'Đã duyệt' : 'Nháp',
    });
  }

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  triggerDownload(blob, `ELECTROLAB12_ThongKeSKKN_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export async function exportEvidencePdf(store: AppStoreData): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const progressList = Object.values(store.simProgress ?? {});
  const completedCount = progressList.filter((p) => p.completed).length;
  const rubrics = store.rubricEvaluations ?? [];
  const reports = store.labReports ?? [];

  const canvas = renderVietnameseTextPageToCanvas(
    'BÁO CÁO MINH CHỨNG SÁNG KIẾN KINH NGHIỆM',
    store.skknMeta.title,
    [
      {
        heading: '1. Tổng hợp dữ liệu thực nghiệm thực tế',
        lines: [
          `Số bài mô phỏng đã tham gia: ${progressList.length}/60   |   Hoàn thành: ${completedCount}/60`,
          `Số báo cáo thực hành đã lưu: ${reports.length}   |   Số phiếu đánh giá Rubric: ${rubrics.length}`,
          `Số lượt kiểm tra bài học SGK đã ghi nhận: ${store.assessments.length}`,
        ],
      },
      {
        heading: '2. Đánh giá 5 thành phần năng lực công nghệ (Thang 100 điểm)',
        lines:
          rubrics.length === 0
            ? ['Chưa có dữ liệu thực nghiệm.']
            : rubrics.slice(0, 12).map((r) => {
                const total = r.scores.NTCN + r.scores.GTCN + r.scores.SDCN + r.scores.DGCN + r.scores.TKKT;
                return `• ${r.studentName} (${r.className}): ${total}/100 (NTCN ${r.scores.NTCN}, GTCN ${r.scores.GTCN}, SDCN ${r.scores.SDCN}, DGCN ${r.scores.DGCN}, TKKT ${r.scores.TKKT})`;
              }),
      },
    ]
  );
  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pdfW = pdf.internal.pageSize.getWidth();
  const pdfH = (canvas.height * pdfW) / canvas.width;
  pdf.addImage(imgData, 'PNG', 0, 0, pdfW, Math.min(297, pdfH));
  pdf.save(`ELECTROLAB12_MinhChungSKKN_${new Date().toISOString().slice(0, 10)}.pdf`);
}
