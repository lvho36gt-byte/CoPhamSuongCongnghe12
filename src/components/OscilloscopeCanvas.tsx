import React, { useEffect, useRef, useState } from 'react';
import { Download, Pause, Play } from 'lucide-react';
import { exportCanvasToPng } from '../utils/exporters';

export interface ScopeChannel {
  label: string;
  color: string;
  unit: string;
  values: number[];
}

interface OscilloscopeCanvasProps {
  title: string;
  timeAxisMs: number[];
  channels: ScopeChannel[];
  yMax: number;
  yMin?: number;
  subtitle?: string;
  exportName?: string;
  animateScroll?: boolean;
}

export const OscilloscopeCanvas: React.FC<OscilloscopeCanvasProps> = ({
  title,
  timeAxisMs,
  channels,
  yMax,
  yMin,
  subtitle,
  exportName = 'oscilloscope',
  animateScroll = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [running, setRunning] = useState(true);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const minBound = yMin !== undefined ? yMin : -yMax;
  const maxBound = Math.max(minBound + 0.1, yMax);

  useEffect(() => {
    if (!running || !animateScroll || timeAxisMs.length < 4) return;
    const id = window.setInterval(() => {
      setPhaseIdx((prev) => (prev + 1) % Math.max(1, timeAxisMs.length));
    }, 65);
    return () => window.clearInterval(id);
  }, [running, animateScroll, timeAxisMs.length]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(320, rect.width || 640);
    const cssH = Math.max(210, rect.height || 240);

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Background
    ctx.fillStyle = '#090e1a';
    ctx.fillRect(0, 0, cssW, cssH);

    const padL = 48;
    const padR = 16;
    const padT = 16;
    const padB = 28;
    const plotW = cssW - padL - padR;
    const plotH = cssH - padT - padB;

    // Grid (10 horizontal x 6 vertical divisions)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i++) {
      const x = padL + (i / 10) * plotW;
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + plotH);
      ctx.stroke();
    }
    for (let j = 0; j <= 6; j++) {
      const y = padT + (j / 6) * plotH;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();
    }

    const mapY = (val: number) => {
      const norm = (val - minBound) / (maxBound - minBound);
      return padT + plotH - Math.max(0, Math.min(1, norm)) * plotH;
    };

    // Zero axis line
    if (minBound < 0 && maxBound > 0) {
      const yZero = mapY(0);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(padL, yZero);
      ctx.lineTo(padL + plotW, yZero);
      ctx.stroke();
    }

    // Y-axis ticks
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const yTicks = [maxBound, (maxBound + minBound) / 2, minBound];
    yTicks.forEach((v) => {
      const y = mapY(v);
      ctx.fillText(v.toFixed(1), padL - 6, y);
    });

    // X-axis ticks
    const totalT = timeAxisMs.length > 0 ? timeAxisMs[timeAxisMs.length - 1] : 20;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    [0, 0.25, 0.5, 0.75, 1].forEach((f) => {
      const x = padL + f * plotW;
      ctx.fillText(`${(totalT * f).toFixed(1)} ms`, x, padT + plotH + 8);
    });

    // Plot waveforms
    const n = timeAxisMs.length;
    if (n > 1) {
      const offset = animateScroll ? phaseIdx : 0;
      channels.forEach((ch) => {
        if (ch.values.length < 2) return;
        ctx.strokeStyle = ch.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const sampleIdx = (i + offset) % ch.values.length;
          const x = padL + (i / (n - 1)) * plotW;
          const y = mapY(ch.values[sampleIdx]);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });

      // Crosshair probe
      if (hoverIdx !== null && hoverIdx >= 0 && hoverIdx < n) {
        const hx = padL + (hoverIdx / (n - 1)) * plotW;
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hx, padT);
        ctx.lineTo(hx, padT + plotH);
        ctx.stroke();
        ctx.setLineDash([]);

        channels.forEach((ch) => {
          const sampleIdx = (hoverIdx + offset) % ch.values.length;
          const val = ch.values[sampleIdx];
          const hy = mapY(val);
          ctx.fillStyle = ch.color;
          ctx.beginPath();
          ctx.arc(hx, hy, 4, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }
  }, [channels, timeAxisMs, minBound, maxBound, phaseIdx, hoverIdx, animateScroll]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const padL = 48;
    const padR = 16;
    const plotW = Math.max(1, rect.width - padL - padR);
    const relX = e.clientX - rect.left - padL;
    if (relX < 0 || relX > plotW || timeAxisMs.length < 2) {
      setHoverIdx(null);
      return;
    }
    const idx = Math.round((relX / plotW) * (timeAxisMs.length - 1));
    setHoverIdx(idx);
  };

  const offset = animateScroll ? phaseIdx : 0;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {animateScroll && (
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {running ? 'Tạm dừng' : 'Chạy sóng'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (canvasRef.current) {
                exportCanvasToPng(canvasRef.current, `${exportName}_${Date.now()}.png`);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Xuất PNG
          </button>
        </div>
      </div>

      <div className="p-3 bg-slate-950">
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
          className="w-full h-[220px] sm:h-[250px] block cursor-crosshair rounded"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-slate-50 dark:bg-slate-900/70 border-t border-slate-200 dark:border-slate-800 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          {channels.map((ch) => {
            const sampleIdx =
              hoverIdx !== null && ch.values.length > 0
                ? (hoverIdx + offset) % ch.values.length
                : 0;
            const peak = ch.values.length > 0 ? Math.max(...ch.values.map(Math.abs)) : 0;
            const current = ch.values.length > 0 ? ch.values[sampleIdx] : 0;
            return (
              <div key={ch.label} className="flex items-center gap-2 font-mono tabular-nums">
                <span className="inline-block w-3 h-0.5" style={{ backgroundColor: ch.color }} />
                <span className="text-slate-600 dark:text-slate-300 font-sans font-medium">{ch.label}:</span>
                <span className="text-slate-900 dark:text-white font-semibold">
                  {hoverIdx !== null ? `${current.toFixed(2)} ${ch.unit}` : `Đỉnh ${peak.toFixed(2)} ${ch.unit}`}
                </span>
              </div>
            );
          })}
        </div>
        <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
          {hoverIdx !== null && timeAxisMs[hoverIdx] !== undefined
            ? `t = ${timeAxisMs[hoverIdx].toFixed(2)} ms`
            : 'Di chuột lên đồ thị để đọc giá trị tức thời'}
        </span>
      </div>
    </div>
  );
};
