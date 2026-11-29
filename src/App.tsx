import React, { useCallback, useEffect, useState } from 'react';
import { Menu, Moon, Palette, Sun, X } from 'lucide-react';
import { AISimulationStudio } from './components/AISimulationStudio';
import { BackupExportModal } from './components/BackupExportModal';
import { CircuitWorkshop } from './components/CircuitWorkshop';
import { CurriculumView } from './components/CurriculumView';
import { SimulationSystemWorkspace } from './components/SimulationSystemWorkspace';
import { SpecializedLabsView } from './components/SpecializedLabsView';
import {
  AiConnectionStatus,
  AppStoreData,
  CircuitPreset,
  LabModuleId,
  LabReportRecord,
  LessonItem,
  RubricEvaluation,
  SavedSimulation,
  SimProgressRecord,
} from './types/electrolab';
import { decodeSimulationFromShare, loadStore, saveStore } from './utils/storage';

type PrimarySection = 'curriculum' | 'sim-system' | 'workshop' | 'labs' | 'ai-studio';
type SpecializedTab = Exclude<LabModuleId, 'workshop'>;
type ColorPalette = 'ocean' | 'pcb' | 'sunset';

const PALETTE_OPTIONS: { id: ColorPalette; label: string; swatch: string }[] = [
  { id: 'ocean', label: 'Biển Xanh Đà Nẵng', swatch: '#1d4ed8' },
  { id: 'pcb', label: 'Mạch In Ngọc Lục', swatch: '#047857' },
  { id: 'sunset', label: 'Hoàng Hôn Sông Hàn', swatch: '#4338ca' },
];

