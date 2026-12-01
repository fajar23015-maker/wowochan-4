import * as THREE from 'three';
import { EngineeringMaterials } from './materials';

export interface CharacterUpdateContext {
  elapsed: number;
  isPlaying: boolean;
  isNightMode: boolean;
  isBrownout: boolean;
  pumpOn: boolean;
  rainMix: number;
}

export interface WalkingPeopleRig {
  group: THREE.Group;
  update: (ctx: CharacterUpdateContext) => void;
  getEngineerWorldPos: (out: THREE.Vector3) => THREE.Vector3;
  isHouseResidentCooking: () => boolean;
  dispose: () => void;
}

interface CharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  umbrellaGroup?: THREE.Group;
  ponchoGroup?: THREE.Group;
  clipboardMesh?: THREE.Mesh;
  cupMesh?: THREE.Mesh;
}

function samplePath(
  points: Array<[number, number, number]>,
  t: number,
  outPos: THREE.Vector3,
  outDir: THREE.Vector3,
): void {
  const n = points.length;
  const wrapped = ((t % 1) + 1) % 1;
  const scaled = wrapped * (n - 1);
  const idx = Math.min(n - 2, Math.floor(scaled));
  const localT = scaled - idx;
  const a = points[idx];
  const b = points[idx + 1];

  outPos.set(
    a[0] + (b[0] - a[0]) * localT,
    a[1] + (b[1] - a[1]) * localT,
    a[2] + (b[2] - a[2]) * localT,
  );
  outDir.set(b[0] - a[0], 0, b[2] - a[2]);
  if (outDir.lengthSq() < 1e-6) {
    outDir.set(0, 0, 1);
  } else {
    outDir.normalize();
  }
}

function setWalkPose(rig: CharacterRig, phase: number, amp = 1.0): void {
  const s = Math.sin(phase) * amp;
  rig.bodyGroup.position.y = Math.abs(Math.cos(phase)) * 0.022 * amp;
  rig.leftLegPivot.rotation.x = s * 0.58;
  rig.rightLegPivot.rotation.x = -s * 0.58;
  rig.leftArmPivot.rotation.x = -s * 0.45;
  rig.rightArmPivot.rotation.x = s * 0.45;
  rig.leftArmPivot.rotation.z = 0;
  rig.rightArmPivot.rotation.z = 0;
  rig.headGroup.rotation.y = 0;
}

function setSitPose(rig: CharacterRig, swayPhase: number): void {
  rig.bodyGroup.position.y = -0.18;
  rig.leftLegPivot.rotation.x = -1.42;
  rig.rightLegPivot.rotation.x = -1.42;
  rig.leftArmPivot.rotation.x = -0.32 + Math.sin(swayPhase) * 0.06;
  rig.rightArmPivot.rotation.x = -0.32 - Math.sin(swayPhase) * 0.06;
  rig.leftArmPivot.rotation.z = 0;
  rig.rightArmPivot.rotation.z = 0;
  rig.headGroup.rotation.y = Math.sin(swayPhase * 0.5) * 0.14;
}

const _pos = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _engPos = new THREE.Vector3(1.2, 0.24, 1.9);
const _alertPos = new THREE.Vector3(1.85, 0.24, 0.65);

