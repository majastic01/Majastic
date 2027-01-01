import type { Locale } from '@i18n/config';

export interface ProjectRadarItem {
  id: string;
  name: string;
  category: 'game' | 'web' | 'community' | 'internal';
  stage: Record<Locale, string>;
  detail: Record<Locale, string>;
  accent: string;
  progress: number;
}

export const PROJECT_RADAR_ITEMS: ProjectRadarItem[] = [
  {
    id: 'radar-kalawarsa',
    name: 'Kalawarsa',
    category: 'game',
    stage: { id: 'Riset & Worldbuilding', en: 'Research & Worldbuilding' },
    detail: {
      id: 'IP internal • 8 anggota (3 Programmer, 2 Story Keeper, 3 World Designer).',
      en: 'Internal IP • 8 creators (3 Programmers, 2 Story Keepers, 3 World Designers).',
    },
    accent: '#ef6b6b',
    progress: 35,
  },
  {
    id: 'radar-epkl',
    name: 'E-PKL SMKN 1 Majalengka',
    category: 'web',
    stage: { id: 'Terpakai • Mitra Aktif', en: 'Live • Partner Shipped' },
    detail: {
      id: '1 jurusan (~100 siswa upload absensi harian selama ~5 bulan) • Database + Cloud Storage.',
      en: '1 department (~100 daily check-in photo uploads across ~5 months) • DB + Cloud Storage.',
    },
    accent: '#5cb4ff',
    progress: 100,
  },
  {
    id: 'radar-ekskul',
    name: 'Ekskul IT TEFA RPL',
    category: 'community',
    stage: { id: 'Aktif • Pembinaan Rutin', en: 'Active • Ongoing Mentorship' },
    detail: {
      id: 'Pendampingan siswa kelas 10–11 berbasis proyek nyata & praktik SDLC.',
      en: 'Guiding grades 10–11 through project-based learning & practical SDLC workflows.',
    },
    accent: '#6ee7b7',
    progress: 78,
  },
  {
    id: 'radar-sentry',
    name: 'Majastic Sentry',
    category: 'internal',
    stage: { id: 'Ekosistem Internal', en: 'Internal Ecosystem' },
    detail: {
      id: 'Penyelarasan proyek bisnis, task board, & alur kerja berbantuan AI.',
      en: 'Aligning business projects, task boards, and AI-assisted daily workflows.',
    },
    accent: '#5ce9f7',
    progress: 68,
  },
];

export interface KalawarsaCodexTab {
  id: 'era' | 'kingdoms' | 'craft';
  label: Record<Locale, string>;
  eyebrow: Record<Locale, string>;
  title: Record<Locale, string>;
  body: Record<Locale, string>;
  notes: Record<Locale, string[]>;
  accent: string;
}

