import type { Locale } from '@i18n/config';

export type TeamDivision = 'game' | 'web';

export interface TeamMember {
  id: string;
  division: TeamDivision;
  name: string;
  displayBg: string;
  initials: string;
  role: Record<Locale, string>;
  specialty: Record<Locale, string>;
  headline: Record<Locale, string>;
  bio: Record<Locale, string>;
  skills: string[];
  cutoutWebp?: string;
  cutoutPng?: string;
  cutoutWidth?: number;
  cutoutHeight?: number;
  linkedinUrl?: string;
  isPlaceholder?: boolean;
}

export const TEAM_DIVISIONS: Record<
  TeamDivision,
  {
    eyebrow: Record<Locale, string>;
    shortLabel: Record<Locale, string>;
    title: Record<Locale, string>;
    note: Record<Locale, string>;
  }
> = {
  web: {
    eyebrow: {
      id: 'DIVISI WEB',
      en: 'WEB DIVISION',
    },
    shortLabel: {
      id: 'Divisi Web',
      en: 'Web Division',
    },
    title: {
      id: 'Tim Pengembangan Web',
      en: 'Web Development Team',
    },
    note: {
      id: 'Menangani perencanaan, desain antarmuka, dan pengembangan website modern di bawah Majastic.',
      en: 'Handling planning, interface design, and modern web engineering under Majastic.',
    },
  },
  game: {
    eyebrow: {
      id: 'DIVISI GAME • INTERNAL IP',
      en: 'GAME DIVISION • INTERNAL IP',
    },
    shortLabel: {
      id: 'Divisi Game',
      en: 'Game Division',
    },
    title: {
      id: 'Tim Pengembangan Game',
      en: 'Game Development Team',
    },
    note: {
      id: 'Fokus pada proyek orisinal fantasi Nusantara milik Majastic. Profil lengkap akan segera dibuka.',
      en: 'Focused on Majastic’s original Nusantara fantasy IP. Full member profiles coming soon.',
    },
  },
};

