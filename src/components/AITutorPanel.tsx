import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  ImagePlus,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AiConnectionStatus, SimTelemetrySnapshot, TutorMode } from '../types/electrolab';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mode?: TutorMode;
  imagePreview?: string;
  timestamp: string;
}

interface AITutorPanelProps {
  telemetry: SimTelemetrySnapshot | null;
  aiStatus: AiConnectionStatus;
  onRecheckStatus: () => void;
  externalPrompt?: { text: string; mode: TutorMode; nonce: number } | null;
  onClose?: () => void;
  compactHeader?: boolean;
}

const TUTOR_MODES: { id: TutorMode; label: string; shortPrompt: string }[] = [
  { id: 'explain', label: 'Giải thích', shortPrompt: 'Hãy giải thích nguyên lí vật lí và công thức của mô phỏng hiện tại.' },
  { id: 'guide', label: 'Hướng dẫn', shortPrompt: 'Hướng dẫn từng bước thực hành bài này với các thông số đang đặt.' },
  { id: 'debug', label: 'Tìm lỗi', shortPrompt: 'Kiểm tra giúp em xem mạch hoặc thông số hiện tại có lỗi hay rủi ro gì không.' },
  { id: 'challenge', label: 'Thử thách', shortPrompt: 'Đặt cho em một câu hỏi thử thách ngắn gắn với mạch em đang chạy.' },
  { id: 'evaluate', label: 'Đánh giá', shortPrompt: 'Nhận xét kết quả đo hiện tại và gợi ý cách cải thiện năng lực công nghệ.' },
];

const STATUS_META: Record<AiConnectionStatus, { label: string; className: string }> = {
  checking: {
    label: 'Đang kiểm tra kết nối AI…',
    className: 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700',
  },
  connected: {
    label: 'Gia sư AI đã kết nối',
    className: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800',
  },
  not_configured: {
    label: 'Chưa cấu hình khóa AI',
    className: 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800',
  },
  disconnected: {
    label: 'Mất kết nối máy chủ AI',
    className: 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800',
  },
  quota_exceeded: {
    label: 'AI hết hạn mức tạm thời',
    className: 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800',
  },
};

