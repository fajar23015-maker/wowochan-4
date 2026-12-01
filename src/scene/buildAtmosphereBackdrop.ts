import * as THREE from 'three';

export interface AtmosphereBackdropRig {
  group: THREE.Group;
  update: (elapsed: number, isNightMode: boolean, rainMix?: number) => void;
  dispose: () => void;
}

interface DriftingCloud {
  mesh: THREE.Group;
  baseX: number;
  speed: number;
}

/**
 * Generates a smooth, organically undulating mountain ridge geometry
 * (no sharp flat pyramid cones) for natural distant landscape depth.
 */
function createOrganicRidgeGeometry(seed: number): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1.0, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.54);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ridgeNoise =
      1.0 +
      0.16 * Math.sin(x * 3.1 + seed) * Math.cos(z * 2.7 - seed) +
      0.08 * Math.sin(x * 5.8 - z * 4.2 + seed * 2.0);
    pos.setXYZ(i, x * ridgeNoise, y * (0.95 + 0.12 * Math.cos(x * 2.5 + seed)), z * ridgeNoise);
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildAtmosphereBackdrop(): AtmosphereBackdropRig {
  const group = new THREE.Group();
  group.name = 'MountainsCloudsAndSkyDome';
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  // 1. Dynamic Day/Night Gradient Sky Dome
  const skyGeo = new THREE.SphereGeometry(165, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      uNightMix: { value: 0.0 },
      uRainMix: { value: 0.0 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vWorldDir;
      uniform float uNightMix;
      uniform float uRainMix;
      void main() {
        float h = clamp(vWorldDir.y, 0.0, 1.0);
        vec3 dayHorizon = vec3(0.75, 0.88, 0.97);
        vec3 dayZenith = vec3(0.22, 0.53, 0.84);
        vec3 dayCol = mix(dayHorizon, dayZenith, pow(h, 0.52));

        vec3 rainHorizon = vec3(0.42, 0.49, 0.57);
        vec3 rainZenith = vec3(0.24, 0.30, 0.39);
        vec3 rainDayCol = mix(rainHorizon, rainZenith, pow(h, 0.55));
        dayCol = mix(dayCol, rainDayCol, uRainMix);

        vec3 nightHorizon = vec3(0.045, 0.075, 0.15);
        vec3 nightZenith = vec3(0.015, 0.028, 0.068);
        vec3 nightCol = mix(nightHorizon, nightZenith, pow(h, 0.6));
        nightCol = mix(nightCol, vec3(0.03, 0.045, 0.08), uRainMix * 0.65);

        vec3 col = mix(dayCol, nightCol, uNightMix);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
  disposableGeos.push(skyGeo);
  disposableMats.push(skyMat);

  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.position.set(6, -2, 0);
  group.add(skyDome);

  // 2. Layered Organic Rolling Green Hills & Distant Mountain Ranges
  const nearHillMat = new THREE.MeshStandardMaterial({
    color: 0x3f703d,
    roughness: 0.94,
    metalness: 0.0,
  });
  const midMountainMat = new THREE.MeshStandardMaterial({
    color: 0x2f5d42,
    roughness: 0.96,
    metalness: 0.0,
  });
  const farMountainMat = new THREE.MeshStandardMaterial({
    color: 0x456962,
    roughness: 0.94,
    metalness: 0.0,
  });
  disposableMats.push(nearHillMat, midMountainMat, farMountainMat);

  const ridgeGeoA = createOrganicRidgeGeometry(1.1);
  const ridgeGeoB = createOrganicRidgeGeometry(3.4);
  disposableGeos.push(ridgeGeoA, ridgeGeoB);

  // Rolling green foothills wrapping North, West, and East behind terrain
  const nearHills: Array<[number, number, number, number, number]> = [
    [-38, -22, 16, 6.2, 12],
    [-22, -23, 15, 6.8, 11],
    [-6, -25, 16, 5.4, 12],
    [10, -26, 17, 5.2, 12],
    [25, -24, 16, 6.0, 12],
    [40, -21, 15, 6.6, 11],
    [-46, -6, 14, 6.4, 14],
    [49, -6, 14, 5.8, 14],
  ];

  nearHills.forEach(([hx, hz, rx, ry, rz], idx) => {
    const hill = new THREE.Mesh(idx % 2 === 0 ? ridgeGeoA : ridgeGeoB, nearHillMat);
    hill.position.set(hx, -0.35, hz);
    hill.scale.set(rx, ry, rz);
    hill.rotation.y = idx * 0.55;
    hill.receiveShadow = true;
    group.add(hill);
  });

  // Mid & far mountain ridges creating layered atmospheric depth
  const farMountains: Array<[number, number, number, number, number, boolean]> = [
    [-40, -40, 22, 12.8, 16, true],
    [-20, -44, 24, 14.2, 17, false],
    [0, -46, 25, 13.0, 18, true],
    [20, -44, 24, 14.5, 17, false],
    [40, -40, 22, 12.6, 16, true],
    [-55, -20, 20, 11.2, 18, false],
    [57, -18, 20, 10.8, 18, true],
  ];

  farMountains.forEach(([mx, mz, rx, ry, rz, isMid], idx) => {
    const mtn = new THREE.Mesh(
      idx % 2 === 0 ? ridgeGeoB : ridgeGeoA,
      isMid ? midMountainMat : farMountainMat,
    );
    mtn.position.set(mx, -0.6, mz);
    mtn.scale.set(rx, ry, rz);
    mtn.rotation.y = idx * 0.78;
    group.add(mtn);
  });

  // 3. Soft Drifting Clouds clearly visible across the sky band (y = 10.5 .. 14.5)
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.92,
  });
  disposableMats.push(cloudMat);

  const puffGeo = new THREE.SphereGeometry(1.0, 12, 10);
  disposableGeos.push(puffGeo);

  const cloudSpecs: Array<[number, number, number, number, number]> = [
    [-28, 11.6, -32, 1.35, 0.34],
    [-12, 13.2, -36, 1.55, 0.28],
    [3, 12.1, -30, 1.3, 0.38],
    [17, 13.8, -38, 1.6, 0.25],
    [31, 11.4, -29, 1.32, 0.32],
    [-19, 14.2, -44, 1.75, 0.22],
    [9, 14.5, -45, 1.7, 0.26],
    [39, 12.8, -36, 1.45, 0.3],
  ];

  const clouds: DriftingCloud[] = cloudSpecs.map(([cx, cy, cz, sc, speed]) => {
    const cGroup = new THREE.Group();
    cGroup.position.set(cx, cy, cz);
    cGroup.scale.setScalar(sc);

    const puffs: Array<[number, number, number, number, number, number]> = [
      [0, 0.15, 0, 1.45, 0.85, 1.05],
      [-1.15, -0.1, 0.12, 1.05, 0.68, 0.88],
      [1.15, -0.08, -0.08, 1.12, 0.72, 0.92],
      [0.35, 0.45, -0.1, 0.92, 0.75, 0.85],
    ];
    puffs.forEach(([px, py, pz, sx, sy, sz]) => {
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      puff.position.set(px, py, pz);
      puff.scale.set(sx, sy, sz);
      cGroup.add(puff);
    });

    group.add(cGroup);
    return { mesh: cGroup, baseX: cx, speed };
  });

  // 4. Glowing Moon positioned cleanly inside Night Mode vista (21, 12.8, -46)
  const moonGroup = new THREE.Group();
  moonGroup.position.set(21, 12.8, -46);
  moonGroup.visible = false;
  group.add(moonGroup);

  const moonCoreGeo = new THREE.SphereGeometry(2.05, 24, 18);
  const moonHaloGeo = new THREE.CircleGeometry(4.9, 28);
  const moonCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
  });
  const moonHaloMat = new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposableGeos.push(moonCoreGeo, moonHaloGeo);
  disposableMats.push(moonCoreMat, moonHaloMat);

  moonGroup.add(new THREE.Mesh(moonCoreGeo, moonCoreMat));
  const moonHalo = new THREE.Mesh(moonHaloGeo, moonHaloMat);
  moonHalo.position.z = 0.2;
  moonGroup.add(moonHalo);

  // 5. Dense Animated Falling Rain Streaks across entire valley & village
  const rainCount = 520;
  const rainStreakGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.72, 4);
  const rainStreakMat = new THREE.MeshBasicMaterial({
    color: 0xcbd5e1,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  disposableGeos.push(rainStreakGeo);
  disposableMats.push(rainStreakMat);

  const rainInstanced = new THREE.InstancedMesh(rainStreakGeo, rainStreakMat, rainCount);
  rainInstanced.visible = false;
  rainInstanced.frustumCulled = false;
  rainInstanced.renderOrder = 6;
  group.add(rainInstanced);

  const rainSeeds = new Float32Array(rainCount * 4);
  for (let i = 0; i < rainCount; i++) {
    rainSeeds[i * 4 + 0] = -32 + (((i * 223 + 17) % 1000) / 1000) * 74; // X
    rainSeeds[i * 4 + 1] = (((i * 389 + 53) % 1000) / 1000) * 15; // initial Y
    rainSeeds[i * 4 + 2] = -14 + (((i * 547 + 91) % 1000) / 1000) * 32; // Z
    rainSeeds[i * 4 + 3] = 15.5 + (((i * 131) % 100) / 100) * 6.5; // fall speed
  }
  const _rainDummy = new THREE.Object3D();
  const _dayCloud = new THREE.Color(0xffffff);
  const _stormDayCloud = new THREE.Color(0x64748b);
  const _nightCloud = new THREE.Color(0x334155);
  const _stormNightCloud = new THREE.Color(0x1e293b);

  return {
    group,
    update: (elapsed: number, isNightMode: boolean, rainMix = 0) => {
      skyMat.uniforms.uNightMix.value = isNightMode ? 1.0 : 0.0;
      skyMat.uniforms.uRainMix.value = rainMix;
      moonGroup.visible = isNightMode && rainMix < 0.6;

      if (isNightMode) {
        cloudMat.color.copy(_nightCloud).lerp(_stormNightCloud, rainMix);
        cloudMat.opacity = 0.36 + rainMix * 0.45;
        nearHillMat.color.setHex(0x162921);
        midMountainMat.color.setHex(0x111f26);
        farMountainMat.color.setHex(0x182532);
      } else {
        cloudMat.color.copy(_dayCloud).lerp(_stormDayCloud, rainMix);
        cloudMat.opacity = 0.92 + rainMix * 0.06;
        nearHillMat.color.setHex(0x3f703d).lerp(_stormDayCloud, rainMix * 0.25);
        midMountainMat.color.setHex(0x2f5d42).lerp(_stormDayCloud, rainMix * 0.28);
        farMountainMat.color.setHex(0x456962).lerp(_stormDayCloud, rainMix * 0.32);
      }

      const span = 114;
      const windSpeedBoost = 1.0 + rainMix * 1.4;
      for (const c of clouds) {
        const shifted = ((c.baseX + 52 + elapsed * c.speed * windSpeedBoost) % span) - 52;
        c.mesh.position.x = shifted;
      }

      const showRain = rainMix > 0.02;
      rainInstanced.visible = showRain;
      if (showRain) {
        rainStreakMat.opacity = rainMix * (isNightMode ? 0.38 : 0.54);
        rainStreakMat.color.setHex(isNightMode ? 0x94a3b8 : 0xdbeafe);
        for (let i = 0; i < rainCount; i++) {
          const sx = rainSeeds[i * 4 + 0];
          const sy0 = rainSeeds[i * 4 + 1];
          const sz = rainSeeds[i * 4 + 2];
          const spd = rainSeeds[i * 4 + 3];

          const fallY = 15.0 - ((elapsed * spd + sy0) % 15.0);
          const windDrift = ((elapsed * spd * 0.14 + sy0) % 4.0) - 2.0;
          _rainDummy.position.set(sx - windDrift, fallY, sz);
          _rainDummy.rotation.set(0, 0, -0.14);
          _rainDummy.scale.set(1, 0.8 + rainMix * 0.55, 1);
          _rainDummy.updateMatrix();
          rainInstanced.setMatrixAt(i, _rainDummy.matrix);
        }
        rainInstanced.instanceMatrix.needsUpdate = true;
      }
    },
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}
