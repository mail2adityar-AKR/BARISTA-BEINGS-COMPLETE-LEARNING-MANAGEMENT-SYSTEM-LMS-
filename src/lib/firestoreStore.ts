import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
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
} from '../data/demoData';
import {
  DEMO_ALUMNI,
  DEMO_APPLICATIONS,
  DEMO_AUTOMATIONS,
  DEMO_BACKUPS,
  DEMO_BRANCHES,
  DEMO_CRM_LEADS,
  DEMO_CUSTOM_ROLES,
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
} from '../data/businessDemoData';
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
} from '../data/erpDemoData';
import { db, handleFirestoreError, OperationType } from './firebase';

// Strip undefined properties cleanly for Firestore writes
function clean<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out as T;
}

export async function fetchCollectionSafe<T>(collectionName: string, maxDocs = 100): Promise<T[]> {
  try {
    const snap = await getDocs(query(collection(db, collectionName), limit(maxDocs)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as T);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionName);
  }
}

export async function fetchPublicCatalog<T>(collectionName: string, filterPublished = false): Promise<T[]> {
  try {
    const q = filterPublished
      ? query(collection(db, collectionName), where('published', '==', true), limit(50))
      : query(collection(db, collectionName), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as T);
  } catch {
    return [];
  }
}

export async function saveDocument<T extends { id: string }>(
  collectionName: string,
  item: T,
): Promise<void> {
  const path = `${collectionName}/${item.id}`;
  try {
    await setDoc(doc(db, collectionName, item.id), clean(item as unknown as Record<string, unknown>), {
      merge: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function patchDocument(
  collectionName: string,
  id: string,
  patch: Record<string, unknown>,
): Promise<void> {
  const path = `${collectionName}/${id}`;
  try {
    await updateDoc(doc(db, collectionName, id), clean(patch));
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeDocument(collectionName: string, id: string): Promise<void> {
  const path = `${collectionName}/${id}`;
  try {
    await deleteDoc(doc(db, collectionName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedOrResetDemoDatabase(actorEmail: string): Promise<{ totalRecords: number }> {
  const items: Array<{ col: string; id: string; data: Record<string, unknown> }> = [];

  const pushAll = <T extends { id: string }>(col: string, rows: T[]) => {
    for (const r of rows) {
      items.push({ col, id: r.id, data: clean(r as unknown as Record<string, unknown>) });
    }
  };

  pushAll('categories', DEMO_CATEGORIES);
  pushAll('courses', DEMO_COURSES);
  pushAll('modules', DEMO_MODULES);
  pushAll('lessons', DEMO_LESSONS);
  pushAll('trainers', DEMO_TRAINERS_PUBLIC);
  pushAll('trainerPrivate', DEMO_TRAINERS_PRIVATE);
  pushAll('students', DEMO_STUDENTS);
  pushAll('batches', DEMO_BATCHES);
  pushAll('schedules', DEMO_SCHEDULES);
  pushAll('enrollments', DEMO_ENROLLMENTS);
  pushAll('attendance', DEMO_ATTENDANCE);
  pushAll('assignments', DEMO_ASSIGNMENTS);
  pushAll('submissions', DEMO_SUBMISSIONS);
  pushAll('quizzes', DEMO_QUIZZES);
  pushAll('quizAnswerKeys', DEMO_QUIZ_ANSWER_KEYS);
  pushAll('quizAttempts', DEMO_QUIZ_ATTEMPTS);
  pushAll('practicalAssessments', DEMO_PRACTICAL_ASSESSMENTS);
  pushAll('payments', DEMO_PAYMENTS);
  pushAll('certificates', DEMO_CERTIFICATES);
  pushAll('inquiries', DEMO_INQUIRIES);
  pushAll('announcements', DEMO_ANNOUNCEMENTS);
  pushAll('resources', DEMO_RESOURCES);

  // Extended Business Management Modules 1–20
  pushAll('branches', DEMO_BRANCHES);
  pushAll('crmLeads', DEMO_CRM_LEADS);
  pushAll('expenses', DEMO_EXPENSES);
  pushAll('vendorPayments', DEMO_VENDOR_PAYMENTS);
  pushAll('staff', DEMO_STAFF);
  pushAll('leaveRequests', DEMO_LEAVE_REQUESTS);
  pushAll('payroll', DEMO_PAYROLL);
  pushAll('inventory', DEMO_INVENTORY);
  pushAll('equipment', DEMO_EQUIPMENT);
  pushAll('suppliers', DEMO_SUPPLIERS);
  pushAll('tickets', DEMO_TICKETS);
  pushAll('rooms', DEMO_ROOMS);
  pushAll('questionBank', DEMO_QUESTION_BANK);
  pushAll('feedback', DEMO_FEEDBACK);
  pushAll('employers', DEMO_EMPLOYERS);
  pushAll('jobs', DEMO_JOBS);
  pushAll('jobApplications', DEMO_APPLICATIONS);
  pushAll('alumni', DEMO_ALUMNI);
  pushAll('automations', DEMO_AUTOMATIONS);
  pushAll('messageTemplates', DEMO_TEMPLATES);
  pushAll('roles', COMPLETE_12_ROLES);
  pushAll('importHistory', DEMO_IMPORT_HISTORY);
  pushAll('backups', DEMO_BACKUPS);

  // Master Upgrade ERP Collections
  pushAll('skillPassports', DEMO_SKILL_PASSPORTS);
  pushAll('labBookings', DEMO_LAB_BOOKINGS);
  pushAll('videoAssessments', DEMO_VIDEO_ASSESSMENTS);
  pushAll('cuppingSessions', DEMO_CUPPING_SESSIONS);
  pushAll('tastingNotes', DEMO_TASTING_NOTES);
  pushAll('stockMovements', DEMO_STOCK_MOVEMENTS);
  pushAll('purchaseOrders', DEMO_PURCHASE_ORDERS);
  pushAll('commLogs', DEMO_COMM_LOGS);

  items.push({
    col: 'settings',
    id: 'organization',
    data: { ...DEFAULT_SETTINGS, updatedAt: new Date().toISOString() },
  });
  items.push({
    col: 'auditLogs',
    id: `log-seed-${Date.now()}`,
    data: {
      id: `log-seed-${Date.now()}`,
      actorEmail,
      action: 'Seeded/Reset complete Barista Beings LMS + Business demo dataset',
      entityType: 'system',
      entityId: 'demo-dataset',
      timestamp: new Date().toISOString(),
    },
  });

  // Firestore batch limit is 500 ops; chunk cleanly at 150
  const CHUNK = 150;
  for (let i = 0; i < items.length; i += CHUNK) {
    const batch = writeBatch(db);
    for (const entry of items.slice(i, i + CHUNK)) {
      batch.set(doc(db, entry.col, entry.id), entry.data, { merge: false });
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
    }
  }

  return { totalRecords: items.length };
}

export async function logAuditAction(
  actorEmail: string,
  action: string,
  entityType: string,
  entityId: string,
): Promise<void> {
  const id = `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      id,
      actorEmail,
      action,
      entityType,
      entityId,
      timestamp: new Date().toISOString(),
    });
  } catch {
    // Do not interrupt primary action if audit write fails
  }
}
