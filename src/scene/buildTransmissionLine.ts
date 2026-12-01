import * as THREE from 'three';
import { EngineeringMaterials } from './materials';

export interface TransmissionLineRig {
  group: THREE.Group;
  update: (
    elapsed: number,
    powerNorm: number,
    showPulses: boolean,
    isNightMode: boolean,
    isBrownout?: boolean,
    lightStabilityFactor?: number,
  ) => void;
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _pt = new THREE.Vector3();
const _tan = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _xAxis = new THREE.Vector3(1, 0, 0);

export function buildTransmissionLine(materials: EngineeringMaterials): TransmissionLineRig {
  const group = new THREE.Group();
  group.name = 'TransmissionAndDistributionAssembly';
  const disposableGeos: THREE.BufferGeometry[] = [];

  // 1. Grassy Terrain Corridor (x = 5.05 to 45.0, y = 0.022 above base concrete floor)
  const grassWidth = 40;
  const grassDepth = 48;
  const grassGeo = new THREE.PlaneGeometry(grassWidth, grassDepth);
  grassGeo.rotateX(-Math.PI / 2);
  disposableGeos.push(grassGeo);
  const grassMesh = new THREE.Mesh(grassGeo, materials.grassTerrain);
  grassMesh.position.set(5.05 + grassWidth / 2, 0.022, 0);
  grassMesh.receiveShadow = true;
  group.add(grassMesh);

  // Concrete transition retaining curb separating powerhouse yard from grass field
  const curbGeo = new THREE.BoxGeometry(0.18, 0.08, 4.34);
  disposableGeos.push(curbGeo);
  const curb = new THREE.Mesh(curbGeo, materials.concretePlinth);
  curb.position.set(5.02, 0.04, 0.15);
  curb.receiveShadow = true;
  group.add(curb);

  // 2. Composite Multi-Part Trees framing the distant grassy background cleanly north of houses & 220V wires
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.19, 1.8, 10);
  const crownGeo1 = new THREE.DodecahedronGeometry(0.95, 1);
  const crownGeo2 = new THREE.DodecahedronGeometry(0.75, 1);
  disposableGeos.push(trunkGeo, crownGeo1, crownGeo2);

  const treeSpecs: Array<[number, number, number]> = [
    [7.8, -8.8, 1.0],
    [12.4, -10.2, 1.16],
    [17.2, -10.8, 1.0],
    [24.4, -10.6, 1.14],
    [31.2, -9.8, 1.04],
  ];

  treeSpecs.forEach(([tx, tz, scale]) => {
    const tree = new THREE.Group();
    tree.position.set(tx, 0.022, tz);
    tree.scale.setScalar(scale);

    const trunk = new THREE.Mesh(trunkGeo, materials.utilityTimber);
    trunk.position.y = 0.9;
    trunk.castShadow = true;
    tree.add(trunk);

    const lowerCrown = new THREE.Mesh(crownGeo1, materials.treeFoliage);
    lowerCrown.position.set(0, 2.15, 0);
    lowerCrown.castShadow = true;
    tree.add(lowerCrown);

    const upperCrown = new THREE.Mesh(crownGeo2, materials.treeFoliage);
    upperCrown.position.set(0.28, 2.85, 0.15);
    upperCrown.castShadow = true;
    tree.add(upperCrown);

    const sideCrown = new THREE.Mesh(crownGeo2, materials.treeFoliage);
    sideCrown.position.set(-0.34, 2.5, -0.18);
    sideCrown.castShadow = true;
    tree.add(sideCrown);

    group.add(tree);
  });

  // 3. Three 11 kV Utility Poles (x = 6.4, 10.7, 15.0)
  const poleXs = [6.4, 10.7, 15.0];
  const poleZ = -0.35;
  const phaseZs = [-0.95, -0.35, 0.25];

  const poleShaftGeo = new THREE.CylinderGeometry(0.105, 0.155, 4.65, 16);
  const crossArmGeo = new THREE.BoxGeometry(0.11, 0.11, 1.56);
  const braceGeo = new THREE.BoxGeometry(0.035, 0.58, 0.035);
  const poleShadowGeo = new THREE.PlaneGeometry(1.4, 1.4);
  poleShadowGeo.rotateX(-Math.PI / 2);

