import * as THREE from 'three';
import { EngineeringMaterials } from './materials';

export interface RiverChannelRig {
  group: THREE.Group;
  update: (elapsed: number, flowNorm: number, rainMix?: number) => void;
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _pt = new THREE.Vector3();
const _tan = new THREE.Vector3();

function buildRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  segs: number,
  halfW: number,
  uvScaleX: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    curve.getPointAt(t, _pt);
    curve.getTangentAt(t, _tan);
    const sideX = -_tan.z;
    const sideZ = _tan.x;
    const len = Math.hypot(sideX, sideZ) || 1;
    const nx = (sideX / len) * halfW;
    const nz = (sideZ / len) * halfW;

    positions.push(_pt.x - nx, _pt.y, _pt.z - nz);
    positions.push(_pt.x + nx, _pt.y, _pt.z + nz);
    uvs.push(t * uvScaleX, 0);
    uvs.push(t * uvScaleX, 1);

    if (i < segs) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildRiverChannel(materials: EngineeringMaterials): RiverChannelRig {
  const group = new THREE.Group();
  group.name = 'NaturalRiverAndTailraceAssembly';
  const disposableGeos: THREE.BufferGeometry[] = [];

  // 1. Sculpted Grassy Riverbank Valley & Cascade Terrace on Left Side (x = -41.9 .. -4.9)
  const bankWidth = 37.0;
  const bankDepth = 28.0;
  const bankGeo = new THREE.PlaneGeometry(bankWidth, bankDepth, 48, 28);
  bankGeo.rotateX(-Math.PI / 2);

  const posAttr = bankGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const lx = posAttr.getX(i); // -18.5 .. +18.5
    const lz = posAttr.getZ(i); // -14 .. +14
    const worldX = -23.4 + lx; // -41.9 .. -4.9

    const xT = THREE.MathUtils.clamp((-worldX - 4.9) / 5.2, 0, 1);
    const smoothXT = xT * xT * (3 - 2 * xT);

    // Upstream stream sits in z ~ [-2.0 .. +2.0], rising into a stepped rocky cascade terrace past x < -19.0
    const streamCenterZ = Math.sin((worldX + 5.0) * 0.24) * 0.48;
    const distFromStream = Math.abs(lz - streamCenterZ);

    const bankRise = THREE.MathUtils.clamp((distFromStream - 0.6) / 2.6, 0, 1);
    const cascadeLift =
      worldX < -18.5
        ? THREE.MathUtils.clamp((-worldX - 18.5) / 8.0, 0, 1) * 1.45
        : 0;
    const hillsideCliff =
      worldX < -25.2 && lz < 2.8
        ? THREE.MathUtils.clamp((-worldX - 25.2) / 4.2, 0, 1) * 2.7
        : 0;
    const channelFloor =
      2.75 + Math.max(0, (-worldX - 6.0) * 0.04) + cascadeLift + hillsideCliff;
    const hillHeight =
      channelFloor + bankRise * (0.72 + 0.28 * Math.sin(worldX * 0.35 + lz * 0.35));

    // Keep front tailrace corridor (z > 1.8) flat & low all the way to the front-left corner (-41.8, 14.5)
    const tailraceMask =
      lz > 1.7
        ? 1 - THREE.MathUtils.clamp((lz - 1.7) / 2.0, 0, 1)
        : 1;

    // Gentle slope-out at extreme far edges so terrain blends into grassBase smoothly
    const outerEdgeFade =
      THREE.MathUtils.clamp((14 - Math.abs(lz)) / 3.0, 0, 1) *
      THREE.MathUtils.clamp((worldX + 41.9) / 4.5, 0, 1);

    const y = 0.024 + smoothXT * tailraceMask * outerEdgeFade * Math.max(0, hillHeight - 0.024);
    posAttr.setY(i, y);
  }
  bankGeo.computeVertexNormals();
  disposableGeos.push(bankGeo);

