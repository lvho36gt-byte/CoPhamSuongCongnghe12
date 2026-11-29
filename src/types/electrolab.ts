export type CompetencyKey = 'NTCN' | 'GTCN' | 'SDCN' | 'DGCN' | 'TKKT';

export interface CompetencyMeta {
  key: CompetencyKey;
  name: string;
  shortName: string;
  description: string;
}

export const COMPETENCIES: CompetencyMeta[] = [
  {
    key: 'NTCN',
    name: 'Nhận thức công nghệ',
    shortName: 'Nhận thức CN',
    description: 'Hiểu bản chất, nguyên lí hoạt động, cấu tạo hệ thống điện và mạch điện tử.',
  },
  {
    key: 'GTCN',
    name: 'Giao tiếp công nghệ',
    shortName: 'Giao tiếp CN',
    description: 'Đọc, lập sơ đồ nguyên lí, sơ đồ lắp đặt, kí hiệu linh kiện và bảng chân lí.',
  },
  {
    key: 'SDCN',
    name: 'Sử dụng công nghệ',
    shortName: 'Sử dụng CN',
    description: 'Vận hành, đo kiểm thông số, đọc mã linh kiện và thực hành an toàn điện.',
  },
  {
    key: 'DGCN',
    name: 'Đánh giá công nghệ',
    shortName: 'Đánh giá CN',
    description: 'Phân tích lỗi mạch, đánh giá hiệu suất, tiết kiệm điện và lựa chọn phương án.',
  },
  {
    key: 'TKKT',
    name: 'Thiết kế kĩ thuật',
    shortName: 'Thiết kế KT',
    description: 'Tính toán, lắp ráp mạch Op-Amp, mạch logic báo cháy và lập trình vi điều khiển.',
  },
];

export type LabModuleId =
  | 'workshop'
  | 'opamp'
  | 'logic'
  | 'mcu'
  | 'ac3phase'
  | 'components';

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  competency: CompetencyKey;
}

export interface LessonItem {
  id: number;
  chapterId: number;
  title: string;
  objectives: string[];
  keyFormulas: { label: string; formula: string; note: string }[];
  summary: string;
  competencies: CompetencyKey[];
  linkedLab: LabModuleId;
  linkedPresetId?: string;
  isPractice?: boolean;
  quiz: QuizQuestion[];
}

export interface ChapterItem {
  id: number;
  part: 1 | 2;
  partTitle: string;
  roman: string;
  title: string;
}

export type ComponentType =
  | 'DC_SOURCE'
  | 'GND'
  | 'RESISTOR'
  | 'LED'
  | 'DIODE'
  | 'SWITCH'
  | 'LAMP'
  | 'LDR'
  | 'CAPACITOR'
  | 'INDUCTOR'
  | 'AMMETER'
  | 'VOLTMETER';

export interface CircuitComponent {
  id: string;
  type: ComponentType;
  label: string;
  x: number;
  y: number;
  rotation: 0 | 90 | 180 | 270;
  value: number; // Volts for DC_SOURCE, Ohms for R/LAMP/LDR, uF for C, mH for L, Vf for LED/DIODE
  unit: string;
  closed?: boolean; // for SWITCH
  lux?: number; // for LDR (10..1000 lux)
  ratedPowerW?: number; // default 0.25W for Resistor
  ledColor?: 'red' | 'green' | 'amber' | 'blue';
}

export interface CircuitWire {
  id: string;
  fromCompId: string;
  fromPin: 0 | 1; // 0 = left/positive/anode, 1 = right/negative/cathode
  toCompId: string;
  toPin: 0 | 1;
}

export interface CircuitFault {
  id: string;
  severity: 'error' | 'warning' | 'info';
  code: string;
  title: string;
  detail: string;
  suggestion: string;
  componentIds: string[];
}

export interface ComponentTelemetry {
  componentId: string;
  vPin0: number;
  vPin1: number;
  voltageDrop: number;
  currentA: number;
  powerW: number;
  stateText: string;
  isActive: boolean;
  isOverloaded: boolean;
}

export interface CircuitSolveResult {
  converged: boolean;
  errorMessage?: string;
  nodeVoltages: Record<string, number>;
  telemetry: Record<string, ComponentTelemetry>;
  faults: CircuitFault[];
  totalPowerW: number;
  sourceCurrentA: number;
  timeConstantMs?: number;
}

