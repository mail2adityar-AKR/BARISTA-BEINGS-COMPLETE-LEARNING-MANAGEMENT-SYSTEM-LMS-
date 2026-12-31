export type UserRole = 'super_admin' | 'admin' | 'trainer' | 'student';
export type LearningMode = 'online' | 'offline' | 'hybrid';
export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Executive';
export type EnrollmentStatus = 'active' | 'completed' | 'on_hold' | 'deactivated';
export type PaymentStatus = 'paid' | 'partially_paid' | 'pending' | 'overdue' | 'refunded';
export type BatchStatus = 'upcoming' | 'active' | 'completed' | 'cancelled';
export type ScheduleStatus = 'scheduled' | 'completed' | 'rescheduled' | 'cancelled';
export type InquiryStatus = 'new' | 'contacted' | 'follow_up' | 'interested' | 'confirmed' | 'not_interested';
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';
export type CertificateStatus = 'pending_approval' | 'issued' | 'revoked';
export type ResourceCategory = 'video' | 'pdf' | 'presentation' | 'worksheet' | 'image' | 'submission' | 'certificate';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  photoUrl?: string;
  active: boolean;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  isDemo?: boolean;
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  summary: string;
  description: string;
  imageUrl: string;
  duration: string;
  mode: LearningMode;
  level: SkillLevel;
  feeInr: number;
  eligibility: string;
  prerequisites: string;
  outcomes: string[];
  practicalDetails: string;
  assessmentDetails: string;
  certificationDetails: string;
  trainerId: string;
  trainerName: string;
  branchId?: string;
  published: boolean;
  featured: boolean;
  minAttendancePct: number;
  minAssessmentPct: number;
  // Course & Pricing Management (Phase 2)
  courseCode?: string;
  maxCapacity?: number;
  registrationFeeInr?: number;
  originalPriceInr?: number;
  discountedPriceInr?: number;
  discountPct?: number;
  gstPct?: number;
  pricingMode?: 'fixed' | 'promotional' | 'corporate';
  installmentPlan?: string;
  corporatePriceInr?: number;
  branchPricing?: Record<string, number>;
  startDate?: string;
  endDate?: string;
  courseStatus?: 'draft' | 'published' | 'unpublished' | 'archived';
  isDemo?: boolean;
}

export interface CourseModule {
  id: string;
  courseId: string;
  title: string;
  description: string;
  order: number;
  isDemo?: boolean;
}

export interface Lesson {
  id: string;
  courseId: string;
  moduleId: string;
  title: string;
  description: string;
  type: 'video' | 'pdf' | 'presentation' | 'worksheet' | 'practical' | 'reading';
  durationMinutes: number;
  resourceUrl: string;
  objectives: string[];
  order: number;
  isDemo?: boolean;
}

export interface TrainerPublic {
  id: string;
  name: string;
  title: string;
  specialization: string;
  experienceYears: number;
  bio: string;
  photoUrl: string;
  availability: string;
  branchId?: string;
  assignedCourseIds: string[];
  assignedBatchIds: string[];
  isDemo?: boolean;
}

export interface TrainerPrivate {
  id: string;
  userId?: string;
  email: string;
  phone: string;
  notes?: string;
  isDemo?: boolean;
}

export interface Student {
  id: string;
  studentCode: string;
  userId?: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  branchId?: string;
  registrationDate: string;
  courseId: string;
  courseTitle: string;
  batchId: string;
  batchName: string;
  mode: LearningMode;
  enrollmentStatus: EnrollmentStatus;
  paymentStatus: PaymentStatus;
  progressPct: number;
  attendancePct: number;
  trainerComments?: string;
  strengths?: string;
  areasToImprove?: string;
  isDemo?: boolean;
}

export interface Batch {
  id: string;
  batchCode: string;
  name: string;
  courseId: string;
  courseTitle: string;
  trainerId: string;
  trainerName: string;
  branchId?: string;
  startDate: string;
  endDate: string;
  timings: string;
  location: string;
  capacity: number;
  enrolledCount: number;
  mode: LearningMode;
  status: BatchStatus;
  isDemo?: boolean;
}

export interface ClassSchedule {
  id: string;
  title: string;
  description: string;
  batchId: string;
  batchName: string;
  courseId: string;
  trainerId: string;
  trainerName: string;
  branchId?: string;
  roomId?: string;
  equipmentIds?: string[];
  date: string;
  startTime: string;
  endTime: string;
  mode: LearningMode;
  locationOrLink: string;
  status: ScheduleStatus;
  overrideConflict?: boolean;
  isDemo?: boolean;
}

