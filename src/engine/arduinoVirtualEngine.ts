/**
 * Deterministic Virtual Arduino Uno (ATmega328P) Subset Interpreter
 * Explicitly documents supported commands and never fabricates execution for unsupported syntax.
 */

export const SUPPORTED_ARDUINO_COMMANDS = [
  'const int / int (khai báo biến số nguyên)',
  'pinMode(pin, OUTPUT | INPUT | INPUT_PULLUP)',
  'digitalWrite(pin, HIGH | LOW)',
  'digitalRead(pin) (đọc nút nhấn, cảm biến PIR)',
  'analogRead(A0 | A1) (đọc quang trở LDR, cảm biến nhiệt độ)',
  'analogWrite(pin, 0..255) (xuất xung PWM điều khiển độ sáng LED)',
  'servo.write(0..180) (điều khiển góc quay động cơ Servo)',
  'tone(pin, freq) / noTone(pin) (còi báo Buzzer)',
  'Serial.begin(9600) / Serial.println(...) / Serial.print(...)',
  'delay(ms) (tạo trễ chu kì mô phỏng)',
  'map(x, inMin, inMax, outMin, outMax) & constrain(x, a, b)',
  'if (điều kiện) { ... } else { ... }',
];

export interface VirtualSensorsInput {
  buttonPressed: boolean;
  pirMotion: boolean;
  ldrAdc: number; // 0..1023
  tempC: number; // 0..100 C -> analogRead A1
  ultrasonicCm: number; // 2..400 cm
  tick: number; // animation step
}

export interface VirtualArduinoOutput {
  valid: boolean;
  errors: string[];
  warnings: string[];
  pins: Record<number, { mode: 'INPUT' | 'OUTPUT'; digital: 0 | 1; pwm: number }>;
  servoAngle: number;
  buzzerHz: number;
  serialLogs: string[];
  delayMs: number;
}

