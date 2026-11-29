import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Play, Power, RefreshCw, Trophy } from 'lucide-react';
import { decodeResistorBands, formatResistance, RESISTOR_COLORS } from '../../engine/specializedSolvers';
import { SimTelemetrySnapshot } from '../../types/electrolab';
import { exportSvgToPng } from '../../utils/exporters';

interface OhmResistorLabProps {
  powerOn: boolean;
  onTogglePower: () => void;
  showFormula: boolean;
  showGraph: boolean;
  onTelemetry: (t: SimTelemetrySnapshot) => void;
  onTrialEvent: (faultDetected?: boolean) => void;
  registerExportRef?: (fn: () => void) => void;
}

interface GameQuestion {
  bands: [string, string, string, string];
  expectedOhms: number;
  tolerancePct: number;
  choices: string[];
  correctIdx: number;
  explain: string;
}

function generateResistorQuestion(): GameQuestion {
  const digits = RESISTOR_COLORS.filter((c) => c.digit !== null && c.digit > 0);
  const allDigits = RESISTOR_COLORS.filter((c) => c.digit !== null);
  const mults = RESISTOR_COLORS.filter((c) => c.multiplier !== null && c.multiplier >= 1 && c.multiplier <= 10000);
  const tols = RESISTOR_COLORS.filter((c) => c.id === 'gold' || c.id === 'silver' || c.id === 'brown');

  const b1 = digits[Math.floor(Math.random() * digits.length)];
  const b2 = allDigits[Math.floor(Math.random() * allDigits.length)];
  const b3 = mults[Math.floor(Math.random() * mults.length)];
  const b4 = tols[Math.floor(Math.random() * tols.length)];

  const decoded = decodeResistorBands([b1.id, b2.id, b3.id, b4.id], 4);
  const correctLabel = `${decoded.formatted} ± ${decoded.tolerancePct}%`;

  const distractors = new Set<string>([correctLabel]);
  const factors = [0.1, 10, 0.5, 2, 100];
  while (distractors.size < 4) {
    const f = factors[Math.floor(Math.random() * factors.length)];
    const val = Math.max(1, decoded.ohms * f);
    distractors.add(`${formatResistance(val)} ± ${decoded.tolerancePct}%`);
  }
  const choices = Array.from(distractors).sort(() => Math.random() - 0.5);
  return {
    bands: [b1.id, b2.id, b3.id, b4.id],
    expectedOhms: decoded.ohms,
    tolerancePct: decoded.tolerancePct,
    choices,
    correctIdx: choices.indexOf(correctLabel),
    explain: `${b1.name}(${b1.digit}) – ${b2.name}(${b2.digit}) × ${b3.name}(×${b3.multiplier}) = ${decoded.formatted}, sai số ${b4.name} (±${decoded.tolerancePct}%).`,
  };
}

