export type CameraPresetId =
  | 'tracking'
  | 'overview'
  | 'turbine'
  | 'belt'
  | 'generator'
  | 'transformer'
  | 'transmission'
  | 'house'
  | 'market'
  | 'engineer';

export interface TurbineTelemetry {
  flowRateM3s: number;
  headMeters: number;
  hydraulicPowerKw: number;
  turbineEfficiency: number;
  turbineRpm: number;
  turbineOmegaRadS: number;
  beltSpeedMs: number;
  pulleyRatio: number;
  generatorRpm: number;
  generatorOmegaRadS: number;
  frequencyHz: number;
  generatorVoltageV: number;
  transformerVoltageKv: number;
  distributionVoltageV: number;
  electricalPowerKw: number;
}

export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
}

export const TURBINE_CONSTANTS = {
  waterDensityKgM3: 1000,
  gravityMs2: 9.81,
  netHeadMeters: 18.0,
  driverPulleyRadiusM: 0.56,
  drivenPulleyRadiusM: 0.24,
  beltEfficiency: 0.96,
  generatorEfficiency: 0.94,
  generatorPoles: 6,
  nominalGeneratorVoltageV: 400,
  transformerStepUpRatio: 27.5, // 400V -> 11.0 kV
  nominalFlowM3s: 0.85,
} as const;

/**
 * Crossflow (Banki-Michell) turbine efficiency curve.
 * Remains relatively flat (~80-84%) across a wide partial-flow range (0.3 - 1.2 m^3/s).
 */
export function computeCrossflowEfficiency(flowRateM3s: number): number {
  if (flowRateM3s <= 0.01) return 0;
  const qNorm = Math.min(Math.max(flowRateM3s / 1.0, 0), 1.5);
  // Smooth efficiency plateau around 0.835 between qNorm 0.45 and 1.15
  const lowFlowRamp = 1 - Math.exp(-qNorm * 7.5);
  const overloadDrop = Math.max(0, qNorm - 1.15) * 0.08;
  return Math.max(0, Math.min(0.84, 0.835 * lowFlowRamp - overloadDrop));
}

export function computeTurbineTelemetry(flowRateM3s: number): TurbineTelemetry {
  const q = Math.max(0, Math.min(1.5, flowRateM3s));
  const {
    waterDensityKgM3,
    gravityMs2,
    netHeadMeters,
    driverPulleyRadiusM,
    drivenPulleyRadiusM,
    beltEfficiency,
    generatorEfficiency,
    generatorPoles,
    nominalGeneratorVoltageV,
    transformerStepUpRatio,
  } = TURBINE_CONSTANTS;

  const hydraulicPowerW = waterDensityKgM3 * gravityMs2 * q * netHeadMeters;
  const hydraulicPowerKw = hydraulicPowerW / 1000;

  const turbineEfficiency = computeCrossflowEfficiency(q);
  const pulleyRatio = driverPulleyRadiusM / drivenPulleyRadiusM; // 2.3333

  // Runner speed scales smoothly with flow admission:
  // At nominal 0.85 m^3/s -> 514.29 RPM -> Generator 1200 RPM -> 60.0 Hz
  const turbineRpm =
    q <= 0.005 ? 0 : 120 + 394.2857 * Math.pow(q / 0.85, 0.42);
  const turbineOmegaRadS = (turbineRpm * Math.PI * 2) / 60;

  const beltSpeedMs = turbineOmegaRadS * driverPulleyRadiusM;
  const generatorRpm = turbineRpm * pulleyRatio;
  const generatorOmegaRadS = (generatorRpm * Math.PI * 2) / 60;

  // Synchronous frequency f = (P * N) / 120
  const frequencyHz = (generatorPoles * generatorRpm) / 120;

  // Excitation maintains regulated ~400V near rated speed, tapering smoothly below 35 Hz
  const voltageRegulation =
    q <= 0.005 ? 0 : Math.min(1, Math.pow(frequencyHz / 45, 0.65));
  const generatorVoltageV = nominalGeneratorVoltageV * voltageRegulation;
  const transformerVoltageKv =
    (generatorVoltageV * transformerStepUpRatio) / 1000;
  // Pole-mounted distribution transformer steps 11.0 kV down to 220 V residential service (50:1)
  const distributionVoltageV = (transformerVoltageKv * 1000) / 50;

  const electricalPowerKw =
    hydraulicPowerKw *
    turbineEfficiency *
    beltEfficiency *
    generatorEfficiency;

  return {
    flowRateM3s: q,
    headMeters: netHeadMeters,
    hydraulicPowerKw,
    turbineEfficiency,
    turbineRpm,
    turbineOmegaRadS,
    beltSpeedMs,
    pulleyRatio,
    generatorRpm,
    generatorOmegaRadS,
    frequencyHz,
    generatorVoltageV,
    transformerVoltageKv,
    distributionVoltageV,
    electricalPowerKw,
  };
}

