import * as THREE from 'three';
import { EngineeringMaterials } from './materials';

export interface GeneratorRig {
  group: THREE.Group;
  rotorGroup: THREE.Group;
  magneticFieldGroup: THREE.Group;
  cutawayShells: THREE.Object3D[];
  fullShells: THREE.Object3D[];
  update: (
    dt: number,
    elapsed: number,
    generatorOmega: number,
    powerNorm: number,
    showFields: boolean,
  ) => void;
  setCutaway: (enabled: boolean) => void;
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _pt = new THREE.Vector3();

export function buildGenerator(materials: EngineeringMaterials): GeneratorRig {
  const group = new THREE.Group();
  group.name = 'SynchronousGeneratorAssembly';
  // Center of generator stator at (0.65, 1.45, 0.0); drive pulley sits forward at (-0.15? Wait!)
  // Wait: Generator shaft MUST align with Driven Pulley at (-0.15, 1.45, 0.98)!
  // Let's place Generator Center at (-0.15, 1.45, 0.0) so the shaft is coaxial along Z!
  group.position.set(-0.15, 1.45, 0);

  const disposableGeos: THREE.BufferGeometry[] = [];
  const cutawayShells: THREE.Object3D[] = [];
  const fullShells: THREE.Object3D[] = [];

  // 1. Cast-Iron Mounting Base & Bearing Pedestals (grounded at local y = -1.23 -> plinth y = 0.22)
  const basePlateGeo = new THREE.BoxGeometry(1.22, 0.12, 1.65);
  disposableGeos.push(basePlateGeo);
  const basePlate = new THREE.Mesh(basePlateGeo, materials.darkSteelFrame);
  basePlate.position.set(0, -1.17, 0.08);
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  group.add(basePlate);

  // Two arched mounting feet supporting stator frame
  const footGeo = new THREE.BoxGeometry(0.32, 0.62, 1.15);
  disposableGeos.push(footGeo);
  for (const fx of [-0.42, 0.42]) {
    const foot = new THREE.Mesh(footGeo, materials.generatorSlateHousing);
    foot.position.set(fx, -0.82, 0);
    foot.rotation.z = fx < 0 ? -0.15 : 0.15;
    foot.castShadow = true;
    group.add(foot);
  }

  // Front bearing pedestal supporting shaft behind pulley (at z = +0.72)
  const frontPedGeo = new THREE.BoxGeometry(0.28, 1.12, 0.16);
  disposableGeos.push(frontPedGeo);
  const frontPed = new THREE.Mesh(frontPedGeo, materials.darkSteelFrame);
  frontPed.position.set(0, -0.56, 0.72);
  frontPed.castShadow = true;
  group.add(frontPed);

  const bearingGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.18, 24);
  bearingGeo.rotateX(Math.PI / 2);
  disposableGeos.push(bearingGeo);
  for (const bz of [-0.66, 0.72]) {
    const b = new THREE.Mesh(bearingGeo, materials.castIronHousing);
    b.position.set(0, 0, bz);
    group.add(b);
  }

  // 2. Cutaway Ribbed Cast-Iron Stator Frame
  // Cut away front-upper quadrant (angles from -0.25 to +2.15 rad open toward +Z/+X viewer)
  const cutStart = Math.PI * 0.58;
  const cutEnd = Math.PI * 1.95;

  const statorOuterShape = new THREE.Shape();
  statorOuterShape.absarc(0, 0, 0.64, cutStart, cutEnd, false);
  statorOuterShape.absarc(0, 0, 0.54, cutEnd, cutStart, true);
  statorOuterShape.closePath();

  const statorHousingGeo = new THREE.ExtrudeGeometry(statorOuterShape, {
    depth: 1.14,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 40,
  });
  statorHousingGeo.translate(0, 0, -0.57);
  disposableGeos.push(statorHousingGeo);

  const statorHousing = new THREE.Mesh(statorHousingGeo, materials.generatorSlateHousing);
  statorHousing.castShadow = true;
  statorHousing.receiveShadow = true;
  group.add(statorHousing);

  // Cooling fins around outer stator shell (only on kept arc)
  const finGeo = new THREE.BoxGeometry(0.06, 0.025, 1.08);
  disposableGeos.push(finGeo);
  for (let i = 0; i < 16; i++) {
    const a = cutStart + ((cutEnd - cutStart) * i) / 15;
    const fin = new THREE.Mesh(finGeo, materials.generatorSlateHousing);
    fin.position.set(Math.cos(a) * 0.66, Math.sin(a) * 0.66, 0);
    fin.rotation.z = a;
    group.add(fin);
  }