export const OhmResistorLab: React.FC<OhmResistorLabProps> = ({
  powerOn,
  onTogglePower,
  showFormula,
  showGraph,
  onTelemetry,
  onTrialEvent,
  registerExportRef,
}) => {
  const [voltage, setVoltage] = useState(9);
  const [resistance, setResistance] = useState(450);
  const [ratedPowerW, setRatedPowerW] = useState(0.25);
  const [bandCount, setBandCount] = useState<4 | 5>(4);
  const [bands, setBands] = useState<string[]>(['yellow', 'green', 'brown', 'gold', 'brown']);
  const [subMode, setSubMode] = useState<'ohm' | 'decoder' | 'game'>('ohm');

  // Game state
  const [gameQ, setGameQ] = useState<GameQuestion>(() => generateResistorQuestion());
  const [gameChoice, setGameChoice] = useState<number | null>(null);
  const [gameScore, setGameScore] = useState(0);
  const [gameTotal, setGameTotal] = useState(0);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const currentA = powerOn ? voltage / Math.max(1, resistance) : 0;
  const currentMa = currentA * 1000;
  const powerW = powerOn ? voltage * currentA : 0;
  const isOverPower = powerOn && powerW > ratedPowerW;

  const decoded = useMemo(() => decodeResistorBands(bands, bandCount), [bands, bandCount]);

  useEffect(() => {
    registerExportRef?.(() => {
      if (svgRef.current) {
        exportSvgToPng(svgRef.current, `ELECTROLAB12_DinhLuatOhm_${Date.now()}.png`, '#ffffff');
      }
    });
  }, [registerExportRef]);

  useEffect(() => {
    const faults: SimTelemetrySnapshot['faults'] = [];
    if (!powerOn) {
      faults.push({ severity: 'info', message: 'Công tắc nguồn đang MỞ nên dòng điện I = 0 mA.' });
    }
    if (isOverPower) {
      faults.push({
        severity: 'error',
        message: `Quá công suất điện trở: P = ${(powerW * 1000).toFixed(1)} mW vượt định mức ${(ratedPowerW * 1000).toFixed(0)} mW.`,
      });
    }
    onTelemetry({
      simId: 1,
      simTitle: 'Định luật Ohm và vòng màu điện trở',
      lessonRef: 'SGK Công nghệ 12 – Bài 15',
      powerOn,
      components: ['Nguồn DC', 'Công tắc K', `Điện trở R=${resistance}Ω (${ratedPowerW}W)`, 'Ampe kế', 'Vôn kế'],
      parameters: {
        'Điện áp U (V)': voltage,
        'Điện trở R (Ω)': resistance,
        'Công suất định mức R (W)': ratedPowerW,
        'Điện trở vòng màu đang chọn': `${decoded.formatted} ±${decoded.tolerancePct}%`,
      },
      measurements: [
        { label: 'Điện áp Vôn kế (U)', value: powerOn ? voltage.toFixed(2) : '0.00', unit: 'V' },
        { label: 'Dòng điện Ampe kế (I)', value: currentMa.toFixed(2), unit: 'mA' },
        { label: 'Công suất tiêu thụ (P)', value: (powerW * 1000).toFixed(1), unit: 'mW' },
      ],
      faults,
    });
  }, [voltage, resistance, ratedPowerW, powerOn, currentMa, powerW, isOverPower, decoded, onTelemetry]);

  const uiPoints = useMemo(() => {
    const pts: { u: number; iMa: number }[] = [];
    for (let u = 0; u <= 24; u += 2) {
      pts.push({ u, iMa: (u / Math.max(1, resistance)) * 1000 });
    }
    return pts;
  }, [resistance]);

  const maxIMaPlot = Math.max(50, Math.ceil((24 / Math.max(1, resistance)) * 1000 * 1.1));

  return (
    <div className="space-y-5">
      {/* Sub-mode switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          {(
            [
              ['ohm', 'Mạch Định luật Ohm'],
              ['decoder', 'Đọc vòng màu 4 & 5 vòng'],
              ['game', 'Trò chơi đọc điện trở'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubMode(id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                subMode === id
                  ? 'bg-[var(--accent)] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setResistance(Math.round(Math.max(10, Math.min(10000, decoded.ohms))));
            setSubMode('ohm');
            onTrialEvent(false);
          }}
          className="text-xs font-semibold text-[var(--accent-text)] hover:underline whitespace-nowrap"
        >
          Nạp R vòng màu ({decoded.formatted}) vào mạch Ohm
        </button>
      </div>

      {subMode === 'ohm' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Interactive Circuit Diagram */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  Sơ đồ mạch khảo sát Định luật Ohm (Nguồn DC – Công tắc K – Ampe kế – Điện trở – Vôn kế)
                </span>
                <span className={`font-semibold ${isOverPower ? 'text-rose-600' : powerOn ? 'text-emerald-600' : 'text-slate-500'}`}>
                  {isOverPower ? 'Quá công suất!' : powerOn ? 'Đang chạy' : 'Đang ngắt'}
                </span>
              </div>

              <svg ref={svgRef} viewBox="0 0 640 270" className="w-full h-[250px] bg-slate-50 dark:bg-slate-900/60 rounded-lg">
                {/* Main loop wires */}
                <path
                  d="M 100 105 L 100 50 L 210 50 M 280 50 L 385 50 M 445 50 L 540 50 L 540 135 M 540 135 L 540 215 L 100 215 L 100 165"
                  fill="none"
                  stroke={powerOn ? (isOverPower ? '#e11d48' : '#0284c7') : '#94a3b8'}
                  strokeWidth="3"
                />
                {/* Moving electrons/current pulses when power is ON */}
                {powerOn && currentMa > 0.2 && (
                  <circle r="4.5" fill={isOverPower ? '#f43f5e' : '#f59e0b'}>
                    <animateMotion
                      dur={`${Math.max(0.5, Math.min(4, 25 / Math.max(1, currentMa))).toFixed(2)}s`}
                      repeatCount="indefinite"
                      path="M 100 105 L 100 50 L 540 50 L 540 215 L 100 215 L 100 165"
                    />
                  </circle>
                )}

                {/* DC Source */}
                <circle cx="100" cy="135" r="30" fill="#ffffff" stroke="#0f172a" strokeWidth="2.5" />
                <text x="100" y="128" textAnchor="middle" fontSize="13" fontWeight="700" fill="#dc2626">+</text>
                <text x="100" y="152" textAnchor="middle" fontSize="13" fontWeight="700" fill="#334155">−</text>
                <text x="48" y="139" textAnchor="middle" fontSize="12" fontFamily="IBM Plex Mono" fontWeight="700" fill="#0f172a">
                  {voltage}V
                </text>

                {/* Interactive Switch K */}
                <g onClick={onTogglePower} className="cursor-pointer">
                  <rect x="200" y="25" width="90" height="44" rx="6" fill="transparent" />
                  <circle cx="212" cy="50" r="4.5" fill="#0f172a" />
                  <circle cx="278" cy="50" r="4.5" fill="#0f172a" />
                  <line
                    x1="212"
                    y1="50"
                    x2="275"
                    y2={powerOn ? 50 : 28}
                    stroke={powerOn ? '#059669' : '#dc2626'}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <text x="245" y="20" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#334155">
                    Công tắc K ({powerOn ? 'Đóng' : 'Mở'})
                  </text>
                </g>

                {/* Ammeter in series */}
                <circle cx="415" cy="50" r="24" fill="#eff6ff" stroke="#0284c7" strokeWidth="2.5" />
                <text x="415" y="48" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0369a1">A</text>
                <text x="415" y="63" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono" fill="#0f172a">
                  {currentMa.toFixed(1)}mA
                </text>

                {/* Resistor on right vertical branch */}
                <rect
                  x="522"
                  y="95"
                  width="36"
                  height="80"
                  rx="6"
                  fill={isOverPower ? '#fecdd3' : '#fef3c7'}
                  stroke={isOverPower ? '#e11d48' : '#92400e'}
                  strokeWidth="2.5"
                />
                <text x="580" y="132" fontSize="12" fontWeight="700" fill="#0f172a">R</text>
                <text x="580" y="148" fontSize="11" fontFamily="IBM Plex Mono" fill="#334155">
                  {formatResistance(resistance)}
                </text>

                {/* Parallel Voltmeter across Resistor */}
                <path d="M 540 82 L 430 82 L 430 112 M 430 160 L 430 190 L 540 190" fill="none" stroke="#64748b" strokeWidth="2" strokeDasharray="4,3" />
                <circle cx="430" cy="136" r="24" fill="#f0fdf4" stroke="#059669" strokeWidth="2.5" />
                <text x="430" y="133" textAnchor="middle" fontSize="12" fontWeight="700" fill="#047857">V</text>
                <text x="430" y="148" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono" fill="#0f172a">
                  {powerOn ? `${voltage.toFixed(1)}V` : '0.0V'}
                </text>
              </svg>

              {/* Live Digital Meters */}
              <div className="grid grid-cols-3 gap-3 mt-4 font-mono tabular-nums">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] font-sans text-slate-500">Điện áp (Vôn kế)</div>
                  <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                    {powerOn ? voltage.toFixed(2) : '0.00'} V
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] font-sans text-slate-500">Dòng điện (Ampe kế)</div>
                  <div className="text-lg font-bold text-[var(--accent-text)] mt-0.5">
                    {currentMa.toFixed(2)} mA
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] font-sans text-slate-500">Công suất (P = U·I)</div>
                  <div className={`text-lg font-bold mt-0.5 ${isOverPower ? 'text-rose-600' : 'text-amber-600 dark:text-amber-400'}`}>
                    {(powerW * 1000).toFixed(1)} mW
                  </div>
                </div>
              </div>
            </div>

            {/* Live U-I Characteristic Graph */}
            {showGraph && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 p-4 text-slate-100">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-white">Đồ thị đặc tuyến V–A: Quan hệ I(U) với R = {formatResistance(resistance)}</span>
                  <span className="font-mono text-sky-300">Độ dốc = 1/R</span>
                </div>
                <svg viewBox="0 0 520 175" className="w-full h-[165px]">
                  {/* Axes */}
                  <line x1="50" y1="145" x2="495" y2="145" stroke="#64748b" strokeWidth="1.5" />
                  <line x1="50" y1="15" x2="50" y2="145" stroke="#64748b" strokeWidth="1.5" />
                  {/* Linear curve */}
                  <polyline
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2.8"
                    points={uiPoints
                      .map((p) => {
                        const x = 50 + (p.u / 24) * 435;
                        const y = 145 - Math.min(1, p.iMa / maxIMaPlot) * 120;
                        return `${x.toFixed(1)},${y.toFixed(1)}`;
                      })
                      .join(' ')}
                  />
                  {/* Current operating point */}
                  {powerOn && (
                    <g>
                      <circle
                        cx={50 + (voltage / 24) * 435}
                        cy={145 - Math.min(1, currentMa / maxIMaPlot) * 120}
                        r="6"
                        fill="#f59e0b"
                        stroke="#ffffff"
                        strokeWidth="2"
                      />
                      <text
                        x={Math.min(400, 60 + (voltage / 24) * 435)}
                        y={Math.max(28, 138 - Math.min(1, currentMa / maxIMaPlot) * 120)}
                        fill="#fcd34d"
                        fontSize="11"
                        fontFamily="IBM Plex Mono"
                      >
                        ({voltage}V, {currentMa.toFixed(1)}mA)
                      </text>
                    </g>
                  )}
                  <text x="485" y="164" textAnchor="end" fill="#94a3b8" fontSize="11">Điện áp U (0–24 V)</text>
                  <text x="12" y="24" fill="#94a3b8" fontSize="11">I (mA)</text>
                </svg>
              </div>
            )}
          </div>

          {/* Sliders & Diagnostics */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">Điều chỉnh thông số mạch</span>
                <button
                  type="button"
                  onClick={() => {
                    onTogglePower();
                    onTrialEvent(false);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    powerOn ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  {powerOn ? 'Nguồn: BẬT' : 'Nguồn: TẮT'}
                </button>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>Điện áp nguồn DC (U)</span>
                  <span className="font-mono font-bold tabular-nums">{voltage.toFixed(1)} V</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={24}
                  step={0.5}
                  value={voltage}
                  onChange={(e) => {
                    setVoltage(Number(e.target.value));
                    onTrialEvent(false);
                  }}
                  className="w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>Giá trị điện trở (R)</span>
                  <span className="font-mono font-bold tabular-nums">{formatResistance(resistance)}</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={5000}
                  step={10}
                  value={resistance}
                  onChange={(e) => {
                    setResistance(Number(e.target.value));
                    onTrialEvent(false);
                  }}
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1.5">Công suất định mức của điện trở</label>
                <div className="grid grid-cols-3 gap-2">
                  {[0.25, 0.5, 1].map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setRatedPowerW(w)}
                      className={`py-1.5 rounded-lg text-xs font-mono font-semibold border ${
                        ratedPowerW === w
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {w} W
                    </button>
                  ))}
                </div>
              </div>

              {isOverPower ? (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">Cảnh báo quá công suất điện trở!</div>
                    <p className="mt-0.5">
                      P thực tế = {(powerW * 1000).toFixed(1)} mW &gt; {(ratedPowerW * 1000).toFixed(0)} mW. Hãy tăng R, giảm U hoặc chọn điện trở công suất lớn hơn.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">Vận hành trong ngưỡng an toàn</div>
                    <p className="mt-0.5">
                      {powerOn
                        ? `I = ${voltage} / ${resistance} = ${currentMa.toFixed(2)} mA; P = ${(powerW * 1000).toFixed(1)} mW.`
                        : 'Đóng công tắc K để dòng điện chạy qua điện trở.'}
                    </p>
                  </div>
                </div>
              )}

              {showFormula && (
                <div className="p-3 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] font-mono text-xs space-y-1 text-[var(--accent-text)]">
                  <div>I = U / R = {voltage} / {resistance} = {currentA.toFixed(4)} A ({currentMa.toFixed(2)} mA)</div>
                  <div>P = U × I = {voltage} × {currentA.toFixed(4)} = {powerW.toFixed(3)} W</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {subMode === 'decoder' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Công cụ đọc vòng màu điện trở 4 vòng &amp; 5 vòng (IEC 60062)
            </h3>
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setBandCount(4)}
                className={`px-3 py-1 rounded-md font-semibold ${bandCount === 4 ? 'bg-[var(--accent)] text-white' : ''}`}
              >
                4 vòng màu
              </button>
              <button
                type="button"
                onClick={() => setBandCount(5)}
                className={`px-3 py-1 rounded-md font-semibold ${bandCount === 5 ? 'bg-[var(--accent)] text-white' : ''}`}
              >
                5 vòng màu
              </button>
            </div>
          </div>

          <svg viewBox="0 0 460 110" className="w-full h-28 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
            <line x1="20" y1="55" x2="105" y2="55" stroke="#64748b" strokeWidth="6" />
            <line x1="355" y1="55" x2="440" y2="55" stroke="#64748b" strokeWidth="6" />
            <rect x="105" y="24" width="250" height="62" rx="18" fill="#e7d3b0" stroke="#92400e" strokeWidth="2" />
            {(bandCount === 4 ? [0, 1, 2, 3] : [0, 1, 2, 3, 4]).map((idx) => {
              const c = RESISTOR_COLORS.find((x) => x.id === bands[idx]) ?? RESISTOR_COLORS[0];
              const xs = bandCount === 4 ? [142, 190, 238, 308] : [132, 174, 216, 258, 312];
              return (
                <rect key={idx} x={xs[idx]} y={25} width={17} height={60} fill={c.hex} stroke="rgba(15,23,42,0.3)" />
              );
            })}
          </svg>

          <div className="p-4 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs text-slate-600 dark:text-slate-300">Giá trị điện trở đọc được</div>
              <div className="font-mono text-2xl font-bold text-[var(--accent-text)] tabular-nums">
                {decoded.formatted} ± {decoded.tolerancePct}%
              </div>
            </div>
            <div className="font-mono text-xs text-slate-700 dark:text-slate-300 text-right tabular-nums">
              <div>Trị số Ω: {decoded.ohms.toLocaleString('vi-VN')} Ω</div>
              <div>Khoảng sai số: {formatResistance(decoded.minOhms)} – {formatResistance(decoded.maxOhms)}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {(bandCount === 4
              ? ['Vòng 1 (Số 1)', 'Vòng 2 (Số 2)', 'Vòng 3 (Hệ số)', 'Vòng 4 (Sai số)']
              : ['Vòng 1 (Số 1)', 'Vòng 2 (Số 2)', 'Vòng 3 (Số 3)', 'Vòng 4 (Hệ số)', 'Vòng 5 (Sai số)']
            ).map((lbl, idx) => {
              const isDigit = idx < (bandCount === 4 ? 2 : 3);
              const isMult = idx === (bandCount === 4 ? 2 : 3);
              const opts = RESISTOR_COLORS.filter((c) =>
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
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    {opts.map((c) => (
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
      )}

      {subMode === 'game' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Trò chơi: Thử thách đọc nhanh giá trị điện trở 4 vòng màu
              </h3>
            </div>
            <div className="font-mono text-xs font-semibold text-[var(--accent-text)] tabular-nums">
              Điểm đúng: {gameScore} / {gameTotal}
            </div>
          </div>

          <svg viewBox="0 0 460 110" className="w-full h-28 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
            <line x1="20" y1="55" x2="105" y2="55" stroke="#64748b" strokeWidth="6" />
            <line x1="355" y1="55" x2="440" y2="55" stroke="#64748b" strokeWidth="6" />
            <rect x="105" y="24" width="250" height="62" rx="18" fill="#e7d3b0" stroke="#92400e" strokeWidth="2" />
            {gameQ.bands.map((bId, idx) => {
              const c = RESISTOR_COLORS.find((x) => x.id === bId) ?? RESISTOR_COLORS[0];
              const xs = [142, 190, 238, 308];
              return <rect key={idx} x={xs[idx]} y={25} width={17} height={60} fill={c.hex} stroke="rgba(15,23,42,0.3)" />;
            })}
          </svg>

          <div className="text-xs text-slate-600 dark:text-slate-300">
            Thứ tự vòng màu:{' '}
            <strong>
              {gameQ.bands
                .map((id) => RESISTOR_COLORS.find((c) => c.id === id)?.name ?? id)
                .join(' → ')}
            </strong>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {gameQ.choices.map((ch, idx) => {
              const picked = gameChoice !== null;
              const isCorr = idx === gameQ.correctIdx;
              const isPicked = idx === gameChoice;
              let cls = 'border-slate-200 dark:border-slate-700 hover:bg-[var(--accent-soft)]';
              if (picked) {
                if (isCorr) cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200';
                else if (isPicked) cls = 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200';
              }
              return (
                <button
                  key={ch}
                  type="button"
                  disabled={picked}
                  onClick={() => {
                    setGameChoice(idx);
                    setGameTotal((t) => t + 1);
                    if (idx === gameQ.correctIdx) setGameScore((s) => s + 1);
                    onTrialEvent(false);
                  }}
                  className={`text-left px-4 py-3 rounded-xl border font-mono text-sm font-semibold transition-colors ${cls}`}
                >
                  {String.fromCharCode(65 + idx)}. {ch}
                </button>
              );
            })}
          </div>

          {gameChoice !== null && (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs space-y-2">
              <div className={gameChoice === gameQ.correctIdx ? 'font-bold text-emerald-700 dark:text-emerald-400' : 'font-bold text-rose-600 dark:text-rose-400'}>
                {gameChoice === gameQ.correctIdx ? 'Chính xác!' : 'Chưa đúng, xem giải thích:'}
              </div>
              <p className="text-slate-700 dark:text-slate-300">{gameQ.explain}</p>
              <button
                type="button"
                onClick={() => {
                  setGameQ(generateResistorQuestion());
                  setGameChoice(null);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--accent)] text-white text-xs font-semibold hover:bg-[var(--accent-hover)]"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Câu thử thách tiếp theo
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
