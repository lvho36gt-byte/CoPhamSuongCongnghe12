// Specialized Electrical & Electronic Engineering Solvers for SGK Công nghệ 12 (Kết nối tri thức)

// ==========================================
// 1. OP-AMP SOLVER (Bài 19 & Bài 20)
// ==========================================
export type OpAmpMode = 'inverting' | 'non-inverting' | 'comparator' | 'follower';

export interface OpAmpParams {
  mode: OpAmpMode;
  r1KOhm: number; // kΩ
  rfKOhm: number; // kΩ (R_ht)
  vinPeakV: number; // V
  freqHz: number; // Hz
  vccV: number; // ±Vcc
  vRefV: number; // Comparator reference voltage
}

export interface OpAmpResult {
  theoreticalGain: number;
  unclippedPeakOutV: number;
  actualPeakOutV: number;
  isSaturated: boolean;
  phaseShiftDeg: number;
  formulaText: string;
  samples: { tMs: number; vin: number; vout: number }[];
}

export function solveOpAmp(params: OpAmpParams): OpAmpResult {
  const { mode, r1KOhm, rfKOhm, vinPeakV, freqHz, vccV, vRefV } = params;
  const safeR1 = Math.max(0.1, r1KOhm);
  const safeRf = Math.max(0.1, rfKOhm);
  const satLimit = Math.max(1, vccV - 1.2); // Realistic LM741/LM358 output swing rail (~Vcc - 1.2V)

  let theoreticalGain = 1;
  let phaseShiftDeg = 0;
  let formulaText = '';

  switch (mode) {
    case 'inverting':
      theoreticalGain = -(safeRf / safeR1);
      phaseShiftDeg = 180;
      formulaText = `Au = -Rht / R1 = -${safeRf} / ${safeR1} = ${theoreticalGain.toFixed(2)}`;
      break;
    case 'non-inverting':
      theoreticalGain = 1 + safeRf / safeR1;
      phaseShiftDeg = 0;
      formulaText = `Au = 1 + Rht / R1 = 1 + ${safeRf} / ${safeR1} = ${theoreticalGain.toFixed(2)}`;
      break;
    case 'follower':
      theoreticalGain = 1;
      phaseShiftDeg = 0;
      formulaText = `Au = 1 (Ura = Uvào, phối hợp trở kháng)`;
      break;
    case 'comparator':
      theoreticalGain = 100000;
      phaseShiftDeg = 0;
      formulaText = `Ura = +Vbh nếu Uvào > ${vRefV.toFixed(1)}V; ngược lại Ura = -Vbh`;
      break;
  }

  const unclippedPeakOutV = mode === 'comparator' ? satLimit : Math.abs(theoreticalGain * vinPeakV);
  const isSaturated = mode === 'comparator' ? true : unclippedPeakOutV > satLimit;
  const actualPeakOutV = Math.min(satLimit, unclippedPeakOutV);

  const periodMs = 1000 / Math.max(1, freqHz);
  const totalMs = periodMs * 2;
  const count = 160;
  const samples: { tMs: number; vin: number; vout: number }[] = [];

  for (let i = 0; i <= count; i++) {
    const tMs = (i / count) * totalMs;
    const omegaT = 2 * Math.PI * freqHz * (tMs / 1000);
    const vin = vinPeakV * Math.sin(omegaT);
    let rawOut = 0;
    if (mode === 'comparator') {
      rawOut = vin >= vRefV ? satLimit : -satLimit;
    } else {
      rawOut = theoreticalGain * vin;
    }
    const vout = Math.max(-satLimit, Math.min(satLimit, rawOut));
    samples.push({ tMs, vin, vout });
  }

  return {
    theoreticalGain,
    unclippedPeakOutV,
    actualPeakOutV,
    isSaturated,
    phaseShiftDeg,
    formulaText,
    samples,
  };
}

// ==========================================
// 2. DIGITAL LOGIC & FIRE ALARM SOLVER (Bài 21, 22, 23)
// ==========================================
export type LogicGateType = 'AND' | 'OR' | 'NOT' | 'NAND' | 'NOR' | 'XOR' | 'XNOR';

