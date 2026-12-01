export interface SceneLabelAnchor {
  id: string;
  text: string;
  textId: string;
  worldPosition: [number, number, number];
}

export const SCENE_LABEL_ANCHORS: SceneLabelAnchor[] = [
  {
    id: 'penstock',
    text: 'Penstock Pipe',
    textId: 'Pipa Pesat (Penstock)',
    worldPosition: [-4.65, 3.62, 0.0],
  },
  {
    id: 'runner',
    text: 'Crossflow Runner',
    textId: 'Turbin Crossflow',
    worldPosition: [-3.0, 2.68, 0.0],
  },
  {
    id: 'belt',
    text: 'V-Belt Drive',
    textId: 'Sabuk Penggerak V-Belt',
    worldPosition: [-1.58, 1.96, 0.98],
  },
  {
    id: 'generator',
    text: 'Synchronous Generator',
    textId: 'Generator Sinkron',
    worldPosition: [-0.15, 3.48, 0.0],
  },
  {
    id: 'step-up-xfmr',
    text: 'Step-Up Transformer (11 kV)',
    textId: 'Trafo Penaik Tegangan (11 kV)',
    worldPosition: [3.95, 2.88, 0.05],
  },
  {
    id: 'transmission',
    text: 'Transmission Lines',
    textId: 'Saluran Transmisi (11 kV)',
    worldPosition: [10.7, 4.95, -0.35],
  },
  {
    id: 'step-down-xfmr',
    text: 'Step-Down Transformer (220 V)',
    textId: 'Trafo Penurun Tegangan (220 V)',
    worldPosition: [15.0, 3.65, 0.05],
  },
  {
    id: 'house',
    text: 'Consumer House',
    textId: 'Rumah Konsumen',
    worldPosition: [19.8, 4.35, -0.25],
  },
];

export interface ProjectedLabel {
  id: string;
  text: string;
  x: number;
  y: number;
  visible: boolean;
}

export function ndcToScreenPosition(
  ndcX: number,
  ndcY: number,
  ndcZ: number,
  viewportWidth: number,
  viewportHeight: number,
): { x: number; y: number; visible: boolean } {
  const x = (ndcX * 0.5 + 0.5) * viewportWidth;
  const y = (-ndcY * 0.5 + 0.5) * viewportHeight;
  const inFront = ndcZ >= -1 && ndcZ <= 1;
  const inBounds =
    x >= -90 &&
    x <= viewportWidth + 90 &&
    y >= 56 &&
    y <= viewportHeight - 110;
  return {
    x,
    y,
    visible: inFront && inBounds,
  };
}
