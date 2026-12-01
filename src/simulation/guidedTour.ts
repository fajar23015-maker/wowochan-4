import { CameraPose } from './turbinePhysics';

export type HouseLoadMode = 'normal' | 'peak';

export interface HouseLoadStatus {
  mode: HouseLoadMode;
  label: string;
  demandKw: number;
  activeAppliances: number;
  supplyAdequate: boolean;
}

export interface GuidedTourStage {
  stageNumber: number;
  id: string;
  title: string;
  titleId: string;
  subtitle: string;
  subtitleId: string;
  durationSec: number;
  cameraPose: CameraPose;
}

export const GUIDED_TOUR_STAGES: GuidedTourStage[] = [
  {
    stageNumber: 1,
    id: 'intake-penstock',
    title: 'River Intake & Penstock',
    titleId: 'Bendung Intake & Pipa Pesat',
    subtitle:
      'An upstream stone-and-concrete weir channels mountain cascade water through the trash rack into the inclined penstock pipe, building hydraulic head.',
    subtitleId:
      'Bendung batu dan beton di hulu mengalirkan air jeram pegunungan melalui saringan sampah ke pipa pesat miring untuk menghasilkan tekanan hidrolik.',
    durationSec: 7,
    cameraPose: {
      position: [-7.8, 4.75, 9.2],
      target: [-5.85, 2.35, 0.0],
    },
  },
  {
    stageNumber: 2,
    id: 'crossflow-runner',
    title: 'Two-Stage Crossflow Runner',
    titleId: 'Turbin Crossflow Dua Tahap',
    subtitle:
      'An actuated guide vane directs high-velocity water through the upper blades, across the hollow core, and out the lower blades into the concrete tailrace.',
    subtitleId:
      'Sudu pengarah aktif mengarahkan semburan air berkecepatan tinggi melalui bilah atas, menembus inti berongga, lalu mendorong bilah bawah menuju saluran buang.',
    durationSec: 7,
    cameraPose: {
      position: [-2.85, 2.05, 4.45],
      target: [-3.0, 1.38, 0.05],
    },
  },
  {
    stageNumber: 3,
    id: 'belt-generator',
    title: 'V-Belt, Synchronous Generator & ELC',
    titleId: 'Sabuk V-Belt, Generator Sinkron & ELC',
    subtitle:
      'A 2.33:1 belt drive spins the 6-pole rotor at 1,200 RPM inside copper stator coils while the ELC ballast diverts excess energy to hold 60 Hz.',
    subtitleId:
      'Sabuk penggerak 2.33:1 memutar rotor 6-kutub pada 1.200 RPM di dalam kumparan tembaga, sementara unit ELC menyerap kelebihan daya agar frekuensi tetap stabil.',
    durationSec: 7,
    cameraPose: {
      position: [-0.4, 2.15, 4.6],
      target: [0.2, 1.42, 0.2],
    },
  },
  {
    stageNumber: 4,
    id: 'stepup-transmission',
    title: 'Step-Up Transformer & 11 kV Transmission',
    titleId: 'Trafo Penaik & Transmisi 11 kV',
    subtitle:
      'Power leaves the glass powerhouse to an 11 kV step-up transformer, reducing line current for low-loss overhead transmission across the valley.',
    subtitleId:
      'Energi listrik keluar dari rumah pembangkit menuju trafo penaik 11 kV guna menekan rugi-rugi saluran udara melintasi lembah.',
    durationSec: 7,
    cameraPose: {
      position: [7.6, 3.85, 11.4],
      target: [7.6, 2.45, -0.15],
    },
  },
  {
    stageNumber: 5,
    id: 'stepdown-house',
    title: 'Step-Down 220V Transformer & Village',
    titleId: 'Trafo Penurun 220V & Desa Konsumen',
    subtitle:
      'A pole-mounted transformer steps 11 kV down to 220 V residential service, powering the cutaway consumer house, water pump, and surrounding village homes.',
    subtitleId:
      'Trafo tiang menurunkan tegangan 11 kV menjadi 220 V untuk menerangi rumah contoh, menggerakkan pompa air, serta menerangi perumahan desa di sekitarnya.',
    durationSec: 7,
    cameraPose: {
      position: [19.4, 3.1, 10.8],
      target: [19.8, 1.68, -0.2],
    },
  },
];

export const TOTAL_GUIDED_TOUR_SEC = GUIDED_TOUR_STAGES.reduce(
  (sum, s) => sum + s.durationSec,
  0,
);

export function computeHouseLoadStatus(
  mode: HouseLoadMode,
  availablePowerKw: number,
  distributionVoltageV: number,
): HouseLoadStatus {
  const powered = distributionVoltageV >= 20;
  const voltageFactor = powered
    ? Math.min(1.08, Math.max(0.25, distributionVoltageV / 220))
    : 0;
  const baseDemandKw = mode === 'peak' ? 9.6 : 4.2;
  const demandKw = powered ? baseDemandKw * voltageFactor : 0;

  return {
    mode,
    label: mode === 'peak' ? 'Peak Load' : 'Normal Load',
    demandKw,
    activeAppliances: powered ? (mode === 'peak' ? 8 : 4) : 0,
    supplyAdequate: powered && availablePowerKw >= demandKw,
  };
}

export function evaluateGuidedTourAtTime(tourElapsedSec: number): {
  stageIndex: number;
  stage: GuidedTourStage;
  stageProgress: number;
} {
  const total = TOTAL_GUIDED_TOUR_SEC;
  const wrapped = ((tourElapsedSec % total) + total) % total;
  let acc = 0;

  for (let i = 0; i < GUIDED_TOUR_STAGES.length; i++) {
    const stage = GUIDED_TOUR_STAGES[i];
    if (wrapped < acc + stage.durationSec || i === GUIDED_TOUR_STAGES.length - 1) {
      return {
        stageIndex: i,
        stage,
        stageProgress: Math.min(1, Math.max(0, (wrapped - acc) / stage.durationSec)),
      };
    }
    acc += stage.durationSec;
  }

  return {
    stageIndex: 0,
    stage: GUIDED_TOUR_STAGES[0],
    stageProgress: 0,
  };
}
