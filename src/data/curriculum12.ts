import { ChapterItem, LessonItem } from '../types/electrolab';

export const CHAPTERS_12: ChapterItem[] = [
  { id: 1, part: 1, partTitle: 'Phần I: Kĩ thuật điện', roman: 'Chương I', title: 'Giới thiệu chung về kĩ thuật điện' },
  { id: 2, part: 1, partTitle: 'Phần I: Kĩ thuật điện', roman: 'Chương II', title: 'Hệ thống điện quốc gia' },
  { id: 3, part: 1, partTitle: 'Phần I: Kĩ thuật điện', roman: 'Chương III', title: 'Hệ thống điện trong gia đình' },
  { id: 4, part: 1, partTitle: 'Phần I: Kĩ thuật điện', roman: 'Chương IV', title: 'An toàn điện và tiết kiệm điện năng' },
  { id: 5, part: 2, partTitle: 'Phần II: Kĩ thuật điện tử', roman: 'Chương V', title: 'Giới thiệu chung về kĩ thuật điện tử' },
  { id: 6, part: 2, partTitle: 'Phần II: Kĩ thuật điện tử', roman: 'Chương VI', title: 'Linh kiện điện tử' },
  { id: 7, part: 2, partTitle: 'Phần II: Kĩ thuật điện tử', roman: 'Chương VII', title: 'Điện tử tương tự' },
  { id: 8, part: 2, partTitle: 'Phần II: Kĩ thuật điện tử', roman: 'Chương VIII', title: 'Điện tử số' },
  { id: 9, part: 2, partTitle: 'Phần II: Kĩ thuật điện tử', roman: 'Chương IX', title: 'Vi điều khiển' },
];

