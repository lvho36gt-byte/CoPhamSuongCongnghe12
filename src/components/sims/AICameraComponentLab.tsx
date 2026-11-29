import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, CameraOff, CheckCircle2, FileUp, RefreshCw, Sparkles, Trophy } from 'lucide-react';
import { decodeResistorBands, RESISTOR_COLORS } from '../../engine/specializedSolvers';
import { SimTelemetrySnapshot } from '../../types/electrolab';

interface RecognitionResult {
  confident: boolean;
  insufficientInfoReason?: string;
  componentName: string;
  category: string;
  schematicSymbol: string;
  identifyingFeatures: string;
  functionPurpose: string;
  detectedParameters: string;
  workingPrinciple: string;
  realWorldApplications: string;
  relatedLesson: string;
  suggestedSimulationId: number;
  detectedResistorBands: string[];
}

interface AICameraComponentLabProps {
  simId: number;
  simTitle: string;
  onJumpToSim: (simId: number) => void;
  onTelemetry: (t: SimTelemetrySnapshot) => void;
  onTrialEvent: () => void;
}

const COMPONENT_GAME_ITEMS = [
  {
    name: 'Điện trở 4 vòng màu',
    symbol: 'Hình chữ nhật có hai đầu dây, kí hiệu R',
    clue: 'Thân hình trụ nhỏ có các vạch màu chuẩn IEC, không phân cực, dùng hạn dòng và phân áp.',
    options: ['Điện trở', 'Tụ hóa', 'Transistor NPN', 'Cuộn cảm'],
    correct: 0,
  },
  {
    name: 'Diode phát quang (LED)',
    symbol: 'Tam giác + vạch ngang kèm 2 mũi tên phát sáng ra ngoài',
    clue: 'Có hai chân dài (Anode +) và ngắn (Cathode −), phát sáng khi phân cực thuận qua điện trở hạn dòng.',
    options: ['Tụ gốm 104', 'Đèn LED', 'Rơ-le điện từ', 'Biến trở'],
    correct: 1,
  },
  {
    name: 'Transistor lưỡng cực NPN',
    symbol: 'Ba cực B, C, E với mũi tên ở cực E hướng ra ngoài',
    clue: 'Linh kiện bán dẫn 3 chân (B-C-E), hoạt động như công tắc điện tử hoặc tầng khuếch đại dòng.',
    options: ['IC 74HC08', 'Diode 1N4007', 'Transistor NPN', 'Quang trở LDR'],
    correct: 2,
  },
  {
    name: 'Quang trở (LDR)',
    symbol: 'Điện trở trong vòng tròn kèm 2 mũi tên ánh sáng chiếu vào',
    clue: 'Mặt cảm quang có đường zích zắc màu đỏ nâu; điện trở giảm mạnh khi trời sáng.',
    options: ['Cảm biến siêu âm', 'Tụ điện', 'Cuộn cảm', 'Quang trở LDR'],
    correct: 3,
  },
  {
    name: 'Tụ điện gốm (104)',
    symbol: 'Hai vạch song song bằng nhau, kí hiệu C',
    clue: 'Thân dẹt tròn màu cam/vàng ghi 3 chữ số (vd 104 = 100 nF), lọc nhiễu và nạp phóng điện.',
    options: ['Tụ điện gốm', 'Điện trở', 'Diode Zener', 'Bo mạch Arduino'],
    correct: 0,
  },
];

