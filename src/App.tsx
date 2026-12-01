import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  CameraPresetId,
  computeTurbineTelemetry,
  TURBINE_CONSTANTS,
} from './simulation/turbinePhysics';
import {
  ApplianceToggles,
  computeEffectiveFlowRate,
  computeGridStability,
  DEFAULT_APPLIANCE_TOGGLES,
} from './simulation/villageLoad';
import { Language, TRANSLATIONS } from './i18n/translations';
import { CrossflowSceneController } from './scene/CrossflowSceneController';
import { TelemetryHeader } from './components/TelemetryHeader';
import { ControlDock } from './components/ControlDock';
import { ComponentLabelsOverlay } from './components/ComponentLabelsOverlay';
import { GuidedTourBanner } from './components/GuidedTourBanner';
import { TelemetryChart, TelemetrySample } from './components/TelemetryChart';
import { ProjectedLabel } from './simulation/sceneLabels';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<CrossflowSceneController | null>(null);
  const labelNodesRef = useRef<Map<string, HTMLDivElement>>(new Map());

  const [flowRateM3s, setFlowRateM3s] = useState<number>(TURBINE_CONSTANTS.nominalFlowM3s);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isCutaway, setIsCutaway] = useState<boolean>(true);
  const [showMagneticAndPulses, setShowMagneticAndPulses] = useState<boolean>(true);
  const [showLabels, setShowLabels] = useState<boolean>(false);
  const [isNightMode, setIsNightMode] = useState<boolean>(false);
  const [isRainySeason, setIsRainySeason] = useState<boolean>(false);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(false);
  const [guidedTourActive, setGuidedTourActive] = useState<boolean>(false);
  const [guidedTourStageIndex, setGuidedTourStageIndex] = useState<number>(0);
  const [showChart, setShowChart] = useState<boolean>(false);
  const [language, setLanguage] = useState<Language>('en');
  const [appliances, setAppliances] = useState<ApplianceToggles>(
    DEFAULT_APPLIANCE_TOGGLES,
  );
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('tracking');
  const [manualOrbit, setManualOrbit] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [webglError, setWebglError] = useState<boolean>(false);

  const registerLabelRef = (id: string, el: HTMLDivElement | null) => {
    if (el) {
      labelNodesRef.current.set(id, el);
    } else {
      labelNodesRef.current.delete(id);
    }
  };

  const effectiveFlowRateM3s = useMemo(
    () => computeEffectiveFlowRate(flowRateM3s, isRainySeason),
    [flowRateM3s, isRainySeason],
  );
  const telemetry = useMemo(
    () => computeTurbineTelemetry(effectiveFlowRateM3s),
    [effectiveFlowRateM3s],
  );
  const gridStability = useMemo(
    () => computeGridStability(telemetry, appliances),
    [telemetry, appliances],
  );

  // Rolling 40-sample live telemetry buffer (20s window at 500ms tick)
  const latestMetricsRef = useRef<TelemetrySample>({
    turbineRpm: telemetry.turbineRpm,
    outputKw: telemetry.electricalPowerKw,
    demandKw: gridStability.totalDemandKw,
  });
  latestMetricsRef.current = {
    turbineRpm: telemetry.turbineRpm,
    outputKw: telemetry.electricalPowerKw,
    demandKw: gridStability.totalDemandKw,
  };

  const [telemetryHistory, setTelemetryHistory] = useState<TelemetrySample[]>(() => [
    latestMetricsRef.current,
    latestMetricsRef.current,
  ]);

  useEffect(() => {
    // Push immediate point when slider/appliances/rainy season change so chart responds instantaneously
    setTelemetryHistory((prev) => [...prev.slice(-39), latestMetricsRef.current]);
  }, [effectiveFlowRateM3s, appliances]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setTelemetryHistory((prev) => [...prev.slice(-39), latestMetricsRef.current]);
    }, 500);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  // Mount Three.js WebGL scene once outside React re-renders
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const controller = new CrossflowSceneController(
      container,
      {
        flowRateM3s,
        isPlaying,
        isCutaway,
        showMagneticAndPulses,
        showLabels,
        isNightMode,
        isRainySeason,
        appliances,
        guidedTourActive,
        cameraPreset,
        manualOrbit,
      },
      {
        onUserOrbit: () => {
          setManualOrbit(true);
          setGuidedTourActive(false);
        },
        onWebGLUnavailable: () => {
          setWebglError(true);
        },
        onGuidedTourStageChange: (stageIndex: number) => {
          setGuidedTourStageIndex(stageIndex);
        },
        onLabelsProject: (projected: ProjectedLabel[]) => {
          for (const item of projected) {
            const el = labelNodesRef.current.get(item.id);
            if (!el) continue;
            if (item.visible) {
              el.style.transform = `translate3d(${item.x.toFixed(1)}px, ${item.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
              el.style.opacity = '1';
            } else {
              el.style.opacity = '0';
            }
          }
        },
      },
    );
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push UI state updates into controller without tearing down WebGL context
  useEffect(() => {
    controllerRef.current?.updateState({
      flowRateM3s,
      isPlaying,
      isCutaway,
      showMagneticAndPulses,
      showLabels,
      isNightMode,
      isRainySeason,
      appliances,
      guidedTourActive,
      cameraPreset,
      manualOrbit,
    });
  }, [
    flowRateM3s,
    isPlaying,
    isCutaway,
    showMagneticAndPulses,
    showLabels,
    isNightMode,
    isRainySeason,
    appliances,
    guidedTourActive,
    cameraPreset,
    manualOrbit,
  ]);

  // Sync testability attributes on body
  useEffect(() => {
    document.body.dataset.state = isPlaying ? 'playing' : 'paused';
    document.body.dataset.camera = guidedTourActive
      ? 'tour'
      : manualOrbit
        ? 'orbit'
        : cameraPreset;
    document.body.dataset.cutaway = isCutaway ? 'on' : 'off';
    document.body.dataset.labels = showLabels ? 'on' : 'off';
    document.body.dataset.theme = isNightMode ? 'night' : 'day';
    document.body.dataset.rainy = isRainySeason ? 'on' : 'off';
    document.body.dataset.audio = audioEnabled ? 'on' : 'off';
    document.body.dataset.tour = guidedTourActive ? 'on' : 'off';
    document.body.dataset.tourStage = String(guidedTourStageIndex + 1);
    document.body.dataset.chart = showChart ? 'on' : 'off';
    document.body.dataset.language = language;
    document.body.dataset.brownout = gridStability.isBrownout ? 'on' : 'off';
    document.body.dataset.appliances = (
      Object.keys(appliances) as Array<keyof ApplianceToggles>
    )
      .filter((k) => appliances[k])
      .join(',');
  }, [
    isPlaying,
    cameraPreset,
    manualOrbit,
    isCutaway,
    showLabels,
    isNightMode,
    isRainySeason,
    audioEnabled,
    guidedTourActive,
    guidedTourStageIndex,
    showChart,
    language,
    gridStability.isBrownout,
    appliances,
  ]);

  // Keyboard shortcut 'H' to toggle Cinema / Zen control dock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'h' &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectPreset = (preset: CameraPresetId) => {
    setGuidedTourActive(false);
    setManualOrbit(false);
    setCameraPreset(preset);
  };

  const handleToggleAudio = async () => {
    const next = !audioEnabled;
    setAudioEnabled(next);
    await controllerRef.current?.setAudioEnabled(next);
  };

  const handleToggleGuidedTour = () => {
    if (guidedTourActive) {
      setGuidedTourActive(false);
    } else {
      setManualOrbit(false);
      setGuidedTourStageIndex(0);
      setGuidedTourActive(true);
    }
  };

  const handleJumpTourStage = (index: number) => {
    setManualOrbit(false);
    setGuidedTourStageIndex(index);
    controllerRef.current?.jumpToTourStage(index);
  };

  const handleToggleAppliance = (key: keyof ApplianceToggles) => {
    setAppliances((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const t = TRANSLATIONS[language];

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#9fd0ee] select-none">
      {/* Dedicated isolated WebGL mount node */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 h-full w-full"
        aria-label="3D Crossflow Water Turbine and Synchronous Generator Cutaway Viewport"
      />

      {webglError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#131922] p-6 text-center">
          <div className="max-w-md rounded-lg border border-slate-700 bg-slate-900 p-6">
            <h2 className="font-display text-xl font-semibold text-white">
              WebGL Rendering Unavailable
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Hardware or software WebGL acceleration is disabled in this browser context. Please enable WebGL to view the interactive 3D engineering cutaway.
            </p>
          </div>
        </div>
      )}

      <ComponentLabelsOverlay
        visible={showLabels}
        language={language}
        registerLabelRef={registerLabelRef}
      />

      <TelemetryHeader
        telemetry={telemetry}
        gridStability={gridStability}
        language={language}
        manualOrbit={manualOrbit}
      />

      {/* Non-overlapping Top-Center Stack for Brownout Alert & Guided Tour Banner */}
      <div className="pointer-events-none fixed inset-x-0 top-[104px] z-10 flex flex-col items-center gap-2 lg:top-[74px]">
        {gridStability.isBrownout && (
          <div
            role="alert"
            data-testid="brownout-alert"
            className="pointer-events-auto flex items-center gap-2.5 rounded-md border border-rose-500/75 bg-[#2a0b12f2] px-3.5 py-1.5 text-xs shadow-xl"
          >
            <AlertTriangle
              className="h-4 w-4 shrink-0 text-rose-400"
              aria-hidden="true"
            />
            <span className="font-mono-tabular font-bold tracking-wide text-rose-300 uppercase">
              {t.brownout.badge}
            </span>
            <span className="hidden text-rose-100 sm:inline">{t.brownout.detail}</span>
          </div>
        )}

        <GuidedTourBanner
          active={guidedTourActive}
          stageIndex={guidedTourStageIndex}
          language={language}
          onJumpStage={handleJumpTourStage}
          onExitTour={() => setGuidedTourActive(false)}
        />
      </div>

      <TelemetryChart
        visible={showChart}
        samples={telemetryHistory}
        language={language}
        ballastKw={gridStability.ballastDivertedKw}
      />

      <ControlDock
        collapsed={dockCollapsed}
        onToggleCollapsed={() => setDockCollapsed((v) => !v)}
        flowRateM3s={flowRateM3s}
        effectiveFlowRateM3s={effectiveFlowRateM3s}
        onFlowRateChange={setFlowRateM3s}
        isPlaying={isPlaying}
        onTogglePlaying={() => setIsPlaying((v) => !v)}
        isCutaway={isCutaway}
        onToggleCutaway={() => setIsCutaway((v) => !v)}
        showMagneticAndPulses={showMagneticAndPulses}
        onToggleMagneticAndPulses={() => setShowMagneticAndPulses((v) => !v)}
        showLabels={showLabels}
        onToggleLabels={() => setShowLabels((v) => !v)}
        isNightMode={isNightMode}
        onToggleNightMode={() => setIsNightMode((v) => !v)}
        isRainySeason={isRainySeason}
        onToggleRainySeason={() => setIsRainySeason((v) => !v)}
        audioEnabled={audioEnabled}
        onToggleAudio={handleToggleAudio}
        guidedTourActive={guidedTourActive}
        onToggleGuidedTour={handleToggleGuidedTour}
        showChart={showChart}
        onToggleChart={() => setShowChart((v) => !v)}
        language={language}
        onToggleLanguage={() => setLanguage((l) => (l === 'en' ? 'id' : 'en'))}
        appliances={appliances}
        onToggleAppliance={handleToggleAppliance}
        cameraPreset={cameraPreset}
        manualOrbit={manualOrbit}
        onSelectPreset={handleSelectPreset}
      />
    </main>
  );
}