export function buildWalkingPeople(materials: EngineeringMaterials): WalkingPeopleRig {
  const group = new THREE.Group();
  group.name = 'AnimatedCharacterRoutinesAssembly';
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.72 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.32 });
  const ponchoMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.45,
    metalness: 0.05,
  });
  const engineerVestMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.65 });
  const residentShirtMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.72 });
  const shirtBlueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.74 });
  const shirtGreenMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.74 });
  const shirtRoseMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.74 });
  const shirtAmberMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.74 });
  const shirtVioletMat = new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.74 });
  const pantsDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const hairDarkMat = new THREE.MeshStandardMaterial({ color: 0x271e1a, roughness: 0.85 });
  const clipboardMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const cupMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 });

  disposableMats.push(
    skinMat,
    helmetMat,
    ponchoMat,
    engineerVestMat,
    residentShirtMat,
    shirtBlueMat,
    shirtGreenMat,
    shirtRoseMat,
    shirtAmberMat,
    shirtVioletMat,
    pantsDarkMat,
    hairDarkMat,
    clipboardMat,
    cupMat,
  );

  const shadowGeo = new THREE.PlaneGeometry(0.65, 0.65);
  shadowGeo.rotateX(-Math.PI / 2);
  const legGeo = new THREE.BoxGeometry(0.11, 0.44, 0.12);
  const torsoGeo = new THREE.BoxGeometry(0.28, 0.42, 0.17);
  const armGeo = new THREE.BoxGeometry(0.085, 0.38, 0.095);
  const headGeo = new THREE.SphereGeometry(0.115, 12, 10);
  const helmetCapGeo = new THREE.SphereGeometry(0.132, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const helmetBrimGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.02, 12);
  const hairCapGeo = new THREE.SphereGeometry(0.124, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const ponchoConeGeo = new THREE.CylinderGeometry(0.16, 0.235, 0.44, 12);
  const ponchoYokeGeo = new THREE.SphereGeometry(0.175, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.48);
  const clipGeo = new THREE.BoxGeometry(0.16, 0.22, 0.02);
  const cupGeo = new THREE.CylinderGeometry(0.036, 0.03, 0.09, 10);
  const umbPoleGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.72, 6);
  const umbCanopyGeo = new THREE.ConeGeometry(0.42, 0.18, 12);

  disposableGeos.push(
    shadowGeo,
    legGeo,
    torsoGeo,
    armGeo,
    headGeo,
    helmetCapGeo,
    helmetBrimGeo,
    hairCapGeo,
    ponchoConeGeo,
    ponchoYokeGeo,
    clipGeo,
    cupGeo,
    umbPoleGeo,
    umbCanopyGeo,
  );

  const createCharacter = (opts: {
    shirtMat: THREE.Material;
    hasHardHat?: boolean;
    hasPoncho?: boolean;
    hasClipboard?: boolean;
    hasCup?: boolean;
    umbrellaColor?: number;
  }): CharacterRig => {
    const root = new THREE.Group();
    const contact = new THREE.Mesh(shadowGeo, materials.contactShadowMat);
    contact.position.y = 0.015;
    root.add(contact);

    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const torso = new THREE.Mesh(torsoGeo, opts.shirtMat);
    torso.position.y = 0.66;
    torso.castShadow = true;
    bodyGroup.add(torso);

    const headGroup = new THREE.Group();
    headGroup.position.y = 0.99;
    const head = new THREE.Mesh(headGeo, skinMat);
    head.castShadow = true;
    headGroup.add(head);

    if (opts.hasHardHat) {
      const cap = new THREE.Mesh(helmetCapGeo, helmetMat);
      cap.position.y = 0.02;
      headGroup.add(cap);
      const brim = new THREE.Mesh(helmetBrimGeo, helmetMat);
      brim.position.set(0, 0.02, 0.02);
      headGroup.add(brim);
    } else {
      const hair = new THREE.Mesh(hairCapGeo, hairDarkMat);
      hair.position.set(0, 0.02, -0.01);
      headGroup.add(hair);
    }
    bodyGroup.add(headGroup);

    let ponchoGroup: THREE.Group | undefined;
    if (opts.hasPoncho) {
      ponchoGroup = new THREE.Group();
      ponchoGroup.visible = false;
      const poncho = new THREE.Mesh(ponchoConeGeo, ponchoMat);
      poncho.position.y = 0.67;
      poncho.castShadow = true;
      ponchoGroup.add(poncho);
      const yoke = new THREE.Mesh(ponchoYokeGeo, ponchoMat);
      yoke.position.y = 0.87;
      yoke.scale.set(1.22, 0.45, 0.92);
      ponchoGroup.add(yoke);
      bodyGroup.add(ponchoGroup);
    }

    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.19, 0.84, 0);
    const lArm = new THREE.Mesh(armGeo, opts.shirtMat);
    lArm.position.y = -0.17;
    lArm.castShadow = true;
    leftArmPivot.add(lArm);
    bodyGroup.add(leftArmPivot);

    let clipboardMesh: THREE.Mesh | undefined;
    if (opts.hasClipboard) {
      clipboardMesh = new THREE.Mesh(clipGeo, clipboardMat);
      clipboardMesh.position.set(0, -0.34, 0.08);
      clipboardMesh.rotation.x = Math.PI * 0.45;
      leftArmPivot.add(clipboardMesh);
    }

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.19, 0.84, 0);
    const rArm = new THREE.Mesh(armGeo, opts.shirtMat);
    rArm.position.y = -0.17;
    rArm.castShadow = true;
    rightArmPivot.add(rArm);
    bodyGroup.add(rightArmPivot);

    let cupMesh: THREE.Mesh | undefined;
    if (opts.hasCup) {
      cupMesh = new THREE.Mesh(cupGeo, cupMat);
      cupMesh.position.set(0, -0.34, 0.07);
      cupMesh.visible = false;
      rightArmPivot.add(cupMesh);
    }

    let umbrellaGroup: THREE.Group | undefined;
    if (opts.umbrellaColor !== undefined) {
      umbrellaGroup = new THREE.Group();
      umbrellaGroup.position.set(0, -0.32, 0.08);
      umbrellaGroup.visible = false;
      const umbMat = new THREE.MeshStandardMaterial({
        color: opts.umbrellaColor,
        roughness: 0.6,
        side: THREE.DoubleSide,
      });
      disposableMats.push(umbMat);
      const pole = new THREE.Mesh(umbPoleGeo, materials.darkSteelFrame);
      pole.position.y = 0.35;
      umbrellaGroup.add(pole);
      const canopy = new THREE.Mesh(umbCanopyGeo, umbMat);
      canopy.position.y = 0.72;
      canopy.castShadow = true;
      umbrellaGroup.add(canopy);
      rightArmPivot.add(umbrellaGroup);
    }

    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(-0.075, 0.45, 0);
    const lLeg = new THREE.Mesh(legGeo, pantsDarkMat);
    lLeg.position.y = -0.22;
    lLeg.castShadow = true;
    leftLegPivot.add(lLeg);
    bodyGroup.add(leftLegPivot);

    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(0.075, 0.45, 0);
    const rLeg = new THREE.Mesh(legGeo, pantsDarkMat);
    rLeg.position.y = -0.22;
    rLeg.castShadow = true;
    rightLegPivot.add(rLeg);
    bodyGroup.add(rightLegPivot);

    group.add(root);
    return {
      root,
      bodyGroup,
      headGroup,
      leftArmPivot,
      rightArmPivot,
      leftLegPivot,
      rightLegPivot,
      umbrellaGroup,
      ponchoGroup,
      clipboardMesh,
      cupMesh,
    };
  };

  // 1. Powerhouse & River Engineer
  const engineer = createCharacter({
    shirtMat: engineerVestMat,
    hasHardHat: true,
    hasPoncho: true,
    hasClipboard: true,
  });

  // 2. Cutaway House Resident (indoor-outdoor multi-stage routine)
  const houseResident = createCharacter({
    shirtMat: residentShirtMat,
    hasCup: true,
    umbrellaColor: 0x0ea5e9,
  });

  // 3. Village Social Actors
  const neighborA = createCharacter({ shirtMat: shirtBlueMat, umbrellaColor: 0xef4444 });
  const neighborB = createCharacter({ shirtMat: shirtGreenMat, umbrellaColor: 0x10b981 });
  const bridgeWalker = createCharacter({ shirtMat: shirtAmberMat, umbrellaColor: 0xf59e0b });
  const benchSitter = createCharacter({ shirtMat: shirtVioletMat, umbrellaColor: 0x8b5cf6 });
  const marketBrowser = createCharacter({ shirtMat: shirtRoseMat, umbrellaColor: 0xec4899 });

  let residentCookingNow = true;

  // Waypoint paths
  const engPatrolPath: Array<[number, number, number]> = [
    [-5.8, 0.022, 1.85], // Intake weir inspection
    [-4.3, 0.22, 1.85], // West powerhouse apron
    [-1.6, 0.22, 1.55], // Enter glass powerhouse front
    [-0.1, 0.22, 1.15], // Inspect turbine & belt drive
    [2.35, 0.22, 0.72], // Inspect ELC & control panel
    [2.75, 0.22, 1.68], // Exit powerhouse east front
    [4.05, 0.22, 1.55], // Outside fenced 11 kV step-up transformer yard
    [4.65, 0.022, 2.15], // Perimeter check
    [-1.4, 0.022, 2.25], // Return path along front apron
    [-5.8, 0.022, 1.85],
  ];

  const bridgePath: Array<[number, number, number]> = [
    [-6.6, 0.04, 2.45],
    [-7.1, 0.34, 3.65],
    [-7.3, 0.46, 4.55], // Arch apex over footbridge
    [-7.5, 0.34, 5.45],
    [-8.1, 0.04, 6.65],
    [-7.5, 0.34, 5.45],
    [-7.3, 0.46, 4.55],
    [-7.1, 0.34, 3.65],
    [-6.6, 0.04, 2.45],
  ];

  const updateAll = (ctx: CharacterUpdateContext) => {
    const t = ctx.elapsed;
    const isRainy = ctx.rainMix > 0.22;

    // ---------------------------------------------------------
    // A. POWERHOUSE & RIVER ENGINEER
    // ---------------------------------------------------------
    if (engineer.ponchoGroup) {
      engineer.ponchoGroup.visible = isRainy;
    }

    if (ctx.isBrownout) {
      // Briskly inspect Control Panel & ELC inside powerhouse during brownout
      engineer.root.position.lerp(_alertPos, 0.14);
      engineer.root.rotation.y = Math.PI; // Facing control panel (-Z)
      setWalkPose(engineer, 0, 0);
      engineer.leftArmPivot.rotation.x = -0.95; // Holding clipboard up
      engineer.rightArmPivot.rotation.x = -0.65 + Math.sin(t * 4.5) * 0.25;
      engineer.headGroup.rotation.y = Math.sin(t * 2.4) * 0.22;
    } else {
      const engCycle = (t * 0.036) % 1;
      // Pause briefly at intake weir (0.00..0.09), ELC (0.42..0.52), and fenced transformer (0.64..0.74)
      const inWeirPause = engCycle < 0.09;
      const inElcPause = engCycle >= 0.42 && engCycle < 0.52;
      const inXfmrPause = engCycle >= 0.64 && engCycle < 0.74;

      samplePath(engPatrolPath, engCycle, _pos, _dir);
      engineer.root.position.copy(_pos);

      if (inWeirPause || inElcPause || inXfmrPause) {
        engineer.root.rotation.y = Math.PI; // Face equipment (-Z)
        setWalkPose(engineer, 0, 0);
        engineer.leftArmPivot.rotation.x = -0.88; // Clipboard raised
        engineer.rightArmPivot.rotation.x = -0.42 + Math.sin(t * 3.0) * 0.18;
      } else {
        engineer.root.rotation.y = Math.atan2(_dir.x, _dir.z);
        setWalkPose(engineer, t * 6.5, 1.0);
        engineer.leftArmPivot.rotation.x = -0.75; // Carrying clipboard steady
      }
    }
    _engPos.copy(engineer.root.position);

    // ---------------------------------------------------------
    // B. CUTAWAY HOUSE RESIDENT (Indoor-Outdoor Multi-Stage)
    // ---------------------------------------------------------
    const resCycle = (t * 0.032) % 1;
    residentCookingNow = false;
    if (houseResident.cupMesh) houseResident.cupMesh.visible = false;
    if (houseResident.umbrellaGroup) houseResident.umbrellaGroup.visible = false;

    if (ctx.isBrownout) {
      // Brownout surprise: stand up near living room sofa & look around
      houseResident.root.position.set(18.85, 0.302, -0.05);
      houseResident.root.rotation.y = Math.sin(t * 2.0) * 0.85;
      setWalkPose(houseResident, 0, 0);
      houseResident.leftArmPivot.rotation.x = -0.85 + Math.sin(t * 5.0) * 0.15;
      houseResident.rightArmPivot.rotation.x = -0.85 - Math.sin(t * 5.0) * 0.15;
      houseResident.leftArmPivot.rotation.z = -0.35;
      houseResident.rightArmPivot.rotation.z = 0.35;
      houseResident.headGroup.rotation.y = Math.sin(t * 3.5) * 0.45;
    } else if (resCycle < 0.14) {
      // Stage 1: Walk from front lane through doorway into kitchen stove
      const u = resCycle / 0.14;
      const enterPts: Array<[number, number, number]> = [
        [19.8, 0.026, 3.1],
        [19.8, 0.302, 1.15],
        [20.64, 0.302, -0.68],
      ];
      samplePath(enterPts, u, _pos, _dir);
      houseResident.root.position.copy(_pos);
      houseResident.root.rotation.y = Math.atan2(_dir.x, _dir.z);
      setWalkPose(houseResident, t * 5.6, 1.0);
      if (houseResident.umbrellaGroup && isRainy && _pos.z > 1.6) {
        houseResident.umbrellaGroup.visible = true;
        houseResident.rightArmPivot.rotation.x = -1.35;
      }
    } else if (resCycle < 0.34) {
      // Stage 2: Stand at kitchen stove stirring pot (steam rising!)
      residentCookingNow = true;
      houseResident.root.position.set(20.64, 0.302, -0.78);
      houseResident.root.rotation.y = Math.PI;
      setWalkPose(houseResident, 0, 0);
      houseResident.rightArmPivot.rotation.x = -1.05;
      houseResident.rightArmPivot.rotation.z = Math.sin(t * 4.8) * 0.22;
      houseResident.leftArmPivot.rotation.x = -0.45;
    } else if (resCycle < 0.48) {
      // Stage 3: Step to fridge/counter, pick up cup & drink
      const u = (resCycle - 0.34) / 0.14;
      if (u < 0.3) {
        samplePath(
          [
            [20.64, 0.302, -0.78],
            [21.18, 0.302, -0.76],
          ],
          u / 0.3,
          _pos,
          _dir,
        );
        houseResident.root.position.copy(_pos);
        houseResident.root.rotation.y = Math.atan2(_dir.x, _dir.z);
        setWalkPose(houseResident, t * 5.4, 1.0);
      } else {
        houseResident.root.position.set(21.18, 0.302, -0.76);
        houseResident.root.rotation.y = Math.PI * 0.9;
        setWalkPose(houseResident, 0, 0);
        if (houseResident.cupMesh) houseResident.cupMesh.visible = true;
        const sip = 0.5 + 0.5 * Math.sin((u - 0.3) * Math.PI * 3.0);
        houseResident.rightArmPivot.rotation.x = -0.95 - sip * 0.72;
      }
    } else if (resCycle < 0.74) {
      // Stage 4: Walk to Living Room Sofa & sit watching TV
      const u = (resCycle - 0.48) / 0.26;
      if (u < 0.25) {
        samplePath(
          [
            [21.18, 0.302, -0.76],
            [20.1, 0.302, 0.25],
            [18.85, 0.302, 0.2],
          ],
          u / 0.25,
          _pos,
          _dir,
        );
        houseResident.root.position.copy(_pos);
        houseResident.root.rotation.y = Math.atan2(_dir.x, _dir.z);
        setWalkPose(houseResident, t * 5.6, 1.0);
      } else {
        houseResident.root.position.set(18.85, 0.302, 0.16);
        houseResident.root.rotation.y = Math.PI; // Face TV (-Z)
        setSitPose(houseResident, t * 1.4);
      }
    } else {
      // Stage 5: Walk outdoors to inspect Water Pump (if pumpOn) or stroll front porch
      const u = (resCycle - 0.74) / 0.26;
      if (ctx.pumpOn) {
        if (u < 0.38) {
          samplePath(
            [
              [18.85, 0.302, 0.2],
              [19.8, 0.302, 1.35],
              [21.4, 0.026, 2.2],
              [22.42, 0.022, 2.02],
            ],
            u / 0.38,
            _pos,
            _dir,
          );
          houseResident.root.position.copy(_pos);
          houseResident.root.rotation.y = Math.atan2(_dir.x, _dir.z);
          setWalkPose(houseResident, t * 5.8, 1.0);
        } else if (u < 0.72) {
          houseResident.root.position.set(22.42, 0.022, 2.02);
          houseResident.root.rotation.y = Math.PI * 0.5; // Face Water Pump (+X)
          setWalkPose(houseResident, 0, 0);
          houseResident.rightArmPivot.rotation.x = -0.82 + Math.sin(t * 3.8) * 0.25;
        } else {
          samplePath(
            [
              [22.42, 0.022, 2.02],
              [21.2, 0.026, 2.9],
              [19.8, 0.026, 3.1],
            ],
            (u - 0.72) / 0.28,
            _pos,
            _dir,
          );
          houseResident.root.position.copy(_pos);
          houseResident.root.rotation.y = Math.atan2(_dir.x, _dir.z);
          setWalkPose(houseResident, t * 5.6, 1.0);
        }
        if (houseResident.umbrellaGroup && isRainy && houseResident.root.position.z > 1.55) {
          houseResident.umbrellaGroup.visible = true;
          houseResident.rightArmPivot.rotation.x = -1.35;
        }
      } else {
        samplePath(
          [
            [18.85, 0.302, 0.2],
            [19.8, 0.302, 1.25],
            [19.8, 0.026, 3.1],
          ],
          u,
          _pos,
          _dir,
        );
        houseResident.root.position.copy(_pos);
        houseResident.root.rotation.y = Math.atan2(_dir.x, _dir.z);
        setWalkPose(houseResident, t * 5.4, 1.0);
      }
    }

    // ---------------------------------------------------------
    // C. NEIGHBOR A & NEIGHBOR B (Exit cottages, chat with gestures, visit market)
    // ---------------------------------------------------------
    const chatPhase = (t * 0.038) % 1;
    const isChatting = chatPhase >= 0.32 && chatPhase < 0.56;

    const pathA: Array<[number, number, number]> = ctx.isNightMode
      ? [
          [17.2, 0.026, -3.9],
          [17.2, 0.026, 3.25],
          [19.4, 0.026, 3.25],
          [24.85, 0.026, 3.25],
          [24.85, 0.026, 6.4],
          [28.6, 0.026, 6.4],
          [24.85, 0.026, 6.4],
          [17.2, 0.026, 3.25],
          [17.2, 0.026, -3.9],
        ]
      : [
          [17.2, 0.026, -4.4],
          [17.2, 0.026, 3.25],
          [19.35, 0.026, 3.25],
          [24.85, 0.026, 3.25],
          [27.2, 0.026, 6.3],
          [24.85, 0.026, 3.25],
          [17.2, 0.026, 3.25],
          [17.2, 0.026, -4.4],
        ];

    const pathB: Array<[number, number, number]> = ctx.isNightMode
      ? [
          [25.6, 0.026, 0.1],
          [24.85, 0.026, 3.25],
          [20.25, 0.026, 3.25],
          [24.85, 0.026, 3.25],
          [28.8, 0.026, 6.5],
          [31.4, 0.026, 6.5],
          [24.85, 0.026, 3.25],
          [25.6, 0.026, 0.1],
        ]
      : [
          [25.8, 0.026, 0.1],
          [24.85, 0.026, 3.25],
          [20.25, 0.026, 3.25],
          [24.85, 0.026, -2.5],
          [30.2, 0.026, -3.9],
          [24.85, 0.026, -2.5],
          [25.8, 0.026, 0.1],
        ];

    if (isChatting) {
      neighborA.root.position.set(19.45, 0.026, 3.28);
      neighborA.root.rotation.y = Math.PI * 0.5; // Face +X toward Neighbor B
      setWalkPose(neighborA, 0, 0);
      neighborA.leftArmPivot.rotation.x = -0.55 + Math.sin(t * 4.2) * 0.35;
      neighborA.rightArmPivot.rotation.x = -0.45 + Math.cos(t * 3.8) * 0.3;

      neighborB.root.position.set(20.25, 0.026, 3.28);
      neighborB.root.rotation.y = -Math.PI * 0.5; // Face -X toward Neighbor A
      setWalkPose(neighborB, 0, 0);
      neighborB.leftArmPivot.rotation.x = -0.45 + Math.cos(t * 4.0) * 0.32;
      neighborB.rightArmPivot.rotation.x = -0.55 + Math.sin(t * 4.5) * 0.35;
    } else {
      samplePath(pathA, chatPhase, _pos, _dir);
      neighborA.root.position.copy(_pos);
      neighborA.root.rotation.y = Math.atan2(_dir.x, _dir.z);
      setWalkPose(neighborA, t * 5.6, 1.0);

      samplePath(pathB, chatPhase, _pos, _dir);
      neighborB.root.position.copy(_pos);
      neighborB.root.rotation.y = Math.atan2(_dir.x, _dir.z);
      setWalkPose(neighborB, t * 5.4 + 1.2, 1.0);
    }

    for (const n of [neighborA, neighborB]) {
      const underMarketRoof =
        n.root.position.x > 25.4 && n.root.position.z > 4.6 && n.root.position.z < 8.3;
      if (n.umbrellaGroup) {
        n.umbrellaGroup.visible = isRainy && !underMarketRoof;
        if (n.umbrellaGroup.visible) {
          n.rightArmPivot.rotation.x = -1.35;
        }
      }
    }

    // ---------------------------------------------------------
    // D. FOOTBRIDGE WALKER (Crosses Wooden Footbridge at x = -7.3)
    // ---------------------------------------------------------
    const brPhase = (t * 0.055) % 1;
    samplePath(bridgePath, brPhase, _pos, _dir);
    bridgeWalker.root.position.copy(_pos);
    bridgeWalker.root.rotation.y = Math.atan2(_dir.x, _dir.z);
    setWalkPose(bridgeWalker, t * 5.4, 1.0);
    if (bridgeWalker.umbrellaGroup) {
      bridgeWalker.umbrellaGroup.visible = isRainy;
      if (isRainy) bridgeWalker.rightArmPivot.rotation.x = -1.35;
    }

    // ---------------------------------------------------------
    // E. VILLAGE BENCH SITTER (at x = 23.6, z = 2.55)
    // ---------------------------------------------------------
    benchSitter.root.position.set(23.6, 0.022, 2.58);
    benchSitter.root.rotation.y = 0; // Facing south (+Z)
    setSitPose(benchSitter, t * 1.1);
    if (benchSitter.umbrellaGroup) {
      benchSitter.umbrellaGroup.visible = isRainy;
      if (isRainy) benchSitter.rightArmPivot.rotation.x = -1.42;
    }

    // ---------------------------------------------------------
    // F. PASAR DESA MARKET BROWSER (shelters under canopies in rain!)
    // ---------------------------------------------------------
    const mktCycle = (t * 0.048) % 1;
    const marketPath: Array<[number, number, number]> = isRainy
      ? [
          [26.7, 0.026, 5.9],
          [30.7, 0.026, 5.9],
          [30.9, 0.026, 7.0],
          [26.9, 0.026, 7.0],
          [26.7, 0.026, 5.9],
        ]
      : [
          [26.2, 0.026, 6.45],
          [28.9, 0.026, 6.2],
          [31.4, 0.026, 6.45],
          [29.1, 0.026, 6.75],
          [26.2, 0.026, 6.45],
        ];
    samplePath(marketPath, mktCycle, _pos, _dir);
    marketBrowser.root.position.copy(_pos);
    marketBrowser.root.rotation.y = Math.atan2(_dir.x, _dir.z);
    setWalkPose(marketBrowser, t * 4.9, 0.9);
    if (marketBrowser.umbrellaGroup) {
      marketBrowser.umbrellaGroup.visible = false; // Safely sheltered inside Pasar Desa canopies
    }
  };

  // Initialize starting poses
  updateAll({
    elapsed: 0,
    isPlaying: true,
    isNightMode: false,
    isBrownout: false,
    pumpOn: true,
    rainMix: 0,
  });

  return {
    group,
    update: (ctx: CharacterUpdateContext) => {
      updateAll(ctx);
    },
    getEngineerWorldPos: (out: THREE.Vector3) => out.copy(_engPos),
    isHouseResidentCooking: () => residentCookingNow,
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}