  // Cutaway Section Edge Caps (vermilion machined section faces at front +Z and along longitudinal cut)
  const cutEdgeGeo = new THREE.BoxGeometry(0.11, 0.02, 1.14);
  disposableGeos.push(cutEdgeGeo);
  for (const edgeAng of [cutStart, cutEnd]) {
    const edgeCap = new THREE.Mesh(cutEdgeGeo, materials.cutawayRimAccent);
    edgeCap.position.set(Math.cos(edgeAng) * 0.59, Math.sin(edgeAng) * 0.59, 0);
    edgeCap.rotation.z = edgeAng;
    group.add(edgeCap);
  }

  const frontSectionRingGeo = new THREE.RingGeometry(0.54, 0.64, 36, 1, cutStart, cutEnd - cutStart);
  disposableGeos.push(frontSectionRingGeo);
  const frontSectionRing = new THREE.Mesh(frontSectionRingGeo, materials.cutawayRimAccent);
  frontSectionRing.position.set(0, 0, 0.582);
  group.add(frontSectionRing);

  // Full Stator Housing Overlay (shown only when cutaway mode is OFF)
  const fullCoverShape = new THREE.Shape();
  fullCoverShape.absarc(0, 0, 0.64, cutEnd, cutStart + Math.PI * 2, false);
  fullCoverShape.absarc(0, 0, 0.54, cutStart + Math.PI * 2, cutEnd, true);
  fullCoverShape.closePath();
  const fullCoverGeo = new THREE.ExtrudeGeometry(fullCoverShape, {
    depth: 1.14,
    bevelEnabled: false,
    curveSegments: 24,
  });
  fullCoverGeo.translate(0, 0, -0.57);
  disposableGeos.push(fullCoverGeo);
  const fullCover = new THREE.Mesh(fullCoverGeo, materials.generatorSlateHousing);
  fullCover.visible = false;
  group.add(fullCover);
  fullShells.push(fullCover);

  // 3. Laminated Silicon-Steel Stator Core & 18 Wound Copper Stator Coils
  const coreShape = new THREE.Shape();
  coreShape.absarc(0, 0, 0.535, cutStart - 0.15, cutEnd + 0.12, false);
  coreShape.absarc(0, 0, 0.425, cutEnd + 0.12, cutStart - 0.15, true);
  coreShape.closePath();

  const coreGeo = new THREE.ExtrudeGeometry(coreShape, {
    depth: 0.88,
    bevelEnabled: false,
    curveSegments: 36,
  });
  coreGeo.translate(0, 0, -0.44);
  disposableGeos.push(coreGeo);
  const statorCore = new THREE.Mesh(coreGeo, materials.siliconSteelCore);
  group.add(statorCore);