export const CAMERA_PRESETS: Record<Exclude<CameraPresetId, 'tracking'>, CameraPose> = {
  overview: {
    position: [3.5, 9.2, 41.5],
    target: [3.5, 1.8, 1.5],
  },
  turbine: {
    position: [-2.85, 2.05, 4.25],
    target: [-3.0, 1.38, 0.05],
  },
  belt: {
    position: [-1.55, 1.95, 4.05],
    target: [-1.58, 1.42, 0.98],
  },
  generator: {
    position: [0.35, 2.05, 3.85],
    target: [-0.15, 1.45, 0.05],
  },
  transformer: {
    position: [3.15, 2.35, 5.1],
    target: [3.0, 1.35, -0.05],
  },
  transmission: {
    position: [10.4, 4.15, 12.2],
    target: [10.8, 2.55, -0.25],
  },
  house: {
    position: [19.4, 3.75, 11.4],
    target: [20.4, 1.65, -0.25],
  },
  market: {
    position: [29.0, 6.2, 23.8],
    target: [28.8, 0.95, 8.6],
  },
  engineer: {
    position: [1.5, 3.2, 6.2],
    target: [1.5, 1.0, 0.2],
  },
};

const TRACKING_WAYPOINTS: CameraPose[] = [
  // 1. Medium close-up on Crossflow Turbine water intake & spinning runner
  { position: [-3.35, 2.05, 4.5], target: [-3.0, 1.38, 0.1] },
  // 2. Gliding along turbine shaft -> large pulley -> moving V-belt drive
  { position: [-1.75, 1.85, 3.95], target: [-1.58, 1.42, 0.92] },
  // 3. Arriving at Synchronous Generator cutaway (rotor + copper stator coils + field lines)
  { position: [0.35, 2.05, 3.85], target: [-0.15, 1.45, 0.05] },
  // 4. Following golden electrical pulses into Control Panel & fenced 11 kV Step-Up Transformer
  { position: [3.15, 2.35, 5.1], target: [3.0, 1.35, -0.05] },
  // 5. Tracking overhead 11 kV transmission lines across grassy terrain
  { position: [9.8, 3.85, 9.8], target: [10.6, 2.95, -0.25] },
  // 6. Pole-mounted 11 kV -> 220 V step-down transformer & service drop
  { position: [15.6, 3.15, 6.5], target: [15.4, 2.65, -0.15] },
  // 7. Illuminated modern cutaway family house interior (breaker box, ceiling lights, TV, fridge)
  { position: [19.4, 2.65, 8.2], target: [19.6, 1.55, -0.35] },
  // 8. Scenic sweep over Pasar Desa traditional market & main road traffic
  { position: [29.0, 5.6, 21.2], target: [28.6, 1.1, 8.2] },
  // 9. Smooth wide overview pull-back across the complete hydro-to-village corridor before looping
  { position: [5.2, 8.8, 38.0], target: [5.2, 1.8, 1.5] },
];

function catmullRomScalar(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

/**
 * Evaluates a closed, smooth Catmull-Rom medium tracking shot loop
 * from the crossflow turbine shaft across the belt drive to the generator,
 * control panel, and transformer.
 * @param normalizedPhase 0..1 continuous cycle phase
 */
export function evaluateTrackingShot(normalizedPhase: number): CameraPose {
  const wrapped = ((normalizedPhase % 1) + 1) % 1;
  const n = TRACKING_WAYPOINTS.length;
  const scaled = wrapped * n;
  const idx = Math.floor(scaled) % n;
  const localT = scaled - Math.floor(scaled);

  const w0 = TRACKING_WAYPOINTS[(idx - 1 + n) % n];
  const w1 = TRACKING_WAYPOINTS[idx];
  const w2 = TRACKING_WAYPOINTS[(idx + 1) % n];
  const w3 = TRACKING_WAYPOINTS[(idx + 2) % n];

  return {
    position: [
      catmullRomScalar(w0.position[0], w1.position[0], w2.position[0], w3.position[0], localT),
      catmullRomScalar(w0.position[1], w1.position[1], w2.position[1], w3.position[1], localT),
      catmullRomScalar(w0.position[2], w1.position[2], w2.position[2], w3.position[2], localT),
    ],
    target: [
      catmullRomScalar(w0.target[0], w1.target[0], w2.target[0], w3.target[0], localT),
      catmullRomScalar(w0.target[1], w1.target[1], w2.target[1], w3.target[1], localT),
      catmullRomScalar(w0.target[2], w1.target[2], w2.target[2], w3.target[2], localT),
    ],
  };
}
