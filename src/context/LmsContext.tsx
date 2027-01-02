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
  DEFAULT_DASHBOARD_WIDGETS,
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
import {
  DEMO_COUPONS,
  DEMO_PRICE_HISTORY,
  DEMO_STAFF_TASKS,
  INITIAL_SYSTEM_READINESS,
} from '../data/erpPhase2Data';
import {
  AcademySettings,
  AdmissionInquiry,
  AlumniProfile,
  Announcement,
  Assignment,
  AssignmentSubmission,
  AttendanceRecord,
  AuditLog,
  AuthSessionUser,
  AutomationRule,
  BackupRecord,
  Batch,
  Branch,
  Category,
  Certificate,
  ClassSchedule,
  CommunicationLog,
  CouponCode,
  Course,
  CourseModule,
  CrmLead,
  CuppingSession,
  CustomRole,
  DashboardWidgetConfig,
  Employer,
  Enrollment,
  EquipmentAsset,
  Expense,
  FeedbackEntry,
  ImportHistoryItem,
  IntegrationStatus,
  InventoryItem,
  JobApplication,
  JobPosting,
  LabBooking,
  LeaveRequest,
  Lesson,
  MessageTemplate,
  Payment,
  PayrollRecord,
  PortalRole,
  PracticalAssessment,
  PriceChangeHistory,
  PurchaseOrder,
  QuestionBankItem,
  Quiz,
  QuizAttempt,
  ResourceMeta,
  RoleDirectoryEntry,
  SkillPassportEntry,
  StaffMember,
  StaffTask,
  StockMovement,
  Student,
  Supplier,
  SupportTicket,
  SystemReadinessItem,
  TastingNote,
  TicketReply,
  TrainerPrivate,
  TrainerPublic,
  TrainingRoom,
  UserRole,
  VendorPayment,
  VideoAssessment,
} from '../types/lms';

const WIDGETS_STORAGE_KEY = 'bb_lms_dashboard_widgets_v1';
const DATE_RANGE_STORAGE_KEY = 'bb_lms_dashboard_range_v1';

