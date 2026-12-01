import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_PRESETS,
  computeCrossflowEfficiency,
  computeTurbineTelemetry,
  evaluateTrackingShot,
  TURBINE_CONSTANTS,
} from './turbinePhysics';
import {
  ndcToScreenPosition,
  SCENE_LABEL_ANCHORS,
} from './sceneLabels';
import {
  computeHouseLoadStatus,
  evaluateGuidedTourAtTime,
  GUIDED_TOUR_STAGES,
} from './guidedTour';

import {
  computeEffectiveFlowRate,
  computeGridStability,
  computeVillageDemandKw,
  DEFAULT_APPLIANCE_TOGGLES,
} from './villageLoad';
import { TRANSLATIONS } from '../i18n/translations';

test('zero water flow yields zero speed, zero voltage, and zero power', () => {
  const result = computeTurbineTelemetry(0);
  assert.equal(result.flowRateM3s, 0);
  assert.equal(result.turbineRpm, 0);
  assert.equal(result.generatorRpm, 0);
  assert.equal(result.frequencyHz, 0);
  assert.equal(result.generatorVoltageV, 0);
  assert.equal(result.distributionVoltageV, 0);
  assert.equal(result.electricalPowerKw, 0);
});

test('crossflow efficiency stays above 78% across mid-to-high operating range', () => {
  for (const flow of [0.45, 0.7, 0.85, 1.0, 1.15]) {
    const eff = computeCrossflowEfficiency(flow);
    assert.ok(eff >= 0.78 && eff <= 0.84, `Expected flat efficiency at flow ${flow}, got ${eff}`);
  }
});

test('belt pulley ratio steps up generator RPM and transformer/distribution voltages accurately', () => {
  const result = computeTurbineTelemetry(TURBINE_CONSTANTS.nominalFlowM3s);
  const expectedRatio =
    TURBINE_CONSTANTS.driverPulleyRadiusM / TURBINE_CONSTANTS.drivenPulleyRadiusM;

  assert.ok(Math.abs(result.pulleyRatio - expectedRatio) < 1e-6);
  assert.ok(Math.abs(result.generatorRpm - result.turbineRpm * expectedRatio) < 1e-6);
  assert.ok(result.electricalPowerKw > 0 && result.electricalPowerKw < result.hydraulicPowerKw);
  assert.ok(Math.abs(result.frequencyHz - 60) < 2.5);
  assert.ok(result.transformerVoltageKv > 10.5 && result.transformerVoltageKv <= 11.1);
  assert.ok(Math.abs(result.distributionVoltageV - 220) < 5);
});

test('Transmission, House, Market, and Engineer camera presets exist and tracking shot covers house & market', () => {
  assert.ok(CAMERA_PRESETS.transmission.position[0] > 6);
  assert.ok(CAMERA_PRESETS.house.position[0] > 15);
  assert.ok(CAMERA_PRESETS.market.position[0] > 24);
  assert.ok(CAMERA_PRESETS.engineer.position.length === 3);

  const start = evaluateTrackingShot(0);
  const nearEnd = evaluateTrackingShot(0.9999);
  const atHouse = evaluateTrackingShot(0.68);
  const atMarket = evaluateTrackingShot(0.79);

  for (let i = 0; i < 3; i++) {
    assert.ok(Math.abs(start.position[i] - nearEnd.position[i]) < 0.05);
    assert.ok(Math.abs(start.target[i] - nearEnd.target[i]) < 0.05);
  }
  assert.ok(atHouse.position[0] > 14, `Expected tracking shot to reach house corridor, got x=${atHouse.position[0]}`);
  assert.ok(atHouse.position[2] > 3.0, 'Camera should stay in front of the cutaway (+Z)');
  assert.ok(atMarket.position[0] > 22, `Expected tracking shot to sweep over Pasar Desa, got x=${atMarket.position[0]}`);
});

test('all 8 required floating 3D component labels are defined in EN and ID and project cleanly', () => {
  const expectedLabels = [
    'Penstock Pipe',
    'Crossflow Runner',
    'V-Belt Drive',
    'Synchronous Generator',
    'Step-Up Transformer (11 kV)',
    'Transmission Lines',
    'Step-Down Transformer (220 V)',
    'Consumer House',
  ];
  assert.deepEqual(
    SCENE_LABEL_ANCHORS.map((l) => l.text),
    expectedLabels,
  );
  assert.ok(SCENE_LABEL_ANCHORS.every((l) => l.textId.length > 0));

  const center = ndcToScreenPosition(0, 0, 0.5, 1280, 800);
  assert.equal(center.visible, true);
  assert.equal(center.x, 640);
  assert.equal(center.y, 400);

  const behind = ndcToScreenPosition(0, 0, 1.2, 1280, 800);
  assert.equal(behind.visible, false);
});

