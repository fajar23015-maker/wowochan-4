import * as THREE from 'three';
import { EngineeringMaterials } from './materials';

export interface PowerDistributionRig {
  group: THREE.Group;
  update: (
    elapsed: number,
    powerNorm: number,
    showPulses: boolean,
    ballastLoadNorm: number,
  ) => void;
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _pt = new THREE.Vector3();
const _tan = new THREE.Vector3();

export function buildPowerDistribution(materials: EngineeringMaterials): PowerDistributionRig {
  const group = new THREE.Group();
  group.name = 'ControlPanelAndTransformerAssembly';
  const disposableGeos: THREE.BufferGeometry[] = [];

  // Coordinates:
  // Generator terminal box center is at (-0.03, 2.17, 0.0)
  // Electrical Control Panel at (1.74, 0.22..2.22, -0.25)
  // ELC & Ballast Load Unit at (2.66, 0.22..2.10, -0.25) (inside powerhouse east wall xMax = 3.10)
  // Step-Up Power Transformer at (3.95, 0.22..2.45, 0.05)

  // =========================================================
  // 1. ELECTRICAL CONTROL PANEL CABINET (x = 1.74, z = -0.25)
  // =========================================================
  const panelGroup = new THREE.Group();
  panelGroup.position.set(1.74, 0.22, -0.25);
  group.add(panelGroup);

  const cabBackGeo = new THREE.BoxGeometry(1.06, 2.02, 0.06);
  const cabSideGeo = new THREE.BoxGeometry(0.06, 2.02, 0.72);
  const cabTopBotGeo = new THREE.BoxGeometry(1.06, 0.06, 0.72);
  disposableGeos.push(cabBackGeo, cabSideGeo, cabTopBotGeo);

  const cabBack = new THREE.Mesh(cabBackGeo, materials.cabinetPaint);
  cabBack.position.set(0, 1.01, -0.33);
  cabBack.castShadow = true;
  cabBack.receiveShadow = true;
  panelGroup.add(cabBack);

  for (const sx of [-0.5, 0.5]) {
    const side = new THREE.Mesh(cabSideGeo, materials.cabinetPaint);
    side.position.set(sx, 1.01, 0);
    side.castShadow = true;
    panelGroup.add(side);
  }

  for (const sy of [0.03, 1.99]) {
    const cap = new THREE.Mesh(cabTopBotGeo, materials.cabinetPaint);
    cap.position.set(0, sy, 0);
    cap.castShadow = true;
    panelGroup.add(cap);
  }

  // Upper instrumentation meter fascia (procedural gauges texture)
  const meterFaceGeo = new THREE.BoxGeometry(0.94, 0.86, 0.04);
  disposableGeos.push(meterFaceGeo);
  const meterFace = new THREE.Mesh(meterFaceGeo, materials.meterPanelFace);
  meterFace.position.set(0, 1.48, 0.34);
  panelGroup.add(meterFace);

  // Lower cutaway bay exposing internal copper 3-phase vertical busbars & circuit breakers
  const busBarGeo = new THREE.BoxGeometry(0.045, 0.96, 0.025);
  disposableGeos.push(busBarGeo);
  for (let b = -1; b <= 1; b++) {
    const bus = new THREE.Mesh(busBarGeo, materials.copperBusbar);
    bus.position.set(b * 0.16 - 0.15, 0.54, -0.14);
    panelGroup.add(bus);
  }

  // Three molded-case circuit breakers
  const breakerGeo = new THREE.BoxGeometry(0.14, 0.24, 0.18);
  disposableGeos.push(breakerGeo);
  for (let i = 0; i < 3; i++) {
    const breaker = new THREE.Mesh(breakerGeo, materials.darkSteelFrame);
    breaker.position.set(0.22, 0.32 + i * 0.28, -0.05);
    panelGroup.add(breaker);
  }

  // Cutaway glass window over lower breaker bay
  const lowerWindowGeo = new THREE.PlaneGeometry(0.92, 0.92);
  disposableGeos.push(lowerWindowGeo);
  const lowerWindow = new THREE.Mesh(lowerWindowGeo, materials.cutawayGlass);
  lowerWindow.position.set(0, 0.54, 0.34);
  lowerWindow.renderOrder = 3;
  panelGroup.add(lowerWindow);

  // Machined cutaway trim around open cabinet front
  const cabTrimGeo = new THREE.BoxGeometry(0.03, 0.94, 0.03);
  disposableGeos.push(cabTrimGeo);
  for (const tx of [-0.47, 0.47]) {
    const trim = new THREE.Mesh(cabTrimGeo, materials.cutawayRimAccent);
    trim.position.set(tx, 0.54, 0.35);
    panelGroup.add(trim);
  }

  // =========================================================
  // 1b. ELC & BALLAST LOAD CABINET (x = 2.66, z = -0.25)
  // =========================================================
  const elcGroup = new THREE.Group();
  elcGroup.position.set(2.66, 0.22, -0.25);
  group.add(elcGroup);

  const elcBackGeo = new THREE.BoxGeometry(0.62, 1.88, 0.05);
  const elcSideGeo = new THREE.BoxGeometry(0.05, 1.88, 0.66);
  const elcCapGeo = new THREE.BoxGeometry(0.62, 0.05, 0.66);
  const elcModuleGeo = new THREE.BoxGeometry(0.5, 0.34, 0.46);
  const elcTrimVGeo = new THREE.BoxGeometry(0.028, 1.24, 0.028);
  const ballastBarGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.96, 12);
  const ballastFinGeo = new THREE.BoxGeometry(0.075, 0.02, 0.075);
  const elcGlassGeo = new THREE.PlaneGeometry(0.5, 1.22);
  const elcLedGeo = new THREE.BoxGeometry(0.36, 0.04, 0.02);
  disposableGeos.push(
    elcBackGeo,
    elcSideGeo,
    elcCapGeo,
    elcModuleGeo,
    elcTrimVGeo,
    ballastBarGeo,
    ballastFinGeo,
    elcGlassGeo,
    elcLedGeo,
  );