export const LESSONS_12: LessonItem[] = [
  // CHƯƠNG I
  {
    id: 1,
    chapterId: 1,
    title: 'Bài 1: Giới thiệu tổng quan về kĩ thuật điện',
    objectives: [
      'Trình bày được khái niệm, vị trí và vai trò của kĩ thuật điện trong sản xuất và đời sống.',
      'Phân tích được cấu trúc chung của một hệ thống kĩ thuật điện gồm nguồn, truyền tải và tải tiêu thụ.',
      'Nêu được xu hướng phát triển của lưới điện thông minh và năng lượng tái tạo.',
    ],
    keyFormulas: [
      { label: 'Công suất điện một chiều', formula: 'P = U · I', note: 'U (V), I (A), P (W)' },
      { label: 'Điện năng tiêu thụ', formula: 'A = P · t', note: 'Đơn vị thực tế: kWh' },
    ],
    summary:
      'Kĩ thuật điện nghiên cứu và ứng dụng các hiện tượng điện từ để sản xuất, truyền tải, phân phối và sử dụng điện năng phục vụ công nghiệp, nông nghiệp và đời sống.',
    competencies: ['NTCN', 'DGCN'],
    linkedLab: 'workshop',
    linkedPresetId: 'preset-lamp-switch',
    quiz: [
      {
        id: 'q1-1',
        question: 'Vai trò cốt lõi của kĩ thuật điện trong đời sống hiện đại là gì?',
        options: [
          'Chỉ phục vụ sản xuất linh kiện bán dẫn',
          'Sản xuất, truyền tải, phân phối và sử dụng điện năng an toàn, hiệu quả',
          'Thay thế hoàn toàn cơ khí chính xác',
          'Chỉ dùng trong viễn thông không dây',
        ],
        correctIndex: 1,
        explanation: 'Kĩ thuật điện bao trùm chuỗi sản xuất, truyền tải, phân phối và biến đổi điện năng thành các dạng năng lượng hữu ích.',
        competency: 'NTCN',
      },
      {
        id: 'q1-2',
        question: 'Một thiết bị tiêu thụ điện có U = 12 V, I = 0.5 A. Công suất tiêu thụ bằng bao nhiêu?',
        options: ['24 W', '6 W', '12.5 W', '0.6 W'],
        correctIndex: 1,
        explanation: 'Áp dụng P = U · I = 12 · 0.5 = 6 W.',
        competency: 'SDCN',
      },
    ],
  },
  {
    id: 2,
    chapterId: 1,
    title: 'Bài 2: Ngành nghề trong lĩnh vực kĩ thuật điện',
    objectives: [
      'Mô tả được một số ngành nghề phổ biến trong lĩnh vực kĩ thuật điện (thiết kế, sản xuất, lắp đặt, vận hành, bảo dưỡng).',
      'Đánh giá được sự phù hợp của bản thân với yêu cầu nghề nghiệp ngành kĩ thuật điện.',
    ],
    keyFormulas: [
      { label: 'Hiệu suất thiết bị điện', formula: 'η = (P_ích / P_toàn phần) · 100%', note: 'Đánh giá chất lượng thiết kế – vận hành' },
    ],
    summary:
      'Nhóm ngành kĩ thuật điện gồm kĩ sư thiết kế hệ thống điện, kĩ sư vận hành trạm biến áp/nhà máy điện, kĩ thuật viên lắp đặt và bảo trì thiết bị điện công nghiệp – dân dụng.',
    competencies: ['NTCN', 'DGCN'],
    linkedLab: 'ac3phase',
    quiz: [
      {
        id: 'q2-1',
        question: 'Công việc thiết kế sơ đồ cung cấp điện cho phân xưởng thuộc nhóm nghề nào?',
        options: [
          'Kĩ sư thiết kế hệ thống điện',
          'Nhân viên kinh doanh điện lực',
          'Thợ sơn vỏ tủ điện',
          'Kĩ thuật viên âm thanh',
        ],
        correctIndex: 0,
        explanation: 'Kĩ sư thiết kế hệ thống điện chịu trách nhiệm tính toán phụ tải, chọn thiết bị bảo vệ và lập bản vẽ cung cấp điện.',
        competency: 'NTCN',
      },
    ],
  },

  // CHƯƠNG II
  {
    id: 3,
    chapterId: 2,
    title: 'Bài 3: Mạch điện xoay chiều ba pha',
    objectives: [
      'Trình bày được khái niệm nguồn xoay chiều 3 pha đối xứng lệch pha nhau 120°.',
      'Phân biệt cách nối hình sao (Y) và hình tam giác (Δ), quan hệ giữa Ud – Up và Id – Ip.',
      'Tính được dòng điện dây, dòng điện pha và công suất mạch 3 pha đối xứng.',
    ],
    keyFormulas: [
      { label: 'Nối hình sao (Y)', formula: 'Ud = √3 · Up ; Id = Ip', note: 'Lưới hạ áp VN: Up = 220V, Ud = 380V' },
      { label: 'Nối hình tam giác (Δ)', formula: 'Ud = Up ; Id = √3 · Ip', note: 'Không có dây trung tính' },
      { label: 'Công suất tác dụng 3 pha', formula: 'P = √3 · Ud · Id · cosφ', note: 'Đơn vị Watt (W)' },
    ],
    summary:
      'Mạch điện xoay chiều ba pha gồm nguồn ba pha tạo ra ba sức điện động cùng biên độ, cùng tần số (50 Hz ở Việt Nam), lệch pha nhau góc 2π/3 (120°).',
    competencies: ['NTCN', 'GTCN', 'TKKT'],
    linkedLab: 'ac3phase',
    quiz: [
      {
        id: 'q3-1',
        question: 'Trong mạch điện 3 pha 4 dây nối hình sao có Up = 220 V, điện áp dây Ud xấp xỉ bằng bao nhiêu?',
        options: ['220 V', '127 V', '380 V', '440 V'],
        correctIndex: 2,
        explanation: 'Với cách nối hình sao: Ud = √3 · Up = 1.732 · 220 ≈ 381 V (tiêu chuẩn danh định 380 V).',
        competency: 'NTCN',
      },
      {
        id: 'q3-2',
        question: 'Khi tải 3 pha đối xứng nối hình tam giác (Δ), quan hệ giữa dòng điện dây Id và dòng điện pha Ip là:',
        options: ['Id = Ip', 'Id = √3 · Ip', 'Ip = √3 · Id', 'Id = 3 · Ip'],
        correctIndex: 1,
        explanation: 'Ở mạch nối tam giác đối xứng: Ud = Up và Id = √3 · Ip.',
        competency: 'GTCN',
      },
    ],
  },
  {
    id: 4,
    chapterId: 2,
    title: 'Bài 4: Hệ thống điện quốc gia',
    objectives: [
      'Trình bày được cấu trúc hệ thống điện quốc gia gồm nguồn điện, lưới điện truyền tải – phân phối và tải tiêu thụ.',
      'Giải thích được lí do phải tăng điện áp lên 220 kV – 500 kV khi truyền tải điện đi xa.',
    ],
    keyFormulas: [
      { label: 'Tổn hao công suất trên đường dây', formula: 'ΔP = (P / (U · cosφ))² · R_dây', note: 'Tăng U lên k lần làm giảm ΔP đi k² lần' },
    ],
    summary:
      'Hệ thống điện quốc gia kết nối các nhà máy điện, trạm biến áp tăng/hạ áp và lưới điện 500 kV, 220 kV, 110 kV, trung áp và hạ áp để cấp điện liên tục, ổn định.',
    competencies: ['NTCN', 'DGCN'],
    linkedLab: 'ac3phase',
    quiz: [
      {
        id: 'q4-1',
        question: 'Nếu tăng điện áp truyền tải lên 10 lần (giữ nguyên P và cosφ), tổn hao công suất trên đường dây giảm bao nhiêu lần?',
        options: ['10 lần', '20 lần', '100 lần', '1000 lần'],
        correctIndex: 2,
        explanation: 'Vì ΔP tỉ lệ nghịch với U², khi U tăng 10 lần thì tổn hao ΔP giảm 10² = 100 lần.',
        competency: 'DGCN',
      },
    ],
  },
  {
    id: 5,
    chapterId: 2,
    title: 'Bài 5: Sản xuất điện năng',
    objectives: [
      'Trình bày được nguyên lí sản xuất điện ở nhà máy thủy điện, nhiệt điện, điện hạt nhân, điện gió và điện mặt trời.',
      'So sánh ưu, nhược điểm về kĩ thuật, kinh tế và môi trường của các phương pháp phát điện.',
    ],
    keyFormulas: [
      { label: 'Tần số dòng điện máy phát đồng bộ', formula: 'f = (p · n) / 60', note: 'p: số đôi cực, n: tốc độ quay (vòng/phút)' },
    ],
    summary:
      'Điện năng được sản xuất bằng cách biến đổi thủy năng, nhiệt năng, năng lượng hạt nhân, gió hoặc quang năng mặt trời thành điện năng.',
    competencies: ['NTCN', 'DGCN'],
    linkedLab: 'ac3phase',
    quiz: [
      {
        id: 'q5-1',
        question: 'Phương pháp sản xuất điện nào biến đổi trực tiếp quang năng thành điện năng một chiều nhờ hiệu ứng quang điện trong?',
        options: ['Nhà máy nhiệt điện than', 'Nhà máy thủy điện', 'Điện mặt trời (pin quang điện PV)', 'Điện gió'],
        correctIndex: 2,
        explanation: 'Tấm pin mặt trời (PV) tạo ra dòng DC trực tiếp từ ánh sáng, sau đó qua bộ nghịch lưu (inverter) để hòa lưới AC.',
        competency: 'NTCN',
      },
    ],
  },
  {
    id: 6,
    chapterId: 2,
    title: 'Bài 6: Mạng điện sản xuất quy mô nhỏ',
    objectives: [
      'Mô tả được cấu trúc mạng điện sản xuất quy mô nhỏ (trạm biến áp hạ áp, tủ phân phối tổng, tủ động lực, tủ chiếu sáng).',
      'Đọc được sơ đồ khối cung cấp điện cho phân xưởng nhỏ.',
    ],
    keyFormulas: [
      { label: 'Điện áp vận hành phổ biến', formula: '380 V (3 pha) / 220 V (1 pha)', note: 'Cấp cho động cơ và chiếu sáng phân xưởng' },
    ],
    summary:
      'Mạng điện sản xuất quy mô nhỏ nhận điện từ trạm biến áp 22/0.4 kV qua tủ phân phối tổng đến các tủ động lực (380 V) và tủ chiếu sáng (220 V).',
    competencies: ['GTCN', 'SDCN'],
    linkedLab: 'ac3phase',
    quiz: [
      {
        id: 'q6-1',
        question: 'Tủ điện nào nhận nguồn trực tiếp từ phía hạ áp của trạm biến áp trong phân xưởng?',
        options: ['Tủ phân phối tổng', 'Ổ cắm bàn nguội', 'Công tắc chiếu sáng', 'Tủ điều khiển quạt gió'],
        correctIndex: 0,
        explanation: 'Tủ phân phối tổng nhận điện trực tiếp từ máy biến áp rồi chia nhánh sang các tủ động lực và chiếu sáng.',
        competency: 'GTCN',
      },
    ],
  },
  {
    id: 7,
    chapterId: 2,
    title: 'Bài 7: Mạng điện hạ áp dùng trong sinh hoạt',
    objectives: [
      'Trình bày được cấu trúc mạng điện hạ áp 380/220 V cấp cho khu dân cư.',
      'Phân biệt đường dây trục chính, đường dây nhánh và cách cân bằng phụ tải trên 3 pha.',
    ],
    keyFormulas: [
      { label: 'Mạng 3 pha 4 dây sinh hoạt', formula: '3 dây pha (L1, L2, L3) + 1 dây trung tính (N)', note: 'Mỗi hộ gia đình dùng 1 pha 220 V' },
    ],
    summary:
      'Mạng điện hạ áp sinh hoạt có điện áp danh định 380/220 V – 50 Hz, phân bố đều các hộ gia đình vào ba pha để giảm dòng điện trên dây trung tính và tổn thất điện áp.',
    competencies: ['NTCN', 'SDCN'],
    linkedLab: 'ac3phase',
    quiz: [
      {
        id: 'q7-1',
        question: 'Vì sao mạng điện hạ áp khu dân cư cần phân chia đều các hộ tiêu thụ vào cả 3 pha L1, L2, L3?',
        options: [
          'Để tăng điện áp lên 380 V cho từng bóng đèn',
          'Để cân bằng tải 3 pha, giảm dòng trung tính IN và tổn thất điện năng',
          'Để loại bỏ hoàn toàn dây trung tính',
          'Để tăng tần số lưới lên 60 Hz',
        ],
        correctIndex: 1,
        explanation: 'Khi tải 3 pha cân bằng, dòng trung tính IN tiến về 0 và điện áp các pha ổn định quanh 220 V.',
        competency: 'DGCN',
      },
    ],
  },

  // CHƯƠNG III
  {
    id: 8,
    chapterId: 3,
    title: 'Bài 8: Hệ thống điện trong gia đình',
    objectives: [
      'Trình bày được cấu trúc hệ thống điện trong gia đình từ công tơ điện, tủ đóng cắt tổng đến các nhánh ổ cắm và chiếu sáng.',
      'Phân biệt được sơ đồ nguyên lí và sơ đồ lắp đặt mạch điện trong nhà.',
    ],
    keyFormulas: [
      { label: 'Dòng điện tính toán nhánh tải', formula: 'I_tt = P_tổng / (U · cosφ)', note: 'Dùng chọn tiết diện dây và aptomat' },
    ],
    summary:
      'Hệ thống điện gia đình phân chia thành các nhánh độc lập (chiếu sáng, ổ cắm, điều hòa, bình nóng lạnh) bảo vệ bằng aptomat riêng nhằm đảm bảo an toàn và thuận tiện sửa chữa.',
    competencies: ['NTCN', 'GTCN'],
    linkedLab: 'workshop',
    linkedPresetId: 'preset-lamp-switch',
    quiz: [
      {
        id: 'q8-1',
        question: 'Sơ đồ nào thể hiện rõ mối liên hệ điện giữa các thiết bị mà không cần biểu diễn vị trí lắp đặt thực tế?',
        options: ['Sơ đồ lắp đặt', 'Sơ đồ nguyên lí', 'Bản vẽ kiến trúc mặt bằng', 'Sơ đồ đi ống gen'],
        correctIndex: 1,
        explanation: 'Sơ đồ nguyên lí nêu rõ nguyên tắc hoạt động và kết nối điện giữa các phần tử.',
        competency: 'GTCN',
      },
    ],
  },
  {
    id: 9,
    chapterId: 3,
    title: 'Bài 9: Thiết bị điện trong hệ thống điện gia đình',
    objectives: [
      'Đọc được thông số kĩ thuật ghi trên công tơ điện, aptomat (MCB/RCCB), ổ cắm, công tắc và dây dẫn điện.',
      'Lựa chọn đúng dòng định mức aptomat và tiết diện dây dẫn theo công suất phụ tải.',
    ],
    keyFormulas: [
      { label: 'Chọn dòng định mức Aptomat', formula: 'I_đm CB ≥ (1.2 ÷ 1.25) · I_tt', note: 'Ví dụ tải 2200W → I=10A → chọn CB 16A' },
      { label: 'Chọn tiết diện dây đồng', formula: 'S = I_tt / J (J ≈ 4 ÷ 6 A/mm²)', note: 'Đơn vị mm²' },
    ],
    summary:
      'Lựa chọn đúng thiết bị đóng cắt, bảo vệ quá tải/ngắn mạch (MCB), chống dòng rò (RCCB/RCBO) và dây dẫn đúng tiết diện là yêu cầu cốt lõi chống cháy nổ điện.',
    competencies: ['SDCN', 'DGCN'],
    linkedLab: 'workshop',
    linkedPresetId: 'preset-lamp-switch',
    quiz: [
      {
        id: 'q9-1',
        question: 'Một bình nóng lạnh 2500 W, 220 V (cosφ = 1) có dòng điện làm việc xấp xỉ 11.4 A. Nên chọn Aptomat nào hợp lí nhất?',
        options: ['CB 6 A', 'CB 10 A', 'CB 16 A (kèm chống giật 30 mA)', 'CB 63 A'],
        correctIndex: 2,
        explanation: 'I_đm cần lớn hơn 1.25 × 11.4 ≈ 14.2 A nên chọn CB 16 A và kết hợp chống dòng rò 30 mA.',
        competency: 'SDCN',
      },
    ],
  },
  {
    id: 10,
    chapterId: 3,
    title: 'Bài 10: Thiết kế và lắp đặt mạch điện điều khiển trong gia đình',
    objectives: [
      'Thiết kế được sơ đồ nguyên lí và sơ đồ lắp đặt mạch điện chiếu sáng điều khiển bằng công tắc.',
      'Thực hành kiểm tra thông mạch, thử nghiệm đóng cắt và phát hiện lỗi đấu nối sai.',
    ],
    keyFormulas: [
      { label: 'Nguyên tắc an toàn công tắc', formula: 'Công tắc và CB luôn mắc trên dây pha (L)', note: 'Ngắt hoàn toàn điện áp nguy hiểm tại đui đèn khi tắt' },
    ],
    summary:
      'Quy trình thiết kế và lắp đặt gồm: xác định nhu cầu → vẽ sơ đồ nguyên lí → chọn thiết bị/dây dẫn → vẽ sơ đồ lắp đặt → lắp ráp và kiểm tra an toàn trước khi đóng điện.',
    competencies: ['GTCN', 'TKKT', 'SDCN'],
    linkedLab: 'workshop',
    linkedPresetId: 'preset-lamp-switch',
    isPractice: true,
    quiz: [
      {
        id: 'q10-1',
        question: 'Trong mạch điện chiếu sáng gia đình, công tắc điều khiển đèn phải được mắc trên dây nào?',
        options: ['Dây trung tính (N)', 'Dây pha (L)', 'Dây nối đất bảo vệ (PE)', 'Mắc song song với bóng đèn'],
        correctIndex: 1,
        explanation: 'Mắc công tắc trên dây pha giúp khi tắt công tắc, bóng đèn không còn điện áp so với đất, đảm bảo an toàn khi thay bóng.',
        competency: 'TKKT',
      },
    ],
  },

  // CHƯƠNG IV
  {
    id: 11,
    chapterId: 4,
    title: 'Bài 11: An toàn điện',
    objectives: [
      'Phân tích được các nguyên nhân gây tai nạn điện và ngưỡng dòng điện nguy hiểm qua cơ thể người.',
      'Áp dụng đúng biện pháp bảo vệ: cách điện, nối đất bảo vệ (PE), thiết bị chống dòng rò (RCD/ELCB) và sơ cứu người bị điện giật.',
    ],
    keyFormulas: [
      { label: 'Dòng điện qua cơ thể người', formula: 'I_người = U_tx / R_người', note: 'Ngưỡng nguy hiểm AC ≥ 10 mA; RCD cắt ở 30 mA' },
    ],
    summary:
      'An toàn điện đòi hỏi tuân thủ quy tắc cắt nguồn – kiểm tra không còn điện – cách điện – nối đất vỏ kim loại thiết bị và sử dụng aptomat chống giật 30 mA.',
    competencies: ['SDCN', 'DGCN'],
    linkedLab: 'workshop',
    linkedPresetId: 'preset-fault-lab',
    quiz: [
      {
        id: 'q11-1',
        question: 'Thiết bị nào tự động ngắt nguồn trong vài chục mili giây khi phát hiện dòng rò qua cơ thể người khoảng 30 mA?',
        options: ['Công tơ điện', 'Aptomat chống dòng rò (RCCB / RCBO)', 'Ổn áp lioa', 'Tụ bù công suất'],
        correctIndex: 1,
        explanation: 'RCCB/RCBO so sánh dòng đi trên dây pha và dòng về trên dây trung tính; khi lệch ≥ 30 mA sẽ cắt mạch ngay lập tức.',
        competency: 'SDCN',
      },
    ],
  },
  {
    id: 12,
    chapterId: 4,
    title: 'Bài 12: Tiết kiệm điện năng',
    objectives: [
      'Tính toán được điện năng tiêu thụ và chi phí điện của thiết bị trong gia đình.',
      'Đề xuất giải pháp sử dụng thiết bị hiệu suất cao (LED, Inverter), giảm tiêu thụ giờ cao điểm.',
    ],
    keyFormulas: [
      { label: 'Điện năng tiêu thụ theo tháng', formula: 'A = Σ (P_i · t_i) / 1000 (kWh)', note: 'P_i tính bằng W, t_i tính bằng giờ' },
    ],
    summary:
      'Tiết kiệm điện năng giúp giảm chi phí sinh hoạt, giảm áp lực lên hệ thống điện quốc gia và hạn chế phát thải khí nhà kính.',
    competencies: ['DGCN', 'SDCN'],
    linkedLab: 'workshop',
    linkedPresetId: 'preset-led-limiter',
    quiz: [
      {
        id: 'q12-1',
        question: 'Thay 5 bóng sợi đốt 60 W bằng 5 bóng LED 9 W (cùng độ sáng), bật 4 giờ/ngày. Trong 30 ngày tiết kiệm được bao nhiêu kWh?',
        options: ['15.3 kWh', '30.6 kWh', '5.4 kWh', '36.0 kWh'],
        correctIndex: 1,
        explanation: 'Công suất giảm: 5 × (60 - 9) = 255 W = 0.255 kW. Điện năng tiết kiệm: 0.255 × 4 × 30 = 30.6 kWh.',
        competency: 'DGCN',
      },
    ],
  },

  // PHẦN II: KĨ THUẬT ĐIỆN TỬ — CHƯƠNG V
  {
    id: 13,
    chapterId: 5,
    title: 'Bài 13: Khái quát về kĩ thuật điện tử',
    objectives: [
      'Trình bày được vai trò, vị trí và các ứng dụng của kĩ thuật điện tử trong tự động hóa, viễn thông, y sinh và đời sống.',
      'Phân biệt được hai mảng lớn: điện tử tương tự và điện tử số.',
    ],
    keyFormulas: [
      { label: 'Chuỗi xử lí điện tử cơ bản', formula: 'Cảm biến → Khuếch đại / Xử lí → Cơ cấu chấp hành', note: 'Nền tảng hệ thống điều khiển thông minh' },
    ],
    summary:
      'Kĩ thuật điện tử nghiên cứu việc điều khiển dòng hạt mang điện trong linh kiện bán dẫn và vi mạch IC để xử lí tín hiệu, truyền thông và điều khiển tự động.',
    competencies: ['NTCN'],
    linkedLab: 'components',
    quiz: [
      {
        id: 'q13-1',
        question: 'Lĩnh vực kĩ thuật điện tử được phân chia thành hai nhánh nền tảng nào?',
        options: [
          'Điện một chiều và điện ba pha',
          'Điện tử tương tự và điện tử số',
          'Thủy điện và nhiệt điện',
          'Cơ khí và luyện kim',
        ],
        correctIndex: 1,
        explanation: 'Kĩ thuật điện tử gồm điện tử tương tự (xử lí tín hiệu liên tục) và điện tử số (xử lí tín hiệu nhị phân 0/1).',
        competency: 'NTCN',
      },
    ],
  },
  {
    id: 14,
    chapterId: 5,
    title: 'Bài 14: Ngành nghề và dịch vụ trong lĩnh vực kĩ thuật điện tử',
    objectives: [
      'Nêu được các nhóm ngành nghề tiêu biểu: thiết kế vi mạch/PCB, kĩ sư hệ thống nhúng, bảo trì thiết bị điện tử.',
      'Định hướng được yêu cầu kiến thức STEM và kĩ năng thực hành an toàn ESD.',
    ],
    keyFormulas: [
      { label: 'Chống tĩnh điện ESD', formula: 'Dây đeo cổ tay nối đất qua R ≈ 1 MΩ', note: 'Bảo vệ linh kiện CMOS/IC khi thao tác' },
    ],
    summary:
      'Lĩnh vực điện tử mở ra nhiều cơ hội nghề nghiệp công nghệ cao như thiết kế mạch in (PCB), thiết kế vi mạch bán dẫn, lập trình nhúng IoT và dịch vụ kĩ thuật điện tử.',
    competencies: ['NTCN', 'DGCN'],
    linkedLab: 'components',
    quiz: [
      {
        id: 'q14-1',
        question: 'Lập trình firmware cho bo mạch vi điều khiển điều khiển thiết bị thông minh thuộc nhóm ngành nào?',
        options: ['Kĩ sư hệ thống nhúng / điện tử', 'Thợ kéo cáp cao thế', 'Kĩ sư luyện kim', 'Thợ hàn kết cấu thép'],
        correctIndex: 0,
        explanation: 'Kĩ sư hệ thống nhúng thiết kế phần cứng điện tử kết hợp lập trình vi điều khiển.',
        competency: 'NTCN',
      },
    ],
  },

  // CHƯƠNG VI: LINH KIỆN ĐIỆN TỬ
  {
    id: 15,
    chapterId: 6,
    title: 'Bài 15: Điện trở, tụ điện và cuộn cảm',
    objectives: [
      'Đọc chính xác trị số điện trở theo quy ước 4 vòng màu và 5 vòng màu (IEC 60062).',
      'Đọc trị số tụ điện mã 3 chữ số (vd: 104 = 100 nF) và tính dung kháng XC, cảm kháng XL.',
      'Phân tích vai trò của R, C, L trong mạch phân áp, hạn dòng, lọc nguồn và cộng hưởng.',
    ],
    keyFormulas: [
      { label: 'Định luật Ohm & Công suất R', formula: 'I = U / R ; P = I² · R', note: 'Kiểm tra công suất chịu đựng 1/4W, 1/2W' },
      { label: 'Dung kháng tụ điện', formula: 'Xc = 1 / (2π · f · C)', note: 'Tụ chặn DC, cho AC đi qua' },
      { label: 'Cảm kháng cuộn cảm', formula: 'XL = 2π · f · L', note: 'Cuộn cảm cho DC qua dễ, cản AC tần số cao' },
    ],
    summary:
      'Điện trở (R), tụ điện (C) và cuộn cảm (L) là ba linh kiện thụ động nền tảng trong mọi mạch điện tử.',
    competencies: ['GTCN', 'SDCN', 'NTCN'],
    linkedLab: 'components',
    quiz: [
      {
        id: 'q15-1',
        question: 'Điện trở 4 vòng màu: Đỏ – Tím – Cam – Nhũ vàng có trị số bằng bao nhiêu?',
        options: ['2.7 kΩ ± 5%', '27 kΩ ± 5%', '270 Ω ± 5%', '270 kΩ ± 10%'],
        correctIndex: 1,
        explanation: 'Đỏ (2), Tím (7), Cam (×10³), Nhũ vàng (±5%) → 27 × 1000 = 27 kΩ ± 5%.',
        competency: 'SDCN',
      },
      {
        id: 'q15-2',
        question: 'Tụ gốm ghi mã "104" có điện dung bằng bao nhiêu?',
        options: ['104 pF', '10 nF', '100 nF (0.1 µF)', '10 µF'],
        correctIndex: 2,
        explanation: '104 = 10 × 10⁴ pF = 100 000 pF = 100 nF = 0.1 µF.',
        competency: 'SDCN',
      },
    ],
  },
  {
    id: 16,
    chapterId: 6,
    title: 'Bài 16: Diode, transistor và mạch tích hợp IC',
    objectives: [
      'Phân biệt cấu tạo, kí hiệu, cực tính (Anode/Cathode; B-C-E) và nguyên lí làm việc của Diode, LED, Transistor lưỡng cực (BJT) và IC.',
      'Tính được điện trở hạn dòng bảo vệ LED và kiểm tra phân cực thuận/ngược.',
    ],
    keyFormulas: [
      { label: 'Điện trở hạn dòng cho LED', formula: 'R_hạn = (U_nguồn - U_f) / I_LED', note: 'LED đỏ Uf ≈ 2.0V, I_LED tiêu chuẩn 10–20 mA' },
      { label: 'Hệ số khuếch đại dòng Transistor', formula: 'Ic = β · Ib ; Ie = Ib + Ic', note: 'Chế độ khuếch đại tích cực' },
    ],
    summary:
      'Diode dẫn điện một chiều; Transistor thực hiện khuếch đại tín hiệu hoặc đóng cắt điện tử; IC tích hợp hàng trăm đến hàng tỉ linh kiện bán dẫn trong một chip.',
    competencies: ['NTCN', 'GTCN', 'SDCN'],
    linkedLab: 'workshop',
    linkedPresetId: 'preset-led-limiter',
    quiz: [
      {
        id: 'q16-1',
        question: 'Cấp nguồn 9 V cho một LED đỏ (Uf = 2 V) với dòng làm việc mong muốn 15 mA. Điện trở hạn dòng cần chọn gần nhất là:',
        options: ['47 Ω', '100 Ω', '470 Ω', '4.7 kΩ'],
        correctIndex: 2,
        explanation: 'R = (9 - 2) / 0.015 = 466.7 Ω → chọn điện trở chuẩn 470 Ω.',
        competency: 'TKKT',
      },
    ],
  },
  {
    id: 17,
    chapterId: 6,
    title: 'Bài 17: Thực hành: Mạch phát hiện dòng điện xoay chiều trong dây dẫn',
    objectives: [
      'Giải thích được nguyên lí cảm ứng điện từ và khuếch đại nhiều tầng bằng transistor (ghép Darlington) để phát hiện dây mang điện AC không tiếp xúc.',
      'Lắp ráp, kiểm tra cực tính linh kiện và thử nghiệm độ nhạy của mạch phát hiện dòng AC.',
    ],
    keyFormulas: [
      { label: 'Hệ số khuếch đại ghép Darlington', formula: 'β_tổng ≈ β₁ · β₂ · β₃', note: 'Khuếch đại tín hiệu cảm ứng micro-ampe lên hàng chục mA làm sáng LED' },
    ],
    summary:
      'Mạch sử dụng ăng-ten cảm ứng kết hợp tầng khuếch đại transistor nối tiếp làm sáng LED báo hiệu khi đưa lại gần dây dẫn đang mang điện xoay chiều 220 V.',
    competencies: ['SDCN', 'TKKT', 'GTCN'],
    linkedLab: 'workshop',
    linkedPresetId: 'preset-led-limiter',
    isPractice: true,
    quiz: [
      {
        id: 'q17-1',
        question: 'Trong mạch phát hiện dòng xoay chiều không tiếp xúc, vì sao cần ghép nối tiếp 2 đến 3 transistor?',
        options: [
          'Để giảm dòng điện qua LED',
          'Để đạt hệ số khuếch đại dòng rất lớn từ tín hiệu cảm ứng cực nhỏ trên ăng-ten',
          'Để biến điện DC thành AC 220 V',
          'Để tăng điện trở của dây dẫn',
        ],
        correctIndex: 1,
        explanation: 'Tín hiệu cảm ứng điện trường rất yếu (cỡ nA–µA), cần khuếch đại liên tầng để đủ dòng làm sáng LED.',
        competency: 'NTCN',
      },
    ],
  },

  // CHƯƠNG VII: ĐIỆN TỬ TƯƠNG TỰ
  {
    id: 18,
    chapterId: 7,
    title: 'Bài 18: Giới thiệu về điện tử tương tự',
    objectives: [
      'Phân biệt tín hiệu tương tự liên tục theo thời gian và các khối chức năng xử lí (khuếch đại, lọc, tạo sóng, điều chế).',
      'Đọc được biên độ, chu kì và tần số tín hiệu trên đồ thị dao động kí.',
    ],
    keyFormulas: [
      { label: 'Quan hệ tần số – chu kì', formula: 'f = 1 / T ; u(t) = U_max · sin(2πft)', note: 'Đọc trực tiếp trên dao động kí (Oscilloscope)' },
    ],
    summary:
      'Điện tử tương tự xử lí các tín hiệu biến thiên liên tục như âm thanh, điện áp cảm biến nhiệt độ, ánh sáng bằng các mạch khuếch đại, chỉnh lưu và lọc tín hiệu.',
    competencies: ['NTCN', 'GTCN'],
    linkedLab: 'opamp',
    quiz: [
      {
        id: 'q18-1',
        question: 'Một tín hiệu hình sin có chu kì T = 2 ms trên dao động kí. Tần số f của tín hiệu bằng:',
        options: ['50 Hz', '200 Hz', '500 Hz', '2000 Hz'],
        correctIndex: 2,
        explanation: 'f = 1 / (2 × 10⁻³ s) = 500 Hz.',
        competency: 'SDCN',
      },
    ],
  },
  {
    id: 19,
    chapterId: 7,
    title: 'Bài 19: Khuếch đại thuật toán',
    objectives: [
      'Trình bày được kí hiệu, chân nguồn nuôi (±Vcc), ngõ vào đảo (-), ngõ vào không đảo (+) của IC khuếch đại thuật toán (Op-Amp).',
      'Thiết lập và vận dụng công thức hệ số khuếch đại mạch khuếch đại đảo, không đảo và so sánh.',
      'Giải thích hiện tượng bão hòa (xén đỉnh) khi |Ura| vượt quá điện áp nguồn nuôi.',
    ],
    keyFormulas: [
      { label: 'Khuếch đại đảo', formula: 'Au = Ura / Uvào = -R_ht / R₁', note: 'Tín hiệu ra ngược pha 180° so với vào' },
      { label: 'Khuếch đại không đảo', formula: 'Au = 1 + (R_ht / R₁)', note: 'Tín hiệu ra cùng pha với tín hiệu vào' },
    ],
    summary:
      'Op-Amp (như LM741, LM358) có hệ số khuếch đại vòng hở cực lớn; khi mắc hồi tiếp âm qua R_ht và R₁ sẽ tạo mạch khuếch đại có độ lợi chính xác và ổn định.',
    competencies: ['NTCN', 'GTCN', 'TKKT'],
    linkedLab: 'opamp',
    quiz: [
      {
        id: 'q19-1',
        question: 'Mạch khuếch đại đảo dùng R1 = 10 kΩ, Rht = 47 kΩ. Nếu Uvào = +1.0 V (nguồn ±12 V), điện áp ra Ura bằng:',
        options: ['+4.7 V', '-4.7 V', '+5.7 V', '-12 V'],
        correctIndex: 1,
        explanation: 'Au = -Rht / R1 = -47 / 10 = -4.7 → Ura = -4.7 × 1.0 = -4.7 V (chưa bị bão hòa).',
        competency: 'TKKT',
      },
      {
        id: 'q19-2',
        question: 'Điều gì xảy ra nếu tính toán lí thuyết |Ura| = 15 V trong khi Op-Amp chỉ được cấp nguồn ±12 V?',
        options: [
          'Op-Amp tự nâng nguồn lên 15 V',
          'Tín hiệu ra bị xén đỉnh (bão hòa) ở mức xấp xỉ ±10.8 V đến ±12 V',
          'Mạch tự chuyển sang chế độ không đảo',
          'Tần số tín hiệu tăng gấp đôi',
        ],
        correctIndex: 1,
        explanation: 'Điện áp ngõ ra Op-Amp không thể vượt quá điện áp nguồn nuôi ±Vcc, dẫn tới hiện tượng bão hòa (clipping).',
        competency: 'DGCN',
      },
    ],
  },
  {
    id: 20,
    chapterId: 7,
    title: 'Bài 20: Thực hành: Mạch khuếch đại đảo',
    objectives: [
      'Lắp ráp, thiết lập thông số R1, Rht và nguồn đối xứng cho mạch khuếch đại đảo dùng IC Op-Amp.',
      'Đo và so sánh đồ thị sóng vào u_in(t) và sóng ra u_out(t) trên dao động kí để kiểm chứng độ lợi và độ lệch pha 180°.',
    ],
    keyFormulas: [
      { label: 'Kiểm chứng thực nghiệm', formula: '|Au_đo| = Ura_đỉnh / Uvào_đỉnh ≈ R_ht / R₁', note: 'Độ lệch pha Δφ = 180°' },
    ],
    summary:
      'Bài thực hành giúp học sinh thao tác trực tiếp thông số R1, Rht, biên độ vào trên phòng Lab Op-Amp, quan sát pha ngược và giới hạn bão hòa nguồn.',
    competencies: ['SDCN', 'TKKT', 'DGCN'],
    linkedLab: 'opamp',
    isPractice: true,
    quiz: [
      {
        id: 'q20-1',
        question: 'Để tăng gấp đôi biên độ tín hiệu ra của mạch khuếch đại đảo mà không đổi R1, cần thay đổi Rht như thế nào?',
        options: ['Giảm Rht đi một nửa', 'Tăng Rht lên gấp đôi', 'Thay Rht bằng tụ điện', 'Đổi cực nguồn Vcc'],
        correctIndex: 1,
        explanation: 'Vì |Au| = Rht / R1 tỉ lệ thuận với Rht, tăng Rht gấp đôi sẽ làm tăng hệ số khuếch đại gấp đôi (trong vùng chưa bão hòa).',
        competency: 'TKKT',
      },
    ],
  },

  // CHƯƠNG VIII: ĐIỆN TỬ SỐ
  {
    id: 21,
    chapterId: 8,
    title: 'Bài 21: Tín hiệu số và các cổng logic cơ bản',
    objectives: [
      'Phân biệt tín hiệu số (mức logic 0 và 1) với tín hiệu tương tự.',
      'Nhận biết kí hiệu, hàm đại số Boole và lập bảng chân lí các cổng NOT, AND, OR, NAND, NOR, XOR.',
    ],
    keyFormulas: [
      { label: 'Các hàm logic cơ bản', formula: 'AND: Y = A·B | OR: Y = A+B | NOT: Y = Ā', note: 'NAND = (A·B)̄ ; NOR = (A+B)̄ ; XOR = A⊕B' },
    ],
    summary:
      'Tín hiệu số chỉ nhận hai trạng thái rời rạc 0 (thấp, 0 V) và 1 (cao, 5 V), được xử lí thông qua các cổng logic cơ bản tích hợp trong họ IC 74HCxx.',
    competencies: ['NTCN', 'GTCN'],
    linkedLab: 'logic',
    quiz: [
      {
        id: 'q21-1',
        question: 'Cổng logic nào cho ngõ ra bằng 0 duy nhất khi TẤT CẢ các ngõ vào đều bằng 1?',
        options: ['AND', 'OR', 'NAND', 'NOR'],
        correctIndex: 2,
        explanation: 'Cổng NAND là phủ định của AND: khi A = 1 và B = 1 thì Y = 0; mọi tổ hợp còn lại Y = 1.',
        competency: 'GTCN',
      },
    ],
  },
  {
    id: 22,
    chapterId: 8,
    title: 'Bài 22: Một số mạch xử lí tín hiệu trong điện tử số',
    objectives: [
      'Hiểu nguyên lí hoạt động của mạch tổ hợp (mạch so sánh, cộng nhị phân, giải mã) và mạch tuần tự cơ bản (Flip-Flop, bộ đếm).',
      'Phân tích bảng chân lí từ sơ đồ ghép nhiều cổng logic.',
    ],
    keyFormulas: [
      { label: 'Mạch cộng bán phần (Half Adder)', formula: 'Sum = A ⊕ B ; Carry = A · B', note: 'Kết hợp 1 cổng XOR và 1 cổng AND' },
    ],
    summary:
      'Kết hợp các cổng logic cơ bản tạo thành các mạch tổ hợp và mạch tuần tự phục vụ tính toán, điều khiển cảnh báo và hiển thị số.',
    competencies: ['NTCN', 'GTCN', 'TKKT'],
    linkedLab: 'logic',
    quiz: [
      {
        id: 'q22-1',
        question: 'Trong mạch cộng bán phần (Half Adder), khi A = 1 và B = 1 thì ngõ ra Tổng (Sum) và Nhớ (Carry) bằng:',
        options: ['Sum = 1, Carry = 0', 'Sum = 0, Carry = 1', 'Sum = 1, Carry = 1', 'Sum = 0, Carry = 0'],
        correctIndex: 1,
        explanation: 'Trong hệ nhị phân: 1 + 1 = 10₂ → Sum = 0, Carry = 1.',
        competency: 'NTCN',
      },
    ],
  },
  {
    id: 23,
    chapterId: 8,
    title: 'Bài 23: Thực hành: Lắp ráp, kiểm tra mạch báo cháy sử dụng các cổng logic cơ bản',
    objectives: [
      'Thiết lập hàm logic cho mạch báo cháy: Y = (S1 + S2 + B) · E kết hợp cảm biến khói, cảm biến nhiệt, nút ấn thử và công tắc cho phép.',
      'Kiểm chứng toàn bộ 16 trạng thái của bảng chân lí và phát hiện lỗi đấu nối sai cổng.',
    ],
    keyFormulas: [
      { label: 'Hàm logic mạch báo cháy', formula: 'Y = (S₁ + S₂ + B) · E', note: 'S1: khói, S2: nhiệt, B: nút khẩn, E: khóa hệ thống' },
    ],
    summary:
      'Mạch báo cháy sử dụng cổng OR gom tín hiệu cảnh báo từ nhiều cảm biến và cổng AND chốt điều kiện cho phép hoạt động (E = 1) để kích hoạt còi và LED báo động.',
    competencies: ['GTCN', 'SDCN', 'TKKT', 'DGCN'],
    linkedLab: 'logic',
    isPractice: true,
    quiz: [
      {
        id: 'q23-1',
        question: 'Với mạch báo cháy Y = (S1 + S2 + B) · E, nếu cảm biến khói S1 = 1 nhưng công tắc cho phép E = 0 thì còi báo động Y có kêu không?',
        options: ['Có (Y = 1)', 'Không (Y = 0)', 'Kêu ngắt quãng', 'Chỉ sáng LED không kêu còi'],
        correctIndex: 1,
        explanation: 'Do ngõ ra đi qua cổng AND với E, khi E = 0 thì Y = 1 · 0 = 0 (hệ thống đang tắt).',
        competency: 'DGCN',
      },
    ],
  },

  // CHƯƠNG IX: VI ĐIỀU KHIỂN
  {
    id: 24,
    chapterId: 9,
    title: 'Bài 24: Khái quát về vi điều khiển',
    objectives: [
      'Trình bày được cấu trúc khối cơ bản của vi điều khiển: CPU, bộ nhớ (Flash, RAM, EEPROM), cổng vào/ra (GPIO), bộ chuyển đổi ADC và PWM.',
      'Phân loại vi điều khiển theo độ rộng dữ liệu (8-bit, 16-bit, 32-bit) và ứng dụng thực tiễn.',
    ],
    keyFormulas: [
      { label: 'Độ phân giải ADC 10-bit', formula: 'ADC = round((V_in / V_ref) · 1023)', note: 'Với V_ref = 5 V, bước lượng tử ≈ 4.89 mV' },
    ],
    summary:
      'Vi điều khiển là một máy tính thu nhỏ trên một vi mạch tích hợp duy nhất, chuyên thực hiện các nhiệm vụ đo lường và điều khiển tự động theo chương trình nạp sẵn.',
    competencies: ['NTCN'],
    linkedLab: 'mcu',
    quiz: [
      {
        id: 'q24-1',
        question: 'Bộ chuyển đổi ADC 10-bit trên vi điều khiển ATmega328P (Vref = 5 V) cho giá trị số xấp xỉ bao nhiêu khi điện áp chân A0 là 2.5 V?',
        options: ['255', '512', '1023', '128'],
        correctIndex: 1,
        explanation: 'ADC = (2.5 / 5.0) × 1023 ≈ 511.5 → 512.',
        competency: 'NTCN',
      },
    ],
  },
  {
    id: 25,
    chapterId: 9,
    title: 'Bài 25: Bo mạch lập trình vi điều khiển',
    objectives: [
      'Nhận diện các khối chức năng trên bo mạch Arduino Uno (ATmega328P, chân Digital, chân PWM ~, chân Analog A0–A5, cổng USB, nguồn 5V/3.3V).',
      'Viết và đọc hiểu cấu trúc chương trình gồm setup() và loop(), các hàm pinMode, analogRead, analogWrite.',
    ],
    keyFormulas: [
      { label: 'Hệ số độ rộng xung PWM (8-bit)', formula: 'Duty (%) = (PWM_val / 255) · 100%', note: 'analogWrite(pin, 0..255) trên chân ~3,5,6,9,10,11' },
    ],
    summary:
      'Bo mạch lập trình vi điều khiển (tiêu biểu là Arduino Uno) tích hợp sẵn mạch nạp USB, ổn áp nguồn và các hàng chân mở rộng giúp học sinh lập trình và thử nghiệm nhanh.',
    competencies: ['GTCN', 'SDCN'],
    linkedLab: 'mcu',
    quiz: [
      {
        id: 'q25-1',
        question: 'Lệnh analogWrite(9, 128) trên Arduino Uno tạo ra xung PWM có hệ số công tác (Duty Cycle) xấp xỉ bao nhiêu?',
        options: ['25%', '50%', '75%', '100%'],
        correctIndex: 1,
        explanation: 'Duty = (128 / 255) × 100% ≈ 50.2%.',
        competency: 'SDCN',
      },
    ],
  },
  {
    id: 26,
    chapterId: 9,
    title: 'Bài 26: Thực hành: Thiết kế, lắp ráp, kiểm tra mạch tự động điều chỉnh cường độ sáng của LED theo môi trường xung quanh',
    objectives: [
      'Thiết kế mạch cầu phân áp quang trở LDR nối vào chân A0 và mạch LED nối chân PWM 9 của Arduino Uno.',
      'Lập trình thuật toán đọc ADC từ cảm biến ánh sáng và điều chỉnh PWM sao cho môi trường càng tối thì LED càng sáng.',
      'Đánh giá đáp ứng thực tế của dạng sóng PWM và dòng điện qua LED.',
    ],
    keyFormulas: [
      { label: 'Điện áp cầu phân áp LDR', formula: 'V_A0 = 5 · R_cố_định / (R_LDR + R_cố_định)', note: 'Trời tối → R_LDR tăng → V_A0 giảm → tăng PWM' },
      { label: 'Ánh xạ PWM ngược', formula: 'PWM = map(ADC, 0, Ngưỡng, 255, 0)', note: 'Điều khiển mượt cường độ sáng LED' },
    ],
    summary:
      'Bài thực hành tổng hợp toàn bộ kiến thức điện tử và lập trình vi điều khiển: đọc tín hiệu tương tự từ cảm biến ánh sáng LDR và điều khiển công suất LED tiết kiệm điện bằng PWM.',
    competencies: ['NTCN', 'GTCN', 'SDCN', 'DGCN', 'TKKT'],
    linkedLab: 'mcu',
    isPractice: true,
    quiz: [
      {
        id: 'q26-1',
        question: 'Trong mạch cầu phân áp 5V → LDR → A0 → R(10kΩ) → GND, khi ánh sáng môi trường giảm (trời tối dần), điều gì xảy ra?',
        options: [
          'R_LDR giảm, điện áp V_A0 tăng',
          'R_LDR tăng, điện áp V_A0 giảm, vi điều khiển tăng độ rộng xung PWM để LED sáng mạnh hơn',
          'R_LDR không đổi, LED luôn sáng 100%',
          'Cần ngắt chân GND để tăng độ sáng',
        ],
        correctIndex: 1,
        explanation: 'Quang trở (LDR) có điện trở tăng mạnh khi trời tối, kéo V_A0 giảm xuống; chương trình phát hiện ADC thấp và tăng Duty Cycle PWM cho LED.',
        competency: 'TKKT',
      },
    ],
  },
];
