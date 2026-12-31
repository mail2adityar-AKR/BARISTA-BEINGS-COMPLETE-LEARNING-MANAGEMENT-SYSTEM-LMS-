import { GoogleGenAI } from '@google/genai';
import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Security headers (iframe-safe)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Helper to check env vars without exposing secrets
const hasEnv = (name: string): boolean => Boolean(process.env[name] && process.env[name]!.trim().length > 0);

// Integration status endpoint — never fabricates connected states
app.get('/api/integrations/status', (_req, res) => {
  const razorpayConfigured = hasEnv('RAZORPAY_KEY_ID') && hasEnv('RAZORPAY_KEY_SECRET');
  const emailConfigured =
    hasEnv('SMTP_HOST') && hasEnv('SMTP_USER') && hasEnv('SMTP_PASS') && hasEnv('EMAIL_FROM');
  const whatsappConfigured = hasEnv('WHATSAPP_API_TOKEN') && hasEnv('WHATSAPP_PHONE_NUMBER_ID');
  const smsConfigured = hasEnv('SMS_API_KEY');
  const zoomConfigured = hasEnv('ZOOM_CLIENT_ID') && hasEnv('ZOOM_CLIENT_SECRET');
  const meetConfigured = hasEnv('GOOGLE_MEET_WORKSPACE_DOMAIN');
  const storageConfigured =
    hasEnv('STORAGE_BUCKET_NAME') &&
    hasEnv('STORAGE_ACCESS_KEY_ID') &&
    hasEnv('STORAGE_SECRET_ACCESS_KEY');

  res.json({
    integrations: [
      {
        id: 'razorpay',
        name: 'Razorpay Payment Gateway',
        category: 'Payments',
        configured: razorpayConfigured,
        mode: razorpayConfigured ? 'Configured (Live/Test Key Set)' : 'Not Configured',
        requiredEnvVars: ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET'],
        description:
          'Online INR fee collection with server-side HMAC-SHA256 webhook verification before marking invoices paid.',
      },
      {
        id: 'email',
        name: 'Email Notifications (SMTP)',
        category: 'Communication',
        configured: emailConfigured,
        mode: emailConfigured ? 'Configured' : 'Not Configured',
        requiredEnvVars: ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'EMAIL_FROM'],
        description:
          'Automated enrollment confirmations, class reminders, invoice receipts, and certificate issue notices.',
      },
      {
        id: 'whatsapp',
        name: 'WhatsApp Business API',
        category: 'Communication',
        configured: whatsappConfigured,
        mode: whatsappConfigured ? 'Configured' : 'Not Configured',
        requiredEnvVars: ['WHATSAPP_API_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID'],
        description: 'Batch updates, practical session reminders, and fee due alerts via Meta Cloud API.',
      },
      {
        id: 'sms',
        name: 'SMS Gateway',
        category: 'Communication',
        configured: smsConfigured,
        mode: smsConfigured ? 'Configured' : 'Not Configured',
        requiredEnvVars: ['SMS_API_KEY'],
        description: 'Fallback SMS alerts for attendance and examination notices.',
      },
      {
        id: 'video_meetings',
        name: 'Google Meet / Zoom Meetings',
        category: 'Live Classes',
        configured: zoomConfigured || meetConfigured,
        mode: zoomConfigured || meetConfigured ? 'Configured' : 'Not Configured',
        requiredEnvVars: ['ZOOM_CLIENT_ID', 'ZOOM_CLIENT_SECRET', 'GOOGLE_MEET_WORKSPACE_DOMAIN'],
        description:
          'Generates verified live session links when credentials are connected. Manual verified URLs can be entered in the scheduler.',
      },
      {
        id: 'object_storage',
        name: 'Cloud Object Storage (S3 / GCS / R2)',
        category: 'File Storage',
        configured: storageConfigured,
        mode: storageConfigured ? 'Configured' : 'Metadata Tracking Only',
        requiredEnvVars: [
          'STORAGE_BUCKET_NAME',
          'STORAGE_REGION',
          'STORAGE_ACCESS_KEY_ID',
          'STORAGE_SECRET_ACCESS_KEY',
        ],
        description:
          'Offloads large HD training videos, PDFs, and student submissions from the database with signed URLs.',
      },
    ],
  });
});

// Razorpay order creation — refuses to simulate payment success
const createOrderSchema = z.object({
  invoiceNumber: z.string().min(1).max(64),
  amountInr: z.number().positive().max(5000000),
});