export interface Enrollment {
  id: string;
  studentId: string;
  userId?: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  batchId: string;
  mode: LearningMode;
  status: 'active' | 'completed' | 'withdrawn';
  completedLessonIds: string[];
  progressPct: number;
  enrolledAt: string;
  isDemo?: boolean;
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  sessionTitle: string;
  batchId: string;
  studentId: string;
  userId?: string;
  studentName: string;
  date: string;
  mode: LearningMode;
  status: AttendanceStatus;
  isDemo?: boolean;
}

export interface Assignment {
  id: string;
  courseId: string;
  courseTitle: string;
  batchId: string;
  title: string;
  instructions: string;
  dueDate: string;
  maxMarks: number;
  attachmentLabel?: string;
  isDemo?: boolean;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  studentId: string;
  userId?: string;
  studentName: string;
  submittedAt: string;
  content: string;
  attachmentName?: string;
  marks?: number;
  feedback?: string;
  status: 'submitted' | 'graded' | 'resubmit';
  isDemo?: boolean;
}

export interface QuizQuestion {
  id: string;
  type: 'mcq' | 'true_false' | 'short_answer';
  prompt: string;
  options?: string[];
  points: number;
}

export interface Quiz {
  id: string;
  courseId: string;
  courseTitle: string;
  title: string;
  description: string;
  durationMinutes: number;
  passingMarksPct: number;
  releaseAnswers: boolean;
  questions: QuizQuestion[];
  isDemo?: boolean;
}

export interface QuizAnswerKey {
  id: string;
  quizId: string;
  answers: Record<string, number | string>;
  isDemo?: boolean;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  quizTitle: string;
  studentId: string;
  userId?: string;
  studentName: string;
  answers: Record<string, string>;
  scorePct: number;
  passed: boolean;
  status: 'pending_review' | 'graded';
  submittedAt: string;
  isDemo?: boolean;
}

export interface PracticalCriterion {
  skill: string;
  score: number;
  maxScore: number;
  note?: string;
}

export interface PracticalAssessment {
  id: string;
  studentId: string;
  userId?: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  batchId: string;
  batchName: string;
  trainerId: string;
  trainerName: string;
  date: string;
  criteria: PracticalCriterion[];
  overallScorePct: number;
  result: 'pass' | 'fail' | 'needs_review';
  comments: string;
  recommendations: string;
  isDemo?: boolean;
}

export interface PaymentInstallment {
  label: string;
  amountInr: number;
  dueDate: string;
  status: 'paid' | 'pending' | 'overdue';
  paidDate?: string;
  reference?: string;
}

export interface Payment {
  id: string;
  invoiceNumber: string;
  studentId: string;
  userId?: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  branchId?: string;
  totalFeeInr: number;
  discountInr: number;
  paidAmountInr: number;
  balanceInr: number;
  status: PaymentStatus;
  dueDate: string;
  gatewayStatus: string;
  reconciled?: boolean;
  installments: PaymentInstallment[];
  isDemo?: boolean;
}

export interface Certificate {
  id: string;
  certificateCode: string;
  studentId: string;
  userId?: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  completionDate: string;
  issueDate: string;
  signatory: string;
  organization: string;
  status: CertificateStatus;
  isDemo?: boolean;
}

export interface AdmissionInquiry {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  courseId: string;
  courseTitle: string;
  preferredMode: LearningMode;
  preferredBatch: string;
  experience: string;
  message: string;
  consent: boolean;
  status: InquiryStatus;
  counselor: string;
  followUpDate: string;
  notes: string;
  createdAt: string;
  isDemo?: boolean;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  type: 'new_class' | 'schedule_change' | 'assignment' | 'assessment' | 'payment' | 'course_update' | 'general';
  audience: 'all_students' | 'trainers' | 'batch' | 'course' | 'selected';
  targetLabel: string;
  deliveryChannel: 'in_app' | 'email_pending' | 'whatsapp_pending' | 'sms_pending';
  createdAt: string;
  isDemo?: boolean;
}

export interface ResourceMeta {
  id: string;
  title: string;
  category: ResourceCategory;
  courseId: string;
  courseTitle: string;
  fileName: string;
  sizeMb: number;
  storageLocation: string;
  uploadedBy: string;
  uploadedAt: string;
  isDemo?: boolean;
}