export type PortalView = 'super_admin' | 'admin' | 'trainer' | 'staff' | 'branch_manager' | 'student' | 'alumni';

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
  settlePaymentWithAutoPay: (
    payment: Payment,
    options?: { method?: 'auto_pay' | 'upi_autopay' | 'card_autopay'; amountInr?: number },
  ) => Promise<{ ok: boolean; reference?: string; error?: string }>;
  upsertCertificate: (item: Certificate) => Promise<void>;
  submitPublicInquiry: (item: AdmissionInquiry) => Promise<boolean>;
  updateInquiry: (item: AdmissionInquiry) => Promise<void>;
  convertInquiryToStudent: (inquiry: AdmissionInquiry, batchId?: string) => Promise<void>;
  upsertAnnouncement: (item: Announcement) => Promise<void>;
  upsertResource: (item: ResourceMeta) => Promise<void>;
  deleteResource: (id: string) => Promise<void>;
  saveSettings: (next: AcademySettings) => Promise<void>;
  verifyCertificateByCode: (code: string) => Promise<Certificate | null>;

  // Module 1–20 state
  branches: Branch[];
  crmLeads: CrmLead[];
  expenses: Expense[];
  vendorPayments: VendorPayment[];
  staff: StaffMember[];
  leaveRequests: LeaveRequest[];
  payroll: PayrollRecord[];
  inventory: InventoryItem[];
  equipment: EquipmentAsset[];
  suppliers: Supplier[];
  tickets: SupportTicket[];
  rooms: TrainingRoom[];
  questionBank: QuestionBankItem[];
  feedback: FeedbackEntry[];
  employers: Employer[];
  jobs: JobPosting[];
  jobApplications: JobApplication[];
  alumni: AlumniProfile[];
  automations: AutomationRule[];
  messageTemplates: MessageTemplate[];
  customRoles: CustomRole[];
  importHistory: ImportHistoryItem[];
  backups: BackupRecord[];
  dashboardWidgets: DashboardWidgetConfig[];
  dashboardDateRange: string;

  // Module 1–20 actions
  upsertBranch: (item: Branch) => Promise<void>;
  deleteBranch: (id: string) => Promise<void>;
  upsertLead: (item: CrmLead) => Promise<void>;
  deleteLead: (id: string) => Promise<void>;
  convertLeadToStudent: (lead: CrmLead, batchId?: string) => Promise<void>;
  upsertExpense: (item: Expense) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  upsertVendorPayment: (item: VendorPayment) => Promise<void>;
  upsertStaff: (item: StaffMember) => Promise<void>;
  deleteStaff: (id: string) => Promise<void>;
  upsertLeaveRequest: (item: LeaveRequest) => Promise<void>;
  upsertPayroll: (item: PayrollRecord) => Promise<void>;
  upsertInventory: (item: InventoryItem) => Promise<void>;
  deleteInventory: (id: string) => Promise<void>;
  transferInventoryStock: (itemId: string, toBranchId: string, qty: number) => Promise<void>;
  upsertEquipment: (item: EquipmentAsset) => Promise<void>;
  upsertSupplier: (item: Supplier) => Promise<void>;
  upsertTicket: (item: SupportTicket) => Promise<void>;
  deleteTicket: (id: string) => Promise<void>;
  addTicketReply: (ticketId: string, reply: TicketReply) => Promise<void>;
  upsertRoom: (item: TrainingRoom) => Promise<void>;
  checkScheduleConflicts: (draft: { id?: string; date: string; startTime: string; endTime: string; trainerId: string; roomId?: string; equipmentIds?: string[] }) => string[];
  upsertQuestionBank: (item: QuestionBankItem) => Promise<void>;
  deleteQuestionBank: (id: string) => Promise<void>;
  upsertFeedback: (item: FeedbackEntry) => Promise<void>;
  upsertEmployer: (item: Employer) => Promise<void>;
  upsertJob: (item: JobPosting) => Promise<void>;
  upsertJobApplication: (item: JobApplication) => Promise<void>;
  upsertAlumni: (item: AlumniProfile) => Promise<void>;
  promoteStudentToAlumni: (student: Student) => Promise<void>;
  upsertAutomation: (item: AutomationRule) => Promise<void>;
  runAutomationRule: (ruleId: string, eventKey: string) => Promise<boolean>;
  upsertMessageTemplate: (item: MessageTemplate) => Promise<void>;
  upsertCustomRole: (item: CustomRole) => Promise<void>;
  deleteCustomRole: (id: string) => Promise<void>;
  recordImportHistory: (item: ImportHistoryItem) => Promise<void>;
  createBackupRequest: (item: BackupRecord) => Promise<void>;
  saveDashboardWidgets: (next: DashboardWidgetConfig[], range?: string) => void;
  resetDashboardWidgets: () => void;

  // Master Upgrade ERP state
  skillPassports: SkillPassportEntry[];
  labBookings: LabBooking[];
  videoAssessments: VideoAssessment[];
  cuppingSessions: CuppingSession[];
  tastingNotes: TastingNote[];
  stockMovements: StockMovement[];
  purchaseOrders: PurchaseOrder[];
  commLogs: CommunicationLog[];

  // Master Upgrade ERP actions
  upsertSkillPassport: (item: SkillPassportEntry) => Promise<void>;
  upsertLabBooking: (item: LabBooking) => Promise<void>;
  checkLabBookingConflicts: (draft: { id?: string; resourceId: string; date: string; startTime: string; endTime: string }) => string[];
  upsertVideoAssessment: (item: VideoAssessment) => Promise<void>;
  upsertCuppingSession: (item: CuppingSession) => Promise<void>;
  upsertTastingNote: (item: TastingNote) => Promise<void>;
  recordStockMovement: (item: StockMovement) => Promise<void>;
  upsertPurchaseOrder: (item: PurchaseOrder) => Promise<void>;
  logCommunication: (item: CommunicationLog) => Promise<void>;

  // Phase 2 ERP: 6-role independent auth (token strictly in React memory), Pricing, Staff Tasks, Readiness
  authToken: string | null;
  sessionUser: AuthSessionUser | null;
  roleDirectory: RoleDirectoryEntry[];
  authInitialized: boolean;
  envPasswordConfigured: boolean;
  mongoConnected: boolean;
  coupons: CouponCode[];
  pricingHistory: PriceChangeHistory[];
  staffTasks: StaffTask[];
  readinessItems: SystemReadinessItem[];
  refreshAuthStatus: () => Promise<void>;
  bootstrapPortalAccounts: (password: string, requireChangeOnFirstLogin?: boolean) => Promise<{ ok: boolean; error?: string }>;
  loginPortal: (email: string, password: string, expectedRole?: PortalRole) => Promise<{ ok: boolean; user?: AuthSessionUser; error?: string; needsBootstrap?: boolean }>;
  logoutPortal: () => Promise<void>;
  changePortalPassword: (currentPassword: string, newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  switchDemoPortalRole: (targetRole: PortalRole) => Promise<{ ok: boolean; user?: AuthSessionUser; error?: string }>;
  requestPasswordReset: (email: string) => Promise<{ ok: boolean; message: string; emailSent?: boolean; demoResetCode?: string; error?: string }>;
  confirmPasswordReset: (token: string, newPassword: string) => Promise<{ ok: boolean; message?: string; error?: string }>;
  upsertCoupon: (item: CouponCode) => Promise<void>;
  deleteCoupon: (id: string) => Promise<void>;
  updateCourseWithPricing: (nextCourse: Course, reason: string, changedBy?: string) => Promise<void>;
  upsertStaffTask: (item: StaffTask) => Promise<void>;
  deleteStaffTask: (id: string) => Promise<void>;
  updateReadinessItem: (item: SystemReadinessItem) => void;
  resetLocalDemoData: () => void;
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

  // Module 1–20 state
  const [branches, setBranches] = useState<Branch[]>(DEMO_BRANCHES);
  const [crmLeads, setCrmLeads] = useState<CrmLead[]>(DEMO_CRM_LEADS);
  const [expenses, setExpenses] = useState<Expense[]>(DEMO_EXPENSES);
  const [vendorPayments, setVendorPayments] = useState<VendorPayment[]>(DEMO_VENDOR_PAYMENTS);
  const [staff, setStaff] = useState<StaffMember[]>(DEMO_STAFF);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>(DEMO_LEAVE_REQUESTS);
  const [payroll, setPayroll] = useState<PayrollRecord[]>(DEMO_PAYROLL);
  const [inventory, setInventory] = useState<InventoryItem[]>(DEMO_INVENTORY);
  const [equipment, setEquipment] = useState<EquipmentAsset[]>(DEMO_EQUIPMENT);
  const [suppliers, setSuppliers] = useState<Supplier[]>(DEMO_SUPPLIERS);
  const [tickets, setTickets] = useState<SupportTicket[]>(DEMO_TICKETS);
  const [rooms, setRooms] = useState<TrainingRoom[]>(DEMO_ROOMS);
  const [questionBank, setQuestionBank] = useState<QuestionBankItem[]>(DEMO_QUESTION_BANK);
  const [feedback, setFeedback] = useState<FeedbackEntry[]>(DEMO_FEEDBACK);
  const [employers, setEmployers] = useState<Employer[]>(DEMO_EMPLOYERS);
  const [jobs, setJobs] = useState<JobPosting[]>(DEMO_JOBS);
  const [jobApplications, setJobApplications] = useState<JobApplication[]>(DEMO_APPLICATIONS);
  const [alumni, setAlumni] = useState<AlumniProfile[]>(DEMO_ALUMNI);
  const [automations, setAutomations] = useState<AutomationRule[]>(DEMO_AUTOMATIONS);
  const [messageTemplates, setMessageTemplates] = useState<MessageTemplate[]>(DEMO_TEMPLATES);
  const [customRoles, setCustomRoles] = useState<CustomRole[]>(COMPLETE_12_ROLES);
  const [importHistory, setImportHistory] = useState<ImportHistoryItem[]>(DEMO_IMPORT_HISTORY);
  const [backups, setBackups] = useState<BackupRecord[]>(DEMO_BACKUPS);
  const [skillPassports, setSkillPassports] = useState<SkillPassportEntry[]>(DEMO_SKILL_PASSPORTS);
  const [labBookings, setLabBookings] = useState<LabBooking[]>(DEMO_LAB_BOOKINGS);
  const [videoAssessments, setVideoAssessments] = useState<VideoAssessment[]>(DEMO_VIDEO_ASSESSMENTS);
  const [cuppingSessions, setCuppingSessions] = useState<CuppingSession[]>(DEMO_CUPPING_SESSIONS);
  const [tastingNotes, setTastingNotes] = useState<TastingNote[]>(DEMO_TASTING_NOTES);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>(DEMO_STOCK_MOVEMENTS);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(DEMO_PURCHASE_ORDERS);
  const [commLogs, setCommLogs] = useState<CommunicationLog[]>(DEMO_COMM_LOGS);

  // Phase 2 ERP state — authToken stays strictly in React memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [sessionUser, setSessionUser] = useState<AuthSessionUser | null>(null);
  const [roleDirectory, setRoleDirectory] = useState<RoleDirectoryEntry[]>([]);
  const [authInitialized, setAuthInitialized] = useState<boolean>(false);
  const [envPasswordConfigured, setEnvPasswordConfigured] = useState<boolean>(false);
  const [mongoConnected, setMongoConnected] = useState<boolean>(false);
  const [coupons, setCoupons] = useState<CouponCode[]>(DEMO_COUPONS);
  const [pricingHistory, setPricingHistory] = useState<PriceChangeHistory[]>(DEMO_PRICE_HISTORY);
  const [staffTasks, setStaffTasks] = useState<StaffTask[]>(DEMO_STAFF_TASKS);
  const [readinessItems, setReadinessItems] = useState<SystemReadinessItem[]>(INITIAL_SYSTEM_READINESS);

  const [dashboardWidgets, setDashboardWidgets] = useState<DashboardWidgetConfig[]>(() => {
    try {
      const saved = localStorage.getItem(WIDGETS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_DASHBOARD_WIDGETS;
  });
  const [dashboardDateRange, setDashboardDateRange] = useState<string>(() => {
    try {
      return localStorage.getItem(DATE_RANGE_STORAGE_KEY) || 'Q4 2026 (Sep–Dec 2026)';
    } catch {
      return 'Q4 2026 (Sep–Dec 2026)';
    }
  });

  const isAdmin =
    userRole === 'super_admin' ||
    userRole === 'admin' ||
    sessionUser?.role === 'super_admin' ||
    sessionUser?.role === 'admin';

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

  const hydrateFromMongo = useCallback(async (token?: string | null): Promise<boolean> => {
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/db/bootstrap', { headers });
      if (!res.ok) {
        if (res.status === 503) setMongoConnected(false);
        return false;
      }
      const payload = await res.json();
      if (!payload?.connected || !payload?.collections) {
        setMongoConnected(false);
        return false;
      }
      setMongoConnected(true);
      setIsDbSeeded(true);
      const cols = payload.collections as Record<string, unknown[]>;
      const apply = <T,>(key: string, setter: React.Dispatch<React.SetStateAction<T[]>>) => {
        const list = cols[key];
        if (Array.isArray(list) && list.length > 0) setter(list as T[]);
      };
      apply<Category>('categories', setCategories);
      apply<Course>('courses', setCourses);
      apply<CourseModule>('modules', setModules);
      apply<Lesson>('lessons', setLessons);
      apply<TrainerPublic>('trainers', setTrainers);
      apply<TrainerPrivate>('trainerPrivate', setTrainerPrivate);
      apply<Student>('students', setStudents);
      apply<Batch>('batches', setBatches);
      apply<ClassSchedule>('schedules', setSchedules);
      apply<Enrollment>('enrollments', setEnrollments);
      apply<AttendanceRecord>('attendance', setAttendance);
      apply<Assignment>('assignments', setAssignments);
      apply<AssignmentSubmission>('submissions', setSubmissions);
      apply<Quiz>('quizzes', setQuizzes);
      apply<QuizAttempt>('quizAttempts', setQuizAttempts);
      apply<PracticalAssessment>('practicalAssessments', setPracticalAssessments);
      apply<Payment>('payments', setPayments);
      apply<Certificate>('certificates', setCertificates);
      apply<AdmissionInquiry>('inquiries', setInquiries);
      apply<Announcement>('announcements', setAnnouncements);
      apply<ResourceMeta>('resources', setResources);
      apply<AuditLog>('auditLogs', setAuditLogs);
      apply<Branch>('branches', setBranches);
      apply<CrmLead>('crmLeads', setCrmLeads);
      apply<Expense>('expenses', setExpenses);
      apply<VendorPayment>('vendorPayments', setVendorPayments);
      apply<StaffMember>('staff', setStaff);
      apply<LeaveRequest>('leaveRequests', setLeaveRequests);
      apply<PayrollRecord>('payroll', setPayroll);
      apply<InventoryItem>('inventory', setInventory);
      apply<EquipmentAsset>('equipment', setEquipment);
      apply<Supplier>('suppliers', setSuppliers);
      apply<SupportTicket>('tickets', setTickets);
      apply<TrainingRoom>('rooms', setRooms);
      apply<QuestionBankItem>('questionBank', setQuestionBank);
      apply<FeedbackEntry>('feedback', setFeedback);
      apply<Employer>('employers', setEmployers);
      apply<JobPosting>('jobs', setJobs);
      apply<JobApplication>('jobApplications', setJobApplications);
      apply<AlumniProfile>('alumni', setAlumni);
      apply<AutomationRule>('automations', setAutomations);
      apply<MessageTemplate>('messageTemplates', setMessageTemplates);
      apply<CustomRole>('roles', setCustomRoles);
      apply<ImportHistoryItem>('importHistory', setImportHistory);
      apply<BackupRecord>('backups', setBackups);
      apply<SkillPassportEntry>('skillPassports', setSkillPassports);
      apply<LabBooking>('labBookings', setLabBookings);
      apply<VideoAssessment>('videoAssessments', setVideoAssessments);
      apply<CuppingSession>('cuppingSessions', setCuppingSessions);
      apply<TastingNote>('tastingNotes', setTastingNotes);
      apply<StockMovement>('stockMovements', setStockMovements);
      apply<PurchaseOrder>('purchaseOrders', setPurchaseOrders);
      apply<CommunicationLog>('commLogs', setCommLogs);
      apply<CouponCode>('coupons', setCoupons);
      apply<PriceChangeHistory>('pricingHistory', setPricingHistory);
      apply<StaffTask>('staffTasks', setStaffTasks);
      apply<SystemReadinessItem>('systemReadiness', setReadinessItems);
      if (payload.settings && typeof payload.settings === 'object') {
        setSettings((prev) => ({ ...prev, ...(payload.settings as Partial<AcademySettings>) }));
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  const refreshAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status');
      const data = await res.json();
      setAuthInitialized(Boolean(data?.initialized));
      setEnvPasswordConfigured(Boolean(data?.envPasswordConfigured));
      setMongoConnected(Boolean(data?.mongoConnected));
      if (Array.isArray(data?.roles)) {
        setRoleDirectory(data.roles as RoleDirectoryEntry[]);
      }
    } catch {
      // keep previous status when offline
    }
  }, []);

  useEffect(() => {
    refreshAuthStatus();
    hydrateFromMongo(null);
  }, [refreshAuthStatus, hydrateFromMongo]);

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

          // Hydrate Module 1–20 collections for admins
          const [
            allBranches,
            allLeads,
            allExpenses,
            allVendorPay,
            allStaff,
            allLeaves,
            allPayroll,
            allInv,
            allEquip,
            allSuppliers,
            allTickets,
            allRooms,
            allQb,
            allFeedback,
            allEmployers,
            allJobs,
            allApps,
            allAlumni,
            allAutos,
            allTpls,
            allRoles,
            allImports,
            allBackups,
          ] = await Promise.all([
            fetchCollectionSafe<Branch>('branches', 60).catch(() => []),
            fetchCollectionSafe<CrmLead>('crmLeads', 200).catch(() => []),
            fetchCollectionSafe<Expense>('expenses', 200).catch(() => []),
            fetchCollectionSafe<VendorPayment>('vendorPayments', 150).catch(() => []),
            fetchCollectionSafe<StaffMember>('staff', 120).catch(() => []),
            fetchCollectionSafe<LeaveRequest>('leaveRequests', 120).catch(() => []),
            fetchCollectionSafe<PayrollRecord>('payroll', 150).catch(() => []),
            fetchCollectionSafe<InventoryItem>('inventory', 200).catch(() => []),
            fetchCollectionSafe<EquipmentAsset>('equipment', 120).catch(() => []),
            fetchCollectionSafe<Supplier>('suppliers', 80).catch(() => []),
            fetchCollectionSafe<SupportTicket>('tickets', 150).catch(() => []),
            fetchCollectionSafe<TrainingRoom>('rooms', 60).catch(() => []),
            fetchCollectionSafe<QuestionBankItem>('questionBank', 200).catch(() => []),
            fetchCollectionSafe<FeedbackEntry>('feedback', 150).catch(() => []),
            fetchCollectionSafe<Employer>('employers', 100).catch(() => []),
            fetchCollectionSafe<JobPosting>('jobs', 100).catch(() => []),
            fetchCollectionSafe<JobApplication>('jobApplications', 150).catch(() => []),
            fetchCollectionSafe<AlumniProfile>('alumni', 150).catch(() => []),
            fetchCollectionSafe<AutomationRule>('automations', 80).catch(() => []),
            fetchCollectionSafe<MessageTemplate>('messageTemplates', 80).catch(() => []),
            fetchCollectionSafe<CustomRole>('roles', 50).catch(() => []),
            fetchCollectionSafe<ImportHistoryItem>('importHistory', 80).catch(() => []),
            fetchCollectionSafe<BackupRecord>('backups', 60).catch(() => []),
          ]);
          if (allBranches.length) setBranches(allBranches);
          if (allLeads.length) setCrmLeads(allLeads);
          if (allExpenses.length) setExpenses(allExpenses);
          if (allVendorPay.length) setVendorPayments(allVendorPay);
          if (allStaff.length) setStaff(allStaff);
          if (allLeaves.length) setLeaveRequests(allLeaves);
          if (allPayroll.length) setPayroll(allPayroll);
          if (allInv.length) setInventory(allInv);
          if (allEquip.length) setEquipment(allEquip);
          if (allSuppliers.length) setSuppliers(allSuppliers);
          if (allTickets.length) setTickets(allTickets);
          if (allRooms.length) setRooms(allRooms);
          if (allQb.length) setQuestionBank(allQb);
          if (allFeedback.length) setFeedback(allFeedback);
          if (allEmployers.length) setEmployers(allEmployers);
          if (allJobs.length) setJobs(allJobs);
          if (allApps.length) setJobApplications(allApps);
          if (allAlumni.length) setAlumni(allAlumni);
          if (allAutos.length) setAutomations(allAutos);
          if (allTpls.length) setMessageTemplates(allTpls);
          if (allRoles.length) setCustomRoles(allRoles);
          if (allImports.length) setImportHistory(allImports);
          if (allBackups.length) setBackups(allBackups);

          const [
            allPassports,
            allBookings,
            allVideos,
            allCuppings,
            allNotes,
            allMovements,
            allPos,
            allCommLogs,
          ] = await Promise.all([
            fetchCollectionSafe<SkillPassportEntry>('skillPassports', 200).catch(() => []),
            fetchCollectionSafe<LabBooking>('labBookings', 150).catch(() => []),
            fetchCollectionSafe<VideoAssessment>('videoAssessments', 150).catch(() => []),
            fetchCollectionSafe<CuppingSession>('cuppingSessions', 100).catch(() => []),
            fetchCollectionSafe<TastingNote>('tastingNotes', 200).catch(() => []),
            fetchCollectionSafe<StockMovement>('stockMovements', 200).catch(() => []),
            fetchCollectionSafe<PurchaseOrder>('purchaseOrders', 120).catch(() => []),
            fetchCollectionSafe<CommunicationLog>('commLogs', 150).catch(() => []),
          ]);
          if (allPassports.length) setSkillPassports(allPassports);
          if (allBookings.length) setLabBookings(allBookings);
          if (allVideos.length) setVideoAssessments(allVideos);
          if (allCuppings.length) setCuppingSessions(allCuppings);
          if (allNotes.length) setTastingNotes(allNotes);
          if (allMovements.length) setStockMovements(allMovements);
          if (allPos.length) setPurchaseOrders(allPos);
          if (allCommLogs.length) setCommLogs(allCommLogs);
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
    if (auditLabel) {
      setAuditLogs((prev) => [
        {
          id: `aud-${Date.now()}-${Math.floor(Math.random() * 999)}`,
          actorEmail: actor,
          action: auditLabel,
          entityType: col,
          entityId: item.id,
          timestamp: new Date().toISOString(),
        },
        ...prev.slice(0, 149),
      ]);
    }
    if (authToken) {
      try {
        const res = await fetch(`/api/db/${encodeURIComponent(col)}/${encodeURIComponent(item.id)}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(item),
        });
        if (res.ok) {
          setMongoConnected(true);
          return;
        }
        if (res.status === 503) {
          setMongoConnected(false);
        } else {
          const data = await res.json().catch(() => ({}));
          notify(data?.error || `Saved locally; server rejected write to ${col}.`, 'error');
          return;
        }
      } catch {
        // fall through to Firestore/local fallback
      }
    }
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
    if (authToken && isAdmin) {
      try {
        const res = await fetch(`/api/db/${encodeURIComponent(col)}/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.ok) {
          setMongoConnected(true);
          return;
        }
        if (res.status === 503) {
          setMongoConnected(false);
        } else {
          const data = await res.json().catch(() => ({}));
          notify(data?.error || `Removed locally; server rejected delete on ${col}.`, 'error');
          return;
        }
      } catch {
        // fall through
      }
    }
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

  const settlePaymentWithAutoPay = async (
    payment: Payment,
    options?: { method?: 'auto_pay' | 'upi_autopay' | 'card_autopay'; amountInr?: number },
  ): Promise<{ ok: boolean; reference?: string; error?: string }> => {
    const method = options?.method || 'auto_pay';
    const amountInr = options?.amountInr;
    const methodLabel =
      method === 'upi_autopay'
        ? 'UPI Auto Pay'
        : method === 'card_autopay'
          ? 'Card Auto Pay'
          : 'Auto Pay';

    if (authToken) {
      try {
        const res = await fetch('/api/payments/autopay', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            paymentId: payment.id,
            amountInr,
            method,
            fallbackPayment: payment,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          notify(data?.error || 'Auto Pay could not complete.', 'error');
          return { ok: false, error: data?.error || 'Auto Pay failed.' };
        }
        const updated = data.payment as Payment;
        setPayments((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        if (data.studentId && data.studentPaymentStatus) {
          setStudents((prev) =>
            prev.map((s) =>
              s.id === data.studentId ? { ...s, paymentStatus: data.studentPaymentStatus } : s,
            ),
          );
        }
        if (data.persistedToMongo) setMongoConnected(true);
        notify(`${methodLabel} settled ₹${Number(data.settledAmountInr || 0).toLocaleString('en-IN')} · Ref ${data.reference}`, 'success');
        return { ok: true, reference: data.reference as string };
      } catch {
        // fall through to local preview settlement if server unreachable
      }
    }

    const reference = `AP-${Date.now().toString(36).toUpperCase()}`;
    const todayDate = new Date().toISOString().slice(0, 10);
    const settleAmount = Math.min(payment.balanceInr, amountInr ? Math.round(amountInr) : payment.balanceInr);
    if (settleAmount <= 0) {
      return { ok: false, error: 'Invoice is already settled.' };
    }
    const newBalance = Math.max(0, payment.balanceInr - settleAmount);
    const newStatus = newBalance === 0 ? 'paid' : 'partially_paid';
    let remaining = settleAmount;
    const updatedPayment: Payment = {
      ...payment,
      paidAmountInr: payment.paidAmountInr + settleAmount,
      balanceInr: newBalance,
      status: newStatus,
      reconciled: true,
      gatewayStatus: `${methodLabel} settled (Demo preview · ref ${reference})`,
      installments: payment.installments.map((inst) => {
        if (inst.status === 'paid' || remaining <= 0) return inst;
        if (newBalance === 0 || remaining >= inst.amountInr) {
          remaining = Math.max(0, remaining - inst.amountInr);
          return { ...inst, status: 'paid', paidAt: todayDate, reference };
        }
        return inst;
      }),
    };
    setPayments((prev) => prev.map((p) => (p.id === updatedPayment.id ? updatedPayment : p)));
    setStudents((prev) => prev.map((s) => (s.id === payment.studentId ? { ...s, paymentStatus: newStatus } : s)));
    notify(`${methodLabel} completed (demo preview) · Ref ${reference}`, 'success');
    return { ok: true, reference };
  };

  const upsertCertificate = async (item: Certificate) => {
    await persistOrLocal('certificates', item, setCertificates, `Updated certificate ${item.certificateCode}`, true);
    notify(`Certificate ${item.certificateCode} (${item.status}).`, 'success');
  };

  const submitPublicInquiry = async (item: AdmissionInquiry): Promise<boolean> => {
    setInquiries((prev) => [item, ...prev]);
    try {
      const res = await fetch('/api/db/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item),
      });
      if (res.ok) {
        setMongoConnected(true);
        notify('Admission inquiry submitted. Our admissions desk will follow up.', 'success');
        return true;
      }
    } catch {
      // fall back to Firestore
    }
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
    if (authToken && isAdmin) {
      fetch('/api/db/settings/organization', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(next),
      }).catch(() => {});
    }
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
      const res = await fetch(`/api/db/certificates/verify/${encodeURIComponent(normalized)}`);
      if (res.ok) {
        const data = await res.json();
        if (data?.found && data?.certificate) return data.certificate as Certificate;
      }
    } catch {
      // fall back to Firestore / local memory
    }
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

  // ==================== MODULE 1–20 ACTIONS ====================

  const upsertBranch = async (item: Branch) => {
    await persistOrLocal('branches', item, setBranches, `Saved branch ${item.name}`, true);
    notify(`Branch "${item.name}" saved.`, 'success');
  };
  const deleteBranch = async (id: string) => {
    await deleteOrLocal('branches', id, setBranches, 'Deleted branch');
    notify('Branch removed.', 'info');
  };

  const upsertLead = async (item: CrmLead) => {
    await persistOrLocal('crmLeads', item, setCrmLeads, `Saved CRM lead ${item.fullName}`, true);
    notify(`Lead "${item.fullName}" updated.`, 'success');
  };
  const deleteLead = async (id: string) => {
    await deleteOrLocal('crmLeads', id, setCrmLeads, 'Deleted CRM lead');
    notify('Lead removed.', 'info');
  };

  const convertLeadToStudent = async (lead: CrmLead, batchId?: string) => {
    if (lead.convertedStudentId) {
      notify('This lead has already been converted into a student record.', 'info');
      return;
    }
    const chosenBatch = batches.find((b) => b.id === batchId) || batches.find((b) => b.courseId === lead.courseId) || batches[0];
    const course = courses.find((c) => c.id === lead.courseId) || courses[0];
    const studentId = `stu-${Date.now()}`;
    const studentCode = `BB-STU-${String(1031 + students.length)}`;
    const today = new Date().toISOString().slice(0, 10);
    const student: Student = {
      id: studentId,
      studentCode,
      fullName: lead.fullName,
      email: lead.email,
      phone: lead.phone,
      address: lead.city,
      city: lead.city,
      branchId: lead.branchId,
      registrationDate: today,
      courseId: course.id,
      courseTitle: course.title,
      batchId: chosenBatch?.id || '',
      batchName: chosenBatch?.name || 'Unassigned',
      mode: chosenBatch?.mode || course.mode,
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
      enrolledAt: today,
      isDemo: true,
    };
    const payment: Payment = {
      id: `pay-${studentId}`,
      invoiceNumber: `INV-2027-${String(5100 + payments.length)}`,
      studentId,
      studentName: student.fullName,
      courseId: course.id,
      courseTitle: course.title,
      branchId: lead.branchId,
      totalFeeInr: course.feeInr,
      discountInr: 0,
      paidAmountInr: 0,
      balanceInr: course.feeInr,
      status: 'pending',
      dueDate: chosenBatch?.startDate || today,
      gatewayStatus: 'Awaiting invoice settlement',
      reconciled: false,
      installments: [
        { label: 'Full Course Fee', amountInr: course.feeInr, dueDate: chosenBatch?.startDate || today, status: 'pending' },
      ],
      isDemo: true,
    };
    await upsertStudent(student);
    await upsertEnrollment(enrollment);
    await upsertPayment(payment);
    if (chosenBatch) {
      await upsertBatch({ ...chosenBatch, enrolledCount: chosenBatch.enrolledCount + 1 });
    }
    await upsertLead({ ...lead, stage: 'admission_confirmed', convertedStudentId: studentId });
    notify(`Converted ${lead.fullName} into student ${studentCode} with enrollment & invoice.`, 'success');
  };

  const upsertExpense = async (item: Expense) => {
    await persistOrLocal('expenses', item, setExpenses, `Recorded expense ${item.title}`, true);
    notify(`Expense "${item.title}" saved.`, 'success');
  };
  const deleteExpense = async (id: string) => {
    await deleteOrLocal('expenses', id, setExpenses, 'Deleted expense');
    notify('Expense deleted.', 'info');
  };
  const upsertVendorPayment = async (item: VendorPayment) => {
    await persistOrLocal('vendorPayments', item, setVendorPayments, `Updated payout ${item.payeeName}`, true);
    notify(`Payout record for ${item.payeeName} saved.`, 'success');
  };

  const upsertStaff = async (item: StaffMember) => {
    await persistOrLocal('staff', item, setStaff, `Saved staff profile ${item.fullName}`, true);
    notify(`Staff profile "${item.fullName}" saved.`, 'success');
  };
  const deleteStaff = async (id: string) => {
    await deleteOrLocal('staff', id, setStaff, 'Deleted staff profile');
    notify('Staff profile removed.', 'info');
  };
  const upsertLeaveRequest = async (item: LeaveRequest) => {
    await persistOrLocal('leaveRequests', item, setLeaveRequests, `Leave ${item.status} for ${item.staffName}`);
    notify(`Leave request (${item.status}) saved.`, 'success');
  };
  const upsertPayroll = async (item: PayrollRecord) => {
    await persistOrLocal('payroll', item, setPayroll, `Payroll ${item.status} for ${item.staffName}`, true);
    notify(`Payroll for ${item.staffName} marked ${item.status.replace('_', ' ')}.`, 'success');
  };

  const upsertInventory = async (item: InventoryItem) => {
    await persistOrLocal('inventory', item, setInventory, `Updated stock ${item.name}`, true);
    notify(`Inventory "${item.name}" saved.`, 'success');
  };
  const deleteInventory = async (id: string) => {
    await deleteOrLocal('inventory', id, setInventory, 'Deleted inventory item');
    notify('Inventory item removed.', 'info');
  };
  const transferInventoryStock = async (itemId: string, toBranchId: string, qty: number) => {
    const src = inventory.find((i) => i.id === itemId);
    if (!src || qty <= 0 || qty > src.quantity || src.branchId === toBranchId) {
      notify('Invalid transfer quantity or destination branch.', 'error');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    await upsertInventory({ ...src, quantity: src.quantity - qty, lastUpdated: today });
    const destExisting = inventory.find((i) => i.sku === src.sku && i.branchId === toBranchId);
    if (destExisting) {
      await upsertInventory({ ...destExisting, quantity: destExisting.quantity + qty, lastUpdated: today });
    } else {
      await upsertInventory({
        ...src,
        id: `inv-${Date.now()}`,
        branchId: toBranchId,
        quantity: qty,
        lastUpdated: today,
      });
    }
    const destName = branches.find((b) => b.id === toBranchId)?.name || toBranchId;
    notify(`Transferred ${qty} ${src.unit} of ${src.name} to ${destName}.`, 'success');
  };
  const upsertEquipment = async (item: EquipmentAsset) => {
    await persistOrLocal('equipment', item, setEquipment, `Saved equipment ${item.equipmentCode}`, true);
    notify(`Equipment "${item.name}" saved.`, 'success');
  };
  const upsertSupplier = async (item: Supplier) => {
    await persistOrLocal('suppliers', item, setSuppliers, `Saved supplier ${item.name}`, true);
    notify(`Supplier "${item.name}" saved.`, 'success');
  };

  const upsertTicket = async (item: SupportTicket) => {
    await persistOrLocal('tickets', item, setTickets, `Ticket ${item.ticketNumber} (${item.status})`);
    notify(`Ticket ${item.ticketNumber} saved.`, 'success');
  };
  const deleteTicket = async (id: string) => {
    await deleteOrLocal('tickets', id, setTickets, 'Deleted support ticket');
    notify('Ticket removed.', 'info');
  };
  const addTicketReply = async (ticketId: string, reply: TicketReply) => {
    const t = tickets.find((x) => x.id === ticketId);
    if (!t) return;
    await upsertTicket({ ...t, replies: [...t.replies, reply] });
  };

  const upsertRoom = async (item: TrainingRoom) => {
    await persistOrLocal('rooms', item, setRooms, `Saved room ${item.name}`, true);
    notify(`Training room "${item.name}" saved.`, 'success');
  };

  const checkScheduleConflicts = useCallback(
    (draft: { id?: string; date: string; startTime: string; endTime: string; trainerId: string; roomId?: string; equipmentIds?: string[] }) => {
      const conflicts: string[] = [];
      const toMinutes = (hhmm: string) => {
        const [h, m] = (hhmm || '00:00').split(':').map(Number);
        return (h || 0) * 60 + (m || 0);
      };
      const dStart = toMinutes(draft.startTime);
      const dEnd = toMinutes(draft.endTime);
      schedules.forEach((s) => {
        if (s.id === draft.id || s.status === 'cancelled' || s.date !== draft.date) return;
        const sStart = toMinutes(s.startTime);
        const sEnd = toMinutes(s.endTime);
        const overlaps = dStart < sEnd && sStart < dEnd;
        if (!overlaps) return;
        if (draft.trainerId && s.trainerId === draft.trainerId) {
          conflicts.push(`Trainer conflict: ${s.trainerName} is booked for "${s.title}" (${s.startTime}–${s.endTime}).`);
        }
        if (draft.roomId && s.roomId && s.roomId === draft.roomId) {
          const roomName = rooms.find((r) => r.id === draft.roomId)?.name || draft.roomId;
          conflicts.push(`Room conflict: ${roomName} is booked for "${s.title}" (${s.startTime}–${s.endTime}).`);
        }
        if (draft.equipmentIds?.length && s.equipmentIds?.length) {
          const shared = draft.equipmentIds.filter((eid) => s.equipmentIds?.includes(eid));
          shared.forEach((eid) => {
            const eqName = equipment.find((e) => e.id === eid)?.name || eid;
            conflicts.push(`Equipment conflict: ${eqName} is reserved for "${s.title}" (${s.startTime}–${s.endTime}).`);
          });
        }
      });
      return conflicts;
    },
    [schedules, rooms, equipment],
  );

  const upsertQuestionBank = async (item: QuestionBankItem) => {
    await persistOrLocal('questionBank', item, setQuestionBank, `Saved question ${item.category}`);
    notify('Question saved to bank.', 'success');
  };
  const deleteQuestionBank = async (id: string) => {
    await deleteOrLocal('questionBank', id, setQuestionBank, 'Deleted question bank item');
    notify('Question removed.', 'info');
  };

  const upsertFeedback = async (item: FeedbackEntry) => {
    const safeItem: FeedbackEntry = {
      ...item,
      approvedForPublic: item.consentToPublish ? item.approvedForPublic : false,
    };
    await persistOrLocal('feedback', safeItem, setFeedback, `Feedback recorded for ${safeItem.subject}`);
    notify('Feedback saved.', 'success');
  };

  const upsertEmployer = async (item: Employer) => {
    await persistOrLocal('employers', item, setEmployers, `Saved employer ${item.companyName}`, true);
    notify(`Employer "${item.companyName}" saved.`, 'success');
  };
  const upsertJob = async (item: JobPosting) => {
    await persistOrLocal('jobs', item, setJobs, `Saved job ${item.title}`, true);
    notify(`Job posting "${item.title}" saved.`, 'success');
  };
  const upsertJobApplication = async (item: JobApplication) => {
    await persistOrLocal('jobApplications', item, setJobApplications, `Application ${item.status} for ${item.studentName}`);
    notify(`Application updated (${item.status.replace('_', ' ')}).`, 'success');
  };

  const upsertAlumni = async (item: AlumniProfile) => {
    await persistOrLocal('alumni', item, setAlumni, `Saved alumni profile ${item.fullName}`);
    notify(`Alumni profile "${item.fullName}" saved.`, 'success');
  };
  const promoteStudentToAlumni = async (student: Student) => {
    if (alumni.some((a) => a.studentId === student.id)) {
      notify(`${student.fullName} is already in the alumni directory.`, 'info');
      return;
    }
    const profile: AlumniProfile = {
      id: `alm-${student.id}`,
      studentId: student.id,
      fullName: student.fullName,
      courseCompleted: student.courseTitle,
      graduationYear: new Date().getFullYear(),
      currentRole: 'Barista Graduate',
      company: 'Seeking Placement',
      city: student.city,
      openToReferrals: false,
      verified: true,
      bio: `Completed ${student.courseTitle} at Barista Beings.`,
      isDemo: true,
    };
    await upsertAlumni(profile);
  };

  const upsertAutomation = async (item: AutomationRule) => {
    await persistOrLocal('automations', item, setAutomations, `Saved automation ${item.name}`, true);
    notify(`Automation rule "${item.name}" saved.`, 'success');
  };
  const runAutomationRule = async (ruleId: string, eventKey: string): Promise<boolean> => {
    const rule = automations.find((r) => r.id === ruleId);
    if (!rule) return false;
    if (!rule.active) {
      notify('Rule is paused. Activate it before running.', 'error');
      return false;
    }
    if (rule.lastIdempotencyKey === eventKey) {
      notify(`Skipped duplicate execution for key "${eventKey}" (idempotency guard).`, 'info');
      return false;
    }
    await persistOrLocal<AutomationRule>(
      'automations',
      {
        ...rule,
        lastRunAt: new Date().toISOString().slice(0, 10),
        runCount: rule.runCount + 1,
        lastIdempotencyKey: eventKey,
      },
      setAutomations,
      `Executed automation ${rule.name} [${eventKey}]`,
      true,
    );
    notify(`Executed "${rule.name}" once (in-app simulation). External channels require provider setup.`, 'success');
    return true;
  };

  const upsertMessageTemplate = async (item: MessageTemplate) => {
    await persistOrLocal('messageTemplates', item, setMessageTemplates, `Saved template ${item.name}`, true);
    notify(`Template "${item.name}" saved.`, 'success');
  };

  const upsertCustomRole = async (item: CustomRole) => {
    await persistOrLocal('roles', item, setCustomRoles, `Saved role ${item.name}`, true);
    notify(`Role "${item.name}" saved.`, 'success');
  };
  const deleteCustomRole = async (id: string) => {
    await deleteOrLocal('roles', id, setCustomRoles, 'Deleted custom role');
    notify('Role deleted.', 'info');
  };

  const recordImportHistory = async (item: ImportHistoryItem) => {
    await persistOrLocal('importHistory', item, setImportHistory, `Bulk imported ${item.importedRows} ${item.entityType}`, true);
  };

  const createBackupRequest = async (item: BackupRecord) => {
    await persistOrLocal('backups', item, setBackups, `Logged backup/restore request ${item.label}`, true);
    notify('Request recorded. Live cloud backup/restore executes only via configured GCP Firestore exports.', 'info');
  };

  const saveDashboardWidgets = (next: DashboardWidgetConfig[], range?: string) => {
    setDashboardWidgets(next);
    try {
      localStorage.setItem(WIDGETS_STORAGE_KEY, JSON.stringify(next));
      if (range) {
        setDashboardDateRange(range);
        localStorage.setItem(DATE_RANGE_STORAGE_KEY, range);
      }
    } catch {
      // ignore storage errors
    }
    notify('Dashboard layout preferences saved.', 'success');
  };

  const resetDashboardWidgets = () => {
    setDashboardWidgets(DEFAULT_DASHBOARD_WIDGETS);
    setDashboardDateRange('Q4 2026 (Sep–Dec 2026)');
    try {
      localStorage.removeItem(WIDGETS_STORAGE_KEY);
      localStorage.removeItem(DATE_RANGE_STORAGE_KEY);
    } catch {
      // ignore
    }
    notify('Dashboard layout restored to defaults.', 'info');
  };

  // ==================== MASTER UPGRADE ERP ACTIONS ====================

  const upsertSkillPassport = async (item: SkillPassportEntry) => {
    await persistOrLocal('skillPassports', item, setSkillPassports, `Updated skill passport: ${item.studentName} — ${item.skillName}`);
    notify(`Skill "${item.skillName}" updated for ${item.studentName}.`, 'success');
  };

  const checkLabBookingConflicts = useCallback(
    (draft: { id?: string; resourceId: string; date: string; startTime: string; endTime: string }) => {
      const toMinutes = (hhmm: string) => {
        const [h, m] = (hhmm || '00:00').split(':').map(Number);
        return (h || 0) * 60 + (m || 0);
      };
      const dStart = toMinutes(draft.startTime);
      const dEnd = toMinutes(draft.endTime);
      const hits: string[] = [];
      labBookings.forEach((b) => {
        if (b.id === draft.id || b.status === 'cancelled' || b.date !== draft.date || b.resourceId !== draft.resourceId) return;
        if (dStart < toMinutes(b.endTime) && toMinutes(b.startTime) < dEnd) {
          hits.push(`Conflict with "${b.title}" (${b.reservedByName}, ${b.startTime}–${b.endTime})`);
        }
      });
      return hits;
    },
    [labBookings],
  );

  const upsertLabBooking = async (item: LabBooking) => {
    await persistOrLocal('labBookings', item, setLabBookings, `Lab booking ${item.status}: ${item.resourceName}`);
    notify(`Booking for "${item.resourceName}" saved.`, 'success');
  };

  const upsertVideoAssessment = async (item: VideoAssessment) => {
    await persistOrLocal('videoAssessments', item, setVideoAssessments, `Video assessment (${item.status}): ${item.title}`);
    notify(`Video assessment "${item.title}" updated.`, 'success');
  };

  const upsertCuppingSession = async (item: CuppingSession) => {
    await persistOrLocal('cuppingSessions', item, setCuppingSessions, `Saved cupping session ${item.title}`);
    notify(`Cupping session "${item.title}" saved.`, 'success');
  };

  const upsertTastingNote = async (item: TastingNote) => {
    await persistOrLocal('tastingNotes', item, setTastingNotes, `Tasting note logged for ${item.sessionTitle}`);
    notify(`Tasting note saved (${item.overallScore.toFixed(1)}/100).`, 'success');
  };

  const recordStockMovement = async (item: StockMovement) => {
    await persistOrLocal('stockMovements', item, setStockMovements, `Stock movement: ${item.itemName} (${item.quantityDelta})`);
  };

  const upsertPurchaseOrder = async (item: PurchaseOrder) => {
    await persistOrLocal('purchaseOrders', item, setPurchaseOrders, `Purchase order ${item.poNumber} (${item.status})`, true);
    notify(`Purchase order ${item.poNumber} saved.`, 'success');
  };

  const logCommunication = async (item: CommunicationLog) => {
    await persistOrLocal('commLogs', item, setCommLogs);
  };

  // ==================== PHASE 2 ERP: AUTH, PRICING, TASKS, READINESS, DEMO RESET ====================

  const portalForRole = (role: PortalRole): PortalView => {
    if (role === 'super_admin') return 'super_admin';
    if (role === 'admin') return 'admin';
    if (role === 'teacher') return 'trainer';
    if (role === 'staff') return 'staff';
    if (role === 'branch_manager') return 'branch_manager';
    return 'student';
  };

  const bootstrapPortalAccounts = async (password: string, requireChangeOnFirstLogin = false) => {
    try {
      const res = await fetch('/api/auth/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, requireChangeOnFirstLogin }),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data?.error || 'Could not initialize accounts.' };
      setAuthInitialized(true);
      notify('All 6 role accounts initialized with hashed passwords.', 'success');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while initializing accounts.' };
    }
  };

  const loginPortal = async (email: string, password: string, expectedRole?: PortalRole) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, expectedRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        return {
          ok: false,
          error: data?.error || 'Sign-in failed.',
          needsBootstrap: Boolean(data?.needsBootstrap),
        };
      }
      const nextUser = data.user as AuthSessionUser;
      const nextToken = data.token as string;
      setAuthToken(nextToken);
      setSessionUser(nextUser);
      setActivePortal(portalForRole(nextUser.role));
      if (nextUser.linkedEntityId && nextUser.role === 'teacher') setPreviewTrainerId(nextUser.linkedEntityId);
      if (nextUser.linkedEntityId && nextUser.role === 'student') setPreviewStudentId(nextUser.linkedEntityId);
      await hydrateFromMongo(nextToken);
      notify(`Signed in as ${nextUser.name}.`, 'success');
      return { ok: true, user: nextUser };
    } catch {
      return { ok: false, error: 'Unable to reach authentication server.' };
    }
  };

  const logoutPortal = async () => {
    const token = authToken;
    setAuthToken(null);
    setSessionUser(null);
    if (token) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    notify('Signed out securely.', 'info');
  };

  const changePortalPassword = async (currentPassword: string, newPassword: string) => {
    if (!authToken) return { ok: false, error: 'You must be signed in to change your password.' };
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data?.error || 'Password update failed.' };
      if (data.token) setAuthToken(data.token as string);
      if (data.user) setSessionUser(data.user as AuthSessionUser);
      notify('Password updated securely.', 'success');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while updating password.' };
    }
  };

  const switchDemoPortalRole = async (targetRole: PortalRole) => {
    if (!authToken) {
      // Unauthenticated local preview fallback for public demo exploration
      setActivePortal(portalForRole(targetRole));
      notify(`Previewing ${targetRole.replace('_', ' ')} workspace.`, 'info');
      return { ok: true };
    }
    try {
      const res = await fetch('/api/auth/demo-switch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ targetRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error || 'Role switch denied.', 'error');
        return { ok: false, error: data?.error || 'Role switch denied.' };
      }
      const nextUser = data.user as AuthSessionUser;
      const nextToken = data.token as string;
      setAuthToken(nextToken);
      setSessionUser(nextUser);
      setActivePortal(portalForRole(nextUser.role));
      if (nextUser.linkedEntityId && nextUser.role === 'teacher') setPreviewTrainerId(nextUser.linkedEntityId);
      if (nextUser.linkedEntityId && nextUser.role === 'student') setPreviewStudentId(nextUser.linkedEntityId);
      await hydrateFromMongo(nextToken);
      notify(`Switched demo session to ${nextUser.name}.`, 'success');
      return { ok: true, user: nextUser };
    } catch {
      return { ok: false, error: 'Unable to switch role.' };
    }
  };

  const requestPasswordReset = async (email: string) => {
    try {
      const res = await fetch('/api/auth/request-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, message: '', error: data?.error || 'Request failed.' };
      return {
        ok: true,
        message: data.message as string,
        emailSent: Boolean(data.emailSent),
        demoResetCode: data.demoResetCode as string | undefined,
      };
    } catch {
      return { ok: false, message: '', error: 'Network error requesting reset.' };
    }
  };

  const confirmPasswordReset = async (token: string, newPassword: string) => {
    try {
      const res = await fetch('/api/auth/confirm-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data?.error || 'Could not reset password.' };
      return { ok: true, message: data.message as string };
    } catch {
      return { ok: false, error: 'Network error confirming reset.' };
    }
  };

  const upsertCoupon = async (item: CouponCode) => {
    await persistOrLocal('coupons', item, setCoupons, `Saved coupon ${item.code}`, true);
    notify(`Coupon "${item.code}" saved.`, 'success');
  };
  const deleteCoupon = async (id: string) => {
    await deleteOrLocal('coupons', id, setCoupons, 'Deleted coupon');
    notify('Coupon removed.', 'info');
  };

  const updateCourseWithPricing = async (nextCourse: Course, reason: string, changedBy?: string) => {
    const prev = courses.find((c) => c.id === nextCourse.id);
    const effectiveFee = nextCourse.discountedPriceInr ?? nextCourse.feeInr;
    const orig = nextCourse.originalPriceInr ?? effectiveFee;
    const discountPct = orig > 0 && effectiveFee < orig ? Math.round(((orig - effectiveFee) / orig) * 100) : 0;
    const finalCourse: Course = {
      ...nextCourse,
      feeInr: effectiveFee,
      originalPriceInr: orig,
      discountedPriceInr: effectiveFee,
      discountPct,
      published: nextCourse.courseStatus ? nextCourse.courseStatus === 'published' : nextCourse.published,
    };

    // Never silently mutate existing student invoices (`payments`). Append immutable Pricing History instead.
    if (
      prev &&
      ((prev.originalPriceInr ?? prev.feeInr) !== (finalCourse.originalPriceInr ?? finalCourse.feeInr) ||
        (prev.discountedPriceInr ?? prev.feeInr) !== (finalCourse.discountedPriceInr ?? finalCourse.feeInr) ||
        (prev.registrationFeeInr ?? 0) !== (finalCourse.registrationFeeInr ?? 0) ||
        (prev.gstPct ?? 18) !== (finalCourse.gstPct ?? 18))
    ) {
      const historyEntry: PriceChangeHistory = {
        id: `ph-${Date.now()}`,
        courseId: finalCourse.id,
        courseTitle: finalCourse.title,
        changedBy: changedBy || sessionUser?.name || user?.email || 'Admin',
        changedAt: new Date().toISOString(),
        previousOriginalInr: prev.originalPriceInr ?? prev.feeInr,
        newOriginalInr: finalCourse.originalPriceInr ?? finalCourse.feeInr,
        previousDiscountedInr: prev.discountedPriceInr ?? prev.feeInr,
        newDiscountedInr: finalCourse.discountedPriceInr ?? finalCourse.feeInr,
        previousRegFeeInr: prev.registrationFeeInr ?? 0,
        newRegFeeInr: finalCourse.registrationFeeInr ?? 0,
        previousGstPct: prev.gstPct ?? 18,
        newGstPct: finalCourse.gstPct ?? 18,
        reason: reason.trim() || 'Manual pricing update via Course & Pricing Management.',
        isDemo: true,
      };
      setPricingHistory((cur) => [historyEntry, ...cur]);
      if (authToken && isAdmin) {
        fetch(`/api/db/pricingHistory/${encodeURIComponent(historyEntry.id)}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(historyEntry),
        }).catch(() => {});
      }
    }

    await persistOrLocal('courses', finalCourse, setCourses, `Updated course pricing: ${finalCourse.title}`, true);
    notify(`Course "${finalCourse.title}" saved. Existing student invoices remain unchanged.`, 'success');
  };

  const upsertStaffTask = async (item: StaffTask) => {
    await persistOrLocal('staffTasks', item, setStaffTasks, `Updated staff task: ${item.title}`);
    notify(`Task "${item.title}" saved.`, 'success');
  };
  const deleteStaffTask = async (id: string) => {
    await deleteOrLocal('staffTasks', id, setStaffTasks, 'Deleted staff task');
    notify('Task removed.', 'info');
  };

  const updateReadinessItem = (item: SystemReadinessItem) => {
    setReadinessItems((prev) => prev.map((r) => (r.id === item.id ? item : r)));
    notify(`Updated readiness status for "${item.featureName}".`, 'success');
  };

  // Resets ONLY demo-flagged records back to baseline seeds, preserving any real (isDemo !== true) records
  const resetLocalDemoData = () => {
    const mergeKeepReal = <T extends { id: string; isDemo?: boolean }>(current: T[], seeds: T[]): T[] => {
      const real = current.filter((item) => item.isDemo === false);
      const realIds = new Set(real.map((r) => r.id));
      return [...real, ...seeds.filter((s) => !realIds.has(s.id))];
    };
    setCategories((c) => mergeKeepReal(c, DEMO_CATEGORIES));
    setCourses((c) => mergeKeepReal(c, DEMO_COURSES));
    setModules((c) => mergeKeepReal(c, DEMO_MODULES));
    setLessons((c) => mergeKeepReal(c, DEMO_LESSONS));
    setTrainers((c) => mergeKeepReal(c, DEMO_TRAINERS_PUBLIC));
    setTrainerPrivate((c) => mergeKeepReal(c, DEMO_TRAINERS_PRIVATE));
    setStudents((c) => mergeKeepReal(c, DEMO_STUDENTS));
    setBatches((c) => mergeKeepReal(c, DEMO_BATCHES));
    setSchedules((c) => mergeKeepReal(c, DEMO_SCHEDULES));
    setEnrollments((c) => mergeKeepReal(c, DEMO_ENROLLMENTS));
    setAttendance((c) => mergeKeepReal(c, DEMO_ATTENDANCE));
    setAssignments((c) => mergeKeepReal(c, DEMO_ASSIGNMENTS));
    setSubmissions((c) => mergeKeepReal(c, DEMO_SUBMISSIONS));
    setQuizzes((c) => mergeKeepReal(c, DEMO_QUIZZES));
    setQuizAttempts((c) => mergeKeepReal(c, DEMO_QUIZ_ATTEMPTS));
    setPracticalAssessments((c) => mergeKeepReal(c, DEMO_PRACTICAL_ASSESSMENTS));
    setPayments((c) => mergeKeepReal(c, DEMO_PAYMENTS));
    setCertificates((c) => mergeKeepReal(c, DEMO_CERTIFICATES));
    setInquiries((c) => mergeKeepReal(c, DEMO_INQUIRIES));
    setAnnouncements((c) => mergeKeepReal(c, DEMO_ANNOUNCEMENTS));
    setResources((c) => mergeKeepReal(c, DEMO_RESOURCES));
    setBranches((c) => mergeKeepReal(c, DEMO_BRANCHES));
    setCrmLeads((c) => mergeKeepReal(c, DEMO_CRM_LEADS));
    setExpenses((c) => mergeKeepReal(c, DEMO_EXPENSES));
    setVendorPayments((c) => mergeKeepReal(c, DEMO_VENDOR_PAYMENTS));
    setStaff((c) => mergeKeepReal(c, DEMO_STAFF));
    setLeaveRequests((c) => mergeKeepReal(c, DEMO_LEAVE_REQUESTS));
    setPayroll((c) => mergeKeepReal(c, DEMO_PAYROLL));
    setInventory((c) => mergeKeepReal(c, DEMO_INVENTORY));
    setEquipment((c) => mergeKeepReal(c, DEMO_EQUIPMENT));
    setSuppliers((c) => mergeKeepReal(c, DEMO_SUPPLIERS));
    setTickets((c) => mergeKeepReal(c, DEMO_TICKETS));
    setRooms((c) => mergeKeepReal(c, DEMO_ROOMS));
    setQuestionBank((c) => mergeKeepReal(c, DEMO_QUESTION_BANK));
    setFeedback((c) => mergeKeepReal(c, DEMO_FEEDBACK));
    setEmployers((c) => mergeKeepReal(c, DEMO_EMPLOYERS));
    setJobs((c) => mergeKeepReal(c, DEMO_JOBS));
    setJobApplications((c) => mergeKeepReal(c, DEMO_APPLICATIONS));
    setAlumni((c) => mergeKeepReal(c, DEMO_ALUMNI));
    setAutomations((c) => mergeKeepReal(c, DEMO_AUTOMATIONS));
    setMessageTemplates((c) => mergeKeepReal(c, DEMO_TEMPLATES));
    setCustomRoles(COMPLETE_12_ROLES);
    setSkillPassports((c) => mergeKeepReal(c, DEMO_SKILL_PASSPORTS));
    setLabBookings((c) => mergeKeepReal(c, DEMO_LAB_BOOKINGS));
    setVideoAssessments((c) => mergeKeepReal(c, DEMO_VIDEO_ASSESSMENTS));
    setCuppingSessions((c) => mergeKeepReal(c, DEMO_CUPPING_SESSIONS));
    setTastingNotes((c) => mergeKeepReal(c, DEMO_TASTING_NOTES));
    setStockMovements((c) => mergeKeepReal(c, DEMO_STOCK_MOVEMENTS));
    setPurchaseOrders((c) => mergeKeepReal(c, DEMO_PURCHASE_ORDERS));
    setCommLogs((c) => mergeKeepReal(c, DEMO_COMM_LOGS));
    setCoupons((c) => mergeKeepReal(c, DEMO_COUPONS));
    setPricingHistory((c) => mergeKeepReal(c, DEMO_PRICE_HISTORY));
    setStaffTasks((c) => mergeKeepReal(c, DEMO_STAFF_TASKS));
    notify('Demo sample data reset cleanly. Non-demo records were preserved.', 'success');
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
        settlePaymentWithAutoPay,
        upsertCertificate,
        submitPublicInquiry,
        updateInquiry,
        convertInquiryToStudent,
        upsertAnnouncement,
        upsertResource,
        deleteResource,
        saveSettings,
        verifyCertificateByCode,
        branches,
        crmLeads,
        expenses,
        vendorPayments,
        staff,
        leaveRequests,
        payroll,
        inventory,
        equipment,
        suppliers,
        tickets,
        rooms,
        questionBank,
        feedback,
        employers,
        jobs,
        jobApplications,
        alumni,
        automations,
        messageTemplates,
        customRoles,
        importHistory,
        backups,
        dashboardWidgets,
        dashboardDateRange,
        upsertBranch,
        deleteBranch,
        upsertLead,
        deleteLead,
        convertLeadToStudent,
        upsertExpense,
        deleteExpense,
        upsertVendorPayment,
        upsertStaff,
        deleteStaff,
        upsertLeaveRequest,
        upsertPayroll,
        upsertInventory,
        deleteInventory,
        transferInventoryStock,
        upsertEquipment,
        upsertSupplier,
        upsertTicket,
        deleteTicket,
        addTicketReply,
        upsertRoom,
        checkScheduleConflicts,
        upsertQuestionBank,
        deleteQuestionBank,
        upsertFeedback,
        upsertEmployer,
        upsertJob,
        upsertJobApplication,
        upsertAlumni,
        promoteStudentToAlumni,
        upsertAutomation,
        runAutomationRule,
        upsertMessageTemplate,
        upsertCustomRole,
        deleteCustomRole,
        recordImportHistory,
        createBackupRequest,
        saveDashboardWidgets,
        resetDashboardWidgets,
        skillPassports,
        labBookings,
        videoAssessments,
        cuppingSessions,
        tastingNotes,
        stockMovements,
        purchaseOrders,
        commLogs,
        upsertSkillPassport,
        upsertLabBooking,
        checkLabBookingConflicts,
        upsertVideoAssessment,
        upsertCuppingSession,
        upsertTastingNote,
        recordStockMovement,
        upsertPurchaseOrder,
        logCommunication,
        authToken,
        sessionUser,
        roleDirectory,
        authInitialized,
        envPasswordConfigured,
        mongoConnected,
        coupons,
        pricingHistory,
        staffTasks,
        readinessItems,
        refreshAuthStatus,
        bootstrapPortalAccounts,
        loginPortal,
        logoutPortal,
        changePortalPassword,
        switchDemoPortalRole,
        requestPasswordReset,
        confirmPasswordReset,
        upsertCoupon,
        deleteCoupon,
        updateCourseWithPricing,
        upsertStaffTask,
        deleteStaffTask,
        updateReadinessItem,
        resetLocalDemoData,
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