export function evalLogicGate(type: LogicGateType, a: 0 | 1, b: 0 | 1 = 0): 0 | 1 {
  switch (type) {
    case 'AND':
      return a && b ? 1 : 0;
    case 'OR':
      return a || b ? 1 : 0;
    case 'NOT':
      return a ? 0 : 1;
    case 'NAND':
      return a && b ? 0 : 1;
    case 'NOR':
      return a || b ? 0 : 1;
    case 'XOR':
      return a !== b ? 1 : 0;
    case 'XNOR':
      return a === b ? 1 : 0;
  }
}

export interface FireAlarmInputs {
  smoke: 0 | 1; // Cảm biến khói (S1)
  heat: 0 | 1; // Cảm biến nhiệt (S2)
  manualBtn: 0 | 1; // Nút ấn khẩn cấp (B)
  enableSwitch: 0 | 1; // Công tắc cho phép hệ thống (E)
}

export interface FireAlarmResult {
  sensorOrOut: 0 | 1; // S1 OR S2 OR B
  alarmOut: 0 | 1; // (S1 OR S2 OR B) AND E
  statusText: string;
  expression: string;
  truthTable: {
    smoke: 0 | 1;
    heat: 0 | 1;
    manualBtn: 0 | 1;
    enableSwitch: 0 | 1;
    alarmOut: 0 | 1;
    isCurrent: boolean;
  }[];
}

export function solveFireAlarm(inputs: FireAlarmInputs): FireAlarmResult {
  const sensorOrOut: 0 | 1 = inputs.smoke || inputs.heat || inputs.manualBtn ? 1 : 0;
  const alarmOut: 0 | 1 = sensorOrOut && inputs.enableSwitch ? 1 : 0;

  const truthTable: FireAlarmResult['truthTable'] = [];
  for (const e of [0, 1] as const) {
    for (const s1 of [0, 1] as const) {
      for (const s2 of [0, 1] as const) {
        for (const b of [0, 1] as const) {
          const out: 0 | 1 = (s1 || s2 || b) && e ? 1 : 0;
          truthTable.push({
            smoke: s1,
            heat: s2,
            manualBtn: b,
            enableSwitch: e,
            alarmOut: out,
            isCurrent:
              s1 === inputs.smoke &&
              s2 === inputs.heat &&
              b === inputs.manualBtn &&
              e === inputs.enableSwitch,
          });
        }
      }
    }
  }

  let statusText = 'Hệ thống giám sát bình thường (Chưa báo động)';
  if (!inputs.enableSwitch) {
    statusText = 'Hệ thống đang tắt khóa cho phép (E = 0)';
  } else if (alarmOut === 1) {
    const reasons: string[] = [];
    if (inputs.smoke) reasons.push('phát hiện khói');
    if (inputs.heat) reasons.push('nhiệt độ vượt ngưỡng');
    if (inputs.manualBtn) reasons.push('nhấn nút báo cháy khẩn cấp');
    statusText = `CẢNH BÁO CHÁY ĐANG KÍCH HOẠT (${reasons.join(', ')})`;
  }

  return {
    sensorOrOut,
    alarmOut,
    statusText,
    expression: 'Y = (S1 + S2 + B) · E',
    truthTable,
  };
}

// ==========================================
// 3. MICROCONTROLLER ARDUINO + LDR + PWM SOLVER (Bài 24, 25, 26)
// ==========================================
export interface McuParams {
  lux: number; // 10..1000 lux
  rFixedKOhm: number; // Điện trở nối tiếp tạo cầu phân áp (thường 10kΩ)
  adcThreshold: number; // Ngưỡng bật/điều chỉnh LED (0..1023)
  inverseMode: boolean; // True = trời càng tối LED càng sáng (chuẩn Bài 26 SGK)
  minPwm: number; // 0..255
  maxPwm: number; // 0..255
}

export interface McuResult {
  rLdrOhm: number;
  vA0: number; // 0..5V
  adcValue: number; // 0..1023
  pwmValue: number; // 0..255
  dutyPercent: number; // 0..100%
  ledCurrentMa: number;
  pwmSamples: { tMs: number; vOut: number }[];
}

