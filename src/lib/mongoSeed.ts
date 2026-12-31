import { Db } from 'mongodb';
import {
  DEFAULT_SETTINGS,
  DEMO_ANNOUNCEMENTS,
  DEMO_ASSIGNMENTS,
  DEMO_ATTENDANCE,
  DEMO_BATCHES,
  DEMO_CATEGORIES,
  DEMO_CERTIFICATES,
  DEMO_COURSES,
  DEMO_ENROLLMENTS,
  DEMO_INQUIRIES,
  DEMO_LESSONS,
  DEMO_MODULES,
  DEMO_PAYMENTS,
  DEMO_PRACTICAL_ASSESSMENTS,
  DEMO_QUIZ_ANSWER_KEYS,
  DEMO_QUIZ_ATTEMPTS,
  DEMO_QUIZZES,
  DEMO_RESOURCES,
  DEMO_SCHEDULES,
  DEMO_STUDENTS,
  DEMO_SUBMISSIONS,
  DEMO_TRAINERS_PRIVATE,
  DEMO_TRAINERS_PUBLIC,
} from '../data/demoData.ts';
import {
  DEMO_ALUMNI,
  DEMO_APPLICATIONS,
  DEMO_AUTOMATIONS,
  DEMO_BACKUPS,
  DEMO_BRANCHES,
  DEMO_CRM_LEADS,
  DEMO_EMPLOYERS,
  DEMO_EQUIPMENT,
  DEMO_EXPENSES,
  DEMO_FEEDBACK,
  DEMO_IMPORT_HISTORY,
  DEMO_INVENTORY,
  DEMO_JOBS,
  DEMO_LEAVE_REQUESTS,
  DEMO_PAYROLL,
  DEMO_QUESTION_BANK,
  DEMO_ROOMS,
  DEMO_STAFF,
  DEMO_SUPPLIERS,
  DEMO_TEMPLATES,
  DEMO_TICKETS,
  DEMO_VENDOR_PAYMENTS,
} from '../data/businessDemoData.ts';
import {
  COMPLETE_12_ROLES,
  DEMO_COMM_LOGS,
  DEMO_CUPPING_SESSIONS,
  DEMO_LAB_BOOKINGS,
  DEMO_PURCHASE_ORDERS,
  DEMO_SKILL_PASSPORTS,
  DEMO_STOCK_MOVEMENTS,
  DEMO_TASTING_NOTES,
  DEMO_VIDEO_ASSESSMENTS,
} from '../data/erpDemoData.ts';
import {
  DEMO_COUPONS,
  DEMO_PRICE_HISTORY,
  DEMO_STAFF_TASKS,
  INITIAL_SYSTEM_READINESS,
} from '../data/erpPhase2Data.ts';

export const PUBLIC_COLLECTIONS = new Set([
  'categories',
  'courses',
  'modules',
  'lessons',
  'trainers',
  'batches',
]);

export const ALL_DATA_COLLECTIONS = [
  'categories',
  'courses',
  'modules',
  'lessons',
  'trainers',
  'trainerPrivate',
  'students',
  'batches',
  'schedules',
  'enrollments',
  'attendance',
  'assignments',
  'submissions',
  'quizzes',
  'quizAttempts',
  'practicalAssessments',
  'payments',
  'certificates',
  'inquiries',
  'announcements',
  'resources',
  'auditLogs',
  'branches',
  'crmLeads',
  'expenses',
  'vendorPayments',
  'staff',
  'leaveRequests',
  'payroll',
  'inventory',
  'equipment',
  'suppliers',
  'tickets',
  'rooms',
  'questionBank',
  'feedback',
  'employers',
  'jobs',
  'jobApplications',
  'alumni',
  'automations',
  'messageTemplates',
  'roles',
  'importHistory',
  'backups',
  'skillPassports',
  'labBookings',
  'videoAssessments',
  'cuppingSessions',
  'tastingNotes',
  'stockMovements',
  'purchaseOrders',
  'commLogs',
  'coupons',
  'pricingHistory',
  'staffTasks',
  'systemReadiness',
] as const;

export const ALLOWED_COLLECTION_SET = new Set<string>([
  ...ALL_DATA_COLLECTIONS,
  'quizAnswerKeys',
  'settings',
]);

