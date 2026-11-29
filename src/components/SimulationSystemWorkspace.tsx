import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BookOpen,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Code2,
  Cpu,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  HelpCircle,
  Home,
  LayoutGrid,
  Lightbulb,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  PlusCircle,
  Power,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Zap,
} from 'lucide-react';
import { SGK_URL, SIM_GROUPS, SIMULATIONS_60, SimGroupId } from '../data/simulations60';
import {
  AiConnectionStatus,
  AppStoreData,
  LabReportRecord,
  RubricEvaluation,
  SavedSimulation,
  SimProgressRecord,
  SimTelemetrySnapshot,
  TutorMode,
} from '../types/electrolab';
import {
  exportLabReportPdf,
  exportLabReportPng,
  exportLabReportWord,
  exportStandaloneSimulationHtml,
  exportSvgToPng,
} from '../utils/exporters';
import { AITutorPanel } from './AITutorPanel';
import { EvidenceRubricDashboard, SimulationLibraryView } from './EvidenceRubricDashboard';
import { AICameraComponentLab } from './sims/AICameraComponentLab';
import { ArduinoVirtualLab } from './sims/ArduinoVirtualLab';
import { GeneralPhysicsSimLab } from './sims/GeneralPhysicsSimLab';
import { OhmResistorLab } from './sims/OhmResistorLab';
import { PirRoomLab, TrafficLightLab } from './sims/PirAndTrafficLab';
import { HouseholdSafeLab, StaircaseHouseLab } from './sims/StaircaseAndHouseholdLab';

interface SimulationSystemWorkspaceProps {
  store: AppStoreData;
  aiStatus: AiConnectionStatus;
  onRecheckAiStatus: () => void;
  onGoHome: () => void;
  onUpdateSimProgress: (simId: number, updater: (prev: SimProgressRecord) => SimProgressRecord) => void;
  onSaveLabReport: (report: LabReportRecord) => void;
  onSaveRubric: (rubric: RubricEvaluation) => void;
  onDeleteRubric: (id: string) => void;
  onAddFeedback: (note: { role: 'teacher' | 'student'; author: string; content: string }) => void;
}

type CenterTab = 'explore' | 'simulate' | 'challenge' | 'tutor' | 'quiz' | 'report';
type WorkspaceSubView = 'workspace' | 'library' | 'evidence';

const GROUP_ICONS: Record<SimGroupId, React.ReactNode> = {
  1: <Zap className="w-4 h-4" />,
  2: <Activity className="w-4 h-4" />,
  3: <Lightbulb className="w-4 h-4" />,
  4: <Activity className="w-4 h-4" />,
  5: <Cpu className="w-4 h-4" />,
  6: <Code2 className="w-4 h-4" />,
  7: <Sparkles className="w-4 h-4" />,
};

function makeEmptyProgress(simId: number): SimProgressRecord {
  return {
    simId,
    completed: false,
    completedTaskIds: [],
    quizScore: null,
    quizCorrect: 0,
    quizTotal: 5,
    trialsCount: 0,
    faultsDetected: 0,
    faultsFixed: 0,
    timeSpentSec: 0,
    favorite: false,
    lastVisitedAt: new Date().toISOString(),
  };
}