  // Ribbed porcelain pin insulator (LatheGeometry)
  const insPts: THREE.Vector2[] = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.055, 0),
    new THREE.Vector2(0.055, 0.05),
    new THREE.Vector2(0.085, 0.08),
    new THREE.Vector2(0.045, 0.11),
    new THREE.Vector2(0.075, 0.145),
    new THREE.Vector2(0.04, 0.18),
    new THREE.Vector2(0.035, 0.22),
    new THREE.Vector2(0, 0.22),
  ];
  const insGeo = new THREE.LatheGeometry(insPts, 16);
  disposableGeos.push(poleShaftGeo, crossArmGeo, braceGeo, poleShadowGeo, insGeo);

  poleXs.forEach((px) => {
    const poleGroup = new THREE.Group();
    poleGroup.position.set(px, 0.022, poleZ);

    const shaft = new THREE.Mesh(poleShaftGeo, materials.utilityTimber);
    shaft.position.y = 2.325;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    poleGroup.add(shaft);

    const arm = new THREE.Mesh(crossArmGeo, materials.darkSteelFrame);
    arm.position.set(0, 4.25, 0);
    arm.castShadow = true;
    poleGroup.add(arm);

    for (const zDir of [-1, 1]) {
      const brace = new THREE.Mesh(braceGeo, materials.machinedSteel);
      brace.position.set(0.07, 4.02, zDir * 0.28);
      brace.rotation.x = zDir * 0.68;
      poleGroup.add(brace);
    }

    phaseZs.forEach((pz) => {
      const ins = new THREE.Mesh(insGeo, materials.porcelainInsulator);
      ins.position.set(0, 4.3, pz - poleZ);
      poleGroup.add(ins);
    });

    const cs = new THREE.Mesh(poleShadowGeo, materials.contactShadowMat);
    cs.position.set(0, 0.015, 0);
    poleGroup.add(cs);

    group.add(poleGroup);
  });

  // 4. Pole-Mounted Step-Down Distribution Transformer (11 kV -> 220 V) on Pole 3 (x = 15.0)
  const distXfmrGroup = new THREE.Group();
  distXfmrGroup.position.set(15.0, 2.75, 0.05);
  group.add(distXfmrGroup);

  // Mounting hanger bracket connecting cylinder to Pole 3
  const hangerGeo = new THREE.BoxGeometry(0.16, 0.56, 0.36);
  disposableGeos.push(hangerGeo);
  const hanger = new THREE.Mesh(hangerGeo, materials.darkSteelFrame);
  hanger.position.set(0, 0.05, -0.22);
  distXfmrGroup.add(hanger);

  // Cylindrical steel tank with front-right (+Z / +X) cutaway window showing internal core & copper windings
  // Note: ExtrudeGeometry sits in XY; rotateX(+PI/2) maps (x, y, z) -> (x, -z, +y), so sin(angle) > 0 is +Z (viewer).
  const tankOuterShape = new THREE.Shape();
  const dtSolidStart = Math.PI * 0.72;
  const dtSolidEnd = Math.PI * 1.92;
  tankOuterShape.absarc(0, 0, 0.32, dtSolidStart, dtSolidEnd, false);
  tankOuterShape.absarc(0, 0, 0.265, dtSolidEnd, dtSolidStart, true);
  tankOuterShape.closePath();

  const distTankGeo = new THREE.ExtrudeGeometry(tankOuterShape, {
    depth: 0.78,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 28,
  });
  distTankGeo.rotateX(Math.PI / 2);
  distTankGeo.translate(0, 0.39, 0);
  disposableGeos.push(distTankGeo);

  const distTank = new THREE.Mesh(distTankGeo, materials.generatorSlateHousing);
  distTank.castShadow = true;
  distXfmrGroup.add(distTank);

  // Top & bottom lids
  const lidGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.045, 24);
  disposableGeos.push(lidGeo);
  for (const ly of [-0.4, 0.4]) {
    const lid = new THREE.Mesh(lidGeo, materials.generatorSlateHousing);
    lid.position.y = ly;
    lid.castShadow = true;
    distXfmrGroup.add(lid);
  }

  // Cutaway rim caps cleanly sealing the cut edges on front-left and right
  const dtRimGeo = new THREE.BoxGeometry(0.056, 0.78, 0.032);
  disposableGeos.push(dtRimGeo);
  for (const ang of [dtSolidStart, dtSolidEnd]) {
    const rim = new THREE.Mesh(dtRimGeo, materials.cutawayRimAccent);
    rim.position.set(Math.cos(ang) * 0.292, 0, Math.sin(ang) * 0.292);
    rim.rotation.y = -ang;
    distXfmrGroup.add(rim);
  }

  // Internal laminated silicon-steel core & primary/secondary copper step-down coil inside pole transformer
  const dtCoreGeo = new THREE.BoxGeometry(0.28, 0.62, 0.16);
  const dtCoilGeo = new THREE.CylinderGeometry(0.165, 0.165, 0.46, 22);
  const dtBandGeo = new THREE.CylinderGeometry(0.175, 0.175, 0.05, 22);
  disposableGeos.push(dtCoreGeo, dtCoilGeo, dtBandGeo);
  const dtCore = new THREE.Mesh(dtCoreGeo, materials.siliconSteelCore);
  distXfmrGroup.add(dtCore);
  const dtCoil = new THREE.Mesh(dtCoilGeo, materials.copperWinding);
  distXfmrGroup.add(dtCoil);
  for (const by of [-0.14, 0.14]) {
    const band = new THREE.Mesh(dtBandGeo, materials.darkSteelFrame);
    band.position.y = by;
    distXfmrGroup.add(band);
  }

  // Top 11 kV HV porcelain bushings on distribution transformer
  const dtHvBushGeo = new THREE.LatheGeometry(insPts, 14);
  dtHvBushGeo.scale(0.85, 1.45, 0.85);
  // Secondary 220V small LV bushings pointing toward the house (+X)
  const dtLvBushGeo = new THREE.CylinderGeometry(0.032, 0.042, 0.18, 12);
  dtLvBushGeo.rotateZ(-Math.PI / 2);
  disposableGeos.push(dtHvBushGeo, dtLvBushGeo);

  for (const hx of [-0.14, 0.0, 0.14]) {
    const hvB = new THREE.Mesh(dtHvBushGeo, materials.porcelainInsulator);
    hvB.position.set(hx, 0.42, 0.02);
    distXfmrGroup.add(hvB);
  }

  const lvOffsetsY = [-0.12, 0.0, 0.12];
  lvOffsetsY.forEach((ly) => {
    const lvB = new THREE.Mesh(dtLvBushGeo, materials.porcelainInsulator);
    lvB.position.set(0.36, ly, 0.05);
    distXfmrGroup.add(lvB);
  });

  // 5. Overhead 11 kV Catenary Transmission Lines (Step-Up Transformer -> Poles 1, 2, 3 -> Pole Transformer)
  const stepUpTopXs = [3.59, 3.95, 4.31];
  const hvLineCurves: THREE.CatmullRomCurve3[] = [];

  phaseZs.forEach((pz, idx) => {
    const startX = stepUpTopXs[idx];
    const startZ = 0.05;
    const poleY = 4.52;
    const midSag = 0.28;

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(startX, 2.46, startZ),
      new THREE.Vector3((startX + 6.4) * 0.5, 3.45, (startZ + pz) * 0.5),
      new THREE.Vector3(6.4, poleY, pz),
      new THREE.Vector3(8.55, poleY - midSag, pz),
      new THREE.Vector3(10.7, poleY, pz),
      new THREE.Vector3(12.85, poleY - midSag, pz),
      new THREE.Vector3(15.0, poleY, pz),
      new THREE.Vector3(14.86 + idx * 0.14, 3.45, 0.07),
    ]);
    hvLineCurves.push(curve);

    const cableGeo = new THREE.TubeGeometry(curve, 84, 0.015, 6, false);
    disposableGeos.push(cableGeo);
    const cableMesh = new THREE.Mesh(cableGeo, materials.copperBusbar);
    group.add(cableMesh);

    const glowGeo = new THREE.TubeGeometry(curve, 84, 0.021, 6, false);
    disposableGeos.push(glowGeo);
    const glowMesh = new THREE.Mesh(glowGeo, materials.goldenEnergyGlow);
    glowMesh.renderOrder = 4;
    group.add(glowMesh);
  });

  // 6. Low-Voltage 220V Service Drop Wires (Pole Transformer -> House Weatherhead at x=17.42, y=2.62)
  const lvLineCurves: THREE.CatmullRomCurve3[] = [];
  lvOffsetsY.forEach((ly, idx) => {
    const zTarget = -0.18 + idx * 0.12;
    const lvCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(15.44, 2.75 + ly, 0.1),
      new THREE.Vector3(16.45, 2.46 + ly * 0.4, (0.1 + zTarget) * 0.5),
      new THREE.Vector3(17.44, 2.66, zTarget),
    ]);
    lvLineCurves.push(lvCurve);

    const lvWireGeo = new THREE.TubeGeometry(lvCurve, 28, 0.013, 6, false);
    disposableGeos.push(lvWireGeo);
    const lvWire = new THREE.Mesh(lvWireGeo, materials.copperBusbar);
    group.add(lvWire);
  });

  // 7. Animated Golden-Yellow Electrical Energy Pulses on 11 kV & 220 V Overhead Lines
  const hvPulseCount = 36;
  const lvPulseCount = 12;
  const totalPulseCount = hvPulseCount + lvPulseCount;

  const pulseGeo = new THREE.CapsuleGeometry(0.022, 0.085, 4, 8);
  pulseGeo.rotateZ(Math.PI / 2);
  disposableGeos.push(pulseGeo);

  const pulseInstanced = new THREE.InstancedMesh(pulseGeo, materials.goldenCore, totalPulseCount);
  pulseInstanced.frustumCulled = false;
  pulseInstanced.renderOrder = 5;
  group.add(pulseInstanced);

  // 8. Corridor Streetlights along transmission & residential path (z = +2.65)
  const slPoleGeo = new THREE.CylinderGeometry(0.045, 0.068, 3.35, 12);
  const slArmGeo = new THREE.BoxGeometry(0.055, 0.055, 0.72);
  const slHoodGeo = new THREE.BoxGeometry(0.22, 0.08, 0.36);
  const slBulbGeo = new THREE.SphereGeometry(0.095, 12, 10);
  const slPoolGeo = new THREE.PlaneGeometry(4.4, 4.4);
  slPoolGeo.rotateX(-Math.PI / 2);
  disposableGeos.push(slPoleGeo, slArmGeo, slHoodGeo, slBulbGeo, slPoolGeo);

  const streetLightXs = [7.4, 12.2, 16.05];
  const streetLights: THREE.PointLight[] = [];

  streetLightXs.forEach((sx, idx) => {
    const slGroup = new THREE.Group();
    slGroup.position.set(sx, 0.022, 2.65);

    const pole = new THREE.Mesh(slPoleGeo, materials.darkSteelFrame);
    pole.position.y = 1.675;
    pole.castShadow = true;
    slGroup.add(pole);

    const arm = new THREE.Mesh(slArmGeo, materials.darkSteelFrame);
    arm.position.set(0, 3.32, -0.32);
    slGroup.add(arm);

    const hood = new THREE.Mesh(slHoodGeo, materials.darkSteelFrame);
    hood.position.set(0, 3.29, -0.64);
    slGroup.add(hood);

    const bulb = new THREE.Mesh(slBulbGeo, materials.streetLightBulbMat);
    bulb.position.set(0, 3.22, -0.64);
    slGroup.add(bulb);

    const pool = new THREE.Mesh(slPoolGeo, materials.nightLightPoolMat);
    pool.position.set(0, 0.025, -0.65);
    pool.renderOrder = 3;
    slGroup.add(pool);

    // Add 2 real warm PointLights on outer streetlights so night terrain & poles glow warmly
    if (idx === 0 || idx === 2) {
      const ptLight = new THREE.PointLight(0xffcf6e, 0, 10.5, 1.4);
      ptLight.position.set(0, 3.1, -0.65);
      slGroup.add(ptLight);
      streetLights.push(ptLight);
    }

    group.add(slGroup);
  });

  return {
    group,
    update: (
      elapsed: number,
      powerNorm: number,
      showPulses: boolean,
      isNightMode: boolean,
      isBrownout = false,
      lightStabilityFactor = 1.0,
    ) => {
      let brownoutMult = 1.0;
      if (isBrownout && powerNorm > 0.02) {
        const flicker =
          0.35 + 0.65 * Math.abs(Math.sin(elapsed * 23.0) * Math.sin(elapsed * 8.9));
        const tripped = Math.sin(elapsed * 2.2) < -0.18;
        brownoutMult = tripped ? 0.04 : flicker * Math.max(0.22, lightStabilityFactor);
      }

      const active = showPulses && powerNorm > 0.02 && brownoutMult > 0.08;
      pulseInstanced.visible = active;

      // Boost streetlight glow and golden cable intensity in Night Mode
      const nightFactor = isNightMode ? 1 : 0;
      const gridPowerFactor = Math.min(1, Math.max(0.05, powerNorm * 1.15)) * brownoutMult;
      const slStrength = isNightMode && powerNorm > 0.02 ? gridPowerFactor : isNightMode ? 0.12 : 0;

      materials.streetLightBulbMat.emissiveIntensity = slStrength * 3.4;
      materials.streetLightBulbMat.color.setRGB(
        0.58 + 0.42 * slStrength,
        0.64 + 0.34 * slStrength,
        0.72 + 0.1 * slStrength,
      );
      materials.nightLightPoolMat.opacity = slStrength * 0.55;
      streetLights.forEach((l) => {
        l.intensity = slStrength * 4.2;
      });

      // Boost golden electrical glow & pulses at night
      materials.goldenCore.emissiveIntensity =
        (nightFactor > 0 ? 3.4 : 1.8) * (isBrownout ? 0.55 + 0.45 * brownoutMult : 1.0);
      materials.goldenEnergyGlow.opacity =
        (nightFactor > 0 ? 0.98 : 0.78) * (powerNorm > 0.02 ? Math.max(0.25, brownoutMult) : 0);

      if (active) {
        const hvSpeed = (0.16 + powerNorm * 0.34) * (isBrownout ? 0.45 : 1.0);
        for (let i = 0; i < hvPulseCount; i++) {
          const curve = hvLineCurves[i % hvLineCurves.length];
          const t = (i / hvPulseCount + elapsed * hvSpeed) % 1;
          curve.getPointAt(t, _pt);
          curve.getTangentAt(t, _tan);

          _dummy.position.copy(_pt);
          _quat.setFromUnitVectors(_xAxis, _tan.normalize());
          _dummy.quaternion.copy(_quat);
          const s = (0.72 + 0.52 * powerNorm) * (isNightMode ? 1.24 : 1.0);
          _dummy.scale.set(s, s * 0.85, s * 0.85);
          _dummy.updateMatrix();
          pulseInstanced.setMatrixAt(i, _dummy.matrix);
        }

        const lvSpeed = 0.32 + powerNorm * 0.55;
        for (let i = 0; i < lvPulseCount; i++) {
          const curve = lvLineCurves[i % lvLineCurves.length];
          const t = (i / lvPulseCount + elapsed * lvSpeed) % 1;
          curve.getPointAt(t, _pt);
          curve.getTangentAt(t, _tan);

          _dummy.position.copy(_pt);
          _quat.setFromUnitVectors(_xAxis, _tan.normalize());
          _dummy.quaternion.copy(_quat);
          const s = (0.6 + 0.42 * powerNorm) * (isNightMode ? 1.22 : 1.0);
          _dummy.scale.set(s, s * 0.8, s * 0.8);
          _dummy.updateMatrix();
          pulseInstanced.setMatrixAt(hvPulseCount + i, _dummy.matrix);
        }

        pulseInstanced.instanceMatrix.needsUpdate = true;
      }
    },
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
    },
  };
}