export function solveMcuAutoLed(params: McuParams): McuResult {
  const safeLux = Math.max(5, Math.min(1200, params.lux));
  // GL5528 LDR resistance decreases as light increases
  const rLdrOhm = Math.round(120000 / Math.pow(safeLux, 0.85));
  const rFixedOhm = Math.max(1000, params.rFixedKOhm * 1000);

  // Voltage divider: 5V -> LDR -> A0 -> R_fixed -> GND
  // Bright environment => R_LDR small => V_A0 high => ADC high
  const vA0 = 5.0 * (rFixedOhm / (rLdrOhm + rFixedOhm));
  const adcValue = Math.round((vA0 / 5.0) * 1023);

  let pwmValue = 0;
  if (params.inverseMode) {
    // Bài 26: Trời tối (ADC < threshold) -> LED sáng dần lên maxPwm
    if (adcValue >= params.adcThreshold) {
      pwmValue = params.minPwm;
    } else {
      const ratio = 1 - adcValue / Math.max(1, params.adcThreshold);
      pwmValue = Math.round(params.minPwm + ratio * (params.maxPwm - params.minPwm));
    }
  } else {
    const ratio = adcValue / 1023;
    pwmValue = Math.round(params.minPwm + ratio * (params.maxPwm - params.minPwm));
  }

  pwmValue = Math.max(0, Math.min(255, pwmValue));
  const dutyPercent = (pwmValue / 255) * 100;
  // Average LED current with 220Ω limiter on 5V pin (Vf ≈ 2.0V)
  const ledCurrentMa = ((5.0 - 2.0) / 220) * 1000 * (dutyPercent / 100);

  // Generate ~490Hz Arduino Uno PWM waveform (period ≈ 2.04ms)
  const periodMs = 2.04;
  const cycles = 3;
  const totalMs = periodMs * cycles;
  const pwmSamples: { tMs: number; vOut: number }[] = [];
  const steps = 180;
  for (let i = 0; i <= steps; i++) {
    const tMs = (i / steps) * totalMs;
    const phaseInCycle = (tMs % periodMs) / periodMs;
    const vOut = phaseInCycle < dutyPercent / 100 ? 5.0 : 0.0;
    pwmSamples.push({ tMs, vOut });
  }

  return {
    rLdrOhm,
    vA0,
    adcValue,
    pwmValue,
    dutyPercent,
    ledCurrentMa,
    pwmSamples,
  };
}

// ==========================================
// 4. 3-PHASE AC SOLVER (Bài 3)
// ==========================================
export interface Ac3PhaseParams {
  connection: 'Y' | 'Delta';
  uPhaseSourceV: number; // Usually 220V in Vietnam grid
  rA: number;
  rB: number;
  rC: number;
  cosPhi: number;
  freqHz: number;
}

export interface Ac3PhaseResult {
  uLineV: number;
  uPhaseLoadV: number;
  iPhaseA: number;
  iPhaseB: number;
  iPhaseC: number;
  iLineA: number;
  iNeutralA: number;
  activePowerW: number;
  apparentPowerVA: number;
  reactivePowerVar: number;
  isBalanced: boolean;
  samples: { tMs: number; uA: number; uB: number; uC: number }[];
}

export function solveAc3Phase(params: Ac3PhaseParams): Ac3PhaseResult {
  const sqrt3 = Math.sqrt(3);
  const uLineV = params.uPhaseSourceV * sqrt3; // 220 * sqrt(3) ≈ 381.05 V (380V nominal)
  const uPhaseLoadV = params.connection === 'Y' ? params.uPhaseSourceV : uLineV;

  const rA = Math.max(1, params.rA);
  const rB = Math.max(1, params.rB);
  const rC = Math.max(1, params.rC);

  const iPhaseA = uPhaseLoadV / rA;
  const iPhaseB = uPhaseLoadV / rB;
  const iPhaseC = uPhaseLoadV / rC;

  const isBalanced = Math.abs(rA - rB) < 0.01 && Math.abs(rB - rC) < 0.01;
  const iLineA = params.connection === 'Y' ? iPhaseA : iPhaseA * sqrt3;

  // Neutral current for Star (Y) connection via vector sum of phasors at 0°, -120°, +120°
  let iNeutralA = 0;
  if (params.connection === 'Y') {
    const ix = iPhaseA + iPhaseB * Math.cos((-2 * Math.PI) / 3) + iPhaseC * Math.cos((2 * Math.PI) / 3);
    const iy = iPhaseB * Math.sin((-2 * Math.PI) / 3) + iPhaseC * Math.sin((2 * Math.PI) / 3);
    iNeutralA = Math.hypot(ix, iy);
  }

  const cosPhi = Math.max(0.1, Math.min(1, params.cosPhi));
  const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
  const apparentPowerVA = uPhaseLoadV * (iPhaseA + iPhaseB + iPhaseC);
  const activePowerW = apparentPowerVA * cosPhi;
  const reactivePowerVar = apparentPowerVA * sinPhi;

  const freq = Math.max(1, params.freqHz);
  const totalMs = (1000 / freq) * 1.5;
  const samples: { tMs: number; uA: number; uB: number; uC: number }[] = [];
  const uPeak = uPhaseLoadV * Math.SQRT2;
  for (let i = 0; i <= 150; i++) {
    const tMs = (i / 150) * totalMs;
    const wt = 2 * Math.PI * freq * (tMs / 1000);
    samples.push({
      tMs,
      uA: uPeak * Math.sin(wt),
      uB: uPeak * Math.sin(wt - (2 * Math.PI) / 3),
      uC: uPeak * Math.sin(wt + (2 * Math.PI) / 3),
    });
  }

  return {
    uLineV,
    uPhaseLoadV,
    iPhaseA,
    iPhaseB,
    iPhaseC,
    iLineA,
    iNeutralA,
    activePowerW,
    apparentPowerVA,
    reactivePowerVar,
    isBalanced,
    samples,
  };
}