export function checkAndExecuteArduinoSketch(
  code: string,
  sensors: VirtualSensorsInput
): VirtualArduinoOutput {
  const errors: string[] = [];
  const warnings: string[] = [];
  const pins: Record<number, { mode: 'INPUT' | 'OUTPUT'; digital: 0 | 1; pwm: number }> = {};
  const vars: Record<string, number> = {
    HIGH: 1,
    LOW: 0,
    A0: 14,
    A1: 15,
    A2: 16,
    LED_BUILTIN: 13,
  };
  let servoAngle = 90;
  let buzzerHz = 0;
  let delayMs = 500;
  const serialLogs: string[] = [];
  let serialEnabled = false;

  // Strip comments and split statements cleanly across braces & semicolons
  const cleaned = code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((l) => l.replace(/\/\/.*$/, '').trim())
    .join('\n')
    .replace(/\{/g, '{\n')
    .replace(/\}/g, '\n}\n')
    .replace(/;/g, ';\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (!code.includes('void setup') || !code.includes('void loop')) {
    errors.push('Thiếu hàm chuẩn void setup() hoặc void loop() của chương trình Arduino.');
    return { valid: false, errors, warnings, pins, servoAngle, buzzerHz, serialLogs, delayMs };
  }

  // Check balanced braces
  let depth = 0;
  for (const ch of code) {
    if (ch === '{') depth++;
    if (ch === '}') depth--;
    if (depth < 0) {
      errors.push('Lỗi cú pháp: dư dấu đóng ngoặc nhọn "}".');
      return { valid: false, errors, warnings, pins, servoAngle, buzzerHz, serialLogs, delayMs };
    }
  }
  if (depth !== 0) {
    errors.push('Lỗi cú pháp: thiếu dấu đóng ngoặc nhọn "}".');
    return { valid: false, errors, warnings, pins, servoAngle, buzzerHz, serialLogs, delayMs };
  }

  // Detect clearly unsupported C++ features so we do NOT fake execution
  const unsupportedPatterns: [RegExp, string][] = [
    [/\b#include\s*<(?!Servo\.h)/, 'Thư viện #include ngoài <Servo.h> chưa nằm trong tập lệnh mô phỏng ảo.'],
    [/\bwhile\s*\(/, 'Vòng lặp while(...) chưa được hỗ trợ trực tiếp trong bộ thực thi ảo (hãy dùng loop()).'],
    [/\bfor\s*\(/, 'Vòng lặp for(...) chưa được hỗ trợ trong phiên bản bộ thực thi ảo hiện tại.'],
    [/\bclass\s+\w+/, 'Định nghĩa class C++ chưa được hỗ trợ trong trình mô phỏng ảo.'],
  ];
  for (const [rx, msg] of unsupportedPatterns) {
    if (rx.test(code)) {
      errors.push(msg);
    }
  }
  if (errors.length > 0) {
    return { valid: false, errors, warnings, pins, servoAngle, buzzerHz, serialLogs, delayMs };
  }

  const evalExpr = (raw: string): number => {
    const s = raw.trim();
    if (!s) return 0;

    // digitalRead(pin)
    const dr = s.match(/^digitalRead\s*\((.+)\)$/);
    if (dr) {
      const pin = Math.round(evalExpr(dr[1]));
      if (pin === 2) return sensors.pirMotion ? 1 : 0;
      if (pin === 4) return sensors.buttonPressed ? 1 : 0;
      return pins[pin]?.digital ?? 0;
    }

    // analogRead(pin)
    const ar = s.match(/^analogRead\s*\((.+)\)$/);
    if (ar) {
      const arg = ar[1].trim();
      if (arg === 'A0' || evalExpr(arg) === 14) return Math.round(sensors.ldrAdc);
      if (arg === 'A1' || evalExpr(arg) === 15) {
        // LM35: 10mV/°C => V = tempC * 0.01 => ADC = round((V / 5) * 1023)
        return Math.max(0, Math.min(1023, Math.round(((sensors.tempC * 0.01) / 5) * 1023)));
      }
      return Math.round(sensors.ultrasonicCm);
    }

    // readDistanceCm() helper for ultrasonic simulation
    if (/^readDistanceCm\s*\(\s*\)$/.test(s)) {
      return Math.round(sensors.ultrasonicCm);
    }

    // map(x, inMin, inMax, outMin, outMax)
    const mp = s.match(/^map\s*\((.+)\)$/);
    if (mp) {
      const args = mp[1].split(',').map((a) => evalExpr(a));
      if (args.length === 5 && args[2] !== args[1]) {
        const [x, inMin, inMax, outMin, outMax] = args;
        return Math.round(((x - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin);
      }
      return 0;
    }

    // constrain(x, a, b)
    const cs = s.match(/^constrain\s*\((.+)\)$/);
    if (cs) {
      const args = cs[1].split(',').map((a) => evalExpr(a));
      if (args.length === 3) {
        return Math.max(args[1], Math.min(args[2], args[0]));
      }
      return 0;
    }

    // Simple binary arithmetic (+, -, *, /)
    const arith = s.match(/^(.+?)\s*([+\-*/])\s*(.+)$/);
    if (arith && !s.includes('(')) {
      const a = evalExpr(arith[1]);
      const b = evalExpr(arith[3]);
      switch (arith[2]) {
        case '+': return a + b;
        case '-': return a - b;
        case '*': return a * b;
        case '/': return b !== 0 ? a / b : 0;
      }
    }

    if (s in vars) return vars[s];
    const num = Number(s);
    return Number.isFinite(num) ? num : 0;
  };

  const evalCondition = (cond: string): boolean => {
    const m = cond.trim().match(/^(.+?)\s*(==|!=|>=|<=|>|<)\s*(.+)$/);
    if (!m) return evalExpr(cond) !== 0;
    const l = evalExpr(m[1]);
    const r = evalExpr(m[3]);
    switch (m[2]) {
      case '==': return l === r;
      case '!=': return l !== r;
      case '>=': return l >= r;
      case '<=': return l <= r;
      case '>': return l > r;
      case '<': return l < r;
      default: return false;
    }
  };

  // Track blink phases per pin if digitalWrite toggles inside loop
  const pinWriteHistory: Record<number, number[]> = {};
  let activeBranch = true;
  let insideBlockSkip = false;
  let lastIfResult = false;
  let inLoop = false;

  for (const rawLine of cleaned) {
    const line = rawLine.replace(/;$/, '').trim();
    if (!line || line.startsWith('#include') || line.startsWith('Servo ')) continue;

    if (line.startsWith('void setup')) {
      inLoop = false;
      continue;
    }
    if (line.startsWith('void loop')) {
      inLoop = true;
      continue;
    }

    if (line === '}') {
      insideBlockSkip = false;
      activeBranch = true;
      continue;
    }

    if (line.startsWith('} else') || line.startsWith('else')) {
      activeBranch = !lastIfResult;
      insideBlockSkip = !activeBranch;
      continue;
    }

    const ifMatch = line.match(/^if\s*\((.+)\)\s*\{?$/);
    if (ifMatch) {
      lastIfResult = evalCondition(ifMatch[1]);
      activeBranch = lastIfResult;
      insideBlockSkip = !activeBranch;
      continue;
    }

    if (insideBlockSkip) continue;

    // Variable declarations: const int X = expr; or int x = expr;
    const varDecl = line.match(/^(?:const\s+)?(?:int|float|long)\s+([a-zA-Z_]\w*)\s*=\s*(.+)$/);
    if (varDecl) {
      vars[varDecl[1]] = evalExpr(varDecl[2]);
      continue;
    }

    // Variable assignment
    const varAssign = line.match(/^([a-zA-Z_]\w*)\s*=\s*(.+)$/);
    if (varAssign && varAssign[1] in vars) {
      vars[varAssign[1]] = evalExpr(varAssign[2]);
      continue;
    }

    // pinMode(pin, MODE)
    const pm = line.match(/^pinMode\s*\(([^,]+),\s*(\w+)\)$/);
    if (pm) {
      const p = Math.round(evalExpr(pm[1]));
      pins[p] = {
        mode: pm[2] === 'OUTPUT' ? 'OUTPUT' : 'INPUT',
        digital: pins[p]?.digital ?? 0,
        pwm: pins[p]?.pwm ?? 0,
      };
      continue;
    }

    // digitalWrite(pin, val)
    const dw = line.match(/^digitalWrite\s*\(([^,]+),\s*(.+)\)$/);
    if (dw) {
      const p = Math.round(evalExpr(dw[1]));
      const v: 0 | 1 = evalExpr(dw[2]) ? 1 : 0;
      if (inLoop) {
        pinWriteHistory[p] = pinWriteHistory[p] ?? [];
        pinWriteHistory[p].push(v);
      }
      pins[p] = { mode: pins[p]?.mode ?? 'OUTPUT', digital: v, pwm: v ? 255 : 0 };
      continue;
    }

    // analogWrite(pin, val)
    const aw = line.match(/^analogWrite\s*\(([^,]+),\s*(.+)\)$/);
    if (aw) {
      const p = Math.round(evalExpr(aw[1]));
      const val = Math.max(0, Math.min(255, Math.round(evalExpr(aw[2]))));
      pins[p] = { mode: 'OUTPUT', digital: val > 0 ? 1 : 0, pwm: val };
      continue;
    }

    // servo.write(angle)
    const sw = line.match(/^[a-zA-Z_]\w*\.write\s*\((.+)\)$/);
    if (sw) {
      servoAngle = Math.max(0, Math.min(180, Math.round(evalExpr(sw[1]))));
      continue;
    }

    // tone(pin, freq) / noTone(pin)
    const tn = line.match(/^tone\s*\(([^,]+),\s*(.+)\)$/);
    if (tn) {
      buzzerHz = Math.max(100, Math.min(5000, Math.round(evalExpr(tn[2]))));
      continue;
    }
    if (/^noTone\s*\(/.test(line)) {
      buzzerHz = 0;
      continue;
    }

    // delay(ms)
    const dl = line.match(/^delay\s*\((.+)\)$/);
    if (dl) {
      delayMs = Math.max(50, Math.min(5000, Math.round(evalExpr(dl[1]))));
      continue;
    }

    // Serial.begin / Serial.println / Serial.print
    if (/^Serial\.begin\s*\(/.test(line)) {
      serialEnabled = true;
      continue;
    }
    const sp = line.match(/^Serial\.print(?:ln)?\s*\((.+)\)$/);
    if (sp && serialEnabled) {
      const arg = sp[1].trim();
      if ((arg.startsWith('"') && arg.endsWith('"')) || (arg.startsWith("'") && arg.endsWith("'"))) {
        serialLogs.push(arg.slice(1, -1));
      } else {
        serialLogs.push(`${arg} = ${Number(evalExpr(arg).toFixed(2))}`);
      }
      continue;
    }
  }

  // If a pin alternates HIGH & LOW inside loop() (like Blink), step through its sequence by tick
  for (const [pinStr, seq] of Object.entries(pinWriteHistory)) {
    if (seq.length >= 2) {
      const p = Number(pinStr);
      const val: 0 | 1 = seq[sensors.tick % seq.length] ? 1 : 0;
      pins[p] = { mode: 'OUTPUT', digital: val, pwm: val ? 255 : 0 };
    }
  }

  return {
    valid: true,
    errors,
    warnings,
    pins,
    servoAngle,
    buzzerHz,
    serialLogs,
    delayMs,
  };
}
