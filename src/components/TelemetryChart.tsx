import React from 'react';
import { Language, TRANSLATIONS } from '../i18n/translations';

export interface TelemetrySample {
  turbineRpm: number;
  outputKw: number;
  demandKw: number;
}

interface TelemetryChartProps {
  visible: boolean;
  samples: TelemetrySample[];
  language: Language;
  ballastKw: number;
}

const CHART_W = 280;
const CHART_H = 104;
const PAD_L = 4;
const PAD_R = 4;
const PAD_T = 8;
const PAD_B = 8;

function buildPolylinePoints(
  values: number[],
  maxVal: number,
  capacity: number,
): string {
  if (values.length === 0) return '';
  const innerW = CHART_W - PAD_L - PAD_R;
  const innerH = CHART_H - PAD_T - PAD_B;
  const denom = Math.max(1, capacity - 1);
  const startOffset = Math.max(0, capacity - values.length);

  return values
    .map((v, idx) => {
      const x = PAD_L + ((startOffset + idx) / denom) * innerW;
      const norm = Math.max(0, Math.min(1, v / maxVal));
      const y = PAD_T + innerH * (1 - norm);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export const TelemetryChart: React.FC<TelemetryChartProps> = ({
  visible,
  samples,
  language,
  ballastKw,
}) => {
  if (!visible) return null;

  const t = TRANSLATIONS[language].chart;
  const maxCapacity = 40;
  const latest = samples[samples.length - 1] ?? {
    turbineRpm: 0,
    outputKw: 0,
    demandKw: 0,
  };

  const rpmPoints = buildPolylinePoints(
    samples.map((s) => s.turbineRpm),
    750,
    maxCapacity,
  );
  const outputPoints = buildPolylinePoints(
    samples.map((s) => s.outputKw),
    190,
    maxCapacity,
  );
  const demandPoints = buildPolylinePoints(
    samples.map((s) => s.demandKw),
    190,
    maxCapacity,
  );

  return (
    <aside
      aria-label={t.title}
      data-testid="telemetry-chart"
      className="pointer-events-auto fixed right-4 bottom-[164px] z-10 w-[308px] rounded-lg border border-slate-700/90 bg-[#0d131ef2] px-3 py-2.5 shadow-2xl"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xs font-semibold tracking-tight text-slate-100">
          {t.title}
        </h2>
        <span className="font-mono-tabular text-[10px] text-orange-300">
          {t.ballastKw}: {ballastKw.toFixed(1)}
        </span>
      </div>

      <div className="mt-1.5 rounded border border-slate-800 bg-slate-950/70 p-1">
        <svg
          viewBox={`0 0 ${CHART_W} ${CHART_H}`}
          className="h-[104px] w-full overflow-visible"
          role="img"
          aria-label={t.title}
        >
          {/* Subtle horizontal reference grid lines */}
          {[0.25, 0.5, 0.75].map((frac) => {
            const y = PAD_T + (CHART_H - PAD_T - PAD_B) * frac;
            return (
              <line
                key={frac}
                x1={PAD_L}
                x2={CHART_W - PAD_R}
                y1={y}
                y2={y}
                stroke="#1e293b"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
            );
          })}

          {rpmPoints && (
            <polyline
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={rpmPoints}
            />
          )}
          {outputPoints && (
            <polyline
              fill="none"
              stroke="#fbbf24"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={outputPoints}
            />
          )}
          {demandPoints && (
            <polyline
              fill="none"
              stroke="#34d399"
              strokeWidth="2"
              strokeDasharray="4 2"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={demandPoints}
            />
          )}
        </svg>
      </div>

      <div className="mt-2 grid grid-cols-3 gap-1.5 text-[10px]">
        <div className="flex flex-col rounded bg-slate-900/90 px-1.5 py-1">
          <span className="flex items-center gap-1 text-slate-400">
            <span className="inline-block h-1.5 w-2.5 rounded-sm bg-sky-400" />
            <span className="truncate">{t.turbineRpm}</span>
          </span>
          <strong className="font-mono-tabular mt-0.5 text-[11px] text-sky-300">
            {Math.round(latest.turbineRpm)}
          </strong>
        </div>
        <div className="flex flex-col rounded bg-slate-900/90 px-1.5 py-1">
          <span className="flex items-center gap-1 text-slate-400">
            <span className="inline-block h-1.5 w-2.5 rounded-sm bg-amber-400" />
            <span className="truncate">{t.outputKw}</span>
          </span>
          <strong className="font-mono-tabular mt-0.5 text-[11px] text-amber-300">
            {latest.outputKw.toFixed(1)}
          </strong>
        </div>
        <div className="flex flex-col rounded bg-slate-900/90 px-1.5 py-1">
          <span className="flex items-center gap-1 text-slate-400">
            <span className="inline-block h-1.5 w-2.5 rounded-sm bg-emerald-400" />
            <span className="truncate">{t.demandKw}</span>
          </span>
          <strong className="font-mono-tabular mt-0.5 text-[11px] text-emerald-300">
            {latest.demandKw.toFixed(1)}
          </strong>
        </div>
      </div>
    </aside>
  );
};
