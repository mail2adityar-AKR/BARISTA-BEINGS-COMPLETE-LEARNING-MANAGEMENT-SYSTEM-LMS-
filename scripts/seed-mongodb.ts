import crypto from 'crypto';
import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';
import { SeededUserDoc, seedMongoDatabase } from '../src/lib/mongoSeed.ts';

dotenv.config();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

const ROLE_DEFS = [
  {
    id: 'usr-super-admin',
    role: 'super_admin',
    email: 'superadmin@baristabeings.demo',
    name: 'Aditya Rao (Super Admin)',
    pwdEnv: 'DEMO_PWD_SUPER_ADMIN',
  },
  {
    id: 'usr-admin',
    role: 'admin',
    email: 'admin@baristabeings.demo',
    name: 'Priya Menon (Institute Admin)',
    pwdEnv: 'DEMO_PWD_ADMIN',
  },
  {
    id: 'usr-teacher',
    role: 'teacher',
    email: 'teacher@baristabeings.demo',
    name: 'Rohan Kulkarni (Lead Trainer)',
    branchId: 'br-mum',
    linkedEntityId: 'trn-1',
    pwdEnv: 'DEMO_PWD_TEACHER',
  },
  {
    id: 'usr-staff',
    role: 'staff',
    email: 'staff@baristabeings.demo',
    name: 'Ananya Joshi (Admissions Staff)',
    branchId: 'br-mum',
    linkedEntityId: 'stf-3',
    pwdEnv: 'DEMO_PWD_STAFF',
  },
  {
    id: 'usr-student',
    role: 'student',
    email: 'student@baristabeings.demo',
    name: 'Aarav Sharma (Student)',
    branchId: 'br-mum',
    linkedEntityId: 'stu-1',
    pwdEnv: 'DEMO_PWD_STUDENT',
  },
  {
    id: 'usr-branch-manager',
    role: 'branch_manager',
    email: 'branchmanager@baristabeings.demo',
    name: 'Karan Desai (Mumbai Manager)',
    branchId: 'br-mum',
    linkedEntityId: 'br-mum',
    pwdEnv: 'DEMO_PWD_BRANCH_MANAGER',
  },
];

async function main() {
  const uri = (process.env.MONGODB_URI || process.env.DB_DETAILS || '').trim();
  const dbName = (process.env.MONGODB_DB_NAME || 'barista_beings_lms').trim();
  if (!uri) {
    throw new Error('MONGODB_URI is missing in .env');
  }

  const now = new Date().toISOString();
  const fallbackPwd = (process.env.DEMO_PORTAL_PASSWORD || '').trim();
  const users: SeededUserDoc[] = [];

  for (const def of ROLE_DEFS) {
    const rawPwd = (process.env[def.pwdEnv] || fallbackPwd).trim();
    if (!rawPwd) {
      throw new Error(`Missing password env var ${def.pwdEnv} (or DEMO_PORTAL_PASSWORD)`);
    }
    users.push({
      id: def.id,
      email: def.email,
      name: def.name,
      role: def.role,
      branchId: def.branchId,
      linkedEntityId: def.linkedEntityId,
      passwordHash: hashPassword(rawPwd),
      mustChangePassword: false,
      isDemo: true,
      active: true,
      createdAt: now,
      updatedAt: now,
    });
  }

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 });
  await client.connect();
  const db = client.db(dbName);
  const overwrite = process.argv.includes('--overwrite');
  const summary = await seedMongoDatabase(db, users, { overwrite });
  const counts = await Promise.all([
    db.collection('users').countDocuments(),
    db.collection('courses').countDocuments(),
    db.collection('students').countDocuments(),
    db.collection('payments').countDocuments(),
  ]);
  console.log(
    JSON.stringify({
      ok: true,
      dbName,
      ...summary,
      verifiedCounts: {
        users: counts[0],
        courses: counts[1],
        students: counts[2],
        payments: counts[3],
      },
    }),
  );
  await client.close();
}

main().catch((err) => {
  console.error('MongoDB seed failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
