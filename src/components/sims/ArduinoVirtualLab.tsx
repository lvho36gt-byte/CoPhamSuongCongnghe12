import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Code2,
  Download,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import {
  checkAndExecuteArduinoSketch,
  SUPPORTED_ARDUINO_COMMANDS,
  VirtualSensorsInput,
} from '../../engine/arduinoVirtualEngine';
import { SimTelemetrySnapshot } from '../../types/electrolab';
import { OscilloscopeCanvas } from '../OscilloscopeCanvas';

interface ArduinoVirtualLabProps {
  simId: number;
  simTitle: string;
  lessonRef: string;
  variant: string;
  powerOn: boolean;
  running: boolean;
  showGraph: boolean;
  onTelemetry: (t: SimTelemetrySnapshot) => void;
  onAskAiCode?: (code: string, errors: string[]) => void;
}

const ARDUINO_PRESETS: Record<string, { label: string; code: string }> = {
  uno_intro: {
    label: 'Khởi động Arduino Uno & Serial',
    code: `// Làm quen bo mạch Arduino Uno (ATmega328P)
const int LED_PIN = 13;
const int BTN_PIN = 4;

void setup() {
  Serial.begin(9600);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BTN_PIN, INPUT);
  Serial.println("Arduino Uno san sang!");
}

void loop() {
  int nutNhan = digitalRead(BTN_PIN);
  if (nutNhan == HIGH) {
    digitalWrite(LED_PIN, HIGH);
    Serial.println("Nut nhan D4: NHAN -> Bat LED D13");
  } else {
    digitalWrite(LED_PIN, LOW);
    Serial.println("Nut nhan D4: THA -> Tat LED D13");
  }
  delay(400);
}`,
  },
  led_blink: {
    label: 'Nhấp nháy LED chân 13 (Blink)',
    code: `// Điều khiển LED nhấp nháy tuần hoàn (Blink)
const int LED_PIN = 13;

void setup() {
  Serial.begin(9600);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  Serial.println("LED D13 = HIGH (5V)");
  delay(600);
  digitalWrite(LED_PIN, LOW);
  Serial.println("LED D13 = LOW (0V)");
  delay(600);
}`,
  },
  ldr_sensor: {
    label: 'Cảm biến ánh sáng LDR (A0 → LED D13)',
    code: `// Đọc quang trở LDR chân A0, bật đèn khi trời tối
const int LDR_PIN = A0;
const int LED_PIN = 13;
const int NGUONG_TOI = 450;

void setup() {
  Serial.begin(9600);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  int giaTriADC = analogRead(LDR_PIN);
  Serial.println(giaTriADC);
  if (giaTriADC < NGUONG_TOI) {
    digitalWrite(LED_PIN, HIGH);
    Serial.println("Troi toi -> Bat den chieu sang");
  } else {
    digitalWrite(LED_PIN, LOW);
    Serial.println("Du anh sang -> Tat den");
  }
  delay(400);
}`,
  },
  temp_lm35: {
    label: 'Cảm biến nhiệt độ LM35 (A1 → Cảnh báo)',
    code: `// Cảm biến LM35 (10mV/°C) nối A1, cảnh báo khi nhiệt độ > 35°C
const int TEMP_PIN = A1;
const int LED_CANH_BAO = 13;
const int COI_PIN = 8;

void setup() {
  Serial.begin(9600);
  pinMode(LED_CANH_BAO, OUTPUT);
  pinMode(COI_PIN, OUTPUT);
}

void loop() {
  int adc = analogRead(TEMP_PIN);
  float nhietDo = adc * 500 / 1023;
  Serial.println(nhietDo);
  if (nhietDo >= 35) {
    digitalWrite(LED_CANH_BAO, HIGH);
    tone(COI_PIN, 1200);
    Serial.println("CANH BAO: Nhiet do cao (>= 35 C)!");
  } else {
    digitalWrite(LED_CANH_BAO, LOW);
    noTone(COI_PIN);
    Serial.println("Nhiet do binh thuong");
  }
  delay(400);
}`,
  },
  pwm_dimmer: {
    label: 'Điều chế xung PWM điều chỉnh độ sáng LED (D9)',
    code: `// Điều chế độ rộng xung PWM (analogWrite 0..255) theo cảm biến A0
const int SENSOR_PIN = A0;
const int PWM_LED = 9;

void setup() {
  Serial.begin(9600);
  pinMode(PWM_LED, OUTPUT);
}

void loop() {
  int adc = analogRead(SENSOR_PIN);
  int duty = map(adc, 0, 1023, 0, 255);
  int dutySafe = constrain(duty, 0, 255);
  analogWrite(PWM_LED, dutySafe);
  Serial.println(dutySafe);
  delay(300);
}`,
  },
  auto_led_26: {
    label: 'Bài 26: Điều chỉnh độ sáng đèn LED tự động (LDR + PWM)',
    code: `// Bài 26 (SGK Công nghệ 12): Đèn LED tự tăng sáng khi môi trường tối
const int LDR_PIN = A0;
const int LED_PWM = 9;

void setup() {
  Serial.begin(9600);
  pinMode(LED_PWM, OUTPUT);
}

void loop() {
  int anhSang = analogRead(LDR_PIN);
  int doSang = map(anhSang, 0, 1023, 255, 0);
  int pwmOut = constrain(doSang, 0, 255);
  analogWrite(LED_PWM, pwmOut);
  Serial.println(anhSang);
  Serial.println(pwmOut);
  delay(350);
}`,
  },
  servo_motor: {
    label: 'Điều khiển động cơ Servo SG90 (0° – 180°)',
    code: `#include <Servo.h>
Servo cuaTuDong;
const int PIR_PIN = 2;

void setup() {
  Serial.begin(9600);
  pinMode(PIR_PIN, INPUT);
}

void loop() {
  int coNguoi = digitalRead(PIR_PIN);
  if (coNguoi == HIGH) {
    cuaTuDong.write(120);
    digitalWrite(13, HIGH);
    Serial.println("Co nguoi -> Mo cua Servo 120 do");
  } else {
    cuaTuDong.write(15);
    digitalWrite(13, LOW);
    Serial.println("Khong co nguoi -> Dong cua Servo 15 do");
  }
  delay(400);
}`,
  },
  ultrasonic_hcsr04: {
    label: 'Cảm biến siêu âm HC-SR04 đo khoảng cách',
    code: `// Cảm biến siêu âm HC-SR04 cảnh báo vật cản gần (< 35 cm)
const int LED_PIN = 13;
const int COI_PIN = 8;

void setup() {
  Serial.begin(9600);
  pinMode(LED_PIN, OUTPUT);
  pinMode(COI_PIN, OUTPUT);
}

void loop() {
  int khoangCach = readDistanceCm();
  Serial.println(khoangCach);
  if (khoangCach < 35) {
    digitalWrite(LED_PIN, HIGH);
    tone(COI_PIN, 1500);
    Serial.println("CANH BAO: Vat can qua gan (< 35 cm)!");
  } else {
    digitalWrite(LED_PIN, LOW);
    noTone(COI_PIN);
    Serial.println("Khoang cach an toan");
  }
  delay(350);
}`,
  },
};

