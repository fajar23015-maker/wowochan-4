import React from 'react';
import {
  ChevronDown,
  ChevronUp,
  CloudRain,
  Compass,
  Droplets,
  Eye,
  EyeOff,
  Languages,
  Lightbulb,
  LineChart,
  Moon,
  Pause,
  Play,
  Refrigerator,
  RotateCcw,
  Sun,
  Tags,
  Tv,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { CameraPresetId } from '../simulation/turbinePhysics';
import { ApplianceToggles } from '../simulation/villageLoad';

interface ControlDockProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  flowRateM3s: number;
  effectiveFlowRateM3s: number;
  onFlowRateChange: (value: number) => void;
  isPlaying: boolean;
  onTogglePlaying: () => void;
  isCutaway: boolean;
  onToggleCutaway: () => void;
  showMagneticAndPulses: boolean;
  onToggleMagneticAndPulses: () => void;
  showLabels: boolean;
  onToggleLabels: () => void;
  isNightMode: boolean;
  onToggleNightMode: () => void;
  isRainySeason: boolean;
  onToggleRainySeason: () => void;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  guidedTourActive: boolean;
  onToggleGuidedTour: () => void;
  showChart: boolean;
  onToggleChart: () => void;
  language: Language;
  onToggleLanguage: () => void;
  appliances: ApplianceToggles;
  onToggleAppliance: (key: keyof ApplianceToggles) => void;
  cameraPreset: CameraPresetId;
  manualOrbit: boolean;
  onSelectPreset: (preset: CameraPresetId) => void;
}

const CAMERA_IDS: CameraPresetId[] = [
  'tracking',
  'overview',
  'turbine',
  'belt',
  'generator',
  'transformer',
  'transmission',
  'house',
  'market',
  'engineer',
];

