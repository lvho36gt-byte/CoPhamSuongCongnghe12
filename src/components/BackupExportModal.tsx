import React, { useState } from 'react';
import { Download, Upload, X } from 'lucide-react';
import { AppStoreData } from '../types/electrolab';
import { exportBackupJson } from '../utils/exporters';
import { mergeStores, normalizeStore } from '../utils/storage';

interface BackupExportModalProps {
  open: boolean;
  store: AppStoreData;
  onClose: () => void;
  onRestoreStore: (next: AppStoreData) => void;
}

export const BackupExportModal: React.FC<BackupExportModalProps> = ({
  open,
  store,
  onClose,
  onRestoreStore,
}) => {
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  if (!open) return null;

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const payload = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
        const next = restoreMode === 'merge' ? mergeStores(store, payload) : normalizeStore(payload);
        onRestoreStore(next);
        setMessage({
          type: 'ok',
          text:
            restoreMode === 'merge'
              ? `Đã hợp nhất an toàn dữ liệu (${next.savedSimulations.length} mô phỏng, ${next.savedCircuits.length} mạch tự thiết kế). Không mất dữ liệu hiện tại.`
              : `Đã khôi phục dữ liệu từ tệp sao lưu (${next.savedSimulations.length} mô phỏng, ${next.savedCircuits.length} mạch tự thiết kế).`,
        });
      } catch {
        setMessage({ type: 'err', text: 'Tệp sao lưu JSON không hợp lệ hoặc bị hỏng định dạng.' });
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 id="backup-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
              Sao lưu &amp; khôi phục dữ liệu
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Hiện đang lưu: {store.savedSimulations.length} mô phỏng · {store.savedCircuits.length} mạch tự thiết kế · {new Set(store.assessments.map((a) => a.lessonId)).size}/26 bài đã luyện tập
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <button
            type="button"
            onClick={() => {
              exportBackupJson(store);
              setMessage({ type: 'ok', text: 'Đã tải xuống tệp sao lưu JSON.' });
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-sky-600 text-white hover:bg-slate-800 dark:hover:bg-sky-700"
          >
            <Download className="w-4 h-4" />
            Tải tệp sao lưu toàn bộ (.json)
          </button>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300 pt-1">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="restoreMode"
                checked={restoreMode === 'merge'}
                onChange={() => setRestoreMode('merge')}
              />
              Hợp nhất (Giữ nguyên dữ liệu hiện có — Khuyên dùng)
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="restoreMode"
                checked={restoreMode === 'replace'}
                onChange={() => setRestoreMode('replace')}
              />
              Ghi đè toàn bộ
            </label>
          </div>

          <label className="flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border border-dashed border-slate-300 dark:border-slate-700 hover:border-sky-500 cursor-pointer text-slate-700 dark:text-slate-200">
            <Upload className="w-4 h-4 text-sky-600" />
            Chọn tệp sao lưu .json để khôi phục
            <input type="file" accept="application/json,.json" onChange={handleImportJson} className="hidden" />
          </label>

          {message && (
            <div
              className={`p-3 rounded-lg text-xs border ${
                message.type === 'ok'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-900 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-900 dark:text-rose-200'
              }`}
            >
              {message.text}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
