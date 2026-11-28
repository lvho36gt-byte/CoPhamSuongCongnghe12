import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import mammoth from 'mammoth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const ALLOWED_DOC_MIMES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);

const MAX_BASE64_LENGTH = 14 * 1024 * 1024; // ~10MB decoded file

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeShortString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\0/g, '').trim().slice(0, maxLen);
}

async function callGeminiWithRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 700 * Math.pow(2, attempt - 1)));
    }
  }
  throw lastErr;
}

function formatGeminiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : 'Lỗi kết nối AI.';
  if (raw.includes('503') || raw.includes('UNAVAILABLE')) {
    return 'Dịch vụ Gemini AI đang tạm thời quá tải (503). Vui lòng thử lại sau vài giây.';
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return 'Đã vượt giới hạn lượt gọi Gemini API (429). Vui lòng chờ hoặc kiểm tra gói API trong Settings > Secrets.';
  }
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return 'Khóa GEMINI_API_KEY không hợp lệ hoặc không có quyền truy cập. Vui lòng kiểm tra mục Settings > Secrets.';
  }
  return raw;
}

const SIMULATION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: 'Tên ngắn gọn của mô phỏng bằng tiếng Việt.' },
    lessonRef: { type: Type.STRING, description: 'Bài học tương ứng trong SGK Công nghệ 12 Kết nối tri thức (vd: Bài 19 – Khuếch đại thuật toán).' },
    templateType: {
      type: Type.STRING,
      description: 'Một trong 5 loại mẫu mô phỏng được hỗ trợ: dc-circuit, ac-3phase, opamp, logic-gate, mcu-pwm.',
    },
    objective: { type: Type.STRING, description: 'Mục tiêu học tập ngắn gọn của mô phỏng.' },
    description: { type: Type.STRING, description: 'Mô tả nguyên lí mạch và hiện tượng quan sát được.' },
    formulas: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Danh sách 2 đến 4 công thức kĩ thuật chính xác.',
    },
    guidedSteps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 đến 5 bước hướng dẫn học sinh thực hành tương tác.',
    },
    parameters: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          key: { type: Type.STRING },
          label: { type: Type.STRING },
          unit: { type: Type.STRING },
          min: { type: Type.NUMBER },
          max: { type: Type.NUMBER },
          step: { type: Type.NUMBER },
          defaultValue: { type: Type.NUMBER },
        },
        required: ['key', 'label', 'unit', 'min', 'max', 'step', 'defaultValue'],
      },
      description: 'Các thông số điều khiển bằng thanh trượt tương ứng đúng với templateType.',
    },
    quizQuestion: {
      type: Type.OBJECT,
      properties: {
        question: { type: Type.STRING },
        options: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        correctIndex: { type: Type.INTEGER },
        explanation: { type: Type.STRING },
      },
      required: ['question', 'options', 'correctIndex', 'explanation'],
    },
  },
  required: [
    'title',
    'lessonRef',
    'templateType',
    'objective',
    'description',
    'formulas',
    'guidedSteps',
    'parameters',
  ],
};

function normalizeTemplateType(raw: unknown): 'dc-circuit' | 'ac-3phase' | 'opamp' | 'logic-gate' | 'mcu-pwm' {
  const valid = ['dc-circuit', 'ac-3phase', 'opamp', 'logic-gate', 'mcu-pwm'] as const;
  if (typeof raw === 'string' && (valid as readonly string[]).includes(raw)) {
    return raw as (typeof valid)[number];
  }
  return 'dc-circuit';
}

