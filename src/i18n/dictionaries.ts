import type { Locale } from './config';

export interface Dictionary {
  meta: {
    siteTitle: string;
    siteDescription: string;
    workTitle: string;
    workDescription: string;
    teamTitle: string;
    teamDescription: string;
    notFoundTitle: string;
  };
  nav: {
    home: string;
    about: string;
    services: string;
    workflow: string;
    work: string;
    team: string;
    contact: string;
    cta: string;
    skipToContent: string;
    menu: string;
    closeMenu: string;
  };
  hero: {
    badge: string;
    headlineLine1: string;
    headlineLine2: string;
    primaryCta: string;
    secondaryCta: string;
    availability: string;
    scrollCue: string;
  };
  about: {
    eyebrow: string;
    manifestoLead: string;
    manifestoTail: string;
    visionTitle: string;
    visionBody: string;
    philosophyTitle: string;
    philosophyBody: string;
    stats: Array<{ eyebrow: string; value: string; caption: string; tone: 'cyan' | 'ivory' | 'gold' }>;
  };
  bento: {
    statement: string;
    eyebrow: string;
  };
  services: {
    eyebrow: string;
    title: string;
    viewAll: string;
    cardCta: string;
  };
  workflow: {
    eyebrow: string;
    title: string;
  };
  work: {
    eyebrow: string;
    title: string;
    subtitle: string;
    featuredLabel: string;
    viewAll: string;
    viewCaseStudy: string;
    backToHome: string;
    backToWork: string;
    clientLabel: string;
    yearLabel: string;
    roleLabel: string;
    stackLabel: string;
    nextProject: string;
    allCategories: string;
    categories: Record<'game-ip' | 'web' | 'education' | 'collaboration', string>;
    involvedEyebrow: string;
    involvedTitle: string;
    involvedSubtitle: string;
    personBadge: string;
    orgBadge: string;
    logoSlotLabel: string;
    portraitSlotLabel: string;
    viewProfile: string;
    visitSite: string;
    galleryEyebrow: string;
    galleryTitle: string;
    photoSlotLabel: string;
  };
  team: {
    eyebrow: string;
    title: string;
    subtitle: string;
    partnersLabel: string;
    linkedinLabel: string;
    viewAllPage: string;
    viewProfile: string;
    hoverHint: string;
    allDivisions: string;
    backToHome: string;
    contactStudio: string;
    comingSoonBadge: string;
  };
  contact: {
    eyebrow: string;
    title: string;
    titleMuted: string;
    subtitle: string;
    emailLabel: string;
    phoneLabel: string;
    studioLabel: string;
    hoursLabel: string;
    nameLabel: string;
    namePlaceholder: string;
    contactLabel: string;
    contactPlaceholder: string;
    topicLabel: string;
    topicOptions: string[];
    topicOther: string;
    messageLabel: string;
    messagePlaceholder: string;
    ndaNote: string;
    submit: string;
    submitting: string;
    successMessage: string;
    errorFallback: string;
  };
  footer: {
    ctaEyebrow: string;
    copyHint: string;
    copiedLabel: string;
    rights: string;
    builtWith: string;
  };
  preloader: {
    label: string;
  };
}

