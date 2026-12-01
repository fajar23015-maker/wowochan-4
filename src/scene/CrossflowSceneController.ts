import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  CAMERA_PRESETS,
  CameraPresetId,
  computeTurbineTelemetry,
  evaluateTrackingShot,
  TURBINE_CONSTANTS,
} from '../simulation/turbinePhysics';
import { createProceduralTextures } from './textures';
import { createEngineeringMaterials } from './materials';
import { buildCrossflowTurbine } from './buildCrossflowTurbine';
import { buildBeltDrive } from './buildBeltDrive';
import { buildGenerator } from './buildGenerator';
import { buildPowerDistribution } from './buildPowerDistribution';
import { buildTransmissionLine } from './buildTransmissionLine';
import { buildResidentialHouse } from './buildResidentialHouse';
import { buildRiverChannel } from './buildRiverChannel';
import { buildPowerhouseBuilding } from './buildPowerhouseBuilding';
import { buildVillageEnvironment } from './buildVillageEnvironment';
import { buildWalkingPeople } from './buildWalkingPeople';
import { buildAtmosphereBackdrop } from './buildAtmosphereBackdrop';
import { buildMarketAndRoad } from './buildMarketAndRoad';
import { HydroAudioEngine } from '../audio/hydroAudioEngine';
import {
  evaluateGuidedTourAtTime,
  GUIDED_TOUR_STAGES,
} from '../simulation/guidedTour';
import {
  ndcToScreenPosition,
  ProjectedLabel,
  SCENE_LABEL_ANCHORS,
} from '../simulation/sceneLabels';
import {
  ApplianceToggles,
  computeEffectiveFlowRate,
  computeGridStability,
} from '../simulation/villageLoad';

export interface SceneConfigState {
  flowRateM3s: number;
  isPlaying: boolean;
  isCutaway: boolean;
  showMagneticAndPulses: boolean;
  showLabels: boolean;
  isNightMode: boolean;
  isRainySeason: boolean;
  appliances: ApplianceToggles;
  guidedTourActive: boolean;
  cameraPreset: CameraPresetId;
  manualOrbit: boolean;
}

export interface SceneControllerCallbacks {
  onUserOrbit: () => void;
  onWebGLUnavailable: () => void;
  onLabelsProject?: (labels: ProjectedLabel[]) => void;
  onGuidedTourStageChange?: (stageIndex: number) => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class CrossflowSceneController {
  private container: HTMLElement;
  private callbacks: SceneControllerCallbacks;
  private state: SceneConfigState;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private controls!: OrbitControls;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;

  private isSoftwareGl = false;
  private disposed = false;
  private frameId = 0;
  private lastTimeMs = 0;
  private simElapsed = 0;
  private trackingPhase = 0.0;
  private tourElapsedSec = 0.0;
  private lastReportedTourStage = -1;
  private rainMix = 0.0;

  private desiredCamPos = new THREE.Vector3();
  private desiredTarget = new THREE.Vector3();
  private labelScratchVec = new THREE.Vector3();
  private engFollowScratch = new THREE.Vector3();

  private disposeCallbacks: Array<() => void> = [];
  private turbineRig!: ReturnType<typeof buildCrossflowTurbine>;
  private beltRig!: ReturnType<typeof buildBeltDrive>;
  private generatorRig!: ReturnType<typeof buildGenerator>;
  private powerRig!: ReturnType<typeof buildPowerDistribution>;
  private transmissionRig!: ReturnType<typeof buildTransmissionLine>;
  private houseRig!: ReturnType<typeof buildResidentialHouse>;
  private riverRig!: ReturnType<typeof buildRiverChannel>;
  private powerhouseRig!: ReturnType<typeof buildPowerhouseBuilding>;
  private villageRig!: ReturnType<typeof buildVillageEnvironment>;
  private marketRig!: ReturnType<typeof buildMarketAndRoad>;
  private peopleRig!: ReturnType<typeof buildWalkingPeople>;
  private atmosphereRig!: ReturnType<typeof buildAtmosphereBackdrop>;
  private audioEngine = new HydroAudioEngine();
  private generatorCoreLight!: THREE.PointLight;
  private hemiLight!: THREE.HemisphereLight;
  private keyLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private softboxLight: THREE.RectAreaLight | null = null;
  private starField!: THREE.Points;

  constructor(
    container: HTMLElement,
    initialState: SceneConfigState,
    callbacks: SceneControllerCallbacks,
  ) {
    this.container = container;
    this.state = { ...initialState };
    this.callbacks = callbacks;

    this.init();
  }

  private init(): void {
    this.isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      this.callbacks.onWebGLUnavailable();
      return;
    }

    this.renderer = renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    renderer.shadowMap.enabled = !this.isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('data-testid', 'crossflow-webgl-canvas');
    this.container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      this.stopLoop();
    };
    const onContextRestored = () => {
      this.startLoop();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);
    this.disposeCallbacks.push(() => {
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
    });

