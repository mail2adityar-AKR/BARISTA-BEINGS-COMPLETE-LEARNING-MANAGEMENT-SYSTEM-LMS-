import { z } from 'zod';

export const inquirySchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(160),
  email: z.string().trim().email('Enter a valid email address').max(200),
  phone: z.string().trim().min(8, 'Enter a valid mobile number').max(40),
  location: z.string().trim().min(2, 'City or location is required').max(160),
  courseId: z.string().trim().min(1, 'Select a course').max(128),
  preferredMode: z.enum(['online', 'offline', 'hybrid']),
  preferredBatch: z.string().trim().max(160).optional().default('Next Available'),
  experience: z.string().trim().max(300).optional().default('None'),
  message: z.string().trim().max(1500).optional().default(''),
  consent: z.literal(true, { message: 'Consent is required to submit your inquiry' }),
});

export const courseSchema = z.object({
  title: z.string().trim().min(3).max(180),
  categoryId: z.string().trim().min(1).max(128),
  mode: z.enum(['online', 'offline', 'hybrid']),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced', 'Executive']),
  duration: z.string().trim().min(2).max(80),
  feeInr: z.number().min(0).max(5000000),
  summary: z.string().trim().min(10).max(400),
  description: z.string().trim().min(10).max(3000),
  published: z.boolean(),
});

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatDateShort(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function slugifyId(input: string, prefix = 'rec'): string {
  const clean = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${clean || 'item'}-${rand}`;
}

export function safeUrl(url: string | undefined): string {
  if (!url) return '#';
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '#';
  }
  return '#';
}

export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const sanitized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${sanitized.replace(/"/g, '""')}"`;
}

export function downloadCsv(filename: string, headers: string[], rows: unknown[][]): void {
  const csv = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