  const elcBack = new THREE.Mesh(elcBackGeo, materials.cabinetPaint);
  elcBack.position.set(0, 0.94, -0.3);
  elcBack.castShadow = true;
  elcGroup.add(elcBack);

  for (const sx of [-0.285, 0.285]) {
    const side = new THREE.Mesh(elcSideGeo, materials.cabinetPaint);
    side.position.set(sx, 0.94, 0);
    side.castShadow = true;
    elcGroup.add(side);
  }

  for (const sy of [0.025, 1.855]) {
    const cap = new THREE.Mesh(elcCapGeo, materials.cabinetPaint);
    cap.position.set(0, sy, 0);
    elcGroup.add(cap);
  }

  // Top Triac / Thyristor ELC Controller Bay
  const elcModule = new THREE.Mesh(elcModuleGeo, materials.darkSteelFrame);
  elcModule.position.set(0, 1.62, 0.04);
  elcGroup.add(elcModule);

  const elcIndicator = new THREE.Mesh(elcLedGeo, materials.ballastGlowMat);
  elcIndicator.position.set(0, 1.64, 0.28);
  elcGroup.add(elcIndicator);

  // Five vertical finned resistive ballast dump load rods glowing when excess kW is diverted
  for (let r = 0; r < 5; r++) {
    const rx = -0.18 + r * 0.09;
    const rod = new THREE.Mesh(ballastBarGeo, materials.ballastGlowMat);
    rod.position.set(rx, 0.72, 0.02);
    elcGroup.add(rod);

    for (let f = 0; f < 4; f++) {
      const fin = new THREE.Mesh(ballastFinGeo, materials.darkSteelFrame);
      fin.position.set(rx, 0.36 + f * 0.24, 0.02);
      elcGroup.add(fin);
    }
  }