export const KALAWARSA_CODEX_TABS: KalawarsaCodexTab[] = [
  {
    id: 'era',
    label: { id: 'Latar Era', en: 'Setting Era' },
    eyebrow: { id: 'KODEKS 01 • DUNIA AWAL', en: 'CODEX 01 • EARLY WORLD' },
    title: { id: 'Berakar dari Zaman Kerajaan Nusantara', en: 'Rooted in the Nusantara Kingdom Era' },
    body: {
      id: 'Kalawarsa mengambil pijakan imajinasi dari era kerajaan Nusantara dengan pusat awal cerita di sekitar Pulau Jawa. Dunia dibangun secara bertahap dengan perhatian pada atmosfer, tata ruang, dan keutuhan rasa zaman — tanpa terburu-buru.',
      en: 'Kalawarsa draws its imaginative foundation from the Nusantara kingdom era, initially anchored around Java. Its world is crafted patiently with deep attention to atmosphere, architecture, and period feel.',
    },
    notes: {
      id: ['Pusat cerita awal: Pulau Jawa', 'Fokus saat ini: Fondasi atmosfer & alur dunia', 'Status: IP Internal Majastic Studio'],
      en: ['Initial story center: Java island', 'Current focus: Atmosphere & world foundations', 'Status: Internal Majastic Studio IP'],
    },
    accent: '#ef6b6b',
  },
  {
    id: 'kingdoms',
    label: { id: 'Dua Kerajaan', en: 'Two Kingdoms' },
    eyebrow: { id: 'KODEKS 02 • KONFLIK & DINAMIKA', en: 'CODEX 02 • DYNAMICS' },
    title: { id: 'Poros Awal di Antara Dua Kerajaan Besar', en: 'Centered Between Two Great Kingdoms' },
    body: {
      id: 'Panggung awal Kalawarsa digerakkan oleh relasi dan ketegangan dua kerajaan besar pada masanya. Detail alur, tokoh, dan konflik utama dijaga tetap rapat hingga prototipe siap diperlihatkan secara resmi.',
      en: 'The opening stage of Kalawarsa unfolds around the interplay and tension between two major kingdoms of the era. Full plotlines, characters, and twists remain sealed until the playable showcase is ready.',
    },
    notes: {
      id: ['Dua poros kekuasaan sebagai latar awal', 'Pengembangan cerita bebas spoiler', 'Pendekatan riset sejarah & fantasi orisinal'],
      en: ['Two power centers anchoring the opening arc', 'Spoiler-free narrative development', 'Blending historical roots with original fantasy'],
    },
    accent: '#e6c989',
  },
  {
    id: 'craft',
    label: { id: 'Formasi Tim', en: 'Team Craft' },
    eyebrow: { id: 'KODEKS 03 • 8 KREATOR INTERNAL', en: 'CODEX 03 • 8 INTERNAL CREATORS' },
    title: { id: 'Ditempa Bersama Tanpa Komisi Klien', en: 'Forged Together, Strictly Not for Hire' },
    body: {
      id: 'Kalawarsa dikerjakan oleh 8 anggota internal dengan pembagian fokus yang jelas agar narasi, dunia, dan sistem permainan saling menguatkan. Seluruh proses dijaga agar tetap sehat, teliti, dan konsisten.',
      en: 'Kalawarsa is built by 8 internal members with clear craft roles so story, world design, and gameplay systems reinforce one another without rushing quality.',
    },
    notes: {
      id: ['3 Game Programmer — sistem & mekanika inti', '2 Story Keeper — menjaga konsistensi narasi & era', '3 World Designer — tata lanskap & ruang bermain'],
      en: ['3 Game Programmers — core systems & mechanics', '2 Story Keepers — narrative & era consistency', '3 World Designers — landscape & spatial craft'],
    },
    accent: '#5ce9f7',
  },
];

export interface RhythmTab {
  id: 'web' | 'game';
  label: Record<Locale, string>;
  badge: Record<Locale, string>;
  title: Record<Locale, string>;
  summary: Record<Locale, string>;
  traits: Record<Locale, Array<{ key: string; value: string }>>;
  accent: string;
}

