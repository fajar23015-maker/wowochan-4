import * as THREE from 'three';
import { ProceduralTextures } from './textures';

export interface EngineeringMaterials {
  castIronHousing: THREE.MeshStandardMaterial;
  generatorSlateHousing: THREE.MeshStandardMaterial;
  cutawayRimAccent: THREE.MeshStandardMaterial;
  machinedSteel: THREE.MeshPhysicalMaterial;
  stainlessRunner: THREE.MeshPhysicalMaterial;
  darkSteelFrame: THREE.MeshStandardMaterial;
  copperWinding: THREE.MeshStandardMaterial;
  copperBusbar: THREE.MeshStandardMaterial;
  siliconSteelCore: THREE.MeshStandardMaterial;
  vBelt: THREE.MeshStandardMaterial;
  porcelainInsulator: THREE.MeshPhysicalMaterial;
  cabinetPaint: THREE.MeshStandardMaterial;
  meterPanelFace: THREE.MeshStandardMaterial;
  cutawayGlass: THREE.MeshPhysicalMaterial;
  waterFlowShader: THREE.ShaderMaterial;
  waterFoam: THREE.MeshStandardMaterial;
  goldenEnergyGlow: THREE.MeshBasicMaterial;
  goldenCore: THREE.MeshStandardMaterial;
  magneticFieldLine: THREE.ShaderMaterial;
  floorMaterial: THREE.MeshStandardMaterial;
  concretePlinth: THREE.MeshStandardMaterial;
  contactShadowMat: THREE.MeshBasicMaterial;
  grassTerrain: THREE.MeshStandardMaterial;
  utilityTimber: THREE.MeshStandardMaterial;
  treeFoliage: THREE.MeshStandardMaterial;
  houseWallExterior: THREE.MeshStandardMaterial;
  houseWallInterior: THREE.MeshStandardMaterial;
  houseWoodFloor: THREE.MeshStandardMaterial;
  houseRoofSlate: THREE.MeshStandardMaterial;
  applianceSteel: THREE.MeshStandardMaterial;
  applianceInteriorGlow: THREE.MeshStandardMaterial;
  ceilingBulbGlow: THREE.MeshStandardMaterial;
  tvScreenMat: THREE.MeshStandardMaterial;
  wallWireGlow: THREE.MeshStandardMaterial;
  riverRock: THREE.MeshStandardMaterial;
  houseWindowMat: THREE.MeshStandardMaterial;
  streetLightBulbMat: THREE.MeshStandardMaterial;
  nightLightPoolMat: THREE.MeshBasicMaterial;
  powerhouseGlass: THREE.MeshPhysicalMaterial;
  ballastGlowMat: THREE.MeshStandardMaterial;
  villageWindowMat: THREE.MeshStandardMaterial;
  chainLinkFence: THREE.MeshStandardMaterial;
  hvWarningSign: THREE.MeshStandardMaterial;
  roadAsphalt: THREE.MeshStandardMaterial;
  wetPuddleMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createEngineeringMaterials(
  textures: ProceduralTextures,
  isSoftwareGl: boolean,
): EngineeringMaterials {
  // Varied roughness/metalness across adjacent parts (>= 0.25 delta between matte housings and shiny shafts/copper)
  const castIronHousing = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.72,
    metalness: 0.35,
    bumpMap: textures.brushedBump,
    bumpScale: 0.008,
  });

  const generatorSlateHousing = new THREE.MeshStandardMaterial({
    color: 0x26394d,
    roughness: 0.62,
    metalness: 0.42,
    bumpMap: textures.brushedBump,
    bumpScale: 0.006,
  });

  // Classic technical engineering cutaway section-plane highlight (matte crimson/vermilion)
  const cutawayRimAccent = new THREE.MeshStandardMaterial({
    color: 0xc2410c,
    roughness: 0.55,
    metalness: 0.15,
  });

  const machinedSteel = new THREE.MeshPhysicalMaterial({
    color: 0xd1d9e2,
    roughness: 0.18,
    metalness: 0.94,
    anisotropy: isSoftwareGl ? 0 : 0.7,
    bumpMap: textures.brushedBump,
    bumpScale: 0.004,
  });

  const stainlessRunner = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.92,
    clearcoat: 0.25,
    clearcoatRoughness: 0.2,
  });

  const darkSteelFrame = new THREE.MeshStandardMaterial({
    color: 0x1e2530,
    roughness: 0.68,
    metalness: 0.48,
  });

  const copperWinding = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.copperAlbedo,
    bumpMap: textures.copperBump,
    bumpScale: 0.014,
    roughness: 0.24,
    metalness: 0.88,
  });

  const copperBusbar = new THREE.MeshStandardMaterial({
    color: 0xd97736,
    roughness: 0.22,
    metalness: 0.92,
  });

  const siliconSteelCore = new THREE.MeshStandardMaterial({
    color: 0x525d6c,
    roughness: 0.48,
    metalness: 0.76,
    bumpMap: textures.brushedBump,
    bumpScale: 0.01,
  });

  const vBelt = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.beltAlbedo,
    roughness: 0.84,
    metalness: 0.05,
  });

  const porcelainInsulator = new THREE.MeshPhysicalMaterial({
    color: 0x9a3412,
    roughness: 0.14,
    metalness: 0.05,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
  });

  const cabinetPaint = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.56,
    metalness: 0.22,
  });

  const meterPanelFace = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.meterPanelAlbedo,
    roughness: 0.35,
    metalness: 0.15,
    emissive: 0x1e293b,
    emissiveIntensity: 0.35,
  });

  const cutawayGlass = new THREE.MeshPhysicalMaterial({
    color: 0xcbd5e1,
    roughness: 0.08,
    metalness: 0.0,
    transmission: isSoftwareGl ? 0 : 0.86,
    transparent: true,
    opacity: isSoftwareGl ? 0.28 : 0.95,
    ior: 1.5,
    thickness: 0.15,
    depthWrite: false,
  });

  // Animated water jet & crossflow stream shader
  const waterFlowShader = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSpeed: { value: 1.0 },
      uFlowIntensity: { value: 0.85 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      uniform float uTime;
      uniform float uSpeed;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec3 pos = position;
        float ripple = sin(uv.x * 26.0 - uTime * 9.0 * uSpeed) * 0.012 * uSpeed;
        pos += normal * ripple;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      uniform float uTime;
      uniform float uSpeed;
      uniform float uFlowIntensity;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 flowUv = vec2(vUv.x * 5.0 - uTime * 2.8 * uSpeed, vUv.y * 3.0);
        float streak1 = noise(flowUv * vec2(2.0, 4.0));
        float streak2 = noise(flowUv * vec2(5.0, 8.0) - vec2(uTime * 1.4 * uSpeed, 0.0));
        float foam = smoothstep(0.58, 0.88, streak1 * 0.6 + streak2 * 0.5);

        vec3 deepWater = vec3(0.05, 0.42, 0.68);
        vec3 brightCyan = vec3(0.22, 0.78, 0.96);
        vec3 foamWhite = vec3(0.88, 0.97, 1.0);

        float fresnel = pow(1.0 - abs(vNormal.z), 2.0);
        vec3 col = mix(deepWater, brightCyan, 0.45 + 0.4 * streak1 + 0.25 * fresnel);
        col = mix(col, foamWhite, foam * (0.45 + 0.45 * uFlowIntensity));

        float alpha = clamp((0.52 + 0.32 * foam) * (0.35 + 0.65 * uFlowIntensity), 0.15, 0.88);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const waterFoam = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.25,
    roughness: 0.25,
    metalness: 0.0,
    transparent: true,
    opacity: 0.58,
  });

  const goldenEnergyGlow = new THREE.MeshBasicMaterial({
    color: 0xffd54f,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const goldenCore = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.8,
    roughness: 0.2,
    metalness: 0.1,
  });

  // Subtle magnetic field lines shader inside generator airgap
  const magneticFieldLine = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.85 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uIntensity;
      void main() {
        float wave = 0.5 + 0.5 * sin(vUv.x * 18.0 - uTime * 5.0);
        float edgeFade = sin(vUv.x * 3.14159265);
        vec3 fluxGold = vec3(1.0, 0.84, 0.32);
        vec3 fluxCyan = vec3(0.38, 0.85, 1.0);
        vec3 col = mix(fluxCyan, fluxGold, 0.52 + 0.38 * wave);
        float alpha = edgeFade * (0.38 + 0.52 * wave) * uIntensity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const floorMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.floorAlbedo,
    roughnessMap: textures.floorRoughness,
    roughness: 0.85,
    metalness: 0.1,
  });

  const concretePlinth = new THREE.MeshStandardMaterial({
    color: 0x2c3442,
    roughness: 0.86,
    metalness: 0.08,
  });

  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });

  // Distribution & Residential Cutaway Materials
  const grassTerrain = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.grassAlbedo,
    roughnessMap: textures.grassRoughness,
    roughness: 0.92,
    metalness: 0.0,
  });

  const utilityTimber = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.timberAlbedo,
    roughness: 0.86,
    metalness: 0.04,
  });

  const treeFoliage = new THREE.MeshStandardMaterial({
    color: 0x365936,
    roughness: 0.88,
    metalness: 0.0,
  });

  const houseWallExterior = new THREE.MeshStandardMaterial({
    color: 0xd6d3cd,
    roughness: 0.82,
    metalness: 0.04,
  });

  const houseWallInterior = new THREE.MeshStandardMaterial({
    color: 0xe7e5e0,
    roughness: 0.78,
    metalness: 0.02,
  });

  const houseWoodFloor = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.woodFloorAlbedo,
    roughness: 0.48,
    metalness: 0.04,
  });

  const houseRoofSlate = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.74,
    metalness: 0.16,
  });

  const applianceSteel = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.28,
    metalness: 0.82,
  });

  const applianceInteriorGlow = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfde68a,
    emissiveIntensity: 1.2,
    roughness: 0.3,
    metalness: 0.05,
  });

  const ceilingBulbGlow = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 2.2,
    roughness: 0.2,
    metalness: 0.0,
  });

  const tvScreenMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.tvScreenAlbedo,
    emissive: 0x93c5fd,
    emissiveMap: textures.tvScreenAlbedo,
    emissiveIntensity: 1.35,
    roughness: 0.15,
    metalness: 0.08,
  });

  const wallWireGlow = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
    roughness: 0.25,
    metalness: 0.2,
  });

  const riverRock = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.rockAlbedo,
    roughness: 0.88,
    metalness: 0.05,
  });

  const houseWindowMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.05,
    roughness: 0.14,
    metalness: 0.22,
  });

  const streetLightBulbMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    emissive: 0xfde047,
    emissiveIntensity: 0.0,
    roughness: 0.2,
    metalness: 0.05,
  });

  const nightLightPoolMat = new THREE.MeshBasicMaterial({
    map: textures.lightPoolGlow,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const powerhouseGlass = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: isSoftwareGl ? 0.13 : 0.16,
    reflectivity: 0.65,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const ballastGlowMat = new THREE.MeshStandardMaterial({
    color: 0x52525b,
    emissive: 0xf97316,
    emissiveIntensity: 0.0,
    roughness: 0.38,
    metalness: 0.25,
  });

  const villageWindowMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.08,
    roughness: 0.16,
    metalness: 0.18,
  });

  const chainLinkFence = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    map: textures.chainLinkWire,
    transparent: true,
    alphaTest: 0.2,
    roughness: 0.36,
    metalness: 0.72,
    side: THREE.DoubleSide,
  });

  const hvWarningSign = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.hvSignAlbedo,
    roughness: 0.44,
    metalness: 0.06,
  });

  const roadAsphalt = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.asphaltAlbedo,
    roughness: 0.88,
    metalness: 0.04,
  });

  const wetPuddleMat = new THREE.MeshStandardMaterial({
    color: 0x3b5875,
    roughness: 0.07,
    metalness: 0.58,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });

  const allMaterials = [
    castIronHousing,
    generatorSlateHousing,
    cutawayRimAccent,
    machinedSteel,
    stainlessRunner,
    darkSteelFrame,
    copperWinding,
    copperBusbar,
    siliconSteelCore,
    vBelt,
    porcelainInsulator,
    cabinetPaint,
    meterPanelFace,
    cutawayGlass,
    waterFlowShader,
    waterFoam,
    goldenEnergyGlow,
    goldenCore,
    magneticFieldLine,
    floorMaterial,
    concretePlinth,
    contactShadowMat,
    grassTerrain,
    utilityTimber,
    treeFoliage,
    houseWallExterior,
    houseWallInterior,
    houseWoodFloor,
    houseRoofSlate,
    applianceSteel,
    applianceInteriorGlow,
    ceilingBulbGlow,
    tvScreenMat,
    wallWireGlow,
    riverRock,
    houseWindowMat,
    streetLightBulbMat,
    nightLightPoolMat,
    powerhouseGlass,
    ballastGlowMat,
    villageWindowMat,
    chainLinkFence,
    hvWarningSign,
    roadAsphalt,
    wetPuddleMat,
  ];

  return {
    castIronHousing,
    generatorSlateHousing,
    cutawayRimAccent,
    machinedSteel,
    stainlessRunner,
    darkSteelFrame,
    copperWinding,
    copperBusbar,
    siliconSteelCore,
    vBelt,
    porcelainInsulator,
    cabinetPaint,
    meterPanelFace,
    cutawayGlass,
    waterFlowShader,
    waterFoam,
    goldenEnergyGlow,
    goldenCore,
    magneticFieldLine,
    floorMaterial,
    concretePlinth,
    contactShadowMat,
    grassTerrain,
    utilityTimber,
    treeFoliage,
    houseWallExterior,
    houseWallInterior,
    houseWoodFloor,
    houseRoofSlate,
    applianceSteel,
    applianceInteriorGlow,
    ceilingBulbGlow,
    tvScreenMat,
    wallWireGlow,
    riverRock,
    houseWindowMat,
    streetLightBulbMat,
    nightLightPoolMat,
    powerhouseGlass,
    ballastGlowMat,
    villageWindowMat,
    chainLinkFence,
    hvWarningSign,
    roadAsphalt,
    wetPuddleMat,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