export const SimulationSystemWorkspace: React.FC<SimulationSystemWorkspaceProps> = ({
  store,
  aiStatus,
  onRecheckAiStatus,
  onGoHome,
  onUpdateSimProgress,
  onSaveLabReport,
  onSaveRubric,
  onDeleteRubric,
  onAddFeedback,
}) => {
  const [subView, setSubView] = useState<WorkspaceSubView>('workspace');
  const [selectedSimId, setSelectedSimId] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<CenterTab>('simulate');

  // Left navy sidebar state
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Record<number, boolean>>({
    1: true,
    2: false,
    3: false,
    4: false,
    5: false,
    6: true,
    7: false,
  });

  // Right AI Tutor panel state
  const [tutorOpen, setTutorOpen] = useState(true);
  const [mobileTutorOpen, setMobileTutorOpen] = useState(false);
  const [externalPrompt, setExternalPrompt] = useState<{ text: string; mode: TutorMode; nonce: number } | null>(null);

  // Simulation runtime toolbar states
  const [powerOn, setPowerOn] = useState(true);
  const [running, setRunning] = useState(true);
  const [showFormula, setShowFormula] = useState(false);
  const [showGraph, setShowGraph] = useState(true);
  const [showGuideBox, setShowGuideBox] = useState(false);
  const [resetNonce, setResetNonce] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [checkNotice, setCheckNotice] = useState<string | null>(null);

  // Telemetry & Measurement log
  const [telemetry, setTelemetry] = useState<SimTelemetrySnapshot | null>(null);
  const [measurementLog, setMeasurementLog] = useState<
    { id: string; time: string; params: string; readings: string }[]
  >([]);
  const exportFnRef = useRef<(() => void) | null>(null);

  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string | number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Lab Report state
  const [repStudentName, setRepStudentName] = useState('');
  const [repStudentCode, setRepStudentCode] = useState('');
  const [repClassName, setRepClassName] = useState('12A1');
  const [repObservation, setRepObservation] = useState('');
  const [repConclusion, setRepConclusion] = useState('');
  const [repSavedMsg, setRepSavedMsg] = useState<string | null>(null);

  // Challenge hints visibility
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});

  const sim = useMemo(
    () => SIMULATIONS_60.find((s) => s.id === selectedSimId) ?? SIMULATIONS_60[0],
    [selectedSimId]
  );

  const progress = store.simProgress?.[sim.id] ?? makeEmptyProgress(sim.id);

  // Reset per-simulation transient states when switching sim
  useEffect(() => {
    exportFnRef.current = null;
    setPowerOn(true);
    setRunning(true);
    setCheckNotice(null);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setMeasurementLog([]);
    setRepSavedMsg(null);
    setOpenHints({});
    setExpandedGroups((prev) => ({ ...prev, [sim.groupId]: true }));
  }, [sim.id, sim.groupId]);

  // Track elapsed practice time cleanly (every 15s while workspace is open)
  useEffect(() => {
    if (subView !== 'workspace') return;
    const id = window.setInterval(() => {
      onUpdateSimProgress(sim.id, (prev) => ({
        ...prev,
        timeSpentSec: prev.timeSpentSec + 15,
        lastVisitedAt: new Date().toISOString(),
      }));
    }, 15000);
    return () => window.clearInterval(id);
  }, [sim.id, subView, onUpdateSimProgress]);

  const handleTelemetry = useCallback((snap: SimTelemetrySnapshot) => {
    setTelemetry(snap);
  }, []);

  const handleTrialEvent = useCallback(() => {
    onUpdateSimProgress(sim.id, (prev) => ({
      ...prev,
      trialsCount: prev.trialsCount + 1,
      lastVisitedAt: new Date().toISOString(),
    }));
  }, [sim.id, onUpdateSimProgress]);

  const registerExportRef = useCallback((fn: () => void) => {
    exportFnRef.current = fn;
  }, []);

  const askAiTutor = (text: string, mode: TutorMode = 'guide') => {
    setExternalPrompt({ text, mode, nonce: Date.now() });
    setTutorOpen(true);
    setMobileTutorOpen(true);
  };

  const handleCheckCircuit = () => {
    handleTrialEvent();
    if (!telemetry) {
      setCheckNotice('Chưa có dữ liệu mạch để kiểm tra.');
      return;
    }
    if (!powerOn) {
      setCheckNotice('Nguồn điện đang TẮT. Hãy nhấn "Bật nguồn" để hệ thống tính toán thông số thực.');
      return;
    }
    if (telemetry.faults.length > 0) {
      onUpdateSimProgress(sim.id, (prev) => ({
        ...prev,
        faultsDetected: prev.faultsDetected + telemetry.faults.length,
      }));
      setCheckNotice(`Phát hiện ${telemetry.faults.length} cảnh báo: ${telemetry.faults.map((f) => f.message).join(' | ')}`);
    } else {
      onUpdateSimProgress(sim.id, (prev) => ({
        ...prev,
        faultsFixed: prev.faultsDetected > prev.faultsFixed ? prev.faultsFixed + 1 : prev.faultsFixed,
      }));
      setCheckNotice('Kiểm tra hoàn tất: Các thông số hoạt động trong vùng an toàn, không phát hiện lỗi mạch.');
    }
  };

  const handleRecordMeasurement = () => {
    if (!telemetry) return;
    handleTrialEvent();
    const params = Object.entries(telemetry.parameters)
      .map(([k, v]) => `${k}: ${v}`)
      .join(' · ');
    const readings = telemetry.measurements
      .map((m) => `${m.label} = ${m.value}${m.unit ? ` ${m.unit}` : ''}`)
      .join(' · ');
    setMeasurementLog((prev) => [
      {
        id: `m_${Date.now()}`,
        time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        params,
        readings,
      },
      ...prev.slice(0, 14),
    ]);
  };

  const handleDownloadPng = () => {
    if (exportFnRef.current) {
      exportFnRef.current();
      return;
    }
    const stageSvg = document.querySelector('#sim-center-stage svg') as SVGSVGElement | null;
    if (stageSvg) {
      exportSvgToPng(stageSvg, `ELECTROLAB12_Bai${sim.id}_${Date.now()}.png`, '#0f172a');
      return;
    }
    setCheckNotice('Hãy mở đồ thị hoặc sơ đồ mạch để xuất ảnh PNG.');
  };

  const handleExportHtml5 = () => {
    if (!sim.exportTemplateType) return;
    const savedSim: SavedSimulation = {
      id: `sim60_${sim.id}`,
      title: sim.title,
      lessonRef: sim.sgkRef,
      templateType: sim.exportTemplateType,
      objective: sim.objectives.join(' '),
      description: sim.keyKnowledge.join(' '),
      formulas: sim.formulas.map((f) => `${f.label}: ${f.expr}`),
      guidedSteps: sim.challenges.map((c) => `${c.title}: ${c.instruction}`),
      parameters:
        sim.exportTemplateType === 'opamp'
          ? [
              { key: 'vin', label: 'Biên độ U_vào', unit: 'V', min: 0.2, max: 5, step: 0.1, defaultValue: 1.2 },
              { key: 'r1', label: 'R1', unit: 'kΩ', min: 1, max: 50, step: 1, defaultValue: 10 },
              { key: 'rf', label: 'Rf', unit: 'kΩ', min: 5, max: 150, step: 1, defaultValue: 47 },
              { key: 'vcc', label: 'Nguồn ±Vcc', unit: 'V', min: 5, max: 18, step: 1, defaultValue: 12 },
            ]
          : sim.exportTemplateType === 'ac-3phase'
          ? [
              { key: 'up', label: 'Điện áp pha Up', unit: 'V', min: 110, max: 240, step: 5, defaultValue: 220 },
              { key: 'rLoad', label: 'Tải mỗi pha R', unit: 'Ω', min: 10, max: 200, step: 2, defaultValue: 44 },
              { key: 'cosPhi', label: 'Hệ số cosφ', unit: '', min: 0.5, max: 1, step: 0.05, defaultValue: 0.85 },
              { key: 'modeDelta', label: '0 = Sao Y · 1 = Tam giác Δ', unit: '', min: 0, max: 1, step: 1, defaultValue: 0 },
            ]
          : sim.exportTemplateType === 'logic-gate'
          ? [
              { key: 'inA', label: 'Ngõ vào A', unit: '', min: 0, max: 1, step: 1, defaultValue: 1 },
              { key: 'inB', label: 'Ngõ vào B', unit: '', min: 0, max: 1, step: 1, defaultValue: 0 },
              { key: 'inC', label: 'Ngõ vào C (Cho phép)', unit: '', min: 0, max: 1, step: 1, defaultValue: 1 },
            ]
          : sim.exportTemplateType === 'mcu-pwm'
          ? [
              { key: 'lux', label: 'Ánh sáng môi trường', unit: 'lux', min: 10, max: 800, step: 10, defaultValue: 180 },
              { key: 'rFixed', label: 'Điện trở phân áp', unit: 'kΩ', min: 1, max: 47, step: 1, defaultValue: 10 },
              { key: 'threshold', label: 'Ngưỡng ADC bật đèn', unit: '', min: 100, max: 900, step: 10, defaultValue: 550 },
            ]
          : [
              { key: 'vSource', label: 'Nguồn DC U', unit: 'V', min: 1, max: 24, step: 0.5, defaultValue: 9 },
              { key: 'rSeries', label: 'Điện trở R1', unit: 'Ω', min: 50, max: 2000, step: 10, defaultValue: 330 },
              { key: 'rLoad', label: 'Tải R2', unit: 'Ω', min: 50, max: 2000, step: 10, defaultValue: 470 },
            ],
      sourceType: 'manual',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    exportStandaloneSimulationHtml(savedSim);
  };

  const handleToggleTask = (taskId: string) => {
    onUpdateSimProgress(sim.id, (prev) => {
      const exists = prev.completedTaskIds.includes(taskId);
      const nextTasks = exists
        ? prev.completedTaskIds.filter((id) => id !== taskId)
        : [...prev.completedTaskIds, taskId];
      return {
        ...prev,
        completedTaskIds: nextTasks,
        completed: prev.completed || nextTasks.length >= 2,
        lastVisitedAt: new Date().toISOString(),
      };
    });
  };

  const handleSubmitQuiz = () => {
    let correct = 0;
    sim.quiz.forEach((q) => {
      const ans = quizAnswers[q.id];
      if (q.type === 'numeric') {
        const val = Number(ans);
        const tol = q.tolerance ?? 0.5;
        if (Number.isFinite(val) && q.correctNumber !== undefined && Math.abs(val - q.correctNumber) <= tol) {
          correct++;
        }
      } else {
        if (Number(ans) === q.correctIndex) correct++;
      }
    });
    const score10 = sim.quiz.length > 0 ? (correct / sim.quiz.length) * 10 : 0;
    setQuizSubmitted(true);
    onUpdateSimProgress(sim.id, (prev) => ({
      ...prev,
      quizScore: score10,
      quizCorrect: correct,
      quizTotal: sim.quiz.length,
      completed: prev.completed || score10 >= 6,
      lastVisitedAt: new Date().toISOString(),
    }));
  };

  const buildCurrentLabReport = (): LabReportRecord => {
    const paramText = telemetry
      ? Object.entries(telemetry.parameters)
          .map(([k, v]) => `${k}: ${v}`)
          .join('; ')
      : 'Chưa có thông số.';
    const measText =
      measurementLog.length > 0
        ? measurementLog.map((row, i) => `Lần ${i + 1} (${row.time}): ${row.readings}`).join('\n')
        : telemetry
        ? telemetry.measurements.map((m) => `${m.label}: ${m.value}${m.unit ? ` ${m.unit}` : ''}`).join('; ')
        : 'Chưa có kết quả đo.';
    return {
      id: `rep_${Date.now()}`,
      simId: sim.id,
      simTitle: sim.title,
      studentName: repStudentName.trim() || 'Học sinh lớp 12',
      studentCode: repStudentCode.trim() || '---',
      className: repClassName.trim() || '12',
      objective: sim.objectives.join(' '),
      parametersSummary: paramText,
      measurementsSummary: measText,
      studentObservation: repObservation.trim(),
      conclusion: repConclusion.trim(),
      quizScore: progress.quizScore,
      createdAt: new Date().toISOString(),
    };
  };

  const handleSaveReport = () => {
    const rec = buildCurrentLabReport();
    onSaveLabReport(rec);
    onUpdateSimProgress(sim.id, (prev) => ({ ...prev, completed: true, lastVisitedAt: new Date().toISOString() }));
    setRepSavedMsg('Đã lưu báo cáo thực hành vào hồ sơ hệ thống!');
  };

  const filteredSidebarSims = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) return SIMULATIONS_60;
    return SIMULATIONS_60.filter((s) => `${s.id} ${s.title} ${s.sgkRef}`.toLowerCase().includes(q));
  }, [sidebarSearch]);

  const savedReportsForSim = (store.labReports ?? []).filter((r) => r.simId === sim.id);

  // Render the active simulation engine cleanly
  const renderSimulationEngine = () => {
    const key = `${sim.id}_${resetNonce}`;
    switch (sim.engineType) {
      case 'ohm_resistor':
        return (
          <OhmResistorLab
            key={key}
            powerOn={powerOn}
            onTogglePower={() => setPowerOn((p) => !p)}
            showFormula={showFormula}
            showGraph={showGraph}
            onTelemetry={handleTelemetry}
            onTrialEvent={handleTrialEvent}
            registerExportRef={registerExportRef}
          />
        );
      case 'ai_camera_game':
        return (
          <AICameraComponentLab
            key={key}
            simId={sim.id}
            simTitle={sim.title}
            onJumpToSim={(targetId) => setSelectedSimId(targetId)}
            onTelemetry={handleTelemetry}
            onTrialEvent={handleTrialEvent}
          />
        );
      case 'pir_room':
        return (
          <PirRoomLab
            key={key}
            powerOn={powerOn}
            running={running}
            onTelemetry={handleTelemetry}
            onTrialEvent={handleTrialEvent}
            registerExportRef={registerExportRef}
          />
        );
      case 'traffic_light':
        return (
          <TrafficLightLab
            key={key}
            powerOn={powerOn}
            running={running}
            onTelemetry={handleTelemetry}
            onTrialEvent={handleTrialEvent}
            registerExportRef={registerExportRef}
          />
        );
      case 'staircase_house':
        return (
          <StaircaseHouseLab
            key={key}
            powerOn={powerOn}
            onTelemetry={handleTelemetry}
            onTrialEvent={handleTrialEvent}
            registerExportRef={registerExportRef}
          />
        );
      case 'household_safe':
        return (
          <HouseholdSafeLab
            key={key}
            simId={sim.id}
            simTitle={sim.title}
            variant={sim.engineVariant}
            powerOn={powerOn}
            onTelemetry={handleTelemetry}
            onTrialEvent={handleTrialEvent}
          />
        );
      case 'arduino_ide':
        return (
          <ArduinoVirtualLab
            key={key}
            simId={sim.id}
            simTitle={sim.title}
            lessonRef={sim.sgkRef}
            variant={sim.engineVariant}
            powerOn={powerOn}
            running={running}
            showGraph={showGraph}
            onTelemetry={handleTelemetry}
            onAskAiCode={(codeStr, errs) =>
              askAiTutor(
                `Nhờ gia sư giải thích đoạn mã Arduino của bài "${sim.title}" và kiểm tra lỗi (${errs.length} lỗi):\n\`\`\`cpp\n${codeStr.slice(0, 900)}\n\`\`\``,
                errs.length > 0 ? 'debug' : 'explain'
              )
            }
          />
        );
      default:
        return (
          <GeneralPhysicsSimLab
            key={key}
            simId={sim.id}
            simTitle={sim.title}
            lessonRef={sim.sgkRef}
            engineType={sim.engineType}
            variant={sim.engineVariant}
            powerOn={powerOn}
            running={running}
            showGraph={showGraph}
            onTelemetry={handleTelemetry}
          />
        );
    }
  };

  return (
    <div className={fullscreen ? 'fixed inset-0 z-50 bg-slate-50 dark:bg-slate-950 flex flex-col overflow-hidden' : 'space-y-4'}>
      {/* Sub-view switcher bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubView('workspace')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
              subView === 'workspace'
                ? 'bg-[#0b1c36] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            Không gian 60 mô phỏng AI
          </button>
          <button
            type="button"
            onClick={() => setSubView('library')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
              subView === 'library'
                ? 'bg-[#0b1c36] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Thư viện học liệu (60 bài)
          </button>
          <button
            type="button"
            onClick={() => setSubView('evidence')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
              subView === 'evidence'
                ? 'bg-[#0b1c36] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            Rubric & Minh chứng SKKN
          </button>
        </div>

        <div className="flex items-center gap-2">
          {subView === 'workspace' && (
            <button
              type="button"
              onClick={() => setTutorOpen((v) => !v)}
              className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 whitespace-nowrap shrink-0"
            >
              <Bot className="w-3.5 h-3.5" />
              {tutorOpen ? 'Thu gọn Gia sư AI' : 'Mở Gia sư AI'}
            </button>
          )}
          {fullscreen && (
            <button
              type="button"
              onClick={() => setFullscreen(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              Thoát toàn màn hình
            </button>
          )}
        </div>
      </div>

      {/* Sub-view 2: Library */}
      {subView === 'library' && (
        <SimulationLibraryView
          store={store}
          onSelectSim={(id) => {
            setSelectedSimId(id);
            setSubView('workspace');
            setActiveTab('simulate');
          }}
          onToggleFavorite={(id) =>
            onUpdateSimProgress(id, (prev) => ({ ...prev, favorite: !prev.favorite }))
          }
        />
      )}

      {/* Sub-view 3: Rubric & SKKN Evidence */}
      {subView === 'evidence' && (
        <EvidenceRubricDashboard
          store={store}
          onSaveRubric={onSaveRubric}
          onDeleteRubric={onDeleteRubric}
          onAddFeedback={onAddFeedback}
        />
      )}

      {/* Sub-view 1: Flagship 3-Pane Workspace */}
      {subView === 'workspace' && (
        <div className="flex flex-col lg:flex-row rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden min-h-[760px] flex-1">
          {/* PANE 1: Deep Navy Left Navigation Sidebar */}
          <aside
            className={`bg-[#0b1c36] text-slate-100 flex flex-col shrink-0 transition-all border-b lg:border-b-0 lg:border-r border-slate-800 ${
              sidebarCollapsed ? 'lg:w-16' : 'lg:w-[276px]'
            }`}
          >
            {/* Brand Logo + Collapse */}
            <div className="p-3.5 border-b border-white/10 flex items-center justify-between gap-2">
              {!sidebarCollapsed && (
                <div className="flex items-center gap-2.5 min-w-0">
                  {/* Microchip + AI custom SVG emblem */}
                  <svg viewBox="0 0 36 36" className="w-9 h-9 shrink-0">
                    <rect x="7" y="7" width="22" height="22" rx="5" fill="#1d4ed8" stroke="#38bdf8" strokeWidth="1.5" />
                    <path d="M13 3v4M18 3v4M23 3v4M13 29v4M18 29v4M23 29v4M3 13h4M3 18h4M3 23h4M29 13h4M29 18h4M29 23h4" stroke="#7dd3fc" strokeWidth="1.5" strokeLinecap="round" />
                    <text x="18" y="21" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold" fontFamily="monospace">AI</text>
                  </svg>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold tracking-wide text-white truncate">
                      ELECTROLAB 12 AI
                    </div>
                    <div className="text-[10px] font-medium text-sky-300 truncate">
                      HỆ THỐNG MÔ PHỎNG TÍCH HỢP AI
                    </div>
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                title={sidebarCollapsed ? 'Mở rộng danh mục' : 'Thu gọn danh mục'}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-sky-200 shrink-0"
              >
                {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>
            </div>

            {/* Search bar */}
            {!sidebarCollapsed && (
              <div className="p-3 border-b border-white/10">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={sidebarSearch}
                    onChange={(e) => setSidebarSearch(e.target.value)}
                    placeholder="Tìm kiếm 60 bài thực hành…"
                    className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg bg-slate-900/80 border border-white/15 text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400"
                  />
                </div>
              </div>
            )}

            {/* Collapsible 7 Groups & 60 Simulations */}
            <div className="flex-1 overflow-y-auto max-h-[340px] lg:max-h-[calc(100vh-220px)] p-2 space-y-1">
              {SIM_GROUPS.map((g) => {
                const groupSims = filteredSidebarSims.filter((s) => s.groupId === g.id);
                if (sidebarSearch.trim() && groupSims.length === 0) return null;
                const isOpen = sidebarSearch.trim().length > 0 || expandedGroups[g.id];
                const doneCount = groupSims.filter((s) => store.simProgress?.[s.id]?.completed).length;

                return (
                  <div key={g.id} className="space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (sidebarCollapsed) setSidebarCollapsed(false);
                        setExpandedGroups((p) => ({ ...p, [g.id]: !p[g.id] }));
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left text-xs font-semibold text-slate-200 hover:bg-white/10 transition-colors"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span style={{ color: g.accentHex }}>{GROUP_ICONS[g.id]}</span>
                        {!sidebarCollapsed && <span className="truncate">{g.shortTitle}</span>}
                      </span>
                      {!sidebarCollapsed && (
                        <span className="flex items-center gap-1.5 shrink-0 text-[10px] text-slate-400">
                          <span>{doneCount}/{groupSims.length}</span>
                          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                        </span>
                      )}
                    </button>

                    {!sidebarCollapsed && isOpen && (
                      <div className="pl-2 space-y-0.5">
                        {groupSims.map((item) => {
                          const active = item.id === sim.id;
                          const done = store.simProgress?.[item.id]?.completed;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setSelectedSimId(item.id)}
                              className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-[11px] transition-colors ${
                                active
                                  ? 'bg-sky-600 text-white font-semibold'
                                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
                              }`}
                            >
                              <span className="truncate">
                                <span className="font-mono opacity-75 mr-1">{String(item.id).padStart(2, '0')}.</span>
                                {item.title}
                              </span>
                              {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Footer Home Button */}
            <div className="p-2.5 border-t border-white/10">
              <button
                type="button"
                onClick={onGoHome}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <Home className="w-3.5 h-3.5 shrink-0" />
                {!sidebarCollapsed && <span>Quay về trang chủ</span>}
              </button>
            </div>
          </aside>

          {/* PANE 2: Center Simulation Stage */}
          <div id="sim-center-stage" className="flex-1 min-w-0 flex flex-col bg-slate-50/60 dark:bg-slate-950/40">
            {/* Simulation Header */}
            <div className="px-4 sm:px-5 py-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-bold text-sky-700 dark:text-sky-400">
                      BÀI THỰC HÀNH #{String(sim.id).padStart(2, '0')}
                    </span>
                    <span>· {sim.track === 'chinh_khoa' ? 'Chính khóa SGK Công nghệ 12' : 'Mở rộng STEM'}</span>
                    <span>· {sim.sgkRef}</span>
                    <a
                      href={SGK_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 hover:underline"
                    >
                      Đọc SGK <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                    {sim.title}
                  </h1>
                  {sim.needsTeacherVerify && (
                    <p className="text-[11px] text-amber-700 dark:text-amber-300">
                      Lưu ý nguồn học liệu: Nội dung tham chiếu theo chương trình GDPT 2018 đã lưu trong hệ thống, giáo viên có thể đối chiếu lại trang SGK gốc khi giảng dạy.
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSimProgress(sim.id, (prev) => ({ ...prev, favorite: !prev.favorite }))
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border ${
                      progress.favorite
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${progress.favorite ? 'fill-amber-400 text-amber-500' : ''}`} />
                    Yêu thích
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileTutorOpen(true)}
                    className="xl:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 text-white"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    Gia sư AI
                  </button>
                </div>
              </div>

              {sim.safetyNotice && (
                <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                  <span>{sim.safetyNotice}</span>
                </div>
              )}

              {/* 6 Functional Tabs */}
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                {(
                  [
                    { id: 'explore', label: '1. Khám phá kiến thức', icon: <BookOpen className="w-3.5 h-3.5" /> },
                    { id: 'simulate', label: '2. Mô phỏng tương tác', icon: <Cpu className="w-3.5 h-3.5" /> },
                    { id: 'challenge', label: '3. Thực hành thử thách', icon: <Target className="w-3.5 h-3.5" /> },
                    { id: 'tutor', label: '4. Gia sư AI', icon: <Bot className="w-3.5 h-3.5" /> },
                    { id: 'quiz', label: '5. Kiểm tra kiến thức', icon: <ClipboardCheck className="w-3.5 h-3.5" /> },
                    { id: 'report', label: '6. Báo cáo thực hành', icon: <FileText className="w-3.5 h-3.5" /> },
                  ] as { id: CenterTab; label: string; icon: React.ReactNode }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      activeTab === t.id
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {t.icon}
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Active Tab Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {/* TAB 1: KHÁM PHÁ KIẾN THỨC */}
              {activeTab === 'explore' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Yêu cầu cần đạt</h3>
                    <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                      {sim.objectives.map((o, i) => (
                        <li key={i}>{o}</li>
                      ))}
                    </ul>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white pt-2">Kiến thức trọng tâm</h3>
                    <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                      {sim.keyKnowledge.map((k, i) => (
                        <li key={i}>{k}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-4">
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">Công thức kĩ thuật</h3>
                      {sim.formulas.map((f, i) => (
                        <div key={i} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">{f.label}</div>
                          <div className="text-sm font-mono font-bold text-sky-700 dark:text-sky-400 mt-0.5">{f.expr}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{f.note}</div>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">Linh kiện & Ứng dụng thực tế</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        <span className="font-semibold">Linh kiện chính:</span> {sim.componentsUsed.join(', ')}.
                      </p>
                      <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                        {sim.realApplications.map((a, i) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: MÔ PHỎNG TƯƠNG TÁC */}
              {activeTab === 'simulate' && (
                <div className="space-y-4">
                  {/* Mandatory Working Control Toolbar */}
                  <div className="flex flex-wrap items-center gap-1.5 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setRunning((r) => !r)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 whitespace-nowrap shrink-0"
                    >
                      {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      {running ? 'Tạm dừng' : 'Tiếp tục'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setResetNonce((n) => n + 1);
                        setPowerOn(true);
                        setRunning(true);
                        setCheckNotice('Đã đặt lại toàn bộ thông số về giá trị mặc định.');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Đặt lại
                    </button>

                    <button
                      type="button"
                      onClick={() => setPowerOn((p) => !p)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 ${
                        powerOn
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-rose-600 text-white border-rose-600'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      {powerOn ? 'Tắt nguồn' : 'Bật nguồn'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowGuideBox((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 ${
                        showGuideBox
                          ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-300 text-sky-800 dark:text-sky-200'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      Hướng dẫn
                    </button>

                    <button
                      type="button"
                      onClick={handleCheckCircuit}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      Kiểm tra mạch
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowFormula((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 ${
                        showFormula
                          ? 'bg-violet-50 dark:bg-violet-950/50 border-violet-300 text-violet-800 dark:text-violet-200'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      Hiện công thức
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowGraph((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 ${
                        showGraph
                          ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-300 text-sky-800 dark:text-sky-200'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {showGraph ? 'Ẩn đồ thị' : 'Hiện đồ thị'}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        askAiTutor(
                          `Em đang thực hành bài "${sim.title}". Hãy phân tích các số đo hiện tại và gợi ý bước thí nghiệm tiếp theo.`,
                          'guide'
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
                    >
                      <Bot className="w-3.5 h-3.5" />
                      Hỏi gia sư AI
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadPng}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Tải PNG
                    </button>

                    {sim.exportTemplateType && (
                      <button
                        type="button"
                        onClick={handleExportHtml5}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                      >
                        <FileCode2 className="w-3.5 h-3.5 text-sky-600" />
                        Xuất HTML5
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setFullscreen((f) => !f)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                      {fullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
                    </button>
                  </div>

                  {/* Optional Quick Guide / Formula / Check Notice */}
                  {checkNotice && (
                    <div className="p-3 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-xs text-sky-900 dark:text-sky-200 flex items-center justify-between gap-2">
                      <span>{checkNotice}</span>
                      <button type="button" onClick={() => setCheckNotice(null)} className="underline shrink-0">
                        Đóng
                      </button>
                    </div>
                  )}

                  {showGuideBox && (
                    <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800 text-xs space-y-1.5">
                      <div className="font-bold text-slate-900 dark:text-white">Hướng dẫn nhanh thao tác thực hành:</div>
                      <ol className="list-decimal pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                        {sim.challenges.map((c) => (
                          <li key={c.id}>
                            <span className="font-semibold">{c.title}:</span> {c.instruction}
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {showFormula && (
                    <div className="p-3.5 rounded-xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800 grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {sim.formulas.map((f, i) => (
                        <div key={i} className="text-xs">
                          <span className="font-semibold text-violet-900 dark:text-violet-200">{f.label}: </span>
                          <span className="font-mono font-bold text-violet-700 dark:text-violet-300">{f.expr}</span>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400">{f.note}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Interactive Simulation Engine */}
                  {renderSimulationEngine()}

                  {/* Measurement Log Table */}
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Bảng kết quả đo thực hành ({measurementLog.length} lần ghi)
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Ghi lại nhiều lần đo với các thông số khác nhau để tự động đưa vào Báo cáo thực hành.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleRecordMeasurement}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 whitespace-nowrap shrink-0"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        Ghi nhận số đo hiện tại
                      </button>
                    </div>

                    {measurementLog.length > 0 && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                            <tr>
                              <th className="py-1.5 px-2.5">Thời điểm</th>
                              <th className="py-1.5 px-2.5">Thông số đặt</th>
                              <th className="py-1.5 px-2.5">Kết quả đo ảo</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            {measurementLog.map((row) => (
                              <tr key={row.id}>
                                <td className="py-1.5 px-2.5 font-mono text-slate-500 whitespace-nowrap">{row.time}</td>
                                <td className="py-1.5 px-2.5 text-slate-700 dark:text-slate-300">{row.params}</td>
                                <td className="py-1.5 px-2.5 font-mono text-slate-900 dark:text-white">{row.readings}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: THỰC HÀNH THỬ THÁCH (3 MỨC ĐỘ) */}
              {activeTab === 'challenge' && (
                <div className="space-y-3">
                  {sim.challenges.map((c) => {
                    const done = progress.completedTaskIds.includes(c.id);
                    return (
                      <div
                        key={c.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                                c.level === 'Dễ'
                                  ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                                  : c.level === 'Trung bình'
                                  ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                                  : 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300'
                              }`}
                            >
                              Mức {c.level}
                            </span>
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">{c.title}</h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleTask(c.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                              done
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {done ? 'Đã hoàn thành' : 'Đánh dấu hoàn thành'}
                          </button>
                        </div>

                        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{c.instruction}</p>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setActiveTab('simulate')}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700"
                          >
                            Mở mô phỏng để thực hiện
                          </button>
                          <button
                            type="button"
                            onClick={() => setOpenHints((p) => ({ ...p, [c.id]: !p[c.id] }))}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                          >
                            {openHints[c.id] ? 'Ẩn gợi ý' : 'Xem gợi ý'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              askAiTutor(`Em đang làm thử thách "${c.title}" (${c.instruction}). Nhờ gia sư gợi ý cách thực hiện mà không giải hộ hết.`, 'challenge')
                            }
                            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300"
                          >
                            Hỏi gia sư AI
                          </button>
                        </div>

                        {openHints[c.id] && (
                          <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
                            Gợi ý: {c.hint}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TAB 4: GIA SƯ AI (Toàn chiều rộng trung tâm) */}
              {activeTab === 'tutor' && (
                <div className="h-[600px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
                  <AITutorPanel
                    telemetry={telemetry}
                    aiStatus={aiStatus}
                    onRecheckStatus={onRecheckAiStatus}
                    externalPrompt={externalPrompt}
                  />
                </div>
              )}

              {/* TAB 5: KIỂM TRA KIẾN THỨC (5 CÂU TỰ CHẤM) */}
              {activeTab === 'quiz' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Bài kiểm tra nhanh 5 câu ({sim.title})
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Gồm trắc nghiệm, Đúng/Sai và điền số kĩ thuật · Chấm điểm tự động và lưu tiến độ.
                      </p>
                    </div>
                    {quizSubmitted && (
                      <div className="text-sm font-mono font-bold text-sky-700 dark:text-sky-400">
                        Kết quả: {progress.quizCorrect}/{progress.quizTotal} câu ({progress.quizScore?.toFixed(1)} / 10 điểm)
                      </div>
                    )}
                  </div>

                  {sim.quiz.map((q, qIdx) => {
                    const userVal = quizAnswers[q.id];
                    const isCorrect =
                      q.type === 'numeric'
                        ? Number.isFinite(Number(userVal)) &&
                          q.correctNumber !== undefined &&
                          Math.abs(Number(userVal) - q.correctNumber) <= (q.tolerance ?? 0.5)
                        : Number(userVal) === q.correctIndex;

                    return (
                      <div
                        key={q.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white leading-relaxed">
                            Câu {qIdx + 1}: {q.question}
                          </p>
                          <span className="text-[10px] font-mono text-slate-400 shrink-0">{q.competency}</span>
                        </div>

                        {q.type === 'numeric' ? (
                          <div className="flex items-center gap-2 max-w-xs">
                            <input
                              type="number"
                              step="any"
                              value={userVal ?? ''}
                              onChange={(e) => setQuizAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                              placeholder="Nhập giá trị số…"
                              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                            />
                            {q.unit && <span className="text-xs font-mono text-slate-500">{q.unit}</span>}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {(q.options ?? []).map((opt, oIdx) => {
                              const picked = Number(userVal) === oIdx;
                              return (
                                <button
                                  key={oIdx}
                                  type="button"
                                  onClick={() => setQuizAnswers((p) => ({ ...p, [q.id]: oIdx }))}
                                  className={`text-left px-3 py-2 rounded-lg text-xs border transition-colors ${
                                    picked
                                      ? 'bg-sky-600 text-white border-sky-600 font-semibold'
                                      : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-sky-400'
                                  }`}
                                >
                                  {String.fromCharCode(65 + oIdx)}. {opt}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {quizSubmitted && (
                          <div
                            className={`p-2.5 rounded-lg text-xs border ${
                              isCorrect
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                            }`}
                          >
                            <span className="font-bold">{isCorrect ? 'Chính xác! ' : 'Chưa đúng. '}</span>
                            {q.explanation}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleSubmitQuiz}
                      className="px-4 py-2 rounded-lg text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700"
                    >
                      Nộp bài và chấm điểm
                    </button>
                    {quizSubmitted && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuizAnswers({});
                          setQuizSubmitted(false);
                        }}
                        className="px-4 py-2 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                      >
                        Làm lại
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 6: BÁO CÁO THỰC HÀNH (WORD / PDF / PNG) */}
              {activeTab === 'report' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          Lập Báo cáo thực hành tự động — Bài #{sim.id}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Thông số và kết quả đo được tự động đồng bộ từ phiên mô phỏng thực tế.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={handleSaveReport}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                        >
                          <Save className="w-3.5 h-3.5" />
                          Lưu báo cáo
                        </button>
                        <button
                          type="button"
                          onClick={() => void exportLabReportWord(buildCurrentLabReport())}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700"
                        >
                          Word (.docx)
                        </button>
                        <button
                          type="button"
                          onClick={() => void exportLabReportPdf(buildCurrentLabReport())}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700"
                        >
                          PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => exportLabReportPng(buildCurrentLabReport())}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700"
                        >
                          PNG
                        </button>
                      </div>
                    </div>

                    {repSavedMsg && (
                      <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200">
                        {repSavedMsg}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                          Họ và tên học sinh
                        </label>
                        <input
                          type="text"
                          value={repStudentName}
                          onChange={(e) => setRepStudentName(e.target.value)}
                          placeholder="Ví dụ: Trần Minh Quân"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                          Mã học sinh / STT
                        </label>
                        <input
                          type="text"
                          value={repStudentCode}
                          onChange={(e) => setRepStudentCode(e.target.value)}
                          placeholder="HS12-01"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                          Lớp
                        </label>
                        <input
                          type="text"
                          value={repClassName}
                          onChange={(e) => setRepClassName(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                        />
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white">Thông số hiện tại: </span>
                        <span className="font-mono text-slate-700 dark:text-slate-300">
                          {telemetry
                            ? Object.entries(telemetry.parameters)
                                .map(([k, v]) => `${k}=${v}`)
                                .join(' · ')
                            : 'Chưa ghi nhận'}
                        </span>
                      </div>
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white">Kết quả đo gần nhất: </span>
                        <span className="font-mono text-slate-700 dark:text-slate-300">
                          {telemetry
                            ? telemetry.measurements.map((m) => `${m.label}: ${m.value}${m.unit ?? ''}`).join(' · ')
                            : 'Chưa ghi nhận'}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                          Nhận xét quá trình thí nghiệm
                        </label>
                        <textarea
                          rows={4}
                          value={repObservation}
                          onChange={(e) => setRepObservation(e.target.value)}
                          placeholder="Mô tả sự thay đổi của dòng điện, điện áp, dạng sóng hoặc trạng thái đầu ra khi thay đổi thông số…"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                          Kết luận & Bài học rút ra
                        </label>
                        <textarea
                          rows={4}
                          value={repConclusion}
                          onChange={(e) => setRepConclusion(e.target.value)}
                          placeholder="Khẳng định quy luật vật lí/kĩ thuật kiểm chứng được và ứng dụng thực tiễn…"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                        />
                      </div>
                    </div>
                  </div>

                  {savedReportsForSim.length > 0 && (
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Báo cáo đã lưu của bài #{sim.id} ({savedReportsForSim.length})
                      </h4>
                      {savedReportsForSim.map((r) => (
                        <div
                          key={r.id}
                          className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 text-xs"
                        >
                          <div>
                            <span className="font-semibold text-slate-900 dark:text-white">{r.studentName}</span> · Lớp {r.className} ·{' '}
                            <span className="text-slate-500">{new Date(r.createdAt).toLocaleString('vi-VN')}</span>
                          </div>
                          <div className="flex gap-2">
                            <button type="button" onClick={() => void exportLabReportWord(r)} className="text-sky-600 hover:underline">
                              Word
                            </button>
                            <button type="button" onClick={() => void exportLabReportPdf(r)} className="text-sky-600 hover:underline">
                              PDF
                            </button>
                            <button type="button" onClick={() => exportLabReportPng(r)} className="text-sky-600 hover:underline">
                              PNG
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* PANE 3: Desktop Right Collapsible AI Tutor Panel */}
          {tutorOpen && activeTab !== 'tutor' && (
            <aside className="hidden xl:block w-[348px] shrink-0">
              <AITutorPanel
                telemetry={telemetry}
                aiStatus={aiStatus}
                onRecheckStatus={onRecheckAiStatus}
                externalPrompt={externalPrompt}
                onClose={() => setTutorOpen(false)}
              />
            </aside>
          )}
        </div>
      )}

      {/* Mobile / Tablet Collapsible AI Tutor Drawer */}
      {mobileTutorOpen && (
        <div className="xl:hidden fixed inset-0 z-50 bg-slate-950/60 flex justify-end">
          <div className="w-full max-w-md h-full bg-white dark:bg-slate-900 shadow-2xl">
            <AITutorPanel
              telemetry={telemetry}
              aiStatus={aiStatus}
              onRecheckStatus={onRecheckAiStatus}
              externalPrompt={externalPrompt}
              onClose={() => setMobileTutorOpen(false)}
              compactHeader
            />
          </div>
        </div>
      )}
    </div>
  );
};
