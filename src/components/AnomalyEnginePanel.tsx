import React from 'react';
import type { BiomarkerSnapshot, Scenario } from '../types/telemetry';
import { Z_THRESHOLD } from '../utils/biosensorModel';

interface AnomalyEnginePanelProps {
  snapshot: BiomarkerSnapshot;
  scenario: Scenario;
}

interface FeatureBarProps {
  label: string;
  zVal: number;
}

const FeatureBar: React.FC<FeatureBarProps> = ({ label, zVal }) => {
  const pct = Math.min(100, (zVal / 4.5) * 100);
  const thresholdPct = (Z_THRESHOLD / 4.5) * 100;

  const barColor =
    zVal > Z_THRESHOLD
      ? 'bg-red-600'
      : zVal > 1.8
      ? 'bg-amber-500'
      : 'bg-teal-600';

  const textColor =
    zVal > Z_THRESHOLD
      ? 'text-red-700'
      : zVal > 1.8
      ? 'text-amber-700'
      : 'text-slate-800';

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-600">{label}</span>
        <span className={`font-mono font-semibold tabular-nums ${textColor}`}>
          {zVal.toFixed(2)} σ
        </span>
      </div>
      <div className="relative h-2 bg-slate-100 border border-slate-200 rounded-sm overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
        <div
          className="absolute top-0 bottom-0 w-px bg-slate-900/40"
          style={{ left: `${thresholdPct}%` }}
          title="2.50 σ anomaly threshold"
        />
      </div>
    </div>
  );
};

export const AnomalyEnginePanel: React.FC<AnomalyEnginePanelProps> = ({
  snapshot,
  scenario,
}) => {
  const isCritical = scenario === 'arrhythmia' && snapshot.maxZ > Z_THRESHOLD;
  const isWarning =
    !isCritical && scenario === 'dehydration' && snapshot.maxZ > Z_THRESHOLD;

  const boxClasses = isCritical
    ? 'bg-red-50/80 border-red-200 text-red-950'
    : isWarning
    ? 'bg-amber-50/80 border-amber-200 text-amber-950'
    : 'bg-teal-50/70 border-teal-200 text-slate-900';

  const stateGlyph = isCritical ? '✖' : isWarning ? '▲' : '●';
  const stateGlyphColor = isCritical
    ? 'text-red-600'
    : isWarning
    ? 'text-amber-600'
    : 'text-teal-600';

  const title = isCritical
    ? 'CRITICAL: Tachyarrhythmia Flagged'
    : isWarning
    ? 'WARNING: Electrolyte Dehydration Detected'
    : 'System Nominal — Baseline Tracked';

  const description = isCritical
    ? `Irregular R-R interval variance detected (${snapshot.hr} BPM, z = ${snapshot.zHr.toFixed(
        2
      )}σ). Immediate rest and clinical ECG review advised.`
    : isWarning
    ? `Sweat Na⁺ spiked to ${snapshot.na} mM (z = ${snapshot.zNa.toFixed(
        2
      )}σ) with compensatory heart rate elevation (${snapshot.hr} BPM). Oral rehydration recommended.`
    : 'Multivariate sliding-window model detects stable R-R intervals and balanced sweat electrolyte levels.';

  return (
    <section
      id="ml-engine"
      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight">
            AI Edge Anomaly Detector
          </h2>
          <p className="text-xs text-slate-500 font-mono mt-0.5">
            JS Z-Score + Isolation Logic · 25-Sample Sliding Window
          </p>
        </div>
      </div>

      <div className={`p-4 rounded-lg border transition-colors ${boxClasses}`}>
        <div className="flex items-start justify-between gap-3 mb-1.5">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <span className={stateGlyphColor} aria-hidden="true">
              {stateGlyph}
            </span>
            <span>{title}</span>
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums whitespace-nowrap shrink-0">
            {snapshot.confidencePct.toFixed(1)}% Conf.
          </span>
        </div>
        <p className="text-xs leading-relaxed text-slate-700">{description}</p>
      </div>

      <div className="flex flex-col gap-3 pt-1">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 border-b border-slate-100 pb-1.5">
          <span>Feature Deviation Vector</span>
          <span>Threshold: 2.50 σ</span>
        </div>
        <FeatureBar label="Cardiac R-R Deviation (z_HR)" zVal={snapshot.zHr} />
        <FeatureBar label="Electrolyte Osmolarity Shift (z_Na⁺)" zVal={snapshot.zNa} />
        <FeatureBar label="Glycemic Flux Velocity (z_Gluc)" zVal={snapshot.zGl} />
      </div>
    </section>
  );
};
