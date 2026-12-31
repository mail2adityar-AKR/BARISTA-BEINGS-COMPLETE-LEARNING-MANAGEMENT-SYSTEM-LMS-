import { GoogleGenAI } from '@google/genai';
import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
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

const hasEnv = (name: string): boolean => Boolean(process.env[name] && process.env[name]!.trim().length > 0);

// ==================== SECURE ROLE-BASED AUTH & SESSION ENGINE ====================

type PortalRole = 'super_admin' | 'admin' | 'teacher' | 'staff' | 'student' | 'branch_manager';

interface ServerUserRecord {
  id: string;
  email: string;
  name: string;
  role: PortalRole;
  branchId?: string;
  linkedEntityId?: string;
  passwordHash: string; // salt:scryptHex
  mustChangePassword: boolean;
  isDemo: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

interface ResetTokenRecord {
  userId: string;
  tokenHash: string;
  expiresAt: number;
}

interface ServerAuthEvent {
  id: string;
  actorEmail: string;
  role: string;
  action: string;
  detail: string;
  timestamp: string;
}

// Signing secret uses env var when configured, otherwise strong random in-memory secret per server boot
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours

const usersByEmail = new Map<string, ServerUserRecord>();
const resetTokens = new Map<string, ResetTokenRecord>();
const revokedTokenIds = new Set<string>();
const serverAuthLogs: ServerAuthEvent[] = [];

const ROLE_DIRECTORY: {
  role: PortalRole;
  slug: string;
  label: string;
  defaultName: string;
  defaultEmail: string;
  branchId?: string;
  linkedEntityId?: string;
  scopeSummary: string;
}[] = [
  {
    role: 'super_admin',
    slug: 'super-admin',
    label: 'Super Admin',
    defaultName: 'Aditya Rao (Super Admin)',
    defaultEmail: 'superadmin@baristabeings.demo',
    scopeSummary: 'Full organization-wide control, system readiness, pricing approvals & demo resets.',
  },
  {
    role: 'admin',
    slug: 'admin',
    label: 'Admin',
    defaultName: 'Priya Menon (Institute Admin)',
    defaultEmail: 'admin@baristabeings.demo',
    scopeSummary: 'Institute administration, courses, pricing, CRM, finance, HR, inventory & reports.',
  },
  {
    role: 'teacher',
    slug: 'teacher',
    label: 'Teacher / Trainer',
    defaultName: 'Rohan Kulkarni (Lead Trainer)',
    defaultEmail: 'trainer@baristabeings.demo',
    branchId: 'br-mum',
    linkedEntityId: 'trn-1',
    scopeSummary: 'Assigned courses, batches, attendance, skill passports, cupping & video reviews.',
  },
  {
    role: 'staff',
    slug: 'staff',
    label: 'Staff',
    defaultName: 'Ananya Joshi (Admissions Staff)',
    defaultEmail: 'staff@baristabeings.demo',
    branchId: 'br-mum',
    linkedEntityId: 'stf-3',
    scopeSummary: 'Assigned tasks, inquiries, follow-ups, registrations, fee logs, tickets & leaves.',
  },
  {
    role: 'student',
    slug: 'student',
    label: 'Student',
    defaultName: 'Aarav Sharma (Student)',
    defaultEmail: 'student@baristabeings.demo',
    branchId: 'br-mum',
    linkedEntityId: 'stu-1',
    scopeSummary: 'Own enrolled courses, lessons, assignments, quizzes, skill passport, invoices & certs.',
  },
  {
    role: 'branch_manager',
    slug: 'branch-manager',
    label: 'Branch Manager',
    defaultName: 'Karan Desai (Mumbai Manager)',
    defaultEmail: 'branch.mumbai@baristabeings.demo',
    branchId: 'br-mum',
    linkedEntityId: 'br-mum',
    scopeSummary: 'Assigned branch operations, students, trainers, staff, inventory, revenue & expenses.',
  },
];

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function signSessionToken(user: ServerUserRecord, demoMode: boolean): string {
  const payload = {
    jti: crypto.randomUUID(),
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    branchId: user.branchId,
    linkedEntityId: user.linkedEntityId,
    mustChangePassword: user.mustChangePassword,
    isDemo: user.isDemo,
    demoMode,
    iat: Date.now(),
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

interface VerifiedSession {
  jti: string;
  sub: string;
  email: string;
  name: string;
  role: PortalRole;
  branchId?: string;
  linkedEntityId?: string;
  mustChangePassword: boolean;
  isDemo: boolean;
  demoMode: boolean;
  exp: number;
}

function verifySessionToken(token: string): VerifiedSession | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const sigBuf = Buffer.from(sig, 'utf8');
  if (expectedBuf.length !== sigBuf.length || !crypto.timingSafeEqual(expectedBuf, sigBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as VerifiedSession;
    if (!parsed.exp || Date.now() > parsed.exp || revokedTokenIds.has(parsed.jti)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function logServerEvent(actorEmail: string, role: string, action: string, detail: string) {
  serverAuthLogs.unshift({
    id: `sal-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    actorEmail,
    role,
    action,
    detail,
    timestamp: new Date().toISOString(),
  });
  if (serverAuthLogs.length > 200) serverAuthLogs.length = 200;
}

function seedDemoUsersWithPassword(password: string, mustChange = false) {
  const now = new Date().toISOString();
  ROLE_DIRECTORY.forEach((meta) => {
    const existing = usersByEmail.get(meta.defaultEmail);
    usersByEmail.set(meta.defaultEmail, {
      id: existing?.id || `usr-${meta.slug}`,
      email: meta.defaultEmail,
      name: meta.defaultName,
      role: meta.role,
      branchId: meta.branchId,
      linkedEntityId: meta.linkedEntityId,
      passwordHash: hashPassword(password),
      mustChangePassword: mustChange,
      isDemo: true,
      active: true,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    });
  });
}

// If DEMO_PORTAL_PASSWORD env var is configured, bootstrap accounts immediately on server start.
// Otherwise users claim/set the password once via the inline first-run setup form (no hardcoded secret).
if (hasEnv('DEMO_PORTAL_PASSWORD')) {
  seedDemoUsersWithPassword(process.env.DEMO_PORTAL_PASSWORD!.trim(), false);
}

// Simple in-memory rate limiter for auth routes
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxRequests = 15, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

interface AuthedRequest extends Request {
  session?: VerifiedSession;
}

function requireAuth(allowedRoles?: PortalRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
      return;
    }
    const verified = verifySessionToken(token);
    if (!verified) {
      res.status(401).json({ error: 'Your session expired or is invalid. Please sign in again.' });
      return;
    }
    if (allowedRoles && !allowedRoles.includes(verified.role)) {
      logServerEvent(verified.email, verified.role, 'access_denied', `Blocked from ${req.method} ${req.path}`);
      res.status(403).json({
        error: `Access restricted. Role "${verified.role.replace('_', ' ')}" is not authorized for this resource.`,
      });
      return;
    }
    req.session = verified;
    next();
  };
}

function sanitizeUser(u: ServerUserRecord) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    branchId: u.branchId,
    linkedEntityId: u.linkedEntityId,
    mustChangePassword: u.mustChangePassword,
    isDemo: u.isDemo,
    active: u.active,
  };
}

// Public auth directory (emails/roles only — zero passwords or hashes ever exposed)
app.get('/api/auth/status', (_req, res) => {
  const initialized = usersByEmail.size > 0;
  res.json({
    initialized,
    envPasswordConfigured: hasEnv('DEMO_PORTAL_PASSWORD'),
    demoModeEnabled: true,
    roles: ROLE_DIRECTORY.map((r) => ({
      role: r.role,
      slug: r.slug,
      label: r.label,
      email: r.defaultEmail,
      name: r.defaultName,
      branchId: r.branchId,
      scopeSummary: r.scopeSummary,
    })),
  });
});

// One-time secure first-run bootstrap (locks itself once accounts exist or when env password is set)
const bootstrapSchema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
  requireChangeOnFirstLogin: z.boolean().optional(),
});

app.post('/api/auth/bootstrap', (req, res) => {
  const clientIp = req.ip || 'unknown';
  if (!checkRateLimit(`bootstrap:${clientIp}`, 10, 60_000)) {
    res.status(429).json({ error: 'Too many setup attempts. Please wait a minute and try again.' });
    return;
  }
  if (hasEnv('DEMO_PORTAL_PASSWORD')) {
    res.status(409).json({ error: 'Portal credentials are managed by server environment configuration.' });
    return;
  }
  if (usersByEmail.size > 0) {
    res.status(409).json({ error: 'Demo role accounts are already initialized.' });
    return;
  }
  const parsed = bootstrapSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password.' });
    return;
  }
  seedDemoUsersWithPassword(parsed.data.password, Boolean(parsed.data.requireChangeOnFirstLogin));
  logServerEvent('system-bootstrap', 'super_admin', 'bootstrap_accounts', 'Initialized 6 hashed role accounts via first-run setup.');
  res.json({
    initialized: true,
    message: 'All 6 role accounts have been securely initialized with hashed passwords.',
  });
});

// Independent role login endpoint
const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(128),
  expectedRole: z.enum(['super_admin', 'admin', 'teacher', 'staff', 'student', 'branch_manager']).optional(),
});

app.post('/api/auth/login', (req, res) => {
  const clientIp = req.ip || 'unknown';
  const emailKey = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!checkRateLimit(`login:${clientIp}:${emailKey}`, 12, 60_000)) {
    res.status(429).json({ error: 'Too many sign-in attempts. Please wait a minute before retrying.' });
    return;
  }
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid email address and password.' });
    return;
  }
  if (usersByEmail.size === 0) {
    res.status(503).json({
      error: 'Portal accounts are not initialized yet. Complete the first-run setup form to set demo passwords.',
      needsBootstrap: true,
    });
    return;
  }
  const record = usersByEmail.get(parsed.data.email.toLowerCase());
  if (!record || !record.active || !verifyPassword(parsed.data.password, record.passwordHash)) {
    logServerEvent(parsed.data.email.toLowerCase(), 'unknown', 'login_failed', 'Invalid credentials');
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  if (parsed.data.expectedRole && record.role !== parsed.data.expectedRole) {
    logServerEvent(record.email, record.role, 'login_role_mismatch', `Attempted ${parsed.data.expectedRole} portal`);
    res.status(403).json({
      error: `This account belongs to the ${record.role.replace('_', ' ')} role and cannot sign in to the ${parsed.data.expectedRole.replace('_', ' ')} portal.`,
    });
    return;
  }
  const token = signSessionToken(record, record.isDemo);
  logServerEvent(record.email, record.role, 'login_success', `Signed in to ${record.role} portal`);
  res.json({ token, user: sanitizeUser(record) });
});

app.get('/api/auth/me', requireAuth(), (req: AuthedRequest, res) => {
  const user = req.session ? usersByEmail.get(req.session.email) : null;
  if (!user) {
    res.status(401).json({ error: 'Account no longer exists.' });
    return;
  }
  res.json({ user: sanitizeUser(user), demoMode: req.session?.demoMode ?? false });
});

app.post('/api/auth/logout', requireAuth(), (req: AuthedRequest, res) => {
  if (req.session) {
    revokedTokenIds.add(req.session.jti);
    logServerEvent(req.session.email, req.session.role, 'logout', 'Session ended');
  }
  res.json({ ok: true });
});

// Change password (also clears mustChangePassword flag)
const changePwdSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(8, 'New password must be at least 8 characters.').max(128),
});

app.post('/api/auth/change-password', requireAuth(), (req: AuthedRequest, res) => {
  const parsed = changePwdSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password payload.' });
    return;
  }
  const user = usersByEmail.get(req.session!.email);
  if (!user || !verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }
  user.passwordHash = hashPassword(parsed.data.newPassword);
  user.mustChangePassword = false;
  user.updatedAt = new Date().toISOString();
  const nextToken = signSessionToken(user, req.session!.demoMode);
  logServerEvent(user.email, user.role, 'password_changed', 'Password updated securely');
  res.json({ ok: true, token: nextToken, user: sanitizeUser(user) });
});

// Password reset request (honest SMTP state)
const resetReqSchema = z.object({
  email: z.string().trim().email(),
});

app.post('/api/auth/request-reset', (req, res) => {
  const clientIp = req.ip || 'unknown';
  if (!checkRateLimit(`reset:${clientIp}`, 8, 60_000)) {
    res.status(429).json({ error: 'Too many reset requests. Please try again later.' });
    return;
  }
  const parsed = resetReqSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a valid email address.' });
    return;
  }
  const user = usersByEmail.get(parsed.data.email.toLowerCase());
  const smtpReady = hasEnv('SMTP_HOST') && hasEnv('SMTP_USER') && hasEnv('SMTP_PASS');
  if (!user) {
    // Always avoid leaking account existence
    res.json({
      ok: true,
      emailSent: false,
      message: smtpReady
        ? 'If that account exists, a password reset link has been queued.'
        : 'SMTP email is not configured on this server. Password reset emails cannot be sent externally.',
    });
    return;
  }
  const rawToken = crypto.randomBytes(24).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  resetTokens.set(tokenHash, {
    userId: user.email,
    tokenHash,
    expiresAt: Date.now() + 15 * 60 * 1000,
  });
  logServerEvent(user.email, user.role, 'password_reset_requested', smtpReady ? 'Email queued' : 'SMTP unset; demo token generated');
  res.json({
    ok: true,
    emailSent: false,
    message: smtpReady
      ? 'If that account exists, a password reset link has been queued.'
      : 'SMTP email is not configured on this server. For this demo session only, enter the reset code below to confirm password reset.',
    ...(user.isDemo && !smtpReady ? { demoResetCode: rawToken } : {}),
  });
});

const confirmResetSchema = z.object({
  token: z.string().min(10).max(128),
  newPassword: z.string().min(8).max(128),
});

app.post('/api/auth/confirm-reset', (req, res) => {
  const parsed = confirmResetSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid reset code or password (minimum 8 characters).' });
    return;
  }
  const tokenHash = crypto.createHash('sha256').update(parsed.data.token.trim()).digest('hex');
  const rec = resetTokens.get(tokenHash);
  if (!rec || Date.now() > rec.expiresAt) {
    res.status(400).json({ error: 'Reset code is invalid or expired.' });
    return;
  }
  const user = usersByEmail.get(rec.userId);
  if (!user) {
    res.status(400).json({ error: 'Account not found.' });
    return;
  }
  user.passwordHash = hashPassword(parsed.data.newPassword);
  user.mustChangePassword = false;
  user.updatedAt = new Date().toISOString();
  resetTokens.delete(tokenHash);
  logServerEvent(user.email, user.role, 'password_reset_confirmed', 'Password reset completed');
  res.json({ ok: true, message: 'Password updated. You may now sign in with your new password.' });
});

// Authorized Demo Role Switcher — requires valid active session in Demo Mode or Super Admin role
const switchSchema = z.object({
  targetRole: z.enum(['super_admin', 'admin', 'teacher', 'staff', 'student', 'branch_manager']),
});

app.post('/api/auth/demo-switch', requireAuth(), (req: AuthedRequest, res) => {
  const session = req.session!;
  if (!session.demoMode && session.role !== 'super_admin') {
    res.status(403).json({ error: 'Role switching is restricted to authorized Demo Mode sessions or Super Admin.' });
    return;
  }
  const parsed = switchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid target role.' });
    return;
  }
  const meta = ROLE_DIRECTORY.find((r) => r.role === parsed.data.targetRole);
  const targetUser = meta ? usersByEmail.get(meta.defaultEmail) : null;
  if (!targetUser) {
    res.status(404).json({ error: 'Target demo account is not initialized.' });
    return;
  }
  revokedTokenIds.add(session.jti);
  const nextToken = signSessionToken(targetUser, true);
  logServerEvent(session.email, session.role, 'demo_role_switch', `Switched to ${targetUser.role}`);
  res.json({ token: nextToken, user: sanitizeUser(targetUser) });
});

// Protected Super Admin audit & auth log endpoint
app.get('/api/auth/logs', requireAuth(['super_admin']), (_req, res) => {
  res.json({ logs: serverAuthLogs.slice(0, 100) });
});

// Protected server-side route demonstrating backend RBAC enforcement (used by System Readiness & tests)
app.get('/api/admin/overview-check', requireAuth(['super_admin', 'admin']), (req: AuthedRequest, res) => {
  res.json({
    authorized: true,
    role: req.session!.role,
    branchScope: 'all',
    checkedAt: new Date().toISOString(),
  });
});

app.get('/api/branch/overview-check', requireAuth(['super_admin', 'admin', 'branch_manager']), (req: AuthedRequest, res) => {
  res.json({
    authorized: true,
    role: req.session!.role,
    branchScope: req.session!.role === 'branch_manager' ? req.session!.branchId || 'br-mum' : 'all',
    checkedAt: new Date().toISOString(),
  });
});

// ==================== EXISTING INTEGRATIONS & API ENDPOINTS ====================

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
