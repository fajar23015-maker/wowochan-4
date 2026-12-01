import * as THREE from 'three';
import { EngineeringMaterials } from './materials';
import { ApplianceToggles } from '../simulation/villageLoad';

export interface ResidentialHouseRig {
  group: THREE.Group;
  update: (
    dt: number,
    elapsed: number,
    powerNorm: number,
    showPulses: boolean,
    isNightMode: boolean,
    appliances: ApplianceToggles,
    isBrownout: boolean,
    lightStabilityFactor: number,
    isCooking?: boolean,
  ) => void;
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _pt = new THREE.Vector3();
const _tan = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _xAxis = new THREE.Vector3(1, 0, 0);

export function buildResidentialHouse(materials: EngineeringMaterials): ResidentialHouseRig {
  const group = new THREE.Group();
  group.name = 'CutawayFamilyHouseAssembly';
  // Grounded on grass terrain at y = 0.022, centered at x = 19.8, z = -0.25
  group.position.set(19.8, 0.022, -0.25);

  const disposableGeos: THREE.BufferGeometry[] = [];

  // 1. Concrete Foundation Slab & Warm Oak Interior Floor
  const foundGeo = new THREE.BoxGeometry(4.85, 0.26, 3.45);
  const oakFloorGeo = new THREE.BoxGeometry(4.45, 0.04, 3.05);
  const contactGeo = new THREE.PlaneGeometry(5.8, 4.4);
  contactGeo.rotateX(-Math.PI / 2);
  disposableGeos.push(foundGeo, oakFloorGeo, contactGeo);

  const foundation = new THREE.Mesh(foundGeo, materials.concretePlinth);
  foundation.position.set(0, 0.13, 0);
  foundation.castShadow = true;
  foundation.receiveShadow = true;
  group.add(foundation);

  const oakFloor = new THREE.Mesh(oakFloorGeo, materials.houseWoodFloor);
  oakFloor.position.set(0, 0.28, 0);
  oakFloor.receiveShadow = true;
  group.add(oakFloor);

  const houseShadow = new THREE.Mesh(contactGeo, materials.contactShadowMat);
  houseShadow.position.set(0, 0.014, 0);
  group.add(houseShadow);

  // 2. Exterior & Interior Cutaway Walls + Pitched Modern Slate Roof
  const backWallGeo = new THREE.BoxGeometry(4.62, 2.55, 0.14);
  const sideWallGeo = new THREE.BoxGeometry(0.14, 2.55, 3.2);
  const dividerWallGeo = new THREE.BoxGeometry(0.1, 2.55, 1.56);
  const ceilingGeo = new THREE.BoxGeometry(4.62, 0.1, 3.16);
  disposableGeos.push(backWallGeo, sideWallGeo, dividerWallGeo, ceilingGeo);

  const backWall = new THREE.Mesh(backWallGeo, materials.houseWallInterior);
  backWall.position.set(0, 1.555, -1.55);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  const leftWall = new THREE.Mesh(sideWallGeo, materials.houseWallExterior);
  leftWall.position.set(-2.24, 1.555, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  group.add(leftWall);

  const rightWall = new THREE.Mesh(sideWallGeo, materials.houseWallExterior);
  rightWall.position.set(2.24, 1.555, 0);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;
  group.add(rightWall);

  const dividerWall = new THREE.Mesh(dividerWallGeo, materials.houseWallInterior);
  dividerWall.position.set(0.28, 1.555, -0.52);
  dividerWall.castShadow = true;
  dividerWall.receiveShadow = true;
  group.add(dividerWall);

  const ceiling = new THREE.Mesh(ceilingGeo, materials.houseWallInterior);
  ceiling.position.set(0, 2.84, -0.02);
  ceiling.receiveShadow = true;
  group.add(ceiling);

  const roofSlopeGeo = new THREE.BoxGeometry(2.75, 0.14, 3.55);
  disposableGeos.push(roofSlopeGeo);

  const roofLeft = new THREE.Mesh(roofSlopeGeo, materials.houseRoofSlate);
  roofLeft.position.set(-1.26, 3.42, 0);
  roofLeft.rotation.z = 0.42;
  roofLeft.castShadow = true;
  group.add(roofLeft);

  const roofRight = new THREE.Mesh(roofSlopeGeo, materials.houseRoofSlate);
  roofRight.position.set(1.26, 3.42, 0);
  roofRight.rotation.z = -0.42;
  roofRight.castShadow = true;
  group.add(roofRight);

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-2.3, 0);
  gableShape.lineTo(0, 1.06);
  gableShape.lineTo(2.3, 0);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.14, bevelEnabled: false });
  disposableGeos.push(gableGeo);
  const rearGable = new THREE.Mesh(gableGeo, materials.houseWallExterior);
  rearGable.position.set(0, 2.86, -1.62);
  group.add(rearGable);

  const trimVGeo = new THREE.BoxGeometry(0.06, 2.58, 0.06);
  const trimHGeo = new THREE.BoxGeometry(4.62, 0.06, 0.06);
  disposableGeos.push(trimVGeo, trimHGeo);
  for (const tx of [-2.24, 2.24]) {
    const vTrim = new THREE.Mesh(trimVGeo, materials.cutawayRimAccent);
    vTrim.position.set(tx, 1.56, 1.6);
    group.add(vTrim);
  }
  const topTrim = new THREE.Mesh(trimHGeo, materials.cutawayRimAccent);
  topTrim.position.set(0, 2.84, 1.57);
  group.add(topTrim);

  // Architectural Framed Windows
  const sideWinFrameGeo = new THREE.BoxGeometry(0.05, 0.84, 0.96);
  const sideWinPaneGeo = new THREE.BoxGeometry(0.06, 0.72, 0.84);
  const sideMullionVGeo = new THREE.BoxGeometry(0.07, 0.74, 0.035);
  const sideMullionHGeo = new THREE.BoxGeometry(0.07, 0.035, 0.86);
  const backWinFrameGeo = new THREE.BoxGeometry(0.92, 0.72, 0.04);
  const backWinPaneGeo = new THREE.BoxGeometry(0.8, 0.6, 0.05);
  const winGlowPoolGeo = new THREE.PlaneGeometry(2.6, 2.6);
  winGlowPoolGeo.rotateX(-Math.PI / 2);
  disposableGeos.push(
    sideWinFrameGeo,
    sideWinPaneGeo,
    sideMullionVGeo,
    sideMullionHGeo,
    backWinFrameGeo,
    backWinPaneGeo,
    winGlowPoolGeo,
  );

  const leftWinGroup = new THREE.Group();
  leftWinGroup.position.set(-2.31, 1.62, -0.68);
  leftWinGroup.add(new THREE.Mesh(sideWinFrameGeo, materials.darkSteelFrame));
  leftWinGroup.add(new THREE.Mesh(sideWinPaneGeo, materials.houseWindowMat));
  leftWinGroup.add(new THREE.Mesh(sideMullionVGeo, materials.darkSteelFrame));
  leftWinGroup.add(new THREE.Mesh(sideMullionHGeo, materials.darkSteelFrame));
  group.add(leftWinGroup);

  const rightWinGroup = new THREE.Group();
  rightWinGroup.position.set(2.31, 1.62, 0.15);
  rightWinGroup.add(new THREE.Mesh(sideWinFrameGeo, materials.darkSteelFrame));
  rightWinGroup.add(new THREE.Mesh(sideWinPaneGeo, materials.houseWindowMat));
  rightWinGroup.add(new THREE.Mesh(sideMullionVGeo, materials.darkSteelFrame));
  rightWinGroup.add(new THREE.Mesh(sideMullionHGeo, materials.darkSteelFrame));
  group.add(rightWinGroup);

  const backWinGroup = new THREE.Group();
  backWinGroup.position.set(1.08, 1.64, -1.46);
  backWinGroup.add(new THREE.Mesh(backWinFrameGeo, materials.darkSteelFrame));
  backWinGroup.add(new THREE.Mesh(backWinPaneGeo, materials.houseWindowMat));
  group.add(backWinGroup);

  const leftWinPool = new THREE.Mesh(winGlowPoolGeo, materials.nightLightPoolMat);
  leftWinPool.position.set(-3.1, 0.024, -0.68);
  leftWinPool.renderOrder = 3;
  group.add(leftWinPool);

  // 3. Service Weatherhead Conduit & Interior House Breaker Box
  const mastGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.35, 10);
  const capGeo = new THREE.CylinderGeometry(0.055, 0.04, 0.09, 12);
  disposableGeos.push(mastGeo, capGeo);

  const mast = new THREE.Mesh(mastGeo, materials.machinedSteel);
  mast.position.set(-2.36, 2.02, 0.18);
  group.add(mast);

  const mastCap = new THREE.Mesh(capGeo, materials.darkSteelFrame);
  mastCap.position.set(-2.36, 2.68, 0.18);
  group.add(mastCap);

  const breakerGroup = new THREE.Group();
  breakerGroup.position.set(-1.82, 1.62, -1.44);
  group.add(breakerGroup);

  const boxBackGeo = new THREE.BoxGeometry(0.46, 0.58, 0.08);
  const busMiniGeo = new THREE.BoxGeometry(0.032, 0.38, 0.025);
  const switchGeo = new THREE.BoxGeometry(0.13, 0.055, 0.035);
  const trimFrameGeo = new THREE.BoxGeometry(0.49, 0.61, 0.025);
  disposableGeos.push(boxBackGeo, busMiniGeo, switchGeo, trimFrameGeo);

  const boxRim = new THREE.Mesh(trimFrameGeo, materials.darkSteelFrame);
  boxRim.position.set(0, 0, -0.02);
  breakerGroup.add(boxRim);

  const boxHousing = new THREE.Mesh(boxBackGeo, materials.cabinetPaint);
  breakerGroup.add(boxHousing);

  for (const bx of [-0.1, 0.1]) {
    const miniBus = new THREE.Mesh(busMiniGeo, materials.copperBusbar);
    miniBus.position.set(bx, 0, 0.045);
    breakerGroup.add(miniBus);
  }
  for (let b = 0; b < 4; b++) {
    const sw = new THREE.Mesh(switchGeo, materials.darkSteelFrame);
    sw.position.set(0, -0.15 + b * 0.1, 0.052);
    breakerGroup.add(sw);
  }

  // 4. Warm Ceiling Lights (Living Room & Kitchen)
  const shadeGeo = new THREE.CylinderGeometry(0.22, 0.28, 0.12, 20);
  const bulbGeo = new THREE.SphereGeometry(0.115, 14, 12);
  disposableGeos.push(shadeGeo, bulbGeo);

  const ceilingPositions: Array<[number, number, number]> = [
    [-0.95, 2.74, -0.05],
    [1.25, 2.74, -0.05],
  ];

  ceilingPositions.forEach(([lx, ly, lz]) => {
    const shade = new THREE.Mesh(shadeGeo, materials.darkSteelFrame);
    shade.position.set(lx, ly, lz);
    group.add(shade);

    const bulb = new THREE.Mesh(bulbGeo, materials.ceilingBulbGlow);
    bulb.position.set(lx, ly - 0.06, lz);
    group.add(bulb);
  });

  const livingRoomLight = new THREE.PointLight(0xffcb66, 3.6, 7.2, 1.5);
  livingRoomLight.position.set(-0.95, 2.48, 0.1);
  group.add(livingRoomLight);

  const kitchenLight = new THREE.PointLight(0xffdc8a, 3.4, 6.8, 1.5);
  kitchenLight.position.set(1.25, 2.48, 0.1);
  group.add(kitchenLight);

  // 5. Living Room Furniture + Powered TV
  const credenzaGeo = new THREE.BoxGeometry(1.32, 0.44, 0.42);
  const tvBezelGeo = new THREE.BoxGeometry(1.06, 0.62, 0.06);
  const tvScreenGeo = new THREE.PlaneGeometry(0.98, 0.54);
  const sofaBaseGeo = new THREE.BoxGeometry(1.42, 0.34, 0.62);
  const sofaBackGeo = new THREE.BoxGeometry(1.42, 0.36, 0.16);
  disposableGeos.push(credenzaGeo, tvBezelGeo, tvScreenGeo, sofaBaseGeo, sofaBackGeo);

  const credenza = new THREE.Mesh(credenzaGeo, materials.utilityTimber);
  credenza.position.set(-0.95, 0.52, -1.24);
  credenza.castShadow = true;
  group.add(credenza);

  const tvBezel = new THREE.Mesh(tvBezelGeo, materials.darkSteelFrame);
  tvBezel.position.set(-0.95, 1.24, -1.42);
  tvBezel.castShadow = true;
  group.add(tvBezel);

  const tvScreen = new THREE.Mesh(tvScreenGeo, materials.tvScreenMat);
  tvScreen.position.set(-0.95, 1.24, -1.385);
  group.add(tvScreen);

  const sofaBase = new THREE.Mesh(sofaBaseGeo, materials.generatorSlateHousing);
  sofaBase.position.set(-0.95, 0.47, 0.45);
  sofaBase.castShadow = true;
  group.add(sofaBase);

  const sofaBack = new THREE.Mesh(sofaBackGeo, materials.generatorSlateHousing);
  sofaBack.position.set(-0.95, 0.72, 0.68);
  group.add(sofaBack);

  const coffeeTableGeo = new THREE.BoxGeometry(0.88, 0.05, 0.44);
  const coffeeLegGeo = new THREE.BoxGeometry(0.05, 0.22, 0.05);
  disposableGeos.push(coffeeTableGeo, coffeeLegGeo);
  const coffeeTable = new THREE.Mesh(coffeeTableGeo, materials.utilityTimber);
  coffeeTable.position.set(-0.95, 0.52, -0.25);
  group.add(coffeeTable);
  for (const [lx, lz] of [[-0.38, -0.17], [0.38, -0.17], [-0.38, 0.17], [0.38, 0.17]]) {
    const leg = new THREE.Mesh(coffeeLegGeo, materials.darkSteelFrame);
    leg.position.set(-0.95 + lx, 0.41, -0.25 + lz);
    group.add(leg);
  }

  // 6. Kitchen Counter, Cooktop Stove + Steaming Pot, Cup Prop & Cutaway Illuminated Refrigerator
  const counterGeo = new THREE.BoxGeometry(1.02, 0.86, 0.58);
  const counterTopGeo = new THREE.BoxGeometry(1.06, 0.06, 0.62);
  const stovePlateGeo = new THREE.BoxGeometry(0.46, 0.025, 0.44);
  const burnerRingGeo = new THREE.TorusGeometry(0.11, 0.014, 8, 16);
  burnerRingGeo.rotateX(Math.PI / 2);
  const potGeo = new THREE.CylinderGeometry(0.125, 0.115, 0.15, 14);
  const cupGeo = new THREE.CylinderGeometry(0.042, 0.036, 0.1, 10);
  const steamGeo = new THREE.SphereGeometry(0.045, 7, 7);
  disposableGeos.push(
    counterGeo,
    counterTopGeo,
    stovePlateGeo,
    burnerRingGeo,
    potGeo,
    cupGeo,
    steamGeo,
  );

  const counter = new THREE.Mesh(counterGeo, materials.houseWallExterior);
  counter.position.set(0.95, 0.73, -1.18);
  counter.castShadow = true;
  group.add(counter);

  const counterTop = new THREE.Mesh(counterTopGeo, materials.darkSteelFrame);
  counterTop.position.set(0.95, 1.19, -1.18);
  group.add(counterTop);

  const stovePlate = new THREE.Mesh(stovePlateGeo, materials.darkSteelFrame);
  stovePlate.position.set(0.84, 1.23, -1.16);
  group.add(stovePlate);

  const burnerGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xff4500,
    emissiveIntensity: 1.4,
    roughness: 0.35,
  });
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xf1f5f9,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const cupMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.3,
  });

  const burnerRing = new THREE.Mesh(burnerRingGeo, burnerGlowMat);
  burnerRing.position.set(0.84, 1.246, -1.16);
  group.add(burnerRing);

  const cookingPot = new THREE.Mesh(potGeo, materials.applianceSteel);
  cookingPot.position.set(0.84, 1.32, -1.16);
  cookingPot.castShadow = true;
  group.add(cookingPot);

  const counterCup = new THREE.Mesh(cupGeo, cupMat);
  counterCup.position.set(1.28, 1.27, -1.04);
  group.add(counterCup);

  const steamCount = 12;
  const steamInstanced = new THREE.InstancedMesh(steamGeo, steamMat, steamCount);
  steamInstanced.frustumCulled = false;
  steamInstanced.renderOrder = 5;
  group.add(steamInstanced);

  const fridgeGroup = new THREE.Group();
  fridgeGroup.position.set(1.82, 0.3, -1.08);
  group.add(fridgeGroup);

  const fridgeBodyGeo = new THREE.BoxGeometry(0.68, 1.72, 0.64);
  const fridgeCavityGeo = new THREE.BoxGeometry(0.56, 0.92, 0.52);
  const fridgeShelfGeo = new THREE.BoxGeometry(0.54, 0.025, 0.48);
  const fridgeLowerDoorGeo = new THREE.BoxGeometry(0.66, 0.62, 0.05);
  disposableGeos.push(fridgeBodyGeo, fridgeCavityGeo, fridgeShelfGeo, fridgeLowerDoorGeo);

  const fridgeBody = new THREE.Mesh(fridgeBodyGeo, materials.applianceSteel);
  fridgeBody.position.set(0, 0.86, 0);
  fridgeBody.castShadow = true;
  fridgeGroup.add(fridgeBody);

  const fridgeInterior = new THREE.Mesh(fridgeCavityGeo, materials.applianceInteriorGlow);
  fridgeInterior.position.set(0, 1.18, 0.09);
  fridgeGroup.add(fridgeInterior);

  for (const sy of [0.96, 1.18, 1.4]) {
    const shelf = new THREE.Mesh(fridgeShelfGeo, materials.machinedSteel);
    shelf.position.set(0, sy, 0.12);
    fridgeGroup.add(shelf);
  }

  const freezerDrawer = new THREE.Mesh(fridgeLowerDoorGeo, materials.applianceSteel);
  freezerDrawer.position.set(0, 0.33, 0.33);
  fridgeGroup.add(freezerDrawer);

  // 6b. Floor Lamp (tied to Main Lights toggle)
  const floorLampMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0xfcd34d,
    emissiveIntensity: 1.5,
    roughness: 0.45,
  });

  const lampBaseGeo = new THREE.CylinderGeometry(0.16, 0.18, 0.04, 14);
  const lampPostGeo = new THREE.CylinderGeometry(0.022, 0.026, 1.32, 10);
  const lampShadeGeo = new THREE.CylinderGeometry(0.15, 0.21, 0.28, 16);
  disposableGeos.push(lampBaseGeo, lampPostGeo, lampShadeGeo);

  const lampBase = new THREE.Mesh(lampBaseGeo, materials.darkSteelFrame);
  lampBase.position.set(-1.86, 0.32, 0.62);
  group.add(lampBase);
  const lampPost = new THREE.Mesh(lampPostGeo, materials.darkSteelFrame);
  lampPost.position.set(-1.86, 0.98, 0.62);
  group.add(lampPost);
  const lampShade = new THREE.Mesh(lampShadeGeo, floorLampMat);
  lampShade.position.set(-1.86, 1.66, 0.62);
  group.add(lampShade);

  // 6c. Community Centrifugal Water Pump (outside right-front corner: world 22.9, 0.022, 1.95)
  const pumpPaintMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.48,
    metalness: 0.32,
  });
  const pumpLedMat = new THREE.MeshStandardMaterial({
    color: 0x064e3b,
    emissive: 0x34d399,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });
  const localMats = [floorLampMat, pumpPaintMat, pumpLedMat, burnerGlowMat, steamMat, cupMat];

  const pumpGroup = new THREE.Group();
  pumpGroup.position.set(3.1, 0, 2.2);
  group.add(pumpGroup);

  const pumpPadGeo = new THREE.BoxGeometry(1.15, 0.14, 0.78);
  const motorBodyGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.44, 16);
  motorBodyGeo.rotateZ(Math.PI / 2);
  const voluteGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 18);
  voluteGeo.rotateZ(Math.PI / 2);
  const pipeVGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.85, 12);
  const pipeHGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.72, 12);
  pipeHGeo.rotateZ(Math.PI / 2);
  const couplingGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.16, 12);
  couplingGeo.rotateZ(Math.PI / 2);
  const couplingTabGeo = new THREE.BoxGeometry(0.14, 0.19, 0.04);
  const ledGeo = new THREE.SphereGeometry(0.045, 10, 10);
  disposableGeos.push(
    pumpPadGeo,
    motorBodyGeo,
    voluteGeo,
    pipeVGeo,
    pipeHGeo,
    couplingGeo,
    couplingTabGeo,
    ledGeo,
  );

  const pumpPad = new THREE.Mesh(pumpPadGeo, materials.concretePlinth);
  pumpPad.position.set(0, 0.07, 0);
  pumpPad.castShadow = true;
  pumpPad.receiveShadow = true;
  pumpGroup.add(pumpPad);

  const pumpMotor = new THREE.Mesh(motorBodyGeo, pumpPaintMat);
  pumpMotor.position.set(-0.22, 0.34, 0);
  pumpMotor.castShadow = true;
  pumpGroup.add(pumpMotor);

  const pumpVolute = new THREE.Mesh(voluteGeo, materials.castIronHousing);
  pumpVolute.position.set(0.24, 0.36, 0);
  pumpVolute.castShadow = true;
  pumpGroup.add(pumpVolute);

  // Rotating drive shaft coupling between motor and volute so Water Pump activity is unmistakable
  const pumpRotorGroup = new THREE.Group();
  pumpRotorGroup.position.set(0.02, 0.34, 0);
  pumpGroup.add(pumpRotorGroup);
  pumpRotorGroup.add(new THREE.Mesh(couplingGeo, materials.machinedSteel));
  pumpRotorGroup.add(new THREE.Mesh(couplingTabGeo, materials.cutawayRimAccent));

  // Discharge & suction water pipes
  const dischargePipe = new THREE.Mesh(pipeVGeo, materials.machinedSteel);
  dischargePipe.position.set(0.24, 0.74, 0);
  dischargePipe.castShadow = true;
  pumpGroup.add(dischargePipe);

  const suctionPipe = new THREE.Mesh(pipeHGeo, materials.machinedSteel);
  suctionPipe.position.set(0.55, 0.36, 0);
  pumpGroup.add(suctionPipe);

  const pumpLed = new THREE.Mesh(ledGeo, pumpLedMat);
  pumpLed.position.set(-0.22, 0.56, 0.06);
  pumpGroup.add(pumpLed);

  // 7. Branching Glowing Energy Lines Inside the House Walls + Pump Feeder
  const wallBranches: THREE.CatmullRomCurve3[] = [
    // Branch 1: Service Weatherhead -> Breaker Box -> Ceiling Light 1 -> Ceiling Light 2
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.36, 2.66, 0.18),
      new THREE.Vector3(-2.12, 2.22, -0.25),
      new THREE.Vector3(-2.12, 1.62, -1.42),
      new THREE.Vector3(-1.82, 1.62, -1.42),
      new THREE.Vector3(-1.82, 2.68, -1.42),
      new THREE.Vector3(-0.95, 2.72, -0.05),
      new THREE.Vector3(1.25, 2.72, -0.05),
    ]),
    // Branch 2: Breaker Box -> Upper Wall Chase -> Drop to Living Room TV
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.6, 1.62, -1.43),
      new THREE.Vector3(-1.42, 1.94, -1.43),
      new THREE.Vector3(-0.95, 1.94, -1.43),
      new THREE.Vector3(-0.95, 1.48, -1.41),
    ]),
    // Branch 3: Breaker Box -> Upper Wall Chase -> Kitchen Wall -> Drop to Refrigerator
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.6, 1.78, -1.43),
      new THREE.Vector3(-1.32, 2.18, -1.43),
      new THREE.Vector3(0.28, 2.18, -1.43),
      new THREE.Vector3(1.82, 2.18, -1.43),
      new THREE.Vector3(1.82, 1.42, -1.32),
    ]),
    // Branch 4: Exterior feeder along right wall to Community Water Pump
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.82, 1.42, -1.32),
      new THREE.Vector3(2.26, 1.42, 0.25),
      new THREE.Vector3(2.55, 0.95, 1.65),
      new THREE.Vector3(2.88, 0.45, 2.18),
    ]),
  ];

  const haloMeshes: THREE.Mesh[] = [];
  wallBranches.forEach((curve) => {
    const wireGeo = new THREE.TubeGeometry(curve, 52, 0.017, 6, false);
    const haloGeo = new THREE.TubeGeometry(curve, 52, 0.026, 6, false);
    disposableGeos.push(wireGeo, haloGeo);

    const wireMesh = new THREE.Mesh(wireGeo, materials.wallWireGlow);
    group.add(wireMesh);

    const haloMesh = new THREE.Mesh(haloGeo, materials.goldenEnergyGlow);
    haloMesh.renderOrder = 4;
    group.add(haloMesh);
    haloMeshes.push(haloMesh);
  });

  const wallPulseCount = 32;
  const wallPulseGeo = new THREE.CapsuleGeometry(0.028, 0.085, 4, 8);
  wallPulseGeo.rotateZ(Math.PI / 2);
  disposableGeos.push(wallPulseGeo);

  const wallPulseInstanced = new THREE.InstancedMesh(
    wallPulseGeo,
    materials.goldenCore,
    wallPulseCount,
  );
  wallPulseInstanced.frustumCulled = false;
  wallPulseInstanced.renderOrder = 5;
  group.add(wallPulseInstanced);

  return {
    group,
    update: (
      dt: number,
      elapsed: number,
      powerNorm: number,
      showPulses: boolean,
      isNightMode: boolean,
      appliances: ApplianceToggles,
      isBrownout: boolean,
      lightStabilityFactor: number,
      isCooking = true,
    ) => {
      const gridOn = powerNorm > 0.02;

      // Kitchen stove burner glow & rising steam puffs from cooking pot
      burnerGlowMat.emissiveIntensity = isCooking ? 1.3 + Math.sin(elapsed * 4.0) * 0.25 : 0.2;
      steamInstanced.visible = isCooking;
      if (isCooking) {
        steamMat.opacity = 0.42;
        for (let i = 0; i < steamCount; i++) {
          const phase = (elapsed * 0.68 + i / steamCount) % 1;
          const swirlX = Math.sin(phase * 6.0 + i) * 0.045 * phase;
          const swirlZ = Math.cos(phase * 5.0 + i * 1.3) * 0.045 * phase;
          _dummy.position.set(0.84 + swirlX, 1.42 + phase * 0.62, -1.16 + swirlZ);
          const s = (0.55 + phase * 1.15) * (1 - phase * 0.35);
          _dummy.scale.set(s, s, s);
          _dummy.updateMatrix();
          steamInstanced.setMatrixAt(i, _dummy.matrix);
        }
        steamInstanced.instanceMatrix.needsUpdate = true;
      }

      // Brownout flicker + periodic under-frequency trip wave
      let brownoutMult = 1.0;
      if (isBrownout && gridOn) {
        const flicker =
          0.42 + 0.58 * Math.abs(Math.sin(elapsed * 24.5) * Math.sin(elapsed * 9.3));
        const tripped = Math.sin(elapsed * 2.2) < -0.18;
        brownoutMult = tripped ? 0.05 : flicker * Math.max(0.25, lightStabilityFactor);
      } else if (!gridOn) {
        brownoutMult = 0.0;
      }

      const baseGlow = Math.min(1, Math.pow(Math.min(1, powerNorm * 1.15), 0.65));
      const gridGlow = baseGlow * brownoutMult;
      const nightBoost = isNightMode ? 1.32 : 1.0;

      // 1. Main Lights (Ceiling Bulbs + Floor Lamp + Windows)
      const lightsMult = appliances.lights ? gridGlow : 0;
      livingRoomLight.intensity = lightsMult * 4.6 * nightBoost;
      kitchenLight.intensity = lightsMult * 4.3 * nightBoost;

      floorLampMat.emissiveIntensity = lightsMult * (isNightMode ? 2.8 : 2.1);
      floorLampMat.color.setRGB(
        0.55 + 0.45 * lightsMult,
        0.55 + 0.38 * lightsMult,
        0.58 + 0.16 * lightsMult,
      );

      materials.ceilingBulbGlow.color.setRGB(
        0.22 + 0.78 * lightsMult,
        0.25 + 0.7 * lightsMult,
        0.3 + 0.48 * lightsMult,
      );
      materials.ceilingBulbGlow.emissiveIntensity = lightsMult * (isNightMode ? 3.8 : 3.3);

      const wallBaseR = isNightMode ? 0.16 : 0.34;
      const wallBaseG = isNightMode ? 0.18 : 0.36;
      const wallBaseB = isNightMode ? 0.24 : 0.4;
      materials.houseWallInterior.color.setRGB(
        wallBaseR + (0.94 - wallBaseR) * lightsMult,
        wallBaseG + (0.92 - wallBaseG) * lightsMult,
        wallBaseB + (0.87 - wallBaseB) * lightsMult,
      );

      const winGlow = isNightMode ? lightsMult * 2.6 : lightsMult * 0.22;
      materials.houseWindowMat.emissiveIntensity = winGlow;
      if (isNightMode && lightsMult > 0.04) {
        materials.houseWindowMat.color.setRGB(
          0.35 + 0.63 * lightsMult,
          0.32 + 0.52 * lightsMult,
          0.28 + 0.22 * lightsMult,
        );
      } else {
        materials.houseWindowMat.color.setRGB(0.32, 0.42, 0.54);
      }

      // 2. TV Screen
      const tvMult = appliances.tv ? gridGlow : 0;
      materials.tvScreenMat.color.setRGB(
        0.01 + 0.99 * tvMult,
        0.012 + 0.988 * tvMult,
        0.018 + 0.982 * tvMult,
      );
      materials.tvScreenMat.envMapIntensity = 0.08 + 0.92 * tvMult;
      materials.tvScreenMat.emissiveIntensity = tvMult * (isNightMode ? 2.5 : 2.1);

      // 3. Refrigerator Interior
      const fridgeMult = appliances.fridge ? gridGlow : 0;
      materials.applianceInteriorGlow.color.setRGB(
        0.16 + 0.836 * fridgeMult,
        0.19 + 0.786 * fridgeMult,
        0.23 + 0.535 * fridgeMult,
      );
      materials.applianceInteriorGlow.emissiveIntensity = fridgeMult * (isNightMode ? 2.6 : 2.3);

      // 4. Community Water Pump Spin & Status LED
      const pumpOn = appliances.pump && gridOn && !isBrownout;
      if (pumpOn) {
        pumpRotorGroup.rotation.x += dt * (8.5 + powerNorm * 8.0);
        pumpLedMat.emissiveIntensity = 2.4;
      } else if (appliances.pump && isBrownout && gridOn) {
        pumpRotorGroup.rotation.x += dt * 1.8 * brownoutMult;
        pumpLedMat.emissiveIntensity = brownoutMult * 0.8;
      } else {
        pumpLedMat.emissiveIntensity = 0.0;
      }

      // 5. Wall Conduits & Pulses
      materials.wallWireGlow.color.setRGB(
        0.36 + 0.624 * gridGlow,
        0.26 + 0.489 * gridGlow,
        0.16 - 0.019 * gridGlow,
      );
      materials.wallWireGlow.emissiveIntensity =
        (showPulses ? (isNightMode ? 2.8 : 2.2) : 0.65) * gridGlow;

      const active = showPulses && gridOn && brownoutMult > 0.08;
      haloMeshes.forEach((m) => {
        m.visible = active;
      });
      wallPulseInstanced.visible = active;
      if (active) {
        const speed = (0.24 + powerNorm * 0.45) * (isBrownout ? 0.45 : 1.0);
        for (let i = 0; i < wallPulseCount; i++) {
          const curve = wallBranches[i % wallBranches.length];
          const t = (i / wallPulseCount + elapsed * speed) % 1;
          curve.getPointAt(t, _pt);
          curve.getTangentAt(t, _tan);

          _dummy.position.copy(_pt);
          _quat.setFromUnitVectors(_xAxis, _tan.normalize());
          _dummy.quaternion.copy(_quat);
          const s = (0.68 + 0.45 * Math.min(1, powerNorm)) * (isNightMode ? 1.18 : 1.0);
          _dummy.scale.set(s, s * 0.85, s * 0.85);
          _dummy.updateMatrix();
          wallPulseInstanced.setMatrixAt(i, _dummy.matrix);
        }
        wallPulseInstanced.instanceMatrix.needsUpdate = true;
      }
    },
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      localMats.forEach((m) => m.dispose());
    },
  };
}
