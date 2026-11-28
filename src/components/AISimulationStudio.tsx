import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  FileText,
  FileUp,
  Save,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { SavedSimulation, SimulationTemplateType } from '../types/electrolab';
import { exportStandaloneSimulationHtml } from '../utils/exporters';
import { encodeSimulationForShare } from '../utils/storage';
import { OscilloscopeCanvas } from './OscilloscopeCanvas';

interface AISimulationStudioProps {
  aiConfigured: boolean;
  savedSimulations: SavedSimulation[];
  sharedSimulation: SavedSimulation | null;
  onSaveSimulation: (sim: SavedSimulation) => void;
  onDeleteSimulation: (id: string) => void;
}

const TEMPLATE_DEFAULTS: Record<SimulationTemplateType, SavedSimulation> = {
  opamp: {
    id: 'draft-opamp',
    title: 'Mạch khuếch đại đảo dùng Op-Amp LM741',
    lessonRef: 'Bài 20: Thực hành: Mạch khuếch đại đảo',
    templateType: 'opamp',
    objective: 'Khảo sát hệ số khuếch đại Au = -Rht/R1, pha ngược 180° và hiện tượng xén đỉnh bão hòa.',
    description: 'Tín hiệu hình sin đưa vào ngõ đảo (-) qua R1 và hồi tiếp âm qua Rht.',
    formulas: ['Au = -Rht / R1', 'Ura = Au · Uvào (giới hạn trong ±(Vcc - 1.2V))'],
    guidedSteps: [
      'Đặt R1 = 10 kΩ, Rht = 30 kΩ, Uvào = 1.5 V để quan sát độ lợi -3.',
      'Tăng Rht lên 90 kΩ để quan sát hiện tượng xén đỉnh khi vượt ngưỡng bão hòa nguồn.',
    ],
    parameters: [
      { key: 'r1', label: 'Điện trở vào R1', unit: 'kΩ', min: 1, max: 50, step: 1, defaultValue: 10 },
      { key: 'rf', label: 'Điện trở hồi tiếp Rht', unit: 'kΩ', min: 1, max: 100, step: 1, defaultValue: 30 },
      { key: 'vin', label: 'Biên độ sóng vào Uvào', unit: 'V', min: 0.2, max: 5, step: 0.1, defaultValue: 1.5 },
      { key: 'vcc', label: 'Nguồn đối xứng ±Vcc', unit: 'V', min: 5, max: 18, step: 1, defaultValue: 12 },
    ],
    sourceType: 'manual',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  'dc-circuit': {
    id: 'draft-dc',
    title: 'Mạch cầu phân áp và hạn dòng một chiều DC',
    lessonRef: 'Bài 15–16: Linh kiện điện tử',
    templateType: 'dc-circuit',
    objective: 'Kiểm chứng định luật Ohm, áp rơi trên điện trở mắc nối tiếp và công suất tiêu thụ.',
    description: 'Thay đổi nguồn DC và hai điện trở nối tiếp để theo dõi dòng điện và điện áp tải.',
    formulas: ['I = U / (R1 + R2)', 'U_tải = I · R2', 'P = U · I'],
    guidedSteps: [
      'Giữ U = 9 V, đặt R1 = 330 Ω, R2 = 470 Ω và tính dòng điện I.',
      'Thay đổi R2 để nhận xét tỉ lệ phân áp trên tải.',
    ],
    parameters: [
      { key: 'vSource', label: 'Nguồn điện áp DC', unit: 'V', min: 1, max: 24, step: 0.5, defaultValue: 9 },
      { key: 'rSeries', label: 'Điện trở nối tiếp R1', unit: 'Ω', min: 100, max: 2200, step: 10, defaultValue: 330 },
      { key: 'rLoad', label: 'Điện trở tải R2', unit: 'Ω', min: 50, max: 2000, step: 10, defaultValue: 470 },
    ],
    sourceType: 'manual',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  'ac-3phase': {
    id: 'draft-ac3',
    title: 'Mô phỏng mạch điện xoay chiều 3 pha nối Y / Δ',
    lessonRef: 'Bài 3: Mạch điện xoay chiều ba pha',
    templateType: 'ac-3phase',
    objective: 'So sánh quan hệ Ud – Up, Id – Ip và công suất P khi chuyển đổi giữa nối sao và tam giác.',
    description: 'Quan sát 3 sóng pha lệch nhau 120° và công suất tiêu thụ thực tế.',
    formulas: ['Nối Y: Ud = √3·Up, Id = Ip', 'Nối Δ: Ud = Up, Id = √3·Ip', 'P = √3·Ud·Id·cosφ'],
    guidedSteps: [
      'Quan sát dòng điện và công suất khi nối sao (modeDelta = 0).',
      'Chuyển sang nối tam giác (modeDelta = 1) và so sánh công suất tăng lên 3 lần.',
    ],
    parameters: [
      { key: 'up', label: 'Điện áp pha Up', unit: 'V', min: 110, max: 240, step: 10, defaultValue: 220 },
      { key: 'rLoad', label: 'Điện trở tải mỗi pha R', unit: 'Ω', min: 10, max: 200, step: 5, defaultValue: 44 },
      { key: 'cosPhi', label: 'Hệ số công suất cosφ', unit: '', min: 0.5, max: 1, step: 0.05, defaultValue: 0.85 },
      { key: 'modeDelta', label: 'Kiểu nối (0: Sao Y, 1: Tam giác Δ)', unit: '', min: 0, max: 1, step: 1, defaultValue: 0 },
    ],
    sourceType: 'manual',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  'logic-gate': {
    id: 'draft-logic',
    title: 'Mô phỏng mạch báo cháy tổ hợp OR – AND',
    lessonRef: 'Bài 23: Thực hành mạch báo cháy cổng logic',
    templateType: 'logic-gate',
    objective: 'Kiểm chứng hàm logic Y = (A + B) · C với hai cảm biến đầu vào và khóa cho phép.',
    description: 'Thay đổi mức logic 0/1 của từng cảm biến để theo dõi ngõ ra cảnh báo.',
    formulas: ['Q = A + B (Cổng OR)', 'Y = Q · C = (A + B) · C (Cổng AND)'],
    guidedSteps: [
      'Đặt C = 1, bật lần lượt A hoặc B lên 1 để kích hoạt cảnh báo Y = 1.',
      'Chuyển C = 0 để kiểm chứng chức năng khóa ngắt báo động.',
    ],
    parameters: [
      { key: 'inA', label: 'Cảm biến khói A', unit: 'logic', min: 0, max: 1, step: 1, defaultValue: 1 },
      { key: 'inB', label: 'Cảm biến nhiệt B', unit: 'logic', min: 0, max: 1, step: 1, defaultValue: 0 },
      { key: 'inC', label: 'Khóa cho phép C', unit: 'logic', min: 0, max: 1, step: 1, defaultValue: 1 },
    ],
    sourceType: 'manual',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  'mcu-pwm': {
    id: 'draft-mcu',
    title: 'Điều khiển độ sáng LED tự động theo ánh sáng LDR bằng PWM',
    lessonRef: 'Bài 26: Thực hành vi điều khiển',
    templateType: 'mcu-pwm',
    objective: 'Phân tích chuỗi biến đổi Quang trở LDR → ADC 10-bit → Xung PWM 8-bit điều khiển LED.',
    description: 'Thay đổi cường độ sáng môi trường để theo dõi điện áp A0 và độ rộng xung PWM.',
    formulas: ['V_A0 = 5 · R / (R_LDR + R)', 'ADC = round(V_A0 / 5 · 1023)', 'Duty(%) = PWM / 255 · 100%'],
    guidedSteps: [
      'Kéo cường độ sáng xuống dưới 150 lux (trời tối) để quan sát Duty Cycle tăng lên.',
      'Điều chỉnh ngưỡng ADC bật LED để thay đổi điểm kích sáng.',
    ],
    parameters: [
      { key: 'lux', label: 'Cường độ sáng môi trường', unit: 'lux', min: 10, max: 1000, step: 10, defaultValue: 150 },
      { key: 'rFixed', label: 'Điện trở phân áp R', unit: 'kΩ', min: 1, max: 47, step: 1, defaultValue: 10 },
      { key: 'threshold', label: 'Ngưỡng ADC bật LED', unit: 'ADC', min: 100, max: 950, step: 10, defaultValue: 600 },
    ],
    sourceType: 'manual',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
};

export const AISimulationStudio: React.FC<AISimulationStudioProps> = ({
  aiConfigured,
  savedSimulations,
  sharedSimulation,
  onSaveSimulation,
  onDeleteSimulation,
}) => {
  const [prompt, setPrompt] = useState('');
  const [uploadedFile, setUploadedFile] = useState<{
    name: string;
    mimeType: string;
    base64: string;
    sizeKb: number;
  } | null>(null);
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [draft, setDraft] = useState<SavedSimulation>(() => sharedSimulation ?? TEMPLATE_DEFAULTS.opamp);
  const [paramValues, setParamValues] = useState<Record<string, number>>(() => {
    const src = sharedSimulation ?? TEMPLATE_DEFAULTS.opamp;
    return Object.fromEntries(src.parameters.map((p) => [p.key, p.defaultValue]));
  });
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    if (sharedSimulation) {
      setDraft(sharedSimulation);
      setParamValues(Object.fromEntries(sharedSimulation.parameters.map((p) => [p.key, p.defaultValue])));
      setStatusMsg(`Đã nạp mô phỏng được chia sẻ: "${sharedSimulation.title}".`);
    }
  }, [sharedSimulation]);

  const loadSimulationIntoEditor = (sim: SavedSimulation) => {
    setDraft({ ...sim });
    setParamValues(Object.fromEntries(sim.parameters.map((p) => [p.key, p.defaultValue])));
    setErrorMsg(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Tệp vượt quá giới hạn 10 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : '';
      let mime = file.type;
      if (!mime && file.name.toLowerCase().endsWith('.docx')) {
        mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      }
      setUploadedFile({
        name: file.name,
        mimeType: mime || 'application/octet-stream',
        base64,
        sizeKb: Math.round(file.size / 1024),
      });
      setErrorMsg(null);
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateAI = async () => {
    setGenerating(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/ai/generate-simulation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          fileName: uploadedFile?.name,
          fileMimeType: uploadedFile?.mimeType,
          fileBase64: uploadedFile?.base64,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Không thể tạo mô phỏng bằng AI.');
        return;
      }

      const simData = data.simulation;
      const sourceType: SavedSimulation['sourceType'] = uploadedFile
        ? uploadedFile.mimeType.startsWith('image/')
          ? 'image'
          : uploadedFile.mimeType === 'application/pdf'
          ? 'pdf'
          : 'docx'
        : 'prompt';

      const newSim: SavedSimulation = {
        id: `sim_${Date.now()}`,
        title: simData.title,
        lessonRef: simData.lessonRef,
        templateType: simData.templateType,
        objective: simData.objective,
        description: simData.description,
        formulas: simData.formulas ?? [],
        guidedSteps: simData.guidedSteps ?? [],
        parameters: simData.parameters ?? [],
        quizQuestion: simData.quizQuestion,
        sourceType,
        sourceFileName: uploadedFile?.name,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      loadSimulationIntoEditor(newSim);
      setStatusMsg('Đã tạo bản nháp mô phỏng từ AI. Giáo viên có thể chỉnh sửa thông số, lưu hoặc xuất HTML5 độc lập.');
    } catch {
      setErrorMsg('Không kết nối được tới API máy chủ (/api/ai/generate-simulation).');
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = () => {
    const toSave: SavedSimulation = {
      ...draft,
      id: draft.id.startsWith('draft-') ? `sim_${Date.now()}` : draft.id,
      updatedAt: new Date().toISOString(),
    };
    onSaveSimulation(toSave);
    setDraft(toSave);
    setStatusMsg(`Đã lưu "${toSave.title}" vào thư viện mô phỏng giáo viên.`);
  };

  const handleCopyShareLink = async () => {
    try {
      const encoded = encodeSimulationForShare(draft);
      const url = `${window.location.origin}${window.location.pathname}#sim=${encoded}`;
      await navigator.clipboard.writeText(url);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2500);
    } catch {
      setErrorMsg('Trình duyệt không cho phép truy cập clipboard tự động. Bạn có thể xuất tệp HTML5 độc lập để gửi cho học sinh.');
    }
  };

  // Compute live preview oscilloscope & metrics for current draft
  const previewModel = useMemo(() => {
    const p = paramValues;
    const t = draft.templateType;
    const steps = 120;

    if (t === 'opamp') {
      const r1 = Math.max(0.5, p.r1 ?? 10);
      const rf = Math.max(0.5, p.rf ?? 30);
      const vin = p.vin ?? 1.5;
      const vcc = p.vcc ?? 12;
      const gain = -(rf / r1);
      const sat = Math.max(1, vcc - 1.2);
      const timeAxisMs = Array.from({ length: steps + 1 }, (_, i) => (i / steps) * 20);
      const chIn = timeAxisMs.map((ms) => vin * Math.sin((2 * Math.PI * ms) / 10));
      const chOut = chIn.map((v) => Math.max(-sat, Math.min(sat, gain * v)));
      return {
        timeAxisMs,
        yMax: Math.max(vcc + 1, 8),
        yMin: -Math.max(vcc + 1, 8),
        channels: [
          { label: 'Uvào', color: '#38bdf8', unit: 'V', values: chIn },
          { label: 'Ura', color: '#f59e0b', unit: 'V', values: chOut },
        ],
        metrics: [
          { k: 'Độ lợi Au', v: gain.toFixed(2) },
          { k: 'Ura đỉnh', v: `${Math.min(sat, Math.abs(gain * vin)).toFixed(2)} V` },
          { k: 'Trạng thái', v: Math.abs(gain * vin) > sat ? 'Bão hòa' : 'Tuyến tính' },
        ],
      };
    }

    if (t === 'ac-3phase') {
      const up = p.up ?? 220;
      const r = Math.max(1, p.rLoad ?? 44);
      const cosPhi = p.cosPhi ?? 0.85;
      const isDelta = (p.modeDelta ?? 0) >= 0.5;
      const ud = up * Math.sqrt(3);
      const uLoad = isDelta ? ud : up;
      const ip = uLoad / r;
      const id = isDelta ? ip * Math.sqrt(3) : ip;
      const pKw = (3 * uLoad * ip * cosPhi) / 1000;
      const uPeak = uLoad * Math.SQRT2;
      const timeAxisMs = Array.from({ length: steps + 1 }, (_, i) => (i / steps) * 30);
      return {
        timeAxisMs,
        yMax: Math.ceil(uPeak * 1.15),
        yMin: -Math.ceil(uPeak * 1.15),
        channels: [
          { label: 'uA', color: '#f59e0b', unit: 'V', values: timeAxisMs.map((ms) => uPeak * Math.sin(2 * Math.PI * 0.05 * ms)) },
          { label: 'uB', color: '#10b981', unit: 'V', values: timeAxisMs.map((ms) => uPeak * Math.sin(2 * Math.PI * 0.05 * ms - (2 * Math.PI) / 3)) },
          { label: 'uC', color: '#ef4444', unit: 'V', values: timeAxisMs.map((ms) => uPeak * Math.sin(2 * Math.PI * 0.05 * ms + (2 * Math.PI) / 3)) },
        ],
        metrics: [
          { k: 'Kiểu nối', v: isDelta ? 'Tam giác (Δ)' : 'Hình sao (Y)' },
          { k: 'Id / Ip', v: `${id.toFixed(2)} / ${ip.toFixed(2)} A` },
          { k: 'Công suất P', v: `${pKw.toFixed(2)} kW` },
        ],
      };
    }

    if (t === 'mcu-pwm') {
      const lux = Math.max(5, p.lux ?? 150);
      const rFixed = Math.max(1, p.rFixed ?? 10) * 1000;
      const th = Math.max(1, p.threshold ?? 600);
      const rLdr = 120000 / Math.pow(lux, 0.85);
      const vA0 = (5 * rFixed) / (rLdr + rFixed);
      const adc = Math.round((vA0 / 5) * 1023);
      const pwm = adc >= th ? 0 : Math.round((1 - adc / th) * 255);
      const duty = (pwm / 255) * 100;
      const timeAxisMs = Array.from({ length: steps + 1 }, (_, i) => (i / steps) * 6.12);
      const chPwm = timeAxisMs.map((ms) => (((ms % 2.04) / 2.04) < duty / 100 ? 5 : 0));
      return {
        timeAxisMs,
        yMax: 6,
        yMin: -0.5,
        channels: [{ label: 'Xung PWM (D9)', color: '#22d3ee', unit: 'V', values: chPwm }],
        metrics: [
          { k: 'ADC 10-bit', v: `${adc} / 1023` },
          { k: 'PWM 8-bit', v: `${pwm} / 255` },
          { k: 'Duty Cycle', v: `${duty.toFixed(1)}%` },
        ],
      };
    }

    if (t === 'logic-gate') {
      const a = (p.inA ?? 0) >= 0.5 ? 1 : 0;
      const b = (p.inB ?? 0) >= 0.5 ? 1 : 0;
      const c = (p.inC ?? 0) >= 0.5 ? 1 : 0;
      const y = (a || b) && c ? 1 : 0;
      const timeAxisMs = Array.from({ length: steps + 1 }, (_, i) => (i / steps) * 10);
      return {
        timeAxisMs,
        yMax: 6,
        yMin: -0.5,
        channels: [
          { label: 'Mức logic (A+B)', color: '#38bdf8', unit: 'V', values: timeAxisMs.map(() => (a || b ? 5 : 0)) },
          { label: 'Ngõ ra Y', color: '#f43f5e', unit: 'V', values: timeAxisMs.map(() => (y ? 5 : 0)) },
        ],
        metrics: [
          { k: 'Ngõ vào A/B/C', v: `${a} / ${b} / ${c}` },
          { k: 'Tầng OR', v: String(a || b ? 1 : 0) },
          { k: 'Ngõ ra Y', v: y ? '1 (KÍCH HOẠT)' : '0 (TẮT)' },
        ],
      };
    }

    // dc-circuit
    const v = p.vSource ?? 9;
    const r1 = Math.max(1, p.rSeries ?? 330);
    const r2 = Math.max(1, p.rLoad ?? 470);
    const iA = v / (r1 + r2);
    const vLoad = iA * r2;
    const timeAxisMs = Array.from({ length: steps + 1 }, (_, i) => (i / steps) * 20);
    return {
      timeAxisMs,
      yMax: Math.max(5, Math.ceil(v * 1.2)),
      yMin: 0,
      channels: [
        { label: 'Nguồn DC', color: '#38bdf8', unit: 'V', values: timeAxisMs.map(() => v) },
        { label: 'Áp trên tải R2', color: '#10b981', unit: 'V', values: timeAxisMs.map(() => vLoad) },
      ],
      metrics: [
        { k: 'Dòng điện I', v: `${(iA * 1000).toFixed(2)} mA` },
        { k: 'Áp tải R2', v: `${vLoad.toFixed(2)} V` },
        { k: 'Tổng P', v: `${(v * iA * 1000).toFixed(1)} mW` },
      ],
    };
  }, [draft.templateType, paramValues]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-200/90 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-[var(--accent-text)]">
            Nhận diện ảnh sơ đồ, tệp Word (.docx), PDF &amp; câu lệnh tiếng Việt · Xuất HTML5 độc lập
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            Xưởng AI tạo, biên tập &amp; chia sẻ mô phỏng Công nghệ 12
          </h1>
        </div>
        <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
          Trạng thái Gemini API trên máy chủ:{' '}
          <strong className={aiConfigured ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}>
            {aiConfigured ? 'Đã sẵn sàng' : 'Chưa cấu hình GEMINI_API_KEY (vẫn dùng được biên tập & xuất HTML5)'}
          </strong>
        </div>
      </div>

      {/* Top Section: AI Prompt + File Upload */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Mô tả yêu cầu bằng tiếng Việt (hoặc ghi chú kèm tệp đính kèm)
            </label>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ví dụ: Tạo mô phỏng Bài 20 mạch khuếch đại đảo dùng Op-Amp với R1 = 10 kΩ, Rht thay đổi từ 10 đến 80 kΩ để học sinh quan sát hiện tượng đảo pha và xén đỉnh bão hòa..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            />
            <div className="flex flex-wrap gap-2 text-xs">
              {[
                'Tạo mô phỏng Bài 3 so sánh mạch 3 pha nối sao Y và tam giác Δ',
                'Tạo mô phỏng Bài 20 mạch khuếch đại đảo Op-Amp có xén đỉnh',
                'Tạo mô phỏng Bài 23 mạch báo cháy cổng OR-AND',
                'Tạo mô phỏng Bài 26 Arduino đọc LDR điều chỉnh LED bằng PWM',
              ].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setPrompt(sample)}
                  className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col justify-between gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                Tải lên Ảnh sơ đồ / Word (.docx) / PDF
              </label>
              <label className="flex flex-col items-center justify-center p-4 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] cursor-pointer text-center transition-colors">
                <FileUp className="w-5 h-5 text-[var(--accent-text)] mb-1" />
                <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                  {uploadedFile ? `${uploadedFile.name} (${uploadedFile.sizeKb} KB)` : 'Chọn ảnh PNG/JPG, Word .docx hoặc PDF'}
                </span>
                <span className="text-[11px] text-slate-400 mt-0.5">Tối đa 10 MB</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,application/pdf,.docx,.txt"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              {uploadedFile && (
                <button
                  type="button"
                  onClick={() => setUploadedFile(null)}
                  className="mt-1.5 text-xs text-rose-600 hover:underline"
                >
                  Gỡ tệp đính kèm
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleGenerateAI}
              disabled={generating || (!prompt.trim() && !uploadedFile)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] disabled:opacity-40 transition-colors shadow-xs"
            >
              <Sparkles className="w-4 h-4" />
              {generating ? 'AI đang phân tích & tạo mô phỏng...' : 'Tạo mô phỏng bằng Gemini AI'}
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-800 dark:text-rose-200">
            {errorMsg}
          </div>
        )}
        {statusMsg && (
          <div className="p-3 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-900 dark:text-emerald-200">
            {statusMsg}
          </div>
        )}
      </div>

      {/* Main Split: Live Interactive Preview + Teacher Editor */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Live Simulation Runner */}
        <div className="xl:col-span-7 space-y-5">
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[var(--accent-text)]">{draft.lessonRef} · Mẫu: {draft.templateType}</div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">{draft.title}</h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shadow-xs"
                >
                  <Save className="w-3.5 h-3.5" /> Lưu thư viện
                </button>
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  {copiedShare ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                  {copiedShare ? 'Đã sao chép liên kết' : 'Chia sẻ liên kết'}
                </button>
                <button
                  type="button"
                  onClick={() => exportStandaloneSimulationHtml(draft)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <Code2 className="w-3.5 h-3.5" /> Xuất HTML5 độc lập
                </button>
              </div>
            </div>

            <OscilloscopeCanvas
              title="Xem trước trực tiếp mô phỏng tương tác"
              timeAxisMs={previewModel.timeAxisMs}
              channels={previewModel.channels}
              yMax={previewModel.yMax}
              yMin={previewModel.yMin}
              exportName="electrolab12_ai_sim"
              animateScroll={draft.templateType === 'opamp' || draft.templateType === 'ac-3phase'}
            />

            {/* Interactive Parameter Sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {draft.parameters.map((param) => {
                const val = paramValues[param.key] ?? param.defaultValue;
                return (
                  <div key={param.key}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-slate-700 dark:text-slate-200">{param.label}</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {val} {param.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={param.min}
                      max={param.max}
                      step={param.step}
                      value={val}
                      onChange={(e) =>
                        setParamValues((prev) => ({ ...prev, [param.key]: Number(e.target.value) }))
                      }
                      className="w-full accent-sky-600"
                    />
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2 font-mono tabular-nums">
              {previewModel.metrics.map((m) => (
                <div key={m.k} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                  <div className="text-[11px] font-sans text-slate-500">{m.k}</div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{m.v}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Saved Teacher Library */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Thư viện mô phỏng đã lưu ({savedSimulations.length})
              </h3>
            </div>
            {savedSimulations.length === 0 ? (
              <p className="text-xs text-slate-500">
                Chưa có mô phỏng nào được lưu. Giáo viên có thể tạo bằng AI hoặc biên tập thủ công rồi bấm "Lưu thư viện".
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {savedSimulations.map((s) => (
                  <div key={s.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => loadSimulationIntoEditor(s)}
                        className="text-sm font-semibold text-slate-900 dark:text-white hover:text-sky-600 text-left"
                      >
                        {s.title}
                      </button>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {s.lessonRef} · Mẫu: {s.templateType} · Cập nhật {new Date(s.updatedAt).toLocaleDateString('vi-VN')}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => exportStandaloneSimulationHtml(s)}
                        className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        HTML5
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSimulation(s.id)}
                        title="Xóa mô phỏng"
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Teacher Editor */}
        <aside className="xl:col-span-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-[var(--accent-text)]" />
              Trình biên tập mô phỏng cho giáo viên
            </h2>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                Mẫu vật lí được hỗ trợ xuất HTML5 độc lập
              </label>
              <select
                value={draft.templateType}
                onChange={(e) => {
                  const nextType = e.target.value as SimulationTemplateType;
                  const tpl = TEMPLATE_DEFAULTS[nextType];
                  setDraft((prev) => ({
                    ...prev,
                    templateType: nextType,
                    parameters: tpl.parameters,
                  }));
                  setParamValues(Object.fromEntries(tpl.parameters.map((p) => [p.key, p.defaultValue])));
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="opamp">Op-Amp (Khuếch đại thuật toán)</option>
                <option value="dc-circuit">Mạch một chiều DC &amp; định luật Ohm</option>
                <option value="ac-3phase">Mạch xoay chiều 3 pha (Y / Δ)</option>
                <option value="logic-gate">Cổng Logic &amp; mạch báo cháy</option>
                <option value="mcu-pwm">Vi điều khiển Arduino + LDR/PWM</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Tiêu đề mô phỏng</label>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Gắn với bài học SGK</label>
              <input
                type="text"
                value={draft.lessonRef}
                onChange={(e) => setDraft((prev) => ({ ...prev, lessonRef: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Mục tiêu học tập</label>
              <textarea
                rows={2}
                value={draft.objective}
                onChange={(e) => setDraft((prev) => ({ ...prev, objective: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Mô tả nguyên lí</label>
              <textarea
                rows={2}
                value={draft.description}
                onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                Công thức kĩ thuật (mỗi dòng 1 công thức)
              </label>
              <textarea
                rows={3}
                value={draft.formulas.join('\n')}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    formulas: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                  }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                Các bước hướng dẫn học sinh (mỗi dòng 1 bước)
              </label>
              <textarea
                rows={3}
                value={draft.guidedSteps.join('\n')}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    guidedSteps: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                  }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
            </div>

            <div className="pt-2 flex items-center justify-between text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Copy className="w-3.5 h-3.5" /> Tệp HTML5 xuất ra chạy ngoại tuyến hoàn toàn trên máy tính &amp; điện thoại.
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