export const ControlDock: React.FC<ControlDockProps> = ({
  collapsed,
  onToggleCollapsed,
  flowRateM3s,
  effectiveFlowRateM3s,
  onFlowRateChange,
  isPlaying,
  onTogglePlaying,
  isCutaway,
  onToggleCutaway,
  showMagneticAndPulses,
  onToggleMagneticAndPulses,
  showLabels,
  onToggleLabels,
  isNightMode,
  onToggleNightMode,
  isRainySeason,
  onToggleRainySeason,
  audioEnabled,
  onToggleAudio,
  guidedTourActive,
  onToggleGuidedTour,
  showChart,
  onToggleChart,
  language,
  onToggleLanguage,
  appliances,
  onToggleAppliance,
  cameraPreset,
  manualOrbit,
  onSelectPreset,
}) => {
  const t = TRANSLATIONS[language];

  const applianceItems: Array<{
    key: keyof ApplianceToggles;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      key: 'lights',
      label: t.appliances.lights,
      icon: <Lightbulb className="h-3 w-3" aria-hidden="true" />,
    },
    {
      key: 'tv',
      label: t.appliances.tv,
      icon: <Tv className="h-3 w-3" aria-hidden="true" />,
    },
    {
      key: 'fridge',
      label: t.appliances.fridge,
      icon: <Refrigerator className="h-3 w-3" aria-hidden="true" />,
    },
    {
      key: 'pump',
      label: t.appliances.pump,
      icon: <Droplets className="h-3 w-3" aria-hidden="true" />,
    },
  ];

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-2 z-20 mx-auto flex w-[min(1250px,96vw)] flex-col items-center transition-transform duration-300 ease-out"
      style={{
        transform: collapsed ? 'translateY(calc(100% - 30px))' : 'translateY(0)',
      }}
    >
      {/* Collapse / Expand Tab */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-expanded={!collapsed}
        aria-label={collapsed ? t.dock.showControls : t.dock.hideControls}
        className="pointer-events-auto flex items-center gap-1.5 rounded-t-md border border-b-0 border-slate-700/90 bg-[#0f151ef2] px-3 py-1 text-[11px] font-medium text-slate-200 transition-colors hover:bg-[#192230] hover:text-white focus-visible:outline-2 focus-visible:outline-amber-400 whitespace-nowrap shrink-0"
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.dock.showControls}</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.dock.hideControls}</span>
          </>
        )}
      </button>

      {/* Main Unified Control Dock */}
      <section
        aria-label="Simulation and camera controls"
        className="pointer-events-auto w-full rounded-lg border border-slate-700/90 bg-[#0f151ef2] px-2.5 py-1.5 shadow-2xl"
      >
        <div className="flex flex-col gap-1.5">
          {/* Row 1: Camera Presets + Visualization & Mode Toggles */}
          <div className="flex flex-wrap items-center justify-between gap-1">
            <div
              role="group"
              aria-label="Camera views"
              className="flex flex-wrap items-center gap-0.5 rounded-md border border-slate-800 bg-slate-900/90 p-0.5"
            >
              {CAMERA_IDS.map((id) => {
                const active = !manualOrbit && !guidedTourActive && cameraPreset === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectPreset(id)}
                    aria-pressed={active}
                    className={`rounded px-1.5 py-1 text-[10.5px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      active
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {t.cameras[id]}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={onTogglePlaying}
                aria-label={isPlaying ? t.dock.pause : t.dock.play}
                className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/90 px-2 py-1 text-[11px] font-medium text-slate-100 transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3 w-3" aria-hidden="true" />
                    <span>{t.dock.pause}</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" aria-hidden="true" />
                    <span>{t.dock.play}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onToggleCutaway}
                aria-pressed={isCutaway}
                className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  isCutaway
                    ? 'border-amber-500/60 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                    : 'border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {isCutaway ? (
                  <Eye className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-3 w-3" aria-hidden="true" />
                )}
                <span>{t.dock.cutaway}</span>
              </button>

              <button
                type="button"
                onClick={onToggleMagneticAndPulses}
                aria-pressed={showMagneticAndPulses}
                className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  showMagneticAndPulses
                    ? 'border-amber-500/60 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                    : 'border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Zap className="h-3 w-3" aria-hidden="true" />
                <span>{t.dock.fluxEnergy}</span>
              </button>

              <button
                type="button"
                onClick={onToggleLabels}
                aria-pressed={showLabels}
                className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  showLabels
                    ? 'border-amber-500/60 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                    : 'border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Tags className="h-3 w-3" aria-hidden="true" />
                <span>{t.dock.labels}</span>
              </button>

              <button
                type="button"
                onClick={onToggleNightMode}
                aria-pressed={isNightMode}
                className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  isNightMode
                    ? 'border-indigo-400/70 bg-indigo-500/25 text-indigo-200 hover:bg-indigo-500/35'
                    : 'border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {isNightMode ? (
                  <Sun className="h-3 w-3 text-amber-300" aria-hidden="true" />
                ) : (
                  <Moon className="h-3 w-3" aria-hidden="true" />
                )}
                <span>{t.dock.nightMode}</span>
              </button>

              <button
                type="button"
                onClick={onToggleRainySeason}
                aria-pressed={isRainySeason}
                data-testid="rainy-season-btn"
                className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  isRainySeason
                    ? 'border-sky-400/70 bg-sky-500/25 text-sky-200 hover:bg-sky-500/35'
                    : 'border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <CloudRain className="h-3 w-3" aria-hidden="true" />
                <span>{t.dock.rainySeason}</span>
              </button>

              <button
                type="button"
                onClick={onToggleAudio}
                aria-pressed={audioEnabled}
                className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  audioEnabled
                    ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                    : 'border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {audioEnabled ? (
                  <Volume2 className="h-3 w-3 text-emerald-300" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3 w-3" aria-hidden="true" />
                )}
                <span>{t.dock.audio}</span>
              </button>

              <button
                type="button"
                onClick={onToggleGuidedTour}
                aria-pressed={guidedTourActive}
                className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  guidedTourActive
                    ? 'border-amber-400 bg-amber-500 text-slate-950 hover:bg-amber-400'
                    : 'border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Compass className="h-3 w-3" aria-hidden="true" />
                <span>{t.dock.guidedTour}</span>
              </button>

              <button
                type="button"
                onClick={onToggleChart}
                aria-pressed={showChart}
                className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  showChart
                    ? 'border-sky-400/70 bg-sky-500/20 text-sky-200 hover:bg-sky-500/30'
                    : 'border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <LineChart className="h-3 w-3" aria-hidden="true" />
                <span>{t.dock.chart}</span>
              </button>

              <button
                type="button"
                onClick={onToggleLanguage}
                aria-pressed={language === 'id'}
                data-testid="language-toggle-btn"
                className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  language === 'id'
                    ? 'border-amber-400/70 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                    : 'border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Languages className="h-3 w-3" aria-hidden="true" />
                <span>{t.dock.languageToggle}</span>
              </button>
            </div>
          </div>

          {/* Row 2: Individual House Appliance Toggles + Water Flow Rate Slider + Reset */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-800/90 pt-1.5">
            {/* Compact Individual Appliance Toggle Group */}
            <div
              role="group"
              aria-label={t.dock.appliancesLabel}
              className="flex flex-wrap items-center gap-1 rounded-md border border-slate-800 bg-slate-900/90 p-0.5"
            >
              <span className="px-1.5 text-[10px] font-medium tracking-wide text-slate-400 uppercase whitespace-nowrap">
                {t.dock.appliancesLabel}
              </span>
              {applianceItems.map((item) => {
                const active = appliances[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onToggleAppliance(item.key)}
                    aria-pressed={active}
                    data-testid={`appliance-${item.key}`}
                    className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      active
                        ? 'border border-emerald-500/45 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                        : 'border border-transparent text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Water Flow Rate Slider */}
            <div className="flex flex-1 min-w-[230px] items-center gap-2.5">
              <label
                htmlFor="flow-rate-slider"
                className="text-xs font-medium text-slate-300 whitespace-nowrap shrink-0"
              >
                {t.dock.flowRate}
              </label>
              <input
                id="flow-rate-slider"
                type="range"
                min={0}
                max={1.35}
                step={0.05}
                value={flowRateM3s}
                onChange={(e) => onFlowRateChange(parseFloat(e.target.value))}
                className="engineering-slider w-full cursor-pointer"
              />
              <span className="font-mono-tabular text-right text-xs font-medium text-amber-300 whitespace-nowrap shrink-0">
                {effectiveFlowRateM3s.toFixed(2)} m³/s
                {isRainySeason && (
                  <span className="ml-1 text-[10px] text-sky-300">
                    ({t.dock.rainBoostTag})
                  </span>
                )}
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="hidden xl:inline whitespace-nowrap">{t.dock.hint}</span>
              <button
                type="button"
                onClick={() => {
                  onFlowRateChange(0.85);
                  onSelectPreset('tracking');
                }}
                className="flex items-center gap-1 rounded px-2 py-1 text-xs text-slate-300 hover:bg-slate-800 hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>{t.dock.reset}</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
