import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Lightbulb, ShieldAlert, Zap } from 'lucide-react';
import { SimTelemetrySnapshot } from '../../types/electrolab';
import { exportSvgToPng } from '../../utils/exporters';

/* ============================================================================
   1. 2-STORY HOUSE STAIRCASE CIRCUIT (Sim #21 — Section XII)
   ============================================================================ */
interface StaircaseHouseLabProps {
  powerOn: boolean;
  onTelemetry: (t: SimTelemetrySnapshot) => void;
  onTrialEvent: () => void;
  registerExportRef?: (fn: () => void) => void;
}

export const StaircaseHouseLab: React.FC<StaircaseHouseLabProps> = ({
  powerOn,
  onTelemetry,
  onTrialEvent,
  registerExportRef,
}) => {
  const [k1Pos, setK1Pos] = useState<'A' | 'B'>('A');
  const [k2Pos, setK2Pos] = useState<'A' | 'B'>('A');
  const [prediction, setPrediction] = useState<'ON' | 'OFF' | null>(null);
  const [predictionFeedback, setPredictionFeedback] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const lampOn = powerOn && k1Pos === k2Pos;
  const wireAActive = powerOn && k1Pos === 'A';
  const wireBActive = powerOn && k1Pos === 'B';

  useEffect(() => {
    registerExportRef?.(() => {
      if (svgRef.current) {
        exportSvgToPng(svgRef.current, `ELECTROLAB12_MachCauThang_${Date.now()}.png`, '#ffffff');
      }
    });
  }, [registerExportRef]);

  useEffect(() => {
    onTelemetry({
      simId: 21,
      simTitle: 'Mạch điện cầu thang',
      lessonRef: 'SGK Công nghệ 12 – Bài 8 & Bài 9',
      powerOn,
      components: ['Aptomat ảo', 'Công tắc 3 cực Tầng 1 (K1)', 'Công tắc 3 cực Tầng 2 (K2)', 'Bóng đèn cầu thang 18W'],
      parameters: {
        'Công tắc Tầng 1 (K1)': `Vị trí ${k1Pos}`,
        'Công tắc Tầng 2 (K2)': `Vị trí ${k2Pos}`,
      },
      measurements: [
        { label: 'Trạng thái bóng đèn', value: lampOn ? 'ĐANG SÁNG (1)' : 'ĐANG TẮT (0)' },
        { label: 'Dòng mô phỏng (18W/220V)', value: lampOn ? '81.8' : '0.0', unit: 'mA' },
      ],
      faults: !powerOn ? [{ severity: 'info', message: 'Aptomat mô phỏng đang ngắt.' }] : [],
    });
  }, [powerOn, k1Pos, k2Pos, lampOn, onTelemetry]);

  const states: { k1: 'A' | 'B'; k2: 'A' | 'B'; out: boolean }[] = [
    { k1: 'A', k2: 'A', out: true },
    { k1: 'A', k2: 'B', out: false },
    { k1: 'B', k2: 'A', out: false },
    { k1: 'B', k2: 'B', out: true },
  ];

  const handleToggleWithPrediction = (which: 'K1' | 'K2') => {
    const nextK1 = which === 'K1' ? (k1Pos === 'A' ? 'B' : 'A') : k1Pos;
    const nextK2 = which === 'K2' ? (k2Pos === 'A' ? 'B' : 'A') : k2Pos;
    const nextLamp = powerOn && nextK1 === nextK2;
    if (prediction) {
      const ok = (prediction === 'ON') === nextLamp;
      setPredictionFeedback(
        ok
          ? `Dự đoán chính xác! Sau khi đảo ${which}, K1=${nextK1}, K2=${nextK2} → Đèn ${nextLamp ? 'SÁNG' : 'TẮT'}.`
          : `Chưa khớp dự đoán: Sau khi đảo ${which}, K1=${nextK1}, K2=${nextK2} nên mạch ${nextLamp ? 'KÍN (Đèn SÁNG)' : 'HỞ (Đèn TẮT)'}.`
      );
      setPrediction(null);
    }
    setK1Pos(nextK1);
    setK2Pos(nextK2);
    onTrialEvent();
  };

  return (
    <div className="space-y-4">
      <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
        <ShieldAlert className="w-4 h-4 shrink-0" />
        <span>Mô phỏng giáo dục ảo: Chỉ dùng để hiểu nguyên lí điều khiển 2 công tắc chuyển mạch, không hướng dẫn tự đấu nối điện lưới 220V thực tế.</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* 2-Story House Interactive SVG */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <svg ref={svgRef} viewBox="0 0 600 310" className="w-full h-[290px] bg-slate-50 dark:bg-slate-950 rounded-lg">
            {/* Roof & 2-Story House Outline */}
            <polygon points="35,75 300,14 565,75" fill="#1e3a8a" opacity="0.16" stroke="#334155" strokeWidth="2" />
            <rect x="55" y="75" width="490" height="215" fill="none" stroke="#334155" strokeWidth="2.2" />
            <line x1="55" y1="182" x2="545" y2="182" stroke="#64748b" strokeWidth="2" />
            <text x="72" y="96" fontSize="12" fontWeight="700" fill="#475569">TẦNG 2</text>
            <text x="72" y="204" fontSize="12" fontWeight="700" fill="#475569">TẦNG 1</text>

            {/* Staircase steps */}
            <path d="M 220 290 L 220 268 L 250 268 L 250 246 L 280 246 L 280 224 L 310 224 L 310 202 L 340 202 L 340 182" fill="none" stroke="#94a3b8" strokeWidth="3" />

            {/* Live Phase Input Wire to K1 Common */}
            <path d="M 70 245 L 130 245" fill="none" stroke={powerOn ? '#ef4444' : '#94a3b8'} strokeWidth="3.5" />
            <text x="68" y="236" fontSize="10.5" fontWeight="700" fill="#dc2626">L (Pha)</text>

            {/* Traveler Wire A (Upper) */}
            <path d="M 188 228 L 385 228 L 385 118 L 415 118" fill="none" stroke={wireAActive ? '#f59e0b' : '#94a3b8'} strokeWidth="3" />
            <text x="275" y="220" fontSize="10" fontFamily="IBM Plex Mono" fill="#b45309">Dây trung gian A</text>

            {/* Traveler Wire B (Lower) */}
            <path d="M 188 262 L 402 262 L 402 152 L 415 152" fill="none" stroke={wireBActive ? '#f59e0b' : '#94a3b8'} strokeWidth="3" />
            <text x="275" y="276" fontSize="10" fontFamily="IBM Plex Mono" fill="#b45309">Dây trung gian B</text>

            {/* Wire from K2 Common to Lamp & Neutral */}
            <path d="M 472 135 L 515 135 L 515 95 L 300 95 L 300 112" fill="none" stroke={lampOn ? '#ef4444' : '#94a3b8'} strokeWidth="3.5" />
            <path d="M 278 135 L 150 135" fill="none" stroke={lampOn ? '#0284c7' : '#94a3b8'} strokeWidth="3.5" />
            <text x="112" y="139" fontSize="10.5" fontWeight="700" fill="#0284c7">N (TT)</text>

            {/* Switch K1 (Floor 1) */}
            <g onClick={() => handleToggleWithPrediction('K1')} className="cursor-pointer">
              <rect x="122" y="214" width="76" height="62" rx="8" fill="#ffffff" stroke="#0284c7" strokeWidth="2" />
              <circle cx="136" cy="245" r="4" fill="#dc2626" />
              <circle cx="184" cy="228" r="4" fill="#0f172a" />
              <circle cx="184" cy="262" r="4" fill="#0f172a" />
              <line x1="136" y1="245" x2="184" y2={k1Pos === 'A' ? 228 : 262} stroke="#059669" strokeWidth="3.5" strokeLinecap="round" />
              <text x="160" y="290" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">K1 Tầng 1 ({k1Pos})</text>
            </g>

            {/* Switch K2 (Floor 2) */}
            <g onClick={() => handleToggleWithPrediction('K2')} className="cursor-pointer">
              <rect x="406" y="104" width="76" height="62" rx="8" fill="#ffffff" stroke="#0284c7" strokeWidth="2" />
              <circle cx="468" cy="135" r="4" fill="#dc2626" />
              <circle cx="420" cy="118" r="4" fill="#0f172a" />
              <circle cx="420" cy="152" r="4" fill="#0f172a" />
              <line x1="468" y1="135" x2="420" y2={k2Pos === 'A' ? 118 : 152} stroke="#059669" strokeWidth="3.5" strokeLinecap="round" />
              <text x="444" y="180" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">K2 Tầng 2 ({k2Pos})</text>
            </g>

            {/* Hallway Lamp */}
            <g>
              {lampOn && <circle cx="300" cy="135" r="34" fill="rgba(250, 204, 21, 0.32)" />}
              <circle cx="300" cy="135" r="20" fill={lampOn ? '#fde047' : '#e2e8f0'} stroke="#0f172a" strokeWidth="2.2" />
              <line x1="288" y1="123" x2="312" y2="147" stroke="#0f172a" strokeWidth="1.8" />
              <line x1="312" y1="123" x2="288" y2="147" stroke="#0f172a" strokeWidth="1.8" />
              <text x="300" y="170" textAnchor="middle" fontSize="11" fontWeight="700" fill={lampOn ? '#b45309' : '#64748b'}>
                {lampOn ? 'ĐÈN SÁNG' : 'ĐÈN TẮT'}
              </text>
            </g>
          </svg>
        </div>

        {/* Right Controls, Prediction & Truth Table */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Thao tác công tắc &amp; Dự đoán trước
            </h3>

            <div className="p-3 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] space-y-2 text-xs">
              <div className="font-semibold text-[var(--accent-text)]">Bước 1 (Tùy chọn): Dự đoán đèn sau khi đảo 1 công tắc</div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPrediction('ON')}
                  className={`flex-1 py-1.5 rounded-lg font-semibold border ${prediction === 'ON' ? 'bg-amber-500 text-white border-amber-500' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'}`}
                >
                  Dự đoán: SÁNG
                </button>
                <button
                  type="button"
                  onClick={() => setPrediction('OFF')}
                  className={`flex-1 py-1.5 rounded-lg font-semibold border ${prediction === 'OFF' ? 'bg-slate-800 text-white border-slate-800' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'}`}
                >
                  Dự đoán: TẮT
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleToggleWithPrediction('K1')}
                className="py-2.5 px-3 rounded-xl bg-[var(--accent)] text-white text-xs font-semibold hover:bg-[var(--accent-hover)]"
              >
                Gạt K1 Tầng 1 ({k1Pos} → {k1Pos === 'A' ? 'B' : 'A'})
              </button>
              <button
                type="button"
                onClick={() => handleToggleWithPrediction('K2')}
                className="py-2.5 px-3 rounded-xl bg-[var(--accent)] text-white text-xs font-semibold hover:bg-[var(--accent-hover)]"
              >
                Gạt K2 Tầng 2 ({k2Pos} → {k2Pos === 'A' ? 'B' : 'A'})
              </button>
            </div>

            {predictionFeedback && (
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200">
                {predictionFeedback}
              </div>
            )}

            <table className="w-full text-xs font-mono text-center border-t border-slate-100 dark:border-slate-800">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-2">K1 (Tầng 1)</th>
                  <th className="py-2">K2 (Tầng 2)</th>
                  <th className="py-2">Trạng thái đèn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {states.map((st, idx) => {
                  const active = st.k1 === k1Pos && st.k2 === k2Pos;
                  return (
                    <tr key={idx} className={active ? 'bg-[var(--accent-soft)] font-bold text-[var(--accent-text)]' : ''}>
                      <td className="py-1.5">Nhánh {st.k1}</td>
                      <td className="py-1.5">Nhánh {st.k2}</td>
                      <td className="py-1.5">{powerOn && st.out ? 'SÁNG (1)' : 'TẮT (0)'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   2. SAFE HOUSEHOLD ELECTRICAL SIMULATIONS (Sims #22–28)
   ============================================================================ */
interface HouseholdSafeLabProps {
  simId: number;
  simTitle: string;
  variant: string;
  powerOn: boolean;
  onTelemetry: (t: SimTelemetrySnapshot) => void;
  onTrialEvent: (fault?: boolean) => void;
}

const SAFETY_CASES = [
  { id: 'wet', title: 'Tay ướt chạm vào ổ cắm / công tắc điện', danger: true, reason: 'Nước làm giảm điện trở da người mạnh, tăng dòng điện qua cơ thể gây giật nguy hiểm.', fix: 'Lau khô tay hoàn toàn trước khi thao tác thiết bị điện.' },
  { id: 'over', title: 'Cắm đồng thời bàn là 1200W, bếp từ 2000W, ấm siêu tốc 1800W vào 1 ổ nối 10A', danger: true, reason: 'Tổng công suất 5000W (~22.7A) vượt xa giới hạn 10A của ổ nối → nóng chảy, cháy chập.', fix: 'Chia thiết bị công suất lớn ra các nhánh ổ cắm riêng có aptomat phù hợp.' },
  { id: 'rccb', title: 'Lắp Aptomat chống dòng rò RCCB 30mA và dây nối đất cho bình nóng lạnh', danger: false, reason: 'Biện pháp bảo vệ chuẩn theo SGK Công nghệ 12 Bài 10.', fix: 'Kiểm tra nút TEST trên RCCB định kì hàng tháng.' },
  { id: 'bare', title: 'Dây điện bị hở lớp vỏ cách điện gần bàn học kim loại', danger: true, reason: 'Nguy cơ rò điện ra khung bàn kim loại gây điện giật gián tiếp.', fix: 'Ngắt nguồn điện tổng (do người lớn/thợ điện thực hiện) và thay mới dây dẫn đạt chuẩn.' },
];

export const HouseholdSafeLab: React.FC<HouseholdSafeLabProps> = ({
  simId,
  simTitle,
  variant,
  powerOn,
  onTelemetry,
  onTrialEvent,
}) => {
  const [sw1, setSw1] = useState(true);
  const [sw2, setSw2] = useState(false);
  const [sw3, setSw3] = useState(false);
  const [mcbRatingA, setMcbRatingA] = useState(16);
  const [shortFault, setShortFault] = useState(false);
  const [tripped, setTripped] = useState(false);
  const [hoursPerDay, setHoursPerDay] = useState(4);
  const [safetyAnswers, setSafetyAnswers] = useState<Record<string, boolean>>({});

  // Calculate realistic load power & current based on variant
  const loadItems =
    variant === 'aptomat_mcb'
      ? [
          { name: 'Đèn chiếu sáng (100W)', w: 100, on: sw1, toggle: () => setSw1((v) => !v) },
          { name: 'Ấm siêu tốc (1800W)', w: 1800, on: sw2, toggle: () => setSw2((v) => !v) },
          { name: 'Bếp từ đôi (2200W)', w: 2200, on: sw3, toggle: () => setSw3((v) => !v) },
        ]
      : variant === 'energy_calculator'
      ? [
          { name: 'Hệ thống đèn LED (80W)', w: 80, on: sw1, toggle: () => setSw1((v) => !v) },
          { name: 'Quạt + TV + Máy tính (320W)', w: 320, on: sw2, toggle: () => setSw2((v) => !v) },
          { name: 'Điều hòa Inverter (900W)', w: 900, on: sw3, toggle: () => setSw3((v) => !v) },
        ]
      : [
          { name: 'Đèn 1 / Nhánh phòng khách (24W)', w: 24, on: sw1, toggle: () => setSw1((v) => !v) },
          { name: 'Đèn 2 / Nhánh phòng học (36W)', w: 36, on: sw2, toggle: () => setSw2((v) => !v) },
          { name: 'Đèn 3 / Hành lang thông minh (18W)', w: 18, on: sw3, toggle: () => setSw3((v) => !v) },
        ];

  const totalW = powerOn && !tripped ? loadItems.reduce((s, it) => s + (it.on ? it.w : 0), 0) : 0;
  const currentA = shortFault ? 85 : totalW / 220;
  const overloaded = powerOn && (currentA > mcbRatingA || shortFault);

  useEffect(() => {
    if (overloaded && variant === 'aptomat_mcb' && !tripped) {
      setTripped(true);
      onTrialEvent(true);
    }
  }, [overloaded, variant, tripped, onTrialEvent]);

  const monthKwh = (totalW / 1000) * hoursPerDay * 30;

  useEffect(() => {
    onTelemetry({
      simId,
      simTitle,
      lessonRef: 'SGK Công nghệ 12 – Hệ thống điện gia đình (Mô phỏng ảo)',
      powerOn: powerOn && !tripped,
      components: loadItems.map((l) => l.name),
      parameters: {
        'Aptomat định mức (A)': mcbRatingA,
        'Giờ sử dụng/ngày': hoursPerDay,
        'Trạng thái Aptomat': tripped ? 'ĐÃ NHẢY NGẮT' : 'ĐANG ĐÓNG',
      },
      measurements: [
        { label: 'Tổng công suất P', value: totalW.toFixed(0), unit: 'W' },
        { label: 'Dòng điện nhánh I', value: currentA.toFixed(2), unit: 'A' },
        { label: 'Điện năng 30 ngày', value: monthKwh.toFixed(1), unit: 'kWh' },
      ],
      faults: tripped
        ? [{ severity: 'error', message: shortFault ? 'Aptomat đã ngắt tức thời do ngắn mạch!' : `Aptomat ${mcbRatingA}A đã ngắt do quá tải!` }]
        : [],
    });
  }, [simId, simTitle, powerOn, tripped, mcbRatingA, hoursPerDay, totalW, currentA, monthKwh, shortFault, onTelemetry]);

  if (variant === 'safety_scenarios') {
    return (
      <div className="space-y-4">
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>Phân loại các tình huống sau là "Mất an toàn điện" hay "An toàn điện" để củng cố kiến thức Bài 10 SGK.</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SAFETY_CASES.map((c) => {
            const ans = safetyAnswers[c.id];
            const answered = ans !== undefined;
            const correct = ans === c.danger;
            return (
              <div key={c.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">{c.title}</div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { setSafetyAnswers((p) => ({ ...p, [c.id]: true })); onTrialEvent(); }}
                    className={`flex-1 py-2 rounded-lg text-xs font-semibold border ${ans === true ? 'bg-rose-600 text-white border-rose-600' : 'border-slate-200 dark:border-slate-700'}`}
                  >
                    Mất an toàn
                  </button>
                  <button
                    type="button"
                    onClick={() => { setSafetyAnswers((p) => ({ ...p, [c.id]: false })); onTrialEvent(); }}
                    className={`flex-1 py-2 rounded-lg text-xs font-semibold border ${ans === false ? 'bg-emerald-600 text-white border-emerald-600' : 'border-slate-200 dark:border-slate-700'}`}
                  >
                    An toàn chuẩn
                  </button>
                </div>
                {answered && (
                  <div className={`p-2.5 rounded-lg text-xs ${correct ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200' : 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'}`}>
                    <div className="font-bold">{correct ? 'Nhận định chính xác!' : 'Cần xem lại:'}</div>
                    <p className="mt-0.5">{c.reason}</p>
                    <p className="mt-0.5 font-medium">Biện pháp: {c.fix}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
        <ShieldAlert className="w-4 h-4 shrink-0" />
        <span>Mô phỏng điện dân dụng ảo trên phần mềm: Tuyệt đối không thao tác đấu nối trực tiếp với lưới điện 220V thực tế.</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900 dark:text-white">Bảng điều khiển nhánh tải mô phỏng (220 V – 50 Hz)</span>
            <span className={`text-xs font-mono font-bold ${tripped ? 'text-rose-600' : powerOn ? 'text-emerald-600' : 'text-slate-500'}`}>
              {tripped ? 'APTOMAT ĐÃ NGẮT (TRIP)' : powerOn ? 'ĐANG CẤP ĐIỆN ẢO' : 'NGẮT NGUỒN'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {loadItems.map((item, idx) => {
              const lit = powerOn && !tripped && item.on;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => { item.toggle(); onTrialEvent(); }}
                  className={`p-4 rounded-xl border text-left transition-all ${
                    lit
                      ? 'border-amber-400 bg-amber-50/80 dark:bg-amber-950/30'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50'
                  }`}
                >
                  <Lightbulb className={`w-6 h-6 mb-2 ${lit ? 'text-amber-500' : 'text-slate-400'}`} />
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">{item.name}</div>
                  <div className="text-[11px] font-mono text-slate-500 mt-1">
                    {lit ? `ĐANG BẬT (${(item.w / 220).toFixed(2)} A)` : 'ĐANG TẮT'}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-3 font-mono tabular-nums">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
              <div className="text-[11px] font-sans text-slate-500">Tổng công suất P</div>
              <div className="text-lg font-bold text-slate-900 dark:text-white">{totalW} W</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
              <div className="text-[11px] font-sans text-slate-500">Dòng tổng I</div>
              <div className={`text-lg font-bold ${currentA > mcbRatingA ? 'text-rose-600' : 'text-[var(--accent-text)]'}`}>
                {currentA.toFixed(2)} A
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
              <div className="text-[11px] font-sans text-slate-500">Điện năng / 30 ngày</div>
              <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{monthKwh.toFixed(1)} kWh</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <Zap className="w-4 h-4 text-[var(--accent-text)]" /> Thông số bảo vệ &amp; sử dụng
          </div>

          <div>
            <label className="block text-xs text-slate-500 mb-1.5">Dòng định mức Aptomat (MCB)</label>
            <div className="grid grid-cols-4 gap-1.5">
              {[6, 10, 16, 20].map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => { setMcbRatingA(a); setTripped(false); setShortFault(false); }}
                  className={`py-1.5 rounded-lg text-xs font-mono font-semibold border ${
                    mcbRatingA === a ? 'bg-[var(--accent)] text-white border-[var(--accent)]' : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {a} A
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span>Thời gian sử dụng trung bình mỗi ngày</span>
              <span className="font-mono font-bold">{hoursPerDay} giờ/ngày</span>
            </div>
            <input type="range" min={1} max={24} value={hoursPerDay} onChange={(e) => setHoursPerDay(Number(e.target.value))} className="w-full" />
          </div>

          {variant === 'aptomat_mcb' && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => { setShortFault(true); setTripped(true); onTrialEvent(true); }}
                className="px-3 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
              >
                Giả lập ngắn mạch
              </button>
              <button
                type="button"
                onClick={() => { setShortFault(false); setSw2(false); setSw3(false); setTripped(false); }}
                className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
              >
                Khắc phục &amp; Đóng lại Aptomat
              </button>
            </div>
          )}

          {tripped ? (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Aptomat đã tự động nhảy để bảo vệ đường dây! Hãy giảm tải hoặc tắt lỗi ngắn mạch rồi đóng lại.</span>
            </div>
          ) : (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Dòng tải ({currentA.toFixed(2)} A) nằm trong giới hạn định mức Aptomat {mcbRatingA} A.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
