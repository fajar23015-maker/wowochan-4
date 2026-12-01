import * as THREE from 'three';
import { EngineeringMaterials } from './materials';

export interface VillageEnvironmentRig {
  group: THREE.Group;
  update: (
    elapsed: number,
    powerNorm: number,
    showPulses: boolean,
    isNightMode: boolean,
    isBrownout: boolean,
    lightStabilityFactor: number,
    rainMix?: number,
  ) => void;
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _pt = new THREE.Vector3();
const _tan = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _xAxis = new THREE.Vector3(1, 0, 0);

interface CottageSpec {
  x: number;
  z: number;
  rotY: number;
  wallColor: number;
  roofColor: number;
  scale: number;
  dropTarget: [number, number, number];
  sourcePole: [number, number, number];
}

export function buildVillageEnvironment(
  materials: EngineeringMaterials,
): VillageEnvironmentRig {
  const group = new THREE.Group();
  group.name = 'ResidentialVillageAssembly';
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  // 1. Dirt Village Pathways connecting Step-Down Pole -> Cutaway House -> Water Pump -> Cottages
  const dirtPathMat = new THREE.MeshStandardMaterial({
    color: 0x9c8262,
    roughness: 0.96,
    metalness: 0.0,
  });
  disposableMats.push(dirtPathMat);

  const pathSpecs: Array<[number, number, number, number, number]> = [
    // [x, z, width, depth, rotY]
    [21.6, 3.3, 13.4, 0.96, 0.0], // Main East-West village lane (x = 14.9 .. 28.3, z = 3.3)
    [24.85, 1.85, 0.96, 13.6, 0.0], // North-South village lane (z = -4.95 .. +8.65 down to road & market)
    [17.2, -1.65, 0.72, 9.2, 0.0], // Spur north toward Cottage 1
    [23.8, -5.0, 0.72, 2.2, 0.0], // Spur into Cottage 2
    [26.05, 0.1, 2.2, 0.72, 0.0], // Spur into Cottage 3
    [27.9, -3.9, 6.2, 0.76, 0.0], // Spur east to relocated Cottage 4 (x = 32.2, z = -3.9)
    [28.9, 6.45, 8.2, 1.35, 0.0], // Pasar Desa central market walkway
  ];

  pathSpecs.forEach(([px, pz, pw, pd, rotY]) => {
    const pGeo = new THREE.PlaneGeometry(pw, pd);
    pGeo.rotateX(-Math.PI / 2);
    disposableGeos.push(pGeo);
    const path = new THREE.Mesh(pGeo, dirtPathMat);
    path.position.set(px, 0.026, pz);
    path.rotation.y = rotY;
    path.receiveShadow = true;
    group.add(path);
  });

  // Reflective rain puddles along village paths (visible in Rainy Season)
  const puddleGeo = new THREE.CircleGeometry(0.55, 14);
  puddleGeo.rotateX(-Math.PI / 2);
  disposableGeos.push(puddleGeo);
  const puddleCoords: Array<[number, number, number, number]> = [
    [18.2, 3.32, 1.35, 0.65],
    [23.1, 3.28, 1.25, 0.6],
    [24.85, -1.6, 0.72, 1.35],
    [24.85, 5.1, 0.8, 1.2],
    [28.4, 6.45, 1.4, 0.7],
  ];
  puddleCoords.forEach(([px, pz, sx, sz]) => {
    const puddle = new THREE.Mesh(puddleGeo, materials.wetPuddleMat);
    puddle.position.set(px, 0.031, pz);
    puddle.scale.set(sx, 1, sz);
    puddle.renderOrder = 2;
    group.add(puddle);
  });

  // 2. Wooden Village Fences framing cottage yards (leaving cutaway house front completely unobstructed)
  const fencePostGeo = new THREE.BoxGeometry(0.08, 0.56, 0.08);
  const fenceRailGeo = new THREE.BoxGeometry(1.4, 0.055, 0.045);
  disposableGeos.push(fencePostGeo, fenceRailGeo);

  const buildFenceRun = (xStart: number, zStart: number, segments: number, rotY: number) => {
    const fenceRun = new THREE.Group();
    fenceRun.position.set(xStart, 0.022, zStart);
    fenceRun.rotation.y = rotY;
    for (let s = 0; s <= segments; s++) {
      const post = new THREE.Mesh(fencePostGeo, materials.utilityTimber);
      post.position.set(s * 1.4, 0.28, 0);
      post.castShadow = true;
      fenceRun.add(post);
      if (s < segments) {
        for (const ry of [0.22, 0.44]) {
          const rail = new THREE.Mesh(fenceRailGeo, materials.utilityTimber);
          rail.position.set(s * 1.4 + 0.7, ry, 0);
          rail.castShadow = true;
          fenceRun.add(rail);
        }
      }
    }
    group.add(fenceRun);
  };

  buildFenceRun(15.2, -3.7, 3, 0);
  buildFenceRun(20.6, -4.1, 2, 0);
  buildFenceRun(26.6, -2.4, 2, 0);

  // Cozy Outdoor Wooden Village Bench beside the lane at (23.6, 0.022, 2.55)
  const benchGroup = new THREE.Group();
  benchGroup.position.set(23.6, 0.022, 2.55);
  const bSeatGeo = new THREE.BoxGeometry(1.22, 0.07, 0.42);
  const bBackGeo = new THREE.BoxGeometry(1.22, 0.34, 0.06);
  const bLegGeo = new THREE.BoxGeometry(0.08, 0.4, 0.36);
  disposableGeos.push(bSeatGeo, bBackGeo, bLegGeo);
  const bSeat = new THREE.Mesh(bSeatGeo, materials.utilityTimber);
  bSeat.position.set(0, 0.42, 0);
  bSeat.castShadow = true;
  benchGroup.add(bSeat);
  const bBack = new THREE.Mesh(bBackGeo, materials.utilityTimber);
  bBack.position.set(0, 0.68, -0.18);
  bBack.rotation.x = -0.12;
  bBack.castShadow = true;
  benchGroup.add(bBack);
  for (const lx of [-0.48, 0.48]) {
    const leg = new THREE.Mesh(bLegGeo, materials.darkSteelFrame);
    leg.position.set(lx, 0.2, 0);
    leg.castShadow = true;
    benchGroup.add(leg);
  }
  group.add(benchGroup);

  // 3. Secondary 220V Wooden Distribution Pole at (23.3, 0.022, -2.5) feeding eastern cottages without blocking house view
  const secPoleGeo = new THREE.CylinderGeometry(0.08, 0.11, 3.65, 12);
  const secArmGeo = new THREE.BoxGeometry(0.09, 0.09, 0.78);
  const secInsGeo = new THREE.CylinderGeometry(0.035, 0.045, 0.14, 10);
  disposableGeos.push(secPoleGeo, secArmGeo, secInsGeo);

  const secPoleGroup = new THREE.Group();
  secPoleGroup.position.set(23.3, 0.022, -2.5);
  const secPoleShaft = new THREE.Mesh(secPoleGeo, materials.utilityTimber);
  secPoleShaft.position.y = 1.825;
  secPoleShaft.castShadow = true;
  secPoleGroup.add(secPoleShaft);
  const secArm = new THREE.Mesh(secArmGeo, materials.darkSteelFrame);
  secArm.position.set(0, 3.45, 0);
  secPoleGroup.add(secArm);
  for (const iz of [-0.26, 0.26]) {
    const ins = new THREE.Mesh(secInsGeo, materials.porcelainInsulator);
    ins.position.set(0, 3.54, iz);
    secPoleGroup.add(ins);
  }
  group.add(secPoleGroup);

  // 4. Four Cozy Residential Village Cottages (Cottage 4 relocated to right side at x=32.2, z=-3.9 so Cutaway House front is 100% open)
  const cottages: CottageSpec[] = [
    {
      x: 17.2,
      z: -6.1,
      rotY: 0,
      wallColor: 0xe6dfd3,
      roofColor: 0x7c3b2b,
      scale: 0.96,
      sourcePole: [15.44, 2.84, 0.06],
      dropTarget: [17.2, 2.15, -4.92],
    },
    {
      x: 23.8,
      z: -6.3,
      rotY: 0,
      wallColor: 0xdde5d7,
      roofColor: 0x3b4859,
      scale: 1.0,
      sourcePole: [23.3, 3.55, -2.7],
      dropTarget: [23.8, 2.25, -5.08],
    },
    {
      x: 27.4,
      z: 0.1,
      rotY: -Math.PI / 2,
      wallColor: 0xeadbc8,
      roofColor: 0x6b3a2e,
      scale: 0.98,
      sourcePole: [23.3, 3.55, -2.35],
      dropTarget: [26.22, 2.22, 0.1],
    },
    {
      x: 32.2,
      z: -3.9,
      rotY: -Math.PI / 2,
      wallColor: 0xd8e0e8,
      roofColor: 0x3f4c5c,
      scale: 0.96,
      sourcePole: [23.3, 3.55, -2.65],
      dropTarget: [31.02, 2.2, -3.9],
    },
  ];

  // Shared cottage sub-geometries
  const cPlinthGeo = new THREE.BoxGeometry(2.85, 0.22, 2.45);
  const cBodyGeo = new THREE.BoxGeometry(2.6, 1.85, 2.2);
  const cDoorGeo = new THREE.BoxGeometry(0.56, 1.24, 0.06);
  const cRoofSlopeGeo = new THREE.BoxGeometry(1.78, 0.12, 2.68);
  const cGableShape = new THREE.Shape();
  cGableShape.moveTo(-1.3, 0);
  cGableShape.lineTo(0, 0.74);
  cGableShape.lineTo(1.3, 0);
  cGableShape.closePath();
  const cGableGeo = new THREE.ExtrudeGeometry(cGableShape, { depth: 2.2, bevelEnabled: false });
  cGableGeo.translate(0, 0, -1.1);
  const cChimneyGeo = new THREE.BoxGeometry(0.28, 0.95, 0.28);
  const cWinFrameGeo = new THREE.BoxGeometry(0.58, 0.58, 0.05);
  const cWinPaneGeo = new THREE.BoxGeometry(0.46, 0.46, 0.065);
  const cStepGeo = new THREE.BoxGeometry(0.84, 0.14, 0.42);
  const cShadowGeo = new THREE.PlaneGeometry(3.8, 3.4);
  cShadowGeo.rotateX(-Math.PI / 2);
  disposableGeos.push(
    cPlinthGeo,
    cBodyGeo,
    cDoorGeo,
    cRoofSlopeGeo,
    cGableGeo,
    cChimneyGeo,
    cWinFrameGeo,
    cWinPaneGeo,
    cStepGeo,
    cShadowGeo,
  );

  cottages.forEach((spec) => {
    const cottage = new THREE.Group();
    cottage.position.set(spec.x, 0.022, spec.z);
    cottage.rotation.y = spec.rotY;
    cottage.scale.setScalar(spec.scale);

    const wallMat = new THREE.MeshStandardMaterial({
      color: spec.wallColor,
      roughness: 0.84,
      metalness: 0.03,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: spec.roofColor,
      roughness: 0.72,
      metalness: 0.12,
    });
    disposableMats.push(wallMat, roofMat);

    const shadow = new THREE.Mesh(cShadowGeo, materials.contactShadowMat);
    shadow.position.set(0, 0.012, 0);
    cottage.add(shadow);

    const plinth = new THREE.Mesh(cPlinthGeo, materials.concretePlinth);
    plinth.position.set(0, 0.11, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    cottage.add(plinth);

    const step = new THREE.Mesh(cStepGeo, materials.concretePlinth);
    step.position.set(0, 0.07, 1.32);
    cottage.add(step);

    const body = new THREE.Mesh(cBodyGeo, wallMat);
    body.position.set(0, 1.14, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    cottage.add(body);

    const gable = new THREE.Mesh(cGableGeo, wallMat);
    gable.position.set(0, 2.06, 0);
    gable.castShadow = true;
    cottage.add(gable);

    const roofLeft = new THREE.Mesh(cRoofSlopeGeo, roofMat);
    roofLeft.position.set(-0.78, 2.42, 0);
    roofLeft.rotation.z = 0.49;
    roofLeft.castShadow = true;
    cottage.add(roofLeft);

    const roofRight = new THREE.Mesh(cRoofSlopeGeo, roofMat);
    roofRight.position.set(0.78, 2.42, 0);
    roofRight.rotation.z = -0.49;
    roofRight.castShadow = true;
    cottage.add(roofRight);

    const chimney = new THREE.Mesh(cChimneyGeo, materials.riverRock);
    chimney.position.set(-0.68, 2.74, -0.42);
    chimney.castShadow = true;
    cottage.add(chimney);

    const door = new THREE.Mesh(cDoorGeo, materials.utilityTimber);
    door.position.set(0, 0.84, 1.1);
    cottage.add(door);

    // Front pair of glowing windows + side windows
    for (const wx of [-0.76, 0.76]) {
      const wf = new THREE.Mesh(cWinFrameGeo, materials.darkSteelFrame);
      wf.position.set(wx, 1.24, 1.11);
      cottage.add(wf);
      const wp = new THREE.Mesh(cWinPaneGeo, materials.villageWindowMat);
      wp.position.set(wx, 1.24, 1.12);
      cottage.add(wp);
    }

    for (const sx of [-1.31, 1.31]) {
      const swf = new THREE.Mesh(cWinFrameGeo, materials.darkSteelFrame);
      swf.position.set(sx, 1.24, 0);
      swf.rotation.y = Math.PI / 2;
      cottage.add(swf);
      const swp = new THREE.Mesh(cWinPaneGeo, materials.villageWindowMat);
      swp.position.set(sx, 1.24, 0);
      swp.rotation.y = Math.PI / 2;
      cottage.add(swp);
    }

    group.add(cottage);
  });

  // 5. Overhead 220V Village Distribution Lines & Animated Golden Pulses
  const feederCurves: THREE.CatmullRomCurve3[] = [];

  // Primary 220V feeder spanning from Step-Down Transformer Pole (15.0) to Secondary Pole (23.3) behind main house ridge
  feederCurves.push(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(15.44, 2.75, 0.08),
      new THREE.Vector3(18.8, 3.62, -2.2),
      new THREE.Vector3(23.3, 3.55, -2.5),
    ]),
  );

  // Branch service drops to each of the 4 village cottages (clean outer eave routing, zero roof clipping)
  cottages.forEach((spec, idx) => {
    const [sx, sy, sz] = spec.sourcePole;
    const [tx, ty, tz] = spec.dropTarget;
    const midY = idx === 0 ? Math.max(ty + 0.55, (sy + ty) * 0.5 + 0.15) : Math.max(ty + 0.35, (sy + ty) * 0.5 - 0.08);
    const midZ = idx === 0 ? (sz + tz) * 0.5 - 0.35 : (sz + tz) * 0.5;
    feederCurves.push(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, sy, sz),
        new THREE.Vector3((sx + tx) * 0.5, midY, midZ),
        new THREE.Vector3(tx, ty, tz),
      ]),
    );
  });

  feederCurves.forEach((curve) => {
    const wireGeo = new THREE.TubeGeometry(curve, 32, 0.013, 6, false);
    disposableGeos.push(wireGeo);
    group.add(new THREE.Mesh(wireGeo, materials.copperBusbar));
  });

  const pulseCount = 20;
  const pulseGeo = new THREE.CapsuleGeometry(0.02, 0.07, 4, 8);
  pulseGeo.rotateZ(Math.PI / 2);
  disposableGeos.push(pulseGeo);

  const pulseInstanced = new THREE.InstancedMesh(
    pulseGeo,
    materials.goldenCore,
    pulseCount,
  );
  pulseInstanced.frustumCulled = false;
  pulseInstanced.renderOrder = 5;
  group.add(pulseInstanced);

  return {
    group,
    update: (
      elapsed: number,
      powerNorm: number,
      showPulses: boolean,
      isNightMode: boolean,
      isBrownout: boolean,
      lightStabilityFactor: number,
      rainMix = 0,
    ) => {
      materials.wetPuddleMat.opacity = rainMix * 0.68;
      const gridOn = powerNorm > 0.02;
      let flickerMult = 1.0;
      if (isBrownout && gridOn) {
        const flicker =
          0.35 + 0.65 * Math.abs(Math.sin(elapsed * 22.0) * Math.sin(elapsed * 8.4));
        const tripped = Math.sin(elapsed * 2.2) < -0.18;
        flickerMult = tripped ? 0.03 : flicker * Math.max(0.2, lightStabilityFactor);
      } else if (!gridOn) {
        flickerMult = 0.0;
      }

      const normGlow = Math.min(1, Math.pow(Math.min(1, powerNorm * 1.15), 0.65)) * flickerMult;
      const winEmissive = isNightMode ? normGlow * 2.7 : normGlow * 0.22;
      materials.villageWindowMat.emissiveIntensity = winEmissive;

      if (isNightMode && normGlow > 0.04) {
        materials.villageWindowMat.color.setRGB(
          0.36 + 0.62 * normGlow,
          0.32 + 0.52 * normGlow,
          0.28 + 0.2 * normGlow,
        );
      } else {
        materials.villageWindowMat.color.setRGB(0.32, 0.42, 0.54);
      }

      const active = showPulses && gridOn && flickerMult > 0.08;
      pulseInstanced.visible = active;
      if (active) {
        const speed = (0.25 + powerNorm * 0.42) * (isBrownout ? 0.4 : 1.0);
        for (let i = 0; i < pulseCount; i++) {
          const curve = feederCurves[i % feederCurves.length];
          const t = (i / pulseCount + elapsed * speed) % 1;
          curve.getPointAt(t, _pt);
          curve.getTangentAt(t, _tan);

          _dummy.position.copy(_pt);
          _quat.setFromUnitVectors(_xAxis, _tan.normalize());
          _dummy.quaternion.copy(_quat);
          const s = (0.62 + 0.4 * Math.min(1, powerNorm)) * (isNightMode ? 1.2 : 1.0);
          _dummy.scale.set(s, s * 0.85, s * 0.85);
          _dummy.updateMatrix();
          pulseInstanced.setMatrixAt(i, _dummy.matrix);
        }
        pulseInstanced.instanceMatrix.needsUpdate = true;
      }
    },
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}