app.post('/api/payments/razorpay/order', (req, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payment order request', details: parsed.error.flatten() });
    return;
  }

  if (!hasEnv('RAZORPAY_KEY_ID') || !hasEnv('RAZORPAY_KEY_SECRET')) {
    res.status(503).json({
      configured: false,
      status: 'not_configured',
      message:
        'Razorpay credentials are not configured on this server. Add RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and RAZORPAY_WEBHOOK_SECRET in environment secrets before collecting online payments.',
    });
    return;
  }

  res.status(200).json({
    configured: true,
    status: 'ready_for_checkout',
    message: 'Razorpay credentials detected. Connect server SDK checkout call to initiate payment.',
    amountPaise: Math.round(parsed.data.amountInr * 100),
    currency: 'INR',
    receipt: parsed.data.invoiceNumber,
  });
});

// Razorpay signature verification — timing-safe HMAC-SHA256 verification
const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(1).max(128),
  razorpay_payment_id: z.string().min(1).max(128),
  razorpay_signature: z.string().min(1).max(256),
});

app.post('/api/payments/razorpay/verify', (req, res) => {
  const parsed = verifyPaymentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ verified: false, error: 'Missing required payment verification fields.' });
    return;
  }

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    res.status(503).json({
      verified: false,
      error: 'Payment gateway secret is not configured. Payment cannot be verified.',
    });
    return;
  }

  const body = `${parsed.data.razorpay_order_id}|${parsed.data.razorpay_payment_id}`;
  const expected = crypto.createHmac('sha256', secret).update(body).digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(parsed.data.razorpay_signature, 'utf8');
  const verified =
    expectedBuf.length === receivedBuf.length && crypto.timingSafeEqual(expectedBuf, receivedBuf);

  if (!verified) {
    res.status(400).json({ verified: false, error: 'Invalid payment signature.' });
    return;
  }

  res.json({ verified: true, paymentId: parsed.data.razorpay_payment_id });
});

// Notification dispatch status — refuses to simulate external delivery
const dispatchSchema = z.object({
  channel: z.enum(['email', 'sms', 'whatsapp']),
  subject: z.string().min(1).max(180),
  recipientCount: z.number().int().positive().max(10000),
});

app.post('/api/notifications/dispatch', (req, res) => {
  const parsed = dispatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid notification dispatch request' });
    return;
  }

  const { channel } = parsed.data;
  const configured =
    channel === 'email'
      ? hasEnv('SMTP_HOST') && hasEnv('SMTP_USER') && hasEnv('SMTP_PASS')
      : channel === 'whatsapp'
        ? hasEnv('WHATSAPP_API_TOKEN') && hasEnv('WHATSAPP_PHONE_NUMBER_ID')
        : hasEnv('SMS_API_KEY');

  if (!configured) {
    res.status(503).json({
      delivered: false,
      channel,
      status: 'provider_not_configured',
      message: `${channel.toUpperCase()} provider credentials are not configured. Announcement has been saved in the in-app notification center only.`,
    });
    return;
  }

  res.json({
    delivered: false,
    channel,
    status: 'queued',
    message: `Credentials detected for ${channel}. Wire your provider transport handler to confirm external delivery.`,
  });
});

// Server-side AI Business Intelligence (Module 20)
const biQuerySchema = z.object({
  question: z.string().trim().min(3).max(600),
  dateRange: z.string().trim().min(2).max(120),
  metricsSnapshot: z.record(z.string(), z.unknown()),
});

app.post('/api/ai/bi-query', async (req, res) => {
  const parsed = biQuerySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid analytics question and date range.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable AI Business Intelligence reports.',
    });
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'You are the Business Intelligence reporting analyst for Barista Beings LMS. Answer ONLY using the exact JSON metrics snapshot provided. Never invent, extrapolate, or guess missing figures. Always state the date range analyzed, explain key metrics concisely, clearly distinguish actual snapshot numbers from any missing data, and never propose silently changing business records without administrator confirmation. Keep responses crisp, structured in plain prose and short bullet points.',
      input: `Date Range: ${parsed.data.dateRange}\nAuthorized Snapshot Data:\n${JSON.stringify(parsed.data.metricsSnapshot).slice(0, 14000)}\n\nQuestion: ${parsed.data.question}`,
    });

    res.json({
      answer: interaction.output_text || 'No analysis text was returned.',
      dateRange: parsed.data.dateRange,
      modelUsed: 'gemini-helium',
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('AI BI error:', err);
    const msg = err instanceof Error ? err.message : 'Upstream analytics request failed.';
    res.status(502).json({
      error: `Unable to generate AI BI report: ${msg}`,
    });
  }
});

// Mount Vite in dev or serve built assets in production
async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname);
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Barista Beings LMS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