export interface AuditLog {
  id: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: string;
  ipNote?: string;
  timestamp: string;
}

export interface AcademySettings {
  organizationName: string;
  website: string;
  email: string;
  phone: string;
  address: string;
  tagline: string;
  signatoryName: string;
  signatoryTitle: string;
  currency: string;
  gstPct: number;
  minAttendancePct: number;
  minAssessmentPct: number;
  storageQuotaGb: number;
  storageAlertPct: number;
  maxUploadMb: number;
  installmentsEnabled: boolean;
  backupCadence: string;
}

export interface IntegrationStatus {
  id: string;
  name: string;
  category: string;
  configured: boolean;
  mode: string;
  requiredEnvVars: string[];
  description: string;
}

export const PRACTICAL_SKILLS = [
  'Espresso preparation',
  'Grinder calibration',
  'Milk steaming',
  'Latte art',
  'Manual brewing',
  'Coffee machine handling',
  'Workstation hygiene',
  'Customer service',
  'Workflow management',
] as const;

// ==================== MODULE 1–20 TYPES ====================

// Module 1: CRM & Admission Pipeline
export type LeadSource =
  | 'website'
  | 'google_ads'
  | 'social_media'
  | 'whatsapp'
  | 'referral'
  | 'walk_in'
  | 'corporate'
  | 'other';

export type LeadStage =
  | 'new_lead'
  | 'contacted'
  | 'interested'
  | 'follow_up'
  | 'counseling_completed'
  | 'admission_confirmed'
  | 'lost_lead';

export interface LeadCallLog {
  id: string;
  date: string;
  channel: 'call' | 'whatsapp' | 'email' | 'walk_in';
  summary: string;
  by: string;
}

export interface CrmLead {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  source: LeadSource;
  stage: LeadStage;
  courseId: string;
  courseTitle: string;
  branchId: string;
  counselor: string;
  followUpDate: string;
  notes: string;
  lostReason?: string;
  convertedStudentId?: string;
  history: LeadCallLog[];
  createdAt: string;
  isDemo?: boolean;
}

// Module 2: Advanced Finance & Accounting
export type ExpenseCategory =
  | 'equipment'
  | 'rent'
  | 'salaries'
  | 'marketing'
  | 'utilities'
  | 'training_materials'
  | 'coffee_consumables'
  | 'maintenance'
  | 'other';

export interface Expense {
  id: string;
  title: string;
  category: ExpenseCategory;
  branchId: string;
  vendorName: string;
  amountInr: number;
  date: string;
  paymentMethod: 'bank_transfer' | 'upi' | 'card' | 'cash';
  status: 'recorded' | 'approved' | 'paid';
  reference?: string;
  notes?: string;
  isDemo?: boolean;
}

export interface VendorPayment {
  id: string;
  type: 'vendor' | 'trainer';
  payeeName: string;
  description: string;
  branchId: string;
  amountInr: number;
  dueDate: string;
  status: 'pending' | 'approved' | 'paid';
  reference?: string;
  isDemo?: boolean;
}

// Module 3: Multi-Branch Management
export interface Branch {
  id: string;
  branchCode: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  managerName: string;
  capacity: number;
  classrooms: number;
  status: 'active' | 'setup' | 'inactive';
  isDemo?: boolean;
}

// Module 4: HR & Staff Management
export type StaffRoleType =
  | 'Administrator'
  | 'Branch Manager'
  | 'Admission Counselor'
  | 'Trainer'
  | 'Finance Executive'
  | 'Support Executive'
  | 'Operations Staff';

export interface StaffMember {
  id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  roleTitle: StaffRoleType;
  branchId: string;
  trainerId?: string;
  schedule: string;
  employmentStatus: 'active' | 'on_leave' | 'probation' | 'inactive';
  attendancePct: number;
  workloadHoursWeekly: number;
  monthlySalaryInr: number;
  joinedDate: string;
  documentCount: number;
  isDemo?: boolean;
}

export interface LeaveRequest {
  id: string;
  staffId: string;
  staffName: string;
  type: 'casual' | 'sick' | 'earned' | 'unpaid';
  fromDate: string;
  toDate: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  isDemo?: boolean;
}

export interface PayrollRecord {
  id: string;
  staffId: string;
  staffName: string;
  month: string;
  baseInr: number;
  allowanceInr: number;
  deductionInr: number;
  netPayInr: number;
  status: 'draft' | 'approved' | 'paid_manual';
  approvedBy?: string;
  isDemo?: boolean;
}

