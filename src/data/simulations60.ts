import { CompetencyKey } from '../types/electrolab';

export const SGK_URL =
  'https://taphuan.nxbgd.vn/tap-huan/doc-sach/sgk-cong-nghe-12-cong-nghe-dien-dien-tu.4714925403#page=7';

export type SimGroupId = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type SimEngineType =
  | 'ohm_resistor'
  | 'ai_camera_game'
  | 'dc_parametric'
  | 'ac_power'
  | 'staircase_house'
  | 'household_safe'
  | 'analog_rectifier'
  | 'opamp_lab'
  | 'logic_lab'
  | 'pir_room'
  | 'traffic_light'
  | 'arduino_ide'
  | 'stem_smart';

export interface SimChallengeTask {
  id: string;
  level: 'Dễ' | 'Trung bình' | 'Nâng cao';
  title: string;
  instruction: string;
  hint: string;
  targetHint?: string;
}

export interface SimQuizItem {
  id: string;
  type: 'mcq' | 'tf' | 'numeric';
  question: string;
  options?: string[];
  correctIndex?: number;
  correctNumber?: number;
  tolerance?: number;
  unit?: string;
  explanation: string;
  competency: CompetencyKey;
}

export interface SimulationItem60 {
  id: number;
  groupId: SimGroupId;
  title: string;
  track: 'chinh_khoa' | 'mo_rong_stem';
  sgkRef: string;
  needsTeacherVerify?: boolean;
  difficulty: 'Cơ bản' | 'Trung bình' | 'Nâng cao';
  durationMin: number;
  engineType: SimEngineType;
  engineVariant: string;
  safetyNotice?: string;
  componentsUsed: string[];
  objectives: string[];
  keyKnowledge: string[];
  formulas: { label: string; expr: string; note: string }[];
  realApplications: string[];
  challenges: SimChallengeTask[];
  quiz: SimQuizItem[];
  exportTemplateType?: 'dc-circuit' | 'ac-3phase' | 'opamp' | 'logic-gate' | 'mcu-pwm';
}

export interface SimGroupMeta {
  id: SimGroupId;
  title: string;
  shortTitle: string;
  range: string;
  accentHex: string;
}

export const SIM_GROUPS: SimGroupMeta[] = [
  { id: 1, title: 'Nhóm 1. Điện tử cơ bản', shortTitle: 'Điện tử cơ bản', range: 'Bài 1 – 12', accentHex: '#38bdf8' },
  { id: 2, title: 'Nhóm 2. Công nghệ điện', shortTitle: 'Công nghệ điện', range: 'Bài 13 – 20', accentHex: '#f59e0b' },
  { id: 3, title: 'Nhóm 3. Mạch điện dân dụng', shortTitle: 'Mạch dân dụng', range: 'Bài 21 – 28', accentHex: '#fb923c' },
  { id: 4, title: 'Nhóm 4. Op-Amp & Mạch tương tự', shortTitle: 'Op-Amp & Tương tự', range: 'Bài 29 – 36', accentHex: '#a78bfa' },
  { id: 5, title: 'Nhóm 5. Điện tử số & Cổng logic', shortTitle: 'Điện tử số', range: 'Bài 37 – 45', accentHex: '#34d399' },
  { id: 6, title: 'Nhóm 6. Lập trình Arduino & Vi điều khiển', shortTitle: 'Arduino & VĐK', range: 'Bài 46 – 55', accentHex: '#22d3ee' },
  { id: 7, title: 'Nhóm 7. Dự án STEM điện tử thông minh', shortTitle: 'Dự án STEM', range: 'Bài 56 – 60', accentHex: '#f472b6' },
];

interface RawSimDef {
  id: number;
  groupId: SimGroupId;
  title: string;
  track: 'chinh_khoa' | 'mo_rong_stem';
  sgkRef: string;
  needsTeacherVerify?: boolean;
  difficulty: 'Cơ bản' | 'Trung bình' | 'Nâng cao';
  durationMin: number;
  engineType: SimEngineType;
  engineVariant: string;
  safetyNotice?: string;
  componentsUsed: string[];
  objectives: string[];
  keyKnowledge: string[];
  formulas: { label: string; expr: string; note: string }[];
  realApplications: string[];
  challenges?: SimChallengeTask[];
  quiz?: SimQuizItem[];
  exportTemplateType?: 'dc-circuit' | 'ac-3phase' | 'opamp' | 'logic-gate' | 'mcu-pwm';
}

const HOUSEHOLD_SAFETY =
  'Lưu ý an toàn: Mô phỏng điện dân dụng chỉ phục vụ học tập trực quan trên mô hình ảo, tuyệt đối không hướng dẫn học sinh tự đấu nối trực tiếp vào điện lưới 220V thực tế.';

function buildDefaultChallenges(def: RawSimDef): SimChallengeTask[] {
  if (def.challenges && def.challenges.length >= 3) return def.challenges;
  return [
    {
      id: `ch_${def.id}_1`,
      level: 'Dễ',
      title: 'Khởi động và quan sát số đo chuẩn',
      instruction: `Bật nguồn mô phỏng "${def.title}", giữ thông số mặc định và ghi nhận điện áp, dòng điện, công suất hoặc trạng thái ngõ ra.`,
      hint: 'Nhấn nút Bật nguồn trên thanh điều khiển phía trên mô phỏng rồi quan sát đồng hồ đo.',
    },
    {
      id: `ch_${def.id}_2`,
      level: 'Trung bình',
      title: 'Khảo sát sự biến thiên khi thay đổi thông số',
      instruction: `Thay đổi ít nhất hai thông số điều khiển trong bài "${def.title}" và đối chiếu kết quả đo thực tế với công thức ${def.formulas[0]?.expr ?? 'trong lí thuyết'}.`,
      hint: 'Kéo thanh trượt từ từ và quan sát đồ thị tín hiệu thay đổi theo thời gian thực.',
    },
    {
      id: `ch_${def.id}_3`,
      level: 'Nâng cao',
      title: 'Phát hiện giới hạn an toàn & tối ưu phương án',
      instruction: `Thử đẩy thông số tới vùng biên để kiểm tra cảnh báo kĩ thuật của bộ giải, sau đó điều chỉnh lại về trạng thái vận hành tối ưu và hỏi ELECTRO AI đánh giá.`,
      hint: 'Nhấn nút Kiểm tra mạch hoặc mở Gia sư AI (chế độ Đánh giá) để kiểm chứng giải pháp.',
    },
  ];
}

function buildDefaultQuiz(def: RawSimDef): SimQuizItem[] {
  if (def.quiz && def.quiz.length >= 5) return def.quiz;
  const f0 = def.formulas[0];
  const comp0 = def.componentsUsed[0] ?? 'Linh kiện chính';
  const app0 = def.realApplications[0] ?? 'hệ thống điện – điện tử thực tế';
  const k0 = def.keyKnowledge[0] ?? def.title;

  const base: SimQuizItem[] = [
    {
      id: `q_${def.id}_1`,
      type: 'mcq',
      question: `Trọng tâm kĩ thuật nào sau đây đúng với nội dung "${def.title}"?`,
      options: [
        k0,
        'Mạch điện chỉ hoạt động khi không có nguồn cấp.',
        'Các thông số linh kiện không ảnh hưởng đến dòng điện hay ngõ ra.',
        'Có thể bỏ qua quy tắc an toàn và cực tính khi lắp ráp.',
      ],
      correctIndex: 0,
      explanation: `Trọng tâm của bài "${def.title}": ${k0}`,
      competency: 'NTCN',
    },
    {
      id: `q_${def.id}_2`,
      type: 'mcq',
      question: `Biểu thức hoặc quy ước nào gắn trực tiếp với mô phỏng "${def.title}"?`,
      options: [
        f0 ? `${f0.label}: ${f0.expr}` : 'Định luật Ohm: I = U / R',
        'R_tđ = U · I · t',
        'P = R / U²',
        'f = U · I',
      ],
      correctIndex: 0,
      explanation: f0 ? `${f0.label} được xác định theo ${f0.expr} (${f0.note}).` : 'Định luật Ohm I = U / R là cơ sở tính toán mạch điện.',
      competency: 'GTCN',
    },
    {
      id: `q_${def.id}_3`,
      type: 'tf',
      question: `Đúng hay Sai: Khi tắt nguồn trong mô phỏng "${def.title}", dòng điện qua tải bằng 0 (hoặc trạng thái hoạt động ngừng cấp năng lượng).`,
      options: ['Đúng', 'Sai'],
      correctIndex: 0,
      explanation: 'Khi nguồn bị ngắt, không còn hiệu điện thế cấp cho mạch nên dòng điện vận hành bằng 0.',
      competency: 'SDCN',
    },
    {
      id: `q_${def.id}_4`,
      type: 'mcq',
      question: `Linh kiện/phần tử "${comp0}" giữ vai trò thiết yếu trong ứng dụng thực tiễn nào sau đây?`,
      options: [
        app0,
        'Thay thế hoàn toàn dây nối đất bảo vệ.',
        'Tự sinh năng lượng vĩnh cửu không cần nguồn.',
        'Không có ứng dụng trong công nghiệp và đời sống.',
      ],
      correctIndex: 0,
      explanation: `Ứng dụng tiêu biểu của bài học là: ${app0}.`,
      competency: 'DGCN',
    },
    {
      id: `q_${def.id}_5`,
      type: 'mcq',
      question: `Khi mô phỏng báo cảnh báo quá ngưỡng hoặc mạch không chạy đúng kì vọng trong "${def.title}", bước xử lí kĩ thuật đúng nhất là gì?`,
      options: [
        'Kiểm tra trạng thái nguồn, kết nối, cực tính linh kiện và tính lại thông số theo công thức.',
        'Tăng điện áp nguồn lên mức tối đa để ép mạch chạy.',
        'Bỏ qua cảnh báo lỗi và ghi số liệu ước lượng.',
        'Tháo toàn bộ linh kiện đo kiểm ra khỏi mạch.',
      ],
      correctIndex: 0,
      explanation: 'Quy trình kĩ thuật chuẩn luôn bắt đầu từ kiểm tra nguồn, kết nối, cực tính và đối chiếu công thức tính toán.',
      competency: 'TKKT',
    },
  ];
  return def.quiz ? [...def.quiz, ...base.slice(def.quiz.length)] : base;
}

