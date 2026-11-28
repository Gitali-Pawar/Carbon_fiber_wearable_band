export type Scenario = 'normal' | 'dehydration' | 'arrhythmia';

export type LogLevel = 'info' | 'warn' | 'crit';

export interface TelemetryLogEntry {
  id: string;
  timestamp: string;
  text: string;
  level: LogLevel;
}

export interface BaselineMemory {
  hr: number[];
  na: number[];
  gluc: number[];
}

export interface BiomarkerSnapshot {
  hr: number;
  hrv: number;
  na: number;
  gluc: number;
  imp: number;
  bgMgDl: number;
  hydrationPct: number;
  skinTempC: number;
  ph: number;
  snrDb: number;
  zHr: number;
  zNa: number;
  zGl: number;
  maxZ: number;
  confidencePct: number;
  timestamp: string;
}

export interface TrendPoint {
  timeLabel: string;
  na: number;
  gluc: number;
  hr: number;
  maxZ: number;
}