  const riverbankMesh = new THREE.Mesh(bankGeo, materials.grassTerrain);
  riverbankMesh.position.set(-23.4, 0, 0);
  riverbankMesh.receiveShadow = true;
  group.add(riverbankMesh);

  // 2. Stone & Concrete Intake Weir, Training Channel, Trash Rack & Forebay Headwall
  const headwallGeo = new THREE.BoxGeometry(0.55, 2.95, 1.65);
  const wingWallGeo = new THREE.BoxGeometry(0.45, 2.35, 1.35);
  const weirLipGeo = new THREE.BoxGeometry(1.95, 0.24, 1.12);
  const trainingWallGeo = new THREE.BoxGeometry(1.85, 0.56, 0.16);
  const weirAbutmentGeo = new THREE.BoxGeometry(0.68, 0.92, 0.85);
  const weirCrestGeo = new THREE.BoxGeometry(0.52, 0.62, 1.45);
  const gateFrameGeo = new THREE.BoxGeometry(0.08, 0.82, 0.08);
  const gateBeamGeo = new THREE.BoxGeometry(0.1, 0.1, 1.18);
  const wheelGeo = new THREE.TorusGeometry(0.13, 0.022, 8, 18);
  const stemGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.52, 8);
  const trashBarGeo = new THREE.BoxGeometry(0.025, 0.44, 0.022);
  disposableGeos.push(
    headwallGeo,
    wingWallGeo,
    weirLipGeo,
    trainingWallGeo,
    weirAbutmentGeo,
    weirCrestGeo,
    gateFrameGeo,
    gateBeamGeo,
    wheelGeo,
    stemGeo,
    trashBarGeo,
  );

  const headwall = new THREE.Mesh(headwallGeo, materials.concretePlinth);
  headwall.position.set(-5.05, 1.48, 0);
  headwall.castShadow = true;
  headwall.receiveShadow = true;
  group.add(headwall);

  for (const zDir of [-1, 1]) {
    const wing = new THREE.Mesh(wingWallGeo, materials.concretePlinth);
    wing.position.set(-5.45, 1.18, zDir * 1.18);
    wing.rotation.y = zDir * -0.38;
    wing.castShadow = true;
    wing.receiveShadow = true;
    group.add(wing);
  }

  const weirLip = new THREE.Mesh(weirLipGeo, materials.concretePlinth);
  weirLip.position.set(-6.05, 2.74, 0);
  weirLip.receiveShadow = true;
  group.add(weirLip);

  for (const zDir of [-1, 1]) {
    const tWall = new THREE.Mesh(trainingWallGeo, materials.concretePlinth);
    tWall.position.set(-6.05, 3.04, zDir * 0.54);
    tWall.castShadow = true;
    tWall.receiveShadow = true;
    group.add(tWall);

    const stoneAbut = new THREE.Mesh(weirAbutmentGeo, materials.riverRock);
    stoneAbut.position.set(-6.95, 3.12, zDir * 1.05);
    stoneAbut.castShadow = true;
    stoneAbut.receiveShadow = true;
    group.add(stoneAbut);

    const stoneButtress = new THREE.Mesh(weirAbutmentGeo, materials.riverRock);
    stoneButtress.position.set(-7.1, 3.24, zDir * 1.65);
    stoneButtress.scale.set(0.85, 0.85, 0.9);
    stoneButtress.castShadow = true;
    group.add(stoneButtress);
  }

  const weirCrest = new THREE.Mesh(weirCrestGeo, materials.concretePlinth);
  weirCrest.position.set(-7.05, 2.76, 0);
  weirCrest.castShadow = true;
  weirCrest.receiveShadow = true;
  group.add(weirCrest);

  for (const zDir of [-1, 1]) {
    const post = new THREE.Mesh(gateFrameGeo, materials.darkSteelFrame);
    post.position.set(-5.65, 3.42, zDir * 0.52);
    post.castShadow = true;
    group.add(post);
  }
  const topBeam = new THREE.Mesh(gateBeamGeo, materials.darkSteelFrame);
  topBeam.position.set(-5.65, 3.82, 0);
  topBeam.castShadow = true;
  group.add(topBeam);

  const stem = new THREE.Mesh(stemGeo, materials.machinedSteel);
  stem.position.set(-5.65, 3.68, 0);
  group.add(stem);

  const wheel = new THREE.Mesh(wheelGeo, materials.cutawayRimAccent);
  wheel.position.set(-5.65, 3.96, 0);
  wheel.rotation.x = Math.PI / 2;
  group.add(wheel);

  for (let b = -3; b <= 3; b++) {
    const bar = new THREE.Mesh(trashBarGeo, materials.machinedSteel);
    bar.position.set(-5.26, 2.98, b * 0.12);
    bar.rotation.z = -0.35;
    group.add(bar);
  }

  // 3. Rocky Hillside Waterfall + Stepped Cascade feeding into the Mountain Stream & Intake Weir
  const streamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-29.2, 6.85, -0.55),
    new THREE.Vector3(-27.6, 6.65, -0.45),
    new THREE.Vector3(-26.3, 5.15, -0.42),
    new THREE.Vector3(-24.2, 4.35, -0.32),
    new THREE.Vector3(-21.8, 3.85, -0.25),
    new THREE.Vector3(-19.5, 3.36, -0.15),
    new THREE.Vector3(-16.5, 3.14, 0.34),
    new THREE.Vector3(-12.2, 2.98, -0.28),
    new THREE.Vector3(-7.6, 2.88, 0.08),
    new THREE.Vector3(-5.25, 2.86, 0.0),
    new THREE.Vector3(-4.72, 2.82, 0.0),
  ]);

  const streamRibbonGeo = buildRibbonGeometry(streamCurve, 92, 0.5, 7.5);
  disposableGeos.push(streamRibbonGeo);
  const streamWaterMesh = new THREE.Mesh(streamRibbonGeo, materials.waterFlowShader);
  streamWaterMesh.renderOrder = 2;
  group.add(streamWaterMesh);

  // Steep rocky hillside cliff outcrop behind waterfall + cascade step ledges
  const cliffGeo = new THREE.DodecahedronGeometry(2.6, 1);
  const ledgeGeo = new THREE.BoxGeometry(1.1, 0.55, 2.2);
  disposableGeos.push(cliffGeo, ledgeGeo);

  const cliffBlocks: Array<[number, number, number, number, number, number]> = [
    [-29.2, 5.6, -2.0, 1.35, 1.35, 1.0],
    [-29.4, 5.4, 1.1, 1.3, 1.25, 1.0],
    [-28.0, 4.8, -0.45, 0.95, 0.95, 1.05],
    [-31.2, 6.2, -0.5, 1.5, 1.45, 1.3],
  ];
  cliffBlocks.forEach(([cx, cy, cz, sx, sy, sz], i) => {
    const cliff = new THREE.Mesh(cliffGeo, materials.riverRock);
    cliff.position.set(cx, cy, cz);
    cliff.scale.set(sx, sy, sz);
    cliff.rotation.set(i * 0.2, i * 0.6, 0.1);
    cliff.castShadow = true;
    cliff.receiveShadow = true;
    group.add(cliff);
  });

  const cascadeSteps: Array<[number, number, number]> = [
    [-25.4, 4.45, -0.35],
    [-23.1, 3.92, -0.28],
    [-20.7, 3.45, -0.18],
  ];
  cascadeSteps.forEach(([cx, cy, cz], idx) => {
    const ledge = new THREE.Mesh(ledgeGeo, materials.riverRock);
    ledge.position.set(cx, cy, cz);
    ledge.rotation.y = (idx - 1) * 0.12;
    ledge.castShadow = true;
    ledge.receiveShadow = true;
    group.add(ledge);
  });

  // 4. River Boulders lining the Rocky Cascade, Upstream Stream & Extended Tailrace River
  const rockBaseGeo = new THREE.DodecahedronGeometry(0.45, 1);
  disposableGeos.push(rockBaseGeo);

  const rockSpecs: Array<[number, number, number, number, number, number, number]> = [
    [-5.8, 2.95, -0.78, 1.1, 0.75, 0.95, 0.4],
    [-6.5, 2.95, 0.84, 1.25, 0.85, 1.1, 1.1],
    [-7.9, 3.02, -0.82, 0.9, 0.7, 1.0, 2.2],
    [-8.8, 3.06, 0.88, 1.3, 0.95, 1.15, 0.8],
    [-10.4, 3.05, -0.98, 1.35, 0.9, 1.2, 1.7],
    [-11.6, 3.12, 0.72, 1.05, 0.75, 0.95, 2.5],
    [-13.4, 3.18, -1.02, 1.4, 1.05, 1.1, 0.3],
    [-15.2, 3.22, 1.08, 1.25, 0.85, 1.2, 1.9],
    [-17.2, 3.28, -0.58, 1.15, 0.8, 1.0, 0.9],
    [-19.1, 3.42, 0.96, 1.45, 1.0, 1.3, 2.7],
    [-21.2, 3.85, -1.15, 1.55, 1.15, 1.35, 1.2],
    [-22.6, 4.18, 0.95, 1.5, 1.1, 1.25, 2.1],
    [-24.8, 4.65, -1.25, 1.7, 1.3, 1.4, 0.6],
    [-26.2, 5.05, 0.85, 1.65, 1.25, 1.35, 1.8],
    // Rocks along extended downstream tailrace riverbanks reaching front-left terrain edge
    [-5.2, 0.16, 3.7, 0.85, 0.55, 0.75, 0.6],
    [-6.2, 0.16, 3.25, 0.9, 0.58, 0.82, 1.4],
    [-8.6, 0.18, 4.05, 1.05, 0.62, 0.95, 0.9],
    [-9.8, 0.18, 5.85, 1.15, 0.64, 1.0, 1.6],
    [-13.8, 0.18, 4.75, 1.1, 0.6, 0.95, 0.4],
    [-17.5, 0.18, 7.25, 1.25, 0.68, 1.05, 2.2],
    [-23.2, 0.18, 6.65, 1.3, 0.7, 1.1, 1.1],
    [-28.8, 0.18, 9.8, 1.2, 0.65, 1.0, 2.6],
    [-34.6, 0.18, 10.6, 1.35, 0.72, 1.15, 0.7],
    [-38.8, 0.18, 14.3, 1.35, 0.7, 1.1, 1.9],
  ];

  const rockInstanced = new THREE.InstancedMesh(rockBaseGeo, materials.riverRock, rockSpecs.length);
  rockInstanced.castShadow = true;
  rockInstanced.receiveShadow = true;
  rockSpecs.forEach(([rx, ry, rz, sx, sy, sz, rotY], i) => {
    _dummy.position.set(rx, ry, rz);
    _dummy.rotation.set(rotY * 0.3, rotY, rotY * 0.2);
    _dummy.scale.set(sx, sy, sz);
    _dummy.updateMatrix();
    rockInstanced.setMatrixAt(i, _dummy.matrix);
  });
  rockInstanced.instanceMatrix.needsUpdate = true;
  group.add(rockInstanced);

  // Riverbank trees framing the left mountain valley & downstream river
  const trunkGeo = new THREE.CylinderGeometry(0.11, 0.18, 1.7, 10);
  const crownGeo1 = new THREE.DodecahedronGeometry(0.92, 1);
  const crownGeo2 = new THREE.DodecahedronGeometry(0.7, 1);
  disposableGeos.push(trunkGeo, crownGeo1, crownGeo2);

  const leftTreeSpecs: Array<[number, number, number, number]> = [
    [-7.4, 3.35, -3.9, 0.95],
    [-11.2, 3.55, -4.8, 1.15],
    [-14.6, 3.62, -3.4, 1.02],
    [-19.8, 4.15, -4.6, 1.2],
    [-24.2, 4.85, -3.8, 1.1],
    [-12.5, 3.45, 3.1, 0.88],
    [-18.8, 0.04, 9.8, 1.05],
    [-27.4, 0.04, 12.2, 1.12],
  ];
  leftTreeSpecs.forEach(([tx, ty, tz, sc]) => {
    const tree = new THREE.Group();
    tree.position.set(tx, ty, tz);
    tree.scale.setScalar(sc);

    const trunk = new THREE.Mesh(trunkGeo, materials.utilityTimber);
    trunk.position.y = 0.85;
    trunk.castShadow = true;
    tree.add(trunk);

    const c1 = new THREE.Mesh(crownGeo1, materials.treeFoliage);
    c1.position.set(0, 2.05, 0);
    c1.castShadow = true;
    tree.add(c1);

    const c2 = new THREE.Mesh(crownGeo2, materials.treeFoliage);
    c2.position.set(-0.25, 2.7, 0.15);
    c2.castShadow = true;
    tree.add(c2);

    group.add(tree);
  });

  // 5. Concrete Tailrace Canal + Extended Downstream River to Front-Left Terrain Edge (-41.8, 14.5)
  const tailraceCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.0, 0.08, 0.35), // Beneath crossflow runner pit
    new THREE.Vector3(-3.0, 0.075, 1.65), // Exits front concrete sluice
    new THREE.Vector3(-3.6, 0.07, 2.95),
    new THREE.Vector3(-5.6, 0.065, 4.15),
    new THREE.Vector3(-9.5, 0.06, 4.95),
    new THREE.Vector3(-15.5, 0.055, 5.75),
    new THREE.Vector3(-23.5, 0.05, 7.25),
    new THREE.Vector3(-32.8, 0.045, 10.2),
    new THREE.Vector3(-41.8, 0.04, 14.5), // Flows cleanly to front-left corner of terrain
  ]);

  const canalWallCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.0, 0.14, 0.72),
    new THREE.Vector3(-3.0, 0.14, 1.68),
    new THREE.Vector3(-3.6, 0.14, 2.95),
    new THREE.Vector3(-5.6, 0.13, 4.15),
  ]);

  const wallSegs = 40;
  const canalHalfInner = 0.44;
  const wallThick = 0.14;
  const wallH = 0.24;

  const bedPos: number[] = [];
  const bedIdx: number[] = [];
  const wallGeos: Array<{ positions: number[]; indices: number[] }> = [
    { positions: [], indices: [] },
    { positions: [], indices: [] },
  ];

  for (let i = 0; i <= wallSegs; i++) {
    const t = i / wallSegs;
    canalWallCurve.getPointAt(t, _pt);
    canalWallCurve.getTangentAt(t, _tan);
    const sideX = -_tan.z;
    const sideZ = _tan.x;
    const len = Math.hypot(sideX, sideZ) || 1;
    const nx = sideX / len;
    const nz = sideZ / len;

    const outerHalf = canalHalfInner + wallThick;
    bedPos.push(_pt.x - nx * outerHalf, 0.045, _pt.z - nz * outerHalf);
    bedPos.push(_pt.x + nx * outerHalf, 0.045, _pt.z + nz * outerHalf);
    if (i < wallSegs) {
      const b = i * 2;
      bedIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }

    for (let s = 0; s < 2; s++) {
      const sDir = s === 0 ? -1 : 1;
      const inDist = canalHalfInner * sDir;
      const outDist = outerHalf * sDir;
      const wg = wallGeos[s];
      wg.positions.push(_pt.x + nx * inDist, 0.02, _pt.z + nz * inDist);
      wg.positions.push(_pt.x + nx * inDist, wallH, _pt.z + nz * inDist);
      wg.positions.push(_pt.x + nx * outDist, wallH, _pt.z + nz * outDist);
      wg.positions.push(_pt.x + nx * outDist, 0.02, _pt.z + nz * outDist);

      if (i < wallSegs) {
        const b = i * 4;
        const n = (i + 1) * 4;
        wg.indices.push(b + 1, b + 2, n + 1, b + 2, n + 2, n + 1);
        if (sDir < 0) {
          wg.indices.push(b + 0, b + 1, n + 0, b + 1, n + 1, n + 0);
          wg.indices.push(b + 2, b + 3, n + 2, b + 3, n + 3, n + 2);
        } else {
          wg.indices.push(b + 1, b + 0, n + 1, b + 0, n + 0, n + 1);
          wg.indices.push(b + 3, b + 2, n + 3, b + 2, n + 2, n + 3);
        }
      }
    }
  }

  const bedGeo = new THREE.BufferGeometry();
  bedGeo.setAttribute('position', new THREE.Float32BufferAttribute(bedPos, 3));
  bedGeo.setIndex(bedIdx);
  bedGeo.computeVertexNormals();
  disposableGeos.push(bedGeo);
  const bedMesh = new THREE.Mesh(bedGeo, materials.concretePlinth);
  bedMesh.receiveShadow = true;
  group.add(bedMesh);

  wallGeos.forEach((wg) => {
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.Float32BufferAttribute(wg.positions, 3));
    wGeo.setIndex(wg.indices);
    wGeo.computeVertexNormals();
    disposableGeos.push(wGeo);
    const wMesh = new THREE.Mesh(wGeo, materials.concretePlinth);
    wMesh.castShadow = true;
    wMesh.receiveShadow = true;
    group.add(wMesh);
  });

  const tailWaterGeo = buildRibbonGeometry(tailraceCurve, 84, 0.45, 9.0);
  disposableGeos.push(tailWaterGeo);
  const tailWaterMesh = new THREE.Mesh(tailWaterGeo, materials.waterFlowShader);
  tailWaterMesh.renderOrder = 2;
  group.add(tailWaterMesh);

  // 6. Small Wooden Footbridge Crossing the Downstream Tailrace Stream at (-7.3, 0.06, 4.55)
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(-7.3, 0.04, 4.55);
  // Stream flows approximately along (-1, 0, +0.22), so orient bridge perpendicular across Z
  bridgeGroup.rotation.y = 0.22;
  group.add(bridgeGroup);

  const abutmentGeo = new THREE.BoxGeometry(1.18, 0.16, 0.34);
  const stringerGeo = new THREE.BoxGeometry(0.1, 0.11, 2.28);
  const plankGeo = new THREE.BoxGeometry(1.08, 0.055, 0.17);
  const postGeo = new THREE.BoxGeometry(0.085, 0.72, 0.085);
  const railGeo = new THREE.BoxGeometry(0.065, 0.06, 2.24);
  disposableGeos.push(abutmentGeo, stringerGeo, plankGeo, postGeo, railGeo);

  // Stone bank footings at both ends of the footbridge
  for (const bz of [-1.05, 1.05]) {
    const abut = new THREE.Mesh(abutmentGeo, materials.riverRock);
    abut.position.set(0, 0.08, bz);
    abut.castShadow = true;
    abut.receiveShadow = true;
    bridgeGroup.add(abut);
  }

  // Twin heavy timber stringer beams spanning the stream
  for (const sx of [-0.38, 0.38]) {
    const stringer = new THREE.Mesh(stringerGeo, materials.utilityTimber);
    stringer.position.set(sx, 0.23, 0);
    stringer.castShadow = true;
    bridgeGroup.add(stringer);
  }

  // Gently arched timber deck planks (11 planks across 2.2m span)
  const plankCount = 11;
  for (let p = 0; p < plankCount; p++) {
    const zOff = -1.0 + (p / (plankCount - 1)) * 2.0;
    const archY = 0.31 + Math.cos((zOff / 1.05) * (Math.PI * 0.5)) * 0.11;
    const plank = new THREE.Mesh(plankGeo, materials.utilityTimber);
    plank.position.set(0, archY, zOff);
    plank.castShadow = true;
    plank.receiveShadow = true;
    bridgeGroup.add(plank);
  }

  // 4 Timber handrail posts & double side railings
  for (const sx of [-0.49, 0.49]) {
    for (const pz of [-0.95, 0.0, 0.95]) {
      const post = new THREE.Mesh(postGeo, materials.utilityTimber);
      const baseH = pz === 0 ? 0.42 : 0.31;
      post.position.set(sx, baseH + 0.32, pz);
      post.castShadow = true;
      bridgeGroup.add(post);
    }

    for (const ry of [0.72, 0.96]) {
      const rail = new THREE.Mesh(railGeo, materials.utilityTimber);
      rail.position.set(sx, ry, 0);
      rail.castShadow = true;
      bridgeGroup.add(rail);
    }
  }

  // Foam & waterfall splash particles flowing down the cascade, waterfall base & tailrace river
  const foamCount = 128;
  const foamGeo = new THREE.SphereGeometry(0.028, 6, 6);
  disposableGeos.push(foamGeo);
  const foamInstanced = new THREE.InstancedMesh(foamGeo, materials.waterFoam, foamCount);
  foamInstanced.frustumCulled = false;
  foamInstanced.renderOrder = 3;
  group.add(foamInstanced);

  return {
    group,
    update: (elapsed: number, flowNorm: number, rainMix = 0) => {
      const active = flowNorm > 0.02;
      streamWaterMesh.visible = active;
      tailWaterMesh.visible = active;
      foamInstanced.visible = active;

      // Higher river level & stronger white-water intensity during Rainy Season
      const levelLift = rainMix * 0.065;
      streamWaterMesh.position.y = levelLift;
      tailWaterMesh.position.y = levelLift;

      if (active) {
        const speed = 0.13 + flowNorm * 0.25 + rainMix * 0.08;
        for (let i = 0; i < foamCount; i++) {
          if (i < 36) {
            // Plunging waterfall splash spray droplets around cliff drops (-26.0, 4.4..6.0) & (-23.1, 3.9..4.6)
            const dropIdx = i < 22 ? 0 : 1;
            const baseX = dropIdx === 0 ? -25.9 : -23.1;
            const baseY = dropIdx === 0 ? 4.48 : 3.92;
            const baseZ = dropIdx === 0 ? -0.36 : -0.28;
            const phase = (elapsed * (1.8 + (i % 5) * 0.25) + i * 0.37) % 1;
            const spread = (((i * 61) % 100) / 100 - 0.5) * 0.95;
            const arcY = baseY + Math.sin(phase * Math.PI) * (0.48 + flowNorm * 0.45 + rainMix * 0.3);
            _dummy.position.set(
              baseX + phase * 0.65,
              arcY + levelLift,
              baseZ + spread,
            );
            const sp = (0.9 + flowNorm * 0.9 + rainMix * 0.45);
            _dummy.rotation.set(0, phase * 3.1, 0);
            _dummy.scale.set(sp, sp, sp);
          } else {
            const adj = i - 36;
            const isStream = adj < 42;
            const curve = isStream ? streamCurve : tailraceCurve;
            const countInBranch = isStream ? 42 : 50;
            const localIdx = isStream ? adj : adj - 42;
            const t = (localIdx / countInBranch + elapsed * speed) % 1;
            curve.getPointAt(t, _pt);
            curve.getTangentAt(t, _tan);

            const lateral = (((i * 47) % 100) / 100 - 0.5) * (0.52 + rainMix * 0.16);
            _dummy.position.set(
              _pt.x - _tan.z * lateral,
              _pt.y + 0.03 + levelLift,
              _pt.z + _tan.x * lateral,
            );
            const s = (0.76 + flowNorm * 0.85) * (1 + rainMix * 0.35);
            _dummy.rotation.set(0, Math.atan2(_tan.x, _tan.z), 0);
            _dummy.scale.set(s * 0.95, s * 0.48, s * 1.7);
          }
          _dummy.updateMatrix();
          foamInstanced.setMatrixAt(i, _dummy.matrix);
        }
        foamInstanced.instanceMatrix.needsUpdate = true;
      }
    },
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
    },
  };
}
