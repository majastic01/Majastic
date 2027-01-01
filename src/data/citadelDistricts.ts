import type { Locale } from '@i18n/config';

export type DistrictId =
  | 'about'
  | 'contact'
  | 'services'
  | 'games'
  | 'workflow'
  | 'activities'
  | 'team'
  | 'chronicle'
  | 'partners'
  | 'web-portal'
  | 'harbor';

export interface CitadelDistrict {
  id: DistrictId;
  index: string;
  /** Primary Blender GLB node name used to compute live bounding box & pin anchor */
  meshName: string;
  /** Optional list of additional GLB meshes belonging to this district (for cluster bounds & hover) */
  clusterMeshes?: string[];
  /** If true, clicking from overview first zooms into this precinct and reveals sub-pins */
  isPrecinct?: boolean;
  name: Record<Locale, string>;
  shortName: Record<Locale, string>;
  subtitle: Record<Locale, string>;
  accent: string;
  /** Camera offset [dx, dy, dz] in Three.js Y-up space relative to district center */
  cameraOffset: [number, number, number];
  /** Offset added to target Y relative to district center Y */
  lookAtYOffset: number;
  /** Extra pin height above bounding box top */
  pinYOffset: number;
  /** Optional world-space [dx, dy, dz] nudge for clean non-overlapping aerial pin framing */
  pinAnchorOffset?: [number, number, number];
  /** Shift look target laterally along camera right vector when drawer is open */
  drawerShiftRight?: number;
}

export interface CitadelSubTarget {
  id: string;
  parentDistrict: 'activities' | 'team';
  meshName: string;
  label: Record<Locale, string>;
  subtitle: Record<Locale, string>;
  accent: string;
  /** Blade index inside SelectedActivities (for activities sub-targets) */
  activityBladeIndex?: number;
  /** Team member hash ID inside TeamStrip (for team pavilion sub-targets) */
  memberHashId?: string;
  /** Team division filter ('web' | 'game') */
  teamDivision?: 'web' | 'game';
  cameraOffset: [number, number, number];
}