export const AICameraComponentLab: React.FC<AICameraComponentLabProps> = ({
  simId,
  simTitle,
  onJumpToSim,
  onTelemetry,
  onTrialEvent,
}) => {
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imagePayload, setImagePayload] = useState<{ base64: string; mimeType: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<RecognitionResult | null>(null);

  // User-verified resistor bands before calculating resistance
  const [editableBands, setEditableBands] = useState<string[]>(['brown', 'black', 'red', 'gold']);
  const [bandsConfirmed, setBandsConfirmed] = useState(false);

  // Interactive Component Recognition Game
  const [gameIdx, setGameIdx] = useState(0);
  const [pickedOpt, setPickedOpt] = useState<number | null>(null);
  const [gameCorrect, setGameCorrect] = useState(0);
  const [gameAnswered, setGameAnswered] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Trình duyệt hiện tại không hỗ trợ truy cập Camera. Bạn hãy dùng nút "Tải ảnh linh kiện" bên cạnh.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCameraError('Chưa được cấp quyền Camera hoặc thiết bị không có Camera. Bạn có thể tải ảnh từ máy tính/điện thoại để nhận diện.');
    }
  };

  const captureFromCamera = () => {
    const v = videoRef.current;
    if (!v || v.videoWidth === 0) return;
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(1024, v.videoWidth);
    canvas.height = Math.round((canvas.width / v.videoWidth) * v.videoHeight);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    setPreviewUrl(dataUrl);
    setImagePayload({ base64: dataUrl.split(',')[1], mimeType: 'image/jpeg' });
    setResult(null);
    setApiError(null);
    stopCamera();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setApiError('Ảnh vượt quá 10 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl.includes(',')) return;
      setPreviewUrl(dataUrl);
      setImagePayload({ base64: dataUrl.split(',')[1], mimeType: file.type || 'image/jpeg' });
      setResult(null);
      setApiError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleRecognize = async () => {
    if (!imagePayload) return;
    setLoading(true);
    setApiError(null);
    setBandsConfirmed(false);
    try {
      const res = await fetch('/api/ai/recognize-component', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imagePayload.base64,
          imageMimeType: imagePayload.mimeType,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setApiError(data.error || 'Không thể nhận diện ảnh linh kiện.');
      } else {
        const r = data.result as RecognitionResult;
        setResult(r);
        if (r.detectedResistorBands && r.detectedResistorBands.length >= 4) {
          setEditableBands(r.detectedResistorBands.slice(0, 5));
        }
        onTrialEvent();
      }
    } catch {
      setApiError('Mất kết nối tới máy chủ nhận diện AI.');
    } finally {
      setLoading(false);
    }
  };

  const bandCount: 4 | 5 = editableBands.length >= 5 ? 5 : 4;
  const confirmedResistor = useMemo(
    () => decodeResistorBands(editableBands, bandCount),
    [editableBands, bandCount]
  );

  useEffect(() => {
    onTelemetry({
      simId,
      simTitle,
      lessonRef: 'SGK Công nghệ 12 – Bài 15 & Bài 16',
      powerOn: true,
      components: result ? [result.componentName, result.category] : ['AI Camera linh kiện', 'Trò chơi nhận diện'],
      parameters: {
        'Trạng thái Camera': cameraActive ? 'Đang mở' : 'Đang tắt',
        'Điểm trò chơi': `${gameCorrect}/${gameAnswered}`,
      },
      measurements: [
        { label: 'Linh kiện nhận diện', value: result ? (result.confident ? result.componentName : 'Chưa đủ rõ') : 'Chưa chụp/tải ảnh' },
        ...(bandsConfirmed ? [{ label: 'Điện trở đã xác nhận', value: `${confirmedResistor.formatted} ±${confirmedResistor.tolerancePct}%` }] : []),
      ],
      faults: result && !result.confident
        ? [{ severity: 'warning', message: result.insufficientInfoReason || 'Ảnh chưa đủ rõ để xác định linh kiện.' }]
        : [],
    });
  }, [simId, simTitle, cameraActive, result, bandsConfirmed, confirmedResistor, gameCorrect, gameAnswered, onTelemetry]);

  const currentQ = COMPONENT_GAME_ITEMS[gameIdx % COMPONENT_GAME_ITEMS.length];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: AI Camera & Upload Scanner */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              AI Camera nhận diện linh kiện điện tử (10 nhóm linh kiện chuẩn)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Quyền riêng tư: Camera chỉ bật khi bạn chủ động nhấn cấp quyền; ảnh chỉ gửi tới API nhận diện và không lưu trữ ngoài phiên làm việc.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!cameraActive ? (
              <button
                type="button"
                onClick={startCamera}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--accent)] text-white text-xs font-semibold hover:bg-[var(--accent-hover)] whitespace-nowrap"
              >
                <Camera className="w-3.5 h-3.5" /> Mở Camera (Cấp quyền)
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={captureFromCamera}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 whitespace-nowrap"
                >
                  <Camera className="w-3.5 h-3.5" /> Chụp ảnh linh kiện
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium whitespace-nowrap"
                >
                  <CameraOff className="w-3.5 h-3.5" /> Tắt Camera
                </button>
              </>
            )}

            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer hover:bg-[var(--accent-soft)] whitespace-nowrap">
              <FileUp className="w-3.5 h-3.5" /> Tải ảnh linh kiện
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFileUpload} className="hidden" />
            </label>

            {imagePayload && (
              <button
                type="button"
                onClick={handleRecognize}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 disabled:opacity-40 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {loading ? 'AI đang nhận diện...' : 'Phân tích bằng Gemini AI'}
              </button>
            )}
          </div>

          {cameraError && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
              {cameraError}
            </div>
          )}

          {cameraActive && (
            <div className="rounded-xl overflow-hidden bg-black">
              <video ref={videoRef} playsInline muted className="w-full max-h-64 object-contain" />
            </div>
          )}

          {previewUrl && !cameraActive && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-2 flex justify-center">
              <img src={previewUrl} alt="Ảnh linh kiện chờ nhận diện" className="max-h-56 rounded-lg object-contain" />
            </div>
          )}

          {apiError && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200">
              {apiError}
            </div>
          )}

          {/* Structured 9-item AI Recognition Output */}
          {result && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-3 bg-slate-50/70 dark:bg-slate-800/40">
              {!result.confident ? (
                <div className="text-xs text-amber-900 dark:text-amber-200 space-y-1">
                  <div className="font-bold text-sm">Chưa đủ thông tin để xác định linh kiện</div>
                  <p>{result.insufficientInfoReason || 'Ảnh chưa đủ rõ nét hoặc thiếu ánh sáng. Hãy chụp gần hơn trên nền sáng trơn và thử lại.'}</p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-700">
                    <div>
                      <div className="text-xs font-medium text-[var(--accent-text)]">{result.category}</div>
                      <h4 className="text-base font-bold text-slate-900 dark:text-white">{result.componentName}</h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => onJumpToSim(result.suggestedSimulationId)}
                      className="px-3 py-1.5 rounded-lg bg-[var(--accent)] text-white text-xs font-semibold hover:bg-[var(--accent-hover)]"
                    >
                      Mở mô phỏng gợi ý (#{result.suggestedSimulationId})
                    </button>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div><dt className="font-semibold text-slate-500">2. Kí hiệu sơ đồ</dt><dd className="text-slate-800 dark:text-slate-200">{result.schematicSymbol}</dd></div>
                    <div><dt className="font-semibold text-slate-500">3. Đặc điểm nhận dạng</dt><dd className="text-slate-800 dark:text-slate-200">{result.identifyingFeatures}</dd></div>
                    <div><dt className="font-semibold text-slate-500">4. Công dụng</dt><dd className="text-slate-800 dark:text-slate-200">{result.functionPurpose}</dd></div>
                    <div><dt className="font-semibold text-slate-500">5. Thông số đọc từ ảnh</dt><dd className="text-slate-800 dark:text-slate-200">{result.detectedParameters}</dd></div>
                    <div className="sm:col-span-2"><dt className="font-semibold text-slate-500">6. Nguyên lí hoạt động</dt><dd className="text-slate-800 dark:text-slate-200">{result.workingPrinciple}</dd></div>
                    <div><dt className="font-semibold text-slate-500">7. Ứng dụng thực tế</dt><dd className="text-slate-800 dark:text-slate-200">{result.realWorldApplications}</dd></div>
                    <div><dt className="font-semibold text-slate-500">8. Bài học liên quan</dt><dd className="text-slate-800 dark:text-slate-200">{result.relatedLesson}</dd></div>
                  </dl>

                  {/* Resistor Band Confirmation & Edit before calculation */}
                  {(result.category.toLowerCase().includes('điện trở') || result.detectedResistorBands.length >= 4) && (
                    <div className="mt-3 p-3 rounded-xl bg-white dark:bg-slate-900 border border-[var(--accent-border)] space-y-2.5">
                      <div className="text-xs font-semibold text-[var(--accent-text)]">
                        Xác nhận / Chỉnh sửa vòng màu điện trở AI quan sát được trước khi tính:
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {editableBands.slice(0, bandCount).map((bId, idx) => (
                          <select
                            key={idx}
                            value={bId}
                            onChange={(e) => {
                              const next = [...editableBands];
                              next[idx] = e.target.value;
                              setEditableBands(next);
                              setBandsConfirmed(false);
                            }}
                            className="px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                          >
                            {RESISTOR_COLORS.map((c) => (
                              <option key={c.id} value={c.id}>
                                Vòng {idx + 1}: {c.name}
                              </option>
                            ))}
                          </select>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setBandsConfirmed(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Xác nhận vòng màu &amp; Tính giá trị
                        </button>
                        {bandsConfirmed && (
                          <span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400">
                            R = {confirmedResistor.formatted} ± {confirmedResistor.tolerancePct}%
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Right: Interactive Component Recognition Game */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Trò chơi nhận diện linh kiện
              </h3>
            </div>
            <span className="font-mono text-xs font-semibold text-[var(--accent-text)] tabular-nums">
              {gameCorrect}/{gameAnswered} đúng
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] space-y-1.5 text-xs">
            <div className="font-semibold text-[var(--accent-text)]">Gợi ý nhận dạng #{(gameIdx % COMPONENT_GAME_ITEMS.length) + 1}:</div>
            <p className="text-slate-800 dark:text-slate-200 leading-relaxed">{currentQ.clue}</p>
            <p className="text-slate-600 dark:text-slate-400">Kí hiệu: {currentQ.symbol}</p>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {currentQ.options.map((opt, idx) => {
              const answered = pickedOpt !== null;
              let cls = 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800';
              if (answered) {
                if (idx === currentQ.correct) cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200';
                else if (idx === pickedOpt) cls = 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={answered}
                  onClick={() => {
                    setPickedOpt(idx);
                    setGameAnswered((n) => n + 1);
                    if (idx === currentQ.correct) setGameCorrect((c) => c + 1);
                    onTrialEvent();
                  }}
                  className={`text-left px-3.5 py-2.5 rounded-lg border text-xs font-semibold transition-colors ${cls}`}
                >
                  {String.fromCharCode(65 + idx)}. {opt}
                </button>
              );
            })}
          </div>

          {pickedOpt !== null && (
            <div className="flex items-center justify-between pt-1">
              <span className={`text-xs font-semibold ${pickedOpt === currentQ.correct ? 'text-emerald-600' : 'text-rose-600'}`}>
                {pickedOpt === currentQ.correct ? 'Đáp án chính xác!' : `Đáp án đúng: ${currentQ.name}`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setGameIdx((i) => i + 1);
                  setPickedOpt(null);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--accent)] text-white text-xs font-semibold"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Câu tiếp
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
