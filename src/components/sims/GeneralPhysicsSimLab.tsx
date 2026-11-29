import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Flame, ShieldAlert, Sun, Zap } from 'lucide-react';
import { SimEngineType } from '../../data/simulations60';
import { SimTelemetrySnapshot } from '../../types/electrolab';
import { OscilloscopeCanvas } from '../OscilloscopeCanvas';

interface GeneralPhysicsSimLabProps {
  simId: number;
  simTitle: string;
  lessonRef: string;
  engineType: SimEngineType;
  variant: string;
  powerOn: boolean;
  running: boolean;
  showGraph: boolean;
  onTelemetry: (t: SimTelemetrySnapshot) => void;
}

const SQRT3 = Math.sqrt(3);

export const GeneralPhysicsSimLab: React.FC<GeneralPhysicsSimLabProps> = ({
  simId,
  simTitle,
  lessonRef,
  engineType,
  variant,
  powerOn,
  running,
  showGraph,
  onTelemetry,
}) => {
  // Shared numeric parameters (reused cleanly per engineType)
  const [voltage, setVoltage] = useState(12);
  const [r1, setR1] = useState(220);
  const [r2, setR2] = useState(330);
  const [capUf, setCapUf] = useState(470);
  const [indMh, setIndMh] = useState(100);
  const [freqHz, setFreqHz] = useState(50);
  const [potPct, setPotPct] = useState(50);
  const [forwardBias, setForwardBias] = useState(true);
  const [baseCurrentUa, setBaseCurrentUa] = useState(120);

  // AC & Power states
  const [acUrms, setAcUrms] = useState(220);
  const [cosPhi, setCosPhi] = useState(0.85);
  const [genRpm, setGenRpm] = useState(1500);
  const [polePairs, setPolePairs] = useState(2);
  const [n1Turns, setN1Turns] = useState(1000);
  const [n2Turns, setN2Turns] = useState(200);
  const [txPowerKw, setTxPowerKw] = useState(500);
  const [txVoltageKv, setTxVoltageKv] = useState(110);
  const [lineOhm, setLineOhm] = useState(12);
  const [irradiance, setIrradiance] = useState(800); // W/m2

  // Op-Amp states
  const [opVinPeak, setOpVinPeak] = useState(1.2);
  const [opRinK, setOpRinK] = useState(10);
  const [opRfK, setOpRfK] = useState(47);
  const [opVref, setOpVref] = useState(0.5);
  const [opVcc, setOpVcc] = useState(12);
  const [waveType, setWaveType] = useState<'sine' | 'square' | 'triangle'>('sine');

  // Logic states
  const [inA, setInA] = useState<0 | 1>(1);
  const [inB, setInB] = useState<0 | 1>(0);
  const [fireS1, setFireS1] = useState<0 | 1>(0); // Khói
  const [fireS2, setFireS2] = useState<0 | 1>(0); // Nhiệt
  const [fireBtn, setFireBtn] = useState<0 | 1>(0); // Nút khẩn
  const [fireEnable, setFireEnable] = useState<0 | 1>(1); // Công tắc E
  const [digitalByte, setDigitalByte] = useState(0b10110100);
  const [ttUserAnswers, setTtUserAnswers] = useState<Record<string, number>>({});
  const [ttGate, setTtGate] = useState<'AND' | 'OR' | 'NAND' | 'NOR' | 'XOR'>('NAND');

  // STEM Smart Project states
  const [envLux, setEnvLux] = useState(180);
  const [envSoilPct, setEnvSoilPct] = useState(32);
  const [envTemp, setEnvTemp] = useState(31);
  const [envSmokePpm, setEnvSmokePpm] = useState(120);
  const [envOccupied, setEnvOccupied] = useState(true);
  const [envWindowOpen, setEnvWindowOpen] = useState(false);

  // Reset sensible defaults when switching simId
  useEffect(() => {
    setVoltage(variant === 'led_resistor' ? 9 : variant === 'diode_bias' ? 5 : 12);
    setR1(variant === 'led_resistor' ? 330 : 220);
    setR2(330);
    setAcUrms(220);
    setOpVinPeak(1.2);
    setOpRinK(10);
    setOpRfK(47);
    setTtUserAnswers({});
  }, [simId, variant]);

  // Helper waveform generator for Op-Amp / Analog
  const sampleWave = (type: 'sine' | 'square' | 'triangle', phaseRad: number): number => {
    const s = Math.sin(phaseRad);
    if (type === 'sine') return s;
    if (type === 'square') return s >= 0 ? 1 : -1;
    // triangle
    return (2 / Math.PI) * Math.asin(s);
  };

  // Compute physics & oscilloscope data by engineType
  const computed = useMemo(() => {
    const faults: { severity: 'error' | 'warning' | 'info'; message: string }[] = [];
    const measurements: { label: string; value: string; unit?: string }[] = [];
    const parameters: Record<string, string | number | boolean> = {};
    let scopeTitle = 'Đồ thị tín hiệu';
    let scopeSubtitle = '';
    let timeAxisMs: number[] = [];
    let channels: { label: string; color: string; unit: string; values: number[] }[] = [];
    let yMin = -15;
    let yMax = 15;
    let animateScroll = running;

    const uActive = powerOn ? voltage : 0;

    if (engineType === 'dc_parametric') {
      parameters['Nguồn U'] = `${voltage} V`;
      if (variant === 'series_resistors') {
        const rTd = r1 + r2;
        const iA = uActive / rTd;
        const u1 = iA * r1;
        const u2 = iA * r2;
        const pW = uActive * iA;
        parameters['R1'] = `${r1} Ω`;
        parameters['R2'] = `${r2} Ω`;
        measurements.push(
          { label: 'R tương đương', value: rTd.toFixed(1), unit: 'Ω' },
          { label: 'Dòng điện I', value: (iA * 1000).toFixed(2), unit: 'mA' },
          { label: 'Điện áp U1', value: u1.toFixed(2), unit: 'V' },
          { label: 'Điện áp U2', value: u2.toFixed(2), unit: 'V' },
          { label: 'Công suất P', value: (pW * 1000).toFixed(1), unit: 'mW' }
        );
        timeAxisMs = Array.from({ length: 100 }, (_, i) => i * 0.2);
        channels = [
          { label: 'U nguồn', color: '#38bdf8', unit: 'V', values: timeAxisMs.map(() => uActive) },
          { label: 'U1', color: '#f59e0b', unit: 'V', values: timeAxisMs.map(() => u1) },
          { label: 'U2', color: '#10b981', unit: 'V', values: timeAxisMs.map(() => u2) },
        ];
        yMin = 0;
        yMax = Math.max(15, voltage + 2);
        scopeTitle = 'Phân bố điện áp trong mạch nối tiếp (U = U1 + U2)';
        animateScroll = false;
      } else if (variant === 'parallel_resistors') {
        const rTd = (r1 * r2) / (r1 + r2);
        const i1 = uActive / r1;
        const i2 = uActive / r2;
        const iTotal = i1 + i2;
        parameters['R1'] = `${r1} Ω`;
        parameters['R2'] = `${r2} Ω`;
        measurements.push(
          { label: 'R tương đương', value: rTd.toFixed(2), unit: 'Ω' },
          { label: 'Dòng I1', value: (i1 * 1000).toFixed(2), unit: 'mA' },
          { label: 'Dòng I2', value: (i2 * 1000).toFixed(2), unit: 'mA' },
          { label: 'Dòng tổng I', value: (iTotal * 1000).toFixed(2), unit: 'mA' },
          { label: 'Công suất P', value: (uActive * iTotal).toFixed(3), unit: 'W' }
        );
        timeAxisMs = Array.from({ length: 100 }, (_, i) => i * 0.2);
        channels = [
          { label: 'I tổng (mA)', color: '#38bdf8', unit: 'mA', values: timeAxisMs.map(() => iTotal * 1000) },
          { label: 'I1 (mA)', color: '#f59e0b', unit: 'mA', values: timeAxisMs.map(() => i1 * 1000) },
          { label: 'I2 (mA)', color: '#10b981', unit: 'mA', values: timeAxisMs.map(() => i2 * 1000) },
        ];
        yMin = 0;
        yMax = Math.max(100, iTotal * 1200);
        scopeTitle = 'Phân bố dòng điện mạch song song (I = I1 + I2)';
        animateScroll = false;
      } else if (variant === 'potentiometer') {
        const rTotal = Math.max(100, r1 * 10);
        const alpha = potPct / 100;
        const uOut = uActive * alpha;
        const iPot = uActive / rTotal;
        parameters['R toàn phần'] = `${rTotal} Ω`;
        parameters['Vị trí con chạy'] = `${potPct}%`;
        measurements.push(
          { label: 'Điện áp U_ra', value: uOut.toFixed(2), unit: 'V' },
          { label: 'R nhánh dưới', value: (rTotal * alpha).toFixed(0), unit: 'Ω' },
          { label: 'Dòng qua biến trở', value: (iPot * 1000).toFixed(2), unit: 'mA' },
          { label: 'Tỉ lệ chia áp', value: `${potPct}%` }
        );
        timeAxisMs = Array.from({ length: 100 }, (_, i) => i * 0.2);
        channels = [
          { label: 'U nguồn', color: '#38bdf8', unit: 'V', values: timeAxisMs.map(() => uActive) },
          { label: 'U_ra (con chạy)', color: '#f59e0b', unit: 'V', values: timeAxisMs.map(() => uOut) },
        ];
        yMin = 0;
        yMax = Math.max(15, voltage + 2);
        scopeTitle = 'Điện áp ra theo vị trí con chạy biến trở';
        animateScroll = false;
      } else if (variant === 'rc_transient') {
        const tauMs = r1 * (capUf * 1e-6) * 1000;
        const tMax = Math.max(50, tauMs * 5);
        timeAxisMs = Array.from({ length: 120 }, (_, i) => (i / 119) * tMax);
        const ucVals = timeAxisMs.map((t) => uActive * (1 - Math.exp(-t / Math.max(1e-3, tauMs))));
        const iVals = timeAxisMs.map((t) => (uActive / r1) * Math.exp(-t / Math.max(1e-3, tauMs)) * 1000);
        parameters['R'] = `${r1} Ω`;
        parameters['C'] = `${capUf} µF`;
        measurements.push(
          { label: 'Hằng số thời gian τ', value: tauMs.toFixed(1), unit: 'ms' },
          { label: 'Thời gian nạp đầy (5τ)', value: (5 * tauMs).toFixed(1), unit: 'ms' },
          { label: 'Uc tại t = τ (63.2%)', value: (0.632 * uActive).toFixed(2), unit: 'V' },
          { label: 'Dòng nạp ban đầu I0', value: ((uActive / r1) * 1000).toFixed(1), unit: 'mA' }
        );
        channels = [
          { label: 'Điện áp tụ Uc (V)', color: '#38bdf8', unit: 'V', values: ucVals },
          { label: 'Dòng nạp I (mA)', color: '#f59e0b', unit: 'mA', values: iVals },
        ];
        yMin = 0;
        yMax = Math.max(voltage + 2, (uActive / r1) * 1100, 20);
        scopeTitle = 'Đường cong nạp tụ điện RC: Uc(t) = U(1 - e^(-t/τ))';
        animateScroll = false;
      } else if (variant === 'rl_inductor') {
        const tauMs = ((indMh * 1e-3) / Math.max(1, r1)) * 1000;
        const iMaxMa = (uActive / r1) * 1000;
        const xl = 2 * Math.PI * freqHz * (indMh * 1e-3);
        const tMax = Math.max(10, tauMs * 5);
        timeAxisMs = Array.from({ length: 120 }, (_, i) => (i / 119) * tMax);
        const iVals = timeAxisMs.map((t) => iMaxMa * (1 - Math.exp(-t / Math.max(1e-4, tauMs))));
        const ulVals = timeAxisMs.map((t) => uActive * Math.exp(-t / Math.max(1e-4, tauMs)));
        parameters['L'] = `${indMh} mH`;
        parameters['R'] = `${r1} Ω`;
        parameters['f'] = `${freqHz} Hz`;
        measurements.push(
          { label: 'Hằng số τ = L/R', value: tauMs.toFixed(2), unit: 'ms' },
          { label: 'Cảm kháng ZL = 2πfL', value: xl.toFixed(2), unit: 'Ω' },
          { label: 'Dòng xác lập I∞', value: iMaxMa.toFixed(1), unit: 'mA' }
        );
        channels = [
          { label: 'Dòng qua cuộn cảm (mA)', color: '#34d399', unit: 'mA', values: iVals },
          { label: 'Điện áp tự cảm uL (V)', color: '#f472b6', unit: 'V', values: ulVals },
        ];
        yMin = 0;
        yMax = Math.max(iMaxMa * 1.15, voltage + 2, 15);
        scopeTitle = 'Đáp ứng dòng điện qua cuộn cảm RL';
        animateScroll = false;
      } else if (variant === 'diode_bias') {
        const vf = 0.7;
        const iA = forwardBias && uActive > vf ? (uActive - vf) / r1 : 0;
        if (!forwardBias && powerOn) {
          faults.push({
            severity: 'info',
            message: 'Diode đang phân cực ngược (U_AK < 0): chặn dòng điện, I ≈ 0 mA.',
          });
        }
        parameters['Chế độ phân cực'] = forwardBias ? 'Phân cực thuận' : 'Phân cực ngược';
        parameters['R hạn dòng'] = `${r1} Ω`;
        measurements.push(
          { label: 'Điện áp rơi U_D', value: forwardBias && powerOn ? Math.min(uActive, vf).toFixed(2) : (-uActive).toFixed(2), unit: 'V' },
          { label: 'Dòng điện I_D', value: (iA * 1000).toFixed(2), unit: 'mA' },
          { label: 'Trạng thái', value: iA > 0 ? 'Dẫn điện (Si ~0.7V)' : 'Khoá (không dẫn)' }
        );
        timeAxisMs = Array.from({ length: 100 }, (_, i) => i * 0.05);
        const curve = timeAxisMs.map((v) => (v > 0.7 ? ((v - 0.7) / r1) * 1000 : 0));
        channels = [{ label: 'Đặc tuyến I(U) (mA)', color: '#38bdf8', unit: 'mA', values: curve }];
        yMin = 0;
        yMax = Math.max(30, ((5 - 0.7) / r1) * 1200);
        scopeTitle = 'Đặc tuyến Vôn - Ampe của Diode bán dẫn Silic (U_ngưỡng ≈ 0.7V)';
        animateScroll = false;
      } else if (variant === 'led_resistor') {
        const vLed = 2.0;
        const iMa = uActive > vLed ? ((uActive - vLed) / Math.max(1, r1)) * 1000 : 0;
        const rRecommended = Math.max(0, Math.round((voltage - vLed) / 0.02));
        if (iMa > 30) {
          faults.push({
            severity: 'error',
            message: `Quá dòng LED (${iMa.toFixed(1)} mA > 30 mA)! Tăng điện trở hạn dòng tối thiểu ${rRecommended} Ω.`,
          });
        } else if (powerOn && uActive <= vLed) {
          faults.push({
            severity: 'warning',
            message: 'Điện áp nguồn nhỏ hơn điện áp ngưỡng LED (2.0V), đèn không sáng.',
          });
        }
        parameters['Điện trở hạn dòng R'] = `${r1} Ω`;
        measurements.push(
          { label: 'Dòng qua LED', value: iMa.toFixed(2), unit: 'mA' },
          { label: 'Sụt áp trên R', value: Math.max(0, uActive - vLed).toFixed(2), unit: 'V' },
          { label: 'R khuyến nghị (20mA)', value: `${rRecommended}`, unit: 'Ω' },
          { label: 'Trạng thái LED', value: iMa > 30 ? 'QUÁ DÒNG / HỎNG' : iMa > 2 ? 'SÁNG AN TOÀN' : 'TẮT' }
        );
        timeAxisMs = Array.from({ length: 80 }, (_, i) => i * 0.25);
        channels = [
          { label: 'Dòng LED I (mA)', color: iMa > 30 ? '#ef4444' : '#22c55e', unit: 'mA', values: timeAxisMs.map(() => iMa) },
          { label: 'Ngưỡng an toàn (20mA)', color: '#f59e0b', unit: 'mA', values: timeAxisMs.map(() => 20) },
        ];
        yMin = 0;
        yMax = Math.max(40, iMa * 1.25);
        scopeTitle = 'Giám sát dòng điện an toàn qua LED và điện trở hạn dòng';
        animateScroll = false;
      } else if (variant === 'transistor_switch') {
        const beta = 100;
        const ibA = powerOn ? baseCurrentUa * 1e-6 : 0;
        const icMax = uActive / Math.max(10, r1);
        const icA = Math.min(icMax, beta * ibA);
        const vce = Math.max(0.2, uActive - icA * r1);
        const mode = !powerOn || ibA < 1e-6 ? 'NGẮT (Cut-off)' : icA >= icMax * 0.96 ? 'BÃO HOÀ (Bật tải)' : 'KHUẾCH ĐẠI';
        parameters['Dòng cực B (Ib)'] = `${baseCurrentUa} µA`;
        parameters['Hệ số β'] = beta;
        parameters['R tải cực C'] = `${r1} Ω`;
        measurements.push(
          { label: 'Dòng cực C (Ic)', value: (icA * 1000).toFixed(2), unit: 'mA' },
          { label: 'Điện áp V_CE', value: vce.toFixed(2), unit: 'V' },
          { label: 'Chế độ làm việc', value: mode }
        );
        timeAxisMs = Array.from({ length: 80 }, (_, i) => i * 0.25);
        channels = [
          { label: 'Dòng tải Ic (mA)', color: '#38bdf8', unit: 'mA', values: timeAxisMs.map(() => icA * 1000) },
          { label: 'Điện áp Vce (V)', color: '#f472b6', unit: 'V', values: timeAxisMs.map(() => vce) },
        ];
        yMin = 0;
        yMax = Math.max(icMax * 1100, voltage + 2, 20);
        scopeTitle = 'Chế độ khoá điện tử & khuếch đại của Transistor NPN (β = 100)';
        animateScroll = false;
      } else {
        // virtual_multimeter
        const iA = uActive / Math.max(1, r1);
        const pW = uActive * iA;
        parameters['Thang đo'] = 'DCV / DCA / Ω';
        parameters['Điện trở mẫu R'] = `${r1} Ω`;
        measurements.push(
          { label: 'Vôn kế DC (U)', value: uActive.toFixed(2), unit: 'V' },
          { label: 'Ampe kế DC (I)', value: (iA * 1000).toFixed(2), unit: 'mA' },
          { label: 'Ôm kế (R)', value: r1.toFixed(1), unit: 'Ω' },
          { label: 'Công suất P', value: (pW * 1000).toFixed(1), unit: 'mW' }
        );
        timeAxisMs = Array.from({ length: 80 }, (_, i) => i * 0.25);
        channels = [{ label: 'Điện áp đo U (V)', color: '#38bdf8', unit: 'V', values: timeAxisMs.map(() => uActive) }];
        yMin = 0;
        yMax = Math.max(15, voltage + 2);
        scopeTitle = 'Tín hiệu điện áp đo trên đồng hồ vạn năng số';
        animateScroll = false;
      }
    } else if (engineType === 'ac_power') {
      const uEff = powerOn ? acUrms : 0;
      const uPeak = uEff * Math.SQRT2;
      const n = 160;
      const totalMs = 40; // 2 cycles at 50Hz
      timeAxisMs = Array.from({ length: n }, (_, i) => (i / (n - 1)) * totalMs);

      if (variant === 'ac_1phase') {
        const iEff = uEff / Math.max(10, r1);
        const pAct = uEff * iEff * cosPhi;
        parameters['U hiệu dụng'] = `${acUrms} V`;
        parameters['Tần số f'] = `${freqHz} Hz`;
        parameters['cosφ'] = cosPhi;
        measurements.push(
          { label: 'U cực đại (U0)', value: uPeak.toFixed(1), unit: 'V' },
          { label: 'Chu kì T = 1/f', value: (1000 / freqHz).toFixed(1), unit: 'ms' },
          { label: 'Dòng tải I', value: iEff.toFixed(2), unit: 'A' },
          { label: 'Công suất P', value: pAct.toFixed(1), unit: 'W' }
        );
        const phi = Math.acos(cosPhi);
        channels = [
          {
            label: 'u(t) (V)',
            color: '#38bdf8',
            unit: 'V',
            values: timeAxisMs.map((t) => uPeak * Math.sin(2 * Math.PI * freqHz * (t / 1000))),
          },
          {
            label: 'i(t) × 40 (A)',
            color: '#f59e0b',
            unit: '×40A',
            values: timeAxisMs.map((t) => iEff * Math.SQRT2 * 40 * Math.sin(2 * Math.PI * freqHz * (t / 1000) - phi)),
          },
        ];
        yMin = -Math.max(350, uPeak * 1.15);
        yMax = Math.max(350, uPeak * 1.15);
        scopeTitle = 'Sóng điện áp và dòng điện xoay chiều 1 pha';
      } else if (variant === 'ac_3phase_wave' || variant === 'ac_3phase_y' || variant === 'ac_3phase_delta') {
        const isDelta = variant === 'ac_3phase_delta';
        const uPhase = uEff;
        const uLine = isDelta ? uPhase : uPhase * SQRT3;
        const iPhase = (isDelta ? uLine : uPhase) / Math.max(10, r1);
        const iLine = isDelta ? iPhase * SQRT3 : iPhase;
        const p3 = SQRT3 * uLine * iLine * cosPhi;
        parameters['Kiểu nối tải'] = isDelta ? 'Tam giác (Δ)' : 'Hình sao (Y)';
        parameters['U pha'] = `${uPhase.toFixed(0)} V`;
        parameters['R mỗi pha'] = `${r1} Ω`;
        measurements.push(
          { label: 'Điện áp dây Ud', value: uLine.toFixed(1), unit: 'V' },
          { label: 'Dòng pha Ip', value: iPhase.toFixed(2), unit: 'A' },
          { label: 'Dòng dây Id', value: iLine.toFixed(2), unit: 'A' },
          { label: 'Công suất 3 pha P', value: (p3 / 1000).toFixed(2), unit: 'kW' }
        );
        channels = [
          {
            label: 'Pha A (0°)',
            color: '#f59e0b',
            unit: 'V',
            values: timeAxisMs.map((t) => uPeak * Math.sin(2 * Math.PI * freqHz * (t / 1000))),
          },
          {
            label: 'Pha B (-120°)',
            color: '#10b981',
            unit: 'V',
            values: timeAxisMs.map((t) => uPeak * Math.sin(2 * Math.PI * freqHz * (t / 1000) - (2 * Math.PI) / 3)),
          },
          {
            label: 'Pha C (+120°)',
            color: '#ef4444',
            unit: 'V',
            values: timeAxisMs.map((t) => uPeak * Math.sin(2 * Math.PI * freqHz * (t / 1000) + (2 * Math.PI) / 3)),
          },
        ];
        yMin = -Math.max(350, uPeak * 1.15);
        yMax = Math.max(350, uPeak * 1.15);
        scopeTitle = `Đồ thị 3 pha lệch nhau 120° (${isDelta ? 'Nối Tam giác Δ' : 'Nối Hình sao Y'})`;
      } else if (variant === 'generator') {
        const fGen = (polePairs * genRpm) / 60;
        const ePeak = powerOn ? 220 * Math.SQRT2 * (fGen / 50) : 0;
        parameters['Tốc độ rôto n'] = `${genRpm} vòng/phút`;
        parameters['Số đôi cực p'] = polePairs;
        measurements.push(
          { label: 'Tần số f = p·n/60', value: fGen.toFixed(1), unit: 'Hz' },
          { label: 'Chu kì T', value: fGen > 0 ? (1000 / fGen).toFixed(1) : '—', unit: 'ms' },
          { label: 'SĐĐ hiệu dụng E', value: (ePeak / Math.SQRT2).toFixed(1), unit: 'V' }
        );
        channels = [
          {
            label: 'e(t) máy phát (V)',
            color: '#38bdf8',
            unit: 'V',
            values: timeAxisMs.map((t) => ePeak * Math.sin(2 * Math.PI * fGen * (t / 1000))),
          },
        ];
        yMin = -Math.max(380, ePeak * 1.15);
        yMax = Math.max(380, ePeak * 1.15);
        scopeTitle = 'Sức điện động xoay chiều tạo bởi máy phát điện (f = p·n / 60)';
      } else if (variant === 'transformer') {
        const ratio = n2Turns / Math.max(1, n1Turns);
        const u2 = uEff * ratio;
        const i2 = u2 / Math.max(10, r1);
        const i1 = i2 * ratio;
        parameters['N1 sơ cấp'] = `${n1Turns} vòng`;
        parameters['N2 thứ cấp'] = `${n2Turns} vòng`;
        measurements.push(
          { label: 'Tỉ số biến áp k = N2/N1', value: ratio.toFixed(3) },
          { label: 'Điện áp thứ cấp U2', value: u2.toFixed(1), unit: 'V' },
          { label: 'Dòng sơ cấp I1', value: i1.toFixed(2), unit: 'A' },
          { label: 'Dòng thứ cấp I2', value: i2.toFixed(2), unit: 'A' },
          { label: 'Loại máy', value: ratio < 1 ? 'Hạ áp' : ratio > 1 ? 'Tăng áp' : 'Cách li 1:1' }
        );
        channels = [
          {
            label: 'U1 sơ cấp (V)',
            color: '#38bdf8',
            unit: 'V',
            values: timeAxisMs.map((t) => uPeak * Math.sin(2 * Math.PI * 50 * (t / 1000))),
          },
          {
            label: 'U2 thứ cấp (V)',
            color: '#10b981',
            unit: 'V',
            values: timeAxisMs.map((t) => u2 * Math.SQRT2 * Math.sin(2 * Math.PI * 50 * (t / 1000))),
          },
        ];
        const peakMax = Math.max(uPeak, u2 * Math.SQRT2, 50);
        yMin = -peakMax * 1.15;
        yMax = peakMax * 1.15;
        scopeTitle = 'So sánh sóng điện áp sơ cấp U1 và thứ cấp U2';
      } else if (variant === 'power_transmission') {
        const pW = powerOn ? txPowerKw * 1000 : 0;
        const uV = txVoltageKv * 1000;
        const iLine = uV > 0 ? pW / (uV * cosPhi) : 0;
        const deltaPW = iLine * iLine * lineOhm;
        const effPct = pW > 0 ? Math.max(0, ((pW - deltaPW) / pW) * 100) : 0;
        if (deltaPW > pW * 0.25 && powerOn) {
          faults.push({
            severity: 'warning',
            message: `Tổn hao công suất cao (${((deltaPW / Math.max(1, pW)) * 100).toFixed(1)}%). Hãy nâng điện áp truyền tải U để giảm ΔP theo bình phương U.`,
          });
        }
        parameters['Công suất phát P'] = `${txPowerKw} kW`;
        parameters['Điện áp đường dây U'] = `${txVoltageKv} kV`;
        parameters['Điện trở dây R_dây'] = `${lineOhm} Ω`;
        measurements.push(
          { label: 'Dòng điện đường dây I', value: iLine.toFixed(2), unit: 'A' },
          { label: 'Tổn hao ΔP = I²R', value: (deltaPW / 1000).toFixed(2), unit: 'kW' },
          { label: 'Hiệu suất truyền tải', value: effPct.toFixed(2), unit: '%' }
        );
        // Plot ΔP vs Voltage (22kV..220kV)
        timeAxisMs = Array.from({ length: 80 }, (_, i) => 22 + (i / 79) * 198);
        const lossCurve = timeAxisMs.map((kv) => {
          const iv = pW / (kv * 1000 * cosPhi);
          return Math.min(txPowerKw, (iv * iv * lineOhm) / 1000);
        });
        channels = [{ label: 'Tổn hao ΔP (kW) theo U (22→220kV)', color: '#f43f5e', unit: 'kW', values: lossCurve }];
        yMin = 0;
        yMax = Math.max(20, Math.min(txPowerKw, lossCurve[0] * 1.1));
        scopeTitle = 'Đồ thị giảm tổn hao ΔP = (P²·R)/(U²·cos²φ) khi tăng điện áp truyền tải';
        animateScroll = false;
      } else {
        // solar_pv
        const pMaxPanel = 450; // 450Wp panel
        const pOut = powerOn ? pMaxPanel * (irradiance / 1000) * (1 - Math.max(0, envTemp - 25) * 0.004) : 0;
        const uMpp = powerOn ? 34.5 * (1 - Math.max(0, envTemp - 25) * 0.003) : 0;
        const iMpp = uMpp > 0 ? pOut / uMpp : 0;
        parameters['Bức xạ mặt trời'] = `${irradiance} W/m²`;
        parameters['Nhiệt độ tấm pin'] = `${envTemp} °C`;
        measurements.push(
          { label: 'Công suất phát DC', value: pOut.toFixed(1), unit: 'W' },
          { label: 'Điện áp điểm MPP', value: uMpp.toFixed(1), unit: 'V' },
          { label: 'Dòng điện I_MPP', value: iMpp.toFixed(2), unit: 'A' },
          { label: 'Sản lượng 5h nắng', value: ((pOut * 5) / 1000).toFixed(2), unit: 'kWh' }
        );
        timeAxisMs = Array.from({ length: 80 }, (_, i) => (i / 79) * 42);
        const pCurve = timeAxisMs.map((v) => {
          if (!powerOn || v > 40) return 0;
          const cur = iMpp * (1 - Math.pow(v / 40, 8));
          return Math.max(0, v * cur);
        });
        channels = [{ label: 'Đặc tuyến công suất P-V (W)', color: '#f59e0b', unit: 'W', values: pCurve }];
        yMin = 0;
        yMax = 500;
        scopeTitle = 'Đặc tuyến công suất P–V của pin mặt trời (điểm làm việc cực đại MPP)';
        animateScroll = false;
      }
    } else if (engineType === 'analog_rectifier') {
      const n = 160;
      const totalMs = 40;
      timeAxisMs = Array.from({ length: n }, (_, i) => (i / (n - 1)) * totalMs);
      const vPeak = powerOn ? voltage : 0;
      const vinArr = timeAxisMs.map((t) => vPeak * Math.sin(2 * Math.PI * freqHz * (t / 1000)));
      let voutArr = vinArr;

      if (variant === 'half_wave') {
        voutArr = vinArr.map((v) => (v > 0.7 ? v - 0.7 : 0));
        const udc = Math.max(0, (vPeak - 0.7) / Math.PI);
        measurements.push(
          { label: 'U đỉnh thứ cấp', value: vPeak.toFixed(2), unit: 'V' },
          { label: 'U_DC trung bình', value: udc.toFixed(2), unit: 'V' },
          { label: 'Tần số gợn sóng', value: `${freqHz}`, unit: 'Hz' }
        );
        scopeTitle = 'Chỉnh lưu nửa chu kì (1 Diode Silic)';
      } else if (variant === 'full_wave_bridge') {
        voutArr = vinArr.map((v) => Math.max(0, Math.abs(v) - 1.4));
        const udc = Math.max(0, (2 * (vPeak - 1.4)) / Math.PI);
        measurements.push(
          { label: 'U đỉnh sau cầu', value: Math.max(0, vPeak - 1.4).toFixed(2), unit: 'V' },
          { label: 'U_DC trung bình', value: udc.toFixed(2), unit: 'V' },
          { label: 'Tần số gợn sóng', value: `${freqHz * 2}`, unit: 'Hz' }
        );
        scopeTitle = 'Chỉnh lưu cả chu kì dùng cầu 4 Diode';
      } else if (variant === 'cap_filter') {
        const vMax = Math.max(0, vPeak - 1.4);
        const iLoad = vMax / Math.max(50, r1);
        const deltaU = Math.min(vMax, iLoad / (2 * freqHz * (capUf * 1e-6)));
        voutArr = timeAxisMs.map((t) => {
          const halfT = 1000 / (2 * freqHz);
          const local = (t % halfT) / halfT;
          return Math.max(0, vMax - deltaU * local);
        });
        measurements.push(
          { label: 'Độ gợn ΔU = I/(2fC)', value: deltaU.toFixed(2), unit: 'V' },
          { label: 'U_DC sau lọc', value: Math.max(0, vMax - deltaU / 2).toFixed(2), unit: 'V' },
          { label: 'Dòng tải I_tải', value: (iLoad * 1000).toFixed(1), unit: 'mA' }
        );
        scopeTitle = 'Mạch lọc nguồn dùng tụ điện (giảm độ gợn ΔU)';
      } else if (variant === 'ac_current_detector') {
        const iPeak = vPeak / Math.max(10, r1);
        const detected = powerOn && iPeak > 0.05;
        voutArr = vinArr.map((v) => (Math.abs(v / Math.max(10, r1)) > 0.05 ? 5 : 0));
        measurements.push(
          { label: 'Dòng xoay chiều đỉnh', value: (iPeak * 1000).toFixed(1), unit: 'mA' },
          { label: 'Cảnh báo có dòng AC', value: detected ? 'PHÁT HIỆN DÒNG AC' : 'KHÔNG CÓ DÒNG' }
        );
        scopeTitle = 'Cảm ứng phát hiện dòng điện xoay chiều không tiếp xúc';
      } else {
        // analog_signal
        voutArr = timeAxisMs.map((t) => vPeak * sampleWave(waveType, 2 * Math.PI * freqHz * (t / 1000)));
        measurements.push(
          { label: 'Biên độ đỉnh A', value: vPeak.toFixed(2), unit: 'V' },
          { label: 'Tần số f', value: `${freqHz}`, unit: 'Hz' },
          { label: 'Chu kì T = 1/f', value: (1000 / freqHz).toFixed(2), unit: 'ms' }
        );
        scopeTitle = 'Máy phát tín hiệu tương tự liên tục theo thời gian';
      }

      parameters['Biên độ nguồn'] = `${voltage} V`;
      parameters['Tần số f'] = `${freqHz} Hz`;
      channels = [
        { label: 'Tín hiệu vào u_vào', color: '#38bdf8', unit: 'V', values: vinArr },
        { label: 'Tín hiệu ra u_ra', color: '#10b981', unit: 'V', values: voutArr },
      ];
      yMin = -Math.max(15, voltage * 1.25);
      yMax = Math.max(15, voltage * 1.25);
    } else if (engineType === 'opamp_lab') {
      const vSat = Math.max(1, opVcc - 1.2);
      const n = 160;
      const totalMs = 40;
      timeAxisMs = Array.from({ length: n }, (_, i) => (i / (n - 1)) * totalMs);
      const vinArr = timeAxisMs.map((t) =>
        powerOn ? opVinPeak * sampleWave(waveType, 2 * Math.PI * freqHz * (t / 1000)) : 0
      );
      let gain = 1;
      let voutArr: number[] = [];
      let saturated = false;

      if (variant === 'inverting') {
        gain = -(opRfK / Math.max(0.5, opRinK));
        voutArr = vinArr.map((v) => {
          const raw = gain * v;
          if (Math.abs(raw) >= vSat) saturated = true;
          return Math.max(-vSat, Math.min(vSat, raw));
        });
        scopeTitle = 'Op-Amp khuếch đại đảo: U_ra = -(Rf / R1) · U_vào (lệch pha 180°)';
      } else if (variant === 'non-inverting') {
        gain = 1 + opRfK / Math.max(0.5, opRinK);
        voutArr = vinArr.map((v) => {
          const raw = gain * v;
          if (Math.abs(raw) >= vSat) saturated = true;
          return Math.max(-vSat, Math.min(vSat, raw));
        });
        scopeTitle = 'Op-Amp khuếch đại không đảo: U_ra = (1 + Rf / R1) · U_vào (cùng pha)';
      } else {
        // comparator
        voutArr = vinArr.map((v) => (powerOn ? (v >= opVref ? vSat : -vSat) : 0));
        scopeTitle = 'Op-Amp mạch so sánh điện áp (Comparator)';
      }

      if (saturated && variant !== 'comparator') {
        faults.push({
          severity: 'warning',
          message: `Tín hiệu ngõ ra bị cắt đỉnh bão hoà ở ±${vSat.toFixed(1)}V (giới hạn nguồn ±${opVcc}V). Giảm U_vào hoặc tỉ số Rf/R1.`,
        });
      }

      parameters['Dạng sóng vào'] = waveType === 'sine' ? 'Sin' : waveType === 'square' ? 'Vuông' : 'Tam giác';
      parameters['U_vào đỉnh'] = `${opVinPeak} V`;
      parameters['Nguồn nuôi ±Vcc'] = `±${opVcc} V`;
      if (variant === 'comparator') {
        parameters['Ngưỡng U_ref'] = `${opVref} V`;
      } else {
        parameters['R1'] = `${opRinK} kΩ`;
        parameters['Rf'] = `${opRfK} kΩ`;
      }

      const maxOut = Math.max(...voutArr.map(Math.abs), 0);
      measurements.push(
        { label: variant === 'comparator' ? 'Ngưỡng U_ref' : 'Hệ số khuếch đại Av', value: variant === 'comparator' ? `${opVref.toFixed(2)} V` : gain.toFixed(2) },
        { label: 'Biên độ U_vào', value: (powerOn ? opVinPeak : 0).toFixed(2), unit: 'V' },
        { label: 'Biên độ U_ra', value: maxOut.toFixed(2), unit: 'V' },
        { label: 'Trạng thái', value: variant === 'comparator' ? 'Bão hoà ±Vsat' : saturated ? 'BỊ CẮT ĐỈNH BÃO HOÀ' : 'Khuếch đại tuyến tính' }
      );

      channels = [
        { label: 'U_vào (V)', color: '#38bdf8', unit: 'V', values: vinArr },
        { label: 'U_ra (V)', color: '#f472b6', unit: 'V', values: voutArr },
      ];
      if (variant === 'comparator') {
        channels.push({ label: 'U_ref (V)', color: '#f59e0b', unit: 'V', values: timeAxisMs.map(() => opVref) });
      }
      yMin = -(opVcc + 1);
      yMax = opVcc + 1;
      scopeSubtitle = 'Mô hình Op-Amp lí tưởng có giới hạn bão hoà thực tế ±(Vcc - 1.2V).';
    } else if (engineType === 'logic_lab') {
      const computeGate = (g: string, a: 0 | 1, b: 0 | 1): 0 | 1 => {
        switch (g) {
          case 'gate_AND':
          case 'AND': return a && b ? 1 : 0;
          case 'gate_OR':
          case 'OR': return a || b ? 1 : 0;
          case 'gate_NOT': return a ? 0 : 1;
          case 'gate_NAND':
          case 'NAND': return a && b ? 0 : 1;
          case 'gate_NOR':
          case 'NOR': return a || b ? 0 : 1;
          case 'gate_XOR':
          case 'XOR': return a !== b ? 1 : 0;
          default: return 0;
        }
      };

      if (variant === 'fire_alarm_23') {
        const yAlarm: 0 | 1 = powerOn && fireEnable === 1 && (fireS1 === 1 || fireS2 === 1 || fireBtn === 1) ? 1 : 0;
        parameters['S1 (Khói)'] = fireS1;
        parameters['S2 (Nhiệt)'] = fireS2;
        parameters['B (Nút khẩn)'] = fireBtn;
        parameters['E (Cho phép)'] = fireEnable;
        measurements.push(
          { label: 'Biểu thức logic', value: 'Y = (S1 + S2 + B) · E' },
          { label: 'Ngõ ra báo cháy Y', value: yAlarm ? '1 — KÍCH HOẠT CÒI & ĐÈN' : '0 — AN TOÀN' }
        );
        if (yAlarm === 1) {
          faults.push({ severity: 'error', message: 'CẢNH BÁO CHÁY ĐANG KÍCH HOẠT (Y = 1)!' });
        }
      } else if (variant === 'digital_signal') {
        const bits = digitalByte.toString(2).padStart(8, '0');
        parameters['Chuỗi 8-bit'] = bits;
        parameters['Giá trị thập phân'] = digitalByte;
        measurements.push(
          { label: 'Mã nhị phân 8-bit', value: bits },
          { label: 'Hệ thập phân (DEC)', value: `${digitalByte}` },
          { label: 'Hệ thập lục phân (HEX)', value: `0x${digitalByte.toString(16).toUpperCase().padStart(2, '0')}` }
        );
        timeAxisMs = Array.from({ length: 80 }, (_, i) => i * 0.25);
        const sigVals = timeAxisMs.map((_, idx) => {
          const bitIdx = Math.min(7, Math.floor((idx / 80) * 8));
          return powerOn && bits[bitIdx] === '1' ? 5 : 0;
        });
        channels = [{ label: 'Tín hiệu số TTL (0V / 5V)', color: '#34d399', unit: 'V', values: sigVals }];
        yMin = -0.5;
        yMax = 5.5;
        scopeTitle = 'Biểu đồ thời gian tín hiệu số 8-bit (Mức 0 = 0V, Mức 1 = 5V)';
        animateScroll = false;
      } else {
        const gKey = variant === 'truth_table_builder' ? ttGate : variant;
        const outY = powerOn ? computeGate(gKey, inA, inB) : 0;
        parameters['Ngõ vào A'] = inA;
        if (variant !== 'gate_NOT') parameters['Ngõ vào B'] = inB;
        measurements.push(
          { label: 'Ngõ ra Y', value: `${outY} (${outY ? '5V HIGH' : '0V LOW'})` }
        );
      }
    } else {
      // stem_smart (Sims #56..60)
      const lampOn = powerOn && (variant === 'smart_lighting' || variant === 'smart_house_stem' || variant === 'classroom_energy_saver')
        ? envOccupied && envLux < 350
        : false;
      const fanOn = powerOn && envTemp >= 30 && (variant === 'smart_house_stem' || variant === 'classroom_energy_saver' ? envOccupied : true);
      const pumpOn = powerOn && variant === 'auto_watering' && envSoilPct < 40;
      const fireAlarm = powerOn && (variant === 'smart_fire_stem' || variant === 'smart_house_stem') && (envSmokePpm >= 300 || envTemp >= 55);

      const loadW =
        (lampOn ? 120 : 0) +
        (fanOn ? 180 : 0) +
        (pumpOn ? 250 : 0) +
        (fireAlarm ? 30 : 0);
      const savedKwhPerDay = !envOccupied && powerOn ? 2.4 : envLux >= 350 && powerOn ? 0.96 : 0;

      if (fireAlarm) {
        faults.push({
          severity: 'error',
          message: `CẢNH BÁO CHÁY STEM: Khói ${envSmokePpm} ppm / Nhiệt ${envTemp}°C vượt ngưỡng an toàn!`,
        });
      }
      if (variant === 'classroom_energy_saver' && !envOccupied && loadW === 0 && powerOn) {
        faults.push({
          severity: 'info',
          message: 'Phòng học không có người — hệ thống tự động ngắt đèn và quạt, tiết kiệm điện năng.',
        });
      }

      parameters['Ánh sáng môi trường'] = `${envLux} lux`;
      parameters['Nhiệt độ'] = `${envTemp} °C`;
      parameters['Có người hiện diện'] = envOccupied ? 'Có' : 'Không';
      if (variant === 'auto_watering') parameters['Độ ẩm đất'] = `${envSoilPct}%`;
      if (variant === 'smart_fire_stem' || variant === 'smart_house_stem') parameters['Nồng độ khói'] = `${envSmokePpm} ppm`;

      measurements.push(
        { label: 'Công suất tiêu thụ tức thời', value: `${loadW}`, unit: 'W' },
        { label: 'Trạng thái đèn', value: lampOn ? 'BẬT' : 'TẮT' },
        { label: 'Quạt / Làm mát', value: fanOn ? 'CHẠY' : 'DỪNG' },
        ...(variant === 'auto_watering' ? [{ label: 'Bơm tưới cây', value: pumpOn ? 'ĐANG TƯỚI' : 'NGỪNG' }] : []),
        ...(variant === 'smart_fire_stem' || variant === 'smart_house_stem'
          ? [{ label: 'Cảnh báo cháy', value: fireAlarm ? 'KÍCH HOẠT' : 'AN TOÀN' }]
          : []),
        { label: 'Điện tiết kiệm ước tính', value: savedKwhPerDay.toFixed(2), unit: 'kWh/ngày' }
      );

      timeAxisMs = Array.from({ length: 60 }, (_, i) => i * 0.4);
      channels = [
        { label: 'Công suất tiêu thụ (W)', color: '#38bdf8', unit: 'W', values: timeAxisMs.map(() => loadW) },
        { label: 'Ngưỡng công suất chuẩn (300W)', color: '#f59e0b', unit: 'W', values: timeAxisMs.map(() => 300) },
      ];
      yMin = 0;
      yMax = 400;
      scopeTitle = 'Biểu đồ công suất vận hành hệ thống STEM thông minh';
      animateScroll = false;
    }

    return {
      faults,
      measurements,
      parameters,
      scopeTitle,
      scopeSubtitle,
      timeAxisMs,
      channels,
      yMin,
      yMax,
      animateScroll,
    };
  }, [
    engineType,
    variant,
    powerOn,
    running,
    voltage,
    r1,
    r2,
    capUf,
    indMh,
    freqHz,
    potPct,
    forwardBias,
    baseCurrentUa,
    acUrms,
    cosPhi,
    genRpm,
    polePairs,
    n1Turns,
    n2Turns,
    txPowerKw,
    txVoltageKv,
    lineOhm,
    irradiance,
    opVinPeak,
    opRinK,
    opRfK,
    opVref,
    opVcc,
    waveType,
    inA,
    inB,
    fireS1,
    fireS2,
    fireBtn,
    fireEnable,
    digitalByte,
    ttGate,
    envLux,
    envSoilPct,
    envTemp,
    envSmokePpm,
    envOccupied,
  ]);

  useEffect(() => {
    onTelemetry({
      simId,
      simTitle,
      lessonRef,
      powerOn,
      components: [simTitle],
      parameters: computed.parameters,
      measurements: computed.measurements,
      faults: computed.faults,
    });
  }, [simId, simTitle, lessonRef, powerOn, computed.parameters, computed.measurements, computed.faults, onTelemetry]);

  // Helper for Fire Alarm 16-row table (Sim #45)
  const fireRows = useMemo(() => {
    const rows: { s1: 0 | 1; s2: 0 | 1; b: 0 | 1; e: 0 | 1; y: 0 | 1 }[] = [];
    for (let i = 0; i < 16; i++) {
      const s1 = ((i >> 3) & 1) as 0 | 1;
      const s2 = ((i >> 2) & 1) as 0 | 1;
      const b = ((i >> 1) & 1) as 0 | 1;
      const e = (i & 1) as 0 | 1;
      const y = e === 1 && (s1 === 1 || s2 === 1 || b === 1) ? 1 : 0;
      rows.push({ s1, s2, b, e, y });
    }
    return rows;
  }, []);

  const gateDisplayName = variant.startsWith('gate_') ? variant.replace('gate_', '') : ttGate;

  return (
    <div className="space-y-4">
      {/* Main interactive stage: Visual model + Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Visual Model / Schematic (7 cols) */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Sơ đồ nguyên lí & Mô hình tương tác
            </h4>
            <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">
              {powerOn ? 'NGUỒN BẬT' : 'NGUỒN TẮT'}
            </span>
          </div>

          {/* Dedicated visual per engineType */}
          {engineType === 'opamp_lab' ? (
            <svg viewBox="0 0 440 210" className="w-full h-auto rounded-lg bg-slate-950 border border-slate-800">
              {/* Op-Amp Triangle */}
              <polygon points="180,55 180,155 280,105" fill="#1e293b" stroke="#a78bfa" strokeWidth="2.5" />
              <text x="194" y="88" fill="#f8fafc" fontSize="16" fontWeight="bold">−</text>
              <text x="194" y="135" fill="#f8fafc" fontSize="15" fontWeight="bold">+</text>
              <text x="225" y="110" textAnchor="middle" fill="#c4b5fd" fontSize="10" fontFamily="monospace">LM741</text>

              {/* ±Vcc rails */}
              <line x1="225" y1="77" x2="225" y2="30" stroke="#ef4444" strokeWidth="1.5" />
              <text x="225" y="22" textAnchor="middle" fill="#fca5a5" fontSize="10" fontFamily="monospace">+{opVcc}V</text>
              <line x1="225" y1="133" x2="225" y2="180" stroke="#38bdf8" strokeWidth="1.5" />
              <text x="225" y="194" textAnchor="middle" fill="#7dd3fc" fontSize="10" fontFamily="monospace">-{opVcc}V</text>

              {/* Input & Feedback network */}
              <line x1="40" y1="82" x2="90" y2="82" stroke="#38bdf8" strokeWidth="2" />
              <rect x="90" y="72" width="52" height="20" rx="3" fill="#0f172a" stroke="#38bdf8" />
              <text x="116" y="86" textAnchor="middle" fill="#e0f2fe" fontSize="9" fontFamily="monospace">
                {variant === 'comparator' ? 'U_ref' : `R1=${opRinK}k`}
              </text>
              <line x1="142" y1="82" x2="180" y2="82" stroke="#38bdf8" strokeWidth="2" />

              {variant !== 'comparator' && (
                <>
                  <polyline points="158,82 158,36 205,36" fill="none" stroke="#f59e0b" strokeWidth="2" />
                  <rect x="205" y="26" width="60" height="20" rx="3" fill="#0f172a" stroke="#f59e0b" />
                  <text x="235" y="40" textAnchor="middle" fill="#fde68a" fontSize="9" fontFamily="monospace">Rf={opRfK}k</text>
                  <polyline points="265,36 310,36 310,105" fill="none" stroke="#f59e0b" strokeWidth="2" />
                </>
              )}

              {/* Non-inverting pin */}
              <line x1="40" y1="128" x2="180" y2="128" stroke="#34d399" strokeWidth="2" />
              <text x="44" y="74" fill="#7dd3fc" fontSize="10" fontFamily="monospace">
                {variant === 'inverting' ? `U_vào (${opVinPeak}V)` : variant === 'comparator' ? `U_ref=${opVref}V` : 'GND'}
              </text>
              <text x="44" y="144" fill="#6ee7b7" fontSize="10" fontFamily="monospace">
                {variant === 'inverting' ? 'GND (0V)' : `U_vào (${opVinPeak}V)`}
              </text>

              {/* Output */}
              <line x1="280" y1="105" x2="395" y2="105" stroke="#f472b6" strokeWidth="2.5" />
              <circle cx="395" cy="105" r="5" fill="#f472b6" />
              <text x="380" y="92" textAnchor="end" fill="#fbcfe8" fontSize="10.5" fontFamily="monospace">
                U_ra ({waveType})
              </text>
            </svg>
          ) : engineType === 'logic_lab' ? (
            <div className="space-y-3">
              {variant === 'fire_alarm_23' ? (
                <>
                  <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-mono text-emerald-300">
                        Hàm logic Bài 23: Y = (S1 + S2 + B) · E
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold ${
                          powerOn && fireEnable && (fireS1 || fireS2 || fireBtn)
                            ? 'bg-rose-600 text-white'
                            : 'bg-slate-800 text-emerald-300'
                        }`}
                      >
                        <Flame className="w-3.5 h-3.5" />
                        {powerOn && fireEnable && (fireS1 || fireS2 || fireBtn)
                          ? 'Y = 1 · ĐANG BÁO CHÁY'
                          : 'Y = 0 · TRẠNG THÁI AN TOÀN'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { label: 'S1 · Cảm biến khói', val: fireS1, toggle: () => setFireS1(fireS1 ? 0 : 1) },
                        { label: 'S2 · Cảm biến nhiệt', val: fireS2, toggle: () => setFireS2(fireS2 ? 0 : 1) },
                        { label: 'B · Nút bấm khẩn', val: fireBtn, toggle: () => setFireBtn(fireBtn ? 0 : 1) },
                        { label: 'E · Công tắc cho phép', val: fireEnable, toggle: () => setFireEnable(fireEnable ? 0 : 1) },
                      ].map((sw) => (
                        <button
                          key={sw.label}
                          type="button"
                          onClick={sw.toggle}
                          className={`p-2.5 rounded-lg border text-left transition-colors ${
                            sw.val
                              ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                              : 'bg-slate-900 border-slate-700 text-slate-400'
                          }`}
                        >
                          <div className="text-[11px]">{sw.label}</div>
                          <div className="text-sm font-mono font-bold mt-0.5">Mức {sw.val}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                  {/* Full 16-row Truth Table */}
                  <div className="max-h-56 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700">
                    <table className="w-full text-xs text-center font-mono">
                      <thead className="bg-slate-100 dark:bg-slate-800 sticky top-0 text-slate-700 dark:text-slate-200">
                        <tr>
                          <th className="py-1.5 px-2">S1</th>
                          <th className="py-1.5 px-2">S2</th>
                          <th className="py-1.5 px-2">B</th>
                          <th className="py-1.5 px-2">E</th>
                          <th className="py-1.5 px-2">Y = (S1+S2+B)·E</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {fireRows.map((r, idx) => {
                          const isCurrent = r.s1 === fireS1 && r.s2 === fireS2 && r.b === fireBtn && r.e === fireEnable;
                          return (
                            <tr
                              key={idx}
                              className={
                                isCurrent
                                  ? 'bg-sky-100 dark:bg-sky-900/50 font-bold text-sky-900 dark:text-sky-100'
                                  : 'text-slate-700 dark:text-slate-300'
                              }
                            >
                              <td className="py-1">{r.s1}</td>
                              <td className="py-1">{r.s2}</td>
                              <td className="py-1">{r.b}</td>
                              <td className="py-1">{r.e}</td>
                              <td className={`py-1 font-bold ${r.y ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                {r.y}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : variant === 'digital_signal' ? (
                <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-3">
                  <p className="text-xs text-slate-300">Nhấn vào từng bit (0 hoặc 1) để thay đổi chuỗi tín hiệu số 8-bit:</p>
                  <div className="grid grid-cols-8 gap-1.5">
                    {Array.from({ length: 8 }, (_, idx) => {
                      const shift = 7 - idx;
                      const bit = (digitalByte >> shift) & 1;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setDigitalByte((v) => v ^ (1 << shift))}
                          className={`py-3 rounded-lg font-mono text-base font-bold border transition-colors ${
                            bit
                              ? 'bg-emerald-600 text-white border-emerald-400'
                              : 'bg-slate-900 text-slate-400 border-slate-700'
                          }`}
                        >
                          {bit}
                          <div className="text-[9px] font-normal opacity-75">b{shift}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Single Logic Gate SVG */}
                  <svg viewBox="0 0 420 170" className="w-full h-auto rounded-lg bg-slate-950 border border-slate-800">
                    <line x1="40" y1="60" x2="155" y2="60" stroke={inA ? '#34d399' : '#64748b'} strokeWidth="3" />
                    <text x="26" y="64" fill="#e2e8f0" fontSize="12" fontFamily="monospace">A={inA}</text>
                    {variant !== 'gate_NOT' && (
                      <>
                        <line x1="40" y1="110" x2="155" y2="110" stroke={inB ? '#34d399' : '#64748b'} strokeWidth="3" />
                        <text x="26" y="114" fill="#e2e8f0" fontSize="12" fontFamily="monospace">B={inB}</text>
                      </>
                    )}
                    <rect x="155" y="42" width="110" height="86" rx="14" fill="#1e293b" stroke="#38bdf8" strokeWidth="2.5" />
                    <text x="210" y="90" textAnchor="middle" fill="#f8fafc" fontSize="18" fontWeight="bold" fontFamily="monospace">
                      {gateDisplayName}
                    </text>
                    <line
                      x1="265"
                      y1="85"
                      x2="355"
                      y2="85"
                      stroke={computed.measurements[0]?.value.startsWith('1') ? '#34d399' : '#64748b'}
                      strokeWidth="3.5"
                    />
                    <circle
                      cx="370"
                      cy="85"
                      r="16"
                      fill={computed.measurements[0]?.value.startsWith('1') ? '#22c55e' : '#334155'}
                      stroke="#86efac"
                      strokeWidth="2"
                    />
                    <text x="370" y="90" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="bold" fontFamily="monospace">
                      Y
                    </text>
                  </svg>

                  {/* Interactive Truth Table Builder for Sim #44 */}
                  {variant === 'truth_table_builder' && (
                    <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          Điền bảng chân trị cho cổng {ttGate}:
                        </span>
                        <select
                          value={ttGate}
                          onChange={(e) => {
                            setTtGate(e.target.value as 'AND' | 'OR' | 'NAND' | 'NOR' | 'XOR');
                            setTtUserAnswers({});
                          }}
                          className="text-xs px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                        >
                          {(['AND', 'OR', 'NAND', 'NOR', 'XOR'] as const).map((g) => (
                            <option key={g} value={g}>Cổng {g}</option>
                          ))}
                        </select>
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-xs font-mono text-center">
                        {[
                          [0, 0],
                          [0, 1],
                          [1, 0],
                          [1, 1],
                        ].map(([a, b]) => {
                          const key = `${a}${b}`;
                          const expected =
                            ttGate === 'AND' ? a & b :
                            ttGate === 'OR' ? a | b :
                            ttGate === 'NAND' ? (a & b ? 0 : 1) :
                            ttGate === 'NOR' ? (a | b ? 0 : 1) :
                            a ^ b;
                          const picked = ttUserAnswers[key];
                          const isCorrect = picked === expected;
                          return (
                            <div key={key} className="p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                              <div className="text-slate-500">A={a}, B={b}</div>
                              <div className="flex justify-center gap-1 mt-1.5">
                                {[0, 1].map((v) => (
                                  <button
                                    key={v}
                                    type="button"
                                    onClick={() => setTtUserAnswers((p) => ({ ...p, [key]: v }))}
                                    className={`px-2 py-0.5 rounded font-bold ${
                                      picked === v
                                        ? isCorrect
                                          ? 'bg-emerald-600 text-white'
                                          : 'bg-rose-600 text-white'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                    }`}
                                  >
                                    {v}
                                  </button>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : engineType === 'stem_smart' ? (
            <svg viewBox="0 0 440 220" className="w-full h-auto rounded-lg bg-slate-950 border border-slate-800">
              {/* Architectural Smart Room / Greenhouse SVG */}
              <rect x="24" y="24" width="392" height="172" rx="10" fill={envLux > 350 ? '#1e293b' : '#0f172a'} stroke="#475569" strokeWidth="2" />
              {/* Ceiling LED light */}
              <rect x="175" y="26" width="90" height="10" rx="4" fill={powerOn && envOccupied && envLux < 350 ? '#fde047' : '#334155'} />
              {powerOn && envOccupied && envLux < 350 && (
                <polygon points="180,36 260,36 310,185 130,185" fill="#fde047" fillOpacity="0.12" />
              )}
              <text x="220" y="54" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontFamily="monospace">
                {variant === 'auto_watering' ? 'NHÀ KÍNH TƯỚI TỰ ĐỘNG' : variant === 'classroom_energy_saver' ? 'PHÒNG HỌC THÔNG MINH' : 'MÔ HÌNH STEM THÔNG MINH'}
              </text>

              {/* Occupant icon */}
              {envOccupied && (
                <g transform="translate(100, 130)">
                  <circle cx="0" cy="-22" r="10" fill="#38bdf8" />
                  <rect x="-10" y="-10" width="20" height="32" rx="6" fill="#0284c7" />
                  <text x="0" y="36" textAnchor="middle" fill="#7dd3fc" fontSize="9">Có người</text>
                </g>
              )}

              {/* Fan / Cooling unit */}
              <g transform="translate(345, 95)">
                <circle cx="0" cy="0" r="24" fill="#1e293b" stroke={powerOn && envTemp >= 30 ? '#34d399' : '#64748b'} strokeWidth="2" />
                <text x="0" y="4" textAnchor="middle" fill="#e2e8f0" fontSize="9" fontFamily="monospace">
                  {powerOn && envTemp >= 30 ? 'QUẠT BẬT' : 'QUẠT TẮT'}
                </text>
              </g>

              {/* Soil / Plant or Fire Alarm Box */}
              {variant === 'auto_watering' ? (
                <g transform="translate(220, 145)">
                  <rect x="-55" y="10" width="110" height="28" rx="4" fill={envSoilPct < 40 ? '#92400e' : '#14532d'} stroke="#a16207" />
                  <text x="0" y="28" textAnchor="middle" fill="#fef3c7" fontSize="10" fontFamily="monospace">
                    Độ ẩm đất: {envSoilPct}% {powerOn && envSoilPct < 40 ? '· ĐANG TƯỚI' : ''}
                  </text>
                </g>
              ) : (
                <g transform="translate(220, 150)">
                  <rect
                    x="-75"
                    y="-12"
                    width="150"
                    height="32"
                    rx="6"
                    fill={powerOn && (envSmokePpm >= 300 || envTemp >= 55) ? '#991b1b' : '#1e293b'}
                    stroke={powerOn && (envSmokePpm >= 300 || envTemp >= 55) ? '#f87171' : '#475569'}
                  />
                  <text x="0" y="8" textAnchor="middle" fill="#f8fafc" fontSize="10" fontFamily="monospace">
                    {envTemp}°C · {envLux} lux · Khói {envSmokePpm}ppm
                  </text>
                </g>
              )}
            </svg>
          ) : (
            /* Clean technical SVG diagram for dc_parametric, ac_power, analog_rectifier */
            <svg viewBox="0 0 440 200" className="w-full h-auto rounded-lg bg-slate-950 border border-slate-800">
              {/* Closed loop circuit visual */}
              <rect x="46" y="42" width="348" height="116" rx="10" fill="none" stroke={powerOn ? '#38bdf8' : '#475569'} strokeWidth="2.5" />
              {/* Source node */}
              <circle cx="46" cy="100" r="24" fill="#0f172a" stroke={powerOn ? '#f59e0b' : '#64748b'} strokeWidth="2.5" />
              <text x="46" y="98" textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="bold" fontFamily="monospace">
                {engineType === 'ac_power' || engineType === 'analog_rectifier' ? 'AC ~' : 'DC ±'}
              </text>
              <text x="46" y="112" textAnchor="middle" fill="#e2e8f0" fontSize="9" fontFamily="monospace">
                {engineType === 'ac_power' ? `${acUrms}V` : `${voltage}V`}
              </text>

              {/* Top element block */}
              <rect x="148" y="24" width="144" height="36" rx="6" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
              <text x="220" y="46" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontFamily="monospace">
                {variant === 'rc_transient'
                  ? `R=${r1}Ω · C=${capUf}µF`
                  : variant === 'rl_inductor'
                  ? `R=${r1}Ω · L=${indMh}mH`
                  : variant === 'transformer'
                  ? `N1=${n1Turns} : N2=${n2Turns}`
                  : variant === 'solar_pv'
                  ? `PV ${irradiance} W/m²`
                  : `R1=${r1}Ω`}
              </text>

              {/* Right load / active device */}
              <rect x="336" y="76" width="84" height="48" rx="6" fill="#1e293b" stroke="#10b981" strokeWidth="2" />
              <text x="378" y="98" textAnchor="middle" fill="#a7f3d0" fontSize="9.5" fontWeight="bold" fontFamily="monospace">
                {variant === 'led_resistor'
                  ? 'LED 2.0V'
                  : variant === 'diode_bias'
                  ? 'DIODE Si'
                  : variant === 'transistor_switch'
                  ? 'NPN β=100'
                  : 'TẢI / ĐO'}
              </text>
              <text x="378" y="113" textAnchor="middle" fill="#e2e8f0" fontSize="9" fontFamily="monospace">
                {computed.measurements[0]?.value ?? ''} {computed.measurements[0]?.unit ?? ''}
              </text>

              {/* Bottom return label */}
              <text x="220" y="176" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
                {simTitle}
              </text>
            </svg>
          )}

          {/* Live Fault / Status alerts */}
          {computed.faults.length > 0 && (
            <div className="space-y-1.5">
              {computed.faults.map((f, i) => (
                <div
                  key={i}
                  className={`flex items-start gap-2 p-2.5 rounded-lg text-xs border ${
                    f.severity === 'error'
                      ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                      : f.severity === 'warning'
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                      : 'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-200'
                  }`}
                >
                  {f.severity === 'error' ? (
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : f.severity === 'warning' ? (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{f.message}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Interactive Parameter Sliders & Digital Meters (5 cols) */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Bảng điều chỉnh thông số & Đồng hồ đo
          </h4>

          {/* Context-specific controls */}
          <div className="space-y-3">
            {engineType === 'dc_parametric' && (
              <>
                <SliderControl label="Điện áp nguồn U" value={voltage} min={0} max={24} step={0.5} unit="V" onChange={setVoltage} />
                <SliderControl label="Điện trở R1" value={r1} min={20} max={2000} step={10} unit="Ω" onChange={setR1} />
                {(variant === 'series_resistors' || variant === 'parallel_resistors') && (
                  <SliderControl label="Điện trở R2" value={r2} min={20} max={2000} step={10} unit="Ω" onChange={setR2} />
                )}
                {variant === 'potentiometer' && (
                  <SliderControl label="Vị trí con chạy biến trở" value={potPct} min={0} max={100} step={1} unit="%" onChange={setPotPct} />
                )}
                {variant === 'rc_transient' && (
                  <SliderControl label="Điện dung tụ C" value={capUf} min={10} max={2200} step={10} unit="µF" onChange={setCapUf} />
                )}
                {variant === 'rl_inductor' && (
                  <>
                    <SliderControl label="Độ tự cảm L" value={indMh} min={10} max={1000} step={10} unit="mH" onChange={setIndMh} />
                    <SliderControl label="Tần số AC f" value={freqHz} min={10} max={500} step={10} unit="Hz" onChange={setFreqHz} />
                  </>
                )}
                {variant === 'diode_bias' && (
                  <button
                    type="button"
                    onClick={() => setForwardBias((b) => !b)}
                    className="w-full py-2 px-3 rounded-lg text-xs font-semibold border border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200"
                  >
                    Đảo chiều Diode: Hiện tại là {forwardBias ? 'Phân cực thuận (A→K)' : 'Phân cực ngược (K→A)'}
                  </button>
                )}
                {variant === 'transistor_switch' && (
                  <SliderControl label="Dòng điều khiển cực B (Ib)" value={baseCurrentUa} min={0} max={800} step={10} unit="µA" onChange={setBaseCurrentUa} />
                )}
              </>
            )}

            {engineType === 'ac_power' && (
              <>
                {variant === 'generator' ? (
                  <>
                    <SliderControl label="Tốc độ quay rôto n" value={genRpm} min={300} max={3600} step={50} unit="vg/ph" onChange={setGenRpm} />
                    <SliderControl label="Số đôi cực từ p" value={polePairs} min={1} max={6} step={1} unit="đôi cực" onChange={setPolePairs} />
                  </>
                ) : variant === 'transformer' ? (
                  <>
                    <SliderControl label="Điện áp sơ cấp U1" value={acUrms} min={12} max={380} step={2} unit="V" onChange={setAcUrms} />
                    <SliderControl label="Số vòng sơ cấp N1" value={n1Turns} min={100} max={2000} step={50} unit="vòng" onChange={setN1Turns} />
                    <SliderControl label="Số vòng thứ cấp N2" value={n2Turns} min={50} max={2000} step={50} unit="vòng" onChange={setN2Turns} />
                    <SliderControl label="Điện trở tải thứ cấp" value={r1} min={20} max={1000} step={10} unit="Ω" onChange={setR1} />
                  </>
                ) : variant === 'power_transmission' ? (
                  <>
                    <SliderControl label="Công suất phát P" value={txPowerKw} min={100} max={2000} step={50} unit="kW" onChange={setTxPowerKw} />
                    <SliderControl label="Điện áp truyền tải U" value={txVoltageKv} min={22} max={220} step={2} unit="kV" onChange={setTxVoltageKv} />
                    <SliderControl label="Điện trở đường dây R" value={lineOhm} min={2} max={40} step={1} unit="Ω" onChange={setLineOhm} />
                  </>
                ) : variant === 'solar_pv' ? (
                  <>
                    <SliderControl label="Cường độ bức xạ mặt trời" value={irradiance} min={100} max={1200} step={25} unit="W/m²" onChange={setIrradiance} />
                    <SliderControl label="Nhiệt độ tấm pin PV" value={envTemp} min={15} max={65} step={1} unit="°C" onChange={setEnvTemp} />
                  </>
                ) : (
                  <>
                    <SliderControl label="Điện áp pha hiệu dụng" value={acUrms} min={50} max={380} step={5} unit="V" onChange={setAcUrms} />
                    <SliderControl label="Tần số lưới f" value={freqHz} min={25} max={100} step={5} unit="Hz" onChange={setFreqHz} />
                    <SliderControl label="Điện trở tải mỗi pha" value={r1} min={20} max={500} step={10} unit="Ω" onChange={setR1} />
                    <SliderControl label="Hệ số công suất cosφ" value={cosPhi} min={0.5} max={1} step={0.05} unit="" onChange={setCosPhi} />
                  </>
                )}
              </>
            )}

            {engineType === 'analog_rectifier' && (
              <>
                <SliderControl label="Biên độ điện áp đỉnh U0" value={voltage} min={2} max={30} step={0.5} unit="V" onChange={setVoltage} />
                <SliderControl label="Tần số tín hiệu f" value={freqHz} min={20} max={200} step={5} unit="Hz" onChange={setFreqHz} />
                <SliderControl label="Điện trở tải R" value={r1} min={50} max={2000} step={25} unit="Ω" onChange={setR1} />
                {variant === 'cap_filter' && (
                  <SliderControl label="Tụ lọc nguồn C" value={capUf} min={10} max={2200} step={20} unit="µF" onChange={setCapUf} />
                )}
                {variant === 'analog_signal' && (
                  <div className="flex gap-1.5">
                    {(['sine', 'square', 'triangle'] as const).map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setWaveType(w)}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border ${
                          waveType === w
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {w === 'sine' ? 'Sóng Sin' : w === 'square' ? 'Sóng Vuông' : 'Tam giác'}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            {engineType === 'opamp_lab' && (
              <>
                <div className="flex gap-1.5">
                  {(['sine', 'square', 'triangle'] as const).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setWaveType(w)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border ${
                        waveType === w
                          ? 'bg-violet-600 text-white border-violet-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {w === 'sine' ? 'Sin' : w === 'square' ? 'Vuông' : 'Tam giác'}
                    </button>
                  ))}
                </div>
                <SliderControl label="Biên độ tín hiệu vào U_vào" value={opVinPeak} min={0.2} max={5} step={0.1} unit="V" onChange={setOpVinPeak} />
                {variant === 'comparator' ? (
                  <SliderControl label="Điện áp ngưỡng U_ref" value={opVref} min={-4} max={4} step={0.1} unit="V" onChange={setOpVref} />
                ) : (
                  <>
                    <SliderControl label="Điện trở R1" value={opRinK} min={1} max={100} step={1} unit="kΩ" onChange={setOpRinK} />
                    <SliderControl label="Điện trở hồi tiếp Rf" value={opRfK} min={1} max={200} step={1} unit="kΩ" onChange={setOpRfK} />
                  </>
                )}
                <SliderControl label="Nguồn nuôi đối xứng ±Vcc" value={opVcc} min={5} max={18} step={1} unit="V" onChange={setOpVcc} />
              </>
            )}

            {engineType === 'logic_lab' && variant !== 'fire_alarm_23' && variant !== 'digital_signal' && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setInA(inA ? 0 : 1)}
                  className={`py-2.5 rounded-lg font-mono text-xs font-bold border ${
                    inA
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                  }`}
                >
                  Ngõ vào A = {inA}
                </button>
                {variant !== 'gate_NOT' && (
                  <button
                    type="button"
                    onClick={() => setInB(inB ? 0 : 1)}
                    className={`py-2.5 rounded-lg font-mono text-xs font-bold border ${
                      inB
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    Ngõ vào B = {inB}
                  </button>
                )}
              </div>
            )}

            {engineType === 'stem_smart' && (
              <>
                <SliderControl label="Độ rọi ánh sáng tự nhiên" value={envLux} min={0} max={900} step={10} unit="lux" onChange={setEnvLux} />
                <SliderControl label="Nhiệt độ môi trường" value={envTemp} min={18} max={65} step={1} unit="°C" onChange={setEnvTemp} />
                {variant === 'auto_watering' && (
                  <SliderControl label="Độ ẩm đất" value={envSoilPct} min={5} max={95} step={1} unit="%" onChange={setEnvSoilPct} />
                )}
                {(variant === 'smart_fire_stem' || variant === 'smart_house_stem') && (
                  <SliderControl label="Nồng độ khói / khí gas" value={envSmokePpm} min={20} max={600} step={10} unit="ppm" onChange={setEnvSmokePpm} />
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEnvOccupied((v) => !v)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border ${
                      envOccupied
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5 inline mr-1" />
                    {envOccupied ? 'Có người' : 'Không có người'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEnvWindowOpen((v) => !v)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border ${
                      envWindowOpen
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5 inline mr-1" />
                    Cửa sổ: {envWindowOpen ? 'Mở' : 'Đóng'}
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Real-time Digital Meters */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-2">
            {computed.measurements.map((m) => (
              <div
                key={m.label}
                className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
              >
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{m.label}</div>
                <div className="text-sm font-mono font-bold text-slate-900 dark:text-white mt-0.5 break-words">
                  {m.value} {m.unit ?? ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Real-time Oscilloscope / Signal Plot */}
      {showGraph && computed.channels.length > 0 && computed.timeAxisMs.length > 1 && (
        <OscilloscopeCanvas
          title={computed.scopeTitle}
          subtitle={computed.scopeSubtitle}
          timeAxisMs={computed.timeAxisMs}
          channels={computed.channels}
          yMin={computed.yMin}
          yMax={computed.yMax}
          animateScroll={computed.animateScroll}
          exportName={`sim${simId}_${variant}`}
        />
      )}
    </div>
  );
};

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (v: number) => void;
}

const SliderControl: React.FC<SliderControlProps> = ({ label, value, min, max, step, unit, onChange }) => (
  <div>
    <div className="flex justify-between text-xs mb-1">
      <span className="text-slate-600 dark:text-slate-300 font-medium">{label}</span>
      <span className="font-mono font-semibold text-slate-900 dark:text-white">
        {value} {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-sky-600"
    />
  </div>
);