export const DICTIONARIES: Record<Locale, Dictionary> = {
  id: {
    meta: {
      siteTitle: 'Majastic Studio — Independent Game & Web Studio, Jakarta',
      siteDescription:
        'Majastic Studio adalah studio independen berbasis di Jakarta yang bermula dari pengembangan game orisinal bernuansa fantasi Nusantara dan kini berkembang ke pengembangan website modern.',
      workTitle: 'Kegiatan & Kolaborasi — Majastic Studio',
      workDescription:
        'Ragam kegiatan Majastic Studio: pengembangan IP game internal, proyek & pembimbingan website di sekolah, hingga kolaborasi komunitas kreatif.',
      teamTitle: 'Tim Kami — Majastic Studio',
      teamDescription:
        'Kenali orang-orang di balik Divisi Web dan Divisi Game Majastic Studio, Jakarta.',
      notFoundTitle: 'Halaman Tidak Ditemukan — Majastic Studio',
    },
    nav: {
      home: 'Home',
      about: 'Tentang Kami',
      services: 'Divisi',
      workflow: 'Cara Kerja',
      work: 'Kegiatan',
      team: 'Tim',
      contact: 'Kontak',
      cta: 'Hubungi Kami',
      skipToContent: 'Lewati ke konten utama',
      menu: 'Menu',
      closeMenu: 'Tutup',
    },
    hero: {
      badge: 'JAKARTA • INDEPENDENT GAME & WEB STUDIO',
      headlineLine1: 'Designing Tomorrow’s',
      headlineLine2: 'Digital Icon',
      primaryCta: 'Kenali Studio',
      secondaryCta: 'Lihat Divisi',
      availability: 'Berbasis di Jakarta, Indonesia',
      scrollCue: 'Gulir',
    },
    about: {
      eyebrow: 'TENTANG MAJASTIC',
      manifestoLead: 'Berawal di Jakarta sebagai tim pengembangan game orisinal,',
      manifestoTail: 'kami tumbuh menjadi studio lintas disiplin yang juga merancang dan membangun website modern.',
      visionTitle: 'Visi Studio',
      visionBody:
        'Menghadirkan dunia game orisinal bernuansa fantasi Nusantara yang berkarakter, sekaligus membangun platform web modern yang jujur, cepat, dan terstruktur.',
      philosophyTitle: 'Prinsip Kami',
      philosophyBody:
        'Tidak terburu-buru mengejar sensasi. Proyek game kami ditempa sebagai karya pribadi milik studio, sementara divisi web hadir untuk melayani kebutuhan digital nyata.',
      stats: [
        {
          eyebrow: 'ASAL & BASIS',
          value: 'Jakarta',
          caption: 'Berdiri dan berkarya dari Jakarta, Indonesia.',
          tone: 'cyan',
        },
        {
          eyebrow: 'DIVISI AKTIF',
          value: '2 Unit',
          caption: 'Majastic Games (internal) & Majastic Web.',
          tone: 'ivory',
        },
        {
          eyebrow: 'PROYEK GAME',
          value: 'Internal IP',
          caption: 'Fantasi Nusantara — dalam pengembangan.',
          tone: 'gold',
        },
        {
          eyebrow: 'KOLABORASI KLIEN',
          value: 'Web Only',
          caption: 'Terbuka khusus untuk proyek & kebutuhan web.',
          tone: 'ivory',
        },
      ],
    },
    bento: {
      eyebrow: 'STANDAR & DNA KERJA',
      statement:
        'Standarisasi modern yang mengutamakan ketepatan solusi — cepat dan tangguh saat mengeksekusi proyek, tenang dan teliti saat menempa karya.',
    },
    services: {
      eyebrow: 'DIVISI & FOKUS STUDIO',
      title: 'Dua Jalur Berkarya dalam Satu Identitas Majastic.',
      viewAll: 'Lihat Semua Kegiatan →',
      cardCta: 'Pelajari Lebih Lanjut',
    },
    workflow: {
      eyebrow: 'CARA KAMI BEKERJA',
      title: 'Alur Berkarya dari Gagasan hingga Rilis.',
    },
    work: {
      eyebrow: 'KEGIATAN MAJASTIC',
      title: 'Kegiatan & Kolaborasi',
      subtitle:
        'Tidak hanya fokus pada proyek — ruang dokumentasi untuk IP game internal, pembimbingan edukasi, dan kolaborasi komunitas Majastic.',
      featuredLabel: 'IP Internal • Dalam Pengembangan',
      viewAll: 'Semua Kegiatan →',
      viewCaseStudy: 'Lihat Detail',
      backToHome: 'Kembali ke Home',
      backToWork: 'Semua Kegiatan',
      clientLabel: 'Label / Mitra',
      yearLabel: 'Status / Periode',
      roleLabel: 'Cakupan',
      stackLabel: 'Kategori',
      nextProject: 'Kegiatan Berikutnya',
      allCategories: 'Semua',
      categories: {
        'game-ip': 'IP Internal',
        web: 'Web',
        education: 'Edukasi',
        collaboration: 'Kolaborasi',
      },
      involvedEyebrow: 'KOLABORATOR & MITRA',
      involvedTitle: 'Yang Terlibat',
      involvedSubtitle:
        'Orang, anggota tim, serta organisasi mitra yang terlibat langsung dalam kegiatan ini.',
      personBadge: 'INDIVIDU',
      orgBadge: 'MITRA / ORGANISASI',
      logoSlotLabel: 'Slot Logo Mitra',
      portraitSlotLabel: 'Slot Foto / Profil',
      viewProfile: 'Lihat Profil',
      visitSite: 'Kunjungi',
      galleryEyebrow: 'DOKUMENTASI',
      galleryTitle: 'Foto Kegiatan',
      photoSlotLabel: 'Slot Foto Kegiatan',
    },
    team: {
      eyebrow: 'TIM KAMI',
      title: 'Orang-Orang di Balik Majastic',
      subtitle: 'Sorot atau pilih nama untuk melihat profil dan peran masing-masing anggota lintas divisi.',
      partnersLabel: 'BIDANG & EKOSISTEM KERJA',
      linkedinLabel: 'LinkedIn',
      viewAllPage: 'Halaman Profil Tim →',
      viewProfile: 'Lihat di Halaman Tim',
      hoverHint: 'Sorot atau pilih nama',
      allDivisions: 'Semua Divisi',
      backToHome: 'Kembali ke Home',
      contactStudio: 'Hubungi Studio',
      comingSoonBadge: 'Profil Segera Dibuka',
    },
    contact: {
      eyebrow: 'KONTAK & KOLABORASI',
      title: 'Mari bicara.',
      titleMuted: 'Untuk kolaborasi studio atau kebutuhan website.',
      subtitle:
        'Catatan: Majastic tidak menerima komisi pembuatan game dari luar. Untuk pertanyaan umum, kerja sama, atau diskusi website bersama Divisi Web Majastic, silakan hubungi kami.',
      emailLabel: 'EMAIL RESMI',
      phoneLabel: 'WHATSAPP',
      studioLabel: 'LOKASI',
      hoursLabel: 'KETERSEDIAAN',
      nameLabel: 'Nama Lengkap',
      namePlaceholder: 'Contoh: Arga Pratama',
      contactLabel: 'Email atau WhatsApp',
      contactPlaceholder: 'nama@domain.com / nomor aktif',
      topicLabel: 'Keperluan',
      topicOptions: [
        'Pengembangan Website (Majastic Web)',
        'Kolaborasi / Partnership',
        'Media & Informasi Studio',
        'Karier / Bergabung',
      ],
      topicOther: 'Pertanyaan Umum',
      messageLabel: 'Pesan',
      messagePlaceholder:
        'Ceritakan secara singkat keperluan kolaborasi, pertanyaan umum, atau rencana website Anda...',
      ndaNote: 'Untuk proyek game: seluruh IP bersifat internal milik Majastic.',
      submit: 'Kirim Pesan',
      submitting: 'Memvalidasi...',
      successMessage:
        'Pesan tervalidasi! Hubungkan PUBLIC_INQUIRY_ENDPOINT di .env untuk pengiriman email langsung.',
      errorFallback: 'Mohon periksa kembali isian formulir Anda.',
    },
    footer: {
      ctaEyebrow: 'HUBUNGI MAJASTIC',
      copyHint: 'Klik untuk menyalin email',
      copiedLabel: 'Email tersalin!',
      rights: '© 2026 Majastic Studio. Seluruh hak cipta dilindungi.',
      builtWith: 'Jakarta, Indonesia',
    },
    preloader: {
      label: 'MAJASTIC STUDIO',
    },
  },
  en: {
    meta: {
      siteTitle: 'Majastic Studio — Independent Game & Web Studio, Jakarta',
      siteDescription:
        'Majastic Studio is an independent studio based in Jakarta that began crafting an original Nusantara fantasy game IP and expanded into modern web engineering.',
      workTitle: 'Activities & Collaborations — Majastic Studio',
      workDescription:
        'Majastic Studio activities spanning internal game IP development, web projects and school mentoring, and creative community collaborations.',
      teamTitle: 'Our Team — Majastic Studio',
      teamDescription:
        'Meet the people behind Majastic Studio’s Web Division and Game Division in Jakarta.',
      notFoundTitle: 'Page Not Found — Majastic Studio',
    },
    nav: {
      home: 'Home',
      about: 'About',
      services: 'Divisions',
      workflow: 'Process',
      work: 'Activities',
      team: 'Team',
      contact: 'Contact',
      cta: 'Contact Us',
      skipToContent: 'Skip to main content',
      menu: 'Menu',
      closeMenu: 'Close',
    },
    hero: {
      badge: 'JAKARTA • INDEPENDENT GAME & WEB STUDIO',
      headlineLine1: 'Designing Tomorrow’s',
      headlineLine2: 'Digital Icon',
      primaryCta: 'About Studio',
      secondaryCta: 'Our Divisions',
      availability: 'Based in Jakarta, Indonesia',
      scrollCue: 'Scroll',
    },
    about: {
      eyebrow: 'ABOUT MAJASTIC',
      manifestoLead: 'Founded in Jakarta as an original game development team,',
      manifestoTail: 'we grew into a multidisciplinary studio that also designs and builds modern websites.',
      visionTitle: 'Studio Vision',
      visionBody:
        'To forge an original Nusantara fantasy game world with lasting character, while delivering modern web platforms grounded in clarity and speed.',
      philosophyTitle: 'Our Principles',
      philosophyBody:
        'Built calmly without shortcuts. Our game remains strictly studio-owned IP, while our web division serves real-world digital needs.',
      stats: [
        {
          eyebrow: 'ORIGIN & BASE',
          value: 'Jakarta',
          caption: 'Founded and operating from Jakarta, Indonesia.',
          tone: 'cyan',
        },
        {
          eyebrow: 'ACTIVE DIVISIONS',
          value: '2 Units',
          caption: 'Majastic Games (internal) & Majastic Web.',
          tone: 'ivory',
        },
        {
          eyebrow: 'GAME PROJECT',
          value: 'Internal IP',
          caption: 'Nusantara fantasy — in development.',
          tone: 'gold',
        },
        {
          eyebrow: 'CLIENT WORK',
          value: 'Web Only',
          caption: 'External commissions open for web only.',
          tone: 'ivory',
        },
      ],
    },
    bento: {
      eyebrow: 'STANDARDS & WORK DNA',
      statement:
        'Modern standardization built for real-world precision — swift and resilient when delivering projects, calm and deliberate when forging original worlds.',
    },
    services: {
      eyebrow: 'DIVISIONS & FOCUS',
      title: 'Two Paths Under One Majastic Identity.',
      viewAll: 'View All Activities →',
      cardCta: 'Learn More',
    },
    workflow: {
      eyebrow: 'HOW WE WORK',
      title: 'Our Path from Idea to Release.',
    },
    work: {
      eyebrow: 'MAJASTIC ACTIVITIES',
      title: 'Activities & Collaborations',
      subtitle:
        'Beyond client projects — documenting Majastic’s internal game IP, educational mentoring, and creative community collaborations.',
      featuredLabel: 'Internal IP • In Development',
      viewAll: 'All Activities →',
      viewCaseStudy: 'View Details',
      backToHome: 'Back to Home',
      backToWork: 'All Activities',
      clientLabel: 'Label / Partner',
      yearLabel: 'Status / Period',
      roleLabel: 'Scope',
      stackLabel: 'Category',
      nextProject: 'Next Activity',
      allCategories: 'All',
      categories: {
        'game-ip': 'Internal IP',
        web: 'Web',
        education: 'Education',
        collaboration: 'Collaboration',
      },
      involvedEyebrow: 'COLLABORATORS & PARTNERS',
      involvedTitle: 'Who’s Involved',
      involvedSubtitle:
        'People, team members, and partner organizations contributing to this activity.',
      personBadge: 'PERSON',
      orgBadge: 'PARTNER / ORG',
      logoSlotLabel: 'Partner Logo Slot',
      portraitSlotLabel: 'Portrait Slot',
      viewProfile: 'View Profile',
      visitSite: 'Visit',
      galleryEyebrow: 'DOCUMENTATION',
      galleryTitle: 'Activity Photos',
      photoSlotLabel: 'Activity Photo Slot',
    },
    team: {
      eyebrow: 'OUR TEAM',
      title: 'People Behind Majastic',
      subtitle: 'Hover or select a name to reveal each member’s portrait, role, and profile across divisions.',
      partnersLabel: 'DISCIPLINES & ECOSYSTEM',
      linkedinLabel: 'LinkedIn',
      viewAllPage: 'Full Team Page →',
      viewProfile: 'Open Full Profile',
      hoverHint: 'Hover or select a name',
      allDivisions: 'All Divisions',
      backToHome: 'Back to Home',
      contactStudio: 'Contact Studio',
      comingSoonBadge: 'Profile Coming Soon',
    },
    contact: {
      eyebrow: 'CONTACT & COLLABORATION',
      title: 'Let’s talk.',
      titleMuted: 'For studio inquiries or web projects.',
      subtitle:
        'Note: Majastic does not take external game development commissions. For general inquiries, partnerships, or website projects with Majastic Web, reach out below.',
      emailLabel: 'OFFICIAL EMAIL',
      phoneLabel: 'WHATSAPP',
      studioLabel: 'LOCATION',
      hoursLabel: 'AVAILABILITY',
      nameLabel: 'Full Name',
      namePlaceholder: 'e.g. Arga Pratama',
      contactLabel: 'Email or WhatsApp',
      contactPlaceholder: 'name@domain.com / active number',
      topicLabel: 'Inquiry Type',
      topicOptions: [
        'Web Development (Majastic Web)',
        'Collaboration / Partnership',
        'Media & Studio Info',
        'Careers / Joining Us',
      ],
      topicOther: 'General Inquiry',
      messageLabel: 'Message',
      messagePlaceholder:
        'Briefly share your collaboration idea, general question, or website plans...',
      ndaNote: 'Game projects remain strictly internal Majastic IP.',
      submit: 'Send Message',
      submitting: 'Validating...',
      successMessage:
        'Message validated! Set PUBLIC_INQUIRY_ENDPOINT in .env for live email delivery.',
      errorFallback: 'Please double-check your form fields.',
    },
    footer: {
      ctaEyebrow: 'CONTACT MAJASTIC',
      copyHint: 'Click to copy email',
      copiedLabel: 'Email copied!',
      rights: '© 2026 Majastic Studio. All rights reserved.',
      builtWith: 'Jakarta, Indonesia',
    },
    preloader: {
      label: 'MAJASTIC STUDIO',
    },
  },
};

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}