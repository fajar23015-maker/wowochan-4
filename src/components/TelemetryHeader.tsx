import React from 'react';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { TurbineTelemetry } from '../simulation/turbinePhysics';
import { GridStabilityMetrics } from '../simulation/villageLoad';

interface TelemetryHeaderProps {
  telemetry: TurbineTelemetry;
  gridStability: GridStabilityMetrics;
  language: Language;
  manualOrbit: boolean;
}

export const TelemetryHeader: React.FC<TelemetryHeaderProps> = ({
  telemetry,
  gridStability,
  language,
  manualOrbit,
}) => {
  const t = TRANSLATIONS[language];
  const isBrownout = gridStability.isBrownout;

  return (
    <header className="pointer-events-none fixed top-3 left-4 right-4 z-10 flex flex-wrap items-center justify-between gap-2 lg:flex-nowrap">
      <div className="pointer-events-auto rounded-md border border-slate-700/80 bg-[#0f151ee8] px-2.5 py-1.5">
        <h1 className="font-display text-sm font-semibold tracking-tight text-slate-50 sm:text-[15px] whitespace-nowrap">
          {t.appTitle}
        </h1>
        <p className="text-[10.5px] text-slate-300 whitespace-nowrap">{t.appSubtitle}</p>
      </div>

      <div
        className="pointer-events-auto flex flex-wrap items-center gap-x-1.5 gap-y-1 rounded-md border border-slate-700/80 bg-[#0f151ee8] px-2.5 py-2 text-[11px] text-slate-200 lg:flex-nowrap"
        aria-label="Live engineering telemetry"
      >
        <span className="font-mono-tabular whitespace-nowrap">
          <span className="text-slate-400">{t.telemetry.turbine} </span>
          <strong className="font-medium text-slate-50">
            {Math.round(telemetry.turbineRpm)} RPM
          </strong>
        </span>
        <span className="text-slate-600" aria-hidden="true">
          ·
        </span>
        <span className="font-mono-tabular whitespace-nowrap">
          <span className="text-slate-400">{t.telemetry.generator} </span>
          <strong className="font-medium text-slate-50">
            {Math.round(telemetry.generatorRpm)} RPM
          </strong>
        </span>
        <span className="text-slate-600" aria-hidden="true">
          ·
        </span>
        <span className="font-mono-tabular whitespace-nowrap" data-testid="freq-readout">
          <span className="text-slate-400">{t.telemetry.frequency} </span>
          <strong
            className={`font-medium ${
              isBrownout ? 'text-rose-400' : 'text-slate-50'
            }`}
          >
            {gridStability.effectiveFrequencyHz.toFixed(1)} Hz
          </strong>
        </span>
        <span className="text-slate-600" aria-hidden="true">
          ·
        </span>
        <span className="font-mono-tabular whitespace-nowrap">
          <span className="text-slate-400">{t.telemetry.output} </span>
          <strong className="font-medium text-amber-400">
            {telemetry.electricalPowerKw.toFixed(1)} kW
          </strong>
        </span>
        <span className="text-slate-600" aria-hidden="true">
          ·
        </span>
        <span
          className="font-mono-tabular whitespace-nowrap"
          data-testid="house-demand-readout"
        >
          <span className="text-slate-400">{t.telemetry.demand} </span>
          <strong
            className={`font-medium ${
              isBrownout ? 'text-rose-400' : 'text-emerald-300'
            }`}
          >
            {gridStability.totalDemandKw.toFixed(1)} kW
          </strong>
        </span>
        <span className="text-slate-600" aria-hidden="true">
          ·
        </span>
        <span className="font-mono-tabular whitespace-nowrap" data-testid="elc-readout">
          <span className="text-slate-400">{t.telemetry.elcBallast} </span>
          <strong
            className={`font-medium ${
              gridStability.ballastDivertedKw > 0.2
                ? 'text-orange-300'
                : 'text-slate-400'
            }`}
          >
            {gridStability.ballastDivertedKw.toFixed(1)} kW
          </strong>
        </span>
        <span className="text-slate-600" aria-hidden="true">
          ·
        </span>
        <span className="font-mono-tabular text-slate-300 whitespace-nowrap">
          {telemetry.transformerVoltageKv.toFixed(1)} kV →{' '}
          {Math.round(gridStability.effectiveVoltageV)} V
        </span>
        {manualOrbit && (
          <>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-400 whitespace-nowrap">
              {t.telemetry.freeOrbit}
            </span>
          </>
        )}
      </div>
    </header>
  );
};
