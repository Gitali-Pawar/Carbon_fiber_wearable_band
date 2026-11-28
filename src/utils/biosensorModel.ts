import type {
  BaselineMemory,
  BiomarkerSnapshot,
  Scenario,
  TelemetryLogEntry,
  TrendPoint,
} from '../types/telemetry';

export const WINDOW_SIZE = 25;
export const Z_THRESHOLD = 2.5;

export function createInitialBaseline(): BaselineMemory {
  return {
    hr: Array.from({ length: 12 }, (_, i) => 72 + ((i % 3) - 1)),
    na: Array.from({ length: 12 }, (_, i) => 41 + ((i % 3) - 1)),
    gluc: Array.from({ length: 12 }, (_, i) => +(0.14 + ((i % 3) - 1) * 0.005).toFixed(3)),
  };
}

export function createInitialTrend(): TrendPoint[] {
  const now = Date.now();
  return Array.from({ length: 40 }, (_, idx) => {
    const t = new Date(now - (39 - idx) * 1000);
    return {
      timeLabel: t.toTimeString().split(' ')[0],
      na: 41 + Math.round(Math.sin(idx * 0.25) * 1),
      gluc: +(0.14 + Math.cos(idx * 0.2) * 0.005).toFixed(2),
      hr: 72,
      maxZ: 0.24,
    };
  });
}

/**
 * Generates synthetic Lead II P-QRS-T cardiac potential in millivolts (-0.45 mV to +1.35 mV).
 */
export function generateEcgMv(tick: number, scenario: Scenario): number {
  let period = 56;
  if (scenario === 'dehydration') {
    period = 40;
  } else if (scenario === 'arrhythmia') {
    period = 32 + Math.floor(Math.sin(tick * 0.14) * 14);
  }

  const phase = tick % Math.max(24, period);

  // Gaussian-like P-QRS-T complex morphology
  if (phase === 7) return 0.12;
  if (phase === 8) return 0.18;
  if (phase === 9) return 0.10;
  if (phase === 14) return -0.14;
  if (phase === 15) return -0.24;
  if (phase === 16) return 0.55;
  if (phase === 17) return scenario === 'arrhythmia' ? 1.28 : 1.15;
  if (phase === 18) return -0.18;
  if (phase === 19) return -0.36;
  if (phase === 20) return -0.08;
  if (phase === 28) return 0.14;
  if (phase === 29) return 0.26;
  if (phase === 30) return 0.30;
  if (phase === 31) return 0.18;

  const noise = (Math.random() - 0.5) * (scenario === 'arrhythmia' ? 0.07 : 0.035);
  return Number(noise.toFixed(3));
}

export function calcZScore(arr: number[], val: number, minStd = 1.2): number {
  if (arr.length < 5) return 0.2;
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
  const variance = arr.reduce((sum, x) => sum + Math.pow(x - mean, 2), 0) / arr.length;
  const std = Math.max(minStd, Math.sqrt(variance));
  return Math.abs(val - mean) / std;
}

export function sampleTelemetry(
  scenario: Scenario,
  baseline: BaselineMemory
): BiomarkerSnapshot {
  let hr = 72 + Math.round((Math.random() - 0.5) * 4);
  let hrv = 48 + Math.round((Math.random() - 0.5) * 5);
  let na = 41 + Math.round((Math.random() - 0.5) * 3);
  let gluc = +(0.14 + (Math.random() - 0.5) * 0.01).toFixed(2);
  let imp = +(16.8 + (Math.random() - 0.5) * 0.4).toFixed(1);
  let skinTempC = +(33.4 + (Math.random() - 0.5) * 0.2).toFixed(1);
  let ph = +(6.4 + (Math.random() - 0.5) * 0.1).toFixed(1);
  let snrDb = +(35.4 + (Math.random() - 0.5) * 0.6).toFixed(1);

  if (scenario === 'dehydration') {
    na = 86 + Math.round(Math.random() * 8);
    hr = 104 + Math.round(Math.random() * 6);
    hrv = 24 + Math.round(Math.random() * 4);
    gluc = +(0.23 + Math.random() * 0.03).toFixed(2);
    imp = +(21.4 + Math.random() * 0.8).toFixed(1);
    skinTempC = +(34.3 + Math.random() * 0.3).toFixed(1);
    ph = +(6.1 + (Math.random() - 0.5) * 0.1).toFixed(1);
    snrDb = +(32.8 + (Math.random() - 0.5) * 0.8).toFixed(1);
  } else if (scenario === 'arrhythmia') {
    hr = 142 + Math.round((Math.random() - 0.5) * 28);
    hrv = 14 + Math.round(Math.random() * 6);
    snrDb = +(31.2 + (Math.random() - 0.5) * 1.1).toFixed(1);
  }

  if (scenario === 'normal') {
    baseline.hr.push(hr);
    baseline.na.push(na);
    baseline.gluc.push(gluc);
    if (baseline.hr.length > WINDOW_SIZE) {
      baseline.hr.shift();
      baseline.na.shift();
      baseline.gluc.shift();
    }
  }

  const zHr = calcZScore(baseline.hr, hr, 1.5);
  const zNa = calcZScore(baseline.na, na, 1.4);
  const zGl = calcZScore(baseline.gluc, gluc, 0.012);
  const maxZ = Math.max(zHr, zNa, zGl);

  const confidencePct =
    scenario === 'arrhythmia' && maxZ > Z_THRESHOLD
      ? 98.4
      : scenario === 'dehydration' && maxZ > Z_THRESHOLD
      ? 96.8
      : 99.2;

  return {
    hr,
    hrv,
    na,
    gluc,
    imp,
    bgMgDl: Math.round(gluc * 670),
    hydrationPct: na > 65 ? Math.max(52, Math.round(100 - (na - 40) * 0.78)) : 96,
    skinTempC,
    ph,
    snrDb,
    zHr,
    zNa,
    zGl,
    maxZ,
    confidencePct,
    timestamp: new Date().toTimeString().split(' ')[0],
  };
}

export function exportTelemetryCsv(trend: TrendPoint[], logs: TelemetryLogEntry[]): void {
  const header = 'Timestamp,Sweat_Na_mM,Sweat_Glucose_mM,Heart_Rate_BPM,Max_Z_Score\n';
  const rows = trend
    .map((pt) => `${pt.timeLabel},${pt.na},${pt.gluc.toFixed(2)},${pt.hr},${pt.maxZ.toFixed(2)}`)
    .join('\n');

  const logSection =
    '\n\nEvent_Timestamp,Severity,Message\n' +
    logs.map((l) => `${l.timestamp},${l.level.toUpperCase()},"${l.text.replace(/"/g, '""')}"`).join('\n');

  const blob = new Blob([header + rows + logSection], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `nanopulse-telemetry-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
