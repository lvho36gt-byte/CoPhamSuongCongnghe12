import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, FlaskConical, GraduationCap, Search } from 'lucide-react';
import { CHAPTERS_12, LESSONS_12 } from '../data/curriculum12';
import { COMPETENCIES, LabModuleId, LessonItem } from '../types/electrolab';

interface CurriculumViewProps {
  completedLessons: number[];
  onOpenLab: (lab: LabModuleId, presetId?: string) => void;
  onRecordQuizResult: (lesson: LessonItem, score10: number) => void;
  palette: 'ocean' | 'pcb' | 'sunset';
  onChangePalette: (palette: 'ocean' | 'pcb' | 'sunset') => void;
}

export const CurriculumView: React.FC<CurriculumViewProps> = ({
  completedLessons,
  onOpenLab,
  onRecordQuizResult,
  palette,
  onChangePalette,
}) => {
  const [partFilter, setPartFilter] = useState<'all' | 1 | 2>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLessonId, setSelectedLessonId] = useState<number>(3);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submittedLessonId, setSubmittedLessonId] = useState<number | null>(null);
  const [lastScore, setLastScore] = useState<number | null>(null);

  const filteredChapters = useMemo(() => {
    return CHAPTERS_12.filter((ch) => partFilter === 'all' || ch.part === partFilter);
  }, [partFilter]);

  const filteredLessonsByChapter = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map = new Map<number, LessonItem[]>();
    for (const ch of filteredChapters) {
      const items = LESSONS_12.filter(
        (l) =>
          l.chapterId === ch.id &&
          (!q ||
            l.title.toLowerCase().includes(q) ||
            l.summary.toLowerCase().includes(q) ||
            l.objectives.some((o) => o.toLowerCase().includes(q)))
      );
      if (items.length > 0) map.set(ch.id, items);
    }
    return map;
  }, [filteredChapters, searchQuery]);

  const selectedLesson = useMemo(
    () => LESSONS_12.find((l) => l.id === selectedLessonId) ?? LESSONS_12[0],
    [selectedLessonId]
  );

  const selectedChapter = useMemo(
    () => CHAPTERS_12.find((c) => c.id === selectedLesson.chapterId) ?? CHAPTERS_12[0],
    [selectedLesson]
  );

  const handleSelectLesson = (lessonId: number) => {
    setSelectedLessonId(lessonId);
    setAnswers({});
    setSubmittedLessonId(null);
    setLastScore(null);
  };

  const handleSubmitQuiz = () => {
    const total = selectedLesson.quiz.length;
    if (total === 0) return;
    let correct = 0;

    selectedLesson.quiz.forEach((q) => {
      if (answers[q.id] === q.correctIndex) correct++;
    });

    const score10 = Number(((correct / total) * 10).toFixed(1));
    setSubmittedLessonId(selectedLesson.id);
    setLastScore(score10);
    onRecordQuizResult(selectedLesson, score10);
  };

  const labLabelMap: Record<LabModuleId, string> = {
    workshop: 'Xưởng lắp ráp mạch kéo thả',
    opamp: 'Phòng Lab Khuếch đại thuật toán (Op-Amp)',
    logic: 'Phòng Lab Cổng Logic & Mạch Báo Cháy',
    mcu: 'Phòng Lab Vi điều khiển Arduino + LDR/PWM',
    ac3phase: 'Phòng Lab Mạch Xoay Chiều 3 Pha',
    components: 'Công cụ Đọc thông số Linh kiện (R-C-L-IC)',
  };

  const completedSet = new Set(completedLessons);

  return (
    <div className="space-y-6">
      {/* Academic Hero Showcase with Teacher Attribution & Curated Color Aesthetics */}
      <section className="hero-surface relative overflow-hidden rounded-2xl text-white p-6 sm:p-8 shadow-sm">
        {/* Subtle Architectural Circuit-Trace Vector Accent */}
        <svg
          aria-hidden="true"
          viewBox="0 0 420 220"
          className="hidden lg:block absolute right-0 top-0 h-full w-[420px] opacity-20 pointer-events-none"
        >
          <path d="M 40 40 L 140 40 L 170 70 L 320 70" fill="none" stroke="#93c5fd" strokeWidth="2" />
          <path d="M 90 110 L 210 110 L 240 140 L 390 140" fill="none" stroke="#fcd34d" strokeWidth="2" />
          <path d="M 140 180 L 270 180 L 300 150 L 380 150" fill="none" stroke="#6ee7b7" strokeWidth="2" />
          <circle cx="140" cy="40" r="5" fill="#fcd34d" />
          <circle cx="320" cy="70" r="6" fill="#93c5fd" />
          <circle cx="210" cy="110" r="5" fill="#6ee7b7" />
          <circle cx="390" cy="140" r="6" fill="#fcd34d" />
          <rect x="245" y="92" width="54" height="32" rx="4" fill="none" stroke="#e2e8f0" strokeWidth="1.8" />
        </svg>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-amber-200">
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span>Cô Phạm Thị Tuyết Sương</span>
              <span aria-hidden="true">·</span>
              <span>Trường THPT Hoàng Diệu – Thành phố Đà Nẵng</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance leading-tight">
              Phòng thí nghiệm ảo Công nghệ 12 — Điện &amp; Điện tử
            </h1>

            <p className="text-sm text-slate-200 leading-relaxed max-w-xl">
              Hệ thống trọn vẹn 9 chương, 26 bài học theo bộ sách Kết nối tri thức với cuộc sống, tích hợp xưởng lắp ráp mạch kéo thả, dao động kí thời gian thực và AI tạo mô phỏng HTML5.
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-slate-200/90 font-mono tabular-nums">
              <span>9 Chương · 26 Bài học</span>
              <span aria-hidden="true">·</span>
              <span>5 Phòng thí nghiệm chuyên sâu</span>
              <span aria-hidden="true">·</span>
              <span>Đã luyện tập {completedSet.size}/26 bài</span>
            </div>
          </div>

          {/* Theme Palette Quick Switcher */}
          <div className="flex flex-col sm:items-end gap-2 shrink-0">
            <span className="text-xs font-medium text-slate-200">Chọn sắc thái giao diện</span>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/12 backdrop-blur-sm border border-white/15">
              {(
                [
                  ['ocean', 'Biển Xanh', '#38bdf8'],
                  ['pcb', 'Ngọc Lục', '#34d399'],
                  ['sunset', 'Sông Hàn', '#c084fc'],
                ] as const
              ).map(([id, label, dot]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangePalette(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    palette === id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-white/90 hover:bg-white/10'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: dot }} />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl self-start">
          <button
            type="button"
            onClick={() => setPartFilter('all')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              partFilter === 'all'
                ? 'bg-[var(--accent)] text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Tất cả (26 bài)
          </button>
          <button
            type="button"
            onClick={() => setPartFilter(1)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              partFilter === 1
                ? 'bg-[var(--accent)] text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Phần I: Điện (1–12)
          </button>
          <button
            type="button"
            onClick={() => setPartFilter(2)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              partFilter === 2
                ? 'bg-[var(--accent)] text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Phần II: Điện tử (13–26)
          </button>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm bài học, công thức..."
            className="w-full sm:w-64 pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Main 2-column curriculum workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 9 Chapters & 26 Lessons Index */}
        <aside className="lg:col-span-5 xl:col-span-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
          <div className="px-4 py-3.5 border-b border-slate-200/80 dark:border-slate-800 bg-[var(--accent-soft)] flex items-center justify-between text-xs">
            <span className="font-bold text-[var(--accent-text)]">Mục lục 9 chương · 26 bài</span>
            <span className="font-mono font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
              {completedSet.size}/26 bài
            </span>
          </div>

          <div className="max-h-[680px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {filteredChapters.map((ch) => {
              const items = filteredLessonsByChapter.get(ch.id);
              if (!items || items.length === 0) return null;
              return (
                <div key={ch.id} className="p-3">
                  <div className="px-2 pb-2">
                    <div className="text-xs font-medium text-[var(--accent-text)]">
                      {ch.partTitle} · {ch.roman}
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                      {ch.title}
                    </div>
                  </div>
                  <div className="space-y-1">
                    {items.map((lesson) => {
                      const active = lesson.id === selectedLesson.id;
                      const done = completedSet.has(lesson.id);
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => handleSelectLesson(lesson.id)}
                          className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition-colors flex items-start justify-between gap-2 ${
                            active
                              ? 'bg-[var(--accent)] text-white shadow-xs'
                              : 'text-slate-700 dark:text-slate-200 hover:bg-[var(--accent-soft)]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className={`font-medium leading-snug ${active ? 'text-white' : ''}`}>
                              {lesson.title}
                            </div>
                            <div
                              className={`text-xs mt-0.5 ${
                                active ? 'text-white/80' : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {lesson.isPractice ? 'Bài thực hành' : 'Lí thuyết & vận dụng'} · {lesson.competencies.join(', ')}
                            </div>
                          </div>
                          {done && (
                            <CheckCircle2
                              className={`w-4 h-4 shrink-0 mt-0.5 ${active ? 'text-amber-300' : 'text-emerald-600'}`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            {filteredLessonsByChapter.size === 0 && (
              <div className="p-8 text-center text-sm text-slate-500">
                Không tìm thấy bài học phù hợp với từ khóa "{searchQuery}".
              </div>
            )}
          </div>
        </aside>

        {/* Right: Active Lesson Content + Direct Lab Launch + Quiz */}
        <section className="lg:col-span-7 xl:col-span-8 space-y-6">
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-xs font-medium text-[var(--accent-text)]">
                  {selectedChapter.partTitle} · {selectedChapter.roman}: {selectedChapter.title}
                </p>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
                  {selectedLesson.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => onOpenLab(selectedLesson.linkedLab, selectedLesson.linkedPresetId)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 shadow-xs"
              >
                <FlaskConical className="w-4 h-4" />
                Mở mô phỏng bài học
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Tóm tắt trọng tâm</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                  {selectedLesson.summary}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                  Phòng thí nghiệm liên kết: <span className="font-medium text-slate-800 dark:text-slate-200">{labLabelMap[selectedLesson.linkedLab]}</span>
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
                    Yêu cầu cần đạt
                  </h3>
                  <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
                    {selectedLesson.objectives.map((obj, idx) => (
                      <li key={idx}>{obj}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
                    Công thức &amp; quy ước kĩ thuật
                  </h3>
                  <div className="space-y-2.5">
                    {selectedLesson.keyFormulas.map((f, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)]"
                      >
                        <div className="text-xs text-slate-600 dark:text-slate-300">{f.label}</div>
                        <div className="font-mono text-sm font-semibold text-[var(--accent-text)] mt-0.5">
                          {f.formula}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{f.note}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-700 dark:text-slate-200">Thành phần năng lực mục tiêu:</span>
                {selectedLesson.competencies.map((ck) => {
                  const meta = COMPETENCIES.find((c) => c.key === ck);
                  return (
                    <span key={ck}>
                      {ck} ({meta?.shortName})
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Interactive Formative Check */}
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[var(--accent-text)]" />
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Kiểm tra nhanh kiến thức bài học
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {submittedLessonId === selectedLesson.id && lastScore !== null
                  ? `Kết quả: ${lastScore.toFixed(1)} / 10`
                  : `${selectedLesson.quiz.length} câu hỏi`}
              </span>
            </div>

            <div className="mt-4 space-y-5">
              {selectedLesson.quiz.map((q, qIdx) => {
                const chosen = answers[q.id];
                const isSubmitted = submittedLessonId === selectedLesson.id;
                return (
                  <div key={q.id} className="space-y-2.5">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      Câu {qIdx + 1} ({q.competency}): {q.question}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, optIdx) => {
                        const isSelected = chosen === optIdx;
                        const isCorrect = optIdx === q.correctIndex;
                        let style =
                          'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800';
                        if (isSubmitted) {
                          if (isCorrect) {
                            style = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200';
                          } else if (isSelected && !isCorrect) {
                            style = 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200';
                          }
                        } else if (isSelected) {
                          style = 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]';
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => {
                              if (!isSubmitted) {
                                setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                              }
                            }}
                            className={`text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors ${style}`}
                          >
                            <span className="font-mono font-semibold mr-2">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {isSubmitted && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 rounded-lg px-3 py-2">
                        <span className="font-semibold text-slate-900 dark:text-white">Giải thích: </span>
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleSubmitQuiz}
                  disabled={Object.keys(answers).length < selectedLesson.quiz.length}
                  className="px-4 py-2 text-sm font-semibold rounded-xl bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 shadow-xs"
                >
                  Chấm điểm &amp; lưu kết quả
                </button>
                {submittedLessonId === selectedLesson.id && (
                  <button
                    type="button"
                    onClick={() => {
                      setAnswers({});
                      setSubmittedLessonId(null);
                    }}
                    className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Làm lại bài kiểm tra
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
