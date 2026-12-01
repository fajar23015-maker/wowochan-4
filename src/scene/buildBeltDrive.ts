import * as THREE from 'three';
import { EngineeringMaterials } from './materials';
import { TURBINE_CONSTANTS } from '../simulation/turbinePhysics';

export interface BeltDriveRig {
  group: THREE.Group;
  update: (dt: number, turbineOmega: number, generatorOmega: number, beltSpeedMs: number) => void;
  dispose: () => void;
}

export function buildBeltDrive(materials: EngineeringMaterials): BeltDriveRig {
  const group = new THREE.Group();
  group.name = 'BeltDriveAssembly';

  const disposableGeos: THREE.BufferGeometry[] = [];

  // Pulley centers aligned with turbine (-3.0, 1.38, 0.98) and generator (-0.15, 1.45, 0.98)
  const zPlane = 0.98;
  const p1 = new THREE.Vector2(-3.0, 1.38);
  const r1 = TURBINE_CONSTANTS.driverPulleyRadiusM; // 0.56
  const p2 = new THREE.Vector2(-0.15, 1.45);
  const r2 = TURBINE_CONSTANTS.drivenPulleyRadiusM; // 0.24

  // 1. Large Turbine Driver Pulley (6-spoke cast steel sheave with grooved rim)
  const largePulley = new THREE.Group();
  largePulley.position.set(p1.x, p1.y, zPlane);
  group.add(largePulley);

  const largeRimShape = new THREE.Shape();
  largeRimShape.absarc(0, 0, r1, 0, Math.PI * 2, false);
  const largeRimHole = new THREE.Path();
  largeRimHole.absarc(0, 0, r1 - 0.085, 0, Math.PI * 2, true);
  largeRimShape.holes.push(largeRimHole);

  const largeRimGeo = new THREE.ExtrudeGeometry(largeRimShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 42,
  });
  largeRimGeo.translate(0, 0, -0.08);
  disposableGeos.push(largeRimGeo);
  const largeRim = new THREE.Mesh(largeRimGeo, materials.castIronHousing);
  largeRim.castShadow = true;
  largePulley.add(largeRim);

  // Machined inner groove band on large pulley
  const grooveBandGeo = new THREE.CylinderGeometry(r1 + 0.002, r1 + 0.002, 0.12, 42, 1, true);
  grooveBandGeo.rotateX(Math.PI / 2);
  disposableGeos.push(grooveBandGeo);
  const largeGroove = new THREE.Mesh(grooveBandGeo, materials.machinedSteel);
  largePulley.add(largeGroove);

  // Hub & 6 spokes
  const hubGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.19, 24);
  hubGeo.rotateX(Math.PI / 2);
  disposableGeos.push(hubGeo);
  const largeHub = new THREE.Mesh(hubGeo, materials.machinedSteel);
  largePulley.add(largeHub);

  const spokeGeo = new THREE.BoxGeometry(0.065, r1 - 0.16, 0.055);
  disposableGeos.push(spokeGeo);
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(spokeGeo, materials.castIronHousing);
    const angle = (i / 6) * Math.PI * 2;
    const midR = (0.14 + r1 - 0.08) * 0.5;
    spoke.position.set(Math.cos(angle) * midR, Math.sin(angle) * midR, 0);
    spoke.rotation.z = angle - Math.PI / 2;
    spoke.castShadow = true;
    largePulley.add(spoke);
  }

  // Visual rotation bolts on hub
  const boltGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.21, 8);
  boltGeo.rotateX(Math.PI / 2);
  disposableGeos.push(boltGeo);
  for (let i = 0; i < 6; i++) {
    const bolt = new THREE.Mesh(boltGeo, materials.cutawayRimAccent);
    const ang = (i / 6) * Math.PI * 2;
    bolt.position.set(Math.cos(ang) * 0.1, Math.sin(ang) * 0.1, 0);
    largePulley.add(bolt);
  }

  // 2. Small Generator Driven Pulley (high-speed multi-V sheave)
  const smallPulley = new THREE.Group();
  smallPulley.position.set(p2.x, p2.y, zPlane);
  group.add(smallPulley);

  const smallBodyGeo = new THREE.CylinderGeometry(r2, r2, 0.16, 32);
  smallBodyGeo.rotateX(Math.PI / 2);
  disposableGeos.push(smallBodyGeo);
  const smallBody = new THREE.Mesh(smallBodyGeo, materials.machinedSteel);
  smallBody.castShadow = true;
  smallPulley.add(smallBody);

  const smallFlangeGeo = new THREE.CylinderGeometry(r2 + 0.025, r2 + 0.025, 0.018, 32);
  smallFlangeGeo.rotateX(Math.PI / 2);
  disposableGeos.push(smallFlangeGeo);
  for (const zf of [-0.085, 0.085]) {
    const flange = new THREE.Mesh(smallFlangeGeo, materials.darkSteelFrame);
    flange.position.set(0, 0, zf);
    smallPulley.add(flange);
  }

  // Rotation marker pins on small pulley front face
  for (let i = 0; i < 4; i++) {
    const pin = new THREE.Mesh(boltGeo, materials.cutawayRimAccent);
    const ang = (i / 4) * Math.PI * 2;
    pin.position.set(Math.cos(ang) * 0.14, Math.sin(ang) * 0.14, 0);
    smallPulley.add(pin);
  }

  // 3. Tensioner Idler Pulley & Spring-Loaded Arm
  const idlerPos = new THREE.Vector2(-1.42, 1.04);
  const idlerRadius = 0.12;
  const idlerPulley = new THREE.Group();
  idlerPulley.position.set(idlerPos.x, idlerPos.y, zPlane);
  group.add(idlerPulley);

  const idlerWheelGeo = new THREE.CylinderGeometry(idlerRadius, idlerRadius, 0.15, 24);
  idlerWheelGeo.rotateX(Math.PI / 2);
  disposableGeos.push(idlerWheelGeo);
  const idlerWheel = new THREE.Mesh(idlerWheelGeo, materials.machinedSteel);
  idlerWheel.castShadow = true;
  idlerPulley.add(idlerWheel);

  const idlerPin = new THREE.Mesh(boltGeo, materials.cutawayRimAccent);
  idlerPin.position.set(0.06, 0, 0);
  idlerPulley.add(idlerPin);

  // Idler pivot bracket mounted to plinth at y = 0.22
  const bracketGeo = new THREE.BoxGeometry(0.09, 0.86, 0.12);
  disposableGeos.push(bracketGeo);
  const bracket = new THREE.Mesh(bracketGeo, materials.darkSteelFrame);
  bracket.position.set(idlerPos.x - 0.12, 0.65, zPlane - 0.12);
  bracket.rotation.z = -0.18;
  bracket.castShadow = true;
  group.add(bracket);

  // 4. Closed Multi-V Belt Loop Geometry wrapping around P1, P2, and Idler
  const beltPts: THREE.Vector2[] = [];
  // Top arc of large pulley (from angle 2.9 down to 1.48 rad)
  const addArc = (c: THREE.Vector2, rad: number, aStart: number, aEnd: number, steps: number) => {
    for (let i = 0; i <= steps; i++) {
      const a = aStart + ((aEnd - aStart) * i) / steps;
      beltPts.push(new THREE.Vector2(c.x + Math.cos(a) * rad, c.y + Math.sin(a) * rad));
    }
  };

  // Clockwise loop around outer perimeter:
  // Large pulley left-bottom -> top (PI*1.38 down to PI*0.48)
  addArc(p1, r1 + 0.018, Math.PI * 1.46, Math.PI * 0.48, 20);
  // Small pulley top -> right -> bottom (PI*0.48 down to -PI*0.48)
  addArc(p2, r2 + 0.018, Math.PI * 0.48, -Math.PI * 0.48, 16);
  // Idler underside deflection (arc gently cradling bottom span)
  addArc(idlerPos, idlerRadius + 0.018, -Math.PI * 0.28, -Math.PI * 0.72, 8);

  // Build extruded ribbon tube / belt band with clean UVs along perimeter so texture scrolls cleanly
  const nPts = beltPts.length;
  const beltWidth = 0.13;
  const beltThick = 0.026;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Compute cumulative arc length for uniform U mapping
  const arcLen = [0];
  for (let i = 1; i <= nPts; i++) {
    const a = beltPts[i - 1];
    const b = beltPts[i % nPts];
    arcLen.push(arcLen[i - 1] + a.distanceTo(b));
  }
  const totalLen = arcLen[nPts];

  for (let i = 0; i <= nPts; i++) {
    const curr = beltPts[i % nPts];
    const prev = beltPts[(i - 1 + nPts) % nPts];
    const next = beltPts[(i + 1) % nPts];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    // Outward normal for clockwise 2D loop: (-ty, tx)
    const nx = -ty / len;
    const ny = tx / len;

    const u = (arcLen[i] / totalLen) * 4.0;
    const hz = beltWidth * 0.5;

    // 4 vertices per cross-section: outer-front, outer-back, inner-back, inner-front
    positions.push(curr.x + nx * beltThick, curr.y + ny * beltThick, zPlane + hz);
    positions.push(curr.x + nx * beltThick, curr.y + ny * beltThick, zPlane - hz);
    positions.push(curr.x, curr.y, zPlane - hz);
    positions.push(curr.x, curr.y, zPlane + hz);

    uvs.push(u, 0, u, 1, u, 0, u, 1);
  }

  for (let i = 0; i < nPts; i++) {
    const b0 = i * 4;
    const b1 = (i + 1) * 4;
    for (let s = 0; s < 4; s++) {
      const sNext = (s + 1) % 4;
      indices.push(b0 + s, b1 + s, b1 + sNext);
      indices.push(b0 + s, b1 + sNext, b0 + sNext);
    }
  }

  const beltGeo = new THREE.BufferGeometry();
  beltGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  beltGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  beltGeo.setIndex(indices);
  beltGeo.computeVertexNormals();
  disposableGeos.push(beltGeo);

  const beltMesh = new THREE.Mesh(beltGeo, materials.vBelt);
  beltMesh.castShadow = true;
  group.add(beltMesh);

  // 5. Cutaway Protective Belt Guard Rail (tightly hugging rear perimeter of belt path)
  const guardCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-3.0, 0.74, zPlane - 0.14),
      new THREE.Vector3(-3.66, 1.38, zPlane - 0.14),
      new THREE.Vector3(-2.98, 2.01, zPlane - 0.14),
      new THREE.Vector3(-1.55, 1.88, zPlane - 0.14),
      new THREE.Vector3(-0.15, 1.75, zPlane - 0.14),
      new THREE.Vector3(0.18, 1.45, zPlane - 0.14),
      new THREE.Vector3(-0.15, 1.15, zPlane - 0.14),
      new THREE.Vector3(-1.42, 0.86, zPlane - 0.14),
      new THREE.Vector3(-3.0, 0.74, zPlane - 0.14),
    ],
    true,
  );
  const guardGeo = new THREE.TubeGeometry(guardCurve, 64, 0.028, 8, true);
  disposableGeos.push(guardGeo);
  const guardRail = new THREE.Mesh(guardGeo, materials.cutawayRimAccent);
  group.add(guardRail);

  return {
    group,
    update: (dt: number, turbineOmega: number, generatorOmega: number, beltSpeedMs: number) => {
      // Both pulleys spin clockwise (negative Z) with exact belt ratio
      largePulley.rotation.z -= turbineOmega * dt;
      smallPulley.rotation.z -= generatorOmega * dt;
      idlerPulley.rotation.z -= (beltSpeedMs / idlerRadius) * dt;

      // Scroll belt texture UV proportionally to linear belt velocity
      if (materials.vBelt.map) {
        materials.vBelt.map.offset.x = (materials.vBelt.map.offset.x - beltSpeedMs * dt * 0.12) % 1;
      }
    },
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
    },
  };
}
