import { AppStoreData, CompetencyKey, SavedSimulation, StudentRecord } from '../types/electrolab';

export const STORAGE_KEY = 'electrolab12_v2_store';
const LEGACY_KEYS = ['electrolab12_store', 'electrolab_data', 'electrolab12_ai_v1'];

export function createEmptyStore(): AppStoreData {
  return {
    version: 2,
    classrooms: [],
    students: [],
    assessments: [],
    tasks: [],
    savedSimulations: [],
    savedCircuits: [],
    activeClassId: null,
    activeStudentId: null,
    skknMeta: {
      title: 'Thiết kế và sử dụng ứng dụng mô phỏng tương tác tích hợp trí tuệ nhân tạo nhằm phát triển năng lực công nghệ cho học sinh lớp 12 trong dạy học Công nghệ Điện – Điện tử',
      author: 'Cô Phạm Thị Tuyết Sương',
      unit: 'Trường THPT Hoàng Diệu – Thành phố Đà Nẵng',
      schoolYear: '2025 - 2026',
      methodology: 'Thực nghiệm sư phạm đối chứng trước – sau tác động qua hệ thống bài thực hành SGK Công nghệ 12 (Kết nối tri thức với cuộc sống).',
    },
    simProgress: {},
    labReports: [],
    rubricEvaluations: [],
    feedbackNotes: [],
  };
}

export function loadStore(): AppStoreData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppStoreData>;
      return normalizeStore(parsed);
    }

    // Attempt non-destructive migration from legacy storage keys if present
    for (const legacyKey of LEGACY_KEYS) {
      const legacyRaw = window.localStorage.getItem(legacyKey);
      if (legacyRaw) {
        try {
          const parsed = JSON.parse(legacyRaw) as Partial<AppStoreData>;
          const migrated = normalizeStore(parsed);
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
          return migrated;
        } catch {
          // Ignore malformed legacy key
        }
      }
    }
  } catch (err) {
    console.warn('Could not read localStorage:', err);
  }
  return createEmptyStore();
}

export function saveStore(data: AppStoreData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.warn('Could not persist localStorage:', err);
  }
}

export function normalizeStore(raw: Partial<AppStoreData>): AppStoreData {
  const base = createEmptyStore();
  return {
    version: 2,
    classrooms: Array.isArray(raw.classrooms) ? raw.classrooms : base.classrooms,
    students: Array.isArray(raw.students) ? raw.students : base.students,
    assessments: Array.isArray(raw.assessments) ? raw.assessments : base.assessments,
    tasks: Array.isArray(raw.tasks) ? raw.tasks : base.tasks,
    savedSimulations: Array.isArray(raw.savedSimulations) ? raw.savedSimulations : base.savedSimulations,
    savedCircuits: Array.isArray(raw.savedCircuits) ? raw.savedCircuits : base.savedCircuits,
    activeClassId: typeof raw.activeClassId === 'string' ? raw.activeClassId : null,
    activeStudentId: typeof raw.activeStudentId === 'string' ? raw.activeStudentId : null,
    skknMeta: {
      ...base.skknMeta,
      ...(raw.skknMeta && typeof raw.skknMeta === 'object' ? raw.skknMeta : {}),
    },
    simProgress: raw.simProgress && typeof raw.simProgress === 'object' ? raw.simProgress : {},
    labReports: Array.isArray(raw.labReports) ? raw.labReports : [],
    rubricEvaluations: Array.isArray(raw.rubricEvaluations) ? raw.rubricEvaluations : [],
    feedbackNotes: Array.isArray(raw.feedbackNotes) ? raw.feedbackNotes : [],
  };
}

function mergeById<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of existing) map.set(item.id, item);
  for (const item of incoming) {
    if (item && typeof item.id === 'string') {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

export function mergeStores(current: AppStoreData, incomingRaw: Partial<AppStoreData>): AppStoreData {
  const incoming = normalizeStore(incomingRaw);
  return {
    version: 2,
    classrooms: mergeById(current.classrooms, incoming.classrooms),
    students: mergeById(current.students, incoming.students),
    assessments: mergeById(current.assessments, incoming.assessments),
    tasks: mergeById(current.tasks, incoming.tasks),
    savedSimulations: mergeById(current.savedSimulations, incoming.savedSimulations),
    savedCircuits: mergeById(current.savedCircuits, incoming.savedCircuits),
    activeClassId: current.activeClassId ?? incoming.activeClassId,
    activeStudentId: current.activeStudentId ?? incoming.activeStudentId,
    skknMeta: {
      ...current.skknMeta,
      ...(incoming.skknMeta.author ? { author: incoming.skknMeta.author } : {}),
      ...(incoming.skknMeta.unit ? { unit: incoming.skknMeta.unit } : {}),
      ...(incoming.skknMeta.title ? { title: incoming.skknMeta.title } : {}),
    },
    simProgress: {
      ...(current.simProgress ?? {}),
      ...(incoming.simProgress ?? {}),
    },
    labReports: mergeById(current.labReports ?? [], incoming.labReports ?? []),
    rubricEvaluations: mergeById(current.rubricEvaluations ?? [], incoming.rubricEvaluations ?? []),
    feedbackNotes: mergeById(current.feedbackNotes ?? [], incoming.feedbackNotes ?? []),
  };
}

export function getWeakestCompetency(student: StudentRecord): CompetencyKey {
  const keys: CompetencyKey[] = ['NTCN', 'GTCN', 'SDCN', 'DGCN', 'TKKT'];
  let weakest: CompetencyKey = 'NTCN';
  let minVal = Infinity;
  for (const k of keys) {
    const v = student.competencies[k] ?? 0;
    if (v < minVal) {
      minVal = v;
      weakest = k;
    }
  }
  return weakest;
}

export function computeStudentAverage(student: StudentRecord): number {
  const vals = [
    student.competencies.NTCN,
    student.competencies.GTCN,
    student.competencies.SDCN,
    student.competencies.DGCN,
    student.competencies.TKKT,
  ];
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

export function encodeSimulationForShare(sim: SavedSimulation): string {
  const json = JSON.stringify(sim);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeSimulationFromShare(encoded: string): SavedSimulation | null {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as SavedSimulation;
    if (parsed && typeof parsed.title === 'string' && typeof parsed.templateType === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}
