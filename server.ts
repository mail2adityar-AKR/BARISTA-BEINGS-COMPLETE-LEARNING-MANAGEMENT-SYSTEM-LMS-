import { GoogleGenAI } from '@google/genai';
import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import { Db, MongoClient } from 'mongodb';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import {
  ALL_DATA_COLLECTIONS,
  ALLOWED_COLLECTION_SET,
  PUBLIC_COLLECTIONS,
  SeededUserDoc,
  seedMongoDatabase,
} from './src/lib/mongoSeed.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

// Security headers (iframe-safe)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const hasEnv = (name: string): boolean => Boolean(process.env[name] && process.env[name]!.trim().length > 0);
const MONGO_URI = (process.env.MONGODB_URI || process.env.DB_DETAILS || '').trim();
const MONGO_DB_NAME = (process.env.MONGODB_DB_NAME || 'barista').trim();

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
  pwdEnv: string;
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
    pwdEnv: 'DEMO_PWD_SUPER_ADMIN',
    scopeSummary: 'Full organization-wide control, system readiness, pricing approvals & demo resets.',
  },
  {
    role: 'admin',
    slug: 'admin',
    label: 'Admin',
    defaultName: 'Priya Menon (Institute Admin)',
    defaultEmail: 'admin@baristabeings.demo',
    pwdEnv: 'DEMO_PWD_ADMIN',
    scopeSummary: 'Institute administration, courses, pricing, CRM, finance, HR, inventory & reports.',
  },
  {
    role: 'teacher',
    slug: 'teacher',
    label: 'Teacher / Trainer',
    defaultName: 'Rohan Kulkarni (Lead Trainer)',
    defaultEmail: 'teacher@baristabeings.demo',
    pwdEnv: 'DEMO_PWD_TEACHER',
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
    pwdEnv: 'DEMO_PWD_STAFF',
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
    pwdEnv: 'DEMO_PWD_STUDENT',
    branchId: 'br-mum',
    linkedEntityId: 'stu-1',
    scopeSummary: 'Own enrolled courses, lessons, assignments, quizzes, skill passport, invoices & certs.',
  },
  {
    role: 'branch_manager',
    slug: 'branch-manager',
    label: 'Branch Manager',
    defaultName: 'Karan Desai (Mumbai Manager)',
    defaultEmail: 'branchmanager@baristabeings.demo',
    pwdEnv: 'DEMO_PWD_BRANCH_MANAGER',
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

function buildSeededUsersFromEnv(fallbackPassword?: string, mustChange = false): SeededUserDoc[] {
  const now = new Date().toISOString();
  const out: SeededUserDoc[] = [];
  for (const meta of ROLE_DIRECTORY) {
    const rawPwd = (process.env[meta.pwdEnv] || fallbackPassword || process.env.DEMO_PORTAL_PASSWORD || '').trim();
    if (!rawPwd) continue;
    out.push({
      id: `usr-${meta.slug}`,
      email: meta.defaultEmail.toLowerCase(),
      name: meta.defaultName,
      role: meta.role,
      branchId: meta.branchId,
      linkedEntityId: meta.linkedEntityId,
      passwordHash: hashPassword(rawPwd),
      mustChangePassword: mustChange,
      isDemo: true,
      active: true,
      createdAt: now,
      updatedAt: now,
    });
  }
  return out;
}

function hasAnyEnvPasswords(): boolean {
  return hasEnv('DEMO_PORTAL_PASSWORD') || ROLE_DIRECTORY.some((r) => hasEnv(r.pwdEnv));
}

function seedInMemoryUsers(users: SeededUserDoc[]) {
  for (const u of users) {
    usersByEmail.set(u.email.toLowerCase(), u as ServerUserRecord);
  }
}

// Seed in-memory fallback immediately from server env vars (zero plaintext hardcoded in source)
if (hasAnyEnvPasswords()) {
  seedInMemoryUsers(buildSeededUsersFromEnv());
}

// ==================== MONGODB ATLAS CONNECTION MANAGER ====================

let mongoClient: MongoClient | null = null;
let mongoDb: Db | null = null;
let mongoLastAttemptAt = 0;
let mongoLastError: string | null = null;
let mongoSeedChecked = false;
const MONGO_RETRY_COOLDOWN_MS = 30_000;

async function getMongoDb(forceRetry = false): Promise<Db | null> {
  if (!MONGO_URI) {
    mongoLastError = 'MONGODB_URI is not configured in server environment.';
    return null;
  }
  if (mongoDb) return mongoDb;
  const now = Date.now();
  if (!forceRetry && mongoLastAttemptAt > 0 && now - mongoLastAttemptAt < MONGO_RETRY_COOLDOWN_MS) {
    return null;
  }
  mongoLastAttemptAt = now;
  try {
    const client = new MongoClient(MONGO_URI, {
      serverSelectionTimeoutMS: 6000,
      connectTimeoutMS: 6000,
    });
    await client.connect();
    const db = client.db(MONGO_DB_NAME);
    await db.command({ ping: 1 });
    mongoClient = client;
    mongoDb = db;
    mongoLastError = null;
    if (!mongoSeedChecked) {
      mongoSeedChecked = true;
      const [userCount, courseCount] = await Promise.all([
        db.collection('users').countDocuments(),
        db.collection('courses').countDocuments(),
      ]);
      if (userCount === 0 || courseCount === 0) {
        const seedUsers = buildSeededUsersFromEnv();
        const res = await seedMongoDatabase(db, seedUsers, { overwrite: false });
        console.log(
          `MongoDB Atlas connected & seeded (${res.collectionsSeeded} collections, ${res.totalDocuments} docs, ${res.usersSeeded} hashed logins).`,
        );
      } else {
        console.log(`MongoDB Atlas connected (${MONGO_DB_NAME}).`);
      }
    }
    return mongoDb;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to connect to MongoDB Atlas.';
    mongoLastError = message;
    if (mongoClient) {
      await mongoClient.close().catch(() => {});
      mongoClient = null;
    }
    mongoDb = null;
    return null;
  }
}

// Kick off one non-blocking initial connection attempt on boot
getMongoDb().then((db) => {
  if (!db && mongoLastError) {
    console.warn(`MongoDB Atlas unavailable (using in-memory session fallback until reachable): ${mongoLastError}`);
  }
});

// ==================== USER & LOG DATA HELPERS (MONGODB FIRST, MEMORY FALLBACK) ====================

async function findUserByEmail(email: string): Promise<ServerUserRecord | null> {
  const normalized = email.trim().toLowerCase();
  const db = await getMongoDb();
  if (db) {
    const doc = await db.collection('users').findOne({ email: normalized });
    if (doc) {
      return {
        id: String(doc.id || doc._id),
        email: String(doc.email),
        name: String(doc.name),
        role: doc.role as PortalRole,
        branchId: doc.branchId ? String(doc.branchId) : undefined,
        linkedEntityId: doc.linkedEntityId ? String(doc.linkedEntityId) : undefined,
        passwordHash: String(doc.passwordHash),
        mustChangePassword: Boolean(doc.mustChangePassword),
        isDemo: Boolean(doc.isDemo),
        active: doc.active !== false,
        createdAt: String(doc.createdAt || ''),
        updatedAt: String(doc.updatedAt || ''),
      };
    }
    return null;
  }
  return usersByEmail.get(normalized) || null;
}

async function saveUserRecord(record: ServerUserRecord): Promise<void> {
  const normalized = record.email.toLowerCase();
  usersByEmail.set(normalized, record);
  const db = await getMongoDb();
  if (db) {
    await db.collection<Record<string, unknown>>('users').updateOne(
      { email: normalized },
      { $set: { ...record, email: normalized, _id: record.id } },
      { upsert: true },
    );
  }
}

async function isUsersInitialized(): Promise<boolean> {
  const db = await getMongoDb();
  if (db) {
    const count = await db.collection('users').countDocuments();
    if (count > 0) return true;
  }
  return usersByEmail.size > 0;
}

function logServerEvent(actorEmail: string, role: string, action: string, detail: string) {
  const evt: ServerAuthEvent = {
    id: `sal-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    actorEmail,
    role,
    action,
    detail,
    timestamp: new Date().toISOString(),
  };
  serverAuthLogs.unshift(evt);
  if (serverAuthLogs.length > 200) serverAuthLogs.length = 200;
  getMongoDb()
    .then((db) => {
      if (db) {
        return db.collection('authLogs').insertOne({ ...evt, _id: evt.id as unknown as never });
      }
    })
    .catch(() => {});
}

// ==================== SESSION TOKENS ====================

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

function optionalAuth(req: AuthedRequest): VerifiedSession | null {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return null;
  return verifySessionToken(token);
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

function stripMongoId<T extends Record<string, unknown>>(doc: T): Omit<T, '_id'> {
  const copy = { ...doc };
  delete copy._id;
  return copy;
}

// ==================== MONGODB HEALTH, SEED & DATA ROUTES ====================

app.get('/api/db/health', async (req, res) => {
  const forceRetry = req.query.retry === '1';
  const db = await getMongoDb(forceRetry);
  let counts: Record<string, number> | undefined;
  if (db) {
    const [users, courses, students, payments] = await Promise.all([
      db.collection('users').countDocuments(),
      db.collection('courses').countDocuments(),
      db.collection('students').countDocuments(),
      db.collection('payments').countDocuments(),
    ]);
    counts = { users, courses, students, payments };
  }
  res.json({
    backend: 'mongodb',
    configured: Boolean(MONGO_URI),
    connected: Boolean(db),
    dbName: MONGO_DB_NAME,
    counts,
    ...(db ? {} : { error: mongoLastError || 'Unable to connect to MongoDB Atlas.' }),
  });
});

app.post('/api/db/seed', requireAuth(['super_admin', 'admin']), async (req: AuthedRequest, res) => {
  const db = await getMongoDb(true);
  if (!db) {
    res.status(503).json({
      ok: false,
      error: `MongoDB Atlas is not reachable: ${mongoLastError || 'Connection failed.'}`,
    });
    return;
  }
  const overwrite = Boolean(req.body?.overwrite);
  const seedUsers = buildSeededUsersFromEnv();
  const result = await seedMongoDatabase(db, seedUsers, { overwrite });
  logServerEvent(
    req.session!.email,
    req.session!.role,
    'mongodb_seed',
    `Seeded ${result.collectionsSeeded} collections (${result.totalDocuments} docs, overwrite=${overwrite})`,
  );
  res.json({ ok: true, dbName: MONGO_DB_NAME, ...result });
});

app.get('/api/db/bootstrap', async (req: AuthedRequest, res) => {
  const db = await getMongoDb();
  if (!db) {
    res.status(503).json({
      connected: false,
      error: mongoLastError || 'MongoDB Atlas is currently unreachable.',
    });
    return;
  }
  const session = optionalAuth(req);
  const collectionsToLoad = session
    ? ALL_DATA_COLLECTIONS
    : (['categories', 'courses', 'modules', 'lessons', 'trainers', 'batches', 'coupons'] as const);

  const data: Record<string, unknown[]> = {};
  await Promise.all(
    collectionsToLoad.map(async (colName) => {
      const docs = await db.collection<Record<string, unknown>>(colName).find({}).limit(500).toArray();
      let clean = docs.map(stripMongoId);
      if (session?.role === 'branch_manager' && session.branchId) {
        const scopedCols = new Set(['students', 'staff', 'batches', 'schedules', 'inventory', 'equipment', 'expenses', 'payments']);
        if (scopedCols.has(colName)) {
          clean = clean.filter((d) => !d.branchId || d.branchId === session.branchId);
        }
      }
      if (session?.role === 'student' && session.linkedEntityId) {
        if (colName === 'payments' || colName === 'enrollments' || colName === 'submissions' || colName === 'certificates') {
          clean = clean.filter((d) => d.studentId === session.linkedEntityId);
        }
      }
      data[colName] = clean;
    }),
  );

  // Never expose trainer private PII to non-admin roles
  if (!session || (session.role !== 'super_admin' && session.role !== 'admin')) {
    delete data.trainerPrivate;
    delete data.payroll;
  }

  let settingsDoc: Record<string, unknown> | null = null;
  if (session) {
    const raw = await db.collection<Record<string, unknown>>('settings').findOne({ id: 'organization' });
    if (raw) settingsDoc = stripMongoId(raw);
  }

  res.json({
    connected: true,
    dbName: MONGO_DB_NAME,
    authenticated: Boolean(session),
    collections: data,
    settings: settingsDoc,
  });
});

// Public admission inquiry write
const publicInquirySchema = z.object({
  id: z.string().min(1).max(120),
  fullName: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().min(6).max(40),
  location: z.string().trim().min(2).max(160),
  courseId: z.string().min(1).max(120),
  courseTitle: z.string().min(1).max(200),
  preferredMode: z.enum(['online', 'offline', 'hybrid']),
  preferredBatch: z.string().max(160).optional(),
  experience: z.string().max(300).optional(),
  message: z.string().max(1500).optional(),
  consent: z.literal(true),
  status: z.string().default('new'),
  counselor: z.string().default('Unassigned'),
  followUpDate: z.string().default(''),
  notes: z.string().default(''),
  createdAt: z.string(),
  isDemo: z.boolean().optional(),
});

app.post('/api/db/inquiries', async (req, res) => {
  const parsed = publicInquirySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid inquiry payload.', details: parsed.error.issues });
    return;
  }
  const db = await getMongoDb();
  if (!db) {
    res.status(503).json({ saved: false, error: 'MongoDB Atlas is currently unreachable.' });
    return;
  }
  await db.collection<Record<string, unknown>>('inquiries').updateOne(
    { id: parsed.data.id },
    { $set: { ...parsed.data, _id: parsed.data.id } },
    { upsert: true },
  );
  res.json({ saved: true, id: parsed.data.id });
});

// Public certificate lookup by code
app.get('/api/db/certificates/verify/:code', async (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  if (!code || code.length > 64) {
    res.status(400).json({ error: 'Invalid certificate code.' });
    return;
  }
  const db = await getMongoDb();
  if (!db) {
    res.status(503).json({ error: 'MongoDB Atlas is currently unreachable.' });
    return;
  }
  const doc = await db.collection<Record<string, unknown>>('certificates').findOne({
    certificateCode: code,
  });
  if (!doc) {
    res.status(404).json({ found: false });
    return;
  }
  res.json({ found: true, certificate: stripMongoId(doc) });
});

const ADMIN_ONLY_WRITE_COLLECTIONS = new Set([
  'categories',
  'courses',
  'trainers',
  'trainerPrivate',
  'branches',
  'payroll',
  'roles',
  'coupons',
  'pricingHistory',
  'settings',
  'systemReadiness',
  'backups',
  'automations',
  'messageTemplates',
]);

app.put('/api/db/:collection/:id', requireAuth(), async (req: AuthedRequest, res) => {
  const collectionName = String(req.params.collection || '');
  const id = String(req.params.id || '').trim();
  if (!ALLOWED_COLLECTION_SET.has(collectionName) || !id || id.length > 160) {
    res.status(400).json({ error: 'Invalid collection or document ID.' });
    return;
  }
  const session = req.session!;
  const isAdmin = session.role === 'super_admin' || session.role === 'admin';
  if (ADMIN_ONLY_WRITE_COLLECTIONS.has(collectionName) && !isAdmin) {
    res.status(403).json({ error: `Role "${session.role}" cannot modify ${collectionName}.` });
    return;
  }
  if (session.role === 'student' && !['submissions', 'quizAttempts', 'labBookings', 'videoAssessments', 'tastingNotes', 'tickets', 'feedback', 'jobApplications'].includes(collectionName)) {
    res.status(403).json({ error: `Students cannot write directly to ${collectionName}.` });
    return;
  }
  const db = await getMongoDb();
  if (!db) {
    res.status(503).json({ saved: false, error: 'MongoDB Atlas is currently unreachable.' });
    return;
  }
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : null;
  if (!body) {
    res.status(400).json({ error: 'Document body must be a JSON object.' });
    return;
  }
  const cleanDoc: Record<string, unknown> = { ...body, id, updatedAt: new Date().toISOString() };
  delete cleanDoc._id;
  await db.collection<Record<string, unknown>>(collectionName).updateOne(
    { id },
    { $set: { ...cleanDoc, _id: id } },
    { upsert: true },
  );
  res.json({ saved: true, id });
});

app.delete('/api/db/:collection/:id', requireAuth(['super_admin', 'admin']), async (req: AuthedRequest, res) => {
  const collectionName = String(req.params.collection || '');
  const id = String(req.params.id || '').trim();
  if (!ALLOWED_COLLECTION_SET.has(collectionName) || !id || PUBLIC_COLLECTIONS.has(collectionName) && req.session!.role !== 'super_admin' && req.session!.role !== 'admin') {
    res.status(400).json({ error: 'Invalid collection or document ID.' });
    return;
  }
  const db = await getMongoDb();
  if (!db) {
    res.status(503).json({ deleted: false, error: 'MongoDB Atlas is currently unreachable.' });
    return;
  }
  await db.collection(collectionName).deleteOne({ id });
  res.json({ deleted: true, id });
});

// ==================== AUTH ROUTES (MONGODB-BACKED) ====================

app.get('/api/auth/status', async (_req, res) => {
  const initialized = await isUsersInitialized();
  const db = await getMongoDb();
  res.json({
    initialized,
    envPasswordConfigured: hasAnyEnvPasswords(),
    demoModeEnabled: true,
    databaseBackend: db ? 'mongodb' : 'memory_fallback',
    mongoConfigured: Boolean(MONGO_URI),
    mongoConnected: Boolean(db),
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

const bootstrapSchema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
  requireChangeOnFirstLogin: z.boolean().optional(),
});

app.post('/api/auth/bootstrap', async (req, res) => {
  const clientIp = req.ip || 'unknown';
  if (!checkRateLimit(`bootstrap:${clientIp}`, 10, 60_000)) {
    res.status(429).json({ error: 'Too many setup attempts. Please wait a minute and try again.' });
    return;
  }
  if (hasAnyEnvPasswords()) {
    res.status(409).json({ error: 'Portal credentials are managed by server environment configuration.' });
    return;
  }
  if (await isUsersInitialized()) {
    res.status(409).json({ error: 'Demo role accounts are already initialized.' });
    return;
  }
  const parsed = bootstrapSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password.' });
    return;
  }
  const users = buildSeededUsersFromEnv(parsed.data.password, Boolean(parsed.data.requireChangeOnFirstLogin));
  seedInMemoryUsers(users);
  const db = await getMongoDb();
  if (db) {
    await seedMongoDatabase(db, users, { overwrite: false });
  }
  logServerEvent('system-bootstrap', 'super_admin', 'bootstrap_accounts', 'Initialized 6 hashed role accounts via first-run setup.');
  res.json({
    initialized: true,
    message: 'All 6 role accounts have been securely initialized with hashed passwords.',
  });
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(128),
  expectedRole: z.enum(['super_admin', 'admin', 'teacher', 'staff', 'student', 'branch_manager']).optional(),
});

app.post('/api/auth/login', async (req, res) => {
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
  if (!(await isUsersInitialized())) {
    res.status(503).json({
      error: 'Portal accounts are not initialized yet. Complete the first-run setup form to set demo passwords.',
      needsBootstrap: true,
    });
    return;
  }
  const record = await findUserByEmail(parsed.data.email);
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

app.get('/api/auth/me', requireAuth(), async (req: AuthedRequest, res) => {
  const user = req.session ? await findUserByEmail(req.session.email) : null;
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

const changePwdSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(8, 'New password must be at least 8 characters.').max(128),
});

app.post('/api/auth/change-password', requireAuth(), async (req: AuthedRequest, res) => {
  const parsed = changePwdSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password payload.' });
    return;
  }
  const user = await findUserByEmail(req.session!.email);
  if (!user || !verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }
  const updated: ServerUserRecord = {
    ...user,
    passwordHash: hashPassword(parsed.data.newPassword),
    mustChangePassword: false,
    updatedAt: new Date().toISOString(),
  };
  await saveUserRecord(updated);
  const nextToken = signSessionToken(updated, req.session!.demoMode);
  logServerEvent(updated.email, updated.role, 'password_changed', 'Password updated securely');
  res.json({ ok: true, token: nextToken, user: sanitizeUser(updated) });
});

const resetReqSchema = z.object({ email: z.string().trim().email() });

app.post('/api/auth/request-reset', async (req, res) => {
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
  const user = await findUserByEmail(parsed.data.email);
  const smtpReady = hasEnv('SMTP_HOST') && hasEnv('SMTP_USER') && hasEnv('SMTP_PASS');
  if (!user) {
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

app.post('/api/auth/confirm-reset', async (req, res) => {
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
  const user = await findUserByEmail(rec.userId);
  if (!user) {
    res.status(400).json({ error: 'Account not found.' });
    return;
  }
  const updated: ServerUserRecord = {
    ...user,
    passwordHash: hashPassword(parsed.data.newPassword),
    mustChangePassword: false,
    updatedAt: new Date().toISOString(),
  };
  await saveUserRecord(updated);
  resetTokens.delete(tokenHash);
  logServerEvent(updated.email, updated.role, 'password_reset_confirmed', 'Password reset completed');
  res.json({ ok: true, message: 'Password updated. You may now sign in with your new password.' });
});

const switchSchema = z.object({
  targetRole: z.enum(['super_admin', 'admin', 'teacher', 'staff', 'student', 'branch_manager']),
});

app.post('/api/auth/demo-switch', requireAuth(), async (req: AuthedRequest, res) => {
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
  const targetUser = meta ? await findUserByEmail(meta.defaultEmail) : null;
  if (!targetUser) {
    res.status(404).json({ error: 'Target demo account is not initialized.' });
    return;
  }
  revokedTokenIds.add(session.jti);
  const nextToken = signSessionToken(targetUser, true);
  logServerEvent(session.email, session.role, 'demo_role_switch', `Switched to ${targetUser.role}`);
  res.json({ token: nextToken, user: sanitizeUser(targetUser) });
});

app.get('/api/auth/logs', requireAuth(['super_admin']), async (_req, res) => {
  const db = await getMongoDb();
  if (db) {
    const docs = await db.collection<Record<string, unknown>>('authLogs').find({}).sort({ timestamp: -1 }).limit(100).toArray();
    res.json({ logs: docs.map(stripMongoId) });
    return;
  }
  res.json({ logs: serverAuthLogs.slice(0, 100) });
});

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

// ==================== INTEGRATIONS & AI API ENDPOINTS ====================

app.get('/api/integrations/status', async (_req, res) => {
  const db = await getMongoDb();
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
        id: 'mongodb',
        name: 'MongoDB Atlas Database',
        category: 'Database',
        configured: Boolean(db),
        mode: db
          ? `Connected (${MONGO_DB_NAME})`
          : MONGO_URI
            ? 'URI Set — Allow Server IP in Atlas Network Access'
            : 'Not Configured',
        requiredEnvVars: ['MONGODB_URI', 'MONGODB_DB_NAME'],
        description:
          'Primary document database storing all LMS courses, students, CRM leads, finance records, and scrypt-hashed role credentials.',
      },
      {
        id: 'razorpay',
        name: 'Razorpay Payment Gateway (Auto Pay Active)',
        category: 'Payments',
        configured: razorpayConfigured,
        mode: razorpayConfigured ? 'Configured (Live/Test Key Set)' : 'Auto Pay Active (Demo Flow — Razorpay Deferred)',
        requiredEnvVars: ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET'],
        description:
          'Online INR fee collection. Razorpay webhook verification activates automatically once credentials are added; Auto Pay handles the full end-to-end demo flow meanwhile.',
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

const autoPaySchema = z.object({
  paymentId: z.string().min(1).max(120),
  amountInr: z.number().positive().max(5000000).optional(),
  method: z.enum(['auto_pay', 'upi_autopay', 'card_autopay']).default('auto_pay'),
  fallbackPayment: z.record(z.string(), z.unknown()).optional(),
});

app.post('/api/payments/autopay', requireAuth(), async (req: AuthedRequest, res) => {
  const parsed = autoPaySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Invalid Auto Pay request.', details: parsed.error.flatten() });
    return;
  }
  const session = req.session!;
  const db = await getMongoDb();
  const { paymentId, amountInr, method } = parsed.data;
  const methodLabel =
    method === 'upi_autopay'
      ? 'UPI Auto Pay'
      : method === 'card_autopay'
        ? 'Card Auto Pay'
        : 'Auto Pay';
  const reference = `AP-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const nowIso = new Date().toISOString();
  const todayDate = nowIso.slice(0, 10);

  let existing: Record<string, unknown> | null = null;
  if (db) {
    const raw = await db.collection<Record<string, unknown>>('payments').findOne({ id: paymentId });
    if (raw) existing = stripMongoId(raw);
  }
  if (!existing && parsed.data.fallbackPayment) {
    existing = { ...parsed.data.fallbackPayment, id: paymentId };
  }
  if (!existing) {
    res.status(404).json({ ok: false, error: 'Invoice not found.' });
    return;
  }
  if (
    session.role === 'student' &&
    session.linkedEntityId &&
    String(existing.studentId || '') !== session.linkedEntityId
  ) {
    res.status(403).json({ ok: false, error: 'Students can only settle their own invoices.' });
    return;
  }

  const totalFeeInr = Number(existing.totalFeeInr || 0);
  const discountInr = Number(existing.discountInr || 0);
  const prevPaid = Number(existing.paidAmountInr || 0);
  const netFee = Math.max(0, totalFeeInr - discountInr);
  const prevBalance = Math.max(0, existing.balanceInr !== undefined ? Number(existing.balanceInr) : netFee - prevPaid);
  if (prevBalance <= 0) {
    res.status(409).json({ ok: false, error: 'This invoice is already settled.' });
    return;
  }

  const settleAmount = Math.min(prevBalance, amountInr ? Math.round(amountInr) : prevBalance);
  const newPaid = prevPaid + settleAmount;
  const newBalance = Math.max(0, prevBalance - settleAmount);
  const newStatus = newBalance === 0 ? 'paid' : 'partially_paid';

  const rawInstallments = Array.isArray(existing.installments) ? (existing.installments as Array<Record<string, unknown>>) : [];
  let remainingToApply = settleAmount;
  const nextInstallments = rawInstallments.map((inst) => {
    if (String(inst.status) === 'paid' || remainingToApply <= 0) return inst;
    const instAmt = Number(inst.amountInr || 0);
    if (newBalance === 0 || remainingToApply >= instAmt) {
      remainingToApply = Math.max(0, remainingToApply - instAmt);
      return { ...inst, status: 'paid', paidAt: todayDate, reference };
    }
    return inst;
  });

  const updatedPayment: Record<string, unknown> = {
    ...existing,
    id: paymentId,
    paidAmountInr: newPaid,
    balanceInr: newBalance,
    status: newStatus,
    reconciled: true,
    gatewayStatus: `${methodLabel} settled (Demo flow · ref ${reference})`,
    installments: nextInstallments,
    updatedAt: nowIso,
  };

  if (db) {
    await db.collection<Record<string, unknown>>('payments').updateOne(
      { id: paymentId },
      { $set: { ...updatedPayment, _id: paymentId } },
      { upsert: true },
    );
    if (existing.studentId) {
      await db.collection<Record<string, unknown>>('students').updateOne(
        { id: String(existing.studentId) },
        { $set: { paymentStatus: newStatus, updatedAt: nowIso } },
      );
    }
    const auditId = `aud-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    await db.collection<{ _id: string } & Record<string, unknown>>('auditLogs').insertOne({
      _id: auditId,
      id: auditId,
      actorEmail: session.email,
      action: `${methodLabel} settled ₹${settleAmount.toLocaleString('en-IN')} on ${String(existing.invoiceNumber || paymentId)} (${reference})`,
      entityType: 'payments',
      entityId: paymentId,
      timestamp: nowIso,
    });
  }

  logServerEvent(
    session.email,
    session.role,
    'autopay_settled',
    `${methodLabel} ${reference} · ₹${settleAmount} (${newStatus})`,
  );

  res.json({
    ok: true,
    persistedToMongo: Boolean(db),
    reference,
    settledAmountInr: settleAmount,
    payment: updatedPayment,
    studentId: existing.studentId ? String(existing.studentId) : undefined,
    studentPaymentStatus: newStatus,
  });
});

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