export default function App() {
  const [store, setStore] = useState<AppStoreData>(() => loadStore());
  const [section, setSection] = useState<PrimarySection>('curriculum');
  const [labTab, setLabTab] = useState<SpecializedTab>('opamp');
  const [workshopPresetId, setWorkshopPresetId] = useState<string | undefined>(undefined);
  const [aiConfigured, setAiConfigured] = useState<boolean>(false);
  const [aiStatus, setAiStatus] = useState<AiConnectionStatus>('checking');
  const [sharedSim, setSharedSim] = useState<SavedSimulation | null>(null);
  const [backupOpen, setBackupOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('electrolab12_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [palette, setPalette] = useState<ColorPalette>(() => {
    try {
      const saved = window.localStorage.getItem('electrolab12_palette');
      if (saved === 'pcb' || saved === 'sunset' || saved === 'ocean') return saved;
    } catch {
      // ignore
    }
    return 'ocean';
  });

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      window.localStorage.setItem('electrolab12_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage quota errors
    }
  }, [darkMode]);

  // Sync curated color palette attribute on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-palette', palette);
    try {
      window.localStorage.setItem('electrolab12_palette', palette);
    } catch {
      // Ignore storage quota errors
    }
  }, [palette]);

  // Persist store safely on every update
  useEffect(() => {
    saveStore(store);
  }, [store]);

  // Check real verified AI connectivity via /api/ai/status
  const checkAiStatus = useCallback(() => {
    setAiStatus('checking');
    fetch('/api/ai/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.status === 'string') {
          const st = data.status as AiConnectionStatus;
          setAiStatus(st);
          setAiConfigured(st === 'connected');
        } else {
          setAiStatus('disconnected');
          setAiConfigured(false);
        }
      })
      .catch(() => {
        setAiStatus('disconnected');
        setAiConfigured(false);
      });
  }, []);

  useEffect(() => {
    checkAiStatus();
  }, [checkAiStatus]);

  // Decode shared simulation link (#sim=...) if opened directly
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#sim=')) {
      const decoded = decodeSimulationFromShare(hash.slice(5));
      if (decoded) {
        setSharedSim(decoded);
        setSection('ai-studio');
      }
    }
  }, []);

  const updateStore = (updater: (prev: AppStoreData) => AppStoreData) => {
    setStore((prev) => updater(prev));
  };

  const completedLessons = Array.from(
    new Set(store.assessments.map((a) => a.lessonId))
  );

  const handleOpenLab = (lab: LabModuleId, presetId?: string) => {
    if (lab === 'workshop') {
      setWorkshopPresetId(presetId);
      setSection('workshop');
    } else {
      setLabTab(lab);
      setSection('labs');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRecordQuizResult = (lesson: LessonItem, score10: number) => {
    updateStore((prev) => ({
      ...prev,
      assessments: [
        {
          id: `asmt_${Date.now()}`,
          studentId: 'local',
          lessonId: lesson.id,
          phase: 'practice',
          activityTitle: `Kiểm tra nhanh ${lesson.title}`,
          score: score10,
          competencies: {},
          notes: 'Tự kiểm tra bài học SGK',
          recordedAt: new Date().toISOString(),
        },
        ...prev.assessments,
      ],
    }));
  };

  const handleSaveSimulation = (sim: SavedSimulation) => {
    updateStore((prev) => {
      const exists = prev.savedSimulations.some((s) => s.id === sim.id);
      return {
        ...prev,
        savedSimulations: exists
          ? prev.savedSimulations.map((s) => (s.id === sim.id ? sim : s))
          : [sim, ...prev.savedSimulations],
      };
    });
  };

  const handleDeleteSimulation = (id: string) => {
    updateStore((prev) => ({
      ...prev,
      savedSimulations: prev.savedSimulations.filter((s) => s.id !== id),
    }));
  };

  const handleSaveCircuit = (preset: CircuitPreset) => {
    updateStore((prev) => ({
      ...prev,
      savedCircuits: [preset, ...prev.savedCircuits],
    }));
  };

  const handleUpdateSimProgress = useCallback(
    (simId: number, updater: (prev: SimProgressRecord) => SimProgressRecord) => {
      setStore((prev) => {
        const currentMap = prev.simProgress ?? {};
        const existing: SimProgressRecord = currentMap[simId] ?? {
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
        return {
          ...prev,
          simProgress: {
            ...currentMap,
            [simId]: updater(existing),
          },
        };
      });
    },
    []
  );

  const handleSaveLabReport = (report: LabReportRecord) => {
    updateStore((prev) => ({
      ...prev,
      labReports: [report, ...(prev.labReports ?? [])],
    }));
  };

  const handleSaveRubric = (rubric: RubricEvaluation) => {
    updateStore((prev) => ({
      ...prev,
      rubricEvaluations: [rubric, ...(prev.rubricEvaluations ?? [])],
    }));
  };

  const handleDeleteRubric = (id: string) => {
    updateStore((prev) => ({
      ...prev,
      rubricEvaluations: (prev.rubricEvaluations ?? []).filter((r) => r.id !== id),
    }));
  };

  const handleAddFeedback = (note: { role: 'teacher' | 'student'; author: string; content: string }) => {
    updateStore((prev) => ({
      ...prev,
      feedbackNotes: [
        { id: `fb_${Date.now()}`, ...note, createdAt: new Date().toISOString() },
        ...(prev.feedbackNotes ?? []),
      ],
    }));
  };

  const navItems: { id: PrimarySection; label: string }[] = [
    { id: 'curriculum', label: 'Chương trình' },
    { id: 'sim-system', label: 'Hệ thống Mô phỏng AI' },
    { id: 'workshop', label: 'Xưởng mạch' },
    { id: 'labs', label: 'Phòng Lab' },
    { id: 'ai-studio', label: 'AI Mô phỏng' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--page-bg)] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200/90 dark:border-slate-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setSection('curriculum')}
            className="text-lg font-bold tracking-tight text-[var(--accent-text)] dark:text-white whitespace-nowrap shrink-0"
          >
            ELECTROLAB 12 AI
          </button>

          {/* Zone 2: 4 Concise Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[var(--accent)] text-[var(--accent-text)] font-semibold'
                      : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action + Mobile Drawer Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setBackupOpen(true)}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0"
            >
              Sao lưu dữ liệu
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              aria-label="Mở trình đơn điều hướng"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                  section === item.id
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold'
                    : 'text-slate-700 dark:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {/* Main Content Stage */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {section === 'curriculum' && (
          <CurriculumView
            completedLessons={completedLessons}
            onOpenLab={handleOpenLab}
            onRecordQuizResult={handleRecordQuizResult}
            palette={palette}
            onChangePalette={setPalette}
          />
        )}

        {section === 'sim-system' && (
          <SimulationSystemWorkspace
            store={store}
            aiStatus={aiStatus}
            onRecheckAiStatus={checkAiStatus}
            onGoHome={() => setSection('curriculum')}
            onUpdateSimProgress={handleUpdateSimProgress}
            onSaveLabReport={handleSaveLabReport}
            onSaveRubric={handleSaveRubric}
            onDeleteRubric={handleDeleteRubric}
            onAddFeedback={handleAddFeedback}
          />
        )}

        {section === 'workshop' && (
          <CircuitWorkshop
            initialPresetId={workshopPresetId}
            savedCircuits={store.savedCircuits}
            onSaveCircuit={handleSaveCircuit}
          />
        )}

        {section === 'labs' && (
          <SpecializedLabsView activeTab={labTab} onChangeTab={setLabTab} />
        )}

        {section === 'ai-studio' && (
          <AISimulationStudio
            aiConfigured={aiConfigured}
            savedSimulations={store.savedSimulations}
            sharedSimulation={sharedSim}
            onSaveSimulation={handleSaveSimulation}
            onDeleteSimulation={handleDeleteSimulation}
          />
        )}
      </main>

      {/* Refined Academic Footer with Teacher Attribution & Palette Switcher */}
      <footer className="border-t border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400">
          <div className="space-y-1">
            <div className="font-semibold text-slate-900 dark:text-white">
              Cô Phạm Thị Tuyết Sương · Trường THPT Hoàng Diệu – Thành phố Đà Nẵng
            </div>
            <div>
              ELECTROLAB 12 AI 2.0 · SGK Công nghệ 12 – Công nghệ Điện – Điện tử (Kết nối tri thức với cuộc sống)
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-slate-400" />
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                {PALETTE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPalette(opt.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      palette === opt.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: opt.swatch }}
                    />
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium whitespace-nowrap shrink-0"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-600" />}
              {darkMode ? 'Nền sáng' : 'Nền tối'}
            </button>
          </div>
        </div>
      </footer>

      <BackupExportModal
        open={backupOpen}
        store={store}
        onClose={() => setBackupOpen(false)}
        onRestoreStore={(next) => setStore(next)}
      />
    </div>
  );
}
