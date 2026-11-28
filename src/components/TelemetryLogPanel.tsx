import React, { useState } from 'react';
import type { TelemetryLogEntry } from '../types/telemetry';

interface TelemetryLogPanelProps {
  logs: TelemetryLogEntry[];
  onClear: () => void;
}

export const TelemetryLogPanel: React.FC<TelemetryLogPanelProps> = ({
  logs,
  onClear,
}) => {
  const [filter, setFilter] = useState<'all' | 'alerts'>('all');

  const visibleLogs =
    filter === 'alerts'
      ? logs.filter((entry) => entry.level === 'warn' || entry.level === 'crit')
      : logs;

  return (
    <section
      id="event-log"
      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-3.5 flex-1"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight">
            Real-Time Telemetry Event Log
          </h2>
          <p className="text-xs text-slate-500 font-mono mt-0.5">
            {logs.length} Events Recorded · Chronological Stream
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilter('alerts')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'alerts'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Alerts
            </button>
          </div>

          <button
            type="button"
            onClick={onClear}
            className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Clear
          </button>
        </div>
      </div>

      {visibleLogs.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
          No {filter === 'alerts' ? 'anomaly alerts' : 'telemetry events'} in the current buffer.
        </div>
      ) : (
        <ul className="telemetry-scroll flex flex-col gap-1.5 max-h-[215px] overflow-y-auto pr-1">
          {visibleLogs.map((entry) => {
            const style =
              entry.level === 'crit'
                ? 'bg-red-50/70 border-red-200 text-red-950 font-medium'
                : entry.level === 'warn'
                ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                : 'bg-slate-50 border-slate-200 text-slate-800';

            const tag =
              entry.level === 'crit'
                ? 'CRIT'
                : entry.level === 'warn'
                ? 'WARN'
                : 'INFO';

            const tagColor =
              entry.level === 'crit'
                ? 'text-red-700'
                : entry.level === 'warn'
                ? 'text-amber-700'
                : 'text-blue-700';

            return (
              <li
                key={entry.id}
                className={`px-3 py-2 rounded-lg border text-xs leading-snug flex items-start gap-2.5 ${style}`}
              >
                <span
                  className={`font-mono font-semibold text-[11px] shrink-0 pt-px ${tagColor}`}
                >
                  {tag}
                </span>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0 pt-px">
                  [{entry.timestamp}]
                </span>
                <span className="text-slate-800">{entry.text}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
