import { TurbineTelemetry } from './turbinePhysics';

export interface ApplianceToggles {
  lights: boolean;
  tv: boolean;
  fridge: boolean;
  pump: boolean;
}

export const DEFAULT_APPLIANCE_TOGGLES: ApplianceToggles = {
  lights: true,
  tv: true,
  fridge: true,
  pump: true,
};

export const APPLIANCE_POWER_KW: Record<keyof ApplianceToggles, number> = {
  lights: 3.4,
  tv: 1.8,
  fridge: 4.8,
  pump: 18.0,
};

export const RAINY_FLOW_BOOST_M3S = 0.4;

export function computeEffectiveFlowRate(
  baseFlowM3s: number,
  isRainySeason: boolean,
): number {
  const clampedBase = Math.max(0, Math.min(1.35, baseFlowM3s));
  if (!isRainySeason) return clampedBase;
  return Math.min(1.35, clampedBase + RAINY_FLOW_BOOST_M3S);
}

// Baseline residential demand from the 4 neighboring village cottages (when energized)
export const VILLAGE_BASE_DEMAND_KW = 12.0;

export interface GridStabilityMetrics {
  totalDemandKw: number;
  houseAppliancesKw: number;
  villageBaseKw: number;
  ballastDivertedKw: number;
  ballastLoadNorm: number;
  effectiveFrequencyHz: number;
  effectiveVoltageV: number;
  isBrownout: boolean;
  isGridPowered: boolean;
  activeApplianceCount: number;
  lightStabilityFactor: number;
}

export function computeVillageDemandKw(appliances: ApplianceToggles): {
  totalDemandKw: number;
  houseAppliancesKw: number;
  villageBaseKw: number;
  activeApplianceCount: number;
} {
  let houseAppliancesKw = 0;
  let activeApplianceCount = 0;

  (Object.keys(APPLIANCE_POWER_KW) as Array<keyof ApplianceToggles>).forEach((key) => {
    if (appliances[key]) {
      houseAppliancesKw += APPLIANCE_POWER_KW[key];
      activeApplianceCount += 1;
    }
  });

  const villageBaseKw = VILLAGE_BASE_DEMAND_KW;
  return {
    totalDemandKw: houseAppliancesKw + villageBaseKw,
    houseAppliancesKw,
    villageBaseKw,
    activeApplianceCount,
  };
}

export function computeGridStability(
  telemetry: TurbineTelemetry,
  appliances: ApplianceToggles,
): GridStabilityMetrics {
  const {
    totalDemandKw,
    houseAppliancesKw,
    villageBaseKw,
    activeApplianceCount,
  } = computeVillageDemandKw(appliances);

  const isGridPowered = telemetry.flowRateM3s > 0.005 && telemetry.electricalPowerKw > 0.2;

  if (!isGridPowered) {
    return {
      totalDemandKw,
      houseAppliancesKw,
      villageBaseKw,
      ballastDivertedKw: 0,
      ballastLoadNorm: 0,
      effectiveFrequencyHz: 0,
      effectiveVoltageV: 0,
      isBrownout: false,
      isGridPowered: false,
      activeApplianceCount,
      lightStabilityFactor: 0,
    };
  }

  const deficit = totalDemandKw - telemetry.electricalPowerKw;
  const isBrownout = deficit > 0.05 && totalDemandKw > 0;

  if (isBrownout) {
    const supplyRatio = Math.max(
      0,
      Math.min(0.99, telemetry.electricalPowerKw / totalDemandKw),
    );
    // Mechanical governor overload drags frequency strictly below 50 Hz (28..48.5 Hz)
    const effectiveFrequencyHz = 28.0 + supplyRatio * 20.5;
    const voltageSag = 0.22 + supplyRatio * 0.52;
    const effectiveVoltageV = telemetry.distributionVoltageV * voltageSag;

    return {
      totalDemandKw,
      houseAppliancesKw,
      villageBaseKw,
      ballastDivertedKw: 0,
      ballastLoadNorm: 0,
      effectiveFrequencyHz,
      effectiveVoltageV,
      isBrownout: true,
      isGridPowered: true,
      activeApplianceCount,
      lightStabilityFactor: supplyRatio * 0.65,
    };
  }

  // Normal / ELC-regulated regime: ELC diverts surplus power into ballast resistors to hold nominal frequency
  const ballastDivertedKw = Math.max(0, telemetry.electricalPowerKw - totalDemandKw);
  const ballastLoadNorm = Math.min(1, ballastDivertedKw / 95);

  return {
    totalDemandKw,
    houseAppliancesKw,
    villageBaseKw,
    ballastDivertedKw,
    ballastLoadNorm,
    effectiveFrequencyHz: telemetry.frequencyHz,
    effectiveVoltageV: telemetry.distributionVoltageV,
    isBrownout: false,
    isGridPowered: true,
    activeApplianceCount,
    lightStabilityFactor: 1.0,
  };
}