export const RHYTHM_COMPARATOR_TABS: RhythmTab[] = [
  {
    id: 'web',
    label: { id: 'Jalur Web (Majastic Web)', en: 'Web Track (Majastic Web)' },
    badge: { id: 'TERBUKA UNTUK KLIEN', en: 'OPEN FOR CLIENTS' },
    title: { id: 'Cepat, Tepat Sasaran & Terukur', en: 'Fast, Precise & Delivery-Focused' },
    summary: {
      id: 'Dirancang untuk kebutuhan bisnis, organisasi, dan institusi pendidikan. Kami mengutamakan ketepatan solusi, kecepatan iterasi yang rapi, serta dukungan alur kerja internal berbantuan AI melalui Majastic Sentry.',
      en: 'Built for businesses, organizations, and schools. We prioritize exact problem solving, disciplined sprint velocity, and AI-assisted project tracking powered by Majastic Sentry.',
    },
    traits: {
      id: [
        { key: 'Ritme Kerja', value: 'Ringkas, terstruktur & berorientasi tenggat' },
        { key: 'Fokus Utama', value: 'Performa cepat, arsitektur bersih & solusi nyata' },
        { key: 'Alur Kolaborasi', value: 'Agile / Waterfall sesuai kebutuhan proyek' },
        { key: 'Dukungan Sistem', value: 'Majastic Sentry + AI Workflow Tracking' },
      ],
      en: [
        { key: 'Cadence', value: 'Brisk, structured & milestone-driven' },
        { key: 'Core Focus', value: 'Fast performance, clean architecture & real outcomes' },
        { key: 'Methodology', value: 'Agile / Waterfall matched to project scope' },
        { key: 'Internal Support', value: 'Majastic Sentry + AI Workflow Tracking' },
      ],
    },
    accent: '#5cb4ff',
  },
  {
    id: 'game',
    label: { id: 'Jalur Game (Kalawarsa)', en: 'Game Track (Kalawarsa)' },
    badge: { id: 'IP INTERNAL', en: 'INTERNAL IP' },
    title: { id: 'Tenang, Mendalam & Penuh Perhatian', en: 'Deliberate, Deep & Craft-First' },
    summary: {
      id: 'Tidak mengejar tenggat klien luar. Setiap keputusan cerita, latar Nusantara, dan mekanika diuji secara sabar agar Kalawarsa tumbuh menjadi karya orisinal yang berkarakter dan layak dikenang.',
      en: 'Free from external client deadlines. Every narrative beat, Nusantara setting detail, and mechanic is tested patiently so Kalawarsa grows into a lasting original work.',
    },
    traits: {
      id: [
        { key: 'Ritme Kerja', value: 'Santai namun konsisten & berstandar tinggi' },
        { key: 'Fokus Utama', value: 'Kedalaman cerita, atmosfer & kualitas dunia' },
        { key: 'Status Proyek', value: 'Milik penuh studio — tidak menerima komisi' },
        { key: 'Formasi Tim', value: '3 Programmer • 2 Story Keeper • 3 World Designer' },
      ],
      en: [
        { key: 'Cadence', value: 'Calm, deliberate & quality-obsessed' },
        { key: 'Core Focus', value: 'Narrative depth, mood & world authenticity' },
        { key: 'Ownership', value: 'Studio-owned IP — not for hire' },
        { key: 'Team Makeup', value: '3 Programmers • 2 Story Keepers • 3 World Designers' },
      ],
    },
    accent: '#ef6b6b',
  },
];

export const STACK_AND_METHODS: Array<{ label: string; tone: 'cyan' | 'gold' | 'emerald' | 'ivory' }> = [
  { label: 'Agile & Waterfall SDLC', tone: 'gold' },
  { label: 'Database + Cloud Storage', tone: 'cyan' },
  { label: 'AI-Assisted Task Tracking', tone: 'cyan' },
  { label: 'Modern Web (Astro / TS / Tailwind)', tone: 'ivory' },
  { label: '3D WebGL & Blender Pipeline', tone: 'emerald' },
  { label: 'TEFA Project-Based Mentorship', tone: 'emerald' },
];

export interface VillageWhisper {
  name: string;
  role: Record<Locale, string>;
  quote: Record<Locale, string>;
  division: 'web' | 'game';
}

export const VILLAGE_WHISPERS: VillageWhisper[] = [
  {
    name: 'Adri Hidayat',
    role: { id: 'Founder & Web Dev', en: 'Founder & Web Dev' },
    quote: {
      id: 'Menjaga visi Majastic, arsitektur sistem web, dan ritme AI tooling di Majastic Sentry.',
      en: 'Guiding Majastic’s vision, web systems architecture, and AI tooling via Majastic Sentry.',
    },
    division: 'web',
  },
  {
    name: 'Nova Apriani',
    role: { id: 'Project Manager', en: 'Project Manager' },
    quote: {
      id: 'Memastikan alur kerja, komunikasi mitra, dan jadwal rilis selalu jernih.',
      en: 'Keeping workflows, partner communication, and delivery schedules crystal clear.',
    },
    division: 'web',
  },
  {
    name: 'Febian Eldriano',
    role: { id: 'UI/UX Designer', en: 'UI/UX Designer' },
    quote: {
      id: 'Meramu antarmuka tenang dengan hierarki visual yang mudah dipahami pengunjung.',
      en: 'Crafting calm interfaces with unmistakable visual hierarchy and flow.',
    },
    division: 'web',
  },
  {
    name: 'Tim Kalawarsa (8 Orang)',
    role: { id: '3 Prog • 2 Story • 3 World', en: '3 Prog • 2 Story • 3 World' },
    quote: {
      id: 'Delapan hunian di sisi Timur Pulau Utara mewakili tim inti peracik dunia dua kerajaan Nusantara.',
      en: 'Eight East-wing residences represent the core creators crafting the two-kingdom Nusantara world.',
    },
    division: 'game',
  },
];

