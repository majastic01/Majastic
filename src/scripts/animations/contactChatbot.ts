import { SITE } from '@data/site';
import { prefersReducedMotion } from '../webgl/quality';

interface ShortcutLink {
  label: string;
  href: string;
}

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  options?: string[];
  showWaButton?: boolean;
  shortcut?: ShortcutLink;
}

interface ChatContext {
  topic: string;
  audience: string;
  type: string;
}

interface StoredQuota {
  used: number;
  resetAt: number;
}

export interface ContactChatbotHandle {
  cleanup: () => void;
  selectTopic: (rawTopic: string) => void;
}

const STORAGE_KEY = 'majastic_ai_quota_v2';
const WINDOW_24H_MS = 24 * 60 * 60 * 1000;
const MAX_MESSAGE_LEN = 500;
const SUMMON_DURATION_MS = 820;

const COPY = {
  id: {
    userTag: 'KAMU',
    welcome:
      'Halo Kak! 👋 Selamat datang di Majastic Studio. Aku maskot penjaga santai di sini — ada yang pengin ditanyain soal kami, kegiatan, atau rencana bikin website? Langsung ketik aja atau pilih topik di bawah ya! ✨',
    welcomeResting: (countdown: string) =>
      `Halo lagi Kak! ✨ Keenam kristal energi di perangkat ini sedang beristirahat dan bakal pulih dalam ${countdown}. Sambil menunggu, kamu tetap bisa langsung ngobrol dengan tim kami lewat WhatsApp di bawah ya!`,
    startOptions: ['Bikin Website', 'Kolaborasi / Edukasi', 'Tanya Studio & Game'],
    webAudiencePrompt:
      'Siap Kak! ✨ Untuk siapa kira-kira website ini bakal dibuat? (Atau langsung ketik detail idemu di bawah juga boleh!)',
    webAudienceOptions: ['Bisnis / UMKM', 'Instansi / Sekolah', 'Perusahaan / Brand', 'Personal / Portofolio'],
    webTypePrompt: 'Sip, kebayang nih! Jenis website seperti apa yang lagi dicari?',
    webTypeOptions: ['Company Profile', 'Sistem Web Custom', 'Landing Page', 'Toko Online / Katalog'],
    collabPrompt: 'Keren banget! 🙌 Bentuk kolaborasi atau kegiatan apa nih yang lagi direncanakan?',
    collabOptions: ['Ekskul / Workshop IT', 'Proyek Mitra Sekolah', 'Kolaborasi Media / Komunitas'],
    gameIntro:
      'Info singkat dulu ya Kak: divisi Majastic Games fokus pada IP internal kami yaitu "Kalawarsa" (fantasi Nusantara, 8 anggota internal) dan tidak menerima komisi pembuatan game dari luar. 🎮\n\nKalau penasaran soal perjalanan studio, kegiatan kami, atau butuh website — langsung tanyain aja di bawah ya!',
    readyPrompt: (remaining: number) =>
      `Siap, semua udah aku catat! ✅\nSekarang Kakak bebas tanya ide atau fitur (sisa kristal hari ini: ${remaining}), atau langsung kirim ringkasan ini ke tim lewat WhatsApp.`,
    quotaExhaustedReply: (countdown: string) =>
      `Keenam kristal energi di perangkat ini udah terpakai hari ini dan bakal pulih dalam ${countdown} ✨ Yuk klik tombol di bawah biar seluruh ringkasan diskusi ini langsung masuk ke tim Majastic lewat WhatsApp!`,
    quotaExhaustedSystem: (countdown: string) =>
      `6 kristal energi terpakai — pulih otomatis dalam ${countdown}.`,
    typingLabel: 'Merangkai jawaban',
    previewNote: 'Mode pratinjau lokal — balasan Gemini AI live aktif otomatis di Vercel.',
    shortcuts: {
      kalawarsa: { label: 'Lihat Detail Kalawarsa', href: '/kegiatan/kalawarsa' },
      epkl: { label: 'Lihat Proyek E-PKL', href: '/kegiatan/e-pkl' },
      ekskul: { label: 'Lihat Kegiatan Ekskul', href: '/kegiatan/ekskul-tefa-rpl' },
      sentry: { label: 'Lihat Majastic Sentry', href: '/kegiatan/majastic-sentry' },
      team: { label: 'Kenali Tim Majastic', href: '/team' },
    },
    fallbackReply: (userText: string, ctx: ChatContext) => {
      const lower = userText.toLowerCase();
      if (/harga|biaya|tarif|budget|bayar|berapa|price|cost/.test(lower)) {
        return 'Soal biaya nanti biar tim Majastic langsung hitungin detailnya lewat WhatsApp ya Kak, supaya pas dengan kebutuhan dan skalanya! ✨';
      }
      if (/bikin game|buat game|komisi game|order game|jasa game/.test(lower)) {
        return 'Untuk saat ini Majastic belum menerima komisi pembuatan game dari luar ya Kak — proyek game kami (Kalawarsa) sepenuhnya IP internal. Kalau soal website atau kolaborasi edukasi, aku siap bantu! 🎮';
      }
      if (/kalawarsa|game|nusantara|cerita/.test(lower)) {
        return 'Kalawarsa itu IP game internal Majastic berlatar era kerajaan Nusantara (pusat cerita awal di Pulau Jawa dengan 2 kerajaan besar) — sedang ditempa oleh 8 anggota internal kami! ✨';
      }
      if (/tim|siapa|orang|adri|nova|febian|founder/.test(lower)) {
        return 'Tim inti web Majastic terdiri dari Adri Hidayat (Founder & Web Developer), Nova Apriani (Project Manager), dan Febian Eldriano (UI/UX Designer). Profil lengkapnya bisa dilihat di halaman Tim ya Kak! 🙌';
      }
      if (/e-pkl|epkl|smk|majalengka|ekskul|tefa|sentry/.test(lower)) {
        return 'Kami punya rekam jejak nyata bareng SMKN 1 Majalengka lewat sistem E-PKL, pembimbingan Ekskul IT bareng TEFA RPL, serta sistem internal Majastic Sentry. Cek menu Kegiatan buat detail & fotonya ya Kak! 🚀';
      }
      const topicHint = ctx.type || ctx.topic || 'ide Kakak';
      return `Wah, catatan menarik banget buat ${topicHint}! 🔥 Biar lebih mantap dan dapet saran teknis yang pas, cuss langsung klik tombol WhatsApp di bawah ya biar tim Majastic ikut nimbrung.`;
    },
    waGreetingSummary: (ctx: ChatContext, history: string) =>
      `*Halo Tim Majastic,* 👋\nSaya ingin lanjut konsultasi dari Majastic AI di website.\n\n📋 *RINGKASAN TOPIK*\n• *Topik:* ${ctx.topic || 'Umum'}\n• *Audiens:* ${ctx.audience || '-'}\n• *Jenis:* ${ctx.type || '-'}\n\n💬 *DISKUSI TERAKHIR*\n${history || '(Belum ada pesan tambahan)'}\n\nMohon info lebih lanjut ya!`,
  },
  en: {
    userTag: 'YOU',
    welcome:
      'Hey there! 👋 Welcome to Majastic Studio. I’m your casual guardian mascot — anything you’d like to ask about our studio, activities, or website plans? Type away or pick a topic below! ✨',
    welcomeResting: (countdown: string) =>
      `Welcome back! ✨ All 6 energy crystals on this device are resting and recharge in ${countdown}. Meanwhile, feel free to chat directly with our team on WhatsApp below!`,
    startOptions: ['Build a Website', 'Partnership / Education', 'Ask About Studio & Game'],
    webAudiencePrompt: 'Awesome! ✨ Who is this website mainly for? (Or type your idea directly below anytime!)',
    webAudienceOptions: ['Business / SME', 'School / Institution', 'Company / Brand', 'Personal / Portfolio'],
    webTypePrompt: 'Got it! What kind of website are you looking to build?',
    webTypeOptions: ['Company Profile', 'Custom Web System', 'Landing Page', 'Store / Catalog'],
    collabPrompt: 'Love that! 🙌 What kind of partnership or program are you exploring?',
    collabOptions: ['IT Club / Workshop', 'School Partner Project', 'Media / Community Collab'],
    gameIntro:
      'Quick heads-up: Majastic Games focuses strictly on our internal Nusantara fantasy IP ("Kalawarsa", 8 internal members) and does not take external game commissions. 🎮\n\nFeel free to ask about our studio, activities, or web projects right below!',
    readyPrompt: (remaining: number) =>
      `All noted! ✅\nYou can now ask ideas or questions freely (crystals left today: ${remaining}), or send this summary straight to our team on WhatsApp.`,
    quotaExhaustedReply: (countdown: string) =>
      `All 6 energy crystals on this device are recharging for the next ${countdown} ✨ Tap below to forward this summary straight to our team on WhatsApp!`,
    quotaExhaustedSystem: (countdown: string) =>
      `6 energy crystals spent — recharges automatically in ${countdown}.`,
    typingLabel: 'Weaving a reply',
    previewNote: 'Local preview mode — live Gemini AI activates automatically on Vercel.',
    shortcuts: {
      kalawarsa: { label: 'Explore Kalawarsa', href: '/en/activities/kalawarsa' },
      epkl: { label: 'View E-PKL Case', href: '/en/activities/e-pkl' },
      ekskul: { label: 'View IT Club Program', href: '/en/activities/ekskul-tefa-rpl' },
      sentry: { label: 'View Majastic Sentry', href: '/en/activities/majastic-sentry' },
      team: { label: 'Meet the Team', href: '/en/team' },
    },
    fallbackReply: (userText: string, ctx: ChatContext) => {
      const lower = userText.toLowerCase();
      if (/price|cost|budget|fee|rate|quote|harga|biaya/.test(lower)) {
        return 'Our team handles tailored pricing directly on WhatsApp so it matches your exact scope! Tap the button below anytime. ✨';
      }
      if (/commission game|make a game|build a game|game project/.test(lower)) {
        return 'Majastic Games only develops our own internal IP (Kalawarsa) and doesn’t take external game commissions. Happy to help with web or education collaborations though! 🎮';
      }
      if (/kalawarsa|game|nusantara|story/.test(lower)) {
        return 'Kalawarsa is our ongoing internal Nusantara fantasy game IP centered around two major kingdoms in Java, crafted by an 8-person internal team! ✨';
      }
      if (/team|who|adri|nova|febian|founder/.test(lower)) {
        return 'Our core web team includes Adri Hidayat (Founder & Web Developer), Nova Apriani (Project Manager), and Febian Eldriano (UI/UX Designer). 🙌';
      }
      const topicHint = ctx.type || ctx.topic || 'your plan';
      return `Great note for ${topicHint}! 🔥 To get exact technical advice and next steps, hit the WhatsApp button below so our team can jump in.`;
    },
    waGreetingSummary: (ctx: ChatContext, history: string) =>
      `*Hi Majastic Team,* 👋\nI’d like to follow up from Majastic AI on your website.\n\n📋 *SUMMARY*\n• *Topic:* ${ctx.topic || 'General'}\n• *Audience:* ${ctx.audience || '-'}\n• *Type:* ${ctx.type || '-'}\n\n💬 *RECENT CHAT*\n${history || '(No extra messages yet)'}\n\nLooking forward to chatting!`,
  },
} as const;

