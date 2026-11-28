import React, { useEffect, useRef, useState } from 'react';
import type { TrendPoint } from '../types/telemetry';

interface SweatTrendChartProps {
  trend: TrendPoint[];
}

export const SweatTrendChart: React.FC<SweatTrendChartProps> = ({ trend }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const padL = 42;
    const padR = 46;
    const padT = 16;
    const padB = 24;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    // Clean lab slate background
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, w, h);

    // Horizontal reference gridlines
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    const gridSteps = 4;
    for (let i = 0; i <= gridSteps; i++) {
      const y = padT + (i / gridSteps) * plotH;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
    }

    // Left Y-Axis labels (Na+ 20 to 110 mM)
    ctx.fillStyle = '#2563EB';
    ctx.font = '10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    [110, 88, 65, 42, 20].forEach((val, idx) => {
      const y = padT + (idx / gridSteps) * plotH + 3;
      ctx.fillText(`${val}`, padL - 6, y);
    });

    // Right Y-Axis labels (Glucose 0.05 to 0.35 mM)
    ctx.fillStyle = '#0D9488';
    ctx.textAlign = 'left';
    ['0.35', '0.28', '0.20', '0.13', '0.05'].forEach((val, idx) => {
      const y = padT + (idx / gridSteps) * plotH + 3;
      ctx.fillText(val, w - padR + 6, y);
    });

    // X-Axis labels
    ctx.fillStyle = '#64748B';
    ctx.textAlign = 'center';
    ctx.fillText('-39s', padL, h - 6);
    ctx.fillText('-20s', padL + plotW * 0.5, h - 6);
    ctx.fillText('Now', w - padR, h - 6);

    const mapX = (i: number) =>
      padL + (i / Math.max(1, trend.length - 1)) * plotW;
    const mapNaY = (na: number) => {
      const clamped = Math.max(20, Math.min(110, na));
      return padT + plotH - ((clamped - 20) / 90) * plotH;
    };
    const mapGlucY = (gluc: number) => {
      const clamped = Math.max(0.05, Math.min(0.35, gluc));
      return padT + plotH - ((clamped - 0.05) / 0.30) * plotH;
    };

    // Draw Sweat Na+ curve (Cobalt Blue, solid)
    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    trend.forEach((pt, i) => {
      const x = mapX(i);
      const y = mapNaY(pt.na);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Draw Sweat Glucose curve (Teal, dashed empirical trace distinction)
    ctx.strokeStyle = '#0D9488';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    trend.forEach((pt, i) => {
      const x = mapX(i);
      const y = mapGlucY(pt.gluc);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Hover crosshair & point markers
    if (hoverIdx !== null && trend[hoverIdx]) {
      const pt = trend[hoverIdx];
      const hx = mapX(hoverIdx);
      const naY = mapNaY(pt.na);
      const glY = mapGlucY(pt.gluc);

      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(hx, padT);
      ctx.lineTo(hx, padT + plotH);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#2563EB';
      ctx.beginPath();
      ctx.arc(hx, naY, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0D9488';
      ctx.beginPath();
      ctx.arc(hx, glY, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }, [trend, hoverIdx]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const padL = 42;
    const padR = 46;
    const plotW = rect.width - padL - padR;
    const relX = e.clientX - rect.left - padL;
    const ratio = Math.max(0, Math.min(1, relX / plotW));
    setHoverIdx(Math.round(ratio * (trend.length - 1)));
  };

  const hoveredPoint = hoverIdx !== null ? trend[hoverIdx] : null;

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight">
            Sweat Biomarker Drift (Glucose mM vs. Na⁺ Hydration)
          </h2>
          <p className="text-xs text-slate-500 font-mono mt-0.5">
            Rolling 40-Second Window · Dual-Channel Ion/Enzymatic Readout
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium text-slate-600 shrink-0">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-3 h-0.5 bg-blue-600 inline-block" />
            <span>Na⁺ (mM)</span>
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-3 h-0.5 bg-teal-600 inline-block" />
            <span>Glucose (mM)</span>
          </span>
        </div>
      </div>

      <div className="relative rounded-lg border border-slate-200 bg-slate-50 overflow-hidden">
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
          className="w-full h-[170px] block cursor-crosshair"
        />

        {hoveredPoint && (
          <div className="pointer-events-none absolute top-2 right-12 bg-slate-900/95 text-white px-2.5 py-1 rounded text-[11px] font-mono tabular-nums">
            {hoveredPoint.timeLabel} · Na⁺ {hoveredPoint.na} mM · Gluc{' '}
            {hoveredPoint.gluc.toFixed(2)} mM
          </div>
        )}
      </div>
    </section>
  );
};