// Module 5: Inventory & Equipment Management
export type InventoryCategory =
  | 'coffee_beans'
  | 'milk'
  | 'cups'
  | 'cleaning'
  | 'consumables'
  | 'pitchers'
  | 'scales';

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: InventoryCategory;
  branchId: string;
  unit: string;
  quantity: number;
  reorderLevel: number;
  unitCostInr: number;
  supplierName: string;
  lastUpdated: string;
  isDemo?: boolean;
}

export interface MaintenanceEntry {
  id: string;
  date: string;
  description: string;
  technician: string;
  costInr: number;
}

export interface EquipmentAsset {
  id: string;
  equipmentCode: string;
  name: string;
  brand: string;
  model: string;
  serialNumber: string;
  purchaseDate: string;
  branchId: string;
  condition: 'excellent' | 'good' | 'needs_service' | 'out_of_order';
  assignedTo: string;
  nextServiceDate: string;
  maintenanceHistory: MaintenanceEntry[];
  isDemo?: boolean;
}

export interface Supplier {
  id: string;
  name: string;
  category: string;
  contactName: string;
  phone: string;
  email: string;
  city: string;
  isDemo?: boolean;
}

// Module 6: Support Ticket Management
export type TicketCategory =
  | 'login'
  | 'course_access'
  | 'payment'
  | 'assignment'
  | 'certificate'
  | 'technical'
  | 'general';

export type TicketStatus = 'open' | 'in_progress' | 'waiting_response' | 'resolved' | 'closed';

export interface TicketReply {
  id: string;
  author: string;
  role: string;
  message: string;
  internalOnly?: boolean;
  timestamp: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  userId?: string;
  userName: string;
  userRole: string;
  category: TicketCategory;
  subject: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assignedAgent: string;
  status: TicketStatus;
  createdAt: string;
  resolvedAt?: string;
  attachmentName?: string;
  replies: TicketReply[];
  isDemo?: boolean;
}

// Module 7: Rooms for Conflict-Detecting Timetable
export interface TrainingRoom {
  id: string;
  name: string;
  branchId: string;
  type: 'espresso_lab' | 'brew_bar' | 'classroom' | 'technical_bay';
  capacity: number;
  equipmentIds: string[];
  available: boolean;
  isDemo?: boolean;
}

// Module 9: Question Bank
export type QuestionKind = 'mcq' | 'multi_select' | 'true_false' | 'short_answer' | 'long_answer' | 'practical';

export interface QuestionBankItem {
  id: string;
  courseId: string;
  courseTitle: string;
  moduleTag: string;
  category: string;
  kind: QuestionKind;
  difficulty: 'easy' | 'medium' | 'hard';
  marks: number;
  prompt: string;
  options?: string[];
  correctAnswerSummary: string;
  isDemo?: boolean;
}

// Module 10: Feedback & Reviews
export interface FeedbackEntry {
  id: string;
  targetType: 'course' | 'trainer' | 'facility' | 'practical' | 'materials' | 'overall';
  subject: string;
  studentName: string;
  rating: number;
  comment: string;
  response?: string;
  followUpAssigned?: string;
  consentToPublish: boolean;
  approvedForPublic: boolean;
  createdAt: string;
  isDemo?: boolean;
}

// Module 11: Placement & Career Management
export interface Employer {
  id: string;
  companyName: string;
  city: string;
  sector: string;
  contactName: string;
  email: string;
  activeOpenings: number;
  isDemo?: boolean;
}

export interface JobPosting {
  id: string;
  employerId: string;
  companyName: string;
  title: string;
  location: string;
  salaryRangeInr: string;
  employmentType: 'full_time' | 'part_time' | 'internship';
  requirements: string;
  status: 'open' | 'closed';
  postedDate: string;
  isDemo?: boolean;
}

export type ApplicationStatus = 'applied' | 'shortlisted' | 'interview_scheduled' | 'selected' | 'rejected' | 'joined';

export interface JobApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  studentId: string;
  userId?: string;
  studentName: string;
  status: ApplicationStatus;
  interviewDate?: string;
  employerFeedback?: string;
  appliedAt: string;
  isDemo?: boolean;
}

// Module 12: Alumni Management
export interface AlumniProfile {
  id: string;
  userId?: string;
  studentId?: string;
  fullName: string;
  courseCompleted: string;
  graduationYear: number;
  currentRole: string;
  company: string;
  city: string;
  openToReferrals: boolean;
  verified: boolean;
  bio: string;
  isDemo?: boolean;
}

