import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Cable,
  CheckCircle2,
  Download,
  Plus,
  Power,
  Redo2,
  RotateCw,
  Save,
  Sparkles,
  Trash2,
  Undo2,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CIRCUIT_PRESETS } from '../data/circuitPresets';
import { computeLdrResistance, solveCircuit } from '../engine/circuitSolver';
import {
  CircuitComponent,
  CircuitPreset,
  CircuitWire,
  ComponentType,
} from '../types/electrolab';
import { exportSvgToPng } from '../utils/exporters';
import { OscilloscopeCanvas } from './OscilloscopeCanvas';

interface CircuitWorkshopProps {
  initialPresetId?: string;
  savedCircuits: CircuitPreset[];
  onSaveCircuit: (preset: CircuitPreset) => void;
}

const PALETTE_ITEMS: { type: ComponentType; name: string; defaultVal: number; unit: string; prefix: string }[] = [
  { type: 'DC_SOURCE', name: 'Nguồn DC', defaultVal: 9, unit: 'V', prefix: 'V' },
  { type: 'GND', name: 'Nối đất GND', defaultVal: 0, unit: 'V', prefix: 'GND' },
  { type: 'RESISTOR', name: 'Điện trở R', defaultVal: 330, unit: 'Ω', prefix: 'R' },
  { type: 'LED', name: 'Đèn LED', defaultVal: 2.0, unit: 'V', prefix: 'LED' },
  { type: 'DIODE', name: 'Diode 1N4007', defaultVal: 0.7, unit: 'V', prefix: 'D' },
  { type: 'SWITCH', name: 'Công tắc K', defaultVal: 0, unit: '', prefix: 'K' },
  { type: 'LAMP', name: 'Bóng đèn tải', defaultVal: 24, unit: 'Ω', prefix: 'Đèn' },
  { type: 'LDR', name: 'Quang trở LDR', defaultVal: 10000, unit: 'Ω', prefix: 'LDR' },
  { type: 'CAPACITOR', name: 'Tụ điện C', defaultVal: 100, unit: 'µF', prefix: 'C' },
  { type: 'INDUCTOR', name: 'Cuộn cảm L', defaultVal: 10, unit: 'mH', prefix: 'L' },
  { type: 'AMMETER', name: 'Ampe kế (A)', defaultVal: 0, unit: 'mA', prefix: 'A' },
  { type: 'VOLTMETER', name: 'Vôn kế (V)', defaultVal: 0, unit: 'V', prefix: 'VM' },
];

const GRID = 24;
const snap = (v: number) => Math.round(v / GRID) * GRID;

function getPinCoords(comp: CircuitComponent, pin: 0 | 1): { x: number; y: number } {
  if (comp.type === 'GND') {
    return { x: comp.x, y: comp.y - 20 };
  }
  const rad = (comp.rotation * Math.PI) / 180;
  const localX = pin === 0 ? -42 : 42;
  const rx = localX * Math.cos(rad);
  const ry = localX * Math.sin(rad);
  return { x: comp.x + rx, y: comp.y + ry };
}

