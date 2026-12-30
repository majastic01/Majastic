import type { Locale } from '@i18n/config';

export interface WorkflowStep {
  number: string;
  side: 'left' | 'right';
  variant: 'standard' | 'highlight';
  icon: 'compass' | 'layers' | 'sparkles' | 'code' | 'rocket';
  title: Record<Locale, string>;
  description: Record<Locale, string>;
  timeline: Record<Locale, string>;
  badge?: Record<Locale, string>;
}

/**
 * 5-step winding ("nguler") studio philosophy & way of working:
 * Applies to BOTH internal Game IP development and Majastic Web projects.
 */
export const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    number: '01',
    side: 'left',
    variant: 'standard',
    icon: 'compass',
    title: {
      id: 'Gagasan & Riset',
      en: 'Vision & Research',
    },
    description: {
      id: 'Setiap karya dimulai dari pemahaman mendalam — menggali akar cerita untuk dunia game, atau memetakan tujuan nyata untuk platform web.',
      en: 'Every work begins with deep understanding — uncovering narrative roots for games, or mapping real goals for web platforms.',
    },
    timeline: {
      id: 'Fase 01',
      en: 'Phase 01',
    },
  },
  {
    number: '02',
    side: 'right',
    variant: 'standard',
    icon: 'layers',
    title: {
      id: 'Arah Visual & Struktur',
      en: 'Visual Direction & Structure',
    },
    description: {
      id: 'Merumuskan bahasa visual, arsitektur sistem, serta pengalaman pengguna agar memiliki karakter kuat sebelum melangkah ke produksi.',
      en: 'Shaping visual language, system architecture, and user experience so every piece holds a strong identity before production.',
    },
    timeline: {
      id: 'Fase 02',
      en: 'Phase 02',
    },
  },
  {
    number: '03',
    side: 'left',
    variant: 'highlight',
    icon: 'sparkles',
    title: {
      id: 'Prototipe & Eksplorasi',
      en: 'Prototype & Exploration',
    },
    description: {
      id: 'Menguji nuansa interaksi, koreografi gerak, atau mekanika inti sejak awal dalam bentuk nyata untuk memastikan arah kreatif terasa hidup.',
      en: 'Testing interaction feel, motion pacing, or core mechanics early inside working builds to ensure the creative direction feels alive.',
    },
    timeline: {
      id: 'Fase 03',
      en: 'Phase 03',
    },
    badge: {
      id: 'TITIK VALIDASI',
      en: 'KEY CHECKPOINT',
    },
  },
  {
    number: '04',
    side: 'right',
    variant: 'standard',
    icon: 'code',
    title: {
      id: 'Rekayasa & Kerapian',
      en: 'Engineering & Craft',
    },
    description: {
      id: 'Membangun dengan disiplin kode bersih, performa terukur, serta peninjauan visual dan teknis secara bertahap di setiap tonggak kerja.',
      en: 'Building with clean engineering discipline, measured performance, and staged visual and technical reviews across every milestone.',
    },
    timeline: {
      id: 'Fase 04',
      en: 'Phase 04',
    },
  },
  {
    number: '05',
    side: 'left',
    variant: 'standard',
    icon: 'rocket',
    title: {
      id: 'Rilis & Evolusi',
      en: 'Release & Evolution',
    },
    description: {
      id: 'Bukan titik akhir — setiap rilis terus dirawat, dievaluasi, dan disempurnakan agar tetap relevan dalam jangka panjang.',
      en: 'Never the final stop — every release is maintained, evaluated, and refined so it stays relevant over the long run.',
    },
    timeline: {
      id: 'Fase 05',
      en: 'Phase 05',
    },
  },
];