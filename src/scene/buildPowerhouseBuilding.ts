import * as THREE from 'three';
import { EngineeringMaterials } from './materials';

export interface PowerhouseBuildingRig {
  group: THREE.Group;
  update: (powerNorm: number, isNightMode: boolean) => void;
  dispose: () => void;
}

export function buildPowerhouseBuilding(
  materials: EngineeringMaterials,
): PowerhouseBuildingRig {
  const group = new THREE.Group();
  group.name = 'TransparentGlassPowerhouse';
  const disposableGeos: THREE.BufferGeometry[] = [];

  const xMin = -4.05;
  const xMax = 3.10;
  const width = xMax - xMin; // 7.15
  const centerX = (xMin + xMax) * 0.5; // -0.475

  const zMin = -1.42;
  const zMax = 1.56;
  const depth = zMax - zMin; // 2.98
  const centerZ = (zMin + zMax) * 0.5; // +0.07

  const yBase = 0.22;
  const yEave = 2.92;
  const wallH = yEave - yBase; // 2.70
  const yWallMid = yBase + wallH * 0.5; // 1.57

  // 1. Structural Dark-Steel Columns & Top Eave Beams
  const colGeo = new THREE.BoxGeometry(0.08, wallH, 0.08);
  const topBeamXGeo = new THREE.BoxGeometry(width + 0.16, 0.09, 0.1);
  const endBeamZGeo = new THREE.BoxGeometry(0.09, 0.09, depth + 0.16);
  const lowSillZGeo = new THREE.BoxGeometry(0.07, 0.08, depth);
  disposableGeos.push(colGeo, topBeamXGeo, endBeamZGeo, lowSillZGeo);

  const colXs = [xMin, -2.05, 0.65, xMax];
  for (const cx of colXs) {
    for (const cz of [zMin, zMax]) {
      const col = new THREE.Mesh(colGeo, materials.darkSteelFrame);
      col.position.set(cx, yWallMid, cz);
      col.castShadow = true;
      group.add(col);
    }
  }

  for (const cz of [zMin, zMax]) {
    const eaveBeam = new THREE.Mesh(topBeamXGeo, materials.darkSteelFrame);
    eaveBeam.position.set(centerX, yEave, cz);
    eaveBeam.castShadow = true;
    group.add(eaveBeam);
  }

  for (const cx of [xMin, xMax]) {
    const endBeam = new THREE.Mesh(endBeamZGeo, materials.darkSteelFrame);
    endBeam.position.set(cx, yEave, centerZ);
    group.add(endBeam);

    const lowSill = new THREE.Mesh(lowSillZGeo, materials.darkSteelFrame);
    lowSill.position.set(cx, yBase + 0.04, centerZ);
    group.add(lowSill);
  }

  // Front & rear lower steel sill rails (split front rail around tailrace mouth x = -3.48 .. -2.52)
  const rearSillGeo = new THREE.BoxGeometry(width, 0.08, 0.08);
  const frontSillRightGeo = new THREE.BoxGeometry(xMax - -2.5, 0.08, 0.08);
  const frontSillLeftGeo = new THREE.BoxGeometry(-3.5 - xMin, 0.08, 0.08);
  disposableGeos.push(rearSillGeo, frontSillRightGeo, frontSillLeftGeo);

  const rearSill = new THREE.Mesh(rearSillGeo, materials.darkSteelFrame);
  rearSill.position.set(centerX, yBase + 0.04, zMin);
  group.add(rearSill);

  const frontSillLeft = new THREE.Mesh(frontSillLeftGeo, materials.darkSteelFrame);
  frontSillLeft.position.set((xMin + -3.5) * 0.5, yBase + 0.04, zMax);
  group.add(frontSillLeft);

  const frontSillRight = new THREE.Mesh(frontSillRightGeo, materials.darkSteelFrame);
  frontSillRight.position.set((-2.5 + xMax) * 0.5, yBase + 0.04, zMax);
  group.add(frontSillRight);

  // 2. Pitched Steel Roof Trusses, Architectural Eave Overhangs & Glass Skylight Roof
  const halfSpan = depth * 0.5 + 0.22; // 1.71
  const roofRise = 0.54;
  const slopeAngle = Math.atan2(roofRise, halfSpan); // ~0.305 rad
  const slopeLen = Math.hypot(halfSpan, roofRise); // ~1.79

  const rafterGeo = new THREE.BoxGeometry(0.07, 0.08, slopeLen);
  const ridgeBeamGeo = new THREE.BoxGeometry(width + 0.36, 0.1, 0.1);
  const roofEdgeTrimGeo = new THREE.BoxGeometry(width + 0.36, 0.07, 0.42);
  const skylightRoofGeo = new THREE.PlaneGeometry(width + 0.24, slopeLen - 0.38);
  disposableGeos.push(rafterGeo, ridgeBeamGeo, roofEdgeTrimGeo, skylightRoofGeo);

  for (const cx of colXs) {
    for (const zDir of [-1, 1]) {
      const rafter = new THREE.Mesh(rafterGeo, materials.darkSteelFrame);
      rafter.position.set(
        cx,
        yEave + roofRise * 0.5,
        centerZ + zDir * (halfSpan * 0.5),
      );
      rafter.rotation.x = zDir * slopeAngle;
      group.add(rafter);
    }
  }

  const ridgeBeam = new THREE.Mesh(ridgeBeamGeo, materials.darkSteelFrame);
  ridgeBeam.position.set(centerX, yEave + roofRise + 0.02, centerZ);
  ridgeBeam.castShadow = true;
  group.add(ridgeBeam);

  // Dark slate roof edge eaves + transparent glass skylight panels along both slopes
  for (const zDir of [-1, 1]) {
    const eaveStrip = new THREE.Mesh(roofEdgeTrimGeo, materials.houseRoofSlate);
    eaveStrip.position.set(
      centerX,
      yEave + 0.06,
      centerZ + zDir * (halfSpan - 0.16),
    );
    eaveStrip.rotation.x = zDir * slopeAngle;
    eaveStrip.castShadow = true;
    group.add(eaveStrip);

    const skylight = new THREE.Mesh(skylightRoofGeo, materials.powerhouseGlass);
    skylight.position.set(
      centerX,
      yEave + roofRise * 0.56 + 0.04,
      centerZ + zDir * (halfSpan * 0.44),
    );
    skylight.rotation.x = -Math.PI / 2 + zDir * slopeAngle;
    skylight.renderOrder = 6;
    group.add(skylight);
  }

  // 3. Semi-Transparent Curtain Glass Walls (Front, Rear, East Wall, West Portal Wall)
  const frontRearGlassGeo = new THREE.PlaneGeometry(width - 0.08, wallH - 0.12);
  const eastGlassGeo = new THREE.PlaneGeometry(depth - 0.08, wallH - 0.12);
  const westSideGlassGeo = new THREE.PlaneGeometry(0.9, wallH - 0.12);
  const westBottomGlassGeo = new THREE.PlaneGeometry(1.18, 1.38);
  disposableGeos.push(
    frontRearGlassGeo,
    eastGlassGeo,
    westSideGlassGeo,
    westBottomGlassGeo,
  );

  // Front & Rear transparent glass curtain walls
  for (const cz of [zMin, zMax]) {
    const wallGlass = new THREE.Mesh(frontRearGlassGeo, materials.powerhouseGlass);
    wallGlass.position.set(centerX, yWallMid, cz);
    wallGlass.renderOrder = 6;
    group.add(wallGlass);
  }

  // East glass wall (between control panel & outdoor 11 kV step-up transformer)
  const eastGlass = new THREE.Mesh(eastGlassGeo, materials.powerhouseGlass);
  eastGlass.position.set(xMax, yWallMid, centerZ);
  eastGlass.rotation.y = Math.PI / 2;
  eastGlass.renderOrder = 6;
  group.add(eastGlass);

  // East wall 3-phase insulated pass-through collars where busbars exit to step-up transformer
  const passBushingGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.14, 12);
  passBushingGeo.rotateZ(Math.PI / 2);
  disposableGeos.push(passBushingGeo);
  for (const bz of [-0.14, -0.02, 0.1]) {
    const collar = new THREE.Mesh(passBushingGeo, materials.porcelainInsulator);
    collar.position.set(xMax, 0.9, bz);
    group.add(collar);
  }

  // West end wall framing around the incoming penstock pipe portal (z = -0.58 .. +0.58, y > 1.65)
  for (const wz of [-1.0, 1.0]) {
    const sideGlass = new THREE.Mesh(westSideGlassGeo, materials.powerhouseGlass);
    sideGlass.position.set(xMin, yWallMid, wz + 0.04);
    sideGlass.rotation.y = Math.PI / 2;
    sideGlass.renderOrder = 6;
    group.add(sideGlass);
  }
  const westLowGlass = new THREE.Mesh(westBottomGlassGeo, materials.powerhouseGlass);
  westLowGlass.position.set(xMin, yBase + 0.69, 0.0);
  westLowGlass.rotation.y = Math.PI / 2;
  westLowGlass.renderOrder = 6;
  group.add(westLowGlass);

  // Penstock portal steel frame collars on west wall
  const portalVGeo = new THREE.BoxGeometry(0.08, wallH, 0.08);
  const portalHGeo = new THREE.BoxGeometry(0.09, 0.08, 1.24);
  disposableGeos.push(portalVGeo, portalHGeo);
  for (const pz of [-0.58, 0.58]) {
    const pv = new THREE.Mesh(portalVGeo, materials.darkSteelFrame);
    pv.position.set(xMin, yWallMid, pz);
    group.add(pv);
  }
  const ph = new THREE.Mesh(portalHGeo, materials.darkSteelFrame);
  ph.position.set(xMin, 1.66, 0.0);
  group.add(ph);

  // Subtle architectural interior LED strip lights along roof ridge (adds warm Night Mode clarity)
  const interiorLight = new THREE.PointLight(0xfff1d6, 0, 9.0, 1.5);
  interiorLight.position.set(centerX, 2.75, centerZ);
  group.add(interiorLight);

  return {
    group,
    update: (powerNorm: number, isNightMode: boolean) => {
      const lit = isNightMode ? 1.8 + Math.min(1, powerNorm) * 1.4 : 0.0;
      interiorLight.intensity = lit;
    },
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
    },
  };
}