  // 18 Distinct Copper Stator Winding Coils around the stator bore (full 360 visible end-turns & slot bars!)
  const coilCount = 18;
  const coilBarGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.96, 12);
  coilBarGeo.rotateX(Math.PI / 2);
  const endTurnGeo = new THREE.TorusGeometry(0.055, 0.028, 10, 18, Math.PI);
  disposableGeos.push(coilBarGeo, endTurnGeo);

  for (let i = 0; i < coilCount; i++) {
    const ang = (i / coilCount) * Math.PI * 2;
    const rCoil = 0.41;
    const cx = Math.cos(ang) * rCoil;
    const cy = Math.sin(ang) * rCoil;

    const bar = new THREE.Mesh(coilBarGeo, materials.copperWinding);
    bar.position.set(cx, cy, 0);
    bar.castShadow = true;
    group.add(bar);

    // Front & rear copper end-turn loops
    for (const zSign of [-1, 1]) {
      const loop = new THREE.Mesh(endTurnGeo, materials.copperWinding);
      loop.position.set(cx, cy, zSign * 0.48);
      loop.rotation.z = ang + Math.PI / 2;
      loop.rotation.x = zSign > 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(loop);
    }
  }

  // 4. Spinning 6-Pole Salient-Pole Rotor + Shaft + Cooling Fan + Slip Rings
  const rotorGroup = new THREE.Group();
  group.add(rotorGroup);

  // Generator shaft extending from rear (-0.78) to front pulley (+1.10)
  const genShaftGeo = new THREE.CylinderGeometry(0.068, 0.068, 1.9, 24);
  genShaftGeo.rotateX(Math.PI / 2);
  disposableGeos.push(genShaftGeo);
  const genShaft = new THREE.Mesh(genShaftGeo, materials.machinedSteel);
  genShaft.position.set(0, 0, 0.16);
  genShaft.castShadow = true;
  rotorGroup.add(genShaft);

  // Rotor laminated spider hub
  const rotorHubGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.78, 24);
  rotorHubGeo.rotateX(Math.PI / 2);
  disposableGeos.push(rotorHubGeo);
  const rotorHub = new THREE.Mesh(rotorHubGeo, materials.siliconSteelCore);
  rotorGroup.add(rotorHub);

  // 6 Salient Poles with Copper Excitation Field Coils
  const poleCoreGeo = new THREE.BoxGeometry(0.11, 0.13, 0.74);
  const poleShoeGeo = new THREE.BoxGeometry(0.18, 0.04, 0.76);
  const fieldWindingGeo = new THREE.BoxGeometry(0.155, 0.09, 0.79);
  disposableGeos.push(poleCoreGeo, poleShoeGeo, fieldWindingGeo);

  for (let p = 0; p < 6; p++) {
    const pAng = (p / 6) * Math.PI * 2;
    const polePivot = new THREE.Group();
    polePivot.rotation.z = pAng;

    const core = new THREE.Mesh(poleCoreGeo, materials.siliconSteelCore);
    core.position.set(0, 0.23, 0);
    polePivot.add(core);

    const fieldWinding = new THREE.Mesh(fieldWindingGeo, materials.copperWinding);
    fieldWinding.position.set(0, 0.22, 0);
    polePivot.add(fieldWinding);

    const shoe = new THREE.Mesh(poleShoeGeo, materials.machinedSteel);
    shoe.position.set(0, 0.31, 0);
    polePivot.add(shoe);

    rotorGroup.add(polePivot);
  }

  // Slip rings at z = +0.56 (visible inside front cutaway!)
  const slipRingGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.032, 24);
  slipRingGeo.rotateX(Math.PI / 2);
  disposableGeos.push(slipRingGeo);
  for (const sz of [0.51, 0.56]) {
    const ring = new THREE.Mesh(slipRingGeo, materials.copperBusbar);
    ring.position.set(0, 0, sz);
    rotorGroup.add(ring);
  }

  // Rear cooling fan impeller blades at z = -0.50
  const fanBladeGeo = new THREE.BoxGeometry(0.02, 0.26, 0.08);
  disposableGeos.push(fanBladeGeo);
  for (let f = 0; f < 8; f++) {
    const fAng = (f / 8) * Math.PI * 2;
    const blade = new THREE.Mesh(fanBladeGeo, materials.stainlessRunner);
    blade.position.set(Math.cos(fAng) * 0.21, Math.sin(fAng) * 0.21, -0.5);
    blade.rotation.z = fAng;
    blade.rotation.y = 0.45;
    rotorGroup.add(blade);
  }

  // 5. Subtle Magnetic Field Lines arching between spinning N-S rotor poles & copper stator coils
  const magneticFieldGroup = new THREE.Group();
  group.add(magneticFieldGroup);

  for (let p = 0; p < 6; p++) {
    const a0 = (p / 6) * Math.PI * 2;
    const a1 = ((p + 0.5) / 6) * Math.PI * 2;
    for (const zOff of [-0.22, 0.0, 0.22]) {
      const fluxCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a0) * 0.31, Math.sin(a0) * 0.31, zOff),
        new THREE.Vector3(Math.cos(a0 + 0.14) * 0.41, Math.sin(a0 + 0.14) * 0.41, zOff),
        new THREE.Vector3(Math.cos(a1) * 0.43, Math.sin(a1) * 0.43, zOff),
        new THREE.Vector3(Math.cos(a1 + 0.18) * 0.35, Math.sin(a1 + 0.18) * 0.35, zOff),
      ]);
      const fluxGeo = new THREE.TubeGeometry(fluxCurve, 18, 0.011, 6, false);
      disposableGeos.push(fluxGeo);
      const fluxMesh = new THREE.Mesh(fluxGeo, materials.magneticFieldLine);
      fluxMesh.renderOrder = 3;
      magneticFieldGroup.add(fluxMesh);
    }
  }

  // 6. Generator Top Terminal Junction Box (local x=0.22, y=0.68 -> world x=+0.07, y=2.13)
  const termBoxGeo = new THREE.BoxGeometry(0.42, 0.28, 0.38);
  disposableGeos.push(termBoxGeo);
  const termBox = new THREE.Mesh(termBoxGeo, materials.generatorSlateHousing);
  termBox.position.set(0.12, 0.72, 0.0);
  termBox.castShadow = true;
  group.add(termBox);

  // Cutaway viewing glass on terminal box front
  const termWindowGeo = new THREE.PlaneGeometry(0.32, 0.18);
  disposableGeos.push(termWindowGeo);
  const termWindow = new THREE.Mesh(termWindowGeo, materials.cutawayGlass);
  termWindow.position.set(0.12, 0.72, 0.195);
  termWindow.renderOrder = 3;
  group.add(termWindow);

  // 3 Copper stator riser leads inside terminal box
  const riserGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.34, 10);
  disposableGeos.push(riserGeo);
  for (let r = -1; r <= 1; r++) {
    const riser = new THREE.Mesh(riserGeo, materials.copperBusbar);
    riser.position.set(0.12 + r * 0.08, 0.62, 0);
    group.add(riser);
  }

  // 7. Glowing Golden-Yellow Electrical Energy Pulses inside Generator Coils -> Terminal Box
  const pulsePathCurves = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.41, 0.0, -0.35),
      new THREE.Vector3(0.38, 0.22, 0.0),
      new THREE.Vector3(0.24, 0.42, 0.12),
      new THREE.Vector3(0.12, 0.72, 0.0),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, 0.22, -0.35),
      new THREE.Vector3(-0.22, 0.38, 0.0),
      new THREE.Vector3(-0.02, 0.44, 0.12),
      new THREE.Vector3(0.12, 0.72, 0.0),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.18, -0.36, 0.35),
      new THREE.Vector3(0.36, -0.18, 0.15),
      new THREE.Vector3(0.38, 0.25, -0.05),
      new THREE.Vector3(0.12, 0.72, 0.0),
    ]),
  ];

  // Luminous golden guide filaments
  pulsePathCurves.forEach((curve) => {
    const filamentGeo = new THREE.TubeGeometry(curve, 24, 0.006, 6, false);
    disposableGeos.push(filamentGeo);
    const filament = new THREE.Mesh(filamentGeo, materials.goldenEnergyGlow);
    filament.renderOrder = 4;
    group.add(filament);
  });

  const genPulseCount = 15;
  const pulseBeadGeo = new THREE.SphereGeometry(0.019, 8, 8);
  disposableGeos.push(pulseBeadGeo);
  const genPulseInstanced = new THREE.InstancedMesh(
    pulseBeadGeo,
    materials.goldenCore,
    genPulseCount,
  );
  genPulseInstanced.frustumCulled = false;
  genPulseInstanced.renderOrder = 4;
  group.add(genPulseInstanced);

  return {
    group,
    rotorGroup,
    magneticFieldGroup,
    cutawayShells,
    fullShells,
    update: (
      dt: number,
      elapsed: number,
      generatorOmega: number,
      powerNorm: number,
      showFields: boolean,
    ) => {
      rotorGroup.rotation.z -= generatorOmega * dt;
      magneticFieldGroup.rotation.z = rotorGroup.rotation.z;
      magneticFieldGroup.visible = showFields && powerNorm > 0.02;

      materials.magneticFieldLine.uniforms.uTime.value = elapsed;
      materials.magneticFieldLine.uniforms.uIntensity.value = powerNorm;

      const active = showFields && powerNorm > 0.02;
      genPulseInstanced.visible = active;
      if (active) {
        const pulseRate = 0.55 + powerNorm * 0.95;
        for (let i = 0; i < genPulseCount; i++) {
          const curve = pulsePathCurves[i % pulsePathCurves.length];
          const t = (i / genPulseCount + elapsed * pulseRate) % 1;
          curve.getPointAt(t, _pt);
          _dummy.position.copy(_pt);
          const s = (0.7 + 0.45 * Math.sin(elapsed * 8 + i)) * (0.6 + 0.5 * powerNorm);
          _dummy.scale.setScalar(s);
          _dummy.rotation.set(0, 0, 0);
          _dummy.updateMatrix();
          genPulseInstanced.setMatrixAt(i, _dummy.matrix);
        }
        genPulseInstanced.instanceMatrix.needsUpdate = true;
      }
    },
    setCutaway: (enabled: boolean) => {
      cutawayShells.forEach((o) => {
        o.visible = enabled;
      });
      fullShells.forEach((o) => {
        o.visible = !enabled;
      });
    },
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
    },
  };
}
