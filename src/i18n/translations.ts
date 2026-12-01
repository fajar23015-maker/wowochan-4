export type Language = 'en' | 'id';

export interface AppStrings {
  appTitle: string;
  appSubtitle: string;
  telemetry: {
    turbine: string;
    generator: string;
    frequency: string;
    output: string;
    demand: string;
    elcBallast: string;
    freeOrbit: string;
  };
  brownout: {
    badge: string;
    detail: string;
  };
  dock: {
    showControls: string;
    hideControls: string;
    flowRate: string;
    reset: string;
    hint: string;
    pause: string;
    play: string;
    cutaway: string;
    fluxEnergy: string;
    labels: string;
    nightMode: string;
    rainySeason: string;
    rainBoostTag: string;
    audio: string;
    guidedTour: string;
    chart: string;
    languageToggle: string;
    appliancesLabel: string;
  };
  cameras: Record<
    | 'tracking'
    | 'overview'
    | 'turbine'
    | 'belt'
    | 'generator'
    | 'transformer'
    | 'transmission'
    | 'house'
    | 'market'
    | 'engineer',
    string
  >;
  appliances: {
    lights: string;
    tv: string;
    fridge: string;
    pump: string;
  };
  chart: {
    title: string;
    turbineRpm: string;
    outputKw: string;
    demandKw: string;
    ballastKw: string;
  };
  tour: {
    stagePrefix: string;
    exit: string;
    prevAria: string;
    nextAria: string;
  };
}

export const TRANSLATIONS: Record<Language, AppStrings> = {
  en: {
    appTitle: 'Crossflow Hydro Turbine & Synchronous Generator',
    appSubtitle:
      'Banki-Michell · 2.33:1 Belt · 6-Pole · ELC · 11 kV → 220 V Village',
    telemetry: {
      turbine: 'Turbine',
      generator: 'Gen',
      frequency: 'Freq',
      output: 'Output',
      demand: 'Demand',
      elcBallast: 'ELC',
      freeOrbit: 'Free Orbit',
    },
    brownout: {
      badge: 'LOW FLOW / BROWNOUT',
      detail: 'Output below village demand — frequency dropped below 50 Hz',
    },
    dock: {
      showControls: 'Show Controls',
      hideControls: 'Hide Controls',
      flowRate: 'Water Flow Rate',
      reset: 'Reset',
      hint: 'Drag to orbit · Scroll to zoom · H to hide',
      pause: 'Pause',
      play: 'Play',
      cutaway: 'Cutaway View',
      fluxEnergy: 'Flux & Energy',
      labels: 'Labels',
      nightMode: 'Night Mode',
      rainySeason: 'Rainy Season',
      rainBoostTag: '+Rain',
      audio: 'Audio',
      guidedTour: 'Guided Tour',
      chart: 'Chart',
      languageToggle: 'ID / EN',
      appliancesLabel: 'Appliances',
    },
    cameras: {
      tracking: 'Tracking Shot',
      overview: 'Full Assembly',
      turbine: 'Turbine',
      belt: 'Belt Drive',
      generator: 'Generator',
      transformer: 'Control & Xfmr',
      transmission: 'Transmission',
      house: 'House',
      market: 'Market & Road',
      engineer: 'Engineer Cam',
    },
    appliances: {
      lights: 'Main Lights',
      tv: 'TV',
      fridge: 'Refrigerator',
      pump: 'Water Pump',
    },
    chart: {
      title: 'Live Telemetry History',
      turbineRpm: 'Turbine RPM',
      outputKw: 'Output kW',
      demandKw: 'Demand kW',
      ballastKw: 'ELC Dump kW',
    },
    tour: {
      stagePrefix: 'Stage',
      exit: 'Exit',
      prevAria: 'Previous tour stage',
      nextAria: 'Next tour stage',
    },
  },
  id: {
    appTitle: 'Turbin Air Crossflow & Generator Sinkron',
    appSubtitle:
      'Banki-Michell · Sabuk 2.33:1 · 6-Kutub · ELC · 11 kV → 220 V Desa',
    telemetry: {
      turbine: 'Turbin',
      generator: 'Gen',
      frequency: 'Frek',
      output: 'Daya',
      demand: 'Beban',
      elcBallast: 'ELC',
      freeOrbit: 'Orbit Bebas',
    },
    brownout: {
      badge: 'ALIRAN RENDAH / BROWNOUT',
      detail: 'Daya kurang dari beban desa — frekuensi turun di bawah 50 Hz',
    },
    dock: {
      showControls: 'Tampilkan Kontrol',
      hideControls: 'Sembunyikan Kontrol',
      flowRate: 'Debit Air',
      reset: 'Reset',
      hint: 'Seret untuk putar · Gulir untuk zoom · H sembunyikan',
      pause: 'Jeda',
      play: 'Putar',
      cutaway: 'Tampilan Potong',
      fluxEnergy: 'Fluks & Energi',
      labels: 'Label',
      nightMode: 'Mode Malam',
      rainySeason: 'Musim Hujan',
      rainBoostTag: '+Hujan',
      audio: 'Audio',
      guidedTour: 'Tur Terpandu',
      chart: 'Grafik',
      languageToggle: 'ID / EN',
      appliancesLabel: 'Peralatan',
    },
    cameras: {
      tracking: 'Kamera Ikuti',
      overview: 'Semua Unit',
      turbine: 'Turbin',
      belt: 'Sabuk V-Belt',
      generator: 'Generator',
      transformer: 'Panel & Trafo',
      transmission: 'Transmisi',
      house: 'Rumah & Desa',
      market: 'Pasar & Jalan',
      engineer: 'Kamera Teknisi',
    },
    appliances: {
      lights: 'Lampu Utama',
      tv: 'TV',
      fridge: 'Kulkas',
      pump: 'Pompa Air',
    },
    chart: {
      title: 'Grafik Telemetri Langsung',
      turbineRpm: 'RPM Turbin',
      outputKw: 'Daya Keluar kW',
      demandKw: 'Total Beban kW',
      ballastKw: 'Beban ELC kW',
    },
    tour: {
      stagePrefix: 'Tahap',
      exit: 'Keluar',
      prevAria: 'Tahap tur sebelumnya',
      nextAria: 'Tahap tur berikutnya',
    },
  },
};
