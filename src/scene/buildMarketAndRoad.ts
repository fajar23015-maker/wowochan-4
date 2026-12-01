import * as THREE from 'three';
import { EngineeringMaterials } from './materials';

export interface MarketAndRoadRig {
  group: THREE.Group;
  update: (
    elapsed: number,
    isPlaying: boolean,
    powerNorm: number,
    isNightMode: boolean,
    isBrownout: boolean,
    lightStabilityFactor: number,
    rainMix: number,
  ) => void;
  dispose: () => void;
}

interface VehicleActor {
  root: THREE.Group;
  wheels: THREE.Mesh[];
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  laneZ: number;
  dirX: 1 | -1;
  baseX: number;
  speed: number;
  isMotorcycle: boolean;
}

interface VendorActor {
  root: THREE.Group;
  rightArmPivot: THREE.Group;
  phaseOffset: number;
}

const _dummy = new THREE.Object3D();

export function buildMarketAndRoad(materials: EngineeringMaterials): MarketAndRoadRig {
  const group = new THREE.Group();
  group.name = 'MainRoadTrafficAndPasarDesa';
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  // =========================================================
  // 1. TWO-LANE ASPHALT MAIN ROAD (z = 9.2 .. 13.6, x = -10 .. +48)
  // =========================================================
  const roadLen = 58.0;
  const roadCenterX = 19.0;
  const roadCenterZ = 11.4;

  const roadGeo = new THREE.PlaneGeometry(roadLen, 4.4);
  roadGeo.rotateX(-Math.PI / 2);
  const curbGeo = new THREE.BoxGeometry(roadLen, 0.09, 0.16);
  const edgeLineGeo = new THREE.PlaneGeometry(roadLen - 1.0, 0.08);
  edgeLineGeo.rotateX(-Math.PI / 2);
  const dashLineGeo = new THREE.PlaneGeometry(1.3, 0.1);
  dashLineGeo.rotateX(-Math.PI / 2);
  disposableGeos.push(roadGeo, curbGeo, edgeLineGeo, dashLineGeo);

  const lineWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.75,
  });
  const lineYellowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.72,
  });
  disposableMats.push(lineWhiteMat, lineYellowMat);

  const roadMesh = new THREE.Mesh(roadGeo, materials.roadAsphalt);
  roadMesh.position.set(roadCenterX, 0.025, roadCenterZ);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  for (const cz of [9.14, 13.66]) {
    const curb = new THREE.Mesh(curbGeo, materials.concretePlinth);
    curb.position.set(roadCenterX, 0.045, cz);
    curb.receiveShadow = true;
    group.add(curb);
  }

  for (const ez of [9.36, 13.44]) {
    const edge = new THREE.Mesh(edgeLineGeo, lineWhiteMat);
    edge.position.set(roadCenterX, 0.029, ez);
    group.add(edge);
  }

  for (let dx = -8.5; dx <= 46.5; dx += 2.8) {
    const dash = new THREE.Mesh(dashLineGeo, lineYellowMat);
    dash.position.set(dx, 0.029, roadCenterZ);
    group.add(dash);
  }

  // Reflective Wet Asphalt Rain Puddles along both lanes
  const puddleGeo = new THREE.CircleGeometry(0.85, 16);
  puddleGeo.rotateX(-Math.PI / 2);
  disposableGeos.push(puddleGeo);
  const roadPuddles: Array<[number, number, number, number]> = [
    [6.5, 10.4, 1.5, 0.72],
    [14.8, 12.4, 1.7, 0.75],
    [22.4, 10.2, 1.4, 0.65],
    [28.6, 12.5, 1.8, 0.78],
    [35.2, 10.5, 1.6, 0.68],
  ];
  roadPuddles.forEach(([px, pz, sx, sz]) => {
    const puddle = new THREE.Mesh(puddleGeo, materials.wetPuddleMat);
    puddle.position.set(px, 0.032, pz);
    puddle.scale.set(sx, 1, sz);
    puddle.renderOrder = 2;
    group.add(puddle);
  });

  // Roadside Streetlights along south shoulder (z = 14.0)
  const rSlPoleGeo = new THREE.CylinderGeometry(0.05, 0.075, 3.65, 10);
  const rSlArmGeo = new THREE.BoxGeometry(0.06, 0.06, 0.86);
  const rSlHoodGeo = new THREE.BoxGeometry(0.24, 0.08, 0.38);
  const rSlBulbGeo = new THREE.SphereGeometry(0.1, 10, 8);
  const rSlPoolGeo = new THREE.PlaneGeometry(4.8, 4.8);
  rSlPoolGeo.rotateX(-Math.PI / 2);
  disposableGeos.push(rSlPoleGeo, rSlArmGeo, rSlHoodGeo, rSlBulbGeo, rSlPoolGeo);

  const roadStreetLights: THREE.PointLight[] = [];
  for (const [idx, sx] of [2.5, 11.5, 21.5, 34.5, 42.5].entries()) {
    const sl = new THREE.Group();
    sl.position.set(sx, 0.022, 14.0);
    const p = new THREE.Mesh(rSlPoleGeo, materials.darkSteelFrame);
    p.position.y = 1.825;
    p.castShadow = true;
    sl.add(p);
    const arm = new THREE.Mesh(rSlArmGeo, materials.darkSteelFrame);
    arm.position.set(0, 3.62, -0.38);
    sl.add(arm);
    const hood = new THREE.Mesh(rSlHoodGeo, materials.darkSteelFrame);
    hood.position.set(0, 3.59, -0.76);
    sl.add(hood);
    const bulb = new THREE.Mesh(rSlBulbGeo, materials.streetLightBulbMat);
    bulb.position.set(0, 3.52, -0.76);
    sl.add(bulb);
    const pool = new THREE.Mesh(rSlPoolGeo, materials.nightLightPoolMat);
    pool.position.set(0, 0.034, -1.35);
    pool.renderOrder = 3;
    sl.add(pool);
    if (idx === 2 || idx === 3) {
      const pt = new THREE.PointLight(0xffcf6e, 0, 11.5, 1.45);
      pt.position.set(0, 3.35, -0.8);
      sl.add(pt);
      roadStreetLights.push(pt);
    }
    group.add(sl);
  }

  // =========================================================
  // 2. ANIMATED LOW-POLY VEHICLES (2 Cars, 1 Pickup Truck, 2 Motorcycles)
  // =========================================================
  const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.14, 14);
  wheelGeo.rotateX(Math.PI / 2);
  const motoWheelGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.09, 14);
  motoWheelGeo.rotateX(Math.PI / 2);
  const carCabinGeo = new THREE.BoxGeometry(1.15, 0.44, 0.94);
  const carBodyGeo = new THREE.BoxGeometry(2.15, 0.44, 1.06);
  const truckBodyGeo = new THREE.BoxGeometry(2.45, 0.46, 1.12);
  const truckCabGeo = new THREE.BoxGeometry(0.95, 0.54, 1.04);
  const truckCargoGeo = new THREE.BoxGeometry(1.15, 0.34, 0.96);
  const glassWinGeo = new THREE.BoxGeometry(1.06, 0.3, 0.98);
  const headLightGeo = new THREE.BoxGeometry(0.06, 0.12, 0.18);
  const tailLightGeo = new THREE.BoxGeometry(0.06, 0.11, 0.18);
  const motoFrameGeo = new THREE.BoxGeometry(1.05, 0.26, 0.22);
  const riderTorsoGeo = new THREE.BoxGeometry(0.22, 0.36, 0.24);
  const riderHeadGeo = new THREE.SphereGeometry(0.115, 10, 8);
  disposableGeos.push(
    wheelGeo,
    motoWheelGeo,
    carCabinGeo,
    carBodyGeo,
    truckBodyGeo,
    truckCabGeo,
    truckCargoGeo,
    glassWinGeo,
    headLightGeo,
    tailLightGeo,
    motoFrameGeo,
    riderTorsoGeo,
    riderHeadGeo,
  );

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
  const winGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.18,
    metalness: 0.45,
  });
  const cargoWoodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 });
  disposableMats.push(tireMat, winGlassMat, cargoWoodMat);

  const makeVehicle = (
    kind: 'sedan' | 'compact' | 'pickup' | 'moto',
    bodyColor: number,
    laneZ: number,
    dirX: 1 | -1,
    baseX: number,
    speed: number,
  ): VehicleActor => {
    const root = new THREE.Group();
    root.position.set(baseX, 0.025, laneZ);
    root.rotation.y = dirX === 1 ? 0 : Math.PI;

    const paintMat = new THREE.MeshStandardMaterial({
      color: bodyColor,
      roughness: 0.34,
      metalness: 0.38,
    });
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 0.15,
      roughness: 0.2,
    });
    const taillightMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.15,
      roughness: 0.25,
    });
    disposableMats.push(paintMat, headlightMat, taillightMat);

    const wheels: THREE.Mesh[] = [];

    if (kind === 'moto') {
      const frame = new THREE.Mesh(motoFrameGeo, paintMat);
      frame.position.set(0, 0.34, 0);
      frame.castShadow = true;
      root.add(frame);

      for (const wx of [-0.42, 0.42]) {
        const w = new THREE.Mesh(motoWheelGeo, tireMat);
        w.position.set(wx, 0.2, 0);
        w.castShadow = true;
        root.add(w);
        wheels.push(w);
      }

      const riderTorso = new THREE.Mesh(riderTorsoGeo, cargoWoodMat);
      riderTorso.position.set(-0.08, 0.64, 0);
      riderTorso.rotation.z = -0.18;
      riderTorso.castShadow = true;
      root.add(riderTorso);

      const helmet = new THREE.Mesh(riderHeadGeo, paintMat);
      helmet.position.set(-0.02, 0.91, 0);
      helmet.castShadow = true;
      root.add(helmet);

      const hl = new THREE.Mesh(headLightGeo, headlightMat);
      hl.position.set(0.54, 0.44, 0);
      hl.scale.set(0.8, 0.8, 0.7);
      root.add(hl);

      const tl = new THREE.Mesh(tailLightGeo, taillightMat);
      tl.position.set(-0.54, 0.4, 0);
      tl.scale.set(0.8, 0.7, 0.7);
      root.add(tl);
    } else if (kind === 'pickup') {
      const chassis = new THREE.Mesh(truckBodyGeo, paintMat);
      chassis.position.set(0, 0.42, 0);
      chassis.castShadow = true;
      root.add(chassis);

      const cab = new THREE.Mesh(truckCabGeo, paintMat);
      cab.position.set(0.52, 0.86, 0);
      cab.castShadow = true;
      root.add(cab);

      const win = new THREE.Mesh(glassWinGeo, winGlassMat);
      win.position.set(0.52, 0.88, 0);
      win.scale.set(0.82, 0.92, 1.06);
      root.add(win);

      const cargo = new THREE.Mesh(truckCargoGeo, cargoWoodMat);
      cargo.position.set(-0.56, 0.76, 0);
      cargo.castShadow = true;
      root.add(cargo);

      for (const [wx, wz] of [[-0.78, -0.52], [-0.78, 0.52], [0.78, -0.52], [0.78, 0.52]]) {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(wx, 0.22, wz);
        w.castShadow = true;
        root.add(w);
        wheels.push(w);
      }

      for (const lz of [-0.36, 0.36]) {
        const hl = new THREE.Mesh(headLightGeo, headlightMat);
        hl.position.set(1.23, 0.45, lz);
        root.add(hl);
        const tl = new THREE.Mesh(tailLightGeo, taillightMat);
        tl.position.set(-1.23, 0.45, lz);
        root.add(tl);
      }
    } else {
      const body = new THREE.Mesh(carBodyGeo, paintMat);
      body.position.set(0, 0.41, 0);
      body.castShadow = true;
      root.add(body);

      const cabin = new THREE.Mesh(carCabinGeo, paintMat);
      cabin.position.set(-0.08, 0.79, 0);
      cabin.castShadow = true;
      root.add(cabin);

      const win = new THREE.Mesh(glassWinGeo, winGlassMat);
      win.position.set(-0.08, 0.8, 0);
      root.add(win);

      for (const [wx, wz] of [[-0.68, -0.5], [-0.68, 0.5], [0.68, -0.5], [0.68, 0.5]]) {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(wx, 0.22, wz);
        w.castShadow = true;
        root.add(w);
        wheels.push(w);
      }

      for (const lz of [-0.35, 0.35]) {
        const hl = new THREE.Mesh(headLightGeo, headlightMat);
        hl.position.set(1.08, 0.43, lz);
        root.add(hl);
        const tl = new THREE.Mesh(tailLightGeo, taillightMat);
        tl.position.set(-1.08, 0.43, lz);
        root.add(tl);
      }
    }

    group.add(root);
    return {
      root,
      wheels,
      headlightMat,
      taillightMat,
      laneZ,
      dirX,
      baseX,
      speed,
      isMotorcycle: kind === 'moto',
    };
  };

  // Same-speed spacing per lane guarantees zero collisions!
  // Eastbound lane (z = 12.45, speed = 3.8 m/s): spaced by ~19m across 58m loop
  // Westbound lane (z = 10.35, speed = 3.2 m/s): spaced by ~29m across 58m loop
  const vehicles: VehicleActor[] = [
    makeVehicle('sedan', 0xdc2626, 12.45, 1, 2.0, 3.8),
    makeVehicle('pickup', 0x2563eb, 12.45, 1, 21.0, 3.8),
    makeVehicle('moto', 0xfacc15, 12.45, 1, 39.0, 3.8),
    makeVehicle('compact', 0x0d9488, 10.35, -1, 12.0, 3.2),
    makeVehicle('moto', 0xf97316, 10.35, -1, 41.0, 3.2),
  ];

  // Tire water-spray particles behind vehicles during Rainy Season
  const sprayCount = 30; // 6 droplets per vehicle
  const sprayGeo = new THREE.SphereGeometry(0.036, 5, 5);
  const sprayMat = new THREE.MeshBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  disposableGeos.push(sprayGeo);
  disposableMats.push(sprayMat);
  const sprayInstanced = new THREE.InstancedMesh(sprayGeo, sprayMat, sprayCount);
  sprayInstanced.visible = false;
  sprayInstanced.frustumCulled = false;
  group.add(sprayInstanced);

  // =========================================================
  // 3. TRADITIONAL VILLAGE MARKET (PASAR DESA) at x = 25.4 .. 33.0, z = 4.6 .. 8.3
  // =========================================================
  const marketPlazaGeo = new THREE.PlaneGeometry(8.2, 4.2);
  marketPlazaGeo.rotateX(-Math.PI / 2);
  const marketPadMat = new THREE.MeshStandardMaterial({
    color: 0x8b7e6d,
    roughness: 0.94,
    metalness: 0.02,
  });
  disposableGeos.push(marketPlazaGeo);
  disposableMats.push(marketPadMat);
  const marketPlaza = new THREE.Mesh(marketPlazaGeo, marketPadMat);
  marketPlaza.position.set(29.0, 0.024, 6.45);
  marketPlaza.receiveShadow = true;
  group.add(marketPlaza);

  // Market Service Distribution Pole at (24.5, 0.022, 4.7) fed from Secondary Pole (23.3, 3.55, -2.5)
  const mPoleGeo = new THREE.CylinderGeometry(0.07, 0.095, 3.45, 10);
  const mArmGeo = new THREE.BoxGeometry(0.65, 0.075, 0.075);
  disposableGeos.push(mPoleGeo, mArmGeo);
  const mPole = new THREE.Group();
  mPole.position.set(24.5, 0.022, 4.7);
  const mPoleShaft = new THREE.Mesh(mPoleGeo, materials.utilityTimber);
  mPoleShaft.position.y = 1.725;
  mPoleShaft.castShadow = true;
  mPole.add(mPoleShaft);
  const mArm = new THREE.Mesh(mArmGeo, materials.darkSteelFrame);
  mArm.position.set(0, 3.25, 0);
  mPole.add(mArm);
  group.add(mPole);

  const marketBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  disposableMats.push(marketBulbMat);

  // 4 Colorful Fabric-Canopy Stalls with Produce Crates, Hanging Bulbs & Vendors
  const stallSpecs: Array<{
    x: number;
    z: number;
    rotY: number;
    canopyHex: number;
    stripeHex: number;
    crateColors: [number, number, number];
    shirtHex: number;
  }> = [
    {
      x: 26.9,
      z: 5.15,
      rotY: 0,
      canopyHex: 0xdc2626,
      stripeHex: 0xfef2f2,
      crateColors: [0xef4444, 0xf97316, 0x22c55e],
      shirtHex: 0x0284c7,
    },
    {
      x: 30.8,
      z: 5.15,
      rotY: 0,
      canopyHex: 0x059669,
      stripeHex: 0xecfdf5,
      crateColors: [0x16a34a, 0x84cc16, 0x15803d],
      shirtHex: 0xd97706,
    },
    {
      x: 26.9,
      z: 7.75,
      rotY: Math.PI,
      canopyHex: 0xd97706,
      stripeHex: 0xfffbeb,
      crateColors: [0xfacc15, 0xf59e0b, 0xeab308],
      shirtHex: 0x7c3aed,
    },
    {
      x: 30.8,
      z: 7.75,
      rotY: Math.PI,
      canopyHex: 0x2563eb,
      stripeHex: 0xeff6ff,
      crateColors: [0xa855f7, 0xec4899, 0xca8a04],
      shirtHex: 0xbe123c,
    },
  ];

  const stallPostGeo = new THREE.CylinderGeometry(0.036, 0.04, 2.05, 8);
  const canopyGeo = new THREE.BoxGeometry(2.65, 0.08, 1.55);
  const canopyStripeGeo = new THREE.BoxGeometry(0.45, 0.09, 1.57);
  const counterGeo = new THREE.BoxGeometry(2.35, 0.62, 0.56);
  const crateGeo = new THREE.BoxGeometry(0.48, 0.22, 0.36);
  const producePileGeo = new THREE.SphereGeometry(0.11, 8, 6);
  const bulbGeo = new THREE.SphereGeometry(0.065, 10, 8);
  const cordGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.25, 6);
  disposableGeos.push(
    stallPostGeo,
    canopyGeo,
    canopyStripeGeo,
    counterGeo,
    crateGeo,
    producePileGeo,
    bulbGeo,
    cordGeo,
  );

  const vendorTorsoGeo = new THREE.BoxGeometry(0.27, 0.4, 0.16);
  const vendorHeadGeo = new THREE.SphereGeometry(0.11, 10, 8);
  const vendorArmGeo = new THREE.BoxGeometry(0.08, 0.34, 0.08);
  const vendorSkinMat = new THREE.MeshStandardMaterial({ color: 0xe0b294, roughness: 0.72 });
  const vendorHairMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.85 });
  disposableGeos.push(vendorTorsoGeo, vendorHeadGeo, vendorArmGeo);
  disposableMats.push(vendorSkinMat, vendorHairMat);

  const marketLights: THREE.PointLight[] = [];
  const vendors: VendorActor[] = [];

  stallSpecs.forEach((spec, idx) => {
    const stall = new THREE.Group();
    stall.position.set(spec.x, 0.024, spec.z);
    stall.rotation.y = spec.rotY;

    const canopyMat = new THREE.MeshStandardMaterial({ color: spec.canopyHex, roughness: 0.85 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: spec.stripeHex, roughness: 0.85 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: spec.shirtHex, roughness: 0.75 });
    disposableMats.push(canopyMat, stripeMat, shirtMat);

    // 4 Timber Stall Posts
    for (const [px, pz] of [[-1.18, -0.62], [1.18, -0.62], [-1.18, 0.62], [1.18, 0.62]]) {
      const post = new THREE.Mesh(stallPostGeo, materials.utilityTimber);
      post.position.set(px, 1.025, pz);
      post.castShadow = true;
      stall.add(post);
    }

    // Slanted colorful striped fabric canopy
    const roofGrp = new THREE.Group();
    roofGrp.position.set(0, 2.02, 0);
    roofGrp.rotation.x = 0.14;
    const canopy = new THREE.Mesh(canopyGeo, canopyMat);
    canopy.castShadow = true;
    roofGrp.add(canopy);
    for (const sx of [-0.72, 0.0, 0.72]) {
      const stripe = new THREE.Mesh(canopyStripeGeo, stripeMat);
      stripe.position.x = sx;
      roofGrp.add(stripe);
    }
    stall.add(roofGrp);

    // Wooden Display Counter
    const counter = new THREE.Mesh(counterGeo, materials.utilityTimber);
    counter.position.set(0, 0.31, 0.25);
    counter.castShadow = true;
    counter.receiveShadow = true;
    stall.add(counter);

    // 3 Crates of colorful fruits & vegetables
    spec.crateColors.forEach((colHex, cIdx) => {
      const cx = -0.72 + cIdx * 0.72;
      const crate = new THREE.Mesh(crateGeo, cargoWoodMat);
      crate.position.set(cx, 0.73, 0.25);
      crate.castShadow = true;
      stall.add(crate);

      const produceMat = new THREE.MeshStandardMaterial({ color: colHex, roughness: 0.55 });
      disposableMats.push(produceMat);
      for (const px of [-0.1, 0.1]) {
        const fruit = new THREE.Mesh(producePileGeo, produceMat);
        fruit.position.set(cx + px, 0.85, 0.25);
        stall.add(fruit);
      }
    });

    // Hanging Warm 220V Market Light Bulbs
    for (const bx of [-0.65, 0.65]) {
      const cord = new THREE.Mesh(cordGeo, materials.darkSteelFrame);
      cord.position.set(bx, 1.84, 0.25);
      stall.add(cord);
      const bulb = new THREE.Mesh(bulbGeo, marketBulbMat);
      bulb.position.set(bx, 1.71, 0.25);
      stall.add(bulb);
    }

    if (idx === 0 || idx === 3) {
      const mLight = new THREE.PointLight(0xffcc66, 0, 6.2, 1.6);
      mLight.position.set(0, 1.65, 0.25);
      stall.add(mLight);
      marketLights.push(mLight);
    }

    // Market Vendor behind counter
    const vRoot = new THREE.Group();
    vRoot.position.set(0.18 * (idx % 2 === 0 ? 1 : -1), 0.0, -0.25);
    const vTorso = new THREE.Mesh(vendorTorsoGeo, shirtMat);
    vTorso.position.y = 0.72;
    vTorso.castShadow = true;
    vRoot.add(vTorso);
    const vHead = new THREE.Mesh(vendorHeadGeo, vendorSkinMat);
    vHead.position.y = 1.03;
    vHead.castShadow = true;
    vRoot.add(vHead);
    const vHair = new THREE.Mesh(vendorHeadGeo, vendorHairMat);
    vHair.position.set(0, 1.07, -0.02);
    vHair.scale.set(1.06, 0.72, 1.06);
    vRoot.add(vHair);

    const rArmPivot = new THREE.Group();
    rArmPivot.position.set(0.18, 0.88, 0);
    const rArm = new THREE.Mesh(vendorArmGeo, shirtMat);
    rArm.position.y = -0.15;
    rArmPivot.add(rArm);
    vRoot.add(rArmPivot);
    const lArm = new THREE.Mesh(vendorArmGeo, shirtMat);
    lArm.position.set(-0.18, 0.73, 0);
    vRoot.add(lArm);

    stall.add(vRoot);
    vendors.push({ root: vRoot, rightArmPivot: rArmPivot, phaseOffset: idx * 1.4 });

    group.add(stall);
  });

  // Overhead 220V Supply Drop from Secondary Pole (23.3, 3.55, -2.5) -> Market Pole (24.5, 3.25, 4.7) -> Rear Roof Ridge Feeders
  const marketPowerCurves: THREE.CatmullRomCurve3[] = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(23.3, 3.55, -2.5),
      new THREE.Vector3(24.0, 3.38, 1.1),
      new THREE.Vector3(24.5, 3.25, 4.7),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(24.5, 3.25, 4.7),
      new THREE.Vector3(26.9, 2.75, 4.75),
      new THREE.Vector3(26.9, 2.15, 5.15),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(26.9, 2.15, 5.15),
      new THREE.Vector3(28.85, 2.45, 4.95),
      new THREE.Vector3(30.8, 2.15, 5.15),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(24.5, 3.25, 4.7),
      new THREE.Vector3(25.2, 2.9, 6.45),
      new THREE.Vector3(26.9, 2.15, 7.75),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(26.9, 2.15, 7.75),
      new THREE.Vector3(28.85, 2.45, 7.95),
      new THREE.Vector3(30.8, 2.15, 7.75),
    ]),
  ];
  marketPowerCurves.forEach((curve) => {
    const wireGeo = new THREE.TubeGeometry(curve, 28, 0.012, 6, false);
    disposableGeos.push(wireGeo);
    group.add(new THREE.Mesh(wireGeo, materials.copperBusbar));
  });

  return {
    group,
    update: (
      elapsed: number,
      isPlaying: boolean,
      powerNorm: number,
      isNightMode: boolean,
      isBrownout: boolean,
      lightStabilityFactor: number,
      rainMix: number,
    ) => {
      // Wet asphalt sheen modulation during Rainy Season
      materials.roadAsphalt.roughness = 0.88 - rainMix * 0.62;

      const gridOn = powerNorm > 0.02;
      let flickerMult = 1.0;
      if (isBrownout && gridOn) {
        const flicker =
          0.35 + 0.65 * Math.abs(Math.sin(elapsed * 22.8) * Math.sin(elapsed * 8.6));
        const tripped = Math.sin(elapsed * 2.2) < -0.18;
        flickerMult = tripped ? 0.04 : flicker * Math.max(0.22, lightStabilityFactor);
      } else if (!gridOn) {
        flickerMult = 0.0;
      }

      const marketGlow =
        Math.min(1, Math.pow(Math.min(1, powerNorm * 1.15), 0.65)) * flickerMult;
      marketBulbMat.emissiveIntensity =
        marketGlow * (isNightMode ? 3.8 : 0.6 + rainMix * 1.6);
      marketBulbMat.color.setRGB(
        0.35 + 0.65 * marketGlow,
        0.32 + 0.62 * marketGlow,
        0.28 + 0.45 * marketGlow,
      );
      marketLights.forEach((l) => {
        l.intensity = marketGlow * (isNightMode ? 4.4 : rainMix * 2.2);
      });

      const roadSlPower = isNightMode && gridOn ? marketGlow : isNightMode ? 0.1 : 0;
      roadStreetLights.forEach((l) => {
        l.intensity = roadSlPower * 4.5;
      });

      // Vehicles driving cleanly in opposite lanes with Night/Rainy headlights & tire spray
      const loopSpan = 58.0;
      const minX = -10.0;
      const lightsActive = isNightMode || rainMix > 0.25;
      const driveTime = isPlaying ? elapsed : 0;

      vehicles.forEach((v, idx) => {
        const rawOffset = v.baseX - minX + v.dirX * driveTime * v.speed;
        const wrappedX = minX + (((rawOffset % loopSpan) + loopSpan) % loopSpan);
        v.root.position.x = wrappedX;

        const wheelRot = -driveTime * v.speed * 4.5;
        v.wheels.forEach((w) => {
          w.rotation.z = wheelRot;
        });

        v.headlightMat.emissiveIntensity = lightsActive ? 3.2 : 0.15;
        v.taillightMat.emissiveIntensity = lightsActive ? 2.4 : 0.15;

        // Tire water-spray particles in Rainy Season
        if (rainMix > 0.12) {
          for (let s = 0; s < 6; s++) {
            const pIdx = idx * 6 + s;
            const phase = (elapsed * 3.4 + s * 0.18 + idx * 0.3) % 1;
            const backX = wrappedX - v.dirX * (0.7 + phase * 0.75);
            const sideZ = v.laneZ + (v.isMotorcycle ? 0 : s % 2 === 0 ? -0.45 : 0.45);
            const hopY = 0.06 + Math.sin(phase * Math.PI) * 0.24 * rainMix;
            _dummy.position.set(backX, hopY, sideZ);
            const sc = (1 - phase * 0.5) * (0.55 + rainMix * 0.75);
            _dummy.scale.set(sc, sc, sc);
            _dummy.updateMatrix();
            sprayInstanced.setMatrixAt(pIdx, _dummy.matrix);
          }
        }
      });

      sprayInstanced.visible = rainMix > 0.12 && isPlaying;
      if (sprayInstanced.visible) {
        sprayMat.opacity = rainMix * 0.55;
        sprayInstanced.instanceMatrix.needsUpdate = true;
      }

      // Vendor gesturing behind market stalls
      if (isPlaying) {
        vendors.forEach((v) => {
          v.rightArmPivot.rotation.x =
            -0.42 + Math.sin(elapsed * 2.4 + v.phaseOffset) * 0.32;
          v.root.position.y = Math.abs(Math.sin(elapsed * 1.4 + v.phaseOffset)) * 0.012;
        });
      }
    },
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}
