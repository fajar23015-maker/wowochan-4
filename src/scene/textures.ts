import * as THREE from 'three';

export interface ProceduralTextures {
  brushedBump: THREE.CanvasTexture;
  floorAlbedo: THREE.CanvasTexture;
  floorRoughness: THREE.CanvasTexture;
  beltAlbedo: THREE.CanvasTexture;
  copperAlbedo: THREE.CanvasTexture;
  copperBump: THREE.CanvasTexture;
  meterPanelAlbedo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  grassAlbedo: THREE.CanvasTexture;
  grassRoughness: THREE.CanvasTexture;
  timberAlbedo: THREE.CanvasTexture;
  woodFloorAlbedo: THREE.CanvasTexture;
  tvScreenAlbedo: THREE.CanvasTexture;
  lightPoolGlow: THREE.CanvasTexture;
  rockAlbedo: THREE.CanvasTexture;
  chainLinkWire: THREE.CanvasTexture;
  hvSignAlbedo: THREE.CanvasTexture;
  asphaltAlbedo: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  const aniso = Math.max(1, maxAnisotropy);

  // 1. Brushed machined steel micro-relief bump map (linear space)
  const brushedCanvas = document.createElement('canvas');
  brushedCanvas.width = 256;
  brushedCanvas.height = 256;
  const bCtx = brushedCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const shade = 110 + ((Math.sin(y * 1.7) * 0.5 + 0.5) * 28) + ((y * 37) % 19);
    bCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    bCtx.fillRect(0, y, 256, 1);
  }
  const brushedBump = new THREE.CanvasTexture(brushedCanvas);
  brushedBump.wrapS = THREE.RepeatWrapping;
  brushedBump.wrapT = THREE.RepeatWrapping;
  brushedBump.repeat.set(3, 3);
  brushedBump.anisotropy = aniso;

  // 2. Industrial studio concrete floor (albedo + roughness)
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 512;
  floorCanvas.height = 512;
  const fCtx = floorCanvas.getContext('2d')!;
  fCtx.fillStyle = '#1d2430';
  fCtx.fillRect(0, 0, 512, 512);
  // Subtle speckled epoxy aggregate
  for (let i = 0; i < 1800; i++) {
    const x = (i * 193) % 512;
    const y = (i * 317) % 512;
    const v = 26 + (i % 14);
    fCtx.fillStyle = `rgb(${v},${v + 5},${v + 12})`;
    fCtx.fillRect(x, y, 2, 2);
  }
  // Architectural grid joints
  fCtx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  fCtx.lineWidth = 2;
  fCtx.strokeRect(1, 1, 510, 510);
  fCtx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
  fCtx.lineWidth = 1;
  for (let g = 128; g < 512; g += 128) {
    fCtx.beginPath();
    fCtx.moveTo(g, 0);
    fCtx.lineTo(g, 512);
    fCtx.moveTo(0, g);
    fCtx.lineTo(512, g);
    fCtx.stroke();
  }
  const floorAlbedo = new THREE.CanvasTexture(floorCanvas);
  floorAlbedo.colorSpace = THREE.SRGBColorSpace;
  floorAlbedo.wrapS = THREE.RepeatWrapping;
  floorAlbedo.wrapT = THREE.RepeatWrapping;
  floorAlbedo.repeat.set(14, 14);
  floorAlbedo.anisotropy = aniso;

  const floorRoughCanvas = document.createElement('canvas');
  floorRoughCanvas.width = 256;
  floorRoughCanvas.height = 256;
  const frCtx = floorRoughCanvas.getContext('2d')!;
  frCtx.fillStyle = '#9a9a9a';
  frCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = (i * 131) % 256;
    const y = (i * 227) % 256;
    const g = 130 + (i % 55);
    frCtx.fillStyle = `rgb(${g},${g},${g})`;
    frCtx.fillRect(x, y, 4, 4);
  }
  const floorRoughness = new THREE.CanvasTexture(floorRoughCanvas);
  floorRoughness.wrapS = THREE.RepeatWrapping;
  floorRoughness.wrapT = THREE.RepeatWrapping;
  floorRoughness.repeat.set(14, 14);
  floorRoughness.anisotropy = aniso;

  // 3. Ribbed V-Belt texture with clear motion markers
  const beltCanvas = document.createElement('canvas');
  beltCanvas.width = 512;
  beltCanvas.height = 128;
  const blCtx = beltCanvas.getContext('2d')!;
  blCtx.fillStyle = '#181a1f';
  blCtx.fillRect(0, 0, 512, 128);
  for (let x = 0; x < 512; x += 32) {
    blCtx.fillStyle = '#262a33';
    blCtx.fillRect(x, 0, 14, 128);
    // Subtle industrial orange/amber alignment tick marks on outer belt spine
    if (x % 128 === 0) {
      blCtx.fillStyle = '#d97706';
      blCtx.fillRect(x + 2, 10, 10, 108);
    }
  }
  // Longitudinal V-ribs
  blCtx.fillStyle = '#0e1014';
  for (let y = 16; y < 128; y += 32) {
    blCtx.fillRect(0, y, 512, 4);
  }
  const beltAlbedo = new THREE.CanvasTexture(beltCanvas);
  beltAlbedo.colorSpace = THREE.SRGBColorSpace;
  beltAlbedo.wrapS = THREE.RepeatWrapping;
  beltAlbedo.wrapT = THREE.RepeatWrapping;
  beltAlbedo.repeat.set(6, 1);
  beltAlbedo.anisotropy = aniso;

  // 4. Wound Copper Coil Wire texture (albedo + bump)
  const copperCanvas = document.createElement('canvas');
  copperCanvas.width = 256;
  copperCanvas.height = 256;
  const cCtx = copperCanvas.getContext('2d')!;
  cCtx.fillStyle = '#c96b30';
  cCtx.fillRect(0, 0, 256, 256);

  const copperBumpCanvas = document.createElement('canvas');
  copperBumpCanvas.width = 256;
  copperBumpCanvas.height = 256;
  const cbCtx = copperBumpCanvas.getContext('2d')!;
  cbCtx.fillStyle = '#808080';
  cbCtx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 8) {
    const grad = cCtx.createLinearGradient(0, y, 0, y + 8);
    grad.addColorStop(0, '#7c3914');
    grad.addColorStop(0.45, '#e88b48');
    grad.addColorStop(0.75, '#d47435');
    grad.addColorStop(1, '#6b2f10');
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, y, 256, 8);

    const bGrad = cbCtx.createLinearGradient(0, y, 0, y + 8);
    bGrad.addColorStop(0, '#303030');
    bGrad.addColorStop(0.5, '#f0f0f0');
    bGrad.addColorStop(1, '#303030');
    cbCtx.fillStyle = bGrad;
    cbCtx.fillRect(0, y, 256, 8);
  }
  const copperAlbedo = new THREE.CanvasTexture(copperCanvas);
  copperAlbedo.colorSpace = THREE.SRGBColorSpace;
  copperAlbedo.wrapS = THREE.RepeatWrapping;
  copperAlbedo.wrapT = THREE.RepeatWrapping;
  copperAlbedo.repeat.set(2, 3);
  copperAlbedo.anisotropy = aniso;

  const copperBump = new THREE.CanvasTexture(copperBumpCanvas);
  copperBump.wrapS = THREE.RepeatWrapping;
  copperBump.wrapT = THREE.RepeatWrapping;
  copperBump.repeat.set(2, 3);
  copperBump.anisotropy = aniso;

  // 5. Control Panel Instrumentation Faceplate Texture
  const meterCanvas = document.createElement('canvas');
  meterCanvas.width = 512;
  meterCanvas.height = 512;
  const mCtx = meterCanvas.getContext('2d')!;
  mCtx.fillStyle = '#1b222c';
  mCtx.fillRect(0, 0, 512, 512);
  mCtx.strokeStyle = '#334155';
  mCtx.lineWidth = 4;
  mCtx.strokeRect(10, 10, 492, 492);

  // Header strip
  mCtx.fillStyle = '#0f172a';
  mCtx.fillRect(24, 24, 464, 52);
  mCtx.fillStyle = '#f8fafc';
  mCtx.font = 'bold 22px sans-serif';
  mCtx.fillText('SYNCHRONOUS GEN CONTROL', 42, 58);

  // Three circular analog/digital gauges
  const gaugeCenters = [108, 256, 404];
  const gaugeLabels = ['FREQ Hz', 'GEN V', 'LOAD kW'];
  gaugeCenters.forEach((cx, idx) => {
    mCtx.fillStyle = '#0b111a';
    mCtx.beginPath();
    mCtx.arc(cx, 168, 58, 0, Math.PI * 2);
    mCtx.fill();
    mCtx.strokeStyle = '#64748b';
    mCtx.lineWidth = 3;
    mCtx.stroke();

    // Amber scale arc
    mCtx.strokeStyle = '#f59e0b';
    mCtx.lineWidth = 5;
    mCtx.beginPath();
    mCtx.arc(cx, 168, 44, Math.PI * 0.8, Math.PI * 1.9);
    mCtx.stroke();

    // Needle
    mCtx.strokeStyle = '#fef08a';
    mCtx.lineWidth = 3;
    mCtx.beginPath();
    mCtx.moveTo(cx, 168);
    mCtx.lineTo(cx + 28, 138);
    mCtx.stroke();

    mCtx.fillStyle = '#cbd5e1';
    mCtx.font = 'bold 16px monospace';
    mCtx.textAlign = 'center';
    mCtx.fillText(gaugeLabels[idx], cx, 252);
  });

  // Breaker & busbar status display block
  mCtx.textAlign = 'left';
  mCtx.fillStyle = '#0f172a';
  mCtx.fillRect(32, 286, 448, 188);
  mCtx.strokeStyle = '#475569';
  mCtx.lineWidth = 2;
  mCtx.strokeRect(32, 286, 448, 188);

  mCtx.fillStyle = '#fbbf24';
  mCtx.font = 'bold 18px monospace';
  mCtx.fillText('BUS A  400V 3-PH  ->  11.0 kV STEP-UP', 52, 326);
  mCtx.fillStyle = '#94a3b8';
  mCtx.font = '15px monospace';
  mCtx.fillText('EXCITER: AUTOMATIC VOLTAGE REG', 52, 362);
  mCtx.fillText('BREAKER: CLOSED / SYNCHRONIZED', 52, 392);

  // Breaker switch bars
  for (let i = 0; i < 3; i++) {
    mCtx.fillStyle = '#b45309';
    mCtx.fillRect(54 + i * 140, 418, 96, 32);
    mCtx.fillStyle = '#fde68a';
    mCtx.fillRect(62 + i * 140, 424, 24, 20);
  }

  const meterPanelAlbedo = new THREE.CanvasTexture(meterCanvas);
  meterPanelAlbedo.colorSpace = THREE.SRGBColorSpace;
  meterPanelAlbedo.anisotropy = aniso;

  // 6. Soft radial contact shadow disc
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const sCtx = shadowCanvas.getContext('2d')!;
  const rad = sCtx.createRadialGradient(128, 128, 10, 128, 128, 124);
  rad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  rad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  rad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  sCtx.fillStyle = rad;
  sCtx.fillRect(0, 0, 256, 256);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);

  // 7. Natural grassy terrain texture (albedo + roughness)
  const grassCanvas = document.createElement('canvas');
  grassCanvas.width = 512;
  grassCanvas.height = 512;
  const gCtx = grassCanvas.getContext('2d')!;
  gCtx.fillStyle = '#2d4a2d';
  gCtx.fillRect(0, 0, 512, 512);
  const grassRoughCanvas = document.createElement('canvas');
  grassRoughCanvas.width = 256;
  grassRoughCanvas.height = 256;
  const grCtx = grassRoughCanvas.getContext('2d')!;
  grCtx.fillStyle = '#d8d8d8';
  grCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 6500; i++) {
    const x = (i * 173 + (i % 13) * 29) % 512;
    const y = (i * 281 + (i % 17) * 19) % 512;
    const r = 34 + (i % 24);
    const g = 66 + (i % 34);
    const b = 34 + (i % 16);
    gCtx.fillStyle = `rgb(${r},${g},${b})`;
    gCtx.fillRect(x, y, 2, 5);
  }
  for (let i = 0; i < 1200; i++) {
    const x = (i * 137) % 256;
    const y = (i * 211) % 256;
    const shade = 195 + (i % 50);
    grCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    grCtx.fillRect(x, y, 3, 3);
  }
  const grassAlbedo = new THREE.CanvasTexture(grassCanvas);
  grassAlbedo.colorSpace = THREE.SRGBColorSpace;
  grassAlbedo.wrapS = THREE.RepeatWrapping;
  grassAlbedo.wrapT = THREE.RepeatWrapping;
  grassAlbedo.repeat.set(8, 12);
  grassAlbedo.anisotropy = aniso;

  const grassRoughness = new THREE.CanvasTexture(grassRoughCanvas);
  grassRoughness.wrapS = THREE.RepeatWrapping;
  grassRoughness.wrapT = THREE.RepeatWrapping;
  grassRoughness.repeat.set(8, 12);
  grassRoughness.anisotropy = aniso;

  // 8. Treated Utility Pole Timber Grain
  const timberCanvas = document.createElement('canvas');
  timberCanvas.width = 256;
  timberCanvas.height = 256;
  const tCtx = timberCanvas.getContext('2d')!;
  tCtx.fillStyle = '#5c4632';
  tCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 4) {
    const tone = 72 + ((x * 29) % 30);
    tCtx.fillStyle = `rgb(${tone + 18}, ${tone}, ${tone - 14})`;
    tCtx.fillRect(x, 0, 3, 256);
  }
  const timberAlbedo = new THREE.CanvasTexture(timberCanvas);
  timberAlbedo.colorSpace = THREE.SRGBColorSpace;
  timberAlbedo.wrapS = THREE.RepeatWrapping;
  timberAlbedo.wrapT = THREE.RepeatWrapping;
  timberAlbedo.repeat.set(2, 4);
  timberAlbedo.anisotropy = aniso;

  // 9. Warm Oak Interior Floor Planks
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 512;
  woodCanvas.height = 512;
  const wCtx = woodCanvas.getContext('2d')!;
  wCtx.fillStyle = '#8b6240';
  wCtx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) {
    const y = row * 32;
    const tone = 118 + ((row * 37) % 30);
    wCtx.fillStyle = `rgb(${tone + 26}, ${tone - 8}, ${tone - 42})`;
    wCtx.fillRect(0, y, 512, 31);
    wCtx.fillStyle = '#4e3422';
    wCtx.fillRect(0, y + 31, 512, 1);
    const jointX = ((row * 163) % 400) + 40;
    wCtx.fillRect(jointX, y, 2, 32);
  }
  const woodFloorAlbedo = new THREE.CanvasTexture(woodCanvas);
  woodFloorAlbedo.colorSpace = THREE.SRGBColorSpace;
  woodFloorAlbedo.wrapS = THREE.RepeatWrapping;
  woodFloorAlbedo.wrapT = THREE.RepeatWrapping;
  woodFloorAlbedo.repeat.set(2, 2);
  woodFloorAlbedo.anisotropy = aniso;

  // 10. Living Room TV Screen Graphic
  const tvCanvas = document.createElement('canvas');
  tvCanvas.width = 256;
  tvCanvas.height = 144;
  const tvCtx = tvCanvas.getContext('2d')!;
  const tvGrad = tvCtx.createLinearGradient(0, 0, 256, 144);
  tvGrad.addColorStop(0, '#1d4ed8');
  tvGrad.addColorStop(0.55, '#0ea5e9');
  tvGrad.addColorStop(1, '#fbbf24');
  tvCtx.fillStyle = tvGrad;
  tvCtx.fillRect(0, 0, 256, 144);
  // Stylized mountain/sun landscape graphic on TV
  tvCtx.fillStyle = '#fde68a';
  tvCtx.beginPath();
  tvCtx.arc(195, 42, 18, 0, Math.PI * 2);
  tvCtx.fill();
  tvCtx.fillStyle = '#0f172a';
  tvCtx.beginPath();
  tvCtx.moveTo(0, 144);
  tvCtx.lineTo(80, 74);
  tvCtx.lineTo(155, 118);
  tvCtx.lineTo(220, 68);
  tvCtx.lineTo(256, 112);
  tvCtx.lineTo(256, 144);
  tvCtx.closePath();
  tvCtx.fill();
  const tvScreenAlbedo = new THREE.CanvasTexture(tvCanvas);
  tvScreenAlbedo.colorSpace = THREE.SRGBColorSpace;
  tvScreenAlbedo.anisotropy = aniso;

  // 11. Soft warm radial ground light pool for night streetlights & exterior windows
  const poolCanvas = document.createElement('canvas');
  poolCanvas.width = 256;
  poolCanvas.height = 256;
  const pCtx = poolCanvas.getContext('2d')!;
  const pGrad = pCtx.createRadialGradient(128, 128, 6, 128, 128, 124);
  pGrad.addColorStop(0, 'rgba(255, 224, 130, 0.95)');
  pGrad.addColorStop(0.42, 'rgba(251, 191, 36, 0.45)');
  pGrad.addColorStop(1, 'rgba(251, 191, 36, 0.0)');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, 256, 256);
  const lightPoolGlow = new THREE.CanvasTexture(poolCanvas);
  lightPoolGlow.colorSpace = THREE.SRGBColorSpace;

  // 12. Granitic / mossy river boulder texture
  const rockCanvas = document.createElement('canvas');
  rockCanvas.width = 256;
  rockCanvas.height = 256;
  const rCtx = rockCanvas.getContext('2d')!;
  rCtx.fillStyle = '#525861';
  rCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const x = (i * 149) % 256;
    const y = (i * 239) % 256;
    const v = 58 + (i % 48);
    rCtx.fillStyle = i % 7 === 0 ? `rgb(${v - 6},${v + 10},${v - 8})` : `rgb(${v},${v + 2},${v + 5})`;
    rCtx.fillRect(x, y, 4, 4);
  }
  const rockAlbedo = new THREE.CanvasTexture(rockCanvas);
  rockAlbedo.colorSpace = THREE.SRGBColorSpace;
  rockAlbedo.wrapS = THREE.RepeatWrapping;
  rockAlbedo.wrapT = THREE.RepeatWrapping;
  rockAlbedo.anisotropy = aniso;

  // 13. Chain-link safety fence diamond wire mesh (transparent RGBA)
  const fenceCanvas = document.createElement('canvas');
  fenceCanvas.width = 128;
  fenceCanvas.height = 128;
  const fnCtx = fenceCanvas.getContext('2d')!;
  fnCtx.clearRect(0, 0, 128, 128);
  fnCtx.strokeStyle = 'rgba(203, 213, 225, 0.92)';
  fnCtx.lineWidth = 4;
  for (let d = -128; d <= 256; d += 32) {
    fnCtx.beginPath();
    fnCtx.moveTo(d, 0);
    fnCtx.lineTo(d + 128, 128);
    fnCtx.stroke();
    fnCtx.beginPath();
    fnCtx.moveTo(d + 128, 0);
    fnCtx.lineTo(d, 128);
    fnCtx.stroke();
  }
  const chainLinkWire = new THREE.CanvasTexture(fenceCanvas);
  chainLinkWire.colorSpace = THREE.SRGBColorSpace;
  chainLinkWire.wrapS = THREE.RepeatWrapping;
  chainLinkWire.wrapT = THREE.RepeatWrapping;
  chainLinkWire.repeat.set(8, 4);
  chainLinkWire.anisotropy = aniso;

  // 14. High-Voltage 11 kV Danger Sign Placard
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 256;
  signCanvas.height = 192;
  const sgCtx = signCanvas.getContext('2d')!;
  sgCtx.fillStyle = '#facc15';
  sgCtx.fillRect(0, 0, 256, 192);
  sgCtx.strokeStyle = '#0f172a';
  sgCtx.lineWidth = 10;
  sgCtx.strokeRect(8, 8, 240, 176);
  // Black header bar
  sgCtx.fillStyle = '#dc2626';
  sgCtx.fillRect(16, 16, 224, 42);
  sgCtx.fillStyle = '#ffffff';
  sgCtx.font = 'bold 24px sans-serif';
  sgCtx.textAlign = 'center';
  sgCtx.fillText('DANGER 11 kV', 128, 45);
  // Warning triangle + lightning bolt
  sgCtx.fillStyle = '#0f172a';
  sgCtx.beginPath();
  sgCtx.moveTo(128, 68);
  sgCtx.lineTo(146, 68);
  sgCtx.lineTo(132, 102);
  sgCtx.lineTo(150, 102);
  sgCtx.lineTo(114, 146);
  sgCtx.lineTo(124, 112);
  sgCtx.lineTo(108, 112);
  sgCtx.closePath();
  sgCtx.fill();
  sgCtx.font = 'bold 20px sans-serif';
  sgCtx.fillText('HIGH VOLTAGE', 128, 172);
  const hvSignAlbedo = new THREE.CanvasTexture(signCanvas);
  hvSignAlbedo.colorSpace = THREE.SRGBColorSpace;
  hvSignAlbedo.anisotropy = aniso;

  // 15. Asphalt Main Road Surface Texture
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512;
  roadCanvas.height = 512;
  const rdCtx = roadCanvas.getContext('2d')!;
  rdCtx.fillStyle = '#2b303a';
  rdCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3600; i++) {
    const rx = (i * 197) % 512;
    const ry = (i * 313) % 512;
    const shade = 34 + (i % 24);
    rdCtx.fillStyle = `rgb(${shade},${shade + 2},${shade + 6})`;
    rdCtx.fillRect(rx, ry, 2, 2);
  }
  const asphaltAlbedo = new THREE.CanvasTexture(roadCanvas);
  asphaltAlbedo.colorSpace = THREE.SRGBColorSpace;
  asphaltAlbedo.wrapS = THREE.RepeatWrapping;
  asphaltAlbedo.wrapT = THREE.RepeatWrapping;
  asphaltAlbedo.repeat.set(16, 2);
  asphaltAlbedo.anisotropy = aniso;

  return {
    brushedBump,
    floorAlbedo,
    floorRoughness,
    beltAlbedo,
    copperAlbedo,
    copperBump,
    meterPanelAlbedo,
    contactShadow,
    grassAlbedo,
    grassRoughness,
    timberAlbedo,
    woodFloorAlbedo,
    tvScreenAlbedo,
    lightPoolGlow,
    rockAlbedo,
    chainLinkWire,
    hvSignAlbedo,
    asphaltAlbedo,
    dispose: () => {
      brushedBump.dispose();
      floorAlbedo.dispose();
      floorRoughness.dispose();
      beltAlbedo.dispose();
      copperAlbedo.dispose();
      copperBump.dispose();
      meterPanelAlbedo.dispose();
      contactShadow.dispose();
      grassAlbedo.dispose();
      grassRoughness.dispose();
      timberAlbedo.dispose();
      woodFloorAlbedo.dispose();
      tvScreenAlbedo.dispose();
      lightPoolGlow.dispose();
      rockAlbedo.dispose();
      chainLinkWire.dispose();
      hvSignAlbedo.dispose();
      asphaltAlbedo.dispose();
    },
  };
}
