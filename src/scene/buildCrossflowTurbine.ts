import * as THREE from 'three';
import { EngineeringMaterials } from './materials';

export interface CrossflowTurbineRig {
  group: THREE.Group;
  runnerGroup: THREE.Group;
  cutawayShells: THREE.Object3D[];
  fullShells: THREE.Object3D[];
  update: (dt: number, elapsed: number, turbineOmega: number, flowNorm: number) => void;
  setCutaway: (enabled: boolean) => void;
  dispose: () => void;
}

const _dummy = new THREE.Object3D();

export function buildCrossflowTurbine(materials: EngineeringMaterials): CrossflowTurbineRig {
  const group = new THREE.Group();
  group.name = 'CrossflowTurbineAssembly';
  // Turbine center axis at (-3.0, 1.38, 0)
  const centerX = -3.0;
  const centerY = 1.38;
  group.position.set(centerX, centerY, 0);

  const disposableGeos: THREE.BufferGeometry[] = [];
  const cutawayShells: THREE.Object3D[] = [];
  const fullShells: THREE.Object3D[] = [];

  // 1. Concrete/Steel Mounting Pedestals (grounded at local y = -1.16, which is plinth y = 0.22)
  const pedestalGeo = new THREE.BoxGeometry(0.42, 1.16, 0.24);
  disposableGeos.push(pedestalGeo);
  for (const zPos of [-0.74, 0.74]) {
    const pedestal = new THREE.Mesh(pedestalGeo, materials.darkSteelFrame);
    pedestal.position.set(0, -0.58, zPos);
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    group.add(pedestal);

    // Pillow-block bearing housing
    const bearingOuterGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.16, 24);
    bearingOuterGeo.rotateX(Math.PI / 2);
    disposableGeos.push(bearingOuterGeo);
    const bearingHousing = new THREE.Mesh(bearingOuterGeo, materials.castIronHousing);
    bearingHousing.position.set(0, 0, zPos);
    bearingHousing.castShadow = true;
    group.add(bearingHousing);

    // Bearing brass/steel race collar
    const collarGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.18, 24);
    collarGeo.rotateX(Math.PI / 2);
    disposableGeos.push(collarGeo);
    const collar = new THREE.Mesh(collarGeo, materials.machinedSteel);
    collar.position.set(0, 0, zPos);
    group.add(collar);
  }

  // 2. Cylindrical Crossflow Runner + Central Shaft (spins around Z)
  const runnerGroup = new THREE.Group();
  group.add(runnerGroup);

  // Main shaft extending forward (+Z) to the belt pulley at z = +0.98
  const shaftGeo = new THREE.CylinderGeometry(0.075, 0.075, 2.02, 24);
  shaftGeo.rotateX(Math.PI / 2);
  disposableGeos.push(shaftGeo);
  const shaft = new THREE.Mesh(shaftGeo, materials.machinedSteel);
  shaft.position.set(0, 0, 0.14);
  shaft.castShadow = true;
  runnerGroup.add(shaft);

  // Shaft keyway / coupling collar visual rotation markers
  const keyGeo = new THREE.BoxGeometry(0.035, 0.025, 0.28);
  disposableGeos.push(keyGeo);
  const shaftKey = new THREE.Mesh(keyGeo, materials.cutawayRimAccent);
  shaftKey.position.set(0, 0.075, 0.96);
  runnerGroup.add(shaftKey);

  // Runner end-rings (open spoked disc on front +Z so interior cross-jet is visible)
  const ringShape = new THREE.Shape();
  ringShape.absarc(0, 0, 0.68, 0, Math.PI * 2, false);
  const innerHole = new THREE.Path();
  innerHole.absarc(0, 0, 0.45, 0, Math.PI * 2, true);
  ringShape.holes.push(innerHole);

  const ringGeo = new THREE.ExtrudeGeometry(ringShape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 36,
  });
  disposableGeos.push(ringGeo);

  const frontRing = new THREE.Mesh(ringGeo, materials.stainlessRunner);
  frontRing.position.set(0, 0, 0.52);
  frontRing.castShadow = true;
  runnerGroup.add(frontRing);

  // Mid stiffening ring
  const midRing = new THREE.Mesh(ringGeo, materials.stainlessRunner);
  midRing.position.set(0, 0, -0.02);
  runnerGroup.add(midRing);

  // Rear solid hub disc
  const rearDiscGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.04, 36);
  rearDiscGeo.rotateX(Math.PI / 2);
  disposableGeos.push(rearDiscGeo);
  const rearDisc = new THREE.Mesh(rearDiscGeo, materials.stainlessRunner);
  rearDisc.position.set(0, 0, -0.56);
  rearDisc.castShadow = true;
  runnerGroup.add(rearDisc);

  // 4 radial spokes connecting shaft to front ring
  const spokeGeo = new THREE.BoxGeometry(0.055, 0.48, 0.03);
  disposableGeos.push(spokeGeo);
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(spokeGeo, materials.stainlessRunner);
    const angle = (i * Math.PI) / 2;
    spoke.position.set(Math.cos(angle) * 0.25, Math.sin(angle) * 0.25, 0.535);
    spoke.rotation.z = angle - Math.PI / 2;
    runnerGroup.add(spoke);
  }

  // 24 Curved Crossflow Runner Blades (ExtrudeGeometry arc profiles)
  const bladeCount = 24;
  const bladeShape = new THREE.Shape();
  // Curved scoop profile spanning from r=0.47 to r=0.66
  bladeShape.moveTo(0.47, -0.012);
  bladeShape.quadraticCurveTo(0.56, 0.055, 0.665, 0.025);
  bladeShape.lineTo(0.655, 0.005);
  bladeShape.quadraticCurveTo(0.555, 0.032, 0.47, -0.032);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 1.08,
    bevelEnabled: false,
    curveSegments: 10,
  });
  bladeGeo.translate(0, 0, -0.54);
  disposableGeos.push(bladeGeo);

  const bladesInstanced = new THREE.InstancedMesh(
    bladeGeo,
    materials.stainlessRunner,
    bladeCount,
  );
  bladesInstanced.castShadow = true;
  bladesInstanced.receiveShadow = true;

  for (let i = 0; i < bladeCount; i++) {
    const angle = (i / bladeCount) * Math.PI * 2;
    _dummy.position.set(0, 0, 0);
    _dummy.rotation.set(0, 0, angle);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    bladesInstanced.setMatrixAt(i, _dummy.matrix);
  }
  bladesInstanced.instanceMatrix.needsUpdate = true;
  bladesInstanced.computeBoundingSphere();
  runnerGroup.add(bladesInstanced);

  // 3. Penstock Intake & Cutaway Turbine Housing
  // Back half-casing (always visible)
  const backCasingGeo = new THREE.CylinderGeometry(0.84, 0.84, 1.24, 32, 1, true, Math.PI * 0.5, Math.PI * 1.15);
  backCasingGeo.rotateX(Math.PI / 2);
  disposableGeos.push(backCasingGeo);
  const backCasing = new THREE.Mesh(backCasingGeo, materials.castIronHousing);
  backCasing.castShadow = true;
  backCasing.receiveShadow = true;
  group.add(backCasing);

  // Rear endplate
  const rearPlateGeo = new THREE.CircleGeometry(0.84, 32);
  disposableGeos.push(rearPlateGeo);
  const rearPlate = new THREE.Mesh(rearPlateGeo, materials.castIronHousing);
  rearPlate.position.set(0, 0, -0.62);
  rearPlate.rotation.y = Math.PI;
  group.add(rearPlate);

  // Front Cutaway Housing Rim (half-shell C-section showing thickness & red-orange cutaway edge)
  const casingArcShape = new THREE.Shape();
  const outerR = 0.86;
  const innerR = 0.76;
  const startAng = Math.PI * 0.28;
  const endAng = Math.PI * 1.45;
  casingArcShape.absarc(0, 0, outerR, startAng, endAng, false);
  casingArcShape.absarc(0, 0, innerR, endAng, startAng, true);
  casingArcShape.closePath();

  const casingCutGeo = new THREE.ExtrudeGeometry(casingArcShape, {
    depth: 1.24,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 32,
  });
  casingCutGeo.translate(0, 0, -0.62);
  disposableGeos.push(casingCutGeo);

  const casingBody = new THREE.Mesh(casingCutGeo, materials.castIronHousing);
  casingBody.castShadow = true;
  casingBody.receiveShadow = true;
  group.add(casingBody);

  // Machined cutaway section face highlight (on the front z=+0.62 face)
  const sectionFaceGeo = new THREE.RingGeometry(innerR, outerR, 32, 1, startAng, endAng - startAng);
  disposableGeos.push(sectionFaceGeo);
  const sectionFace = new THREE.Mesh(sectionFaceGeo, materials.cutawayRimAccent);
  sectionFace.position.set(0, 0, 0.632);
  group.add(sectionFace);

  // Rectangular Penstock Nozzle sweeping down from top-left (-1.75, 1.55) into runner upper-left
  const nozzleBackGeo = new THREE.BoxGeometry(1.75, 0.56, 0.96);
  disposableGeos.push(nozzleBackGeo);
  const nozzleGroup = new THREE.Group();
  nozzleGroup.position.set(-1.12, 0.98, 0);
  nozzleGroup.rotation.z = -0.64; // ~36.6 deg downward jet into runner
  group.add(nozzleGroup);

  // Nozzle back wall + top/bottom plates (front Z wall cut open to show water & guide vane)
  const nozzleBackWallGeo = new THREE.BoxGeometry(1.65, 0.58, 0.06);
  const nozzleTopBottomGeo = new THREE.BoxGeometry(1.65, 0.06, 0.96);
  disposableGeos.push(nozzleBackWallGeo, nozzleTopBottomGeo);

  const nozzleBack = new THREE.Mesh(nozzleBackWallGeo, materials.castIronHousing);
  nozzleBack.position.set(0, 0, -0.46);
  nozzleGroup.add(nozzleBack);

  const nozzleTop = new THREE.Mesh(nozzleTopBottomGeo, materials.castIronHousing);
  nozzleTop.position.set(0, 0.26, 0);
  nozzleTop.castShadow = true;
  nozzleGroup.add(nozzleTop);

  const nozzleBottom = new THREE.Mesh(nozzleTopBottomGeo, materials.castIronHousing);
  nozzleBottom.position.set(0, -0.26, 0);
  nozzleGroup.add(nozzleBottom);

  // Section cut rim on nozzle front edges
  const nozzleRimGeo = new THREE.BoxGeometry(1.65, 0.065, 0.04);
  disposableGeos.push(nozzleRimGeo);
  const nozzleRimTop = new THREE.Mesh(nozzleRimGeo, materials.cutawayRimAccent);
  nozzleRimTop.position.set(0, 0.26, 0.48);
  nozzleGroup.add(nozzleRimTop);

  const nozzleRimBottom = new THREE.Mesh(nozzleRimGeo, materials.cutawayRimAccent);
  nozzleRimBottom.position.set(0, -0.26, 0.48);
  nozzleGroup.add(nozzleRimBottom);

  // Flange collar at upper penstock entry
  const flangeGeo = new THREE.BoxGeometry(0.1, 0.72, 1.12);
  disposableGeos.push(flangeGeo);
  const flange = new THREE.Mesh(flangeGeo, materials.machinedSteel);
  flange.position.set(-0.82, 0, 0);
  nozzleGroup.add(flange);

  // Internal Adjustable Guide Vane (hinged airfoil blade + external actuator crank arm)
  const vanePivot = new THREE.Group();
  vanePivot.position.set(0.06, 0.01, 0);
  nozzleGroup.add(vanePivot);

  const vaneShaftGeo = new THREE.CylinderGeometry(0.032, 0.032, 1.06, 12);
  vaneShaftGeo.rotateX(Math.PI / 2);
  const vaneGeo = new THREE.BoxGeometry(0.68, 0.048, 0.86);
  const vaneEdgeGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.86, 10);
  vaneEdgeGeo.rotateX(Math.PI / 2);
  const crankArmGeo = new THREE.BoxGeometry(0.24, 0.055, 0.04);
  const actuatorRodGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.48, 8);
  disposableGeos.push(vaneShaftGeo, vaneGeo, vaneEdgeGeo, crankArmGeo, actuatorRodGeo);

  const vaneShaft = new THREE.Mesh(vaneShaftGeo, materials.machinedSteel);
  vanePivot.add(vaneShaft);

  const guideVane = new THREE.Mesh(vaneGeo, materials.machinedSteel);
  guideVane.position.set(0.29, 0, 0);
  guideVane.castShadow = true;
  vanePivot.add(guideVane);

  const vaneTip = new THREE.Mesh(vaneEdgeGeo, materials.cutawayRimAccent);
  vaneTip.position.set(0.63, 0, 0);
  vanePivot.add(vaneTip);

  // External indicator crank arm on the cutaway front edge (+Z = 0.51) so movement is crisp at any zoom
  const crankArm = new THREE.Mesh(crankArmGeo, materials.cutawayRimAccent);
  crankArm.position.set(0.11, 0, 0.51);
  vanePivot.add(crankArm);

  const actuatorRod = new THREE.Mesh(actuatorRodGeo, materials.machinedSteel);
  actuatorRod.position.set(-0.08, 0.28, 0.51);
  actuatorRod.rotation.z = -0.35;
  nozzleGroup.add(actuatorRod);

  // Full Casing Cover (toggled when user disables Cutaway mode)
  const fullFrontCoverGeo = new THREE.CylinderGeometry(0.86, 0.86, 0.06, 36);
  fullFrontCoverGeo.rotateX(Math.PI / 2);
  disposableGeos.push(fullFrontCoverGeo);
  const fullFrontCover = new THREE.Mesh(fullFrontCoverGeo, materials.castIronHousing);
  fullFrontCover.position.set(0, 0, 0.64);
  fullFrontCover.visible = false;
  group.add(fullFrontCover);
  fullShells.push(fullFrontCover);

  const fullNozzleFrontGeo = new THREE.BoxGeometry(1.65, 0.58, 0.06);
  disposableGeos.push(fullNozzleFrontGeo);
  const fullNozzleFront = new THREE.Mesh(fullNozzleFrontGeo, materials.castIronHousing);
  fullNozzleFront.position.set(0, 0, 0.46);
  fullNozzleFront.visible = false;
  nozzleGroup.add(fullNozzleFront);
  fullShells.push(fullNozzleFront);

  // Transparent subtle glass cover over cutaway front
  const glassCoverGeo = new THREE.CircleGeometry(0.75, 32);
  disposableGeos.push(glassCoverGeo);
  const glassCover = new THREE.Mesh(glassCoverGeo, materials.cutawayGlass);
  glassCover.position.set(0, 0, 0.61);
  glassCover.renderOrder = 3;
  group.add(glassCover);
  cutawayShells.push(glassCover);

  // 4. Rushing Water Flow Stream (Penstock -> Stage 1 Upper Blades -> Cross-Jet -> Stage 2 Lower Blades -> Tailrace)
  const waterPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.85, 1.52, 0),
    new THREE.Vector3(-1.12, 0.98, 0),
    new THREE.Vector3(-0.56, 0.45, 0), // Stage 1 entry
    new THREE.Vector3(-0.08, 0.06, 0), // Cross-jet through hollow core
    new THREE.Vector3(0.32, -0.44, 0), // Stage 2 lower blade impact
    new THREE.Vector3(0.24, -1.06, 0), // Discharge into tailrace pit
  ]);

  // Flat wide ribbon extruded/tubed along the water path
  const waterTubeGeo = new THREE.TubeGeometry(waterPath, 48, 0.22, 12, false);
  // Flatten slightly on Z to fit runner width nicely while filling blade width
  waterTubeGeo.scale(1, 1, 2.05);
  disposableGeos.push(waterTubeGeo);
  const waterStreamMesh = new THREE.Mesh(waterTubeGeo, materials.waterFlowShader);
  waterStreamMesh.renderOrder = 2;
  group.add(waterStreamMesh);

  // Tailrace water pool at bottom of pit (y = -1.14 local = 0.24 world)
  const tailPoolGeo = new THREE.PlaneGeometry(1.45, 1.15);
  tailPoolGeo.rotateX(-Math.PI / 2);
  disposableGeos.push(tailPoolGeo);
  const tailPool = new THREE.Mesh(tailPoolGeo, materials.waterFlowShader);
  tailPool.position.set(0.12, -1.12, 0);
  tailPool.renderOrder = 2;
  group.add(tailPool);

  // 5. High-Speed Water Droplets / Foam Particles along the Crossflow Streamline (InstancedMesh)
  const dropletCount = 110;
  const dropletGeo = new THREE.SphereGeometry(0.013, 6, 6);
  disposableGeos.push(dropletGeo);
  const dropletInstanced = new THREE.InstancedMesh(dropletGeo, materials.waterFoam, dropletCount);
  dropletInstanced.frustumCulled = false;
  dropletInstanced.renderOrder = 2;
  group.add(dropletInstanced);

  const dropletOffsets = new Float32Array(dropletCount);
  const dropletZ = new Float32Array(dropletCount);
  const dropletYOff = new Float32Array(dropletCount);
  for (let i = 0; i < dropletCount; i++) {
    dropletOffsets[i] = i / dropletCount;
    dropletZ[i] = (((i * 73) % 100) / 100 - 0.5) * 0.82;
    dropletYOff[i] = (((i * 37) % 100) / 100 - 0.5) * 0.22;
  }

  const _pt = new THREE.Vector3();
  const _tan = new THREE.Vector3();

  return {
    group,
    runnerGroup,
    cutawayShells,
    fullShells,
    update: (dt: number, elapsed: number, turbineOmega: number, flowNorm: number) => {
      // Crossflow runner spins clockwise (negative Z) as water enters top-left and pushes right/down
      runnerGroup.rotation.z -= turbineOmega * dt;

      // Nozzle guide vane opens wide at high flow (-0.42 closed -> +0.16 wide open)
      const targetVaneAngle = THREE.MathUtils.lerp(-0.42, 0.16, THREE.MathUtils.clamp(flowNorm, 0, 1));
      vanePivot.rotation.z = THREE.MathUtils.damp(vanePivot.rotation.z, targetVaneAngle, 7.5, dt);
      actuatorRod.rotation.z = -0.35 + (vanePivot.rotation.z + 0.14) * 0.45;

      // Update water flow shader speed & opacity
      materials.waterFlowShader.uniforms.uTime.value = elapsed;
      materials.waterFlowShader.uniforms.uSpeed.value = 0.25 + flowNorm * 1.45;
      materials.waterFlowShader.uniforms.uFlowIntensity.value = flowNorm;

      const activeVisibility = flowNorm > 0.02;
      waterStreamMesh.visible = activeVisibility;
      dropletInstanced.visible = activeVisibility;

      if (activeVisibility) {
        const speedCycle = 0.45 + flowNorm * 1.15;
        for (let i = 0; i < dropletCount; i++) {
          const t = (dropletOffsets[i] + elapsed * speedCycle) % 1;
          waterPath.getPointAt(t, _pt);
          waterPath.getTangentAt(t, _tan);

          _dummy.position.set(
            _pt.x + dropletYOff[i] * 0.55,
            _pt.y + dropletYOff[i],
            dropletZ[i],
          );
          const stretch = 0.85 + flowNorm * 1.1;
          const sizeVar = 0.7 + ((i * 19) % 7) * 0.1;
          _dummy.rotation.set(0, 0, Math.atan2(_tan.y, _tan.x));
          _dummy.scale.set(stretch * sizeVar, 0.65 * sizeVar, 0.65 * sizeVar);
          _dummy.updateMatrix();
          dropletInstanced.setMatrixAt(i, _dummy.matrix);
        }
        dropletInstanced.instanceMatrix.needsUpdate = true;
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