export const TEAM: TeamMember[] = [
  // ---- Divisi Web (anggota asli dengan potret cutout transparan) ----
  {
    id: 'adri-hidayat',
    division: 'web',
    name: 'Adri Hidayat',
    displayBg: 'Adri Hidayat',
    initials: 'AH',
    cutoutWebp: '/images/team/adri-hidayat-cutout.webp',
    cutoutPng: '/images/team/adri-hidayat-cutout.png',
    cutoutWidth: 548,
    cutoutHeight: 776,
    linkedinUrl: 'https://www.linkedin.com/in/adri-hidayat-745486203/',
    role: {
      id: 'Founder & Web Developer',
      en: 'Founder & Web Developer',
    },
    specialty: {
      id: 'Penggagas Majastic, Frontend & Sistem Web',
      en: 'Majastic Founder, Frontend & Web Systems',
    },
    headline: {
      id: 'Otak di balik terbentuknya Majastic — merancang visi, fondasi sistem, dan arah teknologi studio.',
      en: 'The mind behind Majastic’s founding — shaping the studio’s vision, systems, and technical direction.',
    },
    bio: {
      id: 'Sebagai penggagas lahirnya Majastic Studio, Adri memadukan visi jangka panjang, arsitektur frontend, dan sistem web modern agar setiap karya studio berdiri di atas fondasi yang kuat, cepat, dan terarah.',
      en: 'As the initiator behind Majastic Studio, Adri brings together long-term vision, frontend architecture, and modern web systems so every release stands on a fast, resilient, and focused foundation.',
    },
    skills: ['Studio Vision', 'Web Development', 'Frontend Systems', 'Vue & Astro', 'Tailwind CSS'],
  },
  {
    id: 'nova-apriani',
    division: 'web',
    name: 'Nova Apriani',
    displayBg: 'Nova Apriani',
    initials: 'NA',
    cutoutWebp: '/images/team/nova-apriani-cutout.webp',
    cutoutPng: '/images/team/nova-apriani-cutout.png',
    cutoutWidth: 572,
    cutoutHeight: 960,
    linkedinUrl: 'https://www.linkedin.com/in/nova-apriani/',
    role: {
      id: 'Project Manager',
      en: 'Project Manager',
    },
    specialty: {
      id: 'Perencanaan, Koordinasi & Pengiriman Proyek',
      en: 'Planning, Coordination & Delivery',
    },
    headline: {
      id: 'Menjaga arah, ritme, dan kejelasan setiap proyek dari awal hingga rilis.',
      en: 'Keeping direction, cadence, and clarity aligned from kickoff to release.',
    },
    bio: {
      id: 'Mengorkestrasi kebutuhan klien, linimasa pengembangan, dan komunikasi lintas tim agar setiap website Majastic selesai tepat sasaran.',
      en: 'Orchestrating client goals, production schedules, and cross-team collaboration so every Majastic web release lands with clarity.',
    },
    skills: ['Project Management', 'Product Planning', 'Client Strategy', 'Agile Delivery', 'QA Coordination'],
  },
  {
    id: 'febian-eldriano',
    division: 'web',
    name: 'Febian Eldriano',
    displayBg: 'Febian Eldriano',
    initials: 'FE',
    cutoutWebp: '/images/team/febian-eldriano-cutout.webp',
    cutoutPng: '/images/team/febian-eldriano-cutout.png',
    cutoutWidth: 816,
    cutoutHeight: 960,
    linkedinUrl: 'https://www.linkedin.com/in/febian-eldriano-7b0a05218/',
    role: {
      id: 'UI/UX Designer',
      en: 'UI/UX Designer',
    },
    specialty: {
      id: 'Desain Antarmuka & Pengalaman Pengguna',
      en: 'Interface Design & User Experience',
    },
    headline: {
      id: 'Merancang antarmuka yang tenang, terstruktur, dan berkarakter kuat.',
      en: 'Designing calm, structured interfaces with unmistakable visual clarity.',
    },
    bio: {
      id: 'Membentuk pengalaman pengguna, sistem desain, dan hierarki visual agar setiap produk digital terasa mudah dipahami sekaligus berkesan.',
      en: 'Shaping user flows, modular design systems, and visual hierarchy so every digital product feels intuitive and memorable.',
    },
    skills: ['UI/UX Design', 'Design Systems', 'Prototyping', 'Visual Hierarchy', 'Interaction'],
  },

  // ---- Divisi Game (template slots — siap diisi nama & potret cutout anggota tim game) ----
  {
    id: 'game-slot-1',
    division: 'game',
    name: 'TBA — Slot 01',
    displayBg: 'Game Design',
    initials: 'G1',
    role: {
      id: 'Game Design & Narrative',
      en: 'Game Design & Narrative',
    },
    specialty: {
      id: 'Profil anggota Divisi Game akan segera diumumkan',
      en: 'Game Division profile coming soon',
    },
    headline: {
      id: 'Merangkai dunia, aturan permainan, dan cerita fantasi Nusantara.',
      en: 'Shaping the world, gameplay pillars, and Nusantara fantasy narrative.',
    },
    bio: {
      id: 'Slot profil untuk tim inti pengembangan game orisinal internal Majastic. Foto cutout dan detail anggota akan diperbarui saat proyek siap diperkenalkan.',
      en: 'Profile slot reserved for Majastic’s internal game IP team. Cutout portrait and full details will be updated when ready.',
    },
    skills: ['Game Design', 'Worldbuilding', 'Narrative', 'Internal IP'],
    isPlaceholder: true,
  },
  {
    id: 'game-slot-2',
    division: 'game',
    name: 'TBA — Slot 02',
    displayBg: 'Game Systems',
    initials: 'G2',
    role: {
      id: 'Game Programming & Systems',
      en: 'Game Programming & Systems',
    },
    specialty: {
      id: 'Profil anggota Divisi Game akan segera diumumkan',
      en: 'Game Division profile coming soon',
    },
    headline: {
      id: 'Membangun fondasi teknis dan mekanika inti di balik layar.',
      en: 'Engineering the core mechanics and gameplay architecture behind the scenes.',
    },
    bio: {
      id: 'Slot profil untuk divisi rekayasa gim internal Majastic. Konten akan dilengkapi seiring perkembangan proyek.',
      en: 'Profile slot for Majastic’s internal game engineering team. Details will be populated as development progresses.',
    },
    skills: ['Gameplay Systems', 'Shaders', 'Optimization', 'Internal IP'],
    isPlaceholder: true,
  },
  {
    id: 'game-slot-3',
    division: 'game',
    name: 'TBA — Slot 03',
    displayBg: 'World Art',
    initials: 'G3',
    role: {
      id: 'Art Direction & 3D World',
      en: 'Art Direction & 3D World',
    },
    specialty: {
      id: 'Profil anggota Divisi Game akan segera diumumkan',
      en: 'Game Division profile coming soon',
    },
    headline: {
      id: 'Menghidupkan atmosfer, karakter, dan lanskap fantasi Nusantara.',
      en: 'Bringing the atmosphere, characters, and Nusantara fantasy landscapes to life.',
    },
    bio: {
      id: 'Slot profil untuk tim visual dan lingkungan 3D proyek game internal Majastic.',
      en: 'Profile slot for the visual direction and 3D environment team behind Majastic’s internal game.',
    },
    skills: ['Art Direction', '3D Environment', 'Concept Art', 'Internal IP'],
    isPlaceholder: true,
  },
];