export const CITADEL_DISTRICTS: CitadelDistrict[] = [
  {
    id: 'about',
    index: '01',
    meshName: 'MONUMENT_Keraton_Induk',
    clusterMeshes: ['MONUMENT_Keraton_Induk', 'ANIM_Majastic_Logo3D'],
    name: { id: 'Keraton Induk Majastic', en: 'Majastic Royal Keraton' },
    shortName: { id: 'Keraton', en: 'Keraton' },
    subtitle: { id: 'Tentang & Tri-Logo Studio', en: 'About & Tri-Logo Seal' },
    accent: '#e6c989',
    cameraOffset: [-24, 15, -34],
    lookAtYOffset: 3.5,
    pinYOffset: 1.8,
    pinAnchorOffset: [0, 0.2, 0],
    drawerShiftRight: 12.5,
  },
  {
    id: 'contact',
    index: '02',
    meshName: 'MONUMENT_Oracle_AI',
    name: { id: 'Altar Oracle AI', en: 'Arcane Oracle Altar' },
    shortName: { id: 'Oracle AI', en: 'Oracle AI' },
    subtitle: { id: 'Pusat Cermin • AI & Kontak', en: 'Mirror Pool • AI & Contact' },
    accent: '#5ce9f7',
    cameraOffset: [-15, 11, -18],
    lookAtYOffset: 1.0,
    pinYOffset: 2.2,
    pinAnchorOffset: [0, 0.4, 0],
    drawerShiftRight: 7.5,
  },
  {
    id: 'services',
    index: '03',
    meshName: 'MONUMENT_Stoa_Web',
    name: { id: 'Stoa Majastic Web', en: 'Majastic Web Stoa' },
    shortName: { id: 'Web', en: 'Web' },
    subtitle: { id: 'Divisi Web & Layanan', en: 'Web Division & Services' },
    accent: '#5cb4ff',
    cameraOffset: [-15, 10, -16],
    lookAtYOffset: 1.0,
    pinYOffset: 0.1,
    pinAnchorOffset: [-9.8, -3.4, 3.0],
    drawerShiftRight: 8.2,
  },
  {
    id: 'games',
    index: '04',
    meshName: 'MONUMENT_Benteng_Games',
    name: { id: 'Benteng Majastic Games', en: 'Majastic Games Keep' },
    shortName: { id: 'Games', en: 'Games' },
    subtitle: { id: 'IP Internal & Filosofi Game', en: 'Internal IP & Game Craft' },
    accent: '#ef6b6b',
    cameraOffset: [-18, 12, -20],
    lookAtYOffset: 1.2,
    pinYOffset: 1.6,
    pinAnchorOffset: [-2.8, 0.2, 0.8],
    drawerShiftRight: 8.5,
  },
  {
    id: 'activities',
    index: '05',
    meshName: 'MONUMENT_Agora_Kegiatan',
    clusterMeshes: [
      'PROJ_Kalawarsa_Shrine',
      'PROJ_EPKL',
      'PROJ_Ekskul_Tholos',
      'PROJ_Sentry_Spire',
    ],
    isPrecinct: true,
    name: { id: 'Agora Kegiatan', en: 'Activities Agora' },
    shortName: { id: 'Kegiatan', en: 'Activities' },
    subtitle: { id: '4 Monumen Karya & Riset', en: '4 Project & Research Monuments' },
    accent: '#6ee7b7',
    cameraOffset: [44, 22, 2],
    lookAtYOffset: 1.0,
    pinYOffset: 2.2,
    pinAnchorOffset: [2.2, 1.6, 0],
    drawerShiftRight: 10.0,
  },
  {
    id: 'workflow',
    index: '06',
    meshName: 'Portal_Arrival_North',
    name: { id: 'Gerbang Prinsip & Standar', en: 'Gateway of Standards' },
    shortName: { id: 'Prinsip', en: 'Standards' },
    subtitle: { id: 'Cara Kerja & Standar Studio', en: 'Workflow & Craft Standards' },
    accent: '#f4f1ea',
    cameraOffset: [-14, 9.5, -18],
    lookAtYOffset: 1.2,
    pinYOffset: 1.4,
    pinAnchorOffset: [0, 0.2, 2.5],
    drawerShiftRight: 7.5,
  },
  {
    id: 'team',
    index: '07',
    meshName: 'MONUMENT_Team_Web',
    clusterMeshes: ['MONUMENT_Team_Web', 'MONUMENT_Team_Game'],
    isPrecinct: true,
    name: { id: 'Serambi Warga Majastic', en: 'Citizens Village' },
    shortName: { id: 'Tim', en: 'Team' },
    subtitle: { id: '3 Vila Web • 8 Hunian Game', en: '3 Web Villas • 8 Game Homes' },
    accent: '#bfcdff',
    cameraOffset: [-20, 26, -48],
    lookAtYOffset: 1.0,
    pinYOffset: 2.2,
    pinAnchorOffset: [0, 1.0, 0],
    drawerShiftRight: 10.0,
  },
  {
    id: 'chronicle',
    index: '08',
    meshName: 'MONUMENT_Kronik_Tower',
    name: { id: 'Menara Kronik & Devlog', en: 'Chronicle & Devlog Spire' },
    shortName: { id: 'Kronik', en: 'Journal' },
    subtitle: { id: 'Lini Masa & Catatan Studio', en: 'Studio Timeline & Devlog' },
    accent: '#f0b86e',
    cameraOffset: [22, 14, -22],
    lookAtYOffset: 2.8,
    pinYOffset: 2.0,
    pinAnchorOffset: [1.5, 0.4, 0],
    drawerShiftRight: 9.0,
  },
  {
    id: 'partners',
    index: '09',
    meshName: 'MONUMENT_Balai_Kemitraan',
    name: { id: 'Balai Kemitraan & Komunitas', en: 'Partners & Community Hall' },
    shortName: { id: 'Mitra', en: 'Partners' },
    subtitle: { id: 'SMKN 1 Majalengka • Kolaborasi', en: 'SMKN 1 Majalengka • Network' },
    accent: '#6ee7b7',
    cameraOffset: [18, 12, -20],
    lookAtYOffset: 1.4,
    pinYOffset: 1.6,
    pinAnchorOffset: [0, 0.6, 0],
    drawerShiftRight: 8.5,
  },
  {
    id: 'web-portal',
    index: '10',
    meshName: 'MONUMENT_Portal_Web',
    name: { id: 'Portal Majastic Web', en: 'Majastic Web Portal' },
    shortName: { id: 'Portal Web', en: 'Web Portal' },
    subtitle: { id: 'Gerbang Layanan & Konsultasi', en: 'Gateway to Web Division' },
    accent: '#5ce9f7',
    // Portal front normal in Three.js is (+0.50, 0, -0.87) -> camera sits dead-center in front of the glowing ring!
    cameraOffset: [12, 5.5, -21],
    lookAtYOffset: 1.6,
    pinYOffset: 1.8,
    pinAnchorOffset: [0, 0.6, 0],
    drawerShiftRight: 6.5,
  },
  {
    id: 'harbor',
    index: '11',
    meshName: 'MONUMENT_Sky_Harbor',
    name: { id: 'Dermaga Armada Tech', en: 'Tech Fleet Sky-Harbor' },
    shortName: { id: 'Dermaga', en: 'Harbor' },
    subtitle: { id: '19 Tools • Armada Perahu', en: '19 Tools • Sky Fleet' },
    accent: '#f0c470',
    cameraOffset: [-22, 13, -24],
    lookAtYOffset: 2.0,
    pinYOffset: 1.8,
    pinAnchorOffset: [0, 0.5, -2.5],
    drawerShiftRight: 8.0,
  },
];