export const CircuitWorkshop: React.FC<CircuitWorkshopProps> = ({
  initialPresetId,
  savedCircuits,
  onSaveCircuit,
}) => {
  const allPresets = useMemo(() => [...CIRCUIT_PRESETS, ...savedCircuits], [savedCircuits]);
  const initialPreset = useMemo(
    () => allPresets.find((p) => p.id === initialPresetId) ?? CIRCUIT_PRESETS[0],
    [allPresets, initialPresetId]
  );

  const [components, setComponents] = useState<CircuitComponent[]>(() =>
    initialPreset.components.map((c) => ({ ...c }))
  );
  const [wires, setWires] = useState<CircuitWire[]>(() =>
    initialPreset.wires.map((w) => ({ ...w }))
  );
  const [activePresetName, setActivePresetName] = useState(initialPreset.name);
  const [selectedCompId, setSelectedCompId] = useState<string | null>(initialPreset.components[0]?.id ?? null);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [wireStart, setWireStart] = useState<{ compId: string; pin: 0 | 1 } | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ dx: 0, dy: 0 });
  const [saveName, setSaveName] = useState('');
  const [saveFeedback, setSaveFeedback] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [masterPower, setMasterPower] = useState(true);
  const [zoomPct, setZoomPct] = useState(100);
  const [activeWireColor, setActiveWireColor] = useState('#0284c7');
  const [wireColors, setWireColors] = useState<Record<string, string>>({});
  const [historyPast, setHistoryPast] = useState<{ components: CircuitComponent[]; wires: CircuitWire[] }[]>([]);
  const [historyFuture, setHistoryFuture] = useState<{ components: CircuitComponent[]; wires: CircuitWire[] }[]>([]);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const pushHistory = (nextComps: CircuitComponent[], nextWires: CircuitWire[]) => {
    setHistoryPast((prev) => [
      ...prev.slice(-29),
      { components: components.map((c) => ({ ...c })), wires: wires.map((w) => ({ ...w })) },
    ]);
    setHistoryFuture([]);
    setComponents(nextComps);
    setWires(nextWires);
  };

  const handleUndo = () => {
    if (historyPast.length === 0) return;
    const last = historyPast[historyPast.length - 1];
    setHistoryFuture((f) => [
      { components: components.map((c) => ({ ...c })), wires: wires.map((w) => ({ ...w })) },
      ...f.slice(0, 29),
    ]);
    setHistoryPast((p) => p.slice(0, -1));
    setComponents(last.components);
    setWires(last.wires);
  };

  const handleRedo = () => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    setHistoryPast((p) => [
      ...p.slice(-29),
      { components: components.map((c) => ({ ...c })), wires: wires.map((w) => ({ ...w })) },
    ]);
    setHistoryFuture((f) => f.slice(1));
    setComponents(next.components);
    setWires(next.wires);
  };

  useEffect(() => {
    if (!initialPresetId) return;
    const found = allPresets.find((p) => p.id === initialPresetId);
    if (found) {
      setComponents(found.components.map((c) => ({ ...c })));
      setWires(found.wires.map((w) => ({ ...w })));
      setActivePresetName(found.name);
      setSelectedCompId(found.components[0]?.id ?? null);
      setWireStart(null);
      setAiAnalysis(null);
    }
  }, [initialPresetId, allPresets]);

  // Run real MNA Circuit Solver on every edit (respects Master Power ON/OFF switch)
  const effectiveComponents = useMemo(
    () =>
      masterPower
        ? components
        : components.map((c) => (c.type === 'DC_SOURCE' ? { ...c, value: 0 } : c)),
    [components, masterPower]
  );
  const solveResult = useMemo(
    () => solveCircuit(effectiveComponents, wires),
    [effectiveComponents, wires]
  );

  const selectedComp = useMemo(
    () => components.find((c) => c.id === selectedCompId) ?? null,
    [components, selectedCompId]
  );

  // Build live oscilloscope data for selected component or primary source + RC response
  const scopeData = useMemo(() => {
    const timeAxisMs: number[] = [];
    const totalMs = solveResult.timeConstantMs ? Math.max(20, solveResult.timeConstantMs * 5) : 40;
    const steps = 120;
    for (let i = 0; i <= steps; i++) {
      timeAxisMs.push((i / steps) * totalMs);
    }

    const src = components.find((c) => c.type === 'DC_SOURCE');
    const vSrc = src ? src.value : 0;
    const target = selectedComp && selectedComp.type !== 'GND' ? selectedComp : components.find((c) => c.type === 'LED' || c.type === 'CAPACITOR' || c.type === 'RESISTOR' || c.type === 'LAMP');
    const tel = target ? solveResult.telemetry[target.id] : undefined;

    const tau = solveResult.timeConstantMs;
    const vTargetSteady = tel ? Math.abs(tel.voltageDrop) : 0;
    const iTargetMa = tel ? Math.abs(tel.currentA) * 1000 : 0;

    const chV = timeAxisMs.map((t) => {
      if (tau && target?.type === 'CAPACITOR') {
        return vTargetSteady * (1 - Math.exp(-t / Math.max(0.5, tau)));
      }
      return vTargetSteady;
    });

    const chSrc = timeAxisMs.map(() => vSrc);
    const chI = timeAxisMs.map((t) => {
      if (tau && target?.type === 'CAPACITOR') {
        return (vSrc / Math.max(1, (components.find((c) => c.type === 'RESISTOR')?.value ?? 1000))) * 1000 * Math.exp(-t / Math.max(0.5, tau));
      }
      return iTargetMa;
    });

    const maxV = Math.max(5, vSrc * 1.2, vTargetSteady * 1.2, ...chI.map((v) => v / 5));

    return {
      timeAxisMs,
      yMax: Math.ceil(maxV),
      channels: [
        { label: `U nguồn (${src?.label ?? 'DC'})`, color: '#38bdf8', unit: 'V', values: chSrc },
        { label: `U trên ${target?.label ?? 'tải'}`, color: '#10b981', unit: 'V', values: chV },
        { label: `I (${target?.label ?? 'nhánh'}) ÷5`, color: '#f59e0b', unit: 'mA×5', values: chI.map((v) => v / 5) },
      ],
    };
  }, [components, selectedComp, solveResult]);

  const loadPreset = (preset: CircuitPreset) => {
    setComponents(preset.components.map((c) => ({ ...c })));
    setWires(preset.wires.map((w) => ({ ...w })));
    setActivePresetName(preset.name);
    setSelectedCompId(preset.components[0]?.id ?? null);
    setSelectedWireId(null);
    setWireStart(null);
    setAiAnalysis(null);
    setAiError(null);
  };

  const addComponent = (type: ComponentType) => {
    const spec = PALETTE_ITEMS.find((p) => p.type === type)!;
    const count = components.filter((c) => c.type === type).length + 1;
    const newComp: CircuitComponent = {
      id: `${type.toLowerCase()}_${Date.now()}_${Math.floor(Math.random() * 100)}`,
      type,
      label: type === 'GND' ? 'GND' : `${spec.prefix}${count}`,
      x: snap(240 + (components.length % 5) * 72),
      y: snap(144 + Math.floor(components.length / 5) * 72),
      rotation: 0,
      value: spec.defaultVal,
      unit: spec.unit,
      closed: type === 'SWITCH' ? true : undefined,
      lux: type === 'LDR' ? 200 : undefined,
      ratedPowerW: type === 'RESISTOR' ? 0.25 : undefined,
      ledColor: type === 'LED' ? 'red' : undefined,
    };
    pushHistory([...components, newComp], wires);
    setSelectedCompId(newComp.id);
  };

  const deleteSelected = () => {
    if (selectedWireId) {
      pushHistory(
        components,
        wires.filter((w) => w.id !== selectedWireId)
      );
      setSelectedWireId(null);
      return;
    }
    if (selectedCompId) {
      pushHistory(
        components.filter((c) => c.id !== selectedCompId),
        wires.filter((w) => w.fromCompId !== selectedCompId && w.toCompId !== selectedCompId)
      );
      setSelectedCompId(null);
    }
  };

  const rotateSelected = () => {
    if (!selectedCompId) return;
    pushHistory(
      components.map((c) =>
        c.id === selectedCompId
          ? { ...c, rotation: (((c.rotation + 90) % 360) as 0 | 90 | 180 | 270) }
          : c
      ),
      wires
    );
  };

  const handlePinClick = (compId: string, pin: 0 | 1, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!wireStart) {
      setWireStart({ compId, pin });
      return;
    }
    if (wireStart.compId === compId && wireStart.pin === pin) {
      setWireStart(null);
      return;
    }
    const exists = wires.some(
      (w) =>
        (w.fromCompId === wireStart.compId &&
          w.fromPin === wireStart.pin &&
          w.toCompId === compId &&
          w.toPin === pin) ||
        (w.toCompId === wireStart.compId &&
          w.toPin === wireStart.pin &&
          w.fromCompId === compId &&
          w.fromPin === pin)
    );
    if (!exists) {
      const newId = `w_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      pushHistory(components, [
        ...wires,
        {
          id: newId,
          fromCompId: wireStart.compId,
          fromPin: wireStart.pin,
          toCompId: compId,
          toPin: pin,
        },
      ]);
      setWireColors((prev) => ({ ...prev, [newId]: activeWireColor }));
    }
    setWireStart(null);
  };

  const getSvgPoint = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const transformed = pt.matrixTransform(ctm.inverse());
    return { x: transformed.x, y: transformed.y };
  };

  const handlePointerDownComp = (comp: CircuitComponent, e: React.PointerEvent) => {
    e.stopPropagation();
    setSelectedCompId(comp.id);
    setSelectedWireId(null);
    const p = getSvgPoint(e.clientX, e.clientY);
    setDraggingId(comp.id);
    setDragOffset({ dx: p.x - comp.x, dy: p.y - comp.y });
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
  };

  const handlePointerMoveSvg = (e: React.PointerEvent) => {
    if (!draggingId) return;
    const p = getSvgPoint(e.clientX, e.clientY);
    const nx = Math.max(48, Math.min(720, snap(p.x - dragOffset.dx)));
    const ny = Math.max(48, Math.min(360, snap(p.y - dragOffset.dy)));
    setComponents((prev) => prev.map((c) => (c.id === draggingId ? { ...c, x: nx, y: ny } : c)));
  };

  const handlePointerUpSvg = () => {
    setDraggingId(null);
  };

  const handleSaveCurrentCircuit = () => {
    const title = saveName.trim() || `${activePresetName} (Bản lưu)`;
    onSaveCircuit({
      id: `custom_${Date.now()}`,
      name: title,
      lessonRef: 'Mạch tự thiết kế trên Xưởng kéo thả',
      description: `${components.length} linh kiện · ${wires.length} dây nối`,
      components: components.map((c) => ({ ...c })),
      wires: wires.map((w) => ({ ...w })),
    });
    setSaveName('');
    setSaveFeedback(`Đã lưu mạch "${title}" vào thư viện cục bộ.`);
    setTimeout(() => setSaveFeedback(''), 3000);
  };

  const handleAiAnalyze = async () => {
    setAiLoading(true);
    setAiError(null);
    setAiAnalysis(null);
    try {
      const lines = [
        `Tên mạch: ${activePresetName}`,
        `Linh kiện (${components.length}):`,
        ...components.map((c) => {
          const t = solveResult.telemetry[c.id];
          return `- ${c.label} (${c.type}): giá trị=${c.type === 'LDR' ? `${c.lux} lux (${computeLdrResistance(c.lux ?? 200)} Ω)` : `${c.value} ${c.unit}`}${c.type === 'SWITCH' ? (c.closed ? ' [ĐÓNG]' : ' [MỞ]') : ''}, U=${t ? t.voltageDrop.toFixed(2) : '?'}V, I=${t ? (t.currentA * 1000).toFixed(2) : '?'}mA, P=${t ? t.powerW.toFixed(3) : '?'}W, Trạng thái=${t?.stateText ?? 'N/A'}`;
        }),
        `Lỗi bộ giải phát hiện (${solveResult.faults.length}):`,
        ...solveResult.faults.map((f) => `- [${f.severity.toUpperCase()}] ${f.title}: ${f.detail}`),
      ];

      const res = await fetch('/api/ai/analyze-circuit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ circuitSummary: lines.join('\n') }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || 'Không thể phân tích mạch bằng AI.');
      } else {
        setAiAnalysis(data.analysis);
      }
    } catch {
      setAiError('Mất kết nối tới máy chủ phân tích AI.');
    } finally {
      setAiLoading(false);
    }
  };

  const errorCount = solveResult.faults.filter((f) => f.severity === 'error').length;
  const warningCount = solveResult.faults.filter((f) => f.severity === 'warning').length;

  return (
    <div className="space-y-6">
      {/* Header & Preset Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200/90 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-[var(--accent-text)]">
            Bộ giải MNA (Modified Nodal Analysis) · Phát hiện lỗi mạch thời gian thực
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            Xưởng lắp ráp mạch kéo thả &amp; đo kiểm
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Chọn mạch mẫu SGK"
            value={allPresets.find((p) => p.name === activePresetName)?.id ?? ''}
            onChange={(e) => {
              const p = allPresets.find((item) => item.id === e.target.value);
              if (p) loadPreset(p);
            }}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 max-w-full"
          >
            {allPresets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setComponents([]);
              setWires([]);
              setActivePresetName('Mạch trắng mới');
              setSelectedCompId(null);
              setWireStart(null);
            }}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            Xóa bảng mạch
          </button>

          <button
            type="button"
            onClick={() => {
              if (svgRef.current) {
                exportSvgToPng(svgRef.current, `ELECTROLAB12_SoDoMach_${Date.now()}.png`, '#ffffff');
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Xuất ảnh sơ đồ PNG
          </button>
        </div>
      </div>

      {/* Component Palette Bar */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-2.5 px-1">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Thư viện linh kiện (bấm để thêm vào bảng mạch · kéo để di chuyển · bấm 2 chấm tròn ở hai đầu linh kiện để nối dây)
          </span>
          {wireStart && (
            <button
              type="button"
              onClick={() => setWireStart(null)}
              className="text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline whitespace-nowrap"
            >
              Đang nối dây — Bấm để hủy
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {PALETTE_ITEMS.map((item) => (
            <button
              key={item.type}
              type="button"
              onClick={() => addComponent(item.type)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-slate-200/90 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/70 text-slate-800 dark:text-slate-100 hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-text)] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              {item.name}
            </button>
          ))}
        </div>

        {/* Section XIV Enhancement Strip: Master Power, Wire Color, Undo/Redo, Zoom */}
        <div className="mt-3 pt-3 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMasterPower((p) => !p)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold border whitespace-nowrap shrink-0 ${
                masterPower
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-rose-600 text-white border-rose-600'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              {masterPower ? 'Nguồn chính: BẬT' : 'Nguồn chính: TẮT'}
            </button>

            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
              <span className="text-slate-600 dark:text-slate-300 font-medium">Màu dây:</span>
              {[
                { hex: '#0284c7', name: 'Xanh dương' },
                { hex: '#dc2626', name: 'Đỏ (Nguồn +)' },
                { hex: '#059669', name: 'Xanh lá' },
                { hex: '#f59e0b', name: 'Vàng' },
                { hex: '#0f172a', name: 'Đen (GND)' },
              ].map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.name}
                  onClick={() => setActiveWireColor(c.hex)}
                  className={`w-4 h-4 rounded-full border-2 ${
                    activeWireColor === c.hex ? 'border-sky-500 scale-110' : 'border-white dark:border-slate-600'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={historyPast.length === 0}
              onClick={handleUndo}
              title="Hoàn tác (Undo)"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Hoàn tác
            </button>
            <button
              type="button"
              disabled={historyFuture.length === 0}
              onClick={handleRedo}
              title="Làm lại (Redo)"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <Redo2 className="w-3.5 h-3.5" />
              Làm lại
            </button>
            <button
              type="button"
              onClick={() => setZoomPct((z) => Math.max(75, z - 15))}
              title="Thu nhỏ bảng mạch"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono text-[11px] w-10 text-center text-slate-600 dark:text-slate-300">
              {zoomPct}%
            </span>
            <button
              type="button"
              onClick={() => setZoomPct((z) => Math.min(150, z + 15))}
              title="Phóng to bảng mạch"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Split: Interactive Schematic Canvas + Inspector & Fault Diagnostics */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-5">
          {/* Interactive SVG Breadboard / Schematic */}
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-200/80 dark:border-slate-800 bg-[var(--accent-soft)] text-xs">
              <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
                <span className="font-sans font-semibold text-slate-900 dark:text-slate-100">
                  {activePresetName}
                </span>
                <span className="text-slate-700 dark:text-slate-300">
                  Dòng nguồn: <strong>{Number.isFinite(solveResult.sourceCurrentA) ? `${(solveResult.sourceCurrentA * 1000).toFixed(1)} mA` : 'NGẮN MẠCH'}</strong>
                </span>
                <span className="text-slate-700 dark:text-slate-300">
                  Tổng công suất: <strong>{solveResult.totalPowerW.toFixed(3)} W</strong>
                </span>
                {solveResult.timeConstantMs && (
                  <span className="text-[var(--accent-text)]">
                    τ = R·C = <strong>{solveResult.timeConstantMs} ms</strong>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {errorCount > 0 ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-rose-600 dark:text-rose-400">
                    <XCircle className="w-3.5 h-3.5" /> {errorCount} lỗi nghiêm trọng
                  </span>
                ) : warningCount > 0 ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                    <AlertTriangle className="w-3.5 h-3.5" /> {warningCount} cảnh báo
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Mạch hợp lệ
                  </span>
                )}
              </div>
            </div>

            <div className="circuit-grid relative overflow-x-auto">
              <svg
                ref={svgRef}
                viewBox={`${(768 - 768 / (zoomPct / 100)) / 2} ${(408 - 408 / (zoomPct / 100)) / 2} ${768 / (zoomPct / 100)} ${408 / (zoomPct / 100)}`}
                className="w-full min-w-[640px] h-[360px] sm:h-[408px] select-none touch-none"
                onPointerMove={handlePointerMoveSvg}
                onPointerUp={handlePointerUpSvg}
                onClick={() => {
                  setSelectedCompId(null);
                  setSelectedWireId(null);
                  setWireStart(null);
                }}
              >
                {/* Render Wires */}
                {wires.map((w) => {
                  const c1 = components.find((c) => c.id === w.fromCompId);
                  const c2 = components.find((c) => c.id === w.toCompId);
                  if (!c1 || !c2) return null;
                  const p1 = getPinCoords(c1, w.fromPin);
                  const p2 = getPinCoords(c2, w.toPin);
                  const isSel = selectedWireId === w.id;
                  const tel1 = solveResult.telemetry[c1.id];
                  const activeFlow = masterPower && tel1 && Math.abs(tel1.currentA) > 1e-4 && solveResult.converged;
                  const customColor = wireColors[w.id];
                  const midX = (p1.x + p2.x) / 2;
                  const pathD = `M ${p1.x} ${p1.y} L ${midX} ${p1.y} L ${midX} ${p2.y} L ${p2.x} ${p2.y}`;

                  return (
                    <g
                      key={w.id}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedWireId(w.id);
                        setSelectedCompId(null);
                      }}
                    >
                      <path d={pathD} fill="none" stroke="transparent" strokeWidth={14} />
                      <path
                        d={pathD}
                        fill="none"
                        stroke={isSel ? '#e11d48' : customColor ?? (activeFlow ? '#0284c7' : '#64748b')}
                        strokeWidth={isSel ? 3.5 : 2.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {activeFlow && (
                        <circle r={3.5} fill="#38bdf8">
                          <animateMotion dur="1.6s" repeatCount="indefinite" path={pathD} />
                        </circle>
                      )}
                    </g>
                  );
                })}

                {/* Render Components */}
                {components.map((comp) => {
                  const tel = solveResult.telemetry[comp.id];
                  const isSel = selectedCompId === comp.id;
                  const p0 = getPinCoords(comp, 0);
                  const p1 = comp.type !== 'GND' ? getPinCoords(comp, 1) : null;
                  const isOver = tel?.isOverloaded;
                  const strokeCol = isOver
                    ? '#dc2626'
                    : isSel
                    ? '#0284c7'
                    : '#1e293b';

                  return (
                    <g key={comp.id}>
                      <g
                        transform={`translate(${comp.x}, ${comp.y}) rotate(${comp.rotation})`}
                        onPointerDown={(e) => handlePointerDownComp(comp, e)}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          if (comp.type === 'SWITCH') {
                            setComponents((prev) =>
                              prev.map((c) => (c.id === comp.id ? { ...c, closed: !c.closed } : c))
                            );
                          }
                        }}
                        className="cursor-grab active:cursor-grabbing"
                      >
                        {/* Hit box */}
                        <rect
                          x={-44}
                          y={-26}
                          width={88}
                          height={52}
                          rx={8}
                          fill={isSel ? 'rgba(2, 132, 199, 0.08)' : 'rgba(255,255,255,0.86)'}
                          stroke={isSel ? '#0284c7' : isOver ? '#dc2626' : '#cbd5e1'}
                          strokeWidth={isSel || isOver ? 1.8 : 1}
                        />

                        {/* Leads */}
                        {comp.type !== 'GND' && (
                          <>
                            <line x1={-42} y1={0} x2={-22} y2={0} stroke={strokeCol} strokeWidth={2.2} />
                            <line x1={22} y1={0} x2={42} y2={0} stroke={strokeCol} strokeWidth={2.2} />
                          </>
                        )}

                        {/* Schematic Symbol by Type */}
                        {comp.type === 'DC_SOURCE' && (
                          <>
                            <circle cx={0} cy={0} r={18} fill="#fff" stroke={strokeCol} strokeWidth={2} />
                            <text x={-10} y={5} fontSize="13" fontWeight="700" fill="#dc2626">+</text>
                            <text x={4} y={5} fontSize="13" fontWeight="700" fill="#334155">−</text>
                          </>
                        )}

                        {comp.type === 'GND' && (
                          <>
                            <line x1={0} y1={-20} x2={0} y2={0} stroke={strokeCol} strokeWidth={2.2} />
                            <line x1={-14} y1={0} x2={14} y2={0} stroke={strokeCol} strokeWidth={2.4} />
                            <line x1={-9} y1={6} x2={9} y2={6} stroke={strokeCol} strokeWidth={2} />
                            <line x1={-4} y1={12} x2={4} y2={12} stroke={strokeCol} strokeWidth={1.8} />
                          </>
                        )}

                        {comp.type === 'RESISTOR' && (
                          <rect x={-22} y={-9} width={44} height={18} rx={2} fill="#fef3c7" stroke={strokeCol} strokeWidth={2} />
                        )}

                        {comp.type === 'LDR' && (
                          <>
                            <circle cx={0} cy={0} r={17} fill="#ecfeff" stroke={strokeCol} strokeWidth={1.8} />
                            <rect x={-12} y={-6} width={24} height={12} fill="#fff" stroke={strokeCol} strokeWidth={1.6} />
                            <line x1={-16} y1={-18} x2={-8} y2={-10} stroke="#0284c7" strokeWidth={1.6} />
                            <line x1={-8} y1={-18} x2={0} y2={-10} stroke="#0284c7" strokeWidth={1.6} />
                          </>
                        )}

                        {comp.type === 'LED' && (
                          <>
                            {tel?.isActive && (
                              <circle
                                cx={0}
                                cy={0}
                                r={22}
                                fill={tel.isOverloaded ? 'rgba(220,38,38,0.32)' : 'rgba(239,68,68,0.22)'}
                              />
                            )}
                            <polygon
                              points="-12,-11 -12,11 10,0"
                              fill={tel?.isActive ? '#ef4444' : '#e2e8f0'}
                              stroke={strokeCol}
                              strokeWidth={2}
                            />
                            <line x1={11} y1={-11} x2={11} y2={11} stroke={strokeCol} strokeWidth={2.4} />
                          </>
                        )}

                        {comp.type === 'DIODE' && (
                          <>
                            <polygon points="-11,-10 -11,10 10,0" fill="#cbd5e1" stroke={strokeCol} strokeWidth={2} />
                            <line x1={11} y1={-10} x2={11} y2={10} stroke={strokeCol} strokeWidth={2.4} />
                          </>
                        )}

                        {comp.type === 'SWITCH' && (
                          <>
                            <circle cx={-16} cy={0} r={3.5} fill={strokeCol} />
                            <circle cx={16} cy={0} r={3.5} fill={strokeCol} />
                            <line
                              x1={-16}
                              y1={0}
                              x2={15}
                              y2={comp.closed ? 0 : -14}
                              stroke={comp.closed ? '#059669' : '#dc2626'}
                              strokeWidth={2.6}
                              strokeLinecap="round"
                            />
                          </>
                        )}

                        {comp.type === 'LAMP' && (
                          <>
                            <circle
                              cx={0}
                              cy={0}
                              r={16}
                              fill={tel?.isActive ? '#fde047' : '#fff'}
                              stroke={strokeCol}
                              strokeWidth={2}
                            />
                            <line x1={-10} y1={-10} x2={10} y2={10} stroke={strokeCol} strokeWidth={1.8} />
                            <line x1={10} y1={-10} x2={-10} y2={10} stroke={strokeCol} strokeWidth={1.8} />
                          </>
                        )}

                        {comp.type === 'CAPACITOR' && (
                          <>
                            <line x1={-5} y1={-14} x2={-5} y2={14} stroke={strokeCol} strokeWidth={2.8} />
                            <line x1={5} y1={-14} x2={5} y2={14} stroke={strokeCol} strokeWidth={2.8} />
                            <line x1={-22} y1={0} x2={-5} y2={0} stroke={strokeCol} strokeWidth={2.2} />
                            <line x1={5} y1={0} x2={22} y2={0} stroke={strokeCol} strokeWidth={2.2} />
                          </>
                        )}

                        {comp.type === 'INDUCTOR' && (
                          <path
                            d="M -22 0 Q -16 -14 -11 0 Q -5 -14 0 0 Q 6 -14 11 0 Q 17 -14 22 0"
                            fill="none"
                            stroke={strokeCol}
                            strokeWidth={2.2}
                          />
                        )}

                        {(comp.type === 'AMMETER' || comp.type === 'VOLTMETER') && (
                          <>
                            <circle cx={0} cy={0} r={17} fill="#f0f9ff" stroke="#0284c7" strokeWidth={2} />
                            <text x={0} y={5} textAnchor="middle" fontSize="13" fontWeight="700" fill="#0369a1">
                              {comp.type === 'AMMETER' ? 'A' : 'V'}
                            </text>
                          </>
                        )}
                      </g>

                      {/* Component Label & Live Value (unrotated for readability) */}
                      <text
                        x={comp.x}
                        y={comp.y - 31}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="600"
                        fill="#0f172a"
                      >
                        {comp.label}
                        {comp.type === 'DC_SOURCE' || comp.type === 'RESISTOR' || comp.type === 'CAPACITOR' || comp.type === 'INDUCTOR' || comp.type === 'LAMP'
                          ? ` (${comp.value}${comp.unit})`
                          : comp.type === 'LDR'
                          ? ` (${comp.lux ?? 200} lux)`
                          : ''}
                      </text>
                      {tel && comp.type !== 'GND' && (
                        <text
                          x={comp.x}
                          y={comp.y + 40}
                          textAnchor="middle"
                          fontSize="10.5"
                          fontFamily="IBM Plex Mono, monospace"
                          fill={tel.isOverloaded ? '#dc2626' : '#0369a1'}
                        >
                          {comp.type === 'VOLTMETER'
                            ? `${tel.voltageDrop.toFixed(2)} V`
                            : comp.type === 'AMMETER'
                            ? `${(tel.currentA * 1000).toFixed(1)} mA`
                            : `${tel.voltageDrop.toFixed(1)}V · ${(Math.abs(tel.currentA) * 1000).toFixed(1)}mA`}
                        </text>
                      )}

                      {/* Terminal Pins (Click to Wire) */}
                      <circle
                        cx={p0.x}
                        cy={p0.y}
                        r={6.5}
                        fill={
                          wireStart?.compId === comp.id && wireStart.pin === 0
                            ? '#f59e0b'
                            : '#ffffff'
                        }
                        stroke="#0284c7"
                        strokeWidth={2.2}
                        className="cursor-crosshair"
                        onClick={(e) => handlePinClick(comp.id, 0, e)}
                      />
                      {p1 && (
                        <circle
                          cx={p1.x}
                          cy={p1.y}
                          r={6.5}
                          fill={
                            wireStart?.compId === comp.id && wireStart.pin === 1
                              ? '#f59e0b'
                              : '#ffffff'
                          }
                          stroke="#0f172a"
                          strokeWidth={2.2}
                          className="cursor-crosshair"
                          onClick={(e) => handlePinClick(comp.id, 1, e)}
                        />
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Real-time Oscilloscope below circuit */}
          <OscilloscopeCanvas
            title="Dao động kí thời gian thực (Kênh điện áp & đáp ứng quá độ)"
            subtitle={
              selectedComp
                ? `Đang dò tín hiệu tại linh kiện ${selectedComp.label} (${selectedComp.type})`
                : 'Chọn một linh kiện trên sơ đồ để đo điện áp và dòng điện'
            }
            timeAxisMs={scopeData.timeAxisMs}
            channels={scopeData.channels}
            yMax={scopeData.yMax}
            yMin={0}
            exportName="electrolab12_workshop_scope"
            animateScroll={false}
          />
        </div>

        {/* Right Panel: Component Inspector, Fault Detection & AI Engineer */}
        <aside className="xl:col-span-4 space-y-5">
          {/* Selected Component / Wire Inspector */}
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4 shadow-xs">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Thông số linh kiện đang chọn
              </h2>
              <div className="flex items-center gap-1.5">
                {selectedComp && (
                  <button
                    type="button"
                    onClick={rotateSelected}
                    title="Xoay 90°"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>
                )}
                {(selectedComp || selectedWireId) && (
                  <button
                    type="button"
                    onClick={deleteSelected}
                    title="Xóa phần tử đã chọn"
                    className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {selectedWireId ? (
              <div className="text-sm text-slate-600 dark:text-slate-300 space-y-2">
                <p className="flex items-center gap-2 font-medium text-slate-900 dark:text-white">
                  <Cable className="w-4 h-4 text-[var(--accent-text)]" /> Đang chọn dây dẫn
                </p>
                <p className="text-xs">Bấm biểu tượng thùng rác ở góc trên để gỡ dây dẫn này.</p>
              </div>
            ) : selectedComp ? (
              <div className="space-y-3 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Nhãn kí hiệu</label>
                    <input
                      type="text"
                      value={selectedComp.label}
                      onChange={(e) =>
                        setComponents((prev) =>
                          prev.map((c) => (c.id === selectedComp.id ? { ...c, label: e.target.value.slice(0, 14) } : c))
                        )
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Loại linh kiện</label>
                    <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono text-xs text-slate-700 dark:text-slate-200">
                      {selectedComp.type}
                    </div>
                  </div>
                </div>

                {selectedComp.type === 'SWITCH' && (
                  <button
                    type="button"
                    onClick={() =>
                      setComponents((prev) =>
                        prev.map((c) => (c.id === selectedComp.id ? { ...c, closed: !c.closed } : c))
                      )
                    }
                    className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors ${
                      selectedComp.closed
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white hover:bg-slate-300'
                    }`}
                  >
                    Trạng thái công tắc: {selectedComp.closed ? 'ĐANG ĐÓNG (ON)' : 'ĐANG MỞ (OFF)'} — Bấm để đảo
                  </button>
                )}

                {selectedComp.type === 'LDR' && (
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600 dark:text-slate-300">Cường độ sáng chiếu vào LDR</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {selectedComp.lux ?? 200} lux ({(computeLdrResistance(selectedComp.lux ?? 200) / 1000).toFixed(2)} kΩ)
                      </span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={1000}
                      step={10}
                      value={selectedComp.lux ?? 200}
                      onChange={(e) => {
                        const lux = Number(e.target.value);
                        setComponents((prev) =>
                          prev.map((c) => (c.id === selectedComp.id ? { ...c, lux } : c))
                        );
                      }}
                      className="w-full accent-sky-600"
                    />
                  </div>
                )}

                {(selectedComp.type === 'DC_SOURCE' ||
                  selectedComp.type === 'RESISTOR' ||
                  selectedComp.type === 'LAMP' ||
                  selectedComp.type === 'CAPACITOR' ||
                  selectedComp.type === 'INDUCTOR' ||
                  selectedComp.type === 'LED' ||
                  selectedComp.type === 'DIODE') && (
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">
                      Giá trị thông số ({selectedComp.unit})
                    </label>
                    <input
                      type="number"
                      min={0.1}
                      step={selectedComp.type === 'DC_SOURCE' || selectedComp.type === 'LED' || selectedComp.type === 'DIODE' ? 0.1 : 10}
                      value={selectedComp.value}
                      onChange={(e) => {
                        const val = Math.max(0.1, Number(e.target.value) || 0.1);
                        setComponents((prev) =>
                          prev.map((c) => (c.id === selectedComp.id ? { ...c, value: val } : c))
                        );
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-sm tabular-nums"
                    />
                  </div>
                )}

                {solveResult.telemetry[selectedComp.id] && (
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 font-mono text-xs tabular-nums">
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                      <div className="text-slate-500 font-sans">Điện áp rơi (U)</div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                        {solveResult.telemetry[selectedComp.id].voltageDrop.toFixed(2)} V
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                      <div className="text-slate-500 font-sans">Dòng điện (I)</div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                        {(solveResult.telemetry[selectedComp.id].currentA * 1000).toFixed(2)} mA
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                      <div className="text-slate-500 font-sans">Công suất (P)</div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                        {(solveResult.telemetry[selectedComp.id].powerW * 1000).toFixed(1)} mW
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                      <div className="text-slate-500 font-sans">Trạng thái</div>
                      <div className="text-xs font-sans font-semibold text-slate-900 dark:text-white mt-0.5">
                        {solveResult.telemetry[selectedComp.id].stateText}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bấm vào một linh kiện hoặc dây dẫn trên bảng mạch để chỉnh thông số, xoay, đảo công tắc hoặc xóa.
              </p>
            )}
          </div>

          {/* Real-time Circuit Fault Detector */}
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Chẩn đoán lỗi mạch tự động
              </h2>
              <button
                type="button"
                onClick={handleAiAnalyze}
                disabled={aiLoading || components.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 shadow-xs"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {aiLoading ? 'Đang phân tích...' : 'Hỏi kĩ sư AI'}
              </button>
            </div>

            {solveResult.faults.length === 0 ? (
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Không phát hiện lỗi điện</div>
                  <p className="mt-0.5">Mạch kín, phân cực đúng, dòng điện và công suất nằm trong ngưỡng an toàn.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-60 overflow-y-auto">
                {solveResult.faults.map((f) => {
                  const isErr = f.severity === 'error';
                  const isWarn = f.severity === 'warning';
                  return (
                    <div
                      key={f.id}
                      className={`p-3 rounded-lg border text-xs ${
                        isErr
                          ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-900 dark:text-rose-200'
                          : isWarn
                          ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-200'
                          : 'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-900 text-sky-900 dark:text-sky-200'
                      }`}
                    >
                      <div className="font-semibold flex items-center gap-1.5">
                        {isErr ? <XCircle className="w-3.5 h-3.5 shrink-0" /> : <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
                        {f.title}
                      </div>
                      <p className="mt-1">{f.detail}</p>
                      <p className="mt-1 font-medium">Gợi ý: {f.suggestion}</p>
                    </div>
                  );
                })}
              </div>
            )}

            {aiError && (
              <div className="p-3 rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-900 dark:text-amber-200">
                {aiError}
              </div>
            )}

            {aiAnalysis && (
              <div className="p-3 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                <div className="font-semibold text-[var(--accent-text)] mb-1">Phân tích từ Kĩ sư AI:</div>
                {aiAnalysis}
              </div>
            )}
          </div>

          {/* Save Custom Circuit */}
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Lưu mạch vào thư viện</h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                placeholder="Đặt tên sơ đồ mạch..."
                className="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
              <button
                type="button"
                onClick={handleSaveCurrentCircuit}
                disabled={components.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 shadow-xs"
              >
                <Save className="w-3.5 h-3.5" />
                Lưu mạch
              </button>
            </div>
            {saveFeedback && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">{saveFeedback}</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