export const AGORA_EXPANSION_SLOTS: Array<{
  id: string;
  position: [number, number, number];
  label: Record<Locale, string>;
  subtitle: Record<Locale, string>;
}> = [
  {
    id: 'slot-north',
    // Exact world coordinates for SLOT_Kegiatan_North (+50 deg, r=20.6, center (0, -1.5), deck y=4.83)
    position: [13.24, 6.2, -14.28],
    label: { id: 'Slot Ekspansi Utara', en: 'North Expansion Slot' },
    subtitle: { id: 'Usulkan Kolaborasi Baru →', en: 'Propose New Collaboration →' },
  },
  {
    id: 'slot-south',
    // Exact world coordinates for SLOT_Kegiatan_South (-50 deg, r=20.6, center (0, -1.5), deck y=4.83)
    position: [13.24, 6.2, 17.28],
    label: { id: 'Slot Ekspansi Selatan', en: 'South Expansion Slot' },
    subtitle: { id: 'Ruang Proyek Berikutnya →', en: 'Next Project Space →' },
  },
];

export const WEB_SCOPE_OPTIONS = {
  types: [
    {
      id: 'profile',
      label: { id: 'Profil / Brand', en: 'Profile / Brand' },
      note: { id: 'Company profile, landing page, atau katalog digital.', en: 'Company profile, landing page, or digital showcase.' },
    },
    {
      id: 'platform',
      label: { id: 'Platform Operasional', en: 'Operational Platform' },
      note: { id: 'Dashboard, portal siswa/internal, atau alur data seperti E-PKL.', en: 'Dashboard, student/internal portal, or data flows like E-PKL.' },
    },
    {
      id: 'custom',
      label: { id: 'Custom / Interaktif', en: 'Custom / Interactive' },
      note: { id: 'Kebutuhan khusus, integrasi AI, atau pengalaman visual unik.', en: 'Bespoke tooling, AI integration, or interactive web experiences.' },
    },
  ],
  content: [
    { id: 'ready', label: { id: 'Konten Sudah Siap', en: 'Content Ready' } },
    { id: 'assist', label: { id: 'Perlu Dibantu Susun', en: 'Need Help Structuring' } },
  ],
  timeline: [
    { id: 'fast', label: { id: 'Prioritas Cepat', en: 'Fast Priority' } },
    { id: 'flexible', label: { id: 'Jadwal Fleksibel', en: 'Flexible Timeline' } },
  ],
} as const;

export type TechCategory = 'game3d' | 'frontend' | 'backend' | 'infra';
export type ShipArchetype = 'jung' | 'pinisi' | 'lancang';

export interface TechFleetItem {
  id: string;
  name: string;
  shortMark: string;
  category: TechCategory;
  archetype: ShipArchetype;
  accent: string;
  projects: Record<Locale, string>;
  role: Record<Locale, string>;
}

export const TECH_FLEET_CATEGORIES: Array<{
  id: TechCategory;
  label: Record<Locale, string>;
  accent: string;
}> = [
  { id: 'game3d', label: { id: 'Game & 3D', en: 'Game & 3D' }, accent: '#ef6b6b' },
  { id: 'frontend', label: { id: 'Web & Frontend', en: 'Web & Frontend' }, accent: '#5cb4ff' },
  { id: 'backend', label: { id: 'Backend & Data', en: 'Backend & Data' }, accent: '#6ee7b7' },
  { id: 'infra', label: { id: 'Desain, Motion & Infra', en: 'Design, Motion & Infra' }, accent: '#f0c470' },
];