  // Cutaway crimson edge trim & transparent glass window over ballast bank
  for (const tx of [-0.255, 0.255]) {
    const trim = new THREE.Mesh(elcTrimVGeo, materials.cutawayRimAccent);
    trim.position.set(tx, 0.72, 0.32);
    elcGroup.add(trim);
  }
  const elcGlass = new THREE.Mesh(elcGlassGeo, materials.cutawayGlass);
  elcGlass.position.set(0, 0.72, 0.31);
  elcGlass.renderOrder = 3;
  elcGroup.add(elcGlass);

  // Shunt copper cables linking Control Panel (x=2.24) into ELC Ballast Cabinet (x=2.42)
  const elcShuntCurves: THREE.CatmullRomCurve3[] = [-0.08, 0.06].map(
    (zOff, i) =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(2.22, 1.38 + i * 0.16, -0.22 + zOff),
        new THREE.Vector3(2.34, 1.56 + i * 0.14, -0.22 + zOff),
        new THREE.Vector3(2.48, 1.72, -0.2 + zOff * 0.6),
      ]),
  );
  elcShuntCurves.forEach((curve) => {
    const shuntGeo = new THREE.TubeGeometry(curve, 18, 0.015, 6, false);
    disposableGeos.push(shuntGeo);
    group.add(new THREE.Mesh(shuntGeo, materials.copperBusbar));
  });

  // =========================================================
  // 2. STEP-UP POWER TRANSFORMER (x = 3.95, z = 0.05)
  // =========================================================
  const xfmrGroup = new THREE.Group();
  xfmrGroup.position.set(3.95, 0.22, 0.05);
  group.add(xfmrGroup);

  const xfmrBaseGeo = new THREE.BoxGeometry(1.52, 0.12, 1.08);
  disposableGeos.push(xfmrBaseGeo);
  const xfmrBase = new THREE.Mesh(xfmrBaseGeo, materials.darkSteelFrame);
  xfmrBase.position.set(0, 0.06, 0);
  xfmrBase.castShadow = true;
  xfmrBase.receiveShadow = true;
  xfmrGroup.add(xfmrBase);

  const tankBackGeo = new THREE.BoxGeometry(1.36, 1.38, 0.06);
  const tankSideGeo = new THREE.BoxGeometry(0.06, 1.38, 0.92);
  const tankTopGeo = new THREE.BoxGeometry(1.42, 0.07, 0.98);
  disposableGeos.push(tankBackGeo, tankSideGeo, tankTopGeo);

  const tankBack = new THREE.Mesh(tankBackGeo, materials.generatorSlateHousing);
  tankBack.position.set(0, 0.81, -0.43);
  tankBack.castShadow = true;
  xfmrGroup.add(tankBack);

  for (const sx of [-0.65, 0.65]) {
    const side = new THREE.Mesh(tankSideGeo, materials.generatorSlateHousing);
    side.position.set(sx, 0.81, 0);
    side.castShadow = true;
    xfmrGroup.add(side);
  }

  const tankTop = new THREE.Mesh(tankTopGeo, materials.generatorSlateHousing);
  tankTop.position.set(0, 1.52, 0);
  tankTop.castShadow = true;
  xfmrGroup.add(tankTop);

  const tankCutVGeo = new THREE.BoxGeometry(0.045, 1.38, 0.04);
  const tankCutHGeo = new THREE.BoxGeometry(1.34, 0.045, 0.04);
  disposableGeos.push(tankCutVGeo, tankCutHGeo);
  for (const sx of [-0.65, 0.65]) {
    const vTrim = new THREE.Mesh(tankCutVGeo, materials.cutawayRimAccent);
    vTrim.position.set(sx, 0.81, 0.46);
    xfmrGroup.add(vTrim);
  }
  for (const sy of [0.14, 1.48]) {
    const hTrim = new THREE.Mesh(tankCutHGeo, materials.cutawayRimAccent);
    hTrim.position.set(0, sy, 0.46);
    xfmrGroup.add(hTrim);
  }

  const radFinGeo = new THREE.BoxGeometry(0.16, 1.05, 0.03);
  disposableGeos.push(radFinGeo);
  for (let f = 0; f < 6; f++) {
    const zf = -0.3 + f * 0.12;
    const rightFin = new THREE.Mesh(radFinGeo, materials.castIronHousing);
    rightFin.position.set(0.76, 0.82, zf);
    rightFin.castShadow = true;
    xfmrGroup.add(rightFin);
  }

  const yokeGeo = new THREE.BoxGeometry(1.06, 0.16, 0.24);
  const limbGeo = new THREE.BoxGeometry(0.16, 0.84, 0.22);
  disposableGeos.push(yokeGeo, limbGeo);
  for (const yy of [0.28, 1.24]) {
    const yoke = new THREE.Mesh(yokeGeo, materials.siliconSteelCore);
    yoke.position.set(0, yy, -0.04);
    xfmrGroup.add(yoke);
  }
  for (const lx of [-0.36, 0, 0.36]) {
    const limb = new THREE.Mesh(limbGeo, materials.siliconSteelCore);
    limb.position.set(lx, 0.76, -0.04);
    xfmrGroup.add(limb);
  }

  const xfmrCoilGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.72, 24);
  disposableGeos.push(xfmrCoilGeo);
  for (const cx of [-0.36, 0, 0.36]) {
    const coil = new THREE.Mesh(xfmrCoilGeo, materials.copperWinding);
    coil.position.set(cx, 0.76, -0.04);
    coil.castShadow = true;
    xfmrGroup.add(coil);
  }

  const tankGlassGeo = new THREE.PlaneGeometry(1.24, 1.3);
  disposableGeos.push(tankGlassGeo);
  const tankGlass = new THREE.Mesh(tankGlassGeo, materials.cutawayGlass);
  tankGlass.position.set(0, 0.81, 0.44);
  tankGlass.renderOrder = 3;
  xfmrGroup.add(tankGlass);

  const bushingPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.08, 0.0),
    new THREE.Vector2(0.08, 0.08),
  ];
  for (let s = 0; s < 5; s++) {
    const base = 0.1 + s * 0.095;
    bushingPts.push(new THREE.Vector2(0.055, base));
    bushingPts.push(new THREE.Vector2(0.11 - s * 0.005, base + 0.035));
    bushingPts.push(new THREE.Vector2(0.052, base + 0.06));
  }
  bushingPts.push(new THREE.Vector2(0.045, 0.62));
  bushingPts.push(new THREE.Vector2(0.0, 0.62));

  const bushingGeo = new THREE.LatheGeometry(bushingPts, 24);
  const terminalStudGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.16, 12);
  disposableGeos.push(bushingGeo, terminalStudGeo);

  for (const bx of [-0.36, 0, 0.36]) {
    const bushing = new THREE.Mesh(bushingGeo, materials.porcelainInsulator);
    bushing.position.set(bx, 1.55, 0.0);
    bushing.castShadow = true;
    xfmrGroup.add(bushing);

    const stud = new THREE.Mesh(terminalStudGeo, materials.copperBusbar);
    stud.position.set(bx, 2.24, 0.0);
    xfmrGroup.add(stud);
  }

  // =========================================================
  // 2b. PROTECTIVE CHAIN-LINK SAFETY FENCE & 11 kV HV SIGN
  // =========================================================
  const fenceGroup = new THREE.Group();
  fenceGroup.position.set(3.99, 0.22, 0.05);
  group.add(fenceGroup);

  const halfFX = 0.87; // spans x = 3.12 .. 4.86
  const halfFZ = 0.79; // spans z = -0.74 .. +0.84
  const fenceH = 1.32;

  const fPostGeo = new THREE.CylinderGeometry(0.026, 0.028, fenceH + 0.06, 8);
  const fRailXGeo = new THREE.CylinderGeometry(0.016, 0.016, halfFX * 2, 8);
  fRailXGeo.rotateZ(Math.PI / 2);
  const fRailZGeo = new THREE.CylinderGeometry(0.016, 0.016, halfFZ * 2, 8);
  fRailZGeo.rotateX(Math.PI / 2);
  const fMeshXGeo = new THREE.PlaneGeometry(halfFX * 2, fenceH - 0.08);
  const fMeshZGeo = new THREE.PlaneGeometry(halfFZ * 2, fenceH - 0.08);
  const fSignBackGeo = new THREE.BoxGeometry(0.46, 0.34, 0.024);
  const fSignFaceGeo = new THREE.PlaneGeometry(0.44, 0.32);
  disposableGeos.push(
    fPostGeo,
    fRailXGeo,
    fRailZGeo,
    fMeshXGeo,
    fMeshZGeo,
    fSignBackGeo,
    fSignFaceGeo,
  );

  const postCoords: Array<[number, number]> = [
    [-halfFX, -halfFZ],
    [0, -halfFZ],
    [halfFX, -halfFZ],
    [-halfFX, 0],
    [halfFX, 0],
    [-halfFX, halfFZ],
    [0.22, halfFZ], // gate hinge post
    [halfFX, halfFZ],
  ];
  postCoords.forEach(([px, pz]) => {
    const post = new THREE.Mesh(fPostGeo, materials.machinedSteel);
    post.position.set(px, (fenceH + 0.06) * 0.5, pz);
    post.castShadow = true;
    fenceGroup.add(post);
  });

  // Top & bottom horizontal rails
  for (const ry of [0.1, fenceH]) {
    for (const pz of [-halfFZ, halfFZ]) {
      const rx = new THREE.Mesh(fRailXGeo, materials.machinedSteel);
      rx.position.set(0, ry, pz);
      fenceGroup.add(rx);
    }
    for (const px of [-halfFX, halfFX]) {
      const rz = new THREE.Mesh(fRailZGeo, materials.machinedSteel);
      rz.position.set(px, ry, 0);
      fenceGroup.add(rz);
    }
  }

  // Diamond chain-link wire mesh panels on all 4 sides
  for (const pz of [-halfFZ, halfFZ]) {
    const panel = new THREE.Mesh(fMeshXGeo, materials.chainLinkFence);
    panel.position.set(0, fenceH * 0.52, pz);
    panel.renderOrder = 2;
    fenceGroup.add(panel);
  }
  for (const px of [-halfFX, halfFX]) {
    const panel = new THREE.Mesh(fMeshZGeo, materials.chainLinkFence);
    panel.position.set(px, fenceH * 0.52, 0);
    panel.rotation.y = Math.PI / 2;
    panel.renderOrder = 2;
    fenceGroup.add(panel);
  }

  // Crisp High-Voltage 11 kV Warning Sign mounted on front fence
  const hvBack = new THREE.Mesh(fSignBackGeo, materials.darkSteelFrame);
  hvBack.position.set(-0.22, 0.96, halfFZ + 0.018);
  fenceGroup.add(hvBack);
  const hvFace = new THREE.Mesh(fSignFaceGeo, materials.hvWarningSign);
  hvFace.position.set(-0.22, 0.96, halfFZ + 0.032);
  fenceGroup.add(hvFace);

  // =========================================================
  // 3. 3-PHASE COPPER BUSBAR CONDUITS & GOLDEN ENERGY PULSES
  // =========================================================
  const phaseOffsets = [-0.14, 0.0, 0.14];
  const conduitCurves: THREE.CatmullRomCurve3[] = [];

  phaseOffsets.forEach((zOff, idx) => {
    const xShift = (idx - 1) * 0.12;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.03 + xShift * 0.6, 2.17, zOff * 0.6),
      new THREE.Vector3(0.42, 2.48 + idx * 0.03, zOff * 0.6),
      new THREE.Vector3(1.15, 2.46 + idx * 0.03, -0.18 + zOff * 0.7),
      new THREE.Vector3(1.59 + xShift, 2.22, -0.22 + zOff * 0.5),
      new THREE.Vector3(1.59 + xShift, 0.92, -0.35), // down inside control panel busbars
      new THREE.Vector3(2.12, 0.86, -0.66 + zOff * 0.25), // route cleanly behind ELC cabinet back wall
      new THREE.Vector3(2.86, 0.88, -0.64 + zOff * 0.25),
      new THREE.Vector3(3.10, 0.90, -0.02 + zOff * 0.4), // exiting powerhouse east wall bushings
      new THREE.Vector3(3.59 + idx * 0.36, 0.98, 0.01), // into transformer copper coils
      new THREE.Vector3(3.59 + idx * 0.36, 1.78, 0.05),
      new THREE.Vector3(3.59 + idx * 0.36, 2.46, 0.05),
    ]);
    conduitCurves.push(curve);

    const busTubeGeo = new THREE.TubeGeometry(curve, 64, 0.019, 8, false);
    disposableGeos.push(busTubeGeo);
    const busMesh = new THREE.Mesh(busTubeGeo, materials.copperBusbar);
    busMesh.castShadow = true;
    group.add(busMesh);

    const glowTubeGeo = new THREE.TubeGeometry(curve, 64, 0.022, 8, false);
    disposableGeos.push(glowTubeGeo);
    const glowMesh = new THREE.Mesh(glowTubeGeo, materials.goldenEnergyGlow);
    glowMesh.renderOrder = 4;
    group.add(glowMesh);
  });

  // Overhead support stanchion holding busbars between generator and control panel
  const stanchionGeo = new THREE.CylinderGeometry(0.032, 0.038, 2.28, 12);
  disposableGeos.push(stanchionGeo);
  const stanchion = new THREE.Mesh(stanchionGeo, materials.darkSteelFrame);
  stanchion.position.set(0.86, 1.36, -0.1);
  stanchion.castShadow = true;
  group.add(stanchion);

  const pulseCount = 24;
  const pulseGeo = new THREE.CapsuleGeometry(0.021, 0.075, 4, 8);
  pulseGeo.rotateZ(Math.PI / 2);
  disposableGeos.push(pulseGeo);

  const pulseInstanced = new THREE.InstancedMesh(pulseGeo, materials.goldenCore, pulseCount);
  pulseInstanced.frustumCulled = false;
  pulseInstanced.renderOrder = 5;
  group.add(pulseInstanced);

  const _quat = new THREE.Quaternion();
  const _xAxis = new THREE.Vector3(1, 0, 0);

  return {
    group,
    update: (
      elapsed: number,
      powerNorm: number,
      showPulses: boolean,
      ballastLoadNorm: number,
    ) => {
      const active = showPulses && powerNorm > 0.02;
      pulseInstanced.visible = active;
      materials.goldenEnergyGlow.opacity = active ? 0.08 + powerNorm * 0.16 : 0.01;
      materials.goldenCore.emissiveIntensity = active ? 1.1 + powerNorm * 1.8 : 0.1;

      // ELC Ballast Dump Load resistor bar thermal glow proportional to excess diverted power
      const bGlow = Math.max(0, Math.min(1, ballastLoadNorm));
      if (bGlow > 0.02) {
        materials.ballastGlowMat.emissive.setHex(0xff5a00);
        materials.ballastGlowMat.emissiveIntensity = 0.8 + bGlow * 4.8;
        materials.ballastGlowMat.color.setRGB(
          0.95,
          0.42 + 0.36 * bGlow,
          0.12 + 0.1 * bGlow,
        );
      } else {
        materials.ballastGlowMat.emissiveIntensity = 0.0;
        materials.ballastGlowMat.color.setRGB(0.24, 0.25, 0.28);
      }

      if (active) {
        const flowSpeed = 0.22 + powerNorm * 0.45;
        for (let i = 0; i < pulseCount; i++) {
          const curve = conduitCurves[i % conduitCurves.length];
          const t = (i / pulseCount + elapsed * flowSpeed) % 1;
          curve.getPointAt(t, _pt);
          curve.getTangentAt(t, _tan);

          _dummy.position.copy(_pt);
          _quat.setFromUnitVectors(_xAxis, _tan.normalize());
          _dummy.quaternion.copy(_quat);
          const scalePulse = 0.75 + 0.5 * powerNorm;
          _dummy.scale.set(scalePulse, scalePulse * 0.85, scalePulse * 0.85);
          _dummy.updateMatrix();
          pulseInstanced.setMatrixAt(i, _dummy.matrix);
        }
        pulseInstanced.instanceMatrix.needsUpdate = true;
      }
    },
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
    },
  };
}