// ==========================================
// 5. COMPONENT PARAMETER READER (Bài 15 & 16)
// ==========================================
export interface ColorBandSpec {
  id: string;
  name: string;
  hex: string;
  digit: number | null;
  multiplier: number | null;
  tolerance: number | null;
}

export const RESISTOR_COLORS: ColorBandSpec[] = [
  { id: 'black', name: 'Đen', hex: '#1e293b', digit: 0, multiplier: 1, tolerance: null },
  { id: 'brown', name: 'Nâu', hex: '#78350f', digit: 1, multiplier: 10, tolerance: 1 },
  { id: 'red', name: 'Đỏ', hex: '#dc2626', digit: 2, multiplier: 100, tolerance: 2 },
  { id: 'orange', name: 'Cam', hex: '#ea580c', digit: 3, multiplier: 1e3, tolerance: null },
  { id: 'yellow', name: 'Vàng', hex: '#eab308', digit: 4, multiplier: 1e4, tolerance: null },
  { id: 'green', name: 'Lục', hex: '#16a34a', digit: 5, multiplier: 1e5, tolerance: 0.5 },
  { id: 'blue', name: 'Lam', hex: '#2563eb', digit: 6, multiplier: 1e6, tolerance: 0.25 },
  { id: 'violet', name: 'Tím', hex: '#7c3aed', digit: 7, multiplier: 1e7, tolerance: 0.1 },
  { id: 'gray', name: 'Xám', hex: '#64748b', digit: 8, multiplier: null, tolerance: 0.05 },
  { id: 'white', name: 'Trắng', hex: '#f8fafc', digit: 9, multiplier: null, tolerance: null },
  { id: 'gold', name: 'Nhũ vàng', hex: '#ca8a04', digit: null, multiplier: 0.1, tolerance: 5 },
  { id: 'silver', name: 'Nhũ bạc', hex: '#94a3b8', digit: null, multiplier: 0.01, tolerance: 10 },
];

export function decodeResistorBands(
  bands: string[],
  mode: 4 | 5
): { ohms: number; formatted: string; tolerancePct: number; minOhms: number; maxOhms: number } {
  const find = (id: string) => RESISTOR_COLORS.find((c) => c.id === id) ?? RESISTOR_COLORS[1];
  const d1 = find(bands[0]).digit ?? 1;
  const d2 = find(bands[1]).digit ?? 0;
  const d3 = mode === 5 ? find(bands[2]).digit ?? 0 : 0;
  const mult = find(mode === 5 ? bands[3] : bands[2]).multiplier ?? 1;
  const tol = find(mode === 5 ? bands[4] : bands[3]).tolerance ?? 5;

  const base = mode === 5 ? d1 * 100 + d2 * 10 + d3 : d1 * 10 + d2;
  const ohms = base * mult;

  return {
    ohms,
    formatted: formatResistance(ohms),
    tolerancePct: tol,
    minOhms: ohms * (1 - tol / 100),
    maxOhms: ohms * (1 + tol / 100),
  };
}

export function formatResistance(ohms: number): string {
  if (ohms >= 1e6) return `${(ohms / 1e6).toFixed(2).replace(/\.00$/, '')} MΩ`;
  if (ohms >= 1e3) return `${(ohms / 1e3).toFixed(2).replace(/\.00$/, '')} kΩ`;
  return `${ohms.toFixed(2).replace(/\.00$/, '')} Ω`;
}

