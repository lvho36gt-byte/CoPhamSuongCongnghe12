import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, BellRing, CheckCircle2, User } from 'lucide-react';
import { SimTelemetrySnapshot } from '../../types/electrolab';
import { exportSvgToPng } from '../../utils/exporters';

/* ============================================================================
   1. PIR MOTION SENSOR ROOM SIMULATOR (Sim #49 — Section X)
   ============================================================================ */
interface PirRoomLabProps {
  powerOn: boolean;
  running: boolean;
  onTelemetry: (t: SimTelemetrySnapshot) => void;
  onTrialEvent: () => void;
  registerExportRef?: (fn: () => void) => void;
}

export const PirRoomLab: React.FC<PirRoomLabProps> = ({
  powerOn,
  running,
  onTelemetry,
  onTrialEvent,
  registerExportRef,
}) => {
  const [personX, setPersonX] = useState(410);
  const [personY, setPersonY] = useState(145);
  const [sensorRangePx, setSensorRangePx] = useState(210);
  const [holdSec, setHoldSec] = useState(4);
  const [holdRemaining, setHoldRemaining] = useState(0);
  const [buzzerEnabled, setBuzzerEnabled] = useState(true);
  const [dragging, setDragging] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const sensorX = 72;
  const sensorY = 140;
  const distPx = Math.hypot(personX - sensorX, personY - sensorY);
  const angleDeg = (Math.atan2(personY - sensorY, personX - sensorX) * 180) / Math.PI;
  const inCone = powerOn && distPx <= sensorRangePx && Math.abs(angleDeg) <= 45;

  useEffect(() => {
    if (!powerOn) {
      setHoldRemaining(0);
      return;
    }
    if (inCone) {
      setHoldRemaining(holdSec);
    }
  }, [inCone, holdSec, powerOn]);

  useEffect(() => {
    if (!running || !powerOn) return;
    const timer = window.setInterval(() => {
      setHoldRemaining((prev) => {
        if (inCone) return holdSec;
        return Math.max(0, Number((prev - 0.25).toFixed(2)));
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [running, powerOn, inCone, holdSec]);

  const pirHigh = powerOn && (inCone || holdRemaining > 0);
  const ledOn = pirHigh;
  const buzzerOn = pirHigh && buzzerEnabled;

  useEffect(() => {
    registerExportRef?.(() => {
      if (svgRef.current) {
        exportSvgToPng(svgRef.current, `ELECTROLAB12_CamBienPIR_${Date.now()}.png`, '#0f172a');
      }
    });
  }, [registerExportRef]);

  useEffect(() => {
    onTelemetry({
      simId: 49,
      simTitle: 'Cảm biến chuyển động PIR',
      lessonRef: 'SGK Công nghệ 12 – Mở rộng STEM Vi điều khiển',
      powerOn,
      components: ['Cảm biến PIR HC-SR501 (D2)', 'Arduino Uno', 'LED cảnh báo (D8)', 'Còi Buzzer (D9)'],
      parameters: {
        'Khoảng cách nhân vật (m)': (distPx / 45).toFixed(2),
        'Phạm vi quét PIR (m)': (sensorRangePx / 45).toFixed(1),
        'Thời gian giữ tín hiệu (s)': holdSec,
        'Bật còi cảnh báo': buzzerEnabled ? 'Có' : 'Tắt',
      },
      measurements: [
        { label: 'Tín hiệu PIR (Chân D2)', value: pirHigh ? 'HIGH (5V)' : 'LOW (0V)' },
        { label: 'Trạng thái LED (D8)', value: ledOn ? 'SÁNG' : 'TẮT' },
        { label: 'Trạng thái Còi (D9)', value: buzzerOn ? 'ĐANG KÊU' : 'IM LẶNG' },
        { label: 'Giữ tín hiệu còn lại', value: `${holdRemaining.toFixed(1)}`, unit: 'giây' },
      ],
      faults: !powerOn ? [{ severity: 'info', message: 'Nguồn Arduino đang tắt.' }] : [],
    });
  }, [powerOn, distPx, sensorRangePx, holdSec, buzzerEnabled, pirHigh, ledOn, buzzerOn, holdRemaining, onTelemetry]);

  const movePersonFromPointer = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 560;
    const y = ((e.clientY - rect.top) / rect.height) * 280;
    setPersonX(Math.max(105, Math.min(520, Math.round(x))));
    setPersonY(Math.max(40, Math.min(240, Math.round(y))));
  };

  const arduinoCode = `// Cảm biến chuyển động PIR HC-SR501 + Arduino Uno
const int PIN_PIR = 2;
const int PIN_LED = 8;
const int PIN_BUZZER = 9;
const int HOLD_TIME_MS = ${holdSec * 1000};

void setup() {
  pinMode(PIN_PIR, INPUT);
  pinMode(PIN_LED, OUTPUT);
  pinMode(PIN_BUZZER, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int state = digitalRead(PIN_PIR); // Đang đo: ${pirHigh ? 'HIGH' : 'LOW'}
  if (state == HIGH) {
    digitalWrite(PIN_LED, HIGH);
    ${buzzerEnabled ? 'tone(PIN_BUZZER, 1200);' : 'noTone(PIN_BUZZER);'}
    Serial.println("PHAT HIEN CHUYEN DONG!");
  } else {
    digitalWrite(PIN_LED, LOW);
    noTone(PIN_BUZZER);
  }
}`;

  const coneY1 = sensorY - Math.tan((45 * Math.PI) / 180) * sensorRangePx;
  const coneY2 = sensorY + Math.tan((45 * Math.PI) / 180) * sensorRangePx;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-7 space-y-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 p-4 text-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
            <span className="font-semibold">Mô phỏng căn phòng: Kéo thả nhân vật vào/ra vùng hồng ngoại PIR</span>
            <span className={`font-mono font-bold ${pirHigh ? 'text-rose-400' : 'text-emerald-400'}`}>
              PIR D2 = {pirHigh ? 'HIGH (1)' : 'LOW (0)'}
            </span>
          </div>

          <svg
            ref={svgRef}
            viewBox="0 0 560 280"
            className="w-full h-[260px] rounded-lg bg-slate-900 select-none touch-none cursor-crosshair"
            onPointerDown={(e) => {
              setDragging(true);
              movePersonFromPointer(e);
              onTrialEvent();
            }}
            onPointerMove={(e) => {
              if (dragging) movePersonFromPointer(e);
            }}
            onPointerUp={() => setDragging(false)}
            onPointerLeave={() => setDragging(false)}
          >
            {/* Room boundary */}
            <rect x="20" y="16" width="520" height="248" rx="10" fill="#111827" stroke="#334155" strokeWidth="2" />
            {/* PIR detection cone */}
            {powerOn && (
              <path
                d={`M ${sensorX} ${sensorY} L ${sensorX + sensorRangePx} ${Math.max(18, coneY1)} A ${sensorRangePx} ${sensorRangePx} 0 0 1 ${sensorX + sensorRangePx} ${Math.min(262, coneY2)} Z`}
                fill={pirHigh ? 'rgba(244, 63, 94, 0.24)' : 'rgba(56, 189, 248, 0.14)'}
                stroke={pirHigh ? '#f43f5e' : '#38bdf8'}
                strokeWidth="1.5"
                strokeDasharray="5,4"
              />
            )}

            {/* PIR Module on Left Wall */}
            <rect x="34" y="114" width="38" height="52" rx="6" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="2" />
            <circle cx="72" cy="140" r="13" fill="#f8fafc" stroke="#0284c7" strokeWidth="2" />
            <text x="52" y="182" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700">PIR</text>

            {/* Arduino & Output LED + Buzzer on Top Wall */}
            <rect x="180" y="22" width="110" height="34" rx="6" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="1.5" />
            <text x="235" y="43" textAnchor="middle" fill="#fff" fontSize="11" fontFamily="IBM Plex Mono">ARDUINO UNO</text>

            {/* LED */}
            <circle cx="345" cy="39" r="13" fill={ledOn ? '#facc15' : '#334155'} stroke="#e2e8f0" strokeWidth="2" />
            <text x="345" y="66" textAnchor="middle" fill="#cbd5e1" fontSize="10.5">LED D8</text>

            {/* Buzzer */}
            <circle cx="420" cy="39" r="13" fill={buzzerOn ? '#e11d48' : '#334155'} stroke="#e2e8f0" strokeWidth="2" />
            <text x="420" y="66" textAnchor="middle" fill="#cbd5e1" fontSize="10.5">Còi D9</text>

            {/* Movable Virtual Person */}
            <g transform={`translate(${personX}, ${personY})`} className="cursor-grab">
              <circle r="22" fill={inCone ? 'rgba(244,63,94,0.28)' : 'rgba(148,163,184,0.18)'} />
              <circle cx="0" cy="-7" r="7" fill="#fbbf24" />
              <path d="M -11 14 C -11 3 11 3 11 14" fill="#38bdf8" />
              <text x="0" y="30" textAnchor="middle" fill="#e2e8f0" fontSize="10.5" fontFamily="IBM Plex Mono">
                {(distPx / 45).toFixed(1)} m
              </text>
            </g>
          </svg>

          <p className="text-[11px] text-slate-400 mt-2">
            Mô hình đơn giản hóa: Biểu diễn vùng quét hình quạt 90° và thời gian duy trì xung HIGH. Cảm biến PIR thực tế phát hiện sự thay đổi bức xạ hồng ngoại theo các vùng thấu kính Fresnel.
          </p>
        </div>

        <pre className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 p-4 text-xs font-mono text-sky-200 overflow-x-auto leading-relaxed">
          {arduinoCode}
        </pre>
      </div>

      <div className="lg:col-span-5 space-y-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Điều khiển cảm biến PIR &amp; vị trí</h3>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setPersonX(190);
                setPersonY(140);
                onTrialEvent();
              }}
              className="px-3 py-2 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-xs font-semibold text-rose-800 dark:text-rose-200"
            >
              <User className="w-3.5 h-3.5 inline mr-1" /> Đi vào vùng quét
            </button>
            <button
              type="button"
              onClick={() => {
                setPersonX(460);
                setPersonY(140);
                onTrialEvent();
              }}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
            >
              Ra khỏi vùng quét
            </button>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span>Phạm vi phát hiện cảm biến</span>
              <span className="font-mono font-bold tabular-nums">{(sensorRangePx / 45).toFixed(1)} m</span>
            </div>
            <input type="range" min={110} max={360} step={10} value={sensorRangePx} onChange={(e) => setSensorRangePx(Number(e.target.value))} className="w-full" />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span>Thời gian duy trì tín hiệu (Hold Time)</span>
              <span className="font-mono font-bold tabular-nums">{holdSec} giây</span>
            </div>
            <input type="range" min={1} max={10} step={1} value={holdSec} onChange={(e) => setHoldSec(Number(e.target.value))} className="w-full" />
          </div>

          <label className="flex items-center justify-between text-xs font-medium cursor-pointer pt-1">
            <span>Bật còi cảnh báo (Chân D9)</span>
            <input type="checkbox" checked={buzzerEnabled} onChange={(e) => setBuzzerEnabled(e.target.checked)} className="w-4 h-4" />
          </label>

          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 font-mono text-xs tabular-nums">
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
              <div className="font-sans text-slate-500">Tín hiệu D2</div>
              <div className={`text-sm font-bold mt-0.5 ${pirHigh ? 'text-rose-600' : 'text-emerald-600'}`}>
                {pirHigh ? 'HIGH (5V)' : 'LOW (0V)'}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
              <div className="font-sans text-slate-500">Đếm giữ xung</div>
              <div className="text-sm font-bold mt-0.5">{holdRemaining.toFixed(1)} s</div>
            </div>
          </div>

          <div className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${pirHigh ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200' : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-900 dark:text-emerald-200'}`}>
            {pirHigh ? <BellRing className="w-4 h-4 shrink-0 mt-0.5" /> : <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />}
            <span>
              {pirHigh
                ? 'Phát hiện người trong vùng PIR: Chân D2 lên mức HIGH → Arduino kích sáng LED D8 và bật còi D9.'
                : 'Không có chuyển động trong vùng quét: Chân D2 ở mức LOW → LED và còi tắt.'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   2. SMART TRAFFIC LIGHT INTERSECTION SIMULATOR (Sim #48 — Section XI)
   ============================================================================ */
interface TrafficLightLabProps {
  powerOn: boolean;
  running: boolean;
  onTelemetry: (t: SimTelemetrySnapshot) => void;
  onTrialEvent: (fault?: boolean) => void;
  registerExportRef?: (fn: () => void) => void;
}

export const TrafficLightLab: React.FC<TrafficLightLabProps> = ({
  powerOn,
  running,
  onTelemetry,
  onTrialEvent,
  registerExportRef,
}) => {
  const [greenA, setGreenA] = useState(8);
  const [yellowA, setYellowA] = useState(3);
  const [greenB, setGreenB] = useState(7);
  const [yellowB, setYellowB] = useState(3);
  const [trafficDensity, setTrafficDensity] = useState(3); // 1..5
  const [forceConflictTest, setForceConflictTest] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [carOffset, setCarOffset] = useState(0);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const totalCycle = greenA + yellowA + greenB + yellowB;

  useEffect(() => {
    if (!powerOn || !running) return;
    const id = window.setInterval(() => {
      setElapsedSec((s) => (s + 0.25) % Math.max(1, totalCycle));
      setCarOffset((c) => (c + 3.5) % 440);
    }, 250);
    return () => window.clearInterval(id);
  }, [powerOn, running, totalCycle]);

  const phaseInfo = useMemo(() => {
    if (!powerOn) {
      return {
        lightA: 'OFF' as const,
        lightB: 'OFF' as const,
        remainA: 0,
        remainB: 0,
        conflict: false,
      };
    }
    if (forceConflictTest) {
      return {
        lightA: 'GREEN' as const,
        lightB: 'GREEN' as const,
        remainA: greenA,
        remainB: greenB,
        conflict: true,
      };
    }
    if (elapsedSec < greenA) {
      return {
        lightA: 'GREEN' as const,
        lightB: 'RED' as const,
        remainA: Math.ceil(greenA - elapsedSec),
        remainB: Math.ceil(greenA + yellowA - elapsedSec),
        conflict: false,
      };
    }
    if (elapsedSec < greenA + yellowA) {
      return {
        lightA: 'YELLOW' as const,
        lightB: 'RED' as const,
        remainA: Math.ceil(greenA + yellowA - elapsedSec),
        remainB: Math.ceil(greenA + yellowA - elapsedSec),
        conflict: false,
      };
    }
    if (elapsedSec < greenA + yellowA + greenB) {
      return {
        lightA: 'RED' as const,
        lightB: 'GREEN' as const,
        remainA: Math.ceil(totalCycle - elapsedSec),
        remainB: Math.ceil(greenA + yellowA + greenB - elapsedSec),
        conflict: false,
      };
    }
    return {
      lightA: 'RED' as const,
      lightB: 'YELLOW' as const,
      remainA: Math.ceil(totalCycle - elapsedSec),
      remainB: Math.ceil(totalCycle - elapsedSec),
      conflict: false,
    };
  }, [powerOn, forceConflictTest, elapsedSec, greenA, yellowA, greenB, totalCycle]);

  const shortYellowWarn = yellowA < 2 || yellowB < 2;

  useEffect(() => {
    registerExportRef?.(() => {
      if (svgRef.current) {
        exportSvgToPng(svgRef.current, `ELECTROLAB12_DenGiaoThong_${Date.now()}.png`, '#0f172a');
      }
    });
  }, [registerExportRef]);

  useEffect(() => {
    const faults: SimTelemetrySnapshot['faults'] = [];
    if (phaseInfo.conflict) {
      faults.push({
        severity: 'error',
        message: 'XUNG ĐỘT TÍN HIỆU NGHIÊM TRỌNG: Tuyến Đông–Tây và Bắc–Nam đang cùng bật đèn XANH!',
      });
    }
    if (shortYellowWarn) {
      faults.push({
        severity: 'warning',
        message: 'Thời gian đèn Vàng < 2 giây quá ngắn, xe khó kịp dừng an toàn trước vạch.',
      });
    }
    onTelemetry({
      simId: 48,
      simTitle: 'Điều khiển đèn giao thông',
      lessonRef: 'SGK Công nghệ 12 – Dự án Vi điều khiển',
      powerOn,
      components: ['Arduino Uno', 'Đèn Tuyến A (Đông–Tây)', 'Đèn Tuyến B (Bắc–Nam)', 'Đồng hồ đếm ngược'],
      parameters: {
        'Xanh / Vàng Tuyến A (s)': `${greenA} / ${yellowA}`,
        'Xanh / Vàng Tuyến B (s)': `${greenB} / ${yellowB}`,
        'Lưu lượng xe (mức 1–5)': trafficDensity,
        'Tổng chu kì (s)': totalCycle,
      },
      measurements: [
        { label: 'Tuyến Đông–Tây (A)', value: `${phaseInfo.lightA} (${phaseInfo.remainA}s)` },
        { label: 'Tuyến Bắc–Nam (B)', value: `${phaseInfo.lightB} (${phaseInfo.remainB}s)` },
        { label: 'Xung đột tín hiệu', value: phaseInfo.conflict ? 'CÓ XUNG ĐỘT!' : 'An toàn' },
      ],
      faults,
    });
  }, [powerOn, greenA, yellowA, greenB, yellowB, trafficDensity, totalCycle, phaseInfo, shortYellowWarn, onTelemetry]);

  const carColor = (idx: number) => ['#38bdf8', '#f59e0b', '#a78bfa', '#34d399', '#fb7185'][idx % 5];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-7 space-y-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 p-4 text-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
            <span className="font-semibold">Mô hình ngã tư trực quan (Chu kì tổng {totalCycle} giây)</span>
            <span className={`font-mono font-bold ${phaseInfo.conflict ? 'text-rose-400' : 'text-emerald-400'}`}>
              {phaseInfo.conflict ? 'CẢNH BÁO XUNG ĐỘT!' : `A: ${phaseInfo.lightA} (${phaseInfo.remainA}s) · B: ${phaseInfo.lightB} (${phaseInfo.remainB}s)`}
            </span>
          </div>

          <svg ref={svgRef} viewBox="0 0 460 300" className="w-full h-[280px] rounded-lg bg-emerald-950">
            {/* Roads */}
            <rect x="0" y="105" width="460" height="90" fill="#1e293b" />
            <rect x="185" y="0" width="90" height="300" fill="#1e293b" />
            {/* Lane dividers */}
            <line x1="0" y1="150" x2="180" y2="150" stroke="#94a3b8" strokeDasharray="10,8" strokeWidth="2" />
            <line x1="280" y1="150" x2="460" y2="150" stroke="#94a3b8" strokeDasharray="10,8" strokeWidth="2" />
            <line x1="230" y1="0" x2="230" y2="100" stroke="#94a3b8" strokeDasharray="10,8" strokeWidth="2" />
            <line x1="230" y1="200" x2="230" y2="300" stroke="#94a3b8" strokeDasharray="10,8" strokeWidth="2" />
            {/* Stop lines */}
            <line x1="178" y1="152" x2="178" y2="194" stroke="#ffffff" strokeWidth="3.5" />
            <line x1="186" y1="98" x2="228" y2="98" stroke="#ffffff" strokeWidth="3.5" />

            {/* Traffic Light Box A (East-West) */}
            <rect x="128" y="204" width="46" height="72" rx="6" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
            <circle cx="151" cy="220" r="8" fill={phaseInfo.lightA === 'RED' ? '#ef4444' : '#334155'} />
            <circle cx="151" cy="240" r="8" fill={phaseInfo.lightA === 'YELLOW' ? '#facc15' : '#334155'} />
            <circle cx="151" cy="260" r="8" fill={phaseInfo.lightA === 'GREEN' ? '#22c55e' : '#334155'} />
            <text x="151" y="290" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontFamily="IBM Plex Mono">A: {phaseInfo.remainA}s</text>

            {/* Traffic Light Box B (North-South) */}
            <rect x="286" y="22" width="46" height="72" rx="6" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
            <circle cx="309" cy="38" r="8" fill={phaseInfo.lightB === 'RED' ? '#ef4444' : '#334155'} />
            <circle cx="309" cy="58" r="8" fill={phaseInfo.lightB === 'YELLOW' ? '#facc15' : '#334155'} />
            <circle cx="309" cy="78" r="8" fill={phaseInfo.lightB === 'GREEN' ? '#22c55e' : '#334155'} />
            <text x="309" y="16" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontFamily="IBM Plex Mono">B: {phaseInfo.remainB}s</text>

            {/* Cars on Route A (East-West) */}
            {Array.from({ length: Math.min(3, trafficDensity) }).map((_, idx) => {
              const rawX = (carOffset + idx * 95) % 440;
              const x = phaseInfo.lightA === 'GREEN' ? rawX : Math.min(144 - idx * 36, rawX);
              return <rect key={`a_${idx}`} x={Math.max(8, x)} y={162} width={28} height={16} rx={4} fill={carColor(idx)} />;
            })}

            {/* Cars on Route B (North-South) */}
            {Array.from({ length: Math.min(3, Math.ceil(trafficDensity * 0.8)) }).map((_, idx) => {
              const rawY = (carOffset * 0.7 + idx * 80) % 280;
              const y = phaseInfo.lightB === 'GREEN' ? rawY : Math.min(64 - idx * 34, rawY);
              return <rect key={`b_${idx}`} x={198} y={Math.max(6, y)} width={16} height={28} rx={4} fill={carColor(idx + 2)} />;
            })}

            {phaseInfo.conflict && (
              <g>
                <circle cx="230" cy="150" r="34" fill="rgba(225,29,72,0.35)" stroke="#fb7185" strokeWidth="3" />
                <text x="230" y="155" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="700">XUNG ĐỘT</text>
              </g>
            )}
          </svg>
          <p className="text-[11px] text-slate-400 mt-2">
            Mô hình giáo dục Công nghệ 12: Không sử dụng để điều khiển hệ thống giao thông thực tế.
          </p>
        </div>
      </div>

      <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Cấu hình thời gian chu kì đèn</h3>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <span>Đèn Xanh Tuyến A (Đông–Tây)</span>
            <span className="font-mono font-bold">{greenA} s</span>
          </div>
          <input type="range" min={3} max={20} value={greenA} onChange={(e) => { setGreenA(Number(e.target.value)); onTrialEvent(false); }} className="w-full" />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <span>Đèn Vàng Tuyến A</span>
            <span className="font-mono font-bold">{yellowA} s</span>
          </div>
          <input type="range" min={1} max={6} value={yellowA} onChange={(e) => { setYellowA(Number(e.target.value)); onTrialEvent(false); }} className="w-full" />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <span>Đèn Xanh Tuyến B (Bắc–Nam)</span>
            <span className="font-mono font-bold">{greenB} s</span>
          </div>
          <input type="range" min={3} max={20} value={greenB} onChange={(e) => { setGreenB(Number(e.target.value)); onTrialEvent(false); }} className="w-full" />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <span>Lưu lượng phương tiện mô phỏng</span>
            <span className="font-mono font-bold">Mức {trafficDensity}/5</span>
          </div>
          <input type="range" min={1} max={5} value={trafficDensity} onChange={(e) => setTrafficDensity(Number(e.target.value))} className="w-full" />
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              const next = !forceConflictTest;
              setForceConflictTest(next);
              onTrialEvent(next);
            }}
            className={`px-3 py-2 rounded-lg text-xs font-semibold border ${
              forceConflictTest
                ? 'border-rose-500 bg-rose-600 text-white'
                : 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
            }`}
          >
            {forceConflictTest ? 'Tắt chế độ thử lỗi xung đột' : 'Giả lập lỗi xung đột 2 đèn xanh'}
          </button>

          <button
            type="button"
            onClick={() => {
              setForceConflictTest(false);
              setGreenA(10);
              setYellowA(3);
              setGreenB(8);
              setYellowB(3);
              onTrialEvent(false);
            }}
            className="px-3 py-2 rounded-lg bg-[var(--accent)] text-white text-xs font-semibold"
          >
            Tối ưu chu kì an toàn
          </button>
        </div>

        {(phaseInfo.conflict || shortYellowWarn) && (
          <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {phaseInfo.conflict
                ? 'Phát hiện lỗi xung đột: 2 hướng vuông góc cùng xanh. Phải bảo đảm T_đỏ_B ≥ T_xanh_A + T_vàng_A.'
                : 'Cảnh báo: Đèn vàng dưới 2 giây không đủ thời gian giải tỏa giao lộ.'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