export const ArduinoVirtualLab: React.FC<ArduinoVirtualLabProps> = ({
  simId,
  simTitle,
  lessonRef,
  variant,
  powerOn,
  running,
  showGraph,
  onTelemetry,
  onAskAiCode,
}) => {
  const initialPreset = ARDUINO_PRESETS[variant] || ARDUINO_PRESETS.auto_led_26;
  const [code, setCode] = useState(initialPreset.code);
  const [localRun, setLocalRun] = useState(true);
  const [showCommandsHelp, setShowCommandsHelp] = useState(false);

  // Virtual sensor inputs
  const [buttonPressed, setButtonPressed] = useState(false);
  const [pirMotion, setPirMotion] = useState(false);
  const [ldrAdc, setLdrAdc] = useState(320); // 0..1023 (low = dark)
  const [tempC, setTempC] = useState(29);
  const [ultrasonicCm, setUltrasonicCm] = useState(65);
  const [tick, setTick] = useState(0);

  // Reset preset code when switching simulation variant
  useEffect(() => {
    const preset = ARDUINO_PRESETS[variant] || ARDUINO_PRESETS.auto_led_26;
    setCode(preset.code);
    setTick(0);
  }, [variant, simId]);

  const sensors: VirtualSensorsInput = useMemo(
    () => ({
      buttonPressed,
      pirMotion,
      ldrAdc,
      tempC,
      ultrasonicCm,
      tick,
    }),
    [buttonPressed, pirMotion, ldrAdc, tempC, ultrasonicCm, tick]
  );

  const exec = useMemo(() => checkAndExecuteArduinoSketch(code, sensors), [code, sensors]);

  const isRunning = powerOn && running && localRun && exec.valid;

  useEffect(() => {
    if (!isRunning) return;
    const stepMs = Math.max(250, Math.min(1800, exec.delayMs || 500));
    const id = window.setInterval(() => {
      setTick((t) => (t + 1) % 10000);
    }, stepMs);
    return () => window.clearInterval(id);
  }, [isRunning, exec.delayMs]);

  const led13 = powerOn && exec.valid ? (exec.pins[13]?.digital ?? 0) : 0;
  const pwm9 = powerOn && exec.valid ? (exec.pins[9]?.pwm ?? 0) : 0;
  const dutyPct = (pwm9 / 255) * 100;
  const servoAngle = powerOn && exec.valid ? exec.servoAngle : 0;
  const buzzerHz = powerOn && exec.valid ? exec.buzzerHz : 0;

  // Generate real 490Hz PWM waveform for OscilloscopeCanvas
  const pwmWave = useMemo(() => {
    const n = 160;
    const totalMs = 6.12; // ~3 periods of 490 Hz (T = 2.04ms)
    const timeAxisMs = Array.from({ length: n }, (_, i) => (i / (n - 1)) * totalMs);
    const periodMs = 2.04;
    const frac = pwm9 / 255;
    const vPwm = timeAxisMs.map((t) => {
      const phase = (t % periodMs) / periodMs;
      return powerOn && phase < frac ? 5 : 0;
    });
    const vAvg = timeAxisMs.map(() => (powerOn ? 5 * frac : 0));
    return { timeAxisMs, vPwm, vAvg };
  }, [pwm9, powerOn]);

  useEffect(() => {
    onTelemetry({
      simId,
      simTitle,
      lessonRef,
      powerOn,
      components: ['Arduino Uno R3 (ATmega328P)', 'LED D13', 'LED PWM D9', 'Cảm biến A0/A1/D2/D4', 'Servo & Còi D8'],
      parameters: {
        'LDR (A0)': `${ldrAdc} / 1023`,
        'Nhiệt độ LM35 (A1)': `${tempC} °C`,
        'Khoảng cách HC-SR04': `${ultrasonicCm} cm`,
        'Cảm biến PIR (D2)': pirMotion ? 'HIGH' : 'LOW',
        'Nút nhấn (D4)': buttonPressed ? 'NHẤN' : 'THẢ',
      },
      measurements: [
        { label: 'Trạng thái mã lệnh', value: exec.valid ? 'Hợp lệ' : 'Có lỗi cú pháp' },
        { label: 'LED D13', value: led13 ? 'BẬT (5V)' : 'TẮT (0V)' },
        { label: 'PWM chân D9', value: `${pwm9}/255 (${dutyPct.toFixed(0)}%)` },
        { label: 'Điện áp TB D9', value: ((pwm9 / 255) * 5).toFixed(2), unit: 'V' },
        { label: 'Góc Servo', value: `${servoAngle}°` },
        { label: 'Còi Buzzer D8', value: buzzerHz > 0 ? `${buzzerHz} Hz` : 'Tắt' },
      ],
      faults: exec.errors.map((e) => ({ severity: 'error' as const, message: e })),
    });
  }, [
    simId,
    simTitle,
    lessonRef,
    powerOn,
    ldrAdc,
    tempC,
    ultrasonicCm,
    pirMotion,
    buttonPressed,
    exec.valid,
    exec.errors,
    led13,
    pwm9,
    dutyPct,
    servoAngle,
    buzzerHz,
    onTelemetry,
  ]);

  const handleDownloadIno = () => {
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `electrolab12_bai${simId}_${variant}.ino`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Top IDE action strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLocalRun((r) => !r)}
            disabled={!powerOn || !exec.valid}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            {localRun ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {localRun ? 'Tạm dừng mô phỏng' : 'Chạy mô phỏng'}
          </button>
          <button
            type="button"
            onClick={() => setCode(initialPreset.code)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Đặt lại mã mẫu
          </button>
          <button
            type="button"
            onClick={handleDownloadIno}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Tải tệp .ino
          </button>
          <button
            type="button"
            onClick={() => setShowCommandsHelp((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            Tập lệnh hỗ trợ
          </button>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={variant}
            onChange={(e) => {
              const p = ARDUINO_PRESETS[e.target.value];
              if (p) setCode(p.code);
            }}
            aria-label="Chọn mã mẫu Arduino"
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
          >
            {Object.entries(ARDUINO_PRESETS).map(([k, v]) => (
              <option key={k} value={k}>
                Mẫu: {v.label}
              </option>
            ))}
          </select>
          {onAskAiCode && (
            <button
              type="button"
              onClick={() => onAskAiCode(code, exec.errors)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 whitespace-nowrap shrink-0"
            >
              <Bot className="w-3.5 h-3.5" />
              Nhờ AI giải thích mã
            </button>
          )}
        </div>
      </div>

      {/* Explicit honest subset documentation */}
      {showCommandsHelp && (
        <div className="p-3.5 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 text-xs text-slate-700 dark:text-slate-300 space-y-2">
          <p className="font-semibold text-sky-900 dark:text-sky-200">
            Tập lệnh Arduino ảo được hỗ trợ thực thi xác định (trình thông dịch nội bộ — không giả lập ngẫu nhiên):
          </p>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-1.5 list-disc pl-4">
            {SUPPORTED_ARDUINO_COMMANDS.map((cmd) => (
              <li key={cmd} className="font-mono text-[11px]">{cmd}</li>
            ))}
          </ul>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Lưu ý: Các cấu trúc C++ nâng cao chưa hỗ trợ (ví dụ vòng lặp for/while, class, thư viện ngoài &lt;Servo.h&gt;) sẽ được thông báo lỗi rõ ràng thay vì chạy giả.
          </p>
        </div>
      )}

      {/* 3-Pane Arduino IDE Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Pane 1: Virtual Arduino Uno + Breadboard & Sensors (4 cols) */}
        <div className="xl:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Bo mạch Arduino Uno & Cảm biến
            </h4>
            <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-200">
              {powerOn ? 'USB 5.0V' : 'NGẮT NGUỒN'}
            </span>
          </div>

          <svg viewBox="0 0 320 230" className="w-full h-auto rounded-lg bg-slate-950 border border-slate-800">
            {/* Arduino Uno PCB */}
            <rect x="16" y="18" width="165" height="128" rx="8" fill="#0d6e8a" stroke="#38bdf8" strokeWidth="1.5" />
            {/* USB Port */}
            <rect x="6" y="34" width="20" height="28" rx="2" fill="#cbd5e1" stroke="#64748b" />
            {/* DC Jack */}
            <rect x="6" y="102" width="22" height="24" rx="2" fill="#1e293b" stroke="#475569" />
            {/* ATmega328P MCU */}
            <rect x="66" y="88" width="84" height="26" rx="2" fill="#0f172a" stroke="#64748b" />
            <text x="108" y="104" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontFamily="monospace">
              ATmega328P
            </text>
            <text x="100" y="54" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="bold" fontFamily="sans-serif">
              ARDUINO UNO
            </text>
            <text x="100" y="67" textAnchor="middle" fill="#bae6fd" fontSize="8" fontFamily="monospace">
              5V · 16MHz · 10-bit ADC
            </text>
            {/* ON power LED */}
            <circle cx="152" cy="52" r="4" fill={powerOn ? '#22c55e' : '#334155'} />
            <text x="162" y="55" fill="#e2e8f0" fontSize="7" fontFamily="monospace">ON</text>
            {/* Builtin L LED (D13) */}
            <circle
              cx="152"
              cy="68"
              r="4.5"
              fill={led13 ? '#facc15' : '#334155'}
              stroke={led13 ? '#fef08a' : '#475569'}
              strokeWidth="1.5"
            />
            <text x="162" y="71" fill="#e2e8f0" fontSize="7" fontFamily="monospace">L13</text>

            {/* Digital headers top */}
            {[13, 12, 11, 10, 9, 8, 4, 2].map((pin, idx) => {
              const x = 50 + idx * 16;
              const isHigh = powerOn && exec.valid && (exec.pins[pin]?.digital === 1 || (exec.pins[pin]?.pwm ?? 0) > 0);
              return (
                <g key={pin}>
                  <rect x={x} y="20" width="10" height="12" fill="#0f172a" stroke={isHigh ? '#38bdf8' : '#64748b'} />
                  <text x={x + 5} y="41" textAnchor="middle" fill="#e0f2fe" fontSize="7" fontFamily="monospace">
                    {pin}
                  </text>
                </g>
              );
            })}

            {/* Right breadboard actuators */}
            <rect x="195" y="18" width="112" height="195" rx="8" fill="#1e293b" stroke="#475569" />
            <text x="251" y="34" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontWeight="bold">
              BẢNG MẠCH NGOẠI VI
            </text>

            {/* External LED D13 */}
            <circle
              cx="225"
              cy="64"
              r="12"
              fill={led13 ? '#ef4444' : '#334155'}
              fillOpacity={led13 ? 0.95 : 0.45}
              stroke="#f87171"
              strokeWidth="1.5"
            />
            <text x="225" y="88" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontFamily="monospace">
              LED D13
            </text>

            {/* External PWM LED D9 */}
            <circle
              cx="277"
              cy="64"
              r="12"
              fill="#38bdf8"
              fillOpacity={powerOn ? Math.max(0.12, pwm9 / 255) : 0.1}
              stroke="#38bdf8"
              strokeWidth="1.5"
            />
            <text x="277" y="88" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontFamily="monospace">
              PWM D9 ({dutyPct.toFixed(0)}%)
            </text>

            {/* Servo SG90 visualization */}
            <g transform="translate(225, 134)">
              <rect x="-18" y="-14" width="36" height="28" rx="4" fill="#0284c7" stroke="#7dd3fc" />
              <circle cx="0" cy="0" r="5" fill="#e2e8f0" />
              <g transform={`rotate(${servoAngle - 90})`}>
                <rect x="-2.5" y="-22" width="5" height="24" rx="2" fill="#f8fafc" />
              </g>
              <text x="0" y="26" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontFamily="monospace">
                Servo {servoAngle}°
              </text>
            </g>

            {/* Buzzer D8 */}
            <g transform="translate(277, 134)">
              <circle
                cx="0"
                cy="0"
                r="14"
                fill={buzzerHz > 0 ? '#f59e0b' : '#0f172a'}
                stroke={buzzerHz > 0 ? '#fde68a' : '#64748b'}
                strokeWidth="2"
              />
              <circle cx="0" cy="0" r="4" fill="#334155" />
              <text x="0" y="26" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontFamily="monospace">
                {buzzerHz > 0 ? `${buzzerHz}Hz` : 'Còi tắt'}
              </text>
            </g>

            {/* Bottom sensor summary bar */}
            <rect x="16" y="158" width="165" height="55" rx="6" fill="#0f172a" stroke="#334155" />
            <text x="24" y="175" fill="#7dd3fc" fontSize="8.5" fontFamily="monospace">
              A0 (LDR): {ldrAdc} ({((ldrAdc / 1023) * 5).toFixed(2)}V)
            </text>
            <text x="24" y="190" fill="#fbbf24" fontSize="8.5" fontFamily="monospace">
              A1 (LM35): {tempC}°C · US: {ultrasonicCm}cm
            </text>
            <text x="24" y="205" fill="#34d399" fontSize="8.5" fontFamily="monospace">
              D2(PIR):{pirMotion ? '1' : '0'} · D4(BTN):{buttonPressed ? '1' : '0'}
            </text>
          </svg>

          {/* Interactive Virtual Sensor Controls */}
          <div className="space-y-2.5 pt-1">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600 dark:text-slate-300 font-medium">Ánh sáng LDR (chân A0)</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white">{ldrAdc} ADC</span>
              </div>
              <input
                type="range"
                min={0}
                max={1023}
                step={5}
                value={ldrAdc}
                onChange={(e) => setLdrAdc(Number(e.target.value))}
                className="w-full accent-sky-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600 dark:text-slate-300 font-medium">Nhiệt độ LM35 (chân A1)</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white">{tempC} °C</span>
              </div>
              <input
                type="range"
                min={10}
                max={60}
                step={1}
                value={tempC}
                onChange={(e) => setTempC(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600 dark:text-slate-300 font-medium">Khoảng cách HC-SR04</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white">{ultrasonicCm} cm</span>
              </div>
              <input
                type="range"
                min={5}
                max={200}
                step={1}
                value={ultrasonicCm}
                onChange={(e) => setUltrasonicCm(Number(e.target.value))}
                className="w-full accent-cyan-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPirMotion((v) => !v)}
                className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                  pirMotion
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                }`}
              >
                PIR D2: {pirMotion ? 'CÓ NGƯỜI' : 'KHÔNG'}
              </button>
              <button
                type="button"
                onClick={() => setButtonPressed((v) => !v)}
                className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                  buttonPressed
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                }`}
              >
                Nút D4: {buttonPressed ? 'ĐANG NHẤN' : 'THẢ'}
              </button>
            </div>
          </div>
        </div>

        {/* Pane 2: Code Editor (5 cols) */}
        <div className="xl:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-900 border-b border-slate-800">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Code2 className="w-4 h-4 text-cyan-400" />
              Trình soạn thảo mã Arduino (.ino)
            </div>
            <span
              className={`inline-flex items-center gap-1 text-xs font-medium ${
                exec.valid ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {exec.valid ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Cú pháp hợp lệ
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" /> {exec.errors.length} lỗi
                </>
              )}
            </span>
          </div>
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            aria-label="Mã nguồn Arduino"
            className="flex-1 min-h-[340px] w-full p-3.5 bg-slate-950 text-cyan-100 font-mono text-xs leading-relaxed resize-y focus:outline-none"
          />
          {exec.errors.length > 0 && (
            <div className="p-3 bg-rose-950/70 border-t border-rose-800 space-y-1">
              {exec.errors.map((err, idx) => (
                <p key={idx} className="text-xs text-rose-200 flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0 text-rose-400" />
                  <span>{err}</span>
                </p>
              ))}
            </div>
          )}
        </div>

        {/* Pane 3: Live Output & Serial Monitor (3 cols) */}
        <div className="xl:col-span-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col gap-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Thông số thực thi & Serial
          </h4>
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">PWM D9</div>
              <div className="text-sm font-mono font-bold text-slate-900 dark:text-white">
                {pwm9}/255
              </div>
              <div className="text-[11px] font-mono text-sky-600 dark:text-sky-400">
                Duty {dutyPct.toFixed(0)}%
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Vtb chân D9</div>
              <div className="text-sm font-mono font-bold text-slate-900 dark:text-white">
                {((pwm9 / 255) * 5).toFixed(2)} V
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Chu kì {exec.delayMs} ms
              </div>
            </div>
          </div>

          <div className="flex-1 flex flex-col rounded-lg bg-slate-950 border border-slate-800 overflow-hidden min-h-[210px]">
            <div className="flex items-center justify-between px-3 py-2 bg-slate-900 border-b border-slate-800 text-[11px] font-mono text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                Serial Monitor (9600)
              </span>
              <span className="text-slate-500">tick #{tick}</span>
            </div>
            <div className="p-3 font-mono text-[11px] text-emerald-300 space-y-1 overflow-y-auto flex-1">
              {!powerOn ? (
                <p className="text-slate-500">[Nguồn đang tắt — bật nguồn để chạy bo mạch]</p>
              ) : !exec.valid ? (
                <p className="text-rose-400">[Không thể thực thi vì có lỗi cú pháp]</p>
              ) : exec.serialLogs.length === 0 ? (
                <p className="text-slate-400">[Chưa có lệnh Serial.println() nào được gọi]</p>
              ) : (
                exec.serialLogs.map((line, i) => (
                  <div key={i} className="break-words">
                    &gt; {line}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* PWM Oscilloscope when enabled */}
      {showGraph && (
        <OscilloscopeCanvas
          title="Đồ thị xung PWM chân D9 (490 Hz) & Điện áp trung bình"
          subtitle="Điện áp trung bình U_tb = 5V × (PWM / 255)"
          timeAxisMs={pwmWave.timeAxisMs}
          yMin={-0.5}
          yMax={5.5}
          animateScroll={false}
          exportName={`arduino_pwm_sim${simId}`}
          channels={[
            { label: 'Xung PWM D9', color: '#38bdf8', unit: 'V', values: pwmWave.vPwm },
            { label: 'Điện áp TB', color: '#f59e0b', unit: 'V', values: pwmWave.vAvg },
          ]}
        />
      )}
    </div>
  );
};
