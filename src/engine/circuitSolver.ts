import {
  CircuitComponent,
  CircuitFault,
  CircuitSolveResult,
  CircuitWire,
  ComponentTelemetry,
} from '../types/electrolab';

/**
 * Union-Find to cluster connected component pins into electrical nets (nodes).
 */
class DisjointSet {
  private parent = new Map<string, string>();

  find(x: string): string {
    if (!this.parent.has(x)) {
      this.parent.set(x, x);
      return x;
    }
    let root = x;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root)!;
    }
    let curr = x;
    while (curr !== root) {
      const next = this.parent.get(curr)!;
      this.parent.set(curr, root);
      curr = next;
    }
    return root;
  }

  union(a: string, b: string) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) {
      this.parent.set(ra, rb);
    }
  }
}

/**
 * Gaussian elimination with partial pivoting for linear system A * x = b.
 */
function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  if (n === 0) return [];
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = r;
      }
    }

    if (maxAbs < 1e-12) {
      return null; // Singular matrix (short circuit or ungrounded floating subcircuit)
    }

    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }

    const pivot = M[col][col];
    for (let j = col; j <= n; j++) {
      M[col][j] /= pivot;
    }

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      if (Math.abs(factor) < 1e-15) continue;
      for (let j = col; j <= n; j++) {
        M[r][j] -= factor * M[col][j];
      }
    }
  }

  return M.map((row) => row[n]);
}

/**
 * Computes LDR resistance (Ohms) from ambient illuminance in lux (10..1000 lux).
 * Realistic GL5528 CdS photoresistor curve: R ≈ 500k / (lux^0.85)
 */
export function computeLdrResistance(lux: number): number {
  const safeLux = Math.max(1, Math.min(2000, lux));
  return Math.round(120000 / Math.pow(safeLux, 0.85));
}

function pinKey(compId: string, pin: 0 | 1): string {
  return `${compId}:${pin}`;
}

/**
 * Genuine Modified Nodal Analysis (MNA) DC Circuit Solver with iterative diode/LED conduction state
 * and automatic engineering fault diagnostics.
 */