export const CITADEL_SUB_TARGETS: CitadelSubTarget[] = [
  // ---- Agora Kegiatan (4 Distinct Monuments along the curved East Arc) ----
  {
    id: 'keg-epkl',
    parentDistrict: 'activities',
    meshName: 'PROJ_EPKL',
    label: { id: 'Balai Karya E-PKL', en: 'E-PKL Civic Hall' },
    subtitle: { id: 'Proyek Web Mitra SMK', en: 'Partner Web Platform' },
    accent: '#5cb4ff',
    activityBladeIndex: 1,
    cameraOffset: [12, 8, -12],
  },
  {
    id: 'keg-ekskul',
    parentDistrict: 'activities',
    meshName: 'PROJ_Ekskul_Tholos',
    label: { id: 'Padepokan Ekskul TEFA', en: 'TEFA Club Tholos' },
    subtitle: { id: 'Edukasi & Pembinaan IT', en: 'Education & Mentorship' },
    accent: '#6ee7b7',
    activityBladeIndex: 2,
    cameraOffset: [13, 8, -10],
  },
  {
    id: 'keg-sentry',
    parentDistrict: 'activities',
    meshName: 'PROJ_Sentry_Spire',
    label: { id: 'Observatorium Sentry', en: 'Sentry Observatory' },
    subtitle: { id: 'Tools & AI Internal', en: 'Internal AI & Tooling' },
    accent: '#5ce9f7',
    activityBladeIndex: 3,
    cameraOffset: [14, 10, -10],
  },
  {
    id: 'keg-kalawarsa',
    parentDistrict: 'activities',
    meshName: 'PROJ_Kalawarsa_Shrine',
    label: { id: 'Sanggar Kalawarsa', en: 'Kalawarsa Meru Shrine' },
    subtitle: { id: 'Game IP Internal', en: 'Internal Game IP' },
    accent: '#ef6b6b',
    activityBladeIndex: 0,
    cameraOffset: [13, 8.5, -12],
  },

  // ---- Serambi Warga (3 Web Artisan Villas + 8 Game Residences on expanded North Island) ----
  {
    id: 'team-web',
    parentDistrict: 'team',
    meshName: 'MONUMENT_Team_Web',
    label: { id: 'Distrik Vila Web', en: 'Web Villas Quarter' },
    subtitle: { id: '3 Vila: Adri, Nova, Febian', en: '3 Villas: Adri, Nova, Febian' },
    accent: '#5cb4ff',
    memberHashId: 'adri-hidayat',
    teamDivision: 'web',
    cameraOffset: [-14, 11, -18],
  },
  {
    id: 'team-game',
    parentDistrict: 'team',
    meshName: 'MONUMENT_Team_Game',
    label: { id: 'Distrik Hunian Game', en: 'Game Residences Quarter' },
    subtitle: { id: '8 Hunian Tim Kalawarsa', en: '8 Kalawarsa Homes' },
    accent: '#ef6b6b',
    memberHashId: 'game-slot-1',
    teamDivision: 'game',
    cameraOffset: [16, 13, -22],
  },
];