export const AITutorPanel: React.FC<AITutorPanelProps> = ({
  telemetry,
  aiStatus,
  onRecheckStatus,
  externalPrompt,
  onClose,
  compactHeader = false,
}) => {
  const [mode, setMode] = useState<TutorMode>('guide');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [attachedImage, setAttachedImage] = useState<{ base64: string; mimeType: string; preview: string; name: string } | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Xin chào! Tôi là ELECTRO AI — Gia sư Công nghệ 12 (Điện – Điện tử). Bạn có thể chỉnh thông số trên mô phỏng, tải ảnh mạch điện hoặc chọn một chế độ hỗ trợ bên trên để cùng phân tích nhé.',
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const speakVietnamese = (text: string) => {
    if (!speechSupported || !voiceEnabled) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text.replace(/[*#`]/g, '').slice(0, 600));
      utter.lang = 'vi-VN';
      utter.rate = 1.02;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore speech synthesis errors
    }
  };

  const sendMessage = async (overrideText?: string, overrideMode?: TutorMode) => {
    const textToSend = (overrideText ?? input).trim();
    const activeMode = overrideMode ?? mode;
    if (!textToSend && !attachedImage) return;
    if (loading) return;

    setErrorMsg(null);
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: textToSend || 'Nhờ gia sư phân tích hình ảnh mạch điện em vừa tải lên.',
      mode: activeMode,
      imagePreview: attachedImage?.preview,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    if (!overrideText) setInput('');
    const imagePayload = attachedImage
      ? { base64: attachedImage.base64, mimeType: attachedImage.mimeType }
      : undefined;
    setAttachedImage(null);
    setLoading(true);

    try {
      const resp = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: activeMode,
          message: userMsg.text,
          telemetry,
          history: nextHistory,
          imageBase64: imagePayload?.base64,
          imageMimeType: imagePayload?.mimeType,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.reply) {
        throw new Error(data?.error || 'Không nhận được phản hồi từ máy chủ AI.');
      }
      const replyMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        mode: activeMode,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, replyMsg]);
      speakVietnamese(data.reply);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi kết nối Gia sư AI.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  // Triggered when user clicks "Hỏi gia sư AI" or "Nhờ AI giải thích mã" from center stage
  useEffect(() => {
    if (!externalPrompt || !externalPrompt.text) return;
    setMode(externalPrompt.mode);
    void sendMessage(externalPrompt.text, externalPrompt.mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalPrompt?.nonce]);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const allowed = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setErrorMsg('Chỉ hỗ trợ ảnh định dạng PNG, JPG hoặc WEBP.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setErrorMsg('Kích thước ảnh vượt quá giới hạn 4MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      setAttachedImage({ base64, mimeType: file.type, preview: dataUrl, name: file.name });
      setErrorMsg(null);
    };
    reader.readAsDataURL(file);
  };

  const statusInfo = STATUS_META[aiStatus];

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/95 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0">
              <Bot className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Gia sư ELECTRO AI 1 kèm 1
              </h3>
              {!compactHeader && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  Đồng bộ trực tiếp thông số mô phỏng
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {speechSupported && (
              <button
                type="button"
                onClick={() => {
                  if (voiceEnabled) window.speechSynthesis.cancel();
                  setVoiceEnabled((v) => !v);
                }}
                title={voiceEnabled ? 'Tắt đọc giọng nói tiếng Việt' : 'Bật đọc giọng nói tiếng Việt'}
                className={`p-1.5 rounded-lg border text-xs ${
                  voiceEnabled
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                setMessages([
                  {
                    id: 'welcome',
                    role: 'assistant',
                    text: 'Đã làm mới cuộc trò chuyện. Bạn cần ELECTRO AI hỗ trợ gì ở bài thực hành này?',
                    timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
                  },
                ])
              }
              title="Xóa hội thoại"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                title="Thu gọn bảng Gia sư AI"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Verified real AI status bar */}
        <div className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium ${statusInfo.className}`}>
          <span className="truncate">{statusInfo.label}</span>
          <button
            type="button"
            onClick={onRecheckStatus}
            className="inline-flex items-center gap-1 underline hover:opacity-80 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3 h-3" />
            Kiểm tra lại
          </button>
        </div>

        {/* 5 Tutor Mode Buttons */}
        <div className="grid grid-cols-5 gap-1">
          {TUTOR_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`py-1.5 px-1 rounded-md text-[11px] font-semibold transition-colors truncate ${
                mode === m.id
                  ? 'bg-sky-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Telemetry Context Strip */}
      {telemetry && (
        <div className="px-3.5 py-2 bg-slate-100/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
              Bài #{telemetry.simId}: {telemetry.simTitle}
            </span>
            <span className={`font-mono font-bold shrink-0 ${telemetry.powerOn ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>
              {telemetry.powerOn ? 'ON' : 'OFF'}
            </span>
          </div>
          {telemetry.faults.length > 0 && (
            <div className="text-rose-600 dark:text-rose-400 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{telemetry.faults[0].message}</span>
            </div>
          )}
        </div>
      )}

      {/* Messages area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3.5 space-y-3 min-h-[260px]">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {m.imagePreview && (
                <img
                  src={m.imagePreview}
                  alt="Ảnh mạch điện đính kèm"
                  className="max-h-36 rounded-lg mb-2 border border-white/20"
                />
              )}
              {m.text}
            </div>
            <span className="text-[10px] text-slate-400 mt-1 px-1">{m.timestamp}</span>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 px-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600" />
            ELECTRO AI đang phân tích thông số mạch…
          </div>
        )}

        {errorMsg && (
          <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Quick Action Prompts */}
      <div className="px-3 py-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-1.5 bg-slate-50/70 dark:bg-slate-900">
        {TUTOR_MODES.slice(0, 3).map((m) => (
          <button
            key={m.id}
            type="button"
            disabled={loading}
            onClick={() => {
              setMode(m.id);
              void sendMessage(m.shortPrompt, m.id);
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-400"
          >
            <Sparkles className="w-3 h-3 text-sky-500" />
            {m.label} nhanh
          </button>
        ))}
      </div>

      {/* Input Composer */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
        {attachedImage && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-xs">
            <span className="truncate text-sky-800 dark:text-sky-200">Ảnh: {attachedImage.name}</span>
            <button
              type="button"
              onClick={() => setAttachedImage(null)}
              className="text-slate-500 hover:text-rose-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex items-end gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleImagePick}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Tải ảnh mạch điện (PNG/JPG/WEBP, tối đa 4MB)"
            className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <ImagePlus className="w-4 h-4" />
          </button>
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendMessage();
              }
            }}
            placeholder="Nhập câu hỏi về mạch điện, công thức hoặc lỗi đang gặp…"
            className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 resize-none focus:outline-none focus:border-sky-500"
          />
          <button
            type="button"
            disabled={loading || (!input.trim() && !attachedImage)}
            onClick={() => void sendMessage()}
            className="p-2.5 rounded-lg bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-40 shrink-0"
            title="Gửi câu hỏi"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