export function solveCircuit(
  components: CircuitComponent[],
  wires: CircuitWire[]
): CircuitSolveResult {
  const faults: CircuitFault[] = [];
  const telemetry: Record<string, ComponentTelemetry> = {};

  if (components.length === 0) {
    return {
      converged: true,
      nodeVoltages: {},
      telemetry: {},
      faults: [],
      totalPowerW: 0,
      sourceCurrentA: 0,
    };
  }

  // 1. Build electrical connectivity nets via Union-Find
  const dsu = new DisjointSet();
  for (const c of components) {
    dsu.find(pinKey(c.id, 0));
    if (c.type !== 'GND') {
      dsu.find(pinKey(c.id, 1));
    }
  }

  const pinConnectionCount = new Map<string, number>();
  for (const w of wires) {
    const k1 = pinKey(w.fromCompId, w.fromPin);
    const k2 = pinKey(w.toCompId, w.toPin);
    dsu.union(k1, k2);
    pinConnectionCount.set(k1, (pinConnectionCount.get(k1) ?? 0) + 1);
    pinConnectionCount.set(k2, (pinConnectionCount.get(k2) ?? 0) + 1);
  }

  // Detect unconnected / floating component pins
  for (const c of components) {
    if (c.type === 'GND') continue;
    const c0 = pinConnectionCount.get(pinKey(c.id, 0)) ?? 0;
    const c1 = pinConnectionCount.get(pinKey(c.id, 1)) ?? 0;
    if (c0 === 0 || c1 === 0) {
      faults.push({
        id: `open-${c.id}`,
        severity: 'warning',
        code: 'OPEN_PIN',
        title: `Hở mạch tại ${c.label}`,
        detail: `${c.label} có chân chưa được nối dây kín mạch.`,
        suggestion: 'Nối cả hai cực của linh kiện vào các nút trong mạch.',
        componentIds: [c.id],
      });
    }
  }

  // 2. Identify Ground reference net
  const gndComps = components.filter((c) => c.type === 'GND');
  const dcSources = components.filter((c) => c.type === 'DC_SOURCE');

  let groundRoot: string | null = null;
  if (gndComps.length > 0) {
    groundRoot = dsu.find(pinKey(gndComps[0].id, 0));
    for (let i = 1; i < gndComps.length; i++) {
      dsu.union(pinKey(gndComps[0].id, 0), pinKey(gndComps[i].id, 0));
    }
    groundRoot = dsu.find(pinKey(gndComps[0].id, 0));
  } else if (dcSources.length > 0) {
    // Soft virtual reference at negative terminal of first DC source, while alerting student
    groundRoot = dsu.find(pinKey(dcSources[0].id, 1));
    faults.push({
      id: 'missing-gnd',
      severity: 'info',
      code: 'NO_GND',
      title: 'Chưa gắn kí hiệu nối đất (GND)',
      detail: `Hệ thống tạm lấy cực âm của ${dcSources[0].label} làm mốc 0V để giải mạch.`,
      suggestion: 'Thêm linh kiện GND nối vào cực âm nguồn để đúng chuẩn sơ đồ nguyên lí.',
      componentIds: [dcSources[0].id],
    });
  } else {
    faults.push({
      id: 'no-source',
      severity: 'warning',
      code: 'NO_SOURCE',
      title: 'Mạch chưa có nguồn điện',
      detail: 'Chưa phát hiện nguồn điện áp DC trong sơ đồ.',
      suggestion: 'Kéo thả một Nguồn DC từ thư viện linh kiện vào bảng mạch.',
      componentIds: [],
    });
  }

  // Direct short-circuit check across any voltage source
  for (const src of dcSources) {
    const r0 = dsu.find(pinKey(src.id, 0));
    const r1 = dsu.find(pinKey(src.id, 1));
    if (r0 === r1) {
      faults.push({
        id: `short-${src.id}`,
        severity: 'error',
        code: 'SHORT_CIRCUIT',
        title: `Ngắn mạch trực tiếp nguồn ${src.label}`,
        detail: `Cực dương và cực âm của ${src.label} đang nối thẳng với nhau (R = 0 Ω).`,
        suggestion: 'Ngắt dây nối tắt và mắc nối tiếp tải hoặc điện trở hạn dòng.',
        componentIds: [src.id],
      });
      return {
        converged: false,
        errorMessage: `Ngắn mạch trực tiếp nguồn ${src.label}.`,
        nodeVoltages: {},
        telemetry,
        faults,
        totalPowerW: 0,
        sourceCurrentA: Infinity,
      };
    }
  }

  // Assign integer indices to non-ground nodes
  const rootToIndex = new Map<string, number>();
  let nodeCount = 0;
  for (const c of components) {
    const pins: (0 | 1)[] = c.type === 'GND' ? [0] : [0, 1];
    for (const p of pins) {
      const r = dsu.find(pinKey(c.id, p));
      if (r !== groundRoot && !rootToIndex.has(r)) {
        rootToIndex.set(r, nodeCount++);
      }
    }
  }

  // Track diode/LED conducting states for iterative piecewise-linear MNA
  const diodeConducting = new Map<string, boolean>();
  for (const c of components) {
    if (c.type === 'LED' || c.type === 'DIODE') {
      diodeConducting.set(c.id, true); // Initial guess: forward-biased
    }
  }

  let solution: number[] | null = null;
  let converged = false;

  // Add tiny GMIN conductance (1e-9 S) from every node to ground to avoid singular floating islands
  const GMIN = 1e-9;

  for (let iter = 0; iter < 12; iter++) {
    // Voltage sources include DC_SOURCE + conducting diodes/LEDs (modeled as Vf source + small Rd = 15Ω)
    // Actually modeling conducting diode/LED via Norton equivalent (G = 1/Rd, I = Vf/Rd) avoids extra MNA rows and prevents voltage-source loops!
    const numV = dcSources.length;
    const size = nodeCount + numV;

    if (size === 0) {
      solution = [];
      converged = true;
      break;
    }

    const A: number[][] = Array.from({ length: size }, () => Array(size).fill(0));
    const b: number[] = Array(size).fill(0);

    for (let i = 0; i < nodeCount; i++) {
      A[i][i] += GMIN;
    }

    const stampConductance = (n0: number | undefined, n1: number | undefined, G: number) => {
      if (n0 !== undefined) A[n0][n0] += G;
      if (n1 !== undefined) A[n1][n1] += G;
      if (n0 !== undefined && n1 !== undefined) {
        A[n0][n1] -= G;
        A[n1][n0] -= G;
      }
    };

    const stampCurrentSource = (nFrom: number | undefined, nTo: number | undefined, I: number) => {
      // Current I flows from nFrom to nTo
      if (nFrom !== undefined) b[nFrom] -= I;
      if (nTo !== undefined) b[nTo] += I;
    };

    for (const c of components) {
      if (c.type === 'GND') continue;
      const r0 = dsu.find(pinKey(c.id, 0));
      const r1 = dsu.find(pinKey(c.id, 1));
      const n0 = r0 === groundRoot ? undefined : rootToIndex.get(r0);
      const n1 = r1 === groundRoot ? undefined : rootToIndex.get(r1);

      switch (c.type) {
        case 'RESISTOR':
        case 'LAMP': {
          const R = Math.max(0.1, c.value);
          stampConductance(n0, n1, 1 / R);
          break;
        }
        case 'LDR': {
          const R = Math.max(50, computeLdrResistance(c.lux ?? 200));
          stampConductance(n0, n1, 1 / R);
          break;
        }
        case 'SWITCH': {
          const R = c.closed ? 0.01 : 1e8;
          stampConductance(n0, n1, 1 / R);
          break;
        }
        case 'AMMETER': {
          stampConductance(n0, n1, 1 / 0.01);
          break;
        }
        case 'VOLTMETER': {
          stampConductance(n0, n1, 1 / 1e7);
          break;
        }
        case 'CAPACITOR': {
          // DC steady-state open circuit with high leakage R
          stampConductance(n0, n1, 1 / 1e7);
          break;
        }
        case 'INDUCTOR': {
          // DC steady-state low winding resistance
          stampConductance(n0, n1, 1 / 0.5);
          break;
        }
        case 'LED':
        case 'DIODE': {
          const isOn = diodeConducting.get(c.id) ?? false;
          const vf = c.type === 'LED' ? (c.value || 2.0) : (c.value || 0.7);
          if (isOn) {
            const rd = c.type === 'LED' ? 15 : 5; // dynamic series resistance
            const G = 1 / rd;
            stampConductance(n0, n1, G);
            // Current from n0 to n1 is (V0 - V1 - Vf)/rd = G*(V0-V1) - G*Vf
            // So equivalent current source of value G*Vf goes from n1 to n0
            stampCurrentSource(n1, n0, G * vf);
          } else {
            stampConductance(n0, n1, 1e-7); // Reverse leakage
          }
          break;
        }
        default:
          break;
      }
    }

    // Stamp DC Voltage Sources
    dcSources.forEach((src, sIdx) => {
      const r0 = dsu.find(pinKey(src.id, 0));
      const r1 = dsu.find(pinKey(src.id, 1));
      const n0 = r0 === groundRoot ? undefined : rootToIndex.get(r0);
      const n1 = r1 === groundRoot ? undefined : rootToIndex.get(r1);
      const row = nodeCount + sIdx;

      if (n0 !== undefined) {
        A[n0][row] += 1;
        A[row][n0] += 1;
      }
      if (n1 !== undefined) {
        A[n1][row] -= 1;
        A[row][n1] -= 1;
      }
      // Small internal resistance 0.05 Ohm for numerical robustness against parallel sources
      A[row][row] -= 0.05;
      b[row] = src.value;
    });

    const x = solveLinearSystem(A, b);
    if (!x) {
      return {
        converged: false,
        errorMessage: 'Hệ phương trình mạch suy biến (kiểm tra ngắn mạch hoặc nguồn mắc song song xung đột).',
        nodeVoltages: {},
        telemetry,
        faults: [
          ...faults,
          {
            id: 'singular-matrix',
            severity: 'error',
            code: 'SINGULAR',
            title: 'Xung đột vòng nguồn hoặc ngắn mạch',
            detail: 'Không thể giải duy nhất điện thế các nút do vòng nguồn không hợp lệ.',
            suggestion: 'Kiểm tra lại dây nối nguồn điện và đảm bảo không nối tắt nguồn.',
            componentIds: dcSources.map((s) => s.id),
          },
        ],
        totalPowerW: 0,
        sourceCurrentA: 0,
      };
    }

    solution = x;

    // Verify diode/LED states consistency
    let stateChanged = false;
    for (const c of components) {
      if (c.type !== 'LED' && c.type !== 'DIODE') continue;
      const r0 = dsu.find(pinKey(c.id, 0));
      const r1 = dsu.find(pinKey(c.id, 1));
      const v0 = r0 === groundRoot ? 0 : x[rootToIndex.get(r0)!];
      const v1 = r1 === groundRoot ? 0 : x[rootToIndex.get(r1)!];
      const vd = v0 - v1;
      const vf = c.type === 'LED' ? (c.value || 2.0) : (c.value || 0.7);
      const wasOn = diodeConducting.get(c.id) ?? false;
      const shouldBeOn = vd >= vf - 0.02;
      if (wasOn !== shouldBeOn) {
        diodeConducting.set(c.id, shouldBeOn);
        stateChanged = true;
      }
    }

    if (!stateChanged) {
      converged = true;
      break;
    }
  }

  if (!solution) {
    return {
      converged: false,
      errorMessage: 'Không giải được mạch.',
      nodeVoltages: {},
      telemetry,
      faults,
      totalPowerW: 0,
      sourceCurrentA: 0,
    };
  }

  // Extract node voltages
  const nodeVoltages: Record<string, number> = {};
  const getV = (compId: string, pin: 0 | 1): number => {
    const r = dsu.find(pinKey(compId, pin));
    if (r === groundRoot) return 0;
    const idx = rootToIndex.get(r);
    return idx !== undefined ? solution![idx] : 0;
  };

  for (const [root, idx] of rootToIndex.entries()) {
    nodeVoltages[root] = solution[idx];
  }
  if (groundRoot) nodeVoltages[groundRoot] = 0;

  let totalPowerW = 0;
  let sourceCurrentA = 0;

  // Compute component telemetry & physical safety/fault checks
  let totalRForTau = 0;
  let totalCForTau = 0;

  for (const c of components) {
    if (c.type === 'GND') {
      telemetry[c.id] = {
        componentId: c.id,
        vPin0: 0,
        vPin1: 0,
        voltageDrop: 0,
        currentA: 0,
        powerW: 0,
        stateText: '0.00 V (Mốc)',
        isActive: true,
        isOverloaded: false,
      };
      continue;
    }

    const v0 = getV(c.id, 0);
    const v1 = getV(c.id, 1);
    const dv = v0 - v1;
    let currentA = 0;
    let stateText = 'Bình thường';
    let isActive = false;
    let isOverloaded = false;

    if (c.type === 'DC_SOURCE') {
      const sIdx = dcSources.findIndex((s) => s.id === c.id);
      // In MNA, x[nodeCount + sIdx] is current entering positive terminal -> negate for supplied current
      currentA = -solution[nodeCount + sIdx];
      sourceCurrentA += Math.abs(currentA);
      isActive = Math.abs(currentA) > 1e-4;
      stateText = `Phát ${(Math.abs(currentA) * 1000).toFixed(1)} mA`;
      if (Math.abs(currentA) > 2.5) {
        isOverloaded = true;
        faults.push({
          id: `overcurrent-src-${c.id}`,
          severity: 'error',
          code: 'OVERCURRENT_SOURCE',
          title: `Quá dòng tại nguồn ${c.label} (${Math.abs(currentA).toFixed(2)} A)`,
          detail: `Dòng ra từ ${c.label} quá lớn, có dấu hiệu ngắn mạch hoặc tổng trở mạch quá nhỏ.`,
          suggestion: 'Kiểm tra điện trở tải và tránh nối tắt nhánh nguồn.',
          componentIds: [c.id],
        });
      }
    } else if (c.type === 'RESISTOR' || c.type === 'LAMP') {
      const R = Math.max(0.1, c.value);
      currentA = dv / R;
      totalRForTau += R;
      const pW = Math.abs(dv * currentA);
      isActive = Math.abs(currentA) > 1e-4;
      const rated = c.ratedPowerW ?? (c.type === 'LAMP' ? 5 : 0.25);
      if (c.type === 'RESISTOR' && pW > rated) {
        isOverloaded = true;
        stateText = `Quá công suất (${pW.toFixed(2)} W > ${rated} W)`;
        faults.push({
          id: `overpower-${c.id}`,
          severity: 'warning',
          code: 'OVERPOWER_R',
          title: `Quá công suất tại ${c.label}`,
          detail: `${c.label} đang tiêu thụ ${pW.toFixed(2)} W, vượt định mức ${rated} W.`,
          suggestion: 'Tăng trị số điện trở hoặc dùng điện trở công suất lớn hơn (0.5 W / 1 W).',
          componentIds: [c.id],
        });
      } else {
        stateText = c.type === 'LAMP' ? (isActive ? `Sáng (${pW.toFixed(2)} W)` : 'Tắt') : `${(Math.abs(currentA) * 1000).toFixed(1)} mA`;
      }
    } else if (c.type === 'LDR') {
      const R = Math.max(50, computeLdrResistance(c.lux ?? 200));
      currentA = dv / R;
      isActive = Math.abs(currentA) > 1e-5;
      stateText = `${c.lux ?? 200} lux → ${(R / 1000).toFixed(2)} kΩ`;
    } else if (c.type === 'SWITCH') {
      const R = c.closed ? 0.01 : 1e8;
      currentA = dv / R;
      isActive = Boolean(c.closed);
      stateText = c.closed ? 'Đóng (ON)' : 'Mở (OFF)';
    } else if (c.type === 'AMMETER') {
      currentA = dv / 0.01;
      isActive = Math.abs(currentA) > 1e-5;
      stateText = `${(currentA * 1000).toFixed(2)} mA`;
    } else if (c.type === 'VOLTMETER') {
      currentA = dv / 1e7;
      isActive = Math.abs(dv) > 1e-3;
      stateText = `${dv.toFixed(2)} V`;
    } else if (c.type === 'CAPACITOR') {
      currentA = dv / 1e7;
      totalCForTau += c.value;
      isActive = Math.abs(dv) > 0.05;
      stateText = `Đã nạp ${Math.abs(dv).toFixed(2)} V`;
    } else if (c.type === 'INDUCTOR') {
      currentA = dv / 0.5;
      isActive = Math.abs(currentA) > 1e-4;
      stateText = `Dòng DC ${(Math.abs(currentA) * 1000).toFixed(1)} mA`;
    } else if (c.type === 'LED' || c.type === 'DIODE') {
      const isOn = diodeConducting.get(c.id) ?? false;
      const vf = c.type === 'LED' ? (c.value || 2.0) : (c.value || 0.7);
      const rd = c.type === 'LED' ? 15 : 5;
      currentA = isOn ? Math.max(0, (dv - vf) / rd) : dv * 1e-7;
      const currentMa = currentA * 1000;

      if (c.type === 'LED') {
        if (dv < -0.5) {
          stateText = 'Phân cực ngược (Tắt)';
          faults.push({
            id: `rev-led-${c.id}`,
            severity: 'warning',
            code: 'REVERSE_LED',
            title: `${c.label} bị đấu ngược cực tính`,
            detail: `Điện áp trên ${c.label} là ${dv.toFixed(2)} V (âm). LED chỉ phát sáng khi phân cực thuận.`,
            suggestion: 'Xoay 180° hoặc đổi dây nối hai chân Anode (+) và Cathode (-).',
            componentIds: [c.id],
          });
        } else if (currentMa > 30) {
          isActive = true;
          isOverloaded = true;
          stateText = `QUÁ DÒNG ${currentMa.toFixed(1)} mA (Nguy cơ cháy LED)`;
          faults.push({
            id: `overcurrent-led-${c.id}`,
            severity: 'error',
            code: 'LED_NO_LIMITER',
            title: `Quá dòng qua ${c.label} (${currentMa.toFixed(1)} mA > 25 mA)`,
            detail: `Dòng điện vượt mức chịu đựng của LED tiêu chuẩn (10–20 mA), dễ gây cháy linh kiện.`,
            suggestion: 'Mắc nối tiếp điện trở hạn dòng R = (U_nguồn - U_LED) / 0.015 (thường 220 Ω – 470 Ω).',
            componentIds: [c.id],
          });
        } else if (currentMa >= 1) {
          isActive = true;
          stateText = `Phát sáng (${currentMa.toFixed(1)} mA)`;
        } else {
          stateText = 'Chưa đủ áp ngưỡng (Tắt)';
        }
      } else {
        if (isOn && currentMa >= 0.5) {
          isActive = true;
          stateText = `Dẫn thuận (${currentMa.toFixed(1)} mA)`;
        } else if (dv < -0.2) {
          stateText = 'Phân cực ngược (Khóa)';
        } else {
          stateText = 'Chưa mở (U < 0.7V)';
        }
      }
    }

    const powerW = Math.abs(dv * currentA);
    if (c.type !== 'DC_SOURCE') {
      totalPowerW += powerW;
    }

    telemetry[c.id] = {
      componentId: c.id,
      vPin0: v0,
      vPin1: v1,
      voltageDrop: dv,
      currentA,
      powerW,
      stateText,
      isActive,
      isOverloaded,
    };
  }

  const timeConstantMs =
    totalRForTau > 0 && totalCForTau > 0
      ? Number(((totalRForTau * totalCForTau * 1e-6) * 1000).toFixed(2))
      : undefined;

  return {
    converged,
    nodeVoltages,
    telemetry,
    faults,
    totalPowerW,
    sourceCurrentA,
    timeConstantMs,
  };
}