// Module 13: Automation Engine
export interface AutomationRule {
  id: string;
  name: string;
  trigger: string;
  condition: string;
  action: string;
  audience: string;
  channel: 'in_app' | 'email' | 'whatsapp' | 'sms';
  active: boolean;
  lastRunAt?: string;
  runCount: number;
  lastIdempotencyKey?: string;
  isDemo?: boolean;
}

// Module 14: WhatsApp & Email Templates
export interface MessageTemplate {
  id: string;
  name: string;
  event: string;
  channel: 'email' | 'whatsapp' | 'sms';
  subject?: string;
  body: string;
  approvalStatus: 'approved' | 'draft';
  consentRequired: boolean;
  isDemo?: boolean;
}

// Module 15: Custom Roles & Permissions
export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export' | 'manage_settings';

export interface CustomRole {
  id: string;
  name: string;
  description: string;
  branchScope: 'all' | 'assigned_only';
  permissions: Record<string, PermissionAction[]>;
  isSystem?: boolean;
  isDemo?: boolean;
}

// Module 16: Bulk Data Import History
export interface ImportHistoryItem {
  id: string;
  entityType: 'students' | 'trainers' | 'courses';
  fileName: string;
  totalRows: number;
  importedRows: number;
  skippedDuplicates: number;
  errorRows: number;
  actorEmail: string;
  timestamp: string;
}

// Module 18: Custom Dashboard Builder Widget Config
export interface DashboardWidgetConfig {
  id: string;
  label: string;
  visible: boolean;
  order: number;
}

// Module 19: Backup & Recovery Metadata
export interface BackupRecord {
  id: string;
  label: string;
  type: 'scheduled' | 'manual_request';
  scope: string;
  status: 'requires_cloud_export' | 'verified_snapshot' | 'restore_requested';
  retentionDays: number;
  sizeNote: string;
  requestedBy: string;
  createdAt: string;
  isDemo?: boolean;
}

// ==================== MASTER UPGRADE ERP TYPES ====================

// Barista Skill Passport (9 Core Competencies)
export const PASSPORT_SKILLS = [
  'Espresso extraction',
  'Milk steaming',
  'Latte art',
  'Grinder calibration',
  'Manual brewing',
  'Coffee machine handling',
  'Workstation hygiene',
  'Customer service',
  'Coffee knowledge',
] as const;

export type ProficiencyLevel = 'Foundation' | 'Developing' | 'Proficient' | 'Master';

export interface SkillHistoryEntry {
  id: string;
  date: string;
  marks: number;
  maxMarks: number;
  level: ProficiencyLevel;
  trainerName: string;
  feedback: string;
}

export interface SkillPassportEntry {
  id: string;
  studentId: string;
  userId?: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  skillName: string;
  criteria: string;
  trainerId: string;
  trainerName: string;
  assessmentDate: string;
  marks: number;
  maxMarks: number;
  level: ProficiencyLevel;
  feedback: string;
  evidenceLabel?: string;
  history: SkillHistoryEntry[];
  isDemo?: boolean;
}

// Practical Lab & Equipment Booking
export type ResourceBookingType = 'espresso_machine' | 'grinder' | 'brewing_station' | 'milk_station' | 'classroom' | 'practical_lab';

export interface LabBooking {
  id: string;
  title: string;
  resourceType: ResourceBookingType;
  resourceId: string;
  resourceName: string;
  branchId: string;
  reservedByRole: 'student' | 'trainer';
  reservedById: string;
  reservedByName: string;
  batchId?: string;
  date: string;
  startTime: string;
  endTime: string;
  purpose: string;
  status: 'confirmed' | 'completed' | 'cancelled';
  isDemo?: boolean;
}

// Practical Video Assessment
export type VideoAssessmentStatus = 'assigned' | 'submitted' | 'approved' | 'rejected' | 'reassessment_requested';

export interface VideoAssessment {
  id: string;
  title: string;
  studentId: string;
  userId?: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  batchId: string;
  trainerId: string;
  trainerName: string;
  skillFocus: string;
  dueDate: string;
  videoFileName?: string;
  videoUrl?: string;
  evidenceNote?: string;
  storageStatus: 'metadata_only' | 'external_link';
  score?: number;
  maxScore: number;
  feedback?: string;
  status: VideoAssessmentStatus;
  submittedAt?: string;
  evaluatedAt?: string;
  isDemo?: boolean;
}

