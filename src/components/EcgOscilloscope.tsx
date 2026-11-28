import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { Scenario } from '../types/telemetry';
import { generateEcgMv } from '../utils/biosensorModel';

interface EcgOscilloscopeProps {
  scenario: Scenario;
  isStreaming: boolean;
}

const BUFFER_LENGTH = 320;

export const EcgOscilloscope: React.FC<EcgOscilloscopeProps> = ({
  scenario,
  isStreaming,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bufferRef = useRef<number[]>(
    Array.from({ length: BUFFER_LENGTH }, (_, i) => generateEcgMv(i, 'normal'))
  );
  const tickRef = useRef<number>(BUFFER_LENGTH);
  const scenarioRef = useRef<Scenario>(scenario);
  scenarioRef.current = scenario;

  const [isFrozen, setIsFrozen] = useState(false);
  const isFrozenRef = useRef(false);
  isFrozenRef.current = isFrozen;

  const isStreamingRef = useRef(isStreaming);
  isStreamingRef.current = isStreaming;

  const [sweepSpeed, setSweepSpeed] = useState<'25' | '50'>('25');
  const sweepSpeedRef = useRef<'25' | '50'>('25');
  sweepSpeedRef.current = sweepSpeed;

  const [probe, setProbe] = useState<{
    x: number;
    y: number;
    mv: number;
    msOffset: number;
  } | null>(null);

  useEffect(() => {
    let frameCounter = 0;
    const intervalId = window.setInterval(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      if (
        canvas.width !== Math.round(rect.width * dpr) ||
        canvas.height !== Math.round(rect.height * dpr)
      ) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
      }

      if (isStreamingRef.current && !isFrozenRef.current) {
        const steps = sweepSpeedRef.current === '50' ? 2 : 1;
        for (let s = 0; s < steps; s++) {
          tickRef.current += 1;
          bufferRef.current.push(generateEcgMv(tickRef.current, scenarioRef.current));
          bufferRef.current.shift();
        }
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      const w = rect.width;
      const h = rect.height;

      // Dark clinical oscilloscope background
      ctx.fillStyle = '#0B1120';
      ctx.fillRect(0, 0, w, h);

      // Minor 8px and major 40px calibration grid
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
      ctx.beginPath();
      for (let x = 0; x < w; x += 12) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = 0; y < h; y += 12) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(51, 65, 85, 0.55)';
      ctx.beginPath();
      for (let x = 0; x < w; x += 60) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = 0; y < h; y += 60) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      // Baseline 0.0 mV reference hairline
      const mapY = (mv: number) => h * 0.68 - mv * (h * 0.42);
      const zeroY = mapY(0);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, zeroY);
      ctx.lineTo(w, zeroY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Waveform color mapped to clinical scenario
      const traceColor =
        scenarioRef.current === 'arrhythmia'
          ? '#EF4444'
          : scenarioRef.current === 'dehydration'
          ? '#F59E0B'
          : '#14B8A6';

      // Subtle phosphor persistence glow
      ctx.shadowColor = traceColor;
      ctx.shadowBlur = 8;
      ctx.strokeStyle = traceColor;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      const buf = bufferRef.current;
      ctx.beginPath();
      for (let idx = 0; idx < buf.length; idx++) {
        const x = (idx / (buf.length - 1)) * w;
        const y = mapY(buf[idx]);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Trailing lead dot
      const lastX = w;
      const lastY = mapY(buf[buf.length - 1]);
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(lastX - 3, lastY, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Calibration axis annotations
      ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
      ctx.font = '11px "IBM Plex Mono", monospace';
      ctx.fillText('+1.0 mV', 10, mapY(1) + 4);
      ctx.fillText(' 0.0 mV', 10, zeroY - 5);

      ctx.restore();
      frameCounter += 1;
      if (frameCounter % 10000 === 0) frameCounter = 0;
    }, 33);

    return () => window.clearInterval(intervalId);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const relX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const idx = Math.round((relX / rect.width) * (BUFFER_LENGTH - 1));
    const mv = bufferRef.current[idx] ?? 0;
    const msOffset = -Math.round((BUFFER_LENGTH - 1 - idx) * 33);
    const y = rect.height * 0.68 - mv * (rect.height * 0.42);
    setProbe({ x: relX, y, mv, msOffset });
  };

  return (
    <section
      id="ecg-oscilloscope"
      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight">
            Live Dry-Electrode ECG Oscilloscope (SWCNT Mesh)
          </h2>
          <p className="text-xs text-slate-500 font-mono mt-0.5">
            250 Hz · Lead II · {sweepSpeed} mm/s · 10 mm/mV
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setSweepSpeed('25')}
              className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sweepSpeed === '25'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              25 mm/s
            </button>
            <button
              type="button"
              onClick={() => setSweepSpeed('50')}
              className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sweepSpeed === '50'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              50 mm/s
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsFrozen((f) => !f)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isFrozen ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{isFrozen ? 'Resume Trace' : 'Freeze Frame'}</span>
          </button>
        </div>
      </div>

      <div className="relative rounded-lg overflow-hidden border border-slate-800 bg-[#0B1120]">
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setProbe(null)}
          className="w-full h-[230px] block cursor-crosshair"
        />

        {probe && (
          <>
            <div
              className="pointer-events-none absolute top-0 bottom-0 w-px bg-slate-400/50"
              style={{ left: `${probe.x}px` }}
            />
            <div
              className="pointer-events-none absolute w-2 h-2 -ml-1 -mt-1 rounded-full border border-white bg-teal-400"
              style={{ left: `${probe.x}px`, top: `${probe.y}px` }}
            />
            <div className="pointer-events-none absolute top-2.5 right-3 bg-slate-950/90 border border-slate-700 px-2.5 py-1 rounded text-[11px] font-mono tabular-nums text-slate-100">
              {probe.mv >= 0 ? '+' : ''}
              {probe.mv.toFixed(2)} mV · {probe.msOffset} ms
            </div>
          </>
        )}
      </div>
    </section>
  );
};