export interface CitadelTourStop {
  id: string;
  index: string;
  districtId: DistrictId;
  title: Record<Locale, string>;
  narration: Record<Locale, string>;
  accent: string;
  /** Camera spherical coordinates (azimuth, polar, distance) + lookAt in Three.js Y-up space */
  azimuth: number;
  polar: number;
  distance: number;
  lookAt: [number, number, number];
}

export const CITADEL_TOUR_STOPS: CitadelTourStop[] = [
  {
    id: 'tour-arrival',
    index: '01 / 06',
    districtId: 'workflow',
    title: { id: 'Gerbang Utara & Kepulauan Langit', en: 'North Gate & Sky Archipelago' },
    narration: {
      id: 'Selamat datang di Acropolis of Majastic — titik awal tempat standar rekayasa modern bertemu arsitektur Nusantara.',
      en: 'Welcome to the Acropolis of Majastic — where modern engineering standards meet timeless Nusantara architecture.',
    },
    accent: '#f4f1ea',
    azimuth: -2.72,
    polar: 1.07,
    distance: 146,
    lookAt: [0, 3.6, -4.5],
  },
  {
    id: 'tour-village',
    index: '02 / 06',
    districtId: 'team',
    title: { id: 'Serambi Warga Majastic', en: 'Citizens Village Cloister' },
    narration: {
      id: 'Tiga vila divisi Web dan delapan hunian tim game Kalawarsa berdiri berdampingan di Pulau Utara.',
      en: 'Three Web division villas and eight Kalawarsa game residences stand side by side on the North Island.',
    },
    accent: '#bfcdff',
    azimuth: -2.78,
    polar: 1.04,
    distance: 54,
    lookAt: [0, 2.8, -55.5],
  },
  {
    id: 'tour-oracle',
    index: '03 / 06',
    districtId: 'contact',
    title: { id: 'Altar Oracle AI & Mata Air', en: 'Oracle AI Altar & Sacred Springs' },
    narration: {
      id: 'Pusat alun-alun dengan kolam cermin yang mengalirkan dua sungai cahaya ke tepi tebing — tempat Oracle AI kami menyapa pengunjung.',
      en: 'The central mirror pool feeding twin luminous rivers to the cliff edges — home to our interactive Arcane Oracle AI.',
    },
    accent: '#5ce9f7',
    azimuth: -2.56,
    polar: 0.96,
    distance: 38,
    lookAt: [0, 5.2, 1.5],
  },
  {
    id: 'tour-agora',
    index: '04 / 06',
    districtId: 'activities',
    title: { id: 'Agora Kegiatan & Kolaborasi', en: 'Activities & Collaboration Agora' },
    narration: {
      id: 'Empat monumen melingkar yang merangkum Kalawarsa, platform E-PKL SMKN 1 Majalengka, Ekskul TEFA, dan Majastic Sentry.',
      en: 'Four curved monuments showcasing Kalawarsa, E-PKL for SMKN 1 Majalengka, TEFA Mentorship, and Majastic Sentry.',
    },
    accent: '#6ee7b7',
    azimuth: 1.52,
    polar: 1.06,
    distance: 50,
    lookAt: [17, 5.8, 1.5],
  },
  {
    id: 'tour-divisions',
    index: '05 / 06',
    districtId: 'services',
    title: { id: 'Stoa Web & Benteng Games', en: 'Web Stoa & Games Keep' },
    narration: {
      id: 'Dua jalur karya dalam satu identitas: presisi cepat untuk layanan web modern, dan ketelitian panjang untuk IP game orisinal.',
      en: 'Two distinct crafts under one studio: rapid precision for modern web platforms, and patient world-building for original games.',
    },
    accent: '#5cb4ff',
    azimuth: -2.28,
    polar: 1.06,
    distance: 46,
    lookAt: [-17, 5.6, 6.5],
  },
  {
    id: 'tour-keraton',
    index: '06 / 06',
    districtId: 'about',
    title: { id: 'Keraton Induk & Mahkota Majastic', en: 'Royal Keraton & Majastic Crown' },
    narration: {
      id: 'Berawal di Jakarta sebagai tim pengembang game, Majastic tumbuh menjadi studio lintas disiplin yang membangun karya digital bermakna.',
      en: 'Born in Jakarta as an original game team, Majastic grew into a multidisciplinary studio crafting memorable digital works.',
    },
    accent: '#e6c989',
    azimuth: -2.62,
    polar: 1.12,
    distance: 52,
    lookAt: [0, 15.5, 36.5],
  },
];

