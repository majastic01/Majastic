import { z } from 'zod';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[0-9][0-9\s()-]{7,18}$/;

function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 8 || code === 11 || code === 12 || (code >= 14 && code <= 31) || code === 127) {
      return true;
    }
  }
  return false;
}

/**
 * Shared Zod validation schema matching the Majastic Studio inquiry form.
 * Supports either a valid email address or a phone/WhatsApp number in `contact`.
 */
export const inquirySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Nama minimal 2 karakter')
    .max(120)
    .refine((v) => !hasControlChars(v) && !/[<>]/.test(v), 'Nama mengandung karakter tidak valid'),
  contact: z
    .string()
    .trim()
    .min(5, 'Masukkan email atau nomor WhatsApp yang valid')
    .max(120)
    .refine(
      (v) => !hasControlChars(v) && (EMAIL_RE.test(v) || PHONE_RE.test(v)),
      'Format email atau nomor WhatsApp tidak valid'
    ),
  topic: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .refine((v) => !hasControlChars(v), 'Topik tidak valid'),
  message: z
    .string()
    .trim()
    .min(10, 'Detail proyek minimal 10 karakter')
    .max(2500)
    .refine((v) => !hasControlChars(v), 'Pesan mengandung karakter tidak valid'),
  // Honeypot anti-spam field — must stay empty for real humans
  website: z.string().max(0).optional().default(''),
});

export type InquiryPayload = z.infer<typeof inquirySchema>;
