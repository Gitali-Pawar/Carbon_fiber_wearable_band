import React, { useEffect, useRef, useState } from 'react';
import { Download, Pause, Play, RotateCcw } from 'lucide-react';
import { AnomalyEnginePanel } from './components/AnomalyEnginePanel';
import { EcgOscilloscope } from './components/EcgOscilloscope';
import { PatchSpecsSection } from './components/PatchSpecsSection';
import { SweatTrendChart } from './components/SweatTrendChart';
import { TelemetryLogPanel } from './components/TelemetryLogPanel';
import type {
  BaselineMemory,
  BiomarkerSnapshot,
  LogLevel,
  Scenario,
  TelemetryLogEntry,
  TrendPoint,
} from './types/telemetry';
import {
  Z_THRESHOLD,
  createInitialBaseline,
  createInitialTrend,
  exportTelemetryCsv,
  sampleTelemetry,
} from './utils/biosensorModel';

function createInitialLogs(): TelemetryLogEntry[] {
  return [
    {
      id: 'init-1',
      timestamp: new Date().toTimeString().split(' ')[0],
      text: 'SWCNT-PDMS dry patch calibrated. Contact impedance < 20 kΩ.',
      level: 'info',
    },
  ];
}

export default function App() {
  const [scenario, setScenario] = useState<Scenario>('normal');
  const scenarioRef = useRef<Scenario>('normal');
  scenarioRef.current = scenario;

  const [isStreaming, setIsStreaming] = useState(true);
  const isStreamingRef = useRef(true);
  isStreamingRef.current = isStreaming;

  const baselineRef = useRef<BaselineMemory>(createInitialBaseline());

  const [snapshot, setSnapshot] = useState<BiomarkerSnapshot>(() => ({
    hr: 72,
    hrv: 48,
    na: 41,
    gluc: 0.14,
    imp: 16.8,
    bgMgDl: 94,
    hydrationPct: 96,
    skinTempC: 33.4,
    ph: 6.4,
    snrDb: 35.4,
    zHr: 0.20,
    zNa: 0.18,
    zGl: 0.15,
    maxZ: 0.24,
    confidencePct: 99.2,
    timestamp: new Date().toTimeString().split(' ')[0],
  }));

  const [trend, setTrend] = useState<TrendPoint[]>(createInitialTrend);
  const [logs, setLogs] = useState<TelemetryLogEntry[]>(createInitialLogs);

  const appendLog = (text: string, level: LogLevel = 'info') => {
    const entry: TelemetryLogEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toTimeString().split(' ')[0],
      text,
      level,
    };
    setLogs((prev) => [entry, ...prev].slice(0, 30));
  };

  const handleSelectScenario = (next: Scenario) => {
    setScenario(next);
    const level: LogLevel =
      next === 'arrhythmia' ? 'crit' : next === 'dehydration' ? 'warn' : 'info';
    appendLog(`Telemetry profile set to ${next.toUpperCase()}`, level);
  };

  const handleRecalibrate = () => {
    baselineRef.current = createInitialBaseline();
    setScenario('normal');
    appendLog('Sliding-window baseline memory recalibrated to normal resting state.', 'info');
  };

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (!isStreamingRef.current) return;

      const activeScenario = scenarioRef.current;
      const next = sampleTelemetry(activeScenario, baselineRef.current);
      setSnapshot(next);

      setTrend((prev) => [
        ...prev.slice(1),
        {
          timeLabel: next.timestamp,
          na: next.na,
          gluc: next.gluc,
          hr: next.hr,
          maxZ: next.maxZ,
        },
      ]);

      if (activeScenario === 'arrhythmia' && next.maxZ > Z_THRESHOLD) {
        appendLog(
          `Arrhythmia alert triggered: HR=${next.hr} BPM (Z-Score ${next.zHr.toFixed(2)}σ)`,
          'crit'
        );
      } else if (activeScenario === 'dehydration' && next.maxZ > Z_THRESHOLD) {
        appendLog(
          `Dehydration flag: Sweat Na⁺=${next.na} mM (Z-Score ${next.zNa.toFixed(2)}σ)`,
          'warn'
        );
      }
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, []);

  const isArrhythmiaAlert = scenario === 'arrhythmia' && snapshot.maxZ > Z_THRESHOLD;
  const isDehydrationAlert =
    !isArrhythmiaAlert && scenario === 'dehydration' && snapshot.maxZ > Z_THRESHOLD;

  const hrStateLabel = isArrhythmiaAlert
    ? '✖ IRREGULAR'
    : isDehydrationAlert
    ? '▲ ELEVATED'
    : '● SINUS';
  const hrStateColor = isArrhythmiaAlert
    ? 'text-red-700'
    : isDehydrationAlert
    ? 'text-amber-700'
    : 'text-blue-700';

  const glucStateLabel = snapshot.gluc >= 0.2 ? '▲ ELEVATED' : '● OPTIMAL';
  const glucStateColor = snapshot.gluc >= 0.2 ? 'text-amber-700' : 'text-teal-700';

  const naStateLabel = snapshot.na > 65 ? '▲ LOW HYDRATION' : '● HYDRATED';
  const naStateColor = snapshot.na > 65 ? 'text-amber-700' : 'text-blue-700';

  const mlStateLabel = isArrhythmiaAlert
    ? '✖ ANOMALY'
    : isDehydrationAlert
    ? '▲ WARNING'
    : '● NORMAL';
  const mlStateColor = isArrhythmiaAlert
    ? 'text-red-700'
    : isDehydrationAlert
    ? 'text-amber-700'
    : 'text-teal-700';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar: Strict 3-Zone Contract */}
      <header className="bg-slate-950 text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-[1400px] mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            NanoPulse Pro
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            <a
              href="#ecg-oscilloscope"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Oscilloscope
            </a>
            <a
              href="#ml-engine"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              ML Detector
            </a>
            <a
              href="#event-log"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Event Log
            </a>
            <a
              href="#patch-specs"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Patch Specs
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => exportTelemetryCsv(trend, logs)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="max-w-[1400px] w-full mx-auto px-6 py-6 flex flex-col gap-5 flex-1">
        {/* Workspace Control & Scenario Simulation Bar */}
        <section className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-xl font-bold text-slate-900 tracking-tight">
                AI-Driven SWCNT Wearable Biosensor Telemetry
              </h1>
            </div>
            <p className="text-xs text-slate-500">
              TCET Department of ES&amp;H · Class: AI&amp;ML-C · Group 2 (Roll Nos. 12–22)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg"
              role="group"
              aria-label="Biosensor simulation scenarios"
            >
              <button
                type="button"
                onClick={() => handleSelectScenario('normal')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  scenario === 'normal'
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-950 hover:bg-slate-200/60'
                }`}
              >
                ● Normal Baseline
              </button>
              <button
                type="button"
                onClick={() => handleSelectScenario('dehydration')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  scenario === 'dehydration'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-950 hover:bg-slate-200/60'
                }`}
              >
                ▲ Simulate Dehydration
              </button>
              <button
                type="button"
                onClick={() => handleSelectScenario('arrhythmia')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  scenario === 'arrhythmia'
                    ? 'bg-red-600 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-950 hover:bg-slate-200/60'
                }`}
              >
                ✖ Simulate Arrhythmia
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsStreaming((s) => !s)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isStreaming ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isStreaming ? 'Pause Stream' : 'Resume Stream'}</span>
            </button>

            <button
              type="button"
              onClick={handleRecalibrate}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Reset baseline sliding window memory"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Recalibrate</span>
            </button>
          </div>
        </section>

        {/* Patch Hardware & Link Telemetry Strip */}
        <div className="bg-slate-100/80 border border-slate-200 rounded-xl px-5 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2 font-mono font-medium">
            {isStreaming ? (
              <span className="inline-flex items-center gap-2 text-teal-700">
                <span className="w-2 h-2 rounded-full bg-teal-600 animate-pulse" />
                <span>SWCNT Skin Patch Connected (BLE 5.3)</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 text-slate-600">
                <span className="w-2 h-2 rounded-full bg-slate-400" />
                <span>Telemetry Stream Paused</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-slate-600">
            <span>
              Electrode: <strong className="text-slate-900 font-semibold">Dry SWCNT/PDMS Film</strong>
            </span>
            <span>
              Skin Impedance:{' '}
              <strong className="text-slate-900 font-mono tabular-nums font-semibold">
                {snapshot.imp.toFixed(1)} kΩ
              </strong>
            </span>
            <span>
              Enzymatic Layer:{' '}
              <strong className="text-slate-900 font-semibold">GOx-Functionalized CNT</strong>
            </span>
            <span>
              Power:{' '}
              <strong className="text-slate-900 font-mono tabular-nums font-semibold">
                94% (CNT Fiber Supercapacitor)
              </strong>
            </span>
          </div>
        </div>

        {/* 4 Primary Biomarker KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Dry-ECG Heart Rate */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 tracking-wide">
                Dry-ECG Heart Rate
              </span>
              <span className={`font-mono text-xs font-semibold whitespace-nowrap ${hrStateColor}`}>
                {hrStateLabel}
              </span>
            </div>

            <div className="flex items-baseline">
              <span className="font-mono tabular-nums text-3xl font-bold text-slate-900">
                {snapshot.hr}
              </span>
              <span className="font-mono text-xs text-slate-400 ml-1.5 uppercase">BPM</span>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100 font-mono tabular-nums">
              <span>R-R Var: {snapshot.hrv} ms</span>
              <span>SNR: {snapshot.snrDb.toFixed(1)} dB</span>
            </div>
          </div>

          {/* Card 2: Sweat Glucose */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 tracking-wide">
                Sweat Glucose (SWCNT-GOx)
              </span>
              <span className={`font-mono text-xs font-semibold whitespace-nowrap ${glucStateColor}`}>
                {glucStateLabel}
              </span>
            </div>

            <div className="flex items-baseline">
              <span className="font-mono tabular-nums text-3xl font-bold text-slate-900">
                {snapshot.gluc.toFixed(2)}
              </span>
              <span className="font-mono text-xs text-slate-400 ml-1.5">mM</span>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100 font-mono tabular-nums">
              <span>Est. BG: {snapshot.bgMgDl} mg/dL</span>
              <span>pH: {snapshot.ph.toFixed(1)}</span>
            </div>
          </div>

          {/* Card 3: Sweat Na+ */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 tracking-wide">
                Sweat Na⁺ Concentration
              </span>
              <span className={`font-mono text-xs font-semibold whitespace-nowrap ${naStateColor}`}>
                {naStateLabel}
              </span>
            </div>

            <div className="flex items-baseline">
              <span className="font-mono tabular-nums text-3xl font-bold text-slate-900">
                {snapshot.na}
              </span>
              <span className="font-mono text-xs text-slate-400 ml-1.5">mM</span>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100 font-mono tabular-nums">
              <span>Hydration: {snapshot.hydrationPct}%</span>
              <span>Temp: {snapshot.skinTempC.toFixed(1)}°C</span>
            </div>
          </div>

          {/* Card 4: ML Anomaly Index */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 tracking-wide">
                ML Anomaly Index (Z-Score)
              </span>
              <span className={`font-mono text-xs font-semibold whitespace-nowrap ${mlStateColor}`}>
                {mlStateLabel}
              </span>
            </div>

            <div className="flex items-baseline">
              <span className="font-mono tabular-nums text-3xl font-bold text-slate-900">
                {snapshot.maxZ.toFixed(2)}
              </span>
              <span className="font-mono text-xs text-slate-400 ml-1.5">σ</span>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100 font-mono tabular-nums">
              <span>Threshold: &gt; 2.50 σ</span>
              <span>Latency: 12 ms</span>
            </div>
          </div>
        </section>

        {/* Primary Analytics Split: Waveforms (Left) + AI Edge Detector & Logs (Right) */}
        <section className="grid grid-cols-1 lg:grid-cols-[1.7fr_1fr] gap-5 items-stretch">
          <div className="flex flex-col gap-5">
            <EcgOscilloscope scenario={scenario} isStreaming={isStreaming} />
            <SweatTrendChart trend={trend} />
          </div>

          <div className="flex flex-col gap-5">
            <AnomalyEnginePanel snapshot={snapshot} scenario={scenario} />
            <TelemetryLogPanel logs={logs} onClear={() => setLogs([])} />
          </div>
        </section>

        {/* SWCNT Hardware & Sensing Matrix */}
        <PatchSpecsSection />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-6">
        <div className="max-w-[1400px] mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            NanoPulse Pro Prototype · Carbon Nanotubes for Flexible &amp; Wearable Electronic Devices
          </span>
          <span>TCET University of Mumbai · Department of ES&amp;H · AI&amp;ML-C Group 2</span>
        </div>
      </footer>
    </div>
  );
}
