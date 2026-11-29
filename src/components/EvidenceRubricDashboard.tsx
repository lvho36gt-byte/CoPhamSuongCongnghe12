import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Cpu,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  MessageSquarePlus,
  Play,
  Search,
  Star,
} from 'lucide-react';
import { SIM_GROUPS, SIMULATIONS_60, SimGroupId, SimulationItem60 } from '../data/simulations60';
import { AppStoreData, RubricEvaluation } from '../types/electrolab';
import {
  exportEvidenceExcel,
  exportEvidencePdf,
  exportEvidenceReportWord,
  exportSvgToPng,
} from '../utils/exporters';

/* ============================================================================
 * 1. THƯ VIỆN HỌC LIỆU 60 MÔ PHỎNG
 * ============================================================================ */
interface SimulationLibraryViewProps {
  store: AppStoreData;
  onSelectSim: (simId: number) => void;
  onToggleFavorite: (simId: number) => void;
}

export const SimulationLibraryView: React.FC<SimulationLibraryViewProps> = ({
  store,
  onSelectSim,
  onToggleFavorite,
}) => {
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<SimGroupId | 'all'>('all');
  const [trackFilter, setTrackFilter] = useState<'all' | 'chinh_khoa' | 'mo_rong_stem'>('all');
  const [diffFilter, setDiffFilter] = useState<'all' | 'Cơ bản' | 'Trung bình' | 'Nâng cao'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'favorite' | 'completed'>('all');

  const progressMap = store.simProgress ?? {};

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SIMULATIONS_60.filter((s) => {
      if (groupFilter !== 'all' && s.groupId !== groupFilter) return false;
      if (trackFilter !== 'all' && s.track !== trackFilter) return false;
      if (diffFilter !== 'all' && s.difficulty !== diffFilter) return false;
      const p = progressMap[s.id];
      if (statusFilter === 'favorite' && !p?.favorite) return false;
      if (statusFilter === 'completed' && !p?.completed) return false;
      if (q) {
        const hay = `${s.id} ${s.title} ${s.sgkRef} ${s.componentsUsed.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [query, groupFilter, trackFilter, diffFilter, statusFilter, progressMap]);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Thư viện học liệu 60 mô phỏng tương tác Công nghệ 12
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Phân loại rõ nội dung chính khóa SGK Kết nối tri thức và mô phỏng mở rộng STEM · Hiển thị {filtered.length}/60 bài
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên bài, linh kiện, bài SGK…"
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>

        {/* Filter controls */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value === 'all' ? 'all' : (Number(e.target.value) as SimGroupId))}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
          >
            <option value="all">Tất cả 7 nhóm chuyên đề</option>
            {SIM_GROUPS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title} ({g.range})
              </option>
            ))}
          </select>

          <select
            value={trackFilter}
            onChange={(e) => setTrackFilter(e.target.value as 'all' | 'chinh_khoa' | 'mo_rong_stem')}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
          >
            <option value="all">Tất cả chương trình</option>
            <option value="chinh_khoa">Chính khóa SGK Công nghệ 12</option>
            <option value="mo_rong_stem">Mở rộng STEM</option>
          </select>

          <select
            value={diffFilter}
            onChange={(e) => setDiffFilter(e.target.value as 'all' | 'Cơ bản' | 'Trung bình' | 'Nâng cao')}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
          >
            <option value="all">Tất cả mức độ</option>
            <option value="Cơ bản">Cơ bản</option>
            <option value="Trung bình">Trung bình</option>
            <option value="Nâng cao">Nâng cao</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'favorite' | 'completed')}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="favorite">Đã đánh dấu yêu thích</option>
            <option value="completed">Đã hoàn thành</option>
          </select>
        </div>
      </div>

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div className="p-10 text-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-500">
          Không tìm thấy bài mô phỏng nào khớp với bộ lọc hiện tại.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((sim: SimulationItem60) => {
            const group = SIM_GROUPS.find((g) => g.id === sim.groupId)!;
            const prog = progressMap[sim.id];
            return (
              <div
                key={sim.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between hover:border-sky-400 transition-colors"
              >
                <div>
                  {/* Clean technical card banner */}
                  <div className="px-4 py-3 bg-[#0b1c36] text-white flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: group.accentHex }}
                      />
                      <span className="text-[11px] font-mono text-sky-200 truncate">
                        BÀI #{String(sim.id).padStart(2, '0')} · {group.shortTitle}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(sim.id)}
                      aria-label="Đánh dấu yêu thích"
                      className="text-slate-300 hover:text-amber-400 shrink-0"
                    >
                      <Star className={`w-4 h-4 ${prog?.favorite ? 'fill-amber-400 text-amber-400' : ''}`} />
                    </button>
                  </div>

                  <div className="p-4 space-y-2.5">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                      {sim.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {sim.track === 'chinh_khoa' ? 'Chính khóa SGK' : 'Mở rộng STEM'}
                      </span>
                      <span>· {sim.difficulty}</span>
                      <span>· {sim.durationMin} phút</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {sim.objectives[0]}
                    </p>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900/60">
                  <div className="text-[11px] font-medium">
                    {prog?.completed ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Hoàn thành{prog.quizScore !== null ? ` (${prog.quizScore.toFixed(1)}đ)` : ''}
                      </span>
                    ) : (
                      <span className="text-slate-500 dark:text-slate-400">{sim.sgkRef}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectSim(sim.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Thực hành ngay
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 2. RUBRIC ĐÁNH GIÁ 5 NĂNG LỰC (100 ĐIỂM) & DASHBOARD MINH CHỨNG SKKN
 * ============================================================================ */
interface EvidenceRubricDashboardProps {
  store: AppStoreData;
  onSaveRubric: (rubric: RubricEvaluation) => void;
  onDeleteRubric: (id: string) => void;
  onAddFeedback: (note: { role: 'teacher' | 'student'; author: string; content: string }) => void;
}

const COMPETENCY_META: { key: keyof RubricEvaluation['scores']; code: string; name: string; desc: string }[] = [
  { key: 'NTCN', code: 'NTCN', name: 'Nhận thức công nghệ', desc: 'Hiểu bản chất, công thức, nguyên lí mạch điện – điện tử' },
  { key: 'GTCN', code: 'GTCN', name: 'Giao tiếp công nghệ', desc: 'Đọc/vẽ sơ đồ nguyên lí, trình bày báo cáo thực hành' },
  { key: 'SDCN', code: 'SDCN', name: 'Sử dụng công nghệ', desc: 'Thao tác đo lường, vận hành mô phỏng & đảm bảo an toàn' },
  { key: 'DGCN', code: 'DGCN', name: 'Đánh giá công nghệ', desc: 'Phát hiện lỗi mạch, phân tích hiệu suất, tiết kiệm điện' },
  { key: 'TKKT', code: 'TKKT', name: 'Thiết kế kĩ thuật', desc: 'Cải tiến thông số, lập trình Arduino & giải pháp STEM' },
];

export const EvidenceRubricDashboard: React.FC<EvidenceRubricDashboardProps> = ({
  store,
  onSaveRubric,
  onDeleteRubric,
  onAddFeedback,
}) => {
  const radarRef = useRef<SVGSVGElement | null>(null);
  const [studentName, setStudentName] = useState('');
  const [className, setClassName] = useState('12A1');
  const [scores, setScores] = useState<RubricEvaluation['scores']>({
    NTCN: 16,
    GTCN: 15,
    SDCN: 17,
    DGCN: 15,
    TKKT: 16,
  });
  const [teacherComment, setTeacherComment] = useState('');
  const [approved, setApproved] = useState(false);

  // Feedback form
  const [fbRole, setFbRole] = useState<'teacher' | 'student'>('teacher');
  const [fbAuthor, setFbAuthor] = useState('');
  const [fbContent, setFbContent] = useState('');

  const progressList = Object.values(store.simProgress ?? {});
  const completedCount = progressList.filter((p) => p.completed).length;
  const quizScores = progressList.map((p) => p.quizScore).filter((s): s is number => s !== null);
  const avgQuiz = quizScores.length > 0 ? quizScores.reduce((a, b) => a + b, 0) / quizScores.length : null;
  const totalTrials = progressList.reduce((acc, p) => acc + p.trialsCount, 0);
  const totalFaultsDetected = progressList.reduce((acc, p) => acc + p.faultsDetected, 0);
  const totalFaultsFixed = progressList.reduce((acc, p) => acc + p.faultsFixed, 0);
  const reports = store.labReports ?? [];
  const rubrics = store.rubricEvaluations ?? [];
  const feedbackNotes = store.feedbackNotes ?? [];

  const hasExperimentalData =
    progressList.length > 0 || reports.length > 0 || rubrics.length > 0 || store.assessments.length > 0;

  // Compute average 5-competency scores from REAL saved rubrics only
  const avgRubricScores = useMemo(() => {
    if (rubrics.length === 0) return null;
    const sum = { NTCN: 0, GTCN: 0, SDCN: 0, DGCN: 0, TKKT: 0 };
    for (const r of rubrics) {
      sum.NTCN += r.scores.NTCN;
      sum.GTCN += r.scores.GTCN;
      sum.SDCN += r.scores.SDCN;
      sum.DGCN += r.scores.DGCN;
      sum.TKKT += r.scores.TKKT;
    }
    return {
      NTCN: sum.NTCN / rubrics.length,
      GTCN: sum.GTCN / rubrics.length,
      SDCN: sum.SDCN / rubrics.length,
      DGCN: sum.DGCN / rubrics.length,
      TKKT: sum.TKKT / rubrics.length,
    };
  }, [rubrics]);

  const totalFormScore = scores.NTCN + scores.GTCN + scores.SDCN + scores.DGCN + scores.TKKT;

  const handleSubmitRubric = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim()) return;
    onSaveRubric({
      id: `rub_${Date.now()}`,
      studentName: studentName.trim(),
      className: className.trim() || '12',
      scores: { ...scores },
      approved,
      teacherComment: teacherComment.trim(),
      updatedAt: new Date().toISOString(),
    });
    setStudentName('');
    setTeacherComment('');
    setApproved(false);
  };

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbContent.trim()) return;
    onAddFeedback({
      role: fbRole,
      author: fbAuthor.trim() || (fbRole === 'teacher' ? 'Giáo viên bộ môn' : 'Học sinh lớp 12'),
      content: fbContent.trim(),
    });
    setFbContent('');
  };

  // Radar SVG polygon math
  const radarPoints = useMemo(() => {
    const data = avgRubricScores ?? { NTCN: 0, GTCN: 0, SDCN: 0, DGCN: 0, TKKT: 0 };
    const cx = 140;
    const cy = 135;
    const maxR = 88;
    const keys: (keyof RubricEvaluation['scores'])[] = ['NTCN', 'GTCN', 'SDCN', 'DGCN', 'TKKT'];
    return keys.map((k, idx) => {
      const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / 5;
      const r = (data[k] / 20) * maxR;
      return {
        key: k,
        val: data[k],
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
        lx: cx + (maxR + 24) * Math.cos(angle),
        ly: cy + (maxR + 20) * Math.sin(angle),
        ax: cx + maxR * Math.cos(angle),
        ay: cy + maxR * Math.sin(angle),
      };
    });
  }, [avgRubricScores]);

  return (
    <div className="space-y-6">
      {/* Header + Export Actions */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-sky-600" />
            Đánh giá Năng lực Công nghệ & Minh chứng Sáng kiến Kinh nghiệm
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {store.skknMeta.title} · Chỉ thống kê từ dữ liệu thực hành thực tế đã ghi nhận (không tạo số liệu giả).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void exportEvidenceReportWord(store)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5" />
            Xuất Word (.docx)
          </button>
          <button
            type="button"
            onClick={() => void exportEvidenceExcel(store)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Xuất Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => void exportEvidencePdf(store)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Xuất PDF
          </button>
          <button
            type="button"
            onClick={() => {
              if (radarRef.current) {
                exportSvgToPng(radarRef.current, `BieuDoNangLuc_SKKN_${Date.now()}.png`, '#ffffff');
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Tải PNG Biểu đồ
          </button>
        </div>
      </div>

      {/* Real-Data-Only Evidence KPI Strip */}
      {!hasExperimentalData ? (
        <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-center space-y-1.5">
          <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Chưa có dữ liệu thực nghiệm</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Hệ thống không tự sinh số liệu giả. Hãy thực hành các bài mô phỏng, làm bài kiểm tra, lưu báo cáo thực hành hoặc nhập phiếu Rubric bên dưới để dữ liệu minh chứng tự động tổng hợp.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <KpiCard label="Bài mô phỏng đã tham gia" value={`${progressList.length} / 60`} sub={`Hoàn thành: ${completedCount} bài`} />
          <KpiCard label="Điểm TB kiểm tra nhanh" value={avgQuiz !== null ? `${avgQuiz.toFixed(2)} / 10` : 'Chưa có'} sub={`${quizScores.length} lượt chấm`} />
          <KpiCard label="Lượt thử nghiệm & đo" value={`${totalTrials}`} sub={`Lỗi phát hiện/sửa: ${totalFaultsDetected}/${totalFaultsFixed}`} />
          <KpiCard label="Báo cáo thực hành" value={`${reports.length}`} sub="Đã lưu trong hệ thống" />
          <KpiCard label="Phiếu Rubric năng lực" value={`${rubrics.length}`} sub={`Đã duyệt: ${rubrics.filter((r) => r.approved).length}`} />
        </div>
      )}

      {/* Middle Row: 5-Axis Competency Radar Chart + Progress by 7 Groups */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Biểu đồ Radar 5 thành phần Năng lực Công nghệ (Thang 20/trục)
          </h3>
          {avgRubricScores === null ? (
            <div className="h-[260px] flex flex-col items-center justify-center text-center px-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <Cpu className="w-7 h-7 text-slate-400 mb-2" />
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Chưa có dữ liệu thực nghiệm</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Lưu ít nhất 1 phiếu Rubric 100 điểm để biểu đồ hiển thị điểm trung bình thực tế.
              </p>
            </div>
          ) : (
            <svg ref={radarRef} viewBox="0 0 280 270" className="w-full max-w-[320px] mx-auto h-auto">
              {[0.25, 0.5, 0.75, 1].map((scale) => {
                const pts = [0, 1, 2, 3, 4]
                  .map((i) => {
                    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
                    return `${140 + 88 * scale * Math.cos(a)},${135 + 88 * scale * Math.sin(a)}`;
                  })
                  .join(' ');
                return (
                  <polygon key={scale} points={pts} fill="none" stroke="#cbd5e1" strokeWidth="1" />
                );
              })}
              {radarPoints.map((pt) => (
                <g key={pt.key}>
                  <line x1="140" y1="135" x2={pt.ax} y2={pt.ay} stroke="#cbd5e1" strokeWidth="1" />
                  <text x={pt.lx} y={pt.ly} textAnchor="middle" fontSize="10" fontWeight="bold" fill="#334155">
                    {pt.key} ({pt.val.toFixed(1)})
                  </text>
                </g>
              ))}
              <polygon
                points={radarPoints.map((p) => `${p.x},${p.y}`).join(' ')}
                fill="rgba(2, 132, 199, 0.28)"
                stroke="#0284c7"
                strokeWidth="2.2"
              />
              {radarPoints.map((p) => (
                <circle key={p.key} cx={p.x} cy={p.y} r="3.5" fill="#0284c7" />
              ))}
            </svg>
          )}
        </div>

        {/* Completion Progress across 7 Groups */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-sky-600" />
            Tiến độ hoàn thành thực tế theo 7 nhóm chuyên đề (60 bài)
          </h3>
          <div className="space-y-3">
            {SIM_GROUPS.map((g) => {
              const groupSims = SIMULATIONS_60.filter((s) => s.groupId === g.id);
              const done = groupSims.filter((s) => store.simProgress?.[s.id]?.completed).length;
              const pct = groupSims.length > 0 ? Math.round((done / groupSims.length) * 100) : 0;
              return (
                <div key={g.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200">{g.title}</span>
                    <span className="font-mono text-slate-600 dark:text-slate-400">
                      {done}/{groupSims.length} bài ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: g.accentHex }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Rubric 100-Point Form + Saved Evaluations Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSubmitRubric}
          className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Chấm điểm Rubric Năng lực (Thang 100)
            </h3>
            <span className="font-mono text-sm font-bold text-sky-600 dark:text-sky-400">
              {totalFormScore} / 100 điểm
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                Họ tên học sinh
              </label>
              <input
                type="text"
                required
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Nguyễn Văn A"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                Lớp
              </label>
              <input
                type="text"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="12A1"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            {COMPETENCY_META.map((c) => (
              <div key={c.key}>
                <div className="flex justify-between text-xs mb-0.5">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {c.code} · {c.name}
                  </span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {scores[c.key]} / 20
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={20}
                  step={1}
                  value={scores[c.key]}
                  onChange={(e) => setScores((prev) => ({ ...prev, [c.key]: Number(e.target.value) }))}
                  className="w-full accent-sky-600"
                />
                <p className="text-[10px] text-slate-500 dark:text-slate-400">{c.desc}</p>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
              Nhận xét của giáo viên
            </label>
            <textarea
              rows={2}
              value={teacherComment}
              onChange={(e) => setTeacherComment(e.target.value)}
              placeholder="Ghi nhận điểm mạnh, năng lực nổi trội và nội dung cần bồi dưỡng…"
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={approved}
              onChange={(e) => setApproved(e.target.checked)}
              className="rounded accent-emerald-600"
            />
            Giáo viên xác nhận duyệt phiếu đánh giá này
          </label>

          <button
            type="submit"
            className="w-full py-2 rounded-lg text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700"
          >
            Lưu phiếu Rubric vào hồ sơ minh chứng
          </button>
        </form>

        {/* Saved Rubrics + Feedback */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Danh sách phiếu đánh giá Rubric đã lưu ({rubrics.length})
            </h3>
            {rubrics.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                Chưa có dữ liệu thực nghiệm — hãy nhập phiếu đánh giá bên trái.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                    <tr>
                      <th className="py-2 px-2.5">Học sinh</th>
                      <th className="py-2 px-1.5 text-center">NTCN</th>
                      <th className="py-2 px-1.5 text-center">GTCN</th>
                      <th className="py-2 px-1.5 text-center">SDCN</th>
                      <th className="py-2 px-1.5 text-center">DGCN</th>
                      <th className="py-2 px-1.5 text-center">TKKT</th>
                      <th className="py-2 px-2 text-center">Tổng</th>
                      <th className="py-2 px-2">Trạng thái</th>
                      <th className="py-2 px-2"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {rubrics.map((r) => {
                      const tot = r.scores.NTCN + r.scores.GTCN + r.scores.SDCN + r.scores.DGCN + r.scores.TKKT;
                      return (
                        <tr key={r.id}>
                          <td className="py-2 px-2.5 font-medium text-slate-900 dark:text-white">
                            {r.studentName} <span className="text-slate-400">({r.className})</span>
                          </td>
                          <td className="py-2 px-1.5 text-center font-mono">{r.scores.NTCN}</td>
                          <td className="py-2 px-1.5 text-center font-mono">{r.scores.GTCN}</td>
                          <td className="py-2 px-1.5 text-center font-mono">{r.scores.SDCN}</td>
                          <td className="py-2 px-1.5 text-center font-mono">{r.scores.DGCN}</td>
                          <td className="py-2 px-1.5 text-center font-mono">{r.scores.TKKT}</td>
                          <td className="py-2 px-2 text-center font-mono font-bold text-sky-600 dark:text-sky-400">{tot}</td>
                          <td className="py-2 px-2">
                            <span className={r.approved ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-amber-600'}>
                              {r.approved ? 'Đã duyệt' : 'Nháp'}
                            </span>
                          </td>
                          <td className="py-2 px-2 text-right">
                            <button
                              type="button"
                              onClick={() => onDeleteRubric(r.id)}
                              className="text-rose-500 hover:underline"
                            >
                              Xóa
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Real Teacher & Student Feedback Notes */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <MessageSquarePlus className="w-4 h-4 text-sky-600" />
              Ghi nhận phản hồi thực tế của Giáo viên & Học sinh ({feedbackNotes.length})
            </h3>
            <form onSubmit={handleSubmitFeedback} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <select
                value={fbRole}
                onChange={(e) => setFbRole(e.target.value as 'teacher' | 'student')}
                className="sm:col-span-3 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="teacher">Giáo viên</option>
                <option value="student">Học sinh</option>
              </select>
              <input
                type="text"
                value={fbAuthor}
                onChange={(e) => setFbAuthor(e.target.value)}
                placeholder="Họ tên người góp ý"
                className="sm:col-span-4 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <input
                type="text"
                required
                value={fbContent}
                onChange={(e) => setFbContent(e.target.value)}
                placeholder="Nội dung nhận xét thực tế sau tiết thực hành…"
                className="sm:col-span-5 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <button
                type="submit"
                className="sm:col-span-12 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-sky-600 text-white hover:opacity-90"
              >
                Lưu phản hồi thực tế
              </button>
            </form>

            {feedbackNotes.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">Chưa có ghi nhận phản hồi nào.</p>
            ) : (
              <div className="space-y-2 max-h-44 overflow-y-auto">
                {feedbackNotes.map((n) => (
                  <div key={n.id} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs">
                    <div className="flex justify-between text-[11px] text-slate-500 mb-0.5">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {n.author} ({n.role === 'teacher' ? 'Giáo viên' : 'Học sinh'})
                      </span>
                      <span>{new Date(n.createdAt).toLocaleDateString('vi-VN')}</span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300">{n.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const KpiCard: React.FC<{ label: string; value: string; sub: string }> = ({ label, value, sub }) => (
  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
    <div className="text-[11px] text-slate-500 dark:text-slate-400">{label}</div>
    <div className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-1">{value}</div>
    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{sub}</div>
  </div>
);