const RAW_SIMS: RawSimDef[] = [
  // ================= NHÓM 1: ĐIỆN TỬ CƠ BẢN (1–12) =================
  {
    id: 1,
    groupId: 1,
    title: 'Định luật Ohm và vòng màu điện trở',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 15: Điện trở, tụ điện, cuộn cảm',
    difficulty: 'Cơ bản',
    durationMin: 20,
    engineType: 'ohm_resistor',
    engineVariant: 'ohm_4_5_band',
    exportTemplateType: 'dc-circuit',
    componentsUsed: ['Nguồn DC điều chỉnh', 'Điện trở 4/5 vòng màu', 'Công tắc K', 'Ampe kế (mA)', 'Vôn kế (V)'],
    objectives: [
      'Thiết lập mạch điện cơ bản và kiểm chứng định luật Ohm I = U/R và công suất P = U·I.',
      'Vẽ và đọc đặc tuyến tuyến tính quan hệ giữa điện áp U và dòng điện I.',
      'Đọc chính xác giá trị điện trở 4 vòng màu, 5 vòng màu theo tiêu chuẩn IEC 60062.',
    ],
    keyKnowledge: [
      'Cường độ dòng điện chạy qua điện trở tỉ lệ thuận với điện áp hai đầu và tỉ lệ nghịch với điện trở: I = U / R.',
      'Công suất tỏa nhiệt trên điện trở P = U · I = I² · R; cần chọn công suất định mức (0.25W, 0.5W, 1W) lớn hơn P thực tế.',
      'Quy ước vòng màu điện trở 4 vòng: 2 chữ số có nghĩa, 1 hệ số nhân 10^n và 1 vòng sai số.',
    ],
    formulas: [
      { label: 'Định luật Ohm', expr: 'I = U / R', note: 'U (V), R (Ω), I (A)' },
      { label: 'Công suất tỏa nhiệt', expr: 'P = U × I = I² × R', note: 'Đơn vị W (hoặc mW)' },
      { label: 'Điện trở 4 vòng màu', expr: 'R = (10·a + b) × 10^c ± d%', note: 'Chuẩn IEC 60062' },
    ],
    realApplications: [
      'Tính chọn điện trở hạn dòng bảo vệ LED và mạch phân áp cảm biến.',
      'Đọc nhanh trị số linh kiện khi lắp ráp, sửa chữa bo mạch điện tử.',
    ],
    challenges: [
      {
        id: 'ch_1_1',
        level: 'Dễ',
        title: 'Tạo dòng điện 20 mA từ nguồn 9 V',
        instruction: 'Bật công tắc K, đặt điện áp nguồn U = 9 V và điều chỉnh giá trị điện trở R để dòng điện đo được đạt khoảng 20 mA (sai số ±1 mA).',
        hint: 'Áp dụng R = U / I = 9 / 0.02 = 450 Ω (gần nhất giá trị 450 Ω hoặc 470 Ω).',
      },
      {
        id: 'ch_1_2',
        level: 'Trung bình',
        title: 'Phát hiện quá công suất điện trở 0.25 W',
        instruction: 'Giữ R = 100 Ω, tăng dần điện áp U cho tới khi công suất P vượt ngưỡng 0.25 W (250 mW) để quan sát cảnh báo quá nhiệt, sau đó giảm U về vùng an toàn.',
        hint: 'P = U² / R > 0.25 W khi U > √(0.25 × 100) = 5 V.',
      },
      {
        id: 'ch_1_3',
        level: 'Nâng cao',
        title: 'Chinh phục trò chơi "Thử thách đọc điện trở"',
        instruction: 'Chuyển sang bộ đọc vòng màu và hoàn thành đúng ít nhất 3 câu liên tiếp trong trò chơi đọc vòng màu 4–5 vòng.',
        hint: 'Ghi nhớ thứ tự màu 0–9: Đen(0), Nâu(1), Đỏ(2), Cam(3), Vàng(4), Lục(5), Lam(6), Tím(7), Xám(8), Trắng(9).',
      },
    ],
    quiz: [
      {
        id: 'q_1_1',
        type: 'numeric',
        question: 'Cho nguồn DC U = 12 V mắc qua điện trở R = 600 Ω (công tắc đóng). Cường độ dòng điện I bằng bao nhiêu mA?',
        correctNumber: 20,
        tolerance: 0.5,
        unit: 'mA',
        explanation: 'I = U / R = 12 / 600 = 0.02 A = 20 mA.',
        competency: 'NTCN',
      },
      {
        id: 'q_1_2',
        type: 'mcq',
        question: 'Điện trở 4 vòng màu: Đỏ – Tím – Cam – Nhũ vàng có trị số là bao nhiêu?',
        options: ['27 kΩ ± 5%', '2,7 kΩ ± 5%', '270 Ω ± 10%', '270 kΩ ± 5%'],
        correctIndex: 0,
        explanation: 'Đỏ = 2, Tím = 7, Cam = ×10³ (1000), Nhũ vàng = ±5% → 27 × 1000 = 27 000 Ω = 27 kΩ ± 5%.',
        competency: 'GTCN',
      },
      {
        id: 'q_1_3',
        type: 'numeric',
        question: 'Với U = 5 V và R = 250 Ω, công suất tiêu thụ trên điện trở bằng bao nhiêu mW?',
        correctNumber: 100,
        tolerance: 2,
        unit: 'mW',
        explanation: 'I = 5 / 250 = 0.02 A; P = U × I = 5 × 0.02 = 0.1 W = 100 mW.',
        competency: 'SDCN',
      },
      {
        id: 'q_1_4',
        type: 'tf',
        question: 'Đúng hay Sai: Khi tăng điện trở R lên 2 lần và giữ nguyên điện áp nguồn U thì dòng điện I tăng lên 2 lần.',
        options: ['Đúng', 'Sai'],
        correctIndex: 1,
        explanation: 'Sai. Theo định luật Ohm I = U / R, khi R tăng 2 lần (U không đổi) thì dòng điện I giảm đi 2 lần.',
        competency: 'DGCN',
      },
      {
        id: 'q_1_5',
        type: 'mcq',
        question: 'Một điện trở 0,25 W đang tiêu thụ công suất thực tế 0,42 W. Giải pháp kĩ thuật an toàn nào sau đây là hợp lí?',
        options: [
          'Thay bằng điện trở công suất định mức lớn hơn (0,5 W hoặc 1 W) hoặc tăng giá trị R.',
          'Giữ nguyên và bọc băng keo cách điện quanh điện trở.',
          'Mắc thêm một công tắc song song với điện trở.',
          'Tăng thêm điện áp nguồn để dòng ổn định hơn.',
        ],
        correctIndex: 0,
        explanation: 'Công suất tỏa nhiệt vượt định mức sẽ làm cháy điện trở; cần tăng công suất định mức hoặc giảm dòng qua nó.',
        competency: 'TKKT',
      },
    ],
  },
  {
    id: 2,
    groupId: 1,
    title: 'Điện trở – AI Camera và trò chơi nhận diện',
    track: 'mo_rong_stem',
    sgkRef: 'SGK Công nghệ 12 – Bài 15 & Bài 16 (Mở rộng STEM tích hợp AI thị giác)',
    difficulty: 'Cơ bản',
    durationMin: 20,
    engineType: 'ai_camera_game',
    engineVariant: 'camera_resistor_game',
    componentsUsed: ['Camera thiết bị (khi cấp quyền)', 'Ảnh linh kiện thực tế', 'Gemini Vision AI', 'Bộ xác nhận vòng màu IEC'],
    objectives: [
      'Sử dụng AI Camera hoặc ảnh tải lên để nhận diện 10 nhóm linh kiện điện tử phổ biến.',
      'Kiểm chứng và tự hiệu chỉnh vòng màu điện trở do AI đề xuất trước khi tính giá trị.',
      'Rèn luyện kĩ năng phân biệt hình dạng, kí hiệu và công dụng linh kiện qua trò chơi tính điểm.',
    ],
    keyKnowledge: [
      'AI thị giác phân tích hình dạng vỏ, chân cắm, kí hiệu in trên thân hoặc vòng màu để gợi ý tên linh kiện.',
      'Trong thực hành kĩ thuật, luôn kiểm chứng kết quả AI gợi ý bằng mắt thường hoặc đồng hồ vạn năng.',
      'Camera chỉ bật khi người dùng chủ động cấp quyền và ảnh chỉ dùng để phân tích nhận diện.',
    ],
    formulas: [
      { label: 'Kiểm chứng điện trở 4 vòng', expr: 'R = (10·v1 + v2) × 10^v3', note: 'Xác nhận màu trước khi tính' },
      { label: 'Kiểm chứng điện trở 5 vòng', expr: 'R = (100·v1 + 10·v2 + v3) × 10^v4', note: 'Độ chính xác cao (±1%)' },
    ],
    realApplications: [
      'Phân loại linh kiện thực hành trên bàn thí nghiệm trường THPT.',
      'Ứng dụng thị giác máy tính trong dây chuyền kiểm tra bo mạch AOI công nghiệp.',
    ],
  },
  {
    id: 3,
    groupId: 1,
    title: 'Điện trở mắc nối tiếp',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Ôn tập & Bài 15: Linh kiện điện tử thụ động',
    difficulty: 'Cơ bản',
    durationMin: 15,
    engineType: 'dc_parametric',
    engineVariant: 'series_resistors',
    exportTemplateType: 'dc-circuit',
    componentsUsed: ['Nguồn DC', 'Điện trở R1', 'Điện trở R2', 'Ampe kế', '2 Vôn kế'],
    objectives: [
      'Khảo sát định luật phân áp trên mạch hai điện trở mắc nối tiếp.',
      'Kiểm chứng dòng điện bằng nhau tại mọi điểm và U = U1 + U2.',
    ],
    keyKnowledge: [
      'Hai điện trở mắc nối tiếp có điện trở tương đương R_tđ = R1 + R2.',
      'Cường độ dòng điện qua các điện trở là như nhau: I = I1 = I2 = U / (R1 + R2).',
      'Điện áp rơi trên mỗi điện trở tỉ lệ thuận với trị số của nó: U1/U2 = R1/R2.',
    ],
    formulas: [
      { label: 'Điện trở tương đương', expr: 'R_tđ = R1 + R2', note: 'Mắc nối tiếp' },
      { label: 'Cầu phân áp', expr: 'U2 = U × R2 / (R1 + R2)', note: 'Ứng dụng đọc cảm biến' },
    ],
    realApplications: ['Mạch cầu phân áp cho cảm biến quang trở LDR và nhiệt điện trở NTC.', 'Mạch hạn dòng bảo vệ LED.'],
  },
  {
    id: 4,
    groupId: 1,
    title: 'Điện trở mắc song song',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 15: Linh kiện điện tử thụ động',
    difficulty: 'Cơ bản',
    durationMin: 15,
    engineType: 'dc_parametric',
    engineVariant: 'parallel_resistors',
    exportTemplateType: 'dc-circuit',
    componentsUsed: ['Nguồn DC', 'Điện trở R1', 'Điện trở R2', 'Ampe kế mạch chính & nhánh'],
    objectives: [
      'Kiểm chứng công thức 1/R_tđ = 1/R1 + 1/R2 và định luật chia dòng I = I1 + I2.',
      'Nhận xét R_tđ luôn nhỏ hơn điện trở nhánh nhỏ nhất.',
    ],
    keyKnowledge: [
      'Các nhánh mắc song song chịu cùng một điện áp U = U1 = U2.',
      'Điện trở tương đương R_tđ = (R1 · R2) / (R1 + R2) luôn nhỏ hơn min(R1, R2).',
    ],
    formulas: [
      { label: 'Điện trở tương đương', expr: 'R_tđ = (R1 · R2) / (R1 + R2)', note: 'Hai nhánh song song' },
      { label: 'Định luật nút Kirchhoff', expr: 'I = I1 + I2', note: 'Tổng dòng nhánh bằng dòng chính' },
    ],
    realApplications: ['Mắc nhiều tải chiếu sáng song song để mỗi đèn nhận đủ điện áp định mức.', 'Tăng khả năng chịu dòng công suất của cụm điện trở.'],
  },
  {
    id: 5,
    groupId: 1,
    title: 'Biến trở điều chỉnh dòng điện',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 15: Điện trở, tụ điện, cuộn cảm',
    difficulty: 'Cơ bản',
    durationMin: 15,
    engineType: 'dc_parametric',
    engineVariant: 'potentiometer',
    exportTemplateType: 'dc-circuit',
    componentsUsed: ['Nguồn DC', 'Biến trở xoay 10 kΩ', 'Điện trở bảo vệ', 'Tải LED/Đèn', 'Vôn kế'],
    objectives: [
      'Hiểu nguyên lí con chạy chia điện trở biến trở thành hai đoạn R_a và R_b.',
      'Điều chỉnh liên tục điện áp ra và cường độ dòng điện qua tải.',
    ],
    keyKnowledge: [
      'Biến trở là điện trở có giá trị thay đổi được nhờ con chạy cơ học.',
      'Dùng làm chiết áp phân áp tạo điện áp chuẩn (0 → U_nguồn) đưa vào chân ADC vi điều khiển.',
    ],
    formulas: [
      { label: 'Điện áp chân giữa', expr: 'U_out = U × α', note: 'α ∈ [0, 1] là vị trí con chạy' },
      { label: 'Dòng qua tải nối tiếp', expr: 'I = U / (R_bảo_vệ + α·R_max)', note: 'Tránh ngắn mạch khi α = 0' },
    ],
    realApplications: ['Núm chỉnh âm lượng ampli, chỉnh độ sáng đèn bàn, hiệu chuẩn ngưỡng cảm biến.'],
  },
  {
    id: 6,
    groupId: 1,
    title: 'Tụ điện nạp và phóng điện',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 15: Điện trở, tụ điện, cuộn cảm',
    difficulty: 'Trung bình',
    durationMin: 20,
    engineType: 'dc_parametric',
    engineVariant: 'rc_transient',
    componentsUsed: ['Nguồn DC', 'Điện trở R', 'Tụ điện C (µF)', 'Công tắc chuyển nạp/phóng', 'Dao động kí'],
    objectives: [
      'Quan sát đường cong hàm mũ quá trình nạp và phóng điện của tụ điện qua điện trở.',
      'Tính hằng số thời gian τ = R · C và ý nghĩa sau 5τ tụ nạp/phóng gần hoàn toàn (~99.3%).',
    ],
    keyKnowledge: [
      'Tụ điện tích trữ năng lượng dưới dạng điện trường và ngăn dòng một chiều ổn định.',
      'Khi nạp: u_C(t) = U(1 − e^(−t/RC)). Khi phóng: u_C(t) = U·e^(−t/RC).',
    ],
    formulas: [
      { label: 'Hằng số thời gian', expr: 'τ = R × C', note: 'R (Ω), C (F) → τ (giây)' },
      { label: 'Nạp tụ', expr: 'u_C(t) = U · (1 − e^(−t/τ))', note: 'Tại t = τ, u_C ≈ 63.2% U' },
    ],
    realApplications: ['Mạch lọc phẳng nguồn DC, mạch định thời NE555, chống dội phím bấm.'],
  },
  {
    id: 7,
    groupId: 1,
    title: 'Cuộn cảm và hiện tượng tự cảm',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 15: Điện trở, tụ điện, cuộn cảm',
    difficulty: 'Trung bình',
    durationMin: 20,
    engineType: 'dc_parametric',
    engineVariant: 'rl_inductor',
    componentsUsed: ['Nguồn DC/AC', 'Cuộn cảm L (mH)', 'Điện trở R', 'Dao động kí'],
    objectives: [
      'Quan sát đặc tính cản trở sự biến thiên đột ngột của dòng điện qua cuộn cảm.',
      'Tính cảm kháng X_L = 2πfL khi tần số thay đổi.',
    ],
    keyKnowledge: [
      'Cuộn cảm tích trữ năng lượng dưới dạng từ trường; cho dòng DC đi qua dễ dàng nhưng cản dòng AC tần số cao.',
      'Hằng số thời gian mạch RL là τ = L / R; dòng tăng dần theo I(t) = (U/R)(1 − e^(−t/τ)).',
    ],
    formulas: [
      { label: 'Cảm kháng', expr: 'X_L = 2π · f · L', note: 'f (Hz), L (H) → X_L (Ω)' },
      { label: 'Hằng số thời gian RL', expr: 'τ = L / R', note: 'Đặc trưng tốc độ tăng dòng' },
    ],
    realApplications: ['Bộ lọc nhiễu cao tần, nguồn xung Buck/Boost, cuộn hút rơ-le điện từ.'],
  },
  {
    id: 8,
    groupId: 1,
    title: 'Diode phân cực thuận và ngược',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 16: Diode, Transistor và Mạch tích hợp IC',
    difficulty: 'Cơ bản',
    durationMin: 15,
    engineType: 'dc_parametric',
    engineVariant: 'diode_bias',
    componentsUsed: ['Nguồn DC', 'Diode Silic 1N4007 (Uf ≈ 0.7V)', 'Điện trở hạn dòng', 'Chuyển cực tính'],
    objectives: [
      'Phân biệt trạng thái phân cực thuận (Anode > Cathode ≥ 0.7V) và phân cực ngược.',
      'Quan sát đặc tuyến V–A phi tuyến của diode bán dẫn.',
    ],
    keyKnowledge: [
      'Diode chỉ cho dòng điện đi qua theo một chiều từ Anode (A) sang Cathode (K) khi U_AK ≥ U_f (~0.7V với Si).',
      'Khi phân cực ngược, diode khóa (dòng rò gần bằng 0) cho đến khi đạt điện áp đánh thủng.',
    ],
    formulas: [
      { label: 'Dòng phân cực thuận', expr: 'I = (U − U_f) / R', note: 'Khi U > U_f ≈ 0.7 V' },
      { label: 'Phân cực ngược', expr: 'I ≈ 0 A', note: 'Diode ở trạng thái khóa' },
    ],
    realApplications: ['Mạch chỉnh lưu AC → DC, bảo vệ ngược cực nguồn, diode dập xung ngược cho cuộn dây rơ-le.'],
  },
  {
    id: 9,
    groupId: 1,
    title: 'LED và điện trở hạn dòng',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 16: Diode, Transistor và Mạch tích hợp IC',
    difficulty: 'Cơ bản',
    durationMin: 15,
    engineType: 'dc_parametric',
    engineVariant: 'led_resistor',
    exportTemplateType: 'dc-circuit',
    componentsUsed: ['Nguồn DC', 'LED (Đỏ/Lục/Lam/Vàng)', 'Điện trở hạn dòng R', 'Ampe kế'],
    objectives: [
      'Tính chọn điện trở hạn dòng R = (U_nguồn − U_f) / I_LED để LED sáng bền (~10–20 mA).',
      'Phát hiện lỗi ngược cực LED hoặc quá dòng (>25 mA) gây hỏng LED.',
    ],
    keyKnowledge: [
      'LED là diode phát quang, điện áp thuận U_f phụ thuộc màu sắc (Đỏ ~2.0V, Lục ~2.2V, Lam/Trắng ~3.0V).',
      'Luôn phải mắc nối tiếp điện trở hạn dòng để tránh cháy LED.',
    ],
    formulas: [
      { label: 'Điện trở hạn dòng', expr: 'R = (U_nguồn − U_f) / I_LED', note: 'Chọn I_LED = 15–20 mA' },
      { label: 'Công suất trên R', expr: 'P_R = I_LED² × R', note: 'Chọn R 0.25W thông dụng' },
    ],
    realApplications: ['Đèn báo trạng thái thiết bị điện tử, màn hình LED quảng cáo, đèn chiếu sáng tiết kiệm điện.'],
  },
  {
    id: 10,
    groupId: 1,
    title: 'Transistor hoạt động như công tắc',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 16: Diode, Transistor và Mạch tích hợp IC',
    difficulty: 'Trung bình',
    durationMin: 20,
    engineType: 'dc_parametric',
    engineVariant: 'transistor_switch',
    componentsUsed: ['Transistor NPN (C1815/2N2222)', 'Điện trở cực gốc Rb', 'Tải LED/Rơ-le', 'Nguồn Vcc & tín hiệu điều khiển'],
    objectives: [
      'Phân biệt 3 vùng làm việc: Ngắt (Cut-off), Khuếch đại (Active) và Bão hòa (Saturation).',
      'Dùng dòng cực gốc I_B rất nhỏ để đóng/ngắt dòng tải I_C lớn hơn nhiều lần.',
    ],
    keyKnowledge: [
      'Khi U_BE < 0.7V, I_B = 0 → Transistor khóa (công tắc mở), I_C = 0.',
      'Khi I_B đủ lớn sao cho β·I_B ≥ I_C_sat, transistor dẫn bão hòa (U_CE ≈ 0.2V) như công tắc đóng.',
    ],
    formulas: [
      { label: 'Dòng cực gốc', expr: 'I_B = (U_in − 0.7) / R_B', note: 'Khi U_in > 0.7V' },
      { label: 'Hệ số khuếch đại', expr: 'I_C = min(β · I_B, (V_CC − 0.2) / R_C)', note: 'β ≈ 100 – 200' },
    ],
    realApplications: ['Mạch kích rơ-le từ chân vi điều khiển Arduino, mạch điều khiển động cơ DC, công tắc cảm ứng.'],
  },
  {
    id: 11,
    groupId: 1,
    title: 'Nhận diện linh kiện điện tử',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 15 & Bài 16',
    difficulty: 'Cơ bản',
    durationMin: 15,
    engineType: 'ai_camera_game',
    engineVariant: 'component_quiz_focus',
    componentsUsed: ['Kho linh kiện chuẩn SGK 12', 'Kí hiệu sơ đồ nguyên lí', 'AI Camera kiểm tra'],
    objectives: [
      'Nhận dạng chính xác hình dạng, kí hiệu sơ đồ và cực tính của 10 linh kiện cơ bản.',
      'Phân biệt linh kiện thụ động (R, C, L) và linh kiện tích cực bán dẫn (Diode, LED, Transistor, IC).',
    ],
    keyKnowledge: [
      'Linh kiện thụ động không tự khuếch đại tín hiệu: Điện trở, tụ điện, cuộn cảm.',
      'Linh kiện bán dẫn tích cực có cực tính rõ ràng (A-K, B-C-E, chân 1 IC), mắc ngược dễ hư hỏng.',
    ],
    formulas: [
      { label: 'Mã tụ gốm 3 số', expr: 'C(pF) = ab × 10^c', note: 'Ví dụ: 104 = 10 × 10⁴ pF = 100 nF' },
    ],
    realApplications: ['Kiểm tra linh kiện đầu vào trước khi hàn mạch và bảo trì thiết bị điện tử.'],
  },
  {
    id: 12,
    groupId: 1,
    title: 'Đồng hồ vạn năng ảo',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Thực hành đo kiểm linh kiện & mạch điện',
    difficulty: 'Cơ bản',
    durationMin: 20,
    engineType: 'dc_parametric',
    engineVariant: 'virtual_multimeter',
    componentsUsed: ['Đồng hồ vạn năng số DMM (DCV, Ω, mA, Thông mạch)', 'Que đo đỏ/đen', 'Mạch mẫu đo kiểm'],
    objectives: [
      'Chọn đúng thang đo điện áp (song song), dòng điện (nối tiếp) và điện trở (khi đã ngắt nguồn).',
      'Tránh sai lầm nguy hiểm khi đo điện trở lúc mạch còn cấp nguồn hoặc đo dòng mắc song song.',
    ],
    keyKnowledge: [
      'Đo điện áp V: đặt thang DCV/ACV và chạm hai que song song với hai điểm cần đo.',
      'Đo điện trở Ω hoặc thông mạch: BẮT BUỘC tắt nguồn trước khi đo để tránh sai số và hỏng đồng hồ.',
    ],
    formulas: [
      { label: 'Nguyên tắc đo Vôn kế', expr: 'R_V → ∞ (mắc song song)', note: 'Không làm sụt áp mạch đo' },
      { label: 'Nguyên tắc đo Ampe kế', expr: 'R_A → 0 (mắc nối tiếp)', note: 'Không bao giờ mắc song song nguồn' },
    ],
    realApplications: ['Kiểm tra đứt dây, đo điện áp pin/nguồn, chẩn đoán hỏng hóc bo mạch.'],
  },

  // ================= NHÓM 2: CÔNG NGHỆ ĐIỆN (13–20) =================
  {
    id: 13,
    groupId: 2,
    title: 'Mạch điện xoay chiều một pha',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Phần I: Công nghệ điện',
    difficulty: 'Cơ bản',
    durationMin: 15,
    engineType: 'ac_power',
    engineVariant: 'ac_1phase',
    componentsUsed: ['Nguồn AC 220V/50Hz', 'Tải R-L (cosφ)', 'Dao động kí điện áp & dòng điện'],
    objectives: [
      'Phân biệt giá trị hiệu dụng U, giá trị cực đại U_0 = U√2, tần số f và góc lệch pha φ.',
      'Tính công suất tác dụng P = U·I·cosφ và công suất biểu kiến S = U·I.',
    ],
    keyKnowledge: [
      'Điện lưới dân dụng Việt Nam là dòng xoay chiều một pha 220 V hiệu dụng, tần số 50 Hz (chu kì T = 20 ms).',
      'Hệ số công suất cosφ càng gần 1 thì hiệu quả sử dụng điện càng cao.',
    ],
    formulas: [
      { label: 'Biên độ cực đại', expr: 'U_0 = U × √2', note: '220V hiệu dụng → U_0 ≈ 311V' },
      { label: 'Công suất tác dụng', expr: 'P = U × I × cosφ', note: 'Đơn vị W' },
    ],
    realApplications: ['Thiết kế lưới điện sinh hoạt và tính chọn thiết bị điện gia đình.'],
  },
  {
    id: 14,
    groupId: 2,
    title: 'Dạng sóng điện xoay chiều ba pha',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 3: Mạch điện xoay chiều ba pha',
    difficulty: 'Cơ bản',
    durationMin: 20,
    engineType: 'ac_power',
    engineVariant: 'ac_3phase_wave',
    exportTemplateType: 'ac-3phase',
    componentsUsed: ['Nguồn 3 pha A-B-C', 'Dao động kí 3 kênh', 'Bộ điều chỉnh tần số & biên độ'],
    objectives: [
      'Quan sát ba sức điện động hình sin cùng biên độ, cùng tần số và lệch pha nhau từng đôi một góc 120° (2π/3).',
      'Kiểm chứng tổng tức thời ba pha đối xứng tại mọi thời điểm: u_A + u_B + u_C = 0.',
    ],
    keyKnowledge: [
      'Hệ thống 3 pha gồm 3 pha A, B, C lệch pha nhau 120°.',
      'Tại mọi thời điểm t, tổng đại số của 3 điện áp pha đối xứng luôn triệt tiêu bằng 0.',
    ],
    formulas: [
      { label: 'Điện áp 3 pha', expr: 'u_A = U_m sin(ωt); u_B = U_m sin(ωt − 120°); u_C = U_m sin(ωt + 120°)', note: 'ω = 2πf' },
    ],
    realApplications: ['Hệ thống phát điện, truyền tải lưới quốc gia và động cơ không đồng bộ 3 pha.'],
  },
  {
    id: 15,
    groupId: 2,
    title: 'Mạch ba pha nối hình sao',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 3: Mạch điện xoay chiều ba pha',
    difficulty: 'Trung bình',
    durationMin: 20,
    engineType: 'ac_power',
    engineVariant: 'ac_3phase_y',
    exportTemplateType: 'ac-3phase',
    componentsUsed: ['Nguồn 3 pha 4 dây (380V/220V)', 'Tải 3 pha nối sao Y (RA, RB, RC)', 'Ampe kế dây trung tính N'],
    objectives: [
      'Kiểm chứng quan hệ nối hình sao: U_d = √3·U_p và I_d = I_p.',
      'Khảo sát vai trò dây trung tính khi tải 3 pha không đối xứng (I_N ≠ 0).',
    ],
    keyKnowledge: [
      'Lưới hạ áp 3 pha 4 dây ở Việt Nam có U_d = 380 V và U_p = 220 V.',
      'Khi tải đối xứng, dòng dây trung tính I_N = 0; khi tải lệch pha, dây trung tính giúp giữ điện áp pha trên các tải ổn định.',
    ],
    formulas: [
      { label: 'Quan hệ điện áp nối Y', expr: 'U_d = √3 · U_p', note: '380V ≈ 1.732 × 220V' },
      { label: 'Quan hệ dòng điện nối Y', expr: 'I_d = I_p', note: 'Dòng dây bằng dòng pha' },
    ],
    realApplications: ['Cấp điện đồng thời cho tải 3 pha 380V và tải sinh hoạt 1 pha 220V.'],
  },
  {
    id: 16,
    groupId: 2,
    title: 'Mạch ba pha nối hình tam giác',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 3: Mạch điện xoay chiều ba pha',
    difficulty: 'Trung bình',
    durationMin: 20,
    engineType: 'ac_power',
    engineVariant: 'ac_3phase_delta',
    exportTemplateType: 'ac-3phase',
    componentsUsed: ['Nguồn 3 pha', 'Tải 3 pha nối tam giác Δ', 'Đồng hồ đo Ud, Id, Ip, P'],
    objectives: [
      'Kiểm chứng quan hệ nối tam giác đối xứng: U_d = U_p và I_d = √3·I_p.',
      'So sánh công suất cùng một bộ tải khi chuyển từ nối sao Y sang nối tam giác Δ (tăng 3 lần).',
    ],
    keyKnowledge: [
      'Trong cách nối tam giác, mỗi pha tải chịu trực tiếp điện áp dây U_d.',
      'Công suất nối Δ lớn gấp 3 lần nối Y với cùng tổng trở tải và cùng điện áp dây nguồn.',
    ],
    formulas: [
      { label: 'Quan hệ nối Δ', expr: 'U_d = U_p ;  I_d = √3 · I_p', note: 'Tải 3 pha đối xứng' },
      { label: 'Công suất 3 pha', expr: 'P = √3 · U_d · I_d · cosφ', note: 'P_Δ = 3 · P_Y' },
    ],
    realApplications: ['Khởi động sao – tam giác cho động cơ công nghiệp để giảm dòng khởi động.'],
  },
  {
    id: 17,
    groupId: 2,
    title: 'Nguyên lí hoạt động của máy phát điện',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 4 & Bài 5: Hệ thống điện quốc gia và sản xuất điện năng',
    difficulty: 'Cơ bản',
    durationMin: 15,
    engineType: 'ac_power',
    engineVariant: 'generator',
    componentsUsed: ['Roto nam châm quay', 'Stato cuộn dây', 'Điều tốc vòng quay (RPM)', 'Dao động kí e(t)'],
    objectives: [
      'Quan sát hiện tượng cảm ứng điện từ tạo ra suất điện động xoay chiều hình sin khi roto quay.',
      'Khảo sát mối liên hệ giữa tốc độ quay n (vòng/phút), số đôi cực p và tần số f = p·n / 60.',
    ],
    keyKnowledge: [
      'Máy phát điện biến đổi cơ năng thành điện năng dựa trên hiện tượng cảm ứng điện từ Faraday.',
      'Tần số dòng điện phát ra f = (p × n) / 60.',
    ],
    formulas: [
      { label: 'Tần số máy phát', expr: 'f = p · n / 60', note: 'n: vòng/phút, p: số cặp cực' },
      { label: 'Suất điện động cảm ứng', expr: 'e(t) = E_0 · sin(2πft)', note: 'E_0 tỉ lệ với tốc độ quay và từ thông' },
    ],
    realApplications: ['Nhà máy thủy điện, nhiệt điện, tua-bin gió, máy phát điện dự phòng.'],
  },
  {
    id: 18,
    groupId: 2,
    title: 'Nguyên lí hoạt động của máy biến áp',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 4: Hệ thống điện quốc gia',
    difficulty: 'Cơ bản',
    durationMin: 15,
    engineType: 'ac_power',
    engineVariant: 'transformer',
    componentsUsed: ['Cuộn sơ cấp N1', 'Lõi thép kĩ thuật điện', 'Cuộn thứ cấp N2', 'Tải đầu ra'],
    objectives: [
      'Khảo sát tỉ số biến áp k = U1/U2 = N1/N2 = I2/I1 (mô hình lí tưởng).',
      'Phân biệt máy tăng áp (N2 > N1) và máy hạ áp (N2 < N1).',
    ],
    keyKnowledge: [
      'Máy biến áp biến đổi điện áp dòng xoay chiều nhưng giữ nguyên tần số f.',
      'Khi tăng điện áp lên k lần thì cường độ dòng điện giảm k lần (bỏ qua tổn hao).',
    ],
    formulas: [
      { label: 'Tỉ số máy biến áp', expr: 'U1 / U2 = N1 / N2 = I2 / I1', note: 'Mô hình lí tưởng (η = 100%)' },
    ],
    realApplications: ['Trạm biến áp tăng áp đầu nguồn 500kV, trạm hạ áp phân phối 22kV/0.4kV, bộ nguồn adapter.'],
  },
  {
    id: 19,
    groupId: 2,
    title: 'Hệ thống truyền tải điện năng',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 4: Hệ thống điện quốc gia',
    difficulty: 'Trung bình',
    durationMin: 20,
    engineType: 'ac_power',
    engineVariant: 'power_transmission',
    componentsUsed: ['Nhà máy phát', 'Trạm tăng áp', 'Đường dây R_dây', 'Trạm hạ áp', 'Đồng hồ tổn hao ΔP'],
    objectives: [
      'Tính công suất hao phí tỏa nhiệt trên đường dây ΔP = (P / (U·cosφ))² · R_dây.',
      'Chứng minh vì sao tăng điện áp truyền tải lên n lần giúp giảm hao phí đi n² lần.',
    ],
    keyKnowledge: [
      'Để truyền tải điện năng đi xa hiệu quả, phải tăng điện áp (110kV, 220kV, 500kV) nhằm giảm dòng điện I.',
      'Giảm dòng điện I đi 10 lần sẽ giảm hao phí nhiệt ΔP = I²R đi 100 lần.',
    ],
    formulas: [
      { label: 'Tổn hao đường dây', expr: 'ΔP = I² · R_dây = (P / (U·cosφ))² · R_dây', note: 'Hao phí tỉ lệ nghịch với U²' },
      { label: 'Hiệu suất truyền tải', expr: 'H = (P − ΔP) / P × 100%', note: 'Mục tiêu H > 95%' },
    ],
    realApplications: ['Đường dây truyền tải siêu cao áp 500 kV Bắc – Nam của Việt Nam.'],
  },
  {
    id: 20,
    groupId: 2,
    title: 'Hệ thống điện năng lượng mặt trời',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 5: Sản xuất điện năng (Năng lượng tái tạo)',
    difficulty: 'Cơ bản',
    durationMin: 15,
    engineType: 'ac_power',
    engineVariant: 'solar_pv',
    componentsUsed: ['Tấm pin quang điện PV', 'Bộ điều khiển sạc MPPT', 'Ắc quy lưu trữ', 'Inverter DC→AC'],
    objectives: [
      'Khảo sát ảnh hưởng của bức xạ mặt trời (W/m²), diện tích pin và góc nghiêng tới công suất phát.',
      'Hiểu vai trò của bộ nghịch lưu Inverter chuyển điện DC sang AC 220V/50Hz.',
    ],
    keyKnowledge: [
      'Pin mặt trời biến đổi trực tiếp quang năng thành điện năng một chiều nhờ hiệu ứng quang điện.',
      'Công suất phát phụ thuộc bức xạ mặt trời, góc tới ánh sáng và hiệu suất tấm pin (18%–22%).',
    ],
    formulas: [
      { label: 'Công suất pin PV', expr: 'P_PV = G × S × η × cos(θ)', note: 'G: bức xạ W/m², S: diện tích m², η: hiệu suất' },
    ],
    realApplications: ['Điện mặt trời áp mái hộ gia đình, nhà máy điện mặt trời, đèn đường năng lượng mặt trời.'],
  },

  // ================= NHÓM 3: MẠCH ĐIỆN DÂN DỤNG (21–28) =================
  {
    id: 21,
    groupId: 3,
    title: 'Mạch điện cầu thang',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 7 & Bài 8: Mạng điện hạ áp và hệ thống điện trong gia đình',
    difficulty: 'Cơ bản',
    durationMin: 20,
    engineType: 'staircase_house',
    engineVariant: 'two_way_staircase',
    safetyNotice: HOUSEHOLD_SAFETY,
    componentsUsed: ['Công tắc chuyển mạch 3 cực Tầng 1 (K1)', 'Công tắc chuyển mạch 3 cực Tầng 2 (K2)', 'Bóng đèn hành lang', 'Dây pha/trung tính mô phỏng'],
    objectives: [
      'Hiểu nguyên lí điều khiển 1 bóng đèn độc lập từ 2 vị trí (Tầng 1 và Tầng 2) bằng hai công tắc 3 cực.',
      'Dự đoán và kiểm chứng đủ 4 trạng thái đóng/mở của bảng chân trị mạch cầu thang.',
    ],
    keyKnowledge: [
      'Mạch cầu thang dùng 2 công tắc chuyển mạch 3 cực (SPDT) nối với nhau bằng hai dây dẫn trung gian.',
      'Đèn sáng khi cả hai công tắc cùng nối vào một nhánh trung gian (K1 = K2) — tương đương cổng logic XNOR.',
    ],
    formulas: [
      { label: 'Quy luật trạng thái đèn', expr: 'Đèn = (K1 == K2)', note: 'Đảo bất kì công tắc nào cũng đổi trạng thái đèn' },
    ],
    realApplications: ['Chiếu sáng cầu thang nhà nhiều tầng, hành lang dài, phòng ngủ có 2 lối ra vào.'],
    challenges: [
      {
        id: 'ch_21_1',
        level: 'Dễ',
        title: 'Bật đèn từ Tầng 1 rồi tắt tại Tầng 2',
        instruction: 'Khi đèn đang tắt, nhấn công tắc Tầng 1 để bật đèn bước lên cầu thang, sau đó nhấn công tắc Tầng 2 để tắt đèn.',
        hint: 'Quan sát đường dây dẫn chuyển màu sáng khi mạch khép kín.',
      },
      {
        id: 'ch_21_2',
        level: 'Trung bình',
        title: 'Hoàn thành bài tập dự đoán 4 trạng thái',
        instruction: 'Bật chế độ Dự đoán trước trên mô phỏng, chọn kết quả Đèn SÁNG hoặc TẮT cho tổ hợp (K1, K2) rồi bấm kiểm chứng.',
        hint: 'Nếu hai công tắc ở cùng vị trí nhánh trên (A-A) hoặc cùng nhánh dưới (B-B) thì mạch kín.',
      },
      {
        id: 'ch_21_3',
        level: 'Nâng cao',
        title: 'Liên hệ với cổng logic số',
        instruction: 'So sánh bảng trạng thái 4 dòng của mạch cầu thang với cổng XOR/XNOR và trao đổi với ELECTRO AI.',
        hint: 'Khi K1, K2 giống nhau đèn sáng → hàm logic XNOR (hoặc XOR nếu đổi chéo 2 dây trung gian).',
      },
    ],
    quiz: [
      {
        id: 'q_21_1',
        type: 'mcq',
        question: 'Mạch điện cầu thang điều khiển 1 bóng đèn từ 2 vị trí sử dụng loại công tắc nào?',
        options: ['Hai công tắc chuyển mạch 3 cực', 'Hai công tắc 2 cực mắc nối tiếp', 'Hai công tắc 2 cực mắc song song', 'Một nút nhấn đơn và một điện trở'],
        correctIndex: 0,
        explanation: 'Hai công tắc 3 cực (1 cực chung + 2 cực chuyển mạch) cho phép đảo trạng thái đèn từ cả hai tầng.',
        competency: 'NTCN',
      },
      {
        id: 'q_21_2',
        type: 'tf',
        question: 'Đúng hay Sai: Khi bóng đèn cầu thang đang sáng, nếu người ở Tầng 2 gạt công tắc K2 sang vị trí còn lại thì bóng đèn sẽ tắt.',
        options: ['Đúng', 'Sai'],
        correctIndex: 0,
        explanation: 'Đúng. Khi đảo một công tắc, mạch đang kín sẽ chuyển thành hở nên đèn tắt.',
        competency: 'SDCN',
      },
      {
        id: 'q_21_3',
        type: 'mcq',
        question: 'Trong sơ đồ chuẩn của mạch cầu thang ảo, dây nối cực chung của công tắc thứ nhất đi vào đâu?',
        options: ['Dây pha (L) qua thiết bị bảo vệ (aptomat)', 'Trực tiếp dây trung tính (N)', 'Dây nối đất PE', 'Vỏ kim loại của bóng đèn'],
        correctIndex: 0,
        explanation: 'Theo nguyên tắc an toàn điện, công tắc luôn được bố trí trên dây pha (L) để khi ngắt, đui đèn không mang điện áp pha.',
        competency: 'GTCN',
      },
      {
        id: 'q_21_4',
        type: 'mcq',
        question: 'Học sinh có nên tự ý tháo ổ điện và đấu nối mạch cầu thang trực tiếp trên điện lưới 220V ở nhà không?',
        options: [
          'Không, chỉ thực hành trên mô phỏng ảo hoặc thiết bị thực hành điện áp thấp có giáo viên giám sát.',
          'Có thể tự làm nếu mang dép nhựa.',
          'Có thể làm mà không cần ngắt aptomat.',
          'Chỉ cần bọc tay bằng vải khô là đủ an toàn.',
        ],
        correctIndex: 0,
        explanation: 'Điện lưới 220V rất nguy hiểm; học sinh chỉ thao tác trên mô phỏng ảo hoặc bộ thí nghiệm an toàn dưới sự hướng dẫn của giáo viên.',
        competency: 'DGCN',
      },
      {
        id: 'q_21_5',
        type: 'mcq',
        question: 'Nếu đấu chéo hai dây trung gian giữa K1 và K2, mạch cầu thang có còn điều khiển được từ 2 tầng không?',
        options: [
          'Vẫn điều khiển được bình thường, chỉ đổi cặp vị trí sáng/tắt (khác vị trí thì sáng).',
          'Mạch bị ngắn mạch ngay lập tức.',
          'Đèn sáng vĩnh viễn không tắt được.',
          'Đèn không bao giờ sáng.',
        ],
        correctIndex: 0,
        explanation: 'Đổi chéo hai dây trung gian vẫn tạo mạch hợp lệ (tương đương hàm XOR): khi K1 ≠ K2 đèn sáng.',
        competency: 'TKKT',
      },
    ],
  },
  {
    id: 22,
    groupId: 3,
    title: 'Mạch điện một công tắc điều khiển một đèn',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 8 & Bài 9: Hệ thống điện trong gia đình',
    difficulty: 'Cơ bản',
    durationMin: 15,
    engineType: 'household_safe',
    engineVariant: 'one_switch_one_lamp',
    safetyNotice: HOUSEHOLD_SAFETY,
    componentsUsed: ['Nguồn mô phỏng 220V', 'Aptomat bảo vệ', 'Công tắc 2 cực', 'Bóng đèn chiếu sáng'],
    objectives: [
      'Đọc và phân tích sơ đồ nguyên lí mạch chiếu sáng cơ bản gồm aptomat, công tắc trên dây pha và bóng đèn.',
      'Giải thích lí do công tắc luôn mắc trên dây pha (L) thay vì dây trung tính (N).',
    ],
    keyKnowledge: [
      'Công tắc và aptomat luôn được mắc nối tiếp trên dây pha (L) để cắt điện hoàn toàn tới bóng đèn khi mở.',
      'Công suất tiêu thụ của bóng đèn tính theo P = U · I.',
    ],
    formulas: [{ label: 'Dòng điện qua bóng đèn', expr: 'I = P / U', note: 'Ví dụ: Đèn 22W / 220V → I = 0.1 A' }],
    realApplications: ['Mạch chiếu sáng cơ bản trong phòng học và phòng ở gia đình.'],
  },
  {
    id: 23,
    groupId: 3,
    title: 'Mạch điện điều khiển hai đèn',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 8 & Bài 9: Hệ thống điện trong gia đình',
    difficulty: 'Cơ bản',
    durationMin: 15,
    engineType: 'household_safe',
    engineVariant: 'two_lamps_control',
    safetyNotice: HOUSEHOLD_SAFETY,
    componentsUsed: ['Aptomat', '2 Công tắc độc lập', '2 Bóng đèn mắc song song', 'Ampe kế tổng'],
    objectives: [
      'So sánh chế độ điều khiển độc lập 2 bóng đèn mắc song song và theo dõi tổng dòng điện nhánh.',
      'Nhận biết ưu điểm: hỏng 1 đèn không làm tắt đèn còn lại.',
    ],
    keyKnowledge: [
      'Các bóng đèn trong gia đình luôn mắc song song với nguồn để hoạt động độc lập ở cùng điện áp định mức 220V.',
      'Tổng dòng điện mạch nhánh bằng tổng dòng điện của các đèn đang bật: I_tổng = I1 + I2.',
    ],
    formulas: [{ label: 'Tổng dòng chiếu sáng', expr: 'I_tổng = (P1 + P2) / U', note: 'Khi cả hai đèn cùng bật' }],
    realApplications: ['Chiếu sáng hai khu vực riêng biệt trong phòng học hoặc phòng khách.'],
  },
  {
    id: 24,
    groupId: 3,
    title: 'Mạch chiếu sáng trong gia đình',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 9: Thiết kế hệ thống điện trong gia đình',
    difficulty: 'Trung bình',
    durationMin: 20,
    engineType: 'household_safe',
    engineVariant: 'home_lighting_zones',
    safetyNotice: HOUSEHOLD_SAFETY,
    componentsUsed: ['Tủ điện phân nhánh', 'Nhánh phòng khách', 'Nhánh phòng học', 'Nhánh hành lang', 'Đồng hồ tải'],
    objectives: [
      'Hiểu cấu trúc phân nhánh tủ điện gia đình: aptomat tổng → các aptomat nhánh chiếu sáng & ổ cắm.',
      'Tính chọn dòng định mức aptomat nhánh phù hợp tổng công suất tải.',
    ],
    keyKnowledge: [
      'Phân tách nhánh chiếu sáng và nhánh ổ cắm giúp dễ sửa chữa và nâng cao độ tin cậy cung cấp điện.',
      'Dòng định mức aptomat nhánh chọn lớn hơn dòng tính toán khoảng 1.25 lần.',
    ],
    formulas: [{ label: 'Dòng tính toán nhánh', expr: 'I_tt = P_tổng / (U · cosφ)', note: 'Chọn I_đm aptomat ≥ 1.25 · I_tt' }],
    realApplications: ['Thiết kế sơ đồ hệ thống điện căn hộ và phòng học tiêu chuẩn.'],
  },
  {
    id: 25,
    groupId: 3,
    title: 'Mô phỏng hoạt động của aptomat',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 8 & Bài 10: An toàn điện',
    difficulty: 'Trung bình',
    durationMin: 20,
    engineType: 'household_safe',
    engineVariant: 'aptomat_mcb',
    safetyNotice: HOUSEHOLD_SAFETY,
    componentsUsed: ['Aptomat MCB (chọn 6A/10A/16A/20A)', 'Các thiết bị tải công suất lớn', 'Nút giả lập ngắn mạch'],
    objectives: [
      'Quan sát cơ chế tự động ngắt của aptomat khi xảy ra quá tải (rơ-le nhiệt) hoặc ngắn mạch (rơ-le điện từ).',
      'Lựa chọn đúng dòng định mức aptomat bảo vệ dây dẫn.',
    ],
    keyKnowledge: [
      'Aptomat (CB/MCB) tự động ngắt mạch khi dòng điện vượt quá ngưỡng bảo vệ quá tải hoặc ngắn mạch.',
      'Sau khi aptomat nhảy, cần tìm và xử lí nguyên nhân quá tải/ngắn mạch trước khi đóng lại.',
    ],
    formulas: [{ label: 'Điều kiện quá tải', expr: 'I_tải = ΣP / U > I_định_mức', note: 'Aptomat tự động nhảy ngắt mạch' }],
    realApplications: ['Bảo vệ chống cháy chập đường dây điện trong gia đình, trường học và nhà xưởng.'],
  },
  {
    id: 26,
    groupId: 3,
    title: 'Mạch điện gia đình thông minh',
    track: 'mo_rong_stem',
    sgkRef: 'SGK Công nghệ 12 – Bài 9 & Bài 11: Tiết kiệm điện năng (Mở rộng STEM)',
    difficulty: 'Trung bình',
    durationMin: 20,
    engineType: 'household_safe',
    engineVariant: 'smart_home_circuit',
    safetyNotice: HOUSEHOLD_SAFETY,
    componentsUsed: ['Bộ điều khiển trung tâm ảo', 'Cảm biến hiện diện', 'Đèn, Quạt, Điều hòa mô phỏng', 'Công tơ điện thông minh'],
    objectives: [
      'Mô phỏng kịch bản bật/tắt thiết bị theo khung giờ và trạng thái có người trong phòng.',
      'So sánh lượng điện năng tiêu thụ giữa chế độ thủ công và chế độ tự động tiết kiệm.',
    ],
    keyKnowledge: [
      'Hệ thống điện thông minh kết hợp cảm biến và điều khiển tự động để giảm lãng phí điện năng giờ cao điểm.',
    ],
    formulas: [{ label: 'Tỉ lệ tiết kiệm', expr: 'H_tk = (A_cũ − A_mới) / A_cũ × 100%', note: 'Tính theo kWh/ngày' }],
    realApplications: ['Nhà thông minh (Smart Home) và hệ thống quản lí năng lượng tòa nhà BMS.'],
  },
  {
    id: 27,
    groupId: 3,
    title: 'Nhận diện tình huống mất an toàn điện',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 10: An toàn điện',
    difficulty: 'Cơ bản',
    durationMin: 15,
    engineType: 'household_safe',
    engineVariant: 'safety_scenarios',
    safetyNotice: HOUSEHOLD_SAFETY,
    componentsUsed: ['Tình huống mô phỏng an toàn điện', 'Aptomat chống giật RCCB', 'Hệ thống nối đất bảo vệ'],
    objectives: [
      'Phát hiện kịp thời các nguy cơ mất an toàn điện trong gia đình và trường học.',
      'Nắm vững biện pháp phòng tránh tai nạn điện: nối đất vỏ kim loại, dùng RCCB, không dùng tay ướt chạm thiết bị.',
    ],
    keyKnowledge: [
      'Dòng điện xoay chiều qua cơ thể người vượt quá 10–30 mA đã gây nguy hiểm đến tính mạng.',
      'Cần lắp aptomat chống dòng rò (RCCB/RCBO ≤ 30 mA) và dây tiếp địa cho thiết bị vỏ kim loại.',
    ],
    formulas: [{ label: 'Ngưỡng bảo vệ RCCB', expr: 'I_rò ≥ 30 mA → Ngắt < 0.1 s', note: 'Bảo vệ chống điện giật gián tiếp' }],
    realApplications: ['An toàn điện sinh hoạt, phòng thực hành vật lí – công nghệ và công trường.'],
  },
  {
    id: 28,
    groupId: 3,
    title: 'Tính toán điện năng tiêu thụ',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 11: Tiết kiệm điện năng',
    difficulty: 'Cơ bản',
    durationMin: 15,
    engineType: 'household_safe',
    engineVariant: 'energy_calculator',
    safetyNotice: HOUSEHOLD_SAFETY,
    componentsUsed: ['Danh mục thiết bị điện gia đình', 'Công tơ điện ảo (kWh)', 'Biểu đồ phân bổ tiêu thụ'],
    objectives: [
      'Tính điện năng tiêu thụ A = P · t (kWh) của từng thiết bị và cả hộ gia đình trong 30 ngày.',
      'Đề xuất giải pháp sử dụng thiết bị dán nhãn năng lượng và tắt thiết bị không cần thiết.',
    ],
    keyKnowledge: [
      '1 kWh (1 số điện) = 1000 W sử dụng liên tục trong 1 giờ.',
      'Các thiết bị nhiệt (bình nóng lạnh, điều hòa, bếp điện) chiếm tỉ trọng điện năng lớn nhất.',
    ],
    formulas: [
      { label: 'Điện năng tiêu thụ', expr: 'A = (P(W) / 1000) × t(giờ)', note: 'Đơn vị kWh' },
      { label: 'Điện năng tháng', expr: 'A_tháng = Σ (A_ngày) × 30', note: 'Cơ sở đánh giá tiết kiệm điện' },
    ],
    realApplications: ['Lập kế hoạch tiết kiệm điện gia đình và kiểm toán năng lượng trường học.'],
  },

  // ================= NHÓM 4: OP-AMP VÀ MẠCH ĐIỆN TỬ TƯƠNG TỰ (29–36) =================
  {
    id: 29,
    groupId: 4,
    title: 'Tín hiệu điện tử tương tự',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 17: Khái niệm về điện tử tương tự',
    difficulty: 'Cơ bản',
    durationMin: 15,
    engineType: 'analog_rectifier',
    engineVariant: 'analog_signal',
    componentsUsed: ['Máy phát hàm (Sin/Tam giác/Vuông)', 'Dao động kí số', 'Thanh chỉnh biên độ & tần số'],
    objectives: [
      'Nhận diện tín hiệu tương tự biến thiên liên tục theo thời gian cả về biên độ và pha.',
      'Đo trực tiếp chu kì T = 1/f và biên độ đỉnh-đỉnh U_pp trên dao động kí.',
    ],
    keyKnowledge: [
      'Tín hiệu tương tự (Analog) có biên độ biến thiên liên tục theo thời gian (âm thanh, điện áp cảm biến nhiệt, sóng sin).',
      'Chu kì T (ms) = 1000 / f (Hz).',
    ],
    formulas: [{ label: 'Chu kì và tần số', expr: 'T = 1 / f ;  ω = 2πf', note: 'f (Hz), T (s)' }],
    realApplications: ['Thu âm thanh micro, tín hiệu cảm biến công nghiệp, truyền thanh AM/FM.'],
  },
  {
    id: 30,
    groupId: 4,
    title: 'Mạch chỉnh lưu nửa chu kì',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 18: Một số mạch xử lí tín hiệu tương tự',
    difficulty: 'Cơ bản',
    durationMin: 15,
    engineType: 'analog_rectifier',
    engineVariant: 'half_wave',
    componentsUsed: ['Nguồn AC', '1 Diode chỉnh lưu', 'Tải R', 'Dao động kí 2 kênh'],
    objectives: [
      'Quan sát dạng sóng đầu vào AC và đầu ra DC nhấp nhô chỉ giữ lại nửa chu kì dương.',
      'Tính giá trị điện áp trung bình đầu ra U_tb ≈ (U_m − 0.7) / π.',
    ],
    keyKnowledge: [
      'Diode chỉ dẫn trong nửa chu kì dương (u_in > 0.7V) và khóa hoàn toàn trong nửa chu kì âm.',
      'Nhược điểm: tận dụng một nửa chu kì sóng, độ gợn sóng lớn.',
    ],
    formulas: [{ label: 'Điện áp DC trung bình', expr: 'U_DC ≈ (U_m − 0.7) / π', note: 'Chỉnh lưu 1 diode' }],
    realApplications: ['Mạch tách sóng tín hiệu, mạch nguồn công suất nhỏ đơn giản.'],
  },
  {
    id: 31,
    groupId: 4,
    title: 'Mạch chỉnh lưu toàn chu kì',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 18: Một số mạch xử lí tín hiệu tương tự',
    difficulty: 'Trung bình',
    durationMin: 20,
    engineType: 'analog_rectifier',
    engineVariant: 'full_wave_bridge',
    componentsUsed: ['Nguồn AC', 'Cầu 4 Diode (D1–D4)', 'Tải R', 'Dao động kí'],
    objectives: [
      'Phân tích đường đi dòng điện qua từng cặp diode (D1-D3 và D2-D4) trong hai nửa chu kì.',
      'So sánh tần số gợn sóng (2f = 100 Hz) và điện áp trung bình gấp đôi mạch nửa chu kì.',
    ],
    keyKnowledge: [
      'Mạch chỉnh lưu cầu dùng 4 diode biến cả hai nửa chu kì AC thành xung một chiều cùng dấu trên tải.',
      'Sụt áp qua 2 diode dẫn nối tiếp khoảng 1.4 V; tần số gợn sóng bằng 2f.',
    ],
    formulas: [{ label: 'Điện áp DC trung bình', expr: 'U_DC ≈ 2·(U_m − 1.4) / π', note: 'Hiệu quả cao hơn nửa chu kì' }],
    realApplications: ['Tầng chỉnh lưu đầu vào của hầu hết bộ nguồn DC, sạc điện thoại và thiết bị gia dụng.'],
  },
  {
    id: 32,
    groupId: 4,
    title: 'Mạch lọc nguồn bằng tụ điện',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 18: Một số mạch xử lí tín hiệu tương tự',
    difficulty: 'Trung bình',
    durationMin: 20,
    engineType: 'analog_rectifier',
    engineVariant: 'cap_filter',
    componentsUsed: ['Chỉnh lưu cầu', 'Tụ hóa lọc nguồn C (µF)', 'Tải R', 'Dao động kí đo độ gợn ΔU'],
    objectives: [
      'Quan sát tác dụng san phẳng sóng nhấp nhô của tụ lọc C khi mắc song song với tải.',
      'Khảo sát ảnh hưởng của điện dung C và điện trở tải R lên biên độ gợn sóng ΔU.',
    ],
    keyKnowledge: [
      'Tụ điện nạp nhanh ở đỉnh sóng và phóng chậm qua tải R giữa hai đỉnh, làm điện áp ra gần như phẳng.',
      'Điện dung C càng lớn (hoặc dòng tải I càng nhỏ) thì điện áp gợn ΔU càng nhỏ.',
    ],
    formulas: [{ label: 'Điện áp gợn sóng xấp xỉ', expr: 'ΔU_pp ≈ I_tải / (2 · f · C)', note: 'Chỉnh lưu toàn chu kì' }],
    realApplications: ['Bộ nguồn tuyến tính ổn áp cho ampli âm thanh và bo mạch vi điều khiển.'],
  },
  {
    id: 33,
    groupId: 4,
    title: 'Mạch khuếch đại đảo',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 19 & Bài 20: Khuếch đại thuật toán (Op-Amp)',
    difficulty: 'Trung bình',
    durationMin: 25,
    engineType: 'opamp_lab',
    engineVariant: 'inverting',
    exportTemplateType: 'opamp',
    componentsUsed: ['IC Op-Amp LM741/LM358', 'Điện trở đầu vào Rin', 'Điện trở hồi tiếp Rf', 'Nguồn ±Vcc', 'Dao động kí 2 kênh'],
    objectives: [
      'Kiểm chứng công thức hệ số khuếch đại đảo lí tưởng Av = −Rf / Rin và sự đảo pha 180°.',
      'Quan sát hiện tượng bão hòa (xén đỉnh) khi |U_ra| vượt giới hạn nguồn nuôi ±(Vcc − 1.2V).',
    ],
    keyKnowledge: [
      'Tín hiệu đưa vào chân đảo (−) qua Rin, chân không đảo (+) nối GND, hồi tiếp âm qua Rf.',
      'Giả định mô hình lí tưởng: tổng trở vào vô cùng lớn, độ lợi vòng hở vô cùng lớn, giới hạn bão hòa thực tế ±(Vcc − 1.2V).',
    ],
    formulas: [
      { label: 'Hệ số khuếch đại đảo', expr: 'Av = −Rf / Rin', note: 'Dấu trừ biểu thị ngược pha 180°' },
      { label: 'Giới hạn bão hòa nguồn', expr: '|U_out| ≤ Vcc − 1.2 V', note: 'Vượt ngưỡng sẽ bị xén đỉnh sóng' },
    ],
    realApplications: ['Mạch tiền khuếch đại âm thanh, mạch cộng tín hiệu âm thanh (mixer), xử lí tín hiệu cảm biến.'],
    challenges: [
      {
        id: 'ch_33_1',
        level: 'Dễ',
        title: 'Thiết lập độ lợi Av = −3 không méo sóng',
        instruction: 'Đặt Rin = 10 kΩ, Uvào = 1.5 V, ±Vcc = ±12 V. Điều chỉnh Rf để đạt Av = −3 và kiểm tra sóng ra có đỉnh 4.5 V ngược pha 180°.',
        hint: 'Từ Av = −Rf / Rin = −3 suy ra Rf = 30 kΩ.',
      },
      {
        id: 'ch_33_2',
        level: 'Trung bình',
        title: 'Quan sát hiện tượng bão hòa nguồn nuôi',
        instruction: 'Tăng Rf lên 80 kΩ (giữ Uvào = 2.0 V, ±Vcc = ±12 V) và quan sát phần đỉnh sóng ra bị cắt phẳng trên dao động kí.',
        hint: '|Av · Uvào| = 8 × 2 = 16 V vượt giới hạn ±10.8 V.',
      },
      {
        id: 'ch_33_3',
        level: 'Nâng cao',
        title: 'Khắc phục méo xén đỉnh mà vẫn giữ độ lợi lớn',
        instruction: 'Giữ Av = −5, tìm cách khử xén đỉnh bằng việc điều chỉnh biên độ Uvào hoặc tăng nguồn nuôi ±Vcc.',
        hint: 'Bảo đảm |Av| × Uvào ≤ Vcc − 1.2 V.',
      },
    ],
    quiz: [
      {
        id: 'q_33_1',
        type: 'numeric',
        question: 'Mạch khuếch đại đảo có Rin = 10 kΩ, Rf = 47 kΩ. Độ lớn hệ số khuếch đại |Av| bằng bao nhiêu?',
        correctNumber: 4.7,
        tolerance: 0.1,
        unit: 'lần',
        explanation: 'Av = −Rf / Rin = −47 / 10 = −4.7 → |Av| = 4.7.',
        competency: 'NTCN',
      },
      {
        id: 'q_33_2',
        type: 'mcq',
        question: 'Góc lệch pha giữa tín hiệu ra và tín hiệu vào của mạch khuếch đại đảo là bao nhiêu?',
        options: ['180° (ngược pha)', '0° (cùng pha)', '90° (vuông pha)', '120°'],
        correctIndex: 0,
        explanation: 'Dấu âm trong Av = −Rf / Rin cho biết sóng ra ngược pha 180° so với sóng vào.',
        competency: 'GTCN',
      },
      {
        id: 'q_33_3',
        type: 'mcq',
        question: 'Khi sóng ra bị xén đỉnh phẳng tại mức khoảng ±10,8 V (nguồn ±12 V), nguyên nhân là gì?',
        options: [
          'Điện áp ra lí thuyết vượt quá giới hạn bão hòa nguồn nuôi Op-Amp.',
          'Tần số tín hiệu vào bằng 0 Hz.',
          'Điện trở Rin bị hở mạch.',
          'Sóng vào là sóng sin chuẩn.',
        ],
        correctIndex: 0,
        explanation: 'Ngõ ra Op-Amp không thể vượt quá điện áp nguồn nuôi ±Vcc, gây hiện tượng xén đỉnh bão hòa.',
        competency: 'DGCN',
      },
      {
        id: 'q_33_4',
        type: 'tf',
        question: 'Đúng hay Sai: Mạch khuếch đại đảo có thể tạo hệ số khuếch đại có độ lớn nhỏ hơn 1 (suy giảm tín hiệu) nếu chọn Rf < Rin.',
        options: ['Đúng', 'Sai'],
        correctIndex: 0,
        explanation: 'Đúng. Khi Rf < Rin thì |Av| = Rf / Rin < 1.',
        competency: 'SDCN',
      },
      {
        id: 'q_33_5',
        type: 'numeric',
        question: 'Cần thiết kế mạch khuếch đại đảo có Av = −5 với Rin = 10 kΩ. Cần chọn Rf bằng bao nhiêu kΩ?',
        correctNumber: 50,
        tolerance: 0.5,
        unit: 'kΩ',
        explanation: 'Rf = |Av| × Rin = 5 × 10 = 50 kΩ.',
        competency: 'TKKT',
      },
    ],
  },
  {
    id: 34,
    groupId: 4,
    title: 'Mạch khuếch đại không đảo',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 19: Khuếch đại thuật toán (Op-Amp)',
    difficulty: 'Trung bình',
    durationMin: 20,
    engineType: 'opamp_lab',
    engineVariant: 'non-inverting',
    exportTemplateType: 'opamp',
    componentsUsed: ['IC Op-Amp', 'Điện trở Rg (nối mass)', 'Điện trở hồi tiếp Rf', 'Dao động kí 2 kênh'],
    objectives: [
      'Kiểm chứng công thức Av = 1 + Rf / Rg và đặc điểm cùng pha 0° giữa sóng vào và sóng ra.',
      'Nhận xét hệ số khuếch đại không đảo luôn ≥ 1.',
    ],
    keyKnowledge: [
      'Tín hiệu vào đưa vào chân không đảo (+), cầu phân áp hồi tiếp âm gồm Rf và Rg nối vào chân đảo (−).',
      'Độ lợi điện áp luôn dương và lớn hơn hoặc bằng 1: Av = 1 + Rf / Rg.',
    ],
    formulas: [{ label: 'Hệ số khuếch đại không đảo', expr: 'Av = 1 + Rf / Rg', note: 'Cùng pha 0°, Av ≥ 1' }],
    realApplications: ['Mạch đệm tổng trở vào cao cho cảm biến y sinh, cảm biến áp suất và đo lường chính xác.'],
  },
  {
    id: 35,
    groupId: 4,
    title: 'Mạch so sánh điện áp',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 19: Khuếch đại thuật toán (Op-Amp)',
    difficulty: 'Trung bình',
    durationMin: 20,
    engineType: 'opamp_lab',
    engineVariant: 'comparator',
    exportTemplateType: 'opamp',
    componentsUsed: ['IC Op-Amp vòng hở', 'Điện áp chuẩn U_ref', 'Tín hiệu vào U_in', 'Dao động kí'],
    objectives: [
      'Quan sát ngõ ra chuyển trạng thái tức thời giữa +V_sat và −V_sat khi U_in cắt qua ngưỡng U_ref.',
      'Ứng dụng biến đổi tín hiệu tương tự thành xung vuông đóng/ngắt cảnh báo.',
    ],
    keyKnowledge: [
      'Mạch so sánh không dùng hồi tiếp âm; Op-Amp làm việc ở chế độ bão hòa hai mức.',
      'Khi U(+) > U(−) thì U_out = +V_sat; khi U(+) < U(−) thì U_out = −V_sat.',
    ],
    formulas: [{ label: 'Quy luật so sánh', expr: 'U_out = +V_sat nếu U_in > U_ref; ngược lại −V_sat', note: 'Tạo xung vuông theo ngưỡng' }],
    realApplications: ['Mạch cảm biến ánh sáng bật đèn tự động, cảnh báo quá nhiệt, chuyển đổi ADC.'],
  },
  {
    id: 36,
    groupId: 4,
    title: 'Mạch phát hiện dòng điện xoay chiều',
    track: 'mo_rong_stem',
    sgkRef: 'SGK Công nghệ 12 – Bài 18 & Bài 19 (Mở rộng STEM cảm biến dòng điện)',
    difficulty: 'Nâng cao',
    durationMin: 20,
    engineType: 'analog_rectifier',
    engineVariant: 'ac_current_detector',
    componentsUsed: ['Biến dòng cảm ứng CT ảo', 'Điện trở gánh', 'Tầng chỉnh lưu + so sánh Op-Amp', 'LED báo có dòng'],
    objectives: [
      'Hiểu nguyên lí cảm biến dòng không tiếp xúc nhờ cảm ứng điện từ và mạch so sánh ngưỡng.',
      'Điều chỉnh ngưỡng kích hoạt để phân biệt thiết bị đang chạy hay đang tắt.',
    ],
    keyKnowledge: [
      'Biến dòng cảm ứng tạo điện áp tỉ lệ với dòng AC đi qua dây dẫn mà không cần cắt dây.',
      'Tín hiệu nhỏ được chỉnh lưu, lọc và so sánh ngưỡng bằng Op-Amp để báo trạng thái.',
    ],
    formulas: [{ label: 'Điện áp cảm biến', expr: 'U_s = (I_tải / N) × R_gánh', note: 'N: tỉ số vòng biến dòng' }],
    realApplications: ['Bút thử điện cảm ứng, giám sát hoạt động động cơ và cảnh báo mất dòng thiết bị.'],
  },

  // ================= NHÓM 5: ĐIỆN TỬ SỐ VÀ CỔNG LOGIC (37–45) =================
  {
    id: 37,
    groupId: 5,
    title: 'Tín hiệu số',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 21: Khái niệm về điện tử số và các cổng logic cơ bản',
    difficulty: 'Cơ bản',
    durationMin: 15,
    engineType: 'logic_lab',
    engineVariant: 'digital_signal',
    componentsUsed: ['Bộ tạo chuỗi nhị phân 8-bit', 'Mức logic TTL (0V / 5V)', 'Dao động kí xung số'],
    objectives: [
      'Phân biệt mức logic 0 (LOW, ~0V) và mức logic 1 (HIGH, ~5V) trong hệ thống số.',
      'Chuyển đổi qua lại giữa chuỗi bit nhị phân và giá trị thập phân.',
    ],
    keyKnowledge: [
      'Tín hiệu số chỉ nhận các giá trị rời rạc (0 và 1), chống nhiễu tốt và dễ xử lí bằng IC số, vi điều khiển.',
    ],
    formulas: [{ label: 'Giá trị số nhị phân', expr: 'D = Σ b_i × 2^i', note: 'Hệ cơ số 2' }],
    realApplications: ['Truyền thông dữ liệu, máy tính, vi điều khiển và thiết bị tự động hóa.'],
  },
  {
    id: 38,
    groupId: 5,
    title: 'Cổng logic AND',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 21: Các cổng logic cơ bản',
    difficulty: 'Cơ bản',
    durationMin: 15,
    engineType: 'logic_lab',
    engineVariant: 'gate_AND',
    exportTemplateType: 'logic-gate',
    componentsUsed: ['IC 74HC08 (Cổng AND)', '2 Công tắc logic A, B', 'LED hiển thị ngõ ra Y'],
    objectives: ['Kiểm chứng hàm logic Y = A · B: ngõ ra chỉ bằng 1 khi TẤT CẢ đầu vào bằng 1.'],
    keyKnowledge: ['Cổng AND thực hiện phép nhân logic (hội): Y = 1 chỉ khi A = 1 và B = 1.'],
    formulas: [{ label: 'Hàm logic AND', expr: 'Y = A · B', note: 'IC thông dụng: 74HC08 / 74LS08' }],
    realApplications: ['Mạch khóa an toàn yêu cầu đồng thời hai điều kiện (cửa đóng VÀ bấm nút khởi động).'],
  },
  {
    id: 39,
    groupId: 5,
    title: 'Cổng logic OR',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 21: Các cổng logic cơ bản',
    difficulty: 'Cơ bản',
    durationMin: 15,
    engineType: 'logic_lab',
    engineVariant: 'gate_OR',
    exportTemplateType: 'logic-gate',
    componentsUsed: ['IC 74HC32 (Cổng OR)', '2 Công tắc logic A, B', 'LED hiển thị Y'],
    objectives: ['Kiểm chứng hàm logic Y = A + B: ngõ ra bằng 1 khi có ÍT NHẤT MỘT đầu vào bằng 1.'],
    keyKnowledge: ['Cổng OR thực hiện phép cộng logic (tuyển): Y = 0 chỉ khi A = 0 và B = 0.'],
    formulas: [{ label: 'Hàm logic OR', expr: 'Y = A + B', note: 'IC thông dụng: 74HC32' }],
    realApplications: ['Gộp tín hiệu từ nhiều cảm biến báo động (khói HOẶC nhiệt HOẶC nút ấn khẩn).'],
  },
  {
    id: 40,
    groupId: 5,
    title: 'Cổng logic NOT',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 21: Các cổng logic cơ bản',
    difficulty: 'Cơ bản',
    durationMin: 10,
    engineType: 'logic_lab',
    engineVariant: 'gate_NOT',
    exportTemplateType: 'logic-gate',
    componentsUsed: ['IC 74HC04 (Cổng NOT)', 'Ngõ vào A', 'LED hiển thị Y = Ā'],
    objectives: ['Kiểm chứng phép đảo logic: vào 0 ra 1, vào 1 ra 0.'],
    keyKnowledge: ['Cổng NOT (cổng đảo) có 1 đầu vào và 1 đầu ra, luôn đảo ngược trạng thái logic.'],
    formulas: [{ label: 'Hàm logic NOT', expr: 'Y = Ā', note: 'IC thông dụng: 74HC04' }],
    realApplications: ['Đảo tín hiệu cảm biến tích cực mức thấp (active-low), tạo mạch dao động xung.'],
  },
  {
    id: 41,
    groupId: 5,
    title: 'Cổng logic NAND',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 21: Các cổng logic cơ bản',
    difficulty: 'Cơ bản',
    durationMin: 15,
    engineType: 'logic_lab',
    engineVariant: 'gate_NAND',
    exportTemplateType: 'logic-gate',
    componentsUsed: ['IC 74HC00 (Cổng NAND)', 'Ngõ vào A, B', 'LED hiển thị Y'],
    objectives: ['Kiểm chứng cổng NAND (NOT-AND): Y = 0 chỉ khi cả A và B đều bằng 1.'],
    keyKnowledge: ['NAND là cổng vạn năng, có thể ghép thành mọi cổng logic khác (NOT, AND, OR).'],
    formulas: [{ label: 'Hàm logic NAND', expr: 'Y = NOT(A · B)', note: 'IC thông dụng: 74HC00' }],
    realApplications: ['Cấu trúc cơ bản của bộ nhớ Flash NAND và mạch chốt SR Latch.'],
  },
  {
    id: 42,
    groupId: 5,
    title: 'Cổng logic NOR',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 21: Các cổng logic cơ bản',
    difficulty: 'Cơ bản',
    durationMin: 15,
    engineType: 'logic_lab',
    engineVariant: 'gate_NOR',
    exportTemplateType: 'logic-gate',
    componentsUsed: ['IC 74HC02 (Cổng NOR)', 'Ngõ vào A, B', 'LED hiển thị Y'],
    objectives: ['Kiểm chứng cổng NOR (NOT-OR): Y = 1 chỉ khi cả A và B đều bằng 0.'],
    keyKnowledge: ['NOR cũng là cổng vạn năng, ngõ ra ở mức cao duy nhất khi toàn bộ đầu vào bằng 0.'],
    formulas: [{ label: 'Hàm logic NOR', expr: 'Y = NOT(A + B)', note: 'IC thông dụng: 74HC02' }],
    realApplications: ['Mạch kiểm tra trạng thái tất cả cảm biến đều an toàn (all-zero detector).'],
  },
  {
    id: 43,
    groupId: 5,
    title: 'Cổng logic XOR',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 21 & Bài 22: Mạch logic tổ hợp',
    difficulty: 'Trung bình',
    durationMin: 15,
    engineType: 'logic_lab',
    engineVariant: 'gate_XOR',
    exportTemplateType: 'logic-gate',
    componentsUsed: ['IC 74HC86 (Cổng XOR)', 'Ngõ vào A, B', 'LED hiển thị Y'],
    objectives: ['Kiểm chứng cổng XOR: Y = 1 khi hai ngõ vào KHÁC mức logic nhau (A ≠ B).'],
    keyKnowledge: ['Cổng XOR là nền tảng của mạch cộng nhị phân (Half Adder) và bộ so sánh khác biệt.'],
    formulas: [{ label: 'Hàm logic XOR', expr: 'Y = A ⊕ B = Ā·B + A·B̄', note: 'IC thông dụng: 74HC86' }],
    realApplications: ['Bộ cộng số học ALU trong CPU, kiểm tra bit chẵn lẻ (Parity), nguyên lí mạch cầu thang.'],
  },
  {
    id: 44,
    groupId: 5,
    title: 'Xây dựng bảng chân trị tương tác',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 22: Một số mạch điện tử số cơ bản',
    difficulty: 'Trung bình',
    durationMin: 20,
    engineType: 'logic_lab',
    engineVariant: 'truth_table_builder',
    exportTemplateType: 'logic-gate',
    componentsUsed: ['Bảng chân trị tương tác', 'Trình chọn cổng & tổ hợp', 'Chấm điểm tự động'],
    objectives: [
      'Tự điền và kiểm chứng bảng chân trị cho các cổng cơ bản và tổ hợp logic.',
      'Rút ra biểu thức đại số Boole từ bảng trạng thái đầu vào – đầu ra.',
    ],
    keyKnowledge: ['Với n biến đầu vào, bảng chân trị có đúng 2^n dòng tổ hợp trạng thái.'],
    formulas: [{ label: 'Số tổ hợp trạng thái', expr: 'N = 2^n', note: '2 ngõ vào → 4 dòng; 3 ngõ vào → 8 dòng' }],
    realApplications: ['Thiết kế và kiểm thử mạch điều khiển logic công nghiệp PLC và vi mạch số.'],
  },
  {
    id: 45,
    groupId: 5,
    title: 'Thiết kế mạch báo cháy sử dụng cổng logic',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 23: Thực hành thiết kế mạch báo cháy dùng cổng logic',
    difficulty: 'Nâng cao',
    durationMin: 25,
    engineType: 'logic_lab',
    engineVariant: 'fire_alarm_23',
    exportTemplateType: 'logic-gate',
    componentsUsed: ['Cảm biến khói S1', 'Cảm biến nhiệt S2', 'Nút ấn khẩn B', 'Khóa cho phép E', 'Cổng OR (74HC32)', 'Cổng AND (74HC08)', 'Còi & Đèn báo Y'],
    objectives: [
      'Thiết lập hàm logic chuẩn Bài 23: Y = (S1 + S2 + B) · E.',
      'Kiểm chứng đầy đủ 16 trạng thái của bảng chân trị và giải thích vai trò khóa cho phép E.',
    ],
    keyKnowledge: [
      'Tầng cổng OR kích hoạt khi có khói HOẶC nhiệt độ cao HOẶC người dùng nhấn nút báo cháy khẩn.',
      'Tầng cổng AND kết hợp tín hiệu OR với khóa cho phép E để tắt còi khi bảo trì/kiểm tra.',
    ],
    formulas: [{ label: 'Hàm logic báo cháy Bài 23', expr: 'Y = (S1 + S2 + B) · E', note: 'Gồm 2⁴ = 16 trạng thái' }],
    realApplications: ['Tủ trung tâm báo cháy trường học, chung cư và kho xưởng.'],
    challenges: [
      {
        id: 'ch_45_1',
        level: 'Dễ',
        title: 'Kích hoạt báo cháy bằng cảm biến khói',
        instruction: 'Bật khóa cho phép E = 1, kích cảm biến khói S1 = 1 và xác nhận ngõ ra Y = 1 (Còi & LED bật).',
        hint: 'Quan sát tầng OR chuyển mức 1 trước khi đưa vào tầng AND.',
      },
      {
        id: 'ch_45_2',
        level: 'Trung bình',
        title: 'Thử chế độ bảo trì ngắt báo động',
        instruction: 'Giữ S1 = 1, S2 = 1 nhưng tắt khóa E = 0; quan sát trạng thái ngõ ra Y và dòng được tô sáng trong bảng chân trị 16 dòng.',
        hint: 'Cổng AND cho ngõ ra 0 ngay khi có ít nhất 1 đầu vào bằng 0.',
      },
      {
        id: 'ch_45_3',
        level: 'Nâng cao',
        title: 'Kiểm chứng nút ấn khẩn cấp B',
        instruction: 'Tắt cả S1 = 0, S2 = 0, giữ E = 1 và nhấn B = 1 để chứng minh con người vẫn kích báo cháy được khi cảm biến chưa kịp nhận.',
        hint: 'Trong hàm (S1 + S2 + B)·E, chỉ cần B = 1 và E = 1 thì Y = 1.',
      },
    ],
  },

  // ================= NHÓM 6: LẬP TRÌNH ARDUINO VÀ VI ĐIỀU KHIỂN (46–55) =================
  {
    id: 46,
    groupId: 6,
    title: 'Làm quen với bo mạch Arduino Uno',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 24: Khái quát về vi điều khiển',
    difficulty: 'Cơ bản',
    durationMin: 20,
    engineType: 'arduino_ide',
    engineVariant: 'uno_intro',
    componentsUsed: ['Bo mạch Arduino Uno R3 (ATmega328P)', '14 chân Digital (6 PWM ~)', '6 chân Analog A0–A5', 'Cổng USB & Serial Monitor'],
    objectives: [
      'Nhận diện các khối chức năng trên bo mạch Arduino Uno R3 (MCU ATmega328P, chân Digital, PWM, Analog, nguồn 5V/3.3V/GND).',
      'Chạy chương trình đầu tiên xuất thông tin ra Serial Monitor và điều khiển LED tích hợp chân 13.',
    ],
    keyKnowledge: [
      'Arduino Uno dùng vi điều khiển ATmega328P (8-bit, xung nhịp 16 MHz, ADC 10-bit 0–1023, PWM 8-bit 0–255).',
      'Mọi chương trình Arduino đều có hai hàm cốt lõi: setup() chạy 1 lần và loop() lặp liên tục.',
    ],
    formulas: [{ label: 'Độ phân giải ADC 10-bit', expr: 'ADC = round((V_in / 5.0) × 1023)', note: '1 bước ≈ 4.88 mV' }],
    realApplications: ['Học tập lập trình nhúng STEM, chế tạo robot giáo dục và thiết bị IoT nguyên mẫu.'],
  },
  {
    id: 47,
    groupId: 6,
    title: 'Lập trình LED nhấp nháy',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 25: Bo mạch lập trình vi điều khiển',
    difficulty: 'Cơ bản',
    durationMin: 20,
    engineType: 'arduino_ide',
    engineVariant: 'led_blink',
    componentsUsed: ['Arduino Uno', 'Breadboard', 'LED đỏ', 'Điện trở 220 Ω', 'Dây nối'],
    objectives: [
      'Viết và chạy chương trình nhấp nháy LED dùng pinMode, digitalWrite và delay.',
      'Thay đổi chu kì sáng/tắt bằng cách sửa tham số delay(ms) trong trình soạn thảo mã.',
    ],
    keyKnowledge: [
      'Chân số phải được cấu hình pinMode(pin, OUTPUT) trước khi xuất mức HIGH (5V) hoặc LOW (0V).',
      'Chu kì nhấp nháy T = t_sáng + t_tắt.',
    ],
    formulas: [{ label: 'Tần số nhấp nháy', expr: 'f = 1000 / (t_HIGH + t_LOW)', note: 't tính bằng ms' }],
    realApplications: ['Đèn tín hiệu cảnh báo, chỉ thị trạng thái hoạt động của thiết bị tự động.'],
  },
  {
    id: 48,
    groupId: 6,
    title: 'Điều khiển đèn giao thông',
    track: 'mo_rong_stem',
    sgkRef: 'SGK Công nghệ 12 – Bài 25 (Dự án ứng dụng vi điều khiển – Mở rộng STEM)',
    difficulty: 'Trung bình',
    durationMin: 25,
    engineType: 'traffic_light',
    engineVariant: 'smart_intersection',
    safetyNotice: 'Lưu ý: Đây là mô hình giáo dục mô phỏng thuật toán điều khiển ngã tư, tuyệt đối không sử dụng để điều khiển hệ thống giao thông thực tế.',
    componentsUsed: ['Arduino Uno', 'Cụm đèn Đỏ–Vàng–Xanh Tuyến 1 & Tuyến 2', 'Đồng hồ đếm ngược', 'Cảm biến lưu lượng xe'],
    objectives: [
      'Thiết lập chu kì đèn Đỏ – Vàng – Xanh hợp lí cho ngã tư 2 chiều có xe di chuyển trực quan.',
      'Phát hiện tình huống xung đột tín hiệu (2 tuyến cùng xanh) và tối ưu thời lượng theo lưu lượng xe.',
    ],
    keyKnowledge: [
      'Để tránh xung đột giao nhau, thời gian Đỏ của Tuyến 2 phải lớn hơn hoặc bằng (Xanh + Vàng) của Tuyến 1.',
      'Đèn Vàng đóng vai trò khoảng chuyển tiếp an toàn trước khi đổi hướng đi.',
    ],
    formulas: [
      { label: 'Điều kiện không xung đột', expr: 'T_đỏ_B ≥ T_xanh_A + T_vàng_A', note: 'Bảo đảm 2 tuyến không cùng xanh' },
      { label: 'Tổng chu kì đèn', expr: 'T_ck = T_xanh_A + T_vàng_A + T_xanh_B + T_vàng_B', note: 'Đơn vị giây' },
    ],
    realApplications: ['Điều khiển nút giao thông đô thị thông minh và hệ thống phân luồng tự động.'],
    challenges: [
      {
        id: 'ch_48_1',
        level: 'Dễ',
        title: 'Vận hành chu kì giao thông chuẩn',
        instruction: 'Bắt đầu mô phỏng ngã tư với thời gian chuẩn và quan sát xe dừng đúng vạch khi đèn Đỏ, di chuyển khi đèn Xanh.',
        hint: 'Bấm Bắt đầu trên thanh điều khiển để đồng hồ đếm ngược và xe chạy.',
      },
      {
        id: 'ch_48_2',
        level: 'Trung bình',
        title: 'Phát hiện và xử lí lỗi xung đột tín hiệu',
        instruction: 'Bật thử chế độ "Kiểm tra lỗi xung đột" (hoặc đặt sai thời gian) để quan sát cảnh báo va chạm, sau đó khôi phục phương án an toàn.',
        hint: 'Tuyệt đối không để hai hướng giao nhau cùng hiển thị đèn Xanh.',
      },
      {
        id: 'ch_48_3',
        level: 'Nâng cao',
        title: 'Tối ưu lưu lượng giờ cao điểm',
        instruction: 'Tăng lưu lượng xe Tuyến Bắc–Nam lên cao và điều chỉnh thời gian đèn Xanh phù hợp để giảm hàng xe chờ.',
        hint: 'Tăng thời gian Xanh cho tuyến đông xe nhưng vẫn giữ T_vàng ≥ 2–3 giây.',
      },
    ],
  },
  {
    id: 49,
    groupId: 6,
    title: 'Cảm biến chuyển động PIR',
    track: 'mo_rong_stem',
    sgkRef: 'SGK Công nghệ 12 – Bài 25 & Bài 26 (Mở rộng STEM cảm biến hồng ngoại thụ động)',
    difficulty: 'Trung bình',
    durationMin: 25,
    engineType: 'pir_room',
    engineVariant: 'pir_motion_room',
    safetyNotice: 'Mô hình đơn giản hóa: Cảm biến PIR trong thực tế phát hiện sự biến thiên bức xạ hồng ngoại thân nhiệt theo góc Fresnel; mô hình ảo biểu diễn vùng quét hình quạt và thời gian giữ xung HIGH.',
    componentsUsed: ['Cảm biến PIR HC-SR501', 'Arduino Uno (Chân D2)', 'LED cảnh báo (Chân D8)', 'Còi báo Buzzer (Chân D9)'],
    objectives: [
      'Di chuyển nhân vật ảo vào/ra vùng phát hiện của cảm biến PIR và quan sát tín hiệu HIGH/LOW.',
      'Điều chỉnh bán kính quét, thời gian duy trì tín hiệu (hold time) và chỉnh sửa mã Arduino điều khiển LED/còi.',
    ],
    keyKnowledge: [
      'Cảm biến PIR (Passive Infrared) xuất mức HIGH khi phát hiện vật thể mang nhiệt chuyển động trong vùng quét.',
      'Thời gian duy trì giữ ngõ ra mức HIGH thêm một khoảng t_giữ sau khi chuyển động ngừng.',
    ],
    formulas: [{ label: 'Logic điều khiển PIR', expr: 'Nếu digitalRead(2) == HIGH → Bật LED & Còi trong t_giữ', note: 'Cảm biến số 2 mức HIGH/LOW' }],
    realApplications: ['Đèn hành lang tự bật khi có người, hệ thống chống trộm gia đình, tiết kiệm điện nhà vệ sinh/lớp học.'],
  },
  {
    id: 50,
    groupId: 6,
    title: 'Cảm biến ánh sáng LDR',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 26: Thực hành thiết kế mạch điều khiển bằng vi điều khiển',
    difficulty: 'Trung bình',
    durationMin: 20,
    engineType: 'arduino_ide',
    engineVariant: 'ldr_sensor',
    exportTemplateType: 'mcu-pwm',
    componentsUsed: ['Arduino Uno', 'Quang trở LDR', 'Điện trở phân áp 10 kΩ', 'Chân Analog A0', 'LED D9'],
    objectives: [
      'Đo giá trị điện áp V_A0 và ADC 10-bit khi thay đổi độ rọi ánh sáng (lux) lên quang trở LDR.',
      'Lập trình bật đèn tự động khi giá trị ADC xuống thấp hơn ngưỡng cài đặt.',
    ],
    keyKnowledge: [
      'Quang trở LDR có điện trở giảm mạnh khi ánh sáng chiếu vào tăng lên.',
      'Mắc cầu phân áp LDR + R cố định để chuyển sự thay đổi điện trở thành điện áp đưa vào chân A0.',
    ],
    formulas: [
      { label: 'Điện áp chân A0', expr: 'V_A0 = 5 × R / (R_LDR + R)', note: 'Cầu phân áp' },
      { label: 'Chuyển đổi ADC', expr: 'ADC = round((V_A0 / 5) × 1023)', note: 'Giá trị 0 → 1023' },
    ],
    realApplications: ['Đèn đường tự sáng khi trời tối, tự động điều chỉnh độ sáng màn hình điện thoại.'],
  },
  {
    id: 51,
    groupId: 6,
    title: 'Cảm biến nhiệt độ',
    track: 'mo_rong_stem',
    sgkRef: 'SGK Công nghệ 12 – Bài 25 & Bài 26 (Mở rộng STEM cảm biến LM35)',
    difficulty: 'Trung bình',
    durationMin: 20,
    engineType: 'arduino_ide',
    engineVariant: 'temp_lm35',
    componentsUsed: ['Arduino Uno', 'Cảm biến nhiệt độ LM35 (A1)', 'LED cảnh báo quá nhiệt', 'Còi báo'],
    objectives: [
      'Đọc tín hiệu analog từ cảm biến nhiệt độ tuyến tính LM35 (10 mV/°C) và hiển thị trên Serial Monitor.',
      'Lập trình bật quạt/cảnh báo khi nhiệt độ vượt quá ngưỡng cho phép (vd: 35°C).',
    ],
    keyKnowledge: [
      'Cảm biến LM35 cho điện áp ra tỉ lệ tuyến tính với nhiệt độ Celsius: V_out = 10 mV × T(°C).',
      'Công thức quy đổi từ ADC 10-bit: T(°C) ≈ ADC × (500 / 1023).',
    ],
    formulas: [{ label: 'Quy đổi nhiệt độ LM35', expr: 'T(°C) = (ADC × 5.0 / 1023) × 100', note: 'Độ nhạy 10 mV/°C' }],
    realApplications: ['Bộ điều khiển quạt làm mát tự động, tủ ấp trứng, giám sát nhiệt độ phòng máy chủ.'],
  },
  {
    id: 52,
    groupId: 6,
    title: 'Điều chỉnh độ sáng LED bằng PWM',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 26: Thực hành thiết kế mạch điều khiển bằng vi điều khiển',
    difficulty: 'Trung bình',
    durationMin: 20,
    engineType: 'arduino_ide',
    engineVariant: 'pwm_dimmer',
    exportTemplateType: 'mcu-pwm',
    componentsUsed: ['Arduino Uno', 'Chân PWM D9~', 'LED + R 220Ω', 'Dao động kí xung PWM'],
    objectives: [
      'Hiểu nguyên lí điều chế độ rộng xung PWM (analogWrite từ 0 đến 255).',
      'Quan sát tương quan giữa hệ số chu kì Duty Cycle (%) và độ sáng biểu kiến của LED.',
    ],
    keyKnowledge: [
      'PWM bật/tắt tín hiệu 5V rất nhanh (~490 Hz) với tỉ lệ thời gian mức CAO thay đổi (Duty Cycle 0–100%).',
      'Điện áp trung bình tương đương V_tb = 5V × (PWM / 255).',
    ],
    formulas: [{ label: 'Hệ số chu kì PWM', expr: 'Duty(%) = (PWM / 255) × 100%', note: 'PWM ∈ [0, 255]' }],
    realApplications: ['Điều chỉnh độ sáng đèn LED, điều tốc động cơ DC, nguồn xung hiệu suất cao.'],
  },
  {
    id: 53,
    groupId: 6,
    title: 'Tự động điều chỉnh độ sáng LED theo môi trường',
    track: 'chinh_khoa',
    sgkRef: 'SGK Công nghệ 12 – Bài 26: Thực hành thiết kế mạch điều khiển dùng vi điều khiển',
    difficulty: 'Nâng cao',
    durationMin: 25,
    engineType: 'arduino_ide',
    engineVariant: 'auto_led_26',
    exportTemplateType: 'mcu-pwm',
    componentsUsed: ['Arduino Uno', 'Quang trở LDR (A0)', 'Điện trở 10 kΩ', 'LED chân PWM D9~', 'Dao động kí PWM'],
    objectives: [
      'Kết hợp hoàn chỉnh chuỗi đo LDR → ADC 10-bit → hàm map()/constrain() → xuất xung PWM chân D9.',
      'Kiểm chứng nguyên lí tỉ lệ nghịch: môi trường càng tối thì LED càng tăng độ sáng mượt mà.',
    ],
    keyKnowledge: [
      'Đây là bài thực hành tổng hợp trọng tâm của Bài 26 SGK Công nghệ 12 (Kết nối tri thức).',
      'Khi ánh sáng giảm, R_LDR tăng → V_A0 giảm → ADC giảm → chương trình tăng giá trị PWM để tăng sáng đèn.',
    ],
    formulas: [
      { label: 'Ánh xạ nghịch PWM', expr: 'PWM = map(ADC, 0, ngưỡng, 255, 0)', note: 'Giới hạn bằng constrain(PWM, 0, 255)' },
    ],
    realApplications: ['Đèn học thông minh tự cân bằng ánh sáng, hệ thống chiếu sáng thông minh tiết kiệm điện.'],
  },
  {
    id: 54,
    groupId: 6,
    title: 'Điều khiển động cơ Servo',
    track: 'mo_rong_stem',
    sgkRef: 'SGK Công nghệ 12 – Bài 25 & Bài 26 (Mở rộng STEM cơ cấu chấp hành)',
    difficulty: 'Trung bình',
    durationMin: 20,
    engineType: 'arduino_ide',
    engineVariant: 'servo_motor',
    componentsUsed: ['Arduino Uno', 'Động cơ Servo SG90 (0°–180°)', 'Cảm biến nút nhấn / ánh sáng'],
    objectives: [
      'Điều khiển chính xác góc quay động cơ Servo từ 0° đến 180° bằng lệnh servo.write(angle).',
      'Hiểu nguyên lí xung điều khiển 50 Hz (độ rộng xung 1 ms – 2 ms tương ứng 0° – 180°).',
    ],
    keyKnowledge: [
      'Động cơ Servo tích hợp hộp giảm tốc và mạch hồi tiếp góc giúp giữ chính xác vị trí theo góc lệnh.',
    ],
    formulas: [{ label: 'Độ rộng xung Servo', expr: 't_pulse(ms) ≈ 1.0 + (góc / 180) × 1.0', note: 'Chu kì khung 20 ms (50 Hz)' }],
    realApplications: ['Thanh chắn barrier tự động, cánh tay robot, cơ cấu xoay tấm pin mặt trời theo hướng nắng.'],
  },
  {
    id: 55,
    groupId: 6,
    title: 'Cảm biến khoảng cách siêu âm',
    track: 'mo_rong_stem',
    sgkRef: 'SGK Công nghệ 12 – Bài 25 & Bài 26 (Mở rộng STEM cảm biến HC-SR04)',
    difficulty: 'Trung bình',
    durationMin: 20,
    engineType: 'arduino_ide',
    engineVariant: 'ultrasonic_hcsr04',
    componentsUsed: ['Arduino Uno', 'Cảm biến siêu âm HC-SR04', 'Vật cản di chuyển (2–300 cm)', 'Còi & LED cảnh báo'],
    objectives: [
      'Tính khoảng cách vật cản theo thời gian phản xạ sóng siêu âm d = (v · t) / 2.',
      'Lập trình cảnh báo va chạm khi vật cản tiến gần dưới ngưỡng an toàn (vd: < 30 cm).',
    ],
    keyKnowledge: [
      'Sóng siêu âm truyền trong không khí với vận tốc khoảng 343 m/s (0.0343 cm/µs).',
      'Chia đôi quãng đường vì sóng đi tới vật cản rồi phản xạ quay về cảm biến.',
    ],
    formulas: [{ label: 'Khoảng cách siêu âm', expr: 'd(cm) = (t(µs) × 0.0343) / 2', note: 'Phạm vi đo 2 cm – 400 cm' }],
    realApplications: ['Cảm biến lùi ô tô, robot tránh vật cản, đo mực nước bể chứa tự động.'],
  },

  // ================= NHÓM 7: DỰ ÁN STEM ĐIỆN TỬ THÔNG MINH (56–60) =================
  {
    id: 56,
    groupId: 7,
    title: 'Hệ thống chiếu sáng thông minh',
    track: 'mo_rong_stem',
    sgkRef: 'Dự án STEM tích hợp Bài 11, Bài 23 & Bài 26 – SGK Công nghệ 12',
    difficulty: 'Nâng cao',
    durationMin: 25,
    engineType: 'stem_smart',
    engineVariant: 'smart_lighting',
    componentsUsed: ['Cảm biến ánh sáng LDR', 'Cảm biến hiện diện PIR', 'Vi điều khiển PWM', 'Hệ thống đèn LED phòng học'],
    objectives: [
      'Kết hợp đồng thời hai điều kiện: có người trong phòng VÀ ánh sáng tự nhiên thiếu để điều chỉnh độ sáng LED tối ưu.',
      'Đo và đánh giá mức tiết kiệm điện năng so với bật đèn 100% cả ngày.',
    ],
    keyKnowledge: [
      'Chiếu sáng thông minh tự giảm công suất đèn khi ánh sáng mặt trời ngoài cửa sổ tăng và tự tắt khi phòng trống.',
    ],
    formulas: [{ label: 'Công suất đèn PWM', expr: 'P_thực = P_đm × (Duty / 100)', note: 'Tiết kiệm 35%–60% điện chiếu sáng' }],
    realApplications: ['Phòng học thông minh THPT, hành lang chung cư và văn phòng xanh.'],
  },
  {
    id: 57,
    groupId: 7,
    title: 'Mô hình nhà thông minh',
    track: 'mo_rong_stem',
    sgkRef: 'Dự án STEM tích hợp Phần I & Phần II – SGK Công nghệ 12',
    difficulty: 'Nâng cao',
    durationMin: 25,
    engineType: 'stem_smart',
    engineVariant: 'smart_house_stem',
    componentsUsed: ['Cảm biến nhiệt độ', 'Cảm biến ánh sáng', 'Cảm biến chuyển động', 'Quạt, Đèn, Cửa Servo tự động'],
    objectives: [
      'Điều phối nhiều cảm biến và cơ cấu chấp hành trong cùng một ngôi nhà mô phỏng.',
      'Theo dõi tổng công suất tiêu thụ và tối ưu kịch bản tự động hóa an toàn.',
    ],
    keyKnowledge: [
      'Hệ thống nhà thông minh gồm 3 lớp: Cảm biến đầu vào → Bộ xử lí vi điều khiển → Thiết bị chấp hành.',
    ],
    formulas: [{ label: 'Tổng công suất tức thời', expr: 'P_tổng = P_đèn + P_quạt + P_cửa', note: 'Giám sát phụ tải thời gian thực' }],
    realApplications: ['Hệ sinh thái Smart Home tiết kiệm năng lượng và hỗ trợ người cao tuổi.'],
  },
  {
    id: 58,
    groupId: 7,
    title: 'Hệ thống tưới cây tự động',
    track: 'mo_rong_stem',
    sgkRef: 'Dự án STEM tích hợp cảm biến độ ẩm & vi điều khiển – Công nghệ 12',
    difficulty: 'Trung bình',
    durationMin: 20,
    engineType: 'stem_smart',
    engineVariant: 'auto_watering',
    componentsUsed: ['Cảm biến độ ẩm đất', 'Cảm biến mưa', 'Rơ-le + Bơm mini DC', 'Vi điều khiển'],
    objectives: [
      'Lập luận điều kiện bật bơm: độ ẩm đất thấp hơn ngưỡng khô VÀ trời không mưa.',
      'Thiết lập khoảng trễ (hysteresis) để tránh bơm bật/tắt liên tục gây hỏng rơ-le.',
    ],
    keyKnowledge: [
      'Sử dụng 2 ngưỡng (ngưỡng bật < 35%, ngưỡng tắt > 65%) giúp cơ cấu bơm hoạt động bền bỉ và tiết kiệm nước.',
    ],
    formulas: [{ label: 'Logic tưới thông minh', expr: 'Bơm = (Độ_ẩm < Ngưỡng_bật) AND (Mưa == 0)', note: 'Tự ngắt khi đủ ẩm' }],
    realApplications: ['Nông nghiệp thông minh, vườn rau sân thượng và khuôn viên cây xanh trường học.'],
  },
  {
    id: 59,
    groupId: 7,
    title: 'Hệ thống cảnh báo cháy mô phỏng',
    track: 'mo_rong_stem',
    sgkRef: 'Dự án STEM mở rộng từ Bài 23 – SGK Công nghệ 12',
    difficulty: 'Nâng cao',
    durationMin: 25,
    engineType: 'stem_smart',
    engineVariant: 'smart_fire_stem',
    componentsUsed: ['Cảm biến khói MQ-2 (ppm)', 'Cảm biến nhiệt độ (°C)', 'Còi hú', 'Đèn chớp thoát hiểm', 'Van phun nước ảo'],
    objectives: [
      'Phân cấp 3 mức cảnh báo: Bình thường → Cảnh báo sớm → Báo cháy khẩn cấp kèm kích hoạt lối thoát hiểm.',
      'Giảm báo động giả bằng cách kết hợp phân tích nồng độ khói và tốc độ tăng nhiệt độ.',
    ],
    keyKnowledge: [
      'Kết hợp đa cảm biến (khói + nhiệt) nâng cao độ tin cậy phát hiện cháy so với cảm biến đơn lẻ.',
    ],
    formulas: [{ label: 'Điều kiện báo cháy khẩn', expr: '(Khói ≥ 300 ppm) OR (Nhiệt ≥ 55 °C)', note: 'Cảnh báo sớm từ 150 ppm / 42 °C' }],
    realApplications: ['Hệ thống phòng cháy chữa cháy thông minh cho phòng thí nghiệm, thư viện và hộ gia đình.'],
  },
  {
    id: 60,
    groupId: 7,
    title: 'Hệ thống tiết kiệm điện năng cho lớp học',
    track: 'mo_rong_stem',
    sgkRef: 'Dự án STEM tích hợp Bài 11 & Bài 26 – Trường THPT Hoàng Diệu',
    difficulty: 'Nâng cao',
    durationMin: 25,
    engineType: 'stem_smart',
    engineVariant: 'classroom_energy_saver',
    componentsUsed: ['Cảm biến số người/chuyển động', 'Cảm biến ánh sáng cửa sổ', 'Cảm biến nhiệt độ phòng', 'Đèn LED & Quạt trần mô phỏng'],
    objectives: [
      'Xây dựng kịch bản tự động điều chỉnh 2 dãy đèn (gần cửa sổ & trong lớp) và quạt trần theo nhiệt độ, sĩ số.',
      'Tính toán lượng kWh tiết kiệm được mỗi tháng và ước tính lượng CO₂ giảm phát thải.',
    ],
    keyKnowledge: [
      'Dãy đèn gần cửa sổ có thể giảm công suất hoặc tắt khi ánh sáng tự nhiên > 400 lux; toàn bộ thiết bị tắt khi phòng trống.',
      'Mỗi 1 kWh điện tiết kiệm giảm khoảng 0.68 kg khí thải CO₂ (hệ số lưới điện tham khảo).',
    ],
    formulas: [
      { label: 'Điện năng tiết kiệm tháng', expr: 'ΔA = (P_thủ_công − P_tự_động) × giờ_học × 26 ngày', note: 'Đơn vị kWh/tháng' },
      { label: 'Giảm phát thải CO₂', expr: 'm_CO2 ≈ ΔA × 0.68 kg', note: 'Ước tính giáo dục môi trường' },
    ],
    realApplications: ['Triển khai mô hình "Lớp học xanh – tiết kiệm điện" tại Trường THPT Hoàng Diệu và các trường phổ thông.'],
  },
];

export const SIMULATIONS_60: SimulationItem60[] = RAW_SIMS.map((def) => ({
  ...def,
  challenges: buildDefaultChallenges(def),
  quiz: buildDefaultQuiz(def),
}));
