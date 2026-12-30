import type { Locale } from '@i18n/config';

export interface ServiceItem {
  id: string;
  eyebrow: Record<Locale, string>;
  status: Record<Locale, string>;
  icon: 'gamepad' | 'globe' | 'cube';
  visual: 'game' | 'web' | 'creative';
  title: Record<Locale, string>;
  description: Record<Locale, string>;
  highlights: Record<Locale, string[]>;
  platforms: Record<Locale, string>;
  actionMode: 'coming-soon' | 'web-unit' | 'contact';
  actionLabel: Record<Locale, string>;
  topicValue: string;
}

export const SERVICES: ServiceItem[] = [
  {
    id: 'game-ip',
    eyebrow: {
      id: '01 / MAJASTIC GAMES',
      en: '01 / MAJASTIC GAMES',
    },
    status: {
      id: 'IP Internal • Tidak Menerima Komisi',
      en: 'Internal IP • Not for Hire',
    },
    icon: 'gamepad',
    visual: 'game',
    title: {
      id: 'Dunia Orisinal Fantasi Nusantara',
      en: 'Original Nusantara Fantasy Worlds',
    },
    description: {
      id: 'Di balik layar, kami sedang merajut dunia game orisinal yang terinspirasi dari nuansa, lanskap, dan mitologi Nusantara. Seluruh pengembangan game bersifat pribadi milik Majastic — bukan layanan untuk klien luar.',
      en: 'Behind closed doors, we are shaping an original game world rooted in Nusantara atmosphere, lore, and aesthetics. Game development at Majastic is strictly internal IP — not client commission work.',
    },
    highlights: {
      id: [
        'Karya Orisinal Milik Studio',
        'Arah Visual Fantasi Nusantara',
        'Masih Dalam Tahap Pengembangan',
      ],
      en: [
        'Studio-Owned Original IP',
        'Nusantara Fantasy Direction',
        'Currently in Development',
      ],
    },
    platforms: {
      id: 'Status: Dalam Pengembangan',
      en: 'Status: In Development',
    },
    actionMode: 'coming-soon',
    actionLabel: {
      id: 'Website Game — Segera Hadir',
      en: 'Game Website — Coming Soon',
    },
    topicValue: 'Informasi & Kolaborasi Studio',
  },
  {
    id: 'web-division',
    eyebrow: {
      id: '02 / MAJASTIC WEB',
      en: '02 / MAJASTIC WEB',
    },
    status: {
      id: 'Unit Pengembangan Web • Terbuka untuk Klien',
      en: 'Web Engineering Unit • Open for Inquiries',
    },
    icon: 'globe',
    visual: 'web',
    title: {
      id: 'Pengembangan Website Modern',
      en: 'Modern Web Engineering',
    },
    description: {
      id: 'Berawal dari tim internal, Majastic kini membuka unit khusus pengembangan website bagi bisnis, organisasi, dan brand. Fokus pada antarmuka bersih, performa cepat, serta alur kerja yang jelas.',
      en: 'Growing from our core team, Majastic operates a dedicated web engineering division for businesses, organizations, and brands — prioritizing clean interfaces, speed, and clarity.',
    },
    highlights: {
      id: [
        'Website Custom & Profil Perusahaan',
        'Desain Responsif & UI/UX Terarah',
        'Performa Cepat & Struktur SEO',
      ],
      en: [
        'Custom Websites & Company Profiles',
        'Responsive UI/UX Craft',
        'Fast Performance & Technical SEO',
      ],
    },
    platforms: {
      id: 'Divisi Terbuka untuk Klien',
      en: 'Open for Client Work',
    },
    actionMode: 'web-unit',
    actionLabel: {
      id: 'Konsultasi Tim Web',
      en: 'Consult Our Web Team',
    },
    topicValue: 'Pengembangan Website (Majastic Web)',
  },
  {
    id: 'creative-rnd',
    eyebrow: {
      id: '03 / CREATIVE & R&D',
      en: '03 / CREATIVE & R&D',
    },
    status: {
      id: 'Fondasi Visual & Teknologi',
      en: 'Visual & Tech Foundation',
    },
    icon: 'cube',
    visual: 'creative',
    title: {
      id: 'Arah Visual & Eksplorasi Kreatif',
      en: 'Art Direction & Creative R&D',
    },
    description: {
      id: 'Menjadi jembatan antara divisi game dan divisi web — mengeksplorasi sistem desain, motion halus, dan eksperimen visual interaktif agar setiap karya Majastic memiliki benang merah yang utuh.',
      en: 'Bridging our game and web divisions — exploring design systems, restrained motion, and interactive visuals so every Majastic release shares one cohesive identity.',
    },
    highlights: {
      id: [
        'Identitas Visual & Sistem Desain',
        'Eksplorasi Interaksi & Motion',
        'Riset Teknologi Web & Game',
      ],
      en: [
        'Visual Identity & Design Systems',
        'Interaction & Motion Exploration',
        'Web & Game Technology R&D',
      ],
    },
    platforms: {
      id: 'Lintas Divisi Majastic',
      en: 'Cross-Division Studio Pillar',
    },
    actionMode: 'contact',
    actionLabel: {
      id: 'Hubungi Studio',
      en: 'Contact Studio',
    },
    topicValue: 'Kolaborasi / Partnership',
  },
];