export function getSeedDataset(): Record<string, Array<{ id: string }>> {
  return {
    categories: DEMO_CATEGORIES,
    courses: DEMO_COURSES,
    modules: DEMO_MODULES,
    lessons: DEMO_LESSONS,
    trainers: DEMO_TRAINERS_PUBLIC,
    trainerPrivate: DEMO_TRAINERS_PRIVATE,
    students: DEMO_STUDENTS,
    batches: DEMO_BATCHES,
    schedules: DEMO_SCHEDULES,
    enrollments: DEMO_ENROLLMENTS,
    attendance: DEMO_ATTENDANCE,
    assignments: DEMO_ASSIGNMENTS,
    submissions: DEMO_SUBMISSIONS,
    quizzes: DEMO_QUIZZES,
    quizAnswerKeys: DEMO_QUIZ_ANSWER_KEYS,
    quizAttempts: DEMO_QUIZ_ATTEMPTS,
    practicalAssessments: DEMO_PRACTICAL_ASSESSMENTS,
    payments: DEMO_PAYMENTS,
    certificates: DEMO_CERTIFICATES,
    inquiries: DEMO_INQUIRIES,
    announcements: DEMO_ANNOUNCEMENTS,
    resources: DEMO_RESOURCES,
    branches: DEMO_BRANCHES,
    crmLeads: DEMO_CRM_LEADS,
    expenses: DEMO_EXPENSES,
    vendorPayments: DEMO_VENDOR_PAYMENTS,
    staff: DEMO_STAFF,
    leaveRequests: DEMO_LEAVE_REQUESTS,
    payroll: DEMO_PAYROLL,
    inventory: DEMO_INVENTORY,
    equipment: DEMO_EQUIPMENT,
    suppliers: DEMO_SUPPLIERS,
    tickets: DEMO_TICKETS,
    rooms: DEMO_ROOMS,
    questionBank: DEMO_QUESTION_BANK,
    feedback: DEMO_FEEDBACK,
    employers: DEMO_EMPLOYERS,
    jobs: DEMO_JOBS,
    jobApplications: DEMO_APPLICATIONS,
    alumni: DEMO_ALUMNI,
    automations: DEMO_AUTOMATIONS,
    messageTemplates: DEMO_TEMPLATES,
    roles: COMPLETE_12_ROLES,
    importHistory: DEMO_IMPORT_HISTORY,
    backups: DEMO_BACKUPS,
    skillPassports: DEMO_SKILL_PASSPORTS,
    labBookings: DEMO_LAB_BOOKINGS,
    videoAssessments: DEMO_VIDEO_ASSESSMENTS,
    cuppingSessions: DEMO_CUPPING_SESSIONS,
    tastingNotes: DEMO_TASTING_NOTES,
    stockMovements: DEMO_STOCK_MOVEMENTS,
    purchaseOrders: DEMO_PURCHASE_ORDERS,
    commLogs: DEMO_COMM_LOGS,
    coupons: DEMO_COUPONS,
    pricingHistory: DEMO_PRICE_HISTORY,
    staffTasks: DEMO_STAFF_TASKS,
    systemReadiness: INITIAL_SYSTEM_READINESS,
  };
}

export interface SeededUserDoc {
  id: string;
  email: string;
  name: string;
  role: string;
  branchId?: string;
  linkedEntityId?: string;
  passwordHash: string;
  mustChangePassword: boolean;
  isDemo: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export async function seedMongoDatabase(
  db: Db,
  users: SeededUserDoc[],
  options?: { overwrite?: boolean },
): Promise<{ collectionsSeeded: number; totalDocuments: number; usersSeeded: number }> {
  const dataset = getSeedDataset();
  let collectionsSeeded = 0;
  let totalDocuments = 0;

  for (const [colName, docs] of Object.entries(dataset)) {
    if (!docs.length) continue;
    const col = db.collection<Record<string, unknown>>(colName);
    const ops = docs.map((doc) =>
      options?.overwrite
        ? {
            replaceOne: {
              filter: { id: doc.id },
              replacement: { ...doc, _id: doc.id },
              upsert: true,
            },
          }
        : {
            updateOne: {
              filter: { id: doc.id },
              update: { $setOnInsert: { ...doc, _id: doc.id } },
              upsert: true,
            },
          },
    );
    await col.bulkWrite(ops as never[], { ordered: false });
    collectionsSeeded += 1;
    totalDocuments += docs.length;
  }

  // Settings singleton
  await db.collection<Record<string, unknown>>('settings').updateOne(
    { id: 'organization' },
    options?.overwrite
      ? { $set: { ...DEFAULT_SETTINGS, id: 'organization', _id: 'organization', updatedAt: new Date().toISOString() } }
      : { $setOnInsert: { ...DEFAULT_SETTINGS, id: 'organization', _id: 'organization', updatedAt: new Date().toISOString() } },
    { upsert: true },
  );
  totalDocuments += 1;

  // Users (hashed passwords only — zero plaintext stored)
  let usersSeeded = 0;
  if (users.length > 0) {
    const usersCol = db.collection<Record<string, unknown>>('users');
    await usersCol.createIndex({ email: 1 }, { unique: true });
    for (const u of users) {
      await usersCol.updateOne(
        { email: u.email.toLowerCase() },
        options?.overwrite
          ? { $set: { ...u, email: u.email.toLowerCase(), _id: u.id } }
          : { $setOnInsert: { ...u, email: u.email.toLowerCase(), _id: u.id } },
        { upsert: true },
      );
      usersSeeded += 1;
    }
  }

  // Ensure fast lookup indexes
  await Promise.all([
    db.collection('certificates').createIndex({ certificateCode: 1 }).catch(() => {}),
    db.collection('students').createIndex({ branchId: 1 }).catch(() => {}),
    db.collection('payments').createIndex({ studentId: 1 }).catch(() => {}),
    db.collection('authLogs').createIndex({ timestamp: -1 }).catch(() => {}),
    db.collection('auditLogs').createIndex({ timestamp: -1 }).catch(() => {}),
  ]);

  return { collectionsSeeded, totalDocuments, usersSeeded };
}