// Coffee Tasting & Cupping Management
export interface CuppingSession {
  id: string;
  title: string;
  date: string;
  branchId: string;
  trainerId: string;
  trainerName: string;
  origin: string;
  variety: string;
  processingMethod: 'Washed' | 'Natural' | 'Honey' | 'Anaerobic';
  roastProfile: 'Light' | 'Medium-Light' | 'Medium' | 'Medium-Dark' | 'Dark';
  status: 'scheduled' | 'active' | 'completed';
  notes?: string;
  isDemo?: boolean;
}

export interface TastingNote {
  id: string;
  sessionId: string;
  sessionTitle: string;
  origin: string;
  studentId: string;
  userId?: string;
  studentName: string;
  aroma: number;
  acidity: number;
  body: number;
  flavour: number;
  aftertaste: number;
  overallScore: number;
  sensoryNotes: string;
  submittedAt: string;
  isDemo?: boolean;
}

// Inventory Stock Movements & Purchase Orders
export interface StockMovement {
  id: string;
  itemId: string;
  itemName: string;
  type: 'purchase' | 'usage' | 'transfer_out' | 'transfer_in' | 'adjustment';
  quantityDelta: number;
  branchId: string;
  reference: string;
  actor: string;
  date: string;
  isDemo?: boolean;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierName: string;
  branchId: string;
  itemsSummary: string;
  totalAmountInr: number;
  orderDate: string;
  status: 'ordered' | 'received' | 'cancelled';
  isDemo?: boolean;
}

// Communication History Log (M10)
export interface CommunicationLog {
  id: string;
  event: string;
  channel: 'in_app' | 'email' | 'whatsapp' | 'sms';
  recipientName: string;
  templateName: string;
  status: 'in_app_saved' | 'queued_awaiting_provider' | 'blocked_no_consent' | 'provider_not_configured';
  timestamp: string;
  note?: string;
  isDemo?: boolean;
}

// ==================== PHASE 2 ERP: 6-ROLE AUTH, PRICING, STAFF, READINESS ====================

export type PortalRole = 'super_admin' | 'admin' | 'teacher' | 'staff' | 'student' | 'branch_manager';

export interface RoleDirectoryEntry {
  role: PortalRole;
  slug: string;
  label: string;
  email: string;
  name: string;
  branchId?: string;
  scopeSummary: string;
}

export interface AuthSessionUser {
  id: string;
  email: string;
  name: string;
  role: PortalRole;
  branchId?: string;
  linkedEntityId?: string;
  mustChangePassword: boolean;
  isDemo: boolean;
  active: boolean;
}

export interface CouponCode {
  id: string;
  code: string;
  description: string;
  discountType: 'percent' | 'flat';
  value: number;
  applicableCourseIds: string[]; // empty means all courses
  maxUses: number;
  usedCount: number;
  expiresAt: string;
  active: boolean;
  isDemo?: boolean;
}

export interface PriceChangeHistory {
  id: string;
  courseId: string;
  courseTitle: string;
  changedBy: string;
  changedAt: string;
  previousOriginalInr: number;
  newOriginalInr: number;
  previousDiscountedInr: number;
  newDiscountedInr: number;
  previousRegFeeInr: number;
  newRegFeeInr: number;
  previousGstPct: number;
  newGstPct: number;
  reason: string;
  isDemo?: boolean;
}

export interface StaffTask {
  id: string;
  title: string;
  description: string;
  assignedToId: string;
  assignedToName: string;
  branchId: string;
  category: 'admission' | 'support' | 'fee_followup' | 'operations' | 'academic';
  priority: 'low' | 'medium' | 'high';
  dueDate: string;
  status: 'pending' | 'in_progress' | 'completed';
  isDemo?: boolean;
}

export type ReadinessStatus =
  | 'Fully Implemented'
  | 'Partially Implemented'
  | 'UI Only'
  | 'Backend Missing'
  | 'Integration Pending'
  | 'Not Implemented'
  | 'Tested and Verified';

export interface SystemReadinessItem {
  id: string;
  module: string;
  featureName: string;
  inventoryBucket: 'Already implemented' | 'Partially implemented' | 'Missing' | 'Implemented but not properly connected' | 'Requires external integration';
  status: ReadinessStatus;
  backendConnected: boolean;
  databaseConnected: boolean;
  permissionEnforced: boolean;
  integrationReady: boolean;
  tested: boolean;
  missingRequirements: string;
}