export interface ChronicleEntry {
  era: string;
  category: 'origin' | 'game' | 'web' | 'community' | 'internal';
  tag: Record<Locale, string>;
  title: Record<Locale, string>;
  summary: Record<Locale, string>;
  status: Record<Locale, string>;
  accent: string;
}

export const STUDIO_CHRONICLE_ENTRIES: ChronicleEntry[] = [
  {
    era: 'FASE 01 • JAKARTA',
    category: 'origin',
    tag: { id: 'Asal Usul', en: 'Origin' },
    title: { id: 'Lahirnya Tim Game Majastic', en: 'Birth of the Majastic Game Team' },
    summary: {
      id: 'Berawal di Jakarta sebagai tim pengembang game independen dengan visi meracik dunia fantasi berakar sejarah kerajaan Nusantara.',
      en: 'Started in Jakarta as an independent game development team driven to craft fantasy worlds rooted in Nusantara history.',
    },
    status: { id: 'Fondasi Studio', en: 'Studio Foundation' },
    accent: '#e6c989',
  },
  {
    era: 'DEVLOG • ONGOING',
    category: 'game',
    tag: { id: 'Game IP Internal', en: 'Internal Game IP' },
    title: { id: 'Kalawarsa — Dua Kerajaan di Tanah Jawa', en: 'Kalawarsa — Two Kingdoms of Java' },
    summary: {
      id: 'Pengembangan IP game orisinal secara sabar & terukur bersama 8 anggota internal (3 Programmer, 2 Story Keeper, 3 World Designer). Fokus pada kedalaman cerita dan pembangunan dunia.',
      en: 'Deliberate, patient development of our original game IP with 8 internal creators (3 Programmers, 2 Story Keepers, 3 World Designers) focusing on narrative depth and world-building.',
    },
    status: { id: 'Dalam Pengembangan', en: 'In Development' },
    accent: '#ef6b6b',
  },
  {
    era: 'PROYEK MITRA • WEB',
    category: 'web',
    tag: { id: 'Sistem Web', en: 'Web Platform' },
    title: { id: 'E-PKL SMKN 1 Majalengka', en: 'E-PKL SMKN 1 Majalengka' },
    summary: {
      id: 'Membangun arsitektur web + cloud storage untuk program PKL tahunan (~100 siswa upload foto presensi harian selama ~5 bulan) sambil membina langsung 3 siswa kontributor.',
      en: 'Engineered a web + cloud storage platform supporting ~100 daily student check-in photo uploads across ~5 months while mentoring 3 student contributors directly.',
    },
    status: { id: 'Selesai • Terpakai', en: 'Shipped • Live' },
    accent: '#5cb4ff',
  },
  {
    era: 'EDUKASI • BERKELANJUTAN',
    category: 'community',
    tag: { id: 'Pembinaan IT', en: 'Mentorship' },
    title: { id: 'Ekskul IT Web bersama TEFA RPL', en: 'Web IT Club with TEFA RPL' },
    summary: {
      id: 'Membimbing siswa kelas 10 & 11 SMKN 1 Majalengka mengenal budaya rekayasa modern melalui metode project-based learning dan praktik SDLC (Agile & Waterfall).',
      en: 'Mentoring 10th and 11th grade students at SMKN 1 Majalengka through project-based learning and real-world SDLC workflows (Agile & Waterfall).',
    },
    status: { id: 'Aktif Berjalan', en: 'Active Program' },
    accent: '#6ee7b7',
  },
  {
    era: 'INTERNAL • AI TOOLS',
    category: 'internal',
    tag: { id: 'Ekosistem Internal', en: 'Internal Tooling' },
    title: { id: 'Majastic Sentry & Acropolis 3D', en: 'Majastic Sentry & 3D Acropolis' },
    summary: {
      id: 'Mengintegrasikan manajemen proyek & pembagian tugas berbantuan AI di Majastic Sentry, sekaligus meluncurkan identitas baru Majastic Studio melalui Acropolis interaktif 3D.',
      en: 'Integrating AI-assisted project tracking inside Majastic Sentry alongside our refreshed Majastic Studio identity in the interactive 3D Acropolis.',
    },
    status: { id: 'Aktif • 2026–2027', en: 'Active • 2026–2027' },
    accent: '#5ce9f7',
  },
];
