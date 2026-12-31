import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, limit, query, setDoc, where } from 'firebase/firestore';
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
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  fetchCollectionSafe,
  logAuditAction,
  patchDocument,
  removeDocument,
  saveDocument,
  seedOrResetDemoDatabase,
} from '../lib/firestoreStore';
import {
  AcademySettings,
  AdmissionInquiry,
  Announcement,
  Assignment,
  AssignmentSubmission,
  AttendanceRecord,
  AuditLog,
  Batch,
  Category,
  Certificate,
  ClassSchedule,
  Course,
  CourseModule,
  Enrollment,
  IntegrationStatus,
  Lesson,
  Payment,
  PracticalAssessment,
  Quiz,
  QuizAttempt,
  ResourceMeta,
  Student,
  TrainerPrivate,
  TrainerPublic,
  UserRole,
} from '../types/lms';

export type PortalView = 'admin' | 'trainer' | 'student';

interface ToastState {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
}

interface LmsContextValue {
  user: User | null;
  authReady: boolean;
  userRole: UserRole;
  isAdmin: boolean;
  isDbSeeded: boolean;
  activePortal: PortalView;
  setActivePortal: (portal: PortalView) => void;
  previewTrainerId: string;
  setPreviewTrainerId: (id: string) => void;
  previewStudentId: string;
  setPreviewStudentId: (id: string) => void;
  loading: boolean;
  toast: ToastState | null;
  notify: (message: string, tone?: ToastState['tone']) => void;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshData: () => Promise<void>;
  seedDemoData: () => Promise<void>;

  categories: Category[];
  courses: Course[];
  modules: CourseModule[];
  lessons: Lesson[];
  trainers: TrainerPublic[];
  trainerPrivate: TrainerPrivate[];
  students: Student[];
  batches: Batch[];
  schedules: ClassSchedule[];
  enrollments: Enrollment[];
  attendance: AttendanceRecord[];
  assignments: Assignment[];
  submissions: AssignmentSubmission[];
  quizzes: Quiz[];
  quizAttempts: QuizAttempt[];
  practicalAssessments: PracticalAssessment[];
  payments: Payment[];
  certificates: Certificate[];
  inquiries: AdmissionInquiry[];
  announcements: Announcement[];
  resources: ResourceMeta[];
  auditLogs: AuditLog[];
  settings: AcademySettings;
  integrations: IntegrationStatus[];

  // CRUD actions
  upsertCategory: (item: Category) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  upsertCourse: (item: Course) => Promise<void>;
  deleteCourse: (id: string) => Promise<void>;
  upsertModule: (item: CourseModule) => Promise<void>;
  deleteModule: (id: string) => Promise<void>;
  upsertLesson: (item: Lesson) => Promise<void>;
  deleteLesson: (id: string) => Promise<void>;
  upsertTrainer: (pub: TrainerPublic, priv?: TrainerPrivate) => Promise<void>;
  deleteTrainer: (id: string) => Promise<void>;
  upsertStudent: (item: Student) => Promise<void>;
  deleteStudent: (id: string) => Promise<void>;
  upsertBatch: (item: Batch) => Promise<void>;
  deleteBatch: (id: string) => Promise<void>;
  upsertSchedule: (item: ClassSchedule) => Promise<void>;
  deleteSchedule: (id: string) => Promise<void>;
  upsertEnrollment: (item: Enrollment) => Promise<void>;
  markLessonComplete: (enrollmentId: string, lessonId: string, totalLessons: number) => Promise<void>;
  upsertAttendance: (item: AttendanceRecord) => Promise<void>;
  upsertAssignment: (item: Assignment) => Promise<void>;
  deleteAssignment: (id: string) => Promise<void>;
  upsertSubmission: (item: AssignmentSubmission) => Promise<void>;
  upsertQuizAttempt: (item: QuizAttempt) => Promise<void>;
  upsertPracticalAssessment: (item: PracticalAssessment) => Promise<void>;
  upsertPayment: (item: Payment) => Promise<void>;
  upsertCertificate: (item: Certificate) => Promise<void>;
  submitPublicInquiry: (item: AdmissionInquiry) => Promise<boolean>;
  updateInquiry: (item: AdmissionInquiry) => Promise<void>;
  convertInquiryToStudent: (inquiry: AdmissionInquiry, batchId?: string) => Promise<void>;
  upsertAnnouncement: (item: Announcement) => Promise<void>;
  upsertResource: (item: ResourceMeta) => Promise<void>;
  deleteResource: (id: string) => Promise<void>;
  saveSettings: (next: AcademySettings) => Promise<void>;
  verifyCertificateByCode: (code: string) => Promise<Certificate | null>;
}