export function decodeCapacitorCode(code: string, freqHz = 50): {
  valid: boolean;
  pF: number;
  nF: number;
  uF: number;
  toleranceText: string;
  reactanceOhm: number;
} {
  const clean = code.trim().toUpperCase();
  const match = clean.match(/^(\d{2})(\d)([A-Z])?$/);
  if (!match) {
    return { valid: false, pF: 0, nF: 0, uF: 0, toleranceText: '', reactanceOhm: 0 };
  }
  const base = Number(match[1]);
  const exp = Number(match[2]);
  const tolLetter = match[3] || '';
  const tolMap: Record<string, string> = {
    F: '±1%',
    G: '±2%',
    J: '±5%',
    K: '±10%',
    M: '±20%',
    Z: '+80% / -20%',
  };

  const pF = base * Math.pow(10, exp);
  const nF = pF / 1000;
  const uF = pF / 1e6;
  const cFarad = pF * 1e-12;
  const reactanceOhm = cFarad > 0 && freqHz > 0 ? 1 / (2 * Math.PI * freqHz * cFarad) : 0;

  return {
    valid: true,
    pF,
    nF,
    uF,
    toleranceText: tolMap[tolLetter] ?? (tolLetter ? `Mã ${tolLetter}` : 'Tiêu chuẩn (±10%)'),
    reactanceOhm,
  };
}

export function computeInductorReactance(mH: number, freqHz: number): number {
  const henry = Math.max(0, mH) * 1e-3;
  return 2 * Math.PI * Math.max(0, freqHz) * henry;
}

export interface SemiconductorSpec {
  code: string;
  category: 'Diode' | 'Transistor' | 'Op-Amp IC' | 'Logic IC' | 'Vi điều khiển';
  pins: string;
  keySpecs: string;
  application12: string;
}

export const SEMICONDUCTOR_CATALOG: SemiconductorSpec[] = [
  {
    code: '1N4007',
    category: 'Diode',
    pins: 'Anode (A) – Cathode (K, vạch bạc)',
    keySpecs: 'I_F = 1 A · U_ngược max = 1000 V · U_f ≈ 0.7 V',
    application12: 'Chỉnh lưu nguồn AC–DC (Bài 16, Bài 18)',
  },
  {
    code: '1N4148',
    category: 'Diode',
    pins: 'Anode (A) – Cathode (K, vạch đen)',
    keySpecs: 'I_F = 200 mA · U_ngược = 100 V · Đóng cắt nhanh 4 ns',
    application12: 'Tách sóng tín hiệu, bảo vệ mạch số (Bài 16)',
  },
  {
    code: 'BC547 / C1815',
    category: 'Transistor',
    pins: 'NPN · BC547: C-B-E | C1815: E-C-B',
    keySpecs: 'U_CE max = 45–50 V · I_C max = 100–150 mA · β = 110–400',
    application12: 'Khuếch đại tín hiệu nhỏ, mạch phát hiện dòng AC (Bài 16, 17)',
  },
  {
    code: 'LM741 / LM358',
    category: 'Op-Amp IC',
    pins: 'DIP-8: Chân 2 (IN-), Chân 3 (IN+), Chân 6/1 (OUT), Chân 4/7 (V-/V+)',
    keySpecs: 'Nguồn ±5V đến ±15V (LM358 chạy được nguồn đơn 5V)',
    application12: 'Mạch khuếch đại đảo, khuếch đại không đảo, so sánh (Bài 19, 20)',
  },
  {
    code: '74HC04 / 74HC08 / 74HC32',
    category: 'Logic IC',
    pins: 'DIP-14: Chân 7 (GND), Chân 14 (Vcc = 5V)',
    keySpecs: '74HC04: 6 cổng NOT · 74HC08: 4 cổng AND · 74HC32: 4 cổng OR',
    application12: 'Thực hành cổng logic cơ bản và mạch báo cháy (Bài 21, 22, 23)',
  },
  {
    code: 'ATmega328P (Arduino Uno)',
    category: 'Vi điều khiển',
    pins: '14 chân Digital (6 PWM: 3,5,6,9,10,11) · 6 chân Analog (A0–A5)',
    keySpecs: '8-bit AVR 16 MHz · Flash 32 KB · ADC 10-bit · Nguồn 5V',
    application12: 'Lập trình điều chỉnh độ sáng LED theo quang trở LDR (Bài 24, 25, 26)',
  },
];