    // Scene & Natural Valley Atmosphere
    const bgHex = 0x9fd0ee;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.0052);
    this.scene = scene;

    // RoomEnvironment reflections for realistic brushed steel, copper, and porcelain
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    this.envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = this.envRenderTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Camera (far = 260 to include full 165m sky dome & distant mountain range)
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 260);
    const initialPose = evaluateTrackingShot(0);
    camera.position.set(...initialPose.position);
    this.camera = camera;

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !this.isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.2;
    controls.maxDistance = 42.0;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(...initialPose.target);
    controls.update();
    this.controls = controls;

    this.desiredCamPos.copy(camera.position);
    this.desiredTarget.copy(controls.target);

    const onControlStart = () => {
      this.state.manualOrbit = true;
      this.callbacks.onUserOrbit();
    };
    controls.addEventListener('start', onControlStart);
    this.disposeCallbacks.push(() => {
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
    });

    // Studio 3-Point Lighting Rig (Warm key + Cool Hemisphere + Rim + Optional RectAreaLight)
    const hemiLight = new THREE.HemisphereLight(0xbcd4f0, 0x1f2633, 0.72);
    scene.add(hemiLight);
    this.hemiLight = hemiLight;

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.3);
    keyLight.position.set(-2.5, 8.5, 6.5);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -6.5;
    keyLight.shadow.camera.right = 6.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);
    this.keyLight = keyLight;

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.05);
    rimLight.position.set(5.5, 5.0, -5.5);
    scene.add(rimLight);
    this.rimLight = rimLight;

    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xfff8ed, 2.2, 7.5, 2.2);
      softbox.position.set(0.5, 4.8, 3.2);
      softbox.lookAt(0.5, 1.3, 0);
      scene.add(softbox);
      this.softboxLight = softbox;
    }

    // Night Mode Starfield Dome
    const starCount = 260;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const sx = (((i * 197) % 1000) / 1000 - 0.5) * 90 + 6;
      const sy = 11 + (((i * 313) % 1000) / 1000) * 18;
      const sz = -28 + (((i * 421) % 1000) / 1000) * 26;
      starPos[i * 3] = sx;
      starPos[i * 3 + 1] = sy;
      starPos[i * 3 + 2] = sz;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xe2e8f0,
      size: 0.14,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const starField = new THREE.Points(starGeo, starMat);
    starField.visible = false;
    scene.add(starField);
    this.starField = starField;
    this.disposeCallbacks.push(() => {
      starGeo.dispose();
      starMat.dispose();
    });

    // Subtle warm golden point light inside the generator core synced to electrical output
    this.generatorCoreLight = new THREE.PointLight(0xffca28, 1.8, 3.8, 2);
    this.generatorCoreLight.position.set(-0.15, 1.45, 0.3);
    scene.add(this.generatorCoreLight);

    // Textures & PBR Materials
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createProceduralTextures(maxAniso);
    const materials = createEngineeringMaterials(textures, this.isSoftwareGl);
    this.disposeCallbacks.push(() => {
      materials.dispose();
      textures.dispose();
    });

    // Natural Grassy Terrain Ground + Bounded Powerhouse Yard Pad
    const floorGeos: THREE.BufferGeometry[] = [];
    const grassBaseGeo = new THREE.PlaneGeometry(96, 68);
    grassBaseGeo.rotateX(-Math.PI / 2);
    floorGeos.push(grassBaseGeo);
    const grassBase = new THREE.Mesh(grassBaseGeo, materials.grassTerrain);
    grassBase.position.set(6, 0, 0);
    grassBase.receiveShadow = true;
    scene.add(grassBase);

    // Compact Concrete Powerhouse Pad strictly beneath Turbine-to-Step-Up-Xfmr yard (x = -4.9 .. 5.05)
    const yardPadGeo = new THREE.PlaneGeometry(10.0, 4.3);
    yardPadGeo.rotateX(-Math.PI / 2);
    floorGeos.push(yardPadGeo);
    const yardPad = new THREE.Mesh(yardPadGeo, materials.floorMaterial);
    yardPad.position.set(0.05, 0.015, 0.15);
    yardPad.receiveShadow = true;
    scene.add(yardPad);

    // Concrete mounting plinth (y = 0 to 0.22) with open front tailrace sluice under crossflow runner
    const plinthLeftGeo = new THREE.BoxGeometry(0.95, 0.22, 2.75);
    const plinthRightGeo = new THREE.BoxGeometry(7.2, 0.22, 2.75);
    const plinthBackStripGeo = new THREE.BoxGeometry(1.45, 0.22, 0.72);
    const plinthPierGeo = new THREE.BoxGeometry(0.28, 0.22, 0.72);
    floorGeos.push(plinthLeftGeo, plinthRightGeo, plinthBackStripGeo, plinthPierGeo);

    const pLeft = new THREE.Mesh(plinthLeftGeo, materials.concretePlinth);
    pLeft.position.set(-4.2, 0.11, 0.05);
    pLeft.receiveShadow = true;
    scene.add(pLeft);

    const pRight = new THREE.Mesh(plinthRightGeo, materials.concretePlinth);
    pRight.position.set(1.32, 0.11, 0.05);
    pRight.receiveShadow = true;
    scene.add(pRight);

    const pBack = new THREE.Mesh(plinthBackStripGeo, materials.concretePlinth);
    pBack.position.set(-3.0, 0.11, -0.96);
    pBack.receiveShadow = true;
    scene.add(pBack);

    // Split front tailrace border into two side piers leaving open sluice mouth for concrete tailrace canal
    for (const pierX of [-3.6, -2.4]) {
      const pier = new THREE.Mesh(plinthPierGeo, materials.concretePlinth);
      pier.position.set(pierX, 0.11, 1.07);
      pier.receiveShadow = true;
      scene.add(pier);
    }

    // Machined steel anchor rails & bolts along plinth
    const railGeo = new THREE.BoxGeometry(8.8, 0.03, 0.12);
    floorGeos.push(railGeo);
    for (const rz of [-0.72, 0.72]) {
      const rail = new THREE.Mesh(railGeo, materials.darkSteelFrame);
      rail.position.set(0.45, 0.235, rz);
      rail.receiveShadow = true;
      scene.add(rail);
    }

    // Soft radial contact shadow discs on floor around plinth & heavy equipment
    const contactGeo = new THREE.PlaneGeometry(3.2, 2.6);
    contactGeo.rotateX(-Math.PI / 2);
    floorGeos.push(contactGeo);
    for (const cx of [-3.0, -0.15, 1.74, 2.66, 3.95]) {
      const cs = new THREE.Mesh(contactGeo, materials.contactShadowMat);
      cs.position.set(cx, 0.02, 0.05);
      scene.add(cs);
    }

    this.disposeCallbacks.push(() => {
      floorGeos.forEach((g) => g.dispose());
    });

    // Assemble Powerhouse, ELC, River Cascade & Footbridge, Village, People & Sky/Mountains
    this.turbineRig = buildCrossflowTurbine(materials);
    this.beltRig = buildBeltDrive(materials);
    this.generatorRig = buildGenerator(materials);
    this.powerRig = buildPowerDistribution(materials);
    this.transmissionRig = buildTransmissionLine(materials);
    this.houseRig = buildResidentialHouse(materials);
    this.riverRig = buildRiverChannel(materials);
    this.powerhouseRig = buildPowerhouseBuilding(materials);
    this.villageRig = buildVillageEnvironment(materials);
    this.marketRig = buildMarketAndRoad(materials);
    this.peopleRig = buildWalkingPeople(materials);
    this.atmosphereRig = buildAtmosphereBackdrop();

    scene.add(this.turbineRig.group);
    scene.add(this.beltRig.group);
    scene.add(this.generatorRig.group);
    scene.add(this.powerRig.group);
    scene.add(this.transmissionRig.group);
    scene.add(this.houseRig.group);
    scene.add(this.riverRig.group);
    scene.add(this.powerhouseRig.group);
    scene.add(this.villageRig.group);
    scene.add(this.marketRig.group);
    scene.add(this.peopleRig.group);
    scene.add(this.atmosphereRig.group);

    this.disposeCallbacks.push(() => {
      this.turbineRig.dispose();
      this.beltRig.dispose();
      this.generatorRig.dispose();
      this.powerRig.dispose();
      this.transmissionRig.dispose();
      this.houseRig.dispose();
      this.riverRig.dispose();
      this.powerhouseRig.dispose();
      this.villageRig.dispose();
      this.marketRig.dispose();
      this.peopleRig.dispose();
      this.atmosphereRig.dispose();
    });

    this.applyCutawayState(this.state.isCutaway);
    this.applyNightMode(this.state.isNightMode);

    // Pre-warm shaders on GPU devices
    if (!this.isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Resize listener
    const onResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    this.disposeCallbacks.push(() => window.removeEventListener('resize', onResize));

    this.lastTimeMs = performance.now();
    this.startLoop();
  }

  public async setAudioEnabled(enabled: boolean): Promise<boolean> {
    return this.audioEngine.setEnabled(enabled);
  }

  public jumpToTourStage(stageIndex: number): void {
    const safeIdx = Math.max(0, Math.min(GUIDED_TOUR_STAGES.length - 1, stageIndex));
    let startSec = 0;
    for (let i = 0; i < safeIdx; i++) {
      startSec += GUIDED_TOUR_STAGES[i].durationSec;
    }
    this.tourElapsedSec = startSec + 0.05;
    this.lastReportedTourStage = safeIdx;
    this.state.manualOrbit = false;
  }

  public updateState(next: Partial<SceneConfigState>): void {
    const prevPreset = this.state.cameraPreset;
    const prevCutaway = this.state.isCutaway;
    const prevNight = this.state.isNightMode;
    const prevTour = this.state.guidedTourActive;
    Object.assign(this.state, next);

    if (next.isCutaway !== undefined && next.isCutaway !== prevCutaway) {
      this.applyCutawayState(next.isCutaway);
    }

    if (next.isNightMode !== undefined && next.isNightMode !== prevNight) {
      this.applyNightMode(next.isNightMode);
    }

    if (next.guidedTourActive && !prevTour) {
      this.tourElapsedSec = 0;
      this.lastReportedTourStage = 0;
      this.state.manualOrbit = false;
    }

    if (next.cameraPreset && next.cameraPreset !== prevPreset) {
      this.state.manualOrbit = false;
    }
  }

  private applyCutawayState(isCutaway: boolean): void {
    this.turbineRig?.setCutaway(isCutaway);
    this.generatorRig?.setCutaway(isCutaway);
  }

  private applyNightMode(isNightMode: boolean): void {
    if (!this.scene) return;
    if (isNightMode) {
      const nightHex = 0x060b16;
      (this.scene.background as THREE.Color).setHex(nightHex);
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.setHex(nightHex);
        this.scene.fog.density = 0.0075;
      }
      this.scene.environmentIntensity = 0.24;
      this.hemiLight.color.setHex(0x283a5e);
      this.hemiLight.groundColor.setHex(0x070a12);
      this.hemiLight.intensity = 0.38;
      this.keyLight.color.setHex(0x6d93d6);
      this.keyLight.intensity = 0.5;
      this.rimLight.color.setHex(0x3b82f6);
      this.rimLight.intensity = 0.42;
      if (this.softboxLight) this.softboxLight.intensity = 0.25;
      this.renderer.toneMappingExposure = 1.05;
      this.starField.visible = true;
    } else {
      const dayHex = 0x9fd0ee;
      (this.scene.background as THREE.Color).setHex(dayHex);
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.setHex(dayHex);
        this.scene.fog.density = 0.0052;
      }
      this.scene.environmentIntensity = 0.96;
      this.hemiLight.color.setHex(0xdbeafe);
      this.hemiLight.groundColor.setHex(0x2d3f2b);
      this.hemiLight.intensity = 0.88;
      this.keyLight.color.setHex(0xfff4e0);
      this.keyLight.intensity = 2.35;
      this.rimLight.color.setHex(0xbae6fd);
      this.rimLight.intensity = 0.95;
      if (this.softboxLight) this.softboxLight.intensity = 2.0;
      this.renderer.toneMappingExposure = 1.08;
      this.starField.visible = false;
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTimeMs) / 1000;
    this.lastTimeMs = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    const targetRain = this.state.isRainySeason ? 1.0 : 0.0;
    this.rainMix += (targetRain - this.rainMix) * (1 - Math.exp(-3.5 * dt));

    // Modulate daytime storm lighting & fog smoothly with rainMix
    if (!this.state.isNightMode) {
      const rMix = this.rainMix;
      const dayBg = new THREE.Color(0x9fd0ee).lerp(new THREE.Color(0x64748b), rMix);
      (this.scene.background as THREE.Color).copy(dayBg);
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.copy(dayBg);
        this.scene.fog.density = 0.0052 + rMix * 0.0055;
      }
      this.keyLight.intensity = 2.35 - rMix * 0.95;
      this.hemiLight.intensity = 0.88 - rMix * 0.18;
    } else if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = 0.0075 + this.rainMix * 0.0045;
    }
    this.starField.visible = this.state.isNightMode && this.rainMix < 0.5;

    const effectiveFlowM3s = computeEffectiveFlowRate(
      this.state.flowRateM3s,
      this.state.isRainySeason,
    );
    const telemetry = computeTurbineTelemetry(effectiveFlowM3s);
    const grid = computeGridStability(telemetry, this.state.appliances);
    const flowNorm = Math.min(1.15, telemetry.flowRateM3s / 1.2);
    const powerNorm = Math.min(
      1.35,
      telemetry.electricalPowerKw /
        computeTurbineTelemetry(TURBINE_CONSTANTS.nominalFlowM3s).electricalPowerKw,
    );

    if (this.state.isPlaying) {
      this.simElapsed += dt;
      // Visual angular speed scaled slightly down from 514 RPM (53.8 rad/s) so blades remain legible without aliasing
      const visualOmegaScale = 0.22;
      const turbOmegaVis = telemetry.turbineOmegaRadS * visualOmegaScale;
      const genOmegaVis = telemetry.generatorOmegaRadS * visualOmegaScale;

      this.turbineRig.update(dt, this.simElapsed, turbOmegaVis, flowNorm);
      this.beltRig.update(dt, turbOmegaVis, genOmegaVis, telemetry.beltSpeedMs * 0.45);
      this.generatorRig.update(
        dt,
        this.simElapsed,
        genOmegaVis,
        Math.min(1, powerNorm),
        this.state.showMagneticAndPulses,
      );

      if (this.state.guidedTourActive && !this.state.manualOrbit) {
        this.tourElapsedSec += dt;
      } else if (this.state.cameraPreset === 'tracking' && !this.state.manualOrbit) {
        this.trackingPhase = (this.trackingPhase + dt * 0.022) % 1;
      }
    }

    this.peopleRig.update({
      elapsed: this.simElapsed,
      isPlaying: this.state.isPlaying,
      isNightMode: this.state.isNightMode,
      isBrownout: grid.isBrownout,
      pumpOn: this.state.appliances.pump && grid.isGridPowered && !grid.isBrownout,
      rainMix: this.rainMix,
    });

    this.riverRig.update(this.simElapsed, flowNorm, this.rainMix);
    this.powerhouseRig.update(Math.min(1, powerNorm), this.state.isNightMode);
    this.powerRig.update(
      this.simElapsed,
      Math.min(1, powerNorm),
      this.state.showMagneticAndPulses,
      grid.ballastLoadNorm,
    );
    this.transmissionRig.update(
      this.simElapsed,
      Math.min(1, powerNorm),
      this.state.showMagneticAndPulses,
      this.state.isNightMode,
      grid.isBrownout,
      grid.lightStabilityFactor,
    );
    this.houseRig.update(
      this.state.isPlaying ? dt : 0,
      this.simElapsed,
      powerNorm,
      this.state.showMagneticAndPulses,
      this.state.isNightMode,
      this.state.appliances,
      grid.isBrownout,
      grid.lightStabilityFactor,
      this.peopleRig.isHouseResidentCooking(),
    );
    this.villageRig.update(
      this.simElapsed,
      powerNorm,
      this.state.showMagneticAndPulses,
      this.state.isNightMode,
      grid.isBrownout,
      grid.lightStabilityFactor,
      this.rainMix,
    );
    this.marketRig.update(
      this.simElapsed,
      this.state.isPlaying,
      powerNorm,
      this.state.isNightMode,
      grid.isBrownout,
      grid.lightStabilityFactor,
      this.rainMix,
    );
    this.atmosphereRig.update(this.simElapsed, this.state.isNightMode, this.rainMix);

    this.audioEngine.update({
      flowNorm,
      turbineRpm: telemetry.turbineRpm,
      generatorRpm: telemetry.generatorRpm,
      electricalPowerKw: telemetry.electricalPowerKw,
      isPlaying: this.state.isPlaying,
      cameraX: this.camera.position.x,
      rainMix: this.rainMix,
    });

    this.generatorCoreLight.intensity =
      this.state.showMagneticAndPulses
        ? (this.state.isNightMode ? 0.65 : 0.35) + Math.min(1, powerNorm) * (this.state.isNightMode ? 3.2 : 2.2)
        : 0.2;

    const camDt = Math.min(Math.max(rawDt, 0.001), 0.25);

    // Damped Camera Transitions (Guided Tour, Tracking Shot, Engineer Follow Cam, or Fixed Preset)
    if (!this.state.manualOrbit) {
      let targetPose: ReturnType<typeof evaluateTrackingShot>;
      let lambda = 5.5;

      if (this.state.guidedTourActive) {
        const tourEval = evaluateGuidedTourAtTime(this.tourElapsedSec);
        if (tourEval.stageIndex !== this.lastReportedTourStage) {
          this.lastReportedTourStage = tourEval.stageIndex;
          this.callbacks.onGuidedTourStageChange?.(tourEval.stageIndex);
        }
        targetPose = tourEval.stage.cameraPose;
        lambda = 4.0;
      } else if (this.state.cameraPreset === 'tracking') {
        targetPose = evaluateTrackingShot(this.trackingPhase);
        lambda = 3.5;
      } else if (this.state.cameraPreset === 'engineer') {
        this.peopleRig.getEngineerWorldPos(this.engFollowScratch);
        targetPose = {
          position: [
            this.engFollowScratch.x + 1.25,
            this.engFollowScratch.y + 2.35,
            this.engFollowScratch.z + 4.4,
          ],
          target: [
            this.engFollowScratch.x,
            this.engFollowScratch.y + 0.85,
            this.engFollowScratch.z,
          ],
        };
        lambda = 4.2;
      } else {
        targetPose = CAMERA_PRESETS[this.state.cameraPreset];
      }

      this.desiredCamPos.set(...targetPose.position);
      this.desiredTarget.set(...targetPose.target);

      const alpha = 1 - Math.exp(-lambda * camDt);
      this.camera.position.lerp(this.desiredCamPos, alpha);
      this.controls.target.lerp(this.desiredTarget, alpha);
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    // Project 3D component label anchors into viewport screen coordinates without triggering React setState
    if (this.state.showLabels && this.callbacks.onLabelsProject) {
      const width = this.container.clientWidth || window.innerWidth;
      const height = this.container.clientHeight || window.innerHeight;
      const projected: ProjectedLabel[] = SCENE_LABEL_ANCHORS.map((anchor) => {
        this.labelScratchVec.set(...anchor.worldPosition).project(this.camera);
        const pos = ndcToScreenPosition(
          this.labelScratchVec.x,
          this.labelScratchVec.y,
          this.labelScratchVec.z,
          width,
          height,
        );
        return {
          id: anchor.id,
          text: anchor.text,
          x: pos.x,
          y: pos.y,
          visible: pos.visible,
        };
      });
      this.callbacks.onLabelsProject(projected);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private startLoop(): void {
    this.stopLoop();
    this.lastTimeMs = performance.now();
    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(this.tick, 16);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private stopLoop(): void {
    if (this.frameId) {
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
      this.frameId = 0;
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.stopLoop();
    this.audioEngine.dispose();
    this.disposeCallbacks.forEach((fn) => fn());
    this.envRenderTarget?.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement.parentNode === this.container) {
        this.container.removeChild(this.renderer.domElement);
      }
    }
  }
}