function formatCountdown(resetAt: number, locale: 'id' | 'en'): string {
  const diffMs = Math.max(0, resetAt - Date.now());
  const totalMinutes = Math.max(1, Math.ceil(diffMs / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (locale === 'en') return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  return hours > 0 ? `${hours}j ${minutes}m` : `${minutes}m`;
}

function readStoredQuota(): StoredQuota {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { used: 0, resetAt: 0 };
    const parsed = JSON.parse(raw) as Partial<StoredQuota>;
    if (typeof parsed.used !== 'number' || typeof parsed.resetAt !== 'number') {
      return { used: 0, resetAt: 0 };
    }
    if (parsed.resetAt > 0 && Date.now() >= parsed.resetAt) {
      window.localStorage.removeItem(STORAGE_KEY);
      return { used: 0, resetAt: 0 };
    }
    return { used: Math.max(0, Math.floor(parsed.used)), resetAt: parsed.resetAt };
  } catch {
    return { used: 0, resetAt: 0 };
  }
}

function writeStoredQuota(state: StoredQuota): void {
  try {
    if (state.used <= 0 || state.resetAt <= Date.now()) {
      window.localStorage.removeItem(STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Graceful fallback when storage is unavailable
  }
}

function detectElement(text: string, branch: string): 'studio' | 'web' | 'game' {
  const lower = text.toLowerCase();
  if (/kalawarsa|game|nusantara|kerajaan/.test(lower) || branch === 'game') return 'game';
  if (/web|website|landing|e-pkl|epkl|sentry|ekskul|laravel|toko|company profile/.test(lower) || branch === 'web') {
    return 'web';
  }
  return 'studio';
}

function detectShortcut(text: string, locale: 'id' | 'en'): ShortcutLink | undefined {
  const lower = text.toLowerCase();
  const s = COPY[locale].shortcuts;
  if (/kalawarsa|kerajaan|game/.test(lower)) return s.kalawarsa;
  if (/e-pkl|epkl|pkl/.test(lower)) return s.epkl;
  if (/ekskul|eskul|tefa/.test(lower)) return s.ekskul;
  if (/sentry/.test(lower)) return s.sentry;
  if (/tim|team|adri|nova|febian|founder/.test(lower)) return s.team;
  return undefined;
}

function openWhatsAppWithText(text: string): void {
  try {
    const digits = atob(SITE.whatsappEncoded);
    if (!/^62\d{9,13}$/.test(digits)) return;
    window.open(
      `https://wa.me/${digits}?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  } catch {
    window.location.href = `mailto:${SITE.email}`;
  }
}

function createWaIcon(): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'currentColor');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'h-3.5 w-3.5 shrink-0');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute(
    'd',
    'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z'
  );
  svg.appendChild(path);
  return svg;
}

/**
 * Pure DOM (zero innerHTML) Frameless Arcane Oracle for `#contact`.
 * Features persistent expanding Nusantara circle, 6 energy crystals (24h device lock),
 * live keystroke resonance, word-by-word speaking cadence, and contextual shortcuts.
 */
export function bindContactChatbot(): ContactChatbotHandle {
  const root = document.querySelector<HTMLElement>('[data-chatbot]');
  if (!root) return { cleanup: () => {}, selectTopic: () => {} };

  const locale: 'id' | 'en' = root.dataset.locale === 'en' ? 'en' : 'id';
  const copy = COPY[locale];
  const maxQuota = Math.max(1, Number(root.dataset.maxQuota ?? '6'));
  const reduced = prefersReducedMotion();

  const summonBtn = root.querySelector<HTMLButtonElement>('[data-chat-summon]');
  const sealPrompt = root.querySelector<HTMLElement>('[data-seal-prompt]');
  const sealPromptText = root.querySelector<HTMLElement>('[data-seal-prompt-text]');
  const sealEnergyWrap = root.querySelector<HTMLElement>('[data-seal-energy-wrap]');
  const sealQuotaText = root.querySelector<HTMLElement>('[data-seal-quota-text]');
  const consoleEl = root.querySelector<HTMLElement>('[data-chat-console]');
  const sealCloseBtn = root.querySelector<HTMLButtonElement>('[data-chat-seal-close]');
  const messagesEl = root.querySelector<HTMLElement>('[data-chat-messages]');
  const formEl = root.querySelector<HTMLFormElement>('[data-chat-form]');
  const inputEl = root.querySelector<HTMLInputElement>('[data-chat-input]');
  const sendBtn = root.querySelector<HTMLButtonElement>('[data-chat-send]');
  const waHeaderBtn = root.querySelector<HTMLButtonElement>('[data-chat-wa-header]');
  const quotaPill = root.querySelector<HTMLElement>('[data-chat-quota-pill]');
  const mascotStatus = root.querySelector<HTMLElement>('[data-mascot-status]');
  const mascotStatusText = root.querySelector<HTMLElement>('[data-mascot-status-text]');
  const mascotDot = root.querySelector<HTMLElement>('[data-mascot-dot]');
  const modeBanner = root.querySelector<HTMLElement>('[data-chat-mode-banner]');
  const crystalNodes = Array.from(root.querySelectorAll<HTMLElement>('[data-crystal-idx]'));

  if (!summonBtn || !consoleEl || !messagesEl || !formEl || !inputEl || !sendBtn) {
    return { cleanup: () => {}, selectTopic: () => {} };
  }

  const sealedPrefix = sealEnergyWrap?.dataset.sealedPrefix ?? 'Energy';
  const cooldownPrefix = quotaPill?.dataset.cooldownPrefix ?? 'Back in';
  const phReady = inputEl.dataset.placeholderReady ?? '';
  const phEmpty = inputEl.dataset.placeholderEmpty ?? '';
  const waCtaLabel = inputEl.dataset.waCta ?? 'WhatsApp';
  const statusIdle = mascotStatus?.dataset.statusIdle ?? '';
  const statusTyping = mascotStatus?.dataset.statusTyping ?? '';
  const statusThinking = mascotStatus?.dataset.statusThinking ?? '';
  const statusSpeaking = mascotStatus?.dataset.statusSpeaking ?? '';
  const statusResting = mascotStatus?.dataset.statusResting ?? '';

  let stored = readStoredQuota();
  let messages: ChatMessage[] = [];
  let hasInitializedThread = false;
  let guidedStep = 0;
  let flowBranch: 'web' | 'collab' | 'game' | '' = '';
  const context: ChatContext = { topic: '', audience: '', type: '' };
  let isLoading = false;
  let previewModeShown = false;

  let summonTimer: number | null = null;
  let delayTimer: number | null = null;
  let typingDebounceTimer: number | null = null;
  let streamTimer: number | null = null;
  let countdownInterval: number | null = null;

  const getRemaining = (): number => {
    if (stored.resetAt > 0 && Date.now() >= stored.resetAt) {
      stored = { used: 0, resetAt: 0 };
      writeStoredQuota(stored);
    }
    return Math.max(0, maxQuota - stored.used);
  };

  const setMascotMood = (mood: 'idle' | 'thinking' | 'speaking' | 'resting') => {
    root.dataset.mascotMood = mood;
    if (mascotStatusText) {
      if (mood === 'thinking') mascotStatusText.textContent = statusThinking;
      else if (mood === 'speaking') mascotStatusText.textContent = statusSpeaking;
      else if (mood === 'resting') mascotStatusText.textContent = statusResting;
      else mascotStatusText.textContent = root.dataset.mascotTyping === 'true' ? statusTyping : statusIdle;
    }
    if (mascotDot) {
      mascotDot.className =
        mood === 'resting'
          ? 'h-1.5 w-1.5 rounded-full bg-[#d4c27f]'
          : mood === 'thinking' || mood === 'speaking'
            ? 'h-1.5 w-1.5 rounded-full bg-[#a9f3f8] animate-pulse'
            : 'h-1.5 w-1.5 rounded-full bg-emerald-400';
    }
  };

  const syncCrystals = (remaining: number) => {
    for (const node of crystalNodes) {
      const idx = Number(node.dataset.crystalIdx ?? '0');
      node.dataset.lit = idx < remaining ? 'true' : 'false';
    }
  };

  const updateControls = () => {
    const remaining = getRemaining();
    const locked = remaining <= 0;
    const countdown = locked && stored.resetAt > 0 ? formatCountdown(stored.resetAt, locale) : '';

    syncCrystals(remaining);

    if (sealQuotaText) {
      sealQuotaText.textContent = locked
        ? `${cooldownPrefix} ${countdown}`
        : `${sealedPrefix}: ${remaining}/${maxQuota}`;
    }

    if (quotaPill) {
      quotaPill.textContent = locked
        ? `${cooldownPrefix} ${countdown}`
        : `${remaining}/${maxQuota}`;
      quotaPill.className = locked
        ? 'font-[family-name:var(--font-mono)] text-[10px] tracking-[0.08em] text-[#e6c989]'
        : 'font-[family-name:var(--font-mono)] text-[10px] tracking-[0.08em] text-[#ccf8fb]';
    }

    if (locked && !isLoading) {
      root.dataset.mascotElement = 'gold';
      setMascotMood('resting');
    } else if (!isLoading && root.dataset.mascotMood === 'resting') {
      root.dataset.mascotElement = 'studio';
      setMascotMood('idle');
    }

    const canType = !locked && !isLoading;
    inputEl.disabled = !canType;
    sendBtn.disabled = !canType;
    inputEl.placeholder = locked ? phEmpty : phReady;
  };

  const scrollToBottom = () => {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  };

  const sendSummaryToWa = () => {
    const history = messages
      .filter((m) => m.role !== 'system' && !m.options && !m.showWaButton)
      .slice(-4)
      .map((m) => `[${m.role === 'user' ? 'USER' : 'AI'}]: ${m.content}`)
      .join('\n');
    openWhatsAppWithText(copy.waGreetingSummary(context, history));
  };

  const showPreviewBanner = () => {
    if (!modeBanner || previewModeShown) return;
    previewModeShown = true;
    modeBanner.textContent = copy.previewNote;
    modeBanner.classList.remove('hidden');
  };

  const stopStream = () => {
    if (streamTimer !== null) {
      window.clearInterval(streamTimer);
      streamTimer = null;
    }
  };

  const renderMessages = (animateLatestAssistant = false) => {
    stopStream();
    const frag = document.createDocumentFragment();
    let streamTargetEl: HTMLElement | null = null;
    let streamFullText = '';

    messages.forEach((msg, index) => {
      const isLast = index === messages.length - 1;
      const wrapper = document.createElement('div');
      wrapper.className = 'oracle-entry-enter flex w-full flex-col gap-3';

      if (msg.role === 'system') {
        const line = document.createElement('p');
        line.className =
          'mx-auto rounded-full border border-[#d4c27f]/25 bg-[#d4c27f]/10 px-3.5 py-1 text-center font-[family-name:var(--font-mono)] text-[10px] tracking-[0.06em] text-[#e6c989]';
        line.textContent = msg.content;
        wrapper.appendChild(line);
      } else if (msg.role === 'user') {
        // Frameless right-aligned spoken cue with hairline cyan bar (NO bubble box!)
        const userWrap = document.createElement('div');
        userWrap.className = 'ml-auto flex max-w-[85%] flex-col items-end gap-1 border-r-2 border-[#a9f3f8]/50 pr-3.5 text-right';

        const tag = document.createElement('span');
        tag.className =
          'font-[family-name:var(--font-mono)] text-[9.5px] tracking-[0.18em] text-[#a9f3f8]/70 uppercase';
        tag.textContent = copy.userTag;

        const textEl = document.createElement('p');
        textEl.className = 'whitespace-pre-wrap font-[family-name:var(--font-display)] text-[14px] leading-relaxed text-[#ccf8fb]';
        textEl.textContent = msg.content;

        userWrap.appendChild(tag);
        userWrap.appendChild(textEl);
        wrapper.appendChild(userWrap);
      } else {
        // Frameless Illuminated Oracle Voice — pure typography floating over starry sky
        const oracleWrap = document.createElement('div');
        oracleWrap.className = isLast
          ? 'mx-auto flex w-full max-w-[96%] flex-col items-center space-y-2.5 text-center'
          : 'mx-auto flex w-full max-w-[94%] flex-col items-center space-y-2 text-center opacity-70 transition-opacity hover:opacity-95';

        const textEl = document.createElement('p');
        textEl.className = isLast
          ? 'whitespace-pre-wrap font-[family-name:var(--font-display)] text-[15px] leading-[1.7] font-normal text-[#f4f1ea] sm:text-[15.5px]'
          : 'whitespace-pre-wrap font-[family-name:var(--font-sans)] text-[13.5px] leading-[1.65] text-[#c7c2b8]';

        if (animateLatestAssistant && isLast && !reduced) {
          textEl.textContent = '';
          streamTargetEl = textEl;
          streamFullText = msg.content;
        } else {
          textEl.textContent = msg.content;
        }

        oracleWrap.appendChild(textEl);
        wrapper.appendChild(oracleWrap);
      }

      // Sleek floating quick-topic sigil pills
      if (msg.options && msg.options.length > 0 && getRemaining() > 0) {
        const optsWrap = document.createElement('div');
        optsWrap.className = 'flex flex-wrap items-center justify-center gap-2 pt-1';
        msg.options.forEach((label) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className =
            'cursor-pointer rounded-full border border-[#a9f3f8]/30 bg-[#07111a]/70 px-3.5 py-1.5 font-[family-name:var(--font-display)] text-xs font-medium text-[#ccf8fb] transition-all hover:-translate-y-0.5 hover:border-[#a9f3f8]/70 hover:bg-[#0f2433]/90 hover:text-white';
          btn.textContent = label;
          btn.addEventListener('click', () => handleOptionClick(label));
          optsWrap.appendChild(btn);
        });
        wrapper.appendChild(optsWrap);
      }

      // Contextual shortcut & WhatsApp floating actions
      if (msg.shortcut || msg.showWaButton) {
        const actionsWrap = document.createElement('div');
        actionsWrap.className = 'flex flex-wrap items-center justify-center gap-2.5 pt-1';

        if (msg.shortcut) {
          const link = document.createElement('a');
          link.href = msg.shortcut.href;
          link.className =
            'inline-flex items-center gap-1.5 rounded-full border border-[#d4c27f]/35 bg-[#120f08]/75 px-3.5 py-1.5 font-[family-name:var(--font-display)] text-xs font-medium text-[#e6c989] transition-colors hover:border-[#d4c27f]/75 hover:text-white';
          const lbl = document.createElement('span');
          lbl.textContent = msg.shortcut.label;
          const arr = document.createElement('span');
          arr.setAttribute('aria-hidden', 'true');
          arr.textContent = '→';
          link.appendChild(lbl);
          link.appendChild(arr);
          actionsWrap.appendChild(link);
        }

        if (msg.showWaButton) {
          const waBtn = document.createElement('button');
          waBtn.type = 'button';
          waBtn.className =
            'inline-flex cursor-pointer items-center gap-2 rounded-full border border-emerald-400/45 bg-emerald-500/15 px-4 py-1.5 font-[family-name:var(--font-display)] text-xs font-semibold text-emerald-200 transition-colors hover:border-emerald-300/75 hover:bg-emerald-500/25 hover:text-white';
          waBtn.appendChild(createWaIcon());
          const txt = document.createElement('span');
          txt.textContent = waCtaLabel;
          waBtn.appendChild(txt);
          waBtn.addEventListener('click', sendSummaryToWa);
          actionsWrap.appendChild(waBtn);
        }

        wrapper.appendChild(actionsWrap);
      }

      frag.appendChild(wrapper);
    });

    if (isLoading) {
      const typingRow = document.createElement('div');
      typingRow.className = 'oracle-entry-enter flex items-center justify-center gap-2 py-2 font-[family-name:var(--font-mono)] text-[11px] tracking-[0.12em] text-[#a9f3f8]/80 uppercase';
      typingRow.setAttribute('aria-label', copy.typingLabel);

      const dots = document.createElement('span');
      dots.className = 'inline-flex items-center gap-1';
      for (let i = 0; i < 3; i++) {
        const d = document.createElement('span');
        d.className = 'oracle-typing-dot h-1.5 w-1.5 rounded-full bg-[#a9f3f8]';
        dots.appendChild(d);
      }
      const label = document.createElement('span');
      label.textContent = copy.typingLabel;

      typingRow.appendChild(dots);
      typingRow.appendChild(label);
      frag.appendChild(typingRow);
    }

    messagesEl.replaceChildren(frag);
    scrollToBottom();

    // Smooth word-by-word Oracle speech streaming
    if (streamTargetEl && streamFullText) {
      const target: HTMLElement = streamTargetEl;
      const words = streamFullText.split(/(\s+)/);
      let cursor = 0;
      setMascotMood('speaking');
      streamTimer = window.setInterval(() => {
        cursor = Math.min(words.length, cursor + 2);
        target.textContent = words.slice(0, cursor).join('');
        scrollToBottom();
        if (cursor >= words.length) {
          stopStream();
          setMascotMood(getRemaining() <= 0 ? 'resting' : 'idle');
        }
      }, 34);
    }
  };

  const clearOldOptions = () => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].options) {
        messages[i] = { ...messages[i], options: undefined };
      }
    }
  };

  const initThreadIfNeeded = () => {
    if (hasInitializedThread) return;
    hasInitializedThread = true;

    const remaining = getRemaining();
    if (remaining <= 0) {
      const countdown = formatCountdown(stored.resetAt || Date.now() + WINDOW_24H_MS, locale);
      messages = [
        {
          role: 'assistant',
          content: copy.welcomeResting(countdown),
          showWaButton: true,
        },
      ];
    } else {
      messages = [
        {
          role: 'assistant',
          content: copy.welcome,
          options: [...copy.startOptions],
        },
      ];
    }
    updateControls();
    renderMessages(true);
  };

  const pushGuidedDelayed = (msg: ChatMessage, nextStep: number) => {
    isLoading = true;
    setMascotMood('thinking');
    updateControls();
    renderMessages(false);

    if (delayTimer !== null) window.clearTimeout(delayTimer);
    delayTimer = window.setTimeout(() => {
      delayTimer = null;
      isLoading = false;
      guidedStep = nextStep;
      messages.push(msg);
      updateControls();
      renderMessages(true);
      if (getRemaining() > 0) inputEl.focus({ preventScroll: true });
    }, 340);
  };

  const handleOptionClick = (optionLabel: string) => {
    if (isLoading) return;
    clearOldOptions();
    messages.push({ role: 'user', content: optionLabel });

    if (guidedStep === 0) {
      context.topic = optionLabel;
      if (optionLabel === copy.startOptions[0]) {
        flowBranch = 'web';
        root.dataset.mascotElement = 'web';
        pushGuidedDelayed(
          { role: 'assistant', content: copy.webAudiencePrompt, options: [...copy.webAudienceOptions] },
          1
        );
      } else if (optionLabel === copy.startOptions[1]) {
        flowBranch = 'collab';
        root.dataset.mascotElement = 'web';
        pushGuidedDelayed(
          { role: 'assistant', content: copy.collabPrompt, options: [...copy.collabOptions] },
          1
        );
      } else {
        flowBranch = 'game';
        context.type = optionLabel;
        root.dataset.mascotElement = 'game';
        pushGuidedDelayed(
          {
            role: 'assistant',
            content: copy.gameIntro,
            shortcut: copy.shortcuts.kalawarsa,
            showWaButton: true,
          },
          3
        );
      }
      return;
    }

    if (guidedStep === 1 && flowBranch === 'web') {
      context.audience = optionLabel;
      pushGuidedDelayed(
        { role: 'assistant', content: copy.webTypePrompt, options: [...copy.webTypeOptions] },
        2
      );
      return;
    }

    if (guidedStep === 1 && flowBranch === 'collab') {
      context.type = optionLabel;
      pushGuidedDelayed(
        {
          role: 'assistant',
          content: copy.readyPrompt(getRemaining()),
          shortcut: copy.shortcuts.ekskul,
          showWaButton: true,
        },
        3
      );
      return;
    }

    if (guidedStep === 2 && flowBranch === 'web') {
      context.type = optionLabel;
      pushGuidedDelayed(
        { role: 'assistant', content: copy.readyPrompt(getRemaining()), showWaButton: true },
        3
      );
    }
  };

  const finishSummon = (pendingTopic?: string) => {
    root.dataset.chatState = 'open';
    consoleEl.removeAttribute('aria-hidden');
    if (sealPromptText && sealPrompt?.dataset.promptIdle) {
      sealPromptText.textContent = sealPrompt.dataset.promptIdle;
    }
    initThreadIfNeeded();
    if (pendingTopic && getRemaining() > 0 && guidedStep === 0) {
      handleOptionClick(pendingTopic);
    } else if (getRemaining() > 0) {
      inputEl.focus({ preventScroll: true });
    }
  };

  const summonMascot = (pendingTopic?: string) => {
    const state = root.dataset.chatState;
    if (state === 'open') {
      if (pendingTopic && getRemaining() > 0 && guidedStep === 0) {
        handleOptionClick(pendingTopic);
      }
      return;
    }
    if (state === 'summoning') return;

    if (reduced) {
      finishSummon(pendingTopic);
      return;
    }

    root.dataset.chatState = 'summoning';
    if (sealPromptText && sealPrompt?.dataset.promptSummoning) {
      sealPromptText.textContent = sealPrompt.dataset.promptSummoning;
    }

    if (summonTimer !== null) window.clearTimeout(summonTimer);
    summonTimer = window.setTimeout(() => {
      summonTimer = null;
      finishSummon(pendingTopic);
    }, SUMMON_DURATION_MS);
  };

  const sealConsole = () => {
    stopStream();
    if (summonTimer !== null) {
      window.clearTimeout(summonTimer);
      summonTimer = null;
    }
    root.dataset.chatState = 'sealed';
    root.dataset.mascotTyping = 'false';
    consoleEl.setAttribute('aria-hidden', 'true');
    updateControls();
  };

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    if (isLoading) return;

    const text = inputEl.value.trim().slice(0, MAX_MESSAGE_LEN);
    if (!text) return;

    inputEl.value = '';
    root.dataset.mascotTyping = 'false';
    clearOldOptions();

    const remainingBefore = getRemaining();
    if (remainingBefore <= 0) {
      const countdown = formatCountdown(stored.resetAt || Date.now() + WINDOW_24H_MS, locale);
      messages.push({ role: 'user', content: text });
      messages.push({
        role: 'assistant',
        content: copy.quotaExhaustedReply(countdown),
        showWaButton: true,
      });
      updateControls();
      renderMessages(true);
      return;
    }

    root.dataset.mascotElement = detectElement(text, flowBranch);

    const historyToSend = messages
      .filter((m) => (m.role === 'user' || m.role === 'assistant') && !m.options)
      .slice(-6)
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

    messages.push({ role: 'user', content: text });
    isLoading = true;
    setMascotMood('thinking');
    updateControls();
    renderMessages(false);

    let replyText: string;
    let usedFallback = false;
    let serverRemaining: number | undefined;
    let serverResetAt: number | undefined;

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 16_000);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: text,
          locale,
          context,
          history: historyToSend,
        }),
      });

      if (response.status === 404 || response.status === 503) {
        usedFallback = true;
        replyText = copy.fallbackReply(text, context);
      } else {
        const data = (await response.json()) as {
          reply?: string;
          remaining?: number;
          resetAt?: number;
        };
        if (typeof data.remaining === 'number') serverRemaining = data.remaining;
        if (typeof data.resetAt === 'number') serverResetAt = data.resetAt;
        replyText = data.reply?.trim() || copy.fallbackReply(text, context);
      }
    } catch {
      usedFallback = true;
      replyText = copy.fallbackReply(text, context);
    } finally {
      window.clearTimeout(timeoutId);
    }

    const now = Date.now();
    if (typeof serverRemaining === 'number') {
      stored = {
        used: Math.max(0, maxQuota - serverRemaining),
        resetAt: serverResetAt && serverResetAt > now ? serverResetAt : stored.resetAt || now + WINDOW_24H_MS,
      };
    } else {
      const nextUsed = Math.min(maxQuota, stored.used + 1);
      const nextResetAt = stored.resetAt > now ? stored.resetAt : now + WINDOW_24H_MS;
      stored = { used: nextUsed, resetAt: nextResetAt };
    }
    writeStoredQuota(stored);

    if (usedFallback) showPreviewBanner();

    isLoading = false;
    const remainingAfter = getRemaining();
    const shortcut = detectShortcut(`${text} ${replyText}`, locale);
    messages.push({
      role: 'assistant',
      content: replyText,
      shortcut,
      showWaButton: remainingAfter === 0 || /whatsapp|wa\b|harga|biaya/i.test(replyText),
    });

    if (remainingAfter === 0) {
      const countdown = formatCountdown(stored.resetAt, locale);
      messages.push({
        role: 'system',
        content: copy.quotaExhaustedSystem(countdown),
      });
    }

    updateControls();
    renderMessages(true);
  };

  // Live keystroke resonance — mascot & magic circle react softly as the visitor types
  const onInput = () => {
    if (isLoading || getRemaining() <= 0) return;
    const hasText = inputEl.value.trim().length > 0;
    root.dataset.mascotTyping = hasText ? 'true' : 'false';
    if (root.dataset.mascotMood === 'idle') {
      setMascotMood('idle');
    }
    if (typingDebounceTimer !== null) window.clearTimeout(typingDebounceTimer);
    if (hasText) {
      typingDebounceTimer = window.setTimeout(() => {
        typingDebounceTimer = null;
        root.dataset.mascotTyping = 'false';
        if (root.dataset.mascotMood === 'idle') setMascotMood('idle');
      }, 650);
    }
  };

  const selectTopic = (rawTopic: string) => {
    const normalized = rawTopic.toLowerCase();
    const chosen = normalized.includes('game')
      ? copy.startOptions[2]
      : normalized.includes('kolab') || normalized.includes('partner') || normalized.includes('eduk')
        ? copy.startOptions[1]
        : copy.startOptions[0];
    summonMascot(chosen);
  };

  const onSummonClick = () => summonMascot();
  const onSealCloseClick = () => sealConsole();
  const onWaHeaderClick = () => sendSummaryToWa();

  summonBtn.addEventListener('click', onSummonClick);
  sealCloseBtn?.addEventListener('click', onSealCloseClick);
  waHeaderBtn?.addEventListener('click', onWaHeaderClick);
  formEl.addEventListener('submit', handleSubmit);
  inputEl.addEventListener('input', onInput);

  countdownInterval = window.setInterval(() => {
    if (stored.resetAt > 0) updateControls();
  }, 30_000);

  updateControls();

  return {
    selectTopic,
    cleanup: () => {
      stopStream();
      if (summonTimer !== null) window.clearTimeout(summonTimer);
      if (delayTimer !== null) window.clearTimeout(delayTimer);
      if (typingDebounceTimer !== null) window.clearTimeout(typingDebounceTimer);
      if (countdownInterval !== null) window.clearInterval(countdownInterval);
      summonBtn.removeEventListener('click', onSummonClick);
      sealCloseBtn?.removeEventListener('click', onSealCloseClick);
      waHeaderBtn?.removeEventListener('click', onWaHeaderClick);
      formEl.removeEventListener('submit', handleSubmit);
      inputEl.removeEventListener('input', onInput);
    },
  };
}