export const TECH_FLEET_TOOLS: TechFleetItem[] = [
  // ---- Game & 3D ----
  {
    id: 'unity',
    name: 'Unity',
    shortMark: 'U',
    category: 'game3d',
    archetype: 'jung',
    accent: '#f4f1ea',
    projects: { id: 'Kalawarsa (Game IP)', en: 'Kalawarsa (Game IP)' },
    role: { id: 'Engine utama pengembangan dunia & gameplay Kalawarsa.', en: 'Primary game engine for Kalawarsa world & gameplay.' },
  },
  {
    id: 'blender',
    name: 'Blender',
    shortMark: 'B',
    category: 'game3d',
    archetype: 'jung',
    accent: '#f0a65c',
    projects: { id: 'Acropolis 3D & Aset Game', en: '3D Acropolis & Game Assets' },
    role: { id: 'Pemodelan arsitektur 3D, UV & ekspor GLB ringan.', en: '3D architectural modeling & lightweight GLB pipeline.' },
  },
  {
    id: 'threejs',
    name: 'Three.js',
    shortMark: '3D',
    category: 'game3d',
    archetype: 'lancang',
    accent: '#5ce9f7',
    projects: { id: 'Acropolis of Majastic 3D', en: 'Acropolis of Majastic 3D' },
    role: { id: 'Render WebGL interaktif, shader atmosfer & animasi 60 FPS.', en: 'Interactive WebGL rendering, shaders & 60 FPS animation.' },
  },

  // ---- Web & Frontend ----
  {
    id: 'astro',
    name: 'Astro',
    shortMark: 'A',
    category: 'frontend',
    archetype: 'jung',
    accent: '#b494ff',
    projects: { id: 'Company Profile Majastic', en: 'Majastic Company Profile' },
    role: { id: 'Arsitektur web statis cepat, SEO bersih & bilingual.', en: 'Fast static-first web architecture, SEO & bilingual setup.' },
  },
  {
    id: 'nextjs',
    name: 'Next.js',
    shortMark: 'N',
    category: 'frontend',
    archetype: 'pinisi',
    accent: '#e2e8f0',
    projects: { id: 'Majastic Sentry', en: 'Majastic Sentry' },
    role: { id: 'Framework fullstack internal untuk panel manajemen & AI.', en: 'Internal fullstack framework for tracking & AI workflows.' },
  },
  {
    id: 'react',
    name: 'React',
    shortMark: 'R',
    category: 'frontend',
    archetype: 'lancang',
    accent: '#61dafb',
    projects: { id: 'Majastic Sentry', en: 'Majastic Sentry' },
    role: { id: 'Antarmuka komponen modular untuk aplikasi operasional.', en: 'Modular component UI for internal operational tools.' },
  },
  {
    id: 'vue',
    name: 'Vue.js',
    shortMark: 'V',
    category: 'frontend',
    archetype: 'pinisi',
    accent: '#42b883',
    projects: { id: 'E-PKL SMKN 1 Majalengka', en: 'E-PKL SMKN 1 Majalengka' },
    role: { id: 'Frontend reaktif untuk portal siswa & pembimbing PKL.', en: 'Reactive frontend powering student & mentor PKL portals.' },
  },
  {
    id: 'inertia',
    name: 'Inertia.js',
    shortMark: 'In',
    category: 'frontend',
    archetype: 'lancang',
    accent: '#9a7bff',
    projects: { id: 'E-PKL SMKN 1 Majalengka', en: 'E-PKL SMKN 1 Majalengka' },
    role: { id: 'Jembatan Laravel ↔ Vue tanpa kompleksitas API terpisah.', en: 'Bridging Laravel and Vue cleanly without extra API boilerplate.' },
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    shortMark: 'TS',
    category: 'frontend',
    archetype: 'pinisi',
    accent: '#5cb4ff',
    projects: { id: 'Company Profile & Sentry', en: 'Company Profile & Sentry' },
    role: { id: 'Penjaminan tipe ketat agar kode stabil dan mudah dirawat.', en: 'Strict typing keeping code reliable and maintainable.' },
  },
  {
    id: 'tailwind',
    name: 'Tailwind CSS',
    shortMark: 'TW',
    category: 'frontend',
    archetype: 'lancang',
    accent: '#5ce9f7',
    projects: { id: 'Semua Proyek Web', en: 'All Web Projects' },
    role: { id: 'Sistem styling konsisten, responsif & ringan.', en: 'Consistent, responsive utility styling across projects.' },
  },

  // ---- Backend & Data ----
  {
    id: 'laravel',
    name: 'Laravel',
    shortMark: 'Lv',
    category: 'backend',
    archetype: 'jung',
    accent: '#ef6b6b',
    projects: { id: 'E-PKL & Ekskul TEFA RPL', en: 'E-PKL & TEFA IT Club' },
    role: { id: 'Backend PHP tangguh untuk platform sekolah & pembinaan.', en: 'Robust PHP backend for school platforms and mentorship.' },
  },
  {
    id: 'postgresql',
    name: 'PostgreSQL',
    shortMark: 'PG',
    category: 'backend',
    archetype: 'pinisi',
    accent: '#68a0dc',
    projects: { id: 'E-PKL SMKN 1 Majalengka', en: 'E-PKL SMKN 1 Majalengka' },
    role: { id: 'Basis data relasional utama data siswa & presensi harian.', en: 'Relational database storing student & attendance records.' },
  },
  {
    id: 'supabase',
    name: 'Supabase',
    shortMark: 'SB',
    category: 'backend',
    archetype: 'pinisi',
    accent: '#6ee7b7',
    projects: { id: 'Majastic Sentry & E-PKL', en: 'Majastic Sentry & E-PKL' },
    role: { id: 'Backend cloud, autentikasi & penyimpanan proyek terpadu.', en: 'Cloud Postgres, auth & storage across internal apps.' },
  },
  {
    id: 'minio',
    name: 'MinIO',
    shortMark: 'MO',
    category: 'backend',
    archetype: 'lancang',
    accent: '#f08a8a',
    projects: { id: 'E-PKL (Object Storage)', en: 'E-PKL (Object Storage)' },
    role: { id: 'Penyimpanan objek foto presensi ~100 siswa harian.', en: 'Object storage for ~100 daily student check-in photos.' },
  },

  // ---- Design, Motion & Infra ----
  {
    id: 'figma',
    name: 'Figma',
    shortMark: 'Fg',
    category: 'infra',
    archetype: 'lancang',
    accent: '#f2a488',
    projects: { id: 'Desain UI/UX & Wireframe', en: 'UI/UX & Wireframing' },
    role: { id: 'Eksplorasi tata letak, sistem desain & prototipe visual.', en: 'Layout exploration, design systems & visual prototyping.' },
  },
  {
    id: 'gsap',
    name: 'GSAP',
    shortMark: 'GS',
    category: 'infra',
    archetype: 'lancang',
    accent: '#88e070',
    projects: { id: 'Company Profile & Acropolis', en: 'Company Profile & Acropolis' },
    role: { id: 'Koreografi animasi kamera, transisi & atmosfer halus.', en: 'Smooth camera choreography, lighting & UI transitions.' },
  },
  {
    id: 'docker',
    name: 'Docker',
    shortMark: 'Dk',
    category: 'infra',
    archetype: 'pinisi',
    accent: '#5cb4ff',
    projects: { id: 'E-PKL (Standar Dev)', en: 'E-PKL (Dev Environment)' },
    role: { id: 'Container lokal agar seluruh tim & siswa seragam.', en: 'Containerized local setup keeping devs & students in sync.' },
  },
  {
    id: 'vercel',
    name: 'Vercel',
    shortMark: 'Vc',
    category: 'infra',
    archetype: 'pinisi',
    accent: '#f4f1ea',
    projects: { id: 'Deploy CP & Ekskul', en: 'CP & Club Deployment' },
    role: { id: 'Deployment statis/serverless cepat & domain produksi.', en: 'Fast global deployment & production domain hosting.' },
  },
  {
    id: 'azure',
    name: 'Azure',
    shortMark: 'Az',
    category: 'infra',
    archetype: 'jung',
    accent: '#5cb4ff',
    projects: { id: 'E-PKL (Cloud Pipeline)', en: 'E-PKL (Cloud Pipeline)' },
    role: { id: 'Infrastruktur cloud pendukung deployment & skala E-PKL.', en: 'Cloud infrastructure supporting E-PKL deployment & scale.' },
  },
];