test('guided tour covers all 5 ordered energy conversion stages with EN & ID copy', () => {
  assert.equal(GUIDED_TOUR_STAGES.length, 5);
  assert.ok(GUIDED_TOUR_STAGES.every((s) => s.titleId.length > 0 && s.subtitleId.length > 0));
  assert.equal(evaluateGuidedTourAtTime(0).stage.stageNumber, 1);
  assert.equal(evaluateGuidedTourAtTime(7.5).stage.stageNumber, 2);
  assert.equal(evaluateGuidedTourAtTime(14.5).stage.stageNumber, 3);
  assert.equal(evaluateGuidedTourAtTime(21.5).stage.stageNumber, 4);
  assert.equal(evaluateGuidedTourAtTime(28.5).stage.stageNumber, 5);

  const normal = computeHouseLoadStatus('normal', 112.9, 220);
  const peak = computeHouseLoadStatus('peak', 112.9, 220);
  const unpowered = computeHouseLoadStatus('peak', 0, 0);

  assert.ok(peak.demandKw > normal.demandKw * 2);
  assert.ok(peak.activeAppliances > normal.activeAppliances);
  assert.equal(unpowered.demandKw, 0);
  assert.equal(unpowered.activeAppliances, 0);
});

test('individual appliances, ELC ballast diversion, and low-flow brownout (< 50 Hz) behave accurately', () => {
  const fullDemand = computeVillageDemandKw(DEFAULT_APPLIANCE_TOGGLES);
  const noPumpDemand = computeVillageDemandKw({
    ...DEFAULT_APPLIANCE_TOGGLES,
    pump: false,
  });
  assert.ok(noPumpDemand.totalDemandKw < fullDemand.totalDemandKw);
  assert.equal(fullDemand.activeApplianceCount, 4);
  assert.equal(noPumpDemand.activeApplianceCount, 3);

  // Nominal flow: surplus power diverted into ELC ballast, frequency stays normal (>= 55 Hz)
  const nominalTel = computeTurbineTelemetry(0.85);
  const nominalGrid = computeGridStability(nominalTel, DEFAULT_APPLIANCE_TOGGLES);
  assert.equal(nominalGrid.isBrownout, false);
  assert.ok(nominalGrid.ballastDivertedKw > 50);
  assert.ok(nominalGrid.effectiveFrequencyHz >= 58);

  // Low flow: output drops below total demand -> brownout triggers & frequency drops below 50 Hz
  const lowTel = computeTurbineTelemetry(0.2);
  const brownoutGrid = computeGridStability(lowTel, DEFAULT_APPLIANCE_TOGGLES);
  assert.equal(brownoutGrid.isBrownout, true);
  assert.equal(brownoutGrid.ballastDivertedKw, 0);
  assert.ok(
    brownoutGrid.effectiveFrequencyHz < 50,
    `Expected brownout frequency < 50 Hz, got ${brownoutGrid.effectiveFrequencyHz}`,
  );
  assert.ok(brownoutGrid.effectiveVoltageV < 180);
});

test('bilingual EN/ID translations cover brownout badge, Rainy Season, and all camera labels', () => {
  assert.equal(TRANSLATIONS.en.brownout.badge, 'LOW FLOW / BROWNOUT');
  assert.ok(TRANSLATIONS.id.brownout.badge.includes('BROWNOUT'));
  assert.equal(TRANSLATIONS.en.dock.rainySeason, 'Rainy Season');
  assert.equal(TRANSLATIONS.id.dock.rainySeason, 'Musim Hujan');
  assert.equal(TRANSLATIONS.en.cameras.market, 'Market & Road');
  assert.equal(TRANSLATIONS.id.cameras.market, 'Pasar & Jalan');
  assert.equal(TRANSLATIONS.en.cameras.engineer, 'Engineer Cam');
  assert.equal(TRANSLATIONS.id.cameras.engineer, 'Kamera Teknisi');
});

test('Rainy Season boosts effective river inflow, turbine RPM, output kW, and rescues low-flow brownout', () => {
  const dryFlow = computeEffectiveFlowRate(0.85, false);
  const rainyFlow = computeEffectiveFlowRate(0.85, true);
  assert.equal(dryFlow, 0.85);
  assert.ok(rainyFlow > dryFlow && rainyFlow <= 1.35);

  const dryTel = computeTurbineTelemetry(dryFlow);
  const rainyTel = computeTurbineTelemetry(rainyFlow);
  assert.ok(rainyTel.turbineRpm > dryTel.turbineRpm);
  assert.ok(rainyTel.electricalPowerKw > dryTel.electricalPowerKw);

  const rainyGrid = computeGridStability(rainyTel, DEFAULT_APPLIANCE_TOGGLES);
  const dryGrid = computeGridStability(dryTel, DEFAULT_APPLIANCE_TOGGLES);
  assert.ok(rainyGrid.ballastDivertedKw > dryGrid.ballastDivertedKw);

  // Low flow 0.20 m³/s causes brownout in dry season, but Rainy Season inflow boost restores stable 60 Hz supply
  const lowRainFlow = computeEffectiveFlowRate(0.2, true);
  const lowRainGrid = computeGridStability(
    computeTurbineTelemetry(lowRainFlow),
    DEFAULT_APPLIANCE_TOGGLES,
  );
  assert.equal(lowRainGrid.isBrownout, false);
  assert.ok(lowRainGrid.effectiveFrequencyHz >= 50);
});