function defaultParametersForTemplate(templateType: 'dc-circuit' | 'ac-3phase' | 'opamp' | 'logic-gate' | 'mcu-pwm') {
  switch (templateType) {
    case 'opamp':
      return [
        { key: 'r1', label: 'Điện trở vào R1', unit: 'kΩ', min: 1, max: 50, step: 1, defaultValue: 10 },
        { key: 'rf', label: 'Điện trở hồi tiếp Rht', unit: 'kΩ', min: 1, max: 100, step: 1, defaultValue: 30 },
        { key: 'vin', label: 'Biên độ tín hiệu vào Uin', unit: 'V', min: 0.2, max: 5, step: 0.1, defaultValue: 1.5 },
        { key: 'vcc', label: 'Nguồn nuôi ±Vcc', unit: 'V', min: 5, max: 18, step: 1, defaultValue: 12 },
      ];
    case 'ac-3phase':
      return [
        { key: 'up', label: 'Điện áp pha Up', unit: 'V', min: 100, max: 240, step: 10, defaultValue: 220 },
        { key: 'rLoad', label: 'Điện trở tải pha R', unit: 'Ω', min: 10, max: 200, step: 5, defaultValue: 44 },
        { key: 'cosPhi', label: 'Hệ số công suất cosφ', unit: '', min: 0.5, max: 1, step: 0.05, defaultValue: 0.85 },
        { key: 'modeDelta', label: 'Kiểu nối (0: Sao Y, 1: Tam giác Δ)', unit: '', min: 0, max: 1, step: 1, defaultValue: 0 },
      ];
    case 'logic-gate':
      return [
        { key: 'inA', label: 'Ngõ vào A (Cảm biến khói)', unit: 'logic', min: 0, max: 1, step: 1, defaultValue: 1 },
        { key: 'inB', label: 'Ngõ vào B (Cảm biến nhiệt)', unit: 'logic', min: 0, max: 1, step: 1, defaultValue: 0 },
        { key: 'inC', label: 'Ngõ vào C (Cho phép hoạt động)', unit: 'logic', min: 0, max: 1, step: 1, defaultValue: 1 },
      ];
    case 'mcu-pwm':
      return [
        { key: 'lux', label: 'Cường độ sáng môi trường', unit: 'lux', min: 10, max: 1000, step: 10, defaultValue: 180 },
        { key: 'rFixed', label: 'Điện trở phân áp R', unit: 'kΩ', min: 1, max: 50, step: 1, defaultValue: 10 },
        { key: 'threshold', label: 'Ngưỡng ADC bật LED', unit: 'ADC', min: 100, max: 900, step: 10, defaultValue: 550 },
      ];
    default:
      return [
        { key: 'vSource', label: 'Nguồn điện áp DC', unit: 'V', min: 1, max: 24, step: 0.5, defaultValue: 9 },
        { key: 'rSeries', label: 'Điện trở hạn dòng R1', unit: 'Ω', min: 100, max: 2200, step: 10, defaultValue: 330 },
        { key: 'rLoad', label: 'Điện trở tải R2', unit: 'Ω', min: 50, max: 2000, step: 10, defaultValue: 470 },
      ];
  }
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16mb' }));

  // Basic security headers suitable for iframe preview
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req, res) => {
    const aiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim() && process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY');
    res.json({
      status: 'ok',
      version: '2.0.0',
      aiConfigured,
      serverTime: new Date().toISOString(),
    });
  });

  app.post('/api/ai/generate-simulation', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng thiết lập khóa API trong mục Settings > Secrets để sử dụng tính năng AI tạo mô phỏng.',
          code: 'AI_KEY_MISSING',
        });
        return;
      }

      const prompt = sanitizeShortString(req.body?.prompt, 4000);
      const fileName = sanitizeShortString(req.body?.fileName, 200);
      const fileMimeType = sanitizeShortString(req.body?.fileMimeType, 120);
      const fileBase64 = typeof req.body?.fileBase64 === 'string' ? req.body.fileBase64 : '';

      if (!prompt && !fileBase64) {
        res.status(400).json({ error: 'Vui lòng nhập yêu cầu tiếng Việt hoặc tải lên tệp ảnh, Word (.docx), PDF.' });
        return;
      }

      if (fileBase64 && fileBase64.length > MAX_BASE64_LENGTH) {
        res.status(413).json({ error: 'Tệp tải lên vượt quá giới hạn 10MB.' });
        return;
      }

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      let extractedDocText = '';

      if (fileBase64 && fileMimeType) {
        if (
          fileMimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
          fileName.toLowerCase().endsWith('.docx')
        ) {
          const buffer = Buffer.from(fileBase64, 'base64');
          const result = await mammoth.extractRawText({ buffer });
          extractedDocText = result.value.trim().slice(0, 14000);
          if (!extractedDocText) {
            res.status(400).json({ error: 'Không trích xuất được nội dung văn bản từ tệp Word (.docx).' });
            return;
          }
        } else if (fileMimeType === 'text/plain' || fileName.toLowerCase().endsWith('.txt')) {
          extractedDocText = Buffer.from(fileBase64, 'base64').toString('utf-8').trim().slice(0, 14000);
        } else if (ALLOWED_IMAGE_MIMES.has(fileMimeType) || fileMimeType === 'application/pdf') {
          parts.push({
            inlineData: {
              mimeType: fileMimeType,
              data: fileBase64,
            },
          });
        } else if (!ALLOWED_DOC_MIMES.has(fileMimeType)) {
          res.status(400).json({
            error: 'Định dạng tệp chưa được hỗ trợ. Hỗ trợ: PNG, JPG, WEBP, PDF, DOCX, TXT.',
          });
          return;
        }
      }

      const instructionText = [
        'Hãy phân tích yêu cầu/tài liệu sau để tạo một cấu hình mô phỏng tương tác chuẩn SGK Công nghệ 12 (Công nghệ Điện – Điện tử, Kết nối tri thức với cuộc sống).',
        'Chọn đúng templateType trong 5 mẫu được hệ thống hỗ trợ xuất HTML5 độc lập:',
        '- "dc-circuit": Mạch điện một chiều, định luật Ohm, cầu phân áp, LED hạn dòng, nguồn DC. Các khóa parameter bắt buộc dùng: vSource, rSeries, rLoad.',
        '- "ac-3phase": Mạch xoay chiều ba pha nối sao Y / tam giác Δ. Các khóa parameter bắt buộc dùng: up, rLoad, cosPhi, modeDelta.',
        '- "opamp": Khuếch đại thuật toán (khuếch đại đảo, không đảo, bão hòa nguồn ±Vcc). Các khóa parameter bắt buộc dùng: r1, rf, vin, vcc.',
        '- "logic-gate": Cổng logic cơ bản (AND, OR, NOT, NAND, NOR, XOR) và mạch báo cháy tổ hợp. Các khóa parameter bắt buộc dùng: inA, inB, inC.',
        '- "mcu-pwm": Vi điều khiển đọc cảm biến ánh sáng quang trở LDR (ADC) điều khiển độ sáng LED bằng PWM. Các khóa parameter bắt buộc dùng: lux, rFixed, threshold.',
        prompt ? `\nYêu cầu giáo viên:\n${prompt}` : '',
        extractedDocText ? `\nNội dung trích từ tệp ${fileName || 'tài liệu'}:\n${extractedDocText}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      parts.push({ text: instructionText });

      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts },
          config: {
            systemInstruction:
              'Bạn là chuyên gia kĩ thuật điện – điện tử và sư phạm môn Công nghệ 12 (bộ sách Kết nối tri thức với cuộc sống). Luôn trả về JSON chính xác, công thức đúng chuẩn vật lí/kĩ thuật điện Việt Nam, ngôn ngữ tiếng Việt rõ ràng, ngắn gọn, không bịa số liệu.',
            responseMimeType: 'application/json',
            responseSchema: SIMULATION_SCHEMA,
          },
        })
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Mô hình AI không trả về dữ liệu. Vui lòng thử lại.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      const templateType = normalizeTemplateType(parsed.templateType);
      const fallbackParams = defaultParametersForTemplate(templateType);
      const safeParams =
        Array.isArray(parsed.parameters) && parsed.parameters.length > 0
          ? parsed.parameters.map((p: Record<string, unknown>, idx: number) => {
              const fb = fallbackParams[idx] ?? fallbackParams[0];
              const min = Number.isFinite(Number(p.min)) ? Number(p.min) : fb.min;
              const max = Number.isFinite(Number(p.max)) && Number(p.max) > min ? Number(p.max) : Math.max(min + 1, fb.max);
              const step = Number.isFinite(Number(p.step)) && Number(p.step) > 0 ? Number(p.step) : fb.step;
              const defVal = Number.isFinite(Number(p.defaultValue))
                ? Math.min(max, Math.max(min, Number(p.defaultValue)))
                : fb.defaultValue;
              return {
                key: sanitizeShortString(p.key, 40) || fb.key,
                label: sanitizeShortString(p.label, 80) || fb.label,
                unit: sanitizeShortString(p.unit, 20),
                min,
                max,
                step,
                defaultValue: defVal,
              };
            })
          : fallbackParams;

      res.json({
        simulation: {
          title: sanitizeShortString(parsed.title, 140) || 'Mô phỏng mạch Công nghệ 12',
          lessonRef: sanitizeShortString(parsed.lessonRef, 140) || 'SGK Công nghệ 12 – Kết nối tri thức',
          templateType,
          objective: sanitizeShortString(parsed.objective, 400),
          description: sanitizeShortString(parsed.description, 1000),
          formulas: Array.isArray(parsed.formulas)
            ? parsed.formulas.map((f: unknown) => sanitizeShortString(f, 200)).filter(Boolean).slice(0, 6)
            : [],
          guidedSteps: Array.isArray(parsed.guidedSteps)
            ? parsed.guidedSteps.map((s: unknown) => sanitizeShortString(s, 300)).filter(Boolean).slice(0, 6)
            : [],
          parameters: safeParams,
          quizQuestion:
            parsed.quizQuestion &&
            typeof parsed.quizQuestion.question === 'string' &&
            Array.isArray(parsed.quizQuestion.options) &&
            parsed.quizQuestion.options.length >= 2
              ? {
                  question: sanitizeShortString(parsed.quizQuestion.question, 300),
                  options: parsed.quizQuestion.options.map((o: unknown) => sanitizeShortString(o, 180)).slice(0, 4),
                  correctIndex: Math.min(
                    parsed.quizQuestion.options.length - 1,
                    Math.max(0, Number(parsed.quizQuestion.correctIndex) || 0)
                  ),
                  explanation: sanitizeShortString(parsed.quizQuestion.explanation, 400),
                }
              : undefined,
        },
        extractedDocPreview: extractedDocText ? extractedDocText.slice(0, 280) : undefined,
      });
    } catch (err: unknown) {
      console.error('[AI generate-simulation error]', err instanceof Error ? err.message : err);
      res.status(502).json({
        error: formatGeminiError(err),
      });
    }
  });

  app.post('/api/ai/analyze-circuit', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Bộ phát hiện lỗi vật lí cục bộ vẫn đang hoạt động bình thường.',
          code: 'AI_KEY_MISSING',
        });
        return;
      }

      const summary = sanitizeShortString(req.body?.circuitSummary, 5000);
      if (!summary) {
        res.status(400).json({ error: 'Thiếu dữ liệu mạch điện để phân tích.' });
        return;
      }

      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Phân tích mạch điện sau của học sinh lớp 12, chỉ ra nguyên nhân lỗi (nếu có), giải thích theo định luật Ohm/Kirchhoff và đề xuất cách khắc phục cụ thể trong 4-6 gạch đầu dòng ngắn gọn bằng tiếng Việt:\n\n${summary}`,
          config: {
            systemInstruction:
              'Bạn là kĩ sư điện tử và giáo viên Công nghệ 12. Trả lời trực diện, chính xác theo thông số đo thực tế được cung cấp, không bịa đặt linh kiện không có trong sơ đồ.',
          },
        })
      );

      res.json({ analysis: (response.text ?? '').trim() });
    } catch (err: unknown) {
      res.status(502).json({ error: formatGeminiError(err) });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ELECTROLAB 12 AI 2.0 server running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start ELECTROLAB 12 AI server:', err);
  process.exit(1);
});