export interface CircuitPreset {
  id: string;
  name: string;
  lessonRef: string;
  description: string;
  components: CircuitComponent[];
  wires: CircuitWire[];
}

export type SimulationTemplateType =
  | 'dc-circuit'
  | 'ac-3phase'
  | 'opamp'
  | 'logic-gate'
  | 'mcu-pwm';

export interface SimulationParamSpec {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
}

export interface SavedSimulation {
  id: string;
  title: string;
  lessonRef: string;
  templateType: SimulationTemplateType;
  objective: string;
  description: string;
  formulas: string[];
  guidedSteps: string[];
  parameters: SimulationParamSpec[];
  quizQuestion?: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  sourceType: 'prompt' | 'image' | 'pdf' | 'docx' | 'manual';
  sourceFileName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Classroom {
  id: string;
  name: string;
  schoolYear: string;
  teacherName: string;
  schoolName: string;
  createdAt: string;
}

export interface CompetencyScores {
  NTCN: number; // 0..10
  GTCN: number;
  SDCN: number;
  DGCN: number;
  TKKT: number;
}

export interface AssessmentRecord {
  id: string;
  studentId: string;
  lessonId: number;
  phase: 'pre' | 'post' | 'practice';
  activityTitle: string;
  score: number; // 0..10
  competencies: Partial<CompetencyScores>;
  notes: string;
  recordedAt: string;
}

export interface PersonalizedTask {
  id: string;
  studentId: string;
  title: string;
  targetCompetency: CompetencyKey;
  lessonId: number;
  instructions: string;
  completed: boolean;
  createdAt: string;
  source: 'rule' | 'ai';
}

export interface StudentRecord {
  id: string;
  classId: string;
  code: string;
  fullName: string;
  preTestScore: number | null;
  postTestScore: number | null;
  competencies: CompetencyScores;
  completedLessons: number[];
  notes: string;
  createdAt: string;
}

export type AiConnectionStatus = 'checking' | 'connected' | 'not_configured' | 'disconnected' | 'quota_exceeded';

export type TutorMode = 'explain' | 'guide' | 'debug' | 'challenge' | 'evaluate';

export interface SimTelemetrySnapshot {
  simId: number;
  simTitle: string;
  lessonRef: string;
  powerOn: boolean;
  components: string[];
  parameters: Record<string, string | number | boolean>;
  measurements: { label: string; value: string; unit?: string }[];
  faults: { severity: 'error' | 'warning' | 'info'; message: string }[];
  currentTask?: string;
}

export interface SimProgressRecord {
  simId: number;
  completed: boolean;
  completedTaskIds: string[];
  quizScore: number | null; // 0..10
  quizCorrect: number;
  quizTotal: number;
  trialsCount: number;
  faultsDetected: number;
  faultsFixed: number;
  timeSpentSec: number;
  favorite: boolean;
  lastVisitedAt: string;
}

export interface LabReportRecord {
  id: string;
  simId: number;
  simTitle: string;
  studentName: string;
  studentCode: string;
  className: string;
  objective: string;
  parametersSummary: string;
  measurementsSummary: string;
  studentObservation: string;
  conclusion: string;
  quizScore: number | null;
  teacherEvaluation?: string;
  createdAt: string;
}

export interface RubricEvaluation {
  id: string;
  studentName: string;
  className: string;
  scores: {
    NTCN: number; // 0..20
    GTCN: number; // 0..20
    SDCN: number; // 0..20
    DGCN: number; // 0..20
    TKKT: number; // 0..20
  };
  approved: boolean;
  teacherComment: string;
  updatedAt: string;
}

export interface AppStoreData {
  version: number;
  classrooms: Classroom[];
  students: StudentRecord[];
  assessments: AssessmentRecord[];
  tasks: PersonalizedTask[];
  savedSimulations: SavedSimulation[];
  savedCircuits: CircuitPreset[];
  activeClassId: string | null;
  activeStudentId: string | null;
  skknMeta: {
    title: string;
    author: string;
    unit: string;
    schoolYear: string;
    methodology: string;
  };
  simProgress?: Record<number, SimProgressRecord>;
  labReports?: LabReportRecord[];
  rubricEvaluations?: RubricEvaluation[];
  feedbackNotes?: { id: string; role: 'teacher' | 'student'; author: string; content: string; createdAt: string }[];
}
