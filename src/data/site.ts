export const SITE = {
  name: 'Majastic',
  legalName: 'Majastic Studio',
  domain: 'https://majasticstudio.com',
  email: 'majastic01@gmail.com',
  // Disimpan ter-encode Base64 agar nomor tidak tampil langsung di teks maupun atribut HTML publik
  whatsappEncoded: 'NjI4MTI4OTQ5MzYwOQ==',
  address: 'Jakarta, Indonesia',
  hours: {
    id: 'Berdasarkan Perjanjian (WIB)',
    en: 'By Appointment (WIB)',
  },
  // Isi URL ketika halaman marketing web Majastic / website game sudah tayang
  webMarketingUrl: '',
  gameSiteUrl: '',
  socials: [{ label: 'Instagram', href: 'https://www.instagram.com/majasticstudi0/' }],
  features: {
    customCursor: true,
    postProcessing: true,
    preloader: true,
    themeToggle: false,
    ambientAudio: false,
  },
} as const;