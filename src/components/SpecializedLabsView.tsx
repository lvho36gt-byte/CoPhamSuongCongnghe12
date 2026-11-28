import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Cpu,
  Flame,
  Gauge,
  Radio,
  Sun,
  Zap,
} from 'lucide-react';
import {
  decodeCapacitorCode,
  decodeResistorBands,
  evalLogicGate,
  formatResistance,
  LogicGateType,
  OpAmpMode,
  RESISTOR_COLORS,
  SEMICONDUCTOR_CATALOG,
  solveAc3Phase,
  solveFireAlarm,
  solveMcuAutoLed,
  solveOpAmp,
  computeInductorReactance,
} from '../engine/specializedSolvers';
import { LabModuleId } from '../types/electrolab';
import { OscilloscopeCanvas } from './OscilloscopeCanvas';

type SpecializedTab = Exclude<LabModuleId, 'workshop'>;

interface SpecializedLabsViewProps {
  activeTab: SpecializedTab;
  onChangeTab: (tab: SpecializedTab) => void;
}

export const SpecializedLabsView: React.FC<SpecializedLabsViewProps> = ({
  activeTab,
  onChangeTab,
}) => {
  // 1. Op-Amp State
  const [opMode, setOpMode] = useState<OpAmpMode>('inverting');
  const [r1K, setR1K] = useState(10);
  const [rfK, setRfK] = useState(33);
  const [vinPeak, setVinPeak] = useState(2.0);
  const [opFreq, setOpFreq] = useState(100);
  const [vcc, setVcc] = useState(12);
  const [vRef, setVRef] = useState(0.5);

  const opResult = useMemo(
    () =>
      solveOpAmp({
        mode: opMode,
        r1KOhm: r1K,
        rfKOhm: rfK,
        vinPeakV: vinPeak,
        freqHz: opFreq,
        vccV: vcc,
        vRefV: vRef,
      }),
    [opMode, r1K, rfK, vinPeak, opFreq, vcc, vRef]
  );

  // 2. Logic Gate & Fire Alarm State
  const [gateType, setGateType] = useState<LogicGateType>('NAND');
  const [gateA, setGateA] = useState<0 | 1>(1);
  const [gateB, setGateB] = useState<0 | 1>(1);
  const [smoke, setSmoke] = useState<0 | 1>(0);
  const [heat, setHeat] = useState<0 | 1>(0);
  const [manualBtn, setManualBtn] = useState<0 | 1>(0);
  const [enableSwitch, setEnableSwitch] = useState<0 | 1>(1);

  const singleGateOut = evalLogicGate(gateType, gateA, gateB);
  const fireResult = useMemo(
    () => solveFireAlarm({ smoke, heat, manualBtn, enableSwitch }),
    [smoke, heat, manualBtn, enableSwitch]
  );

  // 3. Microcontroller Arduino Uno + LDR + PWM State
  const [lux, setLux] = useState(140);
  const [rFixedK, setRFixedK] = useState(10);
  const [adcThreshold, setAdcThreshold] = useState(600);
  const [inverseMode, setInverseMode] = useState(true);
  const [minPwm, setMinPwm] = useState(0);
  const [maxPwm, setMaxPwm] = useState(255);

  const mcuResult = useMemo(
    () =>
      solveMcuAutoLed({
        lux,
        rFixedKOhm: rFixedK,
        adcThreshold,
        inverseMode,
        minPwm,
        maxPwm,
      }),
    [lux, rFixedK, adcThreshold, inverseMode, minPwm, maxPwm]
  );

  // 4. 3-Phase AC State
  const [acConn, setAcConn] = useState<'Y' | 'Delta'>('Y');
  const [uPhaseSource, setUPhaseSource] = useState(220);
  const [rA, setRA] = useState(44);
  const [rB, setRB] = useState(44);
  const [rC, setRC] = useState(44);
  const [cosPhi, setCosPhi] = useState(0.85);
  const [acFreq, setAcFreq] = useState(50);

  const acResult = useMemo(
    () =>
      solveAc3Phase({
        connection: acConn,
        uPhaseSourceV: uPhaseSource,
        rA,
        rB,
        rC,
        cosPhi,
        freqHz: acFreq,
      }),
    [acConn, uPhaseSource, rA, rB, rC, cosPhi, acFreq]
  );

  // 5. Component Parameter Reader State
  const [bandCount, setBandCount] = useState<4 | 5>(4);
  const [bands, setBands] = useState<string[]>(['red', 'violet', 'orange', 'gold', 'brown']);
  const [capCode, setCapCode] = useState('104J');
  const [capFreq, setCapFreq] = useState(50);
  const [indMh, setIndMh] = useState(100);
  const [indFreq, setIndFreq] = useState(50);

  const resistorDecoded = useMemo(() => decodeResistorBands(bands, bandCount), [bands, bandCount]);
  const capDecoded = useMemo(() => decodeCapacitorCode(capCode, capFreq), [capCode, capFreq]);
  const indReactance = useMemo(() => computeInductorReactance(indMh, indFreq), [indMh, indFreq]);

  const tabs: { id: SpecializedTab; label: string; lesson: string }[] = [
    { id: 'opamp', label: 'Op-Amp (Bài 19–20)', lesson: 'Khuếch đại thuật toán' },
    { id: 'logic', label: 'Logic & Báo cháy (Bài 21–23)', lesson: 'Điện tử số' },
    { id: 'mcu', label: 'Vi điều khiển (Bài 24–26)', lesson: 'Arduino + LDR/PWM' },
    { id: 'ac3phase', label: 'Điện xoay chiều 3 pha (Bài 3)', lesson: 'Nối Y / Δ' },
    { id: 'components', label: 'Đọc linh kiện (Bài 15–16)', lesson: 'R-C-L & Bán dẫn' },
  ];

  const arduinoCode = `// Bài 26 SGK Công nghệ 12 (Kết nối tri thức)
// Mạch tự động điều chỉnh độ sáng LED theo ánh sáng môi trường
const int PIN_LDR = A0;
const int PIN_LED = 9; // Chân PWM 8-bit (~490 Hz)
const int NGUONG_ADC = ${adcThreshold};

void setup() {
  pinMode(PIN_LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int adcVal = analogRead(PIN_LDR); // Đang đo: ${mcuResult.adcValue} (${mcuResult.vA0.toFixed(2)} V)
  int pwmOut = ${
    inverseMode
      ? `adcVal >= NGUONG_ADC ? ${minPwm} : map(adcVal, 0, NGUONG_ADC, ${maxPwm}, ${minPwm})`
      : `map(adcVal, 0, 1023, ${minPwm}, ${maxPwm})`
  };
  analogWrite(PIN_LED, constrain(pwmOut, 0, 255)); // Đang xuất: ${mcuResult.pwmValue} (${mcuResult.dutyPercent.toFixed(1)}%)
  delay(50);
}`;

  return (
    <div className="space-y-6">
      {/* Header + Segmented Lab Selector */}
      <div className="flex flex-col gap-4 pb-4 border-b border-slate-200/90 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-[var(--accent-text)]">
            Phòng thí nghiệm chuyên sâu theo chuyên đề thực hành SGK Công nghệ 12
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            Mô phỏng Op-Amp, Cổng Logic, Vi điều khiển, Điện 3 pha &amp; Đọc linh kiện
          </h1>
        </div>

        <div className="flex items-center gap-1.5 p-1.5 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-x-auto shadow-xs">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeTab(t.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                activeTab === t.id
                  ? 'bg-[var(--accent)] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-[var(--accent-soft)] hover:text-[var(--accent-text)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* =========================================
          TAB 1: OP-AMP WORKBENCH (Bài 19 & 20)
         ========================================= */}
      {activeTab === 'opamp' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-8 space-y-5">
            {/* Live Op-Amp Schematic */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Sơ đồ nguyên lí mạch Op-Amp (LM741 / LM358)
                </h2>
                <span className="font-mono text-xs font-semibold text-[var(--accent-text)]">
                  {opResult.formulaText}
                </span>
              </div>

              <svg viewBox="0 0 680 230" className="w-full h-[210px] mt-2">
                {/* Feedback Resistor R_ht */}
                {(opMode === 'inverting' || opMode === 'non-inverting') && (
                  <>
                    <path d="M 210 95 L 210 42 L 295 42" fill="none" stroke="#0f172a" strokeWidth="2" />
                    <rect x="295" y="30" width="90" height="24" rx="3" fill="#fef3c7" stroke="#0f172a" strokeWidth="2" />
                    <text x="340" y="46" textAnchor="middle" fontSize="12" fontWeight="600" fill="#0f172a">
                      Rht = {rfK} kΩ
                    </text>
                    <path d="M 385 42 L 470 42 L 470 118" fill="none" stroke="#0f172a" strokeWidth="2" />
                    <circle cx="210" cy="95" r="4" fill="#0f172a" />
                    <circle cx="470" cy="118" r="4" fill="#0f172a" />
                  </>
                )}

                {opMode === 'follower' && (
                  <path d="M 275 95 L 220 95 L 220 42 L 470 42 L 470 118" fill="none" stroke="#0284c7" strokeWidth="2.2" />
                )}

                {/* Input branch to Inverting Pin (-) */}
                <line x1="60" y1="95" x2="115" y2="95" stroke="#0284c7" strokeWidth="2.2" />
                {opMode === 'inverting' || opMode === 'non-inverting' ? (
                  <>
                    <rect x="115" y="83" width="76" height="24" rx="3" fill="#e0f2fe" stroke="#0f172a" strokeWidth="2" />
                    <text x="153" y="99" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#0f172a">
                      R1 = {r1K}kΩ
                    </text>
                    <line x1="191" y1="95" x2="275" y2="95" stroke="#0f172a" strokeWidth="2" />
                  </>
                ) : (
                  <line x1="115" y1="95" x2="275" y2="95" stroke="#0f172a" strokeWidth="2" />
                )}

                {/* Non-inverting Pin (+) */}
                <line x1="170" y1="142" x2="275" y2="142" stroke="#0f172a" strokeWidth="2" />
                <text x="48" y="99" textAnchor="end" fontSize="12" fontWeight="700" fill="#0284c7">
                  {opMode === 'inverting' ? 'Uvào' : opMode === 'comparator' ? `Uref (${vRef}V)` : 'GND (0V)'}
                </text>
                <text x="160" y="146" textAnchor="end" fontSize="12" fontWeight="700" fill="#059669">
                  {opMode === 'inverting' ? 'GND (0V)' : 'Uvào'}
                </text>

                {/* Op-Amp Triangle */}
                <polygon points="275,68 275,168 395,118" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.6" />
                <text x="292" y="100" fontSize="16" fontWeight="700" fill="#dc2626">−</text>
                <text x="290" y="148" fontSize="16" fontWeight="700" fill="#059669">+</text>
                <text x="330" y="122" textAnchor="middle" fontSize="12" fontWeight="700" fill="#334155">Op-Amp</text>

                {/* Power Rails */}
                <line x1="330" y1="68" x2="330" y2="91" stroke="#dc2626" strokeWidth="1.8" strokeDasharray="3,2" />
                <text x="330" y="16" textAnchor="middle" fontSize="11" fontFamily="IBM Plex Mono, monospace" fill="#dc2626">
                  +Vcc (+{vcc}V)
                </text>
                <line x1="330" y1="145" x2="330" y2="195" stroke="#0284c7" strokeWidth="1.8" strokeDasharray="3,2" />
                <text x="330" y="212" textAnchor="middle" fontSize="11" fontFamily="IBM Plex Mono, monospace" fill="#0284c7">
                  −Vcc (−{vcc}V)
                </text>

                {/* Output */}
                <line x1="395" y1="118" x2="545" y2="118" stroke="#d97706" strokeWidth="2.6" />
                <circle cx="545" cy="118" r="5" fill="#d97706" />
                <text x="558" y="114" fontSize="12" fontWeight="700" fill="#b45309">Ura</text>
                <text x="558" y="132" fontSize="11.5" fontFamily="IBM Plex Mono, monospace" fill="#0f172a">
                  Đỉnh {opResult.actualPeakOutV.toFixed(2)} V
                </text>
              </svg>
            </div>

            {/* Live Op-Amp Oscilloscope */}
            <OscilloscopeCanvas
              title="Dao động kí 2 kênh: Tín hiệu vào u_in(t) & Tín hiệu ra u_out(t)"
              subtitle={`Độ lệch pha: ${opResult.phaseShiftDeg}° · Giới hạn bão hòa thực tế: ±${(vcc - 1.2).toFixed(1)} V`}
              timeAxisMs={opResult.samples.map((s) => s.tMs)}
              channels={[
                { label: 'Kênh 1: Uvào', color: '#38bdf8', unit: 'V', values: opResult.samples.map((s) => s.vin) },
                { label: 'Kênh 2: Ura', color: '#f59e0b', unit: 'V', values: opResult.samples.map((s) => s.vout) },
              ]}
              yMax={Math.max(vcc + 2, 10)}
              exportName="electrolab12_opamp_scope"
            />
          </div>

          <aside className="xl:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                Chế độ mạch Op-Amp
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['inverting', 'Khuếch đại đảo'],
                    ['non-inverting', 'Khuếch đại không đảo'],
                    ['follower', 'Lặp điện áp (Buffer)'],
                    ['comparator', 'Mạch so sánh'],
                  ] as const
                ).map(([m, lbl]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setOpMode(m)}
                    className={`px-3 py-2 text-xs font-medium rounded-xl border transition-colors ${
                      opMode === m
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {(opMode === 'inverting' || opMode === 'non-inverting') && (
                <>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span>Điện trở vào R1</span>
                      <span className="font-mono font-semibold tabular-nums">{r1K} kΩ</span>
                    </div>
                    <input type="range" min={1} max={50} step={1} value={r1K} onChange={(e) => setR1K(Number(e.target.value))} className="w-full accent-sky-600" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span>Điện trở hồi tiếp Rht</span>
                      <span className="font-mono font-semibold tabular-nums">{rfK} kΩ</span>
                    </div>
                    <input type="range" min={1} max={100} step={1} value={rfK} onChange={(e) => setRfK(Number(e.target.value))} className="w-full accent-sky-600" />
                  </div>
                </>
              )}

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>Biên độ sóng vào Uvào (đỉnh)</span>
                  <span className="font-mono font-semibold tabular-nums">{vinPeak.toFixed(1)} V</span>
                </div>
                <input type="range" min={0.2} max={8} step={0.1} value={vinPeak} onChange={(e) => setVinPeak(Number(e.target.value))} className="w-full accent-sky-600" />
              </div>

              {opMode === 'comparator' && (
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>Điện áp ngưỡng so sánh Uref</span>
                    <span className="font-mono font-semibold tabular-nums">{vRef.toFixed(1)} V</span>
                  </div>
                  <input type="range" min={-5} max={5} step={0.1} value={vRef} onChange={(e) => setVRef(Number(e.target.value))} className="w-full accent-sky-600" />
                </div>
              )}

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>Tần số tín hiệu f</span>
                  <span className="font-mono font-semibold tabular-nums">{opFreq} Hz</span>
                </div>
                <input type="range" min={20} max={500} step={10} value={opFreq} onChange={(e) => setOpFreq(Number(e.target.value))} className="w-full accent-sky-600" />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>Nguồn nuôi đối xứng ±Vcc</span>
                  <span className="font-mono font-semibold tabular-nums">±{vcc} V</span>
                </div>
                <input type="range" min={5} max={18} step={1} value={vcc} onChange={(e) => setVcc(Number(e.target.value))} className="w-full accent-sky-600" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800 font-mono text-xs tabular-nums">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                <div className="text-slate-500 font-sans">Độ lợi lí thuyết Au</div>
                <div className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                  {opMode === 'comparator' ? '∞ (So sánh)' : opResult.theoreticalGain.toFixed(2)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                <div className="text-slate-500 font-sans">Ura đỉnh thực tế</div>
                <div className="text-base font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                  {opResult.actualPeakOutV.toFixed(2)} V
                </div>
              </div>
            </div>

            {opResult.isSaturated && opMode !== 'comparator' ? (
              <div className="p-3 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Phát hiện xén đỉnh (Bão hòa nguồn)</div>
                  <p className="mt-0.5">
                    Ura lí thuyết = {opResult.unclippedPeakOutV.toFixed(1)} V vượt ngưỡng ±{(vcc - 1.2).toFixed(1)} V. Giảm Rht, giảm Uvào hoặc tăng ±Vcc để sóng không bị méo.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Hoạt động ổn định</div>
                  <p className="mt-0.5">
                    {opMode === 'inverting'
                      ? 'Sóng ra đảo pha 180° và tỉ lệ chính xác theo -Rht/R1.'
                      : 'Ngõ ra không bị bão hòa nguồn.'}
                  </p>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* =========================================
          TAB 2: DIGITAL LOGIC & FIRE ALARM (Bài 21–23)
         ========================================= */}
      {activeTab === 'logic' && (
        <div className="space-y-6">
          {/* Part A: Bài 23 Practical Fire Alarm System */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div className="xl:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    Bài 23 Thực hành: Mạch báo cháy dùng cổng logic OR &amp; AND
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Hàm logic chuẩn: <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{fireResult.expression}</span>
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    fireResult.alarmOut ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {fireResult.alarmOut ? <BellRing className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                  {fireResult.alarmOut ? 'CÒI & LED ĐANG BÁO CHÁY (Y = 1)' : 'TRẠNG THÁI AN TOÀN (Y = 0)'}
                </span>
              </div>

              {/* Interactive Input Controls */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { key: 'S1', label: 'Cảm biến khói', val: smoke, toggle: () => setSmoke(smoke ? 0 : 1) },
                  { key: 'S2', label: 'Cảm biến nhiệt', val: heat, toggle: () => setHeat(heat ? 0 : 1) },
                  { key: 'B', label: 'Nút ấn khẩn', val: manualBtn, toggle: () => setManualBtn(manualBtn ? 0 : 1) },
                  { key: 'E', label: 'Khóa cho phép', val: enableSwitch, toggle: () => setEnableSwitch(enableSwitch ? 0 : 1) },
                ].map((inp) => (
                  <button
                    key={inp.key}
                    type="button"
                    onClick={inp.toggle}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      inp.val
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-xs font-bold">
                      <span>{inp.key}</span>
                      <span className={inp.val ? 'text-[var(--accent-text)]' : 'text-slate-400'}>
                        Mức {inp.val}
                      </span>
                    </div>
                    <div className="text-xs font-medium mt-1">{inp.label}</div>
                  </button>
                ))}
              </div>

              {/* Live SVG Logic Diagram */}
              <svg viewBox="0 0 640 220" className="w-full h-[210px] rounded-lg bg-slate-950">
                {/* Input lines */}
                <line x1="70" y1="45" x2="215" y2="45" stroke={smoke ? '#38bdf8' : '#475569'} strokeWidth="3" />
                <line x1="70" y1="85" x2="215" y2="85" stroke={heat ? '#38bdf8' : '#475569'} strokeWidth="3" />
                <line x1="70" y1="125" x2="215" y2="125" stroke={manualBtn ? '#38bdf8' : '#475569'} strokeWidth="3" />
                <line x1="70" y1="175" x2="380" y2="175" stroke={enableSwitch ? '#10b981' : '#475569'} strokeWidth="3" />

                {/* Labels */}
                <text x="16" y="49" fill="#e2e8f0" fontSize="12" fontFamily="IBM Plex Mono">S1={smoke}</text>
                <text x="16" y="89" fill="#e2e8f0" fontSize="12" fontFamily="IBM Plex Mono">S2={heat}</text>
                <text x="16" y="129" fill="#e2e8f0" fontSize="12" fontFamily="IBM Plex Mono">B ={manualBtn}</text>
                <text x="16" y="179" fill="#e2e8f0" fontSize="12" fontFamily="IBM Plex Mono">E ={enableSwitch}</text>

                {/* OR Gate (74HC32) */}
                <path
                  d="M 210 30 Q 230 85 210 140 L 265 140 Q 305 140 322 85 Q 305 30 265 30 Z"
                  fill="#1e293b"
                  stroke={fireResult.sensorOrOut ? '#38bdf8' : '#94a3b8'}
                  strokeWidth="2.5"
                />
                <text x="262" y="89" textAnchor="middle" fill="#f8fafc" fontSize="13" fontWeight="700">OR</text>

                {/* Wire OR -> AND */}
                <path
                  d="M 322 85 L 355 85 L 355 125 L 380 125"
                  fill="none"
                  stroke={fireResult.sensorOrOut ? '#38bdf8' : '#475569'}
                  strokeWidth="3"
                />
                <text x="336" y="75" fill="#94a3b8" fontSize="11" fontFamily="IBM Plex Mono">
                  Q={fireResult.sensorOrOut}
                </text>

                {/* AND Gate (74HC08) */}
                <path
                  d="M 380 105 L 430 105 A 45 45 0 0 1 430 195 L 380 195 Z"
                  fill="#1e293b"
                  stroke={fireResult.alarmOut ? '#f43f5e' : '#94a3b8'}
                  strokeWidth="2.5"
                />
                <text x="420" y="155" textAnchor="middle" fill="#f8fafc" fontSize="13" fontWeight="700">AND</text>

                {/* Output to Alarm */}
                <line x1="475" y1="150" x2="540" y2="150" stroke={fireResult.alarmOut ? '#f43f5e' : '#475569'} strokeWidth="3.5" />
                <circle
                  cx="575"
                  cy="150"
                  r="30"
                  fill={fireResult.alarmOut ? '#e11d48' : '#1e293b'}
                  stroke={fireResult.alarmOut ? '#fda4af' : '#64748b'}
                  strokeWidth="3"
                />
                <text x="575" y="155" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700">
                  Y={fireResult.alarmOut}
                </text>
              </svg>

              <div
                className={`p-3 rounded-lg border text-xs font-medium flex items-center gap-2 ${
                  fireResult.alarmOut
                    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Flame className="w-4 h-4 shrink-0" />
                {fireResult.statusText}
              </div>
            </div>

            {/* Right: Single Logic Gate Explorer + Full 16-row Truth Table */}
            <div className="xl:col-span-5 space-y-5">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Thử nghiệm nhanh cổng logic cơ bản (Bài 21)
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {(['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'XNOR'] as LogicGateType[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGateType(g)}
                      className={`px-2.5 py-1.5 text-xs font-mono font-semibold rounded-lg border transition-colors ${
                        gateType === g
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-[var(--accent-soft)]'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setGateA(gateA ? 0 : 1)}
                      className={`px-3 py-1.5 rounded-lg font-mono text-xs font-semibold border transition-colors ${
                        gateA ? 'bg-[var(--accent)] text-white border-[var(--accent)]' : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      A = {gateA}
                    </button>
                    {gateType !== 'NOT' && (
                      <button
                        type="button"
                        onClick={() => setGateB(gateB ? 0 : 1)}
                        className={`px-3 py-1.5 rounded-lg font-mono text-xs font-semibold border transition-colors ${
                          gateB ? 'bg-[var(--accent)] text-white border-[var(--accent)]' : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        B = {gateB}
                      </button>
                    )}
                  </div>
                  <div className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                    Ngõ ra Y = <span className={singleGateOut ? 'text-emerald-600' : 'text-slate-500'}>{singleGateOut}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-900 dark:text-white">
                  Bảng chân lí mạch báo cháy (16 trạng thái — dòng đang chạy được tô sáng)
                </div>
                <div className="max-h-72 overflow-y-auto">
                  <table className="w-full text-xs font-mono tabular-nums text-center">
                    <thead className="bg-slate-50 dark:bg-slate-800 sticky top-0 text-slate-600 dark:text-slate-300">
                      <tr>
                        <th className="py-2 px-2">E</th>
                        <th className="py-2 px-2">S1</th>
                        <th className="py-2 px-2">S2</th>
                        <th className="py-2 px-2">B</th>
                        <th className="py-2 px-2">Y (Báo cháy)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {fireResult.truthTable.map((row, idx) => (
                        <tr
                          key={idx}
                          className={
                            row.isCurrent
                              ? 'bg-[var(--accent-soft)] font-bold text-[var(--accent-text)]'
                              : 'text-slate-700 dark:text-slate-300'
                          }
                        >
                          <td className="py-1.5">{row.enableSwitch}</td>
                          <td className="py-1.5">{row.smoke}</td>
                          <td className="py-1.5">{row.heat}</td>
                          <td className="py-1.5">{row.manualBtn}</td>
                          <td className={`py-1.5 font-semibold ${row.alarmOut ? 'text-rose-600 dark:text-rose-400' : ''}`}>
                            {row.alarmOut}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================
          TAB 3: MICROCONTROLLER ARDUINO + LDR + PWM (Bài 24–26)
         ========================================= */}
      {activeTab === 'mcu' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-7 space-y-5">
            {/* Interactive Hardware Visual */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-sky-600" />
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Bài 26: Bo mạch Arduino Uno (ATmega328P) — Điều khiển LED tự động theo LDR
                  </h2>
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  ADC 10-bit: {mcuResult.adcValue}/1023 · PWM: {mcuResult.pwmValue}/255
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                {/* Ambient Light Sensor Box */}
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-center space-y-2">
                  <Sun
                    className="w-10 h-10 mx-auto transition-colors"
                    style={{
                      color: lux > 500 ? '#eab308' : lux > 200 ? '#f59e0b' : '#64748b',
                    }}
                  />
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">Cảm biến quang trở LDR</div>
                  <div className="font-mono text-sm font-bold text-sky-700 dark:text-sky-300 tabular-nums">
                    {lux} lux
                  </div>
                  <div className="font-mono text-xs text-slate-500 tabular-nums">
                    R_LDR = {(mcuResult.rLdrOhm / 1000).toFixed(2)} kΩ
                  </div>
                </div>

                {/* Arduino Uno Core */}
                <div className="hero-surface p-4 rounded-xl border border-white/15 text-white text-center space-y-2 shadow-sm">
                  <div className="text-xs font-mono text-amber-200">ARDUINO UNO R3</div>
                  <div className="text-sm font-bold">ATmega328P · 16 MHz</div>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono pt-1">
                    <div className="bg-white/15 rounded px-2 py-1">A0: {mcuResult.vA0.toFixed(2)}V</div>
                    <div className="bg-white/15 rounded px-2 py-1">D9~: {mcuResult.dutyPercent.toFixed(0)}%</div>
                  </div>
                </div>

                {/* LED Output Preview */}
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-center space-y-2">
                  <div
                    className="w-12 h-12 rounded-full mx-auto border-2 border-slate-300 dark:border-slate-600 transition-all"
                    style={{
                      backgroundColor: `rgba(250, 204, 21, ${0.15 + (mcuResult.dutyPercent / 100) * 0.85})`,
                      boxShadow:
                        mcuResult.dutyPercent > 5
                          ? `0 0 ${Math.round(mcuResult.dutyPercent * 0.35)}px rgba(250, 204, 21, 0.85)`
                          : 'none',
                    }}
                  />
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">Đèn LED đầu ra (Chân 9~)</div>
                  <div className="font-mono text-sm font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                    Độ sáng {mcuResult.dutyPercent.toFixed(1)}%
                  </div>
                  <div className="font-mono text-xs text-slate-500 tabular-nums">
                    I_tb ≈ {mcuResult.ledCurrentMa.toFixed(2)} mA
                  </div>
                </div>
              </div>
            </div>

            {/* PWM Oscilloscope */}
            <OscilloscopeCanvas
              title="Dạng sóng xung PWM tại chân D9 (Tần số ~490 Hz, V_high = 5.0 V)"
              subtitle={`Duty Cycle = ${mcuResult.dutyPercent.toFixed(1)}% (analogWrite(9, ${mcuResult.pwmValue}))`}
              timeAxisMs={mcuResult.pwmSamples.map((s) => s.tMs)}
              channels={[
                { label: 'Xung PWM (D9)', color: '#22d3ee', unit: 'V', values: mcuResult.pwmSamples.map((s) => s.vOut) },
              ]}
              yMax={6}
              yMin={-0.5}
              exportName="electrolab12_mcu_pwm"
              animateScroll={false}
            />
          </div>

          {/* Right: Sliders + Live Synchronized Arduino Sketch */}
          <aside className="xl:col-span-5 space-y-5">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Điều khiển môi trường &amp; tham số chương trình
              </h3>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>Ánh sáng môi trường (Lux)</span>
                  <span className="font-mono font-semibold tabular-nums">{lux} lux</span>
                </div>
                <input type="range" min={10} max={1000} step={10} value={lux} onChange={(e) => setLux(Number(e.target.value))} className="w-full accent-sky-600" />
                <div className="flex justify-between text-[11px] text-slate-400 mt-0.5">
                  <span>Tối (10 lux)</span>
                  <span>Phòng học (300 lux)</span>
                  <span>Nắng gắt (1000 lux)</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>Điện trở phân áp R cố định</span>
                  <span className="font-mono font-semibold tabular-nums">{rFixedK} kΩ</span>
                </div>
                <input type="range" min={1} max={47} step={1} value={rFixedK} onChange={(e) => setRFixedK(Number(e.target.value))} className="w-full accent-sky-600" />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>Ngưỡng ADC bật/tăng sáng LED</span>
                  <span className="font-mono font-semibold tabular-nums">{adcThreshold} / 1023</span>
                </div>
                <input type="range" min={100} max={950} step={10} value={adcThreshold} onChange={(e) => setAdcThreshold(Number(e.target.value))} className="w-full accent-sky-600" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">PWM tối thiểu</label>
                  <input type="number" min={0} max={255} value={minPwm} onChange={(e) => setMinPwm(Math.max(0, Math.min(255, Number(e.target.value) || 0)))} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-xs" />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">PWM tối đa</label>
                  <input type="number" min={0} max={255} value={maxPwm} onChange={(e) => setMaxPwm(Math.max(0, Math.min(255, Number(e.target.value) || 255)))} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-xs" />
                </div>
              </div>

              <button
                type="button"
                onClick={() => setInverseMode((v) => !v)}
                className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Chế độ điều khiển: {inverseMode ? 'Tỉ lệ nghịch (Trời tối → LED sáng — Chuẩn Bài 26)' : 'Tỉ lệ thuận (Trời sáng → LED sáng)'}
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-800 text-xs font-semibold text-slate-300">
                Mã nguồn Arduino C++ đồng bộ theo tham số thực nghiệm
              </div>
              <pre className="p-4 text-xs font-mono overflow-x-auto leading-relaxed text-sky-200">
                {arduinoCode}
              </pre>
            </div>
          </aside>
        </div>
      )}

      {/* =========================================
          TAB 4: 3-PHASE AC WORKBENCH (Bài 3)
         ========================================= */}
      {activeTab === 'ac3phase' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-8 space-y-5">
            <OscilloscopeCanvas
              title={`Đồ thị điện áp xoay chiều 3 pha (${acConn === 'Y' ? 'Nối Hình Sao Y' : 'Nối Tam Giác Δ'})`}
              subtitle={`f = ${acFreq} Hz · Ud = ${acResult.uLineV.toFixed(1)} V · Up tải = ${acResult.uPhaseLoadV.toFixed(1)} V`}
              timeAxisMs={acResult.samples.map((s) => s.tMs)}
              channels={[
                { label: 'Pha A (0°)', color: '#f59e0b', unit: 'V', values: acResult.samples.map((s) => s.uA) },
                { label: 'Pha B (-120°)', color: '#10b981', unit: 'V', values: acResult.samples.map((s) => s.uB) },
                { label: 'Pha C (+120°)', color: '#ef4444', unit: 'V', values: acResult.samples.map((s) => s.uC) },
              ]}
              yMax={Math.ceil(acResult.uPhaseLoadV * Math.SQRT2 * 1.15)}
              exportName="electrolab12_ac3phase"
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <div className="text-xs font-sans text-slate-500">Điện áp dây Ud</div>
                <div className="text-xl font-bold text-slate-900 dark:text-white mt-1">{acResult.uLineV.toFixed(1)} V</div>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <div className="text-xs font-sans text-slate-500">Dòng dây Id (Pha A)</div>
                <div className="text-xl font-bold text-sky-700 dark:text-sky-300 mt-1">{acResult.iLineA.toFixed(2)} A</div>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <div className="text-xs font-sans text-slate-500">Dòng trung tính IN</div>
                <div className={`text-xl font-bold mt-1 ${acResult.iNeutralA > 0.2 ? 'text-amber-600' : 'text-emerald-600'}`}>
                  {acConn === 'Y' ? `${acResult.iNeutralA.toFixed(2)} A` : 'Không có N'}
                </div>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <div className="text-xs font-sans text-slate-500">Công suất tác dụng P</div>
                <div className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                  {(acResult.activePowerW / 1000).toFixed(2)} kW
                </div>
              </div>
            </div>
          </div>

          <aside className="xl:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Zap className="w-4 h-4 text-[var(--accent-text)]" /> Thông số nguồn &amp; tải 3 pha
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAcConn('Y')}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                  acConn === 'Y' ? 'border-[var(--accent)] bg-[var(--accent)] text-white shadow-xs' : 'border-slate-200 dark:border-slate-700 hover:bg-[var(--accent-soft)]'
                }`}
              >
                Nối Hình Sao (Y)
              </button>
              <button
                type="button"
                onClick={() => setAcConn('Delta')}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                  acConn === 'Delta' ? 'border-[var(--accent)] bg-[var(--accent)] text-white shadow-xs' : 'border-slate-200 dark:border-slate-700 hover:bg-[var(--accent-soft)]'
                }`}
              >
                Nối Tam Giác (Δ)
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>Điện áp pha nguồn Up</span>
                  <span className="font-mono font-semibold tabular-nums">{uPhaseSource} V</span>
                </div>
                <input type="range" min={110} max={240} step={10} value={uPhaseSource} onChange={(e) => setUPhaseSource(Number(e.target.value))} className="w-full accent-sky-600" />
              </div>

              {[
                { label: 'Tổng trở tải Pha A (RA)', val: rA, set: setRA },
                { label: 'Tổng trở tải Pha B (RB)', val: rB, set: setRB },
                { label: 'Tổng trở tải Pha C (RC)', val: rC, set: setRC },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span>{item.label}</span>
                    <span className="font-mono font-semibold tabular-nums">{item.val} Ω</span>
                  </div>
                  <input type="range" min={10} max={200} step={2} value={item.val} onChange={(e) => item.set(Number(e.target.value))} className="w-full accent-sky-600" />
                </div>
              ))}

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>Hệ số công suất cosφ</span>
                  <span className="font-mono font-semibold tabular-nums">{cosPhi.toFixed(2)}</span>
                </div>
                <input type="range" min={0.5} max={1} step={0.05} value={cosPhi} onChange={(e) => setCosPhi(Number(e.target.value))} className="w-full accent-sky-600" />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>Tần số lưới f</span>
                  <span className="font-mono font-semibold tabular-nums">{acFreq} Hz</span>
                </div>
                <input type="range" min={50} max={60} step={10} value={acFreq} onChange={(e) => setAcFreq(Number(e.target.value))} className="w-full accent-sky-600" />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs space-y-1.5 font-mono tabular-nums">
              <div className="flex justify-between">
                <span className="font-sans text-slate-500">I_pA / I_pB / I_pC:</span>
                <span>{acResult.iPhaseA.toFixed(2)} / {acResult.iPhaseB.toFixed(2)} / {acResult.iPhaseC.toFixed(2)} A</span>
              </div>
              <div className="flex justify-between">
                <span className="font-sans text-slate-500">Công suất biểu kiến S:</span>
                <span>{(acResult.apparentPowerVA / 1000).toFixed(2)} kVA</span>
              </div>
              <div className="flex justify-between">
                <span className="font-sans text-slate-500">Công suất phản kháng Q:</span>
                <span>{(acResult.reactivePowerVar / 1000).toFixed(2)} kVAr</span>
              </div>
            </div>

            {!acResult.isBalanced && acConn === 'Y' && (
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200">
                Tải 3 pha đang không đối xứng → xuất hiện dòng điện trên dây trung tính IN = {acResult.iNeutralA.toFixed(2)} A.
              </div>
            )}
          </aside>
        </div>
      )}

      {/* =========================================
          TAB 5: COMPONENT PARAMETER READER (Bài 15–16)
         ========================================= */}
      {activeTab === 'components' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Resistor Color Code Decoder */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Gauge className="w-4 h-4 text-[var(--accent-text)]" />
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Đọc vòng màu điện trở (IEC 60062)
                  </h2>
                </div>
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
                  <button
                    type="button"
                    onClick={() => setBandCount(4)}
                    className={`px-2.5 py-1 rounded-md font-medium ${bandCount === 4 ? 'bg-[var(--accent)] text-white shadow-sm' : ''}`}
                  >
                    4 vòng
                  </button>
                  <button
                    type="button"
                    onClick={() => setBandCount(5)}
                    className={`px-2.5 py-1 rounded-md font-medium ${bandCount === 5 ? 'bg-[var(--accent)] text-white shadow-sm' : ''}`}
                  >
                    5 vòng
                  </button>
                </div>
              </div>

              {/* Resistor SVG */}
              <svg viewBox="0 0 420 110" className="w-full h-28 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                <line x1="20" y1="55" x2="95" y2="55" stroke="#64748b" strokeWidth="6" />
                <line x1="325" y1="55" x2="400" y2="55" stroke="#64748b" strokeWidth="6" />
                <rect x="95" y="25" width="230" height="60" rx="18" fill="#e7d3b0" stroke="#92400e" strokeWidth="2" />
                {(bandCount === 4 ? [0, 1, 2, 3] : [0, 1, 2, 3, 4]).map((idx) => {
                  const colorSpec = RESISTOR_COLORS.find((c) => c.id === bands[idx]) ?? RESISTOR_COLORS[0];
                  const xPositions = bandCount === 4 ? [130, 175, 220, 285] : [122, 160, 198, 236, 290];
                  return (
                    <rect
                      key={idx}
                      x={xPositions[idx]}
                      y={26}
                      width={16}
                      height={58}
                      fill={colorSpec.hex}
                      stroke="rgba(15,23,42,0.25)"
                    />
                  );
                })}
              </svg>

              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs text-slate-500">Giá trị đọc được</div>
                  <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {resistorDecoded.formatted} ± {resistorDecoded.tolerancePct}%
                  </div>
                </div>
                <div className="text-right font-mono text-xs text-slate-500 tabular-nums">
                  <div>Min: {formatResistance(resistorDecoded.minOhms)}</div>
                  <div>Max: {formatResistance(resistorDecoded.maxOhms)}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(bandCount === 4
                  ? ['Vòng 1 (Số 1)', 'Vòng 2 (Số 2)', 'Vòng 3 (Hệ số)', 'Vòng 4 (Sai số)']
                  : ['Vòng 1 (Số 1)', 'Vòng 2 (Số 2)', 'Vòng 3 (Số 3)', 'Vòng 4 (Hệ số)', 'Vòng 5 (Sai số)']
                ).map((lbl, idx) => {
                  const isDigit = idx < (bandCount === 4 ? 2 : 3);
                  const isMult = idx === (bandCount === 4 ? 2 : 3);
                  const options = RESISTOR_COLORS.filter((c) =>
                    isDigit ? c.digit !== null : isMult ? c.multiplier !== null : c.tolerance !== null
                  );
                  return (
                    <div key={lbl}>
                      <label className="block text-[11px] text-slate-500 mb-1">{lbl}</label>
                      <select
                        value={bands[idx]}
                        onChange={(e) => {
                          const next = [...bands];
                          next[idx] = e.target.value;
                          setBands(next);
                        }}
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                      >
                        {options.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Capacitor & Inductor Reader */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5 shadow-xs">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <Radio className="w-4 h-4 text-[var(--accent-text)]" /> Đọc mã tụ điện (3 chữ số EIA) &amp; tính dung kháng Xc
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Mã trên thân tụ (vd: 104, 473J, 222K)</label>
                    <input
                      type="text"
                      value={capCode}
                      onChange={(e) => setCapCode(e.target.value.toUpperCase().slice(0, 5))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Tần số f (Hz)</label>
                    <input
                      type="number"
                      min={1}
                      value={capFreq}
                      onChange={(e) => setCapFreq(Math.max(1, Number(e.target.value) || 50))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-sm"
                    />
                  </div>
                </div>
                {capDecoded.valid ? (
                  <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 font-mono text-xs space-y-1 tabular-nums">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      C = {capDecoded.nF >= 1000 ? `${capDecoded.uF} µF` : capDecoded.nF >= 1 ? `${capDecoded.nF} nF` : `${capDecoded.pF} pF`} ({capDecoded.toleranceText})
                    </div>
                    <div className="text-slate-600 dark:text-slate-300">
                      Quy đổi: {capDecoded.pF.toLocaleString('vi-VN')} pF = {capDecoded.nF} nF = {capDecoded.uF} µF
                    </div>
                    <div className="text-sky-700 dark:text-sky-300">
                      Dung kháng Xc ở {capFreq} Hz = {formatResistance(capDecoded.reactanceOhm)}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-rose-600">Nhập mã gồm 3 chữ số (vd: 104, 223, 472J).</p>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Tính cảm kháng cuộn cảm (XL = 2πfL)
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Độ tự cảm L (mH)</label>
                    <input
                      type="number"
                      min={0.1}
                      step={10}
                      value={indMh}
                      onChange={(e) => setIndMh(Math.max(0.1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Tần số f (Hz)</label>
                    <input
                      type="number"
                      min={1}
                      value={indFreq}
                      onChange={(e) => setIndFreq(Math.max(1, Number(e.target.value) || 50))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-sm"
                    />
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 font-mono text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                  XL = {formatResistance(indReactance)}
                </div>
              </div>
            </div>
          </div>

          {/* Semiconductor & IC Reference Table */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Tra cứu nhanh thông số Diode, Transistor, Op-Amp, IC số và Vi điều khiển (SGK Công nghệ 12)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Mã linh kiện</th>
                    <th className="py-3 px-4 font-semibold">Nhóm</th>
                    <th className="py-3 px-4 font-semibold">Sơ đồ chân</th>
                    <th className="py-3 px-4 font-semibold">Thông số kĩ thuật tiêu chuẩn</th>
                    <th className="py-3 px-4 font-semibold">Ứng dụng trong SGK 12</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200">
                  {SEMICONDUCTOR_CATALOG.map((item) => (
                    <tr key={item.code} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap">{item.code}</td>
                      <td className="py-3 px-4 whitespace-nowrap">{item.category}</td>
                      <td className="py-3 px-4">{item.pins}</td>
                      <td className="py-3 px-4 font-mono">{item.keySpecs}</td>
                      <td className="py-3 px-4">{item.application12}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