const LmsContext = createContext<LmsContextValue | null>(null);

export const LmsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userRole, setUserRole] = useState<UserRole>('student');
  const [isDbSeeded, setIsDbSeeded] = useState(false);
  const [activePortal, setActivePortal] = useState<PortalView>('admin');
  const [previewTrainerId, setPreviewTrainerId] = useState('trn-1');
  const [previewStudentId, setPreviewStudentId] = useState('stu-1');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  // Initialize with clearly labeled demo records so public catalog is always rich
  const [categories, setCategories] = useState<Category[]>(DEMO_CATEGORIES);
  const [courses, setCourses] = useState<Course[]>(DEMO_COURSES);
  const [modules, setModules] = useState<CourseModule[]>(DEMO_MODULES);
  const [lessons, setLessons] = useState<Lesson[]>(DEMO_LESSONS);
  const [trainers, setTrainers] = useState<TrainerPublic[]>(DEMO_TRAINERS_PUBLIC);
  const [trainerPrivate, setTrainerPrivate] = useState<TrainerPrivate[]>(DEMO_TRAINERS_PRIVATE);
  const [students, setStudents] = useState<Student[]>(DEMO_STUDENTS);
  const [batches, setBatches] = useState<Batch[]>(DEMO_BATCHES);
  const [schedules, setSchedules] = useState<ClassSchedule[]>(DEMO_SCHEDULES);
  const [enrollments, setEnrollments] = useState<Enrollment[]>(DEMO_ENROLLMENTS);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(DEMO_ATTENDANCE);
  const [assignments, setAssignments] = useState<Assignment[]>(DEMO_ASSIGNMENTS);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>(DEMO_SUBMISSIONS);
  const [quizzes, setQuizzes] = useState<Quiz[]>(DEMO_QUIZZES);
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>(DEMO_QUIZ_ATTEMPTS);
  const [practicalAssessments, setPracticalAssessments] = useState<PracticalAssessment[]>(DEMO_PRACTICAL_ASSESSMENTS);
  const [payments, setPayments] = useState<Payment[]>(DEMO_PAYMENTS);
  const [certificates, setCertificates] = useState<Certificate[]>(DEMO_CERTIFICATES);
  const [inquiries, setInquiries] = useState<AdmissionInquiry[]>(DEMO_INQUIRIES);
  const [announcements, setAnnouncements] = useState<Announcement[]>(DEMO_ANNOUNCEMENTS);
  const [resources, setResources] = useState<ResourceMeta[]>(DEMO_RESOURCES);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [settings, setSettings] = useState<AcademySettings>(DEFAULT_SETTINGS);
  const [integrations, setIntegrations] = useState<IntegrationStatus[]>([]);

  const isAdmin = userRole === 'super_admin' || userRole === 'admin';

  const notify = useCallback((message: string, tone: ToastState['tone'] = 'info') => {
    const id = Date.now();
    setToast({ id, message, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4200);
  }, []);

  // Fetch honest backend integration statuses
  useEffect(() => {
    fetch('/api/integrations/status')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.integrations)) {
          setIntegrations(data.integrations);
        }
      })
      .catch(() => {
        // Ignore if offline during initial mount
      });
  }, []);

  // Firestore startup connectivity check
  useEffect(() => {
    testFirestoreConnection();
  }, []);

  // Resolve user role and sync user profile
  const resolveRole = useCallback(async (currentUser: User): Promise<UserRole> => {
    const email = (currentUser.email || '').toLowerCase();
    if (email === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() && currentUser.emailVerified) {
      await setDoc(
        doc(db, 'users', currentUser.uid),
        {
          uid: currentUser.uid,
          name: currentUser.displayName || 'Super Admin',
          email: currentUser.email || '',
          role: 'super_admin',
          photoUrl: currentUser.photoURL || '',
          active: true,
          updatedAt: new Date().toISOString(),
        },
        { merge: true },
      ).catch(() => {});
      return 'super_admin';
    }

    try {
      const adminSnap = await getDoc(doc(db, 'admins', currentUser.uid));
      if (adminSnap.exists()) {
        return (adminSnap.data().role as UserRole) || 'admin';
      }
      const userSnap = await getDoc(doc(db, 'users', currentUser.uid));
      if (userSnap.exists()) {
        return (userSnap.data().role as UserRole) || 'student';
      }
      await setDoc(doc(db, 'users', currentUser.uid), {
        uid: currentUser.uid,
        name: currentUser.displayName || 'Learner',
        email: currentUser.email || '',
        role: 'student',
        photoUrl: currentUser.photoURL || '',
        active: true,
        updatedAt: new Date().toISOString(),
      });
      return 'student';
    } catch {
      return 'student';
    }
  }, []);

  const refreshData = useCallback(async () => {
    setLoading(true);
    try {
      const pubCoursesSnap = await getDocs(
        query(collection(db, 'courses'), where('published', '==', true), limit(50)),
      );
      if (!pubCoursesSnap.empty) {
        setCourses(pubCoursesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as Course));
        setIsDbSeeded(true);
      }

      const [pubCats, pubMods, pubLes, pubTrn, pubBat] = await Promise.all([
        getDocs(query(collection(db, 'categories'), limit(40))).catch(() => null),
        getDocs(query(collection(db, 'modules'), limit(120))).catch(() => null),
        getDocs(query(collection(db, 'lessons'), limit(150))).catch(() => null),
        getDocs(query(collection(db, 'trainers'), limit(40))).catch(() => null),
        getDocs(query(collection(db, 'batches'), limit(40))).catch(() => null),
      ]);

      if (pubCats && !pubCats.empty) setCategories(pubCats.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as Category));
      if (pubMods && !pubMods.empty) setModules(pubMods.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as CourseModule));
      if (pubLes && !pubLes.empty) setLessons(pubLes.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as Lesson));
      if (pubTrn && !pubTrn.empty) setTrainers(pubTrn.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as TrainerPublic));
      if (pubBat && !pubBat.empty) setBatches(pubBat.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as Batch));

      if (auth.currentUser) {
        const role = await resolveRole(auth.currentUser);
        setUserRole(role);
        if (role === 'super_admin' || role === 'admin') {
          const [
            allCourses,
            allStudents,
            allPriv,
            allSchedules,
            allEnrollments,
            allAttendance,
            allAssignments,
            allSubmissions,
            allQuizzes,
            allAttempts,
            allPracticals,
            allPayments,
            allCerts,
            allInquiries,
            allAnnouncements,
            allResources,
            allLogs,
            settingsSnap,
          ] = await Promise.all([
            fetchCollectionSafe<Course>('courses', 100).catch(() => []),
            fetchCollectionSafe<Student>('students', 150).catch(() => []),
            fetchCollectionSafe<TrainerPrivate>('trainerPrivate', 50).catch(() => []),
            fetchCollectionSafe<ClassSchedule>('schedules', 100).catch(() => []),
            fetchCollectionSafe<Enrollment>('enrollments', 150).catch(() => []),
            fetchCollectionSafe<AttendanceRecord>('attendance', 200).catch(() => []),
            fetchCollectionSafe<Assignment>('assignments', 100).catch(() => []),
            fetchCollectionSafe<AssignmentSubmission>('submissions', 150).catch(() => []),
            fetchCollectionSafe<Quiz>('quizzes', 60).catch(() => []),
            fetchCollectionSafe<QuizAttempt>('quizAttempts', 150).catch(() => []),
            fetchCollectionSafe<PracticalAssessment>('practicalAssessments', 150).catch(() => []),
            fetchCollectionSafe<Payment>('payments', 150).catch(() => []),
            fetchCollectionSafe<Certificate>('certificates', 150).catch(() => []),
            fetchCollectionSafe<AdmissionInquiry>('inquiries', 150).catch(() => []),
            fetchCollectionSafe<Announcement>('announcements', 80).catch(() => []),
            fetchCollectionSafe<ResourceMeta>('resources', 120).catch(() => []),
            fetchCollectionSafe<AuditLog>('auditLogs', 80).catch(() => []),
            getDoc(doc(db, 'settings', 'organization')).catch(() => null),
          ]);

          if (allCourses.length) {
            setCourses(allCourses);
            setIsDbSeeded(true);
          }
          if (allStudents.length) setStudents(allStudents);
          if (allPriv.length) setTrainerPrivate(allPriv);
          if (allSchedules.length) setSchedules(allSchedules);
          if (allEnrollments.length) setEnrollments(allEnrollments);
          if (allAttendance.length) setAttendance(allAttendance);
          if (allAssignments.length) setAssignments(allAssignments);
          if (allSubmissions.length) setSubmissions(allSubmissions);
          if (allQuizzes.length) setQuizzes(allQuizzes);
          if (allAttempts.length) setQuizAttempts(allAttempts);
          if (allPracticals.length) setPracticalAssessments(allPracticals);
          if (allPayments.length) setPayments(allPayments);
          if (allCerts.length) setCertificates(allCerts);
          if (allInquiries.length) setInquiries(allInquiries);
          if (allAnnouncements.length) setAnnouncements(allAnnouncements);
          if (allResources.length) setResources(allResources);
          if (allLogs.length) {
            setAuditLogs(allLogs.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || '')));
          }
          if (settingsSnap && settingsSnap.exists()) {
            setSettings({ ...DEFAULT_SETTINGS, ...(settingsSnap.data() as Partial<AcademySettings>) });
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, [resolveRole]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const role = await resolveRole(nextUser);
        setUserRole(role);
        setActivePortal(role === 'super_admin' || role === 'admin' ? 'admin' : role === 'trainer' ? 'trainer' : 'student');
      } else {
        setUserRole('student');
      }
      setAuthReady(true);
      await refreshData();
    });
    return () => unsub();
  }, [resolveRole, refreshData]);

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Signed in successfully.', 'success');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Sign-in cancelled.', 'error');
    }
  };

  const logout = async () => {
    await signOut(auth);
    notify('Signed out.', 'info');
  };

  const seedDemoData = async () => {
    if (!isAdmin || !user) {
      notify('Administrator sign-in is required to seed or reset the database.', 'error');
      return;
    }
    setLoading(true);
    try {
      const { totalRecords } = await seedOrResetDemoDatabase(user.email || 'admin');
      await refreshData();
      setIsDbSeeded(true);
      notify(`Database seeded with ${totalRecords} sample records.`, 'success');
    } catch (error) {
      notify('Failed to seed database. Verify Firestore rules and admin sign-in.', 'error');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const actor = user?.email || 'demo-session';

  // Helper to persist when signed in with admin permission, otherwise update local state clearly
  const persistOrLocal = async <T extends { id: string }>(
    col: string,
    item: T,
    setter: React.Dispatch<React.SetStateAction<T[]>>,
    auditLabel?: string,
    requireAdmin = false,
  ) => {
    setter((prev) => {
      const idx = prev.findIndex((p) => p.id === item.id);
      if (idx === -1) return [item, ...prev];
      const next = [...prev];
      next[idx] = item;
      return next;
    });
    if (user && (!requireAdmin || isAdmin)) {
      try {
        await saveDocument(col, item);
        if (auditLabel) await logAuditAction(actor, auditLabel, col, item.id);
      } catch (err) {
        notify('Saved locally; Firestore write was blocked by permissions.', 'error');
        console.error(err);
      }
    }
  };

  const deleteOrLocal = async <T extends { id: string }>(
    col: string,
    id: string,
    setter: React.Dispatch<React.SetStateAction<T[]>>,
    auditLabel?: string,
  ) => {
    setter((prev) => prev.filter((p) => p.id !== id));
    if (user && isAdmin) {
      try {
        await removeDocument(col, id);
        if (auditLabel) await logAuditAction(actor, auditLabel, col, id);
      } catch (err) {
        notify('Removed locally; Firestore delete requires admin permissions.', 'error');
        console.error(err);
      }
    }
  };

  const upsertCategory = async (item: Category) => {
    await persistOrLocal('categories', item, setCategories, `Saved category ${item.name}`, true);
    notify(`Category "${item.name}" saved.`, 'success');
  };
  const deleteCategory = async (id: string) => {
    await deleteOrLocal('categories', id, setCategories, 'Deleted category');
    notify('Category removed.', 'info');
  };

  const upsertCourse = async (item: Course) => {
    await persistOrLocal('courses', item, setCourses, `Saved course ${item.title}`, true);
    notify(`Course "${item.title}" saved.`, 'success');
  };
  const deleteCourse = async (id: string) => {
    await deleteOrLocal('courses', id, setCourses, 'Deleted course');
    notify('Course deleted.', 'info');
  };

  const upsertModule = async (item: CourseModule) => {
    await persistOrLocal('modules', item, setModules, `Saved module ${item.title}`);
    notify(`Module "${item.title}" saved.`, 'success');
  };
  const deleteModule = async (id: string) => {
    await deleteOrLocal('modules', id, setModules, 'Deleted module');
    notify('Module deleted.', 'info');
  };

  const upsertLesson = async (item: Lesson) => {
    await persistOrLocal('lessons', item, setLessons, `Saved lesson ${item.title}`);
    notify(`Lesson "${item.title}" saved.`, 'success');
  };
  const deleteLesson = async (id: string) => {
    await deleteOrLocal('lessons', id, setLessons, 'Deleted lesson');
    notify('Lesson deleted.', 'info');
  };

  const upsertTrainer = async (pub: TrainerPublic, priv?: TrainerPrivate) => {
    await persistOrLocal('trainers', pub, setTrainers, `Saved trainer ${pub.name}`, true);
    if (priv) {
      await persistOrLocal('trainerPrivate', priv, setTrainerPrivate, undefined, true);
    }
    notify(`Trainer "${pub.name}" saved.`, 'success');
  };
  const deleteTrainer = async (id: string) => {
    await deleteOrLocal('trainers', id, setTrainers, 'Deleted trainer');
    await deleteOrLocal('trainerPrivate', id, setTrainerPrivate);
    notify('Trainer removed.', 'info');
  };

  const upsertStudent = async (item: Student) => {
    await persistOrLocal('students', item, setStudents, `Saved student ${item.fullName}`, true);
    notify(`Student "${item.fullName}" saved.`, 'success');
  };
  const deleteStudent = async (id: string) => {
    await deleteOrLocal('students', id, setStudents, 'Deleted student');
    notify('Student record removed.', 'info');
  };

  const upsertBatch = async (item: Batch) => {
    await persistOrLocal('batches', item, setBatches, `Saved batch ${item.name}`);
    notify(`Batch "${item.name}" saved.`, 'success');
  };
  const deleteBatch = async (id: string) => {
    await deleteOrLocal('batches', id, setBatches, 'Deleted batch');
    notify('Batch removed.', 'info');
  };

  const upsertSchedule = async (item: ClassSchedule) => {
    await persistOrLocal('schedules', item, setSchedules, `Saved class ${item.title}`);
    notify(`Session "${item.title}" saved.`, 'success');
  };
  const deleteSchedule = async (id: string) => {
    await deleteOrLocal('schedules', id, setSchedules, 'Deleted schedule');
    notify('Session removed.', 'info');
  };

  const upsertEnrollment = async (item: Enrollment) => {
    await persistOrLocal('enrollments', item, setEnrollments, `Updated enrollment for ${item.studentName}`, true);
    notify('Enrollment updated.', 'success');
  };

  const markLessonComplete = async (enrollmentId: string, lessonId: string, totalLessons: number) => {
    const existing = enrollments.find((e) => e.id === enrollmentId);
    if (!existing) return;
    const completed = existing.completedLessonIds.includes(lessonId)
      ? existing.completedLessonIds
      : [...existing.completedLessonIds, lessonId];
    const progressPct = Math.min(100, Math.round((completed.length / Math.max(1, totalLessons)) * 100));
    const updated: Enrollment = { ...existing, completedLessonIds: completed, progressPct };
    setEnrollments((prev) => prev.map((e) => (e.id === enrollmentId ? updated : e)));
    setStudents((prev) => prev.map((s) => (s.id === existing.studentId ? { ...s, progressPct } : s)));
    if (user) {
      await patchDocument('enrollments', enrollmentId, {
        completedLessonIds: completed,
        progressPct,
        updatedAt: new Date().toISOString(),
      }).catch(() => {});
    }
    notify('Lesson marked complete.', 'success');
  };

  const upsertAttendance = async (item: AttendanceRecord) => {
    await persistOrLocal('attendance', item, setAttendance, `Marked attendance for ${item.studentName}`);
  };

  const upsertAssignment = async (item: Assignment) => {
    await persistOrLocal('assignments', item, setAssignments, `Saved assignment ${item.title}`);
    notify(`Assignment "${item.title}" saved.`, 'success');
  };
  const deleteAssignment = async (id: string) => {
    await deleteOrLocal('assignments', id, setAssignments, 'Deleted assignment');
    notify('Assignment removed.', 'info');
  };

  const upsertSubmission = async (item: AssignmentSubmission) => {
    await persistOrLocal('submissions', item, setSubmissions, `Updated submission ${item.assignmentTitle}`);
    notify(item.status === 'graded' ? 'Submission graded.' : 'Assignment submitted.', 'success');
  };

  const upsertQuizAttempt = async (item: QuizAttempt) => {
    await persistOrLocal('quizAttempts', item, setQuizAttempts);
    notify('Quiz attempt submitted.', 'success');
  };

  const upsertPracticalAssessment = async (item: PracticalAssessment) => {
    await persistOrLocal('practicalAssessments', item, setPracticalAssessments, `Recorded practical assessment for ${item.studentName}`);
    notify(`Practical assessment recorded for ${item.studentName}.`, 'success');
  };

  const upsertPayment = async (item: Payment) => {
    await persistOrLocal('payments', item, setPayments, `Updated invoice ${item.invoiceNumber}`, true);
    notify(`Invoice ${item.invoiceNumber} updated.`, 'success');
  };

  const upsertCertificate = async (item: Certificate) => {
    await persistOrLocal('certificates', item, setCertificates, `Updated certificate ${item.certificateCode}`, true);
    notify(`Certificate ${item.certificateCode} (${item.status}).`, 'success');
  };

  const submitPublicInquiry = async (item: AdmissionInquiry): Promise<boolean> => {
    setInquiries((prev) => [item, ...prev]);
    try {
      await saveDocument('inquiries', item);
      notify('Admission inquiry submitted. Our admissions desk will follow up.', 'success');
      return true;
    } catch {
      notify('Inquiry recorded locally for preview. Sign in or check rules for live sync.', 'info');
      return true;
    }
  };

  const updateInquiry = async (item: AdmissionInquiry) => {
    await persistOrLocal('inquiries', item, setInquiries, `Updated inquiry ${item.fullName}`, true);
    notify(`Inquiry for ${item.fullName} updated.`, 'success');
  };

  const convertInquiryToStudent = async (inquiry: AdmissionInquiry, batchId?: string) => {
    const chosenBatch = batches.find((b) => b.id === batchId) || batches.find((b) => b.courseId === inquiry.courseId) || batches[0];
    const course = courses.find((c) => c.id === inquiry.courseId) || courses[0];
    const studentId = `stu-${Date.now()}`;
    const studentCode = `BB-STU-${String(1031 + students.length)}`;
    const student: Student = {
      id: studentId,
      studentCode,
      fullName: inquiry.fullName,
      email: inquiry.email,
      phone: inquiry.phone,
      address: inquiry.location,
      city: inquiry.location,
      registrationDate: new Date().toISOString().slice(0, 10),
      courseId: course.id,
      courseTitle: course.title,
      batchId: chosenBatch?.id || '',
      batchName: chosenBatch?.name || 'Unassigned',
      mode: inquiry.preferredMode,
      enrollmentStatus: 'active',
      paymentStatus: 'pending',
      progressPct: 0,
      attendancePct: 100,
      isDemo: true,
    };
    const enrollment: Enrollment = {
      id: `enr-${studentId}`,
      studentId,
      studentName: student.fullName,
      courseId: course.id,
      courseTitle: course.title,
      batchId: student.batchId,
      mode: student.mode,
      status: 'active',
      completedLessonIds: [],
      progressPct: 0,
      enrolledAt: student.registrationDate,
      isDemo: true,
    };
    const payment: Payment = {
      id: `pay-${studentId}`,
      invoiceNumber: `INV-2026-${String(4100 + payments.length)}`,
      studentId,
      studentName: student.fullName,
      courseId: course.id,
      courseTitle: course.title,
      totalFeeInr: course.feeInr,
      discountInr: 0,
      paidAmountInr: 0,
      balanceInr: course.feeInr,
      status: 'pending',
      dueDate: chosenBatch?.startDate || new Date().toISOString().slice(0, 10),
      gatewayStatus: 'Awaiting invoice settlement',
      installments: [
        {
          label: 'Full Course Fee',
          amountInr: course.feeInr,
          dueDate: chosenBatch?.startDate || new Date().toISOString().slice(0, 10),
          status: 'pending',
        },
      ],
      isDemo: true,
    };

    await upsertStudent(student);
    await upsertEnrollment(enrollment);
    await upsertPayment(payment);
    if (chosenBatch) {
      await upsertBatch({ ...chosenBatch, enrolledCount: chosenBatch.enrolledCount + 1 });
    }
    await updateInquiry({ ...inquiry, status: 'confirmed' });
    notify(`Converted ${inquiry.fullName} into enrolled student ${studentCode}.`, 'success');
  };

  const upsertAnnouncement = async (item: Announcement) => {
    await persistOrLocal('announcements', item, setAnnouncements, `Published announcement ${item.title}`);
    notify('Announcement published in-app.', 'success');
  };

  const upsertResource = async (item: ResourceMeta) => {
    await persistOrLocal('resources', item, setResources, `Added resource ${item.title}`);
    notify(`Resource "${item.title}" indexed.`, 'success');
  };
  const deleteResource = async (id: string) => {
    await deleteOrLocal('resources', id, setResources, 'Deleted resource');
    notify('Resource metadata deleted.', 'info');
  };

  const saveSettings = async (next: AcademySettings) => {
    setSettings(next);
    if (user && isAdmin) {
      await setDoc(doc(db, 'settings', 'organization'), { ...next, updatedAt: new Date().toISOString() }, { merge: true }).catch(() => {});
      await logAuditAction(actor, 'Updated academy settings', 'settings', 'organization');
    }
    notify('Academy settings saved.', 'success');
  };

  const verifyCertificateByCode = async (code: string): Promise<Certificate | null> => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return null;
    try {
      const snap = await getDoc(doc(db, 'certificates', normalized));
      if (snap.exists()) {
        return { id: snap.id, ...(snap.data() as Record<string, unknown>) } as Certificate;
      }
    } catch {
      // Fallback to local memory match for demo verification
    }
    return certificates.find((c) => c.certificateCode.toUpperCase() === normalized) || null;
  };

  return (
    <LmsContext.Provider
      value={{
        user,
        authReady,
        userRole,
        isAdmin,
        isDbSeeded,
        activePortal,
        setActivePortal,
        previewTrainerId,
        setPreviewTrainerId,
        previewStudentId,
        setPreviewStudentId,
        loading,
        toast,
        notify,
        signInWithGoogle,
        logout,
        refreshData,
        seedDemoData,
        categories,
        courses,
        modules,
        lessons,
        trainers,
        trainerPrivate,
        students,
        batches,
        schedules,
        enrollments,
        attendance,
        assignments,
        submissions,
        quizzes,
        quizAttempts,
        practicalAssessments,
        payments,
        certificates,
        inquiries,
        announcements,
        resources,
        auditLogs,
        settings,
        integrations,
        upsertCategory,
        deleteCategory,
        upsertCourse,
        deleteCourse,
        upsertModule,
        deleteModule,
        upsertLesson,
        deleteLesson,
        upsertTrainer,
        deleteTrainer,
        upsertStudent,
        deleteStudent,
        upsertBatch,
        deleteBatch,
        upsertSchedule,
        deleteSchedule,
        upsertEnrollment,
        markLessonComplete,
        upsertAttendance,
        upsertAssignment,
        deleteAssignment,
        upsertSubmission,
        upsertQuizAttempt,
        upsertPracticalAssessment,
        upsertPayment,
        upsertCertificate,
        submitPublicInquiry,
        updateInquiry,
        convertInquiryToStudent,
        upsertAnnouncement,
        upsertResource,
        deleteResource,
        saveSettings,
        verifyCertificateByCode,
      }}
    >
      {children}
    </LmsContext.Provider>
  );
};

export const useLms = (): LmsContextValue => {
  const ctx = useContext(LmsContext);
  if (!ctx) throw new Error('useLms must be used inside LmsProvider');
  return ctx;
